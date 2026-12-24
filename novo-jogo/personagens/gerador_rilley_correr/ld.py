from PIL import Image; import numpy as np
COL={(40,48,218):'O',(14,10,34):'d',(26,28,150):'S',(131,80,232):'B',(242,226,232):'L',(238,232,200):'Y'}
def load(p):
    im=np.array(Image.open(p).convert('RGBA')); n=im.shape[1]//52; F=[]
    for k in range(n):
        f=im[:,k*52:(k+1)*52]; m=np.full((64,52),'.',dtype='<U1')
        for y in range(64):
            for x in range(52):
                if f[y,x,3]: m[y,x]=COL[tuple(int(v) for v in f[y,x,:3])]
        F.append(m)
    return F
