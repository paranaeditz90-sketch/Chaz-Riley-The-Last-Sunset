from PIL import Image
import numpy as np
F=np.load('chaz5/frames_raw.npy',allow_pickle=True)
REF={'M':(240,0,240),'O':(3,2,33),'D':(19,5,77),'S':(19,15,129),'s':(23,22,166),'b':(23,25,197),'B':(38,43,225),'h':(45,56,225),'H':(52,66,224),
     'I':(131,80,232),'Y':(242,221,232),'P':(123,8,151)}
keys=list(REF); R=np.array([REF[k] for k in keys],float)
maps=[]
for f in F:
    f=f.astype(float)
    lab=((f[...,None,:]-R)**2).sum(-1).argmin(-1)
    m=np.array(keys)[lab]
    m[m=='M']='.'
    maps.append(m)
A=np.empty(len(maps),dtype=object)
for i,m in enumerate(maps): A[i]=m
np.save('chaz5/mapas_raw.npy',A,allow_pickle=True)
PAL={'.':(58,62,66),**{k:v for k,v in REF.items() if k!='M'}}
S=6; w=max(m.shape[1] for m in maps); h=max(m.shape[0] for m in maps)
img=Image.new('RGB',(8*(w*S+S),h*S),(30,30,30))
for k,m in enumerate(maps):
    t=Image.new('RGB',(m.shape[1],m.shape[0]))
    for y in range(m.shape[0]):
        for x in range(m.shape[1]): t.putpixel((x,y),PAL[m[y,x]])
    img.paste(t.resize((m.shape[1]*S,m.shape[0]*S),Image.NEAREST),(k*(w*S+S),0))
img.save('chaz5/mapas_6x.png')
from collections import Counter
print(Counter(''.join(''.join(r) for r in maps[0])))
