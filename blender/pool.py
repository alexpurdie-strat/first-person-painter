"""Under the still water: a garden on the bottom of the basin. Water surface at 0. blender -b --factory-startup --python blender/pool.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(("sand","pebble")); R=random.Random(11); land=lambda x,y:-1.75+.22*noise.noise(V((x*.8,y*.8,2)))+.10*noise.noise(V((x*2.1,y*2.1,5)))+.55*min(1,max(0,(math.hypot(x*.8,y)-2.6)/3.5))
g=B(); sheet(g,span(-9,9,36),span(-8,8,32),land,"sand"); g.done("Sandbed",col,T)
s=B(3); ring=[(1.02*math.cos(a),.84*math.sin(a)) for a in [i*math.tau/17 for i in range(17) if i not in (3,4,8,12)]]
for i,(x,y) in enumerate(ring): r=R.uniform(.12,.21); s.blob((x*R.uniform(1.0,1.12),y*R.uniform(.96,1.04),land(x,y)+r*.35),r,"pebble",2,i,(1.15,1,.72),.26)
for i in range(60): x,y=R.uniform(-1.25,1.25),R.uniform(-.95,.95); r=R.uniform(.03,.09); s.blob((x,y,land(x,y)+r*.3),r,"pebble",1,i,(1.2,1,.6),.2)
s.done("Stones",col,T)
t=B(5) # a little sunken doorway, steps, a jar and lost things
rz=lambda x,y:land(0,0)+.10 # a round mosaic: a sun, with a border of blue and white tiles
def tiles(r0,r1,n,cols,gap=.10,twist=0.):
    for i in range(n):
        a0,a1=[(i+gap*(1-2*k)/2+k+twist)*math.tau/n for k in (0,1)]; pt=lambda r,a,z=0:(r*math.cos(a),r*.94*math.sin(a),rz(0,0)+z+R.uniform(-.004,.004)); top=[pt(r0,a0),pt(r1,a0),pt(r1,a1),pt(r0,a1)]; t.face(top,cols[i%len(cols)],Z)
t.lathe([(.80,land(0,0)-.3,"pebble"),(.78,land(0,0)+.085,"pebble"),(0,land(0,0)+.09,"stone_light")],36); tiles(.70,.765,44,("cloth_blue","wall")); tiles(.62,.69,40,("wall",)); tiles(.55,.61,36,("cloth_blue","cloth_blue","wood_teal"))
for i in range(12): a=i*math.tau/12; q=lambda r,d:(r*math.cos(a+d),r*.94*math.sin(a+d),rz(0,0)+.004); t.face([q(.24,-.20),q(.52 if i%2 else .44,0),q(.24,.20)],"straw" if i%2 else "copper",Z); [t.face([q(.52,.262-s*.09),q(.53,.262+s*.09),q(.40,.262+s*.05),q(.38,.262-s*.05)],"wall",Z) for s in (1,)]
tiles(.155,.225,14,("straw","copper")); tiles(.085,.145,9,("straw",)); tiles(.0,.075,5,("copper",),.06)
def jar(b,M,m="roof_terracotta"): k=B(); k.lathe([(.07,0,m),(.15,.10,m),(.17,.24,m),(.10,.38,m),(.07,.44,m),(.10,.49,m),(.08,.49,m),(.05,.42,m),(0,.40,"iron")],16,(0,0),True); [tube(k,(sx*.085,0,.44),(sx*.17,0,.36),.014,m,6) or tube(k,(sx*.17,0,.36),(sx*.15,0,.26),.014,m,6) for sx in (-1,1)]; put(b,k,M)
jar(t,Matrix.Translation(V((-.95,-.30,land(-.95,-.3)+.10)))@Matrix.Rotation(math.radians(38),4,'Z')@Matrix.Rotation(math.radians(76),4,'X')@Matrix.Scale(1.25,4)); jar(t,at(1.05,.28,land(1.05,.28)-.05),"cloth_blue" if False else "plaster_sand")
for i in range(16): x,y=R.gauss(.45,.32),R.gauss(-.42,.22); k=B(); k.lathe([(.035,0,"straw"),(.036,.007,"straw"),(0,.008,"straw")],10); put(t,k,Matrix.Translation(V((x,y,land(x,y)+.012)))@Matrix.Rotation(R.uniform(-.4,.4),4,'X')@Matrix.Rotation(R.uniform(-.4,.4),4,'Y'))
k=B(); tube(k,(0,0,0),(.26,0,0),.014,"straw",7); k.lathe([(.055,-.008,"straw"),(.055,.008,"straw"),(.03,.008,"straw"),(.03,-.008,"straw"),(.055,-.008,"straw")],12,(-.05,0)); k.box((.20,.215),(0,.06),(-.008,.008),"straw",()); k.box((.235,.25),(0,.05),(-.008,.008),"straw",()); put(t,k,Matrix.Translation(V((.72,-.62,land(.72,-.62)+.03)))@Matrix.Rotation(.7,4,'Z')); t.done("Ruin",col,T)
w=B(7); AX,AY,DP=1.32,1.02,-2.2 # the sides: courses of stone, each a hair further in or out than the next
zs=[0-.02,-.24,-.52,-.80,-1.10,-1.42,DP]
for (ax,ay),(ux,uy),half in (((0,AY),(1,0),AX),((0,-AY),(-1,0),AX),((AX,0),(0,-1),AY),((-AX,0),(0,1),AY)):
    N=V((-ax,-ay,0)).normalized(); U=V((ux,uy,0)); O=V((ax,ay,0)); w.face([O-U*(half+.05)+Z*DP-N*.03,O+U*(half+.05)+Z*DP-N*.03,O+U*(half+.05)-Z*.02-N*.03,O-U*(half+.05)-Z*.02-N*.03],"stone",N)
    for r_,(z1,z0) in enumerate(zip(zs,zs[1:])):
        u=-half; first=True
        while u<half-.02:
            e=min(half,u+(R.uniform(.18,.3) if first and r_%2 else R.uniform(.38,.62))); e=half if half-e<.16 else e; first=False; d=R.uniform(.0,.035); q=lambda a,z,n:O+U*a+Z*z+N*n; g=.012
            w.face([q(u+g,z0+g,d),q(e-g,z0+g,d),q(e-g,z1-g,d),q(u+g,z1-g,d)],"stone_light" if r_==0 or R.random()<.22 else "stone",N); [w.face([q(a,z0+g,d),q(a,z1-g,d),q(a,z1-g,-.03),q(a,z0+g,-.03)],"stone",U*h) for a,h in ((u+g,-1),(e-g,1))]; w.face([q(u+g,z1-g,d),q(e-g,z1-g,d),q(e-g,z1-g,-.03),q(u+g,z1-g,-.03)],"stone",Z); u=e
for i in range(22): # moss and small ferns in the joints
    sd=R.choice(((0,AY,1,0),(0,-AY,1,0),(AX,0,0,1),(-AX,0,0,1))); u=R.uniform(-.92,.92)*(AX if sd[2] else AY); w.blob((sd[0]+sd[2]*u,sd[1]+sd[3]*u,R.uniform(-1.0,-.06)),R.uniform(.035,.085),"leaves",1,i,(1.2 if sd[2] else .5,.5 if sd[2] else 1.2,.8),.3)
w.done("Sides",col,T)
c_=B(7) # the rim and the paving round it, seen only on the page
for x0,x1,y0,y1 in ((-AX-.34,AX+.34,AY,AY+.34),(-AX-.34,AX+.34,-AY-.34,-AY),(AX,AX+.34,-AY,AY),(-AX-.34,-AX,-AY,AY)):
    long=x1-x0>y1-y0; n=max(2,round((x1-x0 if long else y1-y0)/.62))
    for i in range(n): a,b_=(i/n,(i+1)/n); X=(x0+(x1-x0)*a+.008,x0+(x1-x0)*b_-.008) if long else (x0+.008,x1-.008); Y=(y0+.008,y1-.008) if long else (y0+(y1-y0)*a+.008,y0+(y1-y0)*b_-.008); c_.box(X,Y,(-.2,-.012),"stone_light",())
for x0,x1,y0,y1 in ((-6,6,AY+.34,5),(-6,6,-5,-AY-.34),(AX+.34,6,-AY-.34,AY+.34),(-6,-AX-.34,-AY-.34,AY+.34)): c_.face([(x0,y0,-.05),(x1,y0,-.05),(x1,y1,-.05),(x0,y1,-.05)],"cobble",Z)
c_.done("Rim",col,T)
f=B(6) # lily pads floating just under the glassy surface
for i,(x,y,r) in enumerate(((-1.02,.66,.17),(-.72,.80,.12),(-1.10,.36,.10),(1.06,-.72,.18),(.82,-.84,.11),(1.14,-.46,.12))):
    n=16; a0=R.uniform(0,6.28); P=[(x+r*math.cos(a0+.25+(math.tau-.5)*j/n),y+r*math.sin(a0+.25+(math.tau-.5)*j/n),-.03) for j in range(n+1)]; [f.face([(x,y,-.045),P[j],P[j+1]],"leaves",Z,smooth=True) for j in range(n)]
    if i in (0,3):
        for lay,(q,h) in enumerate(((.075,.0),(.055,.02),(.032,.035))):
            for j in range(8): a=j*math.tau/8+lay*.4; d=V((math.cos(a),math.sin(a),0)); e=V((-d.y,d.x,0)); o=V((x+.03,y,-.03+h)); f.face([o,o+d*q*.6+e*q*.24+Z*.008,o+d*q+Z*.016,o+d*q*.6-e*q*.24+Z*.008],"cloth" if lay<2 else "straw",Z)
f.done("Lilies",col,T); finish(col,"pool",(0,-.01,2.3),(0,0,0),27,None)
