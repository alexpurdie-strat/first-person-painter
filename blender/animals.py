"""The cat, three birds and a koi, at life size. blender -b --factory-startup --python blender/animals.py
Each faces -Y with its feet at the origin. Color is painted per vertex (_tint); _limb says what moves; _fold holds a bird's folded wings."""
import bpy, math, random, os
from mathutils import Vector as V, noise, Matrix
from mathutils.bvhtree import BVHTree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
hx=lambda h:V([int(h[i:i+2],16)/255 for i in (0,2,4)]); S=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a)))); mix=lambda a,b,k:a.lerp(b,min(1,max(0,k))); N=lambda p,f,s=0:noise.noise(V((p[0]*f+s,p[1]*f-s,p[2]*f+s*.5)))
def spline(pts,n):
    q=[V(p) if len(p)==3 else p for p in pts]; pts=[list(p) for p in pts]; k=len(pts[0]); q=[[2*a-b for a,b in zip(pts[0],pts[1])]]+pts+[[2*a-b for a,b in zip(pts[-1],pts[-2])]]; o=[]
    for i in range(n): t=i/(n-1)*(len(pts)-1); j=min(int(t),len(pts)-2); f=t-j; a,b,c,d=q[j:j+4]; o.append([.5*(2*b[m]+(c[m]-a[m])*f+(2*a[m]-5*b[m]+4*c[m]-d[m])*f*f+(3*b[m]-a[m]-3*c[m]+d[m])*f**3) for m in range(k)])
    return o
class Sculpt:
    """Overlapping lumps, melted into one skin."""
    def __init__(s): s.v=[]; s.f=[]
    def lump(s,c,r,rot=None):
        import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1); r=V(r) if not isinstance(r,(int,float)) else V((r,r,r)); k=len(s.v); M=rot or Matrix()
        for v in bm.verts: s.v.append(V(c)+(M.to_3x3()@V((v.co.x*r.x,v.co.y*r.y,v.co.z*r.z))))
        s.f+=[[k+v.index for v in f.verts] for f in bm.faces]; bm.free()
    def limb(s,pts,n=14): [s.lump(p[:3],p[3]) for p in spline(pts,n)]
    def melt(s,voxel,smooth,ratio):
        me=bpy.data.meshes.new("m"); me.from_pydata(s.v,[],s.f); o=bpy.data.objects.new("m",me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
        m=o.modifiers.new("r",'REMESH'); m.mode='VOXEL'; m.voxel_size=voxel; m=o.modifiers.new("s",'SMOOTH'); m.factor=.5; m.iterations=smooth; m=o.modifiers.new("d",'DECIMATE'); m.ratio=ratio; m=o.modifiers.new("t",'TRIANGULATE')
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v=[x.co.copy() for x in e.vertices]; f=[list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return v,f
class Animal:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.l=[]; s.g=[]; s.w=[]; s.n=0
    def add(s,v,f,color,limb=lambda p:(0,0),fold=None):
        k=len(s.v); s.n+=1; v=[V(p) for p in v]; s.v+=v; s.f+=[[k+i for i in q] for q in f]; s.c+=[color(p) if callable(color) else color for p in v]; s.l+=[limb(p) for p in v]; s.g+=[s.n]*len(v); s.w+=[V(q) for q in fold] if fold else [p.copy() for p in v]
    def ball(s,c,r,color,n=12,limb=lambda p:(0,0),rot=None,fold=None):
        r=V((r,r,r)) if isinstance(r,(int,float)) else V(r); v=[]; f=[]; m=n*2; R=(rot or Matrix()).to_3x3()
        for i in range(n+1):
            for j in range(m): a,b=math.pi*i/n,math.tau*j/m; v.append(V(c)+R@V((r.x*math.sin(a)*math.cos(b),r.y*math.sin(a)*math.sin(b),r.z*math.cos(a))))
        for i in range(n):
            for j in range(m): f.append([i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m])
        s.add(v,f,color,limb,[fold(p) for p in v] if fold else None)
    def tube(s,pts,color,n=10,m=8,limb=lambda p:(0,0),fold=None):
        P=spline(pts,n); v=[]; f=[]
        for i,p in enumerate(P):
            d=(V(P[min(n-1,i+1)][:3])-V(P[max(0,i-1)][:3])).normalized(); u=d.cross(V((0,0,1)) if abs(d.z)<.9 else V((1,0,0))).normalized(); w=d.cross(u); v+=[V(p[:3])+(u*math.cos(math.tau*j/m)+w*math.sin(math.tau*j/m))*p[3] for j in range(m)]
        for i in range(n-1): f+=[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j] for j in range(m)]
        f+=[list(range(m))[::-1],[(n-1)*m+j for j in range(m)]]; s.add(v,f,color,limb,[fold(p) for p in v] if fold else None)
    def grid(s,g,color,limb=lambda p:(0,0),fold=None):
        m=len(g[0]); s.add([p for r in g for p in r],[[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(g)-1) for j in range(m-1)],color,limb,[p for r in fold for p in r] if fold else None)
    def done(s,name,reach=.09,bend=None):
        if bend: s.v=[bend(p) for p in s.v]; s.w=[bend(p) for p in s.w]
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); me.shade_smooth(); me.update(); tree=BVHTree.FromPolygons(s.w,s.f); R=random.Random(1); rays=[V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized() for _ in range(28)]
        t=me.attributes.new("_tint",'FLOAT_VECTOR','POINT'); l=me.attributes.new("_limb",'FLOAT_VECTOR','POINT'); w=me.attributes.new("_fold",'FLOAT_VECTOR','POINT'); g=me.attributes.new("_group",'FLOAT','POINT')
        for i,x in enumerate(me.vertices):
            hit=tot=0
            for r in rays:
                d=r if r.dot(x.normal)>0 else -r; k=d.dot(x.normal); h=tree.ray_cast(s.w[i]+x.normal*.003,d,reach); tot+=k; hit+=k*(1-(h[3]/reach)**.8) if h[0] is not None else 0
            t.data[i].vector=s.c[i]; l.data[i].vector=(*s.l[i],max(.15,1-hit/tot)); w.data[i].vector=(s.w[i].x,s.w[i].z,-s.w[i].y); g.data[i].value=s.g[i]
        o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); print("  ",name,sum(len(p.vertices)-2 for p in me.polygons),"triangles")
# ---------- cat, sitting ----------
c=Sculpt()
c.limb([(0,.075,.10,.088),(0,.05,.155,.083),(0,.005,.215,.070),(0,-.030,.265,.058),(0,-.052,.315,.046)],18)
for s in (-1,1):
    c.lump((s*.066,.045,.080),(.040,.082,.076),Matrix.Rotation(-.18*s,4,'Z')); c.limb([(s*.070,.0,.035,.026),(s*.074,-.035,.017,.017),(s*.074,-.068,.014,.015),(s*.073,-.083,.012,.013)],8)
    c.limb([(s*.042,-.028,.225,.036),(s*.042,-.050,.165,.028),(s*.037,-.064,.095,.0185),(s*.034,-.070,.045,.0158),(s*.034,-.080,.016,.0165),(s*.034,-.096,.0125,.0140)],16); [c.lump((s*.034+q*.0085,-.106,.010),(.0062,.009,.0082)) for q in (-1,0,1)]; [c.lump((s*.073+q*.0085,-.094,.010),(.0062,.009,.0082)) for q in (-1,0,1)]
    c.lump((s*.025,-.096,.362),(.026,.026,.022)); c.lump((s*.0125,-.129,.360),(.0150,.0150,.0118))
c.lump((0,-.078,.384),(.051,.050,.046)); c.lump((0,-.098,.398),(.030,.032,.026)); c.lump((0,-.121,.375),(.0125,.022,.013)); c.lump((0,-.121,.350),(.013,.012,.008)); c.lump((0,-.045,.24),(.050,.035,.075))
v,f=c.melt(.0052,5,.36)
def squat(p): # the whole cat, neck and all, settled down into itself
    x,y,z=p; k=S(.15,.33,z); n=S(.30,.345,z); g=1+.17*n; w=1+.20*S(.10,.20,z)*(1-S(.27,.33,z)); return V((x*(g if n>.01 else w),(-.075+(y+.075)*g) if n>.99 else y*w*(1-n)+n*(-.075+(y+.075)*g),z-.062*k+(z-.35)*(g-1)))
G,D,DD,CR=hx("DE9448"),hx("B2602F"),hx("8A4329"),hx("F6E8CF"); head=lambda p:(S(.300,.350,p.z),0)
def fur(p):
    x,y,z=p; h=S(.318,.345,z); k=G.copy()
    body=math.sin((y*1.0+z*.75+.012*N(p,22))*115+abs(x)*16); hoop=math.sin((z+.008*N(p,25,3))*150); leg=S(.14,.10,z)*S(-.02,-.04,y); st=mix(V((body,0,0)),V((hoop,0,0)),leg).x
    k=mix(k,D,S(.25,.70,st)*(1-h)*S(.0,.025,abs(x)+max(0,y+.02))*.85); k=mix(k,DD,S(.016,.004,abs(x))*S(.0,.05,y)*.7)
    f=S(-.06,-.10,y); m=math.sin(abs(x)*330)*S(.395,.415,z)*S(.034,.026,abs(x)); k=mix(k,D,h*S(.1,.7,m)*.95); k=mix(k,D,h*S(.35,.8,math.sin((z*1.3+abs(x)*.7)*170))*S(.026,.040,abs(x))*.75) # an M on the brow, bars on the cheeks
    muz=1-S(.7,1.25,math.sqrt((x/.030)**2+((z-.358)/.021)**2)); k=mix(k,CR,muz*S(-.095,-.115,y)); k=mix(k,CR,h*(1-S(.8,1.4,math.sqrt(((abs(x)-.024)/.0165)**2+((z-.391)/.0145)**2)))*f*.55)
    bib=S(.036,.018,abs(x)+.006*N(p,30))*S(-.050,-.068,y)*S(.35,.33,z)*S(.12,.17,z); k=mix(k,CR,bib); k=mix(k,CR,S(.034,.022,z+.004*N(p,40))*S(-.02,-.05,y)); return k*(1+.10*N(p,60,2))
a=Animal(); wk=Animal(); a.add(v,f,fur,head)
for s in (-1,1):
    B0=V((s*.0335,-.072,.418)); tip=V((s*.0460,-.070,.4745)); W=V((s*.55,-.18,-.12)).normalized(); F=V((s*.42,-1,.22)).normalized(); F=(F-W*F.dot(W)).normalized()
    out=[]; inn=[]
    for i in range(9):
        t=i/8; mid=B0.lerp(tip,t)+W*s*0; w=.0225*(1-t**1.5)+.0009; out.append([mid+W*w*math.cos(q)+F*(-.0125*(1-t)*math.sin(q)-.001) for q in [math.pi*j/10 for j in range(11)]]); inn.append([mid+W*w*.93*math.cos(q)+F*(-.0085*(1-t)*math.sin(q)+.0005) for q in [math.pi*j/10 for j in range(11)]])
    a.grid(out,lambda p:mix(G,D,S(.445,.472,p.z)),lambda p:(1,0)); a.grid(inn,lambda p,s=s:mix(hx("E8A48E"),hx("F3DCC0"),S(.010,.022,abs(p.x-s*.040)+.3*max(0,.43-p.z))),lambda p:(1,0))
    E=V((s*.0225,-.1185,.3885)); fw=V((s*.42,-1,.06)).normalized(); R=fw.to_track_quat('Y','Z').to_matrix().to_4x4()
    def eye(p,E=E,R=R): q=R.to_3x3().transposed()@(p-E); r=math.hypot(q.x,q.z); return hx("16110F") if q.y<.0052 or r>.0092 or abs(q.x)<.0021*(1-(q.z/.0085)**2 if abs(q.z)<.0085 else 0) else mix(hx("E9C24B"),hx("7E9A3E"),S(.003,.0085,r))
    a.ball(E,(.0108,.0098,.0098),eye,28,lambda p:(1,0),R); a.ball(E+fw*.0094+V((-.0030,0,.0036)),.0014,hx("FFFFFF"),5,lambda p:(1,0))
    a.tube([(s*.0010,-.1440,.3575,.0008),(s*.0060,-.1432,.3525,.0009),(s*.0135,-.1385,.3540,.0006)],hx("5A2E2C"),7,5,lambda p:(1,0))
    for q in range(4): wk.tube([(s*.017,-.137,.361-.003*q,.00055),(s*.050,-.136-.002*q,.367-.007*q,.00045),(s*.086,-.122,.366-.013*q,.0002)],hx("FBF6EA"),8,4,lambda p:(1,0))
a.ball((0,-.1455,.3705),(.0062,.0042,.0042),hx("D77F7C"),8,lambda p:(1,0)); a.tube([(0,-.1455,.3665,.0008),(0,-.1445,.3575,.0008)],hx("5A2E2C"),4,5,lambda p:(1,0))
T=[(0,.150,.045,.020),(.055,.172,.026,.0190),(.115,.130,.020,.0180),(.138,.050,.018,.0170),(.122,-.030,.0175,.0160),(.085,-.085,.0165,.0125),(.068,-.098,.0160,.006)]
a.tube(T,lambda p:mix(mix(G,D,S(.1,.5,math.sin(math.atan2(p.y-.03,p.x-.02)*13))),DD,S(-.055,-.09,p.y)),40,14,lambda p:(0,S(.05,-.10,p.y)*S(.03,.06,p.x))); a.done("cat",.09,squat); wk.done("whiskers",.02,squat)
# ---------- birds ----------
def bird(name,size,back,breast,capc,wingc,tipc,beak,leg,tail=1.,neck=1.,bar=None,bk=1.):
    b=Sculpt(); b.lump((0,-.038,.098),(.047,.060,.049),Matrix.Rotation(-.35,4,'X')); b.lump((0,.020,.098),(.043,.066,.041),Matrix.Rotation(-.22,4,'X')); b.lump((0,.075,.090),(.024,.040,.019)); hz=.140+.040*neck; b.limb([(0,-.062,.125,.037),(0,-.082,.150,.030*(.7+.3/neck)),(0,-.090,hz,.027)],8); b.lump((0,-.094,hz+.004),(.0265,.030,.0265)); v,f=b.melt(.0045,4,.36); v=[p*size for p in v]
    def col(p):
        x,y,z=p/size; k=mix(back,breast,S(.112,.086,z+.012*N(p,40/size)+(y+.05)*-.10)); k=mix(k,capc,S(.135,.150,z)); k=mix(k,breast*.92,S(.02,.07,y)*S(.092,.080,z)); return k*(1+.12*N(p,110/size,3))
    q=Animal(); q.add(v,f,col); sz=lambda P:[V(p)*size for p in P]
    for s in (-1,1):
        O,F=[],[]; n,m=26,8
        for i in range(n+1):
            u=i/n; ro=[]; rf=[]; notch=abs(math.sin(u*math.pi*8.5))**.5
            for j in range(m+1):
                w=j/m; ch=(.098-.050*u**2)*(1+.10*notch*(u>.12)); ro.append((s*(.036+.235*u),-.055+.018*math.sin(u*3.1)*-1+.050*u*u+ch*w,.122+.016*math.sin(math.pi*w)*(1-u*.7)+.010*math.sin(u*math.pi)))
                t=(w-.32)*1.45; r=(1-.62*u**1.6); rf.append((s*(.0515*r*math.cos(t*.95)+.0020+.004*(1-u)),-.066+.205*u-.018*w*(1-u),.103+.010*u*-1+.041*r*math.sin(-t)+.016*(1-u)+ (.0025*notch*(w>.8))))
            O.append(sz(ro)); F.append(sz(rf))
        kc=[]
        for i in range(n+1):
            for j in range(m+1): u,w=i/n,j/m; k=mix(wingc,tipc,S(.55,.95,u)); k=k*(1-.22*(abs(math.sin(u*math.pi*8.5))**10)*(w>.35)); k=mix(k,bar,S(.06,.02,abs(w-.55))*S(.95,.6,u)) if bar else k; kc.append(k*(1-.10*S(.30,.42,w)*S(.55,.42,w)))
        it=iter(kc); q.grid(O,lambda p:next(it),lambda p:(0,0),F)
        up=lambda p:V((p.x,p.y,p.z)); feet=lambda P:[(x,y+.05*(z<.05)+.02,.062+.35*(z-.062)*.4,r) for x,y,z,r in P]
        def limbs(P,n,mm):
            Pd=[[c*size for c in p] for p in P]; Pu=[[c*size for c in p] for p in feet(P)]; a0=Animal(); a0.tube(Pd,leg,n,mm); a1=Animal(); a1.tube(Pu,leg,n,mm); q.add(a1.v,a1.f,leg,lambda p:(0,0),a0.v)
        limbs([(s*.018,.004,.068,.0062),(s*.019,-.004,.036,.0030),(s*.019,.002,.004,.0026)],5,6); [limbs([(s*.019,.002,.0040,.0026),(s*.019+dx,dy,.0030,.0018)],3,5) for dx,dy in ((-.012,-.022),(0,-.027),(.012,-.022),(0,.018))]
        q.ball(V((s*.0205,-.106,hz+.0085))*size,.0048*size,hx("15100E"),8); q.ball(V((s*.0243,-.1078,hz+.0104))*size,.0011*size,hx("FFFFFF"),4)
    q.tube([[c*size for c in p] for p in ((0,-.116,hz+.001,.0085),(0,-.126,hz-.001,.0062*bk),(0,-.136-.010*(bk-1),hz-.004,.0036),(0,-.143-.012*(bk-1),hz-.0075,.0009))],beak,8,8)
    for i in range(7): x=(i-3)/3; y=V((0,.078,.088+.002*(3-abs(i-3)))); g=[[(y+V(((x*.010+x*.018*t+e*(.0085+.004*t)),(.115*tail+.006*(3-abs(i-3)))*t,-.016*t-.003*abs(x))))*size for e in (-1,0,1)] for t in (0,.35,.7,.94,1)]; g[-1]=[p.lerp(g[-1][1],.45) for p in g[-1]]; q.grid(g,lambda p,x=x:mix(wingc,tipc,S(.12*size,.19*size,p.y))*(1-.12*(int(round(x*3))%2)))
    q.done(name,.04)
bird("dove",1.08,hx("A9B0C4"),hx("D9B4B6"),hx("9BA6BF"),hx("B4BACB"),hx("5B607A"),hx("4A4148"),hx("C2606A"),1.05,1.1,hx("4B4F68"))
bird("blackbird",.86,hx("3B3742"),hx("4A4450"),hx("35313C"),hx("3E3A46"),hx("26232C"),hx("E99A2E"),hx("7A5340"),1.25,.75,None,1.5)
bird("tit",.62,hx("8FA468"),hx("EFD05B"),hx("4E86BE"),hx("6493BE"),hx("3F5C86"),hx("3A3540"),hx("5E6C86"),.95,.35,hx("F4F0E2"),.8)
# ---------- koi ----------
a=Animal(); P=spline([(0,-.20,0,.006,.006),(0,-.185,.002,.026,.024),(0,-.12,.004,.043,.045),(0,-.03,.006,.047,.052),(0,.07,.005,.033,.040),(0,.15,.003,.015,.022),(0,.195,.002,.007,.018)],26); g=[[V((p[3]*math.cos(t),p[1],p[2]+p[4]*math.sin(t)))for t in [math.tau*j/18 for j in range(19)]] for p in P]
def scale(p): k=mix(hx("F8F0E4"),hx("E2602F"),S(.02,.07,N(p,11,1.7)+.10*S(-.12,-.18,p.y))); k=mix(k,hx("3A3240"),S(.20,.26,N(p,17,8))); return k*(.95+.07*math.sin(p.y*260)*math.sin(p.x*260))
bend=lambda p:(S(-.10,.24,p.y),0); a.grid(g,scale,bend); fin=hx("F3D9C8")
a.grid([[V((0,.185+.115*t,.002+e*(.010+.075*t*abs(e)**.5)-.0)) - V((0,.040*t*(1-abs(e)),0)) for e in (-1,-.6,-.25,0,.25,.6,1)] for t in (0,.33,.66,1)],lambda p:mix(fin,hx("E2602F"),S(.30,.20,p.y)*.8),bend)
a.grid([[V((0,-.05+.13*u,.050-.012*u+.040*t*(1-.6*u))) for u in (0,.25,.5,.75,1)] for t in (0,.5,1)],fin,bend)
for s in (-1,1): a.grid([[V((s*(.040+.075*t),-.105+.045*u+.045*t,-.014-.010*t+.006*u)) for u in (0,.33,.66,1)] for t in (0,.35,.7,1)],fin,bend); a.grid([[V((s*(.030+.045*t),.045+.035*u+.03*t,-.026-.006*t)) for u in (0,.5,1)] for t in (0,.5,1)],fin,bend); a.ball((s*.0265,-.168,.010),.0052,hx("17120F"),7); a.tube([(s*.012,-.194,-.006,.0022),(s*.024,-.206,-.014,.0006)],fin,4,5)
a.done("koi",.05)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=ROOT+"/public/models/animals.glb",export_format='GLB',use_selection=True,export_attributes=True,export_materials='NONE'); bpy.ops.wm.save_as_mainfile(filepath=ROOT+"/blender/animals.blend",copy=True); print("GLB MB",os.path.getsize(ROOT+"/public/models/animals.glb")/1e6)
