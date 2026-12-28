# lm.py: as 5 emocoes do LM (olho emburrado de palpebra clara em cima e iris roxa), pixel a pixel.
# Licao do Chaz: a iris fica igual a do neutro; muda palpebra, sobrancelha, brilho e boca.
from desenho import Cara
CORES={'o':(16,10,21,255),'a':(56,39,47,255),'d':(58,42,49,255),'f':(37,26,32,255),
       'h':(212,184,193,255),'k':(245,227,233,255),'n':(249,232,238,255),'i':(146,109,162,255),
       'l':(189,153,202,255),'m':(185,149,201,255),'M':(74,12,44,255),'t':(226,98,146,255),
       'b':(122,62,84,255),'w':(245,227,233,255),'c':(110,190,255,255),'C':(222,244,255,255)}
# olho da frente: contorno de cima y24 x26..34, branco x25..29, iris x30..34; olho de tras x40..43
# boca neutra: risco escuro y33 x36..38 (y32 x35..39 e pelo um tom mais claro)

def boca_limpa(c):
    c.h('d',32,35,39); c.h('a',33,36,38); c.p('a',(35,33),(39,33)); c.h('a',34,35,39)
    return c

def abrir(c):
    # palpebra clara (h) vira branco: o olho fica menos emburrado
    for x in range(25,30): c.p('k',(x,25),(x,26))
    return c

def subir(c):
    # contorno de cima 1 px mais alto, com uma linha de branco no lugar (iris igual)
    c.h('o',23,27,33); c.p('o',(26,24),(34,24)); c.h('k',24,27,29); c.h('i',24,30,33)
    c.h('o',23,41,44); c.p('o',(40,24)); c.h('i',24,41,43); c.p('o',(44,24))
    return c

def feliz():
    c=boca_limpa(abrir(Cara(CORES)))
    # olho em arco: o meio do contorno sobe 1 px
    c.h('o',23,28,32); c.p('k',(28,24),(29,24)); c.h('i',24,30,32)
    c.h('o',23,41,43); c.h('i',24,41,43)
    # bochecha corada
    c.h('b',32,27,29); c.h('b',32,42,43)
    # sorriso aberto
    c.h('o',32,35,39); c.p('o',(35,33),(39,33)); c.p('M',(36,33)); c.h('t',33,37,38); c.h('o',34,36,38)
    return c

def triste():
    c=boca_limpa(Cara(CORES))
    # palpebra caindo pro lado de fora (frente: esquerda, tras: direita)
    c.h('o',25,25,28); c.p('o',(25,26),(26,26)); c.p('h',(29,25))
    c.h('o',25,43,44)
    # sobrancelha: ponta perto do nariz mais alta
    c.h('o',22,27,29); c.p('o',(30,21),(31,21))
    c.p('o',(41,21),(42,21)); c.h('o',22,43,44)
    # lagrima
    c.p('C',(26,31)); c.p('c',(26,32),(26,33))
    # boca pra baixo
    c.h('o',32,36,38); c.p('o',(35,33),(39,33))
    return c

def bravo():
    c=boca_limpa(Cara(CORES))
    # palpebra grossa descendo pro nariz (frente: direita, tras: esquerda)
    c.h('o',25,31,34); c.p('o',(33,26),(34,26))
    c.p('o',(40,25),(41,25))
    # sobrancelha brava
    c.h('o',22,27,29); c.h('o',23,30,33)
    c.h('o',23,39,41); c.h('o',22,42,44)
    # dentes trincados
    c.h('o',31,35,39); c.p('o',(35,32),(39,32)); c.h('w',32,36,38); c.h('o',33,35,39)
    return c

def surpreso():
    c=boca_limpa(subir(abrir(Cara(CORES))))
    # boca em O
    c.h('o',31,36,37); c.p('o',(35,32),(38,32),(35,33),(38,33)); c.h('M',32,36,37); c.h('M',33,36,37); c.h('o',34,36,37)
    return c

def assustado():
    c=subir(abrir(Cara(CORES)))
    # brilho a mais no olho (olho tremendo)
    c.p('n',(31,27),(41,27))
    # boca: fica a neutra do LM (pedido do LM, 20/12)
    # gota de suor
    c.p('c',(27,18)); c.p('c',(26,19),(28,19)); c.p('C',(27,19)); c.h('c',20,26,28); c.p('c',(27,21))
    return c

EMOCOES={'feliz':feliz,'triste':triste,'bravo':bravo,'assustado':assustado,'surpreso':surpreso}
