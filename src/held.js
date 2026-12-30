import * as THREE from 'three';
import { Build } from './life.js';

// The brush in your hand. The handle follows the view a beat late, and the bristles ease after it: they trail
// softly behind every turn, step and jump, then settle with barely a swing.
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const ROOT = 0.70; // where the bristles leave the metal, along a brush one unit long

function brush() {
  const b = new Build(1), round = (from) => { const { position: p, normal: n } = b.a; for (let i = from; i < p.length; i += 3) { const l = Math.hypot(p[i], p[i + 2]) || 1, v = V(p[i] / l, 0.12, p[i + 2] / l).normalize(); n[i] = v.x; n[i + 1] = v.y; n[i + 2] = v.z; } };
  const turned = (rows, n = 20) => { const from = b.a.position.length; b.piece(); b.lathe(V(0, 0, 0), rows, n); round(from); };
  b.begin({});
  turned([[0.018, -0.35, 'teal'], [0.026, 0, 'teal'], [0.036, 0.3, 'teal'], [0.034, 0.46, 'teal']]);              // lacquered handle
  turned([[0.0345, 0.46, 'cream'], [0.0335, 0.475, 'cream']]); turned([[0.0335, 0.475, 'wood'], [0.029, 0.535, 'wood']]); // a painted band, then bare wood
  turned([[0.031, 0.53, 'blue'], [0.033, 0.565, 'blue']]); turned([[0.036, 0.565, 'lilac'], [0.036, 0.58, 'lilac']]); turned([[0.033, 0.58, 'blue'], [0.0335, 0.6, 'blue']]); turned([[0.0365, 0.6, 'lilac'], [0.0365, 0.615, 'lilac']]); turned([[0.034, 0.615, 'blue'], [0.038, 0.705, 'blue']]); // crimped metal collar
  const belly = (u) => 0.036 + 0.022 * Math.sin(Math.PI * Math.min(1, u * 1.25)) - 0.036 * u ** 2.2, y = (u) => ROOT + 0.3 * u, rows = []; for (let i = 0; i <= 12; i++) { const u = i / 12; rows.push([i === 12 ? 0 : Math.max(0.002, belly(u) * 0.93), y(u), u < 0.42 ? 'wood' : 'coral']); } turned(rows);
  const core = b.p; for (let k = 0; k < 34; k++) { // locks of hair laid round it, each ending at its own length
    const t = k * 2.39996, start = (k % 3) * 0.05, end = 0.72 + ((k * 7) % 11) * 0.026, wide = 0.2 + ((k * 5) % 7) * 0.025, from = b.a.position.length; if (k % 4 === 0) b.piece(); else b.p = core;
    const at = (u, s) => { const e = (u - start) / (end - start), a = t + s * wide * Math.sin(Math.PI * Math.min(0.97, 0.18 + e * 0.8)), r = Math.max(0.002, belly(u) * (1 + 0.035 * (k % 4))); return V(Math.cos(a) * r, y(u), Math.sin(a) * r); };
    for (let i = 0; i < 7; i++) { const u0 = start + ((end - start) * i) / 7, u1 = start + ((end - start) * (i + 1)) / 7, wet = 0.4 + ((k * 3) % 5) * 0.035; b.quad(at(u0, -1), at(u0, 1), at(u1, 1), at(u1, -1), u0 > wet ? (k % 5 === 0 ? 'pink' : 'coral') : k % 3 ? 'ginger' : 'wood'); } round(from);
  }
  const g = b.geometry(), p = g.attributes.position, soft = new Float32Array(p.count); for (let i = 0; i < p.count; i++) soft[i] = Math.max(0, (p.getY(i) - ROOT) / 0.3) ** 1.7;
  g.setAttribute('soft', new THREE.BufferAttribute(soft, 1)); return g;
}

export class Held {
  constructor(ink, color, life, settings, calm) {
    this.s = settings.held; this.calm = calm; this.hold = [0.19, -0.14, 0.088, -0.038]; /* where the end of the handle and the tip are held: right, up */ this.lean = V(0, 0, 0); this.uniforms = { lean: { value: this.lean } }; const live = { defines: { HELD: 1 }, uniforms: this.uniforms }, geo = brush();
    this.meshes = [[ink.scene, ink.material(life.map, 97, live)], [color.scene, color.material(life.map, -1, live)]].map(([scene, m]) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o; }); this.reset();
  }
  // Carry the brush over from the place you just left, mid-swing.
  adopt(h, turned) { for (const k of ['time']) this[k] = h[k]; for (const k of ['flow', 'tip', 'tipV', 'arm', 'armV']) this[k] = [...h[k]]; this.last = h.last && { y: h.last.y + turned, x: h.last.x }; }
  show(on) { for (const m of this.meshes) m.visible = on; }
  reset() { this.away = 0; this.time = 0; this.flow = [0, 0]; this.tip = [0, 0]; this.tipV = [0, 0]; this.arm = [0, 0]; this.armV = [0, 0]; this.last = null; this.moving = true; }
  update(dt, view, walker) {
    this.time += dt; const s = this.s, e = new THREE.Euler().setFromQuaternion(view.quaternion, 'YXZ'), was = this.last ?? { y: e.y, x: e.x }, safe = Math.max(dt, 1e-3);
    const dy = Math.atan2(Math.sin(e.y - was.y), Math.cos(e.y - was.y)) / safe, dx = (e.x - was.x) / safe; this.last = { y: e.y, x: e.x };
    // How the hand is moving, seen from the eye: right and up.
    const c = Math.cos(e.y), n = Math.sin(e.y), side = walker.vel.x * c - walker.vel.z * n, bob = walker.air > 0 ? 0 : Math.cos(walker.step) * walker.speed * 0.07, k = this.calm ? 0 : 1;
    const pull = [k * (-dy * 0.5 + side * 0.32 + Math.cos(walker.step / 2) * walker.speed * 0.05), k * (dx * 0.5 + walker.vy * 0.22 + bob)], soft = 1 - Math.exp(-dt * s.ease); this.flow[0] += (clamp(pull[0], 3) - this.flow[0]) * soft; this.flow[1] += (clamp(pull[1], 3) - this.flow[1]) * soft; const [right, up] = this.flow;
    const spring = (x, v, to, stiff, damp, h) => { for (let i = 0; i < 2; i++) { v[i] += ((to[i] - x[i]) * stiff - v[i] * damp) * h; x[i] += v[i] * h; } }, steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
    const tip = [clamp(-right * s.trail, s.most), clamp(-up * s.trail, s.most)], arm = [clamp(-right, 2.2), clamp(-up, 2.2)];
    for (let i = 0; i < steps; i++) { spring(this.tip, this.tipV, tip, s.spring ** 2, 2 * s.settle * s.spring, h); spring(this.arm, this.armV, arm, 49, 13, h); }
    this.moving = this.time < 1.2 || Math.abs(this.tipV[0]) + Math.abs(this.tipV[1]) + Math.abs(this.flow[0]) + Math.abs(this.flow[1]) + Math.abs(this.armV[0]) + Math.abs(this.armV[1]) > 2e-3;
    // Placed just in front of the eye, nearer than any wall can come, so it never pokes through one.
    const q = Math.min(1, this.time / 0.9), rise = (1 - q) ** 3 * 0.16 + this.away * this.away * 0.3, narrow = Math.min(1, view.aspect / 1.5), lag = 0.006, [bx, by, ex, ey] = this.hold, butt = V(bx * narrow + this.arm[0] * lag * 0.5, by - rise + this.arm[1] * lag * 0.5, -0.15), end = V(ex * narrow + this.arm[0] * lag, ey - rise + this.arm[1] * lag, -0.272);
    const axis = end.clone().sub(butt), size = axis.length(), turn = new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()), m = new THREE.Matrix4().compose(butt, turn, V(size, size, size)).premultiply(view.matrixWorld);
    const l = V(clamp(this.tip[0], s.most * 1.5), clamp(this.tip[1], s.most * 1.5), 0).applyQuaternion(turn.clone().invert()); this.lean.set(l.x, 0, l.z);
    for (const o of this.meshes) { o.matrix.copy(m); o.matrixWorld.copy(m); }
  }
}
