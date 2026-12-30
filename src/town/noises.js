// The sounds that are made of noise: the room's echo, and the wind. Runs beside the game (as a worker) and hands back plain samples.
const r = Math.random;
function noises(rate) {
    const B = {}, make = (s, f, n = 1) => [...Array(n)].map((_, c) => { const d = new Float32Array(Math.ceil(s * rate)); f(d, c); return d; }), loop = (d) => { const n = Math.floor(rate * 0.4), L = d.length - n; for (let i = 0; i < n; i++) { const t = i / n; d[i] = d[i] * Math.sqrt(t) + d[L + i] * Math.sqrt(1 - t); } }; // the end is folded into the beginning, so it goes round without a seam
    // a soft room, darker the longer it rings
    B.room = make(2.7, (d) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / rate, k = Math.exp(-t * 5.2) * 0.62 + 0.05; y += ((r() * 2 - 1) - y) * k; d[i] = y * Math.exp(-t * 2.3) * Math.min(1, t / 0.012); } }, 2);
    B.pink = make(9, (d) => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; d[i] = (a + b + c + w * 0.1848) * 0.11; } loop(d); }, 2);
    return B;
}
onmessage = (e) => { const B = noises(e.data), all = []; const dig = (v) => (v instanceof Float32Array ? all.push(v.buffer) : Object.values(v).forEach(dig)); dig(B); postMessage(B, all); };
