// Carica il listino corde dal database Neon dell'app rackets-db, al momento della build.
// L'utente NEON_STRINGS_URL può leggere solo alcune colonne della tabella "StringReel"
// (vedi README, sezione "Listino corde").
import { neon } from '@neondatabase/serverless';
import { listStrings, type ReelRow, type StringItem } from '../lib/strings';

export async function loadStrings(): Promise<StringItem[]> {
  const url: string | undefined = import.meta.env.NEON_STRINGS_URL;
  if (!url) {
    console.warn('[strings] NEON_STRINGS_URL non impostata: la sezione "Corde disponibili" non viene mostrata.');
    return [];
  }
  // Se il database non risponde la build fallisce di proposito: meglio lasciare online
  // la versione precedente che pubblicare un listino vuoto.
  const sql = neon(url);
  const rows = (await sql`
    SELECT brand, string, gauge, composition, size, "jobsStrung" FROM "StringReel"
  `) as ReelRow[];
  return listStrings(rows);
}
