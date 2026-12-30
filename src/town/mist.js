// Clouds lie over everything that is still blank paper: the pages in the openings, the pools with a page on them, the walls where a new way has just been cut. They part when you are right in front of them.
import * as THREE from 'three';
import { noise } from '../glsl.js'; import { rng } from './pieces.js';
const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, MOST = 420, FAR = 130;
const vertexShader = /* glsl */`in vec4 spot,mood; out vec2 vP; out float vD; flat out vec3 vM; void main(){ vP=position.xy*2.5; vM=mood.xyz; vec4 v=viewMatrix*vec4(spot.xyz,1.); v.xy+=vP*spot.w*vec2(mood.w,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`; // mood: which cloud it is, how thick, how light, how broad
const fragmentShader = /* glsl */`precision highp float; in vec2 vP; in float vD; flat in vec3 vM; out vec4 o; uniform sampler2D A; uniform vec2 size; uniform float clock,all; uniform vec3 pale,deep; ${noise}
  float lump(vec2 p){ return (vnoise(p)*.55+vnoise(p*2.1+17.3)*.30+vnoise(p*4.3+9.1)*.15); }
  void main(){ // each puff is one wet touch of white: open in the middle, feathered where the water carried it, its lower side a little bluer
    float g=vM.x*2.4, r=length(vP*vec2(1.,1.06)); if(r>1.25) discard; vec2 q=mat2(cos(g),sin(g),-sin(g),cos(g))*vP+vec2(vM.x*7.3,vM.x*3.1), t=vec2(clock*.045,-clock*.03), w=vec2(vnoise(q*1.1+t),vnoise(q*1.1+t+40.))-.5;
    float n=lump(q*1.5+w*1.3+t), body=1.06-r+(n-.5)*.95-.7*smoothstep(.80,1.25,r), a=smoothstep(.0,.62,body); a=a*(.75+.25*a)*vM.y*all; if(a<.004) discard;
    float z=texture(A,gl_FragCoord.xy/size).w; if(z<=0.) z=1e5; a*=smoothstep(-.05,1.5,z-vD)*smoothstep(.3,1.3,vD); // it thins out long before it meets a wall or the ground, and where you walk through
    if(a<.004) discard; float lit=clamp(.60+.30*vP.y-.08*vP.x+(n-.5)*.55+vM.z,0.,1.), bloom=vnoise(q*.9+3.);
    vec3 c=mix(deep,mix(mix(deep,pale,.62),pale,smoothstep(.35,.85,lit)),smoothstep(.10,.55,lit)); c=mix(c,c*vec3(.97,.99,1.03),bloom); c+=(vnoise(q*21.)-.5)*.018;
    o=vec4(c,a); }`;
export class Mist {
  constructor(depth, calm) {
    this.banks = new Map(); this.calm = calm; const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const n of ['spot', 'mood']) { this[n] = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, this[n]); } g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, uniforms: { A: { value: depth }, size: { value: new THREE.Vector2() }, clock: { value: 0 }, all: { value: 1 }, pale: { value: new THREE.Vector3(0.992, 0.984, 0.962) }, deep: { value: new THREE.Vector3(0.755, 0.785, 0.9) } } }); const o = new THREE.Mesh(g, this.m); o.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(o); this.puffs = [];
  }
  // One bank, over an opening (w: half its width, h: its height, d: the way out through it) or, with r, over a pool. part: whether it should be parted now.
  put(key, at, part) { let b = this.banks.get(key); if (!b || b.w !== at.w || b.h !== at.h) { const k = b?.k ?? 0, open = b?.open ?? 0; b = { ...at, k, open, lumps: at.r ? pool(at) : gate(at) }; this.banks.set(key, b); } b.part = part; b.wanted = true; return b; }
  update(dt, eye, clock) {
    const list = (this.puffs.length = 0, this.puffs); for (const [key, b] of this.banks) {
      b.k = Math.min(1, Math.max(0, b.k + (b.wanted ? dt / 1.8 : -dt / 0.8))); b.open = Math.min(1, Math.max(0, b.open + (b.part ? dt / 1.3 : -dt / 1.9))); if (!b.wanted && b.k === 0) { this.banks.delete(key); continue; } b.wanted = false;
      const far = Math.hypot(b.x - eye.x, b.z - eye.z); if (far > FAR) continue; const o = soft(b.open), k = soft(b.k), thin = far > 60 ? 2 : 1, T = this.calm ? 0 : clock;
      for (let i = 0; i < b.lumps.length; i += thin) { const l = b.lumps[i], s = l.s * (1 + 0.05 * Math.sin(T * 0.4 + l.f)) * (thin > 1 ? 1.3 : 1); let x, y, z;
        if (b.r) { const a = l.a + T * 0.03 * l.g, d = b.r * (l.d + (1.12 - l.d) * o); x = b.x + Math.cos(a) * d; z = b.z + Math.sin(a) * d; y = b.y + l.v * (1 - 0.6 * o) + 0.04 * Math.sin(T * 0.5 + l.f); }
        else { const m = Math.max(Math.abs(l.u), Math.abs(l.v)) || 1, e = o * ((l.out ? 1.3 : 1.05) / m - 1), u = l.u * (1 + Math.max(0, e)) * b.w + 0.14 * Math.sin(T * 0.23 + l.f), v = (l.v * (1 + Math.max(0, e)) + 1) * 0.5 * b.h + 0.07 * Math.sin(T * 0.31 + l.f * 2), side = (eye.x - b.x) * b.dx + (eye.z - b.z) * b.dz > 0 ? 1 : -1, d = side * (l.d * (1 - 0.45 * o) + 0.08 * Math.sin(T * 0.27 + l.f)); x = b.x - b.dz * u + b.dx * d; z = b.z + b.dx * u + b.dz * d; y = b.y + v; }
        list.push([x, y, z, s * (1 - (b.r ? 0.45 : l.out ? 0.35 : 0.56) * o), l.f, k * l.k * (1 - (b.r ? 0.86 : l.out ? 0.94 : 0.06) * o), l.t, l.b, (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2]); } }
    list.sort((a, b) => a[8] - b[8]); if (list.length > MOST) list.length = MOST; const n = list.length; for (let i = 0; i < n; i++) { const p = list[n - 1 - i]; this.spot.setXYZW(i, p[0], p[1], p[2], p[3]); this.mood.setXYZW(i, p[4], p[5], p[6], p[7]); } this.g.instanceCount = n; for (const a of [this.spot, this.mood]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  // Drawn over the finished picture; what is nearer hides it.
  render(renderer, cam, clock, all) { if (!this.g.instanceCount || all < 0.01) return; const u = this.m.uniforms; renderer.getDrawingBufferSize(u.size.value); u.clock.value = this.calm ? 0 : clock; u.all.value = all; renderer.setRenderTarget(null); renderer.render(this.scene, cam); }
  clear() { this.banks.clear(); this.puffs.length = 0; this.g.instanceCount = 0; }
}
// Lumps set out so that together they cover the whole opening and a little of the wall round it; the lowest roll out over the ground.
function gate({ x, z, w, h }) { const r = rng(Math.floor(Math.abs(x * 31 + z * 57)) + 3), W = w * 2 + (w < 0.7 ? 0.3 : 0.9), H = h + (w < 0.7 ? 0.25 : 0.7), s = Math.min(1.5, Math.max(w < 0.7 ? 0.5 : 0.8, Math.sqrt((W * H) / 26))), near = w < 0.7 ? 0.42 : 1, nx = Math.max(3, Math.round(W / (s * 1.05))), ny = Math.max(3, Math.round(H / (s * 1.05))), l = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / nx) * 2 - 1) * (W / 2 / w), v = ((j + 0.4) / ny) * 2 * (H / h) - 1; l.push({ u: u + (r() - 0.5) * 0.12, v: v + (r() - 0.5) * 0.1, d: 0.5 + r() * 0.7, s: s * (0.98 + r() * 0.4), f: r() * 40, t: (j / ny - 0.5) * 0.3 + (r() - 0.5) * 0.12, k: 1, b: 1.05 + r() * 0.25 }); }
  const big = Math.round(4 + w * 1.6); for (let i = 0; i < big; i++) { const u = ((i + 0.5) / big) * 2 - 1, c = 1 - u * u; l.push({ u: u * 1.12 + (r() - 0.5) * 0.2, v: -0.72 + r() * (0.5 + 1.25 * c), d: (1.3 + (0.5 + r()) * c * 1.1) * near, s: s * (0.8 + 0.4 * r() + 0.2 * c), f: r() * 40, t: r() * 0.1, k: 0.96, b: 1.1 + r() * 0.3, out: 1 }); } // the belly of it comes out to meet you
  for (let i = 0; i < nx + 3; i++) { const u = ((i + 0.5) / (nx + 3)) * 2 - 1; l.push({ u: u * 1.25 + (r() - 0.5) * 0.25, v: -0.93 + r() * 0.12, d: (1.7 + r() * 2.1 * (1.2 - u * u)) * near, s: s * (0.62 + r() * 0.4), f: r() * 40, t: 0.10, k: 0.62, b: 2.0 + r() * 0.9, out: 1 }); } // and rolls over the ground
  for (let i = 0; i < 5; i++) { const u = ((i + 0.5) / 5) * 2 - 1; l.push({ u: u * 0.95, v: 1.08 + r() * 0.42 * (1 - u * u), d: 0.5 + r() * 0.6, s: s * (0.7 + r() * 0.5), f: r() * 40, t: 0.18, k: 0.7, b: 1.35 }); } return l; }
function pool({ x, z, r: R }) { const r = rng(Math.floor(Math.abs(x * 31 + z * 57)) + 5), l = [], n = Math.round(7 + R * R * 2.6); for (let i = 0; i < n; i++) { const d = Math.sqrt((i + 0.5) / n); l.push({ a: i * 2.4 + r() * 0.4, d: d * 0.98, g: r() < 0.5 ? 1 : 0.6, v: 0.16 + r() * 0.34 * (1.25 - d), s: (0.46 + r() * 0.26) * Math.min(1.25, 0.6 + R * 0.35), f: r() * 40, t: r() * 0.16 - 0.02, k: 1, b: 1.35 + r() * 0.3 }); } return l; }
