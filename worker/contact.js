// Modulo di contatto: validazione dei campi e costruzione dell'email (MIME).
// Funzioni pure, senza dipendenze da Cloudflare, per poterle testare con Vitest.

export const LIMITS = { name: 100, email: 254, message: 3000, minMessage: 10 };

// Volutamente semplice ma severa: niente spazi, a capo o caratteri che potrebbero
// finire negli header dell'email.
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/**
 * Controlla i campi inviati dal modulo.
 * @returns {{ ok: true, data: { name: string, email: string, message: string } } | { ok: false, error: string }}
 */
export function validateContact(input) {
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = str(input?.name).replace(/\s+/g, ' ');
  const email = str(input?.email);
  const message = str(input?.message).replace(/\r\n?/g, '\n');

  // Campo trappola: invisibile alle persone, i bot spesso lo compilano.
  if (str(input?.website)) return { ok: false, error: 'spam' };

  if (!name || name.length > LIMITS.name) return { ok: false, error: 'name' };
  if (email.length > LIMITS.email || !EMAIL.test(email)) return { ok: false, error: 'email' };
  if (message.length < LIMITS.minMessage || message.length > LIMITS.message) return { ok: false, error: 'message' };

  return { ok: true, data: { name, email, message } };
}

/** Codifica UTF-8 → base64, adatta sia a Workers sia a Node. */
function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** Header con caratteri non ASCII secondo RFC 2047 (=?UTF-8?B?...?=). */
export function encodeHeader(text) {
  return /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${base64(text)}?=`;
}

/** Nome visualizzato in un indirizzo: tra virgolette se ASCII, altrimenti codificato. */
function displayName(name) {
  return /^[\x20-\x7e]*$/.test(name) ? `"${name.replace(/["\\]/g, '')}"` : encodeHeader(name);
}

/**
 * Costruisce l'email grezza (text/plain, UTF-8, base64) da passare a EmailMessage.
 * @param {{ from: string, fromName: string, to: string, replyTo: { name: string, email: string },
 *           subject: string, text: string, date?: Date, messageId?: string }} mail
 */
export function buildMime(mail) {
  const date = mail.date ?? new Date();
  const domain = mail.from.split('@')[1];
  const messageId = mail.messageId ?? `<${crypto.randomUUID()}@${domain}>`;
  const body = base64(mail.text).replace(/.{1,76}/g, '$&\r\n');

  return [
    `From: ${displayName(mail.fromName)} <${mail.from}>`,
    `To: <${mail.to}>`,
    `Reply-To: ${displayName(mail.replyTo.name)} <${mail.replyTo.email}>`,
    `Subject: ${encodeHeader(mail.subject)}`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: ${messageId}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');
}

/** Testo dell'email che ricevo io. */
export function contactText({ name, email, message }) {
  return [
    `Nuovo messaggio dal modulo di contatto di incordaturapistoia.it`,
    '',
    `Nome: ${name}`,
    `Email: ${email}`,
    '',
    message,
    '',
    '—',
    'Rispondi a questa email per scrivere direttamente a chi ti ha contattato.',
  ].join('\n');
}
