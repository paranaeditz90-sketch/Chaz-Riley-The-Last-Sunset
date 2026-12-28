import numpy as np, sys
from PIL import Image
from collections import deque
B='/mnt/project-files/novo-jogo/gemini_teste/lm/andar_pixellab/'
D='/mnt/project-files/novo-jogo/gemini_teste/lm/correr_pixellab/'
base=np.array(Image.open(B+'lm_base_64x64.png').convert('RGBA'))
PAL=np.array(sorted(set(map(tuple,base[base[:,:,3]>0][:,:3]))))
def topal(a):
    a=a.copy(); m=a[:,:,3]>0
    px=a[m][:,:3].astype(int)
    d=((px[:,None,:]-PAL[None])**2).sum(2).argmin(1)
    a[m,:3]=PAL[d]; a[m,3]=255; a[~m]=0
    return a
def load(i): return np.array(Image.open(D+f'bruto/lm_pl_{i}.png').convert('RGBA'))
def shift(a,dx,dy):
    b=np.zeros_like(a); ys,xs=np.where(a[:,:,3]>0)
    Y,X=ys+dy,xs+dx; ok=(Y>=0)&(Y<64)&(X>=0)&(X<64)
    b[Y[ok],X[ok]]=a[ys[ok],xs[ok]]; return b
MODE=sys.argv[1]
patch=np.zeros_like(base)
if MODE=='cabeca': patch[:37]=base[:37]
else:
    y0,y1,x0,x1=[int(v) for v in sys.argv[2:6]]
    patch[y0:y1+1,x0:x1+1]=base[y0:y1+1,x0:x1+1]
def score(f,dx,dy):
    h=shift(patch,dx,dy); m=h[:,:,3]>0
    fa=f[m]; ha=h[m]
    return np.where(fa[:,3]>0, np.abs(fa[:,:3].astype(int)-ha[:,:3].astype(int)).sum(1), 300).mean()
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
        al=a[:,:,3]>0; p=np.pad(al,1)
        n=sum(np.roll(np.roll(p,j,0),i,1) for j in (-1,0,1) for i in (-1,0,1) if i or j)[1:-1,1:-1]
        a[al&(n<=1)]=0
    return a
idx=[int(v) for v in sys.argv[-1].split(',')]
out=[];info=[]
for i in idx:
    f=topal(load(i))
    s,dx,dy=min((score(f,dx,dy),dx,dy) for dx in range(-3,10) for dy in range(-4,4))
    g=f.copy()
    if MODE=='cabeca': g[:37+dy]=0
    h=shift(patch,dx,dy); m=h[:,:,3]>0; g[m]=h[m]
    g=shift(g,-dx,0); g=clean(g)
    out.append(g); info.append((i,dx,dy,round(s,1)))
print(info)
np.save(f'/tmp/lmr/{MODE}.npy',np.array(out))
bg=np.zeros((64,64*len(out),4),np.uint8); bg[:]=(205,205,215,255)
s=np.concatenate(out,1); bg=np.where(s[:,:,3:]>0,s,bg)
Image.fromarray(bg).resize((64*len(out)*4,256),0).save(f'/tmp/lmr/{MODE}.png')
