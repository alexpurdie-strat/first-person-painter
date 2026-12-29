// On the page, everything this side of a plane is left out, except the ground. (0,0,0,1) keeps everything.
export const CLIP = { value: null }, isGround = (name) => /grass|cobble|floor|sand|water/.test(name ?? '');
export const clipped = /* glsl */`uniform vec4 clip; uniform float ground; void trimPage(vec3 p){ if(ground<.5&&dot(clip,vec4(p,1.))<0.) discard; }`;
export const noise = /* glsl */`
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.,w=.5; for(int i=0;i<4;i++){ a+=w*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; w*=.5; } return a/.9375; }
// Cold-press paper height, 0..1. p is in page pixels.
float paperHeight(vec2 p){ p+=2.*vec2(vnoise(p*.13),vnoise(p*.13+31.)); return .55*vnoise(p*.24)+.30*vnoise(p*.47+9.)+.15*vnoise(p*.95+4.); }
`;
export const fullscreen = /* glsl */`out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

// Things that arrive and move: they spring up from a pivot, sway in the breeze, and take paint a moment after their ink.
export const LIVE = /* glsl */`
#ifdef LIFE
uniform float life,breeze; in vec4 pivot; in vec3 sway; out float vG; // pivot.w: when it arrives. sway: amount, phase, extra wait for paint
#endif
#ifdef BIRD
uniform float fold,flap; in vec3 folded;
#endif
#ifdef PET
uniform vec2 head; uniform float tail,breath; in vec3 limb; // how much each spot follows the head and the tail's tip; its shade
vec2 spin(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,c*v.y-s*v.x); }
#endif
#ifdef KOI
uniform float swim; in vec3 limb;
#endif
#ifdef TINT
in vec3 tint; out vec3 vTint;
#endif
#ifdef SITTER
uniform vec2 head,legs,hips,knees,feet,root; uniform float breath,lean,tall; uniform vec3 spine; uniform vec4 sleeves; uniform mat3 arms[2]; in vec3 limb,pose; in float arm; // limb: how much each spot follows the head and each shin; pose: thigh, forearm, foot
vec2 spin(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,c*v.y-s*v.x); }
const vec2 HIP=vec2(.088,-.02), KNEE=vec2(.088,.455), ANKLE=vec2(-.42,.497); // seen from the side: height, then forward
float each(vec2 v,float x){ return x<0.?v.x:v.y; }
// The back bends a little more the higher you go, so hands in the lap stay put while the shoulders move. spine: forward, round, sideways.
float along(float y){ return mix(smoothstep(.06,.52,y),.95,arm*tall)*(1.-pose.x); }
float bent(float x){ return limb.y*(legs.x+knees.x)+limb.z*(legs.y+knees.y); }
#endif
#ifdef HELD
uniform vec3 lean; in float soft; // bristles bend sideways, and shorten as they do
#endif
vec3 live(vec3 p){
#ifdef TINT
  vTint=tint;
#endif
#ifdef PET
  float chest=smoothstep(.04,.15,p.y)*(1.-smoothstep(.22,.32,p.y)); p.xz*=1.+breath*.014*chest; vec2 nk=vec2(.25,.055); p.xz=spin(p.xz-vec2(0.,nk.y),head.x*limb.x)+vec2(0.,nk.y); p.yz=spin(p.yz-nk,head.y*limb.x)+nk;
  p.y+=limb.y*limb.y*max(0.,tail)*.055; p.x+=limb.y*tail*.018; p=(modelMatrix*vec4(p,1.)).xyz;
#endif
#ifdef KOI
  p.x+=sin(swim-p.z*-9.)*.050*(.12+limb.x); p=(modelMatrix*vec4(p,1.)).xyz;
#endif
#ifdef SITTER
  float up=smoothstep(.15,.42,p.y), w=along(p.y); p.z+=breath*.0055*up*(1.-smoothstep(.46,.58,p.y)); p.y+=breath*.0042*up; p.x*=1.+breath*.010*up*(1.-smoothstep(.46,.56,p.y));
  p.xz=spin(p.xz,head.x*limb.x); p.yz=spin(p.yz-vec2(.62,0.),head.y*limb.x)+vec2(.62,0.);
  float X=p.x; vec3 E=vec3(sign(X)*.243,.284,-.036), U=vec3(sign(X)*.142,.464,-.022); p=mix(p,E+(X<0.?arms[0]:arms[1])*(p-E),pose.y);
  p-=U; p.yz=spin(p.yz,each(sleeves.xy,X)*arm); p.xy=spin(p.xy,each(sleeves.zw,X)*arm); p+=U;
  vec3 B=vec3(0.,.08,-.02); p-=B; p.xz=spin(p.xz,spine.y*w); p.xy=spin(p.xy,spine.z*w); p.yz=spin(p.yz,spine.x*w); p+=B;
  p.yz=spin(p.yz-ANKLE,each(feet,X)*pose.z)+ANKLE; p.yz=spin(p.yz-KNEE,bent(X))+KNEE; p.yz=spin(p.yz-HIP,mix(lean,each(hips,X),pose.x))+HIP+root; p=(modelMatrix*vec4(p,1.)).xyz;
#endif
#ifdef HELD
  p+=lean*soft; p.y-=dot(lean,lean)*soft*.9; p=(modelMatrix*vec4(p,1.)).xyz;
#endif
#ifdef LIFE
  float k=clamp((life-pivot.w)/.6,0.,1.), u=k-1., g=k<=0.?0.:1.+2.7*u*u*u+1.7*u*u; p=pivot.xyz+(p-pivot.xyz)*g;
  float gust=.65+.35*sin(life*.37+sway.y*.2); p+=vec3(sin(life*1.7+sway.y+p.x*.9),.15*sin(life*2.3+sway.y),cos(life*1.35+sway.y*1.3+p.x*.7))*sway.x*breeze*gust;
  vG=clamp((life-pivot.w-.45-sway.z)/1.2,0.,1.);
#endif
#ifdef FRAME
  p=(modelMatrix*vec4(p,1.)).xyz;
#endif
#ifdef BIRD
  float wing=max(abs(p.x)-.036,0.), curl=flap*(1.+wing*1.6); p=mix(vec3(sign(p.x)*(min(abs(p.x),.036)+wing*cos(curl)),p.y+wing*sin(curl),p.z),folded,fold); p=(modelMatrix*vec4(p,1.)).xyz;
#endif
  return p; }
vec3 turned(vec3 n){
#ifdef SITTER
  float X=position.x; n.xz=spin(n.xz,head.x*limb.x); n.yz=spin(n.yz,head.y*limb.x); n=mix(n,(X<0.?arms[0]:arms[1])*n,pose.y); float w=along(position.y); n.yz=spin(n.yz,each(sleeves.xy,X)*arm); n.xy=spin(n.xy,each(sleeves.zw,X)*arm); n.xz=spin(n.xz,spine.y*w); n.xy=spin(n.xy,spine.z*w); n.yz=spin(n.yz,spine.x*w); n.yz=spin(n.yz,each(feet,X)*pose.z+bent(X)+mix(lean,each(hips,X),pose.x));
#endif
#ifdef PET
  n.xz=spin(n.xz,head.x*limb.x); n.yz=spin(n.yz,head.y*limb.x);
#endif
#if defined(BIRD) || defined(HELD) || defined(SITTER) || defined(FRAME) || defined(PET) || defined(KOI)
  n=mat3(modelMatrix)*n;
#endif
  return n; }`;
