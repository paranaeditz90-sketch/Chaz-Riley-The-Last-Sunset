# Parado do LM por codigo: base aprovada + respiracao (cabeca desce 1 px) + rabo balancando (cisalhamento vertical).
import numpy as np, math
from PIL import Image
B='/mnt/project-files/novo-jogo/gemini_teste/lm/andar_pixellab/lm_base_64x64.png'
D='/mnt/project-files/novo-jogo/gemini_teste/lm/parado_codigo/'
base=np.array(Image.open(B).convert('RGBA'))
CHIN=36; PIV=18
tail=np.zeros(base.shape[:2],bool); tail[39:54,:PIV]=True; tail&=base[:,:,3]>0
N=16
respira=[0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0]   # cabeca 1 px abaixo
out=[]
for i in range(N):
    k=round(2*math.sin(2*math.pi*i/8))
    f=base.copy()
    # rabo
    t=np.zeros_like(base); t[tail]=base[tail]; f[tail]=0
    ys,xs=np.where(tail)
    for y,x in zip(ys,xs):
        dy=-round(k*(PIV-x)/11); Y=y+dy
        if 0<=Y<64 and f[Y,x,3]==0: f[Y,x]=t[y,x]
    for y,x in zip(ys,xs):   # o rabo por cima do vazio, sem apagar corpo
        dy=-round(k*(PIV-x)/11); f[y+dy,x]=t[y,x]
    # respiracao
    if respira[i]:
        h=f[:CHIN+1].copy(); g=f.copy(); g[0]=0
        m=h[:,:,3]>0
        sub=g[1:CHIN+2]; sub[m]=h[m]; g[1:CHIN+2]=sub
        f=g
    out.append(f)
sheet=np.concatenate(out,1)
Image.fromarray(sheet).save(D+'lm_parado_16q_64.png')
BG=(205,205,215,255); fr=[]
for f in out:
    bg=Image.new('RGBA',(64,64),BG); bg.alpha_composite(Image.fromarray(f)); fr.append(bg.convert('RGB').resize((384,384),Image.NEAREST))
fr[0].save(D+'lm_parado_6x.gif',save_all=True,append_images=fr[1:],duration=150,loop=0)
bg=Image.new('RGBA',(64*N,64),BG); bg.alpha_composite(Image.fromarray(sheet)); bg.resize((64*N*4,256),Image.NEAREST).save('/tmp/lmr/parado.png')
