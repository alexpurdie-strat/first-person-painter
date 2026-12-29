"""The valley outside the town gate. The gate and the lane both build it from here, so they always show the same country.
Everything is laid out in the gate's coordinates; valley(col,ox,oy) moves it so that (ox,oy) becomes the origin."""
from places import *
ss=lambda t:(lambda k:k*k*(3-2*k))(min(1,max(0,t)))
ROAD=[(0,1.4),(.1,6),(.9,12),(3.2,20),(3.4,28),(-1.5,36),(-4.5,44),(-1.0,52),(5,60),(6,72)]; B0,B1=29.5,34.9 # the bridge starts and ends here
def _smooth(pts,step=1.6):
    P=[]
    for a,c in zip(pts,pts[1:]): n=max(2,int(math.dist(a,c)/step)); P+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(n)]
    P.append(pts[-1])
    for _ in range(6): P=[P[0]]+[tuple((P[i-1][k]+2*P[i][k]+P[i+1][k])/4 for k in (0,1)) for i in range(1,len(P)-1)]+[P[-1]]
    return P
_P=_smooth(ROAD)
def rx(y):
    for (x0,y0),(x1,y1) in zip(_P,_P[1:]):
        if y0<=y<=y1: return x0+(x1-x0)*(y-y0)/max(1e-6,y1-y0)
    return _P[0][0] if y<_P[0][1] else _P[-1][0]
def base(x,y): # without the brook
    far=ss((math.hypot(x,y+2)-17)/16); return far*(1.1*noise.noise(V((x*.04,y*.04,1))))-4.2*ss((y-13)/42)+max(0,abs(x)-26)*.09*ss((y-4)/12)+.42*ss((abs(x-rx(y))-1.8)/2.2)*ss((y-13.6)/3)*(1-ss((y-41)/4))-.03
def brook(x): return 32.2-.18*(x-.9)
def land(x,y): return base(x,y)-1.0*math.exp(-((y-brook(x))/1.25)**2)*(1-ss((abs(x)-46)/16))
def deck(y): t=min(1,max(0,(y-B0)/(B1-B0))); return base(rx(B0),B0)*(1-t)+base(rx(B1),B1)*t+.10+.42*math.sin(math.pi*t)
def valley(col,ox=0,oy=0):
    was=set(col.objects)
    g=B(); sheet(g,[-95,-70,-52,-38,-28,-21,-16,-12,-9,-6.5,-4.5,-3,-1.5,0,1.5,3,4.5,6.5,9,12,16,21,28,38,52,70,95],[-42,-30,-22,-16,-10,-5,0,4,8,12,14,16.5,19,21.5,24,26.5,28.6,29.8,30.7,31.4,32.1,32.8,33.6,34.6,36,38.5,42,46,50,55,61,68,80],land,"grass"); g.done("Meadow",col,T)
    p=B(2); up=[(rx(y),y) for y in [1.4+1.5*i for i in range(19)] if y<B0-.3]+[(rx(B0+.3),B0+.3)]; ribbon(p,up,1.45,lambda x,y:base(rx(y),y),"cobble",.05,.12,4,1.5,.03)
    ys=span(B0,B1,12); [p.face([(rx(a)+u0,a,deck(a)),(rx(a)+u1,a,deck(a)),(rx(c)+u1,c,deck(c)),(rx(c)+u0,c,deck(c))],"cobble",Z,smooth=True) for a,c in zip(ys,ys[1:]) for u0,u1 in ((-1.35,0),(0,1.35))]
    ribbon(p,[(rx(y),y) for y in [B1-.1+1.5*i for i in range(25)]],1.4,lambda x,y:base(rx(y),y),"cobble",.05,.14,6,1.5,.03); p.done("Road",col,T)
    r=B(3); ribbon(r,[(-90,40),(-50,46),(-22,42),(-6,47),(10,46),(30,51),(60,47),(92,52)],3.6,land,"water",.10,.7,7,4,0); r.done("River",col,T)
    r=B(3); ribbon(r,[(x,brook(x)) for x in (-44,-30,-20,-12,-6,0,6,12,20,30,44)],.95,lambda x,y:base(x,brook(x))-.62,"water",0,.2,7,1.4,0); r.done("Brook",col,T)
    w=B(7)
    for s in (-1,1):
        for a,c in zip(ys,ys[1:]):
            xa,xc=rx(a)+s*1.35,rx(c)+s*1.35; o=s*.30
            for dx,h in ((0,-s),(o,s)): w.face([(xa+dx,a,deck(a)-(.1 if dx==0 else 1.5)),(xc+dx,c,deck(c)-(.1 if dx==0 else 1.5)),(xc+dx,c,deck(c)+.62),(xa+dx,a,deck(a)+.62)],"stone",(h,0,0))
            i,j=-s*.05,o+s*.05; w.face([(xa+i,a,deck(a)+.70),(xc+i,c,deck(c)+.70),(xc+j,c,deck(c)+.70),(xa+j,a,deck(a)+.70)],"stone_light",Z)
            for k,h in ((i,-s),(j,s)): w.face([(xa+k,a,deck(a)+.58),(xc+k,c,deck(c)+.58),(xc+k,c,deck(c)+.70),(xa+k,a,deck(a)+.70)],"stone_light",(h,0,0))
        for y in (B0,B1): X=rx(y)+s*1.50; z=deck(y); w.box((X-.25,X+.25),(y-.25,y+.25),(z-.9,z+1.0),"stone_light",()); w.box((X-.30,X+.30),(y-.30,y+.30),(z+1.0,z+1.10),"stone",())
    far=span(41.5,51.5,14); fd=lambda y:(lambda t:base(rx(41.5),41.5)*(1-t)+base(rx(51.5),51.5)*t+.10+.75*math.sin(math.pi*t))((y-41.5)/10) # and a long low one over the river
    for a,c in zip(far,far[1:]):
        w.face([(rx(a)-1.4,a,fd(a)),(rx(a)+1.4,a,fd(a)),(rx(c)+1.4,c,fd(c)),(rx(c)-1.4,c,fd(c))],"cobble",Z)
        for s in (-1,1):
            xa,xc=rx(a)+s*1.4,rx(c)+s*1.4; o=s*.30
            for dx,h,e in ((0,-s,.1),(o,s,.45)): w.face([(xa+dx,a,fd(a)-e),(xc+dx,c,fd(c)-e),(xc+dx,c,fd(c)+.62),(xa+dx,a,fd(a)+.62)],"stone",(h,0,0))
            w.face([(xa,a,fd(a)+.62),(xc,c,fd(c)+.62),(xc+o,c,fd(c)+.62),(xa+o,a,fd(a)+.62)],"stone_light",Z)
    for y in (41.5,44.8,48.2,51.5): X=rx(y); w.box((X-1.75,X+1.75),(y-.32,y+.32),(fd(y)-2.6,fd(y)-.12),"stone",()); [w.box((X+s*1.55-.24,X+s*1.55+.24),(y-.24,y+.24),(fd(y)-.5,fd(y)+.85),"stone_light",()) for s in (-1,1)]
    w.done("Bridge",col,T)
    d=B(4)
    for x0,x1,y0,y1,m in ((11,22,18,27,"straw"),(-25,-14,17,27,"straw"),(23,36,24,36,"hill"),(13,27,56,66,"straw"),(-28,-14,54,65,"hill")): sheet(d,span(x0,x1,5),span(y0,y1,4),lambda x,y:base(x,y)+.16,m)
    d.done("Fields",col,T); c=B(9)
    for x,y,s in ((8.2,21,.8),(8.6,29,.9),(5.6,37.5,.8),(-9.4,39,.9),(-12.5,38.2,1.),(-14.5,62,.9),(9.6,58,1.),(10,64,1.1),(-19,35,1.),(-22,37,1.2),(24,42,1.2),(27,43,1.),(-34,48,1.4),(38,55,1.4)): cypress(c,(x,y,land(x,y)),s)
    W=lambda f,u,z,w=.8,h=1.1,sh=1,fl=0:(f,u,z,w,h,sh,fl)
    house("Farm",col,T,(13.5,43.5,land(13.5,43.5)-.05),-28,6.5,5,2.9,2.3,2.6,"plaster_cream","roof_terracotta","wood_teal",(1,1),5,False,[W("f",-2,1.0),W("f",2,1.0),W("f",-2,3.4),W("f",0,3.4),W("f",2,3.4),W("l",0,1.2)],0,(.4,.3))
    m=B(10); X,Y=-9.5,57; z=land(X,Y); m.lathe([(2.3,z-.5,"plaster_cream"),(2.0,z+2.6,"plaster_cream"),(1.55,z+6.4,"wood_bare"),(1.85,z+6.3,"roof_slate"),(.9,z+7.7,"roof_slate"),(0,z+8.4,"iron")],16,(X,Y)); m.box((X-.45,X+.45),(Y-2.4,Y-1.8),(z,z+1.9),"wood_red"); H=V((X,Y-2.0,z+6.2)); tube(m,H+V((0,1.4,0)),H+V((0,-.35,0)),.16,"wood_bare",7)
    for i in range(4):
        a=math.radians(27+90*i); u=V((math.cos(a),0,math.sin(a))); v=V((-u.z,0,u.x)); O=H+V((0,-.25,0)); tube(m,O,O+u*5,.09,"wood_bare",4); [m.face([O+u*1.1+v*.08+V((0,s*.03,0)),O+u*4.9+v*.08+V((0,s*.03,0)),O+u*4.9+v*1.15+V((0,s*.03,0)),O+u*1.1+v*1.0+V((0,s*.03,0))],"cloth",(0,s,0)) for s in (-1,1)]
    m.done("Windmill",col,T)
    h1=ridge(col,"Hills_near",74,18,14,"hill",1,120,22,-3); ridge(col,"Hills_mid",104,26,25,"hill_far",2,150,22,-2); ridge(col,"Mountains",150,34,44,"mountain",3,210,20)
    for x,k,sz in ((-34,.5,1.5),(-28,.62,1.2),(-12,.55,1.5),(-8,.45,1.7),(4,.6,1.4),(12,.5,1.6),(15,.6,1.3),(32,.5,1.7)): cypress(c,h1(x,k),sz)
    c.done("Cypresses",col,T)
    for o in set(col.objects)-was: o.location.x-=ox; o.location.y-=oy
def fieldwall(w,ox=0,oy=0): # the low wall the roofed gate stands in, the same on both sides
    for s in (-1,1): wallrun(w,(s*12.2-ox,12.4-oy),(s*1.6+.9-ox,12.6-oy),.95,.26,11+s)
