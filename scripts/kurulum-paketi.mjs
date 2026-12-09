// Tek seferlik kurulum paketi: ev klasörüne açılınca her şey yerine oturur.
//   <site-klasoru>/      ← dist + .htaccess + guncelle/
//   kup-guncelleyici/    ← lib.php + config.example.php
// Kullanım: npm run build && node scripts/kurulum-paketi.mjs kup.siten.com [cikti-klasoru] [--sadece-sunucu]
//   --sadece-sunucu: uygulamayı (dist) koymaz; yalnızca .htaccess, guncelle/ ve kup-guncelleyici/ (elle güncelleme için)
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const onlyServer = process.argv.includes('--sadece-sunucu');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const site = args[0];
if (!site || !/^[A-Za-z0-9.-]+$/.test(site)) { console.error('Kullanım: node scripts/kurulum-paketi.mjs kup.siten.com'); process.exit(1); }
const outDir = resolve(args[1] || 'out');
const v = JSON.parse(readFileSync('dist/version.json', 'utf8')).version;
execSync('node scripts/check-dist.mjs', { stdio: 'inherit' });

const work = resolve('.kurulum-tmp');
rmSync(work, { recursive: true, force: true });
mkdirSync(`${work}/${site}`, { recursive: true });
mkdirSync(`${work}/kup-guncelleyici`, { recursive: true });
if (!onlyServer) cpSync('dist', `${work}/${site}`, { recursive: true });
cpSync('server/public', `${work}/${site}`, { recursive: true });
cpSync('server/private/lib.php', `${work}/kup-guncelleyici/lib.php`);
cpSync('server/private/config.example.php', `${work}/kup-guncelleyici/config.example.php`);
cpSync('server/KURULUM.md', `${work}/KURULUM.md`);
mkdirSync(outDir, { recursive: true });
const zip = onlyServer ? `${outDir}/sunucu-guncelleme-${site}-v${v}.zip` : `${outDir}/kurulum-${site}-v${v}.zip`;
rmSync(zip, { force: true });
execSync(`zip -qr -X "${zip}" "${site}" kup-guncelleyici KURULUM.md`, { cwd: work });
rmSync(work, { recursive: true, force: true });
console.log(zip);
