"""The lantern wood: a path through old trees to the back of the town wall. blender -b --factory-startup --python blender/wood.py"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import *
col=start(()); R=random.Random(12); AY=14.2
PTS=[(0,-17),(0,-12.5),(.8,-8.5),(3.0,-4.6),(2.6,-.2),(-.8,3.6),(-2.2,7.4),(-.6,11.2),(0,13.2),(0,17)]
SIDE=[(2.9,-2.0),(5.0,-1.1),(8.0,-.6),(12,-.6)]
def near(x,y): return min(math.hypot(x-a-(c-a)*t,y-b-(d-b)*t) for (a,b),(c,d) in [*zip(PTS,PTS[1:]),*zip(SIDE,SIDE[1:])] for t in [min(1,max(0,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)))])
def land(x,y): far=min(1,max(0,(near(x,y)-1.6)/5)); return -.04+far*(.45+.55*noise.noise(V((x*.16,y*.16,3)))+max(0,math.hypot(x,y)-15)*.05)*min(1,max(0,(13.4-y)/3)+max(0,(y-16)/4))
g=B(); sheet(g,[-60,-40,-28,-21,-17,-14,-11,-9,-7,-5.4,-4,-2.6,-1.3,0,1.3,2.6,4,5.4,7,9,11,14,17,21,28,40,60],[-46,-34,-26,-21,-17.5,-15,-13,-11,-9,-7.4,-5.8,-4.2,-2.6,-1,.6,2.2,3.8,5.4,7,8.6,10.2,11.8,13.4,15,17,21,28,40],land,"grass"); g.done("Meadow",col,T)
p=B(2); ribbon(p,PTS,1.15,lambda x,y:-.03,"cobble",.05,.20,4,1.4,.025); sheet(p,span(-1.12,1.12,3),span(12.6,15.4,3),lambda x,y:.02,"cobble"); ribbon(p,SIDE,.95,lambda x,y:-.04,"cobble",.05,.14,9,1.3,.02); p.done("Path",col,T)
# ---------- the way in, tumbled walls, the old town wall ----------
o=B(11); lychgate(o,at(0,-13,-.03,180),roof="roof_terracotta"); lychgate(o,at(8.04,-.6,-.03,90)); o.done("Gate",col,T); w=B(7)
def run(P,h,seed):
    Q=[]
    for a,c in zip(P,P[1:]): n=max(1,round(math.dist(a,c)/2.2)); Q+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(n)]
    Q.append(P[-1]); [wallrun(w,a,c,h+R.uniform(-.16,.10),.2,seed+i,.05,z=(land(*a)+land(*c))/2) for i,(a,c) in enumerate(zip(Q,Q[1:]))]
run([(-7.4,14.0),(-8.6,8),(-8.0,1.5),(-6.6,-5),(-6.0,-11.6),(-1.45,-13)],.85,10); run([(1.45,-13),(6.4,-11.8),(8.4,-5),(8.04,-2.02)],.85,40); run([(8.04,.82),(7.8,2.5),(6.4,8.5),(7.0,14.0)],.85,50); w.done("Walls",col,T)
t=B(7); put(t,archway(1.1,1.9,2.05,4.45,.7,"roof_terracotta"),at(0,AY,0,0)); wallrun(t,(-24,AY),(-2.0,AY),3.5,.4,5); wallrun(t,(2.0,AY),(24,AY),3.5,.4,6); t.done("Town_wall",col,T)
i_=B(4) # ivy
for k in range(60): s=R.choice((-1,1)); x=s*(2.15+abs(R.gauss(0,1.5))); z=3.45-abs(R.gauss(0,1.25)); z=max(.2,z); i_.blob((x,AY-.36-.26*(abs(x)<2.2),z),R.uniform(.20,.42),"leaves",2,k,(1.3,.5,1.0),.3)
for k in range(12): a=math.pi*(.05+.42*k/12); i_.blob((1.95*math.cos(a),AY-.74,1.9+1.95*math.sin(a)),R.uniform(.18,.30),"leaves",2,60+k,(1.2,.5,1),.3)
i_.done("Ivy",col,T)
# ---------- trees ----------
near_=((-3.1,-8.4,1.25,3),(4.0,-8.6,1.15,5),(6.2,3.9,1.2,7),(-1.2,-3.0,1.2,4),(-5.6,-2.2,1.1,9),(2.2,4.3,1.25,6),(-5.4,5.2,1.3,8),(2.7,9.6,1.15,11),(-5.0,11.0,1.05,12))
for i,(x,y,s,k) in enumerate(near_): q=tree(f"Oak_{i}",col,T,(x,y),s,k); q.location.z=land(x,y)
def far(c,x,y,s,k): z=land(x,y); c.lathe([(.34*s,z-.3,"wood_bare"),(.17*s,z+4.2*s,"wood_bare")],6,(x,y),True); [c.blob((x+a*s,y+b*s,z+h*s),r*s,"leaves",1,k*5+n,(1.1,1.1,.85),.45) for n,(a,b,h,r) in enumerate(((0,0,4.6,1.5),(1.1,.3,3.8,1.05),(-1.0,-.4,3.9,1.1),(.2,-1.0,3.5,.95),(-.2,.9,3.4,1.0)))]
n=0
for k in range(400):
    a=R.uniform(0,math.tau); r=R.uniform(10.5,25); x,y=r*math.cos(a),r*math.sin(a)
    if n>=44: break
    if (abs(x)<9.8 and -14.5<y<17.5) or (abs(x)<4 and y<0) or (x>0 and abs(y+.6)<3) or y>AY-1.5 and y<AY+2 or any(math.hypot(x-q[0],y-q[1])<3.3 for q in far.__dict__.setdefault("at",[])): continue
    far.at.append((x,y)); c=B(9); far(c,x,y,R.uniform(1.0,1.5),k) if k%4 else cypress(c,(x,y,land(x,y)),R.uniform(1.1,1.6)); c.done(f"Far_{n}",col,T); n+=1 # each its own, so a neighbour borrows whole trees
# ---------- things on the forest floor ----------
f=B(8)
for x,y,s,m,k in ((-2.4,-10.6,.5,"leaves",1),(2.2,-10.4,.42,"flower",2),(-4.8,-7.2,.6,"leaves",3),(6.2,-6.4,.6,"leaves",4),(6.7,1.6,.5,"flower",5),(-3.6,.2,.45,"leaves",6),(-6.6,8.2,.6,"leaves",7),(1.6,7.0,.42,"flower",8),(4.6,11.8,.6,"leaves",9),(-3.0,12.6,.5,"flower",10),(-6.6,-9.6,.6,"leaves",11),(4.4,6.9,.5,"leaves",12)): bush(f,x,y,s,m,k,land(x,y))
def cap(x,y,s,m): z=land(x,y); f.lathe([(.05*s,z-.05,"cloth"),(.035*s,z+.15*s,"cloth"),(.15*s,z+.13*s,m),(.13*s,z+.20*s,m),(.07*s,z+.26*s,m),(0,z+.27*s,m)],9,(x,y),True)
for x,y in ((-2.2,-7.6),(3.1,-8.2),(-.4,-2.2),(1.4,3.9),(-4.6,4.5),(3.4,9.0),(-4.1,10.4)): [cap(x+R.uniform(-.4,.4),y+R.uniform(-.4,.4),R.uniform(.7,1.5),R.choice(("cloth_red","cloth_red","straw"))) for _ in range(5)]
f.done("Undergrowth",col,T)
s=B(3) # a ring of old stones in the clearing
for k in range(6): a=k*math.tau/6+.4; x,y=-3.6+1.75*math.cos(a),-5.2+1.75*math.sin(a); h=R.uniform(.55,1.25); s.blob((x,y,land(x,y)+h*.42),h*.62,"stone_light",2,k,(.60,.44,1.),.16)
for k in range(16): x,y=R.uniform(-6,6),R.uniform(-11,12); near(x,y)>1.5 and s.blob((x,y,land(x,y)+.03),R.uniform(.12,.3),"stone_light",1,k+20,(1.2,1,.6),.3)
s.done("Stones",col,T)
q=B(6); L=at(4.9,-3.6,land(4.9,-3.6),62); k=B(); k.done if False else None; k=B(4)
N=14; pr=[(-1.25,.27),(-.6,.29),(.2,.28),(1.2,.25)] # a fallen trunk, flattened on top
for (x0,r0),(x1,r1) in zip(pr,pr[1:]):
    for i in range(N):
        a,b=i*math.tau/N,(i+1)*math.tau/N; P=lambda x,r,t:(x,r*math.cos(t),.24+min(.24,r*math.sin(t))); k.face([P(x0,r0,a),P(x1,r1,a),P(x1,r1,b),P(x0,r0,b)],"wood_bare",(0,math.cos((a+b)/2),math.sin((a+b)/2)))
for (x,r),d in ((pr[0],-1),(pr[-1],1)): k.face([(x,r*math.cos(i*math.tau/N),.24+min(.24,r*math.sin(i*math.tau/N))) for i in range(N)],"straw",(d,0,0))
put(q,k,L); crate(q,(-1.9,10.0,land(-1.9,10.0)),.6,14,"wood_blue") if False else None; bench(q,at(-3.7,8.4,land(-3.7,8.4),75),"wood_teal"); q.done("Crates",col,T)
l=B(13) # lantern posts
for x,y in ((1.7,-9.9),(1.2,-4.4),(4.6,.5),(-2.6,2.6),(-.6,7.9),(-1.8,12.0)): z=land(x,y); tube(l,(x,y,z-.2),(x,y,z+2.25),.055,"wood_bare",6); tube(l,(x,y,z+2.1),(x+.42,y,z+2.2),.035,"wood_bare",5)
l.done("Posts",col,T)
h1=ridge(col,"Hills_near",44,16,13,"hill",1); ridge(col,"Hills_mid",66,22,20,"hill_far",2); ridge(col,"Mountains",105,30,34,"mountain",3,150,18)
print("LOG z",round(land(4.9,-3.6),2),"posts",[(x,y,round(land(x,y),2)) for x,y in ((1.7,-9.9),(1.2,-4.4),(4.4,-.6),(-2.6,2.6),(-.6,7.9),(-1.8,12.0))])
finish(col,"wood",(0,-16.3,1.45),(0,0,1.45),27,None)
