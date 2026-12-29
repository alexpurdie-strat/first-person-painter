import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noise, fullscreen, LIVE, CLIP, clipped, isGround } from './glsl.js';
CLIP.value ??= new THREE.Vector4(0, 0, 0, 1);
import { trim } from './color.js';

// Draws the scene as pen lines: first a data image (normal, depth, piece number, drawn-in detail), then outlines from it.
export class InkPass {
  constructor(world, s, share) { // share: another place's pass; only one place is drawn at a time, so they use the same surfaces
    this.s = s; this.scene = new THREE.Scene();
    world.parts.forEach((p, i) => { p.id = p.leafy ? 101 + i : 1 + i; const mesh = new THREE.Mesh(p.geometry, this.material(p.map, p.id, {}, isGround(p.name))); mesh.frustumCulled = false; this.scene.add(mesh); });
    this.data = share?.data ?? new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.target = share?.target ?? new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.frozen = this.data.clone(); // what the page camera saw, for projecting the painting into the world
    this.quad = share?.quad ?? new FullScreenQuad(new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: fullscreen,
      uniforms: { A: { value: this.data.textures[0] }, B: { value: this.data.textures[1] }, page: { value: new THREE.Vector2() },
        air: { value: -1 }, lens: { value: 0.001 }, taps: { value: 12 }, pan: { value: new THREE.Vector2() }, widths: { value: new THREE.Vector3() }, detail: { value: new THREE.Vector3() }, hand: { value: new THREE.Vector3() }, leafy: { value: 0 } },
      fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D A,B; uniform vec2 page; uniform vec3 widths,detail,hand; uniform float leafy,air,lens; uniform vec2 pan; uniform int taps;
        ${noise}
        const float FAR=1000.;
        vec4 a(vec2 p){ vec4 v=textureLod(A,p/page,0.); if(v.w<=0.) v.w=FAR; return v; }
        vec2 ids(vec2 p){ return textureLod(B,p/page,0.).xy; }
        bool kin(vec2 m,vec2 n){ return m.y==n.y&&min(m.x,n.x)>2.5&&abs(m.x-n.x)<46.; } // two pieces of one thing, such as planks of a deck
        void main(){
          vec2 p=vUv*page;
          // a slow drift plus a small tremor, fixed to the page so lines never shimmer
          bool held=false; for(int i=0;i<5;i++){ float k=float(i)*1.5708; if(ids(p+(i<4?5.*vec2(cos(k),sin(k)):vec2(0))).y==97.) held=true; }
          vec2 m=held?p:p+pan; // as you look around, the wobble turns with the view; the brush in your hand keeps its own
          vec2 w=vec2(vnoise(m/58.),vnoise(m/58.+41.))-.5, t=vec2(vnoise(m/15.+7.),vnoise(m/15.+77.))-.5;
          p+=hand.x*(w*2.4+t*1.1);
          float lf=0.; for(int i=0;i<8;i++){ float k=float(i)*.7854; float q=ids(p+leafy*1.3*vec2(cos(k),sin(k))).y; if(q>100.&&q<199.) lf=1.; }
          if(lf>0.){ vec2 q=(p+pan)/11.; p+=leafy*2.*(vec2(vnoise(q+3.),vnoise(q+57.))-.5)+leafy*.9*(vec2(vnoise(q*2.3),vnoise(q*2.3+19.))-.5); }
          float swell=1.+hand.y*2.*(vnoise(m/34.+13.)-.5)*1.6;
          vec4 c=a(p), zs=vec4(0.); vec2 ci=ids(p); float near=c.w, small=0.;
          for(int i=0;i<4;i++){ float k=float(i)*1.5708; vec2 e=p+1.75*vec2(cos(k),sin(k)); float v=a(e).w; zs[i]=abs(v-c.w); near=min(near,v); float q=ids(e).y; if(q>69.5&&q<95.) small=1.; }
          swell*=1.-.42*small; // a finer pen for small props
          float far=smoothstep(12.,48.,near);
          float rs=.5*mix(widths.x,widths.z,far)*swell, rt=.5*mix(widths.y,widths.z,far)*swell, sil=0., str=0.;
          float steep=length(min(zs.xy,zs.zw))/1.75, crowd=smoothstep(.035,.10,rt*length(vec2(steep,c.w*lens))); // how much real surface one pen line would cover here: a plank far down a jetty is thinner than the pen
          for(int i=0;i<taps;i++){
            float k=float(i)*6.2832/float(taps); vec2 d=vec2(cos(k),sin(k));
            vec4 n=a(p+d*rs); vec2 ni=ids(p+d*rs); float z=min(n.w,c.w);
            if(air>0.&&((ci.y==air&&n.w>=c.w)||(ni.y==air&&c.w>=n.w))) continue; // an open gateway has no edge of its own in the air; the posts in front of it do
            bool dab=ci.y==96.||ni.y==96.; // flowers are paint only, never outlined
            if(!dab && any(notEqual(ni,ci)) && abs(n.w-c.w)>.45+z*.022 && !(kin(ni,ci)&&dot(n.xyz,c.xyz)>.93&&abs(n.w-c.w)<.15+steep*rs*2.2)) sil=max(sil,mix(1.,.62,smoothstep(14.,40.,z)));
            n=a(p+d*rt); ni=ids(p+d*rt);
            if(ci.y==96.||ni.y==96.||(air>0.&&((ci.y==air&&n.w>=c.w)||(ni.y==air&&c.w>=n.w)))) continue;
            if(ci.y==60.&&ni.y==60.&&dot(n.xyz,c.xyz)>.93&&abs(n.w-c.w)<.12+z*.02) continue; // one stretch of a long wall meeting the next
            if(any(notEqual(ni,ci))) str=max(str,kin(ni,ci)&&dot(n.xyz,c.xyz)>.93&&abs(n.w-c.w)<.15+steep*rt*2.2?1.-crowd:1.);
            else if(c.w<FAR && lf<.5 && dot(n.xyz,c.xyz)<.80) str=1.;
          }
          float lift=smoothstep(hand.z-.05,hand.z+.05,vnoise(m/21.+90.)*.7+vnoise(m/9.+3.)*.3);
          float d=textureLod(B,p/page,0.).z, fade=1.-smoothstep(detail.y,detail.z,c.w)*.85;
          float fine=smoothstep(.34,.62,d*(.72+.5*vnoise(m/17.+5.)))*detail.x*fade*mix(lift,1.,lf*.6);
          float ink=max(sil,max(str*mix(.35,1.,lift)*mix(1.,.42,smoothstep(9.,34.,near)),fine));
          // red: ink. green: outlines only, which hold paint back. blue: 1 where the page takes paint.
          o=vec4(ink*(.86+.14*vnoise(m/6.)),max(sil,str),ci.y>199.5?0.:1.,ci.y>199.5?1.-.25*(ci.y-200.):1.); // alpha: which opening the paper hangs in
        }`,
    }));
  }
  material(map, part, live = {}, ground = false) {
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, defines: live.defines ?? {}, side: live.defines ? THREE.DoubleSide : THREE.FrontSide, uniforms: { clip: CLIP, ground: { value: +ground }, map: { value: map }, part: { value: part }, ...live.uniforms },
      vertexShader: `in float piece; out vec3 vN; out vec2 vT; out float vZ; flat out float vP; out vec3 vW; ${LIVE}
        void main(){ vN=turned(normal); vT=uv; vP=piece; vW=live(position); vec4 v=viewMatrix*vec4(vW,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; uniform sampler2D map; uniform float part; in vec3 vN; in vec2 vT; in float vZ; flat in float vP; in vec3 vW; ${clipped}
        layout(location=0) out vec4 a; layout(location=1) out vec4 b;
        void main(){ trimPage(vW); a=vec4(normalize(vN)*(gl_FrontFacing||vN.y>.99?1.:-1.),vZ); b=vec4(vP,part,1.-texture(map,vT).a,1.); }`,
    });
  }
  freeze(renderer, camera, w, h) {
    this.frozen.setSize(Math.round(w), Math.round(h)); renderer.setRenderTarget(this.frozen); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(this.scene, camera); renderer.setRenderTarget(null);
  }
  // pageW, pageH: page size in design pixels (1080 high). scale: real pixels per design pixel.
  render(renderer, camera, pageW, pageH, scale, over = 2, pan = [0, 0], tallest = 2880, taps = 12, loose = 1, out = this, box = null, fine = 0) { // fine: how far a thinner pen has taken over, once you are inside // loose: how freely foliage edges wander; tightens as you step in
    const i = this.s.ink, u = this.quad.material.uniforms;
    const ss = Math.min(over * scale, tallest / pageH); u.pan.value.set(...pan); u.taps.value = taps;
    const W = Math.round(pageW * ss), H = Math.round(pageH * ss);
    out.data.setSize(W, H); out.target.setSize(W, H); trim(out.data, box); trim(out.target, box); u.A.value = out.data.textures[0]; u.B.value = out.data.textures[1];
    u.page.value.set(pageW, pageH); u.lens.value = 2 / (pageH * camera.projectionMatrix.elements[5]);
    const k = Math.min(1, Math.max(0.55, pageW / 1920)); // finer pen when the drawing is small, as on a phone
    const thin = 1 + (i.inside - 1) * fine; u.widths.value.set(i.silhouette * k * thin, i.structure * k * thin, i.far * Math.max(k, 0.8));
    u.detail.value.set(i.detail * (1 + (i.insideDetail - 1) * fine), ...i.detailFade); u.hand.value.set(i.wobble, i.unevenness, i.breaks); u.leafy.value = i.leafy * loose;
    renderer.setRenderTarget(out.data); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(this.scene, camera);
    renderer.setRenderTarget(out.target); this.quad.render(renderer); renderer.setRenderTarget(null);
  }
}
