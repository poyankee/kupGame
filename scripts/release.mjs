// Yeni sürüm yayınlar: sürümü artırır, CHANGELOG'daki [Yayınlanmadı] bölümünü sürüme çevirir,
// commit + etiket (vX.Y.Z) oluşturur ve gönderir. GitHub Actions (release.yml) gerisini yapar.
// Kullanım: npm run release -- patch|minor|major|X.Y.Z
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const arg = process.argv[2] || 'patch';

if (sh('git status --porcelain')) {
  console.error('Önce değişiklikleri commit et: çalışma alanı temiz değil.');
  process.exit(1);
}
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const next = /^\d+\.\d+\.\d+$/.test(arg) ? arg
  : arg === 'major' ? `${ma + 1}.0.0` : arg === 'minor' ? `${ma}.${mi + 1}.0` : arg === 'patch' ? `${ma}.${mi}.${pa + 1}` : null;
if (!next) { console.error('Kullanım: npm run release -- patch|minor|major|X.Y.Z'); process.exit(1); }

const log = readFileSync('CHANGELOG.md', 'utf8');
const m = log.match(/## \[Yayınlanmadı\]\n([\s\S]*?)(?=\n## \[|$)/);
if (!m || !m[1].trim()) { console.error('CHANGELOG.md içinde [Yayınlanmadı] bölümü boş. Önce sürüm notlarını yaz.'); process.exit(1); }
const date = new Date().toISOString().slice(0, 10);
writeFileSync('CHANGELOG.md', log.replace('## [Yayınlanmadı]\n', `## [Yayınlanmadı]\n\n## [${next}] - ${date}\n`));

pkg.version = next;
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
lock.version = next;
if (lock.packages?.['']) lock.packages[''].version = next;
writeFileSync('package-lock.json', JSON.stringify(lock, null, 2) + '\n');

const branch = sh('git rev-parse --abbrev-ref HEAD');
sh('git add package.json package-lock.json CHANGELOG.md');
sh(`git commit -m "Sürüm v${next}"`);
sh(`git tag -a v${next} -m "v${next}"`);
console.log(`v${next} hazır. Gönderiliyor (${branch} + etiket)…`);
execSync(`git push origin ${branch}`, { stdio: 'inherit' });
execSync(`git push origin v${next}`, { stdio: 'inherit' });
console.log('Tamam. GitHub Actions sürümü derleyip yayınlayacak; site 15 dakika içinde kendini güncelleyecek.');
