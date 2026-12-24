#!/usr/bin/env python3
"""Todas as folhas do LM de costas (LM, 24/12/2026: "Troque o de costas para a versao do Gemini, so que animada"). O desenho e os movimentos: lm_costas.py.
O pe, a altura e o lugar da mao de cada folha sao os de antes, entao as cenas que ja existiam encaixam sem mudar de lugar.
Uso: python3 ferramentas/desenhar_lm_costas.py [previa.png]"""
import json, os, sys
import numpy as np
from PIL import Image
import lm_costas as L
A = os.path.join(L.dc.RAIZ, 'assets'); FOLHAS = {}

def corta(g, larg, alt, pe, meio=None):
    """tira o quadro da tela de trabalho: pe = em que linha fica o contorno de baixo da pata; meio = em que coluna fica o meio do corpo"""
    o = np.full((alt, larg), '.'); y0, x0 = pe - L.CHAO, (larg // 2 if meio is None else meio) - L.CX; ys, xs = np.where(g != '.'); yy, xx = ys + y0, xs + x0; k = (yy >= 0) & (yy < alt) & (xx >= 0) & (xx < larg)
    if not k.all(): print('  aviso: saiu do quadro', int((~k).sum()), 'pontos', larg, alt)
    o[yy[k], xx[k]] = g[ys[k], xs[k]]; return o
def grava(pasta, nome, qs):
    im = L.pinta(np.concatenate(qs, 1)); im.save(os.path.join(A, pasta, nome + '.png'), optimize=True); f = os.path.join(A, pasta, 'quadros.json'); j = json.load(open(f)); j[nome] = qs[0].shape[1]
    json.dump(j, open(f, 'w'), indent=1 if pasta == 'cena9' else None); FOLHAS[nome] = qs; print(nome, im.size, len(qs))

# de maos vazias: 0 a 7 correndo, 8 a 15 andando, 16 a 23 parado (respira e balanca o rabo)
grava('cutscene8b', 'lmBackRun', [corta(g, 64, 72, 68) for g in [L.corre(q) for q in range(8)] + [L.anda(q) for q in range(8)] + [L.para(q) for q in range(8)]])

# Cena 9: 0 parado, 1 e 2 a cabeca baixando, 3 e 4 uma pata na parede, 5 as duas
P = lambda **k: corta(L.quadro(**k), 68, 82, 78)
def duas(*fs):
    def f(g, x, y):
        for h in fs: h(g, x, y)
    return f
grava('cena9', 'lmCostas', [P(), P(cab=(0, 1)), P(cab=(0, 3), orl=(1, 1)), P(br=(0, None), atras=L.mao(1, 54, 24)), P(br=(0, None), atras=L.mao(1, 54, 18)), P(br=(None, None), atras=duas(L.mao(-1, 7, 18), L.mao(1, 54, 18)))])

# subindo a escada: uma mao em cima da outra; e se puxando na beirada (a mao fica parada e o corpo sobe: 19, 23... 47 e a linha dela, sistemas/cutscene8b.js)
XE, XD = 8, 52
def sobe(ye, yd, pe, dy=0, rab=0): return corta(L.quadro(corpo=(0, -dy), br=(None, None), pe=pe, rab=(rab, .6), atras=duas(L.mao(-1, XE, ye - 7), L.mao(1, XD, yd - 7))), 68, 82, 78)
CH = (0, 'chao', 0)
grava('cutscene8b', 'lmSobe', [sobe(32, 18, ((7, 'sola', 0), CH), 3, -.5), sobe(25, 24, (CH, CH), 2), sobe(18, 32, (CH, (7, 'sola', 0)), 3, .5), sobe(24, 25, (CH, CH), 2)])
grava('cutscene8b', 'lmBorda', [sobe(y, y, ((0, 'ponta', 0), (0, 'ponta', 0)) if y < 27 else (CH, CH), 0, (y - 33) / 20) for y in range(19, 48, 4)])

# da cintura pra cima, de bracos abertos (8B, na beira do telhado; Cena 9, olhando a roca)
def beira():
    g = L.quadro(partes='tbrc', br=(0, 0), abre=(3, 3)); o = np.full((49, 49), '.'); o[:] = g[3 + L.DY:52 + L.DY, 5 + L.DX:54 + L.DX]; return o
grava('cutscene8b', 'lmBack', [beira()])

# sentado de costas: os joelhos um pra cada lado, as patas no colo e o rabo deitado
def senta(dcab):
    g = L.vazio()
    for s in (-1, 1): L.membro(g, [(30 + s * 5, 54), (30 + s * 17, 54.5), (30 + s * 13, 57.4)], [3.8, 3.9, 3.1])
    for s in (-1, 1): L.membro(g, [(30 + s * 8.6, 41), (30 + s * 13.6, 46.5), (30 + s * 11, 51)], [2.9, 2.8, 2.8])
    L.membro(g, [(30, 44), (30, 47), (30, 53.5)], [7.8, 8.4, 9.2]); L.poe(g, L.TRONCO[:9], 0, 2); g[43 + L.DY:46 + L.DY, 22 + L.DX:39 + L.DX] = 'b'
    L.tubo(g, [(28, 53, 2.4), (22, 56.4, 3.0), (15, 57.2, 3.0), (8.6, 55.4, 2.3), (3.6, 52, .5)], 4.6); L.cabeca(g, 0, 2 + dcab, int(dcab > 1), int(dcab > 1)); o = corta(g, 80, 64, 61); o[62:] = '.'; return o
grava('cena9', 'lmSentaCostas', [senta(d) for d in (0, 1, 3)])

# com a escopeta. O corpo fica 4 pontos pra esquerda do meio: a arma sai pela direita
AR = lambda g: corta(g, 80, 82, 78, 36); BR = dict(br=(-4, None)); BAIXA, MIRA = .95, -.42
def joga(x, y, caixa=False):      # a pata livre: x, y = onde ela esta; caixa: a caixinha de curativo entre os dedos
    def f(g, cx, cy):
        L.mao(-1, x, y)(g, cx, cy)
        if caixa:
            for i, l in enumerate(CAIXA): poe(g, l, x - 5, y - 9 + i)
    return f
CAIXA = ['ooooooooooo', 'oHHHHVHHHho', 'oHHHHVHHHho', 'oHHVVVVVHho', 'oHHHHVHHHho', 'oVVVVVVVVVo', 'ooooooooooo']
L.PAL.update({'H': (242, 239, 230), 'V': (200, 48, 48)})
def poe(g, l, x, y):
    for k, c in enumerate(l): g[y + L.DY, x + k + L.DX] = c
# 0 mirando, 1 tremendo, 2 e 3 a arma desce. 4 a caixinha na pata livre, 5 o braco pra tras, 6 jogou
J = lambda x, y, c, **k: AR(L.quadro(br=(None, None), atras=joga(x, y, c), antes=L.escopeta(BAIXA, -1), **k))
grava('escada6', 'lmMira', [AR(L.quadro(**BR, antes=L.escopeta(a, s))) for a, s in ((MIRA, 0), (MIRA, 1), (.25, 0), (BAIXA, -1))] + [J(9, 26, True), J(4, 19, True, corpo=(-1, 0), orl=(1, 1)), J(12, 13, False, corpo=(1, 0), orl=(1, 0))])
# 0 parado, 1 a 8 andando, 9 mirando, 10 o tranco, 11 bombeando, 12 a 19 andando e mirando, 20 a 23 parado (respira)
arma = lambda f, q, a, s=0: AR(f(q, **BR, antes=L.escopeta(a, s)))
grava('proto3d', 'lmCostasArma', [arma(L.para, 0, BAIXA, -1)] + [arma(L.anda, q, BAIXA, -1) for q in range(8)] + [arma(L.para, 0, MIRA), AR(L.quadro(**BR, corpo=(-1, 0), orl=(1, 1), antes=L.escopeta(MIRA - .22, 1))), AR(L.quadro(**BR, antes=L.escopeta(-.1, 0, 3)))]
      + [arma(L.anda, q, MIRA) for q in range(8)] + [arma(L.para, q, BAIXA, -1) for q in (0, 2, 4, 6)])
grava('proto3d', 'lmCostasArmaCorre', [arma(L.corre, q, BAIXA, -1) for q in range(8)])

if len(sys.argv) > 1:
    ls = [np.concatenate(qs[i:i + 12], 1) for qs in FOLHAS.values() for i in range(0, len(qs), 12)]; w, h = max(l.shape[1] for l in ls), sum(l.shape[0] for l in ls); im = Image.new('RGBA', (w, h), (120, 135, 110, 255)); y = 0
    for l in ls: im.alpha_composite(L.pinta(l), (0, y)); y += l.shape[0]
    im.resize((w * 2, h * 2), 0).convert('RGB').save(sys.argv[1]); print(im.size)
