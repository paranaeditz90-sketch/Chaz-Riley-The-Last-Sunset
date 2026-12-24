# novas.py: as emocoes de atuacao das cenas, "panico" e "chorando", e o "assustado" que se le de longe.
# Panico: olho arregalado e redondo, iris encolhida e PARADA, sobrancelha em pe, boca aberta. Nao pisca. A 2a coluna e a mesma cara
#   com o queixo batendo (so o canto da boca, 1 px). O LM viu a iris tremer e achou vesgo (23/12/2026): iris nunca mexe sozinha.
#   Quem treme e a cabeca inteira, e desce uma gota de suor frio pela tempora (SUOR: x, de, ate); os dois em sistemas/rostos.js.
# Chorando: palpebra caida, agua no olho e as lagrimas descendo ate o queixo. A 2a coluna e de olho fechado (o soluco).
# Assustado: a mesma iris do neutro (licao do Chaz), o olho mais aberto e a sobrancelha de aflicao. Nada de caixa branca com pontinho.
# LAGRIMAS diz por onde cada lagrima desce (x, de, ate): o jogo faz a gota correr por ali (vai pro rostos.json).
import importlib
from desenho import Cara

SOMBRA_P={'chaz':(70,34,150,255),'rilley':(70,34,150,255),'lm':(37,26,32,255),'frankie':(58,17,24,255)}
LAGRIMAS={'chaz':[[25,30,34],[41,30,33]],'rilley':[[25,29,33],[39,28,32]],'lm':[[26,31,35],[42,31,34]],'frankie':[[24,28,33],[40,28,32]]}
SUOR={'chaz':[20,13,27],'rilley':[19,13,26],'lm':[21,15,29],'frankie':[18,11,26]}

def _mapa(c, x0, y0, linhas):
    for j,l in enumerate(linhas):
        for i,ch in enumerate(l):
            if ch!='.': c.ops[(x0+i,y0+j)]=ch
    return c

def _cara(n):
    M=importlib.import_module(n); c=Cara(dict(M.CORES)); c.cores['Q']=SOMBRA_P[n]; return M,c

def _limpa(n, M, c):
    """olhos e boca do parado viram pelo, pra desenhar por cima"""
    if n in ('chaz','rilley'): M.apagar_olhos(c)
    elif n=='frankie': M.apagar(c)
    else: M.boca_limpa(c); c.r('a',24,24,35,31); c.r('a',39,24,44,31)
    if n=='chaz': c.h('s',32,35,36)
    if n=='rilley': c.h('s',31,35,36)
    return c

# ------------------------------------------------------------------ panico
PANICO={
 'chaz':dict(perto=(23,20,['...oooooo...','.oowwwwwwoo.','.owwwwwwwwo.','owwwwwwwwwwo','owwwwwwwwwwo','owwwwwwwwwwo','owwwwwwwwwwo','owwwwwwwwwwo','.owwwwwwwwo.','.oowwwwwwoo.','...oooooo...']),
             longe=(38,20,['..ooo.','.owwwo','owwwwo','owwwwo','owwwwo','owwwwo','owwwwo','owwwwo','.owwo.','..oo..']),
             iris=(29,24),iris2=(41,24),sobr=[(28,18),(29,18),(30,17),(31,17),(32,16)],boca=(33,31)),
 'rilley':dict(perto=(22,21,['...oooooo...','.oowwwwwwoo.','.owwwwwwwwo.','owwwwwwwwwwo','owwwwwwwwwwo','owwwwwwwwwwo','.owwwwwwwwo.','.oowwwwwwoo.','...oooooo...']),
             longe=(37,22,['.oooo.','owwwwo','owwwwo','owwwwo','owwwwo','owwwo.','.ooo..']),
             iris=(28,24),iris2=(40,24),sobr=[(24,19),(25,19),(26,18),(27,18),(28,18)],extra=[('o',21,24),('o',20,23)],boca=(33,30)),
 'lm':dict(perto=(24,21,['...oooooo...','.ookkkkkkoo.','.okkkkkkkko.','okkkkkkkkkko','okkkkkkkkkko','okkkkkkkkkko','okkkkkkkkkko','okkkkkkkkkko','.okkkkkkkko.','.ookkkkkkoo.','...oooooo...']),
             longe=(39,22,['..ooo.','.okkko','okkkko','okkkko','okkkko','okkkko','okkkko','.okko.','..oo..']),
             iris=(30,25),iris2=(42,25),sobr=[(27,19),(28,19),(29,18),(30,18),(31,17)],boca=(35,32)),
 'frankie':dict(perto=(21,18,['..oooooo..','.oooooooo.','.oWWWWWWo.','oWWWWWWWWo','oWWWWWWWWo','oWWWWWWWWo','oWWWWWWWWo','oWWWWWWWWo','.oWWWWWWo.','.mWWWWWWm.','..mmmmmm..']),
             longe=(37,19,['.ooooo','oWWWWW','oWWWWW','oWWWWW','oWWWWW','oWWWWW','oWWWWW','mWWWWW','.eeeee']),
             iris=(26,22),iris2=(40,22),sobr=[],boca=(32,31)),
}
IRIS=['iii','iQi','iii']; IRIS2=['ii','Qi','ii']
def panico(n, treme=False):
    M,c=_cara(n); _limpa(n,M,c); P=PANICO[n]
    if n=='frankie':   # sobrancelha dela sobe junto
        c.h('r',18,26,28); c.h('R',18,38,39); c.h('e',15,26,28); c.h('e',16,24,25); c.h('e',16,38,39); c.h('e',17,40,41)
    _mapa(c,*P['perto']); _mapa(c,*P['longe'])
    if n=='frankie': _mapa(c,*P['iris'],['Wkk','kkk','kkk']); _mapa(c,*P['iris2'],['Wk','kk','kk'])
    else: _mapa(c,*P['iris'],IRIS); _mapa(c,*P['iris2'],IRIS2)
    for p in P['sobr']: c.p('o',p)
    for k,x,y in P.get('extra',[]): c.p(k,(x,y))
    boca={'chaz':['..oo..','.ommo.','ommmmo','oooooo'],'rilley':['..oo..','.ommo.','ommmmo','.oooo.'],
          'lm':['.ooo.','oMMMo','oMMMo','ooooo'],'frankie':['..oooo.','.oMMMMo','.oooooo']}[n]
    if treme:
        boca={'chaz':['..oo..','.ommoo','ommmo.','ooooo.'],'rilley':['..oo..','.ommoo','ommmo.','.ooo..'],
              'lm':['.ooo.','oMMMo','oMMo.','oooo.'],'frankie':['..oooo.','.oMMMo.','.ooooo.']}[n]
    return _mapa(c,P['boca'][0],P['boca'][1],boca)

# ------------------------------------------------------------------ chorando
CHORO={   # o olho fechado do soluco: risco que cai pros lados; e a boca
 'chaz':dict(fecha=[(24,26),(25,27),(26,28),(27,28),(28,28),(29,28),(30,28),(31,28),(32,27),(33,26)],fecha2=[(38,26),(39,27),(40,27),(41,27),(42,26)],
             sobr=[(26,21),(27,20),(28,20),(29,19),(30,19)],sobr2=[(38,19),(39,20)],boca=(33,32,['.oooo.','o....o'])),
 'rilley':dict(fecha=[(22,26),(23,27),(24,27),(25,28),(26,28),(27,28),(28,28),(29,28),(30,28),(31,27),(32,26)],fecha2=[(37,26),(38,27),(39,27),(40,27),(41,26)],
             sobr=[(25,22),(26,21),(27,21),(28,20),(29,20)],sobr2=[],boca=(33,31,['.oooo.','o....o'])),
 'lm':dict(fecha=[(25,27),(26,28),(27,29),(28,29),(29,29),(30,29),(31,29),(32,29),(33,28),(34,27)],fecha2=[(39,27),(40,28),(41,29),(42,29),(43,28)],
             sobr=[(27,22),(28,21),(29,21),(30,20),(31,20)],sobr2=[],boca=(35,32,['.ooo.','o...o'])),
 'frankie':dict(fecha=[(21,25),(22,26),(23,27),(24,27),(25,27),(26,27),(27,27),(28,26),(29,25),(22,25),(28,25),(23,26),(27,26),(24,26),(25,26),(26,26)],fecha2=[(37,25),(38,26),(39,26),(40,26),(41,26),(42,25)],
             sobr=[(25,21),(26,20),(27,20),(28,19),(29,19)],sobr2=[],boca=(32,31,['..oooo.','.o....o'])),
}
def _lagrimas(n, c):
    for k,(x,y0,y1) in enumerate(LAGRIMAS[n]):
        for y in range(y0,y1+1):
            c.p('Z',(x,y))
            if k==0: c.p('Y',(x+1,y))
        c.p('Y',(x,y0))
    return c
def chorando(n, fechado=False):
    M,c=_cara(n); c.cores['Y']=(222,244,255,255); c.cores['Z']=(110,190,255,255); K=CHORO[n]
    if fechado:
        _limpa(n,M,c)
        for p in K['fecha']+K['fecha2']: c.p('h' if n=='lm' else 'o',p)   # no LM o traco vai claro (como nas caretas): preto some no pelo
    else:
        t=M.triste(); c.ops=dict(t.ops)
        for p in [p for p,k in c.ops.items() if t.cores[k][:3] in ((110,190,255),(222,244,255))]: del c.ops[p]   # sai a lagrima parada do triste
        # agua na beira do olho
        agua={'chaz':[(25,28),(26,28),(27,29),(28,29),(40,28),(41,28)],'rilley':[(26,28),(27,28),(28,28),(38,27),(39,27)],
              'lm':[(26,29),(27,29),(28,30),(29,30),(41,30),(42,30)],'frankie':[(23,27),(24,27),(25,27),(26,27),(39,27),(40,27)]}[n]
        for p in agua: c.p('Z',p)
        c.p('Y',agua[1]); c.p('Y',agua[-1])
    if n=='chaz': c.h('s',32,33,38); c.h('s',33,33,38)
    elif n=='rilley': c.h('s',31,33,38); c.h('s',32,33,38)
    elif n=='lm': M.boca_limpa(c)
    else:
        for y in (31,32,33): c.h('w',y,32,38)
    if fechado:
        for p in K['sobr']+K['sobr2']: c.p('o',p)
    elif n=='frankie': c.h('r',18,26,28); c.h('r',19,24,25)
    _mapa(c,K['boca'][0],K['boca'][1],K['boca'][2])
    return _lagrimas(n,c)

# ------------------------------------------------------------------ assustado
def assustado(n):
    M=importlib.import_module(n)
    if n in ('chaz','lm'):
        c=M.assustado()
        s={'chaz':[(26,20),(27,20),(28,19),(29,19),(30,18),(31,18)],'lm':[(27,21),(28,21),(29,20),(30,20),(31,19),(32,19)]}[n]
        for p in s: c.p('o',p)
        for p in [q for q,k in c.ops.items() if c.cores[k][:3] in ((110,190,255),(222,244,255))]: del c.ops[p]
        gota=(25,13) if n=='chaz' else (23,16)
    else:
        c=M._arregalados(Cara(dict(M.CORES)),False) if n=='rilley' else M.olhos_abertos(M.apagar(Cara(dict(M.CORES))))
        if n=='rilley': c.p('o',(25,21),(26,21),(27,20),(28,20),(29,19),(30,19)); c.h('s',31,35,36); c.p('o',(34,31),(36,31),(33,32),(35,32),(37,32))
        else: c.h('r',18,26,28); c.h('r',19,24,25); c.p('o',(25,20),(26,20),(27,20),(28,19),(29,19)); c.p('o',(33,32),(34,31),(35,32),(36,31),(37,32))
        gota=(22,16) if n=='rilley' else (22,14)
    c.cores['Y']=(222,244,255,255); c.cores['Z']=(110,190,255,255)
    x,y=gota   # gota de suor maior, escorrendo na testa
    c.p('Z',(x,y),(x,y+1),(x-1,y+2),(x+1,y+2),(x-1,y+3),(x,y+3),(x+1,y+3),(x,y+4)); c.p('Y',(x,y+2),(x-1,y+3))
    return c
