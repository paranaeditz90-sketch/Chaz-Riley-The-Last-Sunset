#!/usr/bin/env python3
"""Desenha o Andy (primo pequeno do Chaz) em cima dos quadros do Chaz.

Uso:  python3 ferramentas/desenhar_andy.py [--out PASTA]

De onde vem cada parte (nada inventado):
  CABECA  o quadrinho do artista em que o Andy olha pro Chaz, espelhado pra olhar pra direita e passado pra pixel ponto a
          ponto: orelha caida grande do lado de perto, orelha em pe atras do lado de longe, olho em meia-lua, bigodes, ^.
  CORPO   os quadros do Chaz: cada linha de ANDAR e CORRER sao os pes, maos e rabo medidos em chaz_andar.png e
          chaz_correr.png (coordenadas do quadro do Chaz); aqui eles so encolhem pro tamanho de crianca.
  BOTAS   o desenho de corpo inteiro (botas amarelas em bloco).
Quadros de 52x64, virados pra direita, mesmo chao do Chaz (parado: linha 61; andando e correndo: linha 62).
  andy_parado 16 | andy_andar 8 | andy_correr 8 | andy_extra 5: assustado, chorando, sentado, dormindo, contente
"""
import argparse
import math
import os

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
W, H = 52, 64
COR = {
    'K': (28, 12, 14), 'W': (255, 252, 246), 'D': (62, 20, 18), 'R': (128, 44, 32),
    'y': (253, 200, 84), 'o': (250, 170, 66), 'c': (254, 222, 150),          # pelo, orelha e pata, focinho e peito
    'e': (212, 146, 52), 'f': (206, 124, 44),                                # pelo e pata do lado de longe
    'x': (150, 78, 26), 'b': (255, 216, 24), 'g': (206, 156, 14),            # risco fino, bota, bota de longe
    'n': (226, 92, 84), 'm': (140, 32, 28), 'p': (226, 110, 98),             # nariz, boca, lingua
    'T': (120, 190, 236),
}

CABECA = """
.........................KKKKKK...
...........KKK..........KooooooK..
........KKKoooK........KoooooooK..
......KKoooooooKKKKKKKKooooooooK..
....KKoooooooooyyyyyyyyxxoooooK...
...KoooooooooooyyyyyyyyyyxooooK...
..KooooooooooxyyyyyyyyyyyyxoooK...
.KoooooooooooxyyyyyyyyyyyyxoooK...
.KoooooooooooxyyyyyyyyyyyyyxooK...
.KooooooooooKyyyyyyyyyyyyyyxooK...
.KooooooooooKyyyyyyyyyyyyyyxooK...
.KooooooooooKyyyyyyyyyyyyyyyxoK...
.KooooooooooKyyyyyyyyyyyyyyyKK....
..KooooooooKyyyyyyyyyyyyyyyyK.....
..KooooooooKyyyyyyyyyyyyyyyyK.....
..KoooooooKyyyyyyyyyyyyyyyyyK.....
...KooooooKyyyyyyyyyyyyyyyyyK.....
...KoooooKyyyyyyyyycccyyyyyyKK....
....KooooKccccccccccccccccccKK....
....KoooKcccccccccccccccccccKcK...
.....KKKKcccccccccccccccccccKcK...
.......KccccccccccccccccccKKccK...
.......KccKKccccccccccccKK.KKK....
........KK..KKcccccccKKK..........
..............KKKKKKK.............
""".strip('\n').split('\n')

# rosto: (coluna, linha, desenho) em cima da cabeca; '.' deixa o que esta embaixo
OLHO_P = ["..KKKK.", ".KDDDDK", ".KDRRDK", "KWDDDDK", "KWWDDDK", ".KKKKK."]
OLHO_L = ["..KKK", ".KDDD", ".KDRD", "KWDDD", "KWWDD", ".KKKK"]
MEIO_P = [".......", ".......", ".......", "KKKKKKK", "KWWDDDK", ".KKKKK."]
MEIO_L = [".....", ".....", ".....", "KKKKK", "KWWDD", ".KKKK"]
FECHA_P = [".......", ".......", ".......", ".......", "K.....K", ".KKKKK."]
FECHA_L = [".....", ".....", ".....", ".....", "K....", ".KKKK"]
RI_P = [".......", ".......", ".......", "..KKK..", ".K...K.", "K.....K"]
RI_L = [".....", ".....", ".....", "..KK.", ".K..K", "K...."]
SUSTO_P = [".KKKKK.", "KWWWWWK", "KWWDDWK", "KWWDDWK", "KWWWWWK", ".KKKKK."]
SUSTO_L = [".KKKK", "KWWWW", "KWWDD", "KWWDD", "KWWWW", ".KKKK"]
CONT_P = ["..KKKK.", ".KDDDDK", "KWDWRDK", "KWDRDDK", "KWDDDDK", ".KKKKK."]
CONT_L = ["..KKK", ".KDDD", "KWDWR", "KWDDD", "KWDDD", ".KKKK"]
NARIZ = ["nnn", ".n."]
BOCAS = {
    'v': (19, 20, [".K.", "K.K"]),
    'sorri': (18, 19, ["K..K..K", ".KK.KK."]),
    'aberta': (18, 20, [".KKKK.", "KWmmWK", "KmppmK", ".KKKK."]),
    'treme': (18, 20, [".K.K.", "K.K.K"]),
    'nada': (19, 21, ["KK"]),
}
BIGODE = [(9, 18, ["xxx"]), (10, 20, ["xx"]), (25, 18, ["xx"]), (25, 20, ["x"]), (16, 7, ["o.", ".o", ".o"])]

YY, XX = np.mgrid[0:H, 0:W].astype(float)


def capsula(p, q, r0, r1=None):
    r1 = r0 if r1 is None else r1
    dx, dy = q[0] - p[0], q[1] - p[1]
    t = np.clip(((XX - p[0]) * dx + (YY - p[1]) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
    return np.hypot(XX - p[0] - t * dx, YY - p[1] - t * dy) <= r0 + (r1 - r0) * t


def elipse(cx, cy, rx, ry):
    return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1


def poli(pts):
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        if y0 != y1:
            m ^= ((y0 > YY) != (y1 > YY)) & (XX < (x1 - x0) * (YY - y0) / (y1 - y0) + x0)
    return m


def borda(m):
    r = m.copy()
    r[1:] |= m[:-1]
    r[:-1] |= m[1:]
    r[:, 1:] |= m[:, :-1]
    r[:, :-1] |= m[:, 1:]
    return r & ~m


def peca(g, partes, chao=61, risco='K'):
    """pinta varias mascaras (mascara, cor) como uma peca so, com contorno de 1 px em volta; nada passa do chao"""
    partes = [(m & (YY < chao), c) for m, c in partes]
    tudo = np.logical_or.reduce([m for m, _ in partes])
    g[borda(tudo)] = risco
    for m, c in partes:
        g[m] = c


def carimba(g, x, y, linhas):
    for j, l in enumerate(linhas):
        for i, c in enumerate(l):
            if c != '.' and 0 <= y + j < H and 0 <= x + i < W:
                g[y + j, x + i] = c


def cabeca(g, x, y, olhos=(OLHO_P, OLHO_L), boca='v', lagrima=0):
    carimba(g, x, y, CABECA)
    carimba(g, x + 11, y + 12, olhos[0])
    carimba(g, x + 23, y + 12, olhos[1])
    carimba(g, x + 19, y + 17, NARIZ)
    for bx, by, d in BIGODE:
        carimba(g, x + bx, y + by, d)
    bx, by, d = BOCAS[boca]
    carimba(g, x + bx, y + by, d)
    if lagrima:
        carimba(g, x + 12, y + 18, ["TT", "TT", "TT", ".T"])
        carimba(g, x + 25, y + 18, ["TT", "TT", "T."])


# ---- corpo do Chaz encolhido ------------------------------------------------------------------------------------------
ESC = 0.62          # do corpo do Chaz pro do Andy
MEIO = 25           # coluna do meio do corpo, igual nos dois


def p(x, y, chao):
    """ponto do quadro do Chaz -> quadro do Andy"""
    return MEIO + (x - MEIO) * ESC, chao - (chao - y) * ESC


def bota(px, py, ang):
    """bota em bloco: cano reto e bico pra frente; (px, py) e o tornozelo, ang a inclinacao da canela"""
    if not ang:
        return poli([(px + u, py + v) for u, v in [(-2.5, -1.5), (2.5, -1.5), (2.5, .5), (3.5, 1.5), (3.5, 3.5), (-2.5, 3.5)]])
    ca, sa = math.cos(ang), math.sin(ang)

    def q(u, v):
        return px + u * ca - v * sa, py + u * sa + v * ca
    return capsula(q(0, -.3), q(0, 1.3), 2.3) | capsula(q(0, 1.4), q(1.4, 1.4), 2.2)


def corpo(g, chao, sobe, pe_p, pe_l, mao_p, mao_l, rabo):
    """pe = (x, y, inclinacao em graus) da sola no quadro do Chaz; mao = (x, y); rabo = meio e ponta"""
    def pt(q):
        return p(q[0], q[1], chao)
    qx, qy = MEIO, chao - 8 + sobe                 # quadril
    ox, oy = MEIO, chao - 15 + sobe                # ombro
    # rabo pontudo
    m, t = pt(rabo[0]), pt(rabo[1])
    peca(g, [(capsula((qx - 2, qy - .5), m, 1.4, 1.7) | capsula(m, t, 1.7, .4), 'o')], chao)

    def perna(pe, qx):
        a = math.radians(pe[2])
        sx, sy = pt(pe)
        sy = min(sy, chao - 1)
        tx, ty = sx + math.sin(a) * 3, sy - math.cos(a) * 3
        tx, ty = round(tx), round(ty * 2) / 2
        return capsula((qx, qy), (tx, ty - .5), 2.4, 2.0), bota(tx, ty, a)

    # lado de longe
    lm = pt(mao_l)
    peca(g, [(capsula((ox + 3, oy + 1), lm, 1.4), 'e'), (capsula(lm, lm, 1.9), 'f')], chao)
    pl, bl = perna(pe_l, qx + .5)
    peca(g, [(pl, 'e')], chao)
    peca(g, [(bl, 'g')], chao)
    # tronco e perna de perto, uma peca so
    pp, bp = perna(pe_p, qx - .3)
    tr = poli([(ox - 3.5, oy - 3), (ox + 4, oy - 3), (qx + 3.7, qy + 1.6), (qx - 3.5, qy + 1.6)])
    peito = elipse(ox + 2, oy + 1.5, 2.2, 5) & tr
    peca(g, [(tr | pp, 'y'), (peito, 'c')], chao)
    peca(g, [(bp, 'b')], chao)
    # braco de perto com pata laranja
    mp = pt(mao_p)
    peca(g, [(capsula((ox - 2.5, oy + .5), mp, 1.4), 'y'), (capsula(mp, mp, 1.9), 'o')], chao)


# medidos no Chaz: pe de perto, pe de longe, mao de perto, mao de longe, rabo (meio, ponta)
PARADO = ((29, 61, 0), (20, 61, 0), (17, 45), (36, 44), ((10, 44), (4, 37)))
ANDAR = [
    (0, (34, 62, 0), (18, 61, 22), (17, 47), (37, 45), ((10, 47), (4, 41))),
    (1, (31, 62, 0), (19, 59, 30), (18, 47), (37, 46), ((11, 48), (5, 42))),
    (0, (27, 62, 0), (18, 56, 30), (19, 46), (37, 45), ((11, 47), (5, 41))),
    (-1, (23, 62, 0), (32, 58, 4), (20, 45), (36, 44), ((10, 45), (4, 38))),
    (0, (18, 61, 22), (34, 62, 0), (22, 46), (36, 45), ((10, 47), (4, 41))),
    (1, (19, 59, 30), (31, 62, 0), (21, 47), (36, 46), ((11, 48), (5, 42))),
    (0, (18, 56, 30), (27, 62, 0), (19, 46), (37, 45), ((11, 47), (5, 41))),
    (-1, (32, 58, 4), (23, 62, 0), (18, 45), (38, 44), ((10, 45), (4, 38))),
]
CORRER = [
    (0, (22, 62, 0), (34, 55, 10), (23, 46), (34, 45), ((10, 46), (3, 42))),
    (-1, (13, 61, 28), (35, 57, 0), (31, 44), (30, 44), ((11, 42), (3, 49))),
    (-2, (8, 52, 72), (43, 55, -28), (37, 41), (24, 43), ((10, 38), (3, 43))),
    (-1, (9, 52, 76), (45, 58, -34), (37, 42), (22, 43), ((10, 38), (3, 38))),
    (0, (14, 54, 66), (36, 62, 0), (33, 44), (26, 44), ((12, 42), (7, 36))),
    (0, (22, 57, 34), (27, 62, 0), (23, 46), (37, 45), ((10, 46), (4, 40))),
    (-1, (32, 57, 4), (17, 61, 24), (19, 45), (39, 43), ((10, 43), (3, 49))),
    (-2, (42, 56, -30), (9, 52, 72), (15, 41), (41, 40), ((10, 39), (4, 45))),
]
CAB_X, CAB_Y = 8, 40          # canto da cabeca: coluna e altura acima do chao


def novo():
    return np.full((H, W), '.')


def parado(i):
    g = novo()
    s = [0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0][i]      # a respiracao do Chaz
    corpo(g, 61, s, *PARADO)
    o = {11: (MEIO_P, MEIO_L), 12: (FECHA_P, FECHA_L), 13: (FECHA_P, FECHA_L), 14: (MEIO_P, MEIO_L)}.get(i, (OLHO_P, OLHO_L))
    cabeca(g, CAB_X, 61 - CAB_Y + s, o)
    return g


def andar(i):
    g = novo()
    s, *r = ANDAR[i]
    corpo(g, 62, s, *r)
    cabeca(g, CAB_X, 62 - CAB_Y + s)
    return g


def correr(i):
    g = novo()
    s, *r = CORRER[i]
    corpo(g, 62, s, *r)
    cabeca(g, CAB_X + 2, 62 - CAB_Y + s)
    return g


def patas(g, x, y):
    """as duas patas gordinhas juntas debaixo do queixo, com os gominhos em cima e o antebraco descendo"""
    d = [".KK.KK..", "KooKooK.", "KooooooK", "KooooooK", ".KooooK.", ".KyyyyK.", ".KyyyyK.", ".KyyyyK.", "..KKKK.."]
    carimba(g, x, y, d)
    carimba(g, x + 7, y, [l[::-1] for l in d])


def sentado(g, chao=61):
    peca(g, [(capsula((20, 59), (13, 58), 1.5, 1.8) | capsula((13, 58), (9, 53), 1.8, .4), 'o')])
    peca(g, [(capsula((27, 58), (33, 58.5), 2), 'e')])
    peca(g, [(poli([(33.5, 54.5), (36.5, 54.5), (36.5, 60.5), (33.5, 60.5)]), 'g')])
    tr = poli([(21.5, 43), (29, 43), (30.5, 60.5), (19.5, 60.5)])
    peca(g, [(tr, 'y'), (elipse(27, 49, 2.2, 5), 'c')])
    peca(g, [(capsula((23, 58), (29, 58.5), 1.9), 'y')])
    peca(g, [(poli([(28.5, 55.5), (32.5, 55.5), (32.5, 60.5), (28.5, 60.5)]), 'b')])


def extra(i):
    g = novo()
    if i == 0:          # assustado: encolhido, patas juntas no peito, olho arregalado
        corpo(g, 61, 1, (28, 61, 0), (21, 61, 0), (24, 45), (33, 44), ((13, 53), (9, 58)))
        cabeca(g, CAB_X, 22, (SUSTO_P, SUSTO_L), 'treme')
        patas(g, 18, 45)
    elif i == 1:        # chorando
        corpo(g, 61, 0, *PARADO[:2], (24, 45), (33, 44), ((13, 52), (8, 56)))
        cabeca(g, CAB_X, 21, (RI_P, RI_L), 'aberta', 1)
    elif i == 2:
        sentado(g)
        peca(g, [(capsula((21.5, 49), (22.5, 54), 1.4), 'y'), (capsula((23, 55), (23, 55), 1.9), 'o')])
        cabeca(g, CAB_X, 25)
    elif i == 3:        # dormindo: deitado de bruco, cabeca no chao
        peca(g, [(capsula((9, 58), (4, 58), 1.6) | capsula((4, 58), (2, 53), 1.6, .4), 'o')])
        peca(g, [(capsula((11, 56), (24, 55), 4.4), 'y')])
        peca(g, [(poli([(5.5, 56.5), (11.5, 56.5), (11.5, 60.5), (5.5, 60.5)]), 'b')])
        cabeca(g, 16, 37, (FECHA_P, FECHA_L), 'nada')
    else:               # contente, patas no queixo
        sentado(g)
        cabeca(g, CAB_X, 25, (CONT_P, CONT_L), 'sorri')
        patas(g, 18, 47)
    return g


def rgba(g):
    a = np.zeros((H, W, 4), np.uint8)
    for k, c in COR.items():
        a[g == k] = (*c, 255)
    return Image.fromarray(a, 'RGBA')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR)
    out = ap.parse_args().out
    for nome, f, n in (('parado', parado, 16), ('andar', andar, 8), ('correr', correr, 8), ('extra', extra, 5)):
        folha = Image.new('RGBA', (W * n, H))
        for i in range(n):
            q = rgba(f(i))
            x0, y0, x1, y1 = q.getbbox()
            assert x0 >= 1 and x1 <= W - 1 and y0 >= 1 and y1 <= H - 1, (nome, i, q.getbbox())
            folha.paste(q, (i * W, 0))
        folha.save(os.path.join(out, 'andy_%s.png' % nome))


if __name__ == '__main__':
    main()
