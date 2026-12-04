// Take the entry's screenshots: serve game/ on localhost, load each ?shot=
// scene in Chromium, and save a JPEG per scene into screenshots/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/makefun/shot-tools/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/hatch/workspace/makefun/space-exploration-entry/game';
const OUT = '/home/hatch/workspace/makefun/space-exploration-entry/screenshots';
const PORT = 8902;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0];
    const file = join(ROOT, decodeURIComponent(path));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const shots = [
  ['play', '1-play.jpg'],
  ['mine', '2-mine.jpg'],
  ['end', '3-end.jpg'],
  ['start', '4-start.jpg'],
];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (err) => console.log('PAGE ERROR:', String(err)));
page.on('console', (msg) => { if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text()); });
for (const [shot, file] of shots) {
  await page.goto(`http://127.0.0.1:${PORT}/?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => window.__shotState ?? null);
  console.log(shot, 'state:', JSON.stringify(state));
  await page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 88 });
  console.log(shot, '->', file);
}
await browser.close();
server.close();
console.log('done');
