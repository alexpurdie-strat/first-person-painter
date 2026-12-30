import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noise, fullscreen } from './glsl.js';
import { trim } from './color.js';

const srgb = (h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const mat = (uniforms, f) => new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fullscreen, uniforms, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; ${noise}\n${f}` }));

// Lays paint and ink on paper. Pigment filters light through to the paper, so thin washes glow. Colors are plain sRGB.
export class Page {
  // openings: pages that hang in archways, as in the first game. They need seven more pictures at once, and some phones only allow 13 in all, so a game without them leaves them out.
  constructor(s, { openings = true } = {}) {
    this.s = s;
    this.sheet = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });      // paper relief, light, drift, page edge
    this.drift = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });      // where paint wanders and pools
    this.bakeSheet = mat({ page: { value: new THREE.Vector2() }, margin: { value: 0 } }, `uniform vec2 page; uniform float margin;
      void main(){ vec2 p=vUv*page,e=min(p,page-p); float h=paperHeight(p), lit=(h-paperHeight(p+vec2(-1.3,1.3)))*3.2, edge=min(e.x,e.y)+(fbm(p/46.)-.5)*margin*1.1; o=vec4(h,lit*.25+.5,fbm(p/190.),smoothstep(margin*.8,margin*1.15,edge)); }`);
    this.bakeDrift = mat({ page: { value: new THREE.Vector2() } }, `uniform vec2 page;
      void main(){ vec2 p=vUv*page; o=vec4(fbm(p/16.),fbm(p/16.+50.),fbm(p/75.+20.),vnoise(p/38.+5.)*.6+vnoise(p/15.+15.)*.4); }`);
    this.quad = mat({ glowMap: { value: null }, glow: { value: 0 }, glowColor: { value: srgb(s.nudge.color) }, surf: { value: null }, ink: { value: null }, color: { value: null }, sim: { value: null }, sheet: { value: this.sheet.texture }, drift: { value: this.drift.texture }, page: { value: new THREE.Vector2() },
      paper: { value: srgb(s.paper.color) }, inkColor: { value: srgb(s.ink.color) }, grain: { value: 0 }, gran: { value: 0 }, enter: { value: 0 }, portal: { value: null }, portalB: { value: null }, fL: { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) }, picB: { value: null }, turn: { value: new THREE.Vector4() }, toScreen: { value: new THREE.Matrix4() }, onB: { value: 0 }, airy: { value: -1 }, fI: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, fW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, fS: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, pic0: { value: null }, pic1: { value: null }, pic2: { value: null }, pic3: { value: null }, frames: { value: 0 }, ratio: { value: 1 }, inv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, world: { value: 0 }, veil: { value: 0 } }, `
      uniform sampler2D glowMap; uniform float glow; uniform vec3 glowColor; uniform sampler2D surf,ink,color,sim,sheet,drift; uniform vec2 page; uniform vec3 paper,inkColor; uniform float grain,gran,enter,world,veil;
      #ifdef OPENINGS
      uniform float ratio,onB,airy; uniform int frames; uniform sampler2D portal,portalB,pic0,pic1,pic2,pic3,picB; uniform mat4 inv,toScreen; uniform vec3 eye;
      uniform mat4 fI[4]; uniform vec4 fW[4],fS[4]; uniform vec2 fL[4]; // each opening: its axes; half width, bottom, height, 1 if arched; where its paper hangs, half the page's height there, eye level, how far drawn in
      uniform vec4 turn; // which opening is active, how far its page has turned, and whether each of the two pages is a live view
      vec3 look(int which, vec2 m, vec4 g, vec4 S, vec2 z, float live){ // one page, at a point on the paper measured from eye level
        if(live>.5){ vec4 q=toScreen*vec4(m.x,m.y+S.z,S.x,1.); vec2 u=q.xy/q.w*.5+.5; return which==4?texture(portalB,u).rgb:texture(portal,u).rgb; }
        vec2 u=m/z+.5, e=min(u,1.-u); if(min(e.x,e.y)<0.) return paper; return which==0?textureGrad(pic0,u,g.xy,g.zw).rgb:which==1?textureGrad(pic1,u,g.xy,g.zw).rgb:which==2?textureGrad(pic2,u,g.xy,g.zw).rgb:which==3?textureGrad(pic3,u,g.xy,g.zw).rgb:textureGrad(picB,u,g.xy,g.zw).rgb; }
      #endif
      void main(){
        vec4 s=texture(sheet,vUv), d=texture(drift,vUv);
        if(world>.5){ // the sheet's own grain gives way to paper that lies on the surfaces, and its border slides out past the window
          float g=smoothstep(0.,.3,enter); vec4 q=texture(surf,vUv); s.a=max(texture(sheet,.5+(vUv-.5)*(1.-.3*smoothstep(0.,.55,enter))).a,smoothstep(.5,.6,enter));
          s.rgb=mix(s.rgb,q.rgb,g); d=mix(d,q.wzzw,g); }
        float h=s.r, lit=(s.g-.5)*4.; vec2 px=1./page;
        vec3 c=paper*(1.+grain*lit+grain*.35*(s.b-.5));
        vec2 j=(d.xy-.5); vec4 w=texture(sim,vUv+j*px*13.);                  // ragged wash edges
        if(world>.5) w=vec4(w.r*(1.-enter),texture(color,vUv+j*px*13.*(1.-.6*enter)).a*1.8,0.,0.);
        float a=w.g+w.b; a*=smoothstep(.05,.24,a);
        if(a>.002){
          a*=1.+gran*((d.z-.5)*1.1*(1.-.8*enter)+(.5-h)*.62+(d.w-.5)*.30);                 // pools, and pigment settling in the paper's hollows
          a*=1.+.20*w.r;                                                     // wet paint is a little deeper
          vec3 k=texture(color,vUv+(vec2(d.w,d.z)-.5)*px*9.*s.a*(1.-.6*enter)).rgb;        // color sits slightly loose from the lines
          vec3 t=clamp(k/paper,.02,1.);
          c*=mix(vec3(1.),pow(t,vec3(max(a,0.))),s.a); if(world<.5) c+=vec3(.95,.98,1.)*smoothstep(.45,.95,w.r)*smoothstep(.10,.34,lit*.5+(d.w-.5)*.55)*.13*s.a; // and catches the light until it dries
        }
        #ifdef OPENINGS
        if(frames>0){ // paper hanging in an opening, found where each line of sight meets it, so it stays as sharp as the screen
          vec4 f=inv*vec4(vUv*2.-1.,1.,1.); vec3 r=normalize(f.xyz/f.w-eye); vec4 k=texture(color,vUv); vec4 i0=texture(ink,vUv); float plain=smoothstep(.93,.99,min(k.r,k.g)), bare=(1.-smoothstep(0.,.04,k.a))*max(plain,1.-i0.b); int n=clamp(int((plain>.5?1.-k.b:1.-i0.a)*4.+.5),0,frames-1); vec3 haze=clamp(k.rgb/vec3(1.,1.,1.-.25*float(n)),0.,1.); // lamplight drifting in front tints the view
          if(airy>-.5&&bare<1.){ float m=1.; for(int i=0;i<8;i++){ float t=float(i)*.7854; m=min(m,texture(ink,vUv+2.3*vec2(cos(t),sin(t))*px).b); } if(m<.6){ bare=1.; n=int(airy+.5); haze=vec3(1.); } } // no white rim around an opening that stands in the open
          mat4 F=fI[n]; vec4 S=fS[n], w=fW[n]; vec3 e=(F*vec4(eye,1.)).xyz, d=mat3(F)*r; vec2 q=e.xy+d.xy*((S.x-e.z)/d.z), m=q-vec2(0.,S.z), z=vec2(2.*S.y*ratio,2.*S.y); vec4 g=vec4(dFdx(m)/z,dFdy(m)/z);
          if(bare>0.){ bool me=n==int(turn.x+.5); vec3 p=paper*(1.+grain*lit), a; float t=me?turn.y:0.;
            if(t<=0.&&fL[n].x>.5){ vec2 u=vUv; float T=fL[n].y;
              if(T>0.){ vec2 k1=vec2(vnoise(q*2.6+vec2(T*.35,T*.2)),vnoise(q*2.6+vec2(40.-T*.25,T*.3)))-.5, k2=vec2(vnoise(q*8.-T*.6),vnoise(q*8.+70.+T*.5))-.5; u+=(k1*.020+k2*.005)*min(1.,2.5/length(e)); // water: what lies below wavers, and the sky slides over it
                a=(fL[n].x>1.5?texture(portalB,u):texture(portal,u)).rgb; float sky=smoothstep(.12,.30,k1.x+k2.y*.5)*.26+.03+.60*pow(1.-abs(normalize(d).z),2.6); a=mix(a*vec3(.90,.99,1.),vec3(.74,.88,.94),clamp(sky,0.,.8)); }
              else a=(fL[n].x>1.5?texture(portalB,u):texture(portal,u)).rgb; }
            else if(t<=0.) a=mix(p,look(n,m,g,S,z,0.),S.w);
            else { // a leaf of the book rolls over towards the spine on the left, lower corner first
              vec2 h=vec2(w.x,w.z*.5), o=q-vec2(0.,w.y+h.y), dir=normalize(vec2(1.,-.42*(1.-t))); float R=.16*w.x+.10, far=dot(vec2(h.x,h.y),abs(dir)), L=mix(far+.02,-far-3.3*R,t), x=dot(o,dir)-L; float side=0.,shade=1.; vec2 at=o; bool under=true;
              if(x<R){ float th=x>0.?asin(clamp(x/R,0.,1.)):0.; vec2 b=o+dir*((3.1416-th)*R-(x>0.?x:2.*x)); if(all(lessThan(abs(b),h))){ at=b; side=1.; under=false; shade=x>0.?.62+.38*sqrt(max(0.,1.-x/R)):.99-.16*exp(x*6.); }
                else { vec2 c0=x>0.?o+dir*(th*R-x):o; if(all(lessThan(abs(c0),h))){ at=c0; under=false; shade=x>0.?1.-.38*pow(x/R,2.):1.-.16*exp(x*9.); } } }
              vec2 mm=at+vec2(0.,w.y+h.y-S.z); if(under){ a=mix(p,look(4,m,g,S,z,turn.w),onB); shade=1.-.55*exp(-max(0.,x-R*.6)*4.)*step(-far-1.,L); } else a=mix(p,look(n,mm,g,S,z,turn.z),S.w);
              if(side>.5) a=mix(p,a,.13)*vec3(.965,.935,.885); if(!under){ vec2 rim=h-abs(at); float l=1.-smoothstep(.004,.013,min(rim.x,rim.y)); a=mix(a,inkColor,.75*l); } a*=mix(vec3(.70,.66,.78),vec3(1.),shade); }
            c=mix(c,a*haze,bare); }
        }
        #endif
        if(glow>0.){ vec3 m=smoothstep(.14,.86,texture(glowMap,vUv+j*px*8.).rgb), e=4.*m*(1.-m); float g=max(e.r,max(e.g,e.b)); g=(.55*g+.45*g*g*g)*(.8+.4*d.w)*(1.-.6*smoothstep(.05,.3,a)); // brightest along the section's edge
          c=mix(c,glowColor*(1.+grain*lit),clamp(g*glow,0.,1.)*s.a); }
        float n=texture(ink,vUv).r*s.a; n*=1.-.22*smoothstep(.52,.80,h);
        c=mix(c,inkColor,n); o=vec4(mix(c,paper*(1.+grain*lit),veil),1.);
      }`); if (openings) this.quad.material.defines = { OPENINGS: 1 };
  }
  resize(r, ink, color, surf, w, h, scale) {
    this.quad.material.uniforms.surf.value = surf;
    this.sheet.setSize(Math.round(w * scale), Math.round(h * scale)); this.drift.setSize(Math.round(w / 2), Math.round(h / 2));
    for (const q of [this.quad, this.bakeSheet, this.bakeDrift]) q.material.uniforms.page.value.set(w, h);
    this.bakeSheet.material.uniforms.margin.value = this.s.paper.margin;
    r.setRenderTarget(this.sheet); this.bakeSheet.render(r); r.setRenderTarget(this.drift); this.bakeDrift.render(r); r.setRenderTarget(null);
    this.quad.material.uniforms.ink.value = ink; this.quad.material.uniforms.color.value = color;
  }
  // Shows a page over the scene: spreading out of its opening like a wash, or simply fading. "reach" is in metres on the paper.
  overlay(r, picture, alpha, reach, perMetre, f) {
    this.over ??= mat({ T: { value: null }, page: { value: new THREE.Vector2() }, k: { value: new THREE.Vector3() }, w: { value: new THREE.Vector4(1, 0, 1, 0) } }, `uniform sampler2D T; uniform vec2 page; uniform vec3 k; uniform vec4 w;
      void main(){ vec2 p=vUv*page, q=(p-.5*page)/k.z; float y=q.y-(w.y+w.z-w.x), d=w.w>.5&&y>0.?length(vec2(q.x,y))-w.x:max(abs(q.x)-w.x,max(w.y-q.y,w.w>.5?-9.:q.y-w.y-w.z)); float n=(fbm(p/70.)-.5)*.7+(vnoise(p/14.)-.5)*.10; float m=smoothstep(-.035,.035,k.y-d+n*smoothstep(0.,.5,k.y)); o=vec4(texture(T,vUv).rgb,k.x*m); }`);
    const m = this.over.material; m.transparent = true; m.uniforms.T.value = picture; if (f) m.uniforms.w.value.set(f.w / 2, f.y0 - f.eye, f.h, f.round); m.uniforms.page.value.copy(this.quad.material.uniforms.page.value); m.uniforms.k.value.set(alpha, reach, perMetre); r.setRenderTarget(null); this.over.render(r);
  }
  render(r, sim, world = false, enter = 0, veil = 0, nudge = null, { frames = null, to = null, from = null, box = null } = {}) { // from: other drawing surfaces than the usual ones
    const u = this.quad.material.uniforms; u.world.value = +world; const own = [u.ink.value, u.color.value, u.surf.value]; if (from) { u.ink.value = from.target.texture; u.color.value = from.color.texture; u.surf.value = from.color.textures[1]; } u.frames.value = 0; u.portal.value = u.picB.value = u.pic0.value = u.pic1.value = u.pic2.value = u.pic3.value = null; frames?.(u); if (to) trim(to, box); u.glow.value = nudge?.glow ?? 0; u.glowMap.value = nudge?.a.texture ?? null; u.enter.value = enter; u.veil.value = veil; u.sim.value = sim; u.grain.value = this.s.paper.grain; u.gran.value = this.s.brush.granulation;
    r.setRenderTarget(to); this.quad.render(r); r.setRenderTarget(null); [u.ink.value, u.color.value, u.surf.value] = own;
  }
}
