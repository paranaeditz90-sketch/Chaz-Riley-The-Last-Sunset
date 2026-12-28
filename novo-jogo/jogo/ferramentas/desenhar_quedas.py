#!/usr/bin/env python3
"""Desenha as folhas de QUEDA (cair, ficar no chao, levantar) do Chaz, da Rilley e da Frankie.

Uso:  python3 desenhar_quedas.py [--src PASTA_DOS_SPRITES] [--out PASTA] [--contato ARQUIVO.png]

Como funciona (deterministico, sem nada aleatorio):
  * A CABECA, o RABO e a marca do peito ("3" / mancha azul) saem dos pixels ORIGINAIS do quadro 0 de
    <nome>_parado.png. A cabeca so e movida, inclinada (cada coluna desce ou sobe pixels inteiros, sem reamostrar) ou tem os
    olhos redesenhados (fechado, apertado, tonto) com a propria cor da pele e a cor do contorno.
  * TRONCO, BRACOS, PERNAS e PES sao desenhados de verdade em cada pose: cada peca e uma forma chapada com 1 px de
    contorno escuro em volta, a peca de perto na cor base e a de longe na cor escura do proprio sprite. Cada pose e
    um "esqueleto" (centro e angulo do tronco, alvo de cada mao e tornozelo, lado em que o cotovelo / joelho dobra).
  * Saida: <nome>_queda.png com 12 quadros de 80x64 (o x=26 do quadro original vira x=40; o ponto mais baixo de
    tudo fica na linha 61) e queda_3.json com a caixa do "3" em cada quadro (o jogo espelha os quadros pra esquerda).

Quadros: 0 baque, 1 quique, 2 brucos_a, 3 brucos_b, 4 apoio_a, 5 apoio_b, 6 sentado_a, 7 sentado_b,
         8 joelho_a, 9 joelho_b, 10 quase_em_pe, 11 brucos_sem_braco (o 2 sem o braco de perto: toco com osso e poca;
         so esse quadro usa as cores de sangue #b0141c #f0242c #2e0306 e osso #efe6d0).
"""
import argparse
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
QL, QA = 52, 64          # quadro original
NL, NA = 80, 64          # quadro novo
DX = 14                  # x original -> x novo (26 -> 40)
CHAO = 61                # linha mais baixa com pixel
NOMES_QUADROS = ['baque', 'quique', 'brucos_a', 'brucos_b', 'apoio_a', 'apoio_b',
                 'sentado_a', 'sentado_b', 'joelho_a', 'joelho_b', 'quase_em_pe', 'brucos_sem_braco']

# toco do braco arrancado (so no quadro 11): K contorno, R carne, H brilho, B osso, P poca no chao
SANGUE = {'K': (46, 3, 6, 255), 'R': (176, 20, 28, 255), 'H': (240, 36, 44, 255), 'B': (239, 230, 208, 255)}
TOCO = ['..KKK..',
        '.KRRRKK',
        'KRHRBRK',
        'KRRBBRK',
        '.KRRRHK',
        '..KRRK.',
        '...KRK.',
        '....K..']


# ---------------------------------------------------------------- cores e utilidades de pixel
def emp(c):
    return (int(c[0]) << 24) | (int(c[1]) << 16) | (int(c[2]) << 8) | int(c[3])


def desemp(v):
    v = int(v)
    return ((v >> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, v & 255)


def para_u32(img):
    a = np.asarray(img.convert('RGBA'), dtype=np.uint32)
    p = (a[..., 0] << 24) | (a[..., 1] << 16) | (a[..., 2] << 8) | a[..., 3]
    p[a[..., 3] == 0] = 0
    return p


def para_img(p):
    a = np.zeros(p.shape + (4,), dtype=np.uint8)
    a[..., 0] = (p >> 24) & 255
    a[..., 1] = (p >> 16) & 255
    a[..., 2] = (p >> 8) & 255
    a[..., 3] = p & 255
    return Image.fromarray(a, 'RGBA')


def dilata4(m):
    d = m.copy()
    d[1:, :] |= m[:-1, :]
    d[:-1, :] |= m[1:, :]
    d[:, 1:] |= m[:, :-1]
    d[:, :-1] |= m[:, 1:]
    return d


def scale2x(p):
    h, w = p.shape
    pad = np.pad(p, 1, mode='edge')
    B = pad[:-2, 1:-1]; D = pad[1:-1, :-2]; F = pad[1:-1, 2:]; H = pad[2:, 1:-1]; E = p
    o = np.zeros((h * 2, w * 2), dtype=p.dtype)
    o[0::2, 0::2] = np.where((D == B) & (B != F) & (D != H), D, E)
    o[0::2, 1::2] = np.where((B == F) & (B != D) & (F != H), F, E)
    o[1::2, 0::2] = np.where((D == H) & (D != B) & (H != F), D, E)
    o[1::2, 1::2] = np.where((H == F) & (D != H) & (B != F), F, E)
    return o


def gira(p, piv, ang, contorno):
    """RotSprite: gira o sprite p (u32) em volta de piv=(x,y) por ang graus (positivo = horario na tela).
    Devolve (sprite novo, piv novo). Depois limpa: pixel solto sai e o contorno de fora volta a ser fechado."""
    if abs(ang) < 1e-6:
        return p.copy(), piv
    big = scale2x(scale2x(scale2x(p)))
    h, w = p.shape
    m = 6
    oh, ow = h + 2 * m, w + 2 * m
    pivo = (piv[0] + m, piv[1] + m)
    t = math.radians(ang)
    c, s = math.cos(t), math.sin(t)
    ys, xs = np.mgrid[0:oh, 0:ow]
    dx = xs + 0.5 - pivo[0]
    dy = ys + 0.5 - pivo[1]
    # inversa da rotacao horaria
    sx = dx * c + dy * s + piv[0]
    sy = -dx * s + dy * c + piv[1]
    bx = np.floor(sx * 8).astype(int)
    by = np.floor(sy * 8).astype(int)
    ok = (bx >= 0) & (by >= 0) & (bx < w * 8) & (by < h * 8)
    o = np.zeros((oh, ow), dtype=np.uint32)
    o[ok] = big[by[ok], bx[ok]]
    o = limpa(o, contorno)
    return o, pivo


def inclina(p, piv, ang):
    """inclina a cabeca sem reamostrar: cada coluna desce (ou sobe) um numero inteiro de pixels, proporcional a
    distancia ate o pescoco. Para angulos pequenos parece uma rotacao e nenhum pixel some ou aparece, entao
    sobrancelha, olheira e marcas continuam inteiras (so ganham degrau)."""
    if abs(ang) < 1e-6:
        return p.copy(), piv
    t = math.tan(math.radians(ang))
    h, w = p.shape
    desl = [int(round((x - piv[0]) * t)) for x in range(w)]
    m = max(abs(d) for d in desl) + 1
    o = np.zeros((h + 2 * m, w), dtype=p.dtype)
    for x in range(w):
        o[m + desl[x]:m + desl[x] + h, x] = p[:, x]
    return o, (piv[0], piv[1] + m)


def limpa(o, contorno):
    """pixel opaco sem vizinho opaco sai; buraco de 1 px no meio e tapado; borda de fora ganha contorno."""
    op = o != 0
    viz = np.zeros(o.shape, dtype=int)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        viz += np.roll(np.roll(op, dy, 0), dx, 1)
    o[op & (viz == 0)] = 0
    op = o != 0
    # contorno de fora: todo pixel transparente encostado (4-viz) em pixel opaco que nao e contorno vira contorno
    nc = op & (o != contorno)
    anel = dilata4(nc) & ~op
    o[anel] = contorno
    return o


def cola(tela, spr, x0, y0):
    h, w = spr.shape
    H, W = tela.shape
    for yy in range(h):
        ty = y0 + yy
        if ty < 0 or ty >= H:
            continue
        row = spr[yy]
        for xx in range(w):
            v = row[xx]
            if v:
                tx = x0 + xx
                if 0 <= tx < W:
                    tela[ty, tx] = v


# ---------------------------------------------------------------- formas
YS, XS = np.mgrid[0:NA, 0:NL]


def m_capsula(p0, p1, r):
    ax, ay = p0
    bx, by = p1
    vx, vy = bx - ax, by - ay
    L2 = vx * vx + vy * vy
    if L2 < 1e-9:
        t = np.zeros(XS.shape)
    else:
        t = np.clip(((XS - ax) * vx + (YS - ay) * vy) / L2, 0, 1)
    qx = ax + t * vx - XS
    qy = ay + t * vy - YS
    return qx * qx + qy * qy <= r * r


def m_bloco(c, ang, a, b, n=2.6):
    """superelipse orientada: a = meio comprimento no eixo do corpo (que aponta 'pra cima' com ang=0), b = meia largura."""
    t = math.radians(ang)
    dx = XS - c[0]
    dy = YS - c[1]
    u = dx * math.cos(t) + dy * math.sin(t)
    v = -dx * math.sin(t) + dy * math.cos(t)
    return (np.abs(u / b) ** n + np.abs(v / a) ** n) <= 1.0


def pinta(tela, mask, cor, contorno):
    anel = dilata4(mask) & ~mask
    tela[anel] = contorno
    tela[mask] = cor


def rot(v, ang):
    """vetor no referencial do tronco (u = frente, v = baixo) -> tela, tronco inclinado ang graus (horario)."""
    t = math.radians(ang)
    return (v[0] * math.cos(t) - v[1] * math.sin(t), v[0] * math.sin(t) + v[1] * math.cos(t))


def soma(a, b, k=1.0):
    return (a[0] + b[0] * k, a[1] + b[1] * k)


def ik(raiz, alvo, l1, l2, dobra):
    dx, dy = alvo[0] - raiz[0], alvo[1] - raiz[1]
    d = math.hypot(dx, dy)
    d = max(min(d, l1 + l2 - 0.01), abs(l1 - l2) + 0.01, 0.01)
    a = math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    base = math.atan2(dy, dx)
    ang = base + dobra * a
    j = (raiz[0] + l1 * math.cos(ang), raiz[1] + l1 * math.sin(ang))
    dd = math.hypot(alvo[0] - j[0], alvo[1] - j[1]) or 1
    fim = (j[0] + (alvo[0] - j[0]) / dd * l2, j[1] + (alvo[1] - j[1]) / dd * l2)
    return j, fim


# ---------------------------------------------------------------- personagens
# cores lidas da folha (indices na ordem do mais comum), olhos e recortes por personagem, em coordenadas do quadro original
PERS = {
    'chaz': {
        'pele': (40, 48, 218, 255), 'escuro': (26, 28, 150, 255), 'contorno': (14, 10, 34, 255),
        'corpo': (40, 48, 218, 255), 'corpo_escuro': (26, 28, 150, 255),
        'cabeca_linhas': (0, 35), 'cabeca_extra': [],
        'pescoco': (26, 36),
        'olhos': [  # (x0, y0, x1, y1) da caixa do olho, inclusive; o primeiro e o de perto
            (24, 23, 33, 30), (38, 23, 43, 29)],
        'rabo': {'linhas': (36, 49), 'xmax': 15, 'raiz': (15, 45)},
        'marca': {'caixa': (29, 37, 31, 41), 'cores': [(238, 232, 200, 255)], 'centro_tronco': (26, 44)},
    },
    'rilley': {
        'pele': (124, 20, 36, 255), 'escuro': (86, 12, 28, 255), 'contorno': (28, 6, 12, 255),
        'corpo': (124, 20, 36, 255), 'corpo_escuro': (86, 12, 28, 255),
        'cabeca_linhas': (0, 35), 'cabeca_extra': [],
        'pescoco': (26, 36),
        'olhos': [(22, 24, 33, 29), (37, 24, 42, 28)],
        'rabo': {'linhas': (29, 51), 'xmax': 16, 'raiz': (15, 46), 'xmax_alto': 13, 'linha_alta': 44},
        'marca': {'caixa': (29, 37, 31, 41), 'cores': [(238, 224, 200, 255)], 'centro_tronco': (26, 44)},
    },
    'frankie': {
        'pele': (189, 64, 31, 255), 'escuro': (134, 39, 28, 255), 'contorno': (18, 3, 15, 255),
        'corpo': (239, 232, 215, 255), 'corpo_escuro': (216, 204, 190, 255),
        'cabeca_linhas': (0, 35),
        # orelhas que descem abaixo do queixo: (y0, y1, x0, x1)
        'cabeca_extra': [(36, 40, 4, 19), (41, 41, 8, 16), (36, 39, 35, 49), (40, 42, 37, 49)],
        'pescoco': (27, 36),
        'olhos': [(21, 23, 30, 27), (36, 23, 42, 27)],
        'rabo': {'linhas': (41, 52), 'xmax': 16, 'raiz': (15, 46), 'xmax_alto': 5, 'linha_alta': 42},
        'marca': {'caixa': (27, 37, 32, 41), 'cores': [(132, 150, 188, 255), (186, 198, 220, 255)],
                  'centro_tronco': (26, 44)},
    },
}

# medidas do corpo desenhado (iguais pros tres: mesmo tronco e mesmos membros dos quadros originais)
TRONCO_A, TRONCO_B = 7.6, 6.6       # meio comprimento / meia largura do tronco (preenchimento)
BRACO_L1, BRACO_L2, BRACO_R, MAO_R = 4.2, 4.0, 2.4, 2.7
PERNA_L1, PERNA_L2, PERNA_R_PERTO, PERNA_R_LONGE = 5.0, 4.6, 3.7, 3.3
PE_A, PE_B = 5.0, 3.4               # meio comprimento / meia altura da bota
# pontos de encaixe no referencial do tronco (u = frente, v = pra baixo), a partir do centro
ENC = {
    'pescoco': (0.0, -TRONCO_A - 0.6),
    'ombro_perto': (-1.0, -3.6), 'ombro_longe': (3.0, -4.0),
    'quadril_perto': (1.8, 4.4), 'quadril_longe': (-2.6, 4.2),
    'rabo': (-4.6, 5.6),
}


class Pecas:
    def __init__(self, nome, src):
        self.nome = nome
        P = PERS[nome]
        self.P = P
        img = Image.open(os.path.join(src, nome + '_parado.png')).crop((0, 0, QL, QA))
        orig = para_u32(img)
        self.orig = orig
        self.contorno = emp(P['contorno'])
        self.pele = emp(P['pele'])
        # cabeca
        cab = np.zeros_like(orig)
        y0, y1 = P['cabeca_linhas']
        cab[y0:y1 + 1] = orig[y0:y1 + 1]
        for (a, b, c, d) in P['cabeca_extra']:
            cab[a:b + 1, c:d + 1] = orig[a:b + 1, c:d + 1]
        # so o pedaco ligado ao rosto (tira a ponta do rabo da Rilley, que sobe ate a linha 30)
        cab = componente(cab, (P['pescoco'][0], 20))
        self.cabeca = cab
        # rabo
        R = P['rabo']
        rb = np.zeros_like(orig)
        for y in range(R['linhas'][0], R['linhas'][1] + 1):
            xm = R['xmax']
            if 'linha_alta' in R and y < R['linha_alta']:
                xm = R['xmax_alto']
            for x in range(0, xm + 1):
                if orig[y, x] and not cab[y, x]:
                    rb[y, x] = orig[y, x]
        self.rabo = rb
        # marca do peito
        M = P['marca']
        x0, y0, x1, y1 = M['caixa']
        cores = {emp(c) for c in M['cores']}
        mk = np.zeros((y1 - y0 + 1, x1 - x0 + 1), dtype=np.uint32)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if int(orig[y, x]) in cores:
                    mk[y - y0, x - x0] = orig[y, x]
        self.marca = mk
        cx, cy = M['centro_tronco']
        self.marca_off = (x0 - cx, y0 - cy)   # canto da marca em relacao ao centro do tronco (tronco em pe)

    # ---- cabeca com olhos trocados
    def cabeca_com(self, olhos):
        c = self.cabeca.copy()
        if olhos == 'aberto':
            return c
        k = self.contorno
        pele = self.pele
        for i, (x0, y0, x1, y1) in enumerate(self.P['olhos']):
            perto = i == 0
            if olhos == 'tonto':
                # palpebra desce ate o meio: metade de cima vira pele, risco de contorno no corte
                meio = (y0 + y1 + 1) // 2
                c[y0:meio, x0:x1 + 1] = pele
                c[meio, x0:x1 + 1] = k
                continue
            c[y0:y1 + 1, x0:x1 + 1] = pele
            w = x1 - x0 + 1
            if olhos == 'fechado':
                yb = y1 - 1 if perto else y1 - 1
                for x in range(x0 + 1, x1):
                    c[yb, x] = k
                c[yb - 1, x0] = k if perto else c[yb - 1, x0]
                c[yb - 1, x1] = k
                if perto:
                    c[yb - 1, x0 + 1] = k
            elif olhos == 'apertado':
                # ">" no olho de perto, "<" no de longe
                h = min(5, y1 - y0 + 1)
                cyy = (y0 + y1) // 2
                larg = min(4, w - 2) if perto else min(3, w - 2)
                for j in range(larg):
                    dy = round((larg - 1 - j) * (h // 2) / max(1, larg - 1))
                    xx = (x0 + 2 + j) if perto else (x1 - 1 - j)
                    c[cyy - dy, xx] = k
                    c[cyy + dy, xx] = k
                if perto:
                    c[cyy, x0 + 2 + larg - 1] = k
                    c[cyy, x0 + 2 + larg] = k
        return c


def componente(p, semente):
    """pixels opacos 4-ligados a semente."""
    h, w = p.shape
    vis = np.zeros((h, w), bool)
    sx, sy = semente
    pilha = [(sy, sx)]
    while pilha:
        y, x = pilha.pop()
        if y < 0 or x < 0 or y >= h or x >= w or vis[y, x] or not p[y, x]:
            continue
        vis[y, x] = True
        pilha += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    o = np.zeros_like(p)
    o[vis] = p[vis]
    return o


# ---------------------------------------------------------------- poses
# Cada pose em coordenadas do quadro NOVO (80x64). tronco: (cx, cy, angulo; 0 = em pe, + = inclina pra frente/direita).
# bracos: alvo da mao + dobra (+1 / -1: lado do cotovelo). pernas: alvo do tornozelo + dobra + angulo do pe (0 = sola no chao,
# ponta pra direita; 180 = ponta pra esquerda; -90 = ponta pra cima). cabeca: deslocamento do pescoco, inclinacao, olhos.
# rabo: giro em graus em volta da raiz. ordem: o que e desenhado primeiro fica atras.
ORDEM_PE = ['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'cabeca', 'braco_perto']

POSES = [
    # 0 baque: agachado fundo (bunda quase no calcanhar), joelhos abertos, maos batendo no chao, cabeca baixa
    dict(tronco=(40, 50, 18), cabeca=dict(d=(0, -1), ang=6, olhos='apertado'), pescoco=(-2, -2),
         braco_perto=dict(j=(40.5, 52), e=(41.5, 58)), braco_longe=dict(j=(45, 52), e=(49, 58)),
         perna_perto=dict(j=(47, 51), e=(47.5, 55.5), pe=0), perna_longe=dict(j=(38, 51), e=(34, 55.5), pe=0),
         rabo=-30, ordem=['rabo', 'braco_longe', 'perna_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 1 quique: o corpo volta um pouco pra cima e tomba pra frente, bracos cedendo, pernas saindo do chao pra tras
    dict(tronco=(40, 51, 45), cabeca=dict(d=(0, -1), ang=12, olhos='apertado'), pescoco=(-2, -2),
         braco_perto=dict(j=(43.5, 52.5), e=(45, 58)), braco_longe=dict(j=(46, 52), e=(49, 58)),
         perna_perto=dict(j=(32, 56), e=(26, 54), pe=200), perna_longe=dict(j=(30, 52), e=(24, 50), pe=210),
         rabo=-5, ordem=['rabo', 'braco_longe', 'perna_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 2 brucos_a: de barriga no chao, cara no chao, perna de perto dobrada pra cima, braco de perto pra frente
    dict(tronco=(24, 54, 90), cabeca=dict(d=(8, 1), ang=14, olhos='fechado'), pescoco=(-4, -3),
         braco_perto=dict(j=(32, 57), e=(38, 58)), braco_longe=dict(j=(24, 58), e=(19, 58)),
         perna_perto=dict(j=(12, 57), e=(10, 48), pe=180), perna_longe=dict(j=(14, 53), e=(8, 54), pe=180),
         rabo=90, ordem=['perna_longe', 'braco_longe', 'rabo', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 3 brucos_b: tremidinha: a perna de cima desce um pouco, rabo mexe, olhos apertados
    dict(tronco=(24, 54, 90), cabeca=dict(d=(8, 1), ang=12, olhos='apertado'), pescoco=(-4, -3),
         braco_perto=dict(j=(32, 57), e=(39, 58)), braco_longe=dict(j=(24, 58), e=(19, 58)),
         perna_perto=dict(j=(12, 57), e=(7, 51), pe=195), perna_longe=dict(j=(14, 53), e=(8, 53), pe=180),
         rabo=70, ordem=['perna_longe', 'braco_longe', 'rabo', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 4 apoio_a: comecando a empurrar: cotovelos dobrados, joelhos no chao
    dict(tronco=(28, 50, 66), cabeca=dict(d=(0, 2), ang=10, olhos='fechado'), pescoco=(-2, -3),
         braco_perto=dict(j=(31, 54), e=(38, 58)), braco_longe=dict(j=(34, 55), e=(41, 58)),
         perna_perto=dict(j=(21, 57.5), e=(13, 57.5), pe=180), perna_longe=dict(j=(19, 57), e=(11, 57), pe=180),
         rabo=60, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 5 apoio_b: bracos esticados, peito fora do chao, cabeca subindo
    dict(tronco=(29, 48.5, 56), cabeca=dict(d=(0, 1), ang=0, olhos='tonto'), pescoco=(-2, -3),
         braco_perto=dict(j=(32.5, 52), e=(33.5, 58)), braco_longe=dict(j=(35.5, 53), e=(37, 58)),
         perna_perto=dict(j=(22, 57.5), e=(14, 57.5), pe=180), perna_longe=dict(j=(20, 57), e=(12, 57), pe=180),
         rabo=45, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 6 sentado_a: sentado no chao, pernas pra frente, olhar tonto
    dict(tronco=(36, 49, -8), cabeca=dict(d=(0, 0), ang=-6, olhos='tonto'),
         braco_perto=dict(alvo=(29, 58), dobra=1), braco_longe=dict(alvo=(33, 58), dobra=1),
         perna_perto=dict(alvo=(52, 56), dobra=-1, pe=-70), perna_longe=dict(alvo=(49, 56), dobra=-1, pe=-70),
         marca_d=(0, 1), rabo=-10, ordem=['rabo', 'braco_longe', 'perna_longe', 'tronco', 'marca', 'perna_perto', 'braco_perto', 'cabeca']),
    # 7 sentado_b: igual, cabeca balanca pro outro lado
    dict(tronco=(36, 49, -8), cabeca=dict(d=(1, 0), ang=6, olhos='tonto'),
         braco_perto=dict(alvo=(29, 58), dobra=1), braco_longe=dict(alvo=(33, 58), dobra=1),
         perna_perto=dict(alvo=(52, 56), dobra=-1, pe=-70), perna_longe=dict(alvo=(49, 56), dobra=-1, pe=-70),
         marca_d=(0, 1), rabo=-5, ordem=['rabo', 'braco_longe', 'perna_longe', 'tronco', 'marca', 'perna_perto', 'braco_perto', 'cabeca']),
    # 8 joelho_a: joelho de tras no chao, perna da frente dobrada com o pe no chao, mao no joelho
    dict(tronco=(39, 46.5, 8), cabeca=dict(d=(0, 0), ang=4, olhos='tonto'),
         braco_perto=dict(j=(37, 47.5), e=(37.5, 51.5)), braco_longe=dict(j=(46, 47), e=(50, 46)),
         perna_perto=dict(j=(48, 49), e=(48.5, 55.5), pe=0), perna_longe=dict(j=(35, 57), e=(28, 57), pe=180),
         rabo=-15, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'mao_longe', 'braco_perto', 'cabeca']),
    # 9 joelho_b: respirando (1-2 px)
    dict(tronco=(39, 47.5, 9), cabeca=dict(d=(0, 1), ang=5, olhos='tonto'),
         braco_perto=dict(j=(37, 48.5), e=(37.5, 52.5)), braco_longe=dict(j=(46, 48), e=(50, 46.5)),
         perna_perto=dict(j=(48, 49), e=(48.5, 55.5), pe=0), perna_longe=dict(j=(35, 57), e=(28, 57), pe=180),
         rabo=-12, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'mao_longe', 'braco_perto', 'cabeca']),
    # 10 quase_em_pe: meio em pe, joelhos dobrados, tronco pra frente, maos nos joelhos
    dict(tronco=(38, 45, 28), cabeca=dict(d=(0, 2), ang=8, olhos='aberto'),
         braco_perto=dict(j=(41.5, 45), e=(44, 48)), braco_longe=dict(j=(45, 45.5), e=(47, 48.5)),
         perna_perto=dict(j=(44, 51), e=(42, 55.5), pe=0), perna_longe=dict(j=(40, 50), e=(35, 55.5), pe=0),
         rabo=-20, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'braco_perto', 'marca', 'cabeca']),
    # 11 brucos_sem_braco: o brucos_a com o braco de perto arrancado no ombro (corpo depois dos zumbis)
    dict(tronco=(24, 54, 90), cabeca=dict(d=(12, 1), ang=14, olhos='fechado'), pescoco=(-8, -3),
         braco_perto=dict(j=(32, 57), e=(38, 58)), braco_longe=dict(j=(24, 58), e=(19, 58)),
         perna_perto=dict(j=(12, 57), e=(10, 48), pe=180), perna_longe=dict(j=(14, 53), e=(8, 54), pe=180),
         rabo=90, ordem=['perna_longe', 'braco_longe', 'rabo', 'tronco', 'perna_perto', 'cabeca', 'toco']),
]


def junta(spec, raiz, l1, l2):
    """membro: dict(j=cotovelo/joelho, e=mao/tornozelo) direto, ou dict(alvo=, dobra=) resolvido por IK."""
    if 'j' in spec:
        return spec['j'], spec['e']
    return ik(raiz, spec['alvo'], l1, l2, spec['dobra'])


def desenha_quadro(pc, pose, sem_marca=False):
    P = pc.P
    k = pc.contorno
    base = emp(P['corpo'])
    escuro = emp(P['corpo_escuro'])
    tela = np.zeros((NA, NL), dtype=np.uint32)
    cx, cy, ang = pose['tronco']
    C = (cx, cy)
    pt = {n: soma(C, rot(v, ang)) for n, v in ENC.items()}
    marca_caixa = None

    def braco(lado, so_mao=False):
        om = pt['ombro_' + lado]
        j, fim = junta(pose['braco_' + lado], om, BRACO_L1, BRACO_L2)
        m = m_capsula(fim, fim, MAO_R)
        if not so_mao:
            m = m | m_capsula(om, j, BRACO_R) | m_capsula(j, fim, BRACO_R)
        pinta(tela, m, base if lado == 'perto' else escuro, k)

    def perna(lado):
        qd = pt['quadril_' + lado]
        r = PERNA_R_PERTO if lado == 'perto' else PERNA_R_LONGE
        j, fim = junta(pose['perna_' + lado], qd, PERNA_L1, PERNA_L2)
        ape = pose['perna_' + lado]['pe']
        m = m_capsula(qd, j, r) | m_capsula(j, fim, r)
        cor = base if lado == 'perto' else escuro
        pinta(tela, m, cor, k)
        t = math.radians(ape)
        d = (math.cos(t), math.sin(t))
        n = (-d[1], d[0])
        cpe = (fim[0] + d[0] * 2.0 + n[0] * 1.2, fim[1] + d[1] * 2.0 + n[1] * 1.2)
        pinta(tela, m_bloco(cpe, ape + 90, PE_A, PE_B, 3.5), cor, k)

    def tronco():
        pinta(tela, m_bloco(C, ang, TRONCO_A, TRONCO_B), base, k)

    def marca():
        nonlocal marca_caixa
        if abs(ang) > 45:
            return
        ox, oy = pc.marca_off
        mh, mw = pc.marca.shape
        mc = (ox + mw / 2.0, oy + mh / 2.0)
        r = rot(mc, ang)
        md = pose.get('marca_d', (0, 0))
        x0 = int(round(C[0] + r[0] - mw / 2.0)) + md[0]
        y0 = int(round(C[1] + r[1] - mh / 2.0)) + md[1]
        cola(tela, pc.marca, x0, y0)
        marca_caixa = [int(x0), int(y0), int(x0 + mw - 1), int(y0 + mh - 1)]

    def rabo():
        R = P['rabo']
        spr, piv = gira(pc.rabo, R['raiz'], pose['rabo'], k)
        alvo = pt['rabo']
        cola(tela, spr, int(round(alvo[0] - piv[0])), int(round(alvo[1] - piv[1])))

    def cabeca():
        H = pose['cabeca']
        spr = pc.cabeca_com(H['olhos'])
        spr, piv = inclina(spr, P['pescoco'], H['ang'])
        if hasattr(pc, 'rosto'):          # luta: olhos e boca entram depois de inclinar (rosto_luta.py)
            pc.rosto(spr, piv, H)
        alvo = soma(pt['pescoco'], H['d'])
        if pose.get('pescoco'):
            # pescoco: liga o alto do tronco ao queixo, pra nao sobrar fundo entre a cabeca e o peito
            base_p = soma(C, rot((0.0, -TRONCO_A + 2.5), ang))
            topo_p = (alvo[0] + pose['pescoco'][0], alvo[1] + pose['pescoco'][1])
            pinta(tela, m_capsula(base_p, topo_p, 4.2), base, k)
        cola(tela, spr, int(round(alvo[0] - piv[0])), int(round(alvo[1] - piv[1])))

    def toco():
        # ombro de perto sem o braco: carne rasgada com a ponta do osso, e uma poca fina no chao embaixo
        ox, oy = pt['ombro_perto']
        x0, y0 = int(round(ox)) - 2, int(round(oy)) - 3
        for yy, linha in enumerate(TOCO):
            for xx, ch in enumerate(linha):
                if ch != '.' and 0 <= y0 + yy < NA and 0 <= x0 + xx < NL:
                    tela[y0 + yy, x0 + xx] = emp(SANGUE[ch])
        px = x0 + 3
        for x in range(px - 3, px + 9):
            tela[CHAO, x] = emp(SANGUE['K'])
        for x in range(px - 2, px + 8):
            tela[CHAO - 1, x] = emp(SANGUE['R'])
        tela[CHAO - 1, px + 1] = emp(SANGUE['H'])

    fn = {'toco': toco, 'braco_perto': lambda: braco('perto'), 'braco_longe': lambda: braco('longe'),
          'mao_perto': lambda: braco('perto', True), 'mao_longe': lambda: braco('longe', True),
          'perna_perto': lambda: perna('perto'), 'perna_longe': lambda: perna('longe'),
          'tronco': tronco, 'marca': marca, 'rabo': rabo, 'cabeca': cabeca}
    ordem = pose.get('ordem', ORDEM_PE)
    if sem_marca:
        ordem = [p for p in ordem if p != 'marca']
    for parte in ordem:
        fn[parte]()
    # a marca aparece inteira ou nao aparece: se outra peca cobre um pedaco, o quadro e refeito sem ela
    # (meio "3" espelhado pelo jogo viraria lixo)
    if marca_caixa is not None:
        x0, y0, _, _ = marca_caixa
        mh, mw = pc.marca.shape
        for yy in range(mh):
            for xx in range(mw):
                v = pc.marca[yy, xx]
                if v and not (0 <= y0 + yy < NA and 0 <= x0 + xx < NL and tela[y0 + yy, x0 + xx] == v):
                    return desenha_quadro(pc, pose, sem_marca=True)
    # encosta no chao: o pixel mais baixo fica na linha 61
    linhas = np.where((tela != 0).any(axis=1))[0]
    desc = int(CHAO - linhas.max())
    if desc:
        tela = np.roll(tela, desc, axis=0)
        if marca_caixa:
            marca_caixa = [marca_caixa[0], marca_caixa[1] + desc, marca_caixa[2], marca_caixa[3] + desc]
    return tela, marca_caixa, desc


def gera(src, out, contato=None):
    folhas = {}
    caixas = {}
    for nome in ('chaz', 'rilley', 'frankie'):
        pc = Pecas(nome, src)
        folha = np.zeros((NA, NL * len(POSES)), dtype=np.uint32)
        cx = []
        for i, pose in enumerate(POSES):
            q, caixa, desc = desenha_quadro(pc, pose)
            folha[:, i * NL:(i + 1) * NL] = q
            cx.append(caixa)
        img = para_img(folha)
        img.save(os.path.join(out, nome + '_queda.png'))
        folhas[nome] = (img, pc)
        caixas[nome + 'Queda'] = cx
    with open(os.path.join(out, 'queda_3.json'), 'w') as f:
        json.dump({'chazQueda': caixas['chazQueda'], 'rilleyQueda': caixas['rilleyQueda']}, f)
        f.write('\n')
    if contato:
        folha_contato(folhas, contato)


def folha_contato(folhas, arq, z=7):
    cel = NL * z
    topo = 14
    W = cel * (1 + len(POSES))
    H = (NA * z + topo) * len(folhas)
    im = Image.new('RGBA', (W, H), (196, 200, 206, 255))
    dr = ImageDraw.Draw(im)
    for r, (nome, (img, pc)) in enumerate(folhas.items()):
        y0 = r * (NA * z + topo)
        orig = Image.new('RGBA', (NL, NA), (0, 0, 0, 0))
        orig.alpha_composite(para_img(pc.orig), (DX, 0))
        quadros = [orig] + [img.crop((i * NL, 0, (i + 1) * NL, NA)) for i in range(len(POSES))]
        rot_ = [nome + ' parado'] + ['%d %s' % (i, n) for i, n in enumerate(NOMES_QUADROS)]
        for i, q in enumerate(quadros):
            x0 = i * cel
            dr.rectangle([x0, y0 + topo, x0 + cel - 1, y0 + topo + NA * z - 1],
                         fill=(214, 218, 224, 255) if i % 2 else (204, 208, 214, 255))
            im.alpha_composite(q.resize((NL * z, NA * z), Image.NEAREST), (x0, y0 + topo))
            dr.line([x0, y0 + topo + 62 * z, x0 + cel - 1, y0 + topo + 62 * z], fill=(220, 40, 40, 255), width=2)
            dr.line([x0 + 40 * z, y0 + topo, x0 + 40 * z, y0 + topo + 6], fill=(90, 90, 90, 255))
            dr.text((x0 + 4, y0 + 2), rot_[i], fill=(0, 0, 0, 255))
    im.save(arq)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(AQUI, '..', 'assets', 'sprites'))
    ap.add_argument('--out', default=None, help='pasta de saida (padrao: a mesma do --src)')
    ap.add_argument('--contato', default=None, help='salva tambem uma folha de contato ampliada')
    a = ap.parse_args()
    gera(a.src, a.out or a.src, a.contato)
