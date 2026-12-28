from PIL import Image; import numpy as np
P='/mnt/project-files/novo-jogo/personagens/'
im=np.array(Image.open(P+'chaz_v10_andar_52x64.png'))
COL={(40,48,218):'O',(14,10,34):'d',(26,28,150):'S',(131,80,232):'B',(242,226,232):'L',(238,232,200):'Y'}
def frames():
    F=[]
    for k in range(8):
        f=im[:,k*52:(k+1)*52]
        m=np.full((64,52),'.',dtype='<U1')
        for y in range(64):
            for x in range(52):
                p=f[y,x]
                if p[3]>0: m[y,x]=COL[tuple(int(v) for v in p[:3])]
        F.append(m)
    return F
