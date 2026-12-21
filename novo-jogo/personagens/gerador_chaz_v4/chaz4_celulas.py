from PIL import Image
import numpy as np
im=np.array(Image.open('chaz4/base.png').convert('RGB')).astype(float)
Hh,Ww,_=im.shape; print(Ww,Hh)
r,g,b=im[...,0],im[...,1],im[...,2]
bg=(g>r+40)&(g>b+20)
def fit(sub,axis):
    d=np.abs(np.diff(sub,axis=axis)).sum(2)
    prof=(d>90).sum(0) if axis==1 else (d>90).sum(1)
    pos=np.arange(len(prof)); best=None
    for p in np.arange(7.0,11.0,0.01):
        z=(prof*np.exp(1j*2*np.pi*pos/p)).sum(); c=abs(z)/max(1,prof.sum())
        if best is None or c>best[0]: best=(c,p,np.angle(z))
    c,p,ang=best
    return p,((-ang/(2*np.pi))*p)%p+1,c
cw=Ww/4; ch=Hh/2
frames=[]
for cy in range(2):
    for cx in range(4):
        X0,Y0=int(cx*cw),int(cy*ch)
        # recorte só do personagem (sem rótulo): bbox do não-verde acima do rótulo
        sub=im[Y0:int(Y0+ch*0.86), X0:int(X0+cw)]
        m=~bg[Y0:int(Y0+ch*0.86), X0:int(X0+cw)]
        ys,xs=np.where(m)
        y0,y1,x0,x1=ys.min()-12,ys.max()+12,xs.min()-12,xs.max()+12
        sub=sub[max(0,y0):y1, max(0,x0):x1]
        px_,ox,qx=fit(sub,1); py_,oy,qy=fit(sub,0)
        nx=int((sub.shape[1]-ox)//px_); ny=int((sub.shape[0]-oy)//py_)
        out=np.zeros((ny,nx,3))
        for j in range(ny):
            for i in range(nx):
                ccx=ox+px_*(i+.5); ccy=oy+py_*(j+.5)
                blk=sub[int(ccy-2):int(ccy+3), int(ccx-2):int(ccx+3)].reshape(-1,3)
                out[j,i]=np.median(blk,0)
        print(cx,cy,round(px_,2),round(py_,2),round(qx,2),round(qy,2),nx,ny)
        frames.append(out)
np.save('chaz4/frames_raw.npy',np.array(frames,dtype=object),allow_pickle=True)
pts=np.concatenate([f.reshape(-1,3) for f in frames])
rr,gg,bb=pts[:,0],pts[:,1],pts[:,2]
pts=pts[~((gg>rr+40)&(gg>bb+20))]
rng=np.random.default_rng(0); k=10
C=pts[rng.choice(len(pts),k,replace=False)]
for it in range(50):
    d=((pts[:,None,:]-C[None])**2).sum(2); lab=d.argmin(1)
    C=np.array([pts[lab==i].mean(0) if (lab==i).any() else C[i] for i in range(k)])
cnt=np.bincount(lab,minlength=k)
for c,n in sorted(zip(C.round().astype(int).tolist(),cnt),key=lambda t:-t[1]): print(c,n)
