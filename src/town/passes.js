// The game's own ink, color and paper passes, taught to draw one large, growing world: every painted texture in one stack, shadows that
// follow you, and a memory of the brushwork you left on each place.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ColorPass } from '../color.js'; import { InkPass } from '../ink.js'; import { fullscreen } from '../glsl.js';
export const LAYERS = ['plaster_cream', 'plaster_ochre', 'plaster_blush', 'plaster_sand', 'plaster_sage', 'wall', 'roof_terracotta', 'roof_teal', 'roof_slate', 'wood_bare', 'wood_teal', 'wood_green', 'wood_red', 'wood_blue', 'stone', 'stone_light', 'cobble', 'grass', 'leaves', 'hill', 'hill_far', 'mountain', 'window', 'paper', 'flower', 'cloth', 'cloth_red', 'cloth_blue', 'straw', 'iron', 'fruit_red', 'fruit_green', 'floor', 'sand', 'rug', 'pebble', 'copper', 'water', 'plaster_pink'];
export const TILE = { plaster_cream: 4.2, plaster_ochre: 4.2, plaster_blush: 4.2, plaster_sand: 4.6, plaster_sage: 4.6, wall: 3, roof_terracotta: 2.6, roof_teal: 2.6, roof_slate: 2.2, wood_bare: 1, wood_teal: 1, wood_green: 0.9, wood_red: 1, wood_blue: 1, stone: 2.4, stone_light: 3, cobble: 2.1, grass: 8.5, leaves: 2.4, hill: 26, hill_far: 40, mountain: 60, window: 1, paper: 3, flower: 0.7, cloth: 1.6, cloth_red: 1.6, cloth_blue: 1.4, straw: 1.8, iron: 1, fruit_red: 0.5, fruit_green: 0.5, floor: 1.3, sand: 2.6, rug: 0.9, pebble: 0.8, copper: 1, water: 2, plaster_pink: 4.2 };
export const layer = Object.fromEntries(LAYERS.map((k, i) => [k, i]));

export async function loadPaints(r, base, S = 512) { // all textures in one stack, kept exactly as painted. S: how large each is kept; phones have less room
  const T = new THREE.WebGLArrayRenderTarget(S, S, LAYERS.length, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }), q = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { map: { value: null } }, vertexShader: fullscreen, fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D map; void main(){ o=texture(map,vUv); }' }));
  const load = new THREE.ImageBitmapLoader().setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), pics = await Promise.all(LAYERS.map((k) => load.loadAsync(`${base}textures/${k}.webp`)));
  pics.forEach((b, i) => { const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = S < 512; if (S >= 512) t.minFilter = THREE.LinearFilter; t.needsUpdate = true; q.material.uniforms.map.value = t; r.setRenderTarget(T, i); q.render(r); t.dispose(); b.close?.(); if (i % 8 === 7) r.getContext().flush(); }); r.setRenderTarget(null); q.material.dispose(); return T.texture;
}
// ---------- shared by every surface: a breeze for leaves, and copies of one shape ----------
const VERT = /* glsl */`in float shade,piece; in vec2 kind; uniform float wind,breeze,clock,birth;
#ifdef USE_INSTANCING
  in float born; // when this plant comes up
#else
  in vec4 grow; // where a small thing springs up from, and when
#endif
  float spring(float t){ float k=clamp(t/.6,0.,1.), u=k-1.; return k<=0.?0.:1.+2.7*u*u*u+1.7*u*u; }
  float fresh(){
#ifdef USE_INSTANCING
    return clamp((clock-born-.4)/1.2,0.,1.);
#else
    return grow.w<-1.?1.:clamp((clock-birth-grow.w-.4)/1.2,0.,1.);
#endif
  }
  vec3 stand(vec3 p){
#ifdef USE_INSTANCING
    p=(instanceMatrix*vec4(p*spring(clock-born),1.)).xyz;
#else
    if(grow.w>-1.) p=mix(grow.xyz,p,spring(clock-birth-grow.w));
    p=(modelMatrix*vec4(p,1.)).xyz;
#endif
    if(kind.y==73.) p+=.07*breeze*vec3(sin(wind*1.4+p.x*.9+p.z*.7),0.,cos(wind*1.1+p.x*.6+p.z)); // washing on the line
    if(kind.y>95.5&&kind.y<199.){ float h=kind.y>100.?.035:.05*clamp(position.y*2.,0.,1.); p+=h*breeze*vec3(sin(wind*1.7+p.x*.6+p.y*.8),.3*sin(wind*2.3+p.z),cos(wind*1.35+p.z*.7+p.y)); }
    return p; }
  vec3 face(vec3 n){
#ifdef USE_INSTANCING
    return normalize(mat3(instanceMatrix)*n);
#else
    return normalize(mat3(modelMatrix)*n);
#endif
  }
  float mine(){
#ifdef USE_INSTANCING
    return kind.y==96.?piece:piece+mod(floor(instanceMatrix[3].x*7.+instanceMatrix[3].z*13.),90.)*3.;
#else
    return piece;
#endif
  }`;
const STRENGTH = /* glsl */`uniform sampler2D sim,seen,mark; uniform mat4 pageVP,markVP; uniform vec4 pageZ,markZ; uniform vec3 eye; uniform float enter,leaf,hasMark,bare;
  float seenAt(sampler2D t,vec2 u,float here,float solid){ float vis=0.; vec2 k=2.2/vec2(textureSize(t,0)); for(int i=0;i<4;i++){ float z=texture(t,u+k*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)).w; vis+=.25*(solid>.5?(z>0.?1.-smoothstep(.10,.30,abs(z-here)/(1.+here*.05)):0.):step(z,0.)); } return vis; }
  float strength(vec4 p, vec2 s, float seed){
    float b=fbm(s*.55+seed*.01), tide=1.-smoothstep(.0,.022,abs(fbm(s*.42+9.)-.52)), own=.80+(b-.5)*.50+tide*.14;
    if(p.w<.5) own-=tide*.14;
    if(hasMark>.5&&p.w>.5){ vec4 q=markVP*p; vec2 u=q.xy/q.w*.5+.5, m=min(u,1.-u); float e=min(m.x,m.y); if(q.w>0.&&e>0.) own=mix(own,texture(mark,u).r,.5*seenAt(mark,u,dot(markZ,p),1.)*smoothstep(.02,.20,e+(b-.5)*.22)); }
    own*=1.-bare; /* 1: still blank paper, except where your brush has been */ if(leaf<.5) return own;
    vec4 q=pageVP*p; vec2 u=q.xy/q.w*.5+.5, m=min(u,1.-u); float e=min(m.x,m.y); if(q.w<=0.||e<=0.) return own;
    vec4 w=texture(sim,u); return mix(own,mix(w.g+w.b,own,enter),seenAt(seen,u,p.w>.5?dot(pageZ,p):0.,p.w)*mix(1.,smoothstep(.02,.20,e+(b-.5)*.22),enter));
  }`;
const LIGHT = /* glsl */`uniform sampler2D shadowFar; uniform mat4 sunFar;
  float lightAt(vec3 p,vec3 n){ float lean=dot(n,-normalize(vec3(sunVP[0][2],sunVP[1][2],sunVP[2][2]))); vec4 q=sunVP*vec4(p+n*mix(.2,.06,smoothstep(.02,.4,lean)),1.); /* faces the light only grazes are looked up a little further out, or they come out striped */ vec3 s=q.xyz/q.w*.5+.5; vec2 m=min(s.xy,1.-s.xy); float l=0.;
    if(min(m.x,m.y)>.01){ float N=float(textureSize(shadow,0).x); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=s.xy*N+vec2(x,y)*.9-.5, f=fract(u); ivec2 i=ivec2(floor(u));
        vec4 d=step(s.z-.0005,vec4(texelFetch(shadow,i,0).r,texelFetch(shadow,i+ivec2(1,0),0).r,texelFetch(shadow,i+ivec2(0,1),0).r,texelFetch(shadow,i+ivec2(1,1),0).r)); l+=mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y); } return l/9.; }
    q=sunFar*vec4(p+n*.35,1.); s=q.xyz/q.w*.5+.5; if(any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1)))) return 1.;
    vec2 u=s.xy*float(textureSize(shadowFar,0).x)-.5, f=fract(u); ivec2 i=ivec2(floor(u)); vec4 d=step(s.z-.0012,vec4(texelFetch(shadowFar,i,0).r,texelFetch(shadowFar,i+ivec2(1,0),0).r,texelFetch(shadowFar,i+ivec2(0,1),0).r,texelFetch(shadowFar,i+ivec2(1,1),0).r)); return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y); }`;
// Clear water, seen from above: the line of sight is followed to where it crosses the surface. The longer the way below it, the greener; the flatter the look, the more sky lies on top; light plays over the floor.
const THROUGH = /* glsl */`
#ifdef BASIN
            if(vP.y<surf_.y-.004&&eye.y>surf_.y){ float k=(eye.y-surf_.y)/(eye.y-vP.y), way=(1.-k)*away, deep=surf_.y-vP.y; vec2 H=mix(eye.xz,vP.xz,k);
              float h0=vnoise(H*vec2(2.3,2.9)+vec2(wave*.22,-wave*.16))*.6+vnoise(H*vec2(5.6,4.9)+vec2(-wave*.4,wave*.3)+9.)*.4, q1=vnoise(vP.xz*3.6+wave*.35+h0), q2=vnoise(vP.xz*3.6+17.-wave*.3), net=pow(1.-abs(q1-q2),11.);
              c+=net*vec3(.17,.20,.13)*max(n.y,.25)*exp(-deep*.35); float warm=smoothstep(.22,.44,c.r-max(c.g*.92,c.b)); /* corals and reds hold their own down there */ c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.+.35*warm); c*=mix(vec3(1.),mix(vec3(.70,.95,.98),vec3(1.06,.96,.98),warm),clamp(way*.8,0.,1.)); c=mix(c,vec3(.12,.45,.55),(1.-exp(-way*.26))*(1.-.72*warm));
              float up=clamp(-look.y,0.,1.), fres=.02+.90*pow(1.-up,3.2); vec3 sky=mix(vec3(.58,.80,.91),vec3(.88,.95,.96),smoothstep(.42,.62,h0)); c=mix(c,sky,clamp(fres+.20*smoothstep(.60,.70,h0),0.,.92));
              float line=1.-abs(vnoise(H*vec2(2.4,4.2)+vec2(wave*.10,wave*.17))*2.-1.); c=mix(c,vec3(.97,.99,.97),smoothstep(.955,.99,line)*smoothstep(.45,.65,vnoise(H*1.1-wave*.06+5.))*.6); }
#endif
            `;
// Light in a room: how much of the day reaches here from each opening, and how near the fire is.
const INSIDE = /* glsl */`
#ifdef INDOOR
 { float day=0.; for(int i=0;i<4;i++){ vec3 r=rays[i].xyz-vP; float q=dot(r,r); day+=rays[i].w*(.45+.55*dot(n,r)/sqrt(q+.01))/(1.+q*.16); } vec3 r=warm.xyz-vP; float q=dot(r,r); cosy=warm.w*(.5+.5*dot(n,r)/sqrt(q+.01))/(1.+q*.55); lit=max(lit,clamp(.20+.62*smoothstep(.05,1.15,day)+.42*cosy,0.,.94)); }
#endif
`;
// ---------- animals on legs: hips swing, knees lift, heads nod and graze, tails wag ----------
const BEAST = /* glsl */`
#ifdef BEAST
uniform vec4 gait; uniform vec3 nod,neck; in vec3 limb,folded; // gait: stride, reach, lift, hop. nod: turn, pitch, tail. neck: height, forward, breath. folded: which leg, its hip height and forward
vec2 bend(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,c*v.y-s*v.x); }
float legs(vec3 p){ return folded.x<=0.?0.:smoothstep(0.,.45,(folded.y-p.y)/max(folded.y,.01)); }
vec3 beast(vec3 p){ float g=legs(p), a=gait.x+folded.x*6.2832, low=clamp((folded.y-p.y)/max(folded.y,.01),0.,1.);
  if(g>0.){ vec2 q=bend(p.yz-folded.yz,sin(a)*gait.y*g); p.yz=q+folded.yz; p.y+=max(0.,cos(a))*gait.z*low*low; }
  float chest=1.-g; p.x*=1.+neck.z*.02*chest; p.yz=bend(p.yz-neck.xy,nod.y*limb.x)+neck.xy; p.xz=bend(p.xz-vec2(0.,neck.y),nod.x*limb.x)+vec2(0.,neck.y); p.x+=limb.y*limb.y*nod.z*.12;
  p.y+=gait.w; return (modelMatrix*vec4(p,1.)).xyz; }
#endif
`;
export const alive = (m) => { if (!m.defines.BEAST) return m; m.vertexShader = m.vertexShader.replace('vec3 live(vec3 p){', () => BEAST + 'vec3 live(vec3 p){').replace('#ifdef PET\n  float chest', () => '#ifdef BEAST\n  p=beast(p);\n#endif\n#ifdef PET\n  float chest').replace('defined(KOI)\n  n=', 'defined(KOI) || defined(BEAST)\n  n=').replace('#ifdef PET\n  n.xz', '#ifdef BEAST\n  n.yz=bend(n.yz,sin(gait.x+folded.x*6.2832)*gait.y*legs(position)+nod.y*limb.x); n.xz=bend(n.xz,nod.x*limb.x);\n#endif\n#ifdef PET\n  n.xz'); m.fragmentShader = m.fragmentShader.replaceAll('defined(KOI)', 'defined(KOI) || defined(BEAST)'); return m; };
const swap = (s, a, b) => { const r = s.replace(a, () => b); if (r === s) throw new Error('shader text not found: ' + a); return r; };
const paintOn = (s) => swap(s, /uniform sampler2D sim,seen;[\s\S]*?return mix\(own,mine,vis\*mix\(1\.,rim,enter\)\);\s*\}/, STRENGTH);
// Ways opened in something already painted; a place can have several, each at its own moment. gate: where, and how far round it changes. fronts: how far the new shape has come,
// how far the old paint has lifted, how far the new paint has run; and whether this is the wall as it was (-1), as it will be (1), either once it has changed (0), the way behind it, which arrives with it (2), or the land between, whose stone gateway does too (3).
export const GATES = 12; const none = () => Array.from({ length: GATES }, () => new THREE.Vector4(0, 0, 0, 0)); export const newGate = () => ({ gate: { value: none() }, fronts: { value: none() } }); const SHUT = newGate();
const REACHES = /* glsl */`uniform vec4 gate[${GATES}]; out float vG; float toGate(vec3 p){ float d=999.; for(int i=0;i<${GATES};i++){ if(gate[i].w<=0.) break; d=min(d,length(p.xz-gate[i].xz)); } return d; }`; // no triangle is wider than the margin this is compared with
const GATE = /* glsl */`in float vG; uniform vec4 gate[${GATES}],fronts[${GATES}]; float gateAt(vec3 p,vec3 at){ vec3 q=p-at; return length(q*vec3(1.,.8,1.))+.26*sin(p.x*3.1+p.y*2.3+p.z)+.20*sin(p.z*3.7-p.y*4.1+1.)+.10*sin(p.x*9.+p.z*8.+p.y*7.); }
  float ripple(vec3 p,vec3 at){ vec2 q=p.xz-at.xz; float d=length(q); return d+.05*sin(atan(q.y,q.x)*5.+d*7.)*smoothstep(0.,.4,d); }
#ifdef LID
  uniform vec4 lid[3]; // water that has opened over a page: where, and how far
#endif
  void cutGate(vec3 p){ float most=-99., side=0.;
#ifdef LID
    for(int i=0;i<3;i++) if(lid[i].w>0.&&abs(p.y-lid[i].y)<.12&&ripple(p,lid[i].xyz)<lid[i].w) discard;
#endif
    for(int i=0;i<${GATES};i++){ vec4 G=gate[i], f=fronts[i]; if(G.w<=0.||abs(f.w)<.5) break; /* those still changing come first */ if(f.w<-1.5){ /* what floats on water with a page comes with the ripple */ if(p.y>G.y-.02&&p.y<G.y+.3&&ripple(p,G.xyz)>f.x) discard; continue; } float g=gateAt(p,G.xyz); if(f.w>2.5){ if(g>f.x&&g<3.9&&p.y>G.y-.75) discard; } else if(f.w>1.5){ if(g>f.x&&g<G.w) discard; } else { side=f.w; most=max(most,f.x-g); } } if(side>.5&&most<0.||side<-.5&&most>=0.) discard; }
  float gatePaint(vec3 p){ if(vG>26.) return 1.; float a=1.; for(int i=0;i<${GATES};i++){ vec4 G=gate[i], f=fronts[i]; if(G.w<=0.) break; vec3 q=abs(p-G.xyz); if(max(q.x,q.z)>6.) continue; float g=gateAt(p,G.xyz), up=smoothstep(f.y,f.y-.7,g), run=smoothstep(f.z,f.z-.9,g), rim=smoothstep(f.z-1.3,f.z-.75,g)*run; a*=mix(1.,run*(1.+.35*rim),up); } return a; }
`;
const target = (n) => new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, /* only its depth is ever read */ depthTexture: new THREE.DepthTexture(n, n, THREE.FloatType) });

export class WorldColor extends ColorPass {
  constructor(sun, maps, { shadow = 3072, far = 2048 } = {}) {
    super({ parts: [] }, sun, undefined, { haze: [0.74, 0.84, 0.92, 0.0036] }); this.maps = { value: maps }; this.wind = { value: 0 }; this.clock = { value: 0 }; this.breeze = { value: 1 }; this.far = target(far); this.dir = new THREE.Vector3(...sun).normalize();
    this.shadow.dispose(); this.shadow = target(shadow); this.shared.shadow.value = this.shadow.depthTexture; Object.assign(this.shared, { shadowFar: { value: this.far.depthTexture }, sunFar: { value: new THREE.Matrix4() }, wind: this.wind, breeze: this.breeze, clock: this.clock }); Object.assign(this.view, { leaf: { value: 0 } });
    this.none = { mark: { value: null }, markVP: { value: new THREE.Matrix4() }, markZ: { value: new THREE.Vector4() }, hasMark: { value: 0 }, bare: { value: 0 } }; const m = this.sky.material; Object.assign(m.uniforms, this.none, { leaf: this.view.leaf }); m.fragmentShader = paintOn(m.fragmentShader);
    this.sunFarCam = new THREE.OrthographicCamera(-150, 150, 150, -150, 1, 500); Object.assign(this.sun, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 260 }); this.sun.updateProjectionMatrix(); this.at = [1e9, 0]; this.age = 0;
  }
  material(...a) { const m = super.material(...a); Object.assign(m.uniforms, this.none, { shadowFar: this.shared.shadowFar, sunFar: this.shared.sunFar }); m.fragmentShader = swap(paintOn(m.fragmentShader), /float lightAt\(vec3 p,vec3 n\)\{[\s\S]*?return l\/9\.; \}/, LIGHT); m.fragmentShader = swap(swap(swap(m.fragmentShader, 'uniform float wave,under;', 'uniform float wave,under;\n#ifdef BASIN\n uniform vec3 surf_;\n#endif\n#ifdef INDOOR\n uniform vec4 rays[4],warm; uniform vec3 coat; float cosy=0.;\n#endif\n'), 'if(under>.5){', INSIDE + '\n#ifdef BASIN\n if(vP.y<surf_.y) lit=max(lit,.62*smoothstep(-.3,.7,d));\n#endif\n if(under>.5){'), 'o=vec4(clamp(c,0.,1.),strength(', THROUGH + 'o=vec4(clamp(c,0.,1.),strength('); return alive(m); }
  // A room has its own light: day from the door and the windows, warmth from the fire or the lamp.
  indoors(m, { rays, warm, coat = { value: new THREE.Vector3(1, 1, 1) }, leaf = this.view.leaf }) { m.defines = { ...m.defines, INDOOR: 1 }; Object.assign(m.uniforms, { rays, warm, coat, leaf }); if (m.fragmentShader.includes('flat in float vL')) m.fragmentShader = swap(m.fragmentShader, 'vec3 c=texture(maps,vec3(uv,vL)).rgb;', `vec3 c=texture(maps,vec3(uv,vL)).rgb; if(abs(vL-${layer.wall}.)<.5) c=min(c*coat,vec3(.985));`); m.fragmentShader = swap(m.fragmentShader, 'c+=vec3(.045,.012,-.01)*edge;', 'c+=vec3(.045,.012,-.01)*edge; c*=mix(vec3(1.),vec3(1.16,1.02,.80),cosy);'); return m; }
  // What lies in a basin is painted as you see it through its water.
  sunk(m, { surf, leaf }) { m.defines = { ...m.defines, BASIN: 1 }; m.uniforms.surf_ = surf; if (leaf) m.uniforms.leaf = leaf; return m; }
  dark(birth) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, colorWrite: false, uniforms: { wind: this.wind, breeze: this.breeze, clock: this.clock, birth }, vertexShader: `${VERT} void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(stand(position),1.); }`, fragmentShader: 'precision highp float; out vec4 o; void main(){ o=vec4(1); }' }); }
  solid(mark = this.none, birth = { value: 0 }, water = false, two = false, gate = SHUT) { // the paint for walls, ground, trees: everything that stands still
    const m = this.material(null, -1, water ? { defines: { WATER: 1 } } : {}, true); Object.assign(m.uniforms, mark, gate, { maps: this.maps, birth, wind: this.wind, breeze: this.breeze, clock: this.clock }); m.side = two ? THREE.DoubleSide : THREE.FrontSide; if (gate.lid) m.defines = { ...m.defines, LID: 1 };
    m.vertexShader = `${VERT} ${REACHES} out vec3 vN,vP,vR; out vec2 vT; out float vA,vF; flat out float vL; void main(){ vF=fresh(); vN=face(normal); vT=uv; vR=position; vP=stand(position); vG=toGate(vP); vA=shade; vL=kind.x; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
    m.fragmentShader = swap(swap(swap(m.fragmentShader, 'uniform sampler2D map,shadow;', 'uniform sampler2D shadow; uniform mediump sampler2DArray maps; flat in float vL; in float vF; ' + GATE), /vec3 c=texture\(map,uv\)\.rgb;.*/, 'vec3 c=texture(maps,vec3(uv,vL)).rgb;'), 'trimPage(vP);', 'cutGate(vP);'); m.fragmentShader = swap(m.fragmentShader, 'vec3 sh=c*mix(shade,', `vec3 sh=c*mix(abs(vL-${layer.plaster_pink}.)<.5?vec3(.80,.58,.65):shade,`); /* pink stays pink in the shade; the usual plum would turn it purple */ m.fragmentShader = swap(m.fragmentShader, 'dot(HERE.xyz,vec3(1.7,0.,2.3)))/1.8);', 'dot(HERE.xyz,vec3(1.7,0.,2.3)))/1.8); float nb=fbm(s*2.6+3.)*.75; o.a*=smoothstep(nb,nb+.25,vF)*gatePaint(vP);'); return m;
  }
  // The sun follows you, one texel at a time, so shadows never swim. The wide map is only redrawn when you have gone some way.
  follow(r, x, y, z, fresh = false) {
    const place = (cam, half, n) => { const c = new THREE.Vector3(x, y, z), f = this.dir, u = new THREE.Vector3(0, 1, 0).cross(f).normalize(), v = f.clone().cross(u), t = (2 * half) / n, a = Math.round(c.dot(u) / t) * t, b = Math.round(c.dot(v) / t) * t, d = c.dot(f); cam.position.copy(u.multiplyScalar(a)).add(v.multiplyScalar(b)).addScaledVector(f, d - cam.far * 0.5); cam.up.set(0, 1, 0); cam.lookAt(cam.position.clone().add(f)); cam.updateMatrixWorld(); return new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }, draw = (t, cam) => { r.setRenderTarget(t); r.clear(); r.render(this.depthScene, cam); r.setRenderTarget(null); };
    if (fresh || Math.hypot(this.at[0] - x, this.at[1] - z) > 30) { this.at = [x, z]; this.shared.sunFar.value.copy(place(this.sunFarCam, 150, this.far.width)); draw(this.far, this.sunFarCam); }
    if (fresh || ++this.age % 2 === 0) { this.shared.sunVP.value.copy(place(this.sun, 42, this.shadow.width)); draw(this.shadow, this.sun); }
  }
}
export class WorldInk extends InkPass {
  constructor(s, color) { super({ parts: [] }, s); this.c = color; const m = this.quad.material; m.fragmentShader = swap(m.fragmentShader, 'o=vec4(ink*(.86', 'if(ci.y==201.) ink=max(sil,textureLod(B,vUv,0.).z); o=vec4(ink*(.86'); }
  material(...a) { return alive(super.material(...a)); }
  solid(birth = { value: 0 }, two = false, gate = SHUT) {
    const m = super.material(null, 1, {}, true); Object.assign(m.uniforms, gate, { maps: this.c.maps, wind: this.c.wind, breeze: this.c.breeze, clock: this.c.clock, birth }); m.side = two ? THREE.DoubleSide : THREE.FrontSide; if (gate.lid) m.defines = { ...m.defines, LID: 1 };
    m.vertexShader = `${VERT} ${REACHES} out vec3 vN,vW; out vec2 vT; out float vZ; flat out float vP,vL,vQ; void main(){ vN=face(normal); vT=uv; vP=mine(); vL=kind.x; vQ=kind.y; vW=stand(position); vG=toGate(vW); vec4 v=viewMatrix*vec4(vW,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }`;
    m.fragmentShader = swap(swap(swap(m.fragmentShader, 'uniform sampler2D map; uniform float part;', 'uniform mediump sampler2DArray maps; flat in float vL,vQ; ' + GATE), 'trimPage(vW);', 'cutGate(vW);'), 'b=vec4(vP,part,1.-texture(map,vT).a,1.);', 'b=vec4(vP,vQ,1.-texture(maps,vec3(vT,vL)).a,1.);'); return m;
  }
}
// Your brushwork on a place, kept small: how much paint, and how far away it lay.
const keeper = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { sim: { value: null }, seen: { value: null } }, vertexShader: fullscreen, fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D sim,seen; void main(){ vec4 w=texture(sim,vUv); o=vec4(w.g+w.b,0.,0.,texture(seen,vUv).w); }' }));
export function keepMark(r, mark, view, w, h) { const t = new THREE.WebGLRenderTarget(Math.round(w / 2.25), Math.round(h / 2.25), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.LinearFilter }); keeper.material.uniforms.sim.value = view.sim.value; keeper.material.uniforms.seen.value = view.seen.value; r.setRenderTarget(t); keeper.render(r); r.setRenderTarget(null); mark.mark.value = t.texture; mark.markVP.value.copy(view.pageVP.value); mark.markZ.value.copy(view.pageZ.value); mark.hasMark.value = 1; return t; }
export const newMark = () => ({ mark: { value: null }, markVP: { value: new THREE.Matrix4() }, markZ: { value: new THREE.Vector4() }, hasMark: { value: 0 }, bare: { value: 0 } });
