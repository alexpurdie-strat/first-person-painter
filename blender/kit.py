"""Shared modelling kit: mesh builder, crooked house, tree, crate, AO bake, materials, export."""
import bpy, bmesh, math, random, numpy as np
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
Z=V((0,0,1))
class B:
    def __init__(s,seed=0): s.f=[]; s.off=(seed*.37%1,seed*.61%1)
    def face(s,p,m,hint=None,uv=None,smooth=False):
        p=[V(q) for q in p]; n=(p[1]-p[0]).cross(p[2]-p[0])
        if n.length<1e-9 and len(p)>3: n=(p[2]-p[0]).cross(p[3]-p[0])
        if hint is not None and n.dot(V(hint))<0: p=p[::-1]; n=-n; uv=uv[::-1] if uv else None
        s.f.append((p,m,n.normalized(),uv,smooth))
    def fbox(s,O,U,N,u,z,n,m,skip=("back",)):
        O,U,N=V(O),V(U),V(N); q=lambda a,b,c:O+U*a+Z*b+N*c; (u0,u1),(z0,z1),(n0,n1)=u,z,n
        S={"front":([q(u0,z0,n1),q(u1,z0,n1),q(u1,z1,n1),q(u0,z1,n1)],N),"back":([q(u0,z0,n0),q(u1,z0,n0),q(u1,z1,n0),q(u0,z1,n0)],-N),
           "l":([q(u0,z0,n0),q(u0,z0,n1),q(u0,z1,n1),q(u0,z1,n0)],-U),"r":([q(u1,z0,n0),q(u1,z0,n1),q(u1,z1,n1),q(u1,z1,n0)],U),
           "top":([q(u0,z1,n0),q(u1,z1,n0),q(u1,z1,n1),q(u0,z1,n1)],Z),"bot":([q(u0,z0,n0),q(u1,z0,n0),q(u1,z0,n1),q(u0,z0,n1)],-Z)}
        for k,(p,h) in S.items():
            if k not in skip: s.face(p,m,h)
    def box(s,x,y,z,m,skip=("bot",)):   # axis aligned
        s.fbox((0,0,0),(1,0,0),(0,-1,0),x,z,(-y[1],-y[0]),m,skip)
    def lathe(s,prof,n,c=(0,0),smooth=False):   # prof: (radius, z, material of band above)
        P=lambda r,z,i:(c[0]+r*math.cos(i*math.tau/n),c[1]+r*math.sin(i*math.tau/n),z)
        for (r0,z0,m),(r1,z1,_) in zip(prof,prof[1:]):
            for i in range(n):
                p=[P(r0,z0,i),P(r0,z0,i+1),P(r1,z1,i+1),P(r1,z1,i)]
                if r1<1e-6: p=p[:3]
                if r0<1e-6: p=[p[0],p[2],p[3]]
                s.f.append(([V(q) for q in p],m,None,None,smooth))
                a=s.f[-1][0]; s.f[-1]=(a,m,(a[1]-a[0]).cross(a[2]-a[0]).normalized(),None,smooth)
    def blob(s,c,r,m,sub=2,seed=0,squash=(1,1,1),amp=.2):
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
        for v in bm.verts:
            k=1+amp*noise.noise(v.co*1.7+V((seed*3.1,seed,0))); v.co=V((v.co.x*squash[0],v.co.y*squash[1],v.co.z*squash[2]))*k*r+V(c)
        bm.normal_update()
        for f in bm.faces: s.f.append(([v.co.copy() for v in f.verts],m,f.normal.copy(),None,True))
        bm.free()
    def done(s,name,col,tiles,deform=None,mat=None):
        ms=[]; bm=bmesh.new(); L=bm.loops.layers.uv.new("UVMap")
        for p,m,n,uv,sm in s.f:
            if m not in ms: ms.append(m)
            if uv is None:
                t=tiles[m]
                if m in("grass","cobble","hill","hill_far","mountain","floor","sand","rug") and n.z>.25: uv=[(q.x/t,q.y/t) for q in p]
                else:
                    u=V((1,0,0)) if abs(n.z)>.95 else Z.cross(n).normalized(); w=n.cross(u); uv=[(q.dot(u)/t+s.off[0],q.dot(w)/t+s.off[1]) for q in p]
            vs=[bm.verts.new(deform(q) if deform else q) for q in p]; f=bm.faces.new(vs); f.material_index=ms.index(m); f.smooth=sm
            for l,q in zip(f.loops,uv): l[L].uv=q
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        for m in ms: me.materials.append(bpy.data.materials["WT_"+m])
        o=bpy.data.objects.new(name,me); col.objects.link(o)
        if mat: o.matrix_world=mat
        return o

CROOKED=.38 # how far houses lean and wobble; 1 = the first, storybook version
def house(name,col,tiles,pos,rot,w,d,h1,h2,rh,wall,roof,paint,lean=(3,1),seed=1,front_gable=True,win=(),door=0.,chim=(.6,.3),upper=None,porch=True,timber=None,far=False):
    b=B(seed); r=random.Random(seed); j=.24 if h2 else 0; H=h1+h2; upper=upper or wall; timber=(seed%3==0) if timber is None else timber; wb="wood_bare"
    def walls(hw,hd,z0,z1,m,n):
        for k in range(n):
            a,c=z0+(z1-z0)*k/n,z0+(z1-z0)*(k+1)/n
            for O,U,N,e in (((0,-hd,0),(1,0,0),(0,-1,0),hw),((0,hd,0),(-1,0,0),(0,1,0),hw),((hw,0,0),(0,1,0),(1,0,0),hd),((-hw,0,0),(0,-1,0),(-1,0,0),hd)):
                O,U=V(O),V(U)
                for q in (-1,0): b.face([O+U*e*q+Z*a,O+U*e*(q+1)+Z*a,O+U*e*(q+1)+Z*c,O+U*e*q+Z*c],m,N)
    hw,hd=w/2,d/2; walls(hw,hd,.0,h1,wall,2); b.box((-hw-.07,hw+.07),(-hd-.07,hd+.07),(-.4,.42),"stone"); b.box((-hw-.10,hw+.10),(-hd-.10,hd+.10),(.42,.48),"stone_light")
    uw,ud=hw+j,hd+j
    if h2: b.box((-uw-.04,uw+.04),(-ud-.04,ud+.04),(h1-.12,h1+.10),wb,()); walls(uw,ud,h1-.04,H,upper,2)
    if h2 and not far: # joist ends carrying the upper floor
        for u in range(int(w/.62)): x=-hw+.35+u*.62; b.box((x-.05,x+.05),(-ud+.02,-hd+.05),(h1-.27,h1-.12),wb,()) if x<hw-.2 else None
    if not far and not timber: # corner stones, long and short
        n=int((h1-.5)/.30)
        for k in range(n):
            z=.5+k*.30; l=.30 if k%2 else .19
            for sx in (-1,1):
                for sy in (-1,1): x0,x1=sorted((sx*(hw+.035),sx*(hw-l))); y0,y1=sorted((sy*(hd+.035),sy*(hd-(.49-l)))); b.box((x0,x1),(y0,y1),(z+.012,z+.288),"stone_light",())
    if timber and h2: # a braced frame on the upper floor
        for O,U,N,e in (((0,-ud,0),(1,0,0),(0,-1,0),uw),((uw,0,0),(0,1,0),(1,0,0),ud),((-uw,0,0),(0,-1,0),(-1,0,0),ud)):
            for u in (-e+.09,-.02*e,e-.09): b.fbox(O,U,N,(u-.075,u+.075),(h1+.1,H),(-.02,.045),wb)
            b.fbox(O,U,N,(-e,e),(H-.16,H-.02),(-.02,.05),wb)
            for s1 in (-1,1): p,q=V(O)+V(U)*s1*(e-.12)+Z*(h1+.95),V(O)+V(U)*s1*(e-.80)+Z*(h1+.14); D=(q-p).normalized(); S=V(N).cross(D)*.06; k=V(N)*.04; b.face([p+S+k,p-S+k,q-S+k,q+S+k],wb,N); b.face([p+S,p+S+k,q+S+k,q+S],wb,S); b.face([p-S,p-S+k,q-S+k,q-S],wb,-S)
    sp,ln=(uw,ud) if front_gable else (ud,uw); M=(lambda a,c,z:V((a,c,z))) if front_gable else (lambda a,c,z:V((c,a,z)))
    S=sp+.40; Lr=ln+.36; prof=[(0,rh),(.55*S,.40*rh),(S,-.14)]; nseg=4; T=.10
    sag=lambda t:-.075*math.sin(math.pi*t)+.018*math.sin(t*7+seed)
    def slope(a): return prof[0][1]+(prof[1][1]-prof[0][1])*a/prof[1][0] if a<prof[1][0] else prof[1][1]+(prof[2][1]-prof[1][1])*(a-prof[1][0])/(prof[2][0]-prof[1][0])
    rows=1 if far else max(6,int(math.hypot(S,rh)/.34)); As=[prof[1][0],S] if far else [S*(k+1)/rows for k in range(rows)]
    for sd in (-1,1):
        for i in range(nseg):
            t0,t1=i/nseg,(i+1)/nseg; c0,c1=-Lr+2*Lr*t0,-Lr+2*Lr*t1; q=lambda a,c,t,k:M(sd*a,c,H+slope(a)+sag(t)*(1-.6*a/S)+k); a0=0
            for n_,a1 in enumerate(As): # each course of tiles laps over the one below
                lift=0 if far else .03; b.face([q(a0,c0,t0,T),q(a0,c1,t1,T),q(a1,c1,t1,T+lift),q(a1,c0,t0,T+lift)],roof,(0,0,1))
                if lift: b.face([q(a1,c0,t0,T+lift),q(a1,c1,t1,T+lift),q(a1,c1,t1,T),q(a1,c0,t0,T)],roof,M(sd,0,0))
                a0=a1
            for a0,a1 in ((0,prof[1][0]),(prof[1][0],S)):
                b.face([q(a0,c0,t0,0),q(a0,c1,t1,0),q(a1,c1,t1,0),q(a1,c0,t0,0)],wb,(0,0,-1))
                for (c,t,e,h) in ((c0,t0,i==0,-1),(c1,t1,i==nseg-1,1)):
                    if e: b.face([q(a0,c,t,-.06),q(a1,c,t,-.06),q(a1,c,t,T+.03),q(a0,c,t,T+.03)],wb,M(0,h,0))
            b.face([q(S,c0,t0,0),q(S,c1,t1,0),q(S,c1,t1,T),q(S,c0,t0,T)],wb,M(sd,0,0))
            if not far: # half-round gutter, and rafter ends under the eaves
                g=[(S+.02,-.02),(S+.04,-.085),(S+.10,-.085),(S+.12,.0)]
                for (x0,z0),(x1,z1) in zip(g,g[1:]): e=lambda x,z,c,t:M(sd*x,c,H-.14+z+sag(t)*.4+.03); b.face([e(x0,z0,c0,t0),e(x0,z0,c1,t1),e(x1,z1,c1,t1),e(x1,z1,c0,t0)],"iron",M(sd*(x0+x1-2*S-.14),0,z0+z1+.02)); 
                b.face([e(S+.12,0,c0,t0),e(S+.12,0,c1,t1),e(S+.02,-.02,c1,t1),e(S+.02,-.02,c0,t0)],"iron",(0,0,1))
        eave=lambda c:H+slope(sp)+sag((c+Lr)/(2*Lr))*(1-.6*sp/S)+.02 # the walls run on up to the underside of the roof
        for i in range(nseg): c0,c1=-ln+2*ln*i/nseg,-ln+2*ln*(i+1)/nseg; b.face([M(sd*sp,c0,H-.09),M(sd*sp,c1,H-.09),M(sd*sp,c1,eave(c1)),M(sd*sp,c0,eave(c0))],upper,M(sd,0,0))
        for h in (-1,1): z1=H+slope(.55*S)-.02; b.face([M(0,h*ln,H),M(sd*sp,h*ln,H),M(sd*sp,h*ln,H+slope(sp)-.02),M(sd*.55*S,h*ln,z1)],upper,M(0,h,0)); b.face([M(0,h*ln,H),M(sd*.55*S,h*ln,z1),M(0,h*ln,H+rh-.02)],upper,M(0,h,0))
    if not far:
        for i in range(int(2*Lr/.36)): c0=-Lr+i*.36; c1=min(Lr,c0+.375); t=(c0+Lr)/(2*Lr); zc=H+rh+sag(t)+T; k=.012*(i%2); pr=[(-.13,-.05),(-.08,.05+k),(0,.085+k),(.08,.05+k),(.13,-.05)]; [b.face([M(x0,c0,zc+y0),M(x1,c0,zc+y1),M(x1,c1,zc+y1),M(x0,c1,zc+y0)],roof,M(x0+x1,0,.1)) for (x0,y0),(x1,y1) in zip(pr,pr[1:])] # ridge tiles
    F={"f":((0,-1),(1,0),1),"b":((0,1),(-1,0),1),"r":((1,0),(0,1),0),"l":((-1,0),(0,-1),0)}
    def frame(fc,z):
        n,u,k=F[fc]; e=(hd,hw)[1-k]+(j if z>h1 else 0); return V((n[0]*e,n[1]*e,0)),V((*u,0)),V((*n,0))
    for (fc,u,z,ww,wh,sh,fl) in win:
        O,U,N=frame(fc,z); O=O+U*u; a=ww/2; bx=lambda x0,x1,z0,z1,n0,n1,m,skip=("back",): b.fbox(O,U,N,(x0,x1),(z0,z1),(n0,n1),m,skip); t=.07
        bx(-a-t,-a,z-.02,z+wh+t,-.02,.075,wb); bx(a,a+t,z-.02,z+wh+t,-.02,.075,wb); bx(-a,a,z+wh,z+wh+t,-.02,.075,wb); bx(-a-.16,a+.16,z+wh+t,z+wh+t+.13,-.02,.06,"stone_light")
        p=[O+U*x+Z*y+N*.012 for x,y in ((-a,z),(a,z),(a,z+wh),(-a,z+wh))]; b.face(p,"window",N,[(0,0),(1,0),(1,1),(0,1)])
        if not far: bx(-.022,.022,z,z+wh,.012,.05,"cloth"); [bx(-a,a,z+wh*k-.016,z+wh*k+.016,.012,.042,"cloth") for k in (.36,.70)]; [bx(s1*a-(.03 if s1>0 else 0),s1*a+(0 if s1>0 else .03),z,z+wh,.012,.05,"cloth") for s1 in (-1,1)]
        if sh:
            for sgn in (-1,1):
                k=r.uniform(-.012,.012); x0=sgn*(a+.085); x1=sgn*(a+.085+ww*.48); x0,x1=min(x0,x1),max(x0,x1); z0,z1=z-.03+k,z+wh+.05+k; bx(x0,x1,z0,z1,-.02,.045,paint)
                if not far: # raised stiles and rails
                    bx(x0,x0+.06,z0,z1,.045,.068,paint); bx(x1-.06,x1,z0,z1,.045,.068,paint); [bx(x0+.06,x1-.06,q0,q0+.08,.045,.066,paint) for q0 in (z0,(z0+z1)/2-.04,z1-.08)]
        if fl:
            bx(-a-.10,a+.10,z-.30,z-.09,-.02,.24,paint); bx(-a-.12,a+.12,z-.11,z-.075,-.02,.26,paint)
            for q in range(6): b.blob(O+U*((q-2.5)/3.0*a)+Z*(z-.03+.03*(q%2))+N*.13,.115,"flower" if q%2 else "leaves",1,seed+q)
        else: bx(-a-.13,a+.13,z-.10,z-.02,-.02,.13,"stone_light",("back",))
    O,U,N=frame("f",0); O=O+U*(door or 0)
    if door is not None:
        bx=lambda x0,x1,z0,z1,n0,n1,m,skip=("back",): b.fbox(O,U,N,(x0,x1),(z0,z1),(n0,n1),m,skip)
        bx(-.62,-.48,.12,2.08,-.02,.12,"stone_light"); bx(.48,.62,.12,2.08,-.02,.12,"stone_light"); bx(-.72,.72,2.08,2.30,-.02,.14,"stone_light")
        for k in range(5): bx(-.48+.192*k+.004,-.48+.192*(k+1)-.004,.12,2.08,-.02,.045,paint)
        [bx(-.48,.30,q,q+.055,.045,.06,"iron") for q in (.42,1.62)]; bx(.32,.38,.98,1.10,.045,.085,"iron"); bx(-.74,.74,-.3,.12,0,.46,"stone_light")
    porch=porch and door is not None
    q=lambda x,n,z:O+U*x+N*n+Z*z
    if porch:
        for k in range(3): n0,n1=.25*k,.25*(k+1); z0,z1=2.78-.36*n0/.75,2.78-.36*n1/.75; b.face([q(-.95,n0,z0),q(.95,n0,z0),q(.95,n1,z1+.035),q(-.95,n1,z1+.035)],roof,(0,0,1)); b.face([q(-.95,n1,z1+.035),q(.95,n1,z1+.035),q(.95,n1,z1),q(-.95,n1,z1)],roof,N)
        b.face([q(-.95,0,2.72),q(.95,0,2.72),q(.95,.75,2.36),q(-.95,.75,2.36)],wb,(0,0,-1)); b.face([q(-.95,.75,2.36),q(.95,.75,2.36),q(.95,.75,2.45),q(-.95,.75,2.45)],wb,N)
        for s1 in (-1,1): b.face([q(s1*.95,0,2.72),q(s1*.95,.75,2.36),q(s1*.95,.75,2.45),q(s1*.95,0,2.82)],wb,U*s1); b.fbox(O,U,N,(s1*.82-.04,s1*.82+.04),(2.30,2.40),(0,.68),wb,()); b.fbox(O,U,N,(s1*.82-.035,s1*.82+.035),(1.95,2.32),(0,.09),wb,())
    cx,cy=chim[0]*sp,chim[1]*ln; p=M(cx,cy,0); ct=H+rh+.45
    b.box((p.x-.27,p.x+.27),(p.y-.27,p.y+.27),(H+.1,ct),"stone"); b.box((p.x-.33,p.x+.33),(p.y-.33,p.y+.33),(ct-.20,ct-.12),"stone_light",()); b.box((p.x-.33,p.x+.33),(p.y-.33,p.y+.33),(ct,ct+.08),"stone_light",())
    if not far: [b.lathe([(.10,ct+.08,"roof_terracotta"),(.085,ct+.36,"roof_terracotta"),(.105,ct+.38,"roof_terracotta"),(.06,ct+.38,"iron"),(0,ct+.3,"iron")],8,(p.x+x,p.y)) for x in (-.13,.13)]
    lx,ly=(math.tan(math.radians(q*CROOKED)) for q in lean); K=CROOKED
    def deform(p):
        z=max(p.z,0); a=z*.011*K*(1 if seed%2 else -1); x=p.x*math.cos(a)-p.y*math.sin(a); y=p.x*math.sin(a)+p.y*math.cos(a)
        return V((x+z*lx+K*.13*(math.sin(z*.75+seed)-math.sin(seed)),y+z*ly+K*.07*(math.sin(z*.9+seed*2)-math.sin(seed*2)),p.z+K*.03*math.sin(p.x*1.3+seed)*min(z,2)))
    return b.done(name,col,tiles,deform,Matrix.Translation(V((*pos,0))[:3])@Matrix.Rotation(math.radians(rot),4,'Z'))

def crate(b,c,s,rot,m="wood_green"):
    R=Matrix.Rotation(math.radians(rot),3,'Z'); c=V(c); h=s/2; i=h*.76; k=h*.88; T=lambda p:c+R@(V(p)*1)+Z*h
    for U,N,W in (((1,0,0),(0,-1,0),Z),((0,1,0),(1,0,0),Z),((-1,0,0),(0,1,0),Z),((0,-1,0),(-1,0,0),Z),((1,0,0),(0,0,1),V((0,1,0)))):
        U,N=V(U),V(N); q=lambda u,w,n:T(U*u+W*w+N*n); o=[(-1,-1),(1,-1),(1,1),(-1,1)]
        for a in range(4):
            e=(a+1)%4; A,E=o[a],o[e]; b.face([q(A[0]*h,A[1]*h,h),q(E[0]*h,E[1]*h,h),q(E[0]*i,E[1]*i,h),q(A[0]*i,A[1]*i,h)],m,R@N)
            b.face([q(A[0]*i,A[1]*i,h),q(E[0]*i,E[1]*i,h),q(E[0]*i,E[1]*i,k),q(A[0]*i,A[1]*i,k)],"wood_bare",R@-(U*(A[0]+E[0])+W*(A[1]+E[1])))
        b.face([q(x*i,y*i,k) for x,y in o],m,R@N)
        if N.z<.5: b.face([q(-i,-i,k+.03),q(-i,-i*.6,k+.03),q(i,i,k+.03),q(i,i*.6,k+.03)],m,R@N)

def tree(name,col,tiles,pos,s=1.,seed=3):
    b=B(seed); pts=[(0,0,-.3,.55),(.06,0,.5,.36),(.22,.05,1.5,.28),(.12,.1,2.6,.24),(.3,.1,3.6,.14)]
    def limb(pts,n=7):
        for (x0,y0,z0,r0),(x1,y1,z1,r1) in zip(pts,pts[1:]):
            for i in range(n):
                a,c=i*math.tau/n,(i+1)*math.tau/n; p=[(x0+r0*math.cos(a),y0+r0*math.sin(a),z0),(x0+r0*math.cos(c),y0+r0*math.sin(c),z0),(x1+r1*math.cos(c),y1+r1*math.sin(c),z1),(x1+r1*math.cos(a),y1+r1*math.sin(a),z1)]
                b.face(p,"wood_bare",(math.cos((a+c)/2),math.sin((a+c)/2),0),smooth=True)
    limb(pts); limb([(.2,.05,1.7,.15),(1.0,-.2,2.7,.12),(1.5,-.3,3.5,.06)],5); limb([(.15,.05,2.0,.14),(-.8,.1,3.0,.1),(-1.2,.1,3.6,.05)],5)
    limb([(.25,.1,2.6,.12),(.5,.7,3.5,.08),(.7,1.0,4.2,.04)],5); limb([(.2,.05,2.4,.11),(-.1,-.8,3.3,.07),(-.2,-1.1,3.9,.04)],5)
    r=random.Random(seed*7); core=[(.05,.1,4.55,1.35),(.9,-.1,4.05,1.0),(-.85,.1,4.0,1.0)]; n=17
    for i in range(n): u=1-1.52*(i+.5)/n; t=i*2.39996+seed; q=math.sqrt(max(0,1-u*u)); core.append((.05+1.72*q*math.cos(t)*r.uniform(.86,1.1),1.55*q*math.sin(t)*r.uniform(.86,1.1),4.45+1.42*u*r.uniform(.9,1.1),r.uniform(.50,.82)))
    for i,(x,y,z,q) in enumerate(core): b.blob((x,y,z),q,"leaves",2,seed+i,(1.08,1.05,.80),.42)
    return b.done(name,col,tiles,None,Matrix.Translation(V((*pos,0)))@Matrix.Scale(s,4))

def materials(P,only=None):   # only: names that get a painted image; the rest are bare, and the page fills them in by name
    for n,(fn,_) in P.TEX.items():
        if only is not None and n not in only:
            m=bpy.data.materials.get('WT_'+n) or bpy.data.materials.new('WT_'+n); m.use_backface_culling=n!='paper'; continue
        nm="WT_"+n; im=bpy.data.images.get(nm)
        if im: bpy.data.images.remove(im)
        a=fn(); im=bpy.data.images.new(nm,P.P,P.P,alpha=True); im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
        m=bpy.data.materials.get(nm) or bpy.data.materials.new(nm); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
        o=nt.nodes.new("ShaderNodeOutputMaterial"); b=nt.nodes.new("ShaderNodeBsdfPrincipled"); t=nt.nodes.new("ShaderNodeTexImage"); t.image=im
        b.inputs["Roughness"].default_value=1; b.inputs["Specular IOR Level"].default_value=0; nt.links.new(t.outputs[0],b.inputs["Base Color"]); nt.links.new(b.outputs[0],o.inputs[0]); m.use_backface_culling=n!="paper"
def preview():   # Blender-only look: composite ink and tint recesses. Run after export.
    for m in bpy.data.materials:
        if not m.name.startswith("WT_"): continue
        nt=m.node_tree; b=next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED"); t=next(n for n in nt.nodes if n.type=="TEX_IMAGE")
        if m.name=='WT_paper':
            b.inputs['Base Color'].default_value=(0,0,0,1); nt.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.93; [nt.links.remove(l) for l in list(b.inputs['Base Color'].links)]; continue
        k=nt.nodes.new("ShaderNodeMix"); k.data_type='RGBA'; k.inputs[6].default_value=(.013,.0097,.008,1); nt.links.new(t.outputs[1],k.inputs[0]); nt.links.new(t.outputs[0],k.inputs[7])
        c=nt.nodes.new("ShaderNodeVertexColor"); c.layer_name="AO"; g=nt.nodes.new("ShaderNodeMix"); g.data_type='RGBA'; g.inputs[6].default_value=(.10,.085,.21,1); g.inputs[7].default_value=(1,1,1,1); nt.links.new(c.outputs[0],g.inputs[0])
        u=nt.nodes.new("ShaderNodeMix"); u.data_type='RGBA'; u.blend_type='MULTIPLY'; u.inputs[0].default_value=1; nt.links.new(k.outputs[2],u.inputs[6]); nt.links.new(g.outputs[2],u.inputs[7]); nt.links.new(u.outputs[2],b.inputs["Base Color"])
def bake_ao(objs,rays=28,dist=2.2):
    vs,fs=[],[]
    for o in objs:
        if o.name in ('Path','ArchPage') or o.name.startswith('Floor'): continue
        k=len(vs); vs+= [o.matrix_world@v.co for v in o.data.vertices]; fs+=[[i+k for i in p.vertices] for p in o.data.polygons]
    T=BVHTree.FromPolygons(vs,fs); rnd=random.Random(1); D=[]
    while len(D)<rays:
        d=V((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); D.append(d)
    for o in objs:
        me=o.data; a=me.color_attributes.new("AO",'BYTE_COLOR','CORNER'); mw=o.matrix_world; R=mw.to_3x3().normalized(); me.color_attributes.active_color=a; memo={}
        for p in me.polygons:
            c=mw@p.center
            for li in p.loop_indices:
                n=(R@(me.corner_normals[li].vector)).normalized(); q=mw@me.vertices[me.loops[li].vertex_index].co; q=q+(c-q)*.06+n*.05; h=0
                for d in D:
                    e=(d+n*1.02).normalized(); x=T.ray_cast(q,e,dist)
                    if x[0] is not None: h+=1-x[3]/dist*.6
                v=max(.12,1-h/rays*1.25); 
                memo.setdefault(me.loops[li].vertex_index if p.use_smooth else -li-1,[]).append((li,v))
        for g in memo.values():
            v=1. if o.name=='ArchPage' else sum(x[1] for x in g)/len(g)
            for li,_ in g: a.data[li].color=(v,v,v,1)
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
