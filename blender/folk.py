"""Six townspeople, standing, and what they carry. Run without opening Blender:  blender -b --factory-startup --python blender/folk.py [-- look]
Origin: the ground between their feet. Faces -Y. Metres. Built with the painter's tools and moved by the same body code (src/town/folk.js). Colors are dyed on: one sheet of white cloth serves them all."""
import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src=open(ROOT+"/blender/painter.py").read(); head=src[:src.index("# coat: seat, waist")]
a=head.index("PIC=dict("); b=head.index("sheet=np.zeros")
head=head[:a]+'''
def white(seed):
    r=np.random.RandomState(seed); g=fbm(r,44,2,3); return pack(tone(.5+(g-.5)*1.5+(fbm(r,9,2,3)-.5)*.6,hx("7D7488"),hx("F4F0F0")),strokes(r,16,.35,1.0,math.pi/2,.05,.06))
W="F6F3F2"
PIC=dict(coat=wool(31,W,"8C84A0"),hat=knit(32,W,"9A90A4",22,26),scarf=wool(33,W,"A59CB4"),jeans=denim(34,W,"8890A8"),leather=leather(35,W,"7D7488"),sole=plain(36,W,"9A90A4"),skin=plain(37,W,"C09AA0",.40),hair=white(38),canvas=plain(39,W,"A59CB4",.8,12),metal=plain(40,W,"8C93B0"),
 paper=plain(41,W,"D6CEDC",.2),bristle=hair(42,"E0B060","8A5A3A"),wood=plain(43,W,"8C7488",.9,8),button=plain(44,W,"9A90A4"),paint=plain(45,W,"A06A78"),dark=plain(46,"3A2620","1C1214"))
'''+head[b:]
exec(compile(head,"tools","exec"))
DY=[]; DYE={}; HUE=[None]; patch0=patch
def patch(grid,mat,**k): # remembers what color each spot was dyed. HUE: another color for this piece only
    patch0(grid,mat,**k); c=HUE[0] or DYE.get(mat,"FFFFFF"); c=tuple(int(c[i:i+2],16)/255 for i in (0,2,4)); DY.extend([c]*(len(VS)-len(DY)))
globals()["patch"]=patch; tube0=tube; FINE=.70 # how finely everything is cut
def tube(pts,n,m,mat,**k): tube0(pts,max(4,round(n*FINE)),max(5,round(m*FINE)),mat,**k)
def ball(f,mat,n=20,m=28,lo=0,hi=1,limb=lambda p:(0,0,0),uv=(1,1),flip=False):
    n,m=max(5,round(n*FINE)),max(7,round(m*FINE)); patch([[f(V((math.sin(a)*math.cos(t),math.sin(a)*math.sin(t),-math.cos(a)))) for t in [j/m*math.tau for j in range(m)]] for a in [math.pi*(lo+(hi-lo)*(.01+.98*i/(n-1))) for i in range(n)]],mat,limb=limb,uv=uv,flip=flip)
def egg(c,r,mat,n=10,m=14,**k): ball(lambda d:V(c)+V((d.x*r[0],d.y*r[1],d.z*r[2])),mat,n,m,**k)
def lathe(rows,mat,m=28,c=(0,0),limb=lambda p:(0,0,0),dent=None,uv=(1,1)): # rows: (radius, height)
    patch([[V((c[0]+math.cos(t)*r*(1+(dent(t,z) if dent else 0)),c[1]+math.sin(t)*r*(1+(dent(t,z) if dent else 0)),z)) for t in [j/m*math.tau for j in range(m)]] for r,z in rows],mat,limb=limb,uv=uv)
NOPE=lambda p:(0,0,0)
def reset():
    global group
    for l in (VS,FS,UV,LB,GR,OPEN,PO,AR,LEG,WR,LO,VT,DY): l.clear()
    group=0; ARM[0]=WRIST[0]=lambda p:0.; LOOSE[0]=lambda p:(0,0); POSE[0]=NOPE; HUE[0]=None

# ---------- a person ----------
SH,EL,WR_=(.166,.004,1.352),(.222,.012,1.085),(.236,-.052,.858); HIP,KNEE_,ANK_=(.088,.004,.895),(.098,-.008,.488),(.104,.012,.098); NECK=1.445
def legs(boot=.20,mat="jeans",wide=1.,seat=1.): # tall boots go over the trousers, low ones under
    LEGS[0]=True
    for s in (-1,1):
        POSE[0]=lambda p:(S0(.93,.80,p.z),0,S0(.135,.075,p.z)); sh=lambda p,s=s:(0,S0(.53,.445,p.z),0) if s<0 else (0,0,S0(.53,.445,p.z))
        over=boot>.25; e_=(.047,.049) if over else (.061,.066); piece(); tube([(s*.070*seat,.006,.955,.080*wide*seat,.092*seat),(s*.086,.006,.84,.088*wide*seat,.094*wide*seat),(s*.094,.000,.66,.074*wide,.080*wide),(s*.098,-.006,.49,.062*wide,.066*wide),(s*.101,.004,.32,(.050 if over else .058*wide),(.053 if over else .062*wide)),(s*.104,.010,boot-.055,*e_)],46,22,mat,fold=lambda u,t,p:.0055*ridge(u*34+2*math.cos(t+u*4)+N(p,7)*3)*(bump(u,.56,.09)+bump(u,.95,.10)+.5*bump(u,.10,.10))+.004*N(p,9),limb=sh,uv=(1,1.6))
        one=(lambda p:(0,1,0)) if s<0 else (lambda p:(0,0,1)); piece(); tube([(s*.103,.010,boot+.02,*((.063,.066) if over else (.050,.053))),(s*.104,.011,boot-.01,*((.061,.064) if over else (.050,.053))),(s*.104,.012,.13,.047,.052),(s*.104,.010,.07,.045,.054)],14,20,"leather",limb=one,fold=lambda u,t,p:.003*ridge(u*20+t*2)*bump(u,.5,.4),uv=(1,.6))
        g=[]
        for i in range(18):
            u=i/17; y=.075-.252*u; wd=(.040+.010*math.sin(math.pi*min(1,u*1.1)))*(math.sqrt(max(.03,1-((u-.80)/.205)**2)) if u>.80 else 1)*(.75+.25*math.sqrt(u/.12) if u<.12 else 1); top=.118-.040*S0(.18,.55,u)-.022*S0(.70,1.,u); row=[]
            for j in range(20): t=j/20*math.tau; c_,s_=math.cos(t),math.sin(t); hz=(top-.022)/2; row.append((s*(.104+.012*u)+c_*wd,y,.022+hz+math.copysign(abs(s_)**.8,s_)*hz))
            g.append(row)
        piece(); patch(g,"leather",limb=one,uv=(1,1)); piece(); patch([[(s*(.104+.012*i/17)+(q[0]-s*(.104+.012*i/17))*1.07,q[1]-(.004 if i==17 else -.004 if i==0 else 0),(.024 if math.sin(j/20*math.tau)>0 else 0)) for j,q in enumerate(r)] for i,r in enumerate(g)],"sole",limb=one)
    LEGS[0]=False; POSE[0]=NOPE
def trunk(mat="coat",belly=0.,low=.86,hips=0.,chest=0.,folds=1.): # belly, hips, chest: how much rounder
    piece(); q=[(0,.006,low,.148+hips,.104+hips*.7),(0,.004-belly*.25,.95,.150+hips+belly*.5,.106+belly*.75),(0,.002-belly*.40,1.05,.146+belly*.7,.104+belly),(0,.002-belly*.22,1.16,.154+belly*.4,.106+belly*.6+chest*.5),(0,.004-chest*.4,1.27,.166,.108+belly*.2+chest),(0,.008,1.36,.163,.088),(0,.012,1.412,.118,.072),(0,.012,1.445,.074,.062),(0,.010,1.468,.058,.056)]
    tube(q,46,48,mat,fold=lambda u,t,p:folds*(.0065*ridge(5*t+u*12+N(p,5)*3)*bump(u,.62,.2)*abs(math.cos(t))**.6+.006*ridge(u*30+2*math.cos(t*2)+N(p,6)*3)*bump(u,.22,.14)+.004*N(p,8,2)),power=2.2,uv=(2,1.3)); return q
def skirt(top,hem,r0,r1,mat,n=9,deep=.10,open_=0.,rows=26,k0=0.,behind=False): # falls from the waist to the hem in folds. open_: a gap at the front, in radians
    m=60; g=[]; a0=(1 if behind else -1)*math.pi/2+open_; span=math.tau-2*open_
    for i in range(rows):
        u=i/(rows-1); w=S0(.05,1.,u); row=[]
        for j in range(m if not open_ else m+1):
            t=a0+span*j/m; f=math.sin(t*n+math.sin(t*3)*1.3); r=1+deep*w*f; bx=r0[0]+(r1[0]-r0[0])*u**.8; by=r0[1]+(r1[1]-r0[1])*u**.8; row.append((math.cos(t)*bx*r,.004+math.sin(t)*by*r,top+(hem-top)*u+.006*w*f))
        g.append(row)
    POSE[0]=lambda p:(k0*S0(top-.05,hem,p.z),0,0); piece()
    if open_: patch(g,mat,closed=False,uv=(3,1)); patch([[V(p)*1-V((V(p).x*.02,V(p).y*.02,0)) for p in r] for r in g],mat,closed=False,uv=(3,1),flip=True)
    else: patch(g,mat,uv=(3,1),caps=(False,False)); patch([[V((p[0]*.975,p[1]*.975,p[2]+.004)) for p in r] for r in g],mat,uv=(3,1),caps=(False,False),flip=True)
    if not open_: # a darker way in, so nobody sees up inside
        piece(); patch([[(p[0]*.96*k,p[1]*.96*k,hem+.10+(1-k)*.12) for p in g[-1]] for k in (1,.6,.1)],mat,uv=(1,.3),caps=(False,True))
    POSE[0]=NOPE
def arms(mat="coat",cuff=None,bare=None,size=1.): # bare: the sleeve ends at this share of the forearm, rolled up
    for s in (-1,1):
        sh,e,h=[V((s*p[0],p[1],p[2])) for p in (SH,EL,WR_)]; d=(h-e).normalized(); up=V((s*.104,.010,1.372)); end=bare if bare else .97
        ARM[0]=lambda p,s=s:S0(.128,.176,s*p.x+max(0,1.33-p.z)*.30); POSE[0]=lambda p,e=e,d=d:(0,S0(-.045,.045,(p-e).dot(d)),0); q=e.lerp(h,end)
        piece(); tube([(*up,.034*size,.050*size),(*(sh+V((-s*.020,0,-.004))),.050*size,.058*size),(*sh.lerp(e,.28),.052*size,.056*size),(*sh.lerp(e,.68),.050*size,.051*size),(*e,.046*size,.047*size),(*e.lerp(q,.5),.045*size,.044*size),(*q,.040*size,.038*size)],40,26,mat,side=(0,1,0),fold=lambda u,t,p:.0055*ridge(u*36+2*math.sin(t+u*5)+N(p,8)*2)*(bump(u,.62,.13)+.6*bump(u,.95,.10)+.4*bump(u,.12,.1)),uv=(1,1.4))
        if bare: piece(); tube([(*(q-d*.030),.043*size,.041*size),(*(q-d*.026),.049*size,.047*size),(*(q-d*.002),.049*size,.047*size),(*(q+d*.002),.040*size,.038*size)],8,22,cuff or mat,side=(0,1,0),uv=(1,.2)); piece(); tube([(*(q-d*.02),.034,.032),(*q.lerp(h,.55),.030,.027),(*h,.0245,.0195)],14,18,"skin",side=(0,1,0),uv=(1,.6))
        elif cuff: piece(); tube([(*(h-d*.045),.040*size,.038*size),(*(h-d*.040),.044*size,.042*size),(*(h-d*.004),.043*size,.041*size),(*(h+d*.000),.036*size,.034*size)],8,22,cuff,side=(0,1,0),uv=(1,.2))
        # the hand is closed round something, palm to the body: d down the fingers, dn out of the palm, q across it
        q_=V((0,-1,0)); q_=(q_-d*q_.dot(d)).normalized(); dn=d.cross(q_); dn=dn if dn.x*s<0 else -dn; WRIST[0]=lambda p,w=h,d=d:S0(-.014,.018,(p-w).dot(d)); w=h; ARM[0]=lambda p:1.
        piece(); tube([(*(w-d*.006),.0235,.0185),(*(w+d*.020),.0280,.0185),(*(w+d*.052),.0360,.0165),(*(w+d*.080),.0335,.0140)],14,18,"skin",side=q_,uv=(1,.5))
        for k in range(4):
            o=w+d*.074+q_*(1.5-k)*.0172; e_=(1.,1.06,1.02,.86)[k]; piece(); tube([(*o,.0094,.0094),(*(o+d*.024*e_+dn*.004),.0093,.0093),(*(o+d*.031*e_+dn*.026),.0088,.0088),(*(o+d*.012+dn*.042*e_),.0082,.0082),(*(o-d*.008+dn*.036),.0072,.0072),(*(o-d*.011+dn*.030),.0036,.0036)],16,9,"skin",side=q_,uv=(.4,.4))
        o=w+d*.028+q_*.026; piece(); tube([(*o,.0118,.0112),(*(o+d*.026+q_*.010+dn*.012),.0106,.0102),(*(o+d*.046-q_*.004+dn*.030),.0094,.0090),(*(o+d*.050-q_*.020+dn*.040),.0074,.0070),(*(o+d*.050-q_*.028+dn*.042),.0036,.0034)],14,10,"skin",side=q_,uv=(.4,.4))
        ARM[0]=WRIST[0]=lambda p:0.; POSE[0]=NOPE
C=V((0,-.012,1.600)); ONE=lambda p:(1,0,0); HEAD_=lambda p:(S0(1.445,1.515,p.z),0,0); JAW=[1.,0.]; HZ=[1.] # width of the jaw, size of the nose; how long the face is
def face(d):
    x,y,z=d; r=V((x*.0765,y*.0930,z*(.112 if z>0 else .106*HZ[0]))); front=max(0,-y); jaw=S0(.05,-.95,z); r.x*=1-(.24-.10*(JAW[0]-1)*4)*jaw; r.y*=1-.08*jaw*(y>0); r+=V((x*.005,-.004,0))*bump(z,-.34,.28)*bump(abs(x),.62,.26)
    k=1+JAW[1]; r+=V((0,-.0175*k,-.001))*front**9*bump(z,-.17,.13)*bump(x,0,.125*(1+.3*JAW[1]))+V((0,-.0075,0))*bump(z,.02,.16)*bump(x,0,.10)*front**5; r+=V((0,.0080,0))*front**3*bump(z,.05,.14)*(bump(x,.37,.17)+bump(x,-.37,.17)); r+=V((0,-.0045,0))*front**3*bump(z,.27,.09)*bump(abs(x),.36,.22); r+=V((0,-.0045,0))*front**4*bump(z,-.53,.08)*bump(x,0,.22); r+=V((0,-.0085,0))*front**3*bump(z,-.88,.14)*bump(x,0,.34); return C+r*1.02
F_=lambda x,z,o=.0:(lambda q:q+(q-C).normalized()*o)(face(V((x,-math.sqrt(max(.05,1-x*x-z*z)),z)).normalized()))
def features(brow="hair",smile=1.,old=0.,rosy=True,eye=1.,low=0.,bushy=0.): # low, bushy: the brows
    piece(); tube([(0,.014,1.425,.052,.054),(0,.008,1.475,.049,.051),(0,.002,1.545,.052,.056)],10,24,"skin",limb=HEAD_,uv=(1,.4)); piece(); ball(face,"skin",40,48,limb=ONE)
    for s in (-1,1):
        piece(); ball(lambda d,s=s:C+V((s*(.0790+.009*max(0,d.y)),.012,-.008))+V((d.x*.008,d.y*.0150,d.z*.0250)),"skin",10,14,limb=ONE); E=F_(s*.355,.045)
        LOOSE[0]=lambda p:(1,5); piece(); ball(lambda d,E=E:E+V((0,.0012,0))+V((d.x*.0112*eye,d.y*.0050+abs(d.x)*.0020,d.z*.0128*eye)),"dark",10,16,limb=ONE); HUE[0]="FFFFFF"; piece(); ball(lambda d,E=E:E+V((.0036,-.0032,.0046))+V((d.x*.0032,d.y*.002,d.z*.0036)),"paper",6,8,limb=ONE); HUE[0]=None; LOOSE[0]=lambda p:(0,0)
        L=lambda x,z,o,r1,r2,s=s:(*F_(s*x,z,o),r1,r2); piece(); tube(([L(.20,.185,-.0004,.0010,.0010),L(.36,.215,-.0002,.0019,.0016),L(.55,.110,-.0004,.0010,.0010)] if old else [L(.20,.17,-.0004,.0010,.0010),L(.36,.215,-.0002,.0019,.0016),L(.54,.150,-.0004,.0010,.0010)]),9,7,"dark",side=(0,0,1),limb=ONE)
        piece(); tube([L(.13,.315-low,.0006,.0022+bushy,.0020+bushy*.6),L(.35,.375-low,.0010,.0044+bushy,.0032+bushy),L(.60,.270-low*1.3,.0004,.0015,.0014)],10,8,brow,side=(0,0,1),limb=ONE)
        if rosy: HUE[0]=DYE.get("cheek","E89A86"); piece(); ball(lambda d,s=s:F_(s*.56+d.x*.15,-.26+d.z*.11,.0008 if d.y<0 else -.003),"skin",8,14,limb=ONE); HUE[0]=None
        if old: piece(); tube([L(.62,.030,-.0006,.0004,.0006),L(.69,.018,-.0004,.0010,.0009),L(.76,-.012,-.0006,.0004,.0006)],6,6,"dark",side=(0,0,1),limb=ONE)
    HUE[0]=DYE.get("lip","C2606A"); piece(); tube([(*F_(-.21,-.455+.05*smile,-.0006),.0010,.0012),(*F_(-.10,-.505,.0002),.0022,.0024),(*F_(0,-.520,.0005),.0028,.0032),(*F_(.10,-.505,.0002),.0022,.0024),(*F_(.21,-.455+.05*smile,-.0006),.0010,.0012)],13,8,"paint",side=(0,0,1),limb=ONE); HUE[0]=None
def hair(line=.42,back=-.75,puff=.09,waves=14): # over the crown and down the back of the head
    def cap(d):
        x,y,z=d; edge=line+(back-line)*S0(-.35,.35,y); e=S0(edge-.07,edge+.05,z); o=face(d)-C; return C+o*(1+(puff+.012)*e-.05*(1-e))+o.normalized()*.0028*ridge(math.atan2(z,abs(x)+.2)*waves+y*4)*e
    piece(); ball(cap,"hair",40,60,limb=ONE)
def beard(long=.05,full=.10,shades=("F1ECE4",)): # grows from the sideburns along the cheeks and the jaw, leaves the mouth free, and ends in locks of hair
    EDGE=((0,-.665),(.16,-.680),(.30,-.560),(.44,-.440),(.70,-.350),(1.0,-.200),(1.28,.030),(1.44,.240),(1.60,.300)); top=lambda t: float(np.interp(abs(t),[e[0] for e in EDGE],[e[1] for e in EDGE])) # where it starts, all the way round
    rnd=random.Random(5); at=lambda t,z:V((math.sin(t)*math.sqrt(max(0,1-z*z)),-math.cos(t)*math.sqrt(max(0,1-z*z)),z))
    def b(d):
        x,y,z=d; t=math.atan2(x,-y); rag=.030*math.sin(t*23+1)+.020*math.sin(t*41); e=S0(.02,-.11,z-top(t)+rag)*S0(1.72,1.52,abs(t)+.05*math.sin(z*30)); low=S0(-.30,-.92,z); o=face(d)-C; q=C+o*(1+full*(.34+.66*low)*e-.05*(1-e)); q.z-=long*.62*e*low*(1-.45*abs(x)); q.y-=.012*e*low; return q+o.normalized()*.0030*ridge(t*13+z*5+math.sin(z*9+t*4))*e
    piece(); HUE[0]=shades[-1]; ball(b,"hair",40,54,limb=ONE)
    for r in range(4): # locks, one row over the other, the topmost last
        r=3-r; n=(24,25,22,17)[r]; piece()
        for k in range(n):
            t=((k+.5+(r%2)*.5-.25)/n*2-1)*(1.50,1.42,1.22,.98)[r]+rnd.uniform(-.03,.03); z=top(t)-(.040,.190,.330,.455)[r]+rnd.uniform(-.040,.040)
            if z<-.97: z=-.97
            p=b(at(t,z)); out=(p-C); out.z*=.35; out.normalize(); mid=math.cos(t); L=(.032+long*(.30+.20*r)*max(0,mid)**1.2)*rnd.uniform(.84,1.18); w=(.0058+.0016*max(0,mid))*rnd.uniform(.85,1.15); sway=rnd.uniform(-.16,.16); side=V((math.cos(t),math.sin(t),0)); down=V((-.30*math.sin(t)*r/3+sway*side.x,-.10*mid,-1)).normalized()
            c1=rnd.choice((-1,1))*rnd.uniform(.0010,.0030); q=[p-out*.0060-down*.004,p-out*.0012+down*L*.14,p+out*.0014+down*L*.42+side*c1,p+out*.0010+down*L*.72+side*(c1*.4+sway*.004),p-out*.0022+down*L*1.0+side*(sway*.012-c1)]; HUE[0]=shades[rnd.randrange(len(shades))]; tube([(*q[0],w*.75,.0024),(*q[1],w,.0036),(*q[2],w*.95,.0040),(*q[3],w*.62,.0030),(*q[4],.0007,.0007)],11,8,"hair",side=side,limb=ONE)
    for s in (-1,1): # the mustache: strands that part under the nose, fall past the corners of the mouth and lose themselves in the beard
        piece()
        for k,(z0,x1,z1,x2,z2,x3,z3,w) in enumerate(((-.395,.17,-.455,.30,-.560,.37,-.700,.0070),(-.370,.20,-.410,.36,-.500,.46,-.640,.0082),(-.350,.18,-.368,.34,-.420,.50,-.540,.0066))):
            HUE[0]=shades[k%len(shades)]; tube([(*F_(s*.018,z0,.003),w*.45,.0040),(*F_(s*x1*.5,(z0+z1)/2+.004,.0085),w*.92,.0072),(*F_(s*x1,z1,.0110),w,.0078),(*F_(s*x2,z2,.0115),w*.86,.0066),(*F_(s*x3,z3,.0085),.0010,.0010)],18,10,"hair",side=(0,0,1),limb=ONE,fold=lambda u,t,p:.0011*ridge(t*3+u*6))
    HUE[0]=None
def tails(side,drop,puff=.030,k=1.): # a plait or a lock from behind the ear
    pass
def buttons(zs,y,r=.0095,x=0.,mat="button"):
    for z,yy in zip(zs,y): piece(); tube([(x,yy+.003,z,r*.9,r*.9),(x,yy-.002,z,r,r),(x,yy-.005,z,r*.72,r*.72)],5,12,mat,side=(1,0,0))
def front(q,z,x=0.): # how far out the front of the trunk is at a height
    a=np.array(q); f=lambda c:float(np.interp(z,a[:,2],a[:,c])); return f(1)-f(4)*max(0,1-abs(x/f(3))**2.2)**(1/2.2)
def panel(q,x0,x1,z0,z1,mat,off=.007,n=18,m=16,round_=0.,k=NOPE): # a piece of cloth that lies on the front of the trunk
    def P_(u,v): z=z0+(z1-z0)*v; w=1-round_*(1-v)**4; x=(x0+(x1-x0)*u); x*=w; return V((x,front(q,z,x)-off,z))
    g=[[P_(j/(m-1),i/(n-1)) for j in range(m)] for i in range(n)]; piece(); patch(g,mat,closed=False,limb=k,uv=(1,1),flip=True); patch([[p+V((0,.004,0)) for p in r] for r in g],mat,closed=False,limb=k,uv=(1,1))

# ---------- the six ----------
FOLK={}
def finish(name,scale=1.,big=1.10): # big: a child's head is larger for their body
    if big!=1.:
        for i,p in enumerate(VS):
            if LB[i][0]>0: k=LB[i][0]; q=V((0,0,1.445)); VS[i]=p.lerp(q+(p-q)*big,k)
    FOLK[name]=dict(vs=[p*scale for p in VS],fs=list(FS),uv=list(UV),lb=list(LB),po=list(PO),ar=list(AR),wr=list(WR),lo=list(LO),gr=list(GR),op=list(OPEN),dy=list(DY),scale=scale)

# the baker: round, a tall white hat, sleeves rolled up, a big apron
reset(); DYE.update(coat="F0DDB6",scarf="FFFFFF",jeans="7C8FB4",leather="8A5636",sole="D8C39C",skin="E6A888",hair="7A4A2E",cheek="E48A78",lip="B8545C",button="C89A5A"); JAW[:]=[1.25,.25]
legs(boot=.14); q=trunk(belly=.075); arms(cuff="coat",bare=.38,size=1.10); features(smile=1.4); hair(line=.40); beard(long=0,full=0) if 0 else None
for s in (-1,1): piece(); tube([(*F_(s*.01,-.385,.004),.0060,.0060),(*F_(s*.17,-.400,.011),.0115,.0095),(*F_(s*.36,-.400,.012),.0085,.0070),(*F_(s*.52,-.31,.010),.0018,.0016)],14,10,"hair",side=(0,0,1),limb=ONE,fold=lambda u,t,p:.0014*ridge(t*3+u*5))
q2=[(r[0],r[1],r[2],r[3]+.004,r[4]+.004) for r in q]; panel(q2,-.110,.110,1.00,1.33,"scarf",.012,n=26); skirt(1.05,.60,(.226,.232),(.215,.200),"scarf",n=8,deep=.035,open_=0.62,behind=True) # apron
HUE[0]="F2EEE6"; piece(); tube([(0,-.006,1.036,.228,.232),(0,-.006,1.046,.232,.237),(0,-.006,1.062,.231,.236),(0,-.006,1.070,.223,.228)],6,48,"scarf",uv=(2,.2),caps=(False,False)); HUE[0]=None
for s in (-1,1): piece(); tube([(s*.080,front(q,1.33,.08)-.006,1.32,.012,.004),(s*.070,-.040,1.425,.012,.004),(s*.050,.050,1.462,.012,.004),(0,.074,1.468,.012,.004)],16,8,"scarf",side=(1,0,0))
lathe([(.077,1.655),(.084,1.660),(.0845,1.715),(.080,1.722),(.092,1.748),(.112,1.790),(.108,1.825),(.080,1.845),(.03,1.852)],"scarf",36,(0,.004),ONE,lambda t,z:.075*math.sin(t*7+math.sin(t*2))*S0(1.72,1.80,z)); finish("baker",1.0)

# the fisher: yellow oilskins, a sou'wester, a white beard
reset(); DYE.update(coat="F2B92E",hat="F2B92E",scarf="3E6FA8",jeans="3E5C8C",leather="3C5648",sole="6A6070",skin="D99A78",hair="F1ECE4",cheek="D9806A",button="FFF6E0"); JAW[:]=[1.1,.2]
legs(boot=.38,wide=.98,seat=.86); q=trunk(belly=.03,low=.86,hips=.026); skirt(.93,.56,(.186,.138),(.222,.172),"coat",n=6,deep=.045); arms(cuff="coat",size=1.18); features(smile=1.4,old=1.,low=.075,bushy=.0016); hair(line=.50); beard(long=.040,full=.16,shades=("F6F1EA","ECE5DF","FFFDF8","DDD5D4"))
piece(); tube([(0,.010,1.425,.088,.080),(0,.008,1.452,.084,.078),(0,.004,1.484,.072,.072),(0,.004,1.496,.062,.062)],10,32,"scarf",limb=lambda p:(.3*S0(1.44,1.50,p.z),0,0),fold=lambda u,t,p:.006*ridge(t*3+u*8))
buttons((1.30,1.18,1.06,.95),[front(q,z)-.010 for z in (1.30,1.18,1.06,.95)],.0125); T_=lambda p:(1,0,0); piece(); g=[]
for i in range(16): # the hat: a dome with a brim, long behind
    u=i/15; row=[]
    for j in range(44):
        t=j/44*math.tau; c,s_=math.cos(t),math.sin(t); back=max(0,s_)
        if u<.62: a=u/.62*math.pi/2; r=(.091*math.sin(a+.02),.108*math.sin(a+.02)); z=1.655+.082*math.cos(a)
        else: v=(u-.62)/.38; r=(.091+.050*v,.108+.034*v+.070*v*back**1.5); z=1.655-.020*v-.055*v*v*back+.008*v*max(0,-s_)
        row.append((c*r[0]*(1+.010*math.sin(t*6)*(u<.6)),.006+s_*r[1],z))
    g.append(row)
patch(g,"hat" if 0 else "coat",limb=T_,uv=(2,.8),caps=(True,False)); patch([[V((p[0]*.985,p[1]*.985,p[2]-.005)) for p in r] for r in g[9:]],"coat",limb=T_,uv=(2,.3),caps=(False,False),flip=True); finish("fisher",1.0)

# the lamplighter: tall and thin, a long blue coat, a bowler hat, a red scarf
reset(); DYE.update(coat="3F5FA6",hat="4A3A56",scarf="D8483C",jeans="6A5A78",leather="4A3440",sole="6A6070",skin="B87A56",hair="2E2226",cheek="C06E56",lip="8E4448",button="F2C65A"); JAW[:]=[.96,.1]
legs(boot=.12,wide=.84,seat=.84); q=trunk(belly=-.004,low=.88,hips=.006); skirt(.965,.42,(.158,.110),(.210,.175),"coat",n=5,deep=.05,open_=.10); arms(cuff="scarf" if 0 else "coat",size=1.0); features(smile=.8); hair(line=.44)
piece(); tube([(0,.008,1.428,.082,.076),(0,.004,1.455,.080,.076),(0,.000,1.485,.072,.072),(0,.000,1.500,.060,.062)],10,32,"scarf",limb=lambda p:(.3*S0(1.44,1.50,p.z),0,0),fold=lambda u,t,p:.007*ridge(t*3+u*8)); piece(); tube([(.030,-.078,1.462,.024,.010),(.042,-.112,1.40,.028,.009),(.046,-.126,1.30,.030,.008),(.050,-.122,1.19,.031,.007),(.052,-.120,1.165,.028,.005)],20,14,"scarf",side=(1,0,0),fold=lambda u,t,p:.002*ridge(t*4+u*8))
for s in (-1,1): buttons((1.26,1.14,1.02),[front(q,z,.045)-.006 for z in (1.26,1.14,1.02)],.0105,s*.045,"metal")
lathe([(.012,1.795),(.055,1.789),(.082,1.762),(.090,1.715),(.0885,1.668),(.092,1.664),(.118,1.666),(.134,1.678),(.137,1.684),(.133,1.682),(.112,1.660),(.088,1.655)],"coat" if 0 else "leather",40,(0,.004),ONE); HUE[0]="D8483C"; lathe([(.0905,1.668),(.0925,1.670),(.0930,1.690),(.0905,1.692)],"scarf",40,(0,.004),ONE); HUE[0]=None; finish("lamplighter",1.06)

# the gardener: straw hat, dungarees over a checked shirt, tall boots, a long plait
reset(); DYE.update(coat="E0604E",scarf="F7D9A8",jeans="4F9A8C",leather="7A9A3E",sole="C8A878",skin="8A5238",hair="2A1C1E",cheek="A8584A",lip="9A3E46",button="F2C65A",canvas="F4CE6A"); JAW[:]=[.92,-.1]
legs(boot=.36,wide=1.10,seat=.95); q=trunk(low=.90,hips=.018,chest=.014); arms(cuff="coat",bare=.55,size=.98); features(smile=1.2); hair(line=.42); q2=[(r[0],r[1],r[2],r[3]+.007,r[4]+.007) for r in q]; piece(); tube([(0,.006,.86,.176,.126)]+[(r[0],r[1],r[2],r[3]+.009,r[4]+.009) for r in q[1:4]],20,48,"jeans",fold=lambda u,t,p:.004*N(p,8,2),power=2.2,uv=(2,1),caps=(False,False)); panel(q2,-.095,.095,1.10,1.31,"jeans",.012,n=22); panel(q2,-.045,.045,1.17,1.25,"jeans",.020)
for s in (-1,1): piece(); tube([(s*.074,front(q,1.30,.074)-.016,1.295,.015,.005),(s*.082,-.068,1.395,.015,.005),(s*.080,.030,1.428,.015,.005),(s*.066,.118,1.33,.015,.005),(s*.050,.132,1.24,.015,.005),(s*.036,.122,1.13,.015,.005)],24,8,"jeans",side=(1,0,0)); buttons((1.285,),(front(q,1.285,.074)-.016,),.0115,s*.074,"metal")
piece(); tube([(.030,.078,1.52,.026,.024),(.045,.100,1.44,.024,.022),(.062,.108,1.34,.022,.021),(.070,.112,1.24,.018,.017),(.070,.112,1.19,.013,.012),(.069,.112,1.15,.004,.004)],40,14,"hair",limb=lambda p:(S0(1.38,1.50,p.z),0,0),fold=lambda u,t,p:.0055*ridge(u*30+math.cos(t)*1.5)); HUE[0]="E0604E"; piece(); tube([(.070,.112,1.20,.0185,.0175),(.070,.112,1.19,.0190,.0180),(.070,.112,1.18,.0165,.0155)],5,12,"scarf"); HUE[0]=None
g=[]
for i in range(20): # a wide straw hat, a little out of true
    u=i/19; row=[]
    for j in range(52):
        t=j/52*math.tau; c,s_=math.cos(t),math.sin(t)
        if u<.45: a=u/.45; r=.012+.084*min(1,a*1.35)**.55; z=1.782-.012*a-.095*max(0,a-.55)/.45
        else: v=(u-.45)/.55; r=.096+.128*v; z=1.675-.016*v+.012*math.sin(t*2+.6)*v+.010*v*v*math.sin(t*3)
        row.append((c*r*(1.),.008+s_*r*1.08,z+.012*s_*(u>.45)))
    g.append(row)
piece(); patch(g,"canvas",limb=ONE,uv=(3,1),caps=(True,False)); patch([[V((p[0]*.99,.008+(p[1]-.008)*.99,p[2]-.006)) for p in r] for r in g[8:]],"canvas",limb=ONE,uv=(3,.5),caps=(False,False),flip=True); lathe([(.0965,1.683),(.0990,1.685),(.0995,1.708),(.0970,1.710)],"coat",40,(0,.008),ONE); finish("gardener",.97)

# the grandmother: a long violet skirt, a shawl, silver hair in a bun, round glasses
reset(); DYE.update(coat="E8DCC8",scarf="C9506E",jeans="7E6AB0",leather="5A4048",sole="6A6070",skin="E8B498",hair="CDC3D4",cheek="E48E84",lip="C0606A",button="F2C65A",metal="C89A3E"); JAW[:]=[1.05,0.]
legs(boot=.12,wide=.8); q=trunk(belly=.040,low=.90,hips=.030,chest=.014); skirt(1.03,.085,(.186,.150),(.262,.232),"jeans",n=10,deep=.055,rows=34); arms(cuff="coat",size=1.05); features(brow="hair",smile=1.5,old=1.); hair(line=.44,back=-.62,puff=.075); HUE[0]="FBF6EC"; skirt(1.04,.46,(.198,.164),(.250,.216),"scarf",n=10,deep=.050,open_=.98,behind=True); HUE[0]=None
piece(); ball(lambda d:C+V((0,.088,.070))+V((d.x*.044,d.y*.036,d.z*.040))+V(d)*.004*ridge(math.atan2(d.x,d.z)*5+d.y*3),"hair",18,26,limb=ONE); g=[]
for i in range(18): # the shawl: round the shoulders, down to a point behind
    u=i/17; row=[]
    for j in range(60):
        t=j/60*math.tau; c,s_=math.cos(t),math.sin(t); back=max(0,s_); fr=max(0,-s_); z=1.462-(.195+.23*back**1.6-.03*fr**2)*u; w=.066+(.158)*u**.55; dp=.064+(.086+.030*back)*u**.6; f=.010*u*math.sin(t*8+u*3); row.append((c*(w+f),.010+s_*(dp+f)-(.012*fr*u),z+.016*abs(c)*u*(1-u)*2))
    g.append(row)
SHAWL=lambda p:(0,0,0); ARM[0]=lambda p:.35*S0(.150,.215,abs(p.x))*S0(1.40,1.28,p.z); piece(); patch(g,"scarf",uv=(3,1),caps=(False,False),flip=False); patch([[V((p[0]*.965,p[1]*.965,p[2]-.004)) for p in r] for r in g],"scarf",uv=(3,1),caps=(False,False),flip=True); ARM[0]=lambda p:0.
piece(); egg((0,front(q,1.33)-.052,1.325),(.017,.010,.017),"metal")
for s in (-1,1): # glasses
    e=F_(s*.355,.035,.010); piece(); ring_=[(*(e+V((math.cos(t)*.0200,-.001,math.sin(t)*.0190))),.0017,.0017) for t in [k/16*math.tau for k in range(17)]]; tube(ring_,34,6,"metal",side=(0,1,0),limb=ONE); piece(); tube([(*(e+V((s*.020,0,.003))),.0014,.0014),(s*.082,-.020,e.z+.006,.0014,.0014),(s*.088,.020,e.z+.004,.0014,.0014)],10,6,"metal",side=(0,0,1),limb=ONE)
e=F_(0,.035,.010); piece(); tube([(e.x-.0085,F_(-.355,.035,.010).y-.004,e.z+.002,.0014,.0014),(0,e.y-.002,e.z+.007,.0014,.0014),(e.x+.0085,F_(.355,.035,.010).y-.004,e.z+.002,.0014,.0014)],8,6,"metal",side=(0,0,1),limb=ONE); finish("grandmother",.92)

# the child: a striped jersey, shorts, a paper crown
reset(); DYE.update(coat="F4F0E6",scarf="3E8FD0",jeans="D9584A",leather="F2C14A",sole="FFFFFF",skin="C98A62",hair="4A2E26",cheek="D9786A",lip="B8525A",button="F2C65A"); JAW[:]=[1.12,-.45]
for s in (-1,1): # bare knees, long socks
    LEGS[0]=True; POSE[0]=lambda p:(S0(.93,.80,p.z),0,S0(.135,.075,p.z)); sh=lambda p,s=s:(0,S0(.53,.445,p.z),0) if s<0 else (0,0,S0(.53,.445,p.z)); piece(); tube([(s*.092,.002,.70,.060,.064),(s*.097,-.004,.55,.053,.056),(s*.099,-.006,.48,.052,.055),(s*.101,.004,.30,.050,.054),(s*.104,.010,.10,.040,.043)],30,20,"skin",limb=sh,uv=(1,1)); LEGS[0]=False; POSE[0]=NOPE
LEGS_=legs; k0=len(VS); legs(boot=.13,mat="jeans",wide=1.12,seat=1.12);
for i in range(k0,len(VS)): # the trousers end above the knee
    if max(abs(a-int("D9584A"[j:j+2],16)/255) for a,j in zip(DY[i],(0,2,4)))<.01: z=VS[i].z; VS[i].z=.60+(z-.075)*(.955-.60)/(.955-.075); s=1 if VS[i].x>0 else -1; c=V((s*.092,.004,VS[i].z)); VS[i]=c+(VS[i]-c)*(1+.30*S0(.80,.60,VS[i].z)); LB[i]=(0,0,0); PO[i]=(S0(.93,.80,VS[i].z),0,0)
q=trunk(low=.90,belly=.004); K0=len(VS)
arms(cuff="scarf",size=1.05)
for i in range(K0-1): pass
for i in range(len(VS)): # a striped jersey
    if max(abs(a-int("F4F0E6"[j:j+2],16)/255) for a,j in zip(DY[i],(0,2,4)))<.01 and VS[i].z<1.38: t=(VS[i].z/.085)%1; DY[i]=(.243,.561,.816) if t<.45 else DY[i]
HZ[0]=.90; features(smile=1.6,eye=1.18,rosy=True); hair(line=.36,puff=.11,waves=9)
rnd=random.Random(4)
for k in range(11): x0=(k/10*2-1)*.62; r1=F_(x0*.8,.62-.25*abs(x0),.010); r2=F_(x0+rnd.uniform(-.06,.06),.33+rnd.uniform(-.04,.06),.006); r0=F_(x0*.4,.86,.010); piece(); tube([(*r0,.012,.005),(*r1,.014,.007),(*r2,.002,.002)],10,10,"hair",side=(1,0,0),limb=ONE)
g=[]
for z in (1.672,1.690,1.708): g.append([(math.cos(j/40*math.tau)*.092,.004+math.sin(j/40*math.tau)*.104,z) for j in range(40)])
g.append([(math.cos(j/40*math.tau)*.095,.004+math.sin(j/40*math.tau)*.107,1.712+.036*(1-abs((j/40*8)%1*2-1))) for j in range(40)]); HUE[0]="F6CF4A"; piece(); patch(g,"paper",limb=ONE,uv=(3,.5),caps=(False,False)); patch([[V((p[0]*.97,.004+(p[1]-.004)*.97,p[2])) for p in r] for r in g],"paper",limb=ONE,uv=(3,.5),caps=(False,False),flip=True); HUE[0]=None; piece(); tube([(0,.012,1.448,.066,.064),(0,.010,1.462,.064,.062),(0,.008,1.474,.056,.054)],6,28,"scarf")
HZ[0]=1.; finish("child",.66,1.46)

# ---------- what they carry. Held at the origin: a shaft runs along x, a handle too. ----------
Z0=lambda p:(0,0,0)
def rod(rows,mat,m=9,side=(0,0,1)): piece(); tube([(x,y,z,r,r) for x,y,z,r in rows],max(4,len(rows)*4),m,mat,side=side,uv=(.4,1))
reset(); DYE.update(wood="A8683C",metal="C8CCDA",scarf="D8483C"); rod([(-.34,0,0,.013),(-.32,0,0,.0145),(-.06,0,0,.0145),(-.05,0,0,.011),(.5,0,0,.0085),(1.4,0,0,.0055),(2.1,0,0,.003)],"wood"); piece(); tube([(-.03,-.018,-.026,.020,.020),(-.03,.018,-.026,.020,.020)],4,14,"metal",side=(1,0,0)); HUE[0]="C8CCDA"; rod([(-.03,.022,-.026,.003),(-.03,.034,-.026,.003),(-.012,.036,-.032,.004)],"metal",6); HUE[0]=None
for x in (.5,.95,1.4,1.8): piece(); tube([(x-.004,0,0,.0085,.0085),(x+.004,0,0,.0085,.0085)],4,8,"scarf"); 
finish("rod")
reset(); DYE.update(paper="F4F0F0",scarf="E0483C"); piece(); tube([(0,0,0,.0016,.0016),(0,0,-.5,.0016,.0016),(0,0,-1.,.0016,.0016)],6,5,"paper"); finish("line")
reset(); piece(); egg((0,0,.03),(.026,.026,.034),"scarf"); HUE[0]="FFFFFF"; piece(); tube([(0,0,.034,.0262,.0262),(0,0,.062,.017,.017),(0,0,.10,.005,.005)],8,12,"paper"); HUE[0]=None; finish("float")
reset(); DYE.update(wood="8A5A3C",metal="D9B25A",paint="FFB43A"); rod([(-.95,0,0,.012),(-.94,0,0,.015),(1.32,0,0,.012),(1.33,0,0,.010)],"wood"); piece(); tube([(1.30,0,0,.017,.017),(1.34,0,0,.020,.020),(1.40,0,0,.012,.012)],8,12,"metal"); rod([(1.36,0,0,.007),(1.42,0,.03,.006),(1.44,0,.07,.006),(1.41,0,.09,.004)],"metal",8); HUE[0]="FFC24A"; piece(); tube([(1.39,0,0,.010,.010),(1.425,0,0,.021,.021),(1.47,0,0,.013,.013),(1.515,0,0,.001,.001)],14,12,"paint"); HUE[0]=None; finish("pole")
reset(); DYE.update(wood="B07A48",metal="7A8098"); rod([(-.62,0,0,.012),(-.61,0,0,.0145),(.96,0,0,.0145),(.97,0,0,.012)],"wood"); rod([(.95,-.20,0,.012),(.96,-.20,0,.014),(.965,.20,0,.014),(.955,.20,0,.012)],"wood",9,(1,0,0))
for k in range(9): y=-.18+k*.045; rod([(.96,y,0,.006),(.99,y,-.02,.006),(1.0,y,-.075,.0045),(.99,y,-.095,.002)],"metal",6,(0,1,0))
finish("rake")
def wicker(rx,ry,h,k=1.,base=0.): # a woven basket, standing below its handle
    g=[]
    for i in range(12):
        u=i/11; g.append([(math.cos(t)*rx*(.74+.26*u**.7)*(1+.018*math.sin(t*22+i*math.pi)),math.sin(t)*ry*(.74+.26*u**.7)*(1+.018*math.sin(t*22+i*math.pi)),base+h*u) for t in [j/44*math.tau for j in range(44)]])
    piece(); patch(g,"canvas",uv=(3,1)); patch([[V((p[0]*.93,p[1]*.93,p[2]+.006)) for p in r] for r in g],"canvas",uv=(3,1),caps=(False,False),flip=True); piece(); tube([(math.cos(t)*rx,math.sin(t)*ry,base+h,.011,.011) for t in [j/20*math.tau for j in range(21)]],60,8,"canvas",side=(0,0,1),fold=lambda u,t,p:.0025*ridge(u*60+t))
reset(); DYE.update(canvas="D9A25E",scarf="F6F0E2",wood="D98A44"); wicker(.235,.165,.115,base=-.02) # a wide basket of loaves, carried in front
rnd=random.Random(9)
for k,(x,y,a) in enumerate(((-.12,.02,.5),(.02,-.05,1.3),(.13,.03,.2),(-.03,.07,2.2),(.06,.05,.9))):
    d=V((math.cos(a),math.sin(a),0)); c=V((x,y,.095+.022*(k%3))); HUE[0]=("D98A44","E8A85A","C97838")[k%3]; piece(); tube([(*(c-d*.095),.008,.008),(*(c-d*.075),.034,.030),(*c,.045,.040),(*(c+d*.075),.034,.030),(*(c+d*.095),.008,.008)],22,16,"skin",side=(0,0,1),fold=lambda u,t,p:.0075*ridge(u*16)*S0(.0,.6,math.cos(t)),uv=(1,1))
HUE[0]=None; finish("bread")
reset(); DYE.update(canvas="C98F52",scarf="F6F0E2"); wicker(.135,.100,.10,base=-.25); piece(); tube([(-.128,0,-.16,.008,.008),(-.118,0,-.07,.009,.009),(-.070,0,-.012,.010,.010),(0,0,.0,.011,.011),(.070,0,-.012,.010,.010),(.118,0,-.07,.009,.009),(.128,0,-.16,.008,.008)],40,9,"canvas",side=(0,1,0),fold=lambda u,t,p:.002*ridge(u*70+t)); piece(); g=[]
for i in range(8): u=i/7; g.append([(math.cos(t)*.128*u*(1+.05*math.sin(t*5)*u)+.0001,math.sin(t)*.094*u*(1+.05*math.sin(t*5)*u),-.150+.030*(1-u*u)+.010*math.sin(t*6)*u) for t in [j/32*math.tau for j in range(32)]])
patch(g,"scarf",uv=(2,1),caps=(True,False)); finish("basket")
reset(); DYE.update(paint="E0483C",paper="F6F2EA"); piece(); tube([(0,0,0,.0016,.0016),(.008,0,.35,.0016,.0016),(-.006,.004,.72,.0016,.0016),(0,0,1.02,.0016,.0016)],14,5,"paper"); piece(); ball(lambda d:V((0,0,1.205))+V((d.x*.150,d.y*.150,d.z*.178*(1. if d.z>0 else 1.04)))*(1-.0*d.z)+V((-d.x,-d.y,0))*.045*S0(-.2,-1.,d.z),"paint",28,36); piece(); tube([(0,0,1.034,.004,.004),(0,0,1.022,.011,.011),(0,0,1.012,.013,.013)],6,10,"paint"); HUE[0]="FFE9DC"; piece(); ball(lambda d:V((-.060,-.108,1.285))+V((d.x*.020+d.z*.012,d.y*.006,d.z*.036)),"paper",8,12); HUE[0]=None; finish("balloon")

# ---------- build, shade, export ----------
sc=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
small=sheet.reshape(P*2,2,P*2,2,4).mean((1,3)).astype(np.float32); Q=P*2
im=bpy.data.images.new("folk",Q,Q,alpha=True); im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set(small.ravel()); im.filepath_raw=(os.environ.get("TMPDIR","/tmp")+"/folk.png"); im.file_format='PNG'; im.save(); im.pack()
m=bpy.data.materials.new("folk"); m.use_nodes=True; nt=m.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); t=nt.nodes.new("ShaderNodeTexImage"); t.image=im; nt.links.new(t.outputs[0],bs.inputs["Base Color"]); nt.links.new(t.outputs[1],bs.inputs["Alpha"])
R=random.Random(2); rays=[V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized() for _ in range(18)]; total=0
if "ONLY" in os.environ: FOLK={k:v for k,v in FOLK.items() if k in os.environ["ONLY"].split(",")}
for name,f in FOLK.items():
    vs,fs=f["vs"],f["fs"]; me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs],[],fs); uvl=me.uv_layers.new(name="UVMap"); i=0
    for q in f["uv"]:
        for u in q: uvl.data[i].uv=u; i+=1
    me.shade_smooth(); me.update(); tree=BVHTree.FromPolygons(vs,fs); body=[q for q in fs if max(f["ar"][k] for k in q)<.5]; tree0=BVHTree.FromPolygons(vs,body) if body else tree
    A=lambda n,k:me.attributes.new(n,k,'POINT'); col=me.color_attributes.new("Col",'FLOAT_COLOR','POINT'); lim,pos,tin,grp,arm,loo=A("_limb",'FLOAT_VECTOR'),A("_pose",'FLOAT_VECTOR'),A("_tint",'FLOAT_VECTOR'),A("_group",'FLOAT'),A("_arm",'FLOAT2'),A("_loose",'FLOAT2'); gv=[0]*len(vs)
    for q,g_ in zip(fs,f["gr"]):
        for k in q: gv[k]=g_
    for i,v in enumerate(me.vertices):
        a=0; tr=tree if f["ar"][i]>.5 else tree0
        for n in ((v.normal,-v.normal) if f["op"][i] else (v.normal,)):
            hit=tot=0
            for r in rays: d=r if r.dot(n)>0 else -r; w=d.dot(n); h=tr.ray_cast(v.co+n*.004,d,.20); tot+=w; hit+=w*(1-(h[3]/.20)**.8) if h[0] is not None else 0
            a=max(a,1-hit/max(tot,1e-6))
        a=max(.12,min(1,a))**1.4; col.data[i].color=(a,a,a,1); lim.data[i].vector=f["lb"][i]; pos.data[i].vector=f["po"][i]; tin.data[i].vector=f["dy"][i]; grp.data[i].value=gv[i]; arm.data[i].vector=(f["ar"][i],f["wr"][i]); loo.data[i].vector=f["lo"][i]
    me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.color_attributes.active_color=col; n=sum(len(q)-2 for q in fs); total+=n; print("FOLK",name,"tris",n,"verts",len(vs),"pieces",max(gv),"tall",round(max(v.z for v in vs),2))
for o in bpy.data.objects: o.select_set(True)
bpy.context.view_layer.objects.active=bpy.data.objects[list(FOLK)[0]]; OUT=os.environ.get("FOLK_OUT",ROOT+"/public/models/folk.glb")
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=90,export_vertex_color='ACTIVE',export_attributes=True); print("FOLK all",total,"MB",round(os.path.getsize(OUT)/1e6,2))
if "--" in sys.argv: # a quick look, dyed
    out=sys.argv[sys.argv.index("--")+1]
    for o in bpy.data.objects:
        me=o.data; c2=me.color_attributes.new("See",'FLOAT_COLOR','POINT')
        for i,d in enumerate(c2.data): a=me.color_attributes["Col"].data[i].color[0]; q=me.attributes["_tint"].data[i].vector; d.color=(q[0]**2.2*(.35+.65*a),q[1]**2.2*(.35+.65*a),q[2]**2.2*(.35+.65*a),1)
        me.color_attributes.active_color=c2
    sc.render.engine="BLENDER_WORKBENCH"; sc.display.shading.light="STUDIO"; sc.display.shading.color_type="VERTEX"; sc.display.shading.show_cavity=True; sc.display.shading.show_object_outline=True; sc.render.resolution_x=520; sc.render.resolution_y=900; cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=70; people=os.environ["ONLY"].split(",") if "ONLY" in os.environ else ["baker","fisher","lamplighter","gardener","grandmother","child"]
    for o in bpy.data.objects: o.hide_render=o.name!="c"
    for n in people:
        o=bpy.data.objects[n]; o.hide_render=False; tall=max(v.co.z for v in o.data.vertices)
        for k,(az,el,far,z) in enumerate(((22,4,3.4*tall/1.75,tall*.5),(-150,8,3.4*tall/1.75,tall*.5),(14,2,1.0,tall*(.895 if n!="child" else .82)))):
            a,b=math.radians(az),math.radians(el); at=V((0,0,z)); d=V((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b))); cam.location=at+d*far*1.35; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f"{out}_{n}_{k}.png"; bpy.ops.render.render(write_still=True)
        o.hide_render=True
