// How a new way arrives in a place you have already painted. The wall as it was and the wall as it will be both stand there for a moment, and trade places round the opening.
//   wait  the paint lifts, the pen draws the opening, and it stays bare paper until you come and look; then the color runs back in (this is the one that was chosen)
//   draw  the same, without waiting               soak  the wall goes wet and the opening soaks through it               now  it is simply there
// Any number can be on their way or waiting at once, several of them in the same place.
import { GATES } from './passes.js';
const run = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, PATCH = 3.9, FAR = 8.5, NEAR = 7.2; // how far round it goes bare, how far the shapes may change, how close you come before the color runs in
export const WAYS = ['now', 'soak', 'draw', 'wait'];
export class Arrivals {
  constructor() { this.list = []; this.lit = new Set(); }
  // was, now: the two versions of the place. ways: the openings that are new in it. done: when all is painted again.
  add(style, was, now, ways, done) { const pair = { was, left: ways.length, done }; for (const s of ways) this.list.push({ style, pair, now, s, t: 0, seen: null, cut: -9, up: -9, fill: -9 }); this.show(); }
  // The same place is built once more: what still waits there goes on waiting in the new version.
  pass(was, now) { for (const a of this.list) if (a.now === was) { this.change(a.pair); a.now = now; } }
  change(pair) { pair.was?.drop(); pair.was = null; }
  update(dt, pos, yaw, land, plants) {
    for (const a of [...this.list]) { a.t += dt; const { t, s, style } = a; let over;
      if (style === 'soak') { a.cut = -0.6 + run(t, 0.2, 2.9) * (FAR + 0.6); a.up = Math.min(PATCH, a.cut + 1.1); a.fill = -0.6 + run(t, 1.0, 4.0) * (PATCH + 2.2); over = t > 4; }
      else { a.up = -0.6 + run(t, 0, 1) * (PATCH + 0.6); a.cut = -0.6 + run(t, 0.9, 2.2) * (FAR + 0.6); if (style === 'wait' && a.seen === null && t > 2.2) { const x = s.x - pos.x, z = s.z - pos.z, d = Math.hypot(x, z); if (d < 2.5 || (d < NEAR && (-Math.sin(yaw) * x - Math.cos(yaw) * z) / d > 0.75)) { a.seen = t; this.woke?.(a); } } const from = style === 'draw' ? 2.3 : a.seen ?? 1e9; a.fill = -0.6 + run(t, from, from + 2.4) * (PATCH + 2.2); over = t > from + 2.4; }
      if (a.pair.was && a.cut > FAR - 0.01) this.change(a.pair); if (over) this.end(a); }
    this.show(land, pos, plants);
  }
  // Tells every surface near an opening how far along it is. The nearest come first, should there ever be more than fit.
  show(land, pos, plants) {
    for (const m of this.lit) for (const v of m.gate.gate.value) v.w = 0; this.lit.clear(); const count = new Map(), put = (m, a, side) => { if (!m) return; const i = count.get(m) ?? 0; if (i >= GATES) return; count.set(m, i + 1); this.lit.add(m); m.gate.gate.value[i].set(a.s.x, a.s.y + 0.9, a.s.z, FAR); m.gate.fronts.value[i].set(a.cut, a.up, a.fill, side); }, far = (a) => Math.hypot(a.s.x - pos.x, a.s.z - pos.z), l = pos && this.list.length > GATES ? [...this.list].sort((a, b) => far(a) - far(b)) : this.list;
    for (const a of [...l.filter((a) => a.pair.was), ...l.filter((a) => !a.pair.was)]) { /* those still changing come first: the shader stops looking after them */ const on = a.pair.was ? 1 : 0; put(a.pair.was, a, -1); put(a.now, a, on); if (a.s.to?.mesh !== a.now) put(a.s.to?.mesh, a, 2 * on); put(land, a, 3 * on); put(plants, a, 0); }
  }
  end(a) { this.list.splice(this.list.indexOf(a), 1); if (!--a.pair.left) { this.change(a.pair); a.pair.done?.(); } }
  // Before a new world begins.
  settle() { for (const a of [...this.list]) this.end(a); this.show(); }
}
