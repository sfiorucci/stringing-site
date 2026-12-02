# stringing-site

Sito di [incordaturapistoia.it](https://incordaturapistoia.it): landing page per un piccolo servizio di **incordatura racchette da tennis a Pistoia**, con clienti anche da Prato, Montecatini Terme, Valdinievole e Firenze nord.

L'obiettivo è farsi trovare su Google con ricerche locali ("incordatura racchetta Pistoia", "incordare racchetta tennis Prato"…) e portare i visitatori a scrivere su WhatsApp.

## Cosa c'è nella pagina

- **Hero** con i dati principali: prezzi e tempi di riconsegna
- **Prezzi**: solo manodopera, tutto compreso, corda specifica su richiesta, più il box della riconsegna (48 ore, oppure 24 ore con sovrapprezzo)
- **Corde disponibili**: il listino letto dal database dell'app rackets-db, in una tabella con filtri per marca, tipo e calibro
- **Come funziona**, in tre passi
- **Zona servita**: consegna e ritiro sempre a Pistoia
- **Domande frequenti** (accordion)
- **CTA finale** verso WhatsApp, con il modulo di contatto via email come alternativa ("Oppure mandami un'email")

## Stack

- [Astro](https://astro.build), pagina statica; l'unico JavaScript lato client è il piccolo script di misurazione
- CSS scritto a mano, stile minimal, senza framework
- `@astrojs/sitemap` per la sitemap e `robots.txt`
- Dati strutturati schema.org (`LocalBusiness` + `FAQPage`) per la SEO locale
- Hosting: Cloudflare Workers con static assets (piano gratuito), configurato in `wrangler.jsonc`
- Listino corde: letto al momento della build da Neon (Postgres) con `@neondatabase/serverless`, in sola lettura
- Test: [Vitest](https://vitest.dev) sulla logica del listino
- Modulo di contatto: endpoint `/api/contact` sullo stesso Worker, invio con Cloudflare Email Routing, anti-spam con Cloudflare Turnstile
- Misurazione: endpoint `/api/event` sullo stesso Worker e database Cloudflare D1 (vedi sotto)

## Struttura

```text
src/
├── data/site.ts             # prezzi, zone, FAQ, testi principali, link WhatsApp e scheda Google
├── data/strings.ts          # carica il listino corde da Neon (build)
├── lib/strings.ts           # logica del listino: filtri, duplicati, ordinamento (+ strings.test.ts)
├── assets/avatar.jpg        # foto profilo (ottimizzata in WebP da astro:assets)
├── components/InfoBox.astro # box "icona + testo" (riconsegna, zone servite)
├── components/StringsList.astro # tabella del listino corde con i filtri
├── components/ContactForm.astro # modulo di contatto via email
├── components/WhatsAppIcon.astro # logo WhatsApp dei pulsanti
├── layouts/Base.astro       # <head>, meta SEO, stili globali
└── pages/index.astro        # la landing page
public/                      # favicon (svg/ico), apple-touch-icon, robots.txt
scripts/build-icons.mjs      # genera favicon.ico e apple-touch-icon.png da favicon.svg
scripts/stats.mjs + stats.sql # riepilogo di visite e clic (npm run stats)
worker/index.js              # Worker: /api/event (D1), /api/contact (email); il resto sono file statici
worker/contact.js            # validazione del modulo e costruzione dell'email (+ contact.test.js)
migrations/                  # schema del database D1
```

Prezzi, zone e FAQ si cambiano in **`src/data/site.ts`**: la pagina, i dati strutturati e la meta description si aggiornano da soli.

## Sviluppo

Richiede Node.js 22 o superiore.

```sh
npm install
cp .env.example .env.local   # poi inserisci il numero WhatsApp
npm run dev                  # http://localhost:4321
npm run build                # genera il sito statico in ./dist
npm run preview              # prova la build in locale
npm run check                # controllo tipi ed errori (astro check)
npm test                     # test unitari (Vitest)
npm run deploy               # build + pubblicazione su Cloudflare (serve `npx wrangler login`)
npm run icons                # rigenera favicon.ico e apple-touch-icon.png dopo aver modificato public/favicon.svg
npm run stats                # visite, clic su WhatsApp ed email degli ultimi 30 giorni (--local per i dati di wrangler dev)
```

### Controlli automatici

A ogni push su `main` e a ogni pull request, GitHub Actions (`.github/workflows/ci.yml`) esegue `npm ci`, `npm run check`, `npm test` e `npm run build`. Ogni notte alle 03:00 UTC il workflow riparte da solo per ripubblicare il sito con il listino corde aggiornato. Se uno dei passaggi fallisce, la modifica va corretta prima del deploy.

### Variabili d'ambiente

| Variabile | Descrizione |
| :-- | :-- |
| `NEON_STRINGS_URL` | Connessione in sola lettura al database Neon dell'app rackets-db (utente `site_reader`, vedi *Listino corde*). Se manca, la sezione "Corde disponibili" non viene mostrata. |
| `PUBLIC_TURNSTILE_SITE_KEY` | Chiave pubblica del widget Turnstile del modulo di contatto. Se manca si usa la chiave di test di Cloudflare, che accetta sempre (va bene in locale). |
| `PUBLIC_WHATSAPP_NUMBER` | Numero in formato internazionale (es. `393331234567`); `+`, spazi e trattini vengono rimossi in automatico. Viene usato solo nel link `wa.me` del pulsante e non compare nel testo della pagina. |

`.env.local` non viene caricato su git. Il numero viene inserito nella pagina **al momento della build**: con `npm run deploy` da locale viene letto da `.env.local`.

### Deploy

Il sito è pubblicato come Worker `stringing-site` su Cloudflare.

- **Automatico**: a ogni push su `main`, se check e build passano, il job `deploy` del workflow CI pubblica il sito. Si può anche avviare a mano da GitHub → Actions → CI → *Run workflow*.
- **Manuale** (da locale): `npm run deploy`.

Configurazione richiesta su GitHub (Settings → Secrets and variables → Actions):

| Nome | Tipo | Contenuto |
| :-- | :-- | :-- |
| `CLOUDFLARE_API_TOKEN` | secret | Token API Cloudflare (modello *Edit Cloudflare Workers*) |
| `PUBLIC_WHATSAPP_NUMBER` | secret | Numero WhatsApp, come in `.env.local` |
| `NEON_STRINGS_URL` | secret | Connessione in sola lettura a Neon, come in `.env.local` |
| `CLOUDFLARE_ACCOUNT_ID` | variable | ID dell'account Cloudflare |
| `PUBLIC_TURNSTILE_SITE_KEY` | variable | Chiave pubblica del widget Turnstile |

Se ne manca uno, il deploy si ferma con un errore esplicito invece di pubblicare un sito incompleto.

### Listino corde

Le corde vengono dalla tabella `StringReel` del database Neon dell'app rackets-db (gestito tramite l'integrazione Vercel; la console si apre da Vercel → *Storage* → *Open in Neon*). Il sito le legge **solo al momento della build**: la pagina resta statica e il listino è indicizzabile.

- Sono pubblici solo marca, corda, tipo (`composition`, tradotto in italiano: monofilamento, multifilamento, budello sintetico, budello naturale) e calibro.
- Sono esclusi i set da 12 m già usati (`size` con "12 m" e `jobsStrung` ≥ 1).
- Una riga per corda (marca + modello): i duplicati vengono uniti con i loro calibri; ordine per marca e poi per modello.
- Filtri per marca, tipo e calibro (`src/components/StringsList.astro`): le opzioni che non darebbero risultati vengono disattivate; senza filtri si vedono le prime 8 righe e il pulsante "Mostra tutte". Senza JavaScript la tabella è completa e i filtri non compaiono.
- Se il database non risponde, la build fallisce e resta online la versione precedente.

L'accesso usa un utente dedicato, `site_reader`, che può leggere **solo queste colonne** di `StringReel` e nient'altro. Creato una volta dalla console Neon (SQL Editor, branch di produzione):

```sql
CREATE ROLE site_reader WITH LOGIN PASSWORD '<password generata>';
GRANT USAGE ON SCHEMA public TO site_reader;
GRANT SELECT (brand, string, gauge, composition, size, "jobsStrung") ON "StringReel" TO site_reader;
```

Non crea tabelle né viste, quindi non interferisce con le migrazioni Prisma dell'app. Se l'app rinomina una di queste colonne, la build del sito fallisce finché la query in `src/data/strings.ts` e i permessi non vengono aggiornati.

### Modulo di contatto

Sotto il pulsante WhatsApp, il pulsante secondario "Oppure mandami un'email" apre un modulo con nome, email e messaggio (`src/components/ContactForm.astro`). L'invio va a `/api/contact` (`worker/index.js`), che:

1. controlla i campi (`worker/contact.js`) e scarta in silenzio chi compila il campo trappola nascosto;
2. verifica il token di [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), caricato solo all'apertura del modulo e visibile solo se serve un clic;
3. invia l'email con il binding `send_email` di **Cloudflare Email Routing**, da `modulo@incordaturapistoia.it` al destinatario `CONTACT_TO`, con *Rispondi a* impostato sull'indirizzo di chi scrive.

Gli invii riusciti vengono contati nelle statistiche come clic `email-form` (colonna `email` di `npm run stats`). Il messaggio non viene salvato da nessuna parte: esiste solo nell'email.

Configurazione (una volta):

- Cloudflare → `incordaturapistoia.it` → *Email* → *Email Routing*: attivato, con l'indirizzo di destinazione verificato.
- Cloudflare → *Turnstile*: widget per `incordaturapistoia.it`; la site key va nella variabile GitHub `PUBLIC_TURNSTILE_SITE_KEY`.
- Secret del Worker (restano tra un deploy e l'altro): `npx wrangler secret put CONTACT_TO` e `npx wrangler secret put TURNSTILE_SECRET`.

In locale: `cp .dev.vars.example .dev.vars`, inserire il proprio indirizzo, poi `npm run build && npx wrangler dev`. Le email non partono: `wrangler dev` le salva in `.wrangler/tmp/` e ne stampa il percorso.

### Misurazione di visite e clic

Lo script in fondo a `src/pages/index.astro` invia con `navigator.sendBeacon` due tipi di evento a `/api/event`:

- `view`: una visita alla pagina;
- `click`: un clic su un pulsante WhatsApp, con il pulsante (`hero` o `footer`, dall'attributo `data-cta`).

Per ogni evento si salvano solo data e ora, la provenienza (`utm_source`, `google-ads` se c'è `gclid`, il dominio di provenienza oppure `direct`) e il paese stimato da Cloudflare. **Niente cookie, niente IP, niente dati personali**: per questo non serve il banner dei cookie.

- `npm run stats` mostra, per provenienza, visite, clic e tasso di conversione degli ultimi 30 giorni.
- Per non contare le proprie visite, aprire una volta il sito con `?notrack` (il browser se lo ricorda; `?track` per riattivare).
- Lo schema è in `migrations/`. Una nuova migrazione si applica con `npx wrangler d1 migrations apply stringing-site --remote`.
- In locale `npm run dev` non invia eventi; per provare l'endpoint: `npm run build && npx wrangler d1 migrations apply stringing-site --local && npx wrangler dev`.

### Dominio

- Indirizzo: https://incordaturapistoia.it (`www` rimanda all'indirizzo senza `www`).
- Registrar: OVH. I nameserver puntano a Cloudflare, dove si trova la zona DNS (piano Free).
- Il collegamento al Worker è in `wrangler.jsonc` (`routes` con `custom_domain`): Cloudflare crea da solo i record DNS e il certificato HTTPS.
- L'indirizzo `*.workers.dev` è disattivato, così esiste una sola copia del sito da indicizzare.
- Su Cloudflare sono attivi *Always Use HTTPS* e una Redirect Rule 301 da `www` all'indirizzo senza `www`.

## Roadmap

- [x] Primo deploy su Cloudflare
- [x] Acquisto e collegamento del dominio `incordaturapistoia.it`
- [x] Deploy automatico a ogni push su `main`
- [x] Google Search Console: dominio verificato (record TXT su Cloudflare), sitemap inviata
- [x] Scheda Google Business (attività che serve un'area, senza indirizzo pubblico): verificata, collegata dal footer e dai dati strutturati (`sameAs`)
- [x] Listino corde (marca, corda, calibro) letto in sola lettura dal database Neon al momento della build
- [x] Modulo di contatto via email come alternativa a WhatsApp (Email Routing + Turnstile)
- [x] Foto profilo nell'hero
- [x] Logo e favicon (monogramma "i" con punto a pallina)
- [x] Misurazione anonima di visite e clic sul pulsante WhatsApp (D1, senza cookie)
- [ ] Test con Google Ads Search (budget ridotto, raggio limitato attorno a Pistoia)
