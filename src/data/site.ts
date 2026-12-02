// Dati del sito in un unico posto: prezzi, zone, contatti.

export const site = {
  url: 'https://incordaturapistoia.it',
  title: 'Incordatura racchette da tennis a Pistoia',
  description:
    'Incordatura racchette da tennis a Pistoia, Prato e Valdinievole. Manodopera 5 €, tutto compreso 15 €, riconsegna in 48 ore. Scrivimi su WhatsApp.',
  ownerName: 'Simone',
  city: 'Pistoia',
};

// Numero in formato internazionale (es. 393331234567), in .env.local come PUBLIC_WHATSAPP_NUMBER.
// Spazi, "+" e trattini vengono rimossi: wa.me vuole solo cifre. Non compare nel testo della pagina.
export const whatsappNumber: string = (import.meta.env.PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

// Chiave pubblica di Cloudflare Turnstile (anti-bot del modulo di contatto), in .env.local e
// come variabile su GitHub. Senza, si usa la chiave di test che accetta sempre (va bene in locale).
export const turnstileSiteKey: string =
  import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

// Scheda Google Business: link pubblico al profilo (indirizzo stabile di Google Maps, con il
// codice "cid" della scheda) e link diretto per lasciare una recensione.
export const google = {
  profile: 'https://www.google.com/maps?cid=15930880288092823633',
  review: 'https://g.page/r/CVGgC3M32xXdEBM/review',
};

export const whatsappMessage = 'Ciao! Vorrei incordare una racchetta da tennis. ';

export function whatsappLink(message = whatsappMessage): string {
  const text = encodeURIComponent(message);
  return whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export const prices = [
  {
    name: 'Solo manodopera',
    price: '5 €',
    detail: 'Porti tu la corda, io incordo alla tensione che preferisci.',
  },
  {
    name: 'Tutto compreso',
    price: '15 €',
    detail: 'Corda scelta da me in base al tuo gioco, manodopera inclusa.',
    highlight: true,
  },
  {
    name: 'Corda specifica',
    price: 'Su richiesta',
    detail: 'Vuoi una corda particolare? Scrivimi e ti dico costo e tempi.',
  },
];

export const express = {
  standard: '48 ore',
  fast: '24 ore',
  surcharge: '2 €',
};

export const areas = [
  'Pistoia',
  'Prato',
  'Montecatini Terme',
  'Valdinievole',
  'Firenze nord',
];

export const faqs = [
  {
    q: 'Dove consegno e ritiro la racchetta?',
    a: 'Sempre a Pistoia: a casa mia, al Tennis Club Pistoia o in un punto della città comodo per entrambi. Ci accordiamo su WhatsApp.',
  },
  {
    q: 'Quanto tempo ci vuole?',
    a: 'Di solito riconsegno entro 48 ore. Se hai fretta, la riconsegna in 24 ore costa poco di più: solo 2 € aggiuntivi (per esempio 7 € invece di 5 € per la sola manodopera).',
  },
  {
    q: 'Vengo da Prato, Montecatini o Firenze: va bene lo stesso?',
    a: 'Certo. Molti giocatori passano da Pistoia per allenamenti o partite: fissiamo consegna e ritiro quando sei in zona.',
  },
  {
    q: 'Che tensione devo scegliere?',
    a: 'Se non la conosci, dimmi la racchetta, che corda usi e come giochi: ti consiglio io un punto di partenza.',
  },
  {
    q: 'Posso portare la mia corda?',
    a: 'Sì: in quel caso paghi solo la manodopera, 5 €.',
  },
];
