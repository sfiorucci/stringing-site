// Mostra visite, clic su WhatsApp ed email inviate negli ultimi 30 giorni, letti dal database D1.
// Uso: npm run stats            (dati di produzione)
//      npm run stats -- --local (dati di `wrangler dev`)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const where = process.argv.includes('--local') ? '--local' : '--remote';

// Con --remote, `--file` fa un import e non restituisce le righe: passiamo la query
// con --command, senza i commenti (una riga che inizia con "--" verrebbe letta come opzione).
const sql = readFileSync(new URL('./stats.sql', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join(' ')
  .trim();

const out = execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'stringing-site', where, '--json', '--command', sql],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
const rows = JSON.parse(out).at(-1).results;

console.log(`\nUltimi 30 giorni (${where.slice(2)})`);
if (rows.length === 0) console.log('Nessun evento registrato.');
else console.table(rows);
