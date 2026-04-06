require('dotenv').config();
const { Client } = require('@notionhq/client');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// --- Validazione variabili d'ambiente ---
const REQUIRED_ENV = ['NOTION_TOKEN', 'DATABASE_ID', 'NOTION_TOKEN_V2'];
const missing = REQUIRED_ENV.filter(k => !process.env[k]);
if (missing.length > 0) {
  console.error(`Errore: variabili mancanti nel file .env: ${missing.join(', ')}`);
  console.error('Copia .env.example in .env e compila i valori richiesti.');
  process.exit(1);
}

const OUTPUT_DIR = path.join(__dirname, 'output');
const DELAY_MS = 2000; // pausa tra una pagina e l'altra

// --- Svuota la cartella output prima di ogni esportazione ---
if (fs.existsSync(OUTPUT_DIR)) {
  fs.rmSync(OUTPUT_DIR, { recursive: true });
}
fs.mkdirSync(OUTPUT_DIR);

// --- Recupera tutte le pagine del database (gestisce paginazione) ---
async function getAllPages(client, databaseId) {
  const pages = [];
  let cursor = undefined;

  while (true) {
    const res = await client.databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      page_size: 100,
    });
    pages.push(...res.results);
    if (!res.has_more) break;
    cursor = res.next_cursor;
  }

  return pages;
}

// --- Estrae il titolo dalla pagina e lo rende sicuro come nome file ---
function getSafeTitle(page) {
  const titleProp = Object.values(page.properties).find(p => p.type === 'title');
  const raw = titleProp?.title?.[0]?.plain_text ?? '';
  const safe = raw.replace(/[/\\:*?"<>|]/g, '').trim().slice(0, 100);
  return safe || page.id;
}

// --- Gestisce nomi file duplicati aggiungendo _(2), _(3)... ---
function makeUniqueFilename(baseTitle, seen) {
  if (!seen.has(baseTitle)) {
    seen.set(baseTitle, 1);
    return `${baseTitle}.pdf`;
  }
  const count = seen.get(baseTitle) + 1;
  seen.set(baseTitle, count);
  return `${baseTitle}_(${count}).pdf`;
}

// --- Main ---
async function main() {
  const notion = new Client({ auth: process.env.NOTION_TOKEN });

  console.log('Recupero pagine dal database...');
  const pages = await getAllPages(notion, process.env.DATABASE_ID);
  console.log(`Trovate ${pages.length} pagine. Avvio export...\n`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const tab = await browser.newPage();

  // Inietta il cookie di sessione Notion una volta sola
  await tab.setCookie({
    name: 'token_v2',
    value: process.env.NOTION_TOKEN_V2,
    domain: '.notion.so',
    path: '/',
    secure: true,
    httpOnly: true,
  });

  const errors = [];
  const seen = new Map();

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const title = getSafeTitle(page);
    const filename = makeUniqueFilename(title, seen);
    const outputPath = path.join(OUTPUT_DIR, filename);

    console.log(`[${i + 1}/${pages.length}] ${title}`);

    try {
      const url = `https://www.notion.so/${page.id.replace(/-/g, '')}`;

      await tab.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

      // Attende che il contenuto principale sia renderizzato
      await tab.waitForSelector('.notion-page-content', { timeout: 30000 });

      // Pausa extra per lazy-loading di immagini e tabelle
      await new Promise(r => setTimeout(r, 2000));

      await tab.pdf({
        path: outputPath,
        scale: 0.75,
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' },
      });

      console.log(`  OK → output/${filename}`);
    } catch (err) {
      console.error(`  FALLITA: ${err.message}`);
      errors.push({ title, id: page.id, error: err.message });
    }

    // Pausa tra le pagine (tranne l'ultima)
    if (i < pages.length - 1) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
  }

  await browser.close();

  console.log('\n--- Export completato ---');
  console.log(`Esportate: ${pages.length - errors.length}/${pages.length}`);

  if (errors.length > 0) {
    console.log('\nPagine fallite:');
    errors.forEach(e => console.log(`  - ${e.title} (${e.id}): ${e.error}`));
  }
}

main().catch(err => {
  console.error('Errore fatale:', err.message);
  process.exit(1);
});
