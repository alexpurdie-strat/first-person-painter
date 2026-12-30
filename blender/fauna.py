"""The wider world's animals, at life size: sheep, deer, stag, fox, rabbit, squirrel, hedgehog, dog, hen, duck, swan, frog, gull, robin, sparrow.
blender -b --factory-startup --python blender/fauna.py       Each faces -Y with its feet at the origin. _fold holds, for every spot on a leg: which leg, and where its hip is."""
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"animals.py")).read(); exec(src[:src.index("# ---------- cat, sitting")]); exec(src[src.index("def bird("):src.index('bird("dove"')])
def finish(a,name,legs=(),reach=.12):
    a.done(name,reach); d=bpy.data.objects[name].data.attributes["_fold"].data
    for i,p in enumerate(a.v):
        best=None
        for (x,y,z,r,ph) in legs:
            e=math.hypot(p.x-x,(p.y-y)*.6)
            if p.z<z and e<r and (best is None or e<best[0]): best=(e,ph,z,y)
        d[i].vector=(best[1],best[2],-best[3]) if best else (0,0,0)
rx=lambda a:Matrix.Rotation(a,4,'X'); ry=lambda a:Matrix.Rotation(a,4,'Y'); rz=lambda a:Matrix.Rotation(a,4,'Z')
WALK=((-1,-1,.25),(1,1,.5),(1,-1,.75),(-1,1,1.)); BLACK,WHITE=hx("17120F"),hx("FBF6EA")
def eye(a,x,y,z,r,iris="3A2418",head=lambda p:(1,0)):
    for s in (-1,1): a.ball((s*x,y,z),r,hx(iris),8,head); a.ball((s*(x+r*.62),y-r*.45,z+r*.1),r*.55,BLACK,6,head); a.ball((s*(x+r*.80),y-r*.55,z+r*.42),r*.22,hx("FFFFFF"),4,head)
def ear(a,base,tip,wide,col,inner,cup=.25,n=7,head=lambda p:(1,0)):
    for s in (-1,1):
        b,t=V((s*base[0],base[1],base[2])),V((s*tip[0],tip[1],tip[2])); d=t-b; side=d.cross(V((0,1,0))).normalized(); back=side.cross(d).normalized()
        if back.y<0: back=-back
        for k,c in ((0,col),(-.006,inner)):
            g=[[b+d*(i/n)+side*(e*wide*(math.sin(math.pi*(.18+.82*i/n))**.75 if i<n else 0)*(1 if not k else .72))+back*(cup*wide*(1-e*e)+k*0)+V((0,k*(1 if not k else 1),0)) for e in (-1,-.5,0,.5,1)] for i in range(n+1)]; a.grid(g,c,head)
def leg(s,x,y,pts): s.limb([(x+q[0],y+q[1],q[2],q[3]) for q in pts],46)
# ---------- sheep ----------
def sheep():
    b=Sculpt(); R=random.Random(4)
    for i in range(70): t=i/69; a=i*2.4; y=-.36+.76*t; r=.235*(1-abs(t-.5)**2.4*1.5); b.lump((math.cos(a)*r*.98,y,.60+math.sin(a)*r*.92),R.uniform(.075,.10))
    b.lump((0,0,.60),(.21,.42,.21)); b.lump((0,-.42,.72),(.13,.12,.15)); b.lump((0,-.50,.84),(.095,.09,.085))
    v,f=b.melt(.016,2,.20); W,D=hx("F4EBD8"),hx("C9B6A8"); hd=lambda p:(S(-.36,-.46,p.y),0)
    a=Animal(); a.add(v,f,lambda p:mix(D,W,S(-.10,.22,N(p,9)+.25*(p.z-.55)+.1))*(.96+.10*N(p,34)),hd)
    h=Sculpt(); h.limb([(0,-.47,.80,.072),(0,-.55,.79,.070),(0,-.63,.735,.052),(0,-.69,.70,.043)],12); h.lump((0,-.705,.70),(.036,.026,.03)); v,f=h.melt(.0085,4,.4); F,FD=hx("5A4A50"),hx("352C36"); a.add(v,f,lambda p:mix(F,FD,S(-.62,-.71,p.y)*.6+.3*N(p,30)),lambda p:(1,0)); eye(a,.058,-.575,.805,.012,"C99A3A"); ear(a,(.055,-.50,.82),(.20,-.50,.775),.034,F,hx("B98A88"),.4)
    for s in (-1,1): a.ball((s*.014,-.728,.708),(.005,.004,.004),BLACK,5,lambda p:(1,0))
    L=[]
    for sx,sy,ph in WALK: x,y=sx*.115,sy*.25; q=Sculpt(); leg(q,x,y,[(0,0,.46,.055),(0,.012*sy,.30,.034),(0,0,.16,.026),(0,-.004,.04,.028),(0,-.022,.018,.030)]); v,f=q.melt(.0085,3,.2); a.add(v,f,lambda p:mix(BLACK,F,S(.03,.05,p.z)),lambda p:(0,0)); L.append((x,y,.46,.09,ph))
    a.ball((0,.42,.60),(.045,.05,.09),W*.95,8,lambda p:(0,S(.65,.5,p.z))); finish(a,"sheep",L)
sheep()
# ---------- deer ----------
def deer(name,horns):
    b=Sculpt(); b.limb([(0,.40,.90,.135),(0,.24,.90,.165),(0,.02,.885,.170),(0,-.20,.90,.168),(0,-.34,.95,.130)],20); b.limb([(0,-.34,.98,.115),(0,-.45,1.12,.082),(0,-.52,1.27,.066),(0,-.555,1.37,.062)],16); b.limb([(0,-.55,1.385,.068),(0,-.63,1.385,.060),(0,-.73,1.35,.040),(0,-.80,1.325,.032)],14)
    L=[]
    for sx,sy,ph in WALK:
        x,y=sx*.085,sy*.27+.02; back=sy>0
        if back: leg(b,x,y,[(sx*.01,.03,.92,.115),(sx*.01,-.02,.72,.075),(0,.05,.52,.036),(0,.075,.44,.030),(0,.03,.24,.019),(0,.012,.07,.020),(0,-.012,.025,.026)])
        else: leg(b,x,y,[(sx*.01,-.02,.90,.090),(0,-.02,.70,.055),(0,-.005,.48,.030),(0,-.01,.28,.019),(0,0,.07,.020),(0,-.022,.025,.026)])
        L.append((x,y,.74,.17,ph))
    v,f=b.melt(.0085,5,.13); C,DK,LT=hx("BE7C48"),hx("7E4C38"),hx("F2DFC2")
    def col(p):
        x,y,z=p; k=mix(mix(DK,C,.72),C,S(-.45,.45,N(p,5)+.1)); k=mix(k,DK,S(.99,1.06,z)*S(-.30,-.2,y)*.6); k=mix(k,LT,S(.80,.72,z)*S(.5,.62,z)*S(-.4,-.25,y)); k=mix(k,LT,S(.46,.52,y)*.9); k=mix(k,LT,S(-.66,-.76,y)*S(1.35,1.32,z)); k=mix(k,hx("4A3230"),S(-.78,-.81,y)); k=mix(k,BLACK,S(.055,.035,z))
        sp=N(p,16,3); return mix(k,LT,S(.40,.48,sp)*S(.92,.97,z)*S(-.3,-.2,y)*S(1.1,1.0,z)*.9)
    hd=lambda p:(S(1.02,1.25,p.z)*S(-.36,-.46,p.y),0); a=Animal(); a.add(v,f,col,hd); eye(a,.053,-.625,1.405,.0135,"2E1B14"); ear(a,(.048,-.545,1.42),(.185,-.53,1.52),.045,C,hx("EBC9B0"),.35)
    for s in (-1,1): a.ball((s*.016,-.828,1.33),(.007,.005,.005),BLACK,5,hd)
    a.tube([(0,.50,.95,.035),(0,.545,.90,.030),(0,.555,.84,.012)],LT,8,8,lambda p:(0,1))
    if horns:
        B=hx("C9A678")
        for s in (-1,1):
            P=[(s*.035,-.56,1.44,.017),(s*.09,-.50,1.55,.015),(s*.19,-.46,1.68,.013),(s*.21,-.50,1.84,.010),(s*.17,-.56,1.96,.004)]; a.tube(P,B,14,7,lambda p:(1,0))
            for q in ([(s*.07,-.52,1.52,.011),(s*.08,-.62,1.58,.008),(s*.075,-.67,1.66,.003)],[(s*.185,-.462,1.67,.010),(s*.24,-.55,1.74,.007),(s*.245,-.59,1.82,.003)],[(s*.208,-.50,1.84,.008),(s*.27,-.48,1.93,.003)]): a.tube(q,B,7,6,lambda p:(1,0))
    finish(a,name,L,.16)
deer("deer",0); deer("stag",1)
# ---------- fox and dog ----------
def canine(name,C,DK,LT,socks,tail,earh,snout,size,floppy=False,patch=None):
    z0=.36; b=Sculpt(); b.limb([(0,.21,z0+.015,.078),(0,.10,z0+.012,.084),(0,-.03,z0,.092),(0,-.15,z0+.015,.090),(0,-.21,z0+.05,.070)],18); b.limb([(0,-.20,z0+.07,.066),(0,-.255,z0+.15,.055),(0,-.285,z0+.205,.055)],10); b.lump((0,-.305,z0+.225),(.060,.062,.055)); b.limb([(0,-.34,z0+.212,.040),(0,-.39,z0+.198,.026*snout),(0,-.435,z0+.190,.018*snout)],10)
    L=[]
    for sx,sy,ph in WALK:
        x,y=sx*.050,sy*.165+.01
        if sy>0: leg(b,x,y,[(0,.02,z0-.01,.062),(0,.0,z0-.10,.042),(0,.045,z0-.19,.021),(0,.028,.09,.0165),(0,.010,.028,.018),(0,-.022,.014,.018)])
        else: leg(b,x,y,[(0,-.01,z0-.02,.050),(0,-.01,z0-.13,.029),(0,.004,.14,.018),(0,0,.035,.017),(0,-.026,.014,.0185)])
        L.append((x,y,z0-.07,.085,ph))
    v,f=b.melt(.0068,4,.17)
    def col(p):
        x,y,z=p; k=mix(DK,C,S(-.32,.12,N(p,12)+.15)); k=mix(k,LT,S(z0-.04,z0-.09,z)*S(.17,.12,z)*-1+S(z0-.045,z0-.10,z)*S(.20,.26,z)); k=mix(k,LT,S(-.14,-.24,y)*S(z0+.17,z0+.10,z)*S(.20,.26,z)); k=mix(k,LT,S(-.31,-.36,y)*S(z0+.215,z0+.195,z)); k=mix(k,socks,S(.17,.10,z))
        if patch: k=mix(k,patch,S(.02,.10,N(p,7,2.2)))
        return k*(.95+.10*N(p,60))
    hd=lambda p:(S(z0+.09,z0+.17,p.z)*S(-.18,-.24,p.y),0); a=Animal(); a.add(v,f,col,hd); eye(a,.038,-.350,z0+.238,.0085,"8A5526" if not floppy else "3A2418"); a.ball((0,-.450,z0+.196),(.013,.011,.010),BLACK,7,hd)
    if floppy: ear(a,(.044,-.285,z0+.268),(.092,-.300,z0+.175),.032,DK,DK*.8,.2)
    else: ear(a,(.034,-.285,z0+.262),(.052,-.275,z0+.262+earh),.030,C,LT,.5); ear(a,(.050,-.2752,z0+.225+earh),(.0525,-.274,z0+.266+earh),.011,BLACK,BLACK,.5)
    n=len(tail)
    def tc(p): return mix(mix(DK,C,S(-.3,.1,N(p,14)+.1)),LT,S(tail[-1][1]*.80,tail[-1][1]*.90,p.y)) if not floppy else mix(C,LT,S(tail[-1][2]-.05,tail[-1][2]-.01,p.z))
    a.tube(tail,tc,18,12,lambda p:(0,min(1,max(0,(p.y-.24)/.30)))); a.v=[p*size for p in a.v]; a.w=[p*size for p in a.w]; finish(a,name,[(x*size,y*size,z*size,r*size,ph) for x,y,z,r,ph in L],.08)
canine("fox",hx("D9702F"),hx("A84B2A"),hx("F8EEDC"),hx("3A2A2E"),[(0,.27,.385,.022),(0,.36,.345,.045),(0,.48,.300,.062),(0,.60,.290,.052),(0,.69,.300,.022),(0,.72,.305,.003)],.082,1.,1.)
canine("dog",hx("F5EAD6"),hx("DCC4A6"),hx("FBF4E6"),hx("F5EAD6"),[(0,.27,.40,.024),(0,.34,.46,.022),(0,.38,.55,.017),(0,.37,.63,.008)],.0,1.35,1.22,True,hx("9A5B35"))
# ---------- rabbit ----------
def rabbit():
    b=Sculpt(); b.lump((0,.055,.095),(.066,.092,.082)); b.lump((0,-.030,.092),(.052,.070,.062)); b.limb([(0,-.075,.120,.044),(0,-.105,.160,.040)],6); b.lump((0,-.128,.172),(.036,.047,.037)); b.lump((0,-.160,.162),(.022,.020,.020)); b.lump((0,.150,.110),(.026,.026,.028)); L=[]
    for s in (-1,1): b.lump((s*.050,.060,.070),(.030,.055,.052)); b.limb([(s*.050,.085,.018,.020),(s*.052,.02,.013,.016),(s*.052,-.015,.012,.014)],7); b.limb([(s*.028,-.065,.075,.022),(s*.028,-.075,.035,.013),(s*.028,-.092,.012,.013)],8); L+=[(s*.05,.04,.075,.06,1.),(s*.028,-.07,.075,.032,.5)]
    v,f=b.melt(.0048,4,.32); C,D,W=hx("B08A66"),hx("7C5A48"),hx("F6EDDD"); hd=lambda p:(S(-.06,-.10,p.y)*S(.11,.15,p.z),0)
    a=Animal(); a.add(v,f,lambda p:mix(mix(mix(mix(D,C,.55),C,S(-.5,.5,N(p,60)+.08)),W,S(.045,.025,p.z)*S(-.0,.02,.05-abs(p.x))),W,S(.130,.140,p.y)),hd); eye(a,.0335,-.140,.182,.0078,"20140F"); a.ball((0,-.180,.166),(.006,.005,.005),hx("C98080"),6,hd); ear(a,(.016,-.108,.200),(.032,-.070,.300),.0175,C,hx("E8B6A6"),.5); finish(a,"rabbit",L,.05)
rabbit()
# ---------- squirrel ----------
def squirrel():
    b=Sculpt(); b.lump((0,.035,.060),(.042,.058,.055)); b.limb([(0,.01,.085,.040),(0,-.03,.112,.032),(0,-.052,.145,.026)],10); b.lump((0,-.066,.160),(.026,.032,.026)); b.lump((0,-.092,.154),(.014,.015,.013)); L=[]
    for s in (-1,1): b.lump((s*.034,.032,.042),(.020,.038,.034)); b.limb([(s*.034,.045,.010,.011),(s*.036,-.012,.008,.009)],6); b.limb([(s*.020,-.045,.100,.014),(s*.024,-.070,.062,.009),(s*.018,-.078,.014,.008)],9); L+=[(s*.034,.02,.045,.045,1.),(s*.022,-.06,.075,.03,.5)]
    v,f=b.melt(.0036,3,.34); C,D,W=hx("C2643A"),hx("8E4230"),hx("F8EEDC"); hd=lambda p:(S(.120,.145,p.z),0); a=Animal(); a.add(v,f,lambda p:mix(mix(mix(D,C,.6),C,S(-.5,.5,N(p,60)+.1)),W,S(-.03,-.05,p.y+.02*S(.10,.14,p.z))*S(.030,.018,abs(p.x))*S(.150,.138,p.z)),hd); eye(a,.0225,-.078,.170,.0058,"1C120E"); a.ball((0,-.107,.157),.0038,BLACK,6,hd); ear(a,(.015,-.058,.180),(.021,-.052,.216),.010,C,W,.5)
    a.tube([(0,.080,.030,.014),(0,.130,.050,.028),(0,.150,.110,.040),(0,.125,.175,.042),(0,.115,.225,.036),(0,.150,.250,.022),(0,.170,.240,.003)],lambda p:mix(D,C,S(-.2,.2,N(p,30)+.15)),22,12,lambda p:(0,S(.08,.24,p.z))); finish(a,"squirrel",L,.04)
squirrel()
# ---------- hedgehog ----------
def hedgehog():
    b=Sculpt(); b.lump((0,.02,.062),(.066,.092,.056)); b.limb([(0,-.055,.055,.040),(0,-.090,.045,.026),(0,-.118,.036,.012)],9); L=[]
    for sx,sy,ph in WALK: b.limb([(sx*.034,sy*.045+.01,.036,.016),(sx*.036,sy*.05,.008,.012)],5); L.append((sx*.035,sy*.048+.005,.036,.026,ph))
    v,f=b.melt(.0046,3,.4); F,Q=hx("D9B48C"),hx("6A4A3C"); hd=lambda p:(S(-.05,-.09,p.y),0); a=Animal(); a.add(v,f,lambda p:mix(F,Q,S(.035,.055,p.z)*S(-.085,-.06,p.y)),hd); eye(a,.0195,-.088,.056,.0052,"15100E"); a.ball((0,-.128,.036),.0068,BLACK,7,hd); ear(a,(.024,-.062,.080),(.036,-.062,.094),.009,F,F*.8,.4)
    R=random.Random(2)
    for i in range(330):
        z=1-1.25*(i+.5)/330; t=i*2.39996; h=math.sqrt(max(0,1-z*z)); d=V((h*math.cos(t),h*math.sin(t),z)); 
        if d.y<-.72 and z<.55: continue
        p=V((d.x*.066,.02+d.y*.092,.062+d.z*.056)); n=(d+V((R.uniform(-.25,.25),.45,R.uniform(-.1,.3)))).normalized(); u=n.cross(V((0,0,1))).normalized()*.0036; w=n.cross(u).normalized()*.0036; k=len(a.v); l=R.uniform(.022,.032); a.add([p+u,p-u*.5+w,p-u*.5-w,p+n*l],[[0,1,3],[1,2,3],[2,0,3]],lambda q,p=p:mix(Q,hx("EBD9B8"),min(1,(q-p).length/.024))); a.n-=1
    finish(a,"hedgehog",L,.03)
hedgehog()
# ---------- hen, duck, swan ----------
def fowl(name,body,neck,head,bill,cols,leg_,tail,size,extra=None,wing=(.0,.0)):
    b=Sculpt(); [b.lump(c,r,rx(t)) for c,r,t in body]; b.limb(neck,18); b.lump(*head); v,f=b.melt(.0058*size,4,.34); y0=neck[0][1]; z1=neck[len(neck)//2][2]; hd=lambda p:(S(neck[0][2]-.02,z1+.02,p.z)*S(y0+.06,y0-.02,p.y),0); a=Animal(); a.add(v,f,cols[0],hd)
    c0=body[0][0]; r0=body[0][1]
    for s in (-1,1): # folded wings in overlapping rows of feathers
        for row in range(4):
            for i in range(7):
                u=i/6; y=c0[1]-r0[1]*.55+u*r0[1]*1.15+row*.012*size; z=c0[2]+r0[2]*(.62-.33*row)+u*.012*size; th=math.asin(max(-1,min(1,(z-c0[2])/r0[2]*.92))); x=r0[0]*math.cos(th)*math.sqrt(max(.10,1-((y-c0[1])/r0[1])**2*.85))+.008*size; l,w=r0[1]*(.42+.14*row*u),r0[2]*.23
                g=[[V((s*(x+.004*size*(1-abs(e))-.010*size*t*t*(1+u)),y+l*t,z+e*w*(1-.55*t*t)-l*.16*t)) for e in (-1,-.4,.4,1)] for t in (0,.35,.7,1)]; a.grid(g,lambda p,row=row,u=u:cols[1](p,row,u)); a.n-=1
        a.n+=1
    eye(a,*head[3] if len(head)>3 else (.0,.0,.0)) if False else None
    hc,hr=head[0],head[1]; hx_=hr[0] if not isinstance(hr,(int,float)) else hr; eye(a,hx_*.84,hc[1]-hx_*.35,hc[2]+hx_*.22,hx_*.17,"2A1A12",hd)
    g=[[V((e*bill[3]*(1-.25*t if name!="hen" else 1-t),hc[1]-hx_*.75-bill[0]*t,hc[2]-hx_*.05-bill[1]*t+up*bill[2]*(1-.55*t)*(1-e*e*.6))) for e in (-1,-.5,0,.5,1)] for up in (1,) for t in (0,.3,.6,.85,1)]; a.grid(g,cols[2],hd); a.grid([[V((p.x,p.y,2*(hc[2]-hx_*.05)-p.z-bill[1]*.9*(i/4)*2)) for p in r] for i,r in enumerate(g)],cols[2]*.85,hd)
    for i in range(6): x=(i-2.5)/2.5; y=V(tail[0]); g=[[y+V((x*tail[2]*(.4+.6*t)+e*tail[2]*.24,tail[1][1]*t,tail[1][2]*t-.02*size*abs(x)*t)) for e in (-1,0,1)] for t in (0,.4,.8,1)]; a.grid(g,cols[3],lambda p:(0,0)); a.n-=1
    a.n+=1; L=[]
    for s,ph in ((-1,.5),(1,1.)):
        x,y,z,r=s*leg_[0],leg_[1],leg_[2],leg_[3]; a.tube([(x,y,z,r*2.4),(x,y+.01*size,z*.55,r),(x,y,.008,r*.9)],lambda p:mix(leg_[4],cols[0](p),S(z*.8,z,p.z)),9,7)
        if leg_[5]: a.grid([[V((x+e*t*leg_[5]*.55,y+.012*size-t*leg_[5],.010-.006*t)) for e in (-1,0,1)] for t in (0.05,.5,1)],leg_[4])
        else: [a.tube([(x,y,.008,r*.9),(x+dx*size,y+dy*size,.005,r*.55)],leg_[4],3,5) for dx,dy in ((-.022,-.040),(0,-.050),(.022,-.040),(0,.028))]
        L.append((x,y,z,leg_[0]*.95,ph))
    if extra: extra(a,hd)
    finish(a,name,L,.05)
HB,HD=hx("C27A42"),hx("8A4A34"); red=hx("D8402E")
def comb(a,hd):
    for i,(y,h) in enumerate(((-.150,.020),(-.138,.030),(-.124,.031),(-.110,.022))): a.ball((0,y,.368+h*.35),(.0055,.011,h*.75),red,7,hd)
    for s in (-1,1): a.ball((s*.010,-.168,.314),(.006,.007,.017),red,7,hd); a.ball((s*.022,-.142,.333),(.004,.009,.010),red*.95,6,hd)
fowl("hen",[((0,.02,.185),(.080,.118,.080),.12),((0,-.055,.180),(.066,.070,.075),0),((0,.10,.225),(.050,.070,.045),.6)],[(0,-.070,.220,.058),(0,-.105,.275,.040),(0,-.130,.325,.030),(0,-.138,.350,.027)],((0,-.140,.348),(.027,.032,.027)),(.028,.008,.010,.010),[lambda p:mix(mix(mix(HD,HB,.55),HB,S(-.5,.5,N(p,60)+.1)),hx("E8B25A"),S(.24,.30,p.z)*S(-.03,-.08,p.y)*.7),lambda p,r,u:mix(HB,HD,.2+.18*r+.25*u),hx("EBB04A"),hx("3E3440")],(.034,.012,.115,.0062,hx("E8A83E"),0),((0,.135,.245),(0,.065,.105),.030),1.,comb)
G,BR,GY,CH=hx("1F6E52"),hx("8A5A3E"),hx("CFC8C0"),hx("6E3E2E")
def ring_(a,hd): a.tube([(0,-.150+.0,.215,.034),(0,-.153,.222,.034)],WHITE,3,14,hd)
def drake(p):
    x,y,z=p; k=mix(GY,hx("A69C98"),S(-.1,.3,N(p,26))); k=mix(k,CH,S(-.075,-.11,y)); k=mix(k,WHITE,S(-.135,-.145,y)*S(.200,.206,z)); k=mix(k,G,S(.218,.224,z)*S(-.09,-.12,y)); return mix(k,hx("35303A"),S(.13,.16,y))
B_=[((0,.02,.115),(.088,.150,.070),-.04),((0,-.085,.112),(.070,.070,.062),0),((0,.14,.135),(.046,.060,.036),.3)]; N_=[(0,-.115,.140,.052),(0,-.150,.190,.034),(0,-.158,.235,.030),(0,-.166,.262,.031)]; H_=((0,-.172,.268),(.033,.042,.032)); LG=(.040,.02,.070,.006,hx("E8873A"),.052)
fowl("duck",B_,N_,H_,(.052,.012,.010,.017),[drake,lambda p,r,u:mix(hx("B8AEA6"),hx("7A6A64"),.12*r+.45*u) if not(r==2 and u>.5) else hx("3E6EB4"),hx("E8C04A"),hx("EDE6DC")],LG,((0,.170,.140),(0,.060,.020),.026),1.)
fowl("mallard",B_,N_,H_,(.052,.012,.010,.017),[lambda p:mix(hx("C69A66"),hx("7E563E"),S(-.12,.22,N(p,42)+.2*S(.12,.16,p.z))),lambda p,r,u:mix(hx("B98A5C"),hx("6E4A38"),.25+.4*(u*7%2)),hx("D9903E"),hx("B08A62")],LG,((0,.170,.140),(0,.060,.020),.026),.999)
SW=lambda p:mix(hx("D9D8E6"),hx("FFFCF4"),S(-.35,.05,N(p,10)+.25*(p.z-.2)))
def knob(a,hd): a.ball((0,-.352,.747),(.014,.014,.014),BLACK,8,hd); [a.ball((s*.028,-.340,.732),(.010,.022,.010),BLACK,7,hd) for s in (-1,1)]
fowl("swan",[((0,.04,.200),(.170,.330,.135),-.06),((0,-.20,.195),(.130,.130,.115),0),((0,.31,.260),(.080,.120,.060),.45)],[(0,-.255,.250,.090),(0,-.330,.340,.058),(0,-.300,.470,.043),(0,-.235,.600,.039),(0,-.245,.700,.037),(0,-.300,.745,.039)],((0,-.318,.742),(.040,.055,.039)),(.085,.030,.016,.019),[SW,lambda p,r,u:mix(hx("FFFDF6"),hx("D4D4E4"),.10*r+.12*u),hx("E88A3A"),hx("F8F4EE")],(.070,.06,.110,.011,hx("3A3640"),.10),((0,.38,.265),(0,.13,.045),.050),2.0,knob)
# ---------- frog ----------
def frog(low=False): # squat, tilted up on its forelegs, long hind legs folded beside it. The same frog sits in stone by the lily pool and hides in the grass (src/town/frog.js)
    b=Sculpt(); b.lump((0,.026,.0185),(.0205,.0195,.0150),rx(-.30)); b.lump((0,.006,.0275),(.0245,.0290,.0180),rx(-.50)); b.lump((0,-.015,.0325),(.0205,.0190,.0160),rx(-.30))
    b.lump((0,-.029,.0425),(.0215,.0205,.0105),rx(-.10)); b.lump((0,-.0415,.0410),(.0150,.0120,.0078)); b.lump((0,-.0290,.0350),(.0180,.0175,.0085),rx(-.12)) # a wide flat head
    for s in (-1,1):
        b.lump((s*.0146,-.0280,.0512),(.0074,.0078,.0070)) # the eyes stand up out of it
        b.limb([(s*.0140,.0270,.0195,.0095),(s*.0270,.0170,.0205,.0102),(s*.0385,.0010,.0205,.0070)],12); b.limb([(s*.0385,.0000,.0190,.0064),(s*.0385,.0170,.0140,.0070),(s*.0345,.0345,.0090,.0040)],12); b.limb([(s*.0345,.0345,.0070,.0040),(s*.0410,.0200,.0042,.0036),(s*.0460,.0050,.0030,.0030)],10)
        b.limb([(s*.0170,-.0130,.0290,.0070),(s*.0275,-.0100,.0175,.0056),(s*.0265,-.0205,.0070,.0040),(s*.0260,-.0265,.0034,.0036)],14)
    v,f=b.melt(.0022,3,.17) if low else b.melt(.00135,3,.085); hd=lambda p:(0,0); a=Animal(); G,GD,GY,BE,SP=hx("7DB23C"),hx("4E8434"),hx("BFD25A"),hx("F4ECC2"),hx("33582C")
    def skin(p):
        c=mix(G,GD,S(.30,-.25,N(p,60))); c=mix(c,GY,S(.0030,.0008,abs(abs(p.x)-.0150+.10*max(0,p.y)))*S(.030,.036,p.z)*S(-.018,-.010,p.y)) # a pale fold down each side of the back
        c=mix(c,SP,S(.16,.30,N(p*1.3+V((3,1,2)),70))*S(.020,.027,p.z)*S(-.034,-.026,p.y)); leg_=S(.026,.030,abs(p.x)); c=mix(c,SP,.8*leg_*S(.2,.7,math.sin(p.y*420+p.z*160))*S(.008,.012,p.z)) # spots, and bars across the legs
        return mix(c,BE,max(S(.0375,.0350,p.z)*S(.0235,.0190,abs(p.x))*S(.004,-.016,p.y),S(.0150,.0100,p.z)*S(.022,.017,abs(p.x))))
    a.add(v,f,skin,hd); parts=[("skin",v,f)]
    def also(name,make): k,n=len(a.v),len(a.f); make(); parts.append((name,a.v[k:],[[q-k for q in t] for t in a.f[n:]]))
    also("line",lambda:a.tube([(-.0212,-.0230,.0400,.0006),(-.0196,-.0360,.0388,.0009),(-.0105,-.0492,.0384,.0010),(0,-.0532,.0386,.0010),(.0105,-.0492,.0384,.0010),(.0196,-.0360,.0388,.0009),(.0212,-.0230,.0400,.0006)],hx("2F4A28"),9 if low else 18,3 if low else 5)) # the wide mouth
    for s in (-1,1):
        also("eye",lambda:a.ball((s*.0170,-.0310,.0518),.0051,hx("E9B53A"),5 if low else 8)); also("dark",lambda:a.ball((s*.0199,-.0337,.0520),(.0024,.0029,.0019),BLACK,4 if low else 6,rot=rz(s*.62))); also("glint",lambda:a.ball((s*.0208,-.0362,.0535),.0008,hx("FFFFFF"),2 if low else 4)); also("dark",lambda:a.ball((s*.0052,-.0520,.0438),.0008,BLACK,2 if low else 4))
        o=V((s*.0455,.0065,.0030)); tips=[o+V((s*math.sin(t)*l,-math.cos(t)*l,-.0016)) for t,l in ((-.62,.0120),(-.24,.0190),(.10,.0225),(.42,.0190),(.86,.0125))]
        for t in tips: also("skin",lambda:(a.tube([(*o,.0024),(*(o.lerp(t,.5)+V((0,0,.0008))),.0014),(*t,.0010)],G,3 if low else 5,3 if low else 5),None if low else a.ball(t,(.0019,.0019,.0012),GY,3)))
        also("web",lambda:[a.grid([[o+V((0,0,.0002)),o+V((0,0,.0002))],[o.lerp(p,.55),o.lerp(q,.55)],[o.lerp(p,.86),o.lerp(q,.86)]],mix(G,GY,.5)) for p,q in zip(tips,tips[1:])]+[a.grid([[o+V((0,0,-.0002)),o+V((0,0,-.0002))],[o.lerp(q,.55)-V((0,0,.0004)),o.lerp(p,.55)-V((0,0,.0004))],[o.lerp(q,.86)-V((0,0,.0004)),o.lerp(p,.86)-V((0,0,.0004))]],G) for p,q in zip(tips,tips[1:])])
        o=V((s*.0258,-.0275,.0030))
        for t,l in ((-1.0,.0085),(-.35,.0110),(.25,.0110),(.85,.0085)): e=o+V((s*math.sin(t)*l,-math.cos(t)*l,-.0016)); also("skin",lambda:(a.tube([(*o,.0022),(*(o.lerp(e,.5)+V((0,0,.0008))),.0013),(*e,.0010)],G,3 if low else 5,3 if low else 5),None if low else a.ball(e,(.0018,.0018,.0012),GY,3)))
    if not low: return finish(a,"frog",[],.02)
    m={}
    for n,vv,ff in parts: e=m.setdefault({"glint":"glint","web":"skin"}.get(n,n),([],[])); k=len(e[0]); e[0].extend(vv); e[1].extend([[k+q for q in t] for t in ff])
    say=lambda n,e:n+": [["+",".join(str(round(c*10000)) for p in e[0] for c in (p.x,p.z,-p.y))+"], ["+",".join(str(q) for t in e[1] for i in range(1,len(t)-1) for q in (t[0],t[i],t[i+1]))+"]]"
    open(ROOT+"/src/town/frog.js","w").write("// A frog, written by blender/fauna.py: corners in tenths of a millimetre (across, up, forward) and triangles, for each part. Life size.\nexport const FROG = { "+", ".join(say(n,e) for n,e in m.items())+" };\n"); print("FROG",{n:sum(len(t)-2 for t in e[1]) for n,e in m.items()})
frog(); frog(True)
bird("gull",1.75,hx("B9C2D2"),hx("FBF8F0"),hx("FBF8F0"),hx("AEB8CC"),hx("3E3A46"),hx("E9A93A"),hx("E0A070"),.9,.9,hx("F4F2EE"),1.35)
bird("robin",.66,hx("8E6B4E"),hx("E2662E"),hx("8A664C"),hx("7E6048"),hx("5C463C"),hx("3A3238"),hx("7A5340"),.95,.4,None,.8)
bird("sparrow",.68,hx("A87848"),hx("DCCBB0"),hx("8E7F78"),hx("9A6A40"),hx("5C4030"),hx("4A4040"),hx("9A6A50"),1.,.4,hx("F0E6D2"),.85)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.environ.get("FAUNA_OUT",ROOT+"/public/models/fauna.glb"),export_format='GLB',use_selection=True,export_attributes=True,export_materials='NONE'); bpy.ops.wm.save_as_mainfile(filepath=ROOT+"/blender/fauna.blend",copy=True); print("GLB done")
# a contact sheet, for looking them over
if os.environ.get("SHEET"):
    import mathutils; sc=bpy.context.scene; names=[o.name for o in bpy.data.objects if o.type=='MESH']; m=bpy.data.materials.new("t"); m.use_nodes=True; nt=m.node_tree; at=nt.nodes.new("ShaderNodeAttribute"); at.attribute_name="_tint"; p=next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED"); g=nt.nodes.new("ShaderNodeGamma"); g.inputs[1].default_value=2.2; nt.links.new(at.outputs["Color"],g.inputs[0]); nt.links.new(g.outputs[0],p.inputs["Base Color"]); p.inputs["Roughness"].default_value=.9
    for i,n in enumerate(names):
        o=bpy.data.objects[n]; o.data.materials.append(m); d=max(o.dimensions.y,o.dimensions.z,.01); o.scale=[1/d]*3; o.rotation_euler=(0,0,.95); o.location=((i%6)*1.25,0,-(i//6)*1.25)
    sc.view_settings.view_transform='Standard'; sc.world=bpy.data.worlds.new("w"); sc.world.color=(.8,.8,.8); sc.world.use_nodes=True; sc.world.node_tree.nodes[0].inputs[0].default_value=(.8,.8,.8,1); sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    s=bpy.data.lights.new("s",'SUN'); s.energy=3; so=bpy.data.objects.new("s",s); so.rotation_euler=(.7,.2,-.5); sc.collection.objects.link(so); c=bpy.data.cameras.new("c"); c.type='ORTHO'; c.ortho_scale=7.6; co=bpy.data.objects.new("c",c); co.location=(3.1,-12,-.75); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co; sc.render.resolution_x=1600; sc.render.resolution_y=850; sc.render.filepath=os.environ["SHEET"]; bpy.ops.render.render(write_still=True)
