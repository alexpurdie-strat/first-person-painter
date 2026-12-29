"""Inside the house with the green door: a painter's kitchen. blender -b --factory-startup --python blender/room.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(("wall","floor","rug","cloth_blue","copper")); X0,X1,Y0,Y1,H=-3.0,3.0,-2.6,3.0,2.85; ss=lambda t:(lambda k:k*k*(3-2*k))(min(1,max(0,t)))
from shell import shell; shell(col,X0,X1,Y0,Y1,H,'wall',.75)
# ---------- furniture ----------
q=B(6)
def stool(b,x,y,h=.47,m="wood_bare"): b.lathe([(.17,h-.04,m),(.18,h-.01,m),(.165,h,m),(0,h+.004,m)],14,(x,y)); b.face([(x+.17*math.cos(i*math.tau/14),y+.17*math.sin(i*math.tau/14),h-.04) for i in range(14)],m,-Z); [tube(b,(x+.11*math.cos(a),y+.11*math.sin(a),h-.03),(x+.17*math.cos(a),y+.17*math.sin(a),0),.018,m,6) for a in (0.5,2.6,4.7)]
def chair(b,M,m="wood_blue"):
    k=B(); k.box((-.21,.21),(-.21,.21),(.43,.47),m,()); [tube(k,(sx*.18,sy*.18,.44),(sx*.20,sy*.20,0),.019,m,6) for sx in (-1,1) for sy in (-1,1)]
    for sx in (-1,1): tube(k,(sx*.18,.19,.46),(sx*.19,.27,.98),.018,m,6)
    [k.box((-.19,.19),(.20+.05*j,.225+.05*j),(.60+.17*j-.03,.60+.17*j+.05),m,()) for j in range(3)]; put(b,k,M)
q.box((-.95,.95),(.42,1.30),(.72,.77),"wood_bare",()); [q.box((sx*.86-.045,sx*.86+.045),(yy-.045,yy+.045),(0,.72),"wood_bare",()) for sx in (-1,1) for yy in (.52,1.20)]; q.box((-.86,.86),(.50,.54),(.60,.72),"wood_bare",()); q.box((-.86,.86),(1.18,1.22),(.60,.72),"wood_bare",()); q.done("Table",col,T)
q=B(4); chair(q,at(-1.34,.86,0,82)); chair(q,at(.35,1.72,0,-8)); chair(q,at(1.36,.55,0,-100)); stool(q,1.55,-1.25,.62); q.done("Seats",col,T)
s=B(5) # stove and chimney breast on the left wall
s.box((X0,X0+.62),(.55,2.05),(0,H),"stone",()); s.box((X0+.0,X0+.86),(.45,2.15),(1.42,1.60),"wood_bare",()); s.box((X0+.10,X0+.98),(.78,1.82),(.08,.86),"iron",()); s.box((X0+.07,X0+1.02),(.74,1.86),(.86,.91),"iron",())
[s.box((X0+.98,X0+1.0),(y0,y0+.42),(.40,.74),"copper",()) for y0 in (.86,1.34)]; s.box((X0+.98,X0+1.0),(.86,1.76),(.16,.34),"iron",()); tube(s,(X0+1.04,.82,.80),(X0+1.04,1.78,.80),.014,"copper",6); tube(s,(X0+.42,1.3,.9),(X0+.42,1.3,1.44),.07,"iron",10)
s.lathe([(.13,.91,"copper"),(.16,.98,"copper"),(.15,1.08,"copper"),(.05,1.13,"copper"),(.02,1.15,"copper"),(0,1.17,"copper")],14,(X0+.72,1.52)); tube(s,(X0+.86,1.52,1.01),(X0+.98,1.52,1.10),.018,"copper",6); s.lathe([(.14,.91,"cloth_blue"),(.15,1.10,"cloth_blue"),(.13,1.10,"cloth_blue"),(.12,1.02,"straw"),(0,1.02,"straw")],14,(X0+.72,1.04))
for i,y in enumerate((.62,.86,1.10,1.75,1.96)): s.lathe([(.055,1.60,"cloth"),(.06,1.70+.02*(i%2),"cloth_blue" if i%2 else "cloth"),(.04,1.76,"wood_bare"),(0,1.77,"wood_bare")],10,(X0+.70,y))
for i,y in enumerate((.75,1.0,1.25,1.5,1.75)): r=.10-.012*(i%3); tube(s,(X0+.87,y,1.42),(X0+.90,y,1.30),.007,"iron",4); k=B(); k.lathe([(r,0,"copper"),(r*1.02,.06,"copper"),(r*.92,.06,"copper"),(0,.02,"copper")],12); put(s,k,Matrix.Translation(V((X0+.90,y,1.14)))@Matrix.Rotation(math.radians(90),4,'Y'))
woodpile(s,at(X0+.35,.14,0,90),4,4,.5); s.done("Stove",col,T)
d=B(8) # dresser with plates on the right wall, by the door
d.box((X1-.48,X1),(-1.95,-.55),(0,.86),"wood_blue",()); d.box((X1-.52,X1),(-2.0,-.5),(.86,.91),"wood_bare",()); [d.box((X1-.50,X1-.48),(-1.9+.46*k,-1.50+.46*k),(.10,.62),"wood_blue",()) for k in range(3)]; [d.box((X1-.50,X1-.48),(-1.9+.46*k,-1.50+.46*k),(.67,.82),"wood_blue",()) for k in range(3)]; [d.blob((X1-.515,-1.70+.46*k,.745),.018,"copper",1) for k in range(3)]
[d.box((X1-.28,X1),(y0,y0+.04),(.91,2.05),"wood_blue",()) for y0 in (-1.95,-.59)]; [d.box((X1-.26,X1),(-1.95,-.55),(z,z+.03),"wood_blue",()) for z in (1.28,1.66,2.03)]
for z in (1.31,1.69):
    for k in range(4): y=-1.74+.33*k; c=B(); c.lathe([(.13,0,"cloth"),(.09,.02,"cloth_blue" if (k+int(z*10))%2 else "cloth"),(0,.022,"cloth")],16); c.lathe([(.13,0,"cloth"),(.0,-.012,"cloth")],16); put(d,c,Matrix.Translation(V((X1-.09,y,z+.135)))@Matrix.Rotation(math.radians(-80),4,'Y'))
for k in range(4): d.lathe([(.035,.91,"cloth_blue" if k%2 else "cloth"),(.045,.98,"cloth"),(.040,.98,"cloth"),(.035,.93,"cloth")],10,(X1-.24,-1.7+.17*k))
d.lathe([(.12,.91,"wood_bare"),(.17,.99,"wood_bare"),(.155,.99,"wood_bare"),(.08,.94,"wood_bare"),(0,.94,"wood_bare")],16,(X1-.25,-.78)); [d.blob((X1-.25+.06*math.cos(a*1.6),-.78+.06*math.sin(a*1.6),1.01+.03*(a==4)),.045,("fruit_red","straw","fruit_green")[a%3],2,a,(1,1,1),.05) for a in range(5)]; d.done("Dresser",col,T)
e=B(9) # easel by the window, holding a small painting
E=V((1.75,2.05,0)); a=Matrix.Translation(E)@Matrix.Rotation(math.radians(-38),4,'Z'); k=B(); [tube(k,(sx*.32,0,0),(sx*.05,.12,1.62),.018,"wood_bare",6) for sx in (-1,1)]; tube(k,(0,.62,0),(0,.13,1.55),.018,"wood_bare",6); k.box((-.38,.38),(-.05,.05),(.72,.75),"wood_bare",()); k.box((-.34,.34),(.0,.03),(.76,1.28),"cloth",())
k.face([(-.31,-.004,.79),(.31,-.004,.79),(.31,-.004,.98),(-.31,-.004,.93)],"hill",(0,-1,0)); k.face([(-.31,-.004,.93),(.31,-.004,.98),(.31,-.004,1.25),(-.31,-.004,1.25)],"mountain",(0,-1,0)); put(e,k,a); stool(e,1.32,1.72,.45); e.done("Easel",col,T)
c=B(13); c.box((-1.7,1.05),(Y1-.74,Y1-.04),(0,.40),"wood_blue",()); c.box((-1.68,1.03),(Y1-.72,Y1-.06),(.40,.52),"cloth",()); [c.blob((x,Y1-.24,.68),.2,m,2,i,(1.15,.55,.9),.08) for i,(x,m) in enumerate(((-1.35,"cloth_red"),(-.85,"cloth_blue"),(.70,"straw")))]; c.done("Daybed",col,T)
c=B(10) # small things: rug, books, bowl, jug of flowers, curtains, pictures, hanging lamp, basket, day bed under the window
c.box((-1.25,1.25),(-1.45,-.05),(0,.014),"rug"); [c.box((-1.25+.1*i,-1.21+.1*i),(yy,yy+.08),(0,.008),"cloth") for i in range(26) for yy in (-1.53,-.05)]
c.lathe([(.05,.77,"cloth_blue"),(.085,.85,"cloth_blue"),(.075,.95,"cloth_blue"),(.045,1.0,"cloth_blue"),(.055,1.04,"cloth_blue"),(.04,1.02,"cloth_blue"),(0,1.0,"leaves")],14,(.05,.86)); [c.blob((.05+.10*math.cos(i*2.4)*(i>0),.86+.10*math.sin(i*2.4)*(i>0),1.16+.03*(i%3)),.055,"flower" if i%2 else "cloth",1,i) for i in range(7)]; [tube(c,(.05,.86,1.0),(.05+.09*math.cos(i*2.4),.86+.09*math.sin(i*2.4),1.13),.005,"leaves",4) for i in range(7)]
c.box((-.62,-.32),(.62,.83),(.77,.81),"cloth_red",()); c.box((-.60,-.34),(.63,.82),(.81,.845),"cloth_blue",()); c.lathe([(.10,.77,"cloth"),(.02,.78,"cloth"),(0,.78,"cloth")],14,(.55,.72)); c.lathe([(.035,.775,"cloth_blue"),(.045,.86,"cloth_blue"),(.038,.86,"cloth_blue"),(0,.84,"wood_bare")],10,(.55,.72)); c.lathe([(.02,.77,"copper"),(.055,.785,"copper"),(.012,.80,"copper"),(.014,.95,"cloth"),(0,.96,"cloth")],10,(-.12,.60)); c.box((.18,.52),(1.0,1.18),(.77,.775),"cloth",())
for x0,x1,s0 in ((X0+1.5-.34,X0+1.5+.02,1),(X0+3.9-.02,X0+3.9+.34,-1)):
    for i in range(6): a0,a1=x0+(x1-x0)*i/6,x0+(x1-x0)*(i+1)/6; y=lambda i:Y1-.09-.05*(i%2); [c.face([(a0,y(i),.62),(a1,y(i+1),.62),(a1,y(i+1),2.40),(a0,y(i),2.40)],"cloth_red",(0,s,0)) for s in (-1,1)]
tube(c,(X0+1.1,Y1-.11,2.42),(X0+4.3,Y1-.11,2.42),.018,"copper",6)
for y,z,ww,hh,m in ((-1.75,1.62,.5,.62,"hill"),(-1.0,1.72,.62,.44,"mountain"),(-.28,1.58,.36,.48,"hill_far")): c.box((X0,X0+.035),(y-ww/2,y+ww/2),(z-hh/2,z+hh/2),"wood_bare",()); c.face([(X0+.04,y-ww/2+.05,z-hh/2+.05),(X0+.04,y+ww/2-.05,z-hh/2+.05),(X0+.04,y+ww/2-.05,z+hh/2-.05),(X0+.04,y-ww/2+.05,z+hh/2-.05)],m,(1,0,0))
c.box((X0,X0+.42),(-2.2,-.05),(.78,.82),"wood_bare",()); [c.box((X0+.02,X0+.36),(y,y+.04),(.55,.78),"wood_bare",()) for y in (-2.1,-.2)]; R=random.Random(2); yy=-2.12
while yy<-.9: t=R.uniform(.03,.065); h=R.uniform(.20,.30); c.box((X0+.05,X0+.05+R.uniform(.16,.22)),(yy,yy+t),(.82,.82+h),R.choice(("cloth_red","cloth_blue","cloth","wood_teal","straw")),()); yy+=t+.004
c.lathe([(.09,.82,"roof_terracotta"),(.12,.98,"roof_terracotta"),(.10,.98,"roof_terracotta"),(0,.95,"wood_bare")],12,(X0+.2,-.55)); [c.blob((X0+.2+.07*math.cos(i*2.1),-.55+.07*math.sin(i*2.1),1.08+.04*(i%2)),.075,"leaves",1,i,(1,1,1.1),.3) for i in range(5)]
tube(c,(0,.86,H-.2),(0,.86,2.08),.008,"iron",4); c.lathe([(.24,1.90,"copper"),(.20,1.99,"copper"),(.07,2.08,"copper"),(0,2.10,"copper")],18,(0,.86)); c.lathe([(.23,1.90,"cloth"),(.19,1.985,"cloth"),(0,2.0,"cloth")],18,(0,.86)); c.blob((0,.86,1.93),.05,"straw",2)
c.lathe([(.2,0,"straw"),(.25,.26,"straw"),(.23,.26,"straw"),(.19,.05,"straw"),(0,.05,"wood_bare")],16,(2.45,2.55)); [tube(c,(2.45+.03*i,2.55,.1),(2.38+.10*i,2.62,.62),.03,"cloth",8) for i in range(-1,3)]
[tube(c,(X0+.02,.32,z),(X0+.10,.32,z),.012,"iron",5) for z in (1.7,)]; c.done("Belongings",col,T)
k=B(15); [(k.box((X1-.035,X1),(y-ww/2,y+ww/2),(z-hh/2,z+hh/2),"wood_bare",()),k.face([(X1-.04,y-ww/2+.05,z-hh/2+.05),(X1-.04,y+ww/2-.05,z-hh/2+.05),(X1-.04,y+ww/2-.05,z+hh/2-.05),(X1-.04,y-ww/2+.05,z+hh/2-.05)],m,(-1,0,0))) for y,z,ww,hh,m in ((2.36,1.70,.5,.62,"mountain"),)]; k.done("Pictures",col,T)
finish(col,"room",(0,-5.86,1.5),(0,0,1.5),27,None)
