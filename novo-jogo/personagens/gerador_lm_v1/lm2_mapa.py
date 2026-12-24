# Cada célula vira uma letra da paleta (cor mais próxima).
import sys, numpy as np
W_=sys.argv[1]
F=np.load(f'{W_}/frames_raw.npy',allow_pickle=True)
REF={'M':(240,0,240),'m':(131,7,133),'O':(5,2,2),'o':(26,9,19),'D':(50,21,40),'S':(70,33,55),'s':(83,40,66),
     'B':(100,52,78),'b':(94,49,73),'c':(108,56,84),'L':(133,77,108),'l':(157,98,132),'Y':(240,200,223),'I':(170,96,175)}
keys=list(REF); R=np.array([REF[k] for k in keys],float)
maps=[]
for f in F:
    lab=((f[...,None,:]-R)**2).sum(-1).argmin(-1)
    m=np.array(keys)[lab]
    m[(m=='M')|(m=='m')]='.'
    for a,b in {'o':'O','s':'S','b':'B','c':'B'}.items(): m[m==a]=b
    maps.append(m)
A=np.empty(len(maps),dtype=object)
for i,m in enumerate(maps): A[i]=m
np.save(f'{W_}/mapas_raw.npy',A,allow_pickle=True)
if len(sys.argv)>2:
    for r in maps[int(sys.argv[2])]: print(''.join(r))
