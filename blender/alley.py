"""A narrow alley with washing lines. blender -b --factory-startup --python blender/alley.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(); W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl)
STEPS=[(3.0,.14),(3.55,.28),(4.1,.42),(8.6,.56),(9.15,.70)]; up=lambda y:max([0]+[h for s,h in STEPS if y>=s-1e-6])
# ---------- ground ----------
g=B(); land=lambda x,y:.45*min(1,max(0,(y-12)/3))+max(0,math.hypot(x,y)-16)*.02+.8*noise.noise(V((x*.05,y*.05,2)))*min(1,max(0,(math.hypot(x,y)-20)/16))-.12
sheet(g,[-70,-46,-30,-20,-12,-6,0,6,12,20,30,46,70],[-40,-28,-19,-12,-6,0,6,12,15,19,25,34,46],land,"grass"); g.done("Meadow",col,T)
p=B(2); worn=lambda x,y:.022*noise.noise(V((x*.8,y*.8,3)))
sheet(p,span(-6.6,6.6,11),span(-16.4,-2.6,12),lambda x,y:.02+worn(x,y)*min(1,max(0,(y+13.7)/2)),"cobble"); ys=[-2.6]+[s for s,_ in STEPS]+[15.6]; z=0
for i,(a,c) in enumerate(zip(ys,ys[1:])):
    h=up(a); sheet(p,span(-2.6,2.6,4),span(a,c,max(1,round((c-a)/1.2))),lambda x,y:h+.01+(worn(x,y)*min(1,max(0,(13-y)/1.5)) if a<y<c else 0),"cobble")
p.done("Path",col,T); s=B(4)
for y,h in STEPS: s.box((-2.4,2.4),(y-.03,y+.30),(h-.2,h+.018),"stone_light",("bot","back"))
s.done("Steps",col,T)
# ---------- houses along the alley (left side faces +x, right side faces -x) ----------
kw=dict(porch=False)
house("House_L1",col,T,(-3.88,-.35),90,5.2,4.4,2.9,4.3,2.3,"plaster_sand","roof_terracotta","wood_blue",(.6,-1.4),12,False,[W("l",.95,1.15,.85,1.2),W("l",.95,3.55,fl=1),W("l",.95,5.6,.75,1.0),W("f",-1.3,1.15),W("f",-1.3,3.5,fl=1),W("f",1.2,3.5),W("f",-1.2,5.6,.75,1.),W("f",1.2,5.6,.75,1.)],1.2,(-.5,.4),"plaster_cream",**kw)
house("House_L2",col,T,(-3.84,5.0,.42),90,5.0,4.3,2.8,2.3,2.4,"plaster_blush","roof_slate","wood_green",(1.0,.8),3,True,[W("f",1.35,1.1),W("f",-1.2,3.35,fl=1),W("f",1.2,3.35),W("f",0,5.35,.6,.8,0),W("l",.9,3.5)],-1.0,(.5,.3),**kw)
house("House_L3",col,T,(-3.9,10.05,.70),90,4.8,4.4,2.8,4.0,2.2,"plaster_sage","roof_terracotta","wood_red",(-.8,.6),6,False,[W("f",-1.2,1.1),W("f",-1.2,3.4),W("f",1.1,3.4,fl=1),W("f",0,5.4,.75,1.)],1.0,(.4,.4),**kw)
house("House_R1",col,T,(3.9,-.55),-90,4.9,4.4,3.0,2.5,2.5,"plaster_blush","roof_slate","wood_teal",(-.7,1.2),7,True,[W("r",-1.05,3.65,fl=1),W("f",-1.3,1.15),W("f",1.2,3.65,fl=1),W("f",-1.2,3.65),W("f",0,5.75,.6,.8,0)],1.1,(-.5,.35),"plaster_sand",**kw)
house("House_R2",col,T,(3.86,4.45,.42),-90,5.0,4.3,2.8,4.4,2.2,"plaster_ochre","roof_terracotta","wood_blue",(.9,-.6),2,False,[W("f",1.3,1.1),W("f",-1.2,3.4,fl=1),W("f",1.2,3.4),W("f",-1.2,5.5,.75,1.),W("f",1.2,5.5,.75,1.,1,1),W("r",-.9,3.5)],-1.0,(-.4,.3),**kw)
house("House_R3",col,T,(3.95,9.5,.70),-90,4.9,4.4,2.8,2.2,2.6,"plaster_cream","roof_slate","wood_green",(.6,.9),9,True,[W("f",-1.3,1.1),W("f",1.1,3.3,fl=1),W("f",-1.2,3.3),W("f",0,5.2,.6,.8,0)],1.0,(.5,.3),**kw)
# ---------- houses round the little court ----------
house("House_C1",col,T,(-6.75,-6.0),90,5.4,4.6,2.9,2.4,2.5,"plaster_ochre","roof_slate","wood_teal",(1.2,.5),4,True,[W("f",1.5,1.1),W("f",-1.3,3.5,fl=1),W("f",1.3,3.5),W("f",0,5.6,.6,.8,0)],-.2,(-.5,.3))
house("House_C2",col,T,(-7.235,-12.1),90,6.1,6.0,3.0,2.2,2.5,"plaster_cream","roof_terracotta","wood_red",(-1,.4),8,False,[W("f",-2.0,1.1,.8,1.15),W("f",1.9,1.1,.8,1.15),W("f",-1.5,3.6),W("f",1.5,3.6,fl=1)],None,(.4,.3))
house("House_C3",col,T,(6.8,-5.9),-90,5.2,4.6,2.8,4.2,2.2,"plaster_sage","roof_terracotta","wood_red",(-.8,-.6),10,False,[W("f",1.4,1.05,.95,1.2),W("f",-1.3,3.4,fl=1),W("f",1.3,3.4,fl=1),W("f",-1.3,5.4,.75,1.),W("f",1.3,5.4,.75,1.)],-1.1,(.5,.3))
house("House_C4",col,T,(6.85,-11.7),-90,5.8,4.6,3.0,2.3,2.6,"plaster_sand","roof_slate","wood_blue",(1.1,.5),5,True,[W("f",1.6,1.1),W("f",-1.4,3.6,fl=1),W("f",1.4,3.6),W("f",0,5.7,.6,.8,0)],-1.0,(-.5,.3))
# ---------- walls ----------
dw=B(12); opening(dw,at(-4.15,-12.2,0,90),1.1,2.05,.98,2.62,.3,"plaster_cream","stone_light","roof_terracotta",.55); dw.box((-3.86,-3.35),(-13.0,-11.4),(-.2,.02),"stone_light"); dw.box((-4.6,-3.86),(-12.76,-11.64),(-.2,0),"stone_light"); dw.done("Doorway",col,T)
w=B(7); wallrun(w,(-7.4,14.2),(-2.0,14.2),2.9,.4,3,z=.6); wallrun(w,(2.0,14.2),(7.4,14.2),2.9,.4,4,z=.6); wallrun(w,(2.2,11.7),(2.2,13.6),2.1,.22,31,z=.5); wallrun(w,(-2.2,12.2),(-2.2,13.6),2.1,.22,32,z=.5); put(w,archway(1.1,1.9,2.05,4.2,.7,"roof_slate"),at(0,14.2,.69,0)); way_back(w,col,0,-15.0); wallrun(w,(-7.4,-15.0),(-2.0,-15.0),3.5,.4,5); wallrun(w,(2.0,-15.0),(7.4,-15.0),3.5,.4,6); w.done("Wall",col,T)
tree("Tree",col,T,(-4.2,17.6),1.0,3); tree("Tree_far",col,T,(4.6,22.5),1.15,5)
# ---------- behind the painter's house: a little garden, and the next street's houses
y_=B(14); wallrun(y_,(-13.2,-18.5),(-13.2,-1.5),1.15,.22,51); bush(y_,-11.9,-9.6,.7,"leaves",3,-.1); bush(y_,-12.2,-14.4,.6,"flower",4,-.1); barrel(y_,-11.2,-15.2,-.1); y_.done("Yard",col,T); tree("Tree_yard",col,T,(-15.4,-8.3),.8,8)
house("House_B1",col,T,(-19.6,-10.6),88,5.6,4.6,2.9,2.4,2.4,"plaster_sand","roof_terracotta","wood_blue",(.6,.4),4,True,[W("f",-1.4,1.1),W("f",1.4,1.1),W("f",-1.3,3.5,fl=1),W("f",1.3,3.5,fl=1),W("f",0,5.6,.6,.8,0)],None,(-.5,.3))
house("House_B2",col,T,(-20.0,-16.8),93,5.8,4.6,2.8,2.3,2.3,"plaster_sage","roof_slate","wood_red",(-.6,.5),6,False,[W("f",-1.6,1.1),W("f",1.6,1.1),W("f",-1.5,3.4,fl=1),W("f",1.5,3.4)],0,(.4,.3))
house("House_B3",col,T,(-19.8,-4.2),92,5.8,4.6,2.9,3.6,2.3,"plaster_blush","roof_slate","wood_teal",(.8,-.5),7,False,[W("f",1.6,1.1),W("f",-1.4,3.6,fl=1),W("f",1.4,3.6),W("f",1.4,5.6,.75,1.)],-1.0,(.5,.3))
# ---------- things people left out ----------
q=B(6); crate(q,(3.35,-4.2,0),.85,8,"wood_green"); crate(q,(2.55,-3.9,0),.62,-14,"wood_blue"); crate(q,(3.4,-4.15,.85),.55,32,"wood_blue"); crate(q,(-1.15,7.7,.42),.6,12,"wood_green")
bench(q,at(-3.75,-9.6,0,90),"wood_blue"); q.done("Crates",col,T)
f=B(8); barrel(f,-2.35,-3.75); barrel(f,-3.05,-3.6,0,.9,False); woodpile(f,at(1.28,3.0-.95,0,90),6,4,.42); woodpile(f,at(-1.3,11.6,.70,90),6,5,.42)
planter(f,at(-1.34,-1.55,0,90),1.1,2); planter(f,at(1.36,6.6,.42,90),1.0,3,"wood_red"); planter(f,at(4.05,-8.6,0,90),1.2,5,"wood_teal"); bucket(f,-2.0,-4.25); bucket(f,1.1,1.0,0,.9); sack(f,3.9,-3.35,0,.27,2); sack(f,-1.2,6.95,.42,.25,4)
ladder(f,(1.05,9.9,.70),(1.5,10.6,3.5)); awning(f,at(2.95,-3.02,0,0),2.3,1.0,2.75); awning(f,at(4.36,-7.3,0,-90),1.7,.85,2.75)
for x in (2.35,2.95): produce(f,at(x-.45,-3.35,.0,5),int(x*3))
sign(f,at(-1.62,-2.5,0,90),"wood_red",2.75); sign(f,at(1.62,2.4,.42,-90),"wood_teal",2.75); sign(f,at(-1.62,7.75,.42,90),"wood_blue",2.7)
pipe(f,-1.55,2.42,0,6.8,(1,0)); pipe(f,1.58,1.98,0,5.0,(-1,0)); pipe(f,1.5,7.0,.42,6.9,(-1,0)); pipe(f,-1.72,-3.08,0,6.6,(0,-1)); pipe(f,-4.38,-8.85,0,4.8,(1,0)); pipe(f,4.4,-8.7,0,5.0,(-1,0)); f.done("Clutter",col,T)
h1=ridge(col,"Hills_near",42,16,12,"hill",1); ridge(col,"Hills_mid",66,22,20,"hill_far",2); ridge(col,"Mountains",105,30,34,"mountain",3,150,18); c=B(9)
for x,k,sz in ((-9,.5,1.2),(-3,.45,1.3),(1.6,.4,1.1),(5,.55,1.4),(12,.6,1.2)): cypress(c,h1(x,k),sz)
c.done("Cypresses",col,T)
finish(col,"alley",(.12,-13.75,2.75),(.0,3,3.55),27,None)
