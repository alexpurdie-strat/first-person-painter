"""Inside the cottage on the square: the bakery. blender -b --factory-startup --python blender/bakery.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
from shell import shell
col=start(("wall","floor","rug","cloth_blue","copper")); X0,X1,Y0,Y1,H=-3.0,3.0,-2.6,3.0,2.85; R=random.Random(5); shell(col,X0,X1,Y0,Y1,H,"wall",-.95)
def loaf(b,x,y,z,s=1,kind=0,rot=0,m="straw"):
    k=B(int(x*50)+kind)
    if kind==0: k.blob((0,0,.075*s),.11*s,m,2,3,(1.55,.95,.8),.05); [k.box((-.012+dx,.012+dx),(-.07*s,.07*s),(.150*s,.166*s),"cloth",()) for dx in (-.07*s,0,.07*s)]
    elif kind==1: k.blob((0,0,.08*s),.13*s,m,2,5,(1,1,.72),.05); k.box((-.09*s,.09*s),(-.008,.008),(.160*s,.176*s),"cloth",()); k.box((-.008,.008),(-.09*s,.09*s),(.160*s,.176*s),"cloth",())
    else: tube(k,(-.30*s,0,.045),(0,0,.052),.030*s,m,9,.046*s); tube(k,(0,0,.052),(.30*s,0,.045),.046*s,m,9,.030*s)
    put(b,k,at(x,y,z,rot))
# ---------- the counter ----------
c=B(4); c.box((-1.15,1.75),(.98,1.52),(0,.90),"wood_teal",()); c.box((-1.22,1.82),(.90,1.58),(.90,.95),"wood_bare",()); [c.box((-1.08+.57*i,-.60+.57*i),(.955,.98),(.12,.80),"wood_teal",()) for i in range(5)]; c.done("Counter",col,T)
b=B(6)
for i,(x,m) in enumerate(((-.85,"straw"),(-.35,"wood_bare"),(1.35,"straw"))): b.lathe([(.17,.95,"wood_bare"),(.22,1.04,"wood_bare"),(.205,1.04,"wood_bare"),(.15,.97,"wood_bare"),(0,.97,"cloth")],16,(x,1.22)); [loaf(b,x+.085*math.cos(a*2.1)*(a>0),1.22+.085*math.sin(a*2.1)*(a>0),1.0+.05*(a==0),.62,1 if i!=1 else 0,a*50) for a in range(4)]
b.lathe([(.10,.95,"copper"),(.03,.97,"copper"),(.025,1.12,"copper"),(.17,1.14,"cloth"),(.17,1.155,"cloth"),(0,1.155,"cloth")],18,(.22,1.22)); b.lathe([(.13,1.155,"cloth_red"),(.135,1.24,"cloth_red"),(.12,1.265,"cloth"),(0,1.27,"cloth")],18,(.22,1.22)); [b.blob((.22+.085*math.cos(a),1.22+.085*math.sin(a),1.285),.022,"fruit_red",1) for a in [k*math.tau/6 for k in range(6)]]
b.box((.62,.98),(1.08,1.36),(.95,1.0),"iron",()); b.box((.78,.82),(1.20,1.24),(1.0,1.24),"copper",()); b.box((.58,1.02),(1.205,1.235),(1.23,1.25),"copper",()); [b.lathe([(.10,1.10,"copper"),(.11,1.13,"copper"),(.08,1.115,"copper"),(0,1.11,"copper")],14,(x,1.22)) for x in (.62,.98)]; [tube(b,(x+d,1.22,1.12),(x,1.22,1.24),.005,"copper",4) for x in (.62,.98) for d in (-.09,.09)]
for z in (.92,1.32,1.72,2.10): b.box((1.15,2.85),(Y1-.34,Y1),(z-.035,z),"wood_bare",()); [b.box((x-.02,x+.02),(Y1-.32,Y1),(z-.16,z-.035),"wood_bare",()) for x in (1.3,2.7)]
for j,z in enumerate((.92,1.32,1.72)):
    for i in range(6 if j!=1 else 5): x=1.30+(.27 if j!=1 else .32)*i; loaf(b,x,Y1-.17,z,.95,(1,0,1)[j],90 if j==1 else 20*i)
for i in range(6): b.lathe([(.05,2.10,"cloth_blue" if i%2 else "cloth"),(.055,2.23,"cloth"),(.035,2.27,"wood_bare"),(0,2.28,"wood_bare")],10,(1.32+.26*i,Y1-.16))
k=B(); k.lathe([(.16,0,"wood_bare"),(.20,.5,"wood_bare"),(.185,.5,"wood_bare"),(.15,.05,"wood_bare"),(0,.05,"wood_bare")],16); put(b,k,at(2.15,1.7,0)); [loaf(b,2.15+.07*math.cos(a*1.3),1.7+.07*math.sin(a*1.3),.0,1,2) if False else tube(b,(2.15+.05*math.cos(a*1.3),1.7+.05*math.sin(a*1.3),.1),(2.15+.15*math.cos(a*1.3),1.7+.15*math.sin(a*1.3),.86+.03*(a%2)),.04,"straw",8,.03) for a in range(5)]
b.done("Bread",col,T)
# ---------- the oven, always warm ----------
o=B(5); ox=X0+1.05; o.box((X0,ox),(.35,2.45),(0,.78),"stone"); o.box((X0,ox-.04),(.45,2.35),(1.72,H),"stone",()); o.box((X0,ox+.10),(.28,2.52),(.78,.86),"stone_light",()); o.box((X0,ox+.06),(.33,2.47),(1.62,1.74),"wood_bare",()); M_=1.4; r=.48; N=12
arc=[(M_+r*math.cos(math.pi*i/N),.92+.58*math.sin(math.pi*i/N)) for i in range(N+1)]
for (y0,z0),(y1,z1) in zip(arc,arc[1:]):
    f=lambda y,z:(2.42 if y>M_ else .38,z) ; o.face([(ox,y0,z0),(ox,y1,z1),(ox,y1,1.62),(ox,y0,1.62)],"stone",(1,0,0)); o.face([(ox,y0,z0),(ox,y1,z1),(X0+.35,y1,z1),(X0+.35,y0,z0)],"iron",(0,M_-(y0+y1)/2,.9-(z0+z1)/2)); g=lambda y,z,k:(M_+(y-M_)*k,.92+(z-.92)*k)
    A,C,D,E=g(y0,z0,1.0),g(y1,z1,1.0),g(y1,z1,1.24),g(y0,z0,1.24); o.face([(ox+.05,*q) for q in (A,C,D,E)],"stone_light",(1,0,0)); o.face([(ox+.05,*A),(ox+.05,*C),(ox,*C),(ox,*A)],"stone_light",(0,M_-(y0+y1)/2,.9-(z0+z1)/2)); o.face([(ox+.05,*E),(ox+.05,*D),(ox,*D),(ox,*E)],"stone_light",(0,(y0+y1)/2-M_,(z0+z1)/2-.9))
for a,c in ((.35,M_-r),(M_+r,2.45)): o.face([(ox,a,.86),(ox,c,.86),(ox,c,1.62),(ox,a,1.62)],"stone",(1,0,0))
o.face([(ox,M_-r,.86),(ox,M_+r,.86),(ox,M_+r,.92),(ox,M_-r,.92)],"stone",(1,0,0)); o.face([(ox,M_-r,.92),(ox,M_+r,.92),(X0+.35,M_+r,.92),(X0+.35,M_-r,.92)],"stone",Z); o.face([(X0+.35,M_-r,.92),(X0+.35,M_+r,.92),(X0+.35,M_+r,1.5),(X0+.35,M_-r,1.5)],"iron",(1,0,0))
for y in (.35,2.45): o.face([(X0,y,.86),(ox,y,.86),(ox,y,1.62),(X0,y,1.62)],"stone",(0,-1 if y<1 else 1,0))
for i in range(5): tube(o,(X0+.45,1.05+.17*i,.98),(X0+.75,1.12+.15*i,1.0),.045,"wood_bare",7); o.blob((X0+.55+.03*(i%2),1.08+.16*i,1.07),.07,("cloth_red","straw")[i%2],1,i,(.8,.8,1.3),.3)
o.box((ox-.28,ox-.02),(.42,1.0-.12),(.10,.66),"iron",()) if False else None; [loaf(o,ox-.12,M_-.22+.42*i,.92,.9,1,0) for i in range(2)]; tube(o,(ox+.22,2.62,.02),(ox+.06,2.60,1.75),.018,"wood_bare",6); k=B(); k.box((-.13,.13),(-.012,.012),(0,.38),"wood_bare",()); put(o,k,Matrix.Translation(V((ox+.07,2.60,1.72)))@Matrix.Rotation(math.radians(80),4,'Z')); o.done("Oven",col,T)
# ---------- sitting, sacks and small things ----------
q=B(6); bench(q,at(-2.55,-1.35,0,90),"wood_blue"); crate(q,(-2.62,-.02,0),.5,8,"wood_green"); q.done("Crates",col,T)
s=B(8); sack(s,-1.55,2.55,0,.30,2); sack(s,-1.0,2.62,0,.27,4); sack(s,-1.3,2.15,0,.24,6); s.box((-.55,.75),(Y1-.62,Y1-.04),(.74,.80),"wood_bare",()); [s.box((x-.035,x+.035),(y-.035,y+.035),(0,.74),"wood_bare",()) for x in (-.48,.68) for y in (Y1-.55,Y1-.11)]; tube(s,(-.25,Y1-.40,.845),(.22,Y1-.30,.845),.045,"wood_bare",10); [tube(s,(x0,y0,.845),(x1,y1,.845),.016,"wood_bare",6) for x0,y0,x1,y1 in ((-.36,Y1-.425,-.25,Y1-.40),(.22,Y1-.30,.33,Y1-.275))]; s.blob((.48,Y1-.33,.86),.13,"cloth",2,3,(1.1,1,.6),.1); s.lathe([(.10,.80,"cloth_blue"),(.16,.92,"cloth_blue"),(.145,.92,"cloth_blue"),(0,.86,"cloth")],16,(-.42,Y1-.20))
s.box((-1.1,1.1),(-1.75,-.35),(0,.014),"rug"); [s.box((-1.1+.1*i,-1.06+.1*i),(yy,yy+.08),(0,.008),"cloth") for i in range(23) for yy in (-1.83,-.35)]
s.box((X0,X0+.04),(-2.1,-.7),(1.35,2.15),"wood_bare",()); s.box((X0+.03,X0+.05),(-2.03,-.77),(1.42,2.08),"iron",()); [s.box((X0+.05,X0+.056),(-1.95,-1.95+w_),(z,z+.025),"cloth",()) for z,w_ in ((1.94,.8),(1.80,.62),(1.68,.72),(1.56,.5))]; [s.box((X0+.05,X0+.056),(-1.02,-.88),(z,z+.025),"straw",()) for z in (1.80,1.68,1.56)]
for x in (-.35,1.0): tube(s,(x,1.25,H-.2),(x,1.25,2.12),.008,"iron",4); s.lathe([(.20,1.94,"copper"),(.17,2.02,"copper"),(.06,2.10,"copper"),(0,2.12,"copper")],18,(x,1.25)); s.lathe([(.19,1.94,"cloth"),(.16,2.015,"cloth"),(0,2.03,"cloth")],18,(x,1.25)); s.blob((x,1.25,1.97),.045,"straw",2)
for i in range(11): # bunting along the beam
    x=-2.5+.5*i; z=2.52-.10*math.sin(math.pi*((x+2.5)%2.5)/2.5); m=("cloth_red","cloth","cloth_blue")[i%3]; [s.face([(x-.12,.20,z),(x+.12,.20,z),(x,.20,z-.24)],m,(0,h,0)) for h in (-1,1)]
s.lathe([(.09,0,"roof_terracotta"),(.15,.26,"roof_terracotta"),(.135,.26,"roof_terracotta"),(0,.22,"wood_bare")],14,(2.6,2.35)) ; [s.blob((2.6+.10*math.cos(i*2.1),2.35+.10*math.sin(i*2.1),.42+.06*(i%3)),.12,"leaves",1,i,(1,1,1.2),.3) for i in range(6)]; s.done("Belongings",col,T)
finish(col,"bakery",(0,-5.86,1.5),(0,0,1.5),27,None)
