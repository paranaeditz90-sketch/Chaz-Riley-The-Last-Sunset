# Previa: Chaz e LM (elenco) ao lado dos NPCs, mesma escala, chao marcado.
import sys
from PIL import Image, ImageDraw
REF='/mnt/project-files/novo-jogo/npcs/referencia/'
nomes=sys.argv[1].split(','); out=sys.argv[2]; esc=int(sys.argv[3]) if len(sys.argv)>3 else 5
ims=[Image.open(REF+'chaz_parado_q0.png'),Image.open(REF+'lm_parado_q0.png')]+[Image.open('/mnt/project-files/novo-jogo/npcs/sprites/'+n+'_parado.png') for n in nomes]
W=Image.new('RGBA',(52*len(ims)+8*(len(ims)-1),68),(214,222,232,255))
d=ImageDraw.Draw(W); d.rectangle((0,62,W.width,68),fill=(150,160,170,255))
for i,s in enumerate(ims): W.alpha_composite(s.convert('RGBA'),(60*i,0))
W.resize((W.width*esc,W.height*esc),Image.NEAREST).save(out)
