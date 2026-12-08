// Tasarım kontrolü için ekran görüntüleri: iki tema × telefon/akıllı tahta × (ana sayfa, M1).
// Kullanım: npm run build && node scripts/screenshots.mjs [çıktı-klasörü]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import net from 'node:net';

const out = process.argv[2] || 'screenshots';
mkdirSync(out, { recursive: true });
const PORT = 4178;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const portOpen = () => new Promise((res) => { const so = net.connect(PORT, '127.0.0.1', () => { so.end(); res(true); }); so.on('error', () => res(false)); });
for (let i = 0; i < 80 && !(await portOpen()); i++) await wait(250);

// Örnek yapı: kale + birkaç renkli küp (kup.workshop.v1)
const castle = [];
const put = (x, y, z, c) => castle.push({ x, y, z, color: c });
for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) if (x === 1 || x === 4 || z === 1 || z === 4) { put(x, 0, z, 4); put(x, 1, z, 1); }
put(1, 2, 1, 3); put(4, 2, 1, 3); put(1, 2, 4, 5); put(4, 2, 4, 5); put(2, 0, 2, 2); put(3, 0, 3, 6);

const shots = [
  { name: 'tablet', viewport: { width: 1280, height: 800 }, scale: 1 },
  { name: 'telefon', viewport: { width: 390, height: 844 }, scale: 2 },
  { name: 'tahta', viewport: { width: 1920, height: 1080 }, scale: 1 },
];
const themes = ['night', 'day'];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const s of shots) {
  for (const theme of themes) {
    const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: s.scale, hasTouch: s.name === 'telefon' });
    await ctx.addInitScript(([theme, castle]) => {
      localStorage.setItem('kup.game.v1', JSON.stringify({ state: { theme, themeChosen: true, nickname: 'KüpCanavarı', avatar: 1, xp: 180, tipsSeen: ['m1'], badges: ['architect'], progress: { m1: { pct: 50, stars: 2 } }, claimed: [] }, version: 0 }));
      localStorage.setItem('kup.workshop.v1', JSON.stringify({ state: { structure: { w: 6, d: 6, voxels: castle }, color: 1, gravity: true, colored: false, countedTop: true }, version: 0 }));
    }, [theme, castle]);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`http://127.0.0.1:${PORT}/#/`);
    await wait(2500);
    await page.screenshot({ path: `${out}/ana-sayfa-${s.name}-${theme}.png` });
    await page.goto(`http://127.0.0.1:${PORT}/#/atolye`);
    await wait(2500);
    await page.screenshot({ path: `${out}/atolye-${s.name}-${theme}.png` });
    if (errors.length) console.log(s.name, theme, 'HATALAR:', errors.slice(0, 5));
    await ctx.close();
  }
}
await browser.close();
server.kill();
console.log('tamam:', out);
