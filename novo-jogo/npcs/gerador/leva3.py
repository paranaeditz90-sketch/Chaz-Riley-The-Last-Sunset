# Leva 3: LM (âncora de traço, não muda) + panda e caramelo feitos a partir do URSO aprovado (já em 3/4 e com focinho).
from PIL import Image
import colorsys
U=Image.open('/mnt/project-files/novo-jogo/npcs/sprites/urso_parado.png').convert('RGBA')
LM=Image.open('/mnt/project-files/novo-jogo/npcs/referencia/lm_parado_q0.png').convert('RGBA')
def mapear(im,f):
    im=im.copy(); p=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=p[x,y]
            if a: p[x,y]=f(r,g,b)+(255,)
    return im
def lum(r,g,b): return (0.3*r+0.59*g+0.11*b)/255
def panda(r,g,b):
    L=lum(r,g,b)
    if L<0.2: return (r,g,b)              # contorno e olho ficam
    t=min(1,(L-0.2)/0.45)
    v=int(190+60*t); return (v,v,max(0,v-8))
def caramelo(r,g,b):
    h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
    if v<0.2: return (r,g,b)
    h=0.085; s=min(1,s*1.1); v=min(1,v*1.35)
    return tuple(int(c*255) for c in colorsys.hsv_to_rgb(h,s,v))
P=mapear(U,panda); C=mapear(U,caramelo)
G=Image.new('RGBA',(192,64),(0,0,0,0))
G.paste(LM,(6,0)); G.paste(P,(64+6,0)); G.paste(C,(128+6,0))
G.save('/mnt/project-files/novo-jogo/npcs/base/grade_leva3.png'); G.save('/tmp/w/g3.png',optimize=True)
B=Image.new('RGBA',G.size,(235,235,240,255)); B.alpha_composite(G); B.resize((960,320),Image.NEAREST).save('/tmp/w/g3_5x.png')
