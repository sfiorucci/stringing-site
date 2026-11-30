// Worker del sito: serve i file statici e registra eventi anonimi su D1.
// Gira solo per /api/* (vedi run_worker_first in wrangler.jsonc); tutto il resto
// viene servito direttamente come asset statico.

const SITE_HOSTS = new Set(['incordaturapistoia.it', 'www.incordaturapistoia.it']);
const TYPES = new Set(['view', 'click']);
const SLUG = /^[a-z0-9.-]{1,64}$/;

/** Ripulisce un valore libero: minuscolo, solo [a-z0-9.-], max 64 caratteri. */
function slug(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  return SLUG.test(v) ? v : null;
}

async function recordEvent(request, env) {
  // Accetta solo richieste partite dal sito stesso.
  const origin = request.headers.get('Origin');
  if (origin && !SITE_HOSTS.has(new URL(origin).hostname)) {
    return new Response(null, { status: 403 });
  }

  let body;
  try {
    // sendBeacon invia text/plain: leggiamo il testo e lo interpretiamo come JSON.
    body = JSON.parse(await request.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!TYPES.has(body?.type)) return new Response(null, { status: 400 });

  await env.DB.prepare('INSERT INTO events (type, cta, source, country) VALUES (?, ?, ?, ?)')
    .bind(
      body.type,
      body.type === 'click' ? slug(body.cta) : null,
      slug(body.source) ?? 'direct',
      request.cf?.country ?? null,
    )
    .run();

  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/event') {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      return recordEvent(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
