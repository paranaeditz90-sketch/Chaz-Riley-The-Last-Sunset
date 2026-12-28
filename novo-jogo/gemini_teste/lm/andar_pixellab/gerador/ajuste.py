import numpy as np
from PIL import Image
from collections import deque
D='/mnt/project-files/novo-jogo/gemini_teste/lm/andar_pixellab/'
base=np.array(Image.open(D+'lm_base_64x64.png').convert('RGBA'))
PAL=np.array(sorted(set(map(tuple,base[base[:,:,3]>0][:,:3]))))
def topal(a):
    a=a.copy(); m=a[:,:,3]>0
    px=a[m][:,:3].astype(int)
    d=((px[:,None,:]-PAL[None])**2).sum(2).argmin(1)
    a[m,:3]=PAL[d]; a[m,3]=255; a[~m]=0
    return a
def load(i): return np.array(Image.open(D+f'bruto/lm_pl_{i}.png').convert('RGBA'))
CHIN=36
head=np.zeros_like(base); head[:CHIN+1]=base[:CHIN+1]
def shift(a,dx,dy):
    b=np.zeros_like(a)
    ys,xs=np.where(a[:,:,3]>0)
    Y,X=ys+dy,xs+dx; ok=(Y>=0)&(Y<64)&(X>=0)&(X<64)
    b[Y[ok],X[ok]]=a[ys[ok],xs[ok]]; return b
def score(f,dx,dy):
    h=shift(head,dx,dy); m=h[:,:,3]>0
    fa=f[m]; ha=h[m]
    s=np.where(fa[:,3]>0, np.abs(fa[:,:3].astype(int)-ha[:,:3].astype(int)).sum(1), 300)
    # penalize frame head pixels not covered
    fm=(f[:,:,3]>0); fm[CHIN+1+dy+1:]=False
    extra=(fm & ~m).sum()*150
    return s.mean()+extra/m.sum()
def clean(a):
    seen=np.zeros(a.shape[:2],bool)
    for sy,sx in zip(*np.where(a[:,:,3]>0)):
        if seen[sy,sx]: continue
        comp=[];q=deque([(sy,sx)]);seen[sy,sx]=True
        while q:
            y,x=q.popleft();comp.append((y,x))
            for j in (-1,0,1):
                for i in (-1,0,1):
                    Y,X=y+j,x+i
                    if 0<=Y<64 and 0<=X<64 and not seen[Y,X] and a[Y,X,3]: seen[Y,X]=True;q.append((Y,X))
        if len(comp)<15:
            for y,x in comp: a[y,x]=0
    for _ in range(2):
        al=a[:,:,3]>0
        p=np.pad(al,1)
        n=sum(np.roll(np.roll(p,j,0),i,1) for j in (-1,0,1) for i in (-1,0,1) if i or j)[1:-1,1:-1]
        a[al&(n<=1)]=0
    return a
out=[];info=[]
for i in range(8):
    f=topal(load(i))
    best=min((score(f,dx,dy),dx,dy) for dx in range(-3,4) for dy in range(-3,3))
    _,dx,dy=best
    g=f.copy(); g[:CHIN+1+dy]=0
    h=shift(head,dx,dy)
    m=h[:,:,3]>0; g[m]=h[m]
    g=shift(g,-dx,0)   # cabeça fixa na horizontal (andar no lugar)
    g=clean(g)
    out.append(g); info.append((i,dx,dy,round(best[0],1)))
print(info)
sheet=np.concatenate(out,1)
Image.fromarray(sheet).save(D+'lm_pixellab_andar_8q.png')
np.save('/tmp/lm/out.npy',np.array(out))
