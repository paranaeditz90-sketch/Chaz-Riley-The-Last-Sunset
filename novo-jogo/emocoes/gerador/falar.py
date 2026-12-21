# falar.py: bocas de fala (meio e aberta) por personagem. Antes de desenhar, a area da boca volta ao original.
from PIL import Image
from desenho import Cara
import importlib
CAIXA={'chaz':(33,31,38,34),'rilley':(33,30,38,33),'frankie':(32,31,38,33),'lm':(35,32,39,35)}
def _orig(nome, M):
    inv={v[:3]:k for k,v in M.CORES.items()}
    im=Image.open(f'/mnt/project-files/novo-jogo/jogo/assets/sprites/{nome}_parado.png').convert('RGBA')
    x0,y0,x1,y1=CAIXA[nome]; c=Cara(M.CORES)
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            p=im.getpixel((x,y))
            if p[3] and p[:3] in inv: c.p(inv[p[:3]],(x,y))
    return c
def bocas(nome):
    M=importlib.import_module(nome)
    base=_orig(nome,M)
    if nome=='frankie':
        base.p('w',(32,31),(36,31),(38,31),(33,32),(34,32),(35,32),(37,32))
    dy={'chaz':0,'rilley':-1,'frankie':-1,'lm':0}[nome]
    meio=base.copia(); ab=base.copia()
    if nome=='frankie':
        meio.h('o',31,34,37); meio.p('o',(34,32),(37,32)); meio.h('M',32,35,36); meio.h('o',33,35,36)
        ab.h('o',31,33,38); ab.p('o',(33,32),(38,32)); ab.p('M',(34,32),(37,32)); ab.h('t',32,35,36); ab.h('o',33,34,37)
    elif nome=='chaz':
        meio.h('o',32,34,37); meio.p('o',(34,33),(37,33)); meio.h('m',33,35,36); meio.h('o',34,35,36)
        ab.h('o',32,34,37); ab.p('o',(33,33),(38,33)); ab.h('m',33,34,37); ab.p('o',(34,34),(37,34)); ab.p('m',(35,34)); ab.p('t',(36,34))
    elif nome=='lm':
        meio.h('o',33,36,38); meio.p('o',(36,34),(38,34),(37,35)); meio.p('M',(37,34))
        ab.h('o',32,36,38); ab.p('o',(35,33),(39,33),(35,34),(39,34)); ab.h('M',33,36,38); ab.p('M',(36,34),(38,34)); ab.p('t',(37,34)); ab.h('o',35,36,38)
    else:
        meio.h('o',31,34,37); meio.p('o',(34,32),(37,32)); meio.h('m',32,35,36); meio.h('o',33,35,36)
        ab.h('o',31,34,37); ab.p('o',(33,32),(38,32)); ab.h('m',32,34,35); ab.h('t',32,36,37); ab.h('o',33,34,37)
    return {'fechada':base,'meio':meio,'aberta':ab}
