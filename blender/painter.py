"""The painter, seated. Run without opening Blender:  blender -b --factory-startup --python blender/painter.py
Origin: where they meet the seat. Faces -Y. Metres, adult proportions (0.93 from seat to crown)."""
import bpy, math, random, sys, os, numpy as np
from mathutils import Vector as V, noise
from mathutils.bvhtree import BVHTree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,ROOT+"/blender")
import paint as T
from paint import hx,mix,ss,vn,fbm,tone,strokes,pack,X,Y,P
# ---------- fabrics: 16 small paintings on one sheet ----------
def knit(seed,base,dark,cols,rows):
    r=np.random.RandomState(seed); fx=X*cols%1; v=abs(fx-.5)*2; fy=(Y*rows+v*.55)%1; rib=np.cos((X*cols/2)%1*math.tau)*.5+.5
    c=tone(.55+(fbm(r,4,5,4)-.5)*.7+(rib-.5)*.35-(ss(.75,1,v)*.35)-(1-ss(0,.22,fy))*.22,hx(dark),hx(base)); br=vn(r,9,9)
    ink=np.clip((.07-np.minimum(fy,1-fy))/.05,0,1)*ss(.15,.3,v)*(1-ss(.8,.95,v))*ss(.5,.68,br)*.8; return pack(c,np.maximum(ink,np.clip((v-.93)/.05,0,1)*ss(.42,.6,vn(r,7,13))*.75))
def wool(seed,base,dark):
    r=np.random.RandomState(seed); h=np.sin((X*36+abs(((Y*20)%2)-1)*2.2)*math.tau)*.5+.5; c=tone(.56+(fbm(r,3,4,5)-.5)*1.0+(h-.5)*.07+(fbm(r,40,40,2)-.5)*.2,hx(dark),hx(base)); return pack(c,strokes(r,16,.045,1.1,.9,.5,.3))
def denim(seed,base,dark):
    r=np.random.RandomState(seed); t=np.sin((X*70+Y*70)*math.tau)*.5+.5; w=fbm(r,3,3,4); c=tone(.5+(w-.5)*1.0+(t-.5)*.08,hx(dark),hx(base)); c=mix(c,hx("B9C7DC"),ss(.62,.8,w)*.35); return pack(c,strokes(r,12,.05,1.1,.2,.8,.3))
def hair(seed,base,dark):
    r=np.random.RandomState(seed); g=fbm(r,44,2,3); c=tone(.5+(g-.5)*1.5+(fbm(r,9,2,3)-.5)*.6,hx(dark),hx(base)); c=mix(c,hx("E9B77A"),ss(.62,.78,g)*.45); return pack(c,strokes(r,16,.35,1.0,math.pi/2,.05,.06))
def leather(seed,base,dark):
    r=np.random.RandomState(seed); w=fbm(r,5,5,5); c=tone(.52+(w-.5)*1.2,hx(dark),hx(base)); c=mix(c,hx("D9A066"),ss(.64,.78,w)*.4); return pack(c,strokes(r,14,.05,1.0,.5,1.2,.5))
def plain(seed,base,dark,k=.6,ink=0):
    r=np.random.RandomState(seed); return pack(tone(.58+(fbm(r,3,3,4)-.5)*k,hx(dark),hx(base)),strokes(r,ink,.05,1.0,.4,.8,.4) if ink else np.zeros((P,P)))
CELL=["coat","hat","scarf","jeans","leather","sole","skin","hair","canvas","metal","paper","bristle","wood","button","paint","dark"]
PIC=dict(coat=wool(1,"C9573C","5E2447"),hat=knit(2,"E2A93B","8A4A3E",22,26),scarf=knit(3,"3C9A97","1D4560",16,26),jeans=denim(4,"4E6C9C","26355E"),leather=leather(5,"8E5633","432437"),sole=plain(6,"D8C39C","7A6470"),
 skin=plain(7,"E9B08E","A8606A",.45),hair=hair(8,"6E3F2A","2B1A2C"),canvas=plain(9,"D9C79E","857086",.8,12),metal=plain(10,"A9B2C6","5B6285"),paper=plain(11,"FBF6E8","C9BCC4",.3),bristle=hair(12,"B9783F","5B3130"),wood=plain(13,"2C8C8C","173F5C",.8),button=plain(14,"E8D3A2","8F6A52"),paint=plain(15,"E8694A","9C3048"),dark=plain(16,"3A302B","231A20"))
sheet=np.zeros((P*4,P*4,4),np.float32)
for i,k in enumerate(CELL): sheet[(i//4)*P:(i//4+1)*P,(i%4)*P:(i%4+1)*P]=PIC[k]
# ---------- mesh pieces ----------
VS,FS,UV,LB,GR,OPEN=[],[],[],[],[],[]; group=0; PO=[]; AR=[]; LEG=[]; ARM=[lambda p:0.]; WR=[]; LO=[]; WRIST=[lambda p:0.]; LOOSE=[lambda p:(0,0)]; VT=[]; STAND=[None]; LEGS=[False]; POSE=[lambda p:(0,0,0)] # how much each spot follows the thigh, the forearm and the foot
def piece(): global group; group+=1
def patch(grid,mat,closed=True,uv=(1,1),limb=lambda p:(0,0,0),caps=(True,True),flip=False,stood=None):
    """grid: rows of points. Joined into one smooth skin. stood: the same points once they stand, legs straight down from where they are now."""
    n,m=len(grid),len(grid[0]); b=len(VS); c=CELL.index(mat); cx,cy=c%4,c//4; w=lambda u,v:((cx+.03+.94*(u%1.0001 if uv[0]<=1 else abs((u%2)-1) if u>1 else u))/4,(cy+.03+.94*min(1,max(0,v)))/4)
    for i,row in enumerate(grid):
        for j,p in enumerate(row): AR.append(ARM[0](V(p))); WR.append(WRIST[0](V(p))); LO.append(LOOSE[0](V(p))); LEG.append(LEGS[0]); VS.append(V(p)); LB.append(limb(V(p))); PO.append(POSE[0](V(p))); VT.append(V(stood[i][j]) if stood else STAND[0](V(p)) if STAND[0] else None)
    J=m if closed else m-1; tri=lambda q,t:(FS.append(q[::-1] if flip else q),UV.append(t[::-1] if flip else t),GR.append(group))
    U=lambda j:uv[0]*(1-abs(2*j/m-1)) if closed else uv[0]*j/(m-1) # mirrored round, so there is no seam
    for i in range(n-1):
        for j in range(J):
            k=(j+1)%m; tri([b+i*m+j,b+i*m+k,b+(i+1)*m+k,b+(i+1)*m+j],[w(U(j),uv[1]*i/(n-1)),w(U(j+1),uv[1]*i/(n-1)),w(U(j+1),uv[1]*(i+1)/(n-1)),w(U(j),uv[1]*(i+1)/(n-1))])
    f0=len(FS)-(n-1)*J
    if closed:
        for on,r,rev in ((caps[0],0,True),(caps[1],n-1,False)):
            if not on: continue
            mid=sum((V(q) for q in grid[r]),V())/m; AR.append(ARM[0](mid)); WR.append(WRIST[0](mid)); LO.append(LOOSE[0](mid)); LEG.append(LEGS[0]); VS.append(mid); LB.append(limb(mid)); PO.append(POSE[0](mid)); VT.append(sum((V(q) for q in stood[r]),V())/m if stood else STAND[0](mid) if STAND[0] else None); o=len(VS)-1
            for j in range(m):
                k=(j+1)%m; q=[b+r*m+j,b+r*m+k,o]; t=[w(U(j),.5),w(U(j+1),.5),w(U(j)*.5,.45)]; tri(q[::-1] if rev else q,t[::-1] if rev else t)
    if closed: # make every closed skin face outwards
        vol=0.
        for q in FS[f0:]:
            for i in range(1,len(q)-1): vol+=VS[q[0]].dot(VS[q[i]].cross(VS[q[i+1]]))
        if vol<0:
            for i in range(f0,len(FS)): FS[i]=FS[i][::-1]; UV[i]=UV[i][::-1]
    OPEN.extend([not closed]*(len(VS)-b))
def spline(pts,n):
    pts=[np.array(p,float) for p in pts]; q=[2*pts[0]-pts[1]]+pts+[2*pts[-1]-pts[-2]]; o=[]
    for i in range(n):
        t=i/(n-1)*(len(pts)-1); k=min(int(t),len(pts)-2); f=t-k; a,b,c,d=q[k:k+4]; o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return o
def tube(pts,n,m,mat,side=(1,0,0),fold=None,power=2.,up=None,foldup=None,sideup=None,**k):
    """pts: (x,y,z,half-width,half-depth). fold(u,angle,point) pushes the surface out, in metres. up: the same path once they stand."""
    if up: k['stood']=rings(up,n,m,sideup or side,foldup or fold,power)
    patch(rings(pts,n,m,side,fold,power),mat,**k)
def rings(pts,n,m,side,fold,power):
    s=spline(pts,n); g=[]; prev=None
    for i,p in enumerate(s):
        a=V(s[min(n-1,i+1)][:3])-V(s[max(0,i-1)][:3]); a.normalize(); S=V(side) if prev is None else prev; S=(S-a*S.dot(a)).normalized(); prev=S; D=a.cross(S); row=[]
        for j in range(m):
            t=j/m*math.tau; c,d=math.cos(t),math.sin(t); e=lambda v:math.copysign(abs(v)**(2/power),v); q=V(p[:3])+S*e(c)*p[3]+D*e(d)*p[4]
            if fold: q+=(S*c+D*d)*fold(i/(n-1),t,q)
            row.append(q)
        g.append(row)
    return g
N=lambda p,f,s=0: noise.noise(V((p[0]*f+s,p[1]*f-s,p[2]*f+s*.5)))
bump=lambda x,c,w: math.exp(-((x-c)/w)**2)
def ridge(x): s=math.sin(x); return 1-abs(s)**.55*1.6   # sharp crests, wide valleys, as cloth falls
S0=lambda a,b,x: (lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
HEAD=lambda p:(S0(.60,.69,p.z),0,0)
# coat: seat, waist, chest, shoulders, collar; a little slouch
def coatfold(u,t,p):
    back=S0(-.2,.6,math.sin(t)*1.0) ; w=bump(u,.42,.13); lo=bump(u,.12,.16); sh=bump(u,.72,.12)
    return .015*w*ridge(u*30+1.6*math.cos(t*2+.6)+N(p,6)*3)+.014*lo*ridge(u*17+3*math.sin(t*1.5)+N(p,5,3)*4)+.013*sh*ridge(5*t+u*11+N(p,5,8)*2)*abs(math.cos(t))**.7+.012*bump(u,.6,.16)*S0(.2,.8,math.sin(t))*ridge(7*math.cos(t)*(1+u)+u*5+N(p,5,4)*2)+.009*N(p,8,2)
SAT=[(0,.045,-.004,.232,.185),(0,.045,.05,.226,.178),(0,.05,.13,.200,.145),(0,.055,.24,.178,.120),(0,.05,.36,.190,.124),(0,.035,.46,.200,.120),(0,.022,.530,.178,.102),(0,.014,.585,.122,.082),(0,.008,.625,.088,.076),(0,.0,.65,.074,.07)]
UPRIGHT=[(0,.026,-.010,.176,.104),(0,.029,.048,.192,.118),(0,.038,.13,.190,.121),(0,.047,.24,.186,.119)]+SAT[4:] # standing, it falls straight from the chest over the hips
def cling(p,off=0.):
    """Where a spot on the coat goes when they stand."""
    a=np.array(SAT); b=np.array(UPRIGHT); f=lambda t,c:float(np.interp(p[2],a[:,2],t[:,c])); return V((p[0]*f(b,3)/f(a,3),f(b,1)+(p[1]-f(a,1))*f(b,4)/f(a,4),p[2]))
hang=lambda u,t,p:.006*bump(u,.46,.12)*ridge(u*24+1.6*math.cos(t*2+.6)+N(p,6)*3)+.013*bump(u,.72,.12)*ridge(5*t+u*11+N(p,5,8)*2)*abs(math.cos(t))**.7+.008*bump(u,.6,.16)*S0(.2,.8,math.sin(t))*ridge(7*math.cos(t)*(1+u)+u*5+N(p,5,4)*2)+.007*N(p,8,2)
piece(); COAT=group; SKIN=[rings(q,64,72,(1,0,0),f,2.25) for q,f in ((SAT,coatfold),(UPRIGHT,hang))]; tube(SAT,64,72,"coat",fold=coatfold,up=UPRIGHT,foldup=hang,power=2.25)
# coat tails, spread over the seat and thighs
LEGS[0]=True
POSE[0]=lambda p:(S0(-.03,-.19,p.y),0,0)
def flap(u,v,s,out=0.):
    """The skirt when they stand: from the middle of the front (v=0) round one side to the middle of the back (v=1), waist (u=0) to hem."""
    a=-.13+(math.pi+.23)*v; k=lambda *q:float(np.interp(u,(0,.14,.5,1),q)); w=k(.180,.196,.207,.221); d=k(.106,.1235,.133,.147); c=k(.031,.027,.023,.020); e=lambda x:math.copysign(abs(x)**.9,x); o=V((s*math.sin(a),-math.cos(a),0))
    over=(.0045 if s>0 else -.0045)*(1-S0(.05,.16,v)+S0(.84,.95,v))*S0(0,.12,u) # one side lies over the other, front and back
    f=.0085*S0(.12,1.,u)*math.cos(a*8.+s*1.1+1.3*math.sin(u*2.6+s))*S0(.0,.14,v)*(1-S0(.88,1.,v))+.005*N((s*a,u*2.,3.),1.7,s)*u; q=V((s*w*e(math.sin(a)),c-d*e(math.cos(a)),.072-.305*u+.007*u*math.sin(a*4+s))); return q+o*(f+over+out)
for s in (-1,1):
    LOOSE[0]=lambda p,s=s:(S0(-.03,-.28,p.y)*(1-.72*S0(.07,.17,p.z)),2 if s>0 else 3); piece(); g=[]; h=[]; own=group
    for i in range(16):
        u=i/15; row=[]; low=[]; pw=lambda v,e:math.copysign(abs(v)**e,v)
        for j in range(44):
            v=j/43; a=math.pi*(.5-v); q=1+.05*u; tuck=(1-S0(0,.24,u))*S0(-.75,.0,a); x=s*(.010+(.226*q-.062*tuck)*pw(math.cos(a),.62)); z=.098+(.109*q if a>0 else .1035)*pw(math.sin(a),.72)-.014*u*(a>0); y=-.025-.252*u-.02*math.sin(v*math.pi)+.15*S0(.2,-1.1,a)*(1-u)**1.5+.060*tuck*math.cos(a); f=.010*ridge(v*17+u*4+s)*u+.006*N((x,y,z),12,s); n_=V((s*math.cos(a),0,math.sin(a)*1.0)); p=V((x,y,z))+n_*f*(1 if a>-.9 else .25); row.append(p); low.append(p-V((s*math.cos(a),0,math.sin(a)))*.011)
        g.append(row); h.append(low)
    group=COAT # one garment: no pen line where the skirt meets the body
    patch(g,"coat",closed=False,uv=(1.4,.6),flip=s>0,stood=[[flap(i/15,j/43,s) for j in range(44)] for i in range(16)]); patch(h,"coat",closed=False,uv=(1.4,.6),flip=s<0,stood=[[flap(i/15,j/43,s,-.009) for j in range(44)] for i in range(16)]); group=own
    if s>0: # the front edge, and two of its buttons
        def edge(i,t,lift): a_,b_=g[i][0],g[i][1]; return a_.lerp(b_,t)+V((0,0,lift))
        T_=lambda i,t,lift:flap(i/15,t/43,s,lift); piece(); patch([[edge(i,t,.0035*(.2<t<.9)) for t in (0,.35,.7,1.)] for i in range(16)],"coat",closed=False,uv=(.25,1),flip=True,stood=[[T_(i,t*1.1,.0035*(.2<t<.9)) for t in (0,.35,.7,1.)] for i in range(16)])
        for i in (3,8): c,c2=edge(i,.52,.003),T_(i,.62,.003); piece(); tube([(*(c+V((0,0,q))),e,e) for q,e in ((0,.0117),(.004,.013),(.007,.0104))],5,14,"button",up=[(*(c2+V((0,-q,0))),e,e) for q,e in ((0,.0117),(.004,.013),(.007,.0104))])
STAND[0]=cling
LOOSE[0]=lambda p:(0,0)
LEGS[0]=False
# seam down the back, half belt and buttons, pockets
POSE[0]=lambda p:(0,0,0)
def on(g,i,j,lift): # a spot on the coat itself, j a fraction of a step round
    k=int(j//1); a=V(g[i][k%72]).lerp(V(g[i][(k+1)%72]),j-k); n=(V(g[min(63,i+1)][k%72])-V(g[max(0,i-1)][k%72])).cross(V(g[i][(k+1)%72])-V(g[i][k%72])); n.normalize(); m=V((a.x*.3,a.y-.04,0)); return a+(n if n.dot(m)>0 else -n)*lift
def seam(j,w,rows,lift,flip): piece(); patch(*[[[on(g,i,j+w*t,lift*(.15<t<.9)) for t in (0,.3,.7,1.)] for i in rows] for g in SKIN[:1]],"coat",closed=False,uv=(.25,1),flip=flip,stood=[[on(SKIN[1],i,j+w*t,lift*(.15<t<.9)) for t in (0,.3,.7,1.)] for i in rows])
seam(17.8,.4,range(4,56),.0022,False)
piece(); g=[]
for i in range(5):
    row=[]
    for j in range(25): a=math.radians(28+124*j/24); z=.222+.034*i/4; row.append((.197*math.cos(a),.056+.142*math.sin(a)**.9+.004*bump(i,2,2),z))
    g.append(row)
patch(g,"coat",closed=False,uv=(.9,.12),flip=True)
def disc(c,r,d,mat,limb=lambda p:(0,0,0)):
    d=V(d).normalized(); c=V(c); piece(); tube([(*(c),r*.9,r*.9),(*(c+d*.004),r,r),(*(c+d*.007),r*.8,r*.8)],5,14,mat,side=(1,0,0) if abs(d.x)<.8 else (0,0,1),limb=limb)
for x in (-.075,.075): disc((x,.190,.239),.013,(x*2,1,0),"button")
seam(53.6,.8,range(2,57),.0032,False)
for i in (22,33,44):
    c,c2=on(SKIN[0],i,54.05,.003),on(SKIN[1],i,54.05,.003); piece(); tube([(*(c+V((0,-q,0))),e,e) for q,e in ((0,.0117),(.004,.013),(.007,.0104))],5,14,"button",up=[(*(c2+V((0,-q,0))),e,e) for q,e in ((0,.0117),(.004,.013),(.007,.0104))])
# collar, turned up against the scarf
STAND[0]=None
piece(); g=[[(math.cos(a)*(.090+.016*k/5),.012+math.sin(a)*(.082+.018*k/5),.600+.055*k/5-.018*math.cos(a)**2*k/5) for a in [math.radians(-55+290*j/40) for j in range(41)]] for k in range(6)]; patch(g,"coat",closed=False,uv=(.9,.15)); patch([[V(p)*1-V((p[0],p[1]-.012,0)).normalized()*.008 for p in r] for r in g],"coat",closed=False,uv=(.9,.15),flip=True)
# sleeves
for s,hand in ((-1,(-.115,-.285,.205)),(1,(.150,-.265,.225))):
    e=(s*.283,.035,.292); piece(); SLEEVE=group
    def f(u,t,p,s=s): return .012*bump(u,.60,.13)*ridge(u*38+1.5*math.cos(t+.5*s)+N(p,7)*2)+.007*bump(u,.34,.10)*ridge(u*30+2.4*math.sin(t)+N(p,6,4)*2)+.009*bump(u,.92,.09)*ridge(u*60+N(p,8)*2)+.006*N(p,10,5)
    ARM[0]=lambda p,s=s:S0(.135,.215,s*p.x+max(0,.50-p.z)*.45)
    h=V(hand); m1=V(e).lerp(h,.45); m2=V(e).lerp(h,.86); POSE[0]=lambda p,e=V(e),d=(V(hand)-V(e)).normalized():(0,S0(-.05,.07,(p-e).dot(d))*S0(.42,.34,p.z),0)
    tube([(s*.105,.016,.538,.030,.050),(s*.148,.018,.524,.049,.062),(s*.190,.022,.482,.059,.066),(s*.232,.028,.400,.057,.062),(*e,.055,.058),(*(m1+V((s*.012,0,-.004))),.050,.050),(*m2,.045,.044)],66,38,"coat",side=(0,1,0),fold=f,uv=(.8,1))
    d=(h-V(e)).normalized(); piece(); tube([(*(m2-d*.030),.049,.048),(*(m2-d*.008),.052,.051),(*(m2+d*.010),.050,.049),(*(m2+d*.012),.040,.039)],8,28,"coat",side=(0,1,0),uv=(.8,.2))
    # hand: palm, four fingers and a thumb
    WRIST[0]=lambda p,w=m2,d=d:S0(-.004,.034,(p-w).dot(d)); piece(); w=m2+d*.0; tube([(*w,.027,.021),(*(w+d*.035+V((0,0,.002))),.030,.020),(*(w+d*.075),.040,.017),(*(w+d*.105-V((0,0,.004))),.036,.014)],16,20,"skin",side=(1,0,0))
    q=V((d.y,-d.x,0)).normalized(); q=q if q.x>0 else -q
    if s<0:
        for k in range(4):
            o=w+d*.098+q*(k-1.5)*.0185-V((0,0,.004)); ln=(.062,.070,.066,.052)[k]; piece(); tube([(*o,.0095,.0092),(*(o+d*ln*.5-V((0,0,.0075))),.0092,.009),(*(o+d*ln*.9-V((0,0,.029))),.0078,.0078),(*(o+d*ln-V((0,0,.0374))),.004,.004)],12,10,"skin",side=q)
        o=w+d*.045+q*.026; piece(); tube([(*o,.013,.012),(*(o+d*.032+q*.016),.0115,.011),(*(o+d*.062+q*.010),.0085,.0085),(*(o+d*.072+q*.006),.004,.004)],12,10,"skin",side=q)
    else: # a loose fist, with the brush through it
        dn=-d.cross(q); dn=dn if dn.z<0 else -dn; qt=-q; g0=w+d*.106+dn*.027
        for k in range(4):
            o=w+d*.094+q*(k-1.5)*.0190; e=(1.,1.06,1.03,.9)[3-k]; piece(); tube([(*o,.0098,.0098),(*(o+d*.030*e+dn*.004),.0098,.0098),(*(o+d*.036*e+dn*.030),.0092,.0092),(*(o+d*.012+dn*.048*e),.0086,.0086),(*(o-d*.008+dn*.040),.0078,.0078),(*(o-d*.012+dn*.034),.004,.004)],20,10,"skin",side=q)
        o=w+d*.040+qt*.026; piece(); tube([(*o,.0135,.0125),(*(o+d*.032+qt*.016+dn*.012),.0118,.0115),(*(o+d*.062+qt*.004+dn*.030),.0100,.0098),(*(o+d*.072-qt*.010+dn*.040),.0080,.0080),(*(o+d*.072-qt*.017+dn*.043),.004,.004)],16,10,"skin",side=q); GRIP=(g0,qt,d,dn)
    WRIST[0]=lambda p:0.
    
# jeans and boots
ARM[0]=lambda p:0.; LEGS[0]=True
POSE[0]=lambda p:(S0(.05,-.12,p.y),0,S0(-.40,-.44,p.z))
for s in (-1,1):
    sh=lambda p,s=s:(0,S0(.055,-.06,p.z)*S0(-.36,-.44,p.y),0) if s<0 else (0,0,S0(.055,-.06,p.z)*S0(-.36,-.44,p.y)); K=(s*.118,-.455,.088)
    def f(u,t,p,s=s): return .006*bump(u,.50,.10)*ridge(u*44+1.7*math.cos(t)+N(p,6)*2)+.005*bump(u,.16,.14)*ridge(u*34+2*math.sin(t)+N(p,6,2)*3)+.006*bump(u,.93,.09)*ridge(u*70+1.2*math.sin(t+s)+N(p,8)*1.5)+.005*N(p,10,7)
    fup=lambda u,t,p,s=s:.0035*bump(u,.47,.07)*ridge(u*52+1.7*math.cos(t)+N(p,6)*2)+.004*bump(u,.93,.09)*ridge(u*70+1.2*math.sin(t+s)+N(p,8)*1.5)+.004*N(p,10,7)
    piece(); tube([(s*.082,.02,.076,.074,.066),(s*.096,-.14,.086,.079,.074),(s*.108,-.32,.094,.071,.071),(*K,.063,.064),(s*.121,-.497,-.02,.058,.060),(s*.122,-.502,-.16,.056,.063),(s*.122,-.497,-.30,.054,.057),(s*.122,-.497,-.352,.060,.063)],76,34,"jeans",fold=f,limb=sh,uv=(.8,1),foldup=fup,
        up=[(s*.080,.052,.040,.048,.034),(s*.094,.042,-.085,.066,.056),(s*.108,.018,-.252,.074,.074),(s*.116,.010,-.387,.0665,.069),(s*.120,.015,-.495,.0635,.068),(s*.122,.019,-.635,.0610,.067),(s*.122,.014,-.775,.0585,.062),(s*.122,.014,-.827,.0600,.063)])
    piece(); tube([(s*.122,-.497,-.336,.0635,.067),(s*.122,-.497,-.352,.0665,.070),(s*.122,-.497,-.374,.0655,.069),(s*.122,-.497,-.377,.052,.055)],8,34,"jeans",fold=lambda u,t,p:.002*N(p,20),limb=sh,uv=(.8,.12)) # turn-ups
    one=lambda p,s=s:(0,1,0) if s<0 else (0,0,1)
    piece(); tube([(s*.122,-.492,-.345,.047,.052),(s*.122,-.492,-.41,.044,.054),(s*.122,-.500,-.455,.045,.064)],14,28,"leather",fold=lambda u,t,p:.004*ridge(u*18+math.cos(t)*1.5)*u,limb=one)
    piece(); g=[]
    for i in range(26): # foot
        u=i/25; y=-.425-.268*u; wd=.036+.018*math.sin(math.pi*min(1,u*1.02))**.7+.007*bump(u,.66,.2); wd*=1 if u<.86 else math.sqrt(max(.02,1-((u-.86)/.145)**2)); top=-.415-.052*S0(.18,.75,u)-.030*S0(.82,1.,u)+.003*ridge(u*40)*bump(u,.58,.12); wd*=1 if u>.1 else .72+.28*math.sqrt(u/.1); row=[]
        for j in range(24):
            t=j/24*math.tau; z=-.488+(top+.488)*max(0,math.sin(t))**.75; row.append((s*(.122+.012*u)+wd*math.copysign(abs(math.cos(t))**.8,math.cos(t)),y,z))
        g.append(row)
    patch(g,"leather",limb=one,flip=False); piece()
    patch([[(s*(.122+.012*(i/25))+(q[0]-s*(.122+.012*(i/25)))*1.10,q[1]*1.0-(.004 if i==25 else -.004 if i==0 else 0),(-.484 if math.sin(j/24*math.tau)>0 else -.507 if .30<i/25 or i/25<.0 else -.516)) for j,q in enumerate(r)] for i,r in enumerate(g)],"sole",limb=one)
    for k in range(5): piece(); y=-.512-.021*k; z=-.421-.0095*k+.0065; tube([(s*(.124+.001*k)-.026,y+.004,z-.013,.0032,.0032),(s*(.124+.001*k),y,z,.0036,.0036),(s*(.124+.001*k)+.026,y+.004,z-.013,.0032,.0032)],7,6,"button",side=(0,0,1),limb=one)
# neck and head
LEGS[0]=False
POSE[0]=lambda p:(0,0,0)
piece(); tube([(0,.004,.60,.056,.058),(0,-.004,.68,.052,.056),(0,-.014,.74,.054,.06)],10,28,"skin",limb=HEAD)
C=V((0,-.030,.800))
def face(d):
    x,y,z=d; r=V((x*.0765,y*.098,z*(.118 if z>0 else .108))); front=max(0,-y); jaw=S0(.0,-.9,z)
    r.x*=1-.26*jaw; r.y*=1-.10*jaw*(y>0); r+=V((0,-.030,-.004))*front**10*bump(z,-.14,.20)*bump(x,0,.17)*1.0; r+=V((0,-.010,0))*bump(z,-.02,.35)*bump(x,0,.10)*front**4      # nose
    r+=V((0,.013,0))*front**3*bump(z,.10,.13)*(bump(x,.36,.17)+bump(x,-.36,.17)); r+=V((0,-.007,0))*front**3*bump(z,.27,.12)                                                      # eyes, brow
    r+=V((0,-.007,0))*front**5*bump(z,-.47,.09)*bump(x,0,.26); r+=V((0,-.010,0))*front**3*bump(z,-.88,.16)*bump(x,0,.4); r+=V((.007*math.copysign(1,x),-.004,0))*bump(z,-.12,.2)*bump(abs(x),.7,.25)*(y<.1) # lips, chin, cheeks
    return C+r
def ball(f,mat,n=30,m=40,lo=0,hi=1,limb=HEAD,uv=(1,1),flip=False):
    patch([[f(V((math.sin(a)*math.cos(t),math.sin(a)*math.sin(t),-math.cos(a)))) for t in [j/m*math.tau for j in range(m)]] for a in [math.pi*(lo+(hi-lo)*(.01+.98*i/(n-1))) for i in range(n)]],mat,limb=limb,uv=uv,flip=flip)
piece(); ball(face,"skin",44,56)
for s in (-1,1):
    piece(); ball(lambda d,s=s:C+V((s*(.0755+.012*max(0,d.y)),.012,-.008))+V((d.x*.008,d.y*.019,d.z*.031)),"skin",14,18)     # ears
    LOOSE[0]=lambda p:(1,5)
    piece(); ball(lambda d,s=s:face(V((s*.36,-.92,.10)).normalized())+V((0,.0022,0))+V((d.x*.0135,d.y*.006,d.z*.0118)),"dark",8,14)
    piece(); ball(lambda d,s=s:face(V((s*.36,-.92,.10)).normalized())+V((.0040,-.0036,.0042))+V((d.x*.0036,d.y*.002,d.z*.0038)),"paper",6,8)  # eyes
    LOOSE[0]=lambda p:(0,0)
    piece(); tube([(*(face(V((s*.16,-.97,.27)).normalized())-V((0,.002,0))),.003,.003),(*(face(V((s*.38,-.9,.33)).normalized())-V((0,.002,0))),.0042,.0036),(*(face(V((s*.60,-.78,.26)).normalized())-V((0,.001,0))),.002,.002)],9,8,"hair",side=(0,0,1),limb=HEAD)
piece(); tube([(*(face(V((-.21,-.95,-.46)).normalized())),.002,.003),(*(face(V((0,-1,-.47)).normalized())-V((0,.003,0))),.004,.005),(*(face(V((.21,-.95,-.46)).normalized())),.002,.003)],11,8,"paint",side=(0,0,1),limb=HEAD)
LOOSE[0]=lambda p:(S0(.80,.655,p.z),4)
# hair: a full under-layer, then loose waves to the shoulders
puff0=lambda u:S0(.15,.6,u)*(1-S0(.75,1.,u))
HL=lambda p:(S0(.56,.73,p.z)*.95+.05,0,0); rnd=random.Random(4)
piece(); g=[]
for i in range(26):
    u=i/25; z=.872-.225*u; row=[]
    for j in range(44):
        a=math.radians(-38+256*j/43); rx=.0845+.019*u-.012*S0(.75,1,u); ry=.103+.012*u-.022*S0(.6,1,u); rx+=.008*puff0(u)-.006*(1-S0(0,.3,u)); ry+=.012*puff0(u)-.008*(1-S0(0,.3,u))-.026*S0(.72,1,u); rx-=.020*S0(.72,1,u); q=V((math.cos(a)*rx,-.026+math.sin(a)*ry,z)); w=.004*ridge(j*.9+2*math.sin(u*5+j*.3)); row.append(q+V((math.cos(a),math.sin(a),0))*w)
    g.append(row)
patch(g,"hair",closed=False,limb=HL,uv=(1,1)); patch([[p-(p-V((0,-.03,p.z))).normalized()*.014 for p in r] for r in g],"hair",closed=False,limb=HL,flip=True)
for k in range(46):
    a=math.radians(-34+248*((k*.618)%1)); long=rnd.uniform(.198,.232); c,s_=math.cos(a),math.sin(a); ph=rnd.uniform(0,6); wid=rnd.uniform(.010,.0185); pts=[]
    for i in range(6):
        u=i/5; o=.002+.009*puff0(u)+rnd.uniform(-.002,.005)*S0(.2,.5,u); tuck=S0(.62,1.,u); puff=S0(.16,.50,u)*(1-.6*S0(.68,1.,u)); rx=.082+.021*puff-.004*tuck; ry=.099+.030*puff-.010*tuck; wv=.013*math.sin(u*7.5+ph)*u; e=(1-u)**.45 if u>.55 else 1; pts.append((c*(rx+o)-s_*wv,-.026+s_*(ry+o)+c*wv,.872-long*u,max(.0022,wid*(.55+.8*math.sin(math.pi*(.18+.72*u)))*e),max(.002,.0065*e)))
    if k%4==0: piece()
    tube(pts,18,9,"hair",side=(-s_,c,0),limb=HL,uv=(.3,1))
LOOSE[0]=lambda p:(0,0)
# knitted hat with a turned brim
piece()
def hat(d):
    a=math.atan2(d.y,d.x); q=V((d.x*.0955,d.y*.117,d.z*.105 if d.z>0 else d.z*.06)); q.y+=.018*max(0,d.z)**1.5; q.z+=.012*max(0,d.y)*max(0,d.z); return C+V((0,.012,.050))+q*(1+.030*N(d,2.2,3)+.014*abs(math.cos(a*17))*(1-max(0,d.z)**4))+V((0,.006,0))*ridge(d.z*6+N(d,2)*3)*max(0,d.z)*.5
ball(hat,"hat",34,102,.42,1.,uv=(1,1))
piece(); g=[]
for i in range(14):
    t=i/13*math.tau; row=[]
    for j in range(102): a=j/102*math.tau; r=1+.012*abs(math.cos(a*17)); row.append((math.cos(a)*(.0975+.0085*math.cos(t))*r,-.018+math.sin(a)*(.1185+.0085*math.cos(t))*r+.0,.846+.024*math.sin(t)+.012*math.sin(a)*-1+.003*math.sin(a*3)))
    g.append(row)
patch(g,"hat",uv=(1,.4),limb=HEAD,caps=(False,False),flip=True)
# scarf: two loose wraps and a tail down the back
for k,(z,rx,ry,th,ph) in enumerate(((.632,.108,.104,.034,.3),(.672,.094,.094,.029,2.1))):
    piece(); n=72; g=[]
    for j in range(n):
        a=j/n*math.tau; c=V((math.cos(a)*rx,.006+math.sin(a)*ry-.006*k,z+.013*math.sin(a+ph)+.007*math.sin(3*a+ph)+.010*math.sin(a))); o=V((math.cos(a),math.sin(a),0)); row=[]
        for i in range(20): t=i/20*math.tau; e=1+.17*ridge(3*t+a*2.2+ph+N(c,9)*2)+.10*N((a*2,t,k),1.5); row.append(c+o*math.cos(t)*th*.78*e+V((0,0,1))*math.sin(t)*th*e)
        g.append(row)
    g.append(g[0]); patch(g,"scarf",uv=(.5,1),caps=(False,False),flip=True)
def tail(x0,y0,z0,ln,seed,back):
    piece(); F=[];
    for i in range(30):
        u=i/29; row=[]
        for j in range(15): v=j/14-.5; z=z0-ln*u; y=y0+(.020*math.sin(u*3.0)+.012*ridge(v*7+u*3+seed)*(.4+u*.6)-(.035*max(0,u-.45)*back)); row.append(V((x0+v*(.088+.022*u)+.030*u+.010*math.sin(u*4+seed),y,z)))
        F.append(row)
    patch(F,"scarf",closed=False,uv=(.45,1),flip=True); patch([[p-V((0,.012,0)) for p in r] for r in F],"scarf",closed=False,uv=(.45,1))
    for j in range(13):
        p=F[-1][j+1]+V((0,-.005,0)); tube([(*p,.0036,.0036),(p.x+.003*math.sin(j*2),p.y+.004,p.z-.022,.0032,.0032),(p.x+.005*math.sin(j*3),p.y+.002,p.z-.043,.0012,.0012)],6,6,"scarf",uv=(.1,.2))
LOOSE[0]=lambda p:(S0(.640,.37,p.z),0); tail(-.045,.150,.642,.30,1,0.); piece(); LOOSE[0]=lambda p:(S0(.36,.14,p.z),1)
# satchel at the left hip, strap across the back, with rolled paper and brushes
# It is made lying at the origin (outer side -x, front end -y, standing on z=0), then set down twice: on the seat beside them, and against the back of the hip.
STAND[0]=None; B0=V((0,0,0)); LOOSE[0]=lambda p:(1,1); BAG=len(VS)
def slab(c,hx_,hy,z0,z1,mat,r=2.6,tilt=0.,uv=(1,1),n=14):
    piece(); tube([(c.x+tilt*z,c.y,c.z+z,hx_*k,hy*k) for z,k in [(z0+.0,.86),(z0+.012,.97)]+[(z0+(z1-z0)*q,1+.05*math.sin(q*3.1)) for q in (.3,.6,.9)]+[(z1,.95)]],n,40,mat,power=r,fold=lambda u,t,p:.004*N(p,14,3)+.003*ridge(u*12+math.cos(t)*2),uv=uv)
slab(B0,.052,.135,.0,.205,"canvas",4.5)
piece(); g=[[B0+V((-.060-.006*math.sin(math.pi*v)*1.0 if u>.25 else -.058+.115*(1-u/.25),-.128+.256*v,(.212+.010*math.sin(u/.25*math.pi) if u<=.25 else .212-.115*(u-.25)/.75-.02*math.sin(math.pi*v)*(u-.25)))) for v in [j/16 for j in range(17)]] for u in [i/20 for i in range(21)]]; patch(g,"leather",closed=False,uv=(1,.8)); patch([[p+V((.006,0,-.006)) for p in r] for r in g],"leather",closed=False,uv=(1,.8),flip=True)
for y in (-.06,.06): disc(B0+V((-.068,y,.105)),.012,(-1,0,0),"metal")
def rod(a,b,r,mat,m=14,n=5): piece(); a,b=V(a),V(b); tube([(*a.lerp(b,i/(n-1)),r,r) for i in range(n)],n,m,mat,side=(0,1,0) if abs((b-a).y)<abs((b-a).x)+abs((b-a).z) else (1,0,0))
rod(B0+V((-.018,.108,.12)),B0+V((-.030,.205,.345)),.020,"paper",20); rod(B0+V((.022,.104,.12)),B0+V((.012,.190,.300)),.015,"paper",18)
def brush(a,b,k=1.):
    a,b=V(a),V(b); L=lambda t:a.lerp(b,t); sd=(0,1,0) if abs((b-a).normalized().y)<.7 else (1,0,0)
    for mat,rows in (("wood",((0,.0025),(.15,.0045),(.40,.0068),(.66,.0056))),("metal",((.65,.0060),(.70,.0066),(.80,.0072))),("bristle",((.795,.0066),(.84,.0092),(.89,.0088))),("paint",((.885,.0089),(.94,.0062),(1.,.0006)))): piece(); tube([(*L(t),r*k,r*k) for t,r in rows],10,14,mat,side=sd,uv=(.4,1))
brush(B0+V((.0,-.03,.10)),B0+V((-.020,-.055,.365))); brush(B0+V((.01,-.065,.10)),B0+V((.018,-.100,.340)),1.2); brush(B0+V((-.012,.0,.10)),B0+V((-.026,.010,.330)),.9)
RING=[V((0,e*.150,.176)) for e in (-1,1)] # the two rings the strap is sewn to
for e,c in zip((-1,1),RING):
    piece(); patch([[c+V(((.0195+.0032*math.cos(a))*math.cos(t),e*.0032*math.sin(a),(.0135+.0032*math.cos(a))*math.sin(t))) for a in [q/8*math.tau for q in range(8)]] for t in [k/20*math.tau for k in range(21)]],"metal",caps=(False,False))
    piece(); tube([(0,e*.128,.085,.015,.004),(0,e*.139,.100,.0165,.0045),(0,e*.1455,.140,.0165,.0045),(0,e*.150,.163,.0165,.0050),(0,e*.150,.1665,.0150,.0030)],10,12,"leather",uv=(.3,.6),power=4)
END=len(VS)
def cloth(up): # the coat, to lay the strap on and to lean the bag against
    ok=[f for f,g_ in zip(FS,GR) if g_ in (COAT,SLEEVE)]; return BVHTree.FromPolygons([(VT[i] or VS[i]) if up else VS[i] for i in range(BAG)],ok)
CLOTH=[cloth(0),cloth(1)]
def set_down(tree,yaw,c,along,sink,tip=0.):
    """Turned by yaw, pushed in until it rests against the coat. along: how far toward the back it sits."""
    q=math.radians(yaw); o=V((-math.cos(q),math.sin(q),0)); t=V((math.sin(q),math.cos(q),0)); c=V(c)+t*along; f=lambda p:c-o*p.x+t*(p.y*math.cos(tip)-(p.z-.1)*math.sin(tip))+V((0,0,.1+(p.z-.1)*math.cos(tip)+p.y*math.sin(tip))); far=-9
    for y in range(-5,6):
        for z in range(1,8):
            a=f(V((.050,y*.024,z*.026))); h=tree.ray_cast(a+o*.6,-o,1.2); far=max(far,(h[0]-a).dot(o) if h[0] is not None else -9)
    c=c+o*(far-sink); return f
SETS=[set_down(CLOTH[0],6,(0,.045,.0),-.020,.006),set_down(CLOTH[1],36,(0,.035,-.112),.034,.010,.05)]
for i in range(BAG,END): p=VS[i]; VS[i]=SETS[0](p); VT[i]=SETS[1](p)
def strap(up,n=84,slack=0.):
    """The shortest way from ring to ring over the far shoulder: a plane through all three, and the string drawn tight round what it cuts."""
    tree=CLOTH[up]; F,B=[SETS[up](q+V((0,0,.011))) for q in RING]; S=V((.108,.022,.55)); nn=(B-F).cross(S-F).normalized(); e1=(B-F).normalized(); e2=nn.cross(e1); e2=e2 if e2.dot(S-F)>0 else -e2; O=V((-.02,.045,.34)); O=O-nn*(O-F).dot(nn); flat=lambda p:((p-O).dot(e1),(p-O).dot(e2)); f2,b2=flat(F),flat(B); cut=[]
    for k in range(360):
        a=k/360*math.tau; d=e1*math.cos(a)+e2*math.sin(a); h=tree.ray_cast(O+d*.8,-d,.8)
        if h[0] is not None and flat(h[0])[1]>max(f2[1],b2[1])+.01: cut.append(flat(h[0]))
    def chain(ps):
        h=[]
        for q in ps:
            while len(h)>1 and (h[-1][0]-h[-2][0])*(q[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(q[0]-h[-2][0])<=0: h.pop()
            h.append(q)
        return h
    pts=sorted(set(cut+[f2,b2])); ring=chain(pts)[:-1]+chain(pts[::-1])[:-1]; a=ring.index(f2); ring=ring[a:]+ring[:a]; b=ring.index(b2); ways=[ring[:b+1],[f2]+ring[b:][::-1]]; hull=max(ways,key=lambda w:max(q[1] for q in w)) # the way that goes over the shoulder
    P_=np.array(hull); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P_,axis=0).T))]; q=np.linspace(0,L[-1],n*6); Q=np.c_[np.interp(q,L,P_[:,0]),np.interp(q,L,P_[:,1])]
    def soft(A,w,keep=2):
        A=np.array(A,float); K=np.exp(-.5*(np.arange(-3*w,3*w+1)/w)**2); K/=K.sum(); e=np.pad(A,((3*w,3*w),(0,0)),mode="reflect",reflect_type="odd") if keep else np.pad(A,((3*w,3*w),(0,0)),mode="edge"); return np.stack([np.convolve(e[:,k],K,"valid") for k in range(A.shape[1])],1)
    Q=soft(Q,9)[np.linspace(0,n*6-1,n).round().astype(int)]; C=[O+e1*float(x)+e2*float(y) for x,y in Q]; T=[(C[min(n-1,i+1)]-C[max(0,i-1)]).normalized() for i in range(n)]
    M=[nn.cross(t) for t in T]; mid=sum(C,V())/n; M=[m if m.dot(C[n//2]-mid)*0+m.dot(c-O)>0 else -m for m,c in zip(M,C)]; on_=[]; W=[]
    for c,t,m in zip(C,T,M):
        h=tree.ray_cast(c+m*.1,-m,.3); gap=.3 if h[0] is None else h[3]-.1; on_.append(gap<.010); w=None
        if gap<.03: w=h[1]-t*h[1].dot(t); w=w.normalized() if w.length>.2 else None; w=-w if w and w.dot(m)<0 else w
        W.append(w)
    first=on_.index(True); last=n-1-on_[::-1].index(True); f=SETS[up]; end=[(f(V((0,e,0)))-f(V((0,0,0)))).normalized() for e in (-1,1)]; W[0]=(end[0]-T[0]*end[0].dot(T[0])).normalized(); W[-1]=(end[1]-T[-1]*end[1].dot(T[-1])).normalized()
    known=[i for i in range(n) if W[i] is not None and (first<=i<=last or i in (0,n-1))]; A=np.array([[np.interp(i,known,[W[k][a] for k in known]) for a in range(3)] for i in range(n)]); A=soft(A,3,0); W=[(V(a)-t*V(a).dot(t)).normalized() for a,t in zip(A,T)]
    if slack: # lying on the seat, the bag no longer pulls: the ends hang a little loose
        for lo,hi in ((0,first),(last,n-1)):
            for i in range(lo,hi+1): k=(i-lo)/max(1,hi-lo); C[i]=C[i]+(W[i]*.8+V((0,0,-.6)))*slack*math.sin(math.pi*k)**1.5
    hang_=[1-S0(0,first+3,i) if i<=first+3 else S0(last-3,n-1,i) if i>=last-3 else 0. for i in range(n)]; print("STRAP","standing" if up else "seated","length",round(sum((C[i+1]-C[i]).length for i in range(n-1)),3),"leaves the coat at",[round(x,3) for x in C[first]],[round(x,3) for x in C[last]],"rings",[round(x,3) for x in F],[round(x,3) for x in B]); return C,T,W,hang_,tree
WAY=[strap(0,slack=.026),strap(1)]
def lie(way,half=.0180,thick=.0052):
    C,T,W,hg,tree=way; n=len(C); ks=(-1,-.55,0,.55,1); lift=np.zeros((n,5))
    for i in range(n):
        for j,k in enumerate(ks):
            c=C[i]+T[i].cross(W[i])*half*k; h=tree.ray_cast(c+W[i]*.09,-W[i],.12)
            if h[0] is not None: lift[i,j]=max(0,.09-h[3]+.0035)
    up=np.array([lift[max(0,i-2):i+3].max(0) for i in range(n)]); up=np.array([up[max(0,i-3):i+4].mean(0) for i in range(n)]); up=np.maximum(up,lift)*.75+up.max(1,keepdims=True)*.25; g=[]
    for i in range(n):
        b=T[i].cross(W[i]); at=lambda k,h,j:C[i]+b*half*k+W[i]*(float(up[i,j])+h); g.append([at(k,thick*(.8 if abs(k)==1 else 1),j) for j,k in enumerate(ks)]+[at(k,0.,4-j) for j,k in enumerate(ks[::-1])])
    return g
piece(); b0=len(VS); G2=[lie(w) for w in WAY]; patch(G2[0],"leather",uv=(.3,1),stood=G2[1]); m=len(G2[0][0])
for i in range(b0,len(VS)): k=(i-b0)//m; k=min(len(G2[0])-1,k) if i<b0+m*len(G2[0]) else (0 if i==b0+m*len(G2[0]) else len(G2[0])-1); LO[i]=(.5*(WAY[0][3][k]+WAY[1][3][k]),1)
# a buckle on the chest, to let it out
def buckle(way,g,k): c=(g[k][2]+g[k][7])/2; t,w=way[1][k],way[2][k]; b=t.cross(w); return [[c+(t*math.sin(a)*.0145+b*math.cos(a)*.0225)*(1+.10*math.cos(2*a)**2)+((t*math.sin(a)+b*math.cos(a))*math.cos(q)+w*math.sin(q))*.0030+w*.002 for q in [x/8*math.tau for x in range(8)]] for a in [x/24*math.tau for x in range(25)]]
LOOSE[0]=lambda p:(0,0); K_=22; piece(); patch(buckle(WAY[0],G2[0],K_),"metal",caps=(False,False),stood=buckle(WAY[1],G2[1],K_))
STAND[0]=None; LOOSE[0]=lambda p:(0,8); POSE[0]=lambda p:(0,1,0); ARM[0]=WRIST[0]=lambda p:1.; g0,qt,d,dn=GRIP; brush(g0-qt*.105-d*.020,g0+qt*.200+d*.045-dn*.012,1.25)
# ---------- proportions ----------
def slim(p):
    """Narrower through the chest and arms, a shorter trunk, and a head about a seventh of their height."""
    up=lambda z:z if z<.2 else .2+(z-.2)*.91
    h=S0(.58,.69,p.z); t=S0(.12,.29,p.z); b=V((p.x*(1-.14*t),.05+(p.y-.05)*(1-.07*t),up(p.z))); c=V((p.x*1.11,-.005+(p.y+.005)*1.09,up(.66)+(p.z-.66)*1.09)); return b.lerp(c,h)
THIGH,SHIN=.432/.475,.438/.508 # legs a little over half their height, as people's are: the thigh and the shin, against the length they are drawn at above
def seated(p): d=max(0,min(.508,.088-p.z)); return V((p.x,p.y if p.y>.02 else .02+(p.y-.02)*THIGH if p.y>-.455 else p.y+.475*(1-THIGH),p.z+S0(-.34,-.44,p.y)*d*(1-SHIN)))
def stood(p): d=max(0,.088-p.z); return V((p.x,p.y,p.z+min(d,.475)*(1-THIGH)+max(0,min(.508,d-.475))*(1-SHIN)))
VS=[seated(p) if l else slim(p) for p,l in zip(VS,LEG)]; VT=[p if p is None else stood(p) if l else slim(p) for p,l in zip(VT,LEG)]
# the brush belongs in their right hand and the bag at their left hip: turn the whole figure over, left for right
VS=[V((-p.x,p.y,p.z)) for p in VS]; VT=[p and V((-p.x,p.y,p.z)) for p in VT]; FS=[f[::-1] for f in FS]; UV=[q[::-1] for q in UV]; LB=[(a,c,b) for a,b,c in LB]
# The game bends the seated skin at hip and knee (src/body.js). Here the same bends, for legs that hang straight, there and back.
HIP=(.088,-.02); KNEE=(.088,.412); ANK=(-.35,.454); HA=-math.pi/2; KA=-math.pi/2-math.atan2(ANK[0]-KNEE[0],ANK[1]-KNEE[1])-HA
B_=lambda p:V((p.x,p.z,-p.y)); spin=lambda y,z,a:(math.cos(a)*y+math.sin(a)*z,math.cos(a)*z-math.sin(a)*y) # to the game's axes: up is y, ahead is z
def about(p,J,a): y,z=spin(p.y-J[0],p.z-J[1],a); return V((p.x,y+J[0],z+J[1]))
turns=[((l[1]+l[2])*KA,q[0]*HA) for l,q in zip(LB,PO)]; stand_=lambda p,t:about(about(p,KNEE,t[0]),HIP,t[1]); back_=lambda p,t:about(about(p,HIP,-t[1]),KNEE,-t[0])
UP=[B_(t) if t else stand_(B_(p),k) for p,t,k in zip(VS,VT,turns)]; OFF=[back_(u,k)-B_(p) if t else V() for p,t,k,u in zip(VS,VT,turns,UP)]
# ---------- build, shade, export ----------
sc=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
me=bpy.data.meshes.new("Painter"); me.from_pydata([tuple(v) for v in VS],[],FS); uvl=me.uv_layers.new(name="UVMap"); i=0
for q in UV:
    for u in q: uvl.data[i].uv=u; i+=1
me.shade_smooth(); me.update(); tree=BVHTree.FromPolygons(VS,FS); up_=bpy.data.meshes.new("Up"); up_.from_pydata([tuple(v) for v in UP],[],FS); up_.shade_smooth(); up_.update(); body=[f for f in FS if max(AR[i] for i in f)<.5]; tree2=BVHTree.FromPolygons(UP,body); tree0=BVHTree.FromPolygons(VS,body); rays=[]; R=random.Random(2)
while len(rays)<40:
    v=V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized(); rays.append(v)
col=me.color_attributes.new("Col",'FLOAT_COLOR','POINT'); lim=me.attributes.new("_limb",'FLOAT_VECTOR','POINT'); pos=me.attributes.new("_pose",'FLOAT_VECTOR','POINT'); grp=me.attributes.new("_group",'FLOAT','POINT'); arm=me.attributes.new("_arm",'FLOAT2','POINT'); loo=me.attributes.new("_loose",'FLOAT2','POINT'); gv=[0]*len(VS)
for f,g_ in zip(FS,GR):
    for k in f: gv[k]=g_
sta=me.attributes.new("_stand",'FLOAT_VECTOR','POINT'); stn=me.attributes.new("_standn",'FLOAT_VECTOR','POINT'); sts=me.attributes.new("_stands",'FLOAT','POINT')
def shut(co,no,tree,open_):
    a=0
    for n in ((no,-no) if open_ else (no,)):
        hit=0; tot=0
        for r in rays:
            d=r if r.dot(n)>0 else -r; w=d.dot(n); h=tree.ray_cast(co+n*.004,d,.22); tot+=w; hit+=w*(1-(h[3]/.22)**.8) if h[0] is not None else 0
        a=max(a,1-hit/tot)
    return max(0,min(1,a))**1.5
for i,v in enumerate(me.vertices): # the arms move, so they leave no shade behind on the lap
    a=shut(v.co,v.normal,tree if AR[i]>.5 else tree0,OPEN[i]); col.data[i].color=(a,a,a,1); lim.data[i].vector=LB[i]; pos.data[i].vector=PO[i]; grp.data[i].value=gv[i]; arm.data[i].vector=(AR[i],WR[i]); loo.data[i].vector=LO[i]
    if VT[i] is None: continue
    w=up_.vertices[i]; y,z=spin(w.normal.y,w.normal.z,-sum(turns[i])); sta.data[i].vector=OFF[i]; stn.data[i].vector=V((w.normal.x,y,z))-B_(v.normal); b=shut(w.co,w.normal,tree2,OPEN[i]); sts.data[i].value=(max(b,.62) if 2<=LO[i][1]<=3 else b)-a # a flap that lies under the other one is not black when it swings free
im=bpy.data.images.new("painter",P*4,P*4,alpha=True); im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set(sheet.ravel()); im.filepath_raw=(os.environ.get("TMPDIR","/tmp")+"/painter.png"); im.file_format='PNG'; im.save(); im.pack()
m=bpy.data.materials.new("painter"); m.use_nodes=True; nt=m.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); t=nt.nodes.new("ShaderNodeTexImage"); t.image=im; nt.links.new(t.outputs[0],bs.inputs["Base Color"]); nt.links.new(t.outputs[1],bs.inputs["Alpha"]); me.materials.append(m)
o=bpy.data.objects.new("Painter",me); sc.collection.objects.link(o); me.color_attributes.active_color=col; bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.export_scene.gltf(filepath=ROOT+"/public/models/painter.glb",export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=90,export_vertex_color='ACTIVE',export_attributes=True)
print("EYE",slim(face(V((.36,-.92,.10)).normalized()))); print("PAINTER tris",sum(len(f)-2 for f in FS),"verts",len(VS),"pieces",group,"MB",round(os.path.getsize(ROOT+"/public/models/painter.glb")/1e6,2),"size",[round(max(v[i] for v in VS)-min(v[i] for v in VS),2) for i in range(3)])
