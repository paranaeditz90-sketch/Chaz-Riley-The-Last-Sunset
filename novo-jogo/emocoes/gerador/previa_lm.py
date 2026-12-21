# previa_lm.py: previa das emocoes do LM (parado e andando) sem mexer no jogo nem no exportar.
import sys
sys.path.insert(0, __file__.rsplit('/',1)[0])
import offsets, compor
from PIL import Image
offsets.CAIXA['lm']=(24,22,46,35); compor.OLHOS['lm']=[(24,21,35,31),(38,21,45,31)]
from compor import folha
D='/mnt/project-files/novo-jogo/emocoes/'
EM=['neutro','feliz','triste','bravo','assustado','surpreso']
S=offsets.S; BG=(205,205,215,255)
fol={}
for tipo in ['parado','andar','correr']:
    base=Image.open(S+f'lm_{tipo}.png').convert('RGBA')
    fol[tipo]={'neutro':base}
    for e in EM[1:]:
        im,info=folha('lm',tipo,e); fol[tipo][e]=im
        if e=='feliz': print(tipo,[(i['dx'],i['dy'],i['pisca']) for i in info])
# folha 6x: parado quadro 0 de cada emocao
row=Image.new('RGBA',(52*6,64),BG)
for j,e in enumerate(EM): row.alpha_composite(fol['parado'][e].crop((0,0,52,64)),(j*52,0))
row.resize((row.width*6,row.height*6),Image.NEAREST).save(D+'lm_emocoes_6x.png')
# gif 4x: 6 emocoes lado a lado, parado (16 q) e depois andando (8 q x2)
frames=[]
seq=[('parado',i,0.15) for i in range(16)]+[('andar',i%8,0.11) for i in range(16)]
for tipo,i,_ in seq:
    f=Image.new('RGBA',(52*6,64),BG)
    for j,e in enumerate(EM): f.alpha_composite(fol[tipo][e].crop((i*52,0,i*52+52,64)),(j*52,0))
    frames.append(f.convert('RGB').resize((f.width*4,f.height*4),Image.NEAREST))
frames[0].save(D+'lm_emocoes_4x.gif',save_all=True,append_images=frames[1:],duration=[int(t*1000) for _,_,t in seq],loop=0)
print('ok')
