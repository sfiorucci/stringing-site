// Genera favicon.ico e apple-touch-icon.png da public/favicon.svg.
// Uso: node scripts/build-icons.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url));
const png = (size) =>
  sharp(svg, { density: 72 * (size / 64) * 4 }).resize(size, size).png().toBuffer();

// Icona iPhone: iOS arrotonda da solo gli angoli, quindi niente angoli trasparenti.
const appleSvg = Buffer.from(svg.toString().replace('rx="14"', 'rx="0"'));
await writeFile(
  new URL('../public/apple-touch-icon.png', import.meta.url),
  await sharp(appleSvg, { density: 72 * (180 / 64) * 4 }).resize(180, 180).png().toBuffer(),
);

// ICO con PNG incorporati (16, 32, 48).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(s)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const entries = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0);
  e.writeUInt8(s, 1);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(images[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += images[i].length;
  return e;
});
await writeFile(
  new URL('../public/favicon.ico', import.meta.url),
  Buffer.concat([header, ...entries, ...images]),
);
console.log('favicon.ico e apple-touch-icon.png generati');
