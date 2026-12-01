// Worker del sito: serve i file statici, registra eventi anonimi su D1 e invia
// le email del modulo di contatto. Gira solo per /api/* (vedi run_worker_first in
// wrangler.jsonc); tutto il resto viene servito direttamente come asset statico.
import { EmailMessage } from 'cloudflare:email';
import { buildMime, contactText, validateContact } from './contact.js';

// localhost serve per provare in locale con `wrangler dev`.
const SITE_HOSTS = new Set(['incordaturapistoia.it', 'www.incordaturapistoia.it', 'localhost']);
const CONTACT_FROM = 'modulo@incordaturapistoia.it';
const TYPES = new Set(['view', 'click']);
const SLUG = /^[a-z0-9.-]{1,64}$/;

/** Ripulisce un valore libero: minuscolo, solo [a-z0-9.-], max 64 caratteri. */
function slug(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  return SLUG.test(v) ? v : null;
}

/** Le richieste dal browser devono partire dal sito stesso. */
function foreignOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    return !SITE_HOSTS.has(new URL(origin).hostname);
  } catch {
    return true;
  }
}

async function recordEvent(request, env) {
  if (foreignOrigin(request)) return new Response(null, { status: 403 });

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

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Verifica il token di Cloudflare Turnstile (controllo anti-bot del modulo). */
async function turnstileOk(token, secret) {
  if (typeof token !== 'string' || !token || !secret) {
    console.warn('Turnstile: token mancante');
    return false;
  }
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  if (data.success !== true) console.warn('Turnstile: verifica non riuscita', data['error-codes']);
  return data.success === true;
}

/**
 * Riceve il modulo di contatto (JSON) e mi inoltra il messaggio via Email Routing.
 * Risponde { ok: true } oppure { ok: false, error } con error tra:
 * name | email | message | captcha | send | config | bad-request.
 */
async function sendContact(request, env) {
  if (foreignOrigin(request)) return json({ ok: false, error: 'bad-request' }, 403);
  if (!env.CONTACT_TO || !env.TURNSTILE_SECRET) {
    console.error('Modulo di contatto: CONTACT_TO o TURNSTILE_SECRET non configurati');
    return json({ ok: false, error: 'config' }, 503);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return json({ ok: false, error: 'bad-request' }, 400);
  }

  const result = validateContact(input);
  // Ai bot del campo trappola rispondiamo "ok" senza inviare nulla.
  if (!result.ok && result.error === 'spam') return json({ ok: true });
  if (!result.ok) return json(result, 400);

  if (!(await turnstileOk(input['cf-turnstile-response'], env.TURNSTILE_SECRET))) {
    return json({ ok: false, error: 'captcha' }, 400);
  }

  const { name, email } = result.data;
  const raw = buildMime({
    from: CONTACT_FROM,
    fromName: 'Sito incordaturapistoia.it',
    to: env.CONTACT_TO,
    replyTo: { name, email },
    subject: `Richiesta dal sito: ${name}`,
    text: contactText(result.data),
  });

  try {
    await env.EMAIL.send(new EmailMessage(CONTACT_FROM, env.CONTACT_TO, raw));
  } catch (err) {
    console.error('Modulo di contatto: invio non riuscito', err);
    return json({ ok: false, error: 'send' }, 502);
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/event') {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      return recordEvent(request, env);
    }
    if (pathname === '/api/contact') {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      return sendContact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
