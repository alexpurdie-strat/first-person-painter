import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Body, PAINTER, skeleton } from './body.js';

// Sitting down. The view pulls back out of your painter's eyes until all of them is in the picture. They step to the seat,
// turn and sit; then the view drifts round behind them to share what they see. Standing up plays the other way.
// You can glance around a little while they sit; their head follows.
const V = (x, y, z) => new THREE.Vector3(x, y, z), rad = THREE.MathUtils.degToRad, near = (rate, dt) => 1 - Math.exp(-rate * dt), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, span = (a, b, t) => soft((t - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, arc = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const swift = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (10 + t * (6 * t - 15)); }, hill = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return Math.sin(Math.PI * x) ** 2; }, any = (a, b) => a + Math.random() * (b - a); // swift: how a hand or a foot travels, slow at both ends
const R = skeleton(PAINTER), HIP = [R.hip[1], R.hip[2]], ANKLE = [R.ankle[1], R.ankle[2]], SOLE = R.sole, TALL = R.tall, FEET = 0.48, LOW = SOLE - R.ankle[1], FAR = 0.53, DOWN = V(0, -1, 0); // the body from the side, as (height, forward) from the seat
const after = (s, t, f) => (s.mind.later ??= []).push({ t, f }); // a moment later, on the game's own clock
const ahead = (yaw) => V(-Math.sin(yaw), 0, -Math.cos(yaw));
export class Sitter {
  static async load(url) { const g = await new GLTFLoader().loadAsync(url); let mesh; g.scene.traverse((o) => { if (o.isMesh) mesh = o; }); return mesh; }
  constructor(mesh, ink, color, life, walker, settings, calm, seats) { // seats: where, and which way (degrees) you face. A ring, like the fountain's rim, faces out from wherever you came.
    this.s = settings.sit; this.life = life; this.walker = walker; this.calm = calm; this.body = new Body(PAINTER); this.uniforms = { born: { value: 0 }, ...this.body.uniforms };
    const g = mesh.geometry, map = mesh.material.map; map.anisotropy = 8; g.setAttribute('piece', g.attributes._group); g.setAttribute('limb', g.attributes._limb); g.setAttribute('pose', g.attributes._pose); g.setAttribute('arm', g.attributes._arm); g.setAttribute('loose', g.attributes._loose); if (!g.attributes.stand) { /* the first game shares one model between its places */ const A = g.attributes, n = A.position.count, w = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) w[i * 4 + k] = A._stand.array[i * 3 + k]; w[i * 4 + 3] = A._stands.array[i]; } g.setAttribute('stand', new THREE.BufferAttribute(w, 4)); g.setAttribute('standn', A._standn); g.deleteAttribute('_stand'); g.deleteAttribute('_stands'); } const live = { defines: { SITTER: 1 }, uniforms: this.uniforms };
    this.meshes = life.add(ink, color, g, map, 98, live); for (const m of this.meshes) { life.meshes.splice(life.meshes.indexOf(m), 1); m.matrixAutoUpdate = false; } this.show(false);
    this.triangles = g.index.count / 3; this.seats = seats.map((s) => this.settle(s)); this.reset();
  }
  // Slide forward to the edge of the seat, so legs hang clear of it.
  settle(s) {
    if (s.ring) { let r = 0.6, top = -9; for (let k = 0.9; k < 2.4; k += 0.03) { const y = this.walker.tops.exact(s.ring[0] + k, s.ring[1]); if (y > 0.95 && y < 1.25) { r = k; top = y; } } return { ...s, r: r - 0.13, y: top }; }
    const f = ahead(rad(s.face)), p = V(s.at[0], 0, s.at[1]), t = this.walker.tops, top = (q) => t.exact(q.x, q.z), y = top(p); let k = 0; while (k < 1 && Math.abs(top(p.clone().addScaledVector(f, k + 0.03)) - y) < 0.12) k += 0.03;
    p.addScaledVector(f, k - (s.flat ? 0.21 : 0.27)); return { ...s, x: p.x, z: p.z, y, yaw: rad(s.face) };
  }
  reset() { this.on = false; this.lowers = 0; this.phase = null; this.time = 0; this.veil = 0; this.seat = null; this.look = [0, 0]; this.want = [0, 0]; this.mind = null; this.show(false); }
  show(on) { for (const m of this.meshes) m.visible = on; }
  get moving() { return this.on; }
  // The seat within reach, if any.
  near() {
    const w = this.walker, f = ahead(w.yaw); if (w.up || this.on || w.climbing) return null; let best = null, least = this.s.reach;
    for (const s of this.seats) { const p = s.ring ? w.pos.clone().sub(V(s.ring[0], 0, s.ring[1])).setY(0).normalize().multiplyScalar(s.r).add(V(s.ring[0], s.y, s.ring[1])) : V(s.x, s.y, s.z); const d = Math.hypot(p.x - w.pos.x, p.z - w.pos.z), to = p.clone().sub(w.pos).setY(0); if (d > least || (d > 0.7 && to.normalize().dot(f) < 0.35) || (!s.flat && Math.abs(p.y - w.pos.y) > 0.2)) continue; // the bench and fountain you just sit on; crates and the barrel you hop onto first
      const yaw = s.ring ? Math.atan2(-(p.x - s.ring[0]), -(p.z - s.ring[1])) : s.yaw; if (s.ring && (this.life.cast(p.clone().add(V(0, 0.8, 0)), ahead(yaw))?.distance ?? 99) < 3) continue; least = d; best = { ...s, x: p.x, z: p.z, yaw }; }
    return best;
  }
  // E sits, and stands you up again.
  get offer() {
    if (this.phase === 'here') return ['Stand up', () => this.rise()]; if (this.on || !this.walker.moved) return null; const seat = this.near(); return seat ? [`Sit on ${seat.name}`, () => this.sit()] : null;
  }
  use() { this.offer?.[1](); }
  sit() {
    const s = this.near(), w = this.walker; if (!s) return false; w.halt(); this.on = true; this.phase = 'down'; this.time = 0; this.seat = s; this.look = [0, 0]; this.want = [0, 0]; this.first = { p: V(w.pos.x, w.pos.y + w.lift, w.pos.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(w.pitch, w.yaw, 0, 'YXZ')) }; this.uniforms.born.value = 0;
    const f = ahead(s.yaw), out = V(s.x, 0, s.z).addScaledVector(f, FEET); this.onTop = w.pos.y > s.y - 0.12; // standing on it already: they sit down over the edge
    const floor = Math.max(w.height(out.x, out.z), w.tops.under(out.x, out.z, s.y - 0.25)); this.drop = s.y - floor; this.deep = this.onTop ? 0 : Math.max(this.drop, LOW); this.stand = this.onTop ? 0.03 : FEET;
    this.spot = V(s.x, this.onTop ? s.y : floor, s.z).addScaledVector(f, this.stand); this.start = { p: w.pos.clone(), yaw: w.yaw }; this.mind = null; this.paces(); this.shots(); return true;
  }
  rise() { if (this.phase === 'here') { this.phase = 'up'; this.time = 0; this.from = null; this.did = {}; if (this.mind) this.mind.act = null; } }
  turn(dx, dy) { const s = this.s; this.want[0] = clamp(this.want[0] - dx * 0.0011 * s.look, rad(s.yaw)); this.want[1] = clamp(this.want[1] - dy * 0.0009 * s.look, rad(s.pitch)); }
  update(dt, view) {
    this.time += dt; const s = this.s, u = this.uniforms, w = this.walker, k = this.calm ? 0 : 1, t = this.t = (this.t ?? 0) + dt, q = this.seat, T = this.time;
    for (const i of [0, 1]) this.look[i] += (this.want[i] - this.look[i]) * near(4.5, dt);
    this.idle(dt, k);
    if (this.calm) return this.still(view);
    this.lowers = 1; this.show(true); const m = this.mind;
    if (this.phase === 'down') {
      const at = this.tread(T), sat = (T - this.walk * 0.93) / s.down; this.lowers = Math.min(1, T / 0.3); this.sitting(sat, at, dt);
      this.view(view, s.zoom, soft(T / s.zoom), 0); const d = Math.hypot(view.position.x - at.x, view.position.z - at.z); this.show(d > 0.62); if (d > 0.36) u.born.value = Math.min(1, u.born.value + dt / s.paint); if (sat >= 1) { this.phase = 'here'; this.time = 0; m.next = 1.7; } return;
    }
    if (this.phase === 'here') { this.settled_(T, dt); this.view(view, 0, 1, soft(T / s.settle)); return; }
    // Up: the view eases a little wider, they stand, then it returns to their eyes as they fade from in front of it.
    this.want = [0, 0]; const stood = (T - 0.26) / s.up, back = Math.max(0, (T - 0.3 - s.up * 0.94) / s.home); this.rising(stood, T, dt);
    this.from ??= this.settled; this.view(view, 0, 1, this.from * (1 - 0.8 * soft(T / 1.2))); u.born.value = 1 - span(0.12, 0.42, back);
    if (back > 0) { const e = V(this.spot.x, this.spot.y + w.s.eye, this.spot.z), b = soft(back); view.position.lerp(e, b); view.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.yaw, 0, 'YXZ')), b); view.updateMatrixWorld(); if (Math.hypot(view.position.x - e.x, view.position.z - e.z) < 0.62) this.show(false); }
    if (back >= 1) { this.leave(view); this.reset(); }
  }
  leave(view) { const w = this.walker; w.pos.set(this.spot.x, this.spot.y, this.spot.z); w.floorY = w.pos.y; w.lift = w.s.eye; w.face(this.seat.yaw, view); this.from = null; }
  // ---------- moving ----------
  // A springy value: sets off gently, arrives gently, and (when give is under 1) goes a touch too far first.
  drift(id, to, w, dt, give = 1) { const m = this.mind, h = Math.min(dt, 0.05) / 2; let x = m.x[id] ?? to, v = m.v[id] ?? 0; for (let i = 0; i < 2; i++) { v += ((to - x) * w * w - 2 * give * w * v) * h; x += v * h; } m.v[id] = v; return (m.x[id] = x); }
  kick(id, v) { if (this.calm) return; this.mind.v[id] = (this.mind.v[id] ?? 0) + v; }
  once(id, on, f) { if (on && !this.did[id]) { this.did[id] = 1; f(); } }
  fresh() { const m = { x: {}, v: {}, breath: 0, glance: 1.2, to: [0, 0], act: null, last: '', next: 1.7, hands: [], feet: [], beat: 0, stare: null }; this.did = {}; this.mind = m; for (const i of [0, 1]) { m.hands[i] = { to: 'lap', t: 1, dur: 1, from: null, lift: 0 }; m.feet[i] = { at: this.stood_(i), t: 1, dur: 1, from: null, lift: 0 }; } return m; }
  // Where a foot rests when they stand, and when they sit.
  stood_(i) { const g = i ? 1 : -1; return { x: g * 0.105, y: -this.deep + SOLE, z: this.stand + g * -0.022, yaw: g * 0.13, tip: 0 }; }
  sat_(i) { const g = i ? 1 : -1, y = -Math.min(this.onTop ? this.drop : this.deep, FAR) + SOLE; /* flat on the ground when they can reach it, on their toes when they nearly can */ return { x: g * 0.125, y, z: ANKLE[1] + (i ? 0.035 : -0.045), yaw: g * 0.12, tip: -clamp(Math.max(0, this.drop - FAR) * 5, 0.35) }; }
  // Sends a hand or a foot somewhere. It travels in an arc, and stays where it lands.
  reach(i, to, dur = 0.55, lift = 0.05) { const h = this.mind.hands[i]; if (h.to === to) return; h.from = h.now ?? null; h.to = to; h.t = 0; h.dur = dur; h.lift = lift; }
  step(i, at, dur = 0.36, lift = 0.05) { const f = this.mind.feet[i]; f.from = f.now ?? f.at; f.at = at; f.t = 0; f.dur = dur; f.lift = lift; }
  // Where a hand wants to be, for each thing it can do.
  hold(i, to) {
    const m = this.mind, b = this.body, g = i ? 1 : -1, A = b.arms[i], t = this.t, k = this.calm ? 0 : 1, sh = b.shoulder(i), root = V(b.S.side, ...b.S.root), turned = (v) => v.applyQuaternion(b.Qc);
    if (to === 'hang') { const s = m.swing?.[i] ?? 0; return { p: sh.add(V(g * 0.055, -0.478 + Math.abs(s) * 0.03, (i ? 0.075 : 0.05) + s)), d: V(-g * 0.06, -1, 0.16 + s * 0.9), n: V(-g * 0.75, -0.1, -0.65), loose: 0.45, bend: V(g * 0.5, -0.1, -0.9) }; }
    if (to === 'bench') return { p: V(0.315, 0.040, -0.225), d: V(0.80, -0.10, 0.45), n: DOWN, loose: 0, bend: V(g * 0.5, 0, -0.9) };
    if (to === 'back') return { p: V(g * 0.27, 0.040, -0.245), d: V(g * 0.86, -0.10, 0.22), n: DOWN, loose: 0, bend: V(g * 0.35, 0.05, -1) };
    if (to === 'knee') { const a = b.along[i]; return { p: b.knee[i].clone().addScaledVector(a, -0.135).add(V(-g * 0.005, 0.098, 0)), d: a.clone().add(V(-g * 0.28, -0.10, 0)), n: DOWN.clone().addScaledVector(a, 0.1), loose: 0, bend: V(g * 0.7, 0, -0.6) }; }
    if (to === 'front') return { p: sh.add(V(g * 0.05, -0.30, 0.28)), d: V(-g * 0.2, -0.15, 1), n: V(-g * 0.5, -0.8, 0), loose: 0.4 };
    if (to === 'measure') { const y = b.S.head[0] + b.S.spine[1], a = V(Math.sin(y) - 0.10, 0.10 + 0.05 * Math.sin(t * 1.35), Math.cos(y)).normalize(); return { p: sh.addScaledVector(a, 0.455).add(V(0.05, 0.035 * Math.sin(t * 1.35) * k, 0)), d: a.clone().add(V(0.10, 0.10, 0)), n: V(0.96, -0.28, 0), loose: 0, bend: V(-0.7, -0.7, 0) }; }
    if (to === 'scarf') { const s = k * Math.max(0, Math.sin(t * 4.2)) * 0.022; return { p: b.out(V(g * 0.105, 0.500 - s, 0.150 + s)), d: turned(V(-g * 0.62, 0.62, -0.18)), n: turned(V(-g * 0.2, -0.1, -1)), loose: 0.1, bend: V(g * 0.8, -0.6, 0.1) }; }
    if (to === 'hat') { const s = k * Math.sin(t * 5.0) * 0.012; return { p: b.out(V(g * 0.165, 0.770 + s, 0.040)), d: turned(V(-g * 0.62, 0.70, 0.0)), n: turned(V(-g * 0.8, -0.6, 0)), loose: 0.1, bend: V(g * 1, -0.35, 0.1) }; }
    return { p: A.W.clone().add(root), d: A.d.clone(), n: A.n.clone(), loose: 0.15 }; // in the lap
  }
  limbs(dt) {
    const m = this.mind, b = this.body; b.chest(); const mixed = (a, c, k) => a.clone().lerp(c, k);
    const hands = m.hands.map((h, i) => { h.t = Math.min(1, h.t + dt / h.dur); const w = this.hold(i, h.to), k = swift(h.t), g = i ? 1 : -1; if (!h.from || k >= 1) return (h.now = w); const o = Math.sin(Math.PI * k) * h.lift; return (h.now = { p: mixed(h.from.p, w.p, k).add(V(g * o * 0.7, o, o * 0.25)), d: mixed(h.from.d, w.d, k), n: mixed(h.from.n, w.n, k), loose: mix(h.from.loose ?? 0, w.loose ?? 0, k) + 0.5 * Math.sin(Math.PI * k) * (1 - Math.max(h.from.loose ?? 0, w.loose ?? 0)), bend: mixed(h.from.bend ?? b.arms[i].bend, w.bend ?? b.arms[i].bend, k) }); });
    const feet = m.feet.map((f) => { f.t = Math.min(1, f.t + dt / f.dur); const k = swift(f.t), a = f.from; if (!a || k >= 1) return (f.now = f.at); const o = Math.sin(Math.PI * k), c = f.at; return (f.now = { x: mix(a.x, c.x, k), y: mix(a.y, c.y, k) + o * f.lift, z: mix(a.z, c.z, k), yaw: mix(a.yaw, c.yaw, k), tip: mix(a.tip, c.tip, k) - Math.sin(Math.PI * Math.min(1, k * 1.6)) * f.lift * 3.2 }); });
    const tap = m.beat > 0 ? 0.20 * Math.max(0, Math.sin(this.t * 7.2)) ** 1.5 : 0, high = Math.min(1, Math.max(0, (this.drop - 0.6) / 0.25)) * (m.dangling = this.drift('dangling', +(this.phase === 'here'), 2, dt)); // a foot keeps time; from a high seat both swing
    const kept = feet.map((f, i) => ({ ...f, tip: f.tip + (i ? tap : 0), z: f.z + high * 0.085 * Math.sin(this.t * 1.9 + i * 2.5), y: f.y + high * 0.03 * Math.sin(this.t * 1.9 + i * 2.5) })); for (const f of kept) if (f.y > SOLE - this.deep - 0.03) f.y = Math.max(f.y, SOLE * Math.cos(f.tip) + (f.tip < 0 ? -0.2 : 0.065) * Math.sin(f.tip) - this.deep - 0.003); /* a tipped foot turns on its toe or its heel, never into the ground */ this.swinging(dt); b.solve(hands, kept);
  }
  // Scarf, hair, bag and hem: each is pulled by how the chest and head just moved, and by its own weight.
  swinging(dt) {
    const m = this.mind, b = this.body, S = b.S, D = b.uniforms.dangle.value, neck = b.out(V(0, 0.62, 0)).applyAxisAngle(V(0, 1, 0), (this.yaw_ ?? 0) + Math.PI).add(this.at_ ?? V(0, 0, 0)), h = Math.max(dt, 1e-3), v = m.neck ? neck.clone().sub(m.neck).divideScalar(h).clampLength(0, 4) : V(0, 0, 0), a = m.pace ? v.clone().sub(m.pace).divideScalar(h).clampLength(0, 14) : V(0, 0, 0); m.neck = neck; m.pace = v; if (this.calm) { const x = clamp(-(S.lean + 0.15 * S.spine[0]), 0.9), past = Math.max(0, x) * Math.min(1, Math.max(0, S.root[0] / 0.35)); D[1].set(x, past * -0.75, past * -0.16); return; }
    a.applyAxisAngle(V(0, 1, 0), -(this.yaw_ ?? 0) - Math.PI); const nod = (S.head[0] - (m.nod?.[0] ?? S.head[0])) / h, dip = (S.head[1] - (m.nod?.[1] ?? S.head[1])) / h, whirl = arc(0, (this.yaw_ ?? 0) - (m.yaw ?? this.yaw_ ?? 0), 1) / h; m.nod = [S.head[0], S.head[1]]; m.yaw = this.yaw_; const fwd = -S.spine[0] - S.lean, side = S.spine[2]; // how far the chest leans over
    const set = (c, i, to, w, give) => D[c].setComponent(i, this.drift(`d${c}${i}`, to, w, dt, give));
    set(0, 0, clamp(Math.max(-0.05, -fwd * 0.75) + a.z * 0.035 - a.y * 0.03 + 0.03 * Math.sin(this.t * 1.1), 0.7), 7.5, 0.28); set(0, 2, clamp(-side * 0.9 + a.x * 0.045 + whirl * 0.05 + 0.03 * Math.sin(this.t * 0.8 + 1), 0.6), 6.5, 0.26); set(0, 1, clamp(-whirl * 0.05, 0.4), 6, 0.4);
    const free = Math.min(1, Math.max(0, S.root[0] / 0.35)); /* the bag hangs from its strap: plumb when they lean, out on a turn, and the hip stops it coming in */ const loose_ = 0.10 + 0.90 * free, sway = (id, to, w, give) => this.drift('bag' + id, to, w, dt, give), level = -(S.lean + 0.15 * S.spine[0]), x = clamp(level + sway(0, clamp(a.z * 0.026 + (m.stride ?? 0) * 0.12, 0.4) * loose_, 7.2, 0.20), 0.9), past = Math.max(0, x) * free; // flat on the seat, plumb in the air; as it swings forward it slides round the hip, not into it
    D[1].set(x, sway(1, clamp(-whirl * 0.06, 0.4) * free, 7, 0.3) - past * 0.75, Math.min(0.02, sway(2, clamp(a.x * 0.03 + whirl * 0.04 - Math.abs(whirl) * 0.045 - side * 0.8, 0.35) * loose_, 7, 0.22)) - past * 0.16);
    const hips = b.uniforms.hips.value, straight = -Math.PI / 2; for (const i of [0, 1]) { const off = clamp((i ? hips.y : hips.x) - straight, 0.6) * free; set(2 + i, 0, clamp(-off * 0.95 + a.z * 0.012, 0.5), 10, 0.4); }
    set(4, 1, clamp(-(nod + whirl) * 0.075, 0.5), 11, 0.3); set(4, 0, clamp(-dip * 0.05 - S.head[1] * 0.28 + a.z * 0.014, 0.4), 11, 0.32); set(4, 2, clamp(-S.head[2] * 0.6 + a.x * 0.02, 0.4), 11, 0.32);
  }
  // Breath, a glance now and then, and the slow shifting of weight. lively: 0 while they are busy moving.
  idle(dt, k) {
    const m = this.mind ?? this.fresh(); m.breath += dt * 1.55; const b = Math.sin(m.breath); m.air = k * (b + 0.25 * Math.sin(m.breath * 2 + 0.6)); m.beat = Math.max(0, m.beat - dt); // in a little quicker than out
    if ((m.glance -= dt) < 0) { m.glance = any(1.6, 4.4); m.to = Math.random() < 0.3 ? [any(-0.1, 0.1), any(-0.12, 0.0)] : [(m.to[0] > 0 ? -1 : 1) * any(0.3, 0.9), any(-0.16, 0.12)]; }
    this.mine = Math.min(1, Math.hypot(...this.look) * 5);
    const E = this.body.uniforms.dangle.value[5]; m.wink = (m.wink ?? 1.4) - dt; if (m.wink < 0) m.wink = Math.random() < 0.18 ? 0.28 : any(1.8, 5); if (Math.abs(m.to[0] - (m.was ?? 0)) > 0.5) m.wink = Math.min(m.wink, 0.14); m.was = m.to[0]; const shut = m.wink < 0.17 ? Math.sin((Math.PI * m.wink) / 0.17) : 0, ahead_ = (m.face?.[0] ?? 0) - (m.x.yaw ?? 0), above = (m.face?.[1] ?? 0) - (m.x.pitch ?? 0); E.set(k * Math.min(1, shut * 1.5), this.drift('ex', clamp(ahead_ * 0.012, 0.0048), 26, dt), this.drift('ey', clamp(above * 0.012, 0.003), 26, dt)); // a blink with every big turn of the head; the eyes get there first
  }
  // Sets the back and head from what they are doing: pose = {spine, lean, head: where the face points, seen from straight ahead}.
  carry(dt, { spine = [0, 0, 0], lean = 0, head = [0, 0, 0], quick = 4.2, turn = 0.40 }) {
    const m = this.mind, S = this.body.S, k = this.calm ? 0 : 1, face = [head[0] * (1 - this.mine) + this.look[0] * 1.15, head[1] * (1 - this.mine) + this.look[1] * 0.7]; m.face = face; if (this.calm) { S.spine = [...spine]; S.lean = lean; S.head = [face[0], face[1], 0]; S.breath = 0; return; }
    const t = this.drift('turn', face[0] * turn, 3.2, dt, 0.9), y = this.drift('yaw', face[0], 7.2, dt, 0.86), p = this.drift('pitch', face[1], 6.4, dt, 0.8); S.lean = this.drift('lean', lean, quick * 1.5, dt, 0.95); S.spine = [this.drift('sx', spine[0], quick, dt, 0.62) + 0.010 * m.air, t + spine[1], this.drift('sz', spine[2], quick * 0.8, dt, 0.7) + t * 0.06];
    S.head = [y - t, p - (S.spine[0] + S.lean) * 0.82 + 0.010 * m.air, this.drift('tilt', head[2] ?? 0, 5, dt, 0.8) - S.spine[2] * 0.7 - (y - t) * 0.08]; S.breath = m.air; S.side = this.drift('side', this.lay ?? 0, 5, dt, 0.8); void k; // the chin stays level while the back bends, and the neck tips a little into a turn
  }
  // The steps over to the seat: each foot is put down once and stays there until its next step.
  paces() {
    const a = this.start, b = { p: this.spot, yaw: this.seat.yaw }, far = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z), round = arc(0, b.yaw - a.yaw, 1), n = Math.max(2, Math.ceil(Math.max(far / 0.46, Math.abs(round) / 0.66))), S = this.pace = n > 4 ? 0.33 : n > 3 ? 0.36 : 0.40; this.walk = n * S; this.round = round;
    this.body_ = (T) => { const u = Math.min(1, Math.max(0, T / this.walk)), k = swift(u * 0.94 + 0.03) , y = span(0.08, 0.98, u); return { x: mix(a.p.x, b.p.x, soft(u * 0.98 + 0.02 * u)), y: mix(a.p.y, b.p.y, k), z: mix(a.p.z, b.p.z, soft(u * 0.98 + 0.02 * u)), yaw: a.yaw + round * y }; };
    const stance = (o, i, end) => { const g = i ? 1 : -1, f = ahead(o.yaw), l = end ? this.stood_(i) : null, z = l ? l.z - this.stand : 0, x = l ? l.x : g * 0.105; return { x: o.x + f.x * z + f.z * x, z: o.z + f.z * z - f.x * x, yaw: o.yaw + g * 0.13 }; }; // to their left is (f.z, -f.x)
    const first = round > 0 ? 1 : 0; this.falls = [0, 1].map((i) => [{ t: -9, ...stance(this.body_(0), i) }]); for (let j = 0; j < n; j++) { const i = (first + j) % 2, last = j >= n - 2; this.falls[i].push({ t: j * S, ...stance(this.body_(last ? this.walk : (j + 1.55) * S), i, last) }); }
  }
  tread(T) {
    const m = this.mind ?? this.fresh(), o = this.body_(T), S = this.pace, on = T < this.walk; this.put(V(o.x, o.y, o.z), o.yaw); let up = [0, 0]; if (!on && this.did.arrived) { m.stride = 0; return o; }
    const f = ahead(o.yaw), left = V(f.z, 0, -f.x), O = V(o.x, 0, o.z).addScaledVector(f, -this.stand); m.feet.forEach((q, i) => { const L = this.falls[i]; let j = L.length - 1; while (j > 0 && T < L[j].t) j--; const b = L[j], a = L[Math.max(0, j - 1)], u = j ? Math.min(1, (T - b.t) / S) : 1, k = swift(u), late = Math.min(1, Math.max(0, (T - b.t - S * 1.5) / S)) * +(j < L.length - 1), x = mix(a.x, b.x, k) - O.x, z = mix(a.z, b.z, k) - O.z; up[i] = Math.sin(Math.PI * k);
      q.at = q.now = { x: x * left.x + z * left.z, z: x * f.x + z * f.z, y: -this.deep + SOLE + up[i] * 0.085 + late * 0.045, yaw: clamp(arc(0, arc(a.yaw, b.yaw, k) - o.yaw, 1), 0.62), tip: u < 1 ? -0.55 * hill(-0.2, 0.55, u) + 0.32 * hill(0.45, 1.15, u) : -0.42 * late }; q.t = 1; q.from = null; });
    m.stride = up[0] - up[1]; m.swing = [0, 1].map((i) => clamp((m.feet[i ? 0 : 1].now.z - this.stand) * 0.62, 0.2)); this.lay = on ? (up[0] - up[1]) * 0.030 : 0; this.bob = on ? -0.020 * (1 - Math.max(...up)) - 0.004 : 0; if (!on) this.did.arrived = 1; return o;
  }
  // Down onto the seat. s: 0 as they start to bend, 1 once they are settled. The hips go back before they go down, a hand finds the seat first, and the back gives as the weight lands.
  sitting(s, at, dt) {
    const m = this.mind, S = this.body.S, top = this.onTop, y1 = -this.deep + TALL - HIP[0], z1 = this.stand + 0.012 - HIP[1], land = 0.70, y = swift((s - 0.03) / (land - 0.03)) * 0.75 + 0.25 * Math.min(1, Math.max(0, s / land)) ** 2.2, z = top ? span(0.05, 0.62, s) : span(-0.04, 0.60, s), T = this.time, w = T / this.walk;
    this.squash = this.drift('squash', 0, 13, dt, 0.55); S.root = [mix(y1 - 0.004, 0, y) + this.drift('bob', this.bob ?? 0, 16, dt, 0.8) + this.squash, mix(z1, 0, z)];
    const to = Math.atan2(-(this.seat.x - at.x), -(this.seat.z - at.z)), seen = clamp(arc(0, to - at.yaw, 1), 1.0), over = s > -0.35 && s < 0.42, side = Math.sign(this.round || 1); // eyes on the seat, then a look back over the shoulder to be sure of it
    const head = s > 0.62 ? [0.05, -0.05 - 0.22 * (1 - span(0.66, 0.95, s)), 0] : over ? [side * -0.72, -0.40, 0] : w < 0.55 ? [seen * 0.9, -0.34, 0] : [clamp(this.round * 0.4, 0.75), -0.12, 0];
    const fold = hill(-0.10, 0.92, s) ** 0.8; this.carry(dt, { lean: -0.50 * fold - 0.035 * (w < 1), spine: [-0.26 * fold - (s > land ? 0.13 : 0), (m.stride ?? 0) * -0.07, -this.lay * 1.3 + 0.07 * hill(0.1, 0.8, s)], head, quick: 6.5, turn: over ? 0.45 : 0.25 }); if (s < 0.8) this.lay = s > 0 ? 0.022 * hill(0.1, 0.9, s) : this.lay;
    if (!this.did.hung) { this.did.hung = 1; for (const h of m.hands) { h.to = 'hang'; h.t = 1; h.from = null; } }
    this.once('seat', s > -0.10, () => this.reach(1, 'bench', this.s.down * 0.62, 0.07)); this.once('front', s > 0.02, () => this.reach(0, 'front', this.s.down * 0.5, 0.02));
    this.once('land', s > land - 0.02, () => { this.kick('squash', -0.20); this.kick('sx', -1.1); this.kick('pitch', -1.0); this.kick('d00', 2.2); this.kick('d40', 1.6); }); this.once('lap', s > land + 0.04, () => this.reach(0, 'lap', 0.62, 0.05));
    for (const i of [0, 1]) this.once('foot' + i, s > (top ? 0.12 + i * 0.16 : 0.74 + i * 0.12), () => this.step(i, this.sat_(i), top ? 0.62 : 0.34, top ? 0.09 : 0.028)); this.limbs(dt);
  }
  // Settled: a soft slouch between small things to do. Each is something you can read from behind.
  settled_(T, dt) {
    const m = this.mind, S = this.body.S, lap = () => { this.reach(0, 'lap', 0.75, 0.05); this.reach(1, 'lap', 0.8, 0.05); }; this.put(this.spot, this.seat.yaw); this.squash = this.drift('squash', 0, 13, dt, 0.55); S.root = [this.squash, 0]; this.once('ease', T > 0.35, () => this.reach(1, 'lap', 0.75, 0.05)); m.swing = null; m.stride = 0;
    if (!this.calm && (m.next -= dt) < 0) {
      if (m.act) { m.act = null; m.next = any(1.8, 4); lap(); for (const i of [0, 1]) if (m.feet[i].at.out) this.step(i, this.sat_(i), 0.5, 0.03); m.lay = any(-0.02, 0.02); }
      else { const all = ['measure', 'back', 'forward', 'scarf', 'hat', 'back', 'forward', 'measure'].filter((a) => a !== m.last), a = (m.act = m.ask ?? (m.last ? all[Math.floor(Math.random() * all.length)] : 'measure')); m.last = a; m.since = this.t;
        if (a === 'measure') { this.reach(0, 'measure', 0.85, 0.03); m.next = any(4, 5.5); m.stare = [any(-0.35, 0.35), 0.02]; } else if (a === 'back') { this.reach(1, 'back', 0.6, 0.06); after(this, 0.14, () => this.reach(0, 'back', 0.6, 0.06)); m.next = any(5.5, 8.5); m.stare = [any(-0.3, 0.3), any(0.16, 0.34)]; if (this.drop < 0.62) for (const i of [0, 1]) after(this, 0.3 + i * 0.28, () => this.step(i, { ...this.sat_(i), z: ANKLE[1] + (i ? 0.150 : 0.205), x: i ? 0.075 : -0.03, yaw: i ? 0.22 : -0.10, tip: i ? 0.20 : 0.30, y: this.sat_(i).y + (i ? 0.012 : 0.035), out: 1 }, 0.55, 0.045)); }
        else if (a === 'forward') { this.reach(0, 'knee', 0.7, 0.04); after(this, 0.10, () => this.reach(1, 'knee', 0.7, 0.04)); m.next = any(5, 8); m.stare = null; if (Math.random() < 0.7) after(this, 1.2, () => (m.beat = any(2, 3.6))); } else { this.reach(1, a, 0.7, 0.05); m.next = any(2.2, 3.2); m.stare = [a === 'hat' ? any(-0.2, 0.2) : any(0.1, 0.4), a === 'hat' ? -0.08 : -0.16]; } }
    }
    for (const j of (m.later ??= [])) if ((j.t -= dt) <= 0) { j.f(); j.t = Infinity; } m.later = m.later.filter((j) => j.t < Infinity);
    const a = m.act, sky = a === 'back', on = a === 'forward', eyes = m.stare && a ? [m.stare[0] + (sky ? 0.22 * Math.sin((this.t - m.since) * 0.55) : 0), m.stare[1]] : [m.to[0], m.to[1] - (T < 1.2 ? 0.05 : 0.02)]; this.lay = a ? (sky ? 0 : 0.012) : m.lay ?? 0;
    this.carry(dt, { spine: sky ? [0.20, 0, 0.02] : on ? [-0.34, 0, -0.03] : a === 'measure' ? [0.02, 0.10, 0.03] : [-0.10 + 0.02 * Math.sin(this.t * 0.31), 0, (m.lay ?? 0) * -2.4], lean: sky ? 0.10 : on ? -0.16 : 0, head: [eyes[0], eyes[1], a === 'measure' ? 0.15 : a === 'scarf' ? -0.12 : 0], quick: 3.4 }); this.limbs(dt);
  }
  // Up again. The feet are drawn in and the hands push off before anything rises; the head comes level last, and they rock onto both feet.
  rising(s, T, dt) {
    const m = this.mind, S = this.body.S, top = this.onTop, y1 = -this.deep + TALL - HIP[0], z1 = this.stand + 0.012 - HIP[1], y = top ? span(0.14, 0.92, s) : swift((s - 0.10) / 0.86) * 0.86 + 0.14 * span(0.1, 0.9, s), z = span(-0.02, 0.74, s); this.put(this.spot, this.seat.yaw); m.later = []; m.beat = 0;
    this.once('push', true, () => { this.reach(0, 'knee', 0.34, 0.04); this.reach(1, m.hands[1].to === 'back' ? 'bench' : 'knee', 0.36, 0.04); this.step(0, top ? { ...this.stood_(0) } : { ...this.stood_(0), z: this.stand - 0.11 }, top ? 0.6 : 0.30, top ? 0.12 : 0.035); }); this.once('second', T > (top ? 0.22 : 0.12), () => this.step(1, this.stood_(1), top ? 0.6 : 0.30, top ? 0.12 : 0.03));
    this.squash = this.drift('squash', 0, 11, dt, 0.5); S.root = [mix(0, y1 - 0.004, y) + this.squash, mix(0, z1, z)]; const fold = hill(-0.34, 0.92, s) ** 0.85; this.lay = 0.020 * hill(0.35, 1.35, s);
    this.carry(dt, { lean: -0.52 * fold, spine: [-0.28 * fold + 0.035 * span(0.8, 1, s), 0, -0.05 * hill(0.3, 1.2, s)], head: [0, s < 0.2 ? -0.10 : 0.03, 0], quick: 6.2 }); m.swing = [0, 1].map((i) => 0.07 * Math.sin((s - 0.6) * 5 + i) * span(0.5, 0.8, s) * (1 - span(1, 1.7, s)));
    for (const i of [0, 1]) this.once('drop' + i, s > 0.50 + i * 0.07, () => this.reach(i, 'hang', 0.62, 0.02)); this.once('tall', s > 0.90, () => this.kick('squash', 0.085)); if (!top) this.once('even', s > 0.86, () => this.step(0, this.stood_(0), 0.34, 0.045)); this.limbs(dt);
  }
  // For people who ask for less motion: through blank paper to the settled view, and back.
  still(view) {
    const s = this.s, out = s.dip, back = s.dip * 1.5, T = this.time; this.lowers = 1; this.uniforms.born.value = 1; this.put(this.spot, this.seat.yaw); this.pose(0);
    if (this.phase === 'down') { this.veil = Math.min(1, T / out); this.lowers = 0; if (T >= out) { this.phase = 'here'; this.time = 0; this.show(true); this.view(view, 0, 1, 1); } }
    else if (this.phase === 'here') { this.veil = Math.max(0, 1 - T / back); this.view(view, 0, 1, 1); }
    else if (this.phase === 'up') { this.veil = Math.min(1, T / out); if (T >= out) { this.phase = 'leave'; this.time = 0; this.show(false); this.leave(view); } }
    else { this.show(false); this.lowers = 0; this.veil = Math.max(0, 1 - T / back); this.walker.update(0.016, view); if (this.veil <= 0) this.reset(); }
  }
  // Where the body is: p is the ground between their feet when they stand.
  put(p, yaw) { const m = new THREE.Matrix4().makeRotationY(yaw + Math.PI).setPosition(V(p.x, p.y + this.deep + 0.004, p.z).addScaledVector(ahead(yaw), -this.stand)); this.at_ = V(m.elements[12], m.elements[13], m.elements[14]); this.yaw_ = yaw; for (const o of this.meshes) { o.matrix.copy(m); o.matrixWorld.copy(m); } }
  place0() { this.drop = this.deep = 0.5; this.stand = FEET; this.did = {}; this.time = 0; this.mind = null; this.fresh(); this.put(V(0, 0, 0), 0); this.pose(0); } // only so the shaders are ready
  // Sitting still, all at once: for people who ask for less motion.
  pose() { const m = this.mind ?? this.fresh(), S = this.body.S; this.mine = 1; S.root = [0, 0]; S.side = 0; for (const h of m.hands) { h.to = 'lap'; h.t = 1; h.from = null; } m.feet.forEach((f, i) => { f.at = this.sat_(i); f.t = 1; f.from = null; }); this.carry(0.016, { spine: [-0.10, 0, 0] }); this.limbs(0.016); }
  // The two views from outside: side on and wide for the movement, then round behind their shoulder. Whichever side has room.
  shots() {
    const s = this.s, q = this.seat, mid = this.mid = V(q.x, q.y + 0.80, q.z).addScaledVector(ahead(q.yaw), 0.06), room = (deg, far, h) => { const d = this.away(deg, far, h), l = d.length(); let free = l; const side = V(-d.z, 0, d.x).normalize().multiplyScalar(0.28); for (const o of [mid, mid.clone().add(V(0, 0.4, 0)), mid.clone().add(V(0, -0.2, 0)), mid.clone().add(side), mid.clone().sub(side)]) { const hit = this.look_(o, d.clone().normalize()); if (hit < free + 0.3) free = Math.min(free, hit - 0.3); } if (this.inside) for (const [k, lo, hi] of [['x', this.inside[0], this.inside[1]], ['z', this.inside[2], this.inside[3]]]) { const c = mid[k] + d[k]; if (c < lo) free = Math.min(free, l * (mid[k] - lo) / (mid[k] - c)); if (c > hi) free = Math.min(free, l * (hi - mid[k]) / (c - mid[k])); } return Math.max(0.6, free) / l; }, dir0 = this.start.yaw,
      hid = (deg, far, h) => { const d = this.away(deg, far, h), l = Math.hypot(d.x, d.z); let n = 0; for (const o of this.life.solids) { const x = o.x - mid.x, z = o.z - mid.z, a = (x * d.x + z * d.z) / l, c = Math.abs(x * d.z - z * d.x) / l; if (a > 0.5 && a < l + 0.6 && c < o.r + 0.4) n += 0.7; }
        const c = mid.clone().add(d); for (let i = 0; i < 8; i++) if (this.look_(c, V(Math.cos(i * 0.785), 0, Math.sin(i * 0.785))) < 0.34) n += 1.2; const to = d.clone().negate().normalize(); for (const a of [-0.42, -0.22, 0.22, 0.42]) if (this.look_(c, to.clone().applyAxisAngle(V(0, 1, 0), a)) < far * 0.62) n += 0.8; return n; }; // pots and barrels in the way, or something right against the lens
    const pick = (list, want, far, h, side) => { let best = null; for (const a of list) for (const g of side ? [side] : [1, -1]) { const k = room(a * g, far, h), cost = Math.abs(a - want) / 60 + Math.max(0, 0.96 - k) * 4 + hid(a * g, far * k, h) + (g < 0 ? 0.05 : 0) + (side ? 0 : Math.abs(arc(0, q.yaw + rad(g * (180 - a)) - dir0, 1)) * 0.25); if (!best || cost < best.cost) best = { deg: a * g, far: far * k, h, cost, side: g }; } return best; };
    this.wide = pick([s.profile, 98, 84, 125, 70, 138, 55, 150], s.profile, s.wide, 0.10); this.rest = pick([s.behind, 48, 22, 62, 78, 95, 112, 130], s.behind, s.back, s.above, this.wide.side);
  }
  look_(o, d) { this.eyes ??= new THREE.Raycaster(); this.eyes.set(o, d); return Math.min(this.life.cast(o, d)?.distance ?? 99, this.eyes.intersectObjects(this.around?.() ?? [], false)[0]?.distance ?? 99); } // how far you can see that way, borrowed scenery included
  away(deg, far, h) { const a = this.seat.yaw + Math.PI + rad(deg); return ahead(a).multiplyScalar(Math.sqrt(Math.max(0.1, far * far - h * h))).add(V(0, h, 0)); }
  // out: from your eyes (0) to the outside view (1). round: from the wide view (0) to the settled one (1).
  view(view, zoom, out, round) {
    this.settled = round; const s = this.s, a = this.wide, b = this.rest, t = this.t, deg = mix(a.deg, b.deg, round) - this.look[0] * 20, far = mix(a.far, b.far, round), h = mix(a.h, b.h, round), rise = this.uniforms.root.value, mid = this.mid.clone().add(V(0, rise.y * 0.9, 0)).addScaledVector(ahead(this.seat.yaw), rise.z * 0.9), eye = mid.clone().add(this.away(deg, far, h - this.look[1] * 0.3)).add(V(0, 0.006 * Math.sin(t * 0.7), 0));
    const to = mid.clone().sub(eye), yaw = Math.atan2(-to.x, -to.z), gap = arc(0, this.seat.yaw - yaw, 1), turn = Math.sign(gap) * Math.min(Math.abs(gap), rad(mix(5, 17, round))), pitch = mix(Math.atan2(to.y, Math.hypot(to.x, to.z)), rad(-s.tilt), round * 0.7); // they stand to one side, looking into the picture
    view.position.copy(this.first.p).lerp(eye, out); let Y = yaw + turn + this.look[0] * 0.8, P = pitch + this.look[1];
    if (out < 1) { const g = mid.clone().sub(view.position), a = new THREE.Euler().setFromQuaternion(this.first.q, 'YXZ'), on = soft(out * 2.2), l = Math.hypot(g.x, g.z), sure = soft((l - 0.3) / 0.7), side = arc(Y, Math.atan2(-g.x, -g.z) + turn * out, sure), low = mix(P, Math.atan2(g.y, l), sure * (1 - out)); Y = arc(a.y, side, on); P = mix(a.x, low, on); } // backing away, eyes on the seat all the while
    view.quaternion.setFromEuler(new THREE.Euler(P, Y, 0, 'YXZ')); view.updateMatrixWorld();
  }
}
