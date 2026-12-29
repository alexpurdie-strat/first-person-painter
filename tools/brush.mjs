// node tools/brush.mjs stroke|full|input|perf   Uses the dev server on 5173. "stroke" and "full" step time exactly instead of waiting.
import { chromium } from 'playwright-core';
const what = process.argv[2], b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const open = async (o = {}, paused = true) => { const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, ...o }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 1200))); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto('http://localhost:5173/?settings'); await p.waitForFunction(() => window.__town, null, { timeout: 20000 });
  await p.evaluate((paused) => { const t = window.__town; document.getElementById('panel').open = false; t.paused = paused;
    t.wait = (s) => { for (let i = 0; i < s * 60; i++) { t.paint.idle = 0; t.paint.update(t.renderer, 1 / 60); } t.page.render(t.renderer, t.paint.a.texture); };
    t.path = (pts, speed = 22) => { for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / speed)); for (let k = 0; k < n; k++) { const f = (q) => [x + ((u - x) * q) / n, 1080 - y - ((v - y) * q) / n]; t.paint.stroke(...f(k), ...f(k + 1), t.settings.brush.size); t.paint.update(t.renderer, 1 / 60); } } t.page.render(t.renderer, t.paint.a.texture); };
    t.shot = () => { t.page.render(t.renderer, t.paint.a.texture); return document.getElementById('page').toDataURL('image/png'); }; }, paused); return p; };
const save = async (p, name) => { const d = await p.evaluate(() => window.__town.shot()); (await import('node:fs')).writeFileSync(`shots/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); };
if (what === 'stroke') { // the same stroke at four moments, side by side
  const p = await open(), d = await p.evaluate(async () => { const t = window.__town, c = document.createElement('canvas'), W = 760, H = 460; c.width = W * 2; c.height = H * 2; const g = c.getContext('2d');
    const grab = (i) => { t.page.render(t.renderer, t.paint.a.texture); g.drawImage(document.getElementById('page'), 640, 300, W, H, (i % 2) * W, (i >> 1) * H, W, H); };
    t.path([[700, 560], [900, 430], [1120, 600], [1330, 470]], 60); grab(0); t.wait(0.9); grab(1); t.wait(3.6); grab(2); t.path([[1010, 520], [1120, 600], [1330, 470]]); t.wait(4.5); grab(3); return c.toDataURL('image/png'); });
  (await import('node:fs')).writeFileSync('shots/step3_stroke.png', Buffer.from(d.split(',')[1], 'base64'));
} else if (what === 'full') {
  const p = await open(); await p.evaluate(() => { const t = window.__town, r = []; for (let y = 90, k = 0; y < 1010; y += 100, k++) r.push(k % 2 ? [1800, y] : [110, y + 12], k % 2 ? [110, y + 20] : [1800, y - 6]); t.path(r, 40); t.wait(4.5); t.path([[1000, 440], [1700, 460], [1690, 560], [1010, 640]], 30); t.wait(4.5); });
  await save(p, 'step3_full'); console.log('colored', await p.evaluate(() => window.__town.paint.measure(window.__town.renderer)));
} else if (what === 'input') { // real mouse with no button, and real touch drag, in real time
  const cover = (p) => p.evaluate(async () => { const P = window.__town.paint; while (P.counting) await new Promise((r) => setTimeout(r, 1)); return +(await P.measure(window.__town.renderer)).toFixed(3); });
  await Promise.all([(async () => { const p = await open({}, false), t = Date.now(); await p.mouse.move(400, 500); await p.mouse.move(1400, 520, { steps: 40 }); await p.waitForTimeout(30); console.log('mouse, 30 ms after stroke:', await cover(p), `stroke took ${Date.now() - t} ms`); await p.waitForTimeout(1200); console.log('mouse, 1.3 s after:', await cover(p));
    const f = await p.evaluate(() => new Promise((r) => { let n = 0; const s = performance.now(), k = () => (++n < 60 ? requestAnimationFrame(k) : r(Math.round(60000 / (performance.now() - s)))); requestAnimationFrame(k); })); console.log('live fps', f); })(),
  (async () => { const p = await open({ viewport: { width: 820, height: 1100 }, hasTouch: true, isMobile: true }, false), c = await p.context().newCDPSession(p); const e = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await e('touchStart', 150, 600); for (let i = 1; i <= 25; i++) await e('touchMove', 150 + i * 20, 600); await e('touchEnd'); await p.waitForTimeout(300); console.log('touch drag:', await cover(p)); await p.setViewportSize({ width: 1100, height: 820 }); await p.waitForTimeout(300); console.log('after rotating:', await cover(p)); })()]);
} else if (what === 'perf') for (const dpr of [1, 2]) {
  const p = await open({ deviceScaleFactor: dpr }); console.log(`dpr ${dpr}`, await p.evaluate(() => { const t = window.__town, g = t.renderer.getContext(), px = new Uint8Array(4), a = [];
    for (let i = 0; i < 90; i++) { const s = performance.now(); t.paint.stroke(300 + i * 9, 400, 320 + i * 9, 420, 46); t.paint.update(t.renderer, 1 / 60); t.page.render(t.renderer, t.paint.a.texture); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); a.push(performance.now() - s); } a.sort((x, y) => x - y); return { medianMs: +a[45].toFixed(2), p95Ms: +a[85].toFixed(2) }; })); await p.close();
}
if (what === 'speed') { // real mouse: a slow line, a sweep, and one stroke that speeds up then slows down
  const p = await open({}, false); await p.evaluate(() => { const P = window.__town.paint, f = P.stroke.bind(P); window.__r = []; P.stroke = (...a) => { window.__r.push(Math.round(a[5] ?? a[4])); f(...a); }; });
  const run = async (name, y, x1, speed) => { await p.mouse.move(0, 0); await p.evaluate(() => { document.getElementById('page').dispatchEvent(new PointerEvent('pointerleave')); window.__r = []; }); let x = 320; const t0 = Date.now(); let t = t0; await p.mouse.move(x, y); while (x < x1) { await p.waitForTimeout(6); const n = Date.now(); x += (speed((x - 320) / (x1 - 320)) * (n - t)) / 1000; t = n; await p.mouse.move(x, y); }
    const r = await p.evaluate(() => window.__r); console.log(name, `${Math.round(((x - 320) / (t - t0)) * 1000)} px/s, radius start ${r[0]} max ${Math.max(...r)} end ${r.at(-1)}`); };
  await run('slow', 960, 720, () => 160); await run('sweep', 300, 1700, () => 2200); await run('swell', 640, 1700, (q) => 200 + 1900 * Math.sin(Math.PI * Math.min(1, q)) ** 2);
  await p.waitForTimeout(3600); await p.screenshot({ path: 'shots/step3_speed.png' });
}
if (what === 'lines') { // the same slow strokes beside ink lines: old behaviour, new behaviour, then a sweep over the new one
  const { d, n } = await (await open()).evaluate(async () => { const t = window.__town, b = t.settings.brush, c = document.createElement('canvas'), W = 640, H = 420; c.width = W * 3; c.height = H; const g = c.getContext('2d'), n = [];
    const lay = (r) => { for (const pts of [[[190, 770], [190, 880]], [[108, 540], [165, 530], [165, 590], [115, 598]], [[290, 510], [345, 505], [345, 560]], [[70, 540], [82, 610]]]) for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i]; for (let k = 0; k < 20; k++) { t.paint.stroke(x + (u - x) * k / 20, 1080 - y - (v - y) * k / 20, x + (u - x) * (k + 1) / 20, 1080 - y - (v - y) * (k + 1) / 20, r); t.paint.update(t.renderer, 1 / 60); } } };
    const grab = async (i) => { t.page.render(t.renderer, t.paint.a.texture); g.drawImage(document.getElementById('page'), 0, 480, W, H, i * W, 0, W, H); while (t.paint.counting) await new Promise((r) => setTimeout(r, 1)); n.push(+(await t.paint.measure(t.renderer)).toFixed(4)); };
    b.slowLineBleed = 1; t.paint.clear(t.renderer); lay(20); t.wait(5); await grab(0); b.slowLineBleed = 0; t.paint.clear(t.renderer); lay(20); t.wait(5); await grab(1);
    t.paint.clear(t.renderer); lay(20); for (let k = 0; k < 20; k++) { t.paint.stroke(420 + k * 10, 200, 430 + k * 10, 200, 64); t.paint.update(t.renderer, 1 / 60); } t.wait(5); await grab(2); return { d: c.toDataURL(), n }; });
  (await import('node:fs')).writeFileSync('shots/step3_lines.png', Buffer.from(d.split(',')[1], 'base64')); console.log('covered: loose, careful, careful + sweep', n);
}
if (what === 'panel') { // every slider really changes its setting, and the panel never paints
  const p = await open({}, false); await p.evaluate(() => { document.getElementById('panel').open = true; });
  console.log('sliders', await p.evaluate(() => { const b = window.__town.settings.brush, was = JSON.stringify(b), n = document.querySelectorAll('#panel input'); let ok = 0; for (const i of n) { const k = JSON.stringify(b), v = i.value; i.value = v === i.min ? i.max : i.min; i.dispatchEvent(new Event('input')); ok += JSON.stringify(b) !== k; i.value = v; i.dispatchEvent(new Event('input')); } return `${ok}/${n.length} work, restored ${JSON.stringify(b) === was}`; }));
  await p.mouse.move(60, 900); await p.mouse.move(200, 960, { steps: 8 }); console.log('strokes from moving over panel:', await p.evaluate(() => window.__town.paint.queue.length));
  await p.mouse.move(500, 300); await p.mouse.move(1500, 560, { steps: 60 }); await p.waitForTimeout(1300); await p.screenshot({ path: 'shots/step3_panel.png' });
  await p.click('#clear'); await p.waitForTimeout(100); console.log('after New page:', await p.textContent('#done'));
}
await b.close();
