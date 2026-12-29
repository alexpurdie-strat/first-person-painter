// node tools/shot.mjs name 1920x1080 820x1100 ...   One browser, every size in parallel.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
const [name = 'shot', ...sizes] = process.argv.slice(2);
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all((sizes.length ? sizes : ['1920x1080']).map(async (sz) => {
  const [width, height] = sz.split('x').map(Number), p = await b.newPage({ viewport: { width, height } });
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(sz, m.type(), m.text().slice(0, 900))); p.on('pageerror', (e) => console.log(sz, 'pageerror', e.message));
  await p.goto(server.resolvedUrls.local[0]); await p.waitForFunction(() => window.__town, null, { timeout: 30000 });
  console.log(sz, JSON.stringify(await p.evaluate(() => ({ ...window.__town, settings: undefined }))));
  await p.screenshot({ path: `shots/${name}_${sz}.png` });
  if (sz === '1920x1080') await p.screenshot({ path: `shots/${name}_crop.png`, clip: { x: 760, y: 340, width: 760, height: 460 } });
}));
await b.close(); await server.close();
