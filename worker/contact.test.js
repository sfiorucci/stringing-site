import { describe, expect, it } from 'vitest';
import { buildMime, contactText, encodeHeader, validateContact } from './contact.js';

const valid = { name: 'Mario Rossi', email: 'mario@example.com', message: 'Vorrei incordare la mia racchetta.' };

describe('validateContact', () => {
  it('accetta un messaggio valido e ripulisce gli spazi', () => {
    const result = validateContact({ name: '  Mario   Rossi ', email: ' mario@example.com ', message: ' Ciao!\r\nVorrei incordare. ' });
    expect(result).toEqual({
      ok: true,
      data: { name: 'Mario Rossi', email: 'mario@example.com', message: 'Ciao!\nVorrei incordare.' },
    });
  });

  it('scarta i messaggi con il campo trappola compilato', () => {
    expect(validateContact({ ...valid, website: 'http://spam.example' })).toEqual({ ok: false, error: 'spam' });
  });

  it('richiede il nome', () => {
    expect(validateContact({ ...valid, name: '   ' })).toEqual({ ok: false, error: 'name' });
    expect(validateContact({ ...valid, name: 'x'.repeat(101) })).toEqual({ ok: false, error: 'name' });
  });

  it('richiede un indirizzo email valido, senza caratteri da header', () => {
    for (const email of ['', 'mario', 'mario@', 'mario@example', 'ma rio@example.com', 'mario@example.com\r\nBcc: x@y.it']) {
      expect(validateContact({ ...valid, email })).toEqual({ ok: false, error: 'email' });
    }
  });

  it('richiede un messaggio tra 10 e 3000 caratteri', () => {
    expect(validateContact({ ...valid, message: 'Ciao' })).toEqual({ ok: false, error: 'message' });
    expect(validateContact({ ...valid, message: 'x'.repeat(3001) })).toEqual({ ok: false, error: 'message' });
  });

  it('gestisce input mancante o di tipo sbagliato', () => {
    expect(validateContact(null).ok).toBe(false);
    expect(validateContact({ name: 1, email: [], message: {} }).ok).toBe(false);
  });
});

describe('encodeHeader', () => {
  it('lascia invariato il testo ASCII', () => {
    expect(encodeHeader('Richiesta dal sito')).toBe('Richiesta dal sito');
  });

  it('codifica in base64 UTF-8 il testo con accenti', () => {
    expect(encodeHeader('Niccolò')).toBe(`=?UTF-8?B?${Buffer.from('Niccolò').toString('base64')}?=`);
  });
});

describe('buildMime', () => {
  const raw = buildMime({
    from: 'modulo@incordaturapistoia.it',
    fromName: 'Sito incordaturapistoia.it',
    to: 'io@example.com',
    replyTo: { name: 'Niccolò "Nico" Rossi', email: 'nico@example.com' },
    subject: 'Richiesta dal sito: Niccolò',
    text: 'Ciao, è un test.\nSeconda riga.',
    date: new Date('2026-12-01T10:00:00Z'),
    messageId: '<test@incordaturapistoia.it>',
  });
  const [head, body] = raw.split('\r\n\r\n');

  it('contiene gli header richiesti', () => {
    expect(head.split('\r\n')).toEqual([
      'From: "Sito incordaturapistoia.it" <modulo@incordaturapistoia.it>',
      'To: <io@example.com>',
      `Reply-To: ${encodeHeader('Niccolò "Nico" Rossi')} <nico@example.com>`,
      `Subject: ${encodeHeader('Richiesta dal sito: Niccolò')}`,
      'Date: Tue, 01 Dec 2026 10:00:00 GMT',
      'Message-ID: <test@incordaturapistoia.it>',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
    ]);
  });

  it('codifica il corpo in base64, a righe di massimo 76 caratteri', () => {
    expect(Buffer.from(body.replace(/\r\n/g, ''), 'base64').toString('utf8')).toBe('Ciao, è un test.\nSeconda riga.');
    expect(body.split('\r\n').every((line) => line.length <= 76)).toBe(true);
  });

  it('toglie le virgolette dai nomi ASCII', () => {
    const ascii = buildMime({ ...{ from: 'a@b.it', fromName: 'A', to: 'c@d.it', subject: 's', text: 't' }, replyTo: { name: 'Mario "M" Rossi', email: 'm@r.it' } });
    expect(ascii).toContain('Reply-To: "Mario M Rossi" <m@r.it>');
  });
});

describe('contactText', () => {
  it('riporta nome, email e messaggio', () => {
    const text = contactText(valid);
    expect(text).toContain('Nome: Mario Rossi');
    expect(text).toContain('Email: mario@example.com');
    expect(text).toContain('Vorrei incordare la mia racchetta.');
  });
});
