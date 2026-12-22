#!/usr/bin/env python3
"""Desenha as folhas do LM na cena do duto (Parte 6, ficar): engatinhar e cair de cara.

Uso:  python3 ferramentas/desenhar_lm_duto.py [--out PASTA] [--contato ARQUIVO.png]     (depois rode construir.py)

  lm_duto.png   6 quadros de 80x64, engatinhando pra direita nos cotovelos e joelhos (loop). Nunca passa de 38 px de
                altura. No chao, a mao e o joelho andam PASSO px por quadro pra tras: com essa velocidade ele nao patina.
  lm_tombo.png  6 quadros de 80x64: 0 escorregando de cabeca, 1 no ar se debatendo, 2 cara no chao com a bunda pra cima,
                3 estatelado, 4 levantando nos bracos (tonto), 5 num joelho, quase em pe.
  lm_agacha.png 6 quadros de 80x64: 0 comecando a dobrar, 1 no meio, 2 agachado (cabe em 44 px), 3 espiando pra baixo pela
                grade, 4 chega mais perto (orelha levanta, olho abre), 5 susto: o chao cede.
Linha 61 = pixel mais baixo; corpo centrado em x = 40.

Mesmo metodo de desenhar_quedas.py: cabeca, rabo e o "3" saem dos pixels ORIGINAIS de lm_parado.png (quadro 0); tronco,
bracos e pernas sao desenhados em cada pose, nas cores do proprio sprite. Diferencas: a raiz do braco e da perna de perto
nao tem risco (e o mesmo pelo, como no sprite), as patas tem os risquinhos dos dedos e a parte de baixo tem sombra.
"""
import argparse
import math
import os

import numpy as np
from PIL import Image

import desenhar_quedas as dq
from desenhar_quedas import NA, NL, CHAO, emp, m_bloco, m_capsula, rot, soma, cola, dilata4, gira, inclina

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')

K = emp((16, 10, 21, 255))        # contorno
PELO = emp((56, 39, 47, 255))
SOMBRA = emp((37, 26, 32, 255))   # o lado de longe e a barriga
BRANCO = emp((245, 227, 233, 255))
ROXO, ROXO_ESC = emp((189, 153, 202, 255)), emp((146, 109, 162, 255))
MARCA = emp((175, 143, 154, 255)) # a marca da testa
CLARO = emp((212, 184, 193, 255)) # o claro de cima do olho
BOCA = emp((74, 14, 40, 255))     # a mesma boca aberta de lm_rostos.png

dq.PERS['lm'] = {
    'pele': (56, 39, 47, 255), 'escuro': (37, 26, 32, 255), 'contorno': (16, 10, 21, 255),
    'corpo': (56, 39, 47, 255), 'corpo_escuro': (37, 26, 32, 255),
    'cabeca_linhas': (0, 36), 'cabeca_extra': [],
    'pescoco': (28, 36),
    'olhos': [(25, 24, 35, 31), (39, 24, 44, 31)],
    'rabo': {'linhas': (40, 52), 'xmax': 18, 'raiz': (18, 48)},
    'marca': {'caixa': (31, 38, 34, 42), 'cores': [(202, 163, 175, 255)], 'centro_tronco': (28, 45)},
}

TA, TB = 8.0, 6.0                 # tronco: meio comprimento, meia largura (LM nao e gordo)
BRACO_R, MAO_R, PERNA_R, CANELA_R = 2.4, 3.1, 3.6, 2.9
PASSO_A = 4.0                     # quanto a mao e o joelho vao pra frente e pra tras
APOIO = 4 / 6                     # parte do ciclo com a pata no chao
PASSO = 2 * PASSO_A / 4


# ---------------------------------------------------------------- cabeca
def cabeca_correndo(q):
    """a cabeca do quadro q de lm_correr.png: a mesma cara, com as orelhas levantadas (so q 1 e 4, com o queixo na linha 36)."""
    im = Image.open(os.path.join(SPR, 'lm_correr.png')).convert('RGBA').crop((q * 52, 0, q * 52 + 52, 64))
    p = dq.para_u32(im); p[37:] = 0
    return dq.limpa(dq.componente(p, (28, 20)), K)


def cabeca_com(pc, olhos, boca=None, orelha=None):
    c = pc.cabeca.copy() if orelha is None else cabeca_correndo(orelha)
    if olhos == 'baixo':          # olhando pra baixo: a iris desce
        for i0, i1 in ((30, 34), (41, 43)):
            for y in range(25, 31):
                for x in range(i0, i1 + 1):
                    if c[y, x] not in (K, PELO, SOMBRA): c[y, x] = CLARO if y < 27 else ROXO_ESC if y < 29 else ROXO
    if olhos in ('susto', 'susto_baixo'):          # olho arregalado: a palpebra sobe 2 linhas e a iris encolhe
        for x0, x1, i0, i1 in ((25, 34, 30, 32), (40, 43, 42, 43)):
            c[22:25, x0 - 1:x1 + 2] = PELO
            c[22, x0 + 1:x1] = K; c[23, x0] = K; c[23, x1] = K
            c[24:31, x0 - 1] = K; c[24:31, x1 + 1] = K
            c[23, x0 + 1:x1] = BRANCO
            c[24:30, x0:x1 + 1] = BRANCO
            c[30, x0 + 1:x1] = BRANCO; c[30, x0] = K; c[30, x1] = K
            c[31, x0 - 1:x1 + 2] = PELO; c[31, x0 + 1:x1] = K
            d = 2 if olhos == 'susto_baixo' else 0
            c[25 + d:29 + d, i0:i1 + 1] = ROXO; c[25 + d:27 + d, i0:i1 + 1] = ROXO_ESC
    elif olhos == 'apertado':     # > < na cor da marca da testa (preto sumiria no pelo escuro)
        for (x0, y0, x1, y1) in pc.P['olhos']: c[y0:y1 + 1, x0 - 1:x1 + 1] = PELO
    elif olhos == 'tonto':        # palpebra pesada, so uma fresta
        for x0, x1 in ((25, 34), (40, 43)):
            c[24:27, x0 - 1:x1 + 2] = PELO
            c[27, x0:x1 + 1] = K
    if boca == 'grito' or olhos == 'apertado': c[33, 35:40] = PELO
    c[16:19, 36] = c[19, 34] = c[20, 35] = c[19:21, 38] = PELO   # a marca da testa volta em riscos()
    return c


def riscos(spr, leva, olhos, boca, deitada):
    """tracos finos (marca da testa, olho apertado, boca) feitos DEPOIS de girar a cabeca: girados junto viram pontinhos soltos."""
    def linha(a, b, cor):
        (x0, y0), (x1, y1) = leva(a), leva(b)
        n = max(1, int(round(max(abs(x1 - x0), abs(y1 - y0)))))
        for i in range(n + 1): spr[int(round(y0 + (y1 - y0) * i / n)), int(round(x0 + (x1 - x0) * i / n))] = cor
    mx, my = (int(round(v)) for v in leva((36, 18)))   # a marca vai inteira, em pe ou deitada (cabeca girada mais de 45 graus)
    for x, y in ((0, -2), (0, -1), (0, 0), (-2, 1), (-1, 2), (2, 1), (2, 2)):
        if deitada: x, y = -y, x
        spr[my + y, mx + x] = MARCA
    if olhos == 'apertado':       # > <
        for a, b, c in (((27, 25), (33, 28), (27, 31)), ((43, 25), (40, 28), (43, 31))): linha(a, b, CLARO); linha(b, c, CLARO)
        linha((35, 34), (38, 33), K)
    if boca == 'grito':
        x, y = (int(round(v)) for v in leva((37, 33)))
        spr[y - 2:y + 3, x - 1:x + 2] = K; spr[y - 1:y + 2, x - 2:x + 3] = K; spr[y - 1:y + 2, x - 1:x + 2] = BOCA


# ---------------------------------------------------------------- pecas
class Tela:
    def __init__(self):
        self.p = np.zeros((NA, NL), dtype=np.uint32)

    def pinta(self, m, cor, solda=None):
        """forma chapada com 1 px de contorno. solda = (x, y, raio): ali o contorno nao passa por cima do pelo."""
        v = sum(np.roll(m, d, e).astype(int) for d in (1, -1) for e in (0, 1))
        m = m & (v > 1)           # tira o biquinho de 1 px que o circulo deixa
        anel = dilata4(m) & ~m
        if solda:
            perto = m_capsula(solda[:2], solda[:2], solda[2])
            anel &= ~(perto & (self.p != 0) & (self.p != K))
        self.p[anel] = K
        self.p[m] = cor

    def ponto(self, x, y, cor):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < NL and 0 <= y < NA and self.p[y, x] not in (0, K): self.p[y, x] = cor


def desenha(pc, P):
    t = Tela()
    cx, cy, ang = P['tronco']
    C = (cx, cy)
    enc = {'pescoco': (0.0, -TA - 0.4), 'ombro_perto': (-0.5, -4.6), 'ombro_longe': (2.0, -4.6),
           'quadril_perto': (0.0, 4.4), 'quadril_longe': (1.5, 4.4), 'rabo': (-4.2, 6.0)}
    pt = {n: soma(C, rot(v, ang)) for n, v in enc.items()}

    def dedos(pos, ang_pe, cor):
        """dois risquinhos na ponta da pata; ang_pe = pra onde ela aponta."""
        a = math.radians(ang_pe); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
        for s in (-1, 1): t.ponto(pos[0] + d[0] * 2 + n[0] * s * 1.2, pos[1] + d[1] * 2 + n[1] * s * 1.2, cor)

    def braco(lado):
        om, (j, e) = pt['ombro_' + lado], P['braco_' + lado][:2]
        cor = PELO if lado == 'perto' else SOMBRA
        m = m_capsula(om, j, BRACO_R + 0.3) | m_capsula(j, e, BRACO_R) | m_capsula(e, e, MAO_R)
        t.pinta(m, cor, (om[0], om[1], 4.2) if lado == 'perto' else None)
        v = P['braco_' + lado][2] if len(P['braco_' + lado]) > 2 else math.degrees(math.atan2(e[1] - j[1], e[0] - j[0]))
        dedos(e, v, SOMBRA if lado == 'perto' else K)

    def perna(lado):
        qd, (j, e, pe) = pt['quadril_' + lado], P['perna_' + lado]
        cor = PELO if lado == 'perto' else SOMBRA
        a = math.radians(pe); d = (math.cos(a), math.sin(a))
        s = P.get('sola', 1)      # de que lado da canela fica a sola
        n = (-d[1] * s, d[0] * s)
        cpe = (e[0] + d[0] * 1.6 + n[0] * 0.4, e[1] + d[1] * 1.6 + n[1] * 0.4)
        m = m_capsula(qd, j, PERNA_R) | m_capsula(j, e, CANELA_R) | m_bloco(cpe, pe + 90, 4.2, 3.3, 3.0)
        t.pinta(m, cor, (qd[0], qd[1], 5.0) if lado == 'perto' else None)
        dedos((cpe[0] + d[0], cpe[1] + d[1]), pe, SOMBRA if lado == 'perto' else K)

    def tronco():
        m = m_bloco(C, ang, TA, TB, 2.5)
        t.pinta(m, PELO)
        # sombra de 1 px na barriga (o lado de baixo na tela)
        baixo = m & ~np.roll(m, -1, axis=0)
        t.p[baixo] = SOMBRA

    def marca():
        r = rot((pc.marca_off[0] + 2, pc.marca_off[1] + 2.5), ang)
        cola(t.p, pc.marca, int(round(cx + r[0] - 2)) - 1, int(round(cy + r[1] - 2.5)) + 1)

    def rabo():
        spr, piv = gira(pc.rabo, pc.P['rabo']['raiz'], P['rabo'], K)
        cola(t.p, spr, int(round(pt['rabo'][0] - piv[0])), int(round(pt['rabo'][1] - piv[1])))

    def cabeca():
        H = P['cabeca']
        spr, piv = cabeca_com(pc, H.get('olhos'), H.get('boca'), H.get('orelha')), pc.P['pescoco']
        if H.get('gira'):
            spr, piv = np.pad(spr, 24), (piv[0] + 24, piv[1] + 24)   # folga: girada, a cabeca passa do quadro
            spr, piv = gira(spr, piv, H['gira'], K)
        (px, py), (bx, by), g = pc.P['pescoco'], piv, H.get('gira', 0)
        riscos(spr, lambda q: soma((bx, by), rot((q[0] - px, q[1] - py), g)), H.get('olhos'), H.get('boca'), g > 45)
        spr, piv = inclina(spr, piv, H.get('ang', 0))
        alvo = soma(pt['pescoco'], H.get('d', (0, 0)))
        if 'em' in H: alvo = H['em']
        t.pinta(m_capsula(soma(C, rot((0, -TA + 3), ang)), alvo, 4.0), PELO, (cx, cy, 9))   # pescoco
        # pontinha de contorno solta (raiz do rabo)
        viz = lambda q: sum(np.roll(np.roll(q, a, 0), b, 1).astype(int) for a in (-1, 0, 1) for b in (-1, 0, 1))
        t.p[(t.p == K) & (viz((t.p != 0) & (t.p != K)) == 0)] = 0
        cola(t.p, spr, int(round(alvo[0] - piv[0])), int(round(alvo[1] - piv[1])))

    f = dict(braco_perto=lambda: braco('perto'), braco_longe=lambda: braco('longe'), perna_perto=lambda: perna('perto'),
             perna_longe=lambda: perna('longe'), tronco=tronco, marca=marca, rabo=rabo, cabeca=cabeca)
    for nome in P['ordem']: f[nome]()
    ys, xs = np.where(t.p != 0)
    o = np.roll(t.p, CHAO - int(ys.max()), axis=0)
    return np.roll(o, P.get('dx', 0), axis=1)


# ---------------------------------------------------------------- engatinhar
def pata(fase):
    """(quanto a pata esta pra frente, quanto esta levantada) numa fase 0..1 do ciclo."""
    fase %= 1
    if fase < APOIO: return PASSO_A - 2 * PASSO_A * fase / APOIO, 0
    k = (fase - APOIO) / (1 - APOIO)
    return -PASSO_A + 2 * PASSO_A * k, 2.2 * math.sin(math.pi * k)


def pose_duto(i):
    f = i / 6
    jp, sp = pata(f); jl, sl = pata(f + 0.5)            # joelhos
    mp, lp = pata(f + 0.5); ml, ll = pata(f)            # maos: cruzadas com os joelhos
    sobe = [0, 0, 1, 0, 0, 1][i]
    T = (27, 48.5 - sobe * 0.6, 84)
    def bra(x, m, l): return ((x + m * 0.8, 57.4 - l * 0.4), (x + 9 + m, 57.4 - l))
    def per(x, j, s): return ((x + j, 57.4 - s), (x - 8 + j * 0.9, 57.8 - s * 0.5), 180 + s * 5)
    return dict(tronco=T, cabeca=dict(em=(54, 59 - sobe)), braco_perto=bra(41, mp, lp), braco_longe=bra(47, ml, ll),
                perna_perto=per(23, jp, sp), perna_longe=per(26, jl, sl), sola=-1,
                rabo=[38, 34, 30, 34, 40, 42][i],
                ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto'])


# ---------------------------------------------------------------- tombo
TOMBO = [
    # 0 escorregando: o corpo desce em diagonal, de cabeca, bracos indo pra frente, pernas ainda la atras
    dict(tronco=(26, 24, 126), cabeca=dict(em=(36, 32), gira=34, olhos='susto'),
         braco_perto=((39, 42), (45, 49)), braco_longe=((46, 40), (56, 49)),
         perna_perto=((17, 17), (10, 15), 190), perna_longe=((20, 12), (14, 8), 200), sola=-1, dx=6,
         rabo=20, ordem=['perna_longe', 'rabo', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 1 no ar: quase deitado, uma perna pra cima e outra pra baixo, bracos abertos
    dict(tronco=(26, 36, 102), cabeca=dict(em=(37, 40), gira=16, olhos='susto', boca='grito'),
         braco_perto=((33, 46), (27, 51)), braco_longe=((44, 48), (52, 53)),
         perna_perto=((15, 42), (11, 48), 125), perna_longe=((16, 30), (10, 25), 225), sola=-1, dx=6,
         rabo=30, ordem=['perna_longe', 'rabo', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 2 a cara bate: a cabeca enfia no chao, a bunda e as pernas ainda estao no alto
    dict(tronco=(27, 33, 140), cabeca=dict(em=(33, 41), gira=60, olhos='apertado'),
         braco_perto=((27, 46), (22, 53)), braco_longe=((40, 44), (42, 54)),
         perna_perto=((19, 22), (13, 17), 205), perna_longe=((23, 17), (20, 10), 240), sola=-1, dx=4,
         rabo=60, ordem=['perna_longe', 'rabo', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 3 estatelado
    dict(tronco=(26, 54.5, 92), cabeca=dict(em=(36, 48), gira=52, olhos='apertado'),
         braco_perto=((33, 58), (27, 58)), braco_longe=((60, 58), (70, 58)),
         perna_perto=((14, 57), (9, 57.5), 180), perna_longe=((15, 53), (8, 53), 180), sola=-1,
         rabo=60, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 4 empurrando o chao
    dict(tronco=(30, 48, 58), cabeca=dict(d=(3, 1), ang=8, olhos='tonto'),
         braco_perto=((37, 51), (38, 58), 20), braco_longe=((43, 51), (46, 58), 20),
         perna_perto=((23, 57), (14, 57.5), 180), perna_longe=((26, 57), (17, 57), 180), sola=-1,
         rabo=30, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']),
    # 5 num joelho so, a mao no joelho da frente
    dict(tronco=(37, 46, 6), cabeca=dict(d=(1, -1)),
         braco_perto=((35, 47), (39, 51), 30), braco_longe=((44, 48), (49, 49)),
         perna_perto=((46, 50), (46, 56.5), 0), perna_longe=((36, 57), (27, 57.5), 180),
         rabo=-10, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'cabeca', 'marca', 'perna_perto', 'braco_perto']),
]


# ---------------------------------------------------------------- agachar
ORDEM_AG = ['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'braco_perto']
AGACHA = [
    # 0 comecando a dobrar: joelhos moles, o tronco ja vai pra frente
    dict(tronco=(38, 44, 14), cabeca=dict(d=(1, 1)), braco_perto=((36, 46), (39, 51), 60), braco_longe=((46, 45), (49, 50), 60),
         perna_perto=((38, 52), (35, 57), 0), perna_longe=((45, 52), (43, 57), 0), rabo=-5,
         ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'cabeca', 'marca', 'braco_perto']),
    # 1 no meio
    dict(tronco=(35, 47, 32), cabeca=dict(d=(1, 2)), braco_perto=((37, 50), (42, 54), 40), braco_longe=((47, 49), (52, 53), 40),
         perna_perto=((38, 52), (32, 57), 0), perna_longe=((45, 52), (41, 57), 0), rabo=10, ordem=ORDEM_AG),
    # 2 agachado nos pes, as patas da frente no chao
    dict(tronco=(30, 50, 58), cabeca=dict(em=(42, 54)), braco_perto=((40, 54), (45, 58), 20), braco_longe=((50, 54), (54, 58), 20),
         perna_perto=((33, 53), (26, 57), 0), perna_longe=((39, 53), (33, 57), 0), rabo=25, ordem=ORDEM_AG),
    # 3 espiando pra baixo pela grade
    dict(tronco=(29, 49.5, 64), cabeca=dict(em=(42, 52), gira=14, olhos='baixo'), braco_perto=((39, 54), (43, 58), 20),
         braco_longe=((52, 55), (58, 58), 10), perna_perto=((32, 53), (25, 57), 0), perna_longe=((38, 53), (32, 57), 0), rabo=30, ordem=ORDEM_AG),
    # 4 chega mais perto: bunda sobe um pouco, orelha levanta, olho abre
    dict(tronco=(29, 48, 72), cabeca=dict(em=(44, 51), gira=20, olhos='susto_baixo', orelha=4), braco_perto=((40, 54), (44, 58), 20),
         braco_longe=((54, 55), (61, 58), 10), perna_perto=((32, 53), (25, 57), 0), perna_longe=((38, 53), (32, 57), 0), rabo=55, ordem=ORDEM_AG),
    # 5 susto: o chao cede, as patas soltam e o corpo joga pra tras
    dict(tronco=(29, 50, 52), cabeca=dict(em=(40, 54), gira=-6, olhos='susto', boca='grito', orelha=1), braco_perto=((38, 57), (44, 58), 10),
         braco_longe=((56, 55), (65, 52), 330), perna_perto=((33, 54), (25, 57), 0), perna_longe=((39, 54), (34, 57), 0), rabo=60, ordem=ORDEM_AG),
]


def folha(quadros):
    s = Image.new('RGBA', (NL * len(quadros), NA))
    for i, q in enumerate(quadros): s.paste(dq.para_img(q), (i * NL, 0))
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR)
    ap.add_argument('--contato')
    a = ap.parse_args()
    pc = dq.Pecas('lm', SPR)
    saida = {'lm_duto': folha([desenha(pc, pose_duto(i)) for i in range(6)]), 'lm_tombo': folha([desenha(pc, p) for p in TOMBO]),
             'lm_agacha': folha([desenha(pc, p) for p in AGACHA])}
    for nome, im in saida.items():
        im.save(os.path.join(a.out, nome + '.png'), optimize=True)
        print(nome, [im.crop((i * NL, 0, i * NL + NL, NA)).getbbox() for i in range(6)])
    if a.contato:
        z = 4
        par = Image.open(os.path.join(SPR, 'lm_parado.png')).convert('RGBA').crop((0, 0, 52, 64))
        c = Image.new('RGBA', (NL * 7 * z, NA * 3 * z), (120, 130, 140, 255))
        for r, im in enumerate(saida.values()):
            linha = Image.new('RGBA', (NL * 7, NA)); linha.paste(par, (14, 0)); linha.paste(im, (NL, 0))
            g = linha.resize((NL * 7 * z, NA * z), Image.NEAREST); c.paste(g, (0, r * NA * z), g)
        c.save(a.contato)


if __name__ == '__main__': main()
