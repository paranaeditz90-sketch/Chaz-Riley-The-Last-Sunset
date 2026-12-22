#!/usr/bin/env python3
"""Desenha o Andy (cachorrinho, crianca): amarelo-dourado, uma orelha em pe e a outra dobrada, bochecha arrepiada, botas.

Uso:  python3 ferramentas/desenhar_andy.py [--out PASTA] [--contato PASTA_DAS_PREVIAS --ref IMAGENS.png... --antigo FOLHA.png]

Quadros de 52x64 virados pra direita, pe na linha 61 (a mesma dos adultos parados):
  andy_parado.png 16 quadros: respira e pisca        andy_andar.png  8 quadros
  andy_correr.png  8 quadros, bracos pro alto        andy_extra.png  5: assustado, chorando, sentado, dormindo,
                                                     sentado contente com as patas no queixo
A cara e a do desenho de referencia virada 3/4 pra direita, montada como a dos adultos: olho de perto grande, olho de longe
estreito, focinho e boca perto da borda direita, iris encostada na direita, orelha e bochecha de perto maiores.
Mesma lingua dos adultos: contorno de 1 px, cor chapada, o lado de longe num tom mais escuro, pes em bloco.
A cabeca e uma peca so, sempre em posicao inteira: so olhos e boca mudam. confere() para se algum quadro sair diferente.
"""
import argparse
import math
import os

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
W, H, CHAO = 52, 64, 61

COR = {
    'K': (28, 10, 14), 'W': (255, 250, 242), 'D': (66, 20, 18), 'R': (146, 48, 34),   # contorno, olho
    'y': (253, 194, 74), 'd': (222, 154, 52), 'c': (255, 220, 146),                   # pelo, lado de longe, focinho e peito
    'o': (250, 158, 56), 'e': (206, 118, 40), 'x': (150, 74, 24),                     # laranja, laranja de longe, risco fino
    'b': (255, 220, 28), 'g': (214, 164, 16),                                         # bota, bota de longe
    'n': (206, 66, 62), 'm': (142, 34, 28), 'p': (226, 110, 98),                      # nariz, boca, lingua
    'T': (120, 190, 236), 'Q': (206, 236, 248),                                       # lagrima
}
YY, XX = np.mgrid[0:H, 0:W].astype(float)


def elipse(cx, cy, rx, ry, n=2.0):
    return (np.abs(XX - cx) / rx) ** n + (np.abs(YY - cy) / ry) ** n <= 1


def capsula(p, q, r0, r1=None):
    """segmento de p a q, engrossando de r0 a r1"""
    r1 = r0 if r1 is None else r1
    dx, dy = q[0] - p[0], q[1] - p[1]
    t = np.clip(((XX - p[0]) * dx + (YY - p[1]) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
    return np.hypot(XX - p[0] - t * dx, YY - p[1] - t * dy) <= r0 + (r1 - r0) * t


def poli(pts):
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        if y0 != y1:
            m ^= ((y0 > YY) != (y1 > YY)) & (XX < (x1 - x0) * (YY - y0) / (y1 - y0) + x0)
    return m


def desloca(m, dx, dy):
    r = np.zeros_like(m)
    r[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = \
        m[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return r


def cresce(m):
    return m | desloca(m, 1, 0) | desloca(m, -1, 0) | desloca(m, 0, 1) | desloca(m, 0, -1)


class Tela:
    def __init__(self):
        self.a = np.zeros((H, W, 4), np.uint8)

    def pinta(self, m, cor):
        self.a[m] = COR[cor] + (255,)

    def parte(self, m, cor, sombra=None, dir=(-1, -1)):
        """contorno + cor chapada; a sombra e a faixa que sobra quando a forma anda em dir"""
        self.pinta(cresce(m), 'K')
        self.pinta(m, cor)
        if sombra:
            self.pinta(m & ~desloca(m, *dir), sombra)

    def px(self, x, y, cor):
        if 0 <= x < W and 0 <= y < H:
            self.a[y, x] = COR[cor] + (255,)

    def mapa(self, x, y, linhas):
        for j, l in enumerate(linhas):
            for i, ch in enumerate(l):
                if ch != '.':
                    self.px(x + i, y + j, ch)


# ------------------------------------------------------------------ cabeca
def R(pts, x, y):
    """pontos em px contados do meio da cabeca (x) e do queixo (y) -> tela"""
    return [(x + a + .01, y + b + .01) for a, b in pts]


CABECA = [(-18, -16), (-17, -22.5), (-16, -25), (-15.7, -28), (-14.2, -29.4), (-10.6, -29.2), (-6, -26.8), (-3.8, -24.6), (-2.5, -22.7),
          (5, -22.7), (9, -23.5), (14, -20), (15, -9), (17, -6), (14.6, -4.6), (15.8, -1.6), (12.5, -2), (9, 0), (5, .7),
          (-5, .7), (-10, -.2), (-12.5, -1.8), (-17, -1), (-16, -3.6), (-19.4, -5), (-17, -7), (-19.6, -10), (-16.5, -9.2),
          (-17.7, -13)]
DOBRADA = [(4, -22.3), (5.5, -24), (8, -24.7), (11, -24), (16, -21.8), (18.5, -19.5), (19.6, -16.5), (19.2, -13), (17.8, -10),
           (16.5, -7.6), (14.6, -6.8), (13.4, -8.5), (12.6, -12), (11.6, -16), (9.5, -19.5)]
LARANJA_PE = [(-20, -15), (-19, -31), (-10, -31), (-7, -26), (-10, -24.5), (-12, -20), (-15, -17)]
LARANJA_DOBRA = [(13, -20), (18, -23), (21, -18), (18, -9), (14, -6), (14, -11), (12.5, -16)]

V, U = '.' * 11, '.' * 6
OLHOS = {                                                                     # (perto 11x7, longe 6x7): branco em cima, iris baixa e pra direita
    'aberto': (['..KKKKKKK..', '.KWWWWWWWK.', 'KWWWDDDDDDK', 'KWWDDDRRDDK', 'KWWDDDRRDDK', 'KWWDDDDDDDK', '.KKKKKKKKK.'],
               ['.KKKK.', 'KWWWWK', 'KWDDDK', 'KWDRDK', 'KWDRDK', 'KWDDDK', '.KKKK.']),
    'contente': (['..KKKKKKK..', '.KWWWWWWWK.', 'KWWWWWWWWWK', 'KWWWDDDDDDK', 'KWWDDDRRDDK', 'KWWDDDRRDDK', '.KKKKKKKKK.'],
                 ['.KKKK.', 'KWWWWK', 'KWWWWK', 'KWDDDK', 'KWDRDK', 'KWDRDK', '.KKKK.']),
    'meio': ([V] * 3 + ['KKKKKKKKKKK', 'KWWDDDRRDDK', 'KWWDDDDDDDK', '.KKKKKKKKK.'],
             [U] * 3 + ['KKKKKK', 'KWDRDK', 'KWDDDK', '.KKKK.']),
    'fechado': ([V] * 5 + ['K.........K', '.KKKKKKKKK.'], [U] * 5 + ['K....K', '.KKKK.']),
    'susto': (['.KKKKKKKKK.', 'KWWWWWWWWWK', 'KWWWWWWWWWK', 'KWWWWWDDWWK', 'KWWWWWDDWWK', '.KWWWWWWWK.', '..KKKKKKK..'],
              ['.KKKK.', 'KWWWWK', 'KWWWWK', 'KWWDWK', 'KWWDWK', 'KWWWWK', '.KKKK.']),
    'choro': ([V] * 2 + ['..KKKKKKK..', '.K.......K.', 'K.........K', V, V], [U] * 2 + ['.KKKK.', 'K....K', U, U, U]),
    'baixo': ([V] * 2 + ['.KKKKKKKKK.', 'KKKKKKKKKKK', 'KWWDDDRRDDK', 'KWWDDDDDDDK', '.KKKKKKKKK.'],
              [U] * 2 + ['.KKKK.', 'KKKKKK', 'KWDDDK', 'KWDDDK', '.KKKK.']),
}
BOCAS = {                                                                     # embaixo do nariz
    'neutra': ['.' * 13, '......K......', '.....K.K.....'],
    'sorriso': ['.' * 13, '...K.....K...', '....KKKKK....'],
    'triste': ['.' * 13, '.....KKK.....', '....K...K....'],
    'ofego': ['.KKKKKKKKKKK.', '.KmWmmmmmWmK.', '..KmmpppmmK..', '...KKKKKKK...'],
    'susto': ['.' * 13, '....KKKKK....', '...KWmmmWK...', '....KKKKK....'],
    'choro': ['.' * 13, '...KKKKKKK...', '..KWmmmmmWK..', '..KmmpppmmK..', '...KKKKKKK...'],
    'dorme': ['.' * 13, '......KK.....'],
}


def cabeca(t, x, y, olho='aberto', boca='neutra', medo=False):
    """x = meio da cabeca, y = queixo (parado: 28, 43)"""
    g = Tela()
    cr = poli(R(CABECA, x, y))
    g.parte(cr, 'y')
    g.pinta(cr & poli(R(LARANJA_PE, x, y)), 'o')
    g.pinta(cr & (elipse(x - 1, y - .5, 17.5, 6.8, 2.4)), 'c')
    perto, longe = OLHOS[olho]
    g.mapa(x - 8, y - 14, perto)
    g.mapa(x + 6, y - 14, longe)
    g.mapa(x - 15, y - 7, ['xxxxxx', '', '.xxxx'])                             # riscos embaixo dos olhos
    g.mapa(x + 12, y - 7, ['xxx', '', 'xx'])
    if medo:
        g.mapa(x - 4, y - 17, ['..xxx', 'xx'])
        g.mapa(x + 7, y - 17, ['xx', '..xx'])
    if olho == 'choro':
        g.mapa(x - 5, y - 8, ['QTTQ'] * 6 + ['.QT.'])
        g.mapa(x + 9, y - 8, ['TTQ'] * 6 + ['.T.'])
    g.mapa(x - 1, y - 5, BOCAS[boca])
    g.mapa(x + 4, y - 7, ['nnnn', '.nn.'])
    m = poli(R(DOBRADA, x, y))
    g.parte(m, 'y')
    g.pinta(m & poli(R(LARANJA_DOBRA, x, y)), 'o')
    g.pinta(cresce(m) & ~m & cr & (YY < y - 18), 'y')                         # a dobra nasce da cabeca, sem risco no alto
    t.cabeca = g.a[y - 32:y + 3, x - 21:x + 21].copy()
    v = g.a[..., 3] > 0
    t.a[v] = g.a[v]


# ------------------------------------------------------------------ corpo
def perna(t, x, y, longe=False, ergue=0.0, quadril=(28, 52)):
    """perna curta + bota de bico redondo pra direita. x = meio do cano; y = linha do contorno de baixo;
    ergue levanta o calcanhar. A bota e sempre o mesmo bloco. Devolve a mascara da perna, pra emendar no tronco"""
    x, y = round(x), round(y) - 1
    c, s = math.cos(ergue), math.sin(ergue)
    cantos = [(u * s + v * c) for u, v in ((-2.2, .5), (4.3, .5))]
    y = min(y, CHAO - .5 - max(cantos))
    u, v = (XX - x) * c + (YY - y) * s, -(XX - x) * s + (YY - y) * c
    cano = (np.abs(u) <= 2.2) & (v >= -4.4) & (v <= .5)
    bico = ((np.abs(u - 1.2) / 3.4) ** 2.4 + (np.abs(v + .7) / 2.2) ** 2.4 <= 1) & (v <= .5)
    coxa = capsula(quadril, (x + 4 * s, y - 4 * c), 1.9, 1.6)
    t.parte(coxa, 'd' if longe else 'y')
    t.parte(cano | bico, 'g' if longe else 'b')
    return coxa


def braco(t, ombro, mao, cotovelo=None, longe=False, tam=1.0):
    """braco dourado com a patona laranja de tres dedos redondos"""
    ini = cotovelo or ombro
    dx, dy = mao[0] - ini[0], mao[1] - ini[1]
    n = math.hypot(dx, dy) or 1
    dx, dy = dx / n, dy / n
    m = capsula(ini, mao, 1.8, 2.0)
    if cotovelo:
        m = m | capsula(ombro, cotovelo, 1.8)
    px, py = mao[0] + dx * 1.2, mao[1] + dy * 1.2
    pata = elipse(px, py, 2.7 * tam, 2.7 * tam)
    for g in (-1.05, 0, 1.05):
        ux, uy = dx * math.cos(g) - dy * math.sin(g), dx * math.sin(g) + dy * math.cos(g)
        pata = pata | elipse(px + ux * 2.7 * tam, py + uy * 2.7 * tam, 1.5 * tam, 1.5 * tam)
    t.parte(m | pata, 'd' if longe else 'y')
    t.pinta(pata, 'e' if longe else 'o')
    for g in (-.55, .55):                                                     # o vao entre os dedos
        ux, uy = dx * math.cos(g) - dy * math.sin(g), dx * math.sin(g) + dy * math.cos(g)
        for k in (3.0, 3.8):
            t.px(int(round(px + ux * k * tam)), int(round(py + uy * k * tam)), 'K' if k > 3.5 else 'x')


def rabo(t, x, y, ang):
    """rabo comprido e pontudo: engrossa no meio e termina em bico"""
    a = math.radians(ang)
    mx, my = x - math.cos(a) * 6, y - math.sin(a) * 6
    b = a + .6
    px, py = mx - math.cos(b) * 8, my - math.sin(b) * 8
    m = capsula((x, y), (mx, my), 1.5, 2.3) | capsula((mx, my), (px, py), 2.3, .4)
    m &= YY < CHAO
    t.parte(m, 'y')
    t.pinta(m & (np.hypot(XX - px, YY - py) < 5.5), 'o')


def tronco(t, topo, base, coxa=None):
    (x0, y0), (x1, y1) = topo, base
    m = poli([(x0 - 4.5, y0 - 2), (x0 + 4.5, y0 - 2), (x0 + 6.6, y0 + 2.6), (x0 + 4.4, y0 + 2.6), (x1 + 5.2, y1 + .5),
              (x1 - 5.2, y1 + .5), (x0 - 4.4, y0 + 2.6), (x0 - 6.6, y0 + 2.6)])
    t.parte(m, 'y')
    if coxa is not None:                                                     # a coxa de perto e o mesmo pelo: sem risco
        t.pinta(coxa & cresce(m) & (YY > y1 - 2), 'y')
    ix, iy = int(round(x0)), int(round(y0))
    for j, l in enumerate(['ccccccccc', 'ccccccccc', '.ccccccc.', '.cc.cc.c.', '..c..c...']):       # tufo do peito
        t.mapa(ix - 4, iy + j, [l])


# ------------------------------------------------------------------ folhas
def parado(i):
    t = Tela()
    d = 1 if i % 8 in (3, 4, 5, 6) else 0
    at = 1 if i % 8 in (4, 5, 6, 7) else 0
    olho = {11: 'meio', 12: 'fechado', 13: 'meio'}.get(i, 'aberto')
    rabo(t, 22, 54, -12 + 14 * at)
    braco(t, (32, 47 + d), (34.5, 51 + d), longe=True)
    perna(t, 23, 61, True, quadril=(24, 49))
    cx = perna(t, 31, 61, quadril=(31, 49))
    tronco(t, (28, 44 + d), (28, 50), cx)
    braco(t, (24, 47 + d), (21.5, 51 + d))
    cabeca(t, 28, 43 + d, olho)
    return t


def passo(f, amp, alt, apoio):
    """f 0..1: (x, altura) da pata; no apoio desliza pra tras, depois volta no ar"""
    f %= 1
    if f < apoio:
        return amp - 2 * amp * f / apoio, 0
    g = (f - apoio) / (1 - apoio)
    return -amp * math.cos(math.pi * g), alt * math.sin(math.pi * g)


def andar(i):
    t = Tela()
    f = i / 8
    d = (0, 1, 0, -1)[i % 4]
    c = math.cos(2 * math.pi * f)
    at = math.cos(2 * math.pi * (2 * f - .35))
    xp, hp = passo(f, 4.5, 3, .5)
    xl, hl = passo(f + .5, 4.5, 3, .5)
    rabo(t, 22, 54 + d, 5 + 14 * at)
    braco(t, (32, 47 + d), (33.5 + 4 * c, 51 + d - abs(c)), longe=True)
    perna(t, 26.4 + xl, 61 - hl, True, .5 * (hl > 1 and xl < 0), (26.3, 49 + d))
    cx = perna(t, 27.4 + xp, 61 - hp, False, .5 * (hp > 1 and xp < 0), (29, 49 + d))
    tronco(t, (28, 44 + d), (28, 50 + d), cx)
    braco(t, (24, 47 + d), (23.5 - 4.2 * c, 51.2 + d - abs(c)))
    cabeca(t, 28, 43 + d)
    return t


def correr(i):
    t = Tela()
    f = i / 8
    d = (1, 0, -3, -2)[i % 4]
    a = 2 * math.pi * f
    at = math.cos(2 * math.pi * (2 * f - .3))
    xp, hp = passo(f, 7.5, 5, .42)
    xl, hl = passo(f + .5, 7.5, 5, .42)
    ar = 2 if i % 4 == 2 else 1 if i % 4 == 3 else 0
    rabo(t, 21, 53 + d, 20 + 18 * at)
    def mao(cx, cy, fase):                                                    # os bracos rodam, desencontrados
        return cx + 2.5 * math.cos(a + fase), cy + 5 * math.sin(a + fase)
    braco(t, (33, 47 + d), mao(42, 47 + d, 0), longe=True)
    perna(t, 26 + xl, 61 - max(hl, ar), True, .8 * (hl > 1 and xl < 1), (26, 49.5 + d))
    cx = perna(t, 27 + xp, 61 - max(hp, ar), False, .8 * (hp > 1 and xp < 1), (28.5, 49.5 + d))
    tronco(t, (29, 44 + d), (27.7, 50.5 + d), cx)
    cabeca(t, 29, 43 + d, boca='ofego')
    braco(t, (24, 48 + d), mao(14, 47 + d, math.pi))
    return t


def assustado():
    t = Tela()
    rabo(t, 23, 53, -42)
    perna(t, 24, 61, True, quadril=(24.5, 51))
    cx = perna(t, 31, 61, quadril=(30.7, 51))
    tronco(t, (28, 45), (28, 51.5), cx)
    braco(t, (32.5, 48), (25.5, 49), (34, 51.5), longe=True)
    braco(t, (23.5, 48), (30, 51.5), (22, 52.5))
    cabeca(t, 28, 44, 'susto', 'susto', True)
    return t


def chorando():
    t = Tela()
    rabo(t, 22, 55, -40)
    braco(t, (32, 48), (34, 52.5), longe=True)
    perna(t, 23, 61, True, quadril=(24, 50))
    cx = perna(t, 31, 61, quadril=(31, 50))
    tronco(t, (28, 45), (28, 51), cx)
    braco(t, (24, 48), (22, 52.5))
    cabeca(t, 28, 44, 'choro', 'choro', True)
    return t


def sentado():
    t = Tela()
    rabo(t, 21, 58, 5)
    braco(t, (32, 50), (35, 53.5), longe=True)
    perna(t, 43, 57, True, -1.57, (30, 56.5))
    tronco(t, (26, 47), (25, 59))
    cx = perna(t, 39, 59, False, -1.57, (27, 57.8))
    t.pinta(cx & (XX < 30), 'y')
    braco(t, (23, 50), (27, 54.5), (21.5, 54))
    cabeca(t, 27, 46, 'baixo', 'triste', True)
    return t


def contente():
    """sentado, as duas patas no queixo"""
    t = Tela()
    rabo(t, 21, 57, 0)
    perna(t, 43, 57, True, -1.57, (30, 56.5))
    tronco(t, (26, 47), (25, 59))
    cx = perna(t, 39, 59, False, -1.57, (27, 57.8))
    t.pinta(cx & (XX < 30), 'y')
    cabeca(t, 27, 45, 'contente', 'sorriso')
    braco(t, (30, 53), (37, 49.5), (36.5, 55), tam=1.15)
    braco(t, (22, 52), (26, 49.5), (25.5, 55.5), tam=1.15)
    return t


def dormindo():
    t = Tela()
    corpo = elipse(16, 51.5, 13.8, 9, 2.3)
    t.parte(corpo, 'y')
    perna(t, 8, 61, quadril=(12, 53))
    cabeca(t, 31, 59, 'fechado', 'dorme')
    m = capsula((15, 59), (24, 59), 1.6, 1.9) | capsula((24, 59), (33, 59.6), 1.9, .5)                 # o rabo da a volta
    t.parte(m, 'y')
    t.pinta(m & (XX > 26), 'o')
    return t


FOLHAS = {
    'parado': [parado(i) for i in range(16)], 'andar': [andar(i) for i in range(8)],
    'correr': [correr(i) for i in range(8)], 'extra': [assustado(), chorando(), sentado(), dormindo(), contente()],
}


def confere():
    """a cabeca de todo quadro e a mesma do parado 0; so mudam a faixa dos olhos (com sobrancelha) e a boca/lagrima"""
    base = FOLHAS['parado'][0].cabeca
    fixo = np.ones(base.shape[:2], bool)
    fixo[14:25, 13:35] = False
    fixo[24:33, 16:34] = False
    for nome, qs in FOLHAS.items():
        for i, q in enumerate(qs):
            dif = int(((q.cabeca != base).any(2) & fixo).sum())
            assert dif == 0, 'cabeca diferente em %s %d: %d px' % (nome, i, dif)
    print('cabeca igual nos', sum(map(len, FOLHAS.values())), 'quadros')


def previas(pasta, folhas, ref, antigo=None):
    fundo = (112, 124, 134, 255)
    fila = Image.new('RGBA', (52 * 5, 68), fundo)
    fila.paste((84, 92, 100, 255), (0, 62, 260, 68))
    for k, n in enumerate(('chaz', 'rilley', None, 'frankie', 'lm')):
        im = folhas['parado'] if n is None else Image.open(os.path.join(SPR, n + '_parado.png')).convert('RGBA')
        fila.alpha_composite(im.crop((0, 0, 52, 64)), (k * 52, 0))
    os.makedirs(pasta, exist_ok=True)
    baixo = fila.resize((fila.width * 6, fila.height * 6), 0)
    if ref:
        p = Image.new('RGBA', (baixo.width, baixo.height + 620), fundo)
        for k, caminho in enumerate(ref):                                     # as referencias, em cima
            r = Image.open(caminho).convert('RGBA')
            for caixa in ([(0, 0, 623, 600), (0, 600, 623, 1200)] if r.height > 1000 else [(0, 60, 374, 498)]):
                c = r.crop(caixa)
                c = c.resize((int(c.width * 270 / c.height), 270), Image.LANCZOS)
                p.alpha_composite(c, (270 + 300 * k * 2 + (300 if caixa[1] == 600 else 0), 8))
        velho = Image.open(antigo).convert('RGBA') if antigo else None
        for k, (q, n) in enumerate(((velho, 0), (folhas['parado'], 0), (folhas['correr'], 0), (folhas['extra'], 4))):
            if q:                                                             # antigo, parado, correndo, contente
                p.alpha_composite(q.crop((n * 52, 10, n * 52 + 52, 63)).resize((52 * 6, 53 * 6), 0), (40 + k * 390, 290))
        p.alpha_composite(baixo, (0, 620))
        baixo = p
    baixo.convert('RGB').save(os.path.join(pasta, 'preview.png'))
    c = Image.new('RGBA', (52 * 8, 68 * 6), fundo)
    c.alpha_composite(fila, (0, 0))
    c.alpha_composite(folhas['extra'], (0, 68))
    p = folhas['parado']
    c.alpha_composite(p.crop((0, 0, 416, 64)), (0, 136))
    c.alpha_composite(p.crop((416, 0, 832, 64)), (0, 204))
    c.alpha_composite(folhas['andar'], (0, 272))
    c.alpha_composite(folhas['correr'], (0, 340))
    c.resize((c.width * 5, c.height * 5), 0).convert('RGB').save(os.path.join(pasta, 'contato.png'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR)
    ap.add_argument('--contato')
    ap.add_argument('--ref', nargs='*')
    ap.add_argument('--antigo')
    o = ap.parse_args()
    confere()
    folhas = {}
    for nome, qs in FOLHAS.items():
        folhas[nome] = Image.fromarray(np.concatenate([q.a for q in qs], axis=1), 'RGBA')
        folhas[nome].save(os.path.join(o.out, 'andy_%s.png' % nome))
        print(nome, folhas[nome].size, [folhas[nome].crop((x, 0, x + W, H)).getbbox() for x in range(0, folhas[nome].width, W)])
    if o.contato:
        previas(o.contato, folhas, o.ref, o.antigo)


if __name__ == '__main__':
    main()
