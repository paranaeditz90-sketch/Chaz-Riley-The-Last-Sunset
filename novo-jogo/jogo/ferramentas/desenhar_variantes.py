#!/usr/bin/env python3
"""Desenha as VARIANTES de zumbi (corredor, vomitador, sapador, incendiario) e os objetos delas.

Uso:  python3 desenhar_variantes.py [--out PASTA_DOS_SPRITES] [--contato ARQUIVO.png] [--ref PASTA_DO_ZUMBI_NORMAL]

Tudo desenhado por codigo, sem copiar sprite nenhum. Mesmo encaixe do zumbi normal: quadros de 52x64 olhando
pra direita, pe na linha 62, tronco comecando na linha 36 (embaixo da cabeca), ombro em x ~ 32, e o jogo desenha
braco de tras, corpo, cabeca, braco da frente. O jogo separa tronco e pernas na linha 50.
  zumbi_<v>_corpo.png    8 quadros de andar (0 = pe de perto na frente, 4 = pe de perto atras)
  zumbi_<v>_cabecas.png  4: cabeca A fechada, A aberta, cabeca B fechada, B aberta
  zumbi_<v>_bracos.png   4: frente, tras, toco da frente, toco de tras
  zumbi_props.png        14 quadros de 32x32 (ver PEGADA e props())
"""
import argparse
import math
import os

import numpy as np
from PIL import Image, ImageDraw

QL, QA = 52, 64
BOB = [0, 1, 0, -1, 0, 1, 0, -1]
VARIANTES = ['corredor', 'vomitador', 'sapador', 'incendiario']
K = (22, 20, 18)            # contorno
OSSO, SANGUE, SANGUE2, GOELA = (226, 220, 196), (150, 22, 26), (92, 12, 16), (60, 8, 12)
OLHO = (196, 198, 164)
VOM = [(214, 232, 96), (160, 196, 52), (104, 138, 36)]
FOGO = [(255, 240, 150), (255, 186, 56), (240, 112, 32), (176, 48, 24)]
FERRO = [(176, 184, 186), (124, 132, 138), (84, 90, 98)]
MADEIRA = [(158, 108, 62), (112, 72, 42)]

# pele: clara, escura, funda
PELE = {
    'corredor': [(176, 166, 142), (134, 122, 106), (98, 86, 78)],
    'vomitador': [(180, 184, 82), (140, 146, 60), (102, 108, 44)],
    'sapador': [(126, 140, 102), (92, 104, 76), (68, 78, 58)],
    'incendiario': [(98, 86, 82), (72, 62, 60), (50, 43, 42)],
}
# onde a mao segura, em pixels dentro do quadro de 32x32 de zumbi_props.png
PEGADA = {0: (6, 27), 1: (4, 18), 2: (6, 5), 3: (16, 17), 4: (16, 17), 5: (17, 17)}


# ---------- motor: mascaras booleanas com contorno de 1 px ----------
class Tela:
    def __init__(self, w=QL, h=QA):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)
        self.yy, self.xx = np.mgrid[0:h, 0:w].astype(float)

    def elipse(self, cx, cy, rx, ry, n=2.0):
        return limpa(np.abs((self.xx - cx) / rx) ** n + np.abs((self.yy - cy) / ry) ** n <= 1)

    def poli(self, *pts):
        im = Image.new('1', (self.w, self.h))
        ImageDraw.Draw(im).polygon([(round(x), round(y)) for x, y in pts], fill=1, outline=1)
        return np.array(im)

    def ret(self, x0, y0, x1, y1):
        return (self.xx >= x0) & (self.xx <= x1) & (self.yy >= y0) & (self.yy <= y1)

    def membro(self, pts, raios):
        m = np.zeros((self.h, self.w), bool)
        for (p, q), (r, s) in zip(zip(pts, pts[1:]), zip(raios, raios[1:])):
            dx, dy = q[0] - p[0], q[1] - p[1]
            t = np.clip(((self.xx - p[0]) * dx + (self.yy - p[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            m |= np.hypot(self.xx - p[0] - t * dx, self.yy - p[1] - t * dy) <= r + (s - r) * t
        return limpa(m)

    def pinta(self, m, cor):
        self.a[m] = tuple(cor) + (255,)

    def forma(self, m, cor, sombra=None, lado=(2, -2), contorno=True):
        """contorno por fora, cor chapada e uma sombra do lado de tras/baixo"""
        if contorno:
            self.pinta(borda(m), K)
        self.pinta(m, cor)
        if sombra:
            self.pinta(m & ~move(m, *lado), sombra)
        return m

    def px(self, cor, *pts):
        for x, y in pts:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.a[y, x] = tuple(cor) + (255,)

    def mapa(self, x, y, linhas, cores):
        for j, l in enumerate(linhas):
            for i, c in enumerate(l):
                if c in cores:
                    self.px(cores[c], (x + i, y + j))

    def img(self):
        return Image.fromarray(self.a, 'RGBA')


def move(m, dx, dy):
    r = np.zeros_like(m)
    h, w = m.shape
    r[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    return r


def borda(m):
    return (move(m, 1, 0) | move(m, -1, 0) | move(m, 0, 1) | move(m, 0, -1)) & ~m


def limpa(m):
    """tira o pixel sozinho que sobra na ponta das curvas (so quando a forma tem mais de 2 px)"""
    if m.sum() < 9:
        return m
    viz = sum(move(m, *d).astype(int) for d in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    return m & (viz >= 2)


# ---------- pernas ----------
def pe_no_ciclo(k, frente, tras, chao, sobe):
    """k de 0 a 8. 0..4 pe no chao indo pra tras, 4..8 no ar vindo pra frente. Devolve x, y e giro do pe."""
    f = (k % 8) / 8
    if f < 0.5:
        x, y, g = frente + (tras - frente) * f * 2, chao, 0
        if k % 8 == 0:
            g = -0.25
    else:
        u = (f - 0.5) * 2
        x = tras + (frente - tras) * (0.5 - 0.5 * math.cos(math.pi * u))
        y = chao - sobe * math.sin(math.pi * min(1, u * 0.9 + 0.1))
        g = 0.9 * (1 - u) * min(1, sobe / 6)
    return x, y, g


def joelho(q, t, l1, l2):
    dx, dy = t[0] - q[0], t[1] - q[1]
    d = max(1e-6, min(math.hypot(dx, dy), l1 + l2 - 0.01))
    a = math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    b = math.atan2(dy, dx) - a       # joelho dobra pra frente
    return q[0] + l1 * math.cos(b), q[1] + l1 * math.sin(b)


def perna(t, quadril, k, cfg, cores, pe_cores):
    x, y, g = pe_no_ciclo(k, cfg['frente'], cfg['tras'], cfg['chao'], cfg['sobe'])
    cp, sp = cfg['pe']
    # tornozelo em cima do calcanhar; a ponta do pe aponta pra direita e pra baixo quando g > 0
    tor = (x - 1, y - sp * 1.6)
    d = math.hypot(tor[0] - quadril[0], tor[1] - quadril[1])
    j = joelho(quadril, tor, min(cfg['l1'], max(d * cfg.get('dobra', 9), 1)), min(cfg['l2'], max(d * cfg.get('dobra', 9), 1)))
    r = cfg['r']
    m = t.membro([quadril, j, tor], [r[0], r[1], r[2]]) & (t.yy <= tor[1] + 1)
    c, s = math.cos(g), math.sin(g)
    calc = (x - 1, y - sp)
    ponta = (calc[0] + cp * c, min(y - sp + 0.5, calc[1] + cp * s))
    pe = t.membro([calc, ponta], [sp, sp + 0.2]) & (t.yy <= cfg['chao'])
    t.forma(m, cores[0], cores[1])
    t.forma(pe, pe_cores[0], pe_cores[1], (0, -2))
    return m, pe, j, tor, ponta


# ---------- CORREDOR: magro, curvado, correndo ----------
PANO = [(148, 58, 48), (104, 38, 36)]
CALCA = [(84, 98, 120), (60, 70, 90), (42, 50, 66)]


def corpo_corredor(k):
    t, P = Tela(), PELE['corredor']
    b = BOB[k]
    onda = [0, 1, 2, 1, 0, -1, -2, -1]
    o, o2 = onda[k], onda[(k + 2) % 8]
    cfg = dict(frente=36, tras=7, chao=61, sobe=11, pe=(6, 2.3), l1=9, l2=9, r=(3, 2.4, 1.7))
    perna(t, (20, 50 + b), k + 4, dict(cfg, chao=60), (CALCA[1], CALCA[2]), (P[1], P[2]))
    # camisa rasgada voando atras
    t.forma(t.poli((26, 39), (15, 41), (5, 38 + o), (9, 41 + o), (3, 43 + o2), (10, 45 + o), (7, 48 + o2), (19, 50)), PANO[1])
    m, _, j, tor, _ = perna(t, (20, 50 + b), k, cfg, (CALCA[0], CALCA[1]), (P[0], P[1]))
    # barra da calca rasgada: canela aparecendo
    canela = m & (np.hypot(t.xx - tor[0], t.yy - tor[1]) < 4.6)
    t.pinta(canela, P[0])
    t.pinta(m & (np.hypot(t.xx - j[0], t.yy - j[1]) < 1.6), P[1])
    # tronco inclinado, costela aparecendo
    tr = t.poli((23, 36), (35, 36), (34, 42 + b), (27, 49 + b), (23, 52 + b), (16, 51 + b), (16, 46 + b))
    t.forma(tr, P[0], P[1], (2, 0))
    t.pinta(tr & ((t.xx - t.yy) < -19), PANO[0])
    t.pinta(tr & ((t.xx - t.yy) < -26), PANO[1])
    for x, y in ((26, 41), (27, 43), (25, 45)):
        t.px(P[2], (x, y + b), (x + 1, y + b), (x + 2, y - 1 + b), (x + 3, y - 1 + b))
    t.px(SANGUE, (30, 39), (31, 39), (31, 40), (32, 41), (22, 47 + b), (21, 48 + b))
    return t.img()


def cabeca_corredor(tipo, aberta):
    t, P = Tela(), PELE['corredor']
    cr = t.elipse(29, 24, 17, 12.6, 2.6)
    if tipo == 0:    # vira-lata de orelha comprida jogada pra tras
        t.forma(t.poli((31, 12), (22, 4), (12, 3), (17, 7), (15, 9), (24, 15)), P[1], P[2])
        foc = t.elipse(43, 31, 6.4, 5)
    else:            # gato arrepiado
        t.forma(t.poli((38, 13), (33, 2), (29, 13)), P[1], P[2])
        foc = t.elipse(41, 31, 6, 4.6)
        cr |= t.poli((15, 28), (7, 27), (13, 31), (9, 35), (18, 35)) | t.poli((14, 20), (8, 18), (15, 25))
    q = cr | foc
    t.forma(q, P[1], P[2])
    if tipo == 0:
        o = t.forma(t.poli((21, 13), (11, 10), (1, 13), (6, 15), (3, 18), (9, 18), (8, 21), (17, 21)), P[1], P[2])
        t.px(SANGUE, (7, 15), (8, 16), (5, 17))
    else:
        t.forma(t.poli((25, 13), (9, 1), (12, 9), (10, 11), (15, 20)), P[1], P[2])
        t.pinta(t.poli((20, 13), (13, 6), (16, 14)), (150, 92, 86))
    t.pinta(foc & t.ret(36, 27, 50, 40), P[0])
    t.pinta(t.ret(26, 13, 33, 14) & q, P[0])
    # topete ralo
    t.px(K, (27, 10), (26, 9), (30, 10), (30, 9), (31, 8), (34, 11), (34, 10))
    # olhos vermelhos arregalados, um maior que o outro, com olheira
    t.pinta(t.elipse(28.5, 23.5, 6.6, 6), P[2])
    t.pinta(t.elipse(41, 23, 4.6, 5), P[2])
    t.pinta(t.elipse(28.5, 23.5, 5.2, 4.7), (214, 40, 36))
    t.pinta(t.elipse(41, 23, 3.3, 3.7), (214, 40, 36))
    t.px((255, 214, 120), (30, 23), (31, 23), (30, 24), (31, 24), (42, 23), (42, 24))
    t.px(SANGUE2, (24, 21), (25, 22), (25, 26), (39, 21), (39, 25))
    # sobrancelha brava
    t.px(K, (23, 17), (24, 17), (25, 18), (26, 18), (27, 18), (28, 19), (29, 19), (30, 19), (31, 20), (38, 20), (39, 19), (40, 19), (41, 18), (42, 18), (43, 17))
    nx = 47 if tipo == 0 else 44
    t.px(K, (nx, 28), (nx + 1, 28), (nx, 29), (nx - 1, 28), (nx + 1, 29))
    if aberta:
        b = t.poli((31, 31), (47, 31), (46, 37), (40, 39), (34, 37))
        t.forma(b, GOELA)
        t.px(OSSO, *[(x, 31) for x in range(32, 47)], *[(x, 32) for x in range(33, 47, 3)])
        t.px(OSSO, (35, 36), (38, 37), (41, 37), (44, 36))
        t.px(SANGUE, (37, 35), (38, 35), (39, 35), (40, 35), (41, 35))
    else:            # dentes cerrados a mostra
        t.pinta(t.ret(32, 32, 46, 34), K)
        t.px(OSSO, *[(x, 33) for x in range(33, 46) if x % 3])
        t.px(SANGUE, (34, 35), (34, 36), (41, 35))
    return t.img()


# ---------- VOMITADOR: barrigudo e amarelado ----------
def corpo_vomitador(k):
    t, P = Tela(), PELE['vomitador']
    b = BOB[k]
    cfg = dict(frente=33, tras=15, chao=61, sobe=3, pe=(7, 2.6), l1=5, l2=5, r=(4.2, 3.8, 3.4), dobra=.52)
    t.forma(t.membro([(10, 50 + b), (5, 47 + b)], [2.4, 1.5]), P[0], P[1])
    perna(t, (25, 54), k + 4, dict(cfg, chao=60), (P[1], P[2]), (P[1], P[2]))
    perna(t, (22, 54), k, cfg, (P[0], P[1]), (P[0], P[1]))
    # barriga: a bola que da a silhueta. Balanca um tiquinho atrasada do passo
    b2 = BOB[(k - 1) % 8]
    bar = t.elipse(25.5, 46.6 + b2 * .6, 17.6, 9, 2.2) | t.poli((14, 36), (34, 36), (38, 42), (10, 42))
    t.forma(bar, P[0], P[1], (3, -3))
    t.pinta(t.elipse(30, 47 + b2 * .6, 11.6, 6.8) & bar, (208, 204, 128))
    # colete que nao fecha mais
    col = [(120, 92, 66), (88, 66, 48)]
    t.pinta(bar & (t.xx < 19 - (t.yy - 36) * .28), col[0])
    t.pinta(bar & (t.xx < 19 - (t.yy - 36) * .28) & ~move(bar, 2, -1), col[1])
    f = [(round(19 - (y - 36) * .28), y) for y in range(36, 56)]
    t.px(K, *[p for p in f if bar[p[1], p[0]]])
    # pele rachada na barriga com o caldo aparecendo, umbigo e bolhas
    y = 50 + b2
    t.px(P[2], (24, y - 2), (25, y - 1), (26, y - 1), (27, y), (28, y), (29, y - 1), (30, y + 1), (31, y + 2), (24, y + 1), (23, y + 2))
    t.px(VOM[0], (26, y), (27, y + 1), (28, y + 1), (29, y))
    t.px(VOM[1], (28, y + 2), (28, y + 3))
    for x, yy in ((20, y + 1), (39, y - 3), (35, y + 2)):
        t.px(P[2], (x - 1, yy), (x + 1, yy), (x, yy + 1), (x, yy - 1))
        t.px(OSSO, (x, yy))
    # baba que escorreu no peito
    t.px(VOM[1], *[(30, yy) for yy in range(36, 43)], *[(31, yy) for yy in range(36, 46)], *[(32, yy) for yy in range(36, 41)])
    t.px(VOM[0], (31, 38), (31, 39), (31, 44))
    return t.img()


def cabeca_vomitador(tipo, aberta):
    t, P = Tela(), PELE['vomitador']
    cr = t.elipse(27, 21, 18.5, 13, 2.6) | t.elipse(28, 29, 20.6, 8.6, 2.5)   # papada larga
    if tipo == 0:
        t.forma(t.poli((38, 9), (44, 9), (48, 14), (50, 22), (47, 24), (43, 17)), P[1], P[2])
    else:
        t.forma(t.elipse(41, 9, 4.6, 4.6), P[1], P[2])
        t.forma(t.elipse(12, 9, 5.6, 5.6), P[1], P[2])
        t.pinta(t.elipse(12, 9, 2.8, 2.8), P[2])
    t.forma(cr, P[1], P[2])
    if tipo == 0:    # orelha caida comprida
        t.forma(t.poli((16, 8), (9, 9), (4, 15), (3, 26), (6, 29), (10, 26), (13, 17), (18, 12)), P[2], None)
        t.pinta(t.poli((9, 11), (6, 16), (6, 22), (9, 16)), P[1])
    # inchaco claro e bolhas
    t.pinta(t.elipse(25, 11, 6, 2.4), P[0])
    for x, y in ((18, 14), (34, 12), (15, 27)):
        t.pinta(t.ret(x, y, x + 1, y + 1), OSSO)
        t.px(P[2], (x - 1, y), (x - 1, y + 1), (x, y + 2), (x + 1, y + 2), (x + 2, y + 1))
    # olhos caidos, cada um olhando pra um lado
    for cx, w, py in ((26, 5, 21), (41, 4, 19)):
        o = t.elipse(cx, 20, w, 4.2, 2.8)
        t.pinta(borda(o) & (t.yy > 20), K)
        t.pinta(o, (232, 226, 160))
        t.pinta(o & (t.yy < 18.5), P[2])      # palpebra pesada
        t.px(SANGUE, (cx + (1 if cx > 30 else -1), py), (cx + (2 if cx > 30 else 0), py))
    t.px(P[2], (23, 26), (24, 27), (25, 27), (26, 27), (39, 26), (40, 26), (41, 26))
    if aberta:       # bocarra com o jato comecando
        b = t.elipse(36, 31.5, 9.6, 6.8, 2.5)
        t.forma(b, GOELA)
        t.pinta(b & (t.yy > 31), VOM[1])
        t.pinta(b & (t.yy == 31) & (t.xx % 3 != 0), VOM[1])
        t.px(OSSO, *[(x, y) for x in (30, 31, 35, 36, 40, 41) for y in (26, 27)])
        j = t.poli((34, 33), (46, 33), (48, 37), (46, 40), (43, 38), (42, 41), (39, 39), (37, 41), (35, 38))
        t.forma(j, VOM[1], VOM[2], (1, -1))
        t.pinta(t.poli((38, 34), (44, 34), (45, 36), (40, 36)), VOM[0])
        t.px(VOM[0], (39, 38), (46, 38), (32, 34), (33, 35))
        t.px(K, (35, 23), (36, 23), (37, 23), (36, 24))
    else:            # bochecha cheia segurando, baba escorrendo
        t.pinta(t.elipse(35, 31, 9, 4.4), P[0])
        t.px(K, (33, 26), (34, 26), (35, 26), (36, 26), (37, 26), (34, 27), (35, 27), (36, 27), (35, 28))
        t.px(K, (28, 33), (29, 32), (30, 31), (31, 31), (32, 32), (33, 31), (34, 31), (35, 32), (36, 32), (37, 31), (38, 31), (39, 32), (40, 31), (41, 31), (42, 32), (43, 33))
        t.px(VOM[1], *[(31, y) for y in range(32, 38)], *[(32, y) for y in range(33, 40)], *[(39, y) for y in range(33, 37)], (36, 33), (37, 33), (38, 33), (33, 33))
        t.px(VOM[0], (32, 35), (32, 39), (39, 36), (37, 32))
    return t.img()


# ---------- SAPADOR: grandao, avental de couro, capacete e barba ----------
FARDA = [(66, 82, 118), (46, 58, 88), (34, 42, 64)]
COURO = [(170, 122, 74), (128, 88, 54), (92, 62, 40)]
BOTA = [(96, 76, 64), (66, 52, 46)]
LATAO = [(214, 170, 76), (150, 112, 48)]


def corpo_sapador(k):
    t = Tela()
    b = BOB[k]
    cfg = dict(frente=32, tras=15, chao=61, sobe=4, pe=(8, 3), l1=6, l2=6, r=(4.8, 4.4, 4), dobra=.53)
    perna(t, (26, 52), k + 4, dict(cfg, chao=60), (FARDA[1], FARDA[2]), (BOTA[1], BOTA[1]))
    # aba da farda atras
    s = [0, 0, 1, 1, 0, 0, -1, -1][k]
    t.forma(t.poli((13, 46), (8 + s, 55), (12 + s, 57), (19, 55)), FARDA[1], FARDA[2])
    perna(t, (21, 52), k, cfg, (FARDA[0], FARDA[1]), (BOTA[0], BOTA[1]))
    tr = t.poli((12, 36), (37, 36), (39, 40), (39, 47), (37, 52), (13, 52), (10, 47), (10, 40))
    t.forma(tr, FARDA[0], FARDA[1], (3, -1))
    # avental de couro ate o joelho, balancando com o passo
    bal = [2, 1, 0, -1, -1, -1, 0, 1][k]
    av = t.poli((20, 38), (37, 38), (39, 47), (39 + bal, 54), (34 + bal, 55), (29 + bal, 54), (20 + bal, 55), (18, 47))
    t.forma(av, COURO[0], COURO[1], (2, -2))
    t.px(COURO[2], *[(x, 48) for x in range(18, 40)], (24, 41), (25, 42), (26, 43), (31 + bal, 53), (32 + bal, 53), (32 + bal, 54), (24 + bal, 52), (24 + bal, 53))
    t.pinta(t.ret(28, 47, 31, 49), LATAO[0])
    t.px(LATAO[1], (29, 48), (30, 48))
    t.px(SANGUE, (33 + bal, 51), (34 + bal, 51), (35 + bal, 51), (34 + bal, 52), (35 + bal, 52), (35 + bal, 53), (22, 44), (23, 44), (23, 45))
    # dragona vermelha no ombro de perto
    t.forma(t.elipse(15, 39.5, 5, 2.6), (176, 48, 42), (120, 30, 32))
    t.px(LATAO[0], (11, 42), (13, 42), (15, 42), (17, 42), (19, 42))
    return t.img()


def cabeca_sapador(tipo, aberta):
    t, P = Tela(), PELE['sapador']
    B = [(206, 202, 188), (164, 158, 146), (120, 114, 106)] if tipo == 0 else [(158, 120, 88), (122, 88, 64), (88, 62, 48)]
    if tipo == 0:
        t.forma(t.poli((43, 17), (49, 19), (50, 27), (47, 30), (44, 26)), P[1], P[2])
    cr = t.elipse(28, 24, 19, 12.6, 2.7)
    t.forma(cr, P[1], P[2])
    # barba cheia em pontas
    ba = t.poli((9, 25), (15, 27), (22, 31), (44, 31), (47, 26), (48, 32), (46, 37), (44, 36), (42, 41), (38, 38), (34, 42), (30, 38), (25, 41), (22, 37), (15, 39), (14, 35), (9, 34))
    t.forma(ba, B[0], B[1], (2, -3))
    for x, y in ((14, 30), (18, 32), (22, 34), (28, 37), (34, 38), (40, 36), (44, 32), (25, 33)):
        t.px(B[2], (x, y), (x, y + 1), (x + 1, y + 2))
    if tipo == 0:
        t.forma(t.poli((8, 17), (13, 18), (14, 26), (10, 32), (5, 30), (4, 22)), P[2])
        t.px(P[1], (7, 20), (7, 21), (6, 22), (6, 23), (6, 24))
    # olhos pequenos embaixo do capacete
    t.pinta(t.ret(20, 20, 45, 21) & cr, P[2])
    for x0, x1 in ((22, 30), (37, 43)):
        t.pinta(t.ret(x0, 22, x1, 26) & ~((t.xx == x0) & (t.yy == 26)), OLHO)
        t.pinta(t.ret(x0, 27, x1 - 1, 27), K)
    t.px(SANGUE, (27, 24), (28, 24), (41, 24), (42, 24))
    # cicatriz e nariz gordo
    t.pinta(t.ret(32, 24, 35, 27), P[0])
    t.pinta(t.ret(32, 27, 37, 29), K)
    t.px(P[2], (33, 27))
    # bigode
    bg = t.poli((34, 30), (28, 30), (23, 33), (20, 33), (22, 35), (28, 34), (34, 32)) | \
        t.poli((36, 30), (41, 30), (44, 32), (47, 32), (45, 34), (40, 33), (36, 32))
    if aberta:
        b = t.ret(27, 33, 42, 37) & ~((t.yy == 37) & ((t.xx < 28) | (t.xx > 39)))
        t.forma(b, GOELA)
        t.px(OSSO, (28, 36), (31, 36), (36, 36), (39, 36), (31, 34), (34, 34), (37, 34), (40, 34))
        t.px(SANGUE, (32, 35), (33, 35), (34, 35), (35, 35), (33, 38), (33, 39), (33, 40))
    t.pinta(move(bg, 0, 1) | borda(bg) & (t.yy > 30), B[2])
    t.forma(bg, B[0], contorno=False)
    t.px(B[2], (35, 30), (35, 31), (35, 32))
    if not aberta:
        t.px(SANGUE, (33, 34), (34, 34), (35, 34), (36, 34), (34, 35), (34, 36), (34, 37), (36, 35))
    # capacete de ferro amassado, com crista, rebites, ferrugem e escudo de latao
    if tipo == 1:
        t.forma(t.elipse(11, 6, 4.4, 4.4), P[1], P[2])
        t.forma(t.elipse(44, 7, 3.8, 3.8), P[1], P[2])
    dome = t.elipse(27.5, 17, 19, 14.6, 2.3) & (t.yy <= 16)
    dome &= ~t.elipse(40, 2, 5, 4)          # amassado
    t.forma(dome, FERRO[1], FERRO[2], (3, 0))
    t.pinta(t.poli((21, 5), (27, 4), (24, 8), (19, 11)) & dome, FERRO[0])
    t.px(K, (36, 7), (37, 8), (38, 8), (37, 9), (36, 10), (39, 9))
    t.px((150, 84, 48), (14, 11), (15, 11), (14, 12), (15, 13), (42, 12), (43, 12), (42, 13), (33, 4), (32, 5))
    aba = t.poli((6, 16), (48, 16), (50, 18), (49, 19), (6, 19), (4, 18))
    t.forma(aba, FERRO[0], FERRO[2], (0, -2))
    for x in (9, 16, 23, 38, 45):
        t.px(K, (x, 17))
    t.forma(t.poli((27, 9), (34, 9), (34, 13), (31, 16), (30, 16), (27, 13)), LATAO[0], LATAO[1])
    t.px(K, (29, 11), (32, 11), (30, 12), (31, 12), (29, 13), (32, 13))
    return t.img()


# ---------- INCENDIARIO: acendedor de lampiao carbonizado ----------
CASACO = [(92, 66, 62), (66, 47, 47), (46, 33, 35)]


def corpo_incendiario(k):
    t, P = Tela(), PELE['incendiario']
    b = BOB[k]
    cfg = dict(frente=33, tras=16, chao=61, sobe=4, pe=(7, 2.5), l1=6, l2=6.5, r=(3.4, 3, 2.4), dobra=.56)
    s, s2 = [0, 1, 1, 0, 0, -1, -1, 0][k], [1, 1, 0, 0, -1, -1, 0, 0][k]
    perna(t, (25, 51), k + 4, dict(cfg, chao=60), (P[1], P[2]), (P[2], P[2]))
    # cauda do casaco queimada: a barra ainda esta em brasa
    ca = t.poli((14, 42), (25, 44), (23, 54), (20 + s, 57), (17 + s, 54), (13 + s, 59), (10 + s2, 55), (5 + s2, 57), (8, 50))
    t.forma(ca, CASACO[1], CASACO[2])
    brasa = ca & ~move(ca, 0, -1) & (t.yy > 52)
    t.pinta(brasa, FOGO[2])
    t.pinta(brasa & ((t.xx.astype(int) + k) % 4 == 0), FOGO[0])
    perna(t, (23, 51), k, cfg, (P[0], P[1]), ((86, 74, 78), P[2]))
    tr = t.poli((16, 36), (34, 36), (34, 43), (32, 52), (15, 52), (13, 44))
    t.forma(tr, CASACO[0], CASACO[1], (2, -1))
    pe = tr & (t.xx > 25) & (t.xx < 32) & (t.yy < 50 + (t.xx % 2) * 2)
    t.pinta(pe, P[1])
    t.pinta(borda(pe) & tr, CASACO[2])
    # lapela, botoes e rachaduras em brasa (piscam)
    c1, c2 = (FOGO[1], FOGO[2]) if k % 4 < 2 else (FOGO[2], FOGO[3])
    t.px(c2, (28, 38), (29, 39), (29, 40), (28, 41), (30, 42), (28, 45), (29, 46), (18, 47), (19, 48), (19, 49))
    t.px(c1, (28, 42), (29, 42), (28, 43), (18, 48), (30, 39))
    t.px(LATAO[0], (24, 41), (24, 45), (24, 49))
    t.px(P[2], (17, 40), (18, 40), (18, 41), (15, 45), (16, 45))
    return t.img()


def cabeca_incendiario(tipo, aberta):
    t, P = Tela(), PELE['incendiario']
    cr = t.elipse(28, 26, 17.6, 11.6, 2.6)
    if tipo == 0:
        t.forma(t.poli((42, 17), (48, 20), (49, 27), (46, 27), (45, 30), (42, 24)), P[1], P[2])
    else:
        t.forma(t.poli((40, 18), (50, 12), (46, 25)), P[1], P[2])
    t.forma(cr, P[0], P[1], (3, -3))
    if tipo == 0:    # orelha caida comida pelo fogo
        o = t.forma(t.poli((14, 17), (7, 19), (4, 26), (5, 32), (8, 29), (9, 33), (13, 27)), P[1], P[2])
        t.px(FOGO[2], (5, 32), (6, 31), (7, 30), (8, 30), (9, 32), (9, 33), (10, 31))
        t.px(FOGO[0], (8, 29), (9, 31))
    else:            # orelha pontuda dobrada pela aba do chapeu
        t.forma(t.poli((18, 17), (3, 13), (6, 19), (5, 22), (13, 26)), P[1], P[2])
        t.pinta(t.poli((13, 18), (7, 16), (11, 22)), P[2])
        t.px(FOGO[2], (5, 21), (6, 20), (5, 22), (6, 22))
    # focinho queimado ate o osso
    t.pinta(t.elipse(38, 31.5, 7.6, 4.6) & cr, P[1])
    # olhos de brasa
    for cx, w in ((25.5, 4.8), (39.5, 3.6)):
        o = t.elipse(cx, 23.5, w, 3.7, 2.6)
        t.pinta(borda(o), K)
        t.pinta(o, FOGO[2])
        t.pinta(t.elipse(cx + .5, 23.5, w - 1.6, 2.4), FOGO[1])
        t.pinta(t.elipse(cx + 1, 23.5, 1.2, 1.2), FOGO[0])
    t.px(K, (35, 27), (36, 27), (37, 27), (38, 27), (36, 28), (37, 28))
    # rachaduras em brasa na pele
    t.px(FOGO[2], (13, 27), (14, 28), (15, 28), (16, 29), (17, 29), (17, 30), (18, 31), (15, 30), (14, 31), (19, 32), (30, 30), (29, 31), (29, 32), (43, 29), (44, 28))
    t.px(FOGO[1], (16, 28), (17, 31), (29, 30))
    if aberta:       # a goela e uma fornalha
        b = t.poli((31, 30), (45, 30), (44, 35), (41, 37), (34, 37), (32, 35))
        t.forma(b, FOGO[3])
        t.pinta(t.poli((34, 34), (42, 34), (41, 37), (35, 37)), FOGO[2])
        t.pinta(t.poli((36, 36), (40, 36), (39, 37), (37, 37)), FOGO[1])
        t.px(OSSO, *[(x, y) for x in (32, 35, 36, 39, 40, 43) for y in (30, 31)], (34, 36), (42, 35))
        t.px(FOGO[0], (47, 33), (49, 30))
        t.px(FOGO[1], (48, 35), (47, 28))
    else:
        t.pinta(t.ret(31, 31, 44, 33), K)
        t.px(OSSO, *[(x, 32) for x in range(32, 44) if x % 3 != 1])
        t.px(FOGO[2], (34, 32), (40, 32))
    # cartola alta, torta e furada, com a boca queimando
    H = [(76, 70, 84), (54, 49, 62), (38, 34, 44)]
    copa = t.poli((20, 15), (18, 3), (21, 1), (24, 3), (27, 1), (31, 2), (34, 1), (38, 3), (36, 15))
    t.forma(copa, H[0], H[1], (4, 0))
    t.pinta(copa & t.ret(0, 10, 51, 12), (150, 50, 38))
    t.pinta(copa & t.ret(0, 12, 51, 12), (104, 32, 30))
    t.pinta(copa & ~move(copa, 0, 1), FOGO[2])
    t.px(FOGO[0], (21, 1), (27, 1), (34, 1))
    t.px(FOGO[1], (20, 2), (22, 2), (28, 2), (33, 2), (35, 2), (26, 2))
    t.pinta(t.ret(30, 6, 33, 8), K)
    t.px(FOGO[2], (29, 6), (29, 7), (30, 5), (31, 5), (34, 7), (32, 9), (33, 9))
    aba = t.poli((8, 17), (12, 15), (44, 15), (48, 17), (46, 19), (10, 19))
    t.forma(aba, H[0], H[2], (0, -2))
    return t.img()


# ---------- bracos ----------
def bracos(v, i):
    """i: 0 frente, 1 tras, 2 toco frente, 3 toco tras. Sem contorno do lado do ombro, que encosta no corpo."""
    t, P = Tela(), PELE[v]
    tras, toco = i % 2 == 1, i >= 2
    oy = -3 if tras else 0
    e = 1 if tras else 0
    esc = lambda c: c[min(e, len(c) - 1)]
    g = {'corredor': dict(o=(31, 41), c=(38, 43), m=(44, 41), r=(2.2, 1.6, 2)),
         'vomitador': dict(o=(33, 42), c=(38, 43.5), m=(42, 42.5), r=(3.4, 3.4, 3.2)),
         'sapador': dict(o=(31, 42), c=(37, 43.5), m=(43, 43), r=(4.4, 4, 3.6)),
         'incendiario': dict(o=(32, 41.5), c=(38, 43), m=(43, 41.5), r=(3, 2.6, 2.3))}[v]
    d = lambda p: (p[0] + (1 if tras else 0), p[1] + oy)
    o, c, m = d(g['o']), d(g['c']), d(g['m'])
    todo = t.membro([o, c, m], g['r'])
    corte = o[0] + 6
    if toco:
        todo &= t.xx <= corte
    pano = {'corredor': PANO, 'sapador': FARDA, 'incendiario': CASACO}.get(v)
    t.forma(todo, P[e], P[min(2, e + 1)], (0, -2))
    fim = {'corredor': 4, 'sapador': 8, 'incendiario': 7}.get(v, 0)
    if pano:
        x = o[0] + fim + (t.yy.astype(int) % 2 if v != 'sapador' else 0)
        t.pinta(todo & (t.xx <= x), esc(pano))
        t.pinta(todo & (t.xx <= x) & ~move(todo, 0, -2), pano[min(e + 1, len(pano) - 1)])
        if v == 'incendiario' and not toco:
            t.pinta(todo & (t.xx == x) & (t.yy.astype(int) % 2 == 0), FOGO[2])
    ox, oyi = int(o[0]), int(round(o[1]))
    if toco:
        ponta = todo & ~move(todo, -1, 0)
        t.pinta(ponta | (move(todo, 1, 0) & ~todo), SANGUE)
        t.pinta(borda(todo | (move(todo, 1, 0))) & (t.xx > ox + 2), K)
        t.px(OSSO, (ox + 6, oyi), (ox + 5, oyi), (ox + 7, oyi), (ox + 6, oyi + 1))
        t.px(SANGUE2, (ox + 5, oyi + 2), (ox + 4, oyi + 2))
    else:
        mx, my = int(round(m[0])), int(round(m[1]))
        if v == 'corredor':       # garras compridas
            for dy in (-2, 0, 2):
                t.px(K, (mx + 2, my + dy))
                t.px(OSSO, (mx + 3, my + dy), (mx + 4, my + dy + (1 if dy >= 0 else 0)))
            t.px(SANGUE, (mx, my), (mx + 1, my + 1), (mx - 2, my + 2))
        elif v == 'sapador':      # luva branca encardida fechada no cabo do machado
            L = [(214, 208, 190), (164, 156, 140), (120, 112, 102)]
            t.forma(t.elipse(mx, my, 3.9, 4, 2.8), L[e], L[e + 1], (0, -2))
            t.pinta(t.ret(mx - 6, my - 4, mx - 4, my + 3), L[e])
            t.pinta(t.ret(mx - 6, my + 2, mx - 4, my + 3), L[e + 1])
            t.px(K, (mx - 6, my - 5), (mx - 5, my - 5), (mx - 4, my - 5), (mx - 7, my - 4), (mx - 7, my + 3))
            t.px(K, (mx + 1, my - 1), (mx + 2, my - 1), (mx + 3, my - 1), (mx + 1, my + 1), (mx + 2, my + 1), (mx + 3, my + 1))
            t.px(SANGUE, (mx, my + 2), (mx - 1, my + 1), (mx - 5, my))
        else:
            for dy in (-2, 0, 2):
                x = mx + (3 if v == 'vomitador' else 2) + (1 if dy == 0 else 0)
                t.px(K, (x, my + dy))
                t.px(OSSO if v == 'vomitador' else FOGO[1], (x + 1, my + dy))
            if v == 'vomitador':
                t.px(VOM[1], (mx, my + 1), (mx + 1, my + 1), (mx, my + 2), (mx, my + 5), (mx, my + 6))
                t.px(P[2], (mx - 5, my), (mx - 4, my + 1))
            else:
                t.px(FOGO[2], (mx - 1, my), (mx, my + 1), (mx - 2, my - 1))
    # tira o contorno e a pontinha do lado do ombro
    t.a[:, :ox - 1] = 0
    t.a[(t.a[:, :, 0] == K[0]) & (t.a[:, :, 1] == K[1]) & (t.xx < ox + 1)] = 0
    return t.img()


# ---------- objetos 32x32 ----------
def machado(p, ang, compr=22):
    """p = pegada, ang = pra onde o cabo aponta (radianos, 0 = direita, negativo = pra cima)"""
    t = Tela(32, 32)
    c, s = math.cos(ang), math.sin(ang)
    # ao longo do cabo (u) e na direcao do fio (v): o fio fica do lado que bate (horario)
    P = lambda u, v: (p[0] + u * c - v * s, p[1] + u * s + v * c)
    t.forma(t.membro([P(-3, 0), P(compr, 0)], [1.05, 1.05]), MADEIRA[0], MADEIRA[1], (0, -1))
    n = compr - 4
    lam = t.poli(P(n - 3, 1), P(n - 6, 8), P(n, 9.4), P(n + 6, 8), P(n + 3, 1), P(n + 3, -3), P(n - 3, -3))
    t.forma(lam, FERRO[1], FERRO[2], (1, -1))
    fio = lam & ~(t.poli(P(n - 3, 1), P(n - 5, 6), P(n, 7.2), P(n + 5, 6), P(n + 3, 1), P(n + 3, -4), P(n - 3, -4)))
    t.pinta(fio, (222, 228, 226))
    x, y = P(n + 2, 7)
    t.pinta(lam & (np.hypot(t.xx - x, t.yy - y) < 2.4) & ((t.xx + t.yy) % 3 != 0), SANGUE)
    t.pinta(fio & (np.hypot(t.xx - x, t.yy - y) < 4), SANGUE)
    t.pinta(lam & (np.hypot(t.xx - P(n, 0)[0], t.yy - P(n, 0)[1]) < 1.1), MADEIRA[1])
    for u in (-1, 1):       # corda enrolada na pegada
        x, y = P(u, 0)
        t.px(OSSO, (round(x), round(y)))
    return t


def garrafa(ang=0.0, chama=0, cx=16, cy=16, rastro=False):
    """pegada no meio do gargalo quando em pe"""
    t = Tela(32, 32)
    c, s = math.cos(ang), math.sin(ang)
    P = lambda x, y: (cx + x * c - y * s, cy + x * s + y * c)
    V = [(92, 158, 116), (58, 110, 84), (176, 222, 178)]
    if rastro:              # fogo ficando pra tras no giro
        arco = np.hypot(t.xx - 16, t.yy - 16)
        a = np.arctan2(t.yy - 16, t.xx - 16)
        for r, a0, a1, cor in ((13, .4, 2.2, FOGO[3]), (13, .9, 2.2, FOGO[2]), (12, 1.5, 2.2, FOGO[1])):
            t.pinta((np.abs(arco - r) < .8) & (a > a0) & (a < a1), cor)
    # pano aceso
    if not rastro:
        f = [[(-3, -5), (-4, -9), (-2, -8), (0, -14), (2, -9), (4, -10), (3, -5)],
             [(-3, -5), (-4, -10), (-2, -9), (-1, -12), (1, -10), (3, -13), (4, -8), (3, -5)]][chama]
        fi = [[(-1, -5), (-1, -8), (0, -10), (2, -7), (1, -5)], [(-1, -5), (-2, -8), (0, -9), (2, -10), (2, -5)]][chama]
    else:
        f = [(-3, -5), (-4, -8), (-1, -12), (3, -9), (3, -5)]
        fi = [(-1, -5), (-1, -8), (1, -8), (1, -5)]
    t.forma(t.poli(*[P(*p) for p in f]), FOGO[2])
    t.pinta(t.poli(*[P(*p) for p in fi]), FOGO[1])
    corpo = t.poli(P(-1, -4), P(1, -4), P(1, 2), P(4, 5), P(4, 13), P(-4, 13), P(-4, 5), P(-1, 2))
    t.forma(corpo, V[0], V[1], (2, -1))
    t.pinta(t.poli(P(-3, 8), P(3, 8), P(3, 12), P(-3, 12)), (206, 140, 48))
    t.pinta(t.poli(P(-1, -5), P(1, -5), P(1, -3), P(-1, -3)), OSSO)
    x, y = P(2, 5)
    x2, y2 = P(2, 7)
    t.px(V[2], (round(x), round(y)), (round(x2), round(y2)))
    return t


def fogo_chao(k):
    t = Tela(32, 32)
    # cinco linguas; cada altura segue um seno com volta fechada em 4 quadros
    m, mi, mb = [np.zeros((32, 32), bool) for _ in range(3)]
    for i, (x, h) in enumerate(((5, 7), (10, 11), (16, 14), (22, 10), (27, 6))):
        f = k * math.pi / 2 + i * 2.2
        a = h + round(1.6 * math.sin(f))
        d = round(1.5 * math.cos(f))
        w = 3.4 if h > 6 else 2.6
        m |= t.poli((x - w, 30), (x - w + .6, 30 - a * .45), (x + d, 31 - a), (x + w - .4, 30 - a * .5), (x + w, 30))
        mi |= t.poli((x - 2, 30), (x - 1.6, 30 - a * .35), (x + d * .6, 31 - a * .68), (x + 1.8, 30 - a * .35), (x + 2, 30))
        if h > 6:
            mb |= t.poli((x - 1, 30), (x + d * .3, 31 - a * .36), (x + 1, 30))
    t.forma(m, FOGO[2])
    t.pinta(borda(m) & (t.yy < 31), FOGO[3])      # contorno quente em vez de preto: fogo acende
    t.pinta(mi, FOGO[1])
    t.pinta(mb, FOGO[0])
    t.pinta(t.ret(2, 31, 29, 31), K)
    t.px(FOGO[3], *[(x, 31) for x in range(4, 29, 5)])
    # fagulhas subindo
    for i, (x, y) in enumerate(((8, 17), (20, 13), (25, 20))):
        t.px(FOGO[1], (x + (k + i) % 2, y - 2 * ((k + i) % 4)))
    return t


def vomito_voando(k):
    t = Tela(32, 32)
    if k == 0:
        m = t.elipse(19, 16, 6, 5) | t.elipse(12, 15, 4, 3) | t.elipse(6, 13.5, 1.8, 1.4)
        gotas = [(9, 20), (10, 20), (3, 16), (15, 23)]
    else:
        m = t.elipse(18.5, 16, 6.6, 4.4) | t.elipse(11, 17, 3.6, 2.8) | t.elipse(5, 18.5, 1.6, 1.4)
        gotas = [(8, 12), (9, 12), (2, 15), (14, 10)]
    t.forma(m, VOM[1], VOM[2], (1, -2))
    t.pinta(t.elipse(20, 14, 2.6, 1.3), VOM[0])
    t.px(VOM[0], (11, 14 + k * 2), (12, 14 + k * 2))
    t.px((150, 84, 48), (17, 18), (22, 17), (13, 16 + k))
    t.px(VOM[1], *gotas)
    return t


def vomito_poca(k):
    t = Tela(32, 32)
    m = t.elipse(16, 28.6, 13.5, 2.3) | t.elipse(11 + k, 27.4, 6, 1.9) | t.elipse(23, 28, 6, 1.6)
    m &= t.yy <= 30
    t.forma(m, VOM[1], VOM[2], (0, -1))
    t.pinta((t.elipse(12, 27.2, 4, .8) | t.elipse(22, 28, 3, .6)), VOM[0])
    t.px((150, 84, 48), (17, 28), (8, 29), (25, 29))
    if k == 0:      # bolha cheia
        t.forma(t.elipse(17, 25.5, 2.2, 2.2), VOM[1])
        t.px(VOM[0], (16, 24), (17, 24), (16, 25))
    else:           # estourou aqui, nasce outra ali
        t.px(VOM[1], (14, 23), (20, 23), (17, 21))
        t.forma(t.elipse(23, 26.4, 1.2, 1.2), VOM[0])
    return t


def props():
    return [machado(PEGADA[0], -math.pi / 2 + .38), machado(PEGADA[1], -.02), machado(PEGADA[2], .95),
            garrafa(0, 0), garrafa(0, 1), garrafa(2.2, 0, 17, 17, True)] + \
        [fogo_chao(k) for k in range(4)] + [vomito_voando(k) for k in range(2)] + [vomito_poca(k) for k in range(2)]


# ---------- saida ----------
def tira(qs):
    w, h = qs[0].size
    o = Image.new('RGBA', (w * len(qs), h))
    for i, q in enumerate(qs):
        o.paste(q, (i * w, 0))
    return o


def monta(c, h, b, k, boca, prop=None, inc=2):
    """igual ao jogo: braco de tras, corpo, cabeca, braco da frente (pernas nao inclinam)"""
    o = Image.new('RGBA', (QL + 40, QA + 8))
    q = lambda im, i: im.crop((i * QL, 0, i * QL + QL, QA))
    bb = BOB[k]
    x, y = 10, 6
    o.alpha_composite(q(b, 1), (x + inc, y + bb))
    cc = q(c, k)
    o.alpha_composite(cc.crop((0, 48, QL, QA)), (x, y + 48))
    o.alpha_composite(cc.crop((0, 0, QL, 50)), (x + inc, y))
    o.alpha_composite(q(h, boca), (x + inc, y + bb))
    if prop:
        im, (px, py), (mx, my) = prop
        o.alpha_composite(im, (x + inc + mx - px, y + bb + my - py))
    o.alpha_composite(q(b, 0), (x + inc, y + bb))
    return o


def contato(fs, pr, ref, arq, esc=8):
    linhas = []
    for v in VARIANTES:
        c, h, b = fs[v]
        mao = {'sapador': (43, 43), 'incendiario': (45, 42)}.get(v)
        def p(i):
            return (pr[i], PEGADA[i], mao) if mao else None
        ps = {'sapador': [0, 1, 2, 0], 'incendiario': [3, 4, 3, 4]}.get(v)
        linhas.append([monta(c, h, b, k * 2, k, p(ps[k]) if ps else None) for k in range(4)])
        linhas.append([monta(c, h, b, k * 2 + 1, 0) for k in range(4)])
        linhas.append([im.crop((i * QL, 0, i * QL + QL, QA)) for im, i in ((h, 1), (h, 3), (b, 0), (b, 1))])
        linhas.append([im.crop((i * QL, 0, i * QL + QL, QA)) for im, i in ((b, 2), (b, 3), (c, 0), (c, 4))])
    linhas += [pr[i:i + 6] for i in (0, 6, 12)]
    W = max(sum(q.width + 4 for q in l) for l in linhas)
    H = sum(l[0].height + 4 for l in linhas)
    o = Image.new('RGBA', (W, H), (120, 130, 150, 255))
    y = 0
    for l in linhas:
        x = 0
        for q in l:
            o.alpha_composite(q, (x + 2, y + 2))
            x += q.width + 4
        y += l[0].height + 4
    o.resize((W * esc, H * esc), 0).save(arq)
    # fileira a 3x, do tamanho do celular, com o normal do lado
    fila = [monta(*fs[v], 0, 0, inc=0) for v in VARIANTES]
    if ref:
        n = [Image.open(os.path.join(ref, 'zumbi_%s.png' % f)).convert('RGBA') for f in ('corpo', 'cabecas', 'bracos')]
        fila = [monta(*n, 0, 0, inc=0)] + fila
    o = Image.new('RGBA', (sum(q.width for q in fila), QA + 8), (120, 130, 150, 255))
    x = 0
    for q in fila:
        o.alpha_composite(q, (x, 0))
        x += q.width
    o.resize((o.width * 3, o.height * 3), 0).save(arq.replace('.png', '_3x.png'))


def main():
    aqui = os.path.dirname(os.path.abspath(__file__))
    a = argparse.ArgumentParser()
    a.add_argument('--out', default=os.path.join(aqui, '..', 'assets', 'sprites'))
    a.add_argument('--contato')
    a.add_argument('--ref')
    a = a.parse_args()
    G = globals()
    fs = {}
    for v in VARIANTES:
        c = tira([G['corpo_' + v](k) for k in range(8)])
        h = tira([G['cabeca_' + v](i // 2, i % 2 == 1) for i in range(4)])
        b = tira([bracos(v, i) for i in range(4)])
        fs[v] = (c, h, b)
        for n, im in zip(('corpo', 'cabecas', 'bracos'), fs[v]):
            im.save(os.path.join(a.out, 'zumbi_%s_%s.png' % (v, n)))
    pr = [t.img() for t in props()]
    tira(pr).save(os.path.join(a.out, 'zumbi_props.png'))
    if a.contato:
        contato(fs, pr, a.ref, a.contato)


if __name__ == '__main__':
    main()
