// Mostra visite e clic su WhatsApp degli ultimi 30 giorni, letti dal database D1.
// Uso: npm run stats            (dati di produzione)
//      npm run stats -- --local (dati di `wrangler dev`)
import { execFileSync } from 'node:child_process';

const where = process.argv.includes('--local') ? '--local' : '--remote';
const out = execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'stringing-site', where, '--json', '--file', 'scripts/stats.sql'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
const rows = JSON.parse(out).at(-1).results;

console.log(`\nUltimi 30 giorni (${where.slice(2)})`);
if (rows.length === 0) console.log('Nessun evento registrato.');
else console.table(rows);
