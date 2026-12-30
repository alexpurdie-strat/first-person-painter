import * as THREE from 'three';
import { noise, fullscreen, LIVE, CLIP, clipped, isGround } from './glsl.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { cut } from './frames.js'; import { newHour, LIT } from './town/hours.js';

// The scene's own colors: painted textures under one warm sun, with violet shadows. No ink here.
// How much paint sits on a spot: your own brushwork where the page could see it, a fresh wash everywhere else.
const PAINTED = /* glsl */`uniform sampler2D sim,seen; uniform mat4 pageVP; uniform vec4 pageZ; uniform vec3 eye; uniform float enter;
  float strength(vec4 p, vec2 s, float seed){
    float b=fbm(s*.55+seed*.01), tide=1.-smoothstep(.0,.022,abs(fbm(s*.42+9.)-.52)), own=.74+(b-.5)*.55+tide*.16;
    if(p.w<.5) own-=tide*.16; // no tide lines in open sky
    vec4 q=pageVP*p; vec2 u=q.xy/q.w*.5+.5; vec2 e=min(u,1.-u);
    if(q.w<=0.||min(e.x,e.y)<=0.) return own;
    float here=p.w>.5?dot(pageZ,p):0., vis=0.; vec2 t=2.2/vec2(textureSize(seen,0));
    for(int i=0;i<4;i++){ float z=texture(seen,u+t*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)).w; vis+=.25*(p.w>.5?(z>0.?1.-smoothstep(.10,.30,abs(z-here)/(1.+here*.05)):0.):step(z,0.)); }
    vec4 w=texture(sim,u); float mine=w.g+w.b, rim=smoothstep(.02,.20,min(e.x,e.y)+(b-.5)*.22);
    mine=mix(mine,own,.5*enter); // your washes and the new ones settle towards each other
    return mix(own,mine,vis*mix(1.,rim,enter));
  }`;
// Paper that belongs to the surfaces. One tile covers 512 page pixels; as you get closer it hands over to a finer copy,
// so the grain stays put on the wall but never swells or vanishes.
const SURFACE = /* glsl */`uniform sampler2D grainTile; uniform float perPage;
  vec4 paperOn(vec2 s, vec2 dx, vec2 dy){
    float area=max(abs(dx.x*dy.y-dx.y*dy.x),1e-12), l=clamp(log2(1./(sqrt(area)*perPage*512.)),-12.,12.), i=floor(l), t=l-i, f=exp2(i);
    vec4 a=textureGrad(grainTile,s*f,dx*f,dy*f), b=textureGrad(grainTile,s*f*2.+.37,dx*f*2.,dy*f*2.);
    return clamp(.5+(mix(a,b,t)-.5)/sqrt(t*t+(1.-t)*(1.-t)),0.,1.); // keep the contrast steady through the handover
  }`;
// Draw only inside a box, given as fractions of the surface.
export const trim = (t, b) => { t.scissorTest = !!b; if (b) { const x = Math.floor(b[0] * t.width), y = Math.floor(b[1] * t.height); t.scissor.set(x, y, Math.ceil(b[2] * t.width) - x, Math.ceil(b[3] * t.height) - y); } else t.scissor.set(0, 0, t.width, t.height); };
const bakeGrain = () => new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: fullscreen, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; ${noise}
  float tn(vec2 u,float n,float k){ vec2 p=u*n,i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); // noise that repeats every n cells
    #define H(a) hash(mod(i+a,n)+k)
    return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1)),f.x),f.y); }
  float height(vec2 u){ u+=2./512.*vec2(tn(u,66.,3.),tn(u,66.,31.)); return .55*tn(u,123.,0.)+.30*tn(u,241.,9.)+.15*tn(u,486.,4.); }
  void main(){ float h=height(vUv), lit=(h-height(vUv+vec2(-1.3,1.3)/512.))*3.2;
    o=vec4(h,lit*.25+.5,(tn(vUv,7.,20.)*.53+tn(vUv,14.,21.)*.27+tn(vUv,28.,22.)*.13+tn(vUv,56.,23.)*.07),tn(vUv,13.,5.)*.6+tn(vUv,34.,15.)*.4); }` }));
const NONE = new THREE.DataTexture(new Uint8Array([200, 215, 225, 255]), 1, 1); NONE.needsUpdate = true;
export class ColorPass {
  constructor(world, sun = [0.62, -0.62, -0.52], share, { haze = [0.74, 0.84, 0.92, 0.0065], fill = [1, 1, 1], shade = [0.66, 0.53, 0.68], under = 0 } = {}) { // haze: color and thickness of the air. fill: light in the shadows
    const SUN = new THREE.Vector3(...sun).normalize(); // which way the light travels
    this.scene = new THREE.Scene(); this.depthScene = new THREE.Scene();
    this.sun = new THREE.OrthographicCamera(-34, 34, 30, -26, 1, 160);
    this.sun.position.copy(SUN).multiplyScalar(-70); this.sun.position.z -= 8; this.sun.lookAt(this.sun.position.clone().add(SUN)); this.sun.updateMatrixWorld();
    this.shadow = share?.shadow ?? new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) });
    const vp = new THREE.Matrix4().multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse);
    this.wave = { value: 0 }; const h = (this.hour = newHour()), lit = (this.lit = { warm_: h.warm, green_: h.green, low: h.low, mid: h.mid, top: h.top, cloud: h.cloud, under_: h.under, dim: h.dim, glow_: h.glow, rain: h.rain, night: h.night, stars: h.stars, lamps: h.lamps }); this.shared = { ...lit, clip: CLIP, haze: { value: new THREE.Vector4(...haze) }, fill: { value: new THREE.Vector3(...fill) }, wave: this.wave, shade: { value: new THREE.Vector3(...shade) }, under: { value: under }, mirror: { value: null }, mirrorVP: { value: new THREE.Matrix4() }, pond: { value: new THREE.Vector2(0, 0) }, shadow: { value: this.shadow.depthTexture }, sunVP: { value: vp }, sun: { value: SUN.clone().negate() } };
    this.mirror = share?.mirror ?? new THREE.WebGLRenderTarget(4, 4); this.shared.mirror.value = this.mirror.texture; this.facing = new THREE.PerspectiveCamera(); this.findWater(world);
    this.view = { sim: { value: null }, seen: { value: null }, pageVP: { value: new THREE.Matrix4() }, pageZ: { value: new THREE.Vector4() }, eye: { value: new THREE.Vector3() }, enter: { value: 0 }, perPage: { value: 1 }, grainTile: { value: null } };
    this.grain = share?.grain ?? new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
    this.view.grainTile.value = this.grain.texture;
    const depth = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
    for (const p of world.parts) {
      const m = this.material(p.map, -1, p.name === 'water' ? { defines: { WATER: 1 } } : {}, isGround(p.name));
      const a = new THREE.Mesh(p.geometry, m), b = new THREE.Mesh(p.geometry, depth); a.frustumCulled = b.frustumCulled = false; this.scene.add(a);
      if (!/hill|mountain|paper/.test(p.name)) this.depthScene.add(b);
    }
    this.sky = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, vertexShader: fullscreen.replace('0.,1.)', '1.,1.)'), uniforms: { ...this.view, ...this.lit, wave: this.wave, sun: this.shared.sun, inv: { value: new THREE.Matrix4() } },
      fragmentShader: `precision highp float; in vec2 vUv; layout(location=0) out vec4 o; layout(location=1) out vec4 surf; uniform mat4 inv; uniform float wave; uniform vec3 sun; ${LIT} ${noise} ${PAINTED} ${SURFACE}
        void main(){ vec4 f=inv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(f.xyz/f.w-eye); float az=atan(d.x,-d.z), el=asin(d.y); vec2 p=vec2(az,el)*1650.+vec2(960.,770.), P=d.xz/max(d.y,.15)*1650.; float high=smoothstep(.55,.85,d.y); surf=mix(paperOn(p,dFdx(p),dFdy(p)),paperOn(P,dFdx(P),dFdy(P)),high);
          vec2 br=vec2(fbm(vec2(az*7.,el*9.)+11.),fbm(vec2(az*5.,el*16.)+3.))-.5; float e=el+br.y*.10; // the washes were laid by hand
          vec3 c=mix(low,mid,smoothstep(.0,.20,e)); c=mix(c,top,smoothstep(.2,1.15,e)); float toSun=dot(d,sun); c=mix(c,glow_.rgb,glow_.w*(.55*smoothstep(.55,1.,toSun)*(1.-smoothstep(.0,.55,el))+.45*smoothstep(.93,1.,toSun+br.x*.02)));
          if(stars>.01){ vec2 q=(d.y>.45?d.xz*1.25/max(d.y,.2)+40.:vec2(az,el*1.15))*22., i=floor(q), f=fract(q)-.5; float r=hash(i+7.); vec2 j=vec2(hash(i+3.),hash(i+19.))-.5; float s=length(f-j*.7), z=.03+.075*fract(r*7.3)*fract(r*7.3); c=mix(c,vec3(1.,.97,.86),step(.60,r)*smoothstep(z,z*.45,s)*stars*smoothstep(.02,.25,el)*(.75+.25*sin(wave*(1.+r*2.)+r*40.))); }
          if(night>.9){ float m=acos(clamp(toSun,-1.,1.)); vec3 a=normalize(cross(sun,vec3(0.,1.,0.))); vec2 u=vec2(dot(d,a),dot(d,cross(a,sun)))/.062; float R=length(u)+(vnoise(u*3.)-.5)*.05; c+=vec3(.20,.24,.26)*exp(-m*7.)*.9; float sea=smoothstep(.45,.62,vnoise(u*1.7+4.)*.7+vnoise(u*4.1)*.3); c=mix(c,mix(vec3(1.,.975,.88),vec3(.86,.86,.88),sea*.8),smoothstep(1.03,.95,R)); }
          if(rain.z>.01){ float m=acos(clamp(dot(d,-normalize(vec3(sun.x,-.12,sun.z))),-1.,1.)), b=(m-.70)/.075; if(b>0.&&b<1.){ vec3 h=clamp(abs(fract(vec3(.78-b*.78)+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.); c=mix(c,mix(vec3(1.),h,.42),rain.z*.42*smoothstep(0.,.14,b)*smoothstep(1.,.86,b)*smoothstep(-.02,.05,el)*(.7+.6*br.x+.3)); } }
          float lift=max(d.y,0.)+.20; vec2 k=d.xz/lift*3.4+vec2(2.3+wave*.0045,8.1), up2=normalize(d.xz+1e-5); float n=fbm(k), cl=smoothstep(.475-rain.x*.16,.62,n)*smoothstep(-.01,.07,d.y), belly=smoothstep(.02,.16,fbm(k+up2*(.12+.30*lift))-n+.05); /* clouds lie in a layer overhead, so they flatten and draw together towards the horizon */ c=mix(c,mix(cloud,under_,clamp(belly*.55+rain.x*.35,0.,1.)),cl*.88); // light from above, a cooler wash along the bottom of each cloud
          o=vec4(c,strength(vec4(d,0.),p/260.,3.)/1.8); }` }));
    this.target = share?.target ?? new THREE.WebGLRenderTarget(4, 4, { samples: 4, count: 2 });
    const far = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sky.material); far.frustumCulled = false; far.renderOrder = 1e4; this.scene.add(far); // last of the solid things, so it is only painted where it shows
  }
  material(map, paper = -1, live = {}, ground = false) { // paper: which opening this sheet hangs in, or -1 for everything painted
      return new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, defines: live.defines ?? {}, side: live.uniforms ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...this.shared, ...this.view, ground: { value: +ground }, map: { value: map }, paper: { value: paper }, ...live.uniforms },
        vertexShader: `in vec4 color; out vec3 vN,vP,vR; out vec2 vT; out float vA; ${LIVE}
          void main(){ vN=turned(normal); vT=uv; vR=position; vP=live(position); vA=color.r;
#ifdef SITTER
          vA=clamp(vA+stand.w*(stand.w<0.?risen*risen*risen*risen:risen),0.,1.);
#endif
          gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
        fragmentShader: `precision highp float;
          in vec3 vN,vP,vR; in vec2 vT;
#ifdef TINT
          in vec3 vTint;
#endif
          in float vA; layout(location=0) out vec4 o; layout(location=1) out vec4 surf; uniform sampler2D map,shadow; uniform mat4 sunVP; uniform vec3 sun; uniform float paper; uniform vec4 haze; uniform vec3 fill,shade; uniform float wave,under; ${LIT}
#ifdef WATER
          uniform sampler2D mirror; uniform mat4 mirrorVP; uniform vec2 pond; // pond: how high the still water lies, and whether it has a reflection
#endif
          ${clipped}
#ifdef SITTER
          uniform float born;
#endif
#ifdef LIFE
          in float vG;
#endif
          ${noise}
          ${PAINTED}
          ${SURFACE}
          float lightAt(vec3 p,vec3 n){ vec4 q=sunVP*vec4(p+n*.06,1.); vec3 s=q.xyz/q.w*.5+.5; if(any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1)))) return 1.;
            float l=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=s.xy*2048.+vec2(x,y)*.9-.5, f=fract(u); ivec2 i=ivec2(floor(u));
              vec4 d=step(s.z-.0006,vec4(texelFetch(shadow,i,0).r,texelFetch(shadow,i+ivec2(1,0),0).r,texelFetch(shadow,i+ivec2(0,1),0).r,texelFetch(shadow,i+ivec2(1,1),0).r));
              l+=mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y); } return l/9.; }
#if defined(BIRD) || defined(HELD) || (defined(SITTER)&&!defined(ROOMED)) || defined(PET) || defined(KOI)
          #define HERE vec4(0.,0.,90.,1.) // moving things carry their own paint, never the page's
#else
          #define HERE vec4(vP,1.)
#endif
          void main(){ trimPage(vP); vec3 n=normalize(vN)*(gl_FrontFacing||vN.y>.99?1.:-1.), q=abs(n), gx=dFdx(vR), gy=dFdy(vR); bool top=q.y>.6, side=q.x>q.z;
#if defined(BIRD) || defined(HELD) || defined(SITTER) || defined(PET) || defined(KOI)
            top=false; // one unbroken wash over rounded bodies
#endif

            vec2 s=top?vR.xz:side?vR.zy:vR.xy; surf=paperOn(s,top?gx.xz:side?gx.zy:gx.xy,top?gy.xz:side?gy.zy:gy.xy);
            if(paper>-.5){ o=vec4(1.,1.,1.-.25*paper,0.); return; }
            vec2 uv=vT; vec3 look=vP-eye; float away=length(look); look/=away;
#ifdef WATER
            bool still=n.y>.5; vec2 P=vP.xz;
            #define RIPPLE(p) (vnoise((p)*vec2(1.3,1.7)+vec2(wave*.16,-wave*.11))*.60+vnoise((p)*vec2(3.7,3.1)+vec2(-wave*.30,wave*.24)+9.)*.28+vnoise((p)*8.3+vec2(wave*.5,wave*.42)+31.)*.12)
            float h0=RIPPLE(P); vec2 slope=vec2(RIPPLE(P+vec2(.05,0.))-h0,RIPPLE(P+vec2(0.,.05))-h0)/.05; uv=vP.xz*.21+slope*.03; float wide=smoothstep(70.,260.,away); if(wide>0.) h0=mix(h0,fbm(P*.10+vec2(wave*.02,0.)),wide);
#endif
            vec3 c=texture(map,uv).rgb; c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); // paint is mixed in display space
#if defined(DYED)
            c=min(c*vTint*1.06,vec3(1.)); // white cloth, dyed
#elif defined(TINT)
            c=vTint*(.90+.20*vnoise(vec2(vR.x*260.+vR.z*110.,vR.y*80.+vR.z*60.)))*(.93+.14*vnoise(vR.xy*38.+vR.z*24.)); // short strokes of fur and feather
#endif
            vec3 raw=c; float d=dot(n,sun), lit=smoothstep(-.05,.42,d)*lightAt(vP,n);
#ifdef HELD
            lit=max(lit,.5+.35*d); // held close, it always catches some light
#endif
            vec3 gloom=shade;
#if defined(SITTER) || defined(LIFE) || defined(PET)
            gloom=mix(shade,vec3(dot(shade,vec3(.36,.52,.12)))*vec3(1.14,1.02,1.08),.62*clamp((shade.b-shade.g-.16)*7.,0.,1.)); // when evening turns the shade violet, faces, fur and clothes keep more of their own color
#endif
            vec3 sh=c*mix(gloom,green_,smoothstep(0.,.10,c.g-c.r))+vec3(.028,.026,.066); // warm colors fall to plum, greens to blue-green
            sh*=fill*mix(vec3(1.13,1.03,.92),vec3(.98,1.03,1.09),n.y*.5+.5); // warm light bounces up from the ground, cool light falls from the sky
            float edge=lit*(1.-lit)*4.; vec3 sunny=c*warm_+vec3(.035,.022,.0)*smoothstep(.55,1.,d)*(1.-night);
            if(under>.5){ float q1=vnoise(vP.xz*2.1+wave*.35), q2=vnoise(vP.xz*2.1+17.-wave*.3), net=pow(1.-abs(q1-q2),9.); lit*=.62+.75*net*max(n.y,.15); } // sunlight through moving water
            c=mix(sh,sunny,lit); c+=vec3(.045,.012,-.01)*edge; // a warm rim where sun meets shade
#ifdef WATER
            if(still){ // pigment pooled in the deep, the banks and the sky laid over it in loose strokes, and a few dashes of bare paper
              float wash=fbm(P*.55+3.)*.65+fbm(P*2.6+slope*.2)*.35; if(wide>0.) wash=mix(wash,fbm(P*.045+7.),wide); vec3 deep=mix(vec3(.075,.27,.40),vec3(.17,.50,.57),smoothstep(.28,.72,wash)); deep*=mix(vec3(.74,.70,.86),vec3(1.),lit*.8+.2)*dim;
              vec3 sky=mix(mid*vec3(1.08,1.04,1.),mix(low,vec3(1.),.22*dim.x),smoothstep(.40,.62,h0)), refl=sky; float up=clamp(-look.y,0.,1.), calm=1./(1.+away*.10);
              if(pond.y>.5&&abs(vP.y-pond.x)<.6){ vec2 fwd=normalize(look.xz+1e-4), sd=vec2(-fwd.y,fwd.x); vec4 m=mirrorVP*vec4(vP.x,pond.x,vP.z,1.); vec2 g=vec2(dot(slope,sd),dot(slope,fwd)), u=m.xy/m.w*.5+.5+g*vec2(.020,.055)*calm+(vnoise(P*vec2(5.,2.2))-.5)*vec2(.006,.012)*calm; refl=mix(texture(mirror,u).rgb,sky,.10); }
              float fres=.20+.72*pow(1.-up,2.6), crest=smoothstep(.47,.56,h0+slope.y*.05); c=mix(deep,refl*mix(vec3(.80,.88,.93),vec3(1.),fres),clamp(fres*(.62+.50*crest),0.,.88));
              float line=1.-abs(vnoise(P*vec2(1.9,3.4)+slope*.10+vec2(wave*.10,wave*.17))*2.-1.), gap=smoothstep(.50,.70,vnoise(P*.8-wave*.05+5.)); c=mix(c,vec3(.95,.98,.96)*mix(dim,vec3(1.),.35),smoothstep(.93,.985,line)*gap*(.35+.55*lit)*(1.-smoothstep(9.,30.,away))); // light on the ripples
              float dark=1.-abs(vnoise(P*vec2(1.6,2.9)+slope*.08-vec2(wave*.08,-wave*.12)+40.)*2.-1.); c*=1.-.26*smoothstep(.93,.985,dark)*(1.-gap)*(1.-smoothstep(9.,30.,away));
              if(vT.x>1500.){ vec3 white=vec3(.95,.98,.96)*mix(dim,vec3(1.),.35); float fade=1.-smoothstep(26.,70.,away);
                if(vT.x<7500.){ // a river (see reach.js): strokes of light carried downstream, and froth where it drags along its banks
                  float run=vT.x>4500.?.20:.80, w=(vA-.64)*50., off=vT.y*(w+.4), side_=w-abs(off); vec2 F=vec2(vT.x-wave*run,off); float st=1.-abs(vnoise(F*vec2(.40,2.4)+slope*.05)*2.-1.), br=smoothstep(.46,.70,vnoise(F*vec2(.50,1.2)+11.));
                  c=mix(c,white,smoothstep(.91,.98,st)*br*(.40+.40*lit)*fade); float st2=1.-abs(vnoise(F*vec2(.33,1.9)+40.)*2.-1.); c*=1.-.22*smoothstep(.90,.98,st2)*(1.-br)*fade; float q=vnoise(vec2(F.x*1.5,off*3.))*.62+vnoise(vec2(vT.x*3.1-wave*run*1.7,off*5.))*.38; c=mix(c,white,smoothstep(.02,-.09,side_-.05-q*(run>.5?.62:.26))*fade*(run>.5?.80:.55)); }
                else { // the sea: rows of low waves that roll in, turn white near the shore and run out on the sand
                  float d=vT.y, bend=vnoise(vec2(vT.x*.07,3.))*2.2+vnoise(vec2(vT.x*.33,d*.12))*.45, ph=d*.27+wave*.26+bend, f=fract(ph), id=floor(ph), torn=vnoise(vec2(vT.x*.62+id*9.,d*1.3))*.6+vnoise(vec2(vT.x*1.9-id*5.,d*2.7))*.4, in_=1.-smoothstep(4.,13.,d);
                  c*=1.-.16*smoothstep(.55,1.,f)*in_*fade; c=mix(c,white,smoothstep(0.,.04,f)*(1.-smoothstep(.05,.10+.24*torn,f))*smoothstep(.30,.52,torn+.22*in_)*in_*fade*.9); c=mix(c,white,smoothstep(.55,-.1,d-torn*.5-.35*sin(wave*.55+bend*3.))*.75*fade); } } }
            else c=mix(vec3(.36,.66,.82),vec3(.90,.97,.98),smoothstep(.40,.62,vnoise(vec2((vP.x+vP.z)*26.,vP.y*3.+wave*4.5))))*(.72+.30*lit)*dim; // falling water
            if(vA>1.05){ float f=vA-1.; // a great fall: broad ribbons that open into white, and froth where it lands
              if(!still){ float u=vP.x+vP.z, r=vnoise(vec2(u*2.2,vP.y*.35+wave*1.1))*.55+vnoise(vec2(u*6.5,vP.y*.8+wave*2.3))*.45; c=mix(vec3(.30,.62,.80),vec3(.95,.99,.98),smoothstep(.62-.42*f,.72-.36*f,r+f*.12))*mix(vec3(.80,.86,.96),vec3(1.),lit)*dim; }
              else c=mix(vec3(.80,.92,.96),vec3(.98,1.,.99),smoothstep(.35,.6,vnoise(P*4.+wave*.8)))*mix(vec3(.82,.88,.97),vec3(1.),lit)*dim; }
#endif
            c*=mix(vec3(.50,.44,.62),vec3(1),smoothstep(.0,.62,vA));
#ifndef INDOOR
            if(night>.01){ float g=0.; for(int i=0;i<LAMPS;i++){ vec4 L=lamps[i]; if(L.w<=0.) break; vec3 r=L.xyz-vP; float q=dot(r,r); g+=L.w*(.35+.65*max(0.,dot(n,r)/sqrt(q+.01)))/(1.+q*.20); } c+=raw*vec3(1.05,.70,.34)*min(g,1.1)*night; } // lamplight lies warm on whatever is near
#endif
            float air=(1.-exp(-max(0.,away-(under>.5?.9:6.))*haze.w))*mix(1.,.55,smoothstep(0.,14.,vP.y)*step(under,.5)); c=mix(c,haze.rgb,clamp(air,0.,.82)*max(enter,under)); // the page keeps its clear colors; distance softens once you are there
            o=vec4(clamp(c,0.,1.),strength(HERE,s*1.15,dot(HERE.xyz,vec3(1.7,0.,2.3)))/1.8);
#ifdef LIFE
            float nb=fbm(s*2.6+3.)*.75; o.a*=smoothstep(nb,nb+.25,vG); // paint blooms in after the ink
#endif
#ifdef SITTER
            float nb=fbm(s*5.+3.)*.75; o.a*=smoothstep(nb,nb+.25,born); // drawn first, then colored
#endif
          }`,
      });
  }
  // Tell the world where the page camera stood, so your brushwork lands on the walls it was painted over.
  setPage(camera, seen) { const v = this.view; v.pageVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const e = camera.matrixWorldInverse.elements; v.pageZ.value.set(-e[2], -e[6], -e[10], -e[14]); v.seen.value = seen; }
  bake(r) { const g = bakeGrain(); r.setRenderTarget(this.grain); g.render(r); r.setRenderTarget(null); g.material.dispose(); g.dispose(); }
  // The largest level sheet of water in a place is the one that mirrors.
  findWater(world) { const g = world.parts.find((p) => p.name === 'water')?.geometry; this.level = null; if (!g) return; const p = g.attributes.position, ix = g.index.array, A = new THREE.Vector3(), B = A.clone(), C = A.clone(), flat = []; let all = 0; for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); C.fromBufferAttribute(p, ix[i + 2]); const n = B.clone().sub(A).cross(C.clone().sub(A)), a = n.length() / 2; if (n.y < 0.9 * n.length()) continue; flat.push([(A.y + B.y + C.y) / 3, a]); all += a; } if (all < 20) return; flat.sort((a, b) => a[0] - b[0]); let sum = 0; for (const [y, a] of flat) { sum += a; if (sum >= all / 2) { this.level = y; break; } }
    this.sheet = new THREE.Box3(); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - this.level) < 0.6) this.sheet.expandByPoint(A.fromBufferAttribute(p, i)); }
  reflect(r, cam, tall) { // the same view, seen from under the surface
    const s = this.shared, L = this.level, q = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld); s.pond.value.set(L ?? 0, 0); if (L === null || q.y < L + 0.05) return; const see = new THREE.PerspectiveCamera(cam.fov, cam.aspect, cam.near, 60); if (!new THREE.Frustum().setFromProjectionMatrix(see.projectionMatrix.clone().multiply(cam.matrixWorldInverse)).intersectsBox(this.sheet)) return;
    const m = this.facing, e = cam.matrixWorld.elements, x = new THREE.Vector3(e[0], -e[1], e[2]), y = new THREE.Vector3(-e[4], e[5], -e[6]), z = new THREE.Vector3(e[8], -e[9], e[10]); m.fov = cam.fov; m.aspect = cam.aspect; m.near = cam.near; m.far = cam.far; m.position.set(q.x, 2 * L - q.y, q.z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); m.updateMatrixWorld(); m.updateProjectionMatrix(); cut(m, new THREE.Vector3(0, L + 0.02, 0), new THREE.Vector3(0, 1, 0));
    const h = Math.round(Math.min(tall, 1080) * 0.42); this.mirror.setSize(Math.round(h * cam.aspect), h); s.mirrorVP.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse); const u = this.sky.material.uniforms; u.inv.value.multiplyMatrices(m.matrixWorld, m.projectionMatrixInverse); u.eye.value.copy(m.position);
    const wet = []; this.scene.traverse((o) => { if (o.visible && (o.material?.defines?.WATER || o.userData.small)) { o.visible = false; wet.push(o); } }); s.mirror.value = NONE; /* nothing may look into the mirror while it is being painted */ r.setRenderTarget(this.mirror); r.clear(); r.render(this.scene, m); r.setRenderTarget(null); s.mirror.value = this.mirror.texture; for (const o of wet) o.visible = true; s.pond.value.y = 1;
  }
  // The sun stands still, so shadows are only redrawn every few frames, for whatever sways or walks. into: another surface to keep them on.
  shade(r, every = 1, into = this.shadow) { this.shared.shadow.value = into.depthTexture; if (into.of === this && ++into.age < every) return; into.of = this; into.age = 0; r.setRenderTarget(into); r.clear(); r.render(this.depthScene, this.sun); r.setRenderTarget(null); }
  render(r, camera, w, h, scale, sim, enter, tallest = 1e4, out = this.target, box = null) { // out, box: another surface, and the part of it that shows
    scale = Math.min(scale, tallest / h);
    out.setSize(Math.round(w * scale), Math.round(h * scale)); trim(out, box);
    camera.updateMatrixWorld(); const u = this.sky.material.uniforms; u.sim.value = sim; u.enter.value = enter; u.perPage.value = out.height / h; this.reflect(r, camera, out.height); u.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.sim.value = sim; u.enter.value = enter; u.perPage.value = out.height / h;
    r.setRenderTarget(out); r.clear(); r.render(this.scene, camera); r.setRenderTarget(null);
  }
}
