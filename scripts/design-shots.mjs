// Tasarım için tüm ekranların ve durumların görüntüleri (bir kerelik envanter).
// Kullanım: npm run build && node scripts/design-shots.mjs [çıktı-klasörü]
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import net from 'node:net';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const out = process.argv[2] || 'tasarim/ekranlar';
mkdirSync(out, { recursive: true });
const PORT = 4183;
const BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const portOpen = () => new Promise((res) => { const so = net.connect(PORT, '127.0.0.1', () => { so.end(); res(true); }); so.on('error', () => res(false)); });
for (let i = 0; i < 80 && !(await portOpen()); i++) await wait(250);

const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await pw.chromium.launch({ args: GL });

const castle = [];
const put = (x, y, z, c) => castle.push({ x, y, z, color: c });
for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) if (x === 1 || x === 4 || z === 1 || z === 4) { put(x, 0, z, 4); put(x, 1, z, 1); }
put(1, 2, 1, 3); put(4, 2, 1, 3); put(1, 2, 4, 5); put(4, 2, 4, 5); put(2, 0, 2, 2); put(3, 0, 3, 6);

const SIZES = {
  'tablet-yatay': { viewport: { width: 1180, height: 820 }, scale: 2, touch: true },
  'tablet-dikey': { viewport: { width: 820, height: 1180 }, scale: 2, touch: true },
  telefon: { viewport: { width: 390, height: 844 }, scale: 2, touch: true },
  'akilli-tahta': { viewport: { width: 1920, height: 1080 }, scale: 1, touch: false },
};

async function open(size, theme, { game = {}, workshop, presentation = false } = {}) {
  const s = SIZES[size];
  const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: s.scale, hasTouch: s.touch });
  await ctx.addInitScript(([theme, game, workshop, presentation]) => {
    if (sessionStorage.getItem('init')) return;
    sessionStorage.setItem('init', '1');
    localStorage.clear();
    localStorage.setItem('kup.game.v1', JSON.stringify({ state: { theme, themeChosen: true, presentation, sound: false, nickname: 'KüpCanavarı', avatar: 1, xp: 180, tipsSeen: ['m1'], badges: ['architect'], progress: { m1: { pct: 50, stars: 2 } }, claimed: [], ...game }, version: 0 }));
    if (workshop) localStorage.setItem('kup.workshop.v1', JSON.stringify({ state: workshop, version: 0 }));
  }, [theme, game, workshop, presentation]);
  const page = await ctx.newPage();
  return { ctx, page };
}

const filled = { structure: { w: 6, d: 6, voxels: castle }, color: 1, gravity: true };
let n = 0;
const shot = async (page, name, theme, size) => {
  n++;
  const file = `${out}/${String(n).padStart(2, '0')}-${name}-${size}-${theme === 'night' ? 'gece' : 'gunduz'}.png`;
  await page.screenshot({ path: file });
};

for (const theme of ['night', 'day']) {
  // 1) Ana ekranlar: her boyutta
  for (const size of Object.keys(SIZES)) {
    let { ctx, page } = await open(size, theme, { workshop: filled });
    await page.goto(`${BASE}/#/`); await wait(2200);
    await shot(page, 'ana-sayfa', theme, size);
    await page.goto(`${BASE}/#/atolye`); await wait(2200);
    await shot(page, 'atolye', theme, size);
    await ctx.close();
  }

  // 2) Telefon sekmeleri
  {
    const { ctx, page } = await open('telefon', theme, { workshop: filled });
    await page.goto(`${BASE}/#/atolye`); await wait(2000);
    await page.getByRole('tab', { name: 'Kamera' }).click(); await wait(300);
    await shot(page, 'atolye-sekme-kamera', theme, 'telefon');
    await page.getByRole('tab', { name: 'Ayarlar' }).click(); await wait(300);
    await shot(page, 'atolye-sekme-ayarlar', theme, 'telefon');
    await ctx.close();
  }

  // 3) Ayrıntılı durumlar: tablet yatay
  const T = 'tablet-yatay';
  {
    const { ctx, page } = await open(T, theme, { game: { nickname: '', avatar: 0, xp: 0, badges: [], progress: {}, tipsSeen: [] } });
    await page.goto(`${BASE}/#/`); await wait(2000);
    await shot(page, 'ana-sayfa-yeni-kullanici', theme, T);
    await page.goto(`${BASE}/#/atolye`); await wait(2000);
    await shot(page, 'atolye-bos-ipucu-balonu', theme, T);
    await page.locator('button[aria-label="Profil"]').click(); await wait(500);
    await shot(page, 'profil-penceresi', theme, T);
    await ctx.close();
  }
  {
    const { ctx, page } = await open(T, theme, { workshop: filled });
    await page.goto(`${BASE}/#/atolye`); await wait(2000);
    const box = await page.locator('.ws-stage canvas').boundingBox();
    // hayalet küp (fare ile üzerine gelince)
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.72); await wait(400);
    await shot(page, 'atolye-hayalet-kup', theme, T);
    await page.locator('.seg button', { hasText: 'Sil' }).click();
    await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.45); await wait(400);
    await shot(page, 'atolye-sil-araci', theme, T);
    await page.locator('.seg button', { hasText: 'Ekle' }).click();
    await page.mouse.move(5, 5);
    await page.locator('.cambar button', { hasText: 'Önden' }).click(); await wait(1000);
    await shot(page, 'atolye-onden-gorunum', theme, T);
    await page.locator('.cambar button', { hasText: 'Üstten' }).click(); await wait(1000);
    await shot(page, 'atolye-ustten-gorunum', theme, T);
    await page.locator('.cambar button', { hasText: 'İzometrik' }).click(); await wait(900);
    await page.locator('.side-head .btn').click(); await wait(500);
    await page.locator('.flip').nth(0).click(); await wait(600);
    await shot(page, 'atolye-gorunumler-gizli', theme, T);
    await page.locator('.side-head .btn').click(); await wait(300);
    await page.locator('.side-settings summary').click();
    for (const label of ['Renkli görünüm', 'Arkadan', 'Alttan']) await page.locator('.switch', { hasText: label }).first().click();
    await wait(400);
    await shot(page, 'atolye-renkli-ve-ayarlar', theme, T);
    await page.locator('button[aria-label="Örnek yapılar"]').click(); await wait(500);
    await shot(page, 'ornek-yapilar-penceresi', theme, T);
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Kaydet"]').click(); await wait(300);
    await page.locator('#sname').fill('Uzay üssü'); await wait(200);
    await shot(page, 'kaydet-penceresi', theme, T);
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Paylaş"]').click(); await wait(400);
    await shot(page, 'paylas-penceresi', theme, T);
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Temizle"]').click(); await wait(400);
    await shot(page, 'temizle-onayi', theme, T);
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Fotoğraf"]').click();
    await page.getByRole('button', { name: 'Uzay' }).click(); await wait(600);
    await shot(page, 'fotograf-modu', theme, T);
    await ctx.close();
  }
  {
    // Kutlamalar: 5. küp → +XP, "Mimar" rozeti ve seviye atlama
    const { ctx, page } = await open(T, theme, { game: { xp: 40, badges: [], claimed: [] }, workshop: { structure: { w: 6, d: 6, voxels: castle.slice(0, 4).map((v, i) => ({ ...v, x: i, y: 0, z: 5 })) }, gravity: true } });
    await page.goto(`${BASE}/#/atolye`); await wait(2000);
    const box = await page.locator('.ws-stage canvas').boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.45); await wait(350);
    await shot(page, 'kutlama-xp-rozet-seviye', theme, T);
    await ctx.close();
  }
  {
    const { ctx, page } = await open('akilli-tahta', theme, { workshop: filled, presentation: true });
    await page.goto(`${BASE}/#/atolye`); await wait(2200);
    await shot(page, 'sunum-modu', theme, 'akilli-tahta');
    await page.goto(`${BASE}/#/yok-boyle-sayfa`); await wait(600);
    await shot(page, 'sayfa-bulunamadi', theme, 'akilli-tahta');
    await ctx.close();
  }
  {
    const nogl = await pw.chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis', '--disable-gpu'] });
    const ctx = await nogl.newContext({ viewport: SIZES[T].viewport, deviceScaleFactor: 2 });
    await ctx.addInitScript((theme) => localStorage.setItem('kup.game.v1', JSON.stringify({ state: { theme, themeChosen: true, tipsSeen: ['m1'] }, version: 0 })), theme);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#/atolye`); await wait(800);
    await shot(page, 'webgl-yok-uyarisi', theme, T);
    await nogl.close();
  }
}

await browser.close();
server.kill();
console.log(`${n} görüntü →`, out);
