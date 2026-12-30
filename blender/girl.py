"""The little girl at the table, about six. Run without opening Blender:  blender -b --factory-startup --python blender/girl.py [-- look.png]
Origin: where she meets her cushion. Faces -Y. Metres (0.64 from seat to crown). Built with the painter's tools, and with the same joints, so the same body code moves her."""
import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src=open(ROOT+"/blender/painter.py").read(); head=src[:src.index("# coat: seat, waist")]; tail=src[src.index("# the brush belongs in their right hand"):]
a=head.index("PIC=dict("); b=head.index("sheet=np.zeros"); LOOK=dict(dress=("F2C14A","B5702E"),trim=("FBF4E2","C2B3C8"),bow=("D9485A","7C2145"),sock=("FBF4E2","3E9C98"),shoe=("C23B4A","5C1838"),skin=("DFA079","9A5560"),hair=("5B3526","21141F"),crayon=("3E8FD0","1F4A86")) # her colors: change them here
head=head[:a]+'''
def striped(seed,base,dark,other,n):
    a,b_=wool(seed,base,dark),wool(seed+1,other,"1F5A66"); m=((Y*n)%1>.5)[...,None]; o=np.where(m,b_,a); o[...,3]=np.minimum(o[...,3],1-.55*np.clip(1-np.abs(((Y*n*2)%1)-.5)/.5*1-.90,0,1)*10*.3); return o
PIC=dict(coat=wool(21,*LOOK["dress"]),hat=wool(22,*LOOK["bow"]),scarf=wool(23,*LOOK["trim"]),jeans=striped(24,LOOK["sock"][0],"B9A9C0",LOOK["sock"][1],15),leather=leather(25,*LOOK["shoe"]),sole=plain(6,"D8C39C","7A6470"),
 skin=plain(27,*LOOK["skin"],.40),hair=hair(28,*LOOK["hair"]),canvas=plain(29,"E88C76","C8705F",.3),metal=plain(10,"A9B2C6","5B6285"),paper=plain(11,"FFFDF4","E9E0E4",.2),bristle=hair(12,"B9783F","5B3130"),wood=plain(13,*LOOK["crayon"],.5),button=plain(14,"E8D3A2","8F6A52"),paint=plain(15,"D8606A","96324E"),dark=plain(16,"3A2620","1C1214"))
'''.replace('LOOK["','LOOK_["')+head[b:]
LOOK_=LOOK; exec(compile(head,"tools","exec"))
HEAD=lambda p:(S0(.360,.402,p.z),0,0); ONE=lambda p:(1,0,0)
HIPZ,KN,AN=.062,(.072,-.275,.066),(.074,-.300,-.185)
# ---------- dress ----------
def folds(u,t,p): return .0045*bump(u,.42,.2)*ridge(6*t+u*9+N(p,9)*2)+.003*N(p,14,2)
piece(); tube([(0,.004,.020,.088,.074),(0,.004,.075,.086,.072),(0,.006,.135,.078,.064),(0,.008,.200,.080,.062),(0,.008,.262,.086,.060),(0,.006,.312,.080,.054),(0,.004,.345,.058,.044),(0,.002,.368,.040,.037),(0,.001,.380,.034,.033)],46,56,"coat",fold=folds,power=2.15)
# the skirt spreads over her lap, falls in folds at the sides and lies behind her
piece(); g=[]; h=[]; LEGS[0]=True
for i in range(30):
    u=i/29; row=[]; low=[]
    for j in range(96):
        t=j/96*math.tau; c,s=math.cos(t),math.sin(t); f=max(0,-s); ex=.082+(.170-.082)*u**.85+.012*u*f; ey=.066+((.246 if s<0 else .118)-.066)*u**.85; x=c*ex*(1+.10*f*u*abs(c)); y=.005+s*ey; lap=.134-.006*u-.050*S0(.72,1.,u)*f; low_=.134-(.122)*S0(.05,.75,u); k=S0(-.05,.75,f)*S0(.176,.120,abs(x)); z=low_+(lap-low_)*k
        w=S0(.12,.9,u); z+=.0085*w*math.sin(t*11+math.sin(t*3)*1.4)*(1-.35*k); r_=1+.050*w*math.sin(t*11+.8+math.sin(t*3)*1.4)*(1-.5*k); p=V((x*r_,y*r_,max(z,.004+.006*(1-u)))); row.append(p); low.append(p+V((-c*.004,-s*.004,-.0045)))
    g.append(row); h.append(low)
POSE[0]=lambda p:(S0(-.05,-.20,p.y)*.9,0,0)
patch(g,"coat",uv=(2.2,.9),caps=(False,False),flip=True); patch(h,"coat",uv=(2.2,.9),caps=(False,False)); piece(); patch([[g[-1][j]+V((0,0,dz))+(g[-1][j]-g[-2][j]).normalized()*dy for j in range(96)] for dz,dy in ((.002,-.012),(.0035,-.004),(.001,.004),(-.004,.002))],"scarf",uv=(2,.3),caps=(False,False),flip=True)
LEGS[0]=False; POSE[0]=lambda p:(0,0,0)
# sash with a bow at the back
piece(); tube([(0,.006,.123,.0835,.0695),(0,.006,.130,.0855,.0715),(0,.006,.142,.0845,.0705),(0,.006,.149,.0815,.0675)],7,48,"hat",uv=(2,.3))
def bowtie(c,r,k,limb=lambda p:(0,0,0),up=V((0,0,1)),out=V((0,1,0))):
    sd=up.cross(out).normalized()
    for s in (-1,1):
        piece(); tube([(*(c+sd*s*.002*k),.006*k,.005*k),(*(c+sd*s*.020*k+up*.006*k+out*.004*k),.015*k,.0075*k),(*(c+sd*s*.040*k+up*.007*k+out*.005*k),.021*k,.0095*k),(*(c+sd*s*.052*k+up*.004*k+out*.003*k),.012*k,.007*k)],12,16,"hat",side=up,limb=limb,fold=lambda u,t,p:.0018*k*ridge(t*3+u*4),uv=(.6,.6))
        piece(); tube([(*(c-up*.002*k+out*.003*k),.004*k,.0024*k),(*(c+sd*s*.012*k-up*.024*k+out*.007*k),.008*k,.0024*k),(*(c+sd*s*.022*k-up*.052*k+out*.005*k),.011*k,.0022*k)],10,10,"hat",side=sd,limb=limb,uv=(.3,.6))
    piece(); ball(lambda d:c+out*.004*k+V((d.x*.0085*k,d.y*.0085*k,d.z*.0095*k)),"hat",8,12,limb=limb)
C=V((0,-.014,.478)); K_=.93
def face(d):
    x,y,z=d; r=V((x*.0765,y*.0855,z*(.103 if z>0 else .093))); front=max(0,-y); jaw=S0(.05,-.95,z); cheek=bump(z,-.36,.30)*bump(abs(x),.60,.30)
    r.x*=1-.17*jaw; r.y*=1-.05*jaw*(y>0); r+=V((x*.006,-.005,0))*cheek; r+=V((0,-.0135,.001))*front**12*bump(z,-.20,.13)*bump(x,0,.13)+V((0,-.0035,0))*bump(z,-.06,.2)*bump(x,0,.10)*front**6     # a button nose
    r+=V((0,.0075,0))*front**3*bump(z,.02,.15)*(bump(x,.38,.18)+bump(x,-.38,.18)); r+=V((0,-.004,0))*front**4*bump(z,-.55,.08)*bump(x,0,.22); r+=V((0,-.006,0))*front**3*bump(z,-.90,.14)*bump(x,0,.35)
    return C+r*K_*1.06
def ball(f,mat,n=30,m=40,lo=0,hi=1,limb=ONE,uv=(1,1),flip=False):
    patch([[f(V((math.sin(a)*math.cos(t),math.sin(a)*math.sin(t),-math.cos(a)))) for t in [j/m*math.tau for j in range(m)]] for a in [math.pi*(lo+(hi-lo)*(.01+.98*i/(n-1))) for i in range(n)]],mat,limb=limb,uv=uv,flip=flip)
bowtie(V((0,.080,.140)),0,.95)
# round white collar in two halves, three buttons
for s in (-1,1):
    piece(); g=[]
    for i in range(7):
        u=i/6; row=[]
        for j in range(22): a=math.radians(-90+s*(4+168*j/21)); r1=.036+.040*u*(1-.35*max(0,(j/21-.93)/.07))*(1 if j>1 else .8+.1*j); row.append((math.cos(a)*r1*1.10,.002+math.sin(a)*r1*.98,.374-.052*u**1.5-.003*(1-abs(2*u-1))))
        g.append(row)
    patch(g,"scarf",closed=False,uv=(.8,.3),flip=s<0); patch([[V(p)-V((0,0,.0035)) for p in r] for r in g],"scarf",closed=False,uv=(.8,.3),flip=s>0)
def disc(c,r,d,mat):
    d=V(d).normalized(); c=V(c); piece(); tube([(*c,r*.9,r*.9),(*(c+d*.003),r,r),(*(c+d*.005),r*.7,r*.7)],5,12,mat,side=(1,0,0))
for z,y in ((.300,-.0535),(.255,-.0555),(.210,-.0575)): disc((0,y,z),.0062,(0,-1,.1),"scarf")
# ---------- arms ----------
for s,hand in ((-1,(-.066,-.205,.168)),(1,(.066,-.205,.168))):
    e=V((s*.146,-.030,.178)); sh=V((s*.086,.006,.322)); h=V(hand); d=(h-e).normalized(); m2=e.lerp(h,.985)
    ARM[0]=lambda p,s=s:S0(.070,.112,s*p.x+max(0,.31-p.z)*.40)
    POSE[0]=lambda p,e=e,d=d:(0,S0(-.032,.036,(p-e).dot(d))*S0(.262,.215,p.z),0)
    piece(); tube([(s*.066,.004,.332,.020,.028),(s*.088,.005,.330,.036,.040),(s*.106,.003,.306,.043,.043),(s*.118,-.002,.276,.041,.040),(s*.124,-.006,.254,.030,.030)],24,30,"coat",side=(0,1,0),fold=lambda u,t,p:.0042*ridge(t*4.5+u*2)*bump(u,.6,.4),uv=(1.2,.6)) # puffed sleeve
    piece(); tube([(s*.1225,-.005,.259,.0315,.0315),(s*.1245,-.0065,.251,.0325,.0325),(s*.126,-.008,.243,.0310,.0310)],6,26,"scarf",side=(0,1,0),uv=(1,.2))
    piece(); tube([(s*.116,-.002,.272,.0235,.0235),(s*.131,-.013,.225,.0225,.0225),(*e,.0215,.0215),(*e.lerp(h,.30),.0215,.0205),(*e.lerp(h,.70),.0180,.0170),(*h,.0150,.0125)],36,20,"skin",side=(0,1,0),uv=(.8,1))
    WRIST[0]=lambda p,w=m2,d=d:S0(-.010,.016,(p-w).dot(d)); q=V((d.y,-d.x,0)).normalized(); q=q if q.x>0 else -q; dn=d.cross(q); dn=dn if dn.z<0 else -dn; qt=-q*s; w=m2; f=.62; ARM[0]=lambda p:1. # hands belong to their arms altogether, also where they cross the middle
    piece(); tube([(*(w-d*.004),.0150,.0125),(*(w+d*.018),.0185,.0125),(*(w+d*.042),.0235,.0112),(*(w+d*.058+dn*.001),.0215,.0092)],14,18,"skin",side=q)
    if s<0:
        for k in range(4): # flat on the paper, fingers a little apart
            o=w+d*.054+q*(k-1.5)*.0112; ln=(.032,.037,.036,.028)[k]; v=(d+q*(k-1.5)*.10).normalized(); piece(); tube([(*o,.0062,.0060),(*(o+v*ln*.5+dn*.001),.0060,.0058),(*(o+v*ln*.9+dn*.004),.0053,.0050),(*(o+v*ln+dn*.0045),.0030,.0028)],10,10,"skin",side=q)
        o=w+d*.022+qt*.016; v=(d*.75+qt*.62).normalized(); piece(); tube([(*o,.0082,.0076),(*(o+v*.020),.0072,.0068),(*(o+v*.034),.0055,.0052),(*(o+v*.039),.0028,.0026)],10,10,"skin",side=q)
    else: # a fist round a crayon, as small children hold them
        for k in range(4):
            o=w+d*.052+q*(k-1.5)*.0116; e_=(1.,1.05,1.02,.9)[3-k]; piece(); tube([(*o,.0064,.0064),(*(o+d*.018*e_+dn*.002),.0064,.0064),(*(o+d*.022*e_+dn*.018),.0061,.0061),(*(o+d*.008+dn*.029*e_),.0057,.0057),(*(o-d*.005+dn*.024),.0050,.0050),(*(o-d*.007+dn*.020),.0026,.0026)],16,10,"skin",side=q)
        o=w+d*.020+qt*.016; piece(); tube([(*o,.0086,.0080),(*(o+d*.020+qt*.010+dn*.007),.0076,.0074),(*(o+d*.038+qt*.002+dn*.018),.0066,.0064),(*(o+d*.044-qt*.007+dn*.025),.0052,.0050),(*(o+d*.044-qt*.012+dn*.027),.0026,.0026)],14,10,"skin",side=q)
        g0=w+d*.058+dn*.0165; ax=(-qt*.90+dn*.10+d*.18).normalized(); CRAYON=(g0,ax,w,d,dn,qt)
    WRIST[0]=lambda p:0.
# the crayon comes out below her fist, point down
g0,ax,w,d,dn,qt=CRAYON; LOOSE[0]=lambda p:(0,8); POSE[0]=lambda p:(0,1,0); ARM[0]=WRIST[0]=lambda p:1.
L=lambda t:g0+ax*t
for mat,rows in (("wood",((-.046,.0048),(-.0455,.0062),(.030,.0062),(.0305,.0055))),("paper",((-.030,.0066),(-.0295,.0068),(.018,.0068),(.0185,.0066))),("wood",((.030,.0055),(.036,.0050),(.050,.0014),(.0505,.0004)))): piece(); tube([(*L(t),r,r) for t,r in rows],8,14,mat,side=(0,0,1) if abs(ax.z)<.8 else (1,0,0),uv=(.4,1))
print("CRAYON",tuple(round(v,3) for v in L(.0505)-w),"D",tuple(round(v,3) for v in d),"N",tuple(round(v,3) for v in dn)); LOOSE[0]=lambda p:(0,0); ARM[0]=WRIST[0]=lambda p:0.
# ---------- legs ----------
LEGS[0]=True; POSE[0]=lambda p:(S0(.03,-.08,p.y),0,S0(-.170,-.200,p.z))
for s in (-1,1):
    sh=lambda p,s=s:(0,S0(.040,-.030,p.z)*S0(-.215,-.262,p.y),0) if s<0 else (0,0,S0(.040,-.030,p.z)*S0(-.215,-.262,p.y))
    piece(); tube([(s*.046,.010,.058,.050,.050),(s*.054,-.080,.062,.047,.046),(s*.063,-.180,.065,.042,.041),(s*.071,-.250,.062,.0385,.0385),(s*.073,-.285,.034,.036,.037),(s*.074,-.296,-.020,.033,.035),(s*.074,-.300,-.090,.031,.033),(s*.074,-.300,-.150,.0255,.027),(s*.074,-.301,-.196,.0235,.025)],64,26,"jeans",fold=lambda u,t,p:.0016*ridge(u*60+math.cos(t)*2)*(bump(u,.55,.1)+bump(u,.92,.06))+.0012*N(p,20),limb=sh,uv=(.8,1.0))
    one=lambda p,s=s:(0,1,0) if s<0 else (0,0,1); ox=lambda i:s*(.074+.007*(i/19)); G=[]
    piece(); g=[]
    for i in range(20):
        u=i/19; y=-.272-.128*u; wd=.0235+.0075*math.sin(math.pi*min(1,u*1.05))**.8; wd*=1 if u<.84 else math.sqrt(max(.03,1-((u-.84)/.165)**2)); wd*=1 if u>.1 else .72+.28*math.sqrt(u/.1); top=-.196-.020*S0(.10,.55,u)-.012*S0(.80,1.,u); row=[]
        for j in range(22): t=j/22*math.tau; c_,s_=math.cos(t),math.sin(t); z0=-.238; hz=(top-z0)/2; row.append((ox(i)+c_*wd*(1 if s_<.2 else 1-.10*(s_-.2)),y,z0+hz+math.copysign(abs(s_)**.8,s_)*hz))
        g.append(row)
    patch(g,"leather",limb=one,uv=(.8,1)); piece(); patch([[(ox(i)+(q_[0]-ox(i))*1.09,q_[1]*1.0-(.003 if i==19 else -.003 if i==0 else 0),(-.231 if math.sin(j/22*math.tau)>0 else -.246)) for j,q_ in enumerate(r)] for i,r in enumerate(g)],"sole",limb=one)
    piece(); tube([(s*.074-.027,-.318,-.226,.0058,.0026),(s*.075-.021,-.322,-.204,.0058,.0026),(s*.075,-.324,-.1965,.0058,.0026),(s*.076+.021,-.322,-.204,.0058,.0026),(s*.076+.027,-.318,-.226,.0058,.0026)],16,8,"leather",side=(0,1,0),limb=one,uv=(.3,1)); piece(); ball(lambda d,s=s:V((s*.0755+s*.021,-.327,-.206))+V((d.x*.0045,d.y*.0045,d.z*.0045)),"button",7,10,limb=one)
LEGS[0]=False; POSE[0]=lambda p:(0,0,0)
# ---------- head ----------
piece(); tube([(0,.002,.352,.031,.032),(0,-.001,.395,.030,.031),(0,-.006,.440,.032,.035)],10,24,"skin",limb=HEAD)
piece(); ball(face,"skin",48,60)
for s in (-1,1):
    piece(); ball(lambda d,s=s:C+V((s*(.0805+.009*max(0,d.y)),.012,-.012))+V((d.x*.007,d.y*.0135,d.z*.021)),"skin",12,16)
    E=face(V((s*.385,-.90,-.02)).normalized())
    LOOSE[0]=lambda p:(1,5); piece(); ball(lambda d,E=E,s=s:E+V((0,.0016,0))+V((d.x*.0118,d.y*.0050+abs(d.x)*.0022,d.z*.0142)),"dark",10,18); piece(); ball(lambda d,E=E,s=s:E+V((.0040,-.0030,.0054))+V((d.x*.0036,d.y*.002,d.z*.0040)),"paper",6,8); piece(); ball(lambda d,E=E,s=s:E+V((-.0036,-.0030,-.0062))+V((d.x*.0017,d.y*.0014,d.z*.0018)),"paper",5,7)
    LOOSE[0]=lambda p:(0,0); up_=lambda x,z:(*(face(V((s*x,-.90,z)).normalized())-V((0,.0012,0))),)
    piece(); tube([(*up_(.22,.115),.0012,.0012),(*up_(.38,.165),.0021,.0018),(*up_(.56,.120),.0012,.0012)],9,8,"hair",side=(0,0,1),limb=ONE)      # lashes
    piece(); tube([(*up_(.21,.432),.0009,.0009),(*up_(.37,.432),.0017,.0014),(*up_(.56,.350),.0009,.0009)],9,8,"hair",side=(0,0,1),limb=ONE)      # brow
    piece(); ball(lambda d,s=s:face((V((s*.60,-.80,-.34)).normalized()+V((d.x*.145*(1-abs(d.y)*.2),0,d.z*.105))).normalized())-V((0,.0009,0)) if d.y<0 else face((V((s*.60,-.80,-.34)).normalized()+V((d.x*.145,0,d.z*.105))).normalized())+V((0,.002,0)),"canvas",10,18) # rosy cheeks
mouth=lambda x,z:(*(face(V((x,-.95,z)).normalized())-V((0,.0008,0))),)
piece(); tube([(*mouth(-.20,-.475),.0010,.0012),(*mouth(-.10,-.535),.0019,.0021),(*mouth(0,-.552),.0024,.0027),(*mouth(.10,-.535),.0019,.0021),(*mouth(.20,-.475),.0010,.0012)],15,8,"paint",side=(0,0,1),limb=ONE)
mix_=lambda a,b,t:a+(b-a)*t
# hair: smooth over the crown from a middle parting, a soft fringe, and two bunches tied with bows
def cap(d):
    x,y,z=d; line=mix_(.42-.66*S0(.52,.93,abs(x)),-.60,S0(-.10,.34,y)); edge=S0(line-.08,line+.05,z)
    p=face(V((x,max(y,-.55) if z>.2 else y,z)).normalized() if False else d); o=(p-C); part=.0050*bump(x,0,.07)*S0(-.3,.5,z); return C+o*(1+(.105*edge-.05*(1-edge)))-o.normalized()*part+o.normalized()*.0019*ridge(math.atan2(z,abs(x)+.15)*15+y*3+math.copysign(1,x))*edge*S0(1.,.80,z)
piece(); ball(cap,"hair",60,90,uv=(1,1)); rnd=random.Random(6)
for k in range(17): # fringe
    a=(k/16*2-1); x0=a*.44; piece() if k==0 else None; r0=V((x0*.55,-.62,.80)).normalized(); r1=V((x0*1.0+rnd.uniform(-.04,.04),-.90,.52)).normalized(); r2=V((x0*1.28+rnd.uniform(-.05,.05),-.95,.27+.10*a*a+rnd.uniform(-.03,.05))).normalized(); q=lambda r,o:C+(face(r)-C)*(1+o); wd=rnd.uniform(.0085,.0120)
    tube([(*q(r0,.10),wd*.7,.0035),(*q(r1,.125),wd,.0048),(*q((r1+r2).normalized(),.10),wd*.85,.0042),(*q(r2,.055),.0018,.0014)],12,10,"hair",side=(1,0,0),limb=ONE,uv=(.3,1))
for x0,l in ((-.30,.30),(-.10,.27),(.13,.31),(.33,.28)): # a few locks lie on top
    r0=V((x0*.6,-.62,.80)).normalized(); r1=V((x0*1.02,-.90,.52)).normalized(); r2=V((x0*1.25,-.95,l)).normalized(); piece(); tube([(*(C+(face(r0)-C)*1.125),.0030,.0022),(*(C+(face(r1)-C)*1.158),.0072,.0034),(*(C+(face((r1+r2).normalized())-C)*1.135),.0062,.0032),(*(C+(face(r2)-C)*1.075),.0012,.0010)],12,10,"hair",side=(1,0,0),limb=ONE,uv=(.3,1))
for s in (-1,1): # bunches
    B=V((s*.0850,.018,.522)); T=B+V((s*.016,.006,.004)); LOOSE[0]=lambda p,B=B,s=s:(S0(.004,.12,(p-B).length),0 if s>0 else 1)
    piece(); tube([(*(B-V((s*.012,0,0))),.014,.014),(*T,.0165,.0165),(*(T+V((s*.026,.006,-.016))),.0275,.0265),(*(T+V((s*.040,.007,-.052))),.0315,.0295),(*(T+V((s*.038,.004,-.096))),.0275,.0260),(*(T+V((s*.030,-.002,-.134))),.0165,.0155),(*(T+V((s*.026,-.006,-.156))),.0040,.0040)],40,28,"hair",side=(0,1,0),limb=ONE,fold=lambda u,t,p:.0034*ridge(t*4+u*5+math.sin(u*6))*S0(0,.2,u),uv=(1,1))
    for k in range(9):
        a=k/9*math.tau; c_,s_=math.cos(a),math.sin(a); ln=rnd.uniform(.88,1.12); o=lambda x,z,r:T+V((s*x+c_*r*.8,.005+s_*r,z)); piece() if k%3==0 else None; tube([(*o(.010,-.004,.012),.0065,.004),(*o(.030,-.022*ln,.0265),.0085,.0052),(*o(.040,-.060*ln,.0305),.0085,.0052),(*o(.037,-.105*ln,.0255),.0065,.0045),(*o(.030+.006*c_,-.152*ln,.012),.0012,.0012)],16,8,"hair",side=(-s_,c_,0),limb=ONE,uv=(.3,1))
    LOOSE[0]=lambda p:(0,0); bowtie(T+V((s*.004,-.012,.006)),0,.72,limb=ONE,up=V((s*.35,0,1)).normalized(),out=V((s*.55,-.75,.25)).normalized())
VS=[V(p) for p in VS]
def slim(p): return p
tail=tail.replace("/public/models/painter.glb","/public/models/girl.glb").replace('"/painter.png"','"/girl.png"').replace('new("Painter"','new("Girl"').replace("P*4,P*4,alpha","P*4,P*4,alpha").replace("ray_cast(v.co+n*.004,d,.22)","ray_cast(v.co+n*.003,d,.13)").replace("h[3]/.22","h[3]/.13").replace('print("PAINTER','print("GIRL').replace("-.92,.10","-.90,-.02"); exec(compile(tail,"finish","exec"))
if "--" in sys.argv: # a quick look from four sides
    from mathutils import Matrix; out=sys.argv[sys.argv.index("--")+1]; sc.render.engine="BLENDER_WORKBENCH"; sc.display.shading.light="STUDIO"; sc.display.shading.color_type="TEXTURE"; sc.display.shading.show_cavity=True; sc.render.resolution_x=460; sc.render.resolution_y=560; sc.render.film_transparent=False; cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=70
    for n,(az,el,far,z) in enumerate(((0,4,2.0,.20),(40,10,2.0,.20),(90,4,2.0,.20),(165,10,2.0,.20),(12,2,.85,.50),(-55,6,.85,.50),(20,45,.9,.18),(180,8,1.0,.45))):
        a,b=math.radians(az),math.radians(el); at=V((0,-.10 if z<.3 else 0,z)); d=V((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b))); cam.location=at+d*far; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f"{out}_{n}.png"; bpy.ops.render.render(write_still=True)
