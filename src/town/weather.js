// Time passes with your painting, one page to the next (see hours.js), and on some pages it rains: the ground shines, a shower follows you in, thins out, and leaves puddles and a rainbow.
import * as THREE from 'three';
import { HOURS, LAMPS, hourAt, setHour } from './hours.js'; import { noise } from '../glsl.js';
const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, DROPS = 900, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), GRAY = { warm: [0.94, 0.95, 0.99], shade: [0.72, 0.64, 0.78], low: [0.80, 0.86, 0.90], mid: [0.66, 0.75, 0.85], top: [0.52, 0.64, 0.79], cloud: [0.90, 0.92, 0.95], under: [0.62, 0.68, 0.80] };
export class Weather {
  constructor(color, mist, depth, calm) {
    Object.assign(this, { color, mist, calm, seed: 1, n: 0, t: 0, fall: 0, wet: 0, bow: 0, roof: 0, before: null, wait: 0 });
    const g = (this.g = new THREE.InstancedBufferGeometry()), r = new Float32Array(DROPS * 4); for (let i = 0; i < r.length; i++) r[i] = (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1; for (let i = 0; i < r.length; i++) r[i] = Math.abs(r[i]); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = DROPS;
    // Each drop is one short stroke of the pencil, slanting with the wind, gone where it would fall behind something.
    this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { A: { value: depth }, size: { value: new THREE.Vector2() }, eye: { value: new THREE.Vector3() }, clock: { value: 0 }, hard: { value: 0 }, roof: { value: 0 }, tint: { value: new THREE.Vector3() } },
      vertexShader: `in vec4 at; uniform vec3 eye; uniform float clock; out float vD,vK; out vec2 vU; void main(){ vec3 B=vec3(22.,11.,22.); float s=8.5+at.w*3.; vec3 q=at.xyz*B+vec3(1.1,-1.,.4)*vec3(clock*s*.12,clock*s,clock*s*.12); q=mod(q-eye+B*.5,B)-B*.5+eye; vec3 d=normalize(vec3(.12,-1.,.05)), to=q-eye; vec3 side=normalize(cross(d,to)); float l=length(to); vec3 p=q+side*position.x*(.004+.0017*l)-d*position.y*(.30+.25*at.w); vU=position.xy; vK=smoothstep(11.,7.,l)*smoothstep(.8,2.,l); vec4 v=viewMatrix*vec4(p,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; in float vD,vK; in vec2 vU; out vec4 o; uniform sampler2D A; uniform vec2 size; uniform float hard,roof; uniform vec3 tint; ${noise} void main(){ float z=texture(A,gl_FragCoord.xy/size).w; if(z>0.&&z<vD||vD<roof*7.) discard; float a=(1.-abs(vU.x))*smoothstep(0.,.35,vU.y)*smoothstep(1.,.7,vU.y); o=vec4(tint,a*vK*hard*.85); }` });
    const o = new THREE.Mesh(g, this.m); o.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(o);
  }
  get name() { return this.n === this.fair ? 'morning' : hourAt(this.n); } // fair: her garden, where it is always morning, with a rainbow
  // Which pages it rains on: one of the third to fifth, then every fifth or so.
  rains(n) { if (n === this.fair) return false; const a = 2 + (this.seed % 3); return n === a || (n > a && (n - a) % 6 === 0); }
  start(seed) { this.seed = seed; this.fair = -1; this.before = null; this.go(0); }
  go(n) { if (this.n !== n) this.before = { n: this.n, t: this.t }; this.n = n; this.t = 0; this.begun = false; this.apply(true); }
  // A page you turned away from: the light goes back to what it was.
  back() { const b = this.before; if (!b) return; this.n = b.n; this.t = b.t; this.begun = b.t > 0; this.before = null; this.apply(true); }
  // Out in the world the shower runs its course; on the page it holds.
  update(dt, eye, lights, roof = 0) { this.t += dt; this.roof += ((roof ? 1 : 0) - this.roof) * Math.min(1, dt * 3); this.apply(false); if ((this.wait -= dt) < 0) { this.wait = 0.25; this.near(eye, lights); } }
  apply(fresh) {
    const { color, t } = this, r = this.rains(this.n), h = HOURS[this.name]; this.fall = r ? 1 - soft((t - 48) / 14) : 0; this.wet = r ? 1 - 0.42 * soft((t - 60) / 90) : 0; this.bow = r && h.night < 0.3 ? soft((t - 56) / 9) * (1 - soft((t - 190) / 30)) : this.n === this.fair ? soft((t - 5) / 7) * (1 - soft((t - 210) / 30)) : 0;
    if (fresh || this.was !== this.fall) { const k = (this.was = this.fall) * (1 - 0.45 * h.night), dir = color.at, u = color.hour; setHour(color, this.name); if (!fresh) color.at = dir; /* the sun has not moved */ if (k > 0) { for (const q of ['warm', 'low', 'mid', 'top', 'cloud', 'under']) u[q].value.set(...mix(h[q], GRAY[q].map((v, i) => v * (0.35 + 0.65 * h.dim[i])), k * 0.62)); color.shared.shade.value.set(...mix(h.shade, GRAY.shade, k * 0.5)); u.glow.value.w = h.glow[3] * (1 - 0.7 * k); color.shared.haze.value.w = h.haze[3] * (1 + 1.6 * k); }
      const m = this.mist.m.uniforms, d = u.dim.value, w = u.cloud.value; m.pale.value.set(0.992 * (0.35 + 0.65 * d.x) * (0.6 + 0.4 * w.x), 0.984 * (0.35 + 0.65 * d.y) * (0.6 + 0.4 * w.y), 0.962 * (0.35 + 0.65 * d.z) * (0.6 + 0.4 * w.z)); m.deep.value.set(0.755 * (0.2 + 0.8 * d.x), 0.785 * (0.2 + 0.8 * d.y), 0.9 * (0.2 + 0.8 * d.z)); this.m.uniforms.tint.value.set(...mix([0.50, 0.58, 0.72], [0.80, 0.87, 0.98], h.night)); }
    color.hour.rain.value.set(this.fall * 0.95, this.wet, this.bow, 0);
  }
  // The nearest lamps light what is round them. They come and go far enough away that you never see it happen.
  near(p, lights) { const l = this.color.hour.lamps.value; for (const q of l) q.w = 0; if (HOURS[this.name].night < 0.05 || !lights) return; const best = []; for (const a of lights()) { const d = Math.hypot(a[0] - p.x, a[2] - p.z); if (d < 46) best.push([d, a]); } best.sort((a, b) => a[0] - b[0]); best.length = Math.min(best.length, LAMPS); const last = best.length === LAMPS ? best.at(-1)[0] : 46; best.forEach(([d, a], i) => l[i].set(a[0], a[1], a[2], (a[3] ?? 1) * soft((last - d) / 7 + (best.length < LAMPS ? 1 : 0)))); }
  render(renderer, cam, clock, all) { if (this.fall < 0.02 || all < 0.02 || this.calm) return; const u = this.m.uniforms; renderer.getDrawingBufferSize(u.size.value); u.eye.value.setFromMatrixPosition(cam.matrixWorld); u.clock.value = clock; u.hard.value = this.fall * all; u.roof.value = this.roof; renderer.setRenderTarget(null); renderer.render(this.scene, cam); }
}
