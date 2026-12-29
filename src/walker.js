import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), near = (rate, dt) => 1 - Math.exp(-rate * dt);

// The height of the road, by z, for places on a slope. Zero where the ground is level.
const level = (world) => { if (world.lvl) return world.lvl; const road = world.parts.find((p) => p.name === 'cobble')?.geometry.attributes.position, sum = new Map(); if (road && world.sloping) for (let i = 0; i < road.count; i++) { const k = Math.round(road.getZ(i)), a = sum.get(k) ?? [0, 0]; a[0] += road.getY(i); a[1]++; sum.set(k, a); } const at = (k) => { for (let d = 0; d < 30; d++) for (const j of [k - d, k + d]) if (sum.has(j)) { const a = sum.get(j); return a[0] / a[1]; } return 0; }, t = new Float32Array(121); for (let k = -60; k <= 60; k++) t[k + 60] = world.sloping ? at(k) : 0; return (world.lvl = (z) => { const v = Math.min(59.99, Math.max(-60, z)) + 60, i = Math.floor(v); return t[i] + (t[i + 1] - t[i]) * (v - i); }); };

// A flat map of how far every spot is from the nearest solid thing, so walking slides smoothly along walls.
class Ground {
  constructor(world, life, lo = 0.34, hi = 1.8, frames = []) {
    const lvl = level(world); this.x0 = -16; this.z0 = -22; this.c = 0.1; this.w = 330; this.h = 430; const far = 99, d = (this.d = new Float32Array(this.w * this.h).fill(far)), mark = (x, z) => { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); if (i >= 0 && j >= 0 && i < this.w && j < this.h && !frames.some((f) => { const q = f.local(V(x, f.at[1] + 1, z)); return !f.flat && Math.abs(q.x) < f.w / 2 - 0.04 && Math.abs(q.z) < 0.4; })) d[j * this.w + i] = 0; }; // no wall across a doorway
    const line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05) + 1; for (let i = 0; i <= n; i++) mark(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); };
    // Whatever stands between shin and just over head height blocks the way.
    const cut = (poly, y, keep) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = keep * (p[1] - y) >= 0, b = keep * (q[1] - y) >= 0; if (a) o.push(p); if (a !== b) { const t = (y - p[1]) / (q[1] - p[1]); o.push([p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]); } }); return o; };
    for (const part of world.parts) { if (/grass|cobble|floor|hill|mountain/.test(part.name)) continue; const p = part.geometry.attributes.position, ix = part.geometry.index, n = ix ? ix.count : p.count, piece = part.geometry.attributes.piece;
      for (let i = 0; i < n; i += 3) { if (!part.leafy && CLIMB.test(world.objectOf[piece.getX(ix ? ix.getX(i) : i)])) continue; let poly = [0, 1, 2].map((k) => { const v = ix ? ix.getX(i + k) : i + k; return [p.getX(v), p.getY(v) - lvl(p.getZ(v)), p.getZ(v)]; }); if (poly.every((q) => q[1] < lo) || poly.every((q) => q[1] > hi)) continue; poly = cut(cut(poly, lo, 1), hi, -1); poly.forEach((q, k) => { const r = poly[(k + 1) % poly.length]; line([q[0], q[2]], [r[0], r[2]]); }); } }
    for (const s of life.solids) if (!s.top) for (let a = 0; a < 40; a++) mark(s.x + Math.cos(a) * s.r, s.z + Math.sin(a) * s.r); for (const [a, b] of life.fenceLines) line(a, b);
    const { w, h, c } = this, g = c * Math.SQRT2, at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? far : d[j * w + i]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = Math.min(d[j * w + i], at(i - 1, j) + c, at(i, j - 1) + c, at(i - 1, j - 1) + g, at(i + 1, j - 1) + g);
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) d[j * w + i] = Math.min(d[j * w + i], at(i + 1, j) + c, at(i, j + 1) + c, at(i + 1, j + 1) + g, at(i - 1, j + 1) + g);
  }
  room(x, z) { const u = (x - this.x0) / this.c - 0.5, v = (z - this.z0) / this.c - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; if (i < 0 || j < 0 || i >= this.w - 1 || j >= this.h - 1) return 0; const d = this.d, k = j * this.w + i; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + this.w] * (1 - f) + d[k + this.w + 1] * f) * g; }
  push(p, r) { for (let n = 0; n < 4; n++) { const d = this.room(p.x, p.z); if (d >= r) return; const e = 0.08, gx = this.room(p.x + e, p.z) - this.room(p.x - e, p.z), gz = this.room(p.x, p.z + e) - this.room(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; p.x += (gx / l) * (r - d); p.z += (gz / l) * (r - d); } }
}

// The tops of things you can climb: bench, crates, barrel, fountain, doorsteps. Solid from the side until your feet are near the top.
const CLIMB = /crates|fountain|window seat|fallen log/; // the fountain only up to its low steps; its rim is for sitting, not climbing
class Tops {
  constructor(world, life) {
    const lvl = level(world); this.x0 = -13; this.z0 = -20.5; this.c = 0.05; this.w = 520; this.h = 760; const t = (this.t = new Float32Array(this.w * this.h).fill(-9)), shut = (this.shut = new Uint8Array(this.w * this.h)), put = (i, j, y, no) => { if (i < 0 || j < 0 || i >= this.w || j >= this.h) return; if (no) shut[j * this.w + i] = 1; t[j * this.w + i] = Math.max(t[j * this.w + i], y); };
    for (const part of world.parts) { if (part.leafy || /grass|cobble|hill|mountain|paper/.test(part.name)) continue; const g = part.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, wet = part.name === 'water';
      for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)), kind = world.objectOf[g.attributes.piece.getX(v[0])], climb = CLIMB.test(kind), P = v.map((k) => [p.getX(k), p.getY(k), p.getZ(k)]), top = Math.max(...P.map((q) => q[1] - lvl(q[2]))); if (!climb && top > 0.36) continue; if (wet && top > 0.95) continue; // falling water is no obstacle
        const [A, B, C] = P, den = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(den) < 1e-6) continue; const u = (a, o) => Math.floor((a - o) / this.c);
        for (let j = u(Math.min(A[2], B[2], C[2]), this.z0); j <= u(Math.max(A[2], B[2], C[2]), this.z0); j++) for (let k = u(Math.min(A[0], B[0], C[0]), this.x0); k <= u(Math.max(A[0], B[0], C[0]), this.x0); k++) { const x = this.x0 + (k + 0.5) * this.c, z = this.z0 + (j + 0.5) * this.c, a = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / den, b = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / den, c = 1 - a - b; if (a > -0.01 && b > -0.01 && c > -0.01) put(k, j, a * A[1] + b * B[1] + c * C[1] - (wet ? 0.35 : 0), kind === 'fountain' && top > 0.36); } } }
    for (const s of life.solids) if (s.top) for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (Math.hypot(i, j) * this.c <= s.r) put(Math.floor((s.x - this.x0) / this.c) + i, Math.floor((s.z - this.z0) / this.c) + j, s.top);
  }
  each(x, z, r, f) { const n = Math.ceil(r / this.c), i0 = Math.floor((x - this.x0) / this.c), j0 = Math.floor((z - this.z0) / this.c); for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; const dx = x - (this.x0 + (i + 0.5) * this.c), dz = z - (this.z0 + (j + 0.5) * this.c), d = Math.hypot(dx, dz); if (d < r) f(this.t[j * this.w + i], dx, dz, d, this.shut[j * this.w + i]); } }
  // The highest thing under your feet that they could stand on.
  under(x, z, most) { let y = -9; this.each(x, z, 0.13, (t, dx, dz, d, no) => { if (!no && t <= most && t > y) y = t; }); return y; }
  closed(x, z) { return !!this.shut[Math.floor((z - this.z0) / this.c) * this.w + Math.floor((x - this.x0) / this.c)]; }
  exact(x, z) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); return this.t[j * this.w + i] ?? -9; }
  push(p, most, r) { for (let n = 0; n < 3; n++) { let sx = 0, sz = 0, close = r; this.each(p.x, p.z, r, (t, dx, dz, d, no) => { if (no || t > most) { const w = (r - d) ** 2 / (d || 1e-3); sx += dx * w; sz += dz * w; close = Math.min(close, d); } }); const l = Math.hypot(sx, sz); if (close >= r || l < 1e-9) return; p.x += (sx / l) * (r - close); p.z += (sz / l) * (r - close); } }
}

// You, walking through your own painting at eye height.
export class Walker {
  constructor(world, settings, life, calm, frames = []) {
    this.frames = frames;
    this.s = settings.walk; this.enter = settings.enter; this.calm = calm; this.ground = new Ground(world, life, undefined, undefined, frames); this.tops = new Tops(world, life); const bare = { solids: [], fenceLines: [] }; this.over = Array.from({ length: 8 }, (_, i) => [1.8 + i * 0.3, new Ground(world, bare, 1.8 + i * 0.3, 2.1 + i * 0.3)]); // porches, beams and branches, layer by layer
    this.floor = life.targets.filter((m) => /grass|cobble|floor/.test(m.name)); this.ray = new THREE.Raycaster(); this.keys = new Set(); this.reset();
  }
  // Starts exactly where the step-in leaves off, so nothing jumps.
  reset(keep = false) { const [x, y, z] = this.enter.stand, [a, b, c] = this.enter.look; this.pos = V(x, this.height(x, z), z); this.floorY = this.pos.y; this.lift = y - this.pos.y; this.vel = V(0, 0, 0); this.yaw = this.toYaw = Math.atan2(x - a, z - c); this.pitch = this.toPitch = Math.atan2(b - y, Math.hypot(a - x, c - z)); this.speed = 0; this.step = 0; this.air = 0; this.up = false; this.vy = 0; this.dip = 0; this.dipV = 0; this.steady = 1; this.asked = 0; this.climbing = null; this.moved = false; this.walked = false; this.free = false; this.edge = 0; this.keys.clear(); this.stick = null; this.thumb = null; this.look = null; if (!keep && document.pointerLockElement) document.exitPointerLock(); }
  // Pick up from exactly this view.
  take(view) { this.reset(true); this.moved = true; this.walked = true; this.view = view; const e = new THREE.Euler().setFromQuaternion(view.quaternion, 'YXZ'), p = view.position; this.pos.set(p.x, this.height(p.x, p.z), p.z); this.floorY = this.pos.y; this.lift = p.y - this.pos.y; this.yaw = this.toYaw = e.y; this.pitch = this.toPitch = e.x; }
  height(x, z) { this.ray.set(V(x, 6, z), V(0, -1, 0)); return this.ray.intersectObjects(this.floor, false)[0]?.point.y ?? 0; }
  // Steering: x is right, y is forward, each from -1 to 1.
  get wish() { const k = this.keys, on = (...a) => +a.some((c) => k.has(c)); let x = on('KeyD') - on('KeyA'), y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'); if (this.stick) { x += this.stick[0]; y += this.stick[1]; } const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  get moving() { return this.edge !== 0 || !!this.climbing || this.up || Math.abs(this.floorY - this.pos.y) > 1e-3 || this.asked > 0 || Math.abs(this.dip) + Math.abs(this.dipV) > 1e-3 || this.speed > 0.01 || this.wish.some(Boolean) || Math.abs(this.toYaw - this.yaw) + Math.abs(this.toPitch - this.pitch) > 1e-4; }
  turn(dx, dy) { this.wake(); const l = (v) => Math.max(-160, Math.min(160, v)) * 0.001 * this.s.look; this.toYaw -= l(dx); this.toPitch = Math.max(-1.15, Math.min(1.15, this.toPitch - l(dy))); }
  // The first step or look takes over from the resting view, wherever it had drifted to.
  wake() { if (this.moved || !this.view) return; this.moved = true; const e = new THREE.Euler().setFromQuaternion(this.view.quaternion, 'YXZ'); this.yaw = this.toYaw = e.y; this.pitch = this.toPitch = e.x; this.pos.x = this.view.position.x; this.pos.z = this.view.position.z; }
  // An opening that still holds paper is solid.
  hold() { for (const f of this.frames) { if (f.flat || (f.open && f.count)) continue; const q = f.local(this.pos); if (Math.abs(q.x) < f.w / 2 + 0.1 && q.y > -1 && q.y < f.h && q.z < f.z + this.s.radius && q.z > -1) { q.z = f.z + this.s.radius; this.pos.copy(q.applyMatrix4(f.M)); } } }
  // Step out of one place and into the next with nothing lost: same pace, same gaze, same half-finished stride.
  adopt(w, T, turned) { this.reset(true); for (const k of ['pitch', 'toPitch', 'speed', 'step', 'air', 'up', 'vy', 'dip', 'dipV', 'steady', 'asked', 'lift', 'edge', 'free', 'stick', 'thumb', 'look']) this[k] = w[k]; this.keys = new Set(w.keys); this.moved = this.walked = true; this.pos = w.pos.clone().applyMatrix4(T); this.floorY = this.pos.y; this.vel = w.vel.clone().transformDirection(T).multiplyScalar(w.vel.length()); this.yaw = w.yaw + turned; this.toYaw = w.toYaw + turned; w.keys.clear(); w.stick = w.thumb = w.look = null; w.edge = 0; }
  // Fences and walls hold at any height, so a jump never clears them.
  halt() { this.wake(); this.edge = 0; this.vel.set(0, 0, 0); this.speed = 0; this.keys.clear(); this.asked = 0; }
  face(yaw, view) { this.yaw = this.toYaw = yaw; this.pitch = this.toPitch = 0; this.moved = true; this.view = view; }
  // The top of whatever is in front of you, if you could stand on it.
  ledge() {
    if (this.up || this.climbing) return null; const y = this.pos.y;
    for (const side of [0, -0.4, 0.4]) { const fx = -Math.sin(this.yaw + side), fz = -Math.cos(this.yaw + side);
      for (let d = 0.2; d < 1.05; d += 0.05) { const top = (k) => this.tops.exact(this.pos.x + fx * k, this.pos.z + fz * k), h = top(d); if (h < y + 0.32) continue; if (this.tops.closed(this.pos.x + fx * d, this.pos.z + fz * d)) break; if (h > y + this.s.climb) break;
        for (const k of [0.3, 0.2, 0.1]) { const x = this.pos.x + fx * (d + k), z = this.pos.z + fz * (d + k); if (Math.abs(top(d + k) - h) > 0.12 || this.ground.room(x, z) < this.s.radius) continue; const eye = h + this.s.eye; if (this.over.some(([lo, g]) => lo < eye + 0.2 && lo + 0.3 > eye - 0.15 && g.room(x, z) < 0.3)) continue; return V(x, top(d + k), z); } break; } }
    return null;
  }
  climb() { const to = this.ledge(); if (!to) return false; this.wake(); this.halt(); this.climbing = { from: this.pos.clone(), to, t: 0, long: 0.55 + 0.3 * (to.y - this.pos.y) }; return true; }
  // Facing something you can stand on, a jump carries you up onto it.
  jump() { if (this.climbing) return; this.walked = true; if (this.climb()) return; this.wake(); this.asked = 0.12; }
  update(dt, view) {
    this.view = view; const [ix, iy] = this.wish, s = this.s, going = ix || iy, spin = +this.keys.has('ArrowLeft') - +this.keys.has('ArrowRight'); if (going || spin) { this.wake(); this.walked = true; } if (!this.moved) return;
    this.toYaw += (spin * 1.7 - this.edge * 1.9) * dt; this.yaw += (this.toYaw - this.yaw) * near(22, dt); this.pitch += (this.toPitch - this.pitch) * near(22, dt);
    const top = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? s.run : s.speed, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.vel.lerp(V((fx * iy - fz * ix) * top, 0, (fz * iy + fx * ix) * top), near(this.up ? 2.5 : going ? 7 : 9, dt));
    if (this.climbing) { const c = this.climbing, soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }; c.t += dt / c.long; const up = soft(c.t / 0.75), on = soft((c.t - 0.35) / 0.65); this.pos.set(c.from.x + (c.to.x - c.from.x) * on, c.from.y + (c.to.y - c.from.y) * up, c.from.z + (c.to.z - c.from.z) * on); this.vel.set(0, 0, 0); this.floorY = this.pos.y; // hands on the edge, up, then over
      const lean = this.calm ? 0 : Math.sin(Math.PI * Math.min(1, c.t)); view.position.set(this.pos.x, this.pos.y + this.lift - lean * 0.07, this.pos.z); view.quaternion.setFromEuler(new THREE.Euler(this.pitch - lean * 0.09, this.yaw, lean * 0.02, 'YXZ')); view.updateMatrixWorld(); if (c.t >= 1) { this.climbing = null; this.floorY = c.to.y; } return; }
    const x = this.pos.x, z = this.pos.z, reach = this.up ? s.grab : Math.max(s.stepUp, this.floorY - this.pos.y + 0.05), n = Math.max(1, Math.ceil((this.vel.length() * dt) / 0.05)), eye = this.pos.y + this.lift;
    for (let i = 0; i < n; i++) { this.pos.addScaledVector(this.vel, dt / n); this.tops.push(this.pos, this.pos.y + reach, this.pos.y > 0.3 ? 0.2 : 0.3); if (this.pos.y > 0.14) for (const [lo, g] of this.over) if (lo < eye + 0.2 && lo + 0.3 > eye - 0.15) g.push(this.pos, 0.3); this.ground.push(this.pos, s.radius); this.hold(); }
    const under = (this.floorY = Math.max(this.height(this.pos.x, this.pos.z), this.tops.under(this.pos.x, this.pos.z, this.pos.y + reach)));
    if (this.asked > 0 && !this.up) { this.asked = 0; let h = s.jump; for (const [lo, g] of this.over) if (lo + 0.3 > eye && g.room(this.pos.x, this.pos.z) < 0.34) { h = Math.min(h, Math.max(0.08, lo - eye - 0.2)); break; } this.vy = Math.sqrt(2 * s.gravity * h); this.up = true; } // lower under a porch
    else if (!this.up && this.pos.y - under > 0.35) { this.up = true; this.vy = 0; } // stepped off an edge
    if (this.up) { this.pos.y += this.vy * dt - 0.5 * s.gravity * dt * dt; this.vy -= s.gravity * dt; if (this.pos.y <= under && (this.vy <= 0 || under - this.pos.y > 0.05)) { this.dipV = this.calm ? 0 : Math.max(-0.9, Math.min(0, this.vy) * 0.22); this.up = false; this.vy = 0; if (under - this.pos.y < 0.12) this.pos.y = under; } }
    else this.pos.y += (under - this.pos.y) * near(under - this.pos.y > 0.12 ? 9 : 12, dt); // up a step, or the last bit onto a crate
    this.asked = Math.max(0, this.asked - dt); this.air = this.up ? Math.max(1e-4, this.pos.y - under) : 0;
    for (let i = 0; i < 4; i++) { this.dipV += (-this.dip * 160 - this.dipV * 20) * (dt / 4); this.dip += (this.dipV * dt) / 4; } this.steady += ((this.up ? 0 : 1) - this.steady) * near(10, dt); // knees give a little on landing
    const went = Math.hypot(this.pos.x - x, this.pos.z - z); this.speed += (went / Math.max(dt, 1e-3) - this.speed) * near(10, dt); if (!this.up) this.step += went * 4.1; this.lift += (s.eye - this.lift) * near(3, dt);
    const sway = this.calm ? 0 : s.sway * Math.min(1, this.speed / s.speed) * this.steady; view.position.set(this.pos.x - fz * Math.sin(this.step / 2) * sway * 0.6, this.pos.y + this.lift + this.dip + Math.sin(this.step) * sway, this.pos.z + fx * Math.sin(this.step / 2) * sway * 0.6); view.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')); view.updateMatrixWorld();
  }
  // Moving the mouse looks around, no click needed. The first key press captures the pointer, which browsers only allow
  // after a press; until then the view keeps turning at the window's edge. Esc hands the pointer back until you move again.
  // Keys, mouse and thumbs. "ready" says whether you are inside the scene.
  listen(canvas, ready, sitter, arch) { // arch: what a click does when you are looking at the page in the archway
    const turn = (x, y) => (sitter.on ? sitter.turn(x, y) : this.turn(x, y)), known = /^(Key[WASDE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/, locked = () => document.pointerLockElement === canvas, capture = () => { this.free = false; if (locked() || matchMedia('(pointer: coarse)').matches) return; try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* looking still works without it */ } };
    let held = false; document.addEventListener('pointerlockchange', () => { if (locked()) { held = true; this.edge = 0; } else if (held) { held = false; this.free = ready(); } }); document.addEventListener('pointerleave', () => (this.edge = 0)); document.documentElement.addEventListener('mouseleave', () => (this.edge = 0));
    addEventListener('keydown', (e) => { if (!known.test(e.code) || e.metaKey || e.ctrlKey || e.altKey || !ready() || (/^Arrow|Space/.test(e.code) && e.target.closest?.('#panel'))) return; if (e.code === 'Space') e.preventDefault(); if (!e.repeat) capture(); if (sitter.on) { if (!e.repeat && !e.code.startsWith('Shift')) sitter.rise(); return; } if (e.code === 'Space' || e.code === 'KeyE') { if (!e.repeat) e.code === 'KeyE' ? arch.pick() || sitter.use() : this.jump(); return; } this.keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.edge = 0; this.stick = this.thumb = this.look = null; });
    canvas.addEventListener('pointerdown', (e) => { if (!ready()) return;
      if (e.pointerType === 'touch') { canvas.setPointerCapture?.(e.pointerId); if (e.clientX < innerWidth / 2 && !this.thumb && !sitter.on) { this.thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.stick = [0, 0]; } else this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, tap: e.timeStamp, x0: e.clientX, y0: e.clientY }; return; }
      if (!sitter.on && arch.pick()) return; capture(); });
    canvas.addEventListener('pointermove', (e) => { if (!ready()) return; if (e.pointerType === 'mouse') { if (this.free) return; turn(e.movementX, e.movementY); const u = (e.clientX / innerWidth) * 2 - 1; this.edge = locked() || sitter.on ? 0 : Math.sign(u) * Math.max(0, (Math.abs(u) - 0.86) / 0.14); return; }
      if (this.thumb?.id === e.pointerId) { const x = (e.clientX - this.thumb.x) / 56, y = (this.thumb.y - e.clientY) / 56, d = Math.hypot(x, y), l = Math.max(1, d); this.stick = d < 0.15 ? [0, 0] : [x / l, y / l]; }
      else if (this.look?.id === e.pointerId) { turn((e.clientX - this.look.x) * 1.5, (e.clientY - this.look.y) * 1.5); this.look.x = e.clientX; this.look.y = e.clientY; } });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { const k = this.look; if (t === 'pointerup' && k?.tap && k.id === e.pointerId && e.timeStamp - k.tap < 250 && Math.hypot(e.clientX - k.x0, e.clientY - k.y0) < 12) sitter.on ? sitter.rise() : arch.pick() || this.jump(); if (this.thumb?.id === e.pointerId) this.thumb = this.stick = null; if (this.look?.id === e.pointerId) this.look = null; });
  }
}
