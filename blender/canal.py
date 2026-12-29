"""A quay along a canal. blender -b --factory-startup --python blender/canal.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(()); W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl); WL=-.72; Q=1.7; FAR=7.6 # water level; the quay's edge; the far bank
# ---------- ground ----------
def land(x,y): return (-2.2 if Q-.3<x<FAR+.3 and y<40 else -.12)+max(0,math.hypot(x,y)-26)*.03
g=B(); xs=[-70,-46,-30,-20,-12,-6,-3,0,Q-.31,Q-.29,3,5,FAR+.29,FAR+.31,12,18,26,40,70]; sheet(g,xs,[-40,-28,-20,-16,-12,-8,-4,0,4,8,12,16,22,30,39.9,40.1,56],land,"grass"); g.done("Meadow",col,T)
p=B(2); worn=lambda x,y:.02*noise.noise(V((x*.8,y*.8,3))); sheet(p,span(-5.2,Q-.05,7),span(-16.6,21,26),lambda x,y:.02+worn(x,y)*min(1,max(0,(y+13.7)/2))*min(1,max(0,(17.6-y)/2)),"cobble"); sheet(p,span(FAR+.05,12.2,5),span(-16,22,26),lambda x,y:worn(x,y)+.01,"cobble")
hump=lambda x:1.05*math.sin(math.pi*min(1,max(0,(x-Q+1.3)/(FAR-Q+2.6))))**1.0; BY=6.6
sheet(p,span(Q-1.3,FAR+1.3,18),span(BY-1.34,BY+1.34,3),lambda x,y:hump(x)+.03,"cobble"); sheet(p,span(11.9,14.6,4),span(8.2,10.6,3),lambda x,y:.02,"cobble"); p.done("Path",col,T)
r=B(3); sheet(r,span(Q-.2,FAR+.2,8),span(-22,40,30),lambda x,y:WL,"water"); r.done("Canal",col,T)
# ---------- quay walls, bridge ----------
w=B(7)
for x,s in ((Q,1),(FAR,-1)):
    for i in range(31): y0,y1=-22+i*2,-20+i*2; w.face([(x,y0,-2),(x,y1,-2),(x,y1,-.02),(x,y0,-.02)],"stone",(s,0,0))
    for i in range(48): y=-22+i*.92+.0; w.box(tuple(sorted((x+s*.09,x-s*.34))),(y+.01,y+.91),(-.16,.055),"stone_light",())
N=16; X=[Q-1.3+(FAR-Q+2.6)*i/N for i in range(N+1)]; ax=lambda t:((Q+FAR)/2-(FAR-Q)/2*.86*math.cos(t),WL-.35+1.36*math.sin(t)) # the arch stays under the deck, or it would bar the way over
for s in (-1,1):
    y=BY+s*1.32; yo=BY+s*1.54
    for a,c in zip(X,X[1:]):
        za,zc=hump(a),hump(c)
        for Y,h in ((yo,s),(y,-s)): w.face([(a,Y,za-.05),(c,Y,zc-.05),(c,Y,zc+.80),(a,Y,za+.80)],"stone",(0,h,0))
        w.face([(a,y-s*.05,za+.80),(c,y-s*.05,zc+.80),(c,yo+s*.05,zc+.80),(a,yo+s*.05,za+.80)],"stone_light",Z); 
        for Y,h in ((yo+s*.05,s),(y-s*.05,-s)): w.face([(a,Y,za+.70),(c,Y,zc+.70),(c,Y,zc+.80),(a,Y,za+.80)],"stone_light",(0,h,0))
    for e,o in ((X[0],-1),(X[-1],1)): w.box(tuple(sorted((e,e+o*.42))),tuple(sorted((y-s*.10,yo+s*.10))),(-.2,1.02),"stone_light",())
    M=14
    for i in range(M):
        t0,t1=math.pi*i/M,math.pi*(i+1)/M; (x0,z0),(x1,z1)=ax(t0),ax(t1); w.face([(x0,yo,z0),(x1,yo,z1),(x1,yo,hump(x1)-.05),(x0,yo,hump(x0)-.05)],"stone",(0,s,0))
        c=V(((Q+FAR)/2,0,WL-.35)); o=lambda x,z:(V((x,0,z))-c)*1.11+c; A,E=o(x0,z0),o(x1,z1); f=.06*(x1-x0); w.face([(x0+f,yo+s*.05,z0),(x1-f,yo+s*.05,z1),(E.x-f,yo+s*.05,E.z),(A.x+f,yo+s*.05,A.z)],"stone_light",(0,s,0))
    for x0,x1 in ((Q-.02,ax(0)[0]),(ax(math.pi)[0],FAR+.02)): w.face([(x0,yo,-2),(x1,yo,-2),(x1,yo,.3),(x0,yo,.3)],"stone",(0,s,0))
for i in range(14): (x0,z0),(x1,z1)=ax(math.pi*i/14),ax(math.pi*(i+1)/14); w.face([(x0,BY-1.54,z0),(x1,BY-1.54,z1),(x1,BY+1.54,z1),(x0,BY+1.54,z0)],"stone",(0,0,-1))
wallrun(w,(-6.1,-15),(-6.1,20.1),2.1,.22,41); wallrun(w,(13.1,-15),(13.1,7.4),2.1,.22,42); wallrun(w,(13.1,11.4),(13.1,20.1),2.1,.22,43); put(w,archway(1.1,1.9,2.05,4.45,.7,"roof_terracotta"),at(13.1,9.4,0,-90)); way_back(w,col,0,-15.0); wallrun(w,(-7.2,-15.0),(-2.0,-15.0),3.3,.4,5); wallrun(w,(2.0,-15.0),(2.35,-15.0),3.3,.4,6); wallrun(w,(-6.2,19.6),(-3.9,19.6),3.1,.4,8); wallrun(w,(.1,19.6),(Q-.05,19.6),3.1,.4,18); put(w,archway(1.1,1.9,2.05,4.45,.7,"roof_slate"),at(-1.9,19.6,0,0)); wallrun(w,(FAR,20.1),(12.4,20.1),1.3,.3,9); wallrun(w,(FAR,-15.0),(12.4,-15.0),2.2,.3,10)
w.box((Q-.1,FAR+.1),(-15.3,-14.7),(-2.2,2.2),"stone",()); w.box((Q-.1,FAR+.1),(-15.42,-14.58),(2.2,2.36),"stone_light",()); basin(w,-3.85,-1.25,-5.1,-3.1); w.done("Quay",col,T)
i=B(3)
for y0,y1 in ((-14.6,-1.0),(-.95+.0,BY-1.62),(BY+1.62,19.8)): rail(i,(Q-.22,y0),(Q-.22,y1),step=.42)
for y0,y1 in ((-14.6,BY-1.62),(BY+1.62,19.8)): rail(i,(FAR+.22,y0),(FAR+.22,y1),step=.42)
i.done("Railings",col,T)
# ---------- houses ----------
house("House_L1",col,T,(-7.45,-9.6),90,6.4,4.6,3.0,2.7,2.3,"plaster_cream","roof_slate","wood_green",(1,.5),4,False,[W("f",-2.0,1.0),W("f",1.9,1.0),W("f",-1.9,3.7,fl=1),W("f",0,3.7),W("f",1.9,3.7,fl=1)],-.1,(.4,.3))
house("House_L2",col,T,(-7.5,-2.6),90,5.8,4.6,2.9,4.2,2.4,"plaster_ochre","roof_terracotta","wood_blue",(.6,-.6),6,True,[W("f",-1.6,1.0),W("f",-1.6,3.6),W("f",0,3.6,fl=1),W("f",1.6,3.6),W("f",-1.1,5.7,.75,1.),W("f",1.1,5.7,.75,1.)],1.2,(-.5,.3),"plaster_sand")
house("House_L3",col,T,(-7.5,3.7),90,5.6,4.6,3.0,2.4,2.5,"plaster_blush","roof_slate","wood_teal",(-.6,.5),8,True,[W("f",1.5,1.0),W("f",-1.5,3.6,fl=1),W("f",1.5,3.6),W("f",0,5.7,.6,.8,0)],-.9,(.5,.3))
house("House_L4",col,T,(-7.5,10.0),90,5.9,4.6,2.8,4.0,2.2,"plaster_sage","roof_terracotta","wood_red",(.5,.4),2,False,[W("f",-1.7,1.0),W("f",-1.6,3.4,fl=1),W("f",1.6,3.4),W("f",-1.6,5.4,.75,1.),W("f",1.6,5.4,.75,1.)],1.0,(-.4,.3))
house("House_L5",col,T,(-7.4,16.4),90,5.8,4.6,2.9,2.4,2.3,"plaster_sand","roof_slate","wood_blue",(.5,.4),5,True,[W("f",1.5,1.0),W("f",-1.4,3.5,fl=1),W("f",1.4,3.5)],-1.0,(-.4,.3))
for k,(y,ww,h1,h2,wl,rf,pt,sd,gb) in ((k,h_) for k,h_ in enumerate(((-9.4,6.0,2.9,2.6,"plaster_blush","roof_terracotta","wood_teal",10,False),(-3.0,5.8,3.0,4.2,"plaster_sand","roof_slate","wood_red",3,True),(3.0,5.4,2.8,2.5,"plaster_cream","roof_terracotta","wood_blue",7,False),None,(16.0,6.0,2.9,2.5,"plaster_sage","roof_terracotta","wood_teal",12,False))) if h_):
    house(f"House_R{k+1}",col,T,(14.4,y),-90,ww,4.6,h1,h2,2.3,wl,rf,pt,(.6*(-1)**k,.5),sd,gb,[W("f",-1.7,1.0),W("f",-1.6,h1+.7,fl=k%2),W("f",0 if k%2 else 1.6,h1+.7,fl=1-k%2),*([W("f",1.6,h1+.7),W("f",0,h1+2.6,.75,1.)] if k%2 else [])],1.0,(.4,.3))
house("House_End",col,T,(4.6,45),8,9,5,3.4,3.4,2.8,"plaster_cream","roof_terracotta","wood_blue",(.5,.5),6,False,[W("f",-2.6,1.1),W("f",2.6,1.1),W("f",-2.6,4.3),W("f",0,4.3),W("f",2.6,4.3)],0,(.5,.3))
# ---------- things in use ----------
q=B(6); bench(q,at(-1.0,2.6,0,90),"wood_teal"); crate(q,(-4.55,-7.4,0),.75,6,"wood_green"); crate(q,(-4.5,-6.6,0),.6,-14,"wood_blue"); crate(q,(-4.5,-7.35,.75),.5,24,"wood_blue"); bench(q,at(-4.55,13.6,0,90),"wood_red"); q.done("Crates",col,T)
f=B(8); lamp(f,1.05,-12.7); lamp(f,1.05,1.0); lamp(f,1.05,12.4); lamp(f,FAR+.75,-6.0); lamp(f,FAR+.75,12.0); barrel(f,-4.75,-.55); barrel(f,-4.15,-.3,0,.85,False); awning(f,at(-5.17,-3.9,0,90),2.0,1.0,2.7); awning(f,at(-5.12,11.8,0,90),2.2,1.0,2.6)
planter(f,at(-4.9,1.9,0,90),1.3,2); planter(f,at(-4.95,8.7,0,90),1.2,4,"wood_teal"); bucket(f,-.7,-3.0); sack(f,-4.5,11.2,0,.28,2); sack(f,-4.3,11.7,0,.24,3); sign(f,at(-5.18,.35,0,90),"wood_red",2.8); sign(f,at(-5.15,6.3,0,90),"wood_blue",2.8); woodpile(f,at(-4.85,6.9,0,90),6,4,.42)
[produce(f,at(-4.6,-4.6+.62*k,.0,88),k+1) for k in range(3)]; barrel(f,8.6,-2.0); bush(f,9.4,4.4,.5); planter(f,at(11.7,-6.4,0,90),1.3,3); planter(f,at(11.75,5.2,0,90),1.3,1,"wood_red"); lamp(f,12.2,7.0); crate(f,(11.7,12.4,0),.7,12,"wood_blue"); barrel(f,11.9,13.3); f.done("Market",col,T)
o=B(11); boat(o,at(2.75,-4.8,WL+.05,3),"wood_teal"); boat(o,at(2.8,-.2,WL+.05,-4),"wood_red",3.4,1.1,True); boat(o,at(6.45,1.0,WL+.05,2),"wood_blue"); boat(o,at(6.5,12.5,WL+.05,-3),"wood_green",3.8); boat(o,at(2.8,13.4,WL+.05,4),"wood_red"); boat(o,at(4.7,24,WL+.05,16),"wood_blue",3.4); o.done("Boats",col,T)
tree("Tree",col,T,(-3.3,8.4),.86,3); tree("Tree_far",col,T,(10.5,17.6),1.0,5); tree("Tree_end",col,T,(-5.4,25),1.2,7)
h1=ridge(col,"Hills_near",60,16,13,"hill",1); ridge(col,"Hills_mid",86,22,22,"hill_far",2); ridge(col,"Mountains",125,30,38,"mountain",3,160,18); c=B(9)
for x,k,sz in ((-12,.5,1.4),(-2,.45,1.4),(4,.4,1.2),(9,.55,1.5),(18,.6,1.4)): cypress(c,h1(x,k),sz)
c.done("Cypresses",col,T)
finish(col,"canal",(0,-18.8,1.5),(0,0,1.5),27,None)
