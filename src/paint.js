import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noise, fullscreen } from './glsl.js';

const MAX = 16, STEP = 1 / 60, CELL = 2, GW = 240, GH = 135; // one simulation cell covers 2 page pixels
const mat = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fullscreen, uniforms, fragmentShader: `precision highp float; in vec2 vUv; layout(location=0) out vec4 o; ${noise}\n${fragmentShader}`, depthTest: false, depthWrite: false }));
const rt = (w, h, type = THREE.HalfFloatType, count = 1) => new THREE.WebGLRenderTarget(w, h, { count, type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

// A light watercolor model on a small texture. red: water, green: pigment still wet, blue: dried pigment, alpha: how far the wash can still travel.
export class Paint {
  constructor(s) {
    this.s = s.brush; this.queue = []; this.clock = 0; this.idle = 1e9; this.covered = 0; this.a = null;
    this.segs = Array.from({ length: MAX }, () => new THREE.Vector4());
    // How strongly each spot resists spreading: paper texture plus outlines. Only rebuilt with the page.
    this.barrier = mat({ ink: { value: null }, page: { value: new THREE.Vector2() } }, `uniform sampler2D ink; uniform vec2 page;
      void main(){ vec2 p=vUv*page, t=1./page; float l=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) l=max(l,texture(ink,vUv+vec2(x,y)*t).g);
        o=vec4(l, fbm(p/13.)*.6+vnoise(p/5.)*.4, vnoise(p/27.+60.)*.65+vnoise(p/10.+8.)*.35, texture(ink,vUv).b); }`);
    this.sim = mat({ T: { value: null }, C: { value: null }, slow: { value: 0 }, flood: { value: new THREE.Vector3(0, 0, -1) }, slowLeak: { value: 0 }, R: { value: null }, page: { value: new THREE.Vector2() }, cell: { value: new THREE.Vector2() }, seg: { value: this.segs }, rad: { value: Array.from({ length: MAX }, () => new THREE.Vector2()) }, big: { value: 64 }, n: { value: 0 }, dt: { value: STEP },
      bleed: { value: 0 }, leak: { value: 0 }, dry: { value: 1 }, edge: { value: 0 }, first: { value: 0 }, full: { value: 0 } }, `
      layout(location=1) out vec4 care; // how carefully this wash was laid: 1 slow, 0 sweeping
      uniform sampler2D T,R,C; uniform float slow,slowLeak; uniform vec3 flood; uniform vec2 page,cell; uniform vec4 seg[${MAX}]; uniform vec2 rad[${MAX}]; uniform float big,dt,bleed,leak,dry,edge,first,full; uniform int n;
      void main(){
        vec2 p=vUv*page; vec4 c=texture(T,vUv), r=texture(R,vUv); float W=c.r,G=c.g,D=c.b,A=c.a, own=G+D, lack=0., K=texture(C,vUv).r;
        // Creep: a wet cell hands its wash to its neighbours. Distance, rough paper and ink lines all use up its reach.
        float cost=${CELL}.0/max(bleed,.5)*(.45+1.1*r.g), best=A, bw=0., bt=0., bk=K;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec2 d=vec2(x,y); vec4 q=texture(T,vUv+d*cell);
          float qk=texture(C,vUv+d*cell).r, line=r.r*(1.-mix(leak,slowLeak,qk)*.92)*(mix(.06,.45*(1.-slowLeak),qk)+.95*smoothstep(.25,.62,r.b));
          float reach=q.a-cost*length(d)-line, spent=1.-exp(-(1.-q.r)*dry*2.6);   // quick at first, settled after about a second
          if(q.r>.06 && reach>best+.004 && 1.-reach<=spent){ best=reach; bk=qk; bw=q.r; bt=min(q.g+q.b,full)*(.992-.03*r.g); }
          vec4 f=texture(T,vUv+normalize(d)*cell*2.4); lack+=clamp((own-f.g-f.b)/max(own,.05),0.,1.); }
        if(bleed>.5 && bw>0.){ A=best; K=bk; W=max(W,bw); G=max(G,bt-D); }
        // The brush tip, with a ragged edge.
        float hit=0.,tip=0.; for(int i=0;i<n;i++){ vec2 a=seg[i].xy,b=seg[i].zw-a; float t=clamp(dot(p-a,b)/max(dot(b,b),1e-4),0.,1.); float rr=mix(rad[i].x,rad[i].y,t), d=length(p-a-b*t)/rr+(r.g-.5)*.42+(r.b-.5)*.30; if(d<.97){
            // A careful tip stops at the first outline between the brush and this spot.
            float k=1.-clamp((rr-slow)/max(big-slow,1.),0.,1.); bool cut=false;
            if(k*(1.-slowLeak)>.25+.45*r.b){ vec2 q=a+b*t; bool on=texture(R,q/page).r>.4, entered=false; for(int j=1;j<=20;j++){ bool now=texture(R,mix(q,p,float(j)/20.)/page).r>.4; if(now&&!on) entered=true; if(!now&&on&&entered) cut=true; on=now; } }
            if(!cut){ hit=1.; tip=max(tip,rr); } } }
        if(hit>.5){ float load=mix(first,max(0.,full-D),smoothstep(first*.4,first*.75,D))*(.88+.24*r.b); float water=clamp(tip/big,.35,1.); // a small tip holds less water, so it creeps less far and dries a touch sooner
          K=1.-clamp((tip-slow)/max(big-slow,1.),0.,1.); A=max(A,water); W=max(W,max(.55,1.+log(water)/(dry*2.6))); G=max(G,min(load,max(0.,full-D))); }
        // The last wash: a tide from where you stopped, filling only what is still bare.
        if(flood.z>0. && own<first*.8 && length(p-flood.xy)+(r.g-.5)*150.+(r.b-.5)*130.<flood.z){ G=max(G,first*(1.0+.35*(r.b-.5)+.25*(r.g-.5))-D); W=1.; A=max(A,.3); K=0.; }
        // Drying: pigment settles, and more of it gathers at the rim of the wash.
        W=max(0.,W-dt/dry); float rim=smoothstep(.08,.42,lack/8.), k=W<.45?1.-exp(-dt*(W<=0.?14.:4.5/dry)):0., s=G*k;
        G-=s; D+=s*(1.+edge*rim); if(W<=0.){ A=0.; if(G<.004) G=0.; }
        o=vec4(W,G,min(D,1.8),A); care=vec4(K,0.,0.,1.);
      }`);
    this.copy = mat({ T: { value: null }, C: { value: null }, k: { value: new THREE.Vector2(1, 1) } }, `layout(location=1) out vec4 care; uniform sampler2D T,C; uniform vec2 k; void main(){ vec2 u=(vUv-.5)*k+.5; bool in_=all(equal(u,clamp(u,0.,1.))); o=in_?texture(T,u):vec4(0); care=in_?texture(C,u):vec4(0); }`);
    // Coverage is counted on a coarse grid. "where" says which piece each grid cell belongs to; it only changes with the page.
    const inside = `uniform vec2 page; uniform float margin; uniform sampler2D R; float takes(vec2 u){ vec2 p=u*page,e=min(p,page-p); return step(margin,min(e.x,e.y))*step(.5,texture(R,u).a); }`, shared = { R: { value: null }, page: { value: new THREE.Vector2() }, margin: { value: s.paper.margin * 1.6 } };
    this.count = mat({ T: { value: null }, ...shared }, `uniform sampler2D T; ${inside}
      void main(){ float a=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec4 c=texture(T,vUv+(vec2(x,y)-.5)*.5/vec2(${GW},${GH})); a+=step(.2,c.g+c.b); } o=vec4(a*.25,0.,0.,1.); }`);
    this.where = mat({ ids: { value: null }, ...shared }, `uniform sampler2D ids; ${inside}
      void main(){ float i=floor(texture(ids,vUv).x+.5); o=vec4(mod(i,256.)/255.,floor(i/256.)/255.,takes(vUv),1.); }`);
    this.counter = rt(GW, GH, THREE.UnsignedByteType); this.pixels = new Uint8Array(GW * GH * 4); this.cells = null; this.objects = [];
  }
  // Learn which grid cells belong to which object (sky, road, each house...).
  mapObjects(r, ids, objectOf) {
    this.where.material.uniforms.ids.value = ids; r.setRenderTarget(this.counter); this.where.render(r); const px = new Uint8Array(GW * GH * 4); r.readRenderTargetPixels(this.counter, 0, 0, GW, GH, px); r.setRenderTarget(null);
    const names = [], total = []; this.cells = new Int16Array(GW * GH).fill(-1);
    for (let i = 0; i < this.cells.length; i++) { const name = px[i * 4 + 2] > 127 ? objectOf[px[i * 4] + px[i * 4 + 1] * 256] : null; if (!name) continue; let k = names.indexOf(name); if (k < 0) { k = names.push(name) - 1; total[k] = 0; } this.cells[i] = k; total[k]++; }
    const before = this.objects; this.objects = names.map((name, k) => ({ name, cells: total[k], share: before.find((o) => o.name === name)?.share ?? 0 })).filter((o) => o.cells >= 20); this.order = names; this.idle = Math.min(this.idle, 1);
  }
  // Objects that still need paint, barest first.
  get missing() { return this.objects.filter((o) => o.share < this.s.objectMinimum).sort((a, b) => a.share - b.share); }
  get finished() { return this.objects.length > 0 && this.covered >= this.s.completion && !this.missing.length; }
  // Rebuild for a new page size, keeping whatever has been painted in place.
  resize(r, inkTexture, w, h, spanX, spanY) {
    const W = Math.round(w / CELL), H = Math.round(h / CELL), old = this.a, span = this.span;
    const a = rt(W, H, THREE.HalfFloatType, 2), b = rt(W, H, THREE.HalfFloatType, 2); r.setClearColor(0, 0);
    r.setRenderTarget(a); r.clear(); r.setRenderTarget(b); r.clear();
    if (old) { this.copy.material.uniforms.T.value = old.texture; this.copy.material.uniforms.C.value = old.textures[1]; this.copy.material.uniforms.k.value.set(spanX / span[0], spanY / span[1]); r.setRenderTarget(a); this.copy.render(r); old.dispose(); this.b.dispose(); this.res.dispose(); }
    this.a = a; this.b = b; this.res = rt(W, H, THREE.UnsignedByteType); this.span = [spanX, spanY];
    this.barrier.material.uniforms.ink.value = inkTexture; this.barrier.material.uniforms.page.value.set(w, h);
    r.setRenderTarget(this.res); this.barrier.render(r); r.setRenderTarget(null);
    for (const q of [this.sim, this.count, this.where]) { q.material.uniforms.page.value.set(w, h); q.material.uniforms.R.value = this.res.texture; }
    this.sim.material.uniforms.cell.value.set(1 / W, 1 / H); this.queue.length = 0; this.idle = 0;
  }
  flood(x, y, radius) { this.sim.material.uniforms.flood.value.set(x, y, radius); this.idle = 0; }
  clear(r) { this.flood(0, 0, -1); for (const t of [this.a, this.b]) { r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); } r.setRenderTarget(null); this.queue.length = 0; this.idle = 0; this.covered = 0; for (const o of this.objects) o.share = 0; }
  stroke(x0, y0, x1, y1, r0, r1 = r0) { this.queue.push([x0, y0, x1, y1, r0, r1]); this.idle = 0; }
  get active() { return this.queue.length > 0 || this.idle < this.s.dryingTime + 3; }
  update(r, dt) {
    if (!this.active) return false;
    this.clock = Math.min(this.clock + dt, STEP * 4); const u = this.sim.material.uniforms, s = this.s; let ran = false;
    u.bleed.value = s.bleedDistance; u.big.value = Math.max(s.size, s.slowSize); u.slow.value = Math.min(s.size, s.slowSize); u.slowLeak.value = s.slowLineBleed; u.leak.value = s.lineBleed; u.dry.value = s.dryingTime; u.edge.value = s.edgeDarkness; u.first.value = s.firstPass; u.full.value = Math.max(s.fullStrength, s.firstPass);
    while (this.clock >= STEP * 0.98) {
      const take = this.queue.splice(0, MAX); u.n.value = take.length; take.forEach((q, i) => { this.segs[i].set(q[0], q[1], q[2], q[3]); u.rad.value[i].set(q[4], q[5]); });
      u.T.value = this.a.texture; u.C.value = this.a.textures[1]; r.setRenderTarget(this.b); this.sim.render(r); [this.a, this.b] = [this.b, this.a]; this.clock = Math.max(0, this.clock - STEP); this.idle += STEP; ran = true;
    }
    r.setRenderTarget(null); return ran;
  }
  // Each object is scored on its own; "covered" is their plain average, so a small fountain counts as much as the sky.
  async measure(r) {
    if (this.counting || !this.cells) return this.covered; this.counting = true; const cells = this.cells;
    this.count.material.uniforms.T.value = this.a.texture; r.setRenderTarget(this.counter); this.count.render(r); r.setRenderTarget(null);
    try { await r.readRenderTargetPixelsAsync(this.counter, 0, 0, GW, GH, this.pixels); if (cells !== this.cells) return this.covered; // the window changed meanwhile
      const sum = this.order.map(() => 0); for (let i = 0; i < cells.length; i++) if (cells[i] >= 0) sum[cells[i]] += this.pixels[i * 4] / 255;
      let all = 0; for (const o of this.objects) { o.share = sum[this.order.indexOf(o.name)] / o.cells; all += o.share; } this.covered = this.objects.length ? all / this.objects.length : 0; } finally { this.counting = false; }
    return this.covered;
  }
}
