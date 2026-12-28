import pickle, numpy as np
from PIL import Image
ims=pickle.load(open('chaz10/ims.pkl','rb'))
D='/mnt/project-files/novo-jogo/personagens/'
CW,CH=ims[0].size; BG=(58,62,66)
sh=Image.new('RGBA',(CW*8,CH),(0,0,0,0))
for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
sh.save(f'{D}chaz_v10_andar_{CW}x{CH}.png')
S=6
pv=Image.new('RGB',(CW*S*4+8*5,(CH*S+8)*2+8),BG)
for k,im in enumerate(ims):
    big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(CW*S+8),8+(k//4)*(CH*S+8)),big)
pv.save(f'{D}chaz_v10_andar_previa_6x.png')
fr=[]
for im in ims:
    f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
    # linha do chão
    for x in range(CW*S):
        for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
    fr.append(f)
fr[0].save(f'{D}chaz_v10_andar_6x.gif',save_all=True,append_images=fr[1:],duration=110,loop=0)
A=[np.array(i)[...,3]>0 for i in ims]
print('diferença entre quadros seguidos:',[int((A[k]^A[(k+1)%8]).sum()) for k in range(8)])
H=[np.array(i)[:30] for i in ims]
