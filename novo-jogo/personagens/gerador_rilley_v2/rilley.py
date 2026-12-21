import numpy as np, math
from PIL import Image
from load import frames
from tail_cut import cut_tail, head_off
F=frames()
H,W=64,52
def keep_main(m,y0):
    seen=np.zeros(m.shape,bool); comps=[]
    for y in range(y0,H):
        for x in range(W):
            if m[y,x]!='.' and not seen[y,x]:
                c=[];st=[(y,x)];seen[y,x]=1
                while st:
                    a,b=st.pop();c.append((a,b))
                    for dy in(-1,0,1):
                        for dx in(-1,0,1):
                            A,B=a+dy,b+dx
                            if y0<=A<H and 0<=B<W and m[A,B]!='.' and not seen[A,B]: seen[A,B]=1;st.append((A,B))
                comps.append(c)
    comps.sort(key=len)
    for c in comps[:-1]:
        for a,b in c: m[a,b]='.'
    return m
# ---------- cabeça de gato (referência: quadro 0, off 0) ----------
def inside_poly(px,py,pts):
    n=len(pts);c=False
    for i in range(n):
        x1,y1=pts[i];x2,y2=pts[(i+1)%n]
        if (y1>py)!=(y2>py) and px<(x2-x1)*(py-y1)/(y2-y1)+x1: c=not c
    return c
EARL=[(13.5,15.5),(17.0,1.5),(26.0,11.0)]   # orelha de trás (esquerda)
EARR=[(31.0,10.5),(44.5,1.5),(45.5,17.0)]   # orelha da frente (direita)
INL=[(16.0,13.5),(17.6,4.8),(23.0,11.0)]
INR=[(34.5,10.8),(43.6,4.8),(43.8,14.5)]
def head_mask():
    m=np.zeros((H,W),bool)
    cx,cy,rx,ry,p=29.6,23.6,18.6,13.1,2.6
    for y in range(H):
        for x in range(W):
            X,Y=x+.5,y+.5
            if abs((X-cx)/rx)**p+abs((Y-cy)/ry)**p<=1: m[y,x]=1
            if inside_poly(X,Y,EARL) or inside_poly(X,Y,EARR): m[y,x]=1
    # tufos da bochecha (pontas pra fora)
    for (y,x) in [(28,10),(28,11),(29,8),(29,9),(29,10),(29,11),(30,9),(30,10),(30,11),(31,10),(31,11)]: m[y,x]=1
    return m
def build_head():
    f0=F[0]
    hm=head_mask()
    g=np.full((H,W),'.',dtype='<U1')
    g[hm]='O'
    # contorno
    for y in range(H):
        for x in range(W):
            if hm[y,x] and any(not(0<=y+dy<H and 0<=x+dx<W) or not hm[y+dy,x+dx] for dy,dx in((1,0),(-1,0),(0,1),(0,-1))):
                g[y,x]='d'
    # parte de dentro da orelha
    for y in range(H):
        for x in range(W):
            X,Y=x+.5,y+.5
            if g[y,x]=='O' and (inside_poly(X,Y,INL) or inside_poly(X,Y,INR)): g[y,x]='S'
    # sombra embaixo/esquerda da cabeça (1 px dentro do contorno)
    for y in range(29,37):
        for x in range(W):
            if g[y,x]=='O' and x<30 and any(g[y+dy,x+dx]=='d' for dy,dx in((1,0),(0,-1),(1,-1))): g[y,x]='S'
    # olhos e nariz do Chaz
    for y in range(24,32):
        for x in list(range(23,35))+list(range(37,44)):
            if f0[y,x] in 'dLBS' and not (y==24 and x in (37,)): g[y,x]=f0[y,x]
    g[31,36]='N'
    # pálpebra meio caída (olhar entediado)
    for x in range(24,35):
        if g[25,x]!='.' or True:
            pass
    for x,(a,b) in {**{x:(24,26) for x in range(24,34)},**{x:(24,26) for x in range(38,44)}}.items():
        for y in range(a,b): g[y,x]='O'
        g[b,x]='d'
    g[26,34]='d'; g[25,23]='O'; g[26,23]='d'; g[24,23]='O'
    # boca pequena
    g[33,36]='d'
    # risquinhos na testa
    for (y,x) in [(15,33),(16,33),(14,35),(15,35),(16,35),(15,37),(16,37)]: g[y,x]='Y'
    return g
HEAD=build_head()
# ---------- cauda ----------
def tail_mask(k,off):
    s=math.sin(2*math.pi*k/8)
    P=[(18,46.5),(12,49.2),(7.0,48.2),(4.2,45.2),(3.4+0.5*s,41.4),(4.2+0.9*s,37.8),(6.6+1.2*s,35.6)]
    P=[(x,y+off) for x,y in P]
    # catmull-rom
    pts=[]
    Q=[P[0]]+P+[P[-1]]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,12,endpoint=False):
            p0,p1,p2,p3=[np.array(Q[j]) for j in (i-1,i,i+1,i+2)]
            pts.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    pts.append(np.array(P[-1]))
    m=np.zeros((H,W),bool); n=len(pts)
    for i,(x,y) in enumerate(pts):
        u=i/(n-1)
        r=2.75-0.5*u if u<0.8 else 2.35+1.4*(u-0.8)   # afina e depois o tufo da ponta engrossa
        for yy in range(int(y-r)-1,int(y+r)+2):
            for xx in range(int(x-r)-1,int(x+r)+2):
                if 0<=yy<H and 0<=xx<W and (xx+.5-x)**2+(yy+.5-y)**2<=r*r: m[yy,xx]=1
    # ponta do tufo
    tx,ty=pts[-1]; dx=1 if s>=0 else 1
    for (yy,xx) in [(int(ty)-3,int(tx)+1),(int(ty)-4,int(tx)+2),(int(ty)-3,int(tx)+2),(int(ty)-2,int(tx)+3),(int(ty)-1,int(tx)+4),(int(ty)-2,int(tx)+4)]:
        if 0<=yy<H and 0<=xx<W: m[yy,xx]=1
    t=np.full((H,W),'.',dtype='<U1'); t[m]='O'
    for y in range(H):
        for x in range(W):
            if m[y,x] and any(not(0<=y+dy<H and 0<=x+dx<W) or not m[y+dy,x+dx] for dy,dx in((1,0),(-1,0),(0,1),(0,-1))): t[y,x]='d'
    for y in range(H):
        for x in range(W):
            if t[y,x]=='O' and (t[y+1,x]=='d' or t[y,x+1]=='d') and y> ty+3+0: t[y,x]='S'
    return t
def compose(k):
    off=head_off(F[k]); y0=37+off
    body=keep_main(cut_tail(F[k],off),y0)
    body[:y0]='.'
    out=tail_mask(k,off)
    for y in range(H):
        for x in range(W):
            if body[y,x]!='.': out[y,x]=body[y,x]
    # tufo no peito: pontinhas do pelo do queixo
    for (y,x) in [(y0,21),(y0,23),(y0,24),(y0,26),(y0+1,22),(y0+1,25)]:
        if out[y,x]!='.': out[y,x]='d'
    for y in range(H):
        sy=y-off
        if 0<=sy<H:
            for x in range(W):
                if HEAD[sy,x]!='.': out[y,x]=HEAD[sy,x]
    return out
PAL={'O':(124,20,36),'S':(86,12,28),'d':(28,6,12),'L':(242,228,214),'B':(131,80,232),'Y':(238,224,200),'N':(212,118,138)}
def to_img(m):
    a=np.zeros((H,W,4),np.uint8)
    for y in range(H):
        for x in range(W):
            if m[y,x]!='.': a[y,x]=(*PAL[m[y,x]],255)
    return Image.fromarray(a)
if __name__=='__main__':
    import sys
    D=sys.argv[1] if len(sys.argv)>1 else '/home/user/rl/out/'
    import os; os.makedirs(D,exist_ok=True)
    ims=[to_img(compose(k)) for k in range(8)]
    CW,CH=W,H; BG=(58,62,66)
    sh=Image.new('RGBA',(CW*8,CH),(0,0,0,0))
    for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
    sh.save(f'{D}rilley_v1_andar_{CW}x{CH}.png')
    S=6
    pv=Image.new('RGB',(CW*S*4+8*5,(CH*S+8)*2+8),BG)
    for k,im in enumerate(ims):
        big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(CW*S+8),8+(k//4)*(CH*S+8)),big)
    pv.save(f'{D}rilley_v1_andar_previa_6x.png')
    fr=[]
    for im in ims:
        f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
        for x in range(CW*S):
            for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
        fr.append(f)
    fr[0].save(f'{D}rilley_v1_andar_6x.gif',save_all=True,append_images=fr[1:],duration=110,loop=0)
    print('ok')
