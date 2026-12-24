import pickle
from PIL import Image
ims=pickle.load(open('chaz4/ims.pkl','rb'))
D='/mnt/project-files/novo-jogo/personagens/'
CW,CH=ims[0].size
anims={'parado':[0,1],'correr':[2,3],'andar':[4,5,6,7]}
dur={'parado':450,'correr':120,'andar':140}
BG=(58,62,66)
for n,idx in anims.items():
    sh=Image.new('RGBA',(CW*len(idx),CH),(0,0,0,0))
    for i,k in enumerate(idx): sh.paste(ims[k],(i*CW,0))
    sh.save(f'{D}chaz_v4_{n}_{CW}x{CH}.png')
    S=6
    pv=Image.new('RGB',(CW*S*len(idx)+8*(len(idx)+1),CH*S+16),BG)
    for i,k in enumerate(idx):
        big=ims[k].resize((CW*S,CH*S),Image.NEAREST)
        pv.paste(big,(8+i*(CW*S+8),8),big)
    pv.save(f'{D}chaz_v4_{n}_previa_6x.png')
    fr=[]
    for k in idx:
        f=Image.new('RGB',(CW*S,CH*S),BG); big=ims[k].resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big); fr.append(f)
    fr[0].save(f'{D}chaz_v4_{n}_6x.gif',save_all=True,append_images=fr[1:],duration=dur[n],loop=0)
# visão geral: todos os 8 numa linha 6x
S=5
pv=Image.new('RGB',(CW*S*8+8*9,CH*S+16),BG)
for k in range(8):
    big=ims[k].resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+k*(CW*S+8),8),big)
pv.save(f'{D}chaz_v4_todos_5x.png')
# zoom no rosto (íris) 12x, quadro 0
face=ims[0].crop((8,4,40,28)).resize((32*12,24*12),Image.NEAREST)
f=Image.new('RGB',face.size,BG); f.paste(face,(0,0),face); f.save('chaz4/rosto0.png')
