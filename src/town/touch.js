// Getting about by touch. Three rules, for one thumb or two:
//   1. Tap a place and you stroll there. Tap a page, a bench or a crate and you go up to it.
//   2. The walking thumb walks; alone, it also steers, so a single thumb can go anywhere.
//   3. The other thumb looks: the view follows it exactly, and glides a little when it lets go.
// Walking comes first: a large shaded ring stands round that thumb wherever it comes down, and it has the larger share of the screen. Looking is second, and shows nothing.
import * as THREE from 'three';
import { Plan } from './plan.js';

export const RING = 52; // how far the walking thumb leans for a full step, in screen points (the ring is drawn larger than this)
const SHARE = 0.6, /* of the screen's width is for walking */ TAP = 14, BRIEF = 300, SLOW = 700, /* a careful press is still a tap, if it stays put */ HURRY = 1.35, REST = 0.14, BODY = 0.34, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const HANDS = 'watercolor-hands', KNOWN = 'watercolor-moves', read = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* private window */ } };

export class Touch {
  // g: what the game lends it. S, eye, sitter; plan(), walking(), coloring(); turn(dx, dy), choose(page), jump(), block(x, z), pages(), depth(x, y), high(solid)
  constructor(g) {
    Object.assign(this, { g, fingers: new Map(), spin: [0, 0], solo: 1, way: null, seeking: null, facing: null, lean: 0, idle: 9, perch: null, felt: 0, left: read(HANDS) === 'left' });
    const $ = (id) => document.getElementById(id); this.ring = $('stick'); this.dab = $('dab'); this.ghost = $('ghost'); this.known = new Set((read(KNOWN) ?? '').split(' ').filter(Boolean));
    addEventListener('pointerdown', (e) => this.down(e)); addEventListener('pointermove', (e) => this.move(e)); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => this.up(e, t === 'pointerup'));
    document.body.classList.toggle('lefty', this.left);
    // A drag that began on a prompt is a drag, not a press of it.
    addEventListener('click', (e) => { if (this.dragged && e.timeStamp - this.dragged < 400) { e.stopPropagation(); e.preventDefault(); } this.dragged = 0; }, { capture: true });
    // Phones have gestures of their own: swiping back from the edge, pulling to reload, zooming. Not while you play.
    g.canvas.addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false }); for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => g.S.touch && e.preventDefault()); for (const t of ['blur', 'pagehide', 'orientationchange']) addEventListener(t, () => this.let_go()); document.addEventListener('visibilitychange', () => document.hidden && this.let_go());
  }
  let_go() { this.fingers.clear(); this.spin = [0, 0]; this.stop(); this.rings(); }
  get walker() { return [...this.fingers.values()].find((f) => f.role === 'walk' && (!f.el || f.far > TAP)); }
  get looker() { return [...this.fingers.values()].find((f) => f.role === 'look' && (!f.el || f.far > TAP)); }
  hand(left) { this.left = left; keep(HANDS, left ? 'left' : ''); document.body.classList.toggle('lefty', left); }

  // ---------- fingers ----------
  down(e) {
    if (e.pointerType !== 'touch') return; const { g } = this, el = e.target === g.canvas ? null : e.target.closest?.('#arch, #act'); if (!el && e.target !== g.canvas) return; g.touched(); if (g.coloring() || g.shut()) return; /* the brush has it, or it closed something that was open */
    const x = e.clientX, y = e.clientY, l = [...this.fingers.values()], side = (this.left ? innerWidth - x : x) < innerWidth * SHARE, low = y > innerHeight * 0.3, leaf = g.S.near && !el && y < innerHeight * 0.62 && this.page(this.ray(x, y))?.o === g.S.near, /* a finger on the page before you is there to turn it */ role = side && low && !leaf && !l.some((f) => f.role === 'walk') ? 'walk' : !l.some((f) => f.role === 'look') ? 'look' : 'spare';
    this.fingers.set(e.pointerId, { role, el, x0: x, y0: y, x, y, X: x, Y: y, far: 0, t: e.timeStamp, last: e.timeStamp, v: [0, 0], yaw: g.S.yaw, pitch: g.S.pitch }); if (role === 'look') this.spin = [0, 0]; this.rings();
  }
  move(e) {
    const f = this.fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.X, dy = e.clientY - f.Y, was = f.far; f.X = e.clientX; f.Y = e.clientY; f.far = Math.max(f.far, Math.hypot(f.X - f.x0, f.Y - f.y0)); if (f.far > TAP) this.g.S.moved = this.g.S.walked = true;
    if (f.role === 'walk') { const l = Math.hypot(f.X - f.x, f.Y - f.y), most = RING * HURRY; if (l > most) { f.x += (f.X - f.x) * (1 - most / l); f.y += (f.Y - f.y) * (1 - most / l); } } // the ring comes along when the thumb wanders
    if (f.role === 'look' && f.far > 5 && this.g.walking()) { const ms = Math.max(4, e.timeStamp - f.last), k = 1 - Math.exp(-ms / 45), quick = 1 + 0.55 * soft((Math.hypot(dx, dy) / ms - 0.5) / 1.6), a = was > 5 ? [dx * 0.0056 * quick, dy * 0.0044 * quick] : [0, 0]; /* a faster thumb turns you further */ this.g.turn(...a); f.v[0] += (a[0] / ms - f.v[0]) * k; f.v[1] += (a[1] / ms - f.v[1]) * k; this.idle = 0; if (this.way) this.way.free = true; this.facing = null; }
    f.last = e.timeStamp; this.rings();
  }
  up(e, real) {
    const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); this.rings(); if (f.el && f.far > TAP) this.dragged = e.timeStamp; if (!real || !this.g.walking()) return; const ms = e.timeStamp - f.t, dx = f.X - f.x0, dy = f.Y - f.y0, near = this.g.S.near;
    if ((ms < BRIEF && f.far < TAP) || (ms < SLOW && f.far < 7)) return f.el ? undefined : this.tap(f.X, f.Y);
    if (ms < 340 && Math.abs(dx) > 42 && Math.abs(dx) > 1.7 * Math.abs(dy) && near?.list?.length > 1 && this.page(this.ray(f.x0, f.y0))?.o === near) { near.step(dx < 0 ? 1 : -1); this.spin = [0, 0]; this.facing = { yaw: f.yaw, pitch: f.pitch, t: 0 }; return; } // a flick across a page turns it, like a page
    if (f.role === 'look' && e.timeStamp - f.last < 60 && Math.hypot(...f.v) > 0.0006) this.spin = [clamp(f.v[0] * 1000, -5, 5), clamp(f.v[1] * 1000, -2, 2)];
  }

  // ---------- each frame ----------
  // What your feet should do: [sideways, forward, pace], or null when nothing is asked of them.
  drive(dt) {
    const { g } = this, { S } = g, w = this.walker, L = this.looker; this.idle += dt; if ((this.felt -= dt) < 0) { this.felt = 0.15; this.feel(); }
    if (this.spin[0] || this.spin[1]) { g.turn(this.spin[0] * dt, this.spin[1] * dt); const k = Math.exp(-dt * 6.5); this.spin = Math.hypot(...this.spin) < 0.04 ? [0, 0] : this.spin.map((v) => v * k); this.idle = 0; }
    if (this.facing) { const q = this.facing; q.t += dt; const k = 5 * Math.min(1, q.t / 0.35), a = wrap(q.yaw - S.yaw); S.yaw += clamp(a * k, -1.9, 1.9) * dt; S.pitch += (q.pitch - S.pitch) * Math.min(1, k * dt); if (q.t > 2.5 || (q.t > 0.5 && Math.abs(a) < 0.01 && Math.abs(q.pitch - S.pitch) < 0.01)) this.facing = null; }
    if (this.seeking) { this.think(9); const a = this.at; if (this.seeking && a) S.yaw += clamp(wrap(Math.atan2(S.pos.x - a.x, S.pos.z - a.z) - S.yaw) * 3, -2, 2) * dt; } /* you turn that way while you think */ this.solo += ((L ? 0 : 1) - this.solo) * ease(L ? 14 : 5, dt); this.mark();
    if (w) {
      let x = (w.X - w.x) / RING, y = (w.Y - w.y) / RING; const l = Math.hypot(x, y); if (l < REST) { this.lean += (0 - this.lean) * ease(14, dt); return this.way ? this.stroll(dt) : null; } if (this.way || this.seeking) this.stop(); this.facing = null; const m = clamp((l - REST) / (1 - REST), 0, 1) / l; x *= m; y *= m;
      const fast = 1 + 0.6 * soft((l - 1.05) / (HURRY - 1.07)); /* all the way out and beyond: you hurry */ const s = Math.abs(x) - 0.16, want = s > 0 ? Math.sign(x) * (s / 0.84) ** 1.35 * 2.1 : 0; this.lean += (want * this.solo - this.lean) * ease(12, dt); g.turn(this.lean * dt, 0); S.moved = S.walked = true; this.learn('walk');
      if (this.idle > 0.9 && y < -0.3 && !S.near) S.pitch += (0 - S.pitch) * ease(1.3, dt); // your eyes come back up as you walk on
      const side = x * (1 - this.solo), on = -y * (1 + 0.3 * this.solo * Math.abs(x)); return [...this.slip(side, clamp(on, -0.75, 1)), y < 0 ? fast : 1];
    }
    this.lean += (0 - this.lean) * ease(14, dt); return this.way ? this.stroll(dt) : null;
  }
  // Walking into a post, a chair or the edge of a doorway, you slip round it. Straight into a wall, you stop.
  slip(r, f) { const { S } = this.g, plan = this.g.plan(), l = Math.hypot(r, f); if (l < 0.2 || S.on || S.hop || S.h) return [r, f]; const free = (a) => { const c = Math.cos(a), s = Math.sin(a), R = (r * c + f * s) / l, F = (f * c - r * s) / l, C = Math.cos(S.yaw), Z = Math.sin(S.yaw), x = -Z * F + C * R, z = -C * F - Z * R; for (const d of [0.3, 0.65]) if (plan.floor(S.pos.x + x * d, S.pos.z + z * d) < BODY - 0.05) return null; return [R * l, F * l]; }; if (free(0)) { this.round = 0; return [r, f]; } const g = this.round || 1; for (const a of [0.45, 0.85, 1.2]) for (const k of [g, -g]) { const v = free(a * k); if (v) { this.round = k; return v; } } return [r, f]; }
  // Before each frame, seated or not.
  frame() { const { sitter } = this.g, w = this.walker; if (sitter.on) { this.mark(); this.perch = null; if (w && Math.hypot(w.X - w.x, w.Y - w.y) > RING * 0.5) sitter.rise(); } if (this.fingers.size) this.rings(); }
  // Is there something to climb right in front of you, now that you have stopped?
  feel() { const { S } = this.g; this.perch = null; if (S.speed > 0.5 || S.on || S.hop || S.h || this.g.sitter.on) return; const f = [-Math.sin(S.yaw), -Math.cos(S.yaw)]; for (const d of [0.55, 0.8, 1.05]) { const b = this.g.block(S.pos.x + f[0] * d, S.pos.z + f[1] * d); if (b) { if (this.g.climbs(b)) this.perch = b; return; } } }

  // ---------- tap to go ----------
  ray(x, y) { const { eye } = this.g; return new THREE.Raycaster(eye.position.clone(), new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(eye).sub(eye.position).normalize()).ray; }
  // The blank page under your finger, and how far off it is.
  page(ray) {
    let best = null; for (const o of this.g.pages()) { let t, P; if (o.pool) { t = (o.y - ray.origin.y) / ray.direction.y; if (!(t > 0)) continue; P = ray.at(t, new THREE.Vector3()); if (Math.hypot(P.x - o.x, P.z - o.z) > o.r) continue; } else { const n = -(ray.direction.x * o.dx + ray.direction.z * o.dz); if (n > -0.05) continue; t = ((o.x - ray.origin.x) * o.dx + (o.z - ray.origin.z) * o.dz) / -n; if (!(t > 0)) continue; P = ray.at(t, new THREE.Vector3()); const u = (P.x - o.x) * -o.dz + (P.z - o.z) * o.dx; if (Math.abs(u) > o.w / 2 + 0.1 || P.y < o.y - 0.2 || P.y > o.y + o.h + 0.2) continue; } if (!best || t < best.t) best = { ...o, t }; }
    return best;
  }
  // The spot you touched: read from the picture itself. Behind the brush in your hand, or in the open sky, feel along the ground instead.
  spot(x, y, ray) {
    const { eye } = this.g, plan = this.g.plan(), f = eye.getWorldDirection(new THREE.Vector3()), z = this.g.depth(x, y); if (z > 1.1 && z < 90) return { p: ray.at(z / ray.direction.dot(f), new THREE.Vector3()), t: z / ray.direction.dot(f) };
    for (let t = 0.6; t < 22; t += 0.15) { const p = ray.at(t, new THREE.Vector3()); if (p.y <= plan.height(p.x, p.z) + 0.03) return { p, t }; if (plan.floor(p.x, p.z) < -0.4 && t > 1) return { p, t }; } return { p: ray.at(14, new THREE.Vector3()), t: 14 };
  }
  // A fingertip is wide: does any of the page show beside the post or the chair you happened to touch?
  peeks(x, y, page) { for (const [a, b, z] of this.g.near(x, y, 26)) { const ray = this.ray(x + a, y + b), o = this.page(ray); if (o?.o === page.o && o.t < z / ray.direction.dot(this.g.eye.getWorldDirection(new THREE.Vector3())) + 0.7) return true; } return false; }
  tap(x, y) {
    const { g } = this, { S, sitter } = g; if (sitter.on) return sitter.rise(); const ray = this.ray(x, y), page = this.page(ray), hit = this.spot(x, y, ray), ground = hit.p.y < g.plan().height(hit.p.x, hit.p.z) + 0.2 && g.plan().floor(hit.p.x, hit.p.z) > 0.1, seen = page && (page.t < hit.t + 0.7 || (!ground && this.peeks(x, y, page))); if (seen && page.o === S.near) return g.choose(page.o); const w = this.walker; if (w && w.far > TAP) return g.jump(); /* one thumb walking, the other taps: a jump */ if (S.hop) return;
    const plan = g.plan(), here = S.pos, by = (p) => Math.hypot(p.x - here.x, p.z - here.z); this.learn('tap');
    let seat = null, least = 0.75; for (const s of sitter.seats) { const d = Math.hypot(s.x - hit.p.x, s.z - hit.p.z); if (d < least && Math.abs(s.y - hit.p.y) < 0.7) { seat = s; least = d; } } if (seat && !(seen && page.t < hit.t + 0.7)) return this.go({ x: seat.x - Math.sin(seat.yaw) * 0.55, z: seat.z - Math.cos(seat.yaw) * 0.55 }, { seat });
    if (seen) { const o = page, back = o.pool ? o.r + 1.1 : o.back; return this.go(o.pool ? { x: o.x + ((here.x - o.x) / (by(o) || 1)) * back, z: o.z + ((here.z - o.z) / (by(o) || 1)) * back } : { x: o.x - o.dx * back, z: o.z - o.dz * back }, { face: [o.x, o.pool ? o.y : o.y + Math.min(1.7, o.h / 2), o.z], page: o.o }); }
    const b = g.block(hit.p.x - ray.direction.x * -0.12, hit.p.z - ray.direction.z * -0.12); if (b && g.climbs(b) && by(hit.p) < 7) { const d = Math.hypot(b.at[0] - here.x, b.at[1] - here.z) || 1; let q = null; for (let t = 0.7; t < d && !q; t += 0.1) { const c = { x: b.at[0] + ((here.x - b.at[0]) / d) * t, z: b.at[1] + ((here.z - b.at[1]) / d) * t }; if (plan.floor(c.x, c.z) >= BODY) q = c; } if (d < 1.1 || (q && by(q) < 0.3)) return this.hop(b); if (q) return this.go(q, { hop: b }); }
    let p = { x: hit.p.x, z: hit.p.z }; const l = by(p) || 1, u = [(here.x - p.x) / l, (here.z - p.z) / l]; for (let t = 0; t < l && plan.floor(p.x, p.z) < BODY + 0.03; t += 0.2) p = { x: hit.p.x + u[0] * t, z: hit.p.z + u[1] * t }; if (by(p) > 0.3) this.go(p); // a wall or the water: as close as you can get
  }
  hop(b) { const { S } = this.g; this.stop(); this.facing = null; this.spin = [0, 0]; S.yaw = Math.atan2(S.pos.x - b.at[0], S.pos.z - b.at[1]); this.g.jump(b); }
  go(to, then = {}) { const { S } = this.g; this.stop(); this.facing = null; this.spin = [0, 0]; S.moved = S.walked = true; this.seeking = { run: this.seek({ ...S.pos }, to), then }; const y = this.g.plan().height(to.x, to.z); this.at = { x: to.x, y, z: to.z, t: 0 }; this.think(6); }
  stop() { this.gaze = 0; this.way = this.seeking = this.at = null; }
  think(ms) { const q = this.seeking; if (!q) return; const until = performance.now() + ms; do { const r = q.run.next(); if (r.done) { this.seeking = null; if (r.value.length) this.way = { path: r.value, i: 0, then: q.then, still: 0, t: 0, free: false }; else this.stop(); return; } } while (performance.now() < until); }
  open(a, b) { const plan = this.g.plan(), l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.18); for (let i = 1; i <= n; i++) if (plan.floor(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n) < BODY - 0.02) return false; return true; }
  // A way over open ground: straight if it can be, otherwise round whatever stands between. Worked out over a few frames.
  * seek(from, to, cell = Math.hypot(to.x - from.x, to.z - from.z) > 9 ? 0.5 : 0.3) {
    const plan = this.g.plan(); if (plan.floor(from.x, from.z) < BODY - 0.06) { /* up on a crate, or squeezed in: get clear first */ const a0 = Math.atan2(to.z - from.z, to.x - from.x); let off = null; for (let r = 0.3; r < 1.9 && !off; r += 0.2) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const p = { x: from.x + Math.cos(a0 + a) * r, z: from.z + Math.sin(a0 + a) * r }; if (plan.floor(p.x, p.z) >= BODY + 0.04) { off = p; break; } } if (!off) return [to]; const rest = yield* this.seek(off, to, cell); return [off, ...rest]; }
    if (this.open(from, to)) return [to]; yield; const K = (i, j) => i * 4096 + j, at = (i, j) => ({ x: from.x + i * cell, z: from.z + j * cell }), rest = (i, j) => { const p = at(i, j); return Math.hypot(p.x - to.x, p.z - to.z); }, best = new Map([[K(0, 0), 0]]), back = new Map(), heap = [], put = (e) => { let n = heap.push(e) - 1; while (n) { const u = (n - 1) >> 1; if (heap[u][0] <= heap[n][0]) break; [heap[u], heap[n]] = [heap[n], heap[u]]; n = u; } }, take = () => { const e = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[n][0] <= heap[c][0]) break; [heap[n], heap[c]] = [heap[c], heap[n]]; n = c; } } return e; }, done = new Set(); let close = [rest(0, 0), 0, 0], n = 0; put([0, 0, 0]);
    while (heap.length && n < (cell > 0.4 ? 5000 : 7000)) { const [, i, j] = take(), k = K(i, j); if (done.has(k)) continue; done.add(k); n++; const d = rest(i, j); if (d < close[0]) close = [d, i, j]; if (d < cell * 0.8) break; if (n % 12 === 0) yield; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b, q = K(I, J); if (done.has(q) || Math.abs(I) > 1900 || Math.abs(J) > 1900) continue; const c = best.get(k) + Math.hypot(a, b) * cell; if (c >= (best.get(q) ?? 1e9)) continue; const p = at(I, J), f = plan.floor(p.x, p.z); if (f < BODY) { done.add(q); continue; } best.set(q, c + (f < 0.6 ? 0.05 : 0)); back.set(q, [i, j]); put([c + rest(I, J) * 1.6, I, J]); } }
    if (cell > 0.4 && close[0] > 0.8 && n < 1500) return yield* this.seek(from, to, 0.3); // a narrow door, perhaps: look closer
    let [d, i, j] = close; const path = []; for (let q = [i, j]; q; q = back.get(K(...q))) path.unshift(at(...q)); if (d < 0.5 && plan.floor(to.x, to.z) >= BODY - 0.02) path.push(to); yield; const out = []; let a = from, m = 0; while (m < path.length - 1) { let e = m + 1; for (let s = path.length - 1; s > e; s = Math.floor((s + m) / 2)) if (this.open(a, path[s])) { e = s; break; } out.push(path[e]); a = path[e]; m = e; yield; } return out.length ? out : path.slice(-1).filter((p) => Math.hypot(p.x - from.x, p.z - from.z) > 0.25);
  }
  stroll(dt) {
    const { S } = this.g, w = this.way, p = S.pos; w.t += dt; let left = 0; while (w.i < w.path.length - 1 && Math.hypot(w.path[w.i].x - p.x, w.path[w.i].z - p.z) < 0.35) w.i++; const q = w.path[w.i], d = Math.hypot(q.x - p.x, q.z - p.z); left = d; for (let i = w.i; i < w.path.length - 1; i++) left += Math.hypot(w.path[i + 1].x - w.path[i].x, w.path[i + 1].z - w.path[i].z);
    w.still = Math.hypot(p.x - (w.x ?? 1e9), p.z - (w.z ?? 1e9)) < 0.012 * Math.min(1, dt * 60) && w.t > 0.5 && !S.hop ? w.still + dt : 0; w.x = p.x; w.z = p.z; if (left < 0.22 || w.still > 0.5) return this.arrive(w, left);
    const u = [(q.x - p.x) / d, (q.z - p.z) / d]; let ahead = q; /* the eyes go a little further round the corner than the feet */ if (d < 1.6 && w.path[w.i + 1]) { const e = w.path[w.i + 1], k = 1 - d / 1.6; ahead = { x: q.x + (e.x - q.x) * k * 0.6, z: q.z + (e.z - q.z) * k * 0.6 }; } const off = wrap(Math.atan2(p.x - ahead.x, p.z - ahead.z) - S.yaw); let pace = clamp(left / 1.1, 0.3, 1) * (1 + 0.5 * soft((left - 7) / 8));
    const f = w.then.face, near = f && !w.free ? 1 - soft((left - 0.4) / 2.2) : 0; let look = off; if (near) look = off + wrap(Math.atan2(p.x - f[0], p.z - f[2]) - S.yaw - off) * near; /* already turning to it as you arrive */
    if (!w.free) { this.gaze = (this.gaze ?? 0) + (clamp(look * 2.7, -1.8, 1.8) * (left > 0.6 || near ? 1 : 0) - (this.gaze ?? 0)) * ease(9, dt); S.yaw += this.gaze * dt; S.pitch += (0 - S.pitch) * ease(1.6, dt); if (!near) pace *= clamp(1.35 - Math.abs(off) / 1.3, 0, 1); } const s = Math.sin(S.yaw), c = Math.cos(S.yaw), m = Math.min(1, pace); return [(u[0] * c - u[1] * s) * m, (-u[0] * s - u[1] * c) * m, Math.max(1, pace)];
  }
  arrive(w, left) { const { S, eye, sitter } = this.g, { face, seat, hop } = w.then; this.stop(); if (hop && left < 0.8) this.hop(hop); if (seat && left < 1.2) { S.yaw = S.yaw; if (sitter.offer) sitter.use(); } if (face && !w.free) this.facing = { yaw: Math.atan2(S.pos.x - face[0], S.pos.z - face[2]), pitch: clamp(Math.atan2(face[1] - eye.position.y, Math.hypot(face[0] - S.pos.x, face[2] - S.pos.z)) * 0.7, -0.6, 0.3), t: 0 }; return null; }

  // ---------- what you see of it ----------
  rings() {
    const on = this.g.walking() && !this.g.S.big, w = on && this.walker, l = on && this.looker; this.ring.classList.toggle('on', !!w);
    if (w) { const x = (w.X - w.x) / RING, y = (w.Y - w.y) / RING, d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1; this.ring.classList.toggle('fast', d > 1.12); this.ring.style.transform = `translate(${w.x}px, ${w.y}px)`; this.ring.firstElementChild.style.transform = `translate(${x * k * RING}px, ${y * k * RING}px)`; } if (l && l.far > 60) this.learn('look');
  }
  // A dab of wet paint where you are headed.
  mark() { const a = this.at, { eye } = this.g; if (!a) return this.dab.classList.remove('on'); const v = new THREE.Vector3(a.x, a.y + 0.02, a.z), d = v.distanceTo(eye.position); v.project(eye); const ok = v.z < 1 && d > 1.2; this.dab.classList.toggle('on', ok); if (ok) this.dab.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) scale(${clamp(5.5 / d, 0.3, 1.3)})`; }
  // The first time, one pale ring shows where the walking thumb goes. It leaves once you have walked.
  learn(what) { if (this.known.has(what)) return; this.known.add(what); keep(KNOWN, [...this.known].join(' ')); }
  forget() { this.shown = 0; this.asked = true; this.known.clear(); keep(KNOWN, ''); }
  coach() { const { S } = this.g; let on = S.touch && this.g.walking() && !this.g.sitter.on && !S.big && (!S.near || this.asked) && !this.way && !this.seeking && !document.body.classList.contains('menu'); if (on && this.known.size) { this.shown = (this.shown ?? 0) + 1 / 60; if (this.shown > 14) { this.learn('walk'); this.learn('look'); this.learn('tap'); this.asked = on = false; } } /* you get about well enough without: it stops asking */ this.ghost.classList.toggle('on', on && !this.known.has('walk') && !this.walker); return on && !this.known.has('tap') && !(this.known.has('walk') && this.known.has('look')); }
}
