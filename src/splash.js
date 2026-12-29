// A small puddle of watercolor to sit behind on-screen text: ragged edge, darker rim, uneven pigment and a few stray drops.
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
const fbm = (x, y) => noise(x, y) * 0.53 + noise(x * 2.1 + 7, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3) * 0.13 + noise(x * 9, y * 9) * 0.07, step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const DROPS = [[0.06, 0.24, 0.03], [0.93, 0.2, 0.038], [0.965, 0.38, 0.016], [0.88, 0.88, 0.028], [0.1, 0.84, 0.036], [0.045, 0.7, 0.015], [0.7, 0.06, 0.02]];
export function splash(light = [196, 228, 222], deep = [74, 158, 160]) {
  const W = 520, H = 220, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / H, v = y / H, a = W / H, n = fbm(u * 4.2, v * 4.2) - 0.5, dx = Math.abs(u - a / 2) / (a * 0.41), dy = Math.abs(v - 0.5) / 0.35; let e = (1 - (dx ** 2.8 + dy ** 2.8) ** (1 / 2.8)) * 0.35 + n * 0.17; // how far inside the wash, in heights
    for (const [px, py, r] of DROPS) e = Math.max(e, r - Math.hypot(u - px * a, v - py) + n * 0.02);
    const on = step(0, 0.012, e), rim = on * (1 - step(0.008, 0.045, e)), pool = step(0.42, 0.72, fbm(u * 2.4 + 9, v * 2.4 + 4)), grain = noise(x * 0.55, y * 0.55) - 0.5, k = Math.min(1, Math.max(0, rim * 0.62 + pool * 0.3 + grain * 0.12)), i = (y * W + x) * 4;
    for (let q = 0; q < 3; q++) d[i + q] = light[q] + (deep[q] - light[q]) * k; d[i + 3] = 255 * on * (0.93 + 0.07 * rim + grain * 0.06);
  }
  g.putImageData(im, 0, 0); return `url(${c.toDataURL()})`;
}
