// dist/ içinde yalnızca güncelleyicinin kabul ettiği dosyalar olduğunu ve version.json'ın doğru olduğunu denetler.
// Kullanım: node scripts/check-dist.mjs [beklenen-sürüm]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ALLOWED = new Set(['html', 'js', 'css', 'json', 'svg', 'png', 'webp', 'jpg', 'ico', 'woff2', 'mp3', 'ogg', 'webmanifest', 'txt']);
const dist = 'dist';
const bad = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const rel = relative(dist, p).split('\\').join('/');
    const ext = n.includes('.') ? n.split('.').pop().toLowerCase() : '';
    if (n.startsWith('.') || !ALLOWED.has(ext) || rel.startsWith('guncelle/')) bad.push(rel);
  }
};
walk(dist);
if (bad.length) {
  console.error('Güncelleyicinin reddedeceği dosyalar:', bad);
  process.exit(1);
}
const v = JSON.parse(readFileSync(join(dist, 'version.json'), 'utf8'));
const want = process.argv[2];
if (want && v.version !== want) {
  console.error(`version.json sürümü ${v.version}, beklenen ${want}`);
  process.exit(1);
}
console.log(`dist tamam (v${v.version})`);
