import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Sitting down. The view pulls back out of your painter's eyes until all of them is in the picture. They step to the seat,
// turn and sit; then the view drifts round behind them to share what they see. Standing up plays the other way.
// You can glance around a little while they sit; their head follows.
const V = (x, y, z) => new THREE.Vector3(x, y, z), rad = THREE.MathUtils.degToRad, near = (rate, dt) => 1 - Math.exp(-rate * dt), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, span = (a, b, t) => soft((t - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, arc = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// The body from the side, as (height, forward) from the seat: hip, knee, ankle; the sole is a little below the ankle.
const HIP = [0.088, -0.02], ANKLE = [-0.42, 0.497], THIGH = 0.475, SHIN = Math.hypot(0.508, 0.042), SOLE = 0.096, TALL = SOLE + THIGH + SHIN - 0.012, SHIN0 = Math.atan2(-0.508, 0.042), FEET = 0.50;
const ahead = (yaw) => V(-Math.sin(yaw), 0, -Math.cos(yaw));
export class Sitter {
  static async load(url) { const g = await new GLTFLoader().loadAsync(url); let mesh; g.scene.traverse((o) => { if (o.isMesh) mesh = o; }); return mesh; }
  constructor(mesh, ink, color, life, walker, settings, calm, seats) { // seats: where, and which way (degrees) you face. A ring, like the fountain's rim, faces out from wherever you came.
    this.s = settings.sit; this.life = life; this.walker = walker; this.calm = calm; this.uniforms = { born: { value: 0 }, head: { value: new THREE.Vector2() }, legs: { value: new THREE.Vector2() }, breath: { value: 0 }, lean: { value: 0 }, tall: { value: 0 }, spine: { value: new THREE.Vector3() }, sleeves: { value: new THREE.Vector4() }, arms: { value: [new THREE.Matrix3(), new THREE.Matrix3()] } }; for (const k of ['hips', 'knees', 'feet', 'root']) this.uniforms[k] = { value: new THREE.Vector2() };
    const g = mesh.geometry, map = mesh.material.map; map.anisotropy = 8; g.setAttribute('piece', g.attributes._group); g.setAttribute('limb', g.attributes._limb); g.setAttribute('pose', g.attributes._pose); g.setAttribute('arm', g.attributes._arm); const live = { defines: { SITTER: 1 }, uniforms: this.uniforms };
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
    const floor = Math.max(w.height(out.x, out.z), w.tops.under(out.x, out.z, s.y - 0.25)); this.drop = s.y - floor; this.deep = this.onTop ? 0 : Math.max(this.drop, 0.515); this.stand = this.onTop ? 0.03 : FEET;
    this.spot = V(s.x, this.onTop ? s.y : floor, s.z).addScaledVector(f, this.stand); this.start = { p: w.pos.clone(), yaw: w.yaw }; this.walk = Math.min(1.5, 0.35 + Math.hypot(w.pos.x - this.spot.x, w.pos.z - this.spot.z) * 0.7 + Math.abs(arc(0, s.yaw - w.yaw, 1)) * 0.16); this.shots(); return true;
  }
  rise() { if (this.phase === 'here') { this.phase = 'up'; this.time = 0; this.from = null; } }
  turn(dx, dy) { const s = this.s; this.want[0] = clamp(this.want[0] - dx * 0.0011 * s.look, rad(s.yaw)); this.want[1] = clamp(this.want[1] - dy * 0.0009 * s.look, rad(s.pitch)); }
  update(dt, view) {
    this.time += dt; const s = this.s, u = this.uniforms, w = this.walker, k = this.calm ? 0 : 1, t = this.t = (this.t ?? 0) + dt, q = this.seat, T = this.time;
    for (const i of [0, 1]) this.look[i] += (this.want[i] - this.look[i]) * near(4.5, dt);
    this.idle(dt, k);
    if (this.calm) return this.still(view);
    let up = 0; const hang = Math.min(1, Math.max(0, (this.drop - 0.6) / 0.25)); this.lowers = 1; this.show(true);
    if (this.phase === 'down') {
      const a = soft(T / this.walk), sat = (T - this.walk * 0.92) / s.down; this.lowers = Math.min(1, T / 0.3); up = 1 - Math.min(1, Math.max(0, sat)); 
      const p = this.start.p.clone().lerp(this.spot, a), went = Math.hypot(this.start.p.x - this.spot.x, this.start.p.z - this.spot.z), pace = Math.sin(Math.PI * Math.min(1, T / this.walk)); this.put(p, arc(this.start.yaw, q.yaw, a)); this.pose(up, T < this.walk ? [(a * (went + 0.5)) / 0.42 * Math.PI, pace] : null);
      this.view(view, s.zoom, soft(T / s.zoom), 0); const d = Math.hypot(view.position.x - p.x, view.position.z - p.z); this.show(d > 0.62); if (d > 0.75) u.born.value = Math.min(1, u.born.value + dt / s.paint); if (sat >= 1) { this.phase = 'here'; this.time = 0; } return;
    }
    if (this.phase === 'here') { this.put(this.spot, q.yaw); this.pose(0); this.fidget(Math.min(1, T / 1.5)); const live = Math.min(1, T); u.legs.value.set(live * hang * (0.10 + 0.13 * Math.sin(t * 1.25)), live * hang * (0.04 + 0.11 * Math.sin(t * 1.25 + 2.1))); this.view(view, 0, 1, soft(T / s.settle)); return; }
    // Up: the view eases a little wider, they stand, then it returns to their eyes as they fade from in front of it.
    u.legs.value.multiplyScalar(Math.exp(-dt * 7)); this.want = [0, 0]; const stood = Math.max(0, (T - 0.3) / s.up), back = Math.max(0, (T - 0.3 - s.up * 0.94) / s.home); this.put(this.spot, q.yaw); this.pose(Math.min(1, stood));
    this.from ??= this.settled; this.view(view, 0, 1, this.from * (1 - 0.8 * soft(T / 1.2))); u.born.value = 1 - span(0.12, 0.42, back);
    if (back > 0) { const e = V(this.spot.x, this.spot.y + w.s.eye, this.spot.z), b = soft(back); view.position.lerp(e, b); view.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.yaw, 0, 'YXZ')), b); view.updateMatrixWorld(); if (Math.hypot(view.position.x - e.x, view.position.z - e.z) < 0.62) this.show(false); }
    if (back >= 1) { this.leave(view); this.reset(); }
  }
  leave(view) { const w = this.walker; w.pos.set(this.spot.x, this.spot.y, this.spot.z); w.floorY = w.pos.y; w.lift = w.s.eye; w.face(this.seat.yaw, view); this.from = null; }
  // Nobody sits like a statue: they breathe, glance about, turn to look, and shift their weight every so often. Each is a place to be, reached at its own pace.
  idle(dt, k) {
    const m = this.mind ??= { at: [0, 0], to: [0, 0], sway: [0, 0], lean: [0, 0], back: 0, v: {}, glance: 1.5, shift: 3, fiddle: 5, tap: 7, busy: 0, foot: 0, turn: 0, breath: 0 }, u = this.uniforms, any = (a, b) => a + Math.random() * (b - a), drift = (id, x, to, w) => { const v = m.v[id] ?? 0, h = Math.min(dt, 0.05), a = (to - x) * w * w - 2 * w * v; m.v[id] = v + a * h; return x + m.v[id] * h; }; m.k = k; /* drift: sets off gently and arrives gently */
    if ((m.glance -= dt) < 0) { m.glance = any(2.2, 6); const home = Math.random() < 0.35; const sky = !home && Math.random() < 0.22; m.back = sky ? 1 : 0; if (sky) m.glance += 1.5; m.to = home ? [any(-0.08, 0.08), any(-0.12, -0.02)] : sky ? [any(-0.3, 0.3), any(0.2, 0.34)] : [(Math.random() < 0.5 ? -1 : 1) * any(0.35, 0.85), any(-0.2, 0.1)]; }
    if ((m.shift -= dt) < 0) { m.shift = any(6, 12); m.lean = [any(-0.15, 0.03), (m.lean[1] > 0 ? -1 : 1) * any(0.03, 0.095)]; }
    if ((m.fiddle -= dt) < 0) { m.busy = any(2, 4); m.fiddle = m.busy + any(4, 9); } if ((m.tap -= dt) < 0) { m.beat = any(1.6, 3.2); m.tap = m.beat + any(6, 14); }
    m.busy = Math.max(0, m.busy - dt); m.beat = Math.max(0, (m.beat ?? 0) - dt); m.hand = (m.hand ?? 0) + ((m.busy > 0) - (m.hand ?? 0)) * near(3, dt); m.foot += ((m.beat > 0) - m.foot) * near(4, dt);
    const mine = Math.min(1, Math.hypot(...this.look) * 5), want = [k * m.to[0] * (1 - mine) + this.look[0] * 1.15, k * m.to[1] * (1 - mine) + this.look[1] * 0.7]; for (const i of [0, 1]) { m.at[i] = drift('at' + i, m.at[i], want[i], 4.6); m.sway[i] = drift('sway' + i, m.sway[i], m.lean[i] + (i ? 0 : m.back * 0.13), 2.1); }
    m.turn = drift('turn', m.turn, want[0], 2.6); m.breath += dt * 1.55; const b = Math.sin(m.breath); u.breath.value = k * (b + 0.25 * Math.sin(m.breath * 2 + 0.6)); // in a little quicker than out
    u.head.value.set(m.at[0] - m.turn * 0.42, m.at[1] + k * (0.012 * b - m.sway[0] * 0.7)); u.spine.value.set(k * (m.sway[0] + 0.008 * b), m.turn * 0.42, k * m.sway[1]);
  }
  // Settled: a soft slouch, the brush turning over in their fingers, a foot keeping time.
  fidget(on) {
    const m = this.mind, u = this.uniforms, t = this.t, k = on * m.k, s = u.spine.value; s.x -= 0.10 * on; u.head.value.y += 0.07 * on; s.z += k * 0.012 * Math.sin(t * 0.43);
    const h = k * m.hand, R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-h * (0.16 + 0.07 * Math.sin(t * 2.3)), h * 0.10 * Math.sin(t * 1.7), h * 0.05 * Math.sin(t * 2.9))); u.arms.value[1].premultiply(new THREE.Matrix3().setFromMatrix4(R)); u.sleeves.value.set(0, -h * 0.05, 0, 0);
    u.feet.value.x += k * m.foot * 0.20 * Math.max(0, Math.sin(t * 7.5)) ** 1.5 * (this.drop > 0.75 ? 0 : 1);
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
  put(p, yaw) { const m = new THREE.Matrix4().makeRotationY(yaw + Math.PI).setPosition(V(p.x, p.y + this.deep + 0.004, p.z).addScaledVector(ahead(yaw), -this.stand)); for (const o of this.meshes) { o.matrix.copy(m); o.matrixWorld.copy(m); } }
  place0() { this.mind = null; this.drop = 0.52; this.deep = 0.515; this.stand = FEET; this.put(V(0, 0, 0), 0); this.pose(0); } // only so the shaders are ready
  // up: 0 sitting, 1 standing. The hips move and the feet stay where they are put; knees bend to suit. steps: how far through a stride, and how strongly.
  pose(up, steps = null) {
    const u = this.uniforms, top = this.onTop, ground = -this.deep, y1 = ground + TALL - HIP[0], z1 = this.stand + 0.005 - HIP[1];
    const root = top ? [mix(0, y1, span(0.12, 1, up)), mix(0, z1, span(0, 0.7, up))] : [mix(0, y1, span(0.16, 1, up)), mix(0, z1, span(0, 0.8, up))]; u.root.value.set(...root);
    const fold = Math.sin(Math.PI * Math.min(1, up / 0.92)) ** 1.3, stride = steps ? steps[1] * Math.sin(steps[0]) : 0, tilt = steps ? steps[1] * Math.cos(steps[0]) : 0; // the back curls into the movement and the chin stays up; walking, the shoulders turn against the hips
    u.lean.value = -0.44 * fold - (steps ? 0.05 * steps[1] : 0); u.tall.value = span(0.3, 1, up); const p = u.spine.value; p.x -= 0.30 * fold; p.y += tilt * 0.10; p.z += stride * 0.03; u.head.value.y += 0.34 * fold; u.head.value.x -= tilt * 0.08;
    const rest = span(0.35, 1, up); u.sleeves.value.set(tilt * 0.36 + 0.03 * rest, -tilt * 0.36 - 0.02 * rest, -0.13 * rest, 0.12 * rest); root[0] += steps ? Math.abs(stride) * 0.018 : 0; u.root.value.set(...root);
    const reachZ = top ? span(0.12, 0.6, up) : span(0, 0.4, up), reachY = top ? span(0, 0.42, up) : reachZ, foot = [mix(ANKLE[0], ground + SOLE, reachY), mix(ANKLE[1], this.stand, reachZ)];
    for (const [i, side] of [0, Math.PI].entries()) {
      let [fy, fz] = foot; if (steps) { const c = steps[0] + side; fy += Math.max(0, Math.sin(c)) * 0.10 * steps[1]; fz += Math.cos(c) * -0.17 * steps[1]; } else fz += (i ? 1 : -1) * 0.02 * up;
      const hy = HIP[0] + root[0], hz = HIP[1] + root[1]; let dy = fy - hy, dz = fz - hz, d = Math.hypot(dy, dz); const most = THIGH + SHIN - 0.001; if (d > most) { dy *= most / d; dz *= most / d; d = most; }
      const line = Math.atan2(dy, dz), bend = Math.acos(Math.min(1, Math.max(-1, (THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d)))), thigh = line + bend, ky = Math.sin(thigh) * THIGH, kz = Math.cos(thigh) * THIGH, shin = Math.atan2(dy - ky, dz - kz) - SHIN0, set = (n, v) => u[n].value.setComponent(i, v);
      set('hips', thigh); set('knees', shin - thigh); set('feet', -shin);
      const s = i ? 1 : -1, was = V(s < 0 ? 0.144 : -0.114, s < 0 ? -0.079 : -0.061, s < 0 ? 0.298 : 0.279).normalize(), swing = steps ? Math.cos(steps[0] + side) * 0.35 * steps[1] : 0, want = V(s < 0 ? 0.03 : -0.02, -0.9, s < 0 ? 0.34 : 0.30 + swing).normalize(), q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(was, want), span(0.3, 1, up)); // forearms: from the lap to hanging by their side
      u.arms.value[i].setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    }
  }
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
    this.settled = round; const s = this.s, a = this.wide, b = this.rest, t = this.t, deg = mix(a.deg, b.deg, round) - this.look[0] * 20, far = mix(a.far, b.far, round), h = mix(a.h, b.h, round), rise = this.uniforms.root.value, mid = this.mid.clone().add(V(0, rise.x * 0.9, 0)).addScaledVector(ahead(this.seat.yaw), rise.y * 0.9), eye = mid.clone().add(this.away(deg, far, h - this.look[1] * 0.3)).add(V(0, 0.006 * Math.sin(t * 0.7), 0));
    const to = mid.clone().sub(eye), yaw = Math.atan2(-to.x, -to.z), gap = arc(0, this.seat.yaw - yaw, 1), turn = Math.sign(gap) * Math.min(Math.abs(gap), rad(mix(5, 17, round))), pitch = mix(Math.atan2(to.y, Math.hypot(to.x, to.z)), rad(-s.tilt), round * 0.7); // they stand to one side, looking into the picture
    view.position.copy(this.first.p).lerp(eye, out); let Y = yaw + turn + this.look[0] * 0.8, P = pitch + this.look[1];
    if (out < 1) { const g = mid.clone().sub(view.position), a = new THREE.Euler().setFromQuaternion(this.first.q, 'YXZ'), on = soft(out * 2.2), l = Math.hypot(g.x, g.z), sure = soft((l - 0.3) / 0.7), side = arc(Y, Math.atan2(-g.x, -g.z) + turn * out, sure), low = mix(P, Math.atan2(g.y, l), sure * (1 - out)); Y = arc(a.y, side, on); P = mix(a.x, low, on); } // backing away, eyes on the seat all the while
    view.quaternion.setFromEuler(new THREE.Euler(P, Y, 0, 'YXZ')); view.updateMatrixWorld();
  }
}
