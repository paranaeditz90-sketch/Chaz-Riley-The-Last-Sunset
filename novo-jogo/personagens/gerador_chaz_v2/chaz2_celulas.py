from PIL import Image
import numpy as np
im=np.array(Image.open('chaz2/base.jpg').convert('RGB')).astype(float)
def fit(sub,axis):
    d=np.abs(np.diff(sub,axis=axis)).sum(2)
    prof=(d>90).sum(0) if axis==1 else (d>90).sum(1)
    pos=np.arange(len(prof)); best=None
    for p in np.arange(8.8,9.7,0.01):
        z=(prof*np.exp(1j*2*np.pi*pos/p)).sum()
        c=abs(z)/max(1,prof.sum())
        if best is None or c>best[0]: best=(c,p,np.angle(z))
    c,p,ang=best
    b0=((-ang/(2*np.pi))*p)%p+1   # first boundary
    return p,b0,c
frames=[]
for cy in range(2):
    for cx in range(4):
        X0,Y0=cx*480,cy*540
        sub=im[Y0:Y0+540, X0:X0+480]
        px_,x0,cxq=fit(sub,1); py_,y0,cyq=fit(sub,0)
        nx=int((480-x0)//px_); ny=int((540-y0)//py_)
        out=np.zeros((ny,nx,3))
        for j in range(ny):
            for i in range(nx):
                ccx=x0+px_*(i+.5); ccy=y0+py_*(j+.5)
                blk=sub[int(ccy-2):int(ccy+3), int(ccx-2):int(ccx+3)].reshape(-1,3)
                out[j,i]=np.median(blk,0)
        print(cx,cy,round(px_,2),round(py_,2),round(cxq,2),round(cyq,2),nx,ny)
        frames.append(out)
np.save('chaz2/frames_raw.npy',np.array([f[:56,:50] for f in frames]))
W=max(f.shape[1] for f in frames); Hh=max(f.shape[0] for f in frames)
s=np.zeros((Hh,W*4,3)); s2=np.zeros((Hh*2,W*4,3))
for k,f in enumerate(frames):
    s2[(k//4)*Hh:(k//4)*Hh+f.shape[0], (k%4)*W:(k%4)*W+f.shape[1]]=f
Image.fromarray(s2.astype(np.uint8)).resize((W*4*6,Hh*2*6),Image.NEAREST).save('chaz2/celulas_6x.png')
