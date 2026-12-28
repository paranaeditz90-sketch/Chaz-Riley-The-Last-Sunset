# gifs.py: previa animada (parado em cima, andar embaixo) com neutro + 5 emocoes lado a lado
import sys
sys.path.insert(0, __file__.rsplit('/',1)[0])
from PIL import Image, ImageDraw
from compor import folha
from offsets import S
EMO=['feliz','triste','bravo','assustado','surpreso']
def gif(nome, saida, esc=4):
    linhas=[]
    for tipo in ('parado','andar'):
        neutro=Image.open(S+f'{nome}_{tipo}.png').convert('RGBA')
        linhas.append([neutro]+[folha(nome,tipo,e)[0] for e in EMO])
    W=52*esc; H=64*esc; cab=18
    quadros=[]
    for t in range(16):
        f=Image.new('RGBA',(6*W,2*(H+cab)),(58,58,66,255)); d=ImageDraw.Draw(f)
        for r,lin in enumerate(linhas):
            n=lin[0].width//52
            q=t % n if r==0 else (t//2) % n
            for c,fol in enumerate(lin):
                im=fol.crop((q*52,0,q*52+52,64)).resize((W,H),Image.NEAREST)
                f.alpha_composite(im,(c*W,r*(H+cab)+cab))
                d.text((c*W+6,r*(H+cab)+3),(['neutro']+EMO)[c]+(' (parado)' if r==0 else ' (andando)'),fill=(235,235,235))
        quadros.append(f.convert('P',palette=Image.ADAPTIVE,colors=255))
    quadros[0].save(saida,save_all=True,append_images=quadros[1:],duration=150,loop=0,disposal=2)
if __name__=='__main__':
    gif(sys.argv[1],sys.argv[2])
