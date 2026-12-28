# Lê a tira do ChatGPT (fundo magenta), acha a grade de pixels (~5,4 px por célula) e tira a cor mediana de cada célula.
import sys, numpy as np
from PIL import Image
W_=sys.argv[1]  # pasta de trabalho
im=np.array(Image.open(f'{W_}/base.png').convert('RGB')).astype(float)
H,W,_=im.shape
r,g,b=im[...,0],im[...,1],im[...,2]
bg=(r>170)&(b>150)&(g<120)
def bounds(prof,gaps=(5,6)):
    n=len(prof); NEG=-1e18
    best=np.full(n,NEG); prev=np.full(n,-1); best[:7]=prof[:7]
    for i in range(n):
        if best[i]==NEG: continue
        for g_ in gaps:
            j=i+g_
            if j<n and best[i]+prof[j]>best[j]: best[j]=best[i]+prof[j]; prev[j]=i
    end=int(np.argmax(best[n-7:]))+n-7; out=[end]
    while prev[out[-1]]>=0: out.append(prev[out[-1]])
    return out[::-1]
col=(~bg).sum(0); on=col>3; segs=[];i=0
while i<W:
    if on[i]:
        j=i
        while j<W and on[j]: j+=1
        if j-i>40: segs.append((i,j))
        i=j
    else: i+=1
ys,_=np.where(~bg); Y0,Y1=ys.min()-8,ys.max()+8
frames=[]
for (a,bx) in segs:
    x0,x1=a-8,bx+8
    sub=im[Y0:Y1,x0:x1]
    d=np.abs(np.diff(sub,axis=0)).sum(2); yb=[Y0+1+v for v in bounds((d>90).sum(1).astype(float))]
    d=np.abs(np.diff(sub,axis=1)).sum(2); xb=[x0+1+v for v in bounds((d>90).sum(0).astype(float))]
    out=np.zeros((len(yb)-1,len(xb)-1,3))
    for j,(ya,yc) in enumerate(zip(yb,yb[1:])):
        for i,(xa,xc) in enumerate(zip(xb,xb[1:])):
            blk=im[ya+1:yc-1,xa+1:xc-1].reshape(-1,3)
            if len(blk)==0: blk=im[ya:yc,xa:xc].reshape(-1,3)
            out[j,i]=np.median(blk,0)
    print(a,'cel',out.shape[:2],'larg',np.bincount(np.diff(xb)),'alt',np.bincount(np.diff(yb)))
    frames.append(out)
A=np.empty(len(frames),dtype=object)
for i,f in enumerate(frames): A[i]=f
np.save(f'{W_}/frames_raw.npy',A,allow_pickle=True)
S=6; img=Image.new('RGB',(sum(f.shape[1]*S+S for f in frames),max(f.shape[0] for f in frames)*S),(30,30,30)); x=0
for f in frames:
    t=Image.fromarray(f.astype(np.uint8)).resize((f.shape[1]*S,f.shape[0]*S),Image.NEAREST); img.paste(t,(x,0)); x+=t.width+S
img.save(f'{W_}/raw_6x.png')
