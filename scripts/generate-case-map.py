"""Gera as camadas do mapa e as salas do case final de Backend (pixel art isométrica).

Uso: python3 scripts/generate-case-map.py   (requer Pillow e a fonte DejaVu)
Saída: frontend/public/scenarios/case/*.webp e frontend/app/modulos/backend/projeto-final/case-map-layers.mjs
"""
import json
import pathlib
import random,math
from PIL import Image,ImageDraw,ImageFont
ROOT=pathlib.Path(__file__).resolve().parent.parent
A=str(ROOT/'frontend/public')+'/'
OUT=ROOT/'frontend/public/scenarios/case'
SCENE=False # nas salas dos desafios, o visitante e a placa são desenhados pela página
W,H,OX,OY=1860,1100,790,235
INK='#211b14';AMB='#f3a400';WOOD='#d9a45a';CREAM='#f4eadb';WHITE='#fbf7f0'
F=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
def rgb(c): c=c.lstrip('#');return tuple(int(c[i:i+2],16) for i in(0,2,4))
def sh(c,f): return tuple(max(0,min(255,int(v*f))) for v in (rgb(c) if isinstance(c,str) else c))
def P(x,y,z=0): return (2*round((OX+(x-y)*48)/2),2*round((OY+(x+y)*24-z*40)/2))
ROOM=[(0,1),(0,0),(1,0),(2,0),(2,1),(1,1)]
class M:
    def __init__(s): s.im=Image.new('RGBA',(W,H),(0,0,0,0));s.d=ImageDraw.Draw(s.im)
    def poly(s,p,c,o=INK,w=2):
        s.d.polygon(p,fill=c)
        if o: s.d.line(p+[p[0]],fill=o,width=w)
    def box(s,x,y,z,a,b,h,c,o=INK,top=None):
        s.poly([P(x,y+b,z),P(x+a,y+b,z),P(x+a,y+b,z+h),P(x,y+b,z+h)],sh(c,.86),o)
        s.poly([P(x+a,y,z),P(x+a,y+b,z),P(x+a,y+b,z+h),P(x+a,y,z+h)],sh(c,.7),o)
        s.poly([P(x,y,z+h),P(x+a,y,z+h),P(x+a,y+b,z+h),P(x,y+b,z+h)],top or c,o)
    def quad(s,img,q): # tl,tr,bl (paralelogramo)
        (x0,y0),(x1,y1),(x2,y2)=q;w,h=img.size
        a,b,c,d=(x1-x0)/w,(x2-x0)/h,(y1-y0)/w,(y2-y0)/h;D=a*d-b*c
        l=(int(min(x0,x1,x2,x1+x2-x0)),int(min(y0,y1,y2,y1+y2-y0)));sz=(int(max(x0,x1,x2,x1+x2-x0))-l[0]+2,int(max(y0,y1,y2,y1+y2-y0))-l[1]+2)
        fx,fy=l[0]-x0,l[1]-y0
        t=img.transform(sz,Image.AFFINE,(d/D,-b/D,(d*fx-b*fy)/D,-c/D,a/D,(-c*fx+a*fy)/D),Image.BICUBIC);s.im.alpha_composite(t,(max(0,l[0]),max(0,l[1])))
    def wallx(s,img,x,z,w,h,y=0): s.quad(img,(P(x,y,z+h),P(x+w,y,z+h),P(x,y,z)))      # parede do fundo à direita
    def wally(s,img,y,z,w,h,x=0): s.quad(img,(P(x,y+w,z+h),P(x,y,z+h),P(x,y+w,z)))    # parede do fundo à esquerda
    def person(s,n,x,y,flip=False,h=128):
        if SCENE and n in ('ana-elisa','luca-maia','carlos-vinicius'): return
        i=Image.open(A+f'scenarios/people/{n}.webp').convert('RGBA');i=i.crop(i.getbbox());i=i.resize((round(i.width*h/i.height),h),Image.LANCZOS)
        if flip:i=i.transpose(Image.FLIP_LEFT_RIGHT)
        px,py=P(x,y);e=Image.new('RGBA',(64,26));ImageDraw.Draw(e).ellipse((0,0,63,25),fill=(33,27,20,60));s.im.alpha_composite(e,(px-32,py-13));s.im.alpha_composite(i,(px-i.width//2,py-h+6))
    def sprite(s,f,x,y,h):
        i=Image.open(A+f).convert('RGBA');i=i.resize((round(i.width*h/i.height),h),Image.LANCZOS);px,py=P(x,y);s.im.alpha_composite(i,(px-i.width//2,py-h+8))
    def plant(s,x,y,k=1):
        s.box(x-.2,y-.2,0,.4,.4,.5,WHITE);px,py=P(x,y,.5)
        for i,a in enumerate((-70,-40,-15,15,40,70,0)):
            r=math.radians(a);L=(44 if abs(a)<50 else 34)*k;ex,ey=px+math.sin(r)*L,py-math.cos(r)*L;nx,ny=math.cos(r)*7,math.sin(r)*7;mx,my=(px+ex)/2,(py+ey)/2
            s.poly([(px,py),(mx-nx,my-ny),(ex,ey),(mx+nx,my+ny)],['#4f9a3a','#6bb44b','#3f8231'][i%3],'#24421c',2)
    def tree(s,x,y,c,r=34):
        px,py=P(x,y);s.d.ellipse((px-30,py-9,px+30,py+9),fill='#e6d8c2');s.d.rectangle((px-6,py-44,px+6,py),fill='#6b4a2e',outline=INK,width=2)
        b=[(-22,-62),(22,-62),(0,-86),(-10,-56),(12,-54)]
        for o in (3,0):
            for dx,dy in b: s.d.ellipse((px+dx-r*.75-o,py+dy-r*.65-o,px+dx+r*.75+o,py+dy+r*.65+o),fill=INK if o else c)
        rnd=random.Random(px)
        for _ in range(26):
            dx,dy=rnd.randint(-36,34),rnd.randint(-100,-44)
            if (dx/42)**2+((dy+70)/36)**2<1: s.d.rectangle((px+dx,py+dy,px+dx+5,py+dy+4),fill=sh(c,rnd.choice((.84,1.12))))
    def desk(s,x,y,a=1.7,b=.9,pc=True,c=WOOD):
        for dx,dy in((.05,.05),(a-.15,.05),(.05,b-.15),(a-.15,b-.15)): s.box(x+dx,y+dy,0,.1,.1,.85,INK)
        s.box(x,y,.85,a,b,.12,c)
        if pc: s.monitor(x+a*.35,y+b*.3,.97)
    def monitor(s,x,y,z,c='#2f7fd0'):
        s.box(x+.25,y+.05,z,.15,.15,.18,INK);s.box(x,y,z+.18,.75,.1,.55,'#33302c')
        s.poly([P(x+.07,y+.1,z+.25),P(x+.68,y+.1,z+.25),P(x+.68,y+.1,z+.66),P(x+.07,y+.1,z+.66)],c,None)
        for k in(.36,.48): s.d.line([P(x+.15,y+.1,z+k),P(x+.5,y+.1,z+k)],fill='#d9efff',width=2)
    def chair(s,x,y,c='#2d62b0'):
        s.box(x+.2,y+.2,0,.12,.12,.45,INK);s.box(x,y,.45,.55,.55,.1,c);s.box(x,y,.55,.08,.55,.55,c)
def sign(t,w,h,bg=INK,fg='white',size=None,sub=None):
    k=4;i=Image.new('RGBA',(w*k,h*k),bg);d=ImageDraw.Draw(i);sz=(size or 14)*k
    while d.textlength(t,font=F(sz))>w*k*.9: sz-=2
    d.text((w*k/2,h*k*(.5 if not sub else .34)),t,font=F(sz),fill=fg,anchor='mm')
    if sub: d.text((w*k/2,h*k*.74),sub[0],font=F(sub[1]*k),fill=sub[2],anchor='mm')
    return i
def window():
    i=Image.new('RGBA',(120,150),INK);d=ImageDraw.Draw(i)
    for a in range(2):
        for b in range(3):
            x,y=8+a*56,8+b*47;d.rectangle((x,y,x+48,y+39),fill='#cfe6ea');r=random.Random(a*7+b)
            for _ in range(24): X,Y=x+r.randint(0,42),y+r.randint(0,34);d.rectangle((X,Y,X+6,Y+5),fill=r.choice(['#f3c14b','#e9a92a','#9fc47a','#f8dd92']))
    return i
def turmas():
    i=Image.new('RGBA',(520,250),INK);d=ImageDraw.Draw(i);d.rectangle((10,10,509,239),fill='#fffdf8');d.text((26,20),'TURMAS',font=F(34),fill=INK)
    for n,(t,c) in enumerate((('2026.2','#c9bda9'),('2027.1',AMB),('2027.2','#c9bda9'))):
        x=26+n*160;d.rectangle((x,76,x+146,220),fill=c,outline=INK,width=4);d.text((x+73,112),t,font=F(32),fill=INK,anchor='mm')
        for k in range(3): d.rectangle((x+20,146+k*22,x+(120,96,108)[k],154+k*22),fill=INK)
    return i
def logo(w=520,h=86):
    l=Image.open(A+'brand/nara-lab-new.png').convert('L');i=Image.new('RGBA',(w,h),INK);l=l.resize((int(w*.84),int(l.height*w*.84/l.width)));m=l.point(lambda v:255-v);i.paste('white',((w-l.width)//2,(h-l.height)//2),m);return i
def base(m):
    r=random.Random(4);g=[P(-1.7,-1.7),P(19.7,-1.7),P(19.7,13.7),P(-1.7,13.7)]
    a,b,c=g[1],g[2],g[3];m.poly([c,b,(b[0],b[1]+30),(c[0],c[1]+30)],'#c9a878');m.poly([a,b,(b[0],b[1]+30),(a[0],a[1]+30)],'#ad8c60');m.poly(g,'#f3e6cf',INK,3)
    for _ in range(420):
        x,y=r.uniform(-1.5,19.4),r.uniform(-1.5,13.4);px,py=P(x,y);m.d.rectangle((px,py,px+r.choice((4,8,12)),py+3),fill=r.choice(['#e8d6b8','#ead9bd','#dcc7a2','#f9efdd']))
    for k in range(20): # calçada de entrada
        m.poly([P(-1.7+k*.0,8.2),P(0,8.2),P(0,9.8),P(-1.7,9.8)],'#dcc7a6')
    for t in(8.6,9,9.4): m.d.line([P(-1.7,t),P(0,t)],fill='#bfa780',width=2)
def plot(m,i,j,n,nxt):
    x,y=i*6,j*6;q=[P(x+.3,y+.3),P(x+5.7,y+.3),P(x+5.7,y+5.7),P(x+.3,y+5.7)];m.poly(q,'#eadabd',None)
    for a,b in zip(q,q[1:]+q[:1]):
        L=math.dist(a,b);k=int(L//22)
        for t in range(0,k,2): m.d.line([(a[0]+(b[0]-a[0])*t/k,a[1]+(b[1]-a[1])*t/k),(a[0]+(b[0]-a[0])*(t+1)/k,a[1]+(b[1]-a[1])*(t+1)/k)],fill=AMB if nxt else '#b9a688',width=5 if nxt else 4)
    for a,b in((.3,.3),(5.6,.3),(5.6,5.6),(.3,5.6)): m.box(x+a,y+b,0,.14,.14,.8,WOOD)
    if nxt:
        for k in range(4): m.box(x+3.9,y+1+k*.02,k*.16,1.4,.5,.14,WOOD)
        for a,b in((1.2,4.4),(4.6,4.3)):
            c=P(x+a,y+b);m.poly([(c[0]-14,c[1]),(c[0]+14,c[1]),(c[0]+4,c[1]-36),(c[0]-4,c[1]-36)],'#ee7d22');m.d.rectangle((c[0]-9,c[1]-18,c[0]+9,c[1]-11),fill='white')
    m.box(x+2.6,y+3,0,.12,.12,1.1,WOOD);c=P(x+2.66,y+3,1.1);m.d.rectangle((c[0]-34,c[1]-44,c[0]+34,c[1]+6),fill=AMB if nxt else '#d8c8ad',outline=INK,width=3);m.d.text((c[0],c[1]-19),str(n),font=F(30),fill=INK,anchor='mm')
def shell(m,i,j):
    x,y=i*6,j*6
    for a in range(6):
        for b in range(6): m.poly([P(x+a,y+b),P(x+a+1,y+b),P(x+a+1,y+b+1),P(x+a,y+b+1)],'#e9dbc6' if(a+b)%2 else '#eee2cf','#d3c2a7',2)
    rnd=random.Random(i*7+j)
    for _ in range(46):
        px,py=P(x+rnd.uniform(.2,5.8),y+rnd.uniform(.2,5.8));m.d.rectangle((px,py,px+rnd.choice((4,6,10)),py+1),fill=rnd.choice(['#dccbb0','#f7eedf']))
    if j==0: m.poly([P(x,0),P(x+6,0),P(x+6,.35),P(x,.35)],'#d2c2a8',None)
    if i==0: m.poly([P(0,y),P(0,y+6),P(.35,y+6),P(.35,y)],'#cfbea3',None)
    hi=3.1
    if j==0:
        m.poly([P(x,0),P(x+6,0),P(x+6,0,hi),P(x,0,hi)],CREAM);m.poly([P(x,0,.2),P(x+6,0,.2),P(x+6,0,.8),P(x,0,.8)],'#e2cfae',None);m.d.line([P(x,0,.8),P(x+6,0,.8)],fill='#b79f78',width=3);m.poly([P(x,0),P(x+6,0),P(x+6,0,.2),P(x,0,.2)],'#3b322a')
        m.poly([P(x,0,hi),P(x+6,0,hi),P(x+6,-.25,hi),P(x,-.25,hi)],'#3b322a')
    else: m.box(x,y-.12,0,4.1 if i!=2 else 6,.24,.75,CREAM,top='#3b322a')
    if i==0:
        m.poly([P(0,y),P(0,y+6),P(0,y+6,hi),P(0,y,hi)],'#e9dcc8');m.poly([P(0,y,.2),P(0,y+6,.2),P(0,y+6,.8),P(0,y,.8)],'#d5c19e',None);m.d.line([P(0,y,.8),P(0,y+6,.8)],fill='#ab936c',width=3);m.poly([P(0,y),P(0,y+6),P(0,y+6,.2),P(0,y,.2)],'#3b322a')
        m.poly([P(0,y,hi),P(0,y+6,hi),P(-.25,y+6,hi),P(-.25,y,hi)],'#3b322a')
    else: m.box(x-.12,y,0,.24,1.7,.75,CREAM,top='#3b322a');m.box(x-.12,y+3.6,0,.24,2.4,.75,CREAM,top='#3b322a')
def light(m,x,y,a,b):
    o=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(o).polygon([P(x,y),P(x+a,y),P(x+a,y+b),P(x,y+b)],fill=(255,214,120,70));m.im.alpha_composite(o)
def rug(m,x,y,a,b,c):
    m.poly([P(x,y),P(x+a,y),P(x+a,y+b),P(x,y+b)],c,INK);m.poly([P(x+.2,y+.2),P(x+a-.2,y+.2),P(x+a-.2,y+b-.2),P(x+.2,y+b-.2)],sh(c,1.12),sh(c,.75),2)
def r1(m,x,y):
    rug(m,x+.5,y+2.1,1.4,1.8,'#a9562f');light(m,x+.4,y+.5,1.6,1.1);light(m,x+.4,y+4.5,1.6,1.1)
    d=Image.new('RGBA',(200,300),INK);q=ImageDraw.Draw(d)
    for a in(10,104): q.rectangle((a,10,a+86,290),fill='#ffd98a');q.rectangle((a+8,20,a+30,280),fill='#ffe9b8')
    q.rectangle((88,140,94,180),fill=AMB);q.rectangle((106,140,112,180),fill=AMB)
    m.wally(d,y+2.1,0,1.8,2.35);m.wally(sign('ENTRADA' if SCENE else 'ABERTO',90,26,AMB,INK,14),y+2.3,2.45,1.4,.42)
    m.wally(window(),y+.5,.95,1.1,1.6);m.wally(window(),y+4.5,.95,1.1,1.6)
    m.sprite('scenarios/data-center.webp',x+4.7,y+1.5,128)
    m.person('andre',x+2.5,y+1.9)
    m.box(x+2,y+2.6,0,2.6,.7,1,WHITE,top=WOOD);m.monitor(x+3.5,y+2.75,1)
    m.quad(sign('GET /turmas',120,30,INK,AMB,14),(P(x+2.15,y+3.3,.72),P(x+4.45,y+3.3,.72),P(x+2.15,y+3.3,.25)))
    m.plant(x+.7,y+5.3);m.plant(x+5.2,y+5.2)
def r2(m,x,y):
    rug(m,x+2,y+2.6,3.1,1.9,'#3d6b8f')
    m.wallx(turmas(),x+.7,.95,4.4,1.85);m.wally(window(),y+1.2,.95,1.2,1.6);m.wally(window(),y+3.4,.95,1.2,1.6)
    for k in range(3):
        a=x+1+k*1.05;m.box(a,y+.25,0,.9,.7,.85,'#8f8b84')
    for k in range(4):
        b=y+1+k*.95;m.box(x+.2,b,0,.7,.85,1.5,'#9a958d')
        for z in(.3,.75,1.2): m.d.line([P(x+.9,b+.3,z),P(x+.9,b+.55,z)],fill=AMB,width=4)
    m.person('maria-eduarda',x+3.9,y+2.1);m.desk(x+2.4,y+3,1.9,1);m.box(x+3.7,y+3.25,.97,.45,.45,.2,WHITE);m.plant(x+5.4,y+.8)
    c=P(x+2.2,y+4.9)
    m.d.ellipse((c[0]-36,c[1]-20,c[0]+36,c[1]+16),fill='#c98a1c',outline=INK,width=2)
    for k in range(3): z=c[1]-8-k*17;m.d.rectangle((c[0]-36,z-9,c[0]+36,z+8),fill=AMB);m.d.line([(c[0]-36,z-9),(c[0]-36,z+8)],fill=INK,width=2);m.d.line([(c[0]+36,z-9),(c[0]+36,z+8)],fill=INK,width=2);m.d.ellipse((c[0]-36,z-24,c[0]+36,z+8),fill='#ffc64a' if k==2 else AMB,outline=INK,width=2)
def r3(m,x,y):
    light(m,x+.4,y+.4,1.1,1.4);light(m,x+4.5,y+.4,1.1,1.4)
    m.wallx(sign('INSCRIÇÕES',180,34,INK,'white',20),x+1.2,2.35,3.4,.5);m.wallx(window(),x+.4,.95,1.1,1.2);m.wallx(window(),x+4.5,.95,1.1,1.2)
    f=Image.new('RGBA',(260,190),INK);q=ImageDraw.Draw(f);q.rectangle((8,8,251,181),fill='#fffdf8')
    for k,(t,c) in enumerate((('nome','#4f9a3a'),('e-mail','#4f9a3a'),('repetido','#c23b22'))):
        q.text((24,20+k*54),t,font=F(28),fill=INK);X,Y=214,36+k*54
        q.line([(X-12,Y),(X-3,Y+11),(X+15,Y-13)] if k<2 else [(X-12,Y-12),(X+12,Y+12)],fill=c,width=8)
        if k==2:q.line([(X+12,Y-12),(X-12,Y+12)],fill=c,width=8)
    m.wallx(f,x+1.9,.95,2.1,1.3)
    m.person('pedro-mary',x+3.4,y+1.4);m.box(x+1.5,y+1.9,0,3.2,.75,1,WHITE,top=WOOD);m.monitor(x+1.8,y+2.1,1);m.box(x+3.9,y+2.05,1,.4,.4,.12,WHITE)
    for a in(3.3,4.5,5.6): m.box(x+1.9,y+a,0,.12,.12,.8,AMB)
    m.d.line([P(x+1.96,y+3.36,.7),P(x+1.96,y+4.5,.55),P(x+1.96,y+5.66,.7)],fill='#c23b22',width=4)
    m.person('ana-elisa',x+3.4,y+3.7,True);m.person('luca-maia',x+3.5,y+5.2,True);m.plant(x+5.4,y+.7)
def r4(m,x,y):
    rug(m,x+1.4,y+2,3.7,2,'#5b7f4b');light(m,x+3.3,y+.4,1,1.2);light(m,x+4.6,y+.4,1,1.2)
    m.wallx(sign('AVALIAÇÃO',150,90,INK,'white',22) if SCENE else sign('VAGAS',150,90,INK,'white',22,('01',42,AMB)),x+.7,.95,2.1,1.75);m.wallx(window(),x+3.3,.95,1,1.6)
    m.wallx(window(),x+4.6,.95,1,1.6)
    m.person('bruno-raphael',x+3.1,y+1.8);m.desk(x+1.9,y+2.3,2.6,1.1);m.box(x+3.4,y+2.6,.97,.5,.4,.08,WHITE);m.box(x+4,y+2.7,.97,.25,.25,.22,'#c23b22')
    m.chair(x+1.6,y+4.2);m.person('carlos-vinicius',x+3.9,y+4.5,True);m.plant(x+5.4,y+.8)
def r5(m,x,y):
    rug(m,x+1.2,y+.4,1.8,2.8,'#8a7a62')
    for a in(.6,3.1): m.box(x+a,y+1.1,0,.5,1.5,1.05,'#4a443d',top=AMB)
    c=P(x+2.1,y+1.8,.75);m.d.line([c,(c[0]-52,c[1]-24)],fill='#8f8b84',width=7);m.d.line([c,(c[0]+30,c[1]+14)],fill='#8f8b84',width=7)
    SG=(x+4.3,y+5.2)
    m.person('pedro-fernandes',x+4.5,y+2.6,h=132);m.desk(x+1.2,y+3.7,2.2,.9);m.box(*SG,0,.14,.14,1.1,INK);q=P(SG[0]+.07,SG[1]+.07,1.1);m.d.rectangle((q[0]-64,q[1]-34,q[0]+64,q[1]+4),fill=INK);m.d.text((q[0],q[1]-15),'SÓ AVALIADOR',font=F(14),fill=AMB,anchor='mm')
def r6(m,x,y):
    m.box(x+.9,y+.7,0,3.9,2,.35,'#b9803c',top=WOOD)
    for a in(.9,4.6): m.box(x+a,y+.7,.35,.14,.14,2.3,INK)
    b=sign('SELEÇÃO' if SCENE else 'APROVADOS',250,54,AMB,INK,26);m.quad(b,(P(x+1,y+.84,2.6),P(x+4.7,y+.84,2.6),P(x+1,y+.84,1.75)))
    r=random.Random(9)
    for _ in range(0 if SCENE else 90):
        px,py=P(x+r.uniform(.4,5.4),y+r.uniform(.4,5),r.uniform(1.6,3.6));m.d.rectangle((px,py,px+5,py+5),fill=r.choice([AMB,'#c23b22','#2f7fd0','#4f9a3a','white']))
    m.person('gilberto',x+2,y+1.9);m.person('julio-cesar',x+3.7,y+1.9,True)
    for a in(1,2.2,3.4,4.6):
        for t in(3.6,4.8): m.chair(x+a,y+t,'#2d62b0')
ROOMS=[r1,r2,r3,r4,r5,r6]
VISITOR=[(3.3,5.4),(5,5.6),(3.9,4.7),(4.8,5.4),(2.1,5.3),(5.4,4)] # onde o visitante fica em cada sala
ORDER=sorted(range(6),key=lambda k:(sum(ROOM[k]),ROOM[k][1])) # do fundo para a frente
VIEW=(40,60,1830,1080) # recorte da área útil
def save(m,name):
    """Grava só a área desenhada e devolve sua posição em porcentagem do mapa."""
    im=m.im.crop(VIEW);b=im.getbbox();im.crop(b).save(OUT/f'{name}.webp',quality=88,method=6);w,h=im.size
    return dict(src=f'/scenarios/case/{name}.webp',width=b[2]-b[0],height=b[3]-b[1],x=round(b[0]/w*100,3),y=round(b[1]/h*100,3),w=round((b[2]-b[0])/w*100,3))
def wing(k):
    m=M();i,j=ROOM[k];shell(m,i,j);ROOMS[k](m,i*6,j*6)
    if k==0 and not SCENE: m.wally(logo(),6.4,3.25,5.2,.85)
    return m
def main():
    global SCENE
    OUT.mkdir(parents=True,exist_ok=True);w,h=VIEW[2]-VIEW[0],VIEW[3]-VIEW[1];pct=lambda p:(round((p[0]-VIEW[0])/w*100,2),round((p[1]-VIEW[1])/h*100,2))
    g=M();base(g)
    for x,y,c in((-1,-1,'#f0b441'),(3.5,-1.2,'#f7dcc0'),(6.3,-1.2,'#f0b441'),(12.4,-1.2,'#f7dcc0'),(18.9,-1,'#f0b441'),(-1.1,3,'#f7dcc0'),(-1.1,12.9,'#e59a35')): g.tree(x,y,c)
    front=M()
    for x,y,c in((19.1,4.6,'#e59a35'),(19,12.9,'#f7dcc0'),(4.9,13.2,'#f0b441'),(12.2,13.2,'#e59a35')): front.tree(x,y,c)
    layers=dict(width=w,height=h,ground=save(g,'terreno'),front=save(front,'arvores'),wings=[],scenes=[])
    for k in range(6):
        i,j=ROOM[k];a=M();plot(a,i,j,k+1,False);b=M();plot(b,i,j,k+1,True)
        px,py=pct(P(i*6+3,j*6+3,.6));lx,ly=pct([P(1.6,13.1),P(4.4,0,4.6),P(10.6,0,4.6),P(16.4,0,4.6),P(19.1,8.8),P(8.4,13.1)][k])
        layers['wings'].append(dict(z=ORDER.index(k)+1,built=save(wing(k),f'ala-{k+1}'),locked=save(a,f'lote-{k+1}'),current=save(b,f'obra-{k+1}'),focus=dict(x=px,y=py),label=dict(x=lx,y=ly)))
    SCENE=True
    for k in range(6):
        m=wing(k);b=m.im.getbbox();im=m.im.crop(b);im.save(OUT/f'sala-{k+1}.webp',quality=90,method=6);x,y=b[0],b[1];i,j=ROOM[k];v=P(i*6+VISITOR[k][0],j*6+VISITOR[k][1])
        layers['scenes'].append(dict(src=f'/scenarios/case/sala-{k+1}.webp',width=im.width,height=im.height,visitor=dict(x=round((v[0]-x)/im.width*100,2),y=round((v[1]-y)/im.height*100,2))))
    target=ROOT/'frontend/app/modulos/backend/projeto-final/case-map-layers.mjs';target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text('/** Gerado por scripts/generate-case-map.py. Posições em porcentagem da arte. */\nexport const caseMap = '+json.dumps(layers,indent=2,ensure_ascii=False)+';\n')
if __name__=='__main__': main()
