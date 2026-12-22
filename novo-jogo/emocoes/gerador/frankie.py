# frankie.py: as 5 emocoes da Frankie (olho sonolento de palpebra grossa e o normal dela)
from desenho import Cara
CORES={'o':(18,3,15,255),'r':(189,64,31,255),'R':(178,64,35,255),'W':(248,226,207,255),
       'w':(239,232,215,255),'k':(58,17,24,255),'m':(112,52,51,255),'e':(134,39,28,255),
       'M':(74,12,30,255),'t':(226,98,120,255),'b':(236,128,120,255),'l':(110,190,255,255),'L':(222,244,255,255)}

def apagar(c):
    c.r('r',21,23,29,28); c.h('R',23,30,30); c.h('R',24,30,30); c.r('W',30,25,30,28)
    c.r('R',37,23,42,27); c.h('R',28,39,42)
    # boca original volta a ser focinho
    c.p('w',(32,31),(36,31),(38,31),(33,32),(34,32),(35,32),(37,32))
    return c

def olhos_abertos(c, pupila_pequena=False):
    c.h('o',22,23,29)
    c.p('o',(22,23),(30,23)); c.h('W',23,23,29)
    for y in (24,25,26): c.p('o',(21,y),(30,y)); c.h('W',y,22,29)
    c.p('e',(22,27)); c.h('W',27,23,29); c.h('m',28,23,29)
    c.h('o',22,38,42)
    for y in (23,24,25,26): c.p('o',(37,y)); c.h('W',y,38,42)
    c.p('m',(37,27)); c.h('W',27,38,42); c.h('e',28,38,42)
    if pupila_pequena:
        c.r('k',27,24,28,25); c.p('k',(40,24),(40,25))
    else:
        c.r('k',26,23,28,27); c.r('k',29,24,29,26); c.p('W',(27,24))
        c.r('k',39,23,41,27); c.p('W',(40,24))
    return c

def palpebra(c, cols, grossa=2):
    # cols: x -> linha da palpebra; acima vira pelo, a palpebra fica grossa
    for x,y in cols.items():
        pelo='W' if x==30 else ('R' if x>=37 or x==30 else 'r')
        for yy in range(21 if x<37 else 22, y): c.p('R' if x==30 else pelo,(x,yy))
        for k in range(grossa): c.p('o',(x,y+k))
    return c

def feliz():
    c=apagar(Cara(CORES))
    c.h('o',24,24,27); c.h('o',23,24,27); c.p('o',(23,25),(28,25),(22,26),(29,26))
    c.h('o',24,39,41); c.h('o',23,39,41); c.p('o',(38,25),(42,25),(37,26))
    c.h('b',28,22,24); c.h('b',28,40,41)
    c.h('o',31,33,38); c.p('o',(33,32),(38,32)); c.p('M',(34,32),(37,32)); c.h('t',32,35,36); c.h('o',33,34,37)
    return c

def triste():
    c=olhos_abertos(apagar(Cara(CORES)))
    palpebra(c,{21:26,22:26,23:25,24:25,25:24,26:24,27:23,28:23,29:23,30:23})
    palpebra(c,{37:23,38:23,39:23,40:24,41:24,42:25})
    c.p('o',(26,21),(27,21),(28,20),(29,20))
    c.p('L',(22,29)); c.p('l',(22,30),(22,31))
    c.p('o',(34,32),(35,31),(36,31),(37,32))
    return c

def bravo():
    c=olhos_abertos(apagar(Cara(CORES)))
    palpebra(c,{21:23,22:23,23:23,24:24,25:24,26:25,27:25,28:26,29:26,30:26})
    palpebra(c,{37:25,38:25,39:24,40:24,41:23,42:23})
    c.h('o',31,33,37); c.p('o',(33,32),(37,32)); c.h('W',32,34,36); c.h('o',33,34,36)
    return c

def surpreso():
    c=olhos_abertos(apagar(Cara(CORES)))
    c.h('o',31,35,36); c.p('o',(34,32),(37,32)); c.h('M',32,35,36); c.h('o',33,35,36)
    return c

def assustado():
    c=Cara(CORES)                                          # os olhos do proprio parado: nada de caixa branca com pontinho
    c.p('w',(32,31),(36,31),(38,31),(33,32),(34,32),(35,32),(37,32))   # a boca original volta a ser focinho
    c.p('o',(33,32),(34,31),(35,32),(36,31),(37,32))
    c.p('l',(25,17)); c.p('l',(24,18),(26,18)); c.p('L',(25,18)); c.h('l',19,24,26); c.p('l',(25,20))
    return c

EMOCOES={'feliz':feliz,'triste':triste,'bravo':bravo,'assustado':assustado,'surpreso':surpreso}
