"""Tiling hand-painted textures. RGB = paint only, alpha = 1 - ink, so the page can show ink without color."""
import numpy as np
P=512
hx=lambda h: np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32)
yy,xx=np.mgrid[0:P,0:P].astype(np.float32); X=(xx+.5)/P; Y=(yy+.5)/P
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mix(a,b,m): return a+(b-a)*np.asarray(m,np.float32)[...,None]
def vn(r,nx,ny):
    g=r.random_sample((ny,nx)).astype(np.float32); x=X*nx; y=Y*ny; i=x.astype(int)%nx; j=y.astype(int)%ny; f=x%1; h=y%1
    f=f*f*(3-2*f); h=h*h*(3-2*h); i2=(i+1)%nx; j2=(j+1)%ny
    return (g[j,i]*(1-f)+g[j,i2]*f)*(1-h)+(g[j2,i]*(1-f)+g[j2,i2]*f)*h
def fbm(r,nx,ny,o=4): return sum(vn(r,nx*2**k,ny*2**k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def tone(v,dark,base,light=None):
    light=np.clip(base*1.14+.02,0,1) if light is None else light
    st=.5*(ss(.24,.36,v)+ss(.58,.72,v)); v=.55*st+.45*np.clip(v,0,1)
    return np.where((v<.5)[...,None],mix(dark*.45+base*.55,base,ss(0,.5,v)),mix(base,light,ss(.5,1,v)))
def strokes(r,n,ln,w,ang,spread=.15,bend=.15):
    a=np.zeros((P,P),np.float32)
    for _ in range(n):
        x,y=r.random_sample(2)*P; L=ln*P*r.uniform(.5,1.2); th=ang+r.uniform(-spread,spread); k=r.uniform(-bend,bend); m=8
        for i in range(m):
            t=i/m; x2=x+np.cos(th)*L/m; y2=y+np.sin(th)*L/m; th+=k/m*3; ww=w*np.sin(np.pi*(t+.06))
            dx=(xx-x+P/2)%P-P/2; dy=(yy-y+P/2)%P-P/2; ex,ey=x2-x,y2-y
            q=np.clip((dx*ex+dy*ey)/(ex*ex+ey*ey),0,1); a=np.maximum(a,np.clip(ww-np.hypot(dx-q*ex,dy-q*ey)+.5,0,1)); x,y=x2,y2
    return a
def vor(r,nx,ny,jit,brick=0.):
    jx=(r.random_sample((ny,nx))-.5)*jit; jy=(r.random_sample((ny,nx))-.5)*jit*(.4 if brick else 1)
    gx=np.floor(X*nx).astype(int); gy=np.floor(Y*ny).astype(int)
    F1=np.full((P,P),9.); F2=F1.copy(); I=np.zeros((P,P),int); DX=np.zeros((P,P)); DY=DX.copy(); asp=nx/ny
    for oy in (-1,0,1):
        for ox in (-2,-1,0,1,2):
            cx,cy=gx+ox,gy+oy; ci,cj=cx%nx,cy%ny
            px=cx+.5+jx[cj,ci]+brick*(cj%2); py=cy+.5+jy[cj,ci]
            dx=(X*nx-px); dy=(Y*ny-py)*asp*(1.25 if brick else 1); d=(np.abs(dx)**3+np.abs(dy)**3)**(1/3) if brick else np.hypot(dx,dy)
            n=d<F1; F2=np.where(n,F1,np.minimum(F2,d)); I=np.where(n,cj*nx+ci,I); DX=np.where(n,dx,DX); DY=np.where(n,dy,DY); F1=np.where(n,d,F1)
    return F1,F2-F1,I,DX,DY
def courses(r,rows,per,jit=.28,wob=.03):
    """Coursed stone: uneven blocks in rows, softly rounded. Returns edge distance (row heights), id, dx, dy."""
    y=(Y+(vn(r,5,4)-.5)*wob+(vn(r,11,9)-.5)*wob*.5)%1*rows; xw=(X+(vn(r,7,12)-.5)*wob)%1; j=y.astype(int)%rows; fy=y%1; E=np.zeros((P,P)); I=np.zeros((P,P),int); DX=E.copy(); asp=rows/1.
    for k in range(rows):
        b=np.sort((np.arange(per)+(k%2)*.5+(r.random_sample(per)-.5)*2*jit)/per); q=(xw-b[0])%1; bb=np.append(b-b[0],1.); i=np.clip(np.searchsorted(bb,q,side='right')-1,0,per-1)
        l,h=q-bb[i],bb[i+1]-q; m=j==k; E=np.where(m,np.minimum(l,h)*rows,E); I=np.where(m,k*per+i,I); DX=np.where(m,(l-h)/(l+h),DX)
    a,c=E,np.minimum(fy,1-fy); k=9.; return -np.log(np.exp(-k*a)+np.exp(-k*c))/k,I,DX,fy*2-1
INK=hx("1E1916"); PALE=hx("F6ECCB")
def pack(col,ink): return np.dstack([np.clip(col,0,1),1-.92*np.clip(ink,0,1)]).astype(np.float32)

def plaster(seed,base,dark):
    r=np.random.RandomState(seed); b,d=hx(base),hx(dark); br=fbm(r,3,7,4); bl=fbm(r,4,4,4)
    c=tone(.56+(br-.5)*1.0+(bl-.5)*.5,d,b); w=fbm(r,4,5,5); th=.755; wm=ss(th-.01,th+.01,w)
    e,i,_,_=courses(r,26,9,.06,.008); rnd=r.random_sample(400)[i%400]
    brick=mix(hx("6B3A48"),tone(.35+rnd*.5,hx("6E2540"),hx("BE6A45")),ss(.02,.12,e))
    lip=ss(th-.05,th-.035,w)*(1-wm); c=mix(mix(c,PALE,lip*.75),brick,wm)
    gy,gx=np.gradient(w); ink=np.clip(1.6-abs(w-th)/(np.hypot(gx,gy)+1e-4),0,1)*ss(.42,.52,vn(r,8,8))
    ink=np.maximum(ink,wm*(1-ss(.0,.07,e))*.55); return pack(c,np.maximum(ink*.9,strokes(r,9,.10,1.0,.1,.5,.5)))
def roof(seed,base,dark):
    r=np.random.RandomState(seed); b,d=hx(base),hx(dark); n=8; row=np.floor(Y*n); fy=Y*n-row
    def cell(rw): x=X*n+.5*(rw%2); return np.floor(x)%n,x%1
    ci,fx=cell(row); wob=(vn(r,16,16)-.5)*.10; cur=.42*np.abs(2*fx-1)**2.6+.05+wob
    below=fy<cur; rr=np.where(below,(row-1)%n,row); ci2,fx2=cell(rr); ci=np.where(below,ci2,ci); fx=np.where(below,fx2,fx)
    up=np.where(below,fy+1,fy); rv=r.random_sample((n,n)).astype(np.float32)[rr.astype(int),ci.astype(int)]
    v=.60+(rv-.5)*.65+(fbm(r,10,6,3)-.5)*.6-.50*ss(.75,1.25,up)+.12*(.5-abs(fx-.5)); c=tone(v,d,b)
    lip=np.exp(-((fy-cur-.10)/.045)**2)*(~below)*ss(.45,.6,fbm(r,9,9,2)); c=mix(c,np.clip(b*1.1+.16,0,1),lip*.8)
    lw=.028*(.5+vn(r,14,14)); ink=np.clip((lw-abs(fy-cur))/.014+.5,0,1); sd=np.minimum(fx,1-fx); ink=np.maximum(ink,np.clip((.022-sd)/.014+.5,0,1)*(up>.5)*.6)
    return pack(c,ink)
def wood(seed,base,dark,painted=True):
    r=np.random.RandomState(seed); b,d=hx(base),hx(dark); n=4; i=np.floor(X*n).astype(int)%n; f=X*n%1; e=np.minimum(f,1-f)/n
    g=fbm(r,40,3,3); br=fbm(r,12,3,3); t=(r.random_sample(n)-.5)[i]*.4; v=.55+t+(br-.5)*.9+(g-.5)*.35; W,WD=hx("9A6238"),hx("4A2A35")
    c=tone(v,d,b); wd=mix(WD,W*1.1,ss(.3,.62,g*.7+v*.3)); w=fbm(r,7,4,4)*.6+br*.4+.10*np.exp(-e/.012)
    if painted:
        th=.615; wm=ss(th-.012,th+.012,w); c=mix(mix(c,np.clip(b*1.15+.18,0,1),ss(th-.05,th-.035,w)*(1-wm)*.7),wd,wm)
    else: c=mix(wd,c,.6)
    ink=np.clip((.0055*(.5+vn(r,8,12))-e)*P/1.2+.3,0,1); return pack(c,np.maximum(ink,strokes(r,16,.16,1.5,np.pi/2,.06,.12)))
def stones(seed,base,dark,nx,ny,jit,brick,warm):
    r=np.random.RandomState(seed); b,d=hx(base),hx(dark); e,i,dx,dy=courses(r,ny,nx,jit) if brick else vor(r,nx,ny,jit)[1:]; rnd=r.random_sample((900,2))
    v=.56+(rnd[i%900,0]-.5)*.6+(fbm(r,8,8,4)-.5)*.7+np.clip(dy*(.2 if brick else .45)-dx*(.12 if brick else .3),-.35,.3); c=tone(v,d,b); c=mix(c,hx(warm),(rnd[i%900,1]>.72)*.30)
    g=ss(.0,.09,e) if brick else ss(.03,.12,e); c=mix(c,PALE,np.exp(-((e-.21)/.05)**2)*(dy>0)*ss(.48,.62,fbm(r,9,9,3))*.55); c=mix(d*1.05,c,g)
    ink=np.clip(((.026 if brick else .034)*(.45+vn(r,12,12))-e)/.05+.25,0,1)*ss(.24,.40,vn(r,10,10)); return pack(c,np.maximum(ink,strokes(r,14,.05,1.0,.4,1.2,.5)*g))
def grass(seed,base,dark):
    r=np.random.RandomState(seed); c=tone(.58+(fbm(r,3,6,4)-.5)*1.1+(fbm(r,40,14,2)-.5)*.3,hx(dark),hx(base)); c=mix(c,hx("D9C94A"),ss(.62,.72,fbm(r,5,7,3))*.4)
    return pack(c,strokes(r,34,.028,1.2,np.pi/2,.45,.4))
def leaves(seed,base,dark):
    r=np.random.RandomState(seed); lt=np.clip(hx(base)*1.18+hx("2A2200"),0,1); c=tone(.42+(fbm(r,4,4,3)-.5)*1.1,hx(dark),hx(base),hx(base)*1.08); ink=np.zeros((P,P),np.float32)
    for k in range(150):   # overlapping rounded dabs, lit from above, inked under a few
        x,y=r.random_sample(2)*P; R=r.uniform(.035,.07)*P; dx=(xx-x+P/2)%P-P/2; dy=(yy-y+P/2)%P-P/2; an=np.arctan2(dy,dx); d=np.hypot(dx,dy*1.15)/(R*(1+.13*np.sin(an*3+k)+.07*np.sin(an*7+k*2)))
        m=ss(1.03,.95,d); c=mix(c,tone(.50+r.uniform(-.28,.24)+dy/R*.24-dx/R*.10,hx(dark),hx(base),lt),m*.9); ink*=1-m
        if k%2: ink=np.maximum(ink,np.clip(1.3-abs(d-1)*R/1.3,0,1)*ss(-.25,-.6,dy/R)*.9)
    return pack(c,ink)
def hill(seed,base,dark,ink=1):
    r=np.random.RandomState(seed); c=tone(.56+(fbm(r,3,5,4)-.5)*.8,hx(dark),hx(base)); return pack(c,strokes(r,int(10*ink),.05,1.0,.1,.4,.5))
def water(seed):
    r=np.random.RandomState(seed); w=fbm(r,4,9,3); c=tone(.55+(w-.5)*1.4,hx("22508A"),hx("3E9FC8")); c=mix(c,hx("E3F4F6"),ss(.012,.0,abs(w-.56))*.8)
    return pack(c,strokes(r,8,.09,1.1,0,.15,.4))
def sand(seed):
    r=np.random.RandomState(seed); w=np.sin((Y*7+fbm(r,3,4,4)*1.6)*np.pi*2)*.5+.5; c=tone(.5+(fbm(r,4,4,4)-.5)*.9+(w-.5)*.22,hx('7F8F86'),hx('DCC795')); return pack(c,strokes(r,26,.012,1.4,.3,1.5,.3))
def plaster_flat(seed,base,dark):
    r=np.random.RandomState(seed); return pack(tone(.55+(fbm(r,4,4,4)-.5)*1.1,hx(dark),hx(base)),strokes(r,8,.05,1.,.3,1.,.4))
def window(seed):
    r=np.random.RandomState(seed); br=fbm(r,4,4,3); c=tone(.45+(br-.5)*.8+(X-Y)*.1+Y*.25,hx("1B2F52"),hx("3F7490"),hx("A9D8E0"))
    dg=(X*.8+Y); c=mix(c,hx("DDF0EC"),(((dg%.9)>.30)&((dg%.9)<.42))*.45); wx=(vn(r,6,6)-.5)*.012
    bar=np.minimum.reduce([abs(X-.5+wx),abs(Y-.55+wx)]); out=np.minimum(np.minimum(X,1-X),np.minimum(Y,1-Y)); m=(bar<0)|(out<0)
    c=np.where(m[...,None],tone(.6+(br-.5),hx("8F7690"),hx("F3DDA4")),c); c=mix(c,hx('F3E7CF'),ss(.30,.34,np.abs(X-.5)+.05*np.sin(Y*9))*(Y>.12)*.55); return pack(c,np.zeros((P,P)))
def cloth(seed,base,dark,stripe=None):
    r=np.random.RandomState(seed); c=tone(.6+(fbm(r,5,4,4)-.5)*.9,hx(dark),hx(base))
    if stripe: c=mix(c,tone(.6+(fbm(r,4,5,3)-.5)*.8,hx("8F7690"),hx(stripe)),(((X+(vn(r,5,5)-.5)*.02)*4%1)>.5))
    return pack(c,strokes(r,10,.12,1.0,np.pi/2,.2,.4))
def straw(seed,base,dark):
    r=np.random.RandomState(seed); c=tone(.55+(fbm(r,6,6,4)-.5)*.9+(fbm(r,40,8,2)-.5)*.5,hx(dark),hx(base)); return pack(c,strokes(r,46,.07,1.1,np.pi/2,.5,.4))
def iron(seed):
    r=np.random.RandomState(seed); return pack(tone(.5+(fbm(r,6,6,4)-.5)*.9,hx("2B2740"),hx("58607A")),np.zeros((P,P)))
def flat(h):
    r=np.random.RandomState(5); return pack(np.clip(hx(h)*(1+(fbm(r,8,8,4)[...,None]-.5)*.05),0,1),np.zeros((P,P)))
TEX={ # name: (image, metres per tile)
 "plaster_ochre":(lambda:plaster(1,"EDAE3C","8E4F3E"),4.2),"plaster_blush":(lambda:plaster(2,"E98F78","8A4468"),4.2),"plaster_pink":(lambda:plaster(58,"F9B2C1","B26A8E"),4.2),"plaster_cream":(lambda:plaster(3,"F3DDA4","8F7690"),4.2),
 "roof_terracotta":(lambda:roof(4,"D2552F","6E2540"),2.6),"roof_teal":(lambda:roof(5,"2C8C8C","173F5C"),2.6),
 "wood_bare":(lambda:wood(6,"9A6238","4A2A35",False),1.),"wood_teal":(lambda:wood(7,"2C8C8C","173F5C"),1.),"wood_green":(lambda:wood(8,"66805A","2C4444"),.9),"wood_red":(lambda:wood(17,"D2552F","6E2540"),1.),
 "stone":(lambda:stones(9,"B3A78F","4F4C6E",5,8,.30,1,"C98F5E"),2.4),"stone_light":(lambda:stones(21,"E9D7AC","83708C",4,5,.2,1,"DDB07C"),3.),"cobble":(lambda:stones(10,"CDB088","5F4F70",8,8,.62,0,"C77F5A"),2.1),
 "grass":(lambda:grass(11,"85AE42","2F6350"),8.5),"leaves":(lambda:leaves(12,"558F3C","1B4848"),2.4),"hill":(lambda:hill(13,"7FAE5C","357062"),26.),
 "hill_far":(lambda:hill(14,"86BF8E","4A8292",.7),40.),"mountain":(lambda:hill(15,"86B4D6","5B7FB4",.5),60.),"water":(lambda:water(16),2.),
 "window":(lambda:window(18),1.),"paper":(lambda:flat("F7F2E6"),3.),"flower":(lambda:leaves(19,"E9603F","8A2450"),.7),
 # for the alley and the gate
 "plaster_sand":(lambda:plaster(31,"DDB884","7E5868"),4.6),"plaster_sage":(lambda:plaster(32,"AFBE93","506478"),4.6),"roof_slate":(lambda:roof(33,"7490B0","3A3D68"),2.2),"wood_blue":(lambda:wood(34,"4F7FAE","28386A"),1.),
 "cloth":(lambda:cloth(35,"E8D3A6","8C6F78"),1.6),"cloth_red":(lambda:cloth(36,"CF5A44","6E2540","F6E7C4"),1.6),"straw":(lambda:straw(37,"E3BE5A","8E5F48"),1.8),"iron":(lambda:iron(38),1.),"fruit_red":(lambda:cloth(39,"DB5A40","7A2440"),.5),"fruit_green":(lambda:cloth(40,"93B34C","3A6350"),.5),
 # for the canal, the lane, the room and the pool
 "floor":(lambda:wood(41,"B98553","5C3638"),1.3),"sand":(lambda:sand(42),2.6),"rug":(lambda:cloth(43,"B5523F","55234A","E2B45A"),.9),"cloth_blue":(lambda:cloth(44,"5E86AE","2C3C6C"),1.4),"wall":(lambda:plaster_flat(46,"EBD3A6","8F7690"),3.),"pebble":(lambda:plaster_flat(47,"AEB4A6","5B6A7C"),.8),"copper":(lambda:plaster_flat(45,"C9774A","6B2F3E"),1.)}
