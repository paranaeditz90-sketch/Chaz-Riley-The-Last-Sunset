#!/usr/bin/env python3
"""Desenha o filhote (crianca, personagem nosso): pelo creme, mancha caramelo num olho, moletom verde-agua grande demais.

Uso:  python3 ferramentas/desenhar_filhote.py [--out PASTA] [--contato PASTA_DAS_PREVIAS]

Quadros de 52x64 virados pra direita, pe na linha 61 (a mesma dos adultos parados):
  filhote_parado.png 16 quadros: respira e pisca        filhote_andar.png  8 quadros
  filhote_correr.png  8 quadros, bracos pro alto        filhote_extra.png  4: assustado, chorando, sentado, dormindo
Tudo e desenhado aqui: cada parte e uma mascara com contorno de 1 px; o rosto e pixel a pixel (tabelas OLHOS e BOCAS).

Regras copiadas das folhas dos adultos, pra ele ser do mesmo mundo:
  cor chapada, sem borda de sombra; o que esta do lado de longe usa o tom escuro da mesma cor
  olho = caixa de contorno, branco a esquerda e iris encostada na direita, iris em dois tons, sem brilho
  a orelha nasce do cranio (sem risco no alto); pe = bloco de cantos redondos; creme e contorno sao os da Frankie
E pra ele nao mudar de um quadro pro outro: cabeca, orelhas (comprimento fixo), moletom (12 px, mesma largura) e pes sao
sempre as mesmas pecas em posicao inteira. confere() compara as cabecas de todos os quadros e para se alguma for diferente.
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
    'K': (18, 3, 15), 'W': (250, 240, 230), 'D': (58, 17, 24), 'B': (92, 42, 44),
    'c': (239, 232, 215), 's': (216, 204, 190),          # pelo e sombra
    'a': (205, 139, 82), 'e': (168, 105, 62),            # caramelo e sombra
    't': (104, 151, 141), 'u': (74, 114, 110), 'v': (140, 181, 168),  # moletom, sombra, claro
    'm': (132, 48, 56), 'p': (222, 128, 124),            # boca, lingua
    'T': (140, 200, 232), 'Q': (206, 236, 248),          # lagrima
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


# ------------------------------------------------------------------ rosto: (olho de perto 9x9, olho de longe 6x9)
V9, V6 = '.' * 9, '.' * 6
OLHOS = {
    'aberto': (['.KKKKKKK.'] + ['KWWDDDDDK'] * 3 + ['KWWBBBBBK'] * 3 + ['.KWWBBBK.', '..KKKKK..'],
               ['.KKKK.'] + ['KWDDDK'] * 3 + ['KWBBBK'] * 3 + ['KWWBBK', '.KKKK.']),
    'meio': ([V9] * 3 + ['KKKKKKKKK', 'KWWDDDDDK', 'KWWBBBBBK', 'KWWBBBBBK', '.KWWBBBK.', '..KKKKK..'],
             [V6] * 3 + ['KKKKKK', 'KWDDDK', 'KWBBBK', 'KWBBBK', 'KWWBBK', '.KKKK.']),
    'fechado': ([V9] * 6 + ['K.......K', '.KKKKKKK.', V9], [V6] * 6 + ['K....K', '.KKKK.', V6]),
    'susto': (['.KKKKKKK.', 'KWWWWWWWK', 'KWWWWWWWK', 'KWWWWDDWK', 'KWWWWBBWK', 'KWWWWWWWK', 'KWWWWWWWK', '.KWWWWWK.',
               '..KKKKK..'],
              ['.KKKK.', 'KWWWWK', 'KWWWWK', 'KWWDDK', 'KWWBBK', 'KWWWWK', 'KWWWWK', 'KWWWWK', '.KKKK.']),
    'choro': ([V9] * 4 + ['..KKKKK..', '.K.....K.', 'K.......K', '..QTTTQ..', '..QTTTQ..'],
              [V6] * 4 + ['.KKKK.', 'K....K', V6, '.QTTQ.', '.QTTQ.']),
    'baixo': ([V9] * 2 + ['.KKKKKKK.', 'KKKKKKKKK', 'KWWWWWWWK', 'KWWDDDDDK', 'KWWBBBBBK', '.KWBBBBK.', '..KKKKK..'],
              [V6] * 2 + ['.KKKK.', 'KKKKKK', 'KWWWWK', 'KWDDDK', 'KWBBBK', 'KWBBBK', '.KKKK.']),
}
BOCAS = {
    'neutra': ['.....', '..K..', 'KK...'],
    'triste': ['.....', '.KK..', 'K..K.'],
    'ofego': ['.....', 'KKKK.', 'KmmK.', '.KK..'],
    'susto': ['.....', '.KKK.', 'KmmmK', '.KKK.'],
    'choro': ['.KKK.', 'KmmmK', 'KmmmK', 'KpppK', '.KKK.'],
    'dorme': ['.....', '.KK..'],
}


def orelha(raiz, comp, larg, ang):
    """orelha caida: gota pendurada na raiz; ang positivo joga a ponta pra esquerda (pra tras)"""
    a = math.radians(ang)
    ex, ey = raiz[0] - math.sin(a) * comp, raiz[1] + math.cos(a) * comp
    return capsula(raiz, (ex, ey), larg * .72, larg)


def cabeca(t, x, y, olho='aberto', boca='neutra', testa='calma', o1=8, o2=-8):
    """x,y = centro do cranio (parado: 28, 31)"""
    ix, iy = int(round(x)), int(round(y))
    t.parte(orelha((ix + 13, iy - 4.5), 6.5, 3.6, o2), 'e')     # orelha de longe, mais curta
    cr = elipse(ix, iy, 13.4, 10.6, 2.5) | elipse(ix + 1, iy + 4, 13.3, 6.9, 2.3)
    t.parte(cr, 'c')
    manch = elipse(ix - 4.5, iy - .5, 6.6, 7.3, 2.3) & cr                       # a mancha do olho de perto
    t.pinta(manch, 'a')
    # tufinho no alto
    t.mapa(ix - 1, iy - 13, ['.KK.KK.', 'KccKccK.', '.KcccccK', '..ccccc.'])
    perto, longe = OLHOS[olho]
    t.mapa(ix - 8, iy - 4, perto)
    t.mapa(ix + 6, iy - 4, longe)
    if olho == 'fechado' and boca == 'dorme':
        pass
    elif testa == 'calma':
        t.mapa(ix - 4, iy - 6, ['ee'])
        t.mapa(ix + 8, iy - 6, ['ss'])
    else:                                                                     # de dentro pra cima: preocupado
        t.mapa(ix - 6, iy - 7, ['...ee', '.ee..'])
        t.mapa(ix + 7, iy - 7, ['ss...', '..ss.'])
    t.mapa(ix + 2, iy + 3, ['KKK', 'KKK'])                                    # focinho
    t.mapa(ix + 1, iy + 5, BOCAS[boca])
    m = orelha((ix - 11, iy - 6), 10, 4, o1)
    t.parte(m, 'a')
    t.pinta(cresce(m) & ~m & cr & (YY < iy - 6), 'a')                         # nasce do cranio, sem risco no alto
    t.cabecas, t.cranio = (ix, iy), cr


def pe(t, x, y, longe=False, ergue=0.0, quadril=None):
    """x = meio do pe; y = linha do contorno de baixo; ergue levanta o calcanhar. Sempre o mesmo bloco"""
    x, y = round(x) + .5, round(y) - 3
    c, s = math.cos(ergue), math.sin(ergue)
    u, v = (XX - x) * c + (YY - y) * s, -(XX - x) * s + (YY - y) * c
    m = (np.abs(u) / 4.1) ** 2.6 + (np.abs(v) / 2.6) ** 2.6 <= 1
    if quadril:
        m = m | capsula(quadril, (x - .4, y - 1), 2.3, 2.0)
    t.parte(m, 's' if longe else 'c')


def braco(t, ombro, mao, cotovelo=None, longe=False):
    c = 'u' if longe else 't'
    ini = cotovelo or ombro
    dx, dy = mao[0] - ini[0], mao[1] - ini[1]
    n = math.hypot(dx, dy) or 1
    t.parte(elipse(mao[0] + dx / n * 2.7, mao[1] + dy / n * 2.7, 2, 2), 's' if longe else 'c')   # a pontinha da pata
    m = capsula(ini, mao, 2.3, 2.7)                                           # a manga alarga no punho
    if cotovelo:
        m = m | capsula(ombro, cotovelo, 2.3)
    t.parte(m, c)
    if not longe:                                                            # risco do punho dobrado
        f = m & (np.abs((XX - mao[0]) * dx / n + (YY - mao[1]) * dy / n + .3) < .5)
        t.pinta(f, 'v')


def rabo(t, x, y, ang):
    a = math.radians(ang)
    t.parte(capsula((x, y), (x - math.cos(a) * 4, y - math.sin(a) * 4), 1.7, 1.5), 'a')


def tronco(t, topo, base, meia=6.6):
    """moletom; topo = gola, base = barra (centros)"""
    (x0, y0), (x1, y1) = topo, base
    t.parte(elipse(x0 - 4.5, y0 + 1.2, 4.6, 3.2), 'u')                       # capuz amassado nas costas
    m = poli([(x0 - 4.6, y0 - .5), (x0 + 4.8, y0 - .5), (x1 + meia, y1 - 3.5), (x1 + meia - .3, y1 + .5),
              (x1 - meia + .3, y1 + .5), (x1 - meia, y1 - 3.5)])
    t.parte(m, 't')
    t.pinta(m & (YY > y1 - .8), 'u')                                          # barra
    fx, fy = int(round(x0 + 2)), int(round(y0 + 1))
    for d, l in ((0, 3), (3, 2)):                                             # cordoes
        for k in range(l):
            t.px(fx + d, fy + k, 'W')
    bx, by = int(round((x0 + x1) / 2 + 1)), int(round(y1 - 4))
    t.mapa(bx, by, ['.uuuu', 'u....'])                                        # bolso


# ------------------------------------------------------------------ folhas
def parado(i):
    t = Tela()
    d = 1 if i % 8 in (3, 4, 5, 6) else 0
    at = 1 if i % 8 in (4, 5, 6, 7) else 0                                    # a orelha chega atrasada
    olho = {11: 'meio', 12: 'fechado', 13: 'meio'}.get(i, 'aberto')
    rabo(t, 20, 53, 35 + 12 * at)
    braco(t, (33, 46 + d), (35.2, 51.5 + d), longe=True)
    pe(t, 24, 61, True, quadril=(25, 55))
    pe(t, 30, 61, quadril=(30, 55))
    tronco(t, (28, 43 + d), (28, 55))
    braco(t, (23.3, 46 + d), (22, 50.3 + d))
    cabeca(t, 28, 31 + d, olho, o1=8 + 5 * at, o2=-8 - 6 * at)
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
    rabo(t, 20.5, 53 + d, 40 + 15 * at)
    braco(t, (32.5, 46 + d), (33.5 + 4 * c, 51.3 + d - abs(c)), longe=True)
    pe(t, 27 + xl, 61 - hl, True, .5 * (hl > 1 and xl < 0), (27, 55))
    pe(t, 28 + xp, 61 - hp, False, .5 * (hp > 1 and xp < 0), (28.5, 55))
    tronco(t, (29, 43 + d), (28, 55 + d))
    braco(t, (24, 46 + d), (23.6 - 4.2 * c, 51.6 + d - abs(c)))
    cabeca(t, 29, 31 + d, o1=10 + 9 * at, o2=-8 - 8 * at)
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
    rabo(t, 19, 52 + d, 55 + 20 * at)
    # os dois bracos rodam pro alto, desencontrados, como crianca correndo
    def mao(om, fase):
        g = a + fase
        return om[0] + 3 * math.cos(g), om[1] + 5.5 * math.sin(g)
    o2, o1 = (34, 45.5 + d), (23, 46 + d)
    m2 = mao((o2[0] + 7, o2[1] - .5), 0)
    braco(t, o2, m2, longe=True)
    pe(t, 26 + xl, 61 - max(hl, ar), True, .9 * (hl > 1 and xl < 1), (26.5, 54 + d))
    pe(t, 27 + xp, 61 - max(hp, ar), False, .9 * (hp > 1 and xp < 1), (28, 54 + d))
    tronco(t, (30, 43 + d), (27, 55 + d))
    m1 = mao((o1[0] - 7.5, o1[1] - 2.5), math.pi)
    cabeca(t, 31, 31 + d, boca='ofego', o1=32 + 12 * at, o2=-8 - 8 * at)
    braco(t, o1, m1)
    return t


def assustado():
    t = Tela()
    rabo(t, 21, 56, -50)                                                      # rabo entre as pernas
    pe(t, 25, 61, True, quadril=(26, 56))
    pe(t, 30, 61, quadril=(29.5, 56))
    tronco(t, (28, 44), (28, 56))
    braco(t, (33.5, 48), (26, 48.8), (34.5, 50.5), longe=True)
    braco(t, (22.8, 48), (30.5, 52.4), (22.3, 52.4))
    cabeca(t, 28, 32, 'susto', 'susto', 'medo', o1=-4, o2=6)
    return t


def chorando():
    t = Tela()
    rabo(t, 20, 54, -35)
    braco(t, (33, 46), (35, 52), longe=True)
    pe(t, 24, 61, True, quadril=(25, 55))
    pe(t, 30, 61, quadril=(30, 55))
    tronco(t, (28, 44), (28, 56))
    braco(t, (23.3, 47), (22.2, 51.3))
    cabeca(t, 28, 32, 'choro', 'choro', 'medo', o1=2, o2=-2)
    for x, l in ((23, 5), (36, 5)):                                           # o rastro das lagrimas na bochecha
        t.mapa(x, 37, ['TTQ'] * (l - 1) + ['.T.'])
    return t


def sentado():
    t = Tela()
    rabo(t, 19, 58, 10)
    braco(t, (33, 51), (35.5, 55.5), longe=True)
    t.parte(capsula((29, 57.5), (36, 58), 2) | elipse(38, 56.2, 2.4, 3.6), 's')
    tronco(t, (27, 47), (27, 59))
    t.parte(capsula((27, 58.4), (32, 58.4), 2.2) | elipse(34, 57, 2.6, 3.9), 'c')
    braco(t, (22.5, 51), (27.5, 55), (21.8, 54.5))
    cabeca(t, 28, 35, 'baixo', 'triste', 'medo', o1=4, o2=-4)
    return t


def dormindo():
    t = Tela()
    corpo = elipse(17.5, 51.5, 13.5, 9.4, 2.4)
    t.parte(corpo, 't')
    t.parte(elipse(24, 45, 6, 3.4), 'u')
    t.parte(elipse(13, 58, 5, 2.4, 2.5), 'c')                 # pata de tras recolhida
    t.parte(capsula((4, 55), (6.5, 58.5), 1.7), 'a')
    cabeca(t, 33, 49, 'fechado', 'dorme', o1=16, o2=-6)
    return t


FOLHAS = {
    'parado': [parado(i) for i in range(16)], 'andar': [andar(i) for i in range(8)],
    'correr': [correr(i) for i in range(8)], 'extra': [assustado(), chorando(), sentado(), dormindo()],
}


def confere():
    """cranio, mancha e focinho de todo quadro tem que ser iguais, pixel a pixel, aos do parado 0.
    Fora da conta: a caixa dos olhos, a da boca, as lagrimas e onde a orelha balanca (coluna -6 pra tras)."""
    def pega(t):
        ix, iy = t.cabecas
        corte = np.s_[iy - 13:iy + 12, ix - 5:ix + 14]
        return t.a[corte], t.cranio[corte]
    base, dentro = pega(FOLHAS['parado'][0])
    fixo = dentro.copy()
    fixo[6:18, :7] = fixo[6:18, 11:17] = False                                # olhos e sobrancelhas
    fixo[18:23, 5:12] = False                                                 # boca
    for nome, qs in FOLHAS.items():
        for i, q in enumerate(qs):
            a, d = pega(q)
            lagrima = (a[..., :3] == COR['T']).all(2) | (a[..., :3] == COR['Q']).all(2)
            dif = int(((a != base).any(2) & fixo & ~lagrima).sum() + (d != dentro).sum())
            assert dif == 0, 'cabeca diferente em %s %d: %d px' % (nome, i, dif)
    print('cabeca igual nos', sum(map(len, FOLHAS.values())), 'quadros;', int(fixo.sum()), 'px conferidos em cada')


def previas(pasta, folhas):
    fundo = (112, 124, 134, 255)
    fila = Image.new('RGBA', (52 * 5, 68), fundo)
    fila.paste((84, 92, 100, 255), (0, 62, 260, 68))
    for k, n in enumerate(('chaz', 'rilley', None, 'frankie', 'lm')):
        im = folhas['parado'] if n is None else Image.open(os.path.join(SPR, n + '_parado.png')).convert('RGBA')
        fila.alpha_composite(im.crop((0, 0, 52, 64)), (k * 52, 0))
    os.makedirs(pasta, exist_ok=True)
    fila.resize((fila.width * 6, fila.height * 6), 0).convert('RGB').save(os.path.join(pasta, 'preview.png'))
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
    o = ap.parse_args()
    confere()
    folhas = {}
    for nome, qs in FOLHAS.items():
        folhas[nome] = Image.fromarray(np.concatenate([q.a for q in qs], axis=1), 'RGBA')
        folhas[nome].save(os.path.join(o.out, 'filhote_%s.png' % nome))
        print(nome, folhas[nome].size, [folhas[nome].crop((x, 0, x + W, H)).getbbox() for x in range(0, folhas[nome].width, W)])
    if o.contato:
        previas(o.contato, folhas)


if __name__ == '__main__':
    main()
