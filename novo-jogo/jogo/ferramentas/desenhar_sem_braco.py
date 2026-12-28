#!/usr/bin/env python3
# Folhas SEM BRACO, usadas so enquanto o personagem segura uma arma (o braco de verdade e desenhado por codigo do ombro
# ate a arma: sistemas/armas_arte.js, "bracos"). Sai de parado/andar/correr/pulo:
#   <id>_<folha>_arma1.png  sem o braco de perto (arma de uma mao: o braco de longe continua o do sprite)
#   <id>_<folha>_arma2.png  sem os dois bracos (arma de duas maos)
# Uso: python3 ferramentas/desenhar_sem_braco.py     (precisa de Pillow; depois rode construir.py)
#
# Chaz, Rilley e Frankie tem o MESMO corpo em outras cores, entao uma receita por quadro serve pros tres.
# Receita (colunas contadas a partir da coluna X0 = 6 do quadro, linhas do quadro):
#   perto[linha] = (a, c, e): de a ate c-1 some o braco (aparece o que esta atras: rabo, orelha ou nada);
#                             de c ate e-1 vira pelo do tronco (cobre a linha que separava o braco)
#   longe[linha] = (f, g): de f ate g-1 some o braco de longe
#   fonte: coluna de onde sai a cor do que esta atras do braco (o rabo continua ate o corpo)
#   tres: poe o "3" (ou a mancha do Frankie) inteiro de volta no peito, deslocado (dx, dy) do lugar dele no quadro parado
# O contorno sai sozinho: todo pixel apagado que encosta no pelo do tronco vira contorno.
import os
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
QL, QA = 52, 64

def faixa(d):   # {(37, 44): v} -> {37: v, ..., 44: v}
    r = {}
    for k, v in d.items():
        for y in (range(k[0], k[1] + 1) if isinstance(k, tuple) else (k,)): r[y] = v
    return r
def desce(R, dy):
    r = dict(R); mv = lambda d: {y + dy: v for y, v in d.items()}
    for k in ('perto', 'longe'): r[k] = mv(R.get(k, {}))
    if R.get('tres'): r['tres'] = (R['tres'][0], R['tres'][1] + dy)
    return r
def receita(perto, longe=None, fonte=9, fonte2=33, tres=None):
    return {'perto': faixa(perto), 'longe': faixa(longe or {}), 'fonte': fonte, 'fonte2': fonte2, 'tres': tres}

IDLE = receita({36: (12, 14, 14), 37: (11, 14, 19), 38: (9, 14, 19), (39, 41): (8, 14, 19), (42, 44): (8, 15, 19), 45: (8, 16, 17), 46: (8, 13, 13), 47: (8, 12, 12)},
               {(37, 41): (28, 33), (42, 46): (27, 33)}, fonte=7)
ANDAR = [
    receita({(37, 41): (10, 14, 20), (42, 45): (10, 15, 18), (46, 47): (10, 16, 17), 48: (10, 13, 13), 49: (10, 14, 14)},
            {(38, 46): (28, 33), 47: (27, 33), 48: (26, 33)}),
    receita({(38, 44): (11, 15, 19), (45, 47): (11, 16, 19), 48: (11, 17, 19), 49: (11, 16, 16)},
            {(39, 44): (29, 35), (45, 48): (28, 35), (49, 50): (29, 35)}, fonte=10, fonte2=35),
    receita({(38, 44): (9, 16, 19), (45, 47): (9, 17, 18), 48: (9, 16, 16)},
            {(37, 46): (28, 34), (47, 48): (27, 34)}, fonte=8, fonte2=34),
    IDLE,
    receita({(37, 41): (10, 16, 20), (42, 43): (10, 16, 19), (44, 45): (10, 17, 19), (46, 48): (10, 18, 19), 49: (10, 15, 15)},
            {(39, 45): (29, 37), (46, 47): (28, 37), (48, 49): (27, 37)}, fonte2=37),
    receita({(39, 41): (10, 16, 20), (42, 46): (10, 16, 19), (47, 49): (10, 17, 18)},
            {(39, 44): (29, 36), (45, 46): (28, 36), (47, 48): (28, 36), 49: (26, 36)}, fonte2=36),
    receita({(39, 42): (11, 16, 20), (43, 45): (11, 16, 19), (46, 47): (11, 17, 19), 48: (11, 17, 18), 49: (11, 17, 18)},
            {(38, 45): (29, 38), (46, 47): (27, 38)}, fonte=10, fonte2=38),
    receita({(39, 44): (10, 16, 19), (45, 49): (10, 17, 19)},
            {(39, 46): (29, 38), (47, 49): (28, 38)}, fonte2=38),
]
CORRER0 = receita({(38, 43): (15, 15, 23), (44, 46): (15, 15, 23), (47, 48): (14, 14, 24)})
CORRER1 = receita({(37, 45): (17, 17, 28), 46: (17, 17, 26)}, {}, tres=(0, 0))
CORRER1['tira'] = faixa({(38, 42): (28, 32)})
CORRER2 = receita({(35, 42): (17, 17, 29), 43: (17, 17, 28)}, {}, tres=(1, -2))
CORRER2['tira'] = faixa({(35, 42): (29, 35)})
CORRER3 = desce(CORRER2, 1); CORRER3['tira'] = faixa({(36, 43): (29, 35)})
CORRER4 = receita({(37, 46): (17, 17, 28), 47: (17, 17, 26), 48: (17, 17, 24)}, {}, tres=(0, 1))
CORRER4['tira'] = faixa({(39, 45): (28, 32)})
CORRER5 = receita({(38, 43): (15, 15, 23), (44, 48): (15, 15, 24)}, {(40, 45): (29, 33), (46, 47): (28, 33)})
CORRER6 = receita({36: (13, 15, 15), 37: (12, 15, 19), 38: (11, 15, 19), (39, 44): (11, 16, 20), 45: (11, 16, 19)},
                  {(37, 41): (29, 36), 42: (28, 36), (43, 45): (28, 36)}, fonte=10, fonte2=36)
CORRER7 = receita({35: (8, 15, 15), (36, 41): (8, 15, 19), (42, 43): (8, 15, 17)},
                  {(35, 41): (29, 38), 42: (29, 38)}, fonte=7, fonte2=38)
CORRER7['peito'] = {41: (23, 28)}
PULO1 = desce(CORRER3, -1); PULO1['tira'] = faixa({(35, 42): (29, 35)})
FOLHAS = {
    'parado': [IDLE] * 16,
    'andar': ANDAR,
    'correr': [CORRER0, CORRER1, CORRER2, CORRER3, CORRER4, CORRER5, CORRER6, CORRER7],
    'pulo': [desce(IDLE, 3), PULO1, CORRER2, desce(CORRER0, 1), desce(IDLE, 2)],
}
# LM: corpo proprio (parado, andar e correr; ele nao tem folha de pulo)
LM_IDLE = receita({(38, 39): (15, 19, 24), 40: (14, 19, 24), (41, 45): (13, 19, 24), (46, 47): (13, 19, 23), 48: (13, 19, 22), 49: (14, 18, 21), 50: (14, 17, 19)},
                  {(38, 43): (33, 41), (44, 49): (34, 41)}, fonte=12, fonte2=42)

def lm(perto, longe, fonte, tres=None, tira=None, peito=None):   # mesma receita, com as colunas contadas direto no quadro (sem X0)
    m = lambda d: faixa({k: tuple(v - 4 for v in t) for k, t in (d or {}).items()})
    return {'perto': m(perto), 'longe': m(longe), 'fonte': fonte - 4, 'fonte2': 46, 'tres': tres, 'tira': m(tira), 'peito': m(peito)}
LM_ANDAR = [
    desce(LM_IDLE, 1),
    lm({(40, 50): (21, 23, 30), (51, 52): (23, 23, 30)}, {(40, 50): (37, 42)}, 19),
    lm({(38, 45): (22, 23, 30), (46, 50): (22, 23, 33), (51, 52): (24, 24, 31)}, {(44, 50): (36, 40)}, 20),
    lm({(37, 42): (23, 24, 31), (43, 50): (23, 24, 33)}, {(43, 49): (36, 40)}, 21),
    lm({(38, 43): (22, 23, 31), (44, 50): (22, 23, 33), 51: (25, 25, 33)}, {(44, 50): (36, 40)}, 21),
    lm({(39, 44): (21, 23, 31), (45, 49): (20, 23, 33), (50, 51): (23, 23, 33)}, {(40, 51): (37, 42)}, 19),
    lm({38: (20, 23, 28), (39, 50): (18, 23, 28), 51: (23, 23, 27)}, {(38, 50): (37, 43)}, 17),
    lm({37: (20, 23, 28), (38, 49): (17, 23, 28), 50: (17, 22, 26)}, {(37, 48): (37, 45)}, 16),
]
LM_CORRER = [
    lm({(38, 48): (25, 25, 31)}, {}, 20),
    lm({(38, 48): (25, 25, 34)}, {}, 20, tres=(-1, 0)),
    lm({40: (26, 26, 34), (41, 48): (25, 25, 36)}, {}, 20, tres=(0, 2), tira={(41, 46): (36, 39)}, peito={41: (31, 32)}),
    lm({(40, 48): (25, 25, 34)}, {}, 20, tres=(-1, 2)),
    lm({(38, 48): (25, 25, 34)}, {(42, 48): (35, 39)}, 19),
    lm({(37, 46): (16, 23, 28), (47, 48): (18, 24, 28)}, {(38, 45): (36, 45)}, 15),
    lm({(39, 47): (17, 23, 28), (48, 49): (18, 24, 28)}, {(39, 46): (36, 47)}, 16),
    lm({(38, 46): (16, 23, 28), (47, 49): (17, 24, 28)}, {(39, 47): (36, 46)}, 15),
]

PERS = {   # x0 da receita, cor do pelo do tronco, sombra, contorno e o que conta como pelo
    'chaz': dict(x0=6, folhas=FOLHAS), 'rilley': dict(x0=6, folhas=FOLHAS), 'frankie': dict(x0=6, folhas=FOLHAS, estreito=1),
    'lm': dict(x0=4, folhas={'parado': [LM_IDLE] * 16, 'andar': LM_ANDAR, 'correr': LM_CORRER}),
}
lum = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]

def cores(im):   # pelo = cor mais comum no meio do tronco; contorno = a mais escura que mais aparece
    cont = {}
    for y in range(40, 60):
        for x in range(20, 34):
            p = im.getpixel((x, y))
            if p[3] > 200: cont[p] = cont.get(p, 0) + 1
    ordem = sorted(cont, key=cont.get, reverse=True)
    escuro = min(ordem[:3], key=lum)
    pelo = next(c for c in ordem if c != escuro)
    return pelo, escuro
def marca(p, pelo, contorno):   # e o "3" / a mancha do peito?
    return p[3] > 200 and (p[0], p[1], p[2]) != pelo[:3] and ((abs(p[0] - 238) < 6 and abs(p[2] - 200) < 8 and p[1] > 215) or (p[2] > p[0] + 20 and p[1] > 130) or p[:3] == (202, 163, 175))

def fazer(quem, folha, R, im, q, dois, pelo, contorno, parado0):
    x0 = PERS[quem]['x0']
    o = im.crop((q * QL, 0, q * QL + QL, QA)); n = o.copy()
    P, N = o.load(), n.load()
    sumiu, tronco = set(), set()
    def atras(x, y, fx):   # o que aparece no lugar do braco
        p = P[fx, y]
        if p[3] <= 128: return (0, 0, 0, 0)
        esc = lambda yy: P[fx, yy][3] > 128 and lum(P[fx, yy]) <= lum(contorno) + 6
        return (0, 0, 0, 0) if esc(y) and esc(y - 1) and esc(y + 1) else p   # linha grossa (vao entre a orelha e o rabo): so a borda dela
    for y, (a, c, e) in R['perto'].items():
        for i in range(a, c): N[x0 + i, y] = atras(x0 + i, y, x0 + R['fonte']); sumiu.add((x0 + i, y))
        for i in range(c, e):
            if not marca(P[x0 + i, y], pelo, contorno): N[x0 + i, y] = pelo
            tronco.add((x0 + i, y))
    for y, (c, e) in R.get('peito', {}).items():
        for i in range(c, e): N[x0 + i, y] = pelo
    tiras = dict(R.get('tira', {}))   # correndo com o braco na frente do peito: o que sobrava pra fora do tronco e do braco de perto
    if tiras:
        for y, (f, g) in tiras.items():
            for x in range(x0 + f, x0 + g):
                fx = x0 + g
                N[x, y] = P[fx, y] if P[fx, y][3] > 128 else (0, 0, 0, 0); sumiu.add((x, y))
    if dois:
        for y, (f, g) in R['longe'].items():
            for x in range(x0 + f - PERS[quem].get('estreito', 0), x0 + g):
                fx = x0 + R['fonte2']
                N[x, y] = P[fx, y] if P[fx, y][3] > 128 else (0, 0, 0, 0); sumiu.add((x, y))
    if R.get('tres'):
        dx, dy = R['tres']; ref = parado0.load()
        for y in range(36, 44):
            for x in range(26, 35):
                if marca(ref[x, y], pelo, contorno): N[x + dx, y + dy] = ref[x, y]
    # contorno: pixel apagado encostado no pelo do tronco
    ehPelo = lambda x, y: (x, y) not in sumiu and N[x, y][3] > 128 and lum(N[x, y]) > lum(contorno) + 6
    for x, y in list(sumiu):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            xx, yy = x + dx, y + dy
            lado = (xx > x) == (x < 26 + 4)   # o tronco fica pra dentro
            if dy == 0 and not lado: continue
            if 0 <= xx < QL and ehPelo(xx, yy) and (dy == 0 or (18 <= x <= 38 and yy > 35)): N[x, y] = contorno; break
    # pontinhos escuros soltos no meio do tronco (sobras da linha do braco)
    escuro = lambda x, y: N[x, y][3] > 128 and lum(N[x, y]) <= lum(contorno) + 6
    for y in range(37, 50):
        for x in range(19, 36):
            if escuro(x, y) and sum(escuro(x + dx, y + dy) or N[x + dx, y + dy][3] < 128 for dx in (-1, 0, 1) for dy in (-1, 0, 1)) <= 2: N[x, y] = pelo
    if quem == 'lm' and folha != 'parado':   # restos do contorno do braco: ponto escuro do lado do tronco sem pelo encostado
        claro = lambda x, y: 0 <= x < QL and y < QA and N[x, y][3] > 128 and not escuro(x, y)
        sobra = [(x, y) for y in range(38, 53) for x in range(34, 48) if escuro(x, y) and not any(claro(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
        for x, y in sobra: N[x, y] = (0, 0, 0, 0)
    return n

def main():
    for quem, cfg in PERS.items():
        parado = Image.open(os.path.join(SPR, quem + '_parado.png')).convert('RGBA')
        pelo, contorno = cores(parado)
        print(quem, 'pelo', pelo, 'contorno', contorno)
        for folha, receitas in cfg['folhas'].items():
            im = Image.open(os.path.join(SPR, '%s_%s.png' % (quem, folha))).convert('RGBA')
            for v in (1, 2):
                s = Image.new('RGBA', im.size)
                for q, R in enumerate(receitas):
                    s.paste(fazer(quem, folha, R, im, q, v == 2, pelo, contorno, parado.crop((0, 0, QL, QA))), (q * QL, 0))
                s.save(os.path.join(SPR, '%s_%s_arma%d.png' % (quem, folha, v)), optimize=True)
if __name__ == "__main__":
    main()
