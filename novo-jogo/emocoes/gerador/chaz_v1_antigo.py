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

def triste():
    c=Cara(CORES)
    # olho da frente: palpebra caindo pro lado de fora (esquerda), iris olhando pra baixo
    c.h('s',23,25,29); c.h('o',23,30,33)
    c.h('s',24,24,26); c.h('o',24,27,29); c.h('w',24,30,32); c.p('o',(33,24))
    c.p('s',(23,25)); c.h('o',25,24,26); c.h('w',25,27,29); c.h('w',25,30,31); c.h('i',25,32,33)
    c.h('w',26,24,28); c.h('i',26,29,33)
    c.h('w',27,24,28); c.h('i',27,29,33)
    c.h('w',28,25,28); c.h('i',28,29,32)
    c.h('w',29,27,28); c.h('i',29,29,31)
    # olho de tras
    c.h('s',22,39,42); c.h('o',23,38,40); c.h('s',23,41,43)
    c.h('o',24,41,42); c.p('s',(43,24)); c.p('w',(39,24),(40,24))
    c.p('w',(39,25),(40,25)); c.p('i',(41,26),(42,26),(41,27),(42,27))
    # sobrancelha triste: ponta perto do nariz mais alta
    c.h('o',21,28,30); c.p('o',(31,20),(32,20))
    # lagrima no canto
    c.p('L',(25,30)); c.p('l',(25,31),(25,32))
    # boca pra baixo
    c.p('o',(35,32),(36,32),(34,33),(37,33))
    return c

def bravo():
    c=Cara(CORES)
    # sobrancelha/palpebra descendo pro nariz (lado direito do olho da frente)
    c.h('o',22,23,25)
    c.h('o',23,25,27); c.h('s',23,28,33)
    c.p('o',(24,24)); c.h('w',24,25,27); c.h('o',24,28,29); c.h('s',24,30,33); c.p('s',(34,24))
    c.h('w',25,24,29); c.h('o',25,30,31); c.h('s',25,32,33); c.p('s',(34,25))
    c.h('w',26,24,28); c.h('i',26,29,31); c.h('o',26,32,33)
    c.p('o',(26,22),(27,22),(28,23),(29,23),(30,24),(31,24),(32,25),(33,25))  # palpebra grossa
    # olho de tras: palpebra descendo pra esquerda (nariz)
    c.h('o',21,42,43)
    c.h('s',22,39,41); c.p('o',(42,22))
    c.h('s',23,38,40); c.h('o',23,41,43)
    c.p('s',(38,24)); c.h('o',24,39,40); c.p('w',(41,24)); c.p('i',(42,24))
    c.p('o',(38,25)); c.p('w',(39,25),(40,25))
    c.p('o',(41,22),(39,23),(40,23),(38,24))
    # dentes trincados
    c.h('o',31,34,37); c.p('o',(33,32),(38,32)); c.h('w',32,34,37)
    c.h('o',33,34,37)
    return c

def _olhos_arregalados(c, pupila_pequena):
    c=apagar_olhos(c)
    # olho da frente mais alto (comeca em y22)
    c.h('o',22,26,32)
    c.p('o',(25,23),(33,23)); c.h('w',23,26,32)
    c.p('o',(24,24),(34,24)); c.h('w',24,25,33)
    for y in (25,26,27):
        c.p('o',(23,y),(34,y)); c.h('w',y,24,33)
    c.p('o',(24,28),(33,28)); c.h('w',28,25,32)
    c.h('o',29,25,26); c.h('w',29,27,31); c.p('o',(32,29))
    c.h('o',30,27,31)
    # olho de tras mais alto
    c.h('o',21,39,42)
    c.p('o',(38,22),(43,22)); c.h('w',22,39,42)
    for y in (23,24,25,26):
        c.p('o',(38,y),(43,y)); c.h('w',y,39,42)
    c.p('o',(38,27),(42,27)); c.h('w',27,39,41)
    c.h('o',28,39,41)
    if pupila_pequena:
        c.r('i',30,25,31,26); c.p('P',(31,25))
        c.p('i',(41,24),(41,25)); c.p('P',(41,24))
    else:
        c.r('i',29,24,32,28); c.h('w',24,29,29); c.p('P',(31,25),(31,26),(30,26))
        c.r('i',41,23,42,26); c.p('P',(42,24),(42,25))
    return c

def surpreso():
    c=_olhos_arregalados(Cara(CORES), False)
    # boca em O
    c.h('s',32,35,36)
    c.h('o',31,35,36); c.p('o',(34,32),(37,32),(34,33),(37,33)); c.h('m',32,35,36); c.h('m',33,35,36); c.h('o',34,35,36)
    return c

def assustado():
    c=_olhos_arregalados(Cara(CORES), True)
    # boca tremida (zigue-zague)
    c.h('s',32,35,36)
    c.p('o',(34,32),(36,32),(33,33),(35,33),(37,33))
    # gota de suor
    c.p('l',(27,18)); c.p('l',(26,19),(28,19)); c.p('L',(27,19)); c.h('l',20,26,28); c.p('l',(27,21))
    return c

EMOCOES={'feliz':feliz,'triste':triste,'bravo':bravo,'assustado':assustado,'surpreso':surpreso}
