// Thread. Every line is one instance: it is drawn from a to b when its time comes, can rise from the ground, hover, quiver, fold back to where it came from, and let go.
import * as THREE from 'three';
const N = { a: 3, b: 3, when: 4, from: 4, how: 4, color: 4, run: 4 }; // when: born, drawing time, rises, let go. from: origin, width in px. how: ground below a and b, lift, manner of leaving. run: place along the whole string (from, to), quiver, wave
export class Strings {
  constructor() { this.d = Object.fromEntries(Object.keys(N).map((k) => [k, []])); this.n = 0; }
  add(a, b, { t = 0, dur = 0.35, rise = -99, end = 1e6, from = a, w = 1.2, ya = a[1], yb = b[1], lift = 0, bye = 0, color = [0, 0, 0], alpha = 1, u0 = 0, u1 = 0, pluck = 0, wave = 0 } = {}) { const d = this.d; d.a.push(...a); d.b.push(...b); d.when.push(t, dur, rise, end); d.from.push(...from, w); d.how.push(ya, yb, lift, bye); d.color.push(...color, alpha); d.run.push(u0, u1, pluck, wave); this.n++; }
  // One long string through these points, drawn from end to end, that quivers when it is pulled tight.
  line(pts, o = {}) { let L = 0; const l = pts.map((p, i) => (L += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0)), T = o.dur ?? 0.8; for (let i = 1; i < pts.length; i++) this.add(pts[i - 1], pts[i], { ...o, from: o.from ?? pts[0], t: (o.t ?? 0) + (T * l[i - 1]) / (L || 1), dur: (T * (l[i] - l[i - 1])) / (L || 1) + 1e-3, u0: l[i - 1] / (L || 1), u1: l[i] / (L || 1) }); }
  // A string between two points, hanging a little.
  hang(a, b, o = {}) { const n = 22, s = (o.sag ?? 0.05) * Math.hypot(b[0] - a[0], b[2] - a[2]); this.line([...Array(n + 1)].map((_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; }), o); }
  mesh() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k in N) g.setAttribute('i_' + k, new THREE.InstancedBufferAttribute(new Float32Array(this.d[k]), N[k])); g.instanceCount = this.n; this.d = null;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { time: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, px: { value: 1 }, thin: { value: 1 }, web: { value: 1 }, mist: { value: new THREE.Vector2(200, 700) } },
      vertexShader: /* glsl */`in vec3 i_a, i_b; in vec4 i_when, i_from, i_how, i_color, i_run; uniform float time, px, thin, web; uniform vec2 size, mist; out vec4 vC; out vec2 vQ; out float vL, vW;
        float ease(float t){ t=clamp(t,0.,1.); return 1.-pow(1.-t,3.); } float soft(float t){ t=clamp(t,0.,1.); return t*t*(3.-2.*t); }
        void main(){ float age=time-i_when.x, gone=time-i_when.w; vC=i_color; if(age<0. || gone>.8){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec3 a=i_a, b=i_b; float r=time-i_when.z, up=i_when.z<-50.?1.:r<0.?0.:1.-exp(-5.5*r)*cos(7.*r); a.y=i_how.x+(a.y-i_how.x)*up; b.y=i_how.y+(b.y-i_how.y)*up;
          float hang=i_how.z*soft(age/.55), leave=clamp(gone/.7,0.,1.); if(i_how.w==2.) hang*=1.-soft(leave*1.25); a.y+=hang; b.y+=hang;
          float e=i_when.y<.02?1.:clamp(age/i_when.y,0.,1.), u0=i_run.x, u1=mix(i_run.x,i_run.y,e); b=mix(a,b,e);
          vec3 d3=i_b-i_a; vec2 side=normalize(vec2(-d3.z,d3.x)+1e-5); float q=i_run.z*exp(-1.9*age)*sin(24.*age); a+=vec3(side.x,.5,side.y)*q*sin(u0*3.14159); b+=vec3(side.x,.5,side.y)*q*sin(u1*3.14159);
          if(i_run.w>0.){ a.y+=i_run.w*sin(a.x*.09+a.z*.06-time*1.4); b.y+=i_run.w*sin(b.x*.09+b.z*.06-time*1.4); }
          if(i_how.w==1.){ float k=soft(leave); a=mix(a,i_from.xyz,k); b=mix(b,i_from.xyz,k); } vC.a*=i_how.w==1.?1.-smoothstep(.75,1.,leave):1.-smoothstep(.3,1.,leave);
          if(i_how.w==3.) vC.a*=web; /* the web overhead steps back when something small is shown from near by */
          vec4 A=projectionMatrix*viewMatrix*vec4(a,1.), B=projectionMatrix*viewMatrix*vec4(b,1.); if(A.w<.5||B.w<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec2 s0=A.xy/A.w*size*.5, s1=B.xy/B.w*size*.5, d=s1-s0; float l=length(d); d=l>.01?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); float w=i_from.w*px, W=max(w,1.15), pad=W*.5+1.; vC.a*=min(1.,w/W)*(i_from.w<1.45?thin:1.); vC.a*=1.-.8*smoothstep(mist.x,mist.y,A.w);
          vL=l; vW=W*.5; vQ=vec2(mix(-pad,l+pad,position.x),position.y*pad); vec2 s=s0+d*vQ.x+n*vQ.y; gl_Position=vec4(s/(size*.5),0.,1.); }`,
      fragmentShader: /* glsl */`in vec4 vC; in vec2 vQ; in float vL, vW; out vec4 o; void main(){ float d=length(vec2(vQ.x-clamp(vQ.x,0.,vL),vQ.y))-vW; float k=clamp(.5-d,0.,1.); if(k<=0.) discard; o=vec4(vC.rgb,vC.a*k); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
  }
}
// The real edges of a built place: every crease and open border of its walls, roofs, boats and stalls, without the seams between flat faces.
export function edges(geos, least = 0.6) {
  const out = []; for (const g of geos) { if (!g) continue; const P = g.attributes.position.array, I = g.attributes.piece.array, K = g.attributes.kind.array, m = new Map(), key = (i) => `${Math.round(P[i] * 50)},${Math.round(P[i + 1] * 50)},${Math.round(P[i + 2] * 50)}`; for (let v = 0; v < P.length; v += 9) { const k = [key(v), key(v + 3), key(v + 6)], u = [P[v + 3] - P[v], P[v + 4] - P[v + 1], P[v + 5] - P[v + 2]], w = [P[v + 6] - P[v], P[v + 7] - P[v + 1], P[v + 8] - P[v + 2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map((c) => c / l); for (let e = 0; e < 3; e++) { const i = v + e * 3, j = v + ((e + 1) % 3) * 3, a = k[e], b = k[(e + 1) % 3]; if (a === b || Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]) < least) continue; const id = a < b ? a + '|' + b : b + '|' + a, was = m.get(id); if (!was) m.set(id, { id, a: [P[i], P[i + 1], P[i + 2]], b: [P[j], P[j + 1], P[j + 2]], n, c: 1, layer: K[(v / 3) * 2], crease: false }); else { was.c++; if (Math.abs(n[0] * was.n[0] + n[1] * was.n[1] + n[2] * was.n[2]) < 0.93) was.crease = true; } } } for (const e of m.values()) if (e.crease || e.c === 1) out.push(e); } return out;
}
