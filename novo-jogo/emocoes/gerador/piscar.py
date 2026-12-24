# piscar.py: piscada que respeita a emocao (Rilley e Frankie).
# Antes, nos quadros de piscar o jogo mostrava o olho original do parado, entao a cara
# brava (ou triste...) virava o olho neutro meio fechado por 1 quadro e voltava.
# Agora: meio piscando = o olho da propria emocao com a palpebra descendo ate a metade;
# fechado = olho fechado do parado (pelo do quadro 13), mantendo o resto da cara (lagrima, gota, boca).
from PIL import Image
from offsets import quadro, S
from compor import OLHOS
from desenho import Cara
NOVA_PISCADA={'rilley','frankie'}
FECHADO=13            # quadro do parado com o olho todo fechado
DY_FECHADO=1          # quanto a cara desce nesse quadro (rostos.json parado[13])

def _bases(n):
    im=Image.open(S+n+'_parado.png').convert('RGBA')
    return quadro(im,0), quadro(im,FECHADO)

def _nova(cara):
    n=Cara(dict(cara.cores)); n.ops=dict(cara.ops); return n

def _cor(n, rgba):
    k=('#',)+tuple(rgba); n.cores[k]=tuple(rgba); return k

def _pelo(f13, x, y):
    Y=y+DY_FECHADO
    return f13.getpixel((x,Y)) if 0<=Y<64 else (0,0,0,0)

def meio(cara, nome):
    b0,f13=_bases(nome); comp=cara.aplicar(b0); n=_nova(cara)
    contorno=_cor(n, cara.cores['o'])
    for (a,b,c,d) in OLHOS[nome]:
        for x in range(a,c+1):
            col=[y for y in range(b,d+1) if comp.getpixel((x,y))[:3]!=_pelo(f13,x,y)[:3]]
            if not col: continue
            top,bot=min(col),max(col); L=top+(bot-top+1)//2
            for y in range(b,d+1):
                if y<L: p=_pelo(f13,x,y)
                elif y==L: p=None
                else: p=comp.getpixel((x,y))
                if p is None: n.ops[(x,y)]=contorno
                elif p[3]: n.ops[(x,y)]=_cor(n,p)
                else: n.ops.pop((x,y),None)
    return n

def fechado(cara, nome):
    b0,f13=_bases(nome); n=_nova(cara)
    for (a,b,c,d) in OLHOS[nome]:
        for x in range(a,c+1):
            for y in range(b,d+1):
                p=_pelo(f13,x,y)
                if p[3]: n.ops[(x,y)]=_cor(n,p)
                else: n.ops.pop((x,y),None)
    return n
