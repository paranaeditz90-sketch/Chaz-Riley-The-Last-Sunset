from PIL import Image
import numpy as np
im=np.array(Image.open('chaz6/base.png').convert('RGB')).astype(float)
H,W,_=im.shape
r,g,b=im[...,0],im[...,1],im[...,2]
bg=(r>170)&(b>150)&(g<120)
def bounds(prof,gaps=(7,8),bonus=0.0):
    n=len(prof); NEG=-1e18
    best=np.full(n,NEG); prev=np.full(n,-1)
    best[:9]=prof[:9]
    for i in range(n):
        if best[i]==NEG: continue
        for g_ in gaps:
            j=i+g_
            if j<n and best[i]+prof[j]>best[j]: best[j]=best[i]+prof[j]; prev[j]=i
    end=int(np.argmax(best[n-9:]))+n-9
    out=[end]
    while prev[out[-1]]>=0: out.append(prev[out[-1]])
    return out[::-1]
d=np.abs(np.diff(im,axis=0)).sum(2); prof=(d>90).sum(1).astype(float)
yb=bounds(prof)  # global vertical boundaries
col=(~bg).sum(0); on=col>3; segs=[];i=0
while i<W:
    if on[i]:
        j=i
        while j<W and on[j]: j+=1
        if j-i>40: segs.append((i,j))
        i=j
    else: i+=1
frames=[]
ys,_=np.where(~bg); Y0,Y1=ys.min()-8,ys.max()+8
ycells=[(a,c) for a,c in zip(yb,yb[1:]) if a>=Y0 and c<=Y1]
for (a,bx) in segs:
    x0,x1=a-8,bx+8
    sub=im[Y0:Y1,x0:x1]
    d=np.abs(np.diff(sub,axis=1)).sum(2); prof=(d>90).sum(0).astype(float)
    xb=[x0+1+v for v in bounds(prof)]
    xcells=list(zip(xb,xb[1:]))
    out=np.zeros((len(ycells),len(xcells),3))
    for j,(ya,yc) in enumerate(ycells):
        for i,(xa,xc) in enumerate(xcells):
            blk=im[ya+1:yc,xa+1:xc].reshape(-1,3) if (yc-ya>2 and xc-xa>2) else im[ya:yc,xa:xc].reshape(-1,3)
            out[j,i]=np.median(blk,0)
    gx=np.diff(xb); print(a,'larguras',np.bincount(gx),'cel',out.shape[:2])
    frames.append(out)
print('alturas',np.bincount(np.diff([c[0] for c in ycells])))
A=np.empty(len(frames),dtype=object)
for i,f in enumerate(frames): A[i]=f
np.save('chaz6/frames_raw.npy',A,allow_pickle=True)
