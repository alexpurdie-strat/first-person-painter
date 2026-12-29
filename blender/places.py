"""Shared pieces for the alley and the gate: archways, walls, clutter, and one finish() that bakes, exports and saves."""
import bpy, sys, math, random, os
from mathutils import Vector as V, Matrix, noise
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,ROOT+"/blender")
import paint, kit
from kit import *
T={k:v[1] for k,v in paint.TEX.items()}
NEW=("plaster_sand","plaster_sage","roof_slate","wood_blue","cloth","cloth_red","straw","iron","fruit_red","fruit_green") # every other texture comes from the square's file
at=lambda x,y,z=0,rot=0,s=1: Matrix.Translation(V((x,y,z)))@Matrix.Rotation(math.radians(rot),4,'Z')@Matrix.Scale(s,4)
def start(images=NEW):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    materials(paint,images); return bpy.context.scene.collection
def put(b,k,M):
    R=M.to_3x3().normalized()
    for p,m,n,uv,sm in k.f: b.f.append(([M@q for q in p],m,(R@n).normalized(),uv,sm))
def tube(b,a,c,r,m,n=6,r2=None,caps=True):
    a,c=V(a),V(c); d=(c-a).normalized(); u=d.cross(Z if abs(d.z)<.9 else V((1,0,0))).normalized(); w=d.cross(u); r2=r if r2 is None else r2
    P=lambda o,q,i:o+(u*math.cos(i*math.tau/n)+w*math.sin(i*math.tau/n))*q
    for i in range(n): b.face([P(a,r,i),P(a,r,i+1),P(c,r2,i+1),P(c,r2,i)],m,P(a,1,i+.5)-a,smooth=n>6)
    if caps:
        for o,q,h in ((a,r,-d),(c,r2,d)): b.face([P(o,q,i) for i in range(n)],m,h)
# ---------- architecture ----------
def ring(w,X,Y,ow,spring,G,s,na):
    """Mortar behind the arch stones, and the inside of the arch carried on under them, so no light shows between."""
    p=lambda i,r,y:(X+r*math.cos(math.pi*i/na),Y+s*y,spring+r*math.sin(math.pi*i/na))
    for i in range(na):
        a=math.pi*(i+.5)/na; w.face([p(i,ow,G),p(i+1,ow,G),p(i+1,ow,G+.13),p(i,ow,G+.13)],"stone",(-math.cos(a),0,-math.sin(a))); w.face([p(i,ow,G+.09),p(i+1,ow,G+.09),p(i+1,ow+.45,G+.09),p(i,ow+.45,G+.09)],"stone",(0,s,0))
def archway(ow,spring,gw,gh,G,roof=None,nv=9,na=10,back=False,rise=1.15):
    """A stone block with a round opening, facing -y at the origin. back: arch stones on both faces."""
    w=B(7); rnd=random.Random(2); top=gh-spring; arc=[(ow*math.cos(math.pi*i/na),spring+ow*math.sin(math.pi*i/na)) for i in range(na+1)]
    def outer(x,z):
        dx,dz=x,z-spring; t=min(gw/abs(dx) if abs(dx)>1e-6 else 99,top/dz if dz>1e-6 else 99); return (dx*t,spring+dz*t)
    for s in (-1,1):
        y=s*G
        for sx in (-1,1): w.face([(sx*ow,y,-.3),(sx*gw,y,-.3),(sx*gw,y,spring),(sx*ow,y,spring)],"stone",(0,s,0))
        for i in range(na):
            a,b=arc[i],arc[i+1]; oa,ob=outer(*a),outer(*b); w.face([(x,y,z) for x,z in (a,b,ob,oa)],"stone",(0,s,0))
            if abs(abs(oa[0])-gw)<1e-4 and abs(ob[1]-gh)<1e-4 and abs(ob[0])<gw-1e-4: w.face([(oa[0],y,oa[1]),(gw,y,gh),(ob[0],y,ob[1])],"stone",(0,s,0))
            if abs(abs(ob[0])-gw)<1e-4 and abs(oa[1]-gh)<1e-4 and abs(oa[0])<gw-1e-4: w.face([(oa[0],y,oa[1]),(-gw,y,gh),(ob[0],y,ob[1])],"stone",(0,s,0))
    for i in range(na): a,b=arc[i],arc[i+1]; w.face([(a[0],-G,a[1]),(b[0],-G,b[1]),(b[0],G,b[1]),(a[0],G,a[1])],"stone",(-a[0]-b[0],0,2*spring-a[1]-b[1]-.01))
    for sx in (-1,1):
        w.face([(sx*ow,-G,-.3),(sx*ow,G,-.3),(sx*ow,G,spring),(sx*ow,-G,spring)],"stone",(-sx,0,0)); w.face([(sx*gw,-G,-.3),(sx*gw,G,-.3),(sx*gw,G,gh),(sx*gw,-G,gh)],"stone",(sx,0,0))
    for s in ((-1,1) if back else (-1,)):
        for i in range(nv):
            a0,a1=math.pi*(i+.03)/nv,math.pi*(i+.97)/nv; r1=ow+.52+(.16 if i==nv//2 else rnd.uniform(-.05,.05)); y=s*(G+.13); pt=lambda r,t,yy:(r*math.cos(t),yy,spring+r*math.sin(t)); r0=ow
            q=[(r0,a0),(r1,a0),(r1,a1),(r0,a1)]; w.face([pt(*k,y) for k in q],"stone_light",(0,s,0)); cm=V(pt((r0+r1)/2,(a0+a1)/2,y))
            for k in range(3): A,E=q[k],q[(k+1)%4]; f=[pt(*A,y),pt(*E,y),pt(*E,s*(G-.02)),pt(*A,s*(G-.02))]; w.face(f,"stone",(V(f[0])+V(f[1]))/2-cm)
        ring(w,0,0,ow,spring,G,s,na)
        for sx in (-1,1): w.box(tuple(sorted((sx*ow,sx*(ow+.56)))),(-G-.16,-G+.05) if s<0 else (G-.05,G+.16),(spring-.22,spring),"stone_light",())
    if not roof: w.face([(-gw,-G,gh),(gw,-G,gh),(gw,G,gh),(-gw,G,gh)],"stone",Z); return w
    e=.35; zr=gh+rise
    for s in (-1,1):
        for i in range(3):
            x0,x1=-gw-e+(2*gw+2*e)*i/3,-gw-e+(2*gw+2*e)*(i+1)/3; sg=lambda x:-.1*math.cos(x/(gw+e)*math.pi/2); o=s*(G+e)
            w.face([(x0,0,zr+sg(x0)),(x1,0,zr+sg(x1)),(x1,o,gh-.05+sg(x1)*.4),(x0,o,gh-.05+sg(x0)*.4)],roof,(0,0,1)); w.face([(x0,0,zr+sg(x0)-.14),(x1,0,zr+sg(x1)-.14),(x1,o,gh-.17+sg(x1)*.4),(x0,o,gh-.17+sg(x0)*.4)],"wood_bare",(0,0,-1))
            w.face([(x0,o,gh-.17+sg(x0)*.4),(x1,o,gh-.17+sg(x1)*.4),(x1,o,gh-.05+sg(x1)*.4),(x0,o,gh-.05+sg(x0)*.4)],"wood_bare",(0,s,0))
    for sx in (-1,1):
        w.face([(sx*gw,-G,gh),(sx*gw,G,gh),(sx*gw,0,zr-.2)],"stone",(sx,0,0)); X=sx*(gw+e)
        for s in (-1,1): w.face([(X,0,zr),(X,s*(G+e),gh-.05),(X,s*(G+e),gh-.17),(X,0,zr-.14)],"wood_bare",(sx,0,0))
    return w
def way_back(b,col,x,y):
    """The arch behind you, facing +y, with the page that leads back to the square."""
    M=at(x,y,0,180); put(b,archway(1.1,1.9,2.05,4.45,.7,"roof_terracotta"),M); p=B(); ow,sp,na=1.1,1.9,10; arc=[(ow*math.cos(math.pi*i/na),sp+ow*math.sin(math.pi*i/na)) for i in range(na+1)]; f=[(ow,.02)]+arc+[(-ow,.02)]
    k=B(); k.face([(a,-.64,z) for a,z in f],"paper",(0,-1,0),[((a+ow)/(2*ow),z/(sp+ow)) for a,z in f]); put(p,k,M); p.done("ArchPage",col,T)
def opening(b,M,w,h,gw,gh,G,m,trim,roof=None,rise=.6,cap=True):
    """A block of wall with a square-headed opening right through it, facing -y at the origin."""
    k=B(5); a=w/2
    for s in (-1,1):
        for sx in (-1,1): k.face([(sx*a,s*G,-.3),(sx*gw,s*G,-.3),(sx*gw,s*G,h),(sx*a,s*G,h)],m,(0,s,0))
        k.face([(-gw,s*G,h),(gw,s*G,h),(gw,s*G,gh),(-gw,s*G,gh)],m,(0,s,0)); k.face([(s*a,-G,-.3),(s*a,G,-.3),(s*a,G,h),(s*a,-G,h)],trim,(-s,0,0)); k.face([(s*gw,-G,-.3),(s*gw,G,-.3),(s*gw,G,gh),(s*gw,-G,gh)],m,(s,0,0))
        y0,y1=sorted((s*(G-.02),s*(G+.05))); [k.box(tuple(sorted((sx*(a-.0),sx*(a+.15)))),(y0,y1),(0,h),trim,()) for sx in (-1,1)]; k.box((-a-.22,a+.22),(y0,y1),(h,h+.20),trim,())
    k.face([(-a,-G,h),(a,-G,h),(a,G,h),(-a,G,h)],trim,-Z)
    if cap: k.face([(-gw,-G,gh),(gw,-G,gh),(gw,G,gh),(-gw,G,gh)],m,Z)
    if roof:
        e=.30; O=G+.38; zr=gh+rise
        for s in (-1,1):
            for q in range(4): y0,y1=O*q/4,O*(q+1)/4; z0,z1=zr-(rise+.06)*q/4,zr-(rise+.06)*(q+1)/4; k.face([(-gw-e,s*y0,z0),(gw+e,s*y0,z0),(gw+e,s*y1,z1+.04),(-gw-e,s*y1,z1+.04)],roof,(0,s*.3,1)); k.face([(-gw-e,s*y1,z1+.04),(gw+e,s*y1,z1+.04),(gw+e,s*y1,z1),(-gw-e,s*y1,z1)],roof,(0,s,0))
            k.face([(-gw-e,0,zr-.09),(gw+e,0,zr-.09),(gw+e,s*O,gh-.15),(-gw-e,s*O,gh-.15)],"wood_bare",(0,-s*.3,-1)); k.face([(-gw-e,s*O,gh-.15),(gw+e,s*O,gh-.15),(gw+e,s*O,gh-.06),(-gw-e,s*O,gh-.06)],"wood_bare",(0,s,0))
            for sx in (-1,1): k.face([(sx*(gw+e),0,zr),(sx*(gw+e),s*O,gh-.05),(sx*(gw+e),s*O,gh-.16),(sx*(gw+e),0,zr-.12)],"wood_bare",(sx,0,0)); k.face([(sx*gw,s*G,gh),(sx*gw,0,gh),(sx*gw,0,zr-.1)],m,(sx,0,0))
    put(b,k,M)
def lychgate(b,M,w=2.3,h=2.5,roof="roof_slate"):
    """A small roofed gateway of oak posts, open to walk through."""
    k=B(9); a=w/2; G=.42
    for sx in (-1,1):
        for y in (-G,G): x0,x1=sorted((sx*a,sx*(a+.17))); k.box((x0,x1),(y-.085,y+.085),(-.3,h+.05),"wood_bare",()); q0,q1=sorted((sx*(a-.02),sx*(a+.21))); k.box((q0,q1),(y-.12,y+.12),(-.3,.32),"stone_light",())
        x0,x1=sorted((sx*(a+.02),sx*(a+.15))); k.box((x0,x1),(-G,G),(.95,1.05),"wood_bare",()); [k.box((x0+.03,x1-.03),(-G+.1+j*.15,-G+.16+j*.15),(.1,.98),"wood_bare",()) for j in range(5)]; k.box((x0,x1),(-G,G),(.08,.17),"wood_bare",())
        for y in (-G,G): p,q=V((sx*(a+.03),y,h-.62)),V((sx*(a-.5),y,h-.02)); tube(k,p,q,.055,"wood_bare",5)
    for y in (-G,G): k.box((-a-.35,a+.35),(y-.08,y+.08),(h,h+.17),"wood_bare",())
    O=G+.42; gw=a+.42; zr=h+1.05; n=5
    for s in (-1,1):
        for q in range(n): y0,y1=O*q/n,O*(q+1)/n; z=lambda y:zr-(zr-h-.05)*y/O; k.face([(-gw,s*y0,z(y0)),(gw,s*y0,z(y0)),(gw,s*y1,z(y1)+.045),(-gw,s*y1,z(y1)+.045)],roof,(0,s,1)); k.face([(-gw,s*y1,z(y1)+.045),(gw,s*y1,z(y1)+.045),(gw,s*y1,z(y1)),(-gw,s*y1,z(y1))],roof,(0,s,0))
        k.face([(-gw,0,zr-.08),(gw,0,zr-.08),(gw,s*O,h-.03),(-gw,s*O,h-.03)],"wood_bare",(0,-s,-1)); k.face([(-gw,s*O,h-.03),(gw,s*O,h-.03),(gw,s*O,h+.05),(-gw,s*O,h+.05)],"wood_bare",(0,s,0))
        for sx in (-1,1): k.face([(sx*gw,0,zr+.02),(sx*gw,s*O,h+.08),(sx*gw,s*O,h-.05),(sx*gw,0,zr-.12)],"wood_bare",(sx,0,0))
    for sx in (-1,1): tube(k,(sx*(a+.08),0,h+.1),(sx*(a+.08),0,zr-.1),.05,"wood_bare",5)
    put(b,k,M)
def rail(b,p0,p1,h=.98,z=0,step=.16,m="iron"):
    p0,p1=V((*p0,z)),V((*p1,z)); L=(p1-p0).length; u=(p1-p0)/L; n=max(1,int(L/step))
    for q in (.12,h*.55,h): tube(b,p0+Z*q,p1+Z*q,.022 if q>.5 else .014,m,5)
    for i in range(n+1): p=p0+u*(L*i/n); post=i%4==0 or i==n; tube(b,p,p+Z*(h+(.09 if post else 0)),.034 if post else .011,m,5 if post else 4,caps=post)
def boat(b,M,m="wood_teal",L=3.6,W=1.15,cover=False,_shape=[]):
    """The same rowing boat as in the grown world (src/town/boat.js, written out by tools/boats-out.mjs), bow towards +y. The origin is 5 cm above the water."""
    import json
    if not _shape: _shape.extend(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"boat.json"))))
    k=B(3); s=L/3.6*.94; F=lambda v,i:(v[0]*s+.0012*(i%3-1),v[2]*s-.17*s,(v[1]-.10)*s+.0012*(i//3%3)) # separate pieces stay a hair apart, so each keeps its own outline
    for p,mm,n,i,sm in _shape: k.face([F(v,i) for v in p],m if mm.startswith("wood_") and mm!="wood_bare" else mm,(n[0],n[2],n[1]) if n else None,None,bool(sm))
    FL=.10*s
    if cover: sack(k,-.16,-.62,FL,.21,2); sack(k,.18,-.55,FL,.19,5); produce(k,at(0,.22,FL,8),1)
    put(b,k,M)
def basin(b,x0,x1,y0,y1,h=.42,t=.24,m="stone_light"):
    for a,c,e,f in ((x0-t,x1+t,y0-t,y0),(x0-t,x1+t,y1,y1+t),(x0-t,x0,y0,y1),(x1,x1+t,y0,y1)): b.box((a,c),(e,f),(-.3,h-.09),"stone"); b.box((a-.05 if a<x0 else a,c+.05 if c>x1 else c),(e-.05 if e<y0 else e,f+.05 if f>y1 else f),(h-.09,h),m,())
def poplar(name,col,p,s=1.,seed=1):
    b=B(seed); r=random.Random(seed); b.lathe([(.22*s,-.3,"wood_bare"),(.15*s,1.2*s,"wood_bare"),(.05*s,6*s,"wood_bare")],7,(0,0),True); [b.blob((r.uniform(-.30,.30)*s*(1-k/20),r.uniform(-.30,.30)*s*(1-k/20),(1.2+k*.44)*s),(.40+.50*math.sin(math.pi*min(1,(k+1.6)/17))**.8)*s,'leaves',2,seed+k,(.86,.86,1.3),.5) for k in range(15)]; return b.done(name,col,T,None,Matrix.Translation(V(p)))
def wallrun(b,p0,p1,h,TH=.32,seed=1,cap=.12,z=0,crenel=False,m="stone"):
    p0,p1=V((*p0,0)),V((*p1,0)); L=(p1-p0).length; n=max(1,int(L/1.3)); rnd=random.Random(seed); H=[h+rnd.uniform(-.08,.08)*(0 if crenel else 1) for _ in range(n+1)]; w=B(seed)
    for i in range(n):
        a,c,ha,hc=L*i/n,L*(i+1)/n,H[i],H[i+1]; t=TH-.04
        for z0,z1 in ((-.4,0),(0,.5),(.5,1)):
            q=lambda k,hh:k if k<0 else hh*k
            for s in (-1,1): w.face([(a,s*TH,q(z0,ha)),(c,s*TH,q(z0,hc)),(c,s*TH,q(z1,hc)),(a,s*TH,q(z1,ha))],m,(0,s,0))
        o=TH+cap; w.face([(a,-o,ha+.16),(c,-o,hc+.16),(c,o,hc+.16),(a,o,ha+.16)],"stone",(0,0,1))
        for s in (-1,1): w.face([(a,s*o,ha),(c,s*o,hc),(c,s*o,hc+.16),(a,s*o,ha+.16)],"stone",(0,s,0)); w.face([(a,s*o,ha),(c,s*o,hc),(c,s*TH,hc),(a,s*TH,ha)],"stone",(0,0,-1))
        if crenel: w.box((a+.12,a+.12+(c-a)*.56),(-o,-o+.42),(ha+.16,ha+.86),"stone_light"); w.box((a+.12,a+.12+(c-a)*.56),(o-.42,o),(ha+.16,ha+.86),"stone_light")
    for a,ha,s in ((0,H[0],-1),(L,H[-1],1)): o=TH+cap; w.face([(a,-TH,-.4),(a,TH,-.4),(a,TH,ha),(a,-TH,ha)],"stone",(s,0,0)); w.face([(a,-o,ha),(a,o,ha),(a,o,ha+.16),(a,-o,ha+.16)],"stone",(s,0,0))
    d=(p1-p0); put(b,w,Matrix.Translation(p0+Z*z)@Matrix.Rotation(math.atan2(d.y,d.x),4,'Z'))
def ribbon(b,pts,w,land,m,lift=.05,jit=.16,seed=4,step=1.6,crown=.05):
    rnd=random.Random(seed); P=[]
    for a,c in zip(pts,pts[1:]):
        n=max(2,int(math.dist(a,c)/step)); P+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(n)]
    P.append(pts[-1])
    for _ in range(4): P=[P[0]]+[tuple((P[i-1][k]+2*P[i][k]+P[i+1][k])/4 for k in (0,1)) for i in range(1,len(P)-1)]+[P[-1]]
    ed=[]
    for i,(x,y) in enumerate(P):
        a,c=P[max(0,i-1)],P[min(len(P)-1,i+1)]; t=V((c[0]-a[0],c[1]-a[1])).normalized(); e=[]
        for s in (1,0,-1): r=w+rnd.uniform(-jit,jit); q=(x-t.y*r*s,y+t.x*r*s); e.append((*q,land(*q)+lift+(crown if s==0 else 0)))
        ed.append(e)
    for a,c in zip(ed,ed[1:]):
        for k in (0,1): b.face([a[k],a[k+1],c[k+1],c[k]],m,(0,0,1),smooth=True)
def ridge(col,name,y0,depth,h,m,seed,span=95,n=20,base=0):
    b=B(seed); hh=lambda x:h*(.62+.62*noise.noise(V((x*.028,seed*5.3,0)))+.16*noise.noise(V((x*.09,seed*2.1,4)))+.25*min(1,abs(x)/70)); rows=[(0,-.12),(.35,.45),(.7,.86),(1,1.0),(1.4,.9)]
    f=lambda x,r:(x,y0+depth*r[0]+abs(x)*-.12,base+max(-.5,hh(x)*r[1])); X=[-span+2*span*i/n for i in range(n+1)]
    for i in range(n):
        for a,c in zip(rows,rows[1:]): b.face([f(X[i],a),f(X[i+1],a),f(X[i+1],c),f(X[i],c)],m,(0,-.3,1),smooth=True)
    b.done(name,col,T); return lambda x,k=.5:(x,y0+depth*k-abs(x)*.12,base+hh(x)*(.45+(k-.35)*1.17))
def cypress(c,p,s): c.lathe([(.5*s,p[2]-.3,"leaves"),(.98*s,p[2]+.9*s,"leaves"),(.80*s,p[2]+2.6*s,"leaves"),(0,p[2]+5.4*s,"leaves")],8,(p[0],p[1]),True)
def sheet(b,xs,ys,z,m):
    for x0,x1 in zip(xs,xs[1:]):
        for y0,y1 in zip(ys,ys[1:]): b.face([(x,y,z(x,y)) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))],m,Z,smooth=True)
span=lambda a,b,n:[a+(b-a)*i/n for i in range(n+1)]
# ---------- clutter ----------
def barrel(b,x,y,z=0,s=1,lid=True):
    b.lathe([(.27*s,z,"wood_bare"),(.33*s,z+.2*s,"iron"),(.345*s,z+.26*s,"wood_bare"),(.345*s,z+.56*s,"iron"),(.33*s,z+.62*s,"wood_bare"),(.27*s,z+.84*s,"wood_bare"),(.24*s,z+.84*s,"wood_bare"),(.23*s,z+.79*s,"wood_bare" if lid else "water"),(0,z+.79*s,"iron")],12,(x,y))
def sack(b,x,y,z=0,s=.3,seed=1): b.blob((x,y,z+s*.82),s,"cloth",2,seed,(1,.86,1.02),.24); b.lathe([(s*.2,z+s*1.55,"cloth"),(s*.13,z+s*1.75,"cloth"),(s*.3,z+s*1.98,"cloth"),(0,z+s*1.9,"cloth")],7,(x,y))
def bucket(b,x,y,z=0,s=1): b.lathe([(.12*s,z,"wood_bare"),(.15*s,z+.13*s,"iron"),(.155*s,z+.16*s,"wood_bare"),(.17*s,z+.29*s,"wood_bare"),(.15*s,z+.29*s,"wood_bare"),(.14*s,z+.22*s,"water"),(0,z+.22*s,"iron")],10,(x,y))
def wheel(b,M,r=.5,n=14):
    k=B(); P=lambda i,q:(0,q*math.cos(i*math.tau/n),q*math.sin(i*math.tau/n))
    for i in range(n):
        for q0,q1 in ((r*.88,r),):
            a,c,d,e=P(i,q0),P(i+1,q0),P(i+1,q1),P(i,q1); h=.045
            for s in (-1,1): k.face([(s*h,*p[1:]) for p in (a,c,d,e)],"wood_bare",(s,0,0))
            k.face([(-h,*e[1:]),(h,*e[1:]),(h,*d[1:]),(-h,*d[1:])],"iron",e); k.face([(-h,*a[1:]),(h,*a[1:]),(h,*c[1:]),(-h,*c[1:])],"wood_bare",(0,-a[1],-a[2]))
    for i in range(0,n,2): tube(k,(0,0,0),P(i+.5,r*.9),.025,"wood_bare",4,caps=False)
    tube(k,(-.09,0,0),(.09,0,0),.08,"wood_bare",8); put(b,k,M)
def cart(b,M,load="straw"):
    k=B(); k.box((-.62,.62),(-1.05,1.05),(.56,.64),"wood_bare",())
    for s in (-1,1): k.box((s*.62-.03,s*.62+.03),(-1.05,1.05),(.64,.96),"wood_blue",()); k.box((-.62,.62),(s*1.05-.03,s*1.05+.03),(.64,.94),"wood_blue",()); wheel(k,at(s*.74,.1,.52),.52); tube(k,(s*.45,-1.0,.6),(s*.36,-2.2,.38),.035,"wood_bare",5)
    tube(k,(-.8,.1,.52),(.8,.1,.52),.04,"wood_bare",6); k.box((-.05,.05),(-1.0,-.9),(0,.56),"wood_bare")
    if load=="straw": k.blob((0,.1,1.0),.72,"straw",2,3,(.82,1.35,.62),.3); k.blob((.1,-.3,1.2),.42,"straw",2,5,(1,1.1,.7),.3)
    put(b,k,M)
def awning(b,M,w=2.4,d=1.1,z=2.45,m="cloth_red"):
    k=B(); n=6
    for i in range(n):
        x0,x1=-w/2+w*i/n,-w/2+w*(i+1)/n; sag=lambda x:-.05*math.cos(x/w*math.pi*3)
        k.face([(x0,0,z),(x1,0,z),(x1,-d,z-.5+sag(x1)),(x0,-d,z-.5+sag(x0))],m,Z); k.face([(x0,0,z-.02),(x1,0,z-.02),(x1,-d,z-.52+sag(x1)),(x0,-d,z-.52+sag(x0))],m,-Z)
        for s,o in ((-1,0),(1,.012)): k.face([(x0,-d+o,z-.5+sag(x0)),(x1,-d+o,z-.5+sag(x1)),((x0+x1)/2+w/n*.3,-d+o,z-.74),((x0+x1)/2-w/n*.3,-d+o,z-.74)],m,(0,s,0))
    for s in (-1,1): tube(k,(s*w*.48,0,z-.75),(s*w*.48,-d,z-.52),.022,"iron",5)
    put(b,k,M)
def produce(b,M,seed=1):   # a shallow box of apples, lemons or greens
    k=B(); r=random.Random(seed); k.box((-.26,.26),(-.19,.19),(0,.05),"wood_bare")
    for s in (-1,1): k.box((s*.26-.015,s*.26+.015),(-.19,.19),(0,.17),"wood_bare"); k.box((-.26,.26),(s*.19-.015,s*.19+.015),(0,.17),"wood_bare")
    m=("fruit_red","fruit_green","straw")[seed%3]
    for i in range(4):
        for j in range(3): k.blob((-.18+.12*i+r.uniform(-.01,.01),-.11+.11*j,.13+r.uniform(0,.03)),.068,m,1,seed+i,(1,1,.95),.08)
    put(b,k,M)
def stall(b,M):
    k=B()
    for x in (-1.15,1.15):
        for y in (-.5,.5): k.box((x-.045,x+.045),(y-.045,y+.045),(0,2.27 if y<0 else 2.62),"wood_bare")
    k.box((-1.2,1.2),(-.5,.5),(.78,.86),"wood_bare",()); k.box((-1.16,1.16),(-.47,-.43),(.12,.78),"wood_blue",()); k.box((-1.1,1.1),(-.4,.42),(.25,.3),"wood_bare",()); s=B(); awning(s,at(0,.62,0),2.7,1.45,2.72); put(k,s,Matrix())
    for i,x in enumerate((-.85,-.28,.29,.86)): produce(k,at(x,-.18,.86,4*(i%2)-2),i+1)
    for i,x in enumerate((-.6,.05,.7)): produce(k,at(x,.24,.86,3),i+3)
    sack(k,-.7,.1,.3,.22,2); sack(k,.6,.05,.3,.2,4); put(b,k,M)
def ladder(b,a,c,w=.42,n=8):
    a,c=V(a),V(c); s=(c-a).cross(Z).normalized()*w/2
    for q in (-1,1): tube(b,a+s*q,c+s*q,.026,"wood_bare",5)
    for i in range(n): p=a.lerp(c,(i+.7)/(n+.3)); tube(b,p-s,p+s,.018,"wood_bare",5,caps=False)
def woodpile(b,M,n=7,rows=4,L=.5):
    k=B(); r=random.Random(3)
    for j in range(rows):
        for i in range(n-j%2): q=.085+r.uniform(-.012,.012); x=(i-(n-1)/2+.5*(j%2))*.18; tube(k,(x,-L/2+r.uniform(-.04,.04),.09+j*.155),(x,L/2,.09+j*.155),q,"wood_bare",7)
    put(b,k,M)
def planter(b,M,w=1.1,seed=1,m="wood_blue"):
    k=B(); k.box((-w/2,w/2),(-.17,.17),(.04,.36),m,()); r=random.Random(seed)
    for i in range(int(w/.2)): k.blob((-w/2+.13+i*.2,r.uniform(-.03,.03),.43+r.uniform(-.03,.06)),.16,"flower" if (i+seed)%3==0 else "leaves",1,seed+i)
    put(b,k,M)
def sign(b,M,m="wood_teal",z=2.7):   # hangs out over the way, facing along the wall
    k=B(); tube(k,(0,.05,z+.42),(0,-.85,z+.42),.022,"iron",5); tube(k,(0,.02,z),(0,-.55,z+.42),.016,"iron",5); k.box((-.03,.03),(-.8,-.22),(z-.05,z+.3),m,()); k.box((-.045,.045),(-.72,-.30),(z+.02,z+.23),"stone_light",())
    for y in (-.7,-.32): tube(k,(0,y,z+.3),(0,y,z+.42),.008,"iron",4)
    put(b,k,M)
def pipe(b,x,y,z0,z1,out): tube(b,(x,y,z0+.12),(x,y,z1),.045,"iron",7); tube(b,(x,y,z0+.14),(x+out[0]*.18,y+out[1]*.18,z0+.03),.045,"iron",7); [b.lathe([(.062,z,"iron"),(.062,z+.05,"iron")],8,(x,y)) for z in (z0+.8,(z0+z1)/2,z1-.5)]
def bench(b,M,m="wood_teal"):
    k=B(); k.box((-.95,.95),(-.24,.24),(.42,.52),m,()); k.box((-.95,.95),(.20,.28),(.66,1.02),m,())
    for sx in (-.75,.75): k.box((sx-.07,sx+.07),(-.2,.26),(0,.42),"stone"); k.box((sx-.05,sx+.05),(.27,.34),(.4,1.0),"wood_bare")
    put(b,k,M)
def lamp(b,x,y,h=3.0): b.lathe([(.16,0,"iron"),(.12,.18,"iron"),(.05,.3,"iron"),(.04,h,"iron"),(.12,h+.05,"cloth"),(.15,h+.34,"iron"),(.19,h+.36,"iron"),(.05,h+.52,"iron"),(0,h+.6,"iron")],8,(x,y))
def bush(b,x,y,s,m="leaves",seed=0,z=0): b.blob((x,y,z+s*.45),s,m,2 if s>.5 else 1,seed,(1.1,1,.85),.3)
# ---------- finish ----------
def finish(col,name,cam_at,look,lens,shot):
    sc=bpy.context.scene; objs=[o for o in col.objects if o.type=='MESH']; bpy.context.view_layer.update(); bake_ao(objs)
    cd=bpy.data.cameras.new("PageCamera"); cam=bpy.data.objects.new("PageCamera",cd); col.objects.link(cam); cd.lens=lens; cd.clip_end=600; cam.location=cam_at; cam.rotation_euler=(V(look)-cam.location).to_track_quat('-Z','Y').to_euler(); sc.camera=cam
    tot=0
    for x in objs: t=tris(x); tot+=t; print(" ",x.name,t)
    print("TOTAL",name,tot)
    for x in bpy.context.view_layer.objects: x.select_set(x in objs or x is cam)
    bpy.ops.export_scene.gltf(filepath=f"{ROOT}/public/models/{name}.glb",export_format='GLB',use_selection=True,export_cameras=True,export_image_format='WEBP',export_image_quality=88,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
    bpy.ops.wm.save_as_mainfile(filepath=f"{ROOT}/blender/{name}.blend",copy=True); print("GLB MB",os.path.getsize(f"{ROOT}/public/models/{name}.glb")/1e6)
