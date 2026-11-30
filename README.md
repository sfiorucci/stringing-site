# stringing-site

Sito di [incordaturapistoia.it](https://incordaturapistoia.it): landing page per un piccolo servizio di **incordatura racchette da tennis a Pistoia**, con clienti anche da Prato, Montecatini Terme, Valdinievole e Firenze nord.

L'obiettivo è farsi trovare su Google con ricerche locali ("incordatura racchetta Pistoia", "incordare racchetta tennis Prato"…) e portare i visitatori a scrivere su WhatsApp.

## Cosa c'è nella pagina

- **Hero** con i dati principali: prezzi e tempi di riconsegna
- **Prezzi**: solo manodopera, tutto compreso, corda specifica su richiesta, più il box della riconsegna (48 ore, oppure 24 ore con sovrapprezzo)
- **Come funziona**, in tre passi
- **Zona servita**: consegna e ritiro sempre a Pistoia
- **Domande frequenti** (accordion)
- **CTA finale** verso WhatsApp

## Stack

- [Astro](https://astro.build), pagina statica e nessun JavaScript lato client
- CSS scritto a mano, stile minimal, senza framework
- `@astrojs/sitemap` per la sitemap e `robots.txt`
- Dati strutturati schema.org (`LocalBusiness` + `FAQPage`) per la SEO locale
- Hosting previsto: Cloudflare Pages (piano gratuito)

## Struttura

```text
src/
├── data/site.ts             # prezzi, zone, FAQ, testi principali e link WhatsApp
├── components/InfoBox.astro # box "icona + testo" (riconsegna, zone servite)
├── layouts/Base.astro       # <head>, meta SEO, stili globali
└── pages/index.astro        # la landing page
public/                      # favicon, robots.txt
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
```

### Controlli automatici

A ogni push su `main` e a ogni pull request, GitHub Actions (`.github/workflows/ci.yml`) esegue `npm ci`, `npm run check` e `npm run build`. Se uno dei passaggi fallisce, la modifica va corretta prima del deploy.

### Variabili d'ambiente

| Variabile | Descrizione |
| :-- | :-- |
| `PUBLIC_WHATSAPP_NUMBER` | Numero in formato internazionale senza `+` né spazi (es. `393331234567`). Viene usato solo nel link `wa.me` del pulsante e non compare nel testo della pagina. |

`.env.local` non viene caricato su git. Per il deploy la variabile va impostata nelle impostazioni del progetto su Cloudflare Pages.

## Roadmap

- [ ] Deploy su Cloudflare Pages e collegamento del dominio `incordaturapistoia.it`
- [ ] Scheda Google Business (attività che serve un'area, senza indirizzo pubblico)
- [ ] Listino corde (marca, corda, calibro) letto in sola lettura dal database Neon al momento del build
- [ ] Modulo di contatto via email come alternativa a WhatsApp
- [ ] Foto e favicon dedicati
- [ ] Misurazione dei contatti (clic sul pulsante WhatsApp)
- [ ] Test con Google Ads Search (budget ridotto, raggio limitato attorno a Pistoia)
