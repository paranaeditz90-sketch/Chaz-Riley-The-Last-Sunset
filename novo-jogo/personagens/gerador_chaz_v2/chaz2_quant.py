from PIL import Image
import numpy as np
F=np.load('chaz2/frames_raw.npy')  # 8,56,50,3
r,g,b=F[...,0],F[...,1],F[...,2]
bg=(g>140)&(g>r+50)&(g>b+40)
pts=F[~bg].reshape(-1,3)
# kmeans
rng=np.random.default_rng(0); k=9
C=pts[rng.choice(len(pts),k,replace=False)]
for it in range(40):
    d=((pts[:,None,:]-C[None])**2).sum(2); lab=d.argmin(1)
    C=np.array([pts[lab==i].mean(0) if (lab==i).any() else C[i] for i in range(k)])
cnt=np.bincount(lab,minlength=k)
for c,n in sorted(zip(C.round().astype(int).tolist(),cnt),key=lambda t:-t[1]): print(c,n)
np.save('chaz2/centros.npy',C)
