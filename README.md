# AutoNotion — Export database Notion → PDF

Script Node.js che esporta automaticamente tutte le pagine di un database Notion in formato PDF, ridimensionate al 75%.

## Come funziona

1. Si connette al database Notion tramite l'API ufficiale e recupera l'elenco di tutte le pagine
2. Apre ogni pagina in un browser headless (Chrome), autenticandosi con il tuo account
3. Stampa ogni pagina in PDF a scala 75% e la salva nella cartella `output/`

## Requisiti

- [Node.js](https://nodejs.org) v18 o superiore

## Setup (una volta sola)

### 1. Installa le dipendenze

```bash
npm install
```

Scarica automaticamente anche Chromium (~170 MB).

### 2. Crea il file `.env`

Copia il template e compila i valori:

```bash
cp .env.example .env
```

Il file `.env` ha bisogno di tre valori:

#### `NOTION_TOKEN`
Il token della tua integrazione Notion.
- Vai su [notion.so/my-integrations](https://www.notion.so/my-integrations)
- Crea una nuova integration (o usa una esistente)
- Copia il valore **Internal Integration Secret** (`secret_...`)
- **Importante:** apri il database Notion → menu `...` in alto a destra → *Connections* → aggiungi la tua integration

#### `DATABASE_ID`
L'ID del database da esportare.
- Apri il database nel browser
- Copialo dall'URL: `https://www.notion.so/<workspace>/**ID-QUI**?v=...`
- È la stringa di 32 caratteri prima del `?v=`

#### `NOTION_TOKEN_V2`
Il cookie di sessione del tuo account Notion (serve al browser headless per accedere alle pagine).
- Apri [notion.so](https://www.notion.so) nel browser (sessione attiva)
- Apri i DevTools con **F12**
- Vai su **Application** → **Cookies** → `https://www.notion.so`
- Copia il valore del cookie `token_v2`

> **Attenzione:** il file `.env` contiene credenziali sensibili. Non condividerlo e non committarlo su Git (è già nel `.gitignore`). Il `token_v2` si invalida automaticamente quando esci da Notion nel browser.

## Utilizzo

### Metodo più semplice — doppio clic

Fai **doppio clic su `esporta.bat`** nella cartella `AutoNotion`. Si apre un terminale, parte lo script, e al termine aspetta che tu prema un tasto prima di chiudersi.

Per averlo ancora più a portata di mano, crea un collegamento sul desktop:
1. Tasto destro su `esporta.bat` → **Invia a** → **Desktop (crea collegamento)**
2. Da quel momento ti basterà fare doppio clic sull'icona sul desktop

### Da terminale

```bash
node export.js
```

I PDF vengono salvati nella cartella `output/`, nominati con il titolo della pagina Notion. Tempo stimato: circa 5-6 minuti per 45 pagine.

### Output di esempio

```
Recupero pagine dal database...
Trovate 45 pagine. Avvio export...

[1/45] Introduzione
  OK → output/Introduzione.pdf
[2/45] Capitolo 1
  OK → output/Capitolo 1.pdf
...
--- Export completato ---
Esportate: 45/45
```

Se una pagina fallisce (timeout, rete), viene segnalata a fine esecuzione senza interrompere le altre.

### Nota sul `token_v2`

Il cookie `token_v2` nel file `.env` si invalida quando fai logout da Notion nel browser. Se un giorno lo script produce PDF vuoti o con la pagina di login, aggiorna quel valore nel `.env` seguendo la procedura descritta nel setup.

## Struttura progetto

```
AutoNotion/
├── export.js        ← script principale
├── esporta.bat      ← doppio clic per avviare
├── package.json
├── .env             ← credenziali (non committare)
├── .env.example     ← template credenziali
├── .gitignore
└── output/          ← PDF generati (creata automaticamente)
```
