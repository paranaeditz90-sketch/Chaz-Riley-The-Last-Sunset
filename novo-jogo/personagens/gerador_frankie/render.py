# gera tudo da Frankie em personagens/frankie/
import sys, numpy as np
from PIL import Image
import andar, parado
from base import img, W, H, P
OUT=sys.argv[1] if len(sys.argv)>1 else P+'personagens/frankie/'
BG=(58,62,66); CH=(90,96,100); S=6
def folha(ims,nome):
    sh=Image.new('RGBA',(W*len(ims),H),(0,0,0,0))
    for i,im in enumerate(ims): sh.paste(im,(i*W,0))
    sh.save(OUT+nome); return sh
def quadro6(srcs,gap=24):
    f=Image.new('RGB',(W*S*len(srcs)+gap*(len(srcs)-1),H*S),BG)
    for j,src in enumerate(srcs):
        big=src.resize((W*S,H*S),Image.NEAREST); f.paste(big,(j*(W*S+gap),0),big)
    for y in range((H-1)*S,(H-1)*S+2):
        for x in range(f.width): f.putpixel((x,y),CH)
    return f
def gif(frames,nome,ms):
    frames[0].save(OUT+nome,save_all=True,append_images=frames[1:],duration=ms,loop=0)
def previa(ims,nome,cols):
    rows=(len(ims)+cols-1)//cols
    pv=Image.new('RGB',(W*S*cols+8*(cols+1),(H*S+8)*rows+8),BG)
    for k,im in enumerate(ims):
        big=im.resize((W*S,H*S),Image.NEAREST); pv.paste(big,(8+(k%cols)*(W*S+8),8+(k//cols)*(H*S+8)),big)
    pv.save(OUT+nome)
def corta(sheet,k): return sheet.crop((k*W,0,(k+1)*W,H))
A=[img(m) for m in andar.quadros()]
Pd=[img(m) for m in parado.quadros()[0]]
folha(A,'frankie_andar_52x64.png'); folha(Pd,'frankie_parado_52x64.png')
gif([quadro6([im]) for im in A],'frankie_andar_6x.gif',110)
gif([quadro6([im]) for im in Pd],'frankie_parado_6x.gif',150)
previa(A,'frankie_andar_previa_6x.png',4); previa(Pd,'frankie_parado_previa_6x.png',8)
chz=Image.open(P+'jogo/assets/sprites/chaz_andar.png').convert('RGBA')
ril=Image.open(P+'jogo/assets/sprites/rilley_andar.png').convert('RGBA')
chp=Image.open(P+'jogo/assets/sprites/chaz_parado.png').convert('RGBA')
rip=Image.open(P+'jogo/assets/sprites/rilley_parado.png').convert('RGBA')
gif([quadro6([corta(chz,k),corta(ril,k),A[k]]) for k in range(8)],'chaz_rilley_frankie_andar_6x.gif',110)
gif([quadro6([corta(chp,k),corta(rip,(k+7)%16),Pd[k]]) for k in range(16)],'chaz_rilley_frankie_parado_6x.gif',150)
quadro6([corta(chz,0),corta(ril,0),A[0]]).save(OUT+'chaz_rilley_frankie_lado_a_lado_6x.png')
# tamanho de jogo (2x) no chão, pra ver o conjunto
g=Image.new('RGB',(W*3*2+40,H*2+8),BG)
for j,src in enumerate((corta(chp,0),corta(rip,7),Pd[0])):
    big=src.resize((W*2,H*2),Image.NEAREST); g.paste(big,(10+j*(W*2+10),4),big)
g.save(OUT+'chaz_rilley_frankie_tamanho_jogo_2x.png')
print('ok')
