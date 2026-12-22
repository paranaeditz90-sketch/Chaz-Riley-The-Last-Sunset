#!/usr/bin/env python3
"""Desenha o BOTE do corredor: ele pula na vitima, derruba, luta em cima dela, morde o pescoco e come.

Uso:  python3 desenhar_bote.py [--src PASTA] [--out PASTA] [--contato PASTA]

Folhas (quadros de 80x64, chao na linha 61, x = 40 e o meio da DUPLA; a vitima olha pra DIREITA e cai de costas com a
cabeca pra esquerda; o corredor olha pra ESQUERDA). No jogo: vitima primeiro, corredor por cima, os dois na mesma ancora.
  <nome>_bote.png (chaz, rilley, frankie, lm), 9 quadros:
      0 levou o bote (no ar), 1 costas no chao, 2-5 presa lutando, 6 morta, 7 empurra ele com os pes, 8 sentada tonta
  zumbi_corredor_bote.png (cabeca A) e _b.png (cabeca B), 12 quadros:
      0 agacha, 1 no ar, 2 impacto, 3-6 em cima tentando morder, 7 mordida que estoura, 8-11 ajoelhado comendo
Pares certos (a mao da vitima encosta nele): 0+2, 1+2, 2+3, 3+4, 4+5, 5+6, 4+7, 6+8..11, 7+4 (corredor 18 px pra direita).

  <nome>_bote_frente.png (opcional), mesmos 9 quadros: so o braco de perto da vitima nos quadros 1-5 (o resto vazio).
      Desenhado DEPOIS do corredor, a mao dela aparece inteira empurrando o focinho dele.

Cabeca, rabo e marca do peito sao os pixels originais (desenhar_quedas.py / desenhar_lm_duto.py / desenhar_variantes.py);
tronco, bracos e pernas sao desenhados em cada pose. Tracos finos da cara (olho apertado, fechado, boca) sao feitos
depois de girar a cabeca, senao viram pontinhos.
"""
import argparse
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import desenhar_lm_duto as LM  # noqa: E402  (tambem registra o LM em dq.PERS)
import desenhar_luta as L  # noqa: E402
import desenhar_quedas as dq  # noqa: E402
import desenhar_variantes as D  # noqa: E402
from desenhar_quedas import NA, NL, CHAO, cola, dilata4, emp, gira, m_bloco, m_capsula, rot, soma  # noqa: E402

NOMES = ['chaz', 'rilley', 'frankie', 'lm']
L.CARA['lm'] = {'branco': (245, 227, 233, 255), 'boca': (37, 33)}
IRIS = {'chaz': (124, 80, 232), 'rilley': (124, 80, 232), 'frankie': (92, 40, 34), 'lm': (146, 109, 162)}
GOELA = {'chaz': (92, 18, 58), 'rilley': (52, 4, 14), 'frankie': (92, 18, 40), 'lm': (74, 14, 40)}
SG, SG2, SGK = emp((176, 20, 28, 255)), emp((240, 36, 44, 255)), emp((46, 3, 6, 255))


def cor(c):
    return emp(tuple(c[:3]) + (255,))


class Tela:
    def __init__(self, k):
        self.p, self.k = np.zeros((NA, NL), np.uint32), k

    def forma(self, m, c, solda=None):
        """forma chapada com 1 px de contorno; solda = (x, y, raio) sem contorno por cima do proprio pelo"""
        v = sum(np.roll(m, d, e).astype(int) for d in (1, -1) for e in (0, 1))
        m = m & (v > 1) & (dq.YS < CHAO)
        anel = dilata4(m) & ~m
        if solda:
            anel &= ~(m_capsula(solda[:2], solda[:2], solda[2]) & (self.p != 0) & (self.p != self.k))
        self.p[anel] = self.k
        self.p[m] = c
        return m

    def pinta(self, m, c):
        self.p[m & (self.p != 0) & (self.p != self.k)] = c

    def px(self, c, *pts):
        for x, y in pts:
            x, y = int(round(x)), int(round(y))
            if 0 <= x < NL and 0 <= y <= CHAO:
                self.p[y, x] = c

    def linha(self, a, b, c):
        n = max(1, int(round(max(abs(b[0] - a[0]), abs(b[1] - a[1])))))
        self.px(c, *[(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)])


# ================================================================ vitima
def cabeca_vitima(pc, nome, olhos, g):
    """(sprite girado, pivo, funcao que leva um ponto da cabeca original pra la). So o que e chapado gira aqui."""
    if olhos != 'tonto':
        c = pc.cabeca.copy()
        for x0, y0, x1, y1 in pc.P['olhos']:
            c[y0:y1 + 1, x0:x1 + 1] = pc.pele
    else:
        c = LM.cabeca_com(pc, olhos) if nome == 'lm' else pc.cabeca_com(olhos)
    if abs(g) <= 10:                   # quase em pe: so inclina, nenhum pixel se perde
        spr, piv = dq.inclina(c, pc.P['pescoco'], g)
        return spr, piv, None
    if nome == 'lm':
        c[16:19, 36] = c[19, 34] = c[20, 35] = c[19:21, 38] = LM.PELO
    pad = 24
    spr, piv = np.pad(c, pad), (pc.P['pescoco'][0] + pad, pc.P['pescoco'][1] + pad)
    spr, piv = gira(spr, piv, g, pc.contorno)
    px, py = pc.P['pescoco']
    return spr, piv, lambda q: soma(piv, rot((q[0] - px, q[1] - py), g))


def desenha_vitima(pc, nome, P, so_braco=False):
    lm = nome == 'lm'
    k, base, esc = pc.contorno, emp(pc.P['corpo']), emp(pc.P['corpo_escuro'])
    t = Tela(k)
    cx, cy, ang = P['tronco']
    C = (cx, cy)
    TA, TB = (LM.TA, LM.TB) if lm else (dq.TRONCO_A, dq.TRONCO_B)
    enc = dict(ombro_perto=(0.5, -3.6), ombro_longe=(3.5, -4), quadril_perto=(1, 4.6), quadril_longe=(3, 4.4), rabo=(-3.6, 6))
    enc.update(P.get('enc', {}))
    pt = {n: soma(C, rot(v, ang)) for n, v in enc.items()}
    pesc = P['cabeca'][0]

    def dedos(e, a, c, r):
        a = math.radians(a)
        d, n = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        for s in (-1, 1):
            x, y = (int(round(v)) for v in (e[0] + d[0] * r + n[0] * s * 1.2, e[1] + d[1] * r + n[1] * s * 1.2))
            if 0 <= x < NL and 0 <= y < CHAO and t.p[y, x] not in (0, k):
                t.p[y, x] = c

    def braco(lado):
        om, (j, e) = pt['ombro_' + lado], P['braco_' + lado]
        c = base if lado == 'perto' else esc
        r, rm = (LM.BRACO_R, LM.MAO_R) if lm else (dq.BRACO_R, dq.MAO_R)
        if lado == 'perto':
            rm = P.get('punho', rm)
        t.forma(m_capsula(om, j, r + .2) | m_capsula(j, e, r) | m_capsula(e, e, rm), c,
                (om[0], om[1], 4) if lm and lado == 'perto' else None)
        if lado == 'perto' and 'punho' in P:           # punho fechado: tres risquinhos dos nos dos dedos
            l = math.hypot(e[0] - j[0], e[1] - j[1])
            u = ((e[0] - j[0]) / l, (e[1] - j[1]) / l)
            for z in (-2, 0, 2):
                q = (e[0] - u[1] * z, e[1] + u[0] * z)
                t.linha(soma(q, u, 1.4), soma(q, u, 2.6), LM.CLARO if lm else k)
            return
        dedos(e, math.degrees(math.atan2(e[1] - j[1], e[0] - j[0])), k if lado == 'longe' or not lm else LM.SOMBRA, 2)

    def perna(lado):
        qd, (j, e, pe) = pt['quadril_' + lado], P['perna_' + lado]
        c = base if lado == 'perto' else esc
        a = math.radians(pe)
        d = (math.cos(a), math.sin(a))
        n = (-d[1], d[0])
        if lm:
            cpe = (e[0] + d[0] * 1.6 + n[0] * .4, e[1] + d[1] * 1.6 + n[1] * .4)
            t.forma(m_capsula(qd, j, LM.PERNA_R) | m_capsula(j, e, LM.CANELA_R) | m_bloco(cpe, pe + 90, 4.2, 3.3, 3), c,
                    (qd[0], qd[1], 5) if lado == 'perto' else None)
            dedos((cpe[0] + d[0], cpe[1] + d[1]), pe, LM.SOMBRA if lado == 'perto' else k, 2)
        else:
            r = dq.PERNA_R_PERTO if lado == 'perto' else dq.PERNA_R_LONGE
            t.forma(m_capsula(qd, j, r) | m_capsula(j, e, r), c)
            cpe = (e[0] + d[0] * 2 + n[0] * 1.2, e[1] + d[1] * 2 + n[1] * 1.2)
            t.forma(m_bloco(cpe, pe + 90, dq.PE_A, dq.PE_B, 3.5), c)

    def tronco():
        t.forma(m_bloco(C, ang, TA, TB, 2.6), base)

    def rabo():
        spr, piv = gira(np.pad(pc.rabo, 12), (pc.P['rabo']['raiz'][0] + 12, pc.P['rabo']['raiz'][1] + 12), P['rabo'], k)
        x, y = (int(round(pt['rabo'][i] - piv[i])) for i in (0, 1))
        spr[max(0, CHAO + 1 - y):] = 0
        cola(t.p, spr, x, y)

    def marca():
        mh, mw = pc.marca.shape
        r = rot((pc.marca_off[0] + mw / 2, pc.marca_off[1] + mh / 2), ang)
        spr = np.rot90(pc.marca) if ang < -45 else pc.marca
        cola(t.p, spr, int(round(cx + r[0] - spr.shape[1] / 2)), int(round(cy + r[1] - spr.shape[0] / 2)))

    def olho(c, g, i, tipo):
        """olho aberto desenhado ja girado: branco redondo, iris da cor dele virada pro corredor (direita)"""
        ra, rb = ((4.9, 4.6) if i == 0 else (3.3, 4.3)) if tipo == 'arregalado' else ((4.9, 3.9) if i == 0 else (3.3, 3.7))
        u, w = rot((1, 0), g), rot((0, 1), g)
        dx, dy = dq.XS - c[0], dq.YS - c[1]
        fa, fb = dx * u[0] + dy * u[1], dx * w[0] + dy * w[1]
        m = np.abs(fa / ra) ** 2.6 + np.abs(fb / rb) ** 2.6 <= 1
        if tipo == 'bravo':            # palpebra descendo pro nariz
            m &= fb > -1.6 + (fa * .45 if i == 0 else -fa * .45)
        miolo = m & ~dilata4(~m)
        t.p[m] = k
        t.p[miolo] = cor(pc.C['branco'])
        olha = (1.4, -.4) if i == 0 else (.7, -.3)
        if tipo == 'bravo':
            olha = (olha[0] + w[0] * .8, olha[1] + w[1] * .8)
        ir = m_capsula((c[0] + olha[0], c[1] + olha[1]), (c[0] + olha[0], c[1] + olha[1]), 1.9 if i == 0 else 1.5) & miolo
        t.p[ir] = cor(IRIS[nome])
        t.px(k, (c[0] + olha[0], c[1] + olha[1]), (c[0] + olha[0] + 1, c[1] + olha[1]))

    def cabeca():
        _, g, olhos, boca = P['cabeca']
        spr, piv, leva = cabeca_vitima(pc, nome, olhos, g)
        # a nuca nunca passa do chao: se passar, a cabeca inteira sobe
        x0, y0 = int(round(pesc[0] - piv[0])), int(round(pesc[1] - piv[1]))
        ys, xs = np.nonzero(spr)
        y0 -= max(0, y0 + int(ys.max()) - CHAO)
        x0 += max(0, -(x0 + int(xs.min())))
        y0 += max(0, -(y0 + int(ys.min())))        # orelha da Rilley
        alto = (x0 + piv[0], y0 + piv[1])
        t.forma(m_capsula(soma(C, rot((0, -TA + 3), ang)), alto, 4), base, (cx, cy, 9))
        cola(t.p, spr, x0, y0)
        if leva is None:
            return
        o = lambda x, y: soma(leva((x, y)), (x0, y0))   # noqa: E731
        risco = LM.CLARO if lm else k
        if lm:
            for a, b in (((36, 16), (36, 18)), ((34, 19), (35, 20)), ((38, 19), (38, 20))):
                t.linha(o(*a), o(*b), LM.MARCA)
        for i, (a, b, c, d) in enumerate(pc.P['olhos']):
            m = (b + d) / 2
            if olhos in ('arregalado', 'bravo'):
                olho(o((a + c) / 2, m), g, i, olhos)
            if olhos == 'apertado':
                q = [(a + 1, m - 3), (c - 2, m), (a + 1, m + 3)] if i == 0 else [(c, m - 3), (a + 1, m), (c, m + 3)]
                t.linha(o(*q[0]), o(*q[1]), risco)
                t.linha(o(*q[1]), o(*q[2]), risco)
                if not lm:                 # 2 px de grossura, senao some no pelo escuro
                    q = [soma(o(*v), (1, 0)) for v in q]
                    t.linha(q[0], q[1], risco)
                    t.linha(q[1], q[2], risco)
            elif olhos == 'fechado':
                q = [(a, m), (a + 2, m + 2), (c - 2, m + 2), (c, m)]
                for u, v in zip(q, q[1:]):
                    t.linha(o(*u), o(*v), risco)
        mx, my = pc.C['boca']
        if boca:                       # boca aberta: contorno, dente em cima, goela
            u, v = o(mx, my), rot((1, 0), g)
            w = rot((0, 1), g)
            pos = lambda a, b: (u[0] + v[0] * a + w[0] * b, u[1] + v[1] * a + w[1] * b)   # noqa: E731
            gr = boca == 'grito'
            c = pos(0, 1 if gr else 0)
            ra, rb = (3.4, 3.2) if gr else (3.2, 1.9)
            dx, dy = dq.XS - c[0], dq.YS - c[1]
            fa, fb = dx * v[0] + dy * v[1], dx * w[0] + dy * w[1]
            m = (np.abs(fa / ra) ** 2.4 + np.abs(fb / rb) ** 2.4) <= 1
            miolo = m & ~dilata4(~m)
            t.p[m] = k
            br = cor(pc.C['branco'])
            if gr:
                t.p[miolo] = cor(GOELA[nome])
                t.p[miolo & (fb < -1.0)] = br
            else:
                t.p[miolo] = br
                t.p[miolo & (np.round(fa).astype(int) % 2 == 0)] = k
        if P.get('ferida'):
            x, y = P['ferida']
            t.pinta(m_capsula((x - 2, y - 1), (x + 3, y + 2), 2.6), SG)
            t.pinta(m_capsula((x, y), (x + 1, y + 1), 1.2), SG2)
            t.px(SGK, (x - 2, y + 1), (x + 3, y), (x, y - 2))

    def poca():
        x0, x1 = P['poca']
        t.px(SGK, *[(x, CHAO) for x in range(x0, x1)])
        t.px(SG, *[(x, CHAO - 1) for x in range(x0 + 2, x1 - 2)])

    f = dict(braco_perto=lambda: braco('perto'), braco_longe=lambda: braco('longe'), perna_perto=lambda: perna('perto'),
             perna_longe=lambda: perna('longe'), tronco=tronco, rabo=rabo, marca=marca, cabeca=cabeca, poca=poca)
    for n in ['braco_perto'] if so_braco else P['ordem']:
        f[n]()
    return t.p


ORD = ['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'cabeca', 'braco_perto']
# cabeca = (ponto do pescoco, giro, olhos, boca). Deitada de costas: a frente do corpo fica pra cima, os ombros um pouco
# levantados (a cabeca grande apoia no chao). O corpo e igual pros quatro.
VITIMA = [
    dict(tronco=(35, 45, -30), cabeca=((30, 37), -20, 'arregalado', 'grito'), rabo=20,
         braco_perto=((26, 43), (20, 49)), braco_longe=((45, 36), (51, 30)),
         perna_perto=((46, 48), (54, 48), -50), perna_longe=((46, 53), (54, 54), -30), ordem=ORD),
    dict(tronco=(45, 54, -74), cabeca=((36, 49), -78, 'apertado', 'grito'), rabo=75,
         braco_perto=((35, 47), (40, 43)), braco_longe=((47, 44), (50, 37)),
         perna_perto=((60, 47), (69, 45), -60), perna_longe=((62, 52), (71, 53), -50), ordem=ORD),
    dict(tronco=(45, 54, -76), cabeca=((35, 49), -76, 'arregalado', 'grito'), rabo=85,
         braco_perto=((36, 48), (42, 43)), braco_longe=((45, 46), (47, 42)),
         perna_perto=((61, 50), (69, 54), -60), perna_longe=((63, 48), (72, 45), -50), ordem=ORD),
    dict(tronco=(45, 54, -74), cabeca=((36, 49), -68, 'bravo', 'dentes'), rabo=80,
         braco_perto=((40, 47), (46, 42)), braco_longe=((48, 47), (51, 41)),
         perna_perto=((62, 48), (71, 46), -50), perna_longe=((63, 54), (71, 56), -60), ordem=ORD),
    dict(tronco=(45, 54, -76), cabeca=((35, 49), -86, 'apertado', 'dentes'), rabo=85,
         braco_perto=((36, 49), (42, 45)), braco_longe=((44, 47), (46, 43)),
         perna_perto=((61, 52), (69, 56), -70), perna_longe=((62, 47), (71, 42), -45), ordem=ORD),
    dict(tronco=(45, 54, -76), cabeca=((35, 49), -72, 'arregalado', 'dentes'), rabo=90,
         braco_perto=((38, 49), (44, 45)), braco_longe=((46, 46), (49, 41)),
         perna_perto=((62, 49), (71, 49), -50), perna_longe=((63, 52), (72, 53), -60), ordem=ORD),
    dict(tronco=(45, 55, -88), cabeca=((35, 52), -90, 'fechado', None), rabo=95, ferida=(38, 49), poca=(22, 56),
         braco_perto=((44, 58), (37, 58.5)), braco_longe=((50, 49), (56, 51)),
         perna_perto=((61, 57), (69, 57), -30), perna_longe=((61, 54), (70, 55), -60), ordem=['poca'] + ORD),
    dict(tronco=(44, 53, -68), cabeca=((36, 47), -60, 'bravo', 'grito'), rabo=80,
         braco_perto=((46, 44), (55, 42)), braco_longe=((48, 41), (57, 37)),
         perna_perto=((57, 48), (65, 45), -55), perna_longe=((56, 45), (64, 39), -55), ordem=ORD),
    dict(tronco=(36, 50, -14), cabeca=((34, 42), -8, 'tonto', None), rabo=-10,
         braco_perto=((31, 52), (27, 58)), braco_longe=((44, 50), (47, 56)),
         perna_perto=((46, 56), (54, 57), -70), perna_longe=((45, 53), (52, 55), -70), ordem=ORD),
]

# ================================================================ corredor
PELE = [cor(c) for c in D.PELE['corredor']]
PANO, CALCA = [cor(c) for c in D.PANO], [cor(c) for c in D.CALCA]
OLHO = [(214, 40, 36), (255, 214, 120)]
KZ, OSSO = cor(D.K), cor(D.OSSO)
NUCA = (28, 33)               # onde o pescoco entra na cabeca (ja virada pra esquerda)


def desenha_corredor(cabs, P):
    t = Tela(KZ)
    q, p = P['q'], P['p']
    eixo = (p[0] - q[0], p[1] - q[1])
    n = math.hypot(*eixo)
    d = (eixo[0] / n, eixo[1] / n)
    XS, YS = dq.XS, dq.YS
    costas = (-d[1], d[0]) if -d[1] > 0 or d[0] < 0 and d[1] >= 0 else (d[1], -d[0])
    if costas[1] > 0.2:
        costas = (-costas[0], -costas[1])

    def perna(lado):
        if lado not in P:
            return
        i = lado == 'longe'
        j, e, pe = P[lado]
        m = t.forma(m_capsula(q, j, 3.3) | m_capsula(j, e, 2.3), CALCA[i])
        t.pinta(m & ~np.roll(m, -1, 0), CALCA[min(2, i + 1)])
        a = math.radians(pe)
        c = (e[0] + math.cos(a) * 2, e[1] + math.sin(a) * 2)
        m = t.forma(m_bloco(c, pe + 90, 4.4, 2.7, 3), PELE[i])
        t.pinta(m & ~np.roll(m, -1, 0), PELE[min(2, i + 1)])
        if lado == 'perto' and P.get('rasgo', 1):      # joelho rasgado
            t.px(PELE[1], (j[0], j[1] - 1), (j[0] + 1, j[1] - 1), (j[0] + 1, j[1]))

    def braco(lado):
        i = lado == 'braco_longe'
        j, e = P[lado]
        o = soma(p, (d[0] * -1, d[1] * -1 + 1))
        t.forma(m_capsula(o, j, 2.5) | m_capsula(j, e, 2.0) | m_capsula(e, e, 2.4), PELE[i])
        t.pinta(m_capsula(o, j, 2.5) & ~m_capsula(j, j, 1.6), PANO[i])
        l = math.hypot(e[0] - j[0], e[1] - j[1]) or 1
        u = ((e[0] - j[0]) / l, (e[1] - j[1]) / l)
        for s in (-1.7, 0, 1.7):                       # garras
            t.px(OSSO, (e[0] + u[0] * 3 - u[1] * s, e[1] + u[1] * 3 + u[0] * s))
        t.px(cor(D.SANGUE), (e[0] - u[0], e[1] - u[1]), (e[0], e[1] + 1))

    def aba():
        """camisa rasgada voando da cintura"""
        ox, oy = P.get('aba', (10, -3))
        pts = [(q[0] - 3, q[1] - 5), (q[0] + ox * .6, q[1] - 5 + oy * .5), (q[0] + ox, q[1] - 4 + oy), (q[0] + ox * .7, q[1] - 1 + oy * .6),
               (q[0] + ox * 1.1, q[1] + 1 + oy * .6), (q[0] + ox * .7, q[1] + 2 + oy * .3), (q[0] + ox * .8, q[1] + 5), (q[0] - 2, q[1] + 4)]
        im = Image.new('1', (NL, NA))
        ImageDraw.Draw(im).polygon([(round(a), round(b)) for a, b in pts], fill=1)
        t.forma(np.array(im), PANO[1])

    def tronco():
        m = t.forma(m_capsula(q, soma(q, eixo, .5), 4.9) | m_capsula(soma(q, eixo, .5), p, 5.6) |
                    m_capsula(p, P['nuca'], 3.6), PELE[0])
        s = (XS - q[0]) * d[0] + (YS - q[1]) * d[1]
        lado = (XS - q[0]) * costas[0] + (YS - q[1]) * costas[1]
        t.pinta(m & (lado < -1.5), PELE[1])
        c = m & (s < n * .45 + (np.round(lado).astype(int) % 2) * 2)
        t.pinta(c, PANO[0])
        t.pinta(c & (lado < -1.5), PANO[1])
        for z in (.75, 1.0):                           # costelas
            a = soma(q, eixo, z)
            t.px(PELE[2], *[soma(a, costas, -w) for w in (0, 1, 2, 3)])
        a = soma(q, eixo, .3)
        t.px(cor(D.SANGUE), a, soma(a, (1, 0)), soma(a, (1, 1)))

    def cabeca():
        g, boca = P['giro'], P['boca']
        spr = dq.para_u32(cabs[boca])
        if P.get('sujo'):                              # focinho lavado de sangue
            yy, xx = np.indices(spr.shape)
            m = np.isin(spr, PELE) & (xx >= 33) & (yy >= 33 - (xx - 33) // 5 + xx % 3) & (yy <= 40)
            spr[m] = SG
            spr[m & ((xx * 3 + yy) % 7 == 0)] = SG2
        if P.get('tonto'):                             # palpebra caida ate o meio do olho
            yy, xx = np.indices(spr.shape)
            m = np.isin(spr, [cor(c) for c in OLHO]) & (yy >= 14) & (yy <= 30) & (xx >= 20)
            linhas = np.nonzero(m)[0]
            meio = (linhas.min() + linhas.max()) // 2 + 1
            spr[m & (yy < meio)] = PELE[2]
            spr[m & (yy == meio)] = KZ
        spr = np.pad(spr[:, ::-1], 24)
        spr, piv = gira(spr, (NUCA[0] + 24, NUCA[1] + 24), g, KZ)
        x0, y0 = int(round(P['nuca'][0] - piv[0])), int(round(P['nuca'][1] - piv[1]))
        if P.get('dobra'):                             # orelha rasgada: o que passaria da borda ou do chao dobra (nova borda)
            yy, xx = np.indices(spr.shape)
            fora = (xx + x0 > NL - 2 - yy // 2 % 3) | (yy + y0 >= CHAO)
            spr[fora] = 0
            spr = dq.limpa(spr, KZ)
        ys, xs = np.nonzero(spr)
        for nome, v in (('esq', x0 + xs.min()), ('cima', y0 + ys.min())):
            if v < 0:
                print('  corte', nome, v, P['nome'])
        if x0 + xs.max() > NL - 1:
            print('  corte dir', x0 + xs.max() - NL + 1, P['nome'])
        cola(t.p, spr, x0, y0)

    def sangue():
        """jato saindo do pescoco: gotas compridas, grossas perto da mordida e finas na ponta"""
        ox, oy = P['jato']
        def jorro(folga):
            m = np.zeros((NA, NL), bool)
            for a, l, r in ((150, 9, 2.2), (176, 16, 2.4), (200, 11, 2.6), (222, 19, 2.8), (246, 13, 2.6), (270, 17, 2.2), (296, 9, 2.0)):
                u = (math.cos(math.radians(a)), math.sin(math.radians(a)))
                for i in range(13):
                    z = i / 12
                    c = (ox + u[0] * l * z, oy + u[1] * l * z + z * z * 3)
                    m |= m_capsula(c, c, max(.6, r * (1.25 - z)) - folga)
                c = (ox + u[0] * (l + 4), oy + u[1] * (l + 4) + 5)
                if not folga:
                    m |= m_capsula(c, soma(c, (0, 1)), .8)
            return m & (YS < CHAO)
        m = jorro(0)
        t.p[dilata4(m) & ~m & (YS <= CHAO)] = SGK
        t.p[m] = SG
        t.p[jorro(1.1) & m] = SG2

    def fiapo():
        a, b = P['fiapo']
        m = ((a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2 + 2)
        for d_ in (0, 2):
            t.linha(soma(a, (d_, 0)), m, SG)
            t.linha(m, soma(b, (d_, 0)), SG)
        t.px(SG2, a, m)

    f = dict(longe=lambda: perna('longe'), perto=lambda: perna('perto'), aba=aba, tronco=tronco, cabeca=cabeca,
             braco_perto=lambda: braco('braco_perto'), braco_longe=lambda: braco('braco_longe'), sangue=sangue)
    for x in P.get('ordem', ['longe', 'aba', 'braco_longe', 'tronco', 'perto', 'cabeca', 'braco_perto']):
        f[x]()
    if 'fiapo' in P:
        fiapo()
    if 'jato' in P:
        sangue()
    if P['nome'] in ('agacha', 'impacto'):      # pe exatamente na linha 61
        t.p = np.roll(t.p, CHAO - int(np.nonzero(t.p)[0].max()), 0)
    if (t.p[:, NL - 1] != 0).any() or (t.p[0] != 0).any():
        print('  encosta na borda:', P['nome'], np.nonzero(t.p[:, NL - 1])[0], np.nonzero(t.p[0])[0])
    return t.p


def em_cima(nome, nuca, giro, boca, bp, bl, q=(63, 45), p=(60, 38), aba=(9, -2), **k):
    """ajoelhado por cima do quadril da vitima (a perna de longe fica atras do corpo dela)"""
    return dict(nome=nome, q=q, p=p, nuca=nuca, giro=giro, boca=boca, braco_perto=bp, braco_longe=bl, aba=aba,
                perto=((57, 56), (66, 58), 0), **k)


CORREDOR = [
    dict(nome='agacha', q=(56, 47), p=(48, 43), nuca=(44, 41), giro=-8, boca=0, aba=(11, -4),
         perto=((49, 51), (56, 57), 180), longe=((58, 54), (66, 57), 180),
         braco_perto=((44, 50), (39, 57)), braco_longe=((40, 48), (33, 55))),
    dict(nome='no_ar', q=(56, 37), p=(46, 35), nuca=(42, 34), giro=6, boca=1, aba=(10, -5),
         perto=((64, 41), (70, 43), 20), longe=((65, 36), (71, 34), 0),
         braco_perto=((35, 42), (20, 43)), braco_longe=((30, 39), (14, 38))),
    dict(nome='impacto', q=(67, 47), p=(61, 43), nuca=(60, 42), giro=-22, boca=1, aba=(8, -5),
         perto=((62, 54), (69, 56), 10), longe=((68, 53), (71, 53), 0),
         braco_perto=((52, 50), (42, 51)), braco_longe=((48, 45), (38, 45))),
    em_cima('avanca', (63, 37), -30, 1, ((60, 48), (54, 56)), ((58, 46), (52, 53))),
    em_cima('segura', (61, 36), -13, 1, ((61, 46), (57, 55)), ((58, 45), (54, 52)), p=(62, 36)),
    em_cima('avanca2', (62, 37), -38, 1, ((59, 49), (53, 56)), ((57, 47), (51, 53))),
    em_cima('forca', (63, 37), -22, 0, ((60, 47), (55, 56)), ((58, 46), (52, 53))),
    em_cima('morde', (54, 39), -54, 1, ((55, 50), (50, 56)), ((52, 48), (45, 53)), p=(57, 40), sujo=1, jato=(37, 47)),
    em_cima('mastiga', (59, 36), -10, 0, ((57, 46), (51, 51)), ((53, 44), (48, 48)), p=(61, 37), sujo=1),
    em_cima('desce', (53, 39), -48, 1, ((54, 49), (48, 56)), ((51, 47), (43, 52)), p=(56, 40), sujo=1),
    em_cima('arranca', (57, 38), -30, 0, ((56, 48), (50, 55)), ((52, 46), (45, 51)), p=(59, 39), sujo=1, fiapo=((39, 44), (36, 49))),
    em_cima('levanta', (57, 36), -4, 1, ((57, 45), (51, 49)), ((54, 43), (48, 46)), p=(60, 37), sujo=1),
]
PARES = [(None, 0), (None, 1), (0, 2), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (4, 7), (6, 8), (6, 9), (6, 10), (6, 11),
         (7, 4), (8, None)]


def main():
    ap = argparse.ArgumentParser()
    sp = os.path.join(AQUI, '..', 'assets', 'sprites')
    ap.add_argument('--src', default=sp)
    ap.add_argument('--out', default=None)
    ap.add_argument('--contato', default=None)
    a = ap.parse_args()
    out = a.out or a.src
    folhas = {}
    for nome in NOMES:
        pc = L.PecasLuta(nome, a.src)
        folhas[nome] = [dq.para_img(desenha_vitima(pc, nome, P)) for P in VITIMA]
        D.tira(folhas[nome]).save(os.path.join(out, nome + '_bote.png'), optimize=True)
        folhas[nome + '_frente'] = [dq.para_img(desenha_vitima(pc, nome, P, True) * (1 <= i <= 5)) for i, P in enumerate(VITIMA)]
        D.tira(folhas[nome + '_frente']).save(os.path.join(out, nome + '_bote_frente.png'), optimize=True)
    for tipo, suf in ((0, ''), (1, '_b')):
        cabs = [D.cabeca_corredor(tipo, b) for b in (False, True)]
        folhas['z' + suf] = [dq.para_img(desenha_corredor(cabs, P)) for P in CORREDOR]
        D.tira(folhas['z' + suf]).save(os.path.join(out, 'zumbi_corredor_bote%s.png' % suf), optimize=True)
    if a.contato:
        z, col, cw = 4, 5, 100      # celula mais larga: no par 7 o corredor sai do quadro
        for i, nome in enumerate(NOMES + [n + '_frente' for n in NOMES] + ['chaz_b', 'solo']):
            zs = folhas['z_b' if nome == 'chaz_b' else 'z']
            if nome == 'solo':
                cel = [(None, x) for x in folhas['z']] + [(None, x) for x in folhas['z_b']]
            else:
                vs = folhas[nome.split('_')[0]]
                cel = [(None if v is None else vs[v], None if r is None else zs[r]) for v, r in PARES]
            lin = -(-len(cel) // col)
            o = Image.new('RGBA', (cw * col, NA * lin), (120, 132, 146, 255))
            dr = ImageDraw.Draw(o)
            for j, (v, r) in enumerate(cel):
                x, y = j % col * cw, j // col * NA
                dr.rectangle([x, y + CHAO + 1, x + cw, y + NA], fill=(84, 92, 100, 255))
                dr.line([x, y, x, y + NA], fill=(100, 110, 124, 255))
                q = Image.new('RGBA', (cw, NA))
                if v:
                    q.alpha_composite(v)
                if r:
                    q.alpha_composite(r, (18 if nome != 'solo' and PARES[j][0] == 7 else 0, 0))
                if nome.endswith('_frente') and PARES[j][0] is not None:
                    q.alpha_composite(folhas[nome][PARES[j][0]])
                o.alpha_composite(q, (x, y))
            o.resize((o.width * z, o.height * z), 0).save(os.path.join(a.contato, nome + '.png'))


if __name__ == '__main__':
    main()
