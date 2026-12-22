#!/usr/bin/env python3
"""Desenha o Andy (cachorrinho, crianca): amarelo-dourado, uma orelha em pe e a outra dobrada, bochecha arrepiada, botas.

Uso:  python3 ferramentas/desenhar_andy.py [--out PASTA] [--contato PASTA_DAS_PREVIAS --ref ROSTO.png]

Quadros de 52x64 virados pra direita, pe na linha 61 (a mesma dos adultos parados):
  andy_parado.png 16 quadros: respira e pisca        andy_andar.png  8 quadros
  andy_correr.png  8 quadros, bracos pro alto        andy_extra.png  4: assustado, chorando, sentado, dormindo
O contorno da cabeca foi tracado em cima do desenho de referencia (pontos nas coordenadas da imagem, funcao R).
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
    """pontos da imagem de referencia (rosto) -> tela, com o queixo em y e o meio da cabeca em x"""
    return [(x + (a - 335) * .07, y + (b - 450) * .07) for a, b in pts]


CABECA = [(76, 215), (92, 130), (108, 92), (110, 52), (132, 32), (172, 36), (232, 64), (264, 92), (284, 126), (356, 126),
          (400, 108), (480, 150), (500, 330), (528, 382), (482, 390), (502, 432), (448, 422), (400, 446), (338, 458),
          (252, 458), (185, 446), (160, 424), (94, 434), (106, 398), (54, 380), (92, 350), (50, 306), (98, 318), (80, 262)]
DOBRADA = [(356, 134), (372, 108), (400, 98), (445, 104), (550, 138), (585, 172), (598, 215), (588, 262), (552, 300),
           (530, 345), (498, 366), (462, 342), (442, 290), (430, 225), (412, 180)]
LARANJA_PE = [(60, 230), (80, 20), (180, 20), (232, 76), (190, 100), (160, 160), (120, 200)]
LARANJA_DOBRA = [(470, 160), (560, 120), (620, 200), (560, 320), (490, 380), (462, 330), (455, 240)]

V = '.' * 10
OLHOS = {                                                                     # (perto 10x8, longe 9x8), alinhados por baixo
    'aberto': (['..KKKKKK..', '.KDDDDDDK.', 'KDDDDDDDDK', 'KDDDRRDDDK', 'KDDDRRDDDK', 'KWDDDDDDWK', 'KWWDDDDWWK', '.KKKKKKKK.'],
               ['..KKKKK..', '.KDDDDDK.', 'KDDDDDDDK', 'KDDRRDDDK', 'KDDRRDDDK', 'KWDDDDDWK', 'KWWDDDWWK', '.KKKKKKK.']),
    'meio': ([V] * 4 + ['.KKKKKKKK.', 'KWDDDDDDWK', 'KWWDDDDWWK', '.KKKKKKKK.'],
             [V] * 4 + ['.KKKKKKK.', 'KWDDDDDWK', 'KWWDDDWWK', '.KKKKKKK.']),
    'fechado': ([V] * 6 + ['K........K', '.KKKKKKKK.'], [V] * 6 + ['K.......K', '.KKKKKKK.']),
    'susto': (['..KKKKKK..', '.KWWWWWWK.', 'KWWWWWWWWK', 'KWWWWWWWWK', 'KWWWDDWWWK', 'KWWWDDWWWK', 'KWWWWWWWWK', '.KKKKKKKK.'],
              ['..KKKKK..', '.KWWWWWK.', 'KWWWWWWWK', 'KWWWWWWWK', 'KWWDDWWWK', 'KWWDDWWWK', 'KWWWWWWWK', '.KKKKKKK.']),
    'choro': ([V] * 3 + ['..KKKKKK..', '.K......K.', 'K........K', V, V], [V] * 3 + ['..KKKKK..', '.K.....K.', 'K.......K', V, V]),
    'baixo': ([V] * 3 + ['..KKKKKK..', '.KKKKKKKK.', 'KWDDDDDDWK', 'KWDDDDDDWK', '.KKKKKKKK.'],
              [V] * 3 + ['..KKKKK..', '.KKKKKKK.', 'KWDDDDDWK', 'KWDDDDDWK', '.KKKKKKK.']),
}
BOCAS = {                                                                     # embaixo do nariz
    'neutra': ['.' * 13, '......K......', '.....K.K.....'],
    'triste': ['.' * 13, '.....KKK.....', '....K...K....'],
    'ofego': ['.KKKKKKKKKKK.', '.KmWmmmmmWmK.', '..KmmpppmmK..', '...KKKKKKK...'],
    'susto': ['.' * 13, '....KKKKK....', '...KWmmmWK...', '....KKKKK....'],
    'choro': ['.' * 13, '...KKKKKKK...', '..KWmmmmmWK..', '..KmmpppmmK..', '...KKKKKKK...'],
    'dorme': ['.' * 13, '......KK.....'],
}


def cabeca(t, x, y, olho='aberto', boca='neutra', medo=False):
    """x = meio da cabeca, y = queixo (parado: 28, 43)"""
    g = Tela()
    cr = poli(R(CABECA, x + .01, y + .01))
    g.parte(cr, 'y')
    g.pinta(cr & poli(R(LARANJA_PE, x, y)), 'o')
    g.pinta(cr & (elipse(x - 1.5, y - .5, 17.5, 6.8, 2.4)), 'c')
    perto, longe = OLHOS[olho]
    g.mapa(x - 14, y - 15, perto)
    g.mapa(x + 1, y - 15, longe)
    g.mapa(x - 17, y - 7, ['xxxxx', '', '..xxx'])                                 # riscos embaixo dos olhos
    g.mapa(x + 6, y - 7, ['..xxxx', '', '.xxx'])
    if medo:
        g.mapa(x - 9, y - 18, ['..xx', 'xx'])
        g.mapa(x + 2, y - 18, ['xx', '..xx'])
    if olho == 'choro':
        g.mapa(x - 11, y - 8, ['QTTQ'] * 6 + ['.QT.'])
        g.mapa(x + 3, y - 8, ['QTTQ'] * 6 + ['.TQ.'])
    g.mapa(x - 10, y - 5, BOCAS[boca])
    g.mapa(x - 5, y - 7, ['nnnn', '.nn.'])
    m = poli(R(DOBRADA, x + .01, y + .01))
    g.parte(m, 'y')
    g.pinta(m & poli(R(LARANJA_DOBRA, x, y)), 'o')
    g.pinta(cresce(m) & ~m & cr & (YY < y - 18), 'y')                         # a dobra nasce da cabeca, sem risco no alto
    t.cabeca = g.a[y - 32:y + 3, x - 20:x + 20].copy()
    v = g.a[..., 3] > 0
    t.a[v] = g.a[v]


# ------------------------------------------------------------------ corpo
def bota(t, x, y, longe=False, ergue=0.0, quadril=None):
    """x = meio da sola; y = linha do contorno de baixo; ergue levanta o calcanhar. Sempre o mesmo bloco"""
    x, y = round(x), round(y) - 1
    c, s = math.cos(ergue), math.sin(ergue)
    if quadril:
        t.parte(capsula(quadril, (x + 3 * s, y - 4 * c), 2.4), 'd' if longe else 'y')
    pts = [(-3.4, -5.6), (3, -5.6), (3.8, -2.6), (5.2, -1.4), (5.2, .5), (-4.2, .5)]
    y = min(y, CHAO - .5 - max(u * s + v * c for u, v in pts))
    t.parte(poli([(x + .01 + u * c - v * s, y + .01 + u * s + v * c) for u, v in pts]), 'g' if longe else 'b')


def braco(t, ombro, mao, cotovelo=None, longe=False):
    """braco dourado com a patona laranja"""
    ini = cotovelo or ombro
    dx, dy = mao[0] - ini[0], mao[1] - ini[1]
    n = math.hypot(dx, dy) or 1
    dx, dy = dx / n, dy / n
    m = capsula(ini, mao, 1.8, 2.0)
    if cotovelo:
        m = m | capsula(ombro, cotovelo, 1.8)
    pata = elipse(mao[0] + dx * 1.4, mao[1] + dy * 1.4, 2.9, 2.9)
    t.parte(m | pata, 'd' if longe else 'y')
    t.pinta(pata, 'e' if longe else 'o')


def rabo(t, x, y, ang):
    """rabo pontudo: engrossa no meio e termina em bico"""
    a = math.radians(ang)
    mx, my = x - math.cos(a) * 5, y - math.sin(a) * 5
    b = a + .55
    px, py = mx - math.cos(b) * 5.5, my - math.sin(b) * 5.5
    m = capsula((x, y), (mx, my), 1.5, 2.3) | capsula((mx, my), (px, py), 2.3, .5)
    t.parte(m, 'y')
    t.pinta(m & (np.hypot(XX - px, YY - py) < 4), 'o')


def tronco(t, topo, base):
    (x0, y0), (x1, y1) = topo, base
    m = poli([(x0 - 4.5, y0 - 2), (x0 + 4.5, y0 - 2), (x0 + 6.6, y0 + 2.6), (x0 + 4.7, y0 + 2.6), (x1 + 5.2, y1 + .5),
              (x1 - 5.2, y1 + .5), (x0 - 4.7, y0 + 2.6), (x0 - 6.6, y0 + 2.6)])
    t.parte(m, 'y')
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
    bota(t, 24, 61, True, quadril=(25, 54))
    bota(t, 31, 61, quadril=(30, 54))
    tronco(t, (28, 44 + d), (28, 55))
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
    bota(t, 27 + xl, 61 - hl, True, .5 * (hl > 1 and xl < 0), (27, 54))
    bota(t, 28 + xp, 61 - hp, False, .5 * (hp > 1 and xp < 0), (28.5, 54))
    tronco(t, (28, 44 + d), (28, 55 + d))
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
    bota(t, 26 + xl, 61 - max(hl, ar), True, .7 * (hl > 1 and xl < 1), (26.5, 53 + d))
    bota(t, 27 + xp, 61 - max(hp, ar), False, .7 * (hp > 1 and xp < 1), (28, 53 + d))
    tronco(t, (29, 44 + d), (27, 55 + d))
    cabeca(t, 29, 43 + d, boca='ofego')
    braco(t, (24, 48 + d), mao(14, 47 + d, math.pi))
    return t


def assustado():
    t = Tela()
    rabo(t, 23, 53, -42)
    bota(t, 25, 61, True, quadril=(26, 55))
    bota(t, 31, 61, quadril=(30, 55))
    tronco(t, (28, 45), (28, 56))
    braco(t, (32.5, 48), (25.5, 49), (34, 51.5), longe=True)
    braco(t, (23.5, 48), (30, 51.5), (22, 52.5))
    cabeca(t, 28, 44, 'susto', 'susto', True)
    return t


def chorando():
    t = Tela()
    rabo(t, 22, 55, -40)
    braco(t, (32, 48), (34, 52.5), longe=True)
    bota(t, 24, 61, True, quadril=(25, 55))
    bota(t, 31, 61, quadril=(30, 55))
    tronco(t, (28, 45), (28, 56))
    braco(t, (24, 48), (22, 52.5))
    cabeca(t, 28, 44, 'choro', 'choro', True)
    return t


def sentado():
    t = Tela()
    rabo(t, 21, 58, 5)
    braco(t, (32, 50), (35, 53.5), longe=True)
    bota(t, 40, 57, True, -1.57, (30, 57.5))
    tronco(t, (27, 47), (27, 59))
    bota(t, 36, 58, False, -1.57, (28, 57.6))
    braco(t, (23, 50), (27, 54.5), (21.5, 54))
    cabeca(t, 27, 46, 'baixo', 'triste', True)
    return t


def dormindo():
    t = Tela()
    corpo = elipse(16, 51.5, 13.8, 9, 2.3)
    t.parte(corpo, 'y')
    bota(t, 9, 61)
    cabeca(t, 31, 59, 'fechado', 'dorme')
    m = capsula((15, 59), (24, 59), 1.6, 1.9) | capsula((24, 59), (33, 59.6), 1.9, .5)                 # o rabo da a volta
    t.parte(m, 'y')
    t.pinta(m & (XX > 26), 'o')
    return t


FOLHAS = {
    'parado': [parado(i) for i in range(16)], 'andar': [andar(i) for i in range(8)],
    'correr': [correr(i) for i in range(8)], 'extra': [assustado(), chorando(), sentado(), dormindo()],
}


def confere():
    """a cabeca de todo quadro e a mesma do parado 0; so mudam a faixa dos olhos (com sobrancelha) e a boca/lagrima"""
    base = FOLHAS['parado'][0].cabeca
    fixo = np.ones(base.shape[:2], bool)
    fixo[13:25, 5:31] = False
    fixo[24:34, 8:29] = False
    for nome, qs in FOLHAS.items():
        for i, q in enumerate(qs):
            dif = int(((q.cabeca != base).any(2) & fixo).sum())
            assert dif == 0, 'cabeca diferente em %s %d: %d px' % (nome, i, dif)
    print('cabeca igual nos', sum(map(len, FOLHAS.values())), 'quadros')


def previas(pasta, folhas, ref):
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
        r = Image.open(ref).convert('RGBA')
        for k, (caixa, folha) in enumerate((((0, 0, 623, 600), 'parado'), ((0, 600, 623, 1200), 'correr'))):
            c = r.crop(caixa)
            c = c.resize((int(c.width * .6), int(c.height * .6)), Image.LANCZOS)
            p.alpha_composite(c, (10 + k * 780, 130))
            q = folhas[folha].crop((0, 12, 52, 64))
            p.alpha_composite(q.resize((52 * 8, 52 * 8), 0), (370 + k * 780, 100))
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
    ap.add_argument('--ref')
    o = ap.parse_args()
    confere()
    folhas = {}
    for nome, qs in FOLHAS.items():
        folhas[nome] = Image.fromarray(np.concatenate([q.a for q in qs], axis=1), 'RGBA')
        folhas[nome].save(os.path.join(o.out, 'andy_%s.png' % nome))
        print(nome, folhas[nome].size, [folhas[nome].crop((x, 0, x + W, H)).getbbox() for x in range(0, folhas[nome].width, W)])
    if o.contato:
        previas(o.contato, folhas, o.ref)


if __name__ == '__main__':
    main()
