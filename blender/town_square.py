"""Step 1: town square. Run inside Blender; builds its own scene and leaves other scenes alone."""
import bpy, sys, math, random, importlib, os
from mathutils import Vector as V, Matrix, noise
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,ROOT+"/blender")
import paint, kit; importlib.reload(paint); importlib.reload(kit); from kit import *
NAME="TownSquare"; T={k:v[1] for k,v in paint.TEX.items()}
old=bpy.data.scenes.get(NAME)
if old:
    for o in list(old.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    sc=old
else: sc=bpy.data.scenes.new(NAME)
(bpy.context.window or bpy.context.window_manager.windows[0]).scene=sc; col=sc.collection; materials(paint)
# ---------- land ----------
PATH=[(1.2,-26),(1.6,-16),(.4,-10),(.9,-4.8),(2.2,1.5),(2.7,6),(2.6,11),(3.2,17),(7,26),(5,38)]
def land(x,y):
    d=math.hypot(x/1.15,(y-1)); k=min(1,max(0,(d-15)/16)); k=k*k*(3-2*k); return k*(1.5*noise.noise(V((x*.045,y*.045,1)))+max(0,abs(x)-22)*.10+max(0,y-20)*.035)-.02
g=B(); xs=[-70,-50,-36,-28,-22,-18,-15,-12.5,-10,-7.5,-5,-2.5,0,2.5,5,7.5,10,12.5,15,18,22,28,36,50,70]; ys=[-30,-24,-19,-15,-12,-9,-6,-3,0,3,6,9,11,13,16,20,25,31,38,47]
for i in range(len(xs)-1):
    for j in range(len(ys)-1): g.face([(x,y,land(x,y)) for x,y in ((xs[i],ys[j]),(xs[i+1],ys[j]),(xs[i+1],ys[j+1]),(xs[i],ys[j+1]))],"grass",(0,0,1),smooth=True)
g.done("Meadow",col,T)
p=B(); FX,FY=-1.9,1.8; pts=[]; rnd=random.Random(4)
for a,b in zip(PATH,PATH[1:]):
    n=max(2,int(math.dist(a,b)/1.6)); pts+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
for _ in range(3): pts=[pts[0]]+[tuple((pts[i-1][k]+2*pts[i][k]+pts[i+1][k])/4 for k in (0,1)) for i in range(1,len(pts)-1)]+[pts[-1]]
ed=[]
for i,(x,y) in enumerate(pts):
    a,b=pts[max(0,i-1)],pts[min(len(pts)-1,i+1)]; t=V((b[0]-a[0],b[1]-a[1])).normalized(); w=1.3; e=[]
    for s in (1,0,-1): r=w+rnd.uniform(-.16,.2); q=(x-t.y*r*s,y+t.x*r*s); h=land(*q)+.05+(.05 if s==0 else 0); k=min(1,max(0,(y-8.2)/1.4)); e.append((*q,h*(1-k)+.012*k)) # settles flat before the arch
    ed.append(e)
for a,b in zip(ed,ed[1:]):
    for k in (0,1): p.face([a[k],a[k+1],b[k+1],b[k]],"cobble",(0,0,1),smooth=True)
n=26; R=[4.9+rnd.uniform(-.3,.3) for _ in range(n)]
for i in range(n):
    a,b=i*math.tau/n,(i+1)*math.tau/n; q=lambda r,t,z:(FX+r*math.cos(t),FY+r*math.sin(t),z); k=(i+1)%n
    p.face([q(R[i],a,.07),q(R[k],b,.07),q(2.0,b,.13),q(2.0,a,.13)],"cobble",(0,0,1),smooth=True)
[p.face([(1.2,a,h),(4.0,a,h),(4.0,c,g),(1.2,c,g)],"cobble",(0,0,1)) for a,h,c,g in ((10.0,.10,10.8,.02),(10.8,.02,11.4,.02))]; print("land at the arch",[round(land(x,11),3) for x in (1.6,2.6,3.6)]) # stone underfoot, sloping down to meet the paving beyond the arch
p.done("Path",col,T)
def ridge(name,y0,depth,h,m,seed,span=95,n=20):
    b=B(seed); hh=lambda x:h*(.62+.62*noise.noise(V((x*.028,seed*5.3,0)))+.16*noise.noise(V((x*.09,seed*2.1,4)))+.25*min(1,abs(x)/70)); rows=[(0,-.12),(.35,.45),(.7,.86),(1,1.0),(1.4,.9)]
    f=lambda x,r:(x,y0+depth*r[0]+abs(x)*-.12,max(-.5,hh(x)*r[1]))
    X=[-span+2*span*i/n for i in range(n+1)]
    for i in range(n):
        for a,c in zip(rows,rows[1:]): b.face([f(X[i],a),f(X[i+1],a),f(X[i+1],c),f(X[i],c)],m,(0,-.3,1),smooth=True)
    b.done(name,col,T); return lambda x,k=.5:(x,y0+depth*k-abs(x)*.12,hh(x)*(.45+(k-.35)*1.17))
h1=ridge("Hills_near",40,16,11,"hill",1); h2=ridge("Hills_mid",66,22,20,"hill_far",2); ridge("Mountains",105,30,32,"mountain",3,150,18)
c=B(9)
for x,k,s in ((-34,.5,1.2),(-30,.62,1),(-26,.45,1.3),(-9,.6,1.1),(-6,.5,1.4),(9,.55,1.1),(12,.65,1.3),(27,.5,1.4),(31,.6,1.1),(36,.45,1.2)):
    a=h1(x,k); c.lathe([(1.0*s,a[2]-.5,"leaves"),(.9*s,a[2]+1.6*s,"leaves"),(0,a[2]+5.2*s,"leaves")],6,(a[0],a[1]),True)
c.done("Cypresses",col,T)
# ---------- houses ----------
W=lambda f,u,z,w=.85,h=1.15,sh=1,fl=0:(f,u,z,w,h,sh,fl)
house("House_1",col,T,(-10.2,-1.6),62,5.0,5.2,2.8,2.3,2.7,"plaster_ochre","roof_terracotta","wood_teal",(-3.2,1.2),1,True,[W("f",1.35,1.05,.8,1.05),W("f",-1.25,3.45,fl=1),W("f",1.25,3.45,fl=1),W("f",0,5.35,.62,.8,0),W("l",0,3.45),W("r",.9,3.45),W("r",-1.1,1.1)],-1.0,(.55,.35))
house("House_2",col,T,(-9.0,7.0),34,4.4,4.6,3.0,2.2,2.5,"plaster_cream","roof_teal","wood_red",(4.2,-1),2,False,[W("f",-1.15,1.1),W("f",-1.1,3.6,fl=1),W("f",1.1,3.6),W("r",0,3.6),W("r",0,1.1)],.95,(-.5,-.4))
house("House_3",col,T,(-3.6,12.6),6,4.6,4.4,2.8,2.6,2.9,"plaster_blush","roof_terracotta","wood_green",(-2.4,.8),3,True,[W("f",-1.2,1.1),W("f",-1.15,3.6,fl=1),W("f",1.15,3.6),W("f",0,5.75,.6,.8,0),W("r",0,3.6)],.9,(-.6,.2),"plaster_cream")
house("House_4",col,T,(10.0,9.0),-34,4.8,4.6,2.7,2.4,2.8,"plaster_ochre","roof_teal","wood_red",(3.4,-1.2),4,True,[W("f",1.3,1.05),W("f",-1.2,3.4,fl=1),W("f",1.2,3.4),W("f",0,5.35,.6,.8,0),W("l",0,3.4),W("l",0,1.1)],-.95,(.6,.1),"plaster_blush")
house("House_5",col,T,(11.0,-.6),-60,5.4,4.8,3.2,0,2.9,"plaster_cream","roof_terracotta","wood_teal",(-4.0,1),5,False,[W("f",-1.9,1.1,.8,1.15,0),W("f",1.9,1.1,.8,1.15,0),W("l",0,1.2),W("r",0,1.2)],None,(.3,-.5))
# ---------- wall and archway ----------
w=B(7); AX,AY=2.6,11.0; TH=.45; rnd=random.Random(2)
def wallrun(x0,x1,h,y=AY):
    n=max(2,int(abs(x1-x0)/1.2)); X=[x0+(x1-x0)*i/n for i in range(n+1)]; H=[h+rnd.uniform(-.16,.16) for _ in X]
    for i in range(n):
        a,b,ha,hb=X[i],X[i+1],H[i],H[i+1]
        for zz in ((-.3,.5),(.5,1)):
            la=lambda k,hh:(k if k<=0 else 0) if k<0 else hh*k
            for s in (-1,1): w.face([(a,y+s*TH,la(zz[0],ha)),(b,y+s*TH,la(zz[0],hb)),(b,y+s*(TH-.05),la(zz[1],hb)),(a,y+s*(TH-.05),la(zz[1],ha))],"stone",(0,s,0))
        for z0,z1,o in ((0,.2,.12),):
            q=lambda x,hh,s,z:(x,y+s*(TH+o),hh+z)
            w.face([q(a,ha,-1,z1),q(b,hb,-1,z1),q(b,hb,1,z1),q(a,ha,1,z1)],"stone",(0,0,1))
            for s in (-1,1): w.face([q(a,ha,s,z0),q(b,hb,s,z0),q(b,hb,s,z1),q(a,ha,s,z1)],"stone",(0,s,0)); w.face([q(a,ha,s,z0),q(b,hb,s,z0),(b,y+s*(TH-.06),hb),(a,y+s*(TH-.06),ha)],"stone",(0,0,-1))
wallrun(-1.6,AX-2.0,3.5); wallrun(AX+2.0,8.6,3.5)
G=.7; gw,gh=2.05,4.45; ow=1.1; spring=1.9; na=10
arc=[(ow*math.cos(math.pi*i/na),spring+ow*math.sin(math.pi*i/na)) for i in range(na+1)]
def outer(x,z):
    dx,dz=x,z-spring; t=min(gw/abs(dx) if abs(dx)>1e-6 else 99,(gh-spring)/dz if dz>1e-6 else 99); return (dx*t,spring+dz*t)
for s in (-1,1):
    y=AY+s*G
    for sx in (-1,1): w.face([(AX+sx*ow,y,-.3),(AX+sx*gw,y,-.3),(AX+sx*gw,y,spring),(AX+sx*ow,y,spring)],"stone",(0,s,0))
    for i in range(na):
        a,b=arc[i],arc[i+1]; oa,ob=outer(*a),outer(*b); q=[a,b,ob,oa]
        w.face([(AX+x,y,z) for x,z in q],"stone",(0,s,0))
        if abs(abs(oa[0])-gw)<1e-4 and abs(ob[1]-gh)<1e-4 and abs(ob[0])<gw-1e-4: w.face([(AX+oa[0],y,oa[1]),(AX+gw,y,gh),(AX+ob[0],y,ob[1])],"stone",(0,s,0))
        if abs(abs(ob[0])-gw)<1e-4 and abs(oa[1]-gh)<1e-4 and abs(oa[0])<gw-1e-4: w.face([(AX+oa[0],y,oa[1]),(AX-gw,y,gh),(AX+ob[0],y,ob[1])],"stone",(0,s,0))
for i in range(na): a,b=arc[i],arc[i+1]; w.face([(AX+a[0],AY-G,a[1]),(AX+b[0],AY-G,b[1]),(AX+b[0],AY+G,b[1]),(AX+a[0],AY+G,a[1])],"stone",(-a[0]-b[0],0,2*spring-a[1]-b[1]-.01))
for sx in (-1,1):
    w.face([(AX+sx*ow,AY-G,-.3),(AX+sx*ow,AY+G,-.3),(AX+sx*ow,AY+G,spring),(AX+sx*ow,AY-G,spring)],"stone",(-sx,0,0)); w.face([(AX+sx*gw,AY-G,-.3),(AX+sx*gw,AY+G,-.3),(AX+sx*gw,AY+G,gh),(AX+sx*gw,AY-G,gh)],"stone",(sx,0,0))
nv=9
for i in range(nv):   # chunky arch stones
    a0,a1=math.pi*(i+.03)/nv,math.pi*(i+.97)/nv; r1=1.62+(.16 if i==nv//2 else rnd.uniform(-.05,.05)); y=AY-G-.13; pt=lambda r,t,yy:(AX+r*math.cos(t),yy,spring+r*math.sin(t)); r0=ow
    q=[(r0,a0),(r1,a0),(r1,a1),(r0,a1)]; w.face([pt(*k,y) for k in q],"stone_light",(0,-1,0)); cm=V(pt((r0+r1)/2,(a0+a1)/2,y))
    for k in range(3): A,E=q[k],q[(k+1)%4]; f=[pt(*A,y),pt(*E,y),pt(*E,AY-G+.02),pt(*A,AY-G+.02)]; w.face(f,"stone",(V(f[0])+V(f[1]))/2-cm)
for i in range(na): # mortar behind the stones, and the inside of the arch carried on under them, so no light shows between
    p_=lambda i,r,y:(AX+r*math.cos(math.pi*i/na),AY-y,spring+r*math.sin(math.pi*i/na)); a=math.pi*(i+.5)/na
    w.face([p_(i,ow,G),p_(i+1,ow,G),p_(i+1,ow,G+.13),p_(i,ow,G+.13)],"stone",(-math.cos(a),0,-math.sin(a))); w.face([p_(i,ow,G+.09),p_(i+1,ow,G+.09),p_(i+1,ow+.45,G+.09),p_(i,ow+.45,G+.09)],"stone",(0,-1,0))
for sx in (-1,1): w.box(tuple(sorted((AX+sx*ow,AX+sx*(ow+.56)))),(AY-G-.16,AY-G+.05),(spring-.22,spring),"stone_light",())
e=.35; zr=gh+1.15   # little tiled roof on the gate
for s in (-1,1): 
    for i in range(3):
        x0,x1=AX-gw-e+(2*gw+2*e)*i/3,AX-gw-e+(2*gw+2*e)*(i+1)/3; sg=lambda x:-.1*math.cos((x-AX)/(gw+e)*math.pi/2)
        w.face([(x0,AY,zr+sg(x0)),(x1,AY,zr+sg(x1)),(x1,AY+s*(G+e),gh-.05+sg(x1)*.4),(x0,AY+s*(G+e),gh-.05+sg(x0)*.4)],"roof_terracotta",(0,0,1)); w.face([(x0,AY,zr+sg(x0)-.14),(x1,AY,zr+sg(x1)-.14),(x1,AY+s*(G+e),gh-.17+sg(x1)*.4),(x0,AY+s*(G+e),gh-.17+sg(x0)*.4)],"wood_bare",(0,0,-1))
        w.face([(x0,AY+s*(G+e),gh-.17+sg(x0)*.4),(x1,AY+s*(G+e),gh-.17+sg(x1)*.4),(x1,AY+s*(G+e),gh-.05+sg(x1)*.4),(x0,AY+s*(G+e),gh-.05+sg(x0)*.4)],"wood_bare",(0,s,0))
for sx in (-1,1):
    w.face([(AX+sx*gw,AY-G,gh),(AX+sx*gw,AY+G,gh),(AX+sx*gw,AY,zr-.2)],"stone",(sx,0,0)); X=AX+sx*(gw+e)
    for s in (-1,1): w.face([(X,AY,zr),(X,AY+s*(G+e),gh-.05),(X,AY+s*(G+e),gh-.17),(X,AY,zr-.14)],"wood_bare",(sx,0,0))
w.done("Wall",col,T)
# ---------- the west gate: shut until the way round leads back to it ----------
import places as PL
bk=B(9); PL.put(bk,PL.archway(1.1,1.9,2.05,4.2,.7,"roof_terracotta"),PL.at(-10.4,-7.2,0,90)); PL.wallrun(bk,(-10.5,-5.2),(-10.7,-4.3),2.2,.32,61); PL.wallrun(bk,(-10.4,-9.2),(-10.1,-11.6),1.9,.3,62); PL.lychgate(bk,PL.at(1.6,-16.1,.04)); bk.done("West_gate",col,T)
wp=B(6); PL.ribbon(wp,[(-12.2,-7.2),(-9.9,-7.2),(-7.6,-7.1),(-4.6,-6.0),(-1.6,-5.5),(.6,-5.2)],1.05,lambda x,y:-.03 if x<-9 else -.02,"cobble",.05,.14,8,1.3,.02); PL.ribbon(wp,[(5.0,-1.9),(7.0,-2.2),(8.95,-1.85)],.8,lambda x,y:-.02,"cobble",.05,.12,3,1.0,.02); wp.done("West_path",col,T)
dw=B(12); PL.opening(dw,PL.at(8.848,-1.8425,0,-60),1.1,2.05,.98,2.62,.3,"plaster_cream","stone_light","roof_terracotta",.55); k_=B(); k_.box((-.75,.75),(-.62,.0),(-.2,.03),"stone_light",()); k_.box((-.56,.56),(-.05,.6),(-.2,.0),"stone_light",()); PL.put(dw,k_,PL.at(8.848,-1.8425,0,-60)); PL.sign(dw,PL.at(9.55,-3.05,0,-60),"wood_red",2.55); dw.done("Bakery_door",col,T)
mk=B(8); PL.stall(mk,PL.at(5.0,-6.6,0,-58)); PL.cart(mk,PL.at(-5.5,-9.6,0,38)); PL.lamp(mk,-3.7,-7.7); PL.lamp(mk,4.0,-2.7); PL.lamp(mk,-4.9,5.6); PL.sack(mk,5.9,-8.3,0,.28,2); PL.sack(mk,6.4,-7.9,0,.24,3); PL.planter(mk,PL.at(-4.35,9.55,0,6),1.2,2); PL.planter(mk,PL.at(-7.55,-.1,0,62),1.1,4); PL.bucket(mk,-3.9,.2); PL.barrel(mk,6.9,-8.9); PL.produce(mk,PL.at(3.75,-7.9,0,20),2); PL.produce(mk,PL.at(4.3,-8.3,0,-12),1)
mk.box((4.55,4.67),(8.94,9.06),(0,2.35),"wood_bare")
for z,a in ((2.0,150),(1.70,20),(1.40,-100)): k_=B(); k_.box((0,.8),(-.03,.03),(z,z+.21),"stone_light",()); PL.put(mk,k_,PL.at(4.61,9.0,0,a))
mk.done("Market",col,T)
pg=B(); y=AY-G+.06; f=[(ow,0.02)]+arc+[(-ow,.02)]; pg.face([(AX+x,y,z) for x,z in f],"paper",(0,-1,0),[((x+ow)/(2*ow),z/(spring+ow)) for x,z in f]); pg.done("ArchPage",col,T)
# ---------- fountain ----------
f=B(5); n=12
f.lathe([(2.15,-.1,"stone"),(2.15,.24,"stone"),(1.86,.26,"stone"),(1.72,.86,"stone_light"),(1.92,.90,"stone_light"),(1.92,1.06,"stone_light"),(1.52,1.06,"stone"),(1.46,.80,"water"),(.30,.82,"water")],n,(FX,FY))
f.lathe([(.42,.6,"stone"),(.34,1.0,"stone"),(.22,1.2,"stone"),(.20,1.95,"stone"),(.34,2.05,"stone_light"),(.88,2.3,"stone_light"),(.92,2.42,"stone"),(.76,2.42,"water"),(.16,2.40,"stone"),(.13,2.75,"stone"),(.24,2.88,"stone_light"),(.17,3.08,"stone_light"),(0,3.26,"stone")],8,(FX,FY))
for k in range(5):
    a=k*math.tau/5+.35; d=V((math.cos(a),math.sin(a),0)); s=V((-d.y,d.x,0)); C=V((FX,FY,0)); P=[C+d*(.82+.42*t)+Z*(2.43+.12*t-1.72*t*t) for t in (0,.3,.55,.8,1)]
    for i,(u,v) in enumerate(zip(P,P[1:])): 
        a0,a1=.085-.006*i,.085-.006*(i+1)
        f.face([u-s*a0,u+s*a0,v+s*a1,v-s*a1],"water",d); f.face([u-s*a0,u+s*a0,v+s*a1,v-s*a1],"water",-d)
f.done("Fountain",col,T); tree("Tree",col,T,(5.9,6.6),.86,3)
# ---------- props ----------
q=B(6); crate(q,(-6.4,-3.4,0),1.0,20); crate(q,(-7.0,-2.3,0),.85,-12); crate(q,(-6.55,-3.0,1.0),.7,47); crate(q,(7.9,-3.9,0),.95,-28)
def bench(x,y,rot):
    M=Matrix.Translation(V((x,y,0)))@Matrix.Rotation(math.radians(rot),4,'Z'); k=B()
    k.box((-.95,.95),(-.24,.24),(.42,.52),"wood_teal",()); k.box((-.95,.95),(.20,.28),(.66,1.02),"wood_teal",())
    for sx in (-.75,.75): k.box((sx-.07,sx+.07),(-.2,.26),(0,.42),"stone"); k.box((sx-.05,sx+.05),(.27,.34),(.4,1.0),"wood_bare")
    for a,m,nn,uv,sm in k.f: q.face([M@v for v in a],m,M.to_3x3()@nn)
bench(5.2,2.0,-62); 
for i,(x,y,s,m) in enumerate(((-7.6,2.6,.55,"leaves"),(-6.9,3.2,.4,"flower"),(5.6,8.9,.6,"leaves"),(6.4,8.8,.42,"flower"),(-.7,9.9,.5,"leaves"),(8.6,3.4,.5,"leaves"),(-8.5,-4.7,.6,"leaves"),(9.4,-5.6,.65,"leaves"),(8.7,-6.1,.4,"flower"))): q.blob((x,y,s*.45),s,m,2 if s>.5 else 1,i,(1.1,1,.85),.3)
q.done("Props",col,T)
# ---------- finish ----------
objs=[o for o in col.objects if o.type=='MESH']; bpy.context.view_layer.update(); bake_ao(objs)
cd=bpy.data.cameras.new("PageCamera"); cam=bpy.data.objects.new("PageCamera",cd); col.objects.link(cam); cd.lens=31; cd.clip_end=400
cam.location=(.6,-21.5,6.6); cam.rotation_euler=(V((.2,4,3.1))-cam.location).to_track_quat('-Z','Y').to_euler(); sc.camera=cam
sd=bpy.data.lights.new("Sun",'SUN'); sun=bpy.data.objects.new("Sun",sd); col.objects.link(sun); sd.energy=3.7; sd.color=(1,.90,.72); sd.angle=math.radians(1.6)
sun.rotation_euler=V((.62,.52,-.62)).to_track_quat('-Z','Y').to_euler()
sc.world=bpy.data.worlds.get("WT_World") or bpy.data.worlds.new("WT_World"); nt=sc.world.node_tree if sc.world.use_nodes or not setattr(sc.world,"use_nodes",True) else None; nt.nodes.clear()
o=nt.nodes.new("ShaderNodeOutputWorld"); m=nt.nodes.new("ShaderNodeMixShader"); a=nt.nodes.new("ShaderNodeBackground"); b=nt.nodes.new("ShaderNodeBackground"); l=nt.nodes.new("ShaderNodeLightPath")
a.inputs[0].default_value=(.46,.36,.74,1); a.inputs[1].default_value=.62; b.inputs[0].default_value=(.42,.74,.88,1); nt.links.new(l.outputs[0],m.inputs[0]); nt.links.new(a.outputs[0],m.inputs[1]); nt.links.new(b.outputs[0],m.inputs[2]); nt.links.new(m.outputs[0],o.inputs[0])
sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=1920,1080
tot=0
for x in objs: t=tris(x); tot+=t; print(x.name,t,len(x.data.materials))
print("TOTAL",tot)
def export():
    for x in bpy.context.view_layer.objects: x.select_set(x in objs or x is cam)
    bpy.ops.export_scene.gltf(filepath=ROOT+"/public/models/town_square.glb",export_format='GLB',use_selection=True,use_active_scene=True,export_cameras=True,export_image_format='WEBP',export_image_quality=88,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
print('scene',bpy.context.scene.name); export(); preview(); bpy.data.libraries.write(ROOT+"/blender/town_square.blend",{sc},fake_user=True)
if not bpy.app.background: sc.render.image_settings.file_format='PNG'; sc.render.filepath=ROOT+"/shots/step1_town_square.png"; bpy.ops.render.render(write_still=True); print("GLB MB",os.path.getsize(ROOT+"/public/models/town_square.glb")/1e6)
