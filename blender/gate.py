"""The town gate, standing open onto the valley. blender -b --factory-startup --python blender/gate.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
from valley import *
col=start(); W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl); ss=lambda t:(lambda k:k*k*(3-2*k))(min(1,max(0,t)))
# ---------- ground: the valley is shared with the lane ----------
valley(col)
p=B(2); worn=lambda x,y:.022*noise.noise(V((x*.8,y*.8,3))); sheet(p,span(-5.9,5.9,10),span(-16.6,1.6,15),lambda x,y:.02+worn(x,y)*min(1,max(0,(y+14.4)/2)),"cobble"); p.done("Path",col,T)
# ---------- gatehouse, towers and town wall ----------
w=B(7); put(w,archway(2.0,2.55,3.5,6.0,1.25,"roof_slate",13,14,True,1.7),at(0,0)); G=1.25
for s in (-1,1):
    w.lathe([(1.95,-.4,"stone"),(1.75,.5,"stone"),(1.62,.62,"stone"),(1.55,3.1,"stone"),(1.55,5.9,"stone_light"),(1.82,6.15,"stone_light"),(1.82,6.6,"wood_bare"),(2.2,6.5,"roof_slate"),(1.05,8.1,"roof_slate"),(0,9.7,"iron")],16,(s*4.75,-.2)); tube(w,(s*4.75,-.2,9.55),(s*4.75,-.2,10.5),.03,"iron",5)
    k=B(); k.face([(0,0,10.45),(s*.85,.05,10.32),(s*.62,0,10.16),(s*.85,-.04,10.0),(0,0,9.98)],"cloth_red",(0,-1,0)); k.face([(0,.01,10.45),(s*.85,.06,10.32),(s*.62,.01,10.16),(s*.85,-.03,10.0),(0,.01,9.98)],"cloth_red",(0,1,0)); put(w,k,at(s*4.75,-.2))
    for a,z in ((-105,3.6),(-60 if s>0 else -120,5.1)): q=at(s*4.75,-.2,0,a+90); k=B(); k.fbox((0,-1.55,0),(1,0,0),(0,-1,0),(-.2,.2),(z-.1,z+.95),(-.1,.07),"stone_light"); k.face([(-.11,-1.63,z),(.11,-1.63,z),(.11,-1.63,z+.82),(-.11,-1.63,z+.82)],"window",(0,-1,0),[(0,0),(.4,0),(.4,1),(0,1)]); put(w,k,q)
    wallrun(w,(s*6.1,0),(s*14.2,0),4.3,.6,3+s,.1,crenel=True); wallrun(w,(s*13.6,.5),(s*12.2,12.4),1.0,.26,8+s); wallrun(w,(s*13.9,-.4),(s*13.9,-6),3.4,.4,21+s); wallrun(w,(s*2.0,-15.7),(s*7.6,-15.7),3.5,.4,15+s)
[wallrun(w,(s*7.5,-15.7),(s*7.5,-.4),2.2,.24,31+s) for s in (-1,1)]; way_back(w,col,0,-15.7); fieldwall(w); w.done("Gatehouse",col,T)
t=B(5)   # doors standing open, the raised portcullis, banners
for s in (-1,1):
    k=B(); k.box((-.07,.07),(0,1.9),(.05,2.5),"wood_bare",()); [k.box((-.1,.1),(.02,1.85),(z,z+.12),"iron",()) for z in (.4,1.3,2.1)]; tube(k,(-.12 if s>0 else .12,1.55,1.2),(-.12 if s>0 else .12,1.55,1.4),.03,"iron",5); put(t,k,at(s*2.02,1.28,0,-s*14))
    k=B(); n=5
    for i in range(n):
        z0,z1=4.95-2.3*i/n,4.95-2.3*(i+1)/n; b0,b1=(.03*math.sin(z*3) for z in (z0,z1)); k.face([(-.42,-.05+b0,z0),(.42,-.05+b0,z0),(.42,-.05+b1,z1),(-.42,-.05+b1,z1)],"cloth_red",(0,-1,0))
    k.face([(-.42,-.05+b1,z1),(.42,-.05+b1,z1),(0,-.05,z1-.4)],"cloth_red",(0,-1,0)); tube(k,(-.52,-.06,4.98),(.52,-.06,4.98),.03,"wood_bare",5); put(t,k,at(s*2.98,-G-.16))
for i in range(9): x=-1.6+.4*i; h=2.55+math.sqrt(max(0,4-x*x)); tube(t,(x,.1,h),(x,.1,h-.62),.035,"iron",5); tube(t,(x,.1,h-.62),(x,.1,h-.8),.045,"iron",5,.004)
tube(t,(-1.75,.1,3.2),(1.75,.1,3.2),.03,"iron",5); t.done("Doors",col,T)
# ---------- houses inside the gate ----------
house("House_1",col,T,(-8.35,-4.4),84,5.2,4.6,2.9,2.4,2.4,"plaster_sand","roof_terracotta","wood_blue",(.8,.6),4,True,[W("f",1.4,1.1),W("f",-1.3,3.5,fl=1),W("f",1.3,3.5),W("f",0,5.6,.6,.8,0),W("l",.6,3.5),W("r",0,3.5)],-1.0,(-.5,.3),"plaster_cream")
house("House_2",col,T,(8.4,-4.6),-83,5.4,4.6,3.0,4.0,2.2,"plaster_blush","roof_slate","wood_green",(-.9,-.4),7,False,[W("f",-1.5,1.1,.95,1.2),W("f",-1.4,3.6,fl=1),W("f",1.4,3.6,fl=1),W("f",-1.4,5.6,.75,1.),W("f",1.4,5.6,.75,1.),W("r",0,3.5)],1.2,(.5,.3),"plaster_sand")
sd_=B(17); put(sd_,archway(1.1,1.9,2.05,4.45,.7,"roof_terracotta"),at(-6.3,-11.4,0,90)); wallrun(sd_,(-6.3,-15.7),(-6.3,-13.4),3.3,.4,31); wallrun(sd_,(-6.3,-9.4),(-6.3,-7.1),3.3,.4,32); sd_.done("Side_street",col,T); sp_=B(2); sheet(sp_,span(-8.2,-5.7,4),span(-12.7,-10.1,3),lambda x,y:.022,"cobble"); sp_.done("Side_path",col,T) # a way out to the side
if False: house("House_3",col,T,(-8.5,-11.2),94,6.0,4.6,2.9,2.3,2.4,"plaster_sage","roof_slate","wood_red",(-.8,.5),6,False,[W("f",-1.6,1.1),W("f",-1.5,3.5,fl=1),W("f",1.5,3.5)],1.0,(.5,.3))
house("House_4",col,T,(8.5,-11.5),-95,6.0,4.6,2.8,2.3,2.5,"plaster_ochre","roof_terracotta","wood_teal",(.9,.5),5,True,[W("f",1.6,1.1),W("f",-1.5,3.4),W("f",1.5,3.4,fl=1),W("f",0,5.5,.6,.8,0)],-1.0,(-.5,.3))
# ---------- things in use ----------
q=B(6); crate(q,(4.95,-7.55,0),.85,14,"wood_blue"); crate(q,(5.0,-7.5,.85),.55,-20,"wood_green"); crate(q,(4.15,-7.9,0),.6,38,"wood_green"); crate(q,(-5.05,-1.95,0),.75,-8,"wood_green"); bench(q,at(4.6,10.9,0,180),"wood_red"); bench(q,at(-5.45,-8.2,0,90),"wood_teal"); q.done("Crates",col,T)
f=B(8); cart(f,at(-3.55,-5.6,0,24)); stall(f,at(4.35,-4.55,0,-74)); barrel(f,-4.75,-3.0); barrel(f,-4.15,-2.55,0,.9,False); barrel(f,3.05,-2.45); sack(f,3.65,-2.35,0,.29,2); sack(f,3.4,-2.85,0,.25,5); sack(f,-2.75,-7.3,0,.27,3); bucket(f,-3.75,-3.35)
lamp(f,-2.75,-9.6); lamp(f,2.85,-9.9); planter(f,at(-5.55,-7.4,0,90),1.3,2); planter(f,at(5.55,-9.7,0,90),1.2,3,"wood_red"); sign(f,at(5.72,-2.9,.1,-90),"wood_blue",2.75); sign(f,at(-5.75,-6.4,.1,90),"wood_red",2.75); f.done("Market",col,T)
o=B(11)   # outside: a field gate across the road, bushes, a fingerpost
lychgate(o,at(.9,12.6,-.03)); o.box((-2.35,-2.23),(7.95,8.07),(0,2.3),"wood_bare")
for z,a in ((1.95,-14),(1.62,160)): k=B(); k.box((0,.85),(-.03,.03),(z,z+.22),"stone_light",()); put(o,k,at(-2.29,8.01,0,a))
for i,(x,y,s,m) in enumerate(((-6.8,2.3,.75,"leaves"),(-9.5,2.0,.6,"leaves"),(7.4,2.2,.8,"leaves"),(10.6,2.6,.6,"flower"),(-10.8,9.8,.8,"leaves"),(10.4,10.6,.7,"leaves"),(-3.6,11.6,.5,"flower"),(8.6,11.4,.45,"flower"))): bush(o,x,y,s,m,i)
o.done("Hedgerow",col,T); tree("Tree",col,T,(-7.8,7.2),1.0,3)
finish(col,"gate",(.35,-14.55,2.55),(.1,0,3.75),29,None)
