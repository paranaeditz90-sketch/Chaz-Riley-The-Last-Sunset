# Exporta folha 52x64, prévia 6x e gif 6x (mesmo formato do Chaz v10). Arg 2: nome base (ex. lm_v1_andar)
import sys, pickle, numpy as np
from PIL import Image
W_,NOME=sys.argv[1],sys.argv[2]
ims=pickle.load(open(f'{W_}/ims.pkl','rb'))
D='/mnt/project-files/novo-jogo/personagens/'
CW,CH=ims[0].size; BG=(58,62,66)
sh=Image.new('RGBA',(CW*len(ims),CH),(0,0,0,0))
for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
sh.save(f'{D}{NOME}_{CW}x{CH}.png')
S=6
pv=Image.new('RGB',(CW*S*4+8*5,(CH*S+8)*2+8),BG)
for k,im in enumerate(ims):
    big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(CW*S+8),8+(k//4)*(CH*S+8)),big)
pv.save(f'{D}{NOME}_previa_6x.png')
fr=[]
for im in ims:
    f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
    for x in range(CW*S):
        for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
    fr.append(f)
fr[0].save(f'{D}{NOME}_6x.gif',save_all=True,append_images=fr[1:],duration=110,loop=0)
A=[np.array(i)[...,3]>0 for i in ims]
print('diferença entre quadros seguidos:',[int((A[k]^A[(k+1)%len(A)]).sum()) for k in range(len(A))])
