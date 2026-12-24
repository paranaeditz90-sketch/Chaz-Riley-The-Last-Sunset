from PIL import Image; import numpy as np, sys
a=np.array(Image.open('in/cabeca.png').convert('RGB')).astype(float)
seeds={'.':(255,0,255),'O':(142,16,40),'S':(88,6,28),'d':(8,0,4),'L':(250,232,208),'B':(135,55,205)}
keys=list(seeds); C=np.array([seeds[k] for k in keys],float)
for it in range(4):
    d=((a[:,:,None,:]-C[None,None])**2).sum(-1); lab=d.argmin(-1)
    for i in range(len(keys)):
        if (lab==i).any(): C[i]=a[lab==i].mean(0)
print({k:tuple(int(v) for v in C[i]) for i,k in enumerate(keys)})
np.save('in/lab.npy',lab)
