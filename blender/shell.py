"""The walls, windows, beams and two doorways every small house has inside. back: where along the right wall the second door is."""
from places import *
def shell(col,X0,X1,Y0,Y1,H,M,back):
    p=B(2); sheet(p,span(X0-.3,X1+1.0,7),span(Y0-1.0,Y1+.3,6),lambda x,y:0.,"floor"); p.done("Floor",col,T)
    # ---------- shell: walls with real window openings ----------
    w=B(7)
    def wall(O,U,N,L,holes,m=M,t=.30): # holes: (u0,u1,z0,z1)
        O,U,N=V(O),V(U),V(N); us=sorted({0,L,*[h[i] for h in holes for i in (0,1)]}); zs=sorted({0,H,*[h[i] for h in holes for i in (2,3)]}); q=lambda u,z,n:O+U*u+Z*z-N*n
        for a,c in zip(us,us[1:]):
            for e,f in zip(zs,zs[1:]):
                if any(h[0]<=a and c<=h[1] and h[2]<=e and f<=h[3] for h in holes): continue
                for n,s in ((0,1),(t,-1)): w.face([q(a,e,n),q(c,e,n),q(c,f,n),q(a,f,n)],m,N*s)
        for u0,u1,z0,z1 in holes:
            for a,c,h in ((q(u0,z0,0),q(u0,z1,0),U),(q(u1,z0,0),q(u1,z1,0),-U),(q(u0,z0,0),q(u1,z0,0),Z),(q(u0,z1,0),q(u1,z1,0),-Z)): w.face([a,c,c-N*t,a-N*t],m,h)
            b=B(); b.fbox(O-N*.20,U,N,(u0,u0+.06),(z0,z1),(0,.06),"wood_teal",()); b.fbox(O-N*.20,U,N,(u1-.06,u1),(z0,z1),(0,.06),"wood_teal",()); b.fbox(O-N*.20,U,N,(u0,u1),(z0,z0+.07),(0,.06),"wood_teal",()); b.fbox(O-N*.20,U,N,(u0,u1),(z1-.06,z1),(0,.06),"wood_teal",())
            n=max(1,round((u1-u0)/.55)); [b.fbox(O-N*.20,U,N,(u0+(u1-u0)*k/n-.022,u0+(u1-u0)*k/n+.022),(z0,z1),(.01,.05),"wood_teal",()) for k in range(1,n)]; [b.fbox(O-N*.20,U,N,(u0,u1),(z0+(z1-z0)*k-.018,z0+(z1-z0)*k+.018),(.01,.05),"wood_teal",()) for k in (.62,)]
            b.fbox(O,U,N,(u0-.10,u1+.10),(z0-.06,z0),(-.28,.14),"wood_bare",()); put(w,b,Matrix())
    wall((X0,Y1,0),(1,0,0),(0,-1,0),X1-X0,[(1.5,3.9,.98,2.28)]); wall((X1,Y1,0),(0,-1,0),(-1,0,0),Y1-back-.96,[]); wall((X1,back-.96,0),(0,-1,0),(-1,0,0),back-.96-Y0,[]); wall((X0,Y0,0),(0,1,0),(1,0,0),Y1-Y0,[])
    WIN=((-1.9,.8),(2.0,.8)); z0,z1=1.1,2.25 # the same two windows the alley sees from outside
    for a,c,(x,ww) in ((X0,-.98,WIN[0]),(.98,X1,WIN[1])):
        u0,u1=x-ww/2,x+ww/2; f=lambda a,c,e,g:w.face([(a,Y0,e),(c,Y0,e),(c,Y0,g),(a,Y0,g)],M,(0,1,0)); f(a,u0,0,H); f(u1,c,0,H); f(u0,u1,0,z0); f(u0,u1,z1,H)
        for q,n in (((u0,z0,u0,z1),(1,0,0)),((u1,z0,u1,z1),(-1,0,0)),((u0,z0,u1,z0),Z),((u0,z1,u1,z1),-Z)): w.face([(q[0],Y0,q[1]),(q[2],Y0,q[3]),(q[2],Y0-.14,q[3]),(q[0],Y0-.14,q[1])],"wood_bare",n)
        k=B(); k.box((u0-.09,u0),(Y0,Y0+.03),(z0-.09,z1+.09),"wood_bare",()); k.box((u1,u1+.09),(Y0,Y0+.03),(z0-.09,z1+.09),"wood_bare",()); k.box((u0,u1),(Y0,Y0+.03),(z1,z1+.09),"wood_bare",()); k.box((u0-.12,u1+.12),(Y0,Y0+.12),(z0-.05,z0),"wood_bare",())
        k.box((x-.018,x+.018),(Y0-.09,Y0-.05),(z0,z1),"cloth",()); [k.box((u0,u1),(Y0-.09,Y0-.05),(z0+(z1-z0)*t-.014,z0+(z1-z0)*t+.014),"cloth",()) for t in (.36,.70)]; [k.box((min(e,e+d),max(e,e+d)),(Y0-.09,Y0-.05),(z0,z1),"cloth",()) for e,d in ((u0,.03),(u1,-.03))]; put(w,k,Matrix())
    w.face([(X0-.3,Y0-.3,H),(X1+.3,Y0-.3,H),(X1+.3,Y1+.3,H),(X0-.3,Y1+.3,H)],M,-Z); w.face([(X0-.3,Y0-.3,H+.2),(X1+.3,Y0-.3,H+.2),(X1+.3,Y1+.3,H+.2),(X0-.3,Y1+.3,H+.2)],"stone",Z)
    w.face([(X0-3,Y0+.62,H),(X1+3,Y0+.62,H),(X1+3,Y0+.62,H+2.6),(X0-3,Y0+.62,H+2.6)],M,(0,-1,0)) # the wall above the room, so the page shows no street over the ceiling
    opening(w,at(0,Y0-.1,0,180),1.1,2.05,.98,H,.3,M,"wood_bare",None,cap=False)
    opening(w,at(X1+.1,back,0,-90),1.1,2.05,.98,H,.3,M,"wood_bare",None,cap=False)
    for k in range(5): y=-2.1+k*1.1; w.box((X0,X1),(y-.09,y+.09),(H-.21,H),"wood_bare",())
    for x0,x1,y0,y1 in ((X0,X0+.03,Y0,Y1),(X1-.03,X1,Y0,back-.98),(X1-.03,X1,back+.98,Y1),(X0,X1,Y1-.03,Y1)): w.box((x0,x1),(y0,y1),(0,.13),"wood_bare")
    w.done("Walls",col,T)

