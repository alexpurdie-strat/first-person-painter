"""The lane out of town. blender -b --factory-startup --python blender/lane.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(()); R=random.Random(5); ss=lambda t:(lambda k:k*k*(3-2*k))(min(1,max(0,t)))
OX,OY=.9,25.6; import valley as VL # where this stretch of road lies in the gate's valley
cx=lambda y:VL.rx(y+OY)-OX; land=lambda x,y:VL.land(x+OX,y+OY); base=lambda x,y:VL.base(x+OX,y+OY); BR0,BR1=VL.B0-OY,VL.B1-OY; VL.valley(col,OX,OY)
# ---------- walls and gate ----------
w=B(7)
def drystone(y0,y1,s,off,seed):
    P=[(cx(y)+s*off,y) for y in span(y0,y1,max(1,int((y1-y0)/2.4)))]
    for i,(a,c) in enumerate(zip(P,P[1:])): wallrun(w,a,c,.92,.2,seed+i,.03,z=(land(*a)+land(*c))/2)
wl=[(-12.8,BR0-.2,-1,2.5,20),(-12.8,BR0-.2,1,2.6,30),(BR1+.2,14.4,-1,2.4,40),(BR1+.2,14.4,1,2.5,50)]; [drystone(*q) for q in wl]
VL.fieldwall(w,OX,OY); e_=V((math.cos(.322),math.sin(.322),0)); C_=V((cx(14.4),14.4,0)); q0,q1=C_-e_*1.42,C_+e_*1.42; wallrun(w,(cx(14.4)-2.75,14.25),(q0.x,q0.y),.92,.2,71,.03,z=land(q0.x,q0.y)); wallrun(w,(q1.x,q1.y),(cx(14.4)+2.75,14.6),.92,.2,72,.03,z=land(q1.x,q1.y))
for y,k in ((BR0-.1,80),(BR1+.1,90)):
    for s in (-1,1): a,c=(cx(y)+s*1.5,y),(cx(y)+s*2.65,y); wallrun(w,*((a,c) if s>0 else (c,a)),.95,.2,k+s,z=base(cx(y),y)+.1)
print("LANE bridge",BR0,BR1,"cx",{y:round(cx(y),2) for y in (-8,-3,BR0-.1,BR1+.1,12,14.4)},"wall y",[round(base(cx(y),y),2) for y in (-8,-3,BR0,BR1,14)])
w.done("Walls",col,T); o=B(11); lychgate(o,at(0,-13,-.03,180)); 
EA=.322; EX,EY=cx(14.4),14.4; lychgate(o,at(EX,EY,base(EX,EY)+.005,math.degrees(EA))); print('LANE end',round(EX,3),round(base(EX,EY)+.005,3))
X,Y=4.25,1.6; z=land(X,Y); o.box((X-.06,X+.06),(Y-.06,Y+.06),(z-.2,z+2.2),"wood_bare")
for zz,a in ((1.85,-172),(1.55,-60)): k=B(); k.box((0,.85),(-.03,.03),(z+zz,z+zz+.20),"stone_light",()); put(o,k,at(X,Y,0,a))
o.done("Gate",col,T)
q=B(6); bench(q,at(cx(-3)+1.75,-3.2,.02,-94),"wood_teal"); crate(q,(cx(-8)-1.7,-8.4,.02),.6,14,"wood_blue"); q.done("Crates",col,T)
# ---------- cottage, trees, meadow things ----------
W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl)
house("Cottage",col,T,(-9.6,2.6,land(-9.6,2.6)-.1),62,7.0,4.8,2.8,0,2.6,"plaster_cream","roof_slate","wood_teal",(.5,.5),5,False,[W("f",-2.2,1.0,1.,1.1,1,1),W("f",2.2,1.0,1.,1.1,1,1),W("r",0,1.1),W("l",0,1.1)],0,(.4,.6))
P=lambda n,x,y,s,k:poplar(n,col,(x,y,land(x,y)),s,k)
for i,(x,y,s) in enumerate(((-5.2,-6.5,.95),(-5.6,-10.6,1.05),(6.6,-9.4,1.05),(8.2,9.6,1.1),(4.4,13.2,1.0),(7.6,16.8,1.05),(-9.6,16.5,1.1),(-14.0,27,1.2),(-8.2,36,1.2),(9.0,41,1.3))): P(f"Poplar_{i}",x,y,s,i+1)
for n,x,y,s,k in (("Tree",6.8,1.4,.98,3),("Tree_b",-8.4,12.4,.92,5),("Tree_c",-14.5,11.5,1.2,7),("Tree_d",15,14,1.2,4)): t=tree(n,col,T,(x,y),s,k); t.location.z=land(x,y)
f=B(8); f.lathe([(1.1,land(9.8,-3.5),"straw"),(1.25,land(9.8,-3.5)+.7,"straw"),(.95,land(9.8,-3.5)+1.7,"straw"),(.3,land(9.8,-3.5)+2.5,"straw"),(0,land(9.8,-3.5)+2.6,"straw")],16,(9.8,-3.5),True); barrel(f,-6.6,1.7,land(-6.6,1.7)); cart(f,at(-7.2,-2.6,land(-7.2,-2.6),30))
for x,y,s,m,k in ((-3.6,-1.4,.55,"leaves",1),(-3.9,.5,.5,"flower",2),(6.0,-5.2,.6,"leaves",3),(6.3,3.0,.55,"flower",4),(-6.6,10.8,.6,"leaves",5),(3.6,12.2,.55,"leaves",6),(2.2,17.5,.5,"flower",7),(-5.0,-3.6,.6,"leaves",8)): bush(f,x,y,s,m,k,land(x,y))
for i in range(26): # stones along the brook
    x=R.uniform(-9,10); yb=VL.brook(x+OX)-OY; y=yb+R.choice((-1,1))*R.uniform(.75,1.25); 
    if abs(x-cx(y))>1.9: f.blob((x,y,land(x,y)+.04),R.uniform(.12,.30),"stone_light",1,i,(1.2,1,.6),.3)
f.done("Hedgerow",col,T)
finish(col,"lane",(0,-16.3,1.45),(0,0,1.45),27,None)
