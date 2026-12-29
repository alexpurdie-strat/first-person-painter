import * as THREE from 'three';
import { Build } from './life.js';

// Openings that hold a page: an archway, a doorway, a gateway, a pool of water. While its place is uncolored the opening holds paper.
// Once colored it is simply an opening: you see the place beyond it with true depth, and walk through without a cut.
// Every frame has its own axes: x right, y up the page, z towards the viewer; the origin is the bottom middle of the opening.
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const tan = (deg) => Math.tan(THREE.MathUtils.degToRad(deg / 2));
const SWAP = new THREE.Matrix4().makeScale(-1, 1, -1); // the far side of an opening faces the other way
const KIND = {
  arch: { w: 2.2, h: 3, round: 1, deep: 0.64, eye: 1.5, stand: 3.2, far: 7.5 },
  door: { w: 1.1, h: 2.05, round: 0, deep: 0.16, eye: 1.5, stand: 3.1, far: 4.6 },
  gate: { w: 2.3, h: 2.5, round: 0, deep: 0.2, eye: 1.45, stand: 3.1, far: 8 },
  water: { w: 2.6, h: 2.0, round: 0, deep: 0, eye: 0, stand: 2.3, far: 4.2, flat: true },
};
export class Frame {
  constructor(spec, place, slot) {
    Object.assign(this, KIND[spec.kind], { pages: [], blank: true, panes: [] }, spec); this.all = [...this.pages]; this.place = place; this.twin = null; this.slot = slot; this.y0 = this.flat ? -this.h / 2 : 0;
    const n = this.flat ? V(0, this.under ? -1 : 1, 0) : V(Math.sin(this.yaw ?? 0), 0, Math.cos(this.yaw ?? 0)), u = this.flat ? V(-Math.sin(this.yaw ?? 0), 0, -Math.cos(this.yaw ?? 0)) : V(0, 1, 0), r = V(0, 0, 0).crossVectors(u, n);
    this.n = n; this.M = new THREE.Matrix4().makeBasis(r, u, n).setPosition(...this.at); this.inv = this.M.clone().invert(); this.turned = new THREE.Quaternion().setFromRotationMatrix(this.M); this.shape = this.outline(); this.reset();
  }
  reset() { this.pages = [...this.all]; this.twin = null; this.sure = false; this.want = this.at_ = this.from = this.first ?? 0; this.t = 1; this.near = 0; this.on = 0; this.pull = 0; this.last = -1e9; this.hold = 0; this.focus = false; this.z = this.deep; this.leaf = 0; this.ajar = false; this.armed = true; }
  // Painted is painted: the opening leads there for good, and its other pages are gone.
  // twin: the opening on the far side, which leads back here.
  lock(id, twin = null) { this.sure = true; this.twin = twin; this.pages = [id]; this.want = this.at_ = this.from = 0; this.t = 1; this.pull = 0; }
  outline() { const a = this.w / 2, s = new THREE.Shape(), y = this.y0; s.moveTo(-a, y); s.lineTo(a, y); if (this.round) { s.lineTo(a, y + this.h - a); s.absarc(0, y + this.h - a, a, 0, Math.PI, false); } else { s.lineTo(a, y + this.h); s.lineTo(-a, y + this.h); } s.closePath(); return s; }
  // An opening further along the way offers whatever is not painted yet; when nothing is left, it leads home.
  offer(ids) { if (this.sure) return; const now = this.page(); this.pages = ids; this.want = this.at_ = this.from = Math.max(0, ids.indexOf(now)); this.t = 1; }
  // The paper itself, and a door leaf if this opening has one.
  build(ink, color, map, wood) {
    const g = new THREE.ShapeGeometry(this.shape, 20), k = g.attributes.position.count; g.setAttribute('piece', new THREE.BufferAttribute(new Float32Array(k).fill(1990 + this.slot), 1)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k * 4).fill(1), 4));
    const live = { defines: { FRAME: 1 }, uniforms: {} }, add = (geo, part, paper, skin = map) => [[ink.scene, ink.material(skin, part, live)], [color.scene, color.material(skin, paper, live)]].map(([scene, m]) => { const o = new THREE.Mesh(geo, m); m.side = paper >= 0 ? THREE.FrontSide : THREE.DoubleSide; o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); return o; });
    this.paper = add(g, 200 + this.slot, this.slot); if (this.kind === 'door' && this.pages.length && this.blank) this.wing = [...add(this.plank(0), 90, -1, wood ?? map), ...add(this.plank(1), 90, -1)]; 
    if (this.onward) { const back = this.deep * 0.47; this.shut = [...add(this.plank(0).translate(-this.w / 2, 0, back), 90, -1, wood ?? map), ...add(this.plank(1).translate(-this.w / 2, 0, back), 90, -1)]; } // plain doors, closed for as long as nothing lies behind them
    this.glass = this.panes.flatMap((q) => { const s = new THREE.Shape(); s.moveTo(q.x - q.w / 2, q.y); s.lineTo(q.x + q.w / 2, q.y); s.lineTo(q.x + q.w / 2, q.y + q.h); s.lineTo(q.x - q.w / 2, q.y + q.h); s.closePath(); const e = new THREE.ShapeGeometry(s), n = e.attributes.position.count; e.setAttribute('piece', new THREE.BufferAttribute(new Float32Array(n).fill(1990 + this.slot), 1)); e.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); const o = add(e, 200 + this.slot, this.slot); for (const m of o) { m.matrix.copy(this.M); m.matrixWorld.copy(this.M); } return o; }); // windows in the same wall, looking the same way
    this.pose(9);
  }
  plank(fittings) { // vertical boards, iron straps, a ring handle; hinged on its left edge
    const b = new Build(1950 + this.slot * 8), w = this.w, h = this.h, box = (x0, x1, y0, y1, z0, z1, sw) => { const p = (x, y, z) => V(x, y, z); b.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), sw); b.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), sw); b.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), sw); b.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), sw); b.quad(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), sw); };
    b.begin({}); if (!fittings) for (let i = 0; i < 5; i++) { b.piece(); box((w * i) / 5 + 0.003, (w * (i + 1)) / 5 - 0.003, 0.02, h - 0.01, 0.01, 0.05, this.paint ?? 'teal'); } else { for (const y of [0.32, h - 0.42]) { b.piece(); box(0, w * 0.8, y, y + 0.07, 0.05, 0.062, 'slate'); } b.piece(); b.lathe(null, [[0.012, 0, 'amber'], [0.03, 0.012, 'amber'], [0.034, 0.04, 'amber'], [0, 0.055, 'amber']], 10, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(w - 0.1, 0.98, 0.05)); }
    const g = b.geometry(); if (!fittings) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + p.getZ(i), p.getY(i)); } g.deleteAttribute('pivot'); g.deleteAttribute('sway'); return g;
  }
  // The paper marks where the opening shows. As you walk through, it keeps a step ahead of your eye, so it is never cut by the lens.
  pose(eye = 9) { const m = this.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, this.open && !this.flat ? Math.min(this.z, eye - 0.3) : this.z)); for (const o of this.paper) { o.matrix.copy(m); o.matrixWorld.copy(m); o.visible = !this.gone && this.count > 0; } for (const o of this.glass) o.visible = this.open; for (const o of this.shut ?? []) { o.matrix.copy(this.M); o.matrixWorld.copy(this.M); o.visible = !this.count; }
    if (this.wing) { const a = soft(this.leaf) * 1.95, q = this.M.clone().multiply(new THREE.Matrix4().makeRotationY(-a).setPosition(-this.w / 2, 0, this.deep + 0.015)); for (const o of this.wing) { o.matrix.copy(q); o.matrixWorld.copy(q); } } }
  // Two pages show while one turns: the leaf that lifts, the one beneath, and how far it has gone.
  get front() { return this.page(Math.floor(this.at_ + 1e-6)); }
  get back() { return this.page(Math.floor(this.at_ + 1e-6) + 1); }
  get turned_() { return this.t < 1 ? this.at_ - Math.floor(this.at_ + 1e-6) : 0; }
  get count() { return this.pages.length; }
  page(i = this.want) { const n = this.count; return this.pages[((Math.round(i) % n) + n) % n]; }
  get open() { return !!this.count && this.t >= 1 && !!this.places[this.page()]?.colored; }
  // The matching opening in the place beyond.
  other(id = this.page()) { const p = this.places[id]; if (this.twin && this.twin.place === p) return this.twin; return this.home ? p.frames.find((f) => f.all.includes(this.place.id) && !f.home) : p.frames.find((f) => f.home); }
  across(id) { return this.other(id).M.clone().multiply(SWAP).multiply(this.inv); }
  get moving() { return this.open || this.t < 1 || (this.near > 0 && this.near < 1) || (this.leaf > 0 && this.leaf < 1) || Math.abs(this.z - this.goal) > 1e-3; }
  get goal() { return this.open ? 0 : this.deep; }
  // ----- turning pages -----
  step(d) { if (this.count < 2 || (this.t < 1 && this.t > 0.0 && this.t < 0.6)) return; this.from = this.at_; this.want = Math.round(this.want + Math.sign(d)); this.t = 0; }
  scroll(dy, now) { if (this.count < 2) return; if (now - this.last > 240) this.pull = 0; this.last = now; if (now < this.hold) return; this.pull += dy; if (Math.abs(this.pull) > 28) { this.step(this.pull); this.pull = 0; this.hold = now + 700; } }
  settle() { this.at_ = this.want; this.t = 1; }
  // ----- where you are, seen from the frame -----
  local(p) { return p.clone().applyMatrix4(this.inv); }
  within(q, m = 0) { return Math.abs(q.x) < this.w / 2 + m && q.y > this.y0 - 0.6 - m && q.y < this.y0 + this.h + m; }
  update(dt, view, free) {
    const e = this.local(view.position), d = e.z - this.z, f = V(0, 0, -1).applyQuaternion(view.quaternion).transformDirection(this.inv), t = f.z < -0.05 ? -(e.z - this.z) / f.z : -1, hx = e.x + f.x * t, hy = e.y + f.y * t;
    this.focus = free && !!this.count && !(this.home) && d > 0.25 && Math.hypot(e.x, d, this.flat ? e.y : 0) < this.far && t > 0 && Math.abs(hx) < this.w / 2 + 0.6 && hy > this.y0 - 0.7 && hy < this.y0 + this.h + 0.7;
    this.sees = e.z > -0.05; const ready = !this.wing || this.leaf > 0.55, close = d > 0 && Math.hypot(d, e.x) < this.far + 2 && ready; this.near = clamp(this.near + (close ? dt : -dt) / 1.1, 0, 1); this.on = this.blank ? soft(this.near) : 1; if (this.open) this.on = 1;
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / 0.95); this.at_ = this.from + (this.want - this.from) * soft(this.t); if (this.t >= 1) this.settle(); }
    this.leaf = clamp(this.leaf + (this.ajar ? dt : -dt) / 1.0, 0, 1); this.z += (this.goal - this.z) * (1 - Math.exp(-dt * 5)); if (Math.abs(this.z - this.goal) < 1e-3) this.z = this.goal; this.pose(e.z);
  }
  // Straight in front, where the page in the opening is exactly as large as the page on screen.
  stand_() { const p = V(0, this.eye, this.deep + this.stand).applyMatrix4(this.M); return { p, q: this.turned.clone() }; }
  // Half the height of the page, measured on the paper.
  half(fov, z = this.z) { return (this.stand + this.deep - z) * tan(fov); }
  // The part of the screen the opening covers, as fractions, or null if it is out of view.
  box(view, z = Math.min(this.z, 0)) {
    let b = [1, 1, 0, 0]; const pts = [], NEAR = -0.06; view.updateMatrixWorld();
    const xs = [-this.w / 2, this.w / 2, ...this.panes.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])], l = Math.min(...xs), r = Math.max(...xs);
    for (const x of [l, r]) for (const y of [this.y0, Math.max(this.y0 + this.h, ...this.panes.map((q) => q.y + q.h))]) for (const k of [this.z, z - 0.3]) pts.push(V(x, y, k).applyMatrix4(this.M).applyMatrix4(view.matrixWorldInverse));
    const seen = pts.filter((p) => p.z <= NEAR); if (!seen.length) return null; // whatever is behind you is cut off where it passes the lens, so it never claims the whole screen
    for (const p of seen.slice()) for (const q of pts) if (q.z > NEAR) seen.push(p.clone().lerp(q, (NEAR - p.z) / (q.z - p.z)));
    for (const v of seen) { const p = new THREE.Vector4(v.x, v.y, v.z, 1).applyMatrix4(view.projectionMatrix), u = p.x / p.w / 2 + 0.5, w = p.y / p.w / 2 + 0.5; b = [Math.min(b[0], u), Math.min(b[1], w), Math.max(b[2], u), Math.max(b[3], w)]; }
    b = [Math.max(0, b[0] - 0.012), Math.max(0, b[1] - 0.012), Math.min(1, b[2] + 0.012), Math.min(1, b[3] + 0.012)]; return b[2] - b[0] > 0.004 && b[3] - b[1] > 0.004 ? b : null;
  }
}
// Tilts a camera's near plane onto a flat cut, so nothing on this side of it is drawn. Leaves the inverse alone, which the sky uses.
export function cut(cam, point, normal) {
  cam.updateProjectionMatrix(); const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point).applyMatrix4(cam.matrixWorldInverse), e = cam.projectionMatrix.elements, c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); if (c.w > -0.02) return; // the eye is already past it
  const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
}
