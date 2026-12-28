# Rilley correndo: corpo da corrida do Chaz (chaz_correr.png) recolorido + cabeça v2 (ChatGPT) + cauda de gato
import numpy as np, math, sys
from PIL import Image
from ld import load
from tail import tail_comp, OFF
from rilley import keep_main, to_img
from head2 import head_frame
H,W=64,52
RUN=load('/mnt/project-files/novo-jogo/jogo/assets/sprites/chaz_correr.png')
HEAD=head_frame()
def cut(m,dy):
    m=m.copy(); T=tail_comp(m,dy); y0=37+dy
    fill=lambda Y,X: 0<=Y<H and 0<=X<W and m[Y,X] in 'OSY' and (Y,X) not in T
    rm=set(T)
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x] in 'dS' and (y,x) not in T and any((y+a,x+b) in T for a in(-1,0,1) for b in(-1,0,1)):
                if not any(fill(y+a,x+b) for a,b in((1,0),(-1,0),(0,1),(0,-1))): rm.add((y,x))
    for p in rm: m[p]='.'
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x] in 'OS' and any(0<=y+a<H and 0<=x+b<W and m[y+a,x+b]=='.' for a,b in((1,0),(-1,0),(0,1),(0,-1))): m[y,x]='d'
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x]=='d' and sum(1 for a in(-1,0,1) for b in(-1,0,1) if (a or b) and 0<=y+a<H and 0<=x+b<W and m[y+a,x+b]!='.')<=1: m[y,x]='.'
    bx=max(x for y,x in T); by=np.mean([y for y,x in T if x>=bx-1])
    return m,(bx,by)
def tail_run(k,bx,by):
    s=math.sin(2*math.pi*k/8)
    P=[(bx+1,by),(bx-4,by+1.2),(bx-9,by+1.2),(bx-13,by-0.6),(bx-15.2+0.6*s,by-3.8),(bx-15.4+1.4*s,by-7.4),(bx-13.8+1.8*s,by-9.6)]
    P=[(max(x,3.2),y) for x,y in P]
    Q=[P[0]]+P+[P[-1]]; pts=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,12,endpoint=False):
            p0,p1,p2,p3=[np.array(Q[j]) for j in (i-1,i,i+1,i+2)]
            pts.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    pts.append(np.array(P[-1])); n=len(pts)
    msk=np.zeros((H,W),bool)
    for i,(x,y) in enumerate(pts):
        u=i/(n-1); r=2.95-0.5*u if u<0.8 else 2.55+1.4*(u-0.8)
        for yy in range(int(y-r)-1,int(y+r)+2):
            for xx in range(int(x-r)-1,int(x+r)+2):
                if 0<=yy<H and 0<=xx<W and (xx+.5-x)**2+(yy+.5-y)**2<=r*r: msk[yy,xx]=1
    tx,ty=pts[-1]
    for (a,b) in [(-3,1),(-3,2),(-2,3),(-1,3)]:
        yy,xx=int(ty)+a,int(tx)+b
        if 0<=yy<H and 0<=xx<W: msk[yy,xx]=1
    t=np.full((H,W),'.',dtype='<U1'); t[msk]='O'
    for y in range(H):
        for x in range(W):
            if msk[y,x] and any(not(0<=y+a<H and 0<=x+b<W) or not msk[y+a,x+b] for a,b in((1,0),(-1,0),(0,1),(0,-1))): t[y,x]='d'
    for y in range(H-1):
        for x in range(W-1):
            if t[y,x]=='O' and t[y+1,x]=='d' and y>ty+2: t[y,x]='S'
    return t
def shift(g,y,x0,x1,solto):
    seg=g[y,x0:x1+1].copy(); g[y,x0-1:x1]=seg
    if solto: g[y,x1]='.'
EAR=[0,1,1,0,0,1,1,0]; TUFO=[2,2,1,0,2,2,1,0]
def vento(k):
    g=HEAD.copy()
    if EAR[k]:
        for y in (1,2,3):
            for x0,x1 in ((16,23),(34,44)):
                xs=[x for x in range(x0,x1+1) if g[y,x]!='.']
                if xs: shift(g,y,xs[0],xs[-1],True)
    for i in range(TUFO[k]):
        for y in (22,23,24): shift(g,y,10-i,13-i,False)
        for y in (29,30,31,32): shift(g,y,10-i,12-i,False)
        for y in (35,36): shift(g,y,15-i,19-i,False)
    # lado de lá do rosto: tufos menores saindo da bochecha (mais escondidos)
    for r,L in ((26,min(TUFO[k],1)),(31,min(TUFO[k],2))):
        if not L: continue
        e=max(x for x in range(W) if g[r,x]!='.')
        g[r,e]='O'
        for i in range(1,L): g[r,e+i]='O'
        g[r,e+L]='d'
        for i in range(0,L):
            for yy in (r-1,r+1):
                if g[yy,e+i]=='.': g[yy,e+i]='d'
    return g
def compose(k):
    dx,dy=OFF[k]; y0=37+dy
    HEAD=vento(k)
    body,(bx,by)=cut(RUN[k],dy)
    body=keep_main(body,y0); body[:y0]='.'
    out=tail_run(k,19+dx,42+dy)
    for y in range(H):
        for x in range(W):
            if body[y,x]!='.': out[y,x]=body[y,x]
    for (y,x) in [(y0,21+dx),(y0,23+dx),(y0,24+dx),(y0,26+dx),(y0+1,22+dx),(y0+1,25+dx)]:
        if out[y,x]!='.': out[y,x]='d'
    hd=np.full((H,W),'.',dtype='<U1')
    for y in range(H):
        for x in range(W):
            sy,sx=y-dy,x-dx
            if 0<=sy<H and 0<=sx<W: hd[y,x]=HEAD[sy,sx]
    neck=[]
    for x in range(W):
        if body[y0,x]=='.': continue
        y=y0-1
        while y>=0 and hd[y,x]=='.':
            out[y,x]='S'; neck.append((y,x)); y-=1
    for y,x in neck:
        if any(0<=x+b<W and out[y,x+b]=='.' and hd[y,x+b]=='.' for b in(-1,1)): out[y,x]='d'
    for y in range(H):
        for x in range(W):
            if hd[y,x]!='.': out[y,x]=hd[y,x]
    return out
if __name__=='__main__':
    D=sys.argv[1]
    ims=[to_img(compose(k)) for k in range(8)]
    sh=Image.new('RGBA',(W*8,H),(0,0,0,0))
    for i,im in enumerate(ims): sh.paste(im,(i*W,0))
    sh.save(D+'rilley_correr_52x64.png')
    BG=(58,62,66); S=6
    pv=Image.new('RGB',(W*S*4+40,(H*S+8)*2+8),BG)
    for k,im in enumerate(ims):
        big=im.resize((W*S,H*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(W*S+8),8+(k//4)*(H*S+8)),big)
    pv.save(D+'rilley_correr_previa_6x.png')
    fr=[]
    for im in ims:
        f=Image.new('RGB',(W*S,H*S),BG); big=im.resize((W*S,H*S),Image.NEAREST); f.paste(big,(0,0),big); fr.append(f)
    fr[0].save(D+'rilley_correr_6x.gif',save_all=True,append_images=fr[1:],duration=80,loop=0)
    print('ok')
