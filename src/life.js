import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { noise, LIVE } from './glsl.js';

// The lived-in details that arrive as you step in: flowers, pots, lights, laundry, smoke, a cat and birds.
// Everything still is one mesh; birds are one small mesh each. Positions are found by casting rays at the town.
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };


// One small sheet of painted swatches. Alpha 1 means no drawn-in ink.
const SWATCH = ['#F4EAD2', '#E8694A', '#3FA796', '#F0B93A', '#7FB7DC', '#8A5A86', '#6FA53C', '#3F7C46', '#C8643C', '#8A5B3C', '#FFD968', '#4A4152', '#FFFDF6', '#F2A0A8', '#6E7FA6', '#3A302B', 'stripe:#F4EAD2:#D9574A', 'stripe:#F4EAD2:#4C82B8', 'dot:#F0B93A:#FFF6DC', 'check:#F4EAD2:#3FA796', '#D98A4E', '#B9A6C9', '#9CC06A', '#E9A23B', '#558F3C'];
const NAMES = ['cream', 'coral', 'teal', 'mustard', 'sky', 'plum', 'green', 'deep', 'terra', 'wood', 'bulb', 'slate', 'white', 'pink', 'blue', 'cable', 'redstripe', 'bluestripe', 'dots', 'check', 'ginger', 'lilac', 'lime', 'amber', 'leaf'];
export function swatches() {
  const c = document.createElement('canvas'), S = 128; c.width = c.height = S * 5; const g = c.getContext('2d'), r = rng(5);
  SWATCH.forEach((w, i) => { const x = (i % 5) * S, y = Math.floor(i / 5) * S, [k, a, b] = w.includes(':') ? w.split(':') : ['flat', w]; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.fillStyle = a; g.fillRect(x, y, S, S);
    if (b) { g.fillStyle = b; for (let j = 0; j < 8; j++) for (let l = 0; l < 8; l++) { if (k === 'stripe' && l === 0) g.fillRect(x + j * 16, y, 7, S); if (k === 'dot') { g.beginPath(); g.arc(x + j * 16 + (l % 2) * 8, y + l * 16 + 8, 3.4, 0, 7); g.fill(); } if (k === 'check' && l === 0) { g.globalAlpha = 0.6; g.fillRect(x + j * 16, y, 8, S); g.fillRect(x, y + j * 16, S, 8); g.globalAlpha = 1; } } }
    for (let j = 0; j < 26; j++) { g.globalAlpha = 0.07; g.fillStyle = r() > 0.5 ? '#fff' : '#3a2050'; g.beginPath(); g.ellipse(x + r() * S, y + r() * S, 8 + r() * 26, 4 + r() * 12, r() * 3, 0, 7); g.fill(); } g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}

export class Build {
  constructor(id) { this.id = id; this.a = { position: [], normal: [], uv: [], color: [], piece: [], pivot: [], sway: [] }; this.now = {}; }
  // Every thing added after this shares the same arrival, pivot and sway.
  begin(o) { this.now = { when: 0, pivot: V(0, 0, 0), sway: () => 0, phase: 0, wait: 0, normal: null, ...o }; this.piece(); return this; }
  piece() { this.p = this.now.piece ?? this.id++; }
  tri(pts, sw, uv, shade = 1) {
    const n = this.now.normal ?? V(0, 0, 0).crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize(), k = NAMES.indexOf(sw), { a, now } = this;
    pts.forEach((p, i) => { const u = uv?.[i] ?? [0.5, 0.5]; a.position.push(p.x, p.y, p.z); a.normal.push(n.x, n.y, n.z); a.uv.push(((k % 5) + 0.04 + 0.92 * u[0]) / 5, (Math.floor(k / 5) + 0.04 + 0.92 * u[1]) / 5); a.color.push(shade, shade, shade, 1); a.piece.push(this.p); a.pivot.push(now.pivot.x, now.pivot.y, now.pivot.z, now.when); a.sway.push(now.sway(p), now.phase, now.wait); });
  }
  quad(a, b, c, d, sw, uv, sh) { this.tri([a, b, c], sw, uv && [uv[0], uv[1], uv[2]], sh); this.tri([a, c, d], sw, uv && [uv[0], uv[2], uv[3]], sh); }
  lathe(at, rows, n, m) { for (let i = 0; i < n; i++) { const q = (r, k) => { const t = (k / n) * Math.PI * 2 + 0.3; const p = V(r[0] * Math.cos(t), r[1], r[0] * Math.sin(t)); return m ? p.applyMatrix4(m) : p.add(at); }; for (let j = 0; j + 1 < rows.length; j++) { const A = rows[j], B = rows[j + 1]; if (A[0] < 1e-4) this.tri([q(A, i), q(B, i), q(B, i + 1)], A[2]); else if (B[0] < 1e-4) this.tri([q(A, i), q(B, i), q(A, i + 1)], A[2]); else this.quad(q(A, i), q(B, i), q(B, i + 1), q(A, i + 1), A[2]); } } }
  blob(c, r, sw, detail = 0) { const g = new THREE.IcosahedronGeometry(1, detail).attributes.position; for (let i = 0; i < g.count; i += 3) this.tri([0, 1, 2].map((k) => V(g.getX(i + k) * r.x, g.getY(i + k) * r.y, g.getZ(i + k) * r.z).add(c)), sw); }
  // A rounded blob with smooth shading, so only its outline is inked.
  soft(c, r, sw, detail = 2) { const i0 = this.a.position.length; this.blob(c, r, sw, detail); const { position: p, normal: n } = this.a; for (let i = i0; i < p.length; i += 3) { const v = V((p[i] - c.x) / r.x ** 2, (p[i + 1] - c.y) / r.y ** 2, (p[i + 2] - c.z) / r.z ** 2).normalize(); n[i] = v.x; n[i + 1] = v.y; n[i + 2] = v.z; } }
  tube(a, b, r, sw) { const d = b.clone().sub(a).normalize(), u = V(0, 0, 0).crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).normalize(), w = V(0, 0, 0).crossVectors(u, d), q = (o, i) => o.clone().addScaledVector(u, r * Math.cos(i * 2.094)).addScaledVector(w, r * Math.sin(i * 2.094)); for (let i = 0; i < 3; i++) this.quad(q(a, i), q(a, i + 1), q(b, i + 1), q(b, i), sw); }
  geometry() { const g = new THREE.BufferGeometry(), size = { position: 3, normal: 3, uv: 2, color: 4, piece: 1, pivot: 4, sway: 3 }; for (const k in this.a) g.setAttribute(k, new THREE.Float32BufferAttribute(this.a[k], size[k])); return g; }
}

// The animals are modelled in Blender and painted per vertex. Every place shares the same shapes.
export const ZOO = {};
export async function loadAnimals(url) {
  const g = await new GLTFLoader().loadAsync(url); g.scene.traverse((o) => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, white = new Float32Array(n * 4).fill(1), base = o.name === 'cat' ? 1800 : 1900, id = new Float32Array(n);
    for (let i = 0; i < n; i++) { white[i * 4] = q.attributes._limb.getZ(i); id[i] = base + q.attributes._group.getX(i); } q.setAttribute('tint', q.attributes._tint); q.setAttribute('limb', q.attributes._limb); q.setAttribute('folded', q.attributes._fold); q.setAttribute('piece', new THREE.BufferAttribute(id, 1)); q.setAttribute('color', new THREE.BufferAttribute(white, 4)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.1), 2)); ZOO[o.name] = q; });
}

export class Life {
  constructor(world, ink, color, settings, calm, plan) { this.wave = color.wave; // plan: where this place keeps its trees, roofs and belongings
    this.plan = plan; this.s = settings.life; this.calm = calm; this.uniforms = { life: { value: 0 }, breeze: { value: calm ? 0 : this.s.breeze } }; this.meshes = []; this.world = world;
    const targets = world.parts.map((p) => { const m = new THREE.Mesh(p.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.name = p.name; return m; }), ray = new THREE.Raycaster();
    this.cast = (o, d, want) => { ray.set(o, d.clone().normalize()); return ray.intersectObjects(targets, false).find((h) => !want || want.test(h.object.name)); };
    this.targets = targets; this.solids = []; this.fenceLines = [];
    this.down = (x, z, want) => this.cast(V(x, 30, z), V(0, -1, 0), want);
    const map = (this.map = swatches()), b = new Build(world.stats.pieces + 1), r = rng(11), glow = []; this.b = b; this.r = r; this.glow = glow;
    this.pets = []; this.shoal = []; this.ink = ink; this.color = color; this.eye = V(0, 9, 0);
    const ground = world.parts.find((p) => p.name === 'grass') ?? world.parts[0], dabs = new Build(ground.geometry.attributes.piece.getX(0)); this.dabs = dabs;
    this.meadow = ground; this.washing = this.s.laundry; plan.dress(this); const foliage = this.leaves(world);
    const live = { defines: { LIFE: 1 }, uniforms: this.uniforms };
    this.add(ink, color, b.geometry(), map, 90, live); this.add(ink, color, dabs.geometry(), map, 96, live, false); for (const [f, id] of foliage) this.add(ink, color, f.geometry(), map, id, live, false); this.addGlow(color); this.makeBirds(ink, color, map);
    this.stats = { triangles: Math.round((b.a.piece.length + dabs.a.piece.length) / 3), birds: this.birds.length, perches: this.perches.length, bulbs: glow.filter((g) => !g.smoke).length }; this.reset();
  }
  add(ink, color, geo, map, part, live, shadow = true) {
    const depth = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: live.defines, uniforms: live.uniforms, side: THREE.DoubleSide, colorWrite: false, vertexShader: `${LIVE}\nvoid main(){ vec3 vP=live(position); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, fragmentShader: 'precision highp float; layout(location=0) out vec4 o; layout(location=1) out vec4 q; void main(){ o=q=vec4(1); }' });
    const all = [[ink.scene, ink.material(map, part, live)], [color.scene, color.material(map, -1, live)]]; if (shadow) all.push([color.depthScene, depth]);
    return all.map(([scene, mat]) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); this.meshes.push(m); return m; });
  }

  // Real leaves over the painted foliage, so trees and bushes are as crisp up close as the walls. They share the
  // foliage's own numbers, which keeps them free of outlines, except for a few picked out in pen.
  leaves(world) {
    const { r, s } = this, all = [], ray = new THREE.Raycaster();
    for (const part of world.parts.filter((p) => p.leafy)) {
      const f = new Build(1), g = part.geometry, p = g.attributes.position, piece = g.attributes.piece, ix = g.index, n = ix ? ix.count : p.count, red = part.name === 'flower', solid = this.targets.find((m) => m.name === part.name), at = (i) => V(p.getX(i), p.getY(i), p.getZ(i)); let own = this.b.id + 1000 * (1 + all.length), owed = 0;
      for (let i = 0; i < n; i += 3) {
        const [ia, ib, ic] = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)), A = at(ia), B = at(ib), C = at(ic), mid = A.clone().add(B).add(C).divideScalar(3), tree = mid.y > 2.4 && this.plan.trees.some(([x, z]) => Math.hypot(mid.x - x, mid.z - z) < 4), bush = mid.y < 1.7 && Math.abs(mid.x) < 13 && mid.z > this.plan.green[0] && mid.z < this.plan.green[1]; if (!tree && !bush) continue;
        const N = V(0, 0, 0).crossVectors(B.clone().sub(A), C.clone().sub(A)), area = N.length() / 2; N.normalize(); owed += area * (tree ? s.treeLeaves : s.bushLeaves);
        for (; owed >= 1; owed--) {
          let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const c = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(C.clone().sub(A), v); if (c.y < 0.06) continue;
          ray.set(c.clone().addScaledVector(N, 0.03), N); const hit = ray.intersectObject(solid, false)[0]; if (hit && hit.distance < 4 && hit.face.normal.dot(N) > 0) continue; // buried inside another clump
          const side = V(N.z, 0, -N.x); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize(); const down = V(0, 0, 0).crossVectors(side, N).normalize(); if (down.y > 0) down.negate();
          const a = (r() - 0.5) * 2.2, along = down.multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), across = V(0, 0, 0).crossVectors(N, along).normalize(), l = tree ? 0.19 + r() * 0.12 : 0.1 + r() * 0.06, w = l * 0.34, up = l * 0.28, P = (x, y, h) => c.clone().addScaledVector(along, x * l).addScaledVector(across, y * w).addScaledVector(N, h * up + 0.008);
          const pen = r() < 0.16; if (pen) c.addScaledVector(N, 0.05); // drawn leaves sit on top, so their outline is whole
          const lit = N.y + (r() - 0.5) * 0.9, sw = red ? (r() < 0.2 ? 'terra' : r() < 0.12 ? 'pink' : 'coral') : lit > 0.75 ? 'lime' : lit > 0.25 ? 'green' : lit > -0.25 ? 'leaf' : 'deep', pts = [P(0, 0, 0), P(0.3, -0.95, 0.7), P(0.68, -0.72, 0.9), P(1, 0, 0.6), P(0.68, 0.72, 0.9), P(0.3, 0.95, 0.7)];
          f.begin({ when: s.leaves + r() * 1.3, pivot: c, phase: c.x + c.z, sway: () => (tree ? 0.014 : 0.006), wait: -0.45, normal: N.clone().addScaledVector(across, (r() - 0.5) * 1.1).addScaledVector(along, (r() - 0.5) * 0.7).normalize(), piece: pen ? own++ : piece.getX(ia) }); const shade = pen ? 1 : 0.22 + 0.78 * r();
          for (let k = 1; k < 5; k++) f.tri([pts[0], pts[k], pts[k + 1]], sw, null, shade);
        }
      }
      if (f.a.piece.length) all.push([f, part.id]);
    }
    return all;
  }
  flowers([x0, x1], [z0, z1], keep, most = this.s.flowerCount) {
    const { r, dabs, b, meadow: ground } = this; let n = 0;
    for (let i = 0; i < 1600 && n < most; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), h = this.down(x, z); if (h?.object.name !== 'grass') continue; if (Math.hypot(x - keep[0], z - keep[1]) < 2.2) continue; n++;
      const at = V(x, h.point.y, z), when = this.s.flowers + Math.hypot(x - keep[0] + 0.3, z - keep[1] - 2.6) * 0.11 + r() * 0.5, tall = 0.14 + r() * 0.2, inked = r() < 0.22, g = inked ? b : dabs, phase = x + z;
      g.begin({ when, pivot: at, phase, sway: (p) => (p.y - at.y) * 0.12, wait: inked ? 0 : -0.4, normal: UP, piece: inked ? undefined : ground.geometry.attributes.piece.getX(h.face.a) });
      for (let k = 0; k < 5; k++) { const t = r() * 6.3, w = 0.022, d = V(Math.cos(t), 0, Math.sin(t)), o = at.clone().addScaledVector(d, 0.05 * r()); g.tri([o.clone().add(V(-w, 0, 0)), o.clone().add(V(w, 0, 0)), o.clone().addScaledVector(d, 0.09).add(V(0, tall * (0.6 + r() * 0.5), 0))], r() > 0.5 ? 'green' : 'deep'); }
      if (!inked && r() < 0.8) { const sw = ['white', 'coral', 'mustard', 'pink', 'lilac', 'sky'][Math.floor(r() * 6)]; for (let k = 0; k < 1 + r() * 3; k++) { const c = at.clone().add(V((r() - 0.5) * 0.3, tall * (0.9 + r() * 0.5), (r() - 0.5) * 0.3)), s = 0.055 + r() * 0.035, tw = r() * 6.283, U = V(Math.cos(tw), 0, -Math.sin(tw)), N = V(Math.sin(tw) * 0.62, 0.78, Math.cos(tw) * 0.62), W = V(0, 0, 0).crossVectors(N, U), at2 = (a, k, h = 0) => c.clone().addScaledVector(U, Math.cos(a) * k).addScaledVector(W, Math.sin(a) * k).addScaledVector(N, h); for (let q = 0; q < 5; q++) { const t = (q / 5) * 6.283, u = t + 1.2; g.tri([c, at2(t, s, 0.012), at2(u, s, 0.012)], sw); } g.tri([at2(0, 0.02, 0.014), at2(2.09, 0.02, 0.014), at2(4.19, 0.02, 0.014)], 'amber'); } }
    }
  }
  floor(x, z) { return this.down(x, z, /grass|cobble|floor|sand/)?.point.y ?? 0; }
  pot(x, z, s, bloom, when) {
    const { b, r } = this; {
      const y = this.floor(x, z), at = V(x, y, z); this.solids.push({ x, z, r: 0.24 * s }); b.begin({ when, pivot: at, phase: x }); b.lathe(at, [[0.2 * s, 0, 'terra'], [0.27 * s, 0.36 * s, 'terra'], [0.31 * s, 0.37 * s, 'terra'], [0.31 * s, 0.46 * s, 'terra'], [0.24 * s, 0.46 * s, 'wood'], [0, 0.44 * s, 'wood']], 14);
      b.begin({ when: when + 0.25, pivot: V(x, y + 0.42 * s, z), phase: x, sway: (p) => (p.y - y - 0.4 * s) * 0.05 }); const mid = V(x, y + 0.63 * s, z), out = (t, e, k) => V(x + Math.cos(t) * Math.cos(e) * 0.27 * k * s, mid.y + Math.sin(e) * 0.24 * k * s, z + Math.sin(t) * Math.cos(e) * 0.27 * k * s);
      b.soft(mid, V(0.25 * s, 0.22 * s, 0.25 * s), 'deep', 2);
      for (let k = 0; k < 170; k++) { // broad leaves, overlapping like shingles and drooping at the tip
        const e = 1.45 - 2.1 * ((k + 0.5) / 170), t = k * 2.39996 + r() * 0.5, c = out(t, e, 0.94), n = c.clone().sub(mid).normalize(), side = V(-Math.sin(t), 0, Math.cos(t)), turn = (r() - 0.5) * 1.5, down = V(0, 0, 0).crossVectors(side, n).normalize(); if (down.y > 0) down.negate();
        const along = down.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn)), across = V(0, 0, 0).crossVectors(n, along), l = (0.1 + r() * 0.05) * s, w = l * 0.36, P = (a, q, h) => c.clone().addScaledVector(along, a * l).addScaledVector(across, q * w).addScaledVector(n, h * s), sw = ['green', 'lime', 'green', 'deep', 'green'][k % 5];
        b.now.normal = n; b.quad(P(0, 0, 0), P(0.35, -1, 0.022), P(1, 0, 0.012), P(0.35, 1, 0.022), sw);
      }
      const d = this.dabs; d.begin({ when: when + 0.45, pivot: V(x, y + 0.42 * s, z), phase: x, sway: (p) => (p.y - y - 0.4 * s) * 0.05, normal: UP });
      for (let k = 0; k < 13; k++) { // five round petals and an eye, painted without ink
        const t = k * 2.39996 + r() * 0.6, e = 1.25 - 1.35 * ((k + 0.5) / 13), c = out(t, e, 1.1), n = c.clone().sub(mid).normalize().add(V(0, 0.25, 0)).normalize(), u = V(0, 0, 0).crossVectors(n, V(0.3, 1, 0.2)).normalize(), w = V(0, 0, 0).crossVectors(n, u), z0 = (0.85 + r() * 0.4) * s, P = (a, f, h) => c.clone().addScaledVector(u, Math.cos(a) * f * z0).addScaledVector(w, Math.sin(a) * f * z0).addScaledVector(n, h * z0);
        d.now.normal = n; for (let q = 0; q < 5; q++) { const a = (q / 5) * 6.283 + k; d.quad(P(a, 0, 0.012), P(a - 0.55, 0.046, 0.02), P(a - 0.25, 0.066, 0.01), P(a, 0.069, 0.008), bloom); d.quad(P(a, 0, 0.012), P(a, 0.069, 0.008), P(a + 0.25, 0.066, 0.01), P(a + 0.55, 0.046, 0.02), bloom); }
        for (let q = 0; q < 6; q++) d.tri([P(0, 0, 0.034), P((q / 6) * 6.283, 0.018, 0.027), P(((q + 1) / 6) * 6.283, 0.018, 0.027)], bloom === 'mustard' ? 'wood' : 'amber');
      } }
  }
  barrel(x, z, when) { const at = V(x, this.floor(x, z), z), { b } = this; this.solids.push({ x, z, r: 0.33, top: 0.87 }); b.begin({ when, pivot: at }); b.lathe(at, [[0.27, 0, 'wood'], [0.33, 0.2, 'slate'], [0.35, 0.26, 'wood'], [0.35, 0.55, 'slate'], [0.33, 0.61, 'wood'], [0.27, 0.82, 'wood'], [0.23, 0.8, 'wood'], [0, 0.78, 'sky']], 16); }
  apples(x, z, when, y = this.floor(x, z)) { const at = V(x, y, z), { b } = this; this.solids.push({ x, z, r: 0.26 }); b.begin({ when, pivot: at }); b.lathe(at, [[0.24, 0, 'ginger'], [0.34, 0.24, 'ginger'], [0.29, 0.24, 'wood'], [0, 0.18, 'wood']], 14); for (let k = 0; k < 8; k++) { b.piece(); const c = V(at.x + Math.cos(k * 2.4) * 0.17 * (k > 0), at.y + 0.27 + (k === 0) * 0.09, at.z + Math.sin(k * 2.4) * 0.17 * (k > 0)); b.soft(c, V(0.085, 0.078, 0.085), k % 3 ? 'coral' : 'lime'); b.tube(c.clone().add(V(0, 0.07, 0)), c.clone().add(V(0.012, 0.11, 0)), 0.007, 'wood'); } }
  // A wall lantern on a bracket. [nx, nz] points away from the wall.
  lantern(x, y, z, when, [nx, nz] = [0, 1]) { const { b } = this; b.begin({ when, pivot: V(x, y + 0.42, z) }); b.tube(V(x - nx * 0.32, y + 0.42, z - nz * 0.32), V(x, y + 0.42, z), 0.022, 'cable'); b.piece(); b.lathe(V(x, y, z), [[0.09, 0, 'slate'], [0.12, 0.03, 'bulb'], [0.14, 0.24, 'slate'], [0.17, 0.25, 'slate'], [0.04, 0.38, 'slate'], [0, 0.42, 'slate']], 6); this.glow.push({ at: V(x + nx * 0.12, y + 0.14, z + nz * 0.12), size: 0.85, when: when + 1.2 }); }
  // The same, hung on whatever wall lies that way.
  wallLantern([x, z], y, [dx, dz], when) { const h = this.cast(V(x, y + 0.42, z), V(dx, 0, dz), /plaster|stone|wood/); if (h) this.lantern(h.point.x - dx * 0.3, y, h.point.z - dz * 0.3, when, [-dx, -dz]); }
  // A picket fence closes the gaps between the houses and wraps the green, so the square feels held.
  fences(runs, houses = []) {
    const { b, r } = this; let k = 0;
    const box = (c, w, h, d, t) => { const u = V(t.x * w / 2, 0, t.z * w / 2), n = V(-t.z * d / 2, 0, t.x * d / 2), P = (a, y, e) => c.clone().addScaledVector(u, a).addScaledVector(n, e).add(V(0, y * h, 0)); for (const e of [-1, 1]) this.b.quad(...[P(-1, 0, e), P(1, 0, e), P(1, 1, e), P(-1, 1, e)].sort(() => 0).reduce((q, v) => (e > 0 ? [...q, v] : [v, ...q]), []), 'cream'); this.b.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), 'cream'); for (const a of [-1, 1]) this.b.quad(P(a, 0, a), P(a, 0, -a), P(a, 1, -a), P(a, 1, a), 'cream'); };
    for (const run of runs) for (let i = 0; i + 1 < run.length; i++) { const A = run[i], B = run[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = V((B[0] - A[0]) / L, 0, (B[1] - A[1]) / L), n = Math.round(L / 0.36); this.fenceLines.push([A, B]); let last = null;
      for (let j = 0; j <= n; j++) { const x = A[0] + (t.x * L * j) / n, z = A[1] + (t.z * L * j) / n, under = this.down(x, z); if (!under || /roof|plaster/.test(under.object.name) && Math.min(...houses.map((h) => Math.hypot(h[0] - x, h[1] - z))) < 1.9) { last = null; continue; } const y = this.down(x, z, /grass|cobble/).point.y, post = j % 5 === 0, when = this.s.fences + (k++ % 60) * 0.03, at = V(x, y - 0.03, z); b.begin({ when, pivot: at }); box(at, post ? 0.12 : 0.1, (post ? 0.98 : 0.82) + r() * 0.06, post ? 0.12 : 0.035, t);
        if (last) for (const h of [0.26, 0.62]) { b.begin({ when: when + 0.15, pivot: last }); const c = last.clone().lerp(at, 0.5).add(V(-t.z * 0.04, h, t.x * 0.04)); box(c, L / n, 0.08, 0.035, t); } last = at; } }
  }
  // Bulbs on a wire, along any line of points.
  strand(pts, start, pace, step, swing) {
    const { b, glow } = this; { // pts: a polyline. The wire draws itself along, then bulbs drop from it.
      let len = 0, next = step * 0.5; const phase = pts[0].x;
      for (let i = 0; i + 1 < pts.length; i++) {
        const A = pts[i], B = pts[i + 1], l = A.distanceTo(B), sw = (p) => swing * Math.sin(Math.PI * Math.min(1, Math.max(0, (i + (p.distanceTo(A) > l * 0.5)) / (pts.length - 1)))); b.begin({ when: start + len * pace, pivot: A, phase, sway: sw, piece: this.wire ??= b.id++ }); b.tube(A, B, 0.014, 'cable');
        while (next < len + l) { const p = A.clone().lerp(B, (next - len) / l), sag = swing * Math.sin((Math.PI * (i + (next - len) / l)) / (pts.length - 1)), when = start + next * pace + 0.25; b.begin({ when, pivot: p, phase, sway: () => sag }); b.lathe(p.clone().add(V(0, -0.25, 0)), [[0, -0.05, 'bulb'], [0.09, 0.0, 'bulb'], [0.11, 0.08, 'bulb'], [0.05, 0.17, 'cable'], [0.03, 0.25, 'cable']], 6); glow.push({ at: p.clone().add(V(0, -0.15, 0)), size: 0.62, when: when + 1.3, sway: sag, phase }); next += step; } len += l; } return start + len * pace; }
  }
  hang(A, B, sag, n = 14) { return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return A.clone().lerp(B, u).add(V(0, -sag * 4 * u * (1 - u), 0)); }); }
  // Where a line of sight from one spot towards another meets a wall.
  wall(from, to, y) { return this.cast(V(from[0], y, from[1]), V(to[0] - from[0], 0, to[1] - from[1]), /plaster|wood|roof|stone/)?.point; }
  // Lights round and round a tree; returns its top.
  wrapTree([tx, tz], t0) {
    const wrap = []; for (let i = 0; i <= 46; i++) { const u = i / 46, t = 0.6 + u * 6.283 * 2.6, y = 5.35 - u * 2.1, o = V(tx + Math.cos(t) * 6, y, tz + Math.sin(t) * 6), h = this.cast(o, V(tx, y, tz).sub(o), /leaves/); if (h && Math.hypot(h.point.x - tx, h.point.z - tz) < 3.4) wrap.push(h.point.clone().add(V(Math.cos(t), 0.1, Math.sin(t)).multiplyScalar(0.07))); }
    if (wrap.length > 8) this.strand(wrap, t0, 0.07, 0.62, 0); return this.down(tx, tz, /leaves/).point.clone().add(V(0, 0.02, 0));
  }
  // A washing line through "mid", tied to the walls found towards a and b.
  line(mid, a, b2, y, sag, list) {
    const { b, r } = this; let when = this.washing;
    const garment = { // outlines in metres, hanging down from the line
      shirt: [[-0.2, 0], [0.2, 0], [0.42, -0.16], [0.34, -0.3], [0.21, -0.22], [0.22, -0.68], [-0.22, -0.68], [-0.21, -0.22], [-0.34, -0.3], [-0.42, -0.16]], trousers: [[-0.2, 0], [0.2, 0], [0.24, -0.82], [0.05, -0.82], [0, -0.26], [-0.05, -0.82], [-0.24, -0.82]],
      dress: [[-0.13, 0], [0.13, 0], [0.16, -0.3], [0.36, -0.88], [-0.36, -0.88], [-0.16, -0.3]], sock: [[-0.06, 0], [0.06, 0], [0.06, -0.24], [0.17, -0.3], [0.15, -0.37], [-0.03, -0.37], [-0.06, -0.3]], towel: null, sheet: null };
    const width = { shirt: 0.9, trousers: 0.6, dress: 0.8, sock: 0.26, towel: 0.66, sheet: 1.3 };
    {
      const A = this.wall(mid, a, y), B = this.wall(mid, b2, y); if (!A || !B) return;
      const L = A.distanceTo(B), t = B.clone().sub(A).normalize(), nrm = V(-t.z, 0, t.x).normalize(), at = (u) => A.clone().lerp(B, u).add(V(0, -sag * 4 * u * (1 - u), 0)), phase = A.x * 2, swing = (u) => 0.05 * Math.sin(Math.PI * u), n = 12, rope = b.id++;
      for (let i = 0; i < n; i++) { b.begin({ when: when + i * 0.05, pivot: at(i / n), phase, piece: rope, sway: (p) => swing(p.distanceTo(A) / L) }); b.tube(at(i / n), at((i + 1) / n), 0.018, 'cable'); }
      let x = 0.55; list.forEach(([kind, sw], i) => { const w = width[kind]; if (x + w > L - 0.35) return; const u = (x + w / 2) / L, c = at(u), start = when + 0.6 + i * 0.22; x += w + 0.12; const wave = r() * 6, H = kind === 'sheet' ? 1.15 : 0.78;
        const P = (px, py) => at(u + px / L).addScaledVector(nrm, 0.07 * -py * Math.sin(px * 7 + wave) + 0.02).add(V(0, py, 0)); b.begin({ when: start, pivot: c, phase, wait: i * 0.05, sway: (p) => swing(u) + Math.max(0, c.y - p.y) * 0.17 });
        if (garment[kind]) { const o = garment[kind].map((q) => new THREE.Vector2(...q)), uv = (q) => [q.x + 0.5, -q.y]; for (const f of THREE.ShapeUtils.triangulateShape(o, [])) b.tri(f.map((k) => P(o[k].x, o[k].y)), sw, f.map((k) => uv(o[k]))); }
        else for (let i2 = 0; i2 < 5; i2++) for (let j = 0; j < 4; j++) { const q = [[i2, j], [i2 + 1, j], [i2 + 1, j + 1], [i2, j + 1]].map(([k, l]) => [k / 5, l / 4]); b.quad(...q.map(([k, l]) => P((k - 0.5) * w, -l * H)), sw, q); }
        for (const e of [-1, 1]) { const g = at(u + (e * Math.min(w * 0.36, 0.2)) / L); b.begin({ when: start + 0.15, pivot: g, phase, sway: () => swing(u) }); b.tube(g.clone().add(V(0, 0.05, 0)), g.clone().add(V(0, -0.08, 0)), 0.022, 'ginger'); } }); this.washing += 0.7; }
  }
  smoke(houses) { for (const [h, [hx, hz]] of houses.entries()) { let best = null; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const q = this.down(hx + i * 0.22, hz + j * 0.22); if (q && (!best || q.point.y > best.y)) best = q.point; } for (let k = 0; k < 7; k++) this.glow.push({ smoke: 1, at: best.clone().add(V(0, 0.05, 0)), size: 0.5, when: this.s.smoke, phase: k / 7 + (h + 1) * 0.13 }); } }
  // A cat, sitting. It breathes, looks about, flicks its tail, and turns to watch you when you come near.
  cat(x, z, face, from = 30, want = /wood|stone|cloth|straw/) {
    const seat = this.cast(V(x, from, z), V(0, -1, 0), want); if (!seat) return; this.solids.push({ x, z, r: 0.16 }); const u = { head: { value: new THREE.Vector2() }, tail: { value: 0 }, breath: { value: 0 } }, yaw = Math.atan2(face[0], face[1]);
    this.pets.push({ u, at: seat.point.clone(), yaw, when: this.s.cat, seed: x * 7 + z, meshes: [[ZOO.cat, 91], [ZOO.whiskers, 96]].flatMap(([g, part]) => this.add(this.ink, this.color, g, this.map, part, { defines: { PET: 1, TINT: 1 }, uniforms: u }, part === 91)) });
  }
  // Koi, circling under the water.
  koi(list) { for (const [x, z, r, y, speed, size] of list) { const u = { swim: { value: 0 } }; this.shoal.push({ u, x, z, r, y, speed, size, seed: x * 5 + z * 3 + r, meshes: this.add(this.ink, this.color, ZOO.koi, this.map, 92, { defines: { KOI: 1, TINT: 1 }, uniforms: u }) }); } }
  // Water weed: long ribbons that lean with the current.
  weed(x, z, n, tall, when) {
    const { b, r } = this; for (let k = 0; k < n; k++) { const a = r() * 6.283, o = V(x + Math.cos(a) * r() * 0.22, 0, z + Math.sin(a) * r() * 0.18); o.y = this.floor(o.x, o.z) - 0.02; const h = tall * (0.55 + r() * 0.6), lean = V((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5), side = V(Math.cos(a), 0, Math.sin(a)), at = (t) => o.clone().addScaledVector(lean, t * t * h).add(V(0, t * h, 0)), w = 0.013 + r() * 0.014, sw = ['deep', 'green', 'leaf', 'lime'][Math.floor(r() * 4)];
      b.begin({ when: when + r() * 0.8, pivot: o, phase: x + z, sway: (p) => (p.y - o.y) * 0.16 }); for (let i = 0; i < 5; i++) { const t0 = i / 5, t1 = (i + 1) / 5, q = (t) => w * (1 - t) ** 0.5; b.quad(at(t0).addScaledVector(side, -q(t0)), at(t0).addScaledVector(side, q(t0)), at(t1).addScaledVector(side, q(t1)), at(t1).addScaledVector(side, -q(t1)), sw); } }
  }
  // Paint with no ink: warm halos round the bulbs, and chimney smoke.
  addGlow(color) {
    const g = new THREE.BufferGeometry(), at = [], q = [], d = []; for (const e of this.glow) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { at.push(e.at.x, e.at.y, e.at.z); q.push(x, y, e.size, e.smoke ?? 0); d.push(e.when, e.phase ?? 0, e.sway ?? 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(q, 4)); g.setAttribute('info', new THREE.Float32BufferAttribute(d, 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `in vec4 corner; in vec3 info; uniform float life,breeze; out vec2 vC; out vec4 vK; void main(){ vec3 p=position; float s=corner.z, a=smoothstep(info.x,info.x+1.2,life); vC=corner.xy;
          if(corner.w>.5){ float t=fract(life*.085*max(breeze,.001)+info.y), up=t*2.9; p+=vec3(.35*t*t*3.+.12*sin(life*.6+t*7.),up,.1*sin(t*5.+info.y*9.)); s=.16+t*.75; a*=.8*smoothstep(0.,.15,t)*(1.-smoothstep(.45,1.,t)); }
          else { p+=vec3(sin(life*1.7+info.y+p.x*.9),0.,cos(life*1.35+info.y*1.3+p.x*.7))*info.z*breeze; a*=.62+.08*sin(life*2.1+p.x*5.+p.z*3.)*breeze; }
          vK=vec4(a,corner.w,info.y,p.x); vec4 v=viewMatrix*vec4(p,1.); v.xy+=corner.xy*s; v.z+=.12; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; in vec2 vC; in vec4 vK; layout(location=0) out vec4 o; layout(location=1) out vec4 surf; ${noise}
        void main(){ float r=length(vC), n=fbm(vC*2.2+vK.zw*7.); surf=vec4(0); vec3 c=vK.y>.5?vec3(.93,.91,.95):mix(vec3(1.,.90,.42),vec3(1.,.68,.24),smoothstep(.05,.7,r));
          float a=vK.y>.5?smoothstep(1.,.35,r+(n-.5)*.9):pow(1.-smoothstep(.0,1.,r+(n-.5)*.35),1.4); o=vec4(c,vK.x*a); }` })); m.frustumCulled = false; color.scene.add(m); this.meshes.push(m);
  }

  makeBirds(ink, color, map) {
    const { r } = this, perch = []; // ridges of the roofs, the gate and the wall
    for (const [i, [x, z]] of this.plan.roofs.entries()) { const pts = []; for (let a = -13; a <= 13; a++) for (let c = -13; c <= 13; c++) { const h = this.down(x + a * 0.22, z + c * 0.22); if (h && /roof/.test(h.object.name)) pts.push(h.point); } pts.sort((a, c) => c.y - a.y);
      const cap = pts[0], rest = pts.filter((p) => Math.hypot(p.x - cap.x, p.z - cap.z) > 0.9); if (rest[0] && cap.y - rest[0].y > 0.3) pts.splice(0, pts.length, ...rest); // not on a smoking chimney
      const got = []; for (const p of pts) if (p.y > pts[0].y - 0.3 && got.every((q) => q.distanceTo(p) > 0.75)) { got.push(p); if (got.length === (i === 5 ? 3 : 2)) break; } perch.push(...got); }
    for (const [x, z] of this.plan.perch ?? []) perch.push(this.down(x, z).point); this.perches = perch.map((at) => ({ at, bird: null }));
    const kinds = [ZOO.dove, ZOO.blackbird, ZOO.dove, ZOO.tit], sizes = [1.18, 1.2, 1.12, 1.3];
    this.birds = Array.from({ length: Math.max(0, Math.min(this.s.birdCount, perch.length - 2)) }, (_, i) => { const u = { fold: { value: 0 }, flap: { value: 0 } }, k = i % 4; return { u, meshes: this.add(ink, color, kinds[k], map, 70 + i, { defines: { BIRD: 1, TINT: 1 }, uniforms: u }), size: sizes[k] * (0.95 + r() * 0.1), quick: [12, 15, 12, 22][k], seed: r() * 50, pos: V(0, 0, 0), last: V(0, 0, 0), yaw: 0 }; });
  }
  fly(b, from, to, start, dur) { if (b.spot) b.spot.bird = null; b.spot = to; to.bird = b; const d = to.at.clone().sub(from), side = V(-d.z, 0, d.x).normalize().multiplyScalar((b.seed % 2 < 1 ? 1 : -1) * Math.min(5, d.length() * 0.25)); b.path = new THREE.CubicBezierCurve3(from.clone(), from.clone().addScaledVector(d, 0.35).add(side).add(V(0, 1.6, 0)), to.at.clone().addScaledVector(d.clone().setY(0).normalize(), -1.6).add(V(0, 1.5, 0)), to.at.clone()); b.start = start; b.dur = dur; b.rest = start + dur + 14 + this.r() * 30; }
  reset() {
    this.time = 0; for (const p of this.perches) p.bird = null; const order = [10, 2, 4, 12, 6, 0, 11, 8, 3, 5, 7, 9, 1]; // the gate and the houses you face go first
    this.birds.forEach((b, i) => { b.spot = null; const to = this.perches[order.filter((k) => k < this.perches.length)[i]], a = b.seed, from = V(Math.sin(a) * 26, 13 + (a % 5), 14 - (a % 9)); this.fly(b, from, to, this.s.birds + i * 0.55, 3.4 + (a % 1.2)); }); if (this.calm) this.time = 60; this.show(false); this.pose();
  }
  show(on) { for (const m of this.meshes) m.visible = on; }
  get still() { return this.calm; }
  update(dt) { if (!this.calm) this.time += dt; this.pose(dt); }
  pose(dt) {
    const T = this.time; this.uniforms.life.value = T; this.wave.value = T; const put = (q, m) => { for (const o of q.meshes) { o.matrixAutoUpdate = false; o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; } }, soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    for (const c of this.pets) {
      const w = T + c.seed, k = Math.floor(w / 3.4), f = soft((w / 3.4 - k) * 5), h = (n) => { const q = Math.sin(n * 91.7 + c.seed) * 43758.5; return q - Math.floor(q); }, at = (n) => [(h(n) - 0.5) * 1.5, (h(n + 40) - 0.6) * 0.35], a = at(k - 1), b = at(k), d = this.eye.clone().sub(c.at).sub(V(0, 0.38, 0)), flat = Math.hypot(d.x, d.z); let y = a[0] + (b[0] - a[0]) * f, p = a[1] + (b[1] - a[1]) * f, turn = Math.atan2(d.x, d.z) - c.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const mind = soft((4.2 - flat) / 1.6) * soft((2.0 - Math.abs(turn)) / 0.5); c.mind = (c.mind ?? 0) + (mind - (c.mind ?? 0)) * Math.min(1, (dt ?? 1) * 2.2); y += (Math.max(-1.05, Math.min(1.05, turn)) - y) * c.mind; p += (Math.max(-0.2, Math.min(0.6, Math.atan2(d.y, flat))) - p) * c.mind; c.u.head.value.set(this.calm ? 0 : -y, this.calm ? 0 : -p);
      c.u.breath.value = Math.sin(T * 2.1); const n = (w % 6.1) / 1.5; c.u.tail.value = this.calm || n > 1 ? 0 : Math.sin(Math.PI * n) * (0.75 + 0.25 * Math.sin(n * 15)); const g = this.calm ? 1 : soft((T - c.when) / 0.7); put(c, new THREE.Matrix4().compose(c.at, new THREE.Quaternion().setFromAxisAngle(UP, c.yaw), V(1, 1, 1).multiplyScalar(Math.max(1e-4, g * 1.06))));
    }
    for (const f of this.shoal) { const t = T * f.speed + f.seed, R = f.r * (1 + 0.22 * Math.sin(t * 0.61)), a = t * 0.9, x = f.x + Math.cos(a) * R * 1.35, z = f.z + Math.sin(a) * R, x2 = f.x + Math.cos(a + 0.02) * R * 1.35, z2 = f.z + Math.sin(a + 0.02) * R; f.u.swim.value = T * 5.5 + f.seed; put(f, new THREE.Matrix4().compose(V(x, f.y + 0.05 * Math.sin(t * 1.3), z), new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2((x2 - x) * Math.sign(f.speed), (z2 - z) * Math.sign(f.speed))), V(1, 1, 1).multiplyScalar(f.size * soft((T - 0.6) / 0.8) + 1e-4))); }
    for (const b of this.birds) {
      if (!this.calm && T > b.rest) { const free = this.perches.filter((p) => !p.bird); this.fly(b, b.pos.clone(), free[Math.floor(this.r() * free.length)], T, 2.2 + this.r()); }
      const t = this.calm ? 1 : Math.min(1, Math.max(0, (T - b.start) / b.dur)), e = 1 - (1 - t) ** 1.7, d = b.path.getTangent(Math.min(e, 0.999)); b.path.getPoint(e, b.pos); let yaw = Math.atan2(d.x, d.z), pitch = -d.y * 0.7 * (1 - t) - 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 8 * (t > 0.7), y = 0; b.u.fold.value = 0;
      if (t >= 1) { const w = T + b.seed, k = Math.floor(w / 2.6), h = (n) => { const q = Math.sin(n * 127.1 + b.seed) * 43758.5; return q - Math.floor(q); }, f = Math.min(1, (w / 2.6 - k) * 9), s = (n) => (h(n) - 0.5) * 2.2; yaw += s(k - 1) + (s(k) - s(k - 1)) * f; y = h(k) > 0.45 ? 0.05 * Math.sin(Math.PI * f) : 0; const pk = (w * 1.0) % 7.3; pitch = pk < 1.1 && h(k + 9) > 0.4 ? 0.45 * Math.abs(Math.sin(pk * 5.7)) : 0; b.u.fold.value = this.calm ? 1 : Math.min(1, (T - b.start - b.dur) * 5); }
      const glide = t > 0.35 && t < 0.62 ? 0.25 : 1; b.u.flap.value = 0.2 + Math.sin(T * b.quick + b.seed) * 0.8 * glide;
      const m = new THREE.Matrix4().compose(b.pos.clone().add(V(0, y, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')), V(1, 1, 1).multiplyScalar(b.size * (this.calm || T > b.start ? 1 : 0.0001))); 
      for (const q of b.meshes) { q.matrixAutoUpdate = false; q.matrix.copy(m); q.matrixWorldNeedsUpdate = true; }
    }
  }
}
