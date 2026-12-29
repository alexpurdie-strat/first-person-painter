"""The mill across the river. Same valley as the gate and the lane, a little further on. blender -b --factory-startup --python blender/mill.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
import valley as VL
col=start(()); R=random.Random(9); OX,OY=-1.0,53.0; W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl)
cx=lambda y:VL.rx(y+OY)-OX; land=lambda x,y:VL.land(x+OX,y+OY); base=lambda x,y:VL.base(x+OX,y+OY); VL.valley(col,OX,OY)
def run(w,P,h,seed,th=.2):
    Q=[]
    for a,c in zip(P,P[1:]): n=max(1,round(math.dist(a,c)/2.4)); Q+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(n)]
    Q.append(P[-1]); [wallrun(w,a,c,h,th,seed+i,.05,z=(land(*a)+land(*c))/2) for i,(a,c) in enumerate(zip(Q,Q[1:]))]
# ---------- the yard: low walls, a gate at either end ----------
GA=.322; GX,GY=cx(-13),-13; EX,EY=cx(14),14; EA=-.088; o=B(11); lychgate(o,at(GX,GY,base(GX,GY)+.005,math.degrees(GA)+180)); lychgate(o,at(EX,EY,base(EX,EY)+.005,math.degrees(EA)),roof="roof_terracotta"); o.done("Gate",col,T)
w=B(7); run(w,[(cx(-1.4)-1.85,-1.4),(-7,-2.0),(-12.6,-1.7)],.98,10); run(w,[(-12.6,-1.7),(-13.0,6),(-12.2,12.6),(-4,13.6),(EX-1.42,EY)],1.12,20); run(w,[(EX+1.42,EY),(12.4,12.4),(13.0,5),(12.4,-1.2)],1.0,50); run(w,[(12.4,-1.2),(6,-1.7),(cx(-1.4)+1.85,-1.4)],.85,70)
u=V((math.cos(GA),math.sin(GA),0)); 
for s in (-1,1): a=(GX+s*1.42*u.x,GY+s*1.42*u.y); c=(GX+s*6*u.x,GY+s*6*u.y+.4); run(w,[a,c] if s>0 else [c,a],.92,90+s*5)
for s in (-1,1): a=(GX+s*1.42*u.x,GY+s*1.42*u.y); c=(cx(-11.4)+s*1.72,-11.4); run(w,[a,c] if s>0 else [c,a],.8,130+s*3) # from the gate to the bridge, so nobody strays along the bank
w.done("Walls",col,T)
# ---------- the mill, seen close: a gallery, windows, a hood over the door ----------
MX,MY=-9.5-OX,57-OY; mz=land(MX,MY); m=B(12); out=lambda r,a,z:V((MX+r*math.cos(a),MY+r*math.sin(a),mz+z)); rad=lambda z:2.3-.3*z/2.6 if z<2.6 else 2.0-.45*(z-2.6)/3.8
for a,z in ((-2.35,1.3),(-.75,1.3),(-1.57,3.3),(-.3,3.6),(-2.9,3.6),(2.4,1.4),(.6,1.4)):
    n=V((math.cos(a),math.sin(a),0)); U=V((-n.y,n.x,0)); O=out(rad(z)-.04,a,z); m.fbox(O,U,n,(-.42,.42),(-.08,1.12),(0,.09),"wood_bare",()); m.fbox(O,U,n,(-.34,.34),(0,1.04),(.05,.10),"window",()); m.fbox(O,U,n,(-.02,.02),(0,1.04),(.09,.12),"cloth",()); m.fbox(O,U,n,(-.34,.34),(.5,.54),(.09,.12),"cloth",()); m.fbox(O,U,n,(-.52,.52),(-.17,-.08),(0,.2),"stone_light",())
    for s in (-1,1): m.fbox(O,U,n,tuple(sorted((s*.45,s*.86))),(-.05,1.09),(.0,.07),"wood_teal",())
for i in range(16): # gallery
    a,c=i*math.tau/16,(i+1)*math.tau/16; f=lambda r,t,z:out(r,t,z); m.face([f(1.9,a,2.72),f(1.9,c,2.72),f(2.75,c,2.72),f(2.75,a,2.72)],"wood_bare",Z); m.face([f(1.9,a,2.6),f(1.9,c,2.6),f(2.75,c,2.6),f(2.75,a,2.6)],"wood_bare",-Z); m.face([f(2.75,a,2.6),f(2.75,c,2.6),f(2.75,c,2.72),f(2.75,a,2.72)],"wood_bare",out(1,(a+c)/2,0)-V((MX,MY,mz)))
    tube(m,f(2.68,a,2.7),f(2.68,a,3.55),.035,"wood_bare",5); tube(m,f(2.68,a,3.5),f(2.68,c,3.5),.03,"wood_bare",5); tube(m,f(2.68,a,3.1),f(2.68,c,3.1),.022,"wood_bare",4)
    if i%2==0: tube(m,f(2.12,a,1.8),f(2.66,a,2.6),.05,"wood_bare",5)
m.box((MX-.62,MX+.62),(MY-2.52,MY-2.38),(mz-.05,mz+2.05),"stone_light",()); m.box((MX-.45,MX+.45),(MY-2.60,MY-2.50),(mz,mz+1.9),"wood_red",()); [m.box((MX-.45,MX+.45),(MY-2.64,MY-2.60),(mz+q,mz+q+.09),"iron",()) for q in (.35,1.45)]; m.box((MX-.8,MX+.8),(MY-3.25,MY-2.4),(mz-.12,mz+.07),"stone_light",())
for x in (-1.35,1.42): k=B(); k.lathe([(0,-.09,"stone"),(.52,-.09,"stone"),(.52,.09,"stone_light"),(.10,.09,"iron"),(0,.09,"iron")],18); put(m,k,Matrix.Translation(V((MX+x,MY-2.60,mz+.50)))@Matrix.Rotation(math.radians(78),4,'X')) # worn-out millstones
m.done("Mill_details",col,T)
# ---------- the miller's barn ----------
bz=land(9.6,5.6)-.1; house("Barn",col,T,(9.7,5.8,bz),-90,6.2,4.8,2.9,0,2.8,"plaster_blush","roof_slate","wood_teal",(.5,.5),6,False,[W("f",-2.1,1.0,.95,1.15,1,1),W("f",2.0,1.0,.95,1.15,1,1),W("l",0,1.1),W("r",0,1.1)],-.1,(.4,.5))
# ---------- things in use ----------
q=B(6); G=lambda x,y:land(x,y)+.01; crate(q,(5.9,2.9,G(5.9,2.9)),.8,9,"wood_green"); crate(q,(6.75,3.05,G(6.7,3.0)),.62,-12,"wood_blue"); crate(q,(5.95,2.95,G(5.9,2.9)+.8),.5,30,"wood_red"); bench(q,at(-4.4,-.1,land(-4.4,-.1),0),"wood_red"); crate(q,(-10.2,.9,G(-10.2,.9)),.7,-8,"wood_blue"); q.done("Crates",col,T)
f=B(8); [sack(f,x,y,land(x,y),s,k) for k,(x,y,s) in enumerate(((-7.1,.95,.30),(-6.55,1.25,.27),(-6.75,.55,.25),(1.9,5.6,.28),(8.0,-.2,.3),(7.5,.15,.26)))]; cart(f,at(1.35,4.9,land(1.35,4.9),62),"sacks" if False else "straw"); barrel(f,-10.9,1.7,land(-10.9,1.7)); barrel(f,6.9,9.6,land(6.9,9.6)); woodpile(f,at(-11.9,7.6,land(-11.9,7.6),90),8,5,.45); bucket(f,-5.6,-.4,land(-5.6,-.4)); bucket(f,7.0,8.7,land(7,8.7),.9)
for x,y in ((-3.2,11.4),(-1.4,12.0),(.4,11.7)): # beehives on a plank stand
    z=land(x,y); f.box((x-.42,x+.42),(y-.32,y+.32),(z+.30,z+.36),"wood_bare",()); [f.box((x+a-.04,x+a+.04),(y+b-.04,y+b+.04),(z-.1,z+.30),"wood_bare",()) for a in (-.34,.34) for b in (-.24,.24)]; f.lathe([(.34,z+.36,"straw"),(.38,z+.50,"straw"),(.36,z+.64,"straw"),(.29,z+.78,"straw"),(.17,z+.90,"straw"),(0,z+.95,"straw")],14,(x,y)); f.box((x-.08,x+.08),(y-.40,y-.34),(z+.38,z+.44),"iron",())
for x,y,s in ((-10.4,10.6,1.),(-8.0,11.2,.8)): z=land(x,y); f.lathe([(1.0*s,z-.1,"straw"),(1.25*s,z+.8*s,"straw"),(.95*s,z+1.7*s,"straw"),(.3*s,z+2.5*s,"straw"),(0,z+2.6*s,"straw")],16,(x,y),True)
for x,y,s,mm,k in ((-12,3.4,.55,"leaves",1),(-5.6,9.2,.5,"flower",2),(4.0,-.7,.45,"flower",3),(11.5,.6,.6,"leaves",4),(12.0,10.8,.6,"leaves",5),(3.7,12.6,.5,"leaves",6),(-11.6,-.9,.5,"flower",7),(2.6,-.8,.4,"leaves",8)): bush(f,x,y,s,mm,k,land(x,y))
f.done("Clutter",col,T)
j=B(5); jz=VL.land(-7.4+OX,-3.8+OY)+.32 # a landing stage with a boat
for i in range(7): j.box((-8.3,-7.1),(-2.5-.36*i-.33,-2.5-.36*i),(jz-.05,jz+.02),"wood_bare",())
[tube(j,(x,y,jz-1.2),(x,y,jz+.45),.06,"wood_bare",6) for x in (-8.3,-7.1) for y in (-2.7,-4.9)]; boat(j,at(-6.3,-4.4,VL.land(-6.3+OX,-6+OY)+.12,8),"wood_red"); j.done("Jetty",col,T)
# ---------- where the wood begins ----------
for i,(x,y,s,k) in enumerate(((2.6,17.2,1.15,3),(10.4,17.0,1.2,5),(-3.2,16.6,1.05,7),(14.6,14.4,1.1,8),(-9.4,16.4,1.2,4),(-1.5,8.0,.95,6))): t=tree(f"Tree_{i}",col,T,(x,y),s,k); t.location.z=land(x,y)
c=B(9); [cypress(c,(x,y,land(x,y)),s) for x,y,s in ((5.0,20,1.3),(8.2,19.5,1.4),(0,20.5,1.3),(-6.4,20,1.4),(13,19.5,1.4),(17.5,17.5,1.3),(-13,19,1.3),(-16.6,13,1.2),(17.6,9,1.2),(-16.5,4,1.1))]; c.done("Firs",col,T)
print("MILL home",round(GX,3),round(base(GX,GY)+.005,3),"end",round(EX,3),round(base(EX,EY)+.005,3))
finish(col,"mill",(GX,-16.3,-1.6),(0,0,-1.6),27,None)
