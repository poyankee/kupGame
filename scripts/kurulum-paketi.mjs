// Tek seferlik kurulum paketi: ev klasörüne açılınca her şey yerine oturur.
//   <site-klasoru>/      ← dist + .htaccess + guncelle/
//   kup-guncelleyici/    ← lib.php + config.example.php
// Kullanım: npm run build && node scripts/kurulum-paketi.mjs kup.siten.com [cikti-klasoru]
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const site = process.argv[2];
if (!site || !/^[A-Za-z0-9.-]+$/.test(site)) { console.error('Kullanım: node scripts/kurulum-paketi.mjs kup.siten.com'); process.exit(1); }
const outDir = resolve(process.argv[3] || 'out');
const v = JSON.parse(readFileSync('dist/version.json', 'utf8')).version;
execSync('node scripts/check-dist.mjs', { stdio: 'inherit' });

const work = resolve('.kurulum-tmp');
rmSync(work, { recursive: true, force: true });
mkdirSync(`${work}/${site}`, { recursive: true });
mkdirSync(`${work}/kup-guncelleyici`, { recursive: true });
cpSync('dist', `${work}/${site}`, { recursive: true });
cpSync('server/public', `${work}/${site}`, { recursive: true });
cpSync('server/private/lib.php', `${work}/kup-guncelleyici/lib.php`);
cpSync('server/private/config.example.php', `${work}/kup-guncelleyici/config.example.php`);
cpSync('server/KURULUM.md', `${work}/KURULUM.md`);
mkdirSync(outDir, { recursive: true });
const zip = `${outDir}/kurulum-${site}-v${v}.zip`;
rmSync(zip, { force: true });
execSync(`zip -qr -X "${zip}" "${site}" kup-guncelleyici KURULUM.md`, { cwd: work });
rmSync(work, { recursive: true, force: true });
console.log(zip);
