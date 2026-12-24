# Andar da Frankie gerado no PixelLab (animate_image_pixminimax, job 521ac4f0) ajustado:
# cores na paleta do Gemini, cabeca fixa (a do quadro 0 = Gemini) com o sobe-desce do PixelLab.
import numpy as np
from PIL import Image
D='/mnt/project-files/novo-jogo/gemini_teste/frankie/'
PAL=[(40,19,35),(47,8,25),(85,52,46),(97,51,43),(140,50,32),(174,36,12),(191,168,184),(198,49,16),(237,233,241),(239,238,244)]
WHITE={(191,168,184),(237,233,241),(239,238,244)}
def rgb(p): return tuple(int(v) for v in p[:3])
def load(i): return np.array(Image.open(D+f'pixellab/bruto/frankie_pl_{i}.png').convert('RGBA'))
def topal(a):
    a=a.copy(); P=np.array(PAL)
    for y,x in zip(*np.where(a[:,:,3]>0)):
        d=((P-a[y,x,:3].astype(int))**2).sum(1); a[y,x,:3]=PAL[int(d.argmin())]; a[y,x,3]=255
    return a
def score(H,f,dx,dy):
    ys,xs=np.where(H[:,:,3]>0); s=0
    for y,x in zip(ys,xs):
        Y,X=y+dy,x+dx
        s+= np.abs(H[y,x,:3].astype(int)-f[Y,X,:3].astype(int)).sum() if f[Y,X,3] else 300
    return s/len(ys)
def ear_like(a,y,x):
    if not a[y,x,3] or rgb(a[y,x]) in WHITE: return False
    viz=[rgb(a[q,p]) for p,q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if 0<=p<64 and 0<=q<64 and a[q,p,3]]
    return not any(v in WHITE for v in viz)
CHIN=35
def clean(a):
    from collections import deque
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
        for y in range(64):
            for x in range(64):
                if a[y,x,3]:
                    n=sum(1 for i in (-1,0,1) for j in (-1,0,1) if (i or j) and 0<=x+i<64 and 0<=y+j<64 and a[y+j,x+i,3])
                    if n<=1: a[y,x]=0
    return a
f0=topal(load(0))
head=np.zeros_like(f0); head[:CHIN+1]=f0[:CHIN+1]
for y in range(CHIN+1,CHIN+4):
    for x in range(64):
        if ear_like(f0,y,x) and (x<22 or x>40): head[y,x]=f0[y,x]
out=[]
for i in range(8):
    f=topal(load(i))
    best=min((score(head,f,0,dy),dy) for dy in range(-2,3)); dy=best[1]
    g=f.copy(); g[:CHIN+1+dy]=0
    for y in range(CHIN+1+dy,CHIN+6+dy):
        for x in range(64):
            if ear_like(f,y,x) and (x<22 or x>40): g[y,x]=0
    h=np.zeros_like(head)
    if dy<0: h[:dy]=head[-dy:]
    elif dy>0: h[dy:]=head[:-dy]
    else: h=head
    for y in range(CHIN+1+dy,CHIN+5+dy):
        for x in range(18,27):
            if g[y,x,3] and rgb(g[y,x]) not in WHITE: g[y,x]=0
    # fecha o contorno do lado esquerdo do tronco
    for y in range(CHIN+1+dy,CHIN+7+dy):
        for x in range(18,34):
            if g[y,x,3] and rgb(g[y,x]) in WHITE:
                if not g[y,x-1,3]: g[y,x-1]=(40,19,35,255)
                break
    # restos vermelhos da orelha do PixelLab no ombro
    RED={(85,52,46),(97,51,43),(140,50,32),(174,36,12),(198,49,16)}
    for y in range(CHIN+1+dy,CHIN+9+dy):
        for x in range(24,64):
            if g[y,x,3] and rgb(g[y,x]) in RED:
                viz=[rgb(g[q,p]) for p,q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if g[q,p,3]]
                if any(v in WHITE for v in viz): g[y,x,:3]=(237,233,241)
                else: g[y,x]=0
    m=h[:,:,3]>0; g[m]=h[m]
    out.append(Image.fromarray(clean(g))); print(i,'dy',dy)
sheet=Image.new('RGBA',(64*8,64),(0,0,0,0))
for i,f in enumerate(out): sheet.paste(f,(i*64,0))
sheet.save(D+'frankie_pixellab_andar_8q.png')
big=[]
for f in out:
    bg=Image.new('RGBA',f.size,(60,64,72,255)); bg.alpha_composite(f)
    big.append(bg.resize((384,384),Image.NEAREST).convert('P',palette=Image.ADAPTIVE,colors=64))
big[0].save(D+'frankie_pixellab_andar_6x.gif',save_all=True,append_images=big[1:],duration=95,loop=0,disposal=2)
bg=Image.new('RGBA',sheet.size,(60,64,72,255)); bg.alpha_composite(sheet)
bg.resize((sheet.width*6,sheet.height*6),Image.NEAREST).save(D+'frankie_pixellab_andar_folha_6x.png')
# bruto (so cor) pra comparar
raw=[Image.open(D+f'pixellab/bruto/frankie_pl_{i}.png').convert('RGBA') for i in range(8)]
bigr=[]
for f in raw:
    bg=Image.new('RGBA',f.size,(60,64,72,255)); bg.alpha_composite(f)
    bigr.append(bg.resize((384,384),Image.NEAREST).convert('P',palette=Image.ADAPTIVE,colors=64))
bigr[0].save(D+'pixellab/frankie_pixellab_bruto_6x.gif',save_all=True,append_images=bigr[1:],duration=95,loop=0,disposal=2)
