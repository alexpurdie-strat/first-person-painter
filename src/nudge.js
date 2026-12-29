import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { fullscreen } from './glsl.js';

// After a pause, a soft glow breathes around the bare parts of sections that still want paint. Up to three at a time, one per color channel.
const pass = (uniforms, f) => new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fullscreen, uniforms, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; ${f}` }));
export class Nudge {
  constructor(settings, paint, objectOf, calm) {
    this.s = settings; this.paint = paint; this.calm = calm; this.names = [...new Set(objectOf.filter(Boolean))]; this.idle = 0; this.level = 0; this.phase = 0; this.turn = 0; this.showing = [];
    const px = new Uint8Array(2048 * 4).fill(255); objectOf.forEach((n, i) => { if (n) px[i * 4] = this.names.indexOf(n); }); const table = new THREE.DataTexture(px, 2048, 1); table.needsUpdate = true;
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.a = rt(); this.b = rt();
    this.pick = pass({ sim: { value: null }, ids: { value: null }, table: { value: table }, want: { value: new THREE.Vector3() }, cell: { value: new THREE.Vector2() } }, `uniform sampler2D ids,table,sim; uniform vec3 want; uniform vec2 cell;
      void main(){ vec3 s=vec3(0); for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 u=vUv+(vec2(x,y)-.5)*.5*cell; float i=texture(ids,u).x; vec4 c=texture(sim,u); float bare=1.-step(.2,c.g+c.b); float k=floor(texelFetch(table,ivec2(int(i+.5),0),0).r*255.+.5); s+=bare*(1.-step(.5,abs(want-k))); } o=vec4(s*.25,1.); }`);
    this.blur = pass({ T: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D T; uniform vec2 d; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); s+=g*texture(T,vUv+d*float(i)).rgb; w+=g; } o=vec4(s/w,1.); }`);
  }
  // Sections still short of paint, barest first; larger ones first when equally bare.
  get wanting() { const p = this.paint, l = p.missing.length ? p.missing : p.objects.filter((o) => o.share < this.s.brush.completion); return [...l].sort((x, y) => Math.round((x.share - y.share) * 20) || y.cells - x.cells); }
  stir() { this.idle = 0; }
  reset() { this.idle = 0; this.level = 0; this.phase = 0; this.turn = 0; this.showing = []; }
  resize(ids, w, h) { this.ids = ids; this.w = w; this.h = h; for (const t of [this.a, this.b]) t.setSize(Math.round(w / 4), Math.round(h / 4)); this.showing = []; this.level = 0; }
  choose(r) {
    const l = this.wanting, n = Math.min(this.s.nudge.atOnce, 3), start = l.length > n ? (this.turn * n) % l.length : 0; this.turn++; this.showing = l.slice(start, start + n).map((o) => o.name); if (!this.showing.length) return;
    const k = this.showing.map((name) => this.names.indexOf(name)); this.pick.material.uniforms.want.value.set(k[0] ?? -9, k[1] ?? -9, k[2] ?? -9); this.pick.material.uniforms.ids.value = this.ids; this.pick.material.uniforms.sim.value = this.paint.a.texture; this.pick.material.uniforms.cell.value.set(4 / this.w, 4 / this.h);
    r.setRenderTarget(this.a); this.pick.render(r); const u = this.blur.material.uniforms, st = this.s.nudge.width / 6;
    for (const [from, to, x, y] of [[this.a, this.b, st / this.w, 0], [this.b, this.a, 0, st / this.h]]) { u.T.value = from.texture; u.d.value.set(x, y); r.setRenderTarget(to); this.blur.render(r); } r.setRenderTarget(null);
  }
  // Returns true while the glow is visible, so the page knows to redraw.
  update(r, dt, onPage) {
    const was = this.glow; if (!onPage) { if (this.level) this.reset(); return was > 0; }
    this.idle += dt; const on = this.idle > this.s.brush.nudgeAfter;
    if (on) { if (!this.showing.length) { this.phase = 0; this.choose(r); } this.phase += dt / this.s.nudge.breath; if (this.phase >= 1 && !this.calm) { this.phase -= 1; this.choose(r); } if (this.showing.length) this.level = Math.min(1, this.level + dt * 2); }
    else if (this.level) { this.level = Math.max(0, this.level - dt * 3); if (!this.level) { this.showing = []; this.phase = 0; } }
    return was > 0 || this.glow > 0;
  }
  get glow() { return this.level * (this.calm ? 0.75 : 0.5 - 0.5 * Math.cos(2 * Math.PI * this.phase)) * this.s.nudge.strength; }
}
