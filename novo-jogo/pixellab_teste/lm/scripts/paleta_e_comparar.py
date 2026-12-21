# Mapeia os resultados do PixelLab pra paleta do LM (8 cores do lm_v4) e monta a comparação.
from PIL import Image, ImageDraw
import numpy as np
D='/mnt/project-files/novo-jogo/pixellab_teste/lm/'
PAL=np.array([(16,8,14),(50,21,40),(72,34,57),(101,52,79),(133,77,108),(168,96,176),(238,186,214),(240,204,224)],float)
def mapa(src,dst):
    a=np.array(Image.open(D+src).convert('RGBA')).astype(float)
    out=np.zeros(a.shape,np.uint8)
    m=a[...,3]>=128
    d=((a[...,None,:3]-PAL[None,None])**2).sum(-1)
    out[...,:3]=PAL[d.argmin(-1)].astype(np.uint8); out[...,3]=np.where(m,255,0)
    Image.fromarray(out).save(D+dst); return Image.fromarray(out)
A=Image.open(D+'lm_base_codigo_64x64.png').convert('RGBA')
B=mapa('pixen_edit_bruto_64x64.png','opcaoB_gordinho_paleta_64x64.png')
C=mapa('pixen_edit2_bruto_64x64.png','opcaoC_rabo_fofo_paleta_64x64.png')
Dd=mapa('pixflux_bruto_64x64.png','opcaoD_pixflux_paleta_64x64.png')
chaz=Image.open('/mnt/project-files/novo-jogo/pixellab_teste/chaz_correr/chaz_base_olho_novo_64x64.png').convert('RGBA')
S=5; BG=(58,62,66)
nomes=['Chaz (referencia)','A: atual (codigo)','B: gordinho','C: rabo fofo','D: quase igual']
ims=[chaz,A,B,C,Dd]
W=Image.new('RGB',(len(ims)*(64*S+16)+16,64*S+40),BG); dr=ImageDraw.Draw(W)
for i,(n,im) in enumerate(zip(nomes,ims)):
    x=16+i*(64*S+16); big=im.resize((64*S,64*S),Image.NEAREST); W.paste(big,(x,30),big)
    dr.text((x,8),n,fill=(230,230,230))
    dr.line([(x,30+63*S),(x+64*S,30+63*S)],fill=(90,96,100),width=2)
W.save(D+'lm_opcoes_5x.png')
# tamanho de jogo (2x) lado a lado com o Chaz
G=Image.new('RGB',(len(ims)*(64*2+8)+8,64*2+16),(120,160,200))
for i,im in enumerate(ims):
    big=im.resize((128,128),Image.NEAREST); G.paste(big,(8+i*136,8),big)
G.save(D+'lm_opcoes_tamanho_jogo_2x.png')
print('ok')
