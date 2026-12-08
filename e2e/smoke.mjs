// Duman testi: dokunma = ekle, sürükleme = döndür, hazır görünüm, paylaşım linki.
// Kullanım: npm run build && node e2e/smoke.mjs [ekran-görüntüsü-klasörü]
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import net from 'node:net';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const out = process.argv[2] || 'test-results';
mkdirSync(out, { recursive: true });
const PORT = 4179;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const portOpen = () => new Promise((res) => { const so = net.connect(PORT, '127.0.0.1', () => { so.end(); res(true); }); so.on('error', () => res(false)); });
for (let i = 0; i < 80 && !(await portOpen()); i++) await wait(250);
const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? '✓' : '✗'} ${name} ${extra}`); if (!ok) failed++; };

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('init')) {
      sessionStorage.setItem('init', '1');
      localStorage.setItem('kup.game.v1', JSON.stringify({ state: { tipsSeen: ['m1'], sound: false }, version: 0 }));
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/#/atolye`);
  await wait(1500);
  const count = async () => Number(await page.locator('.counter b').textContent());
  check('başlangıçta 0 küp', (await count()) === 0);

  const box = await page.locator('.ws-stage canvas').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2 + 40;
  await page.mouse.click(cx, cy);
  await wait(400);
  check('kısa tık küp ekler', (await count()) === 1, `(${await count()})`);

  await page.mouse.click(cx, cy);
  await wait(400);
  check('aynı yere tık → üstüne ekler (yerçekimi)', (await count()) === 2);

  // sürükleme: döndürür, eklemez
  await page.mouse.move(cx + 150, cy);
  await page.mouse.down();
  for (let i = 0; i < 10; i++) await page.mouse.move(cx + 150 - i * 20, cy + i * 3);
  await page.mouse.up();
  await wait(300);
  check('sürükleme küp eklemez', (await count()) === 2);

  // geri al / yinele
  await page.keyboard.press('Control+z');
  await wait(100);
  check('Ctrl+Z geri alır', (await count()) === 1);
  await page.keyboard.press('Control+y');
  await wait(100);
  check('Ctrl+Y yineler', (await count()) === 2);

  // klavye ile ekle
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press(' ');
  await wait(200);
  check('Boşluk tuşu ekler', (await count()) === 3);

  // Önden görünüm
  await page.locator('.cambar button', { hasText: 'Önden' }).click();
  await wait(1000);
  check('Önden düğmesi görünüm kartını vurgular', (await page.locator('.viewcard.is-active').count()) === 1);
  await page.locator('.ws-stage').screenshot({ path: `${out}/onden-sahne.png` });
  await page.locator('.viewcard.is-active').screenshot({ path: `${out}/onden-panel.png` });

  // Üstten
  await page.locator('.cambar button', { hasText: 'Üstten' }).click();
  await wait(1000);
  await page.locator('.ws-stage').screenshot({ path: `${out}/ustten-sahne.png` });

  // Paylaş
  await page.locator('button[aria-label="Paylaş"]').click();
  const url = await page.locator('#share-url').inputValue();
  check('paylaşım linki üretildi', url.includes('#/atolye?y='));
  await page.keyboard.press('Escape');

  const page2 = await ctx.newPage();
  await page2.goto(`http://127.0.0.1:${PORT}/#/`);
  await page2.evaluate(() => localStorage.removeItem('kup.workshop.v1'));
  await page2.goto(url);
  await wait(1500);
  check('paylaşılan link aynı yapıyı yükler', Number(await page2.locator('.counter b').textContent()) === 3);

  check('sayfa hatası yok', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
