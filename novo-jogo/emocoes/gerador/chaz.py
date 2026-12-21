# chaz.py: as 5 emocoes do Chaz (e do Rilley, que tem cara parecida) feitas pixel a pixel
from desenho import Cara
CORES={'o':(14,10,34,255),'s':(40,48,218,255),'d':(26,28,150,255),'w':(242,226,232,255),
       'i':(131,80,232,255),'P':(70,34,150,255),'m':(74,12,44,255),'t':(226,98,146,255),
       'b':(150,84,214,255),'l':(110,190,255,255),'L':(222,244,255,255)}

def apagar_olhos(c):
    c.r('s',23,23,34,30)      # olho da frente
    c.r('s',37,22,43,29)      # olho de tras
    return c

def feliz():
    c=apagar_olhos(Cara(CORES))
    # olhos fechados em arco (^ ^)
    c.h('o',24,26,31); c.p('o',(25,25),(32,25),(24,26),(33,26))
    c.h('o',24,39,41); c.p('o',(38,25),(42,25),(37,26))
    # bochecha corada
    c.h('b',28,25,27); c.h('b',27,40,41)
    # boca aberta sorrindo
    c.h('o',32,34,37); c.p('o',(34,33),(37,33)); c.p('m',(35,33)); c.p('t',(36,33)); c.h('o',34,35,36)
    return c

from PIL import Image
_INV={v[:3]:k for k,v in CORES.items()}
def _orig():
    im=Image.open('/mnt/project-files/novo-jogo/jogo/assets/sprites/chaz_parado.png').convert('RGBA')
    d={}
    for y in range(18,34):
        for x in range(20,47):
            p=im.getpixel((x,y))
            if p[3]: d[(x,y)]=_INV.get(p[:3])
    return d
O=_orig()
# olho neutro novo: frente x23..34 y23..30, tras x38..43 y22..29

def _subir_olhos(c):
    # olho 1px mais alto: so o contorno de cima sobe e entra uma linha de branco; a iris fica igual ao neutro
    for x in range(23,35):
        c.p(O[(x,23)],(x,22)); c.p('w' if O[(x,24)]=='i' else O[(x,24)],(x,23))
    for x in range(38,44):
        c.p(O[(x,22)],(x,21)); c.p(O[(x,23)],(x,22)); c.p('w' if O[(x,24)]=='i' else O[(x,24)],(x,23))
    return c

def triste():
    c=Cara(CORES)
    # palpebra caindo pro lado de fora: frente (esquerda) e tras (direita)
    c.h('s',23,25,28); c.p('o',(24,24),(25,24)); c.h('o',24,26,28); c.p('s',(24,24),(25,24)); c.p('o',(25,25),(26,25)); c.p('s',(24,25))
    c.h('o',23,29,33)
    c.h('s',23,41,43); c.h('o',24,41,43); c.h('o',23,38,40)
    # sobrancelha triste: ponta perto do nariz mais alta
    c.h('o',21,28,30); c.p('o',(31,20),(32,20))
    # lagrima no canto
    c.p('L',(24,30)); c.p('l',(24,31),(24,32))
    # boca pra baixo
    c.p('o',(35,32),(36,32),(34,33),(37,33))
    return c

def bravo():
    c=Cara(CORES)
    # palpebra grossa descendo pro nariz (frente: direita / tras: esquerda)
    c.h('o',22,26,28)
    c.h('o',23,25,31); c.h('s',23,32,33)
    c.h('o',24,30,33)
    c.h('o',22,42,43)
    c.h('o',23,40,43); c.h('s',23,38,39)
    c.h('o',24,38,41)
    # dentes trincados
    c.h('o',31,34,37); c.p('o',(33,32),(38,32)); c.h('w',32,34,37)
    c.h('o',33,34,37)
    return c

def surpreso():
    c=_subir_olhos(Cara(CORES))
    # boca em O
    c.h('s',32,35,36)
    c.h('o',31,35,36); c.p('o',(34,32),(37,32),(34,33),(37,33)); c.h('m',32,35,36); c.h('m',33,35,36); c.h('o',34,35,36)
    return c

def assustado():
    c=_subir_olhos(Cara(CORES))
    # boca tremida (zigue-zague)
    c.h('s',32,35,36)
    c.p('o',(34,32),(36,32),(33,33),(35,33),(37,33))
    # gota de suor
    c.p('l',(27,18)); c.p('l',(26,19),(28,19)); c.p('L',(27,19)); c.h('l',20,26,28); c.p('l',(27,21))
    return c

EMOCOES={'feliz':feliz,'triste':triste,'bravo':bravo,'assustado':assustado,'surpreso':surpreso}
