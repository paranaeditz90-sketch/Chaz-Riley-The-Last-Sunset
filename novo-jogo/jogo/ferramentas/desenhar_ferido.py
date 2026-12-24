#!/usr/bin/env python3
"""Desenha a linguagem de corpo de quem NAO ESTA BEM (Chaz, Rilley, Frankie e LM) e os itens de cura.

Uso:  python3 ferramentas/desenhar_ferido.py [--out PASTA] [--contato PASTA]     (depois rode construir.py)

Folhas de quadros 52x64 olhando pra direita, pe na linha 61 (igual a <id>_parado.png e <id>_andar.png):
  <id>_manca.png     8 quadros, andar mancando (loop). A perna de perto esta ferida: arrasta a ponta do pe nos quadros 1 a 5 e
                     so aguenta o peso nos quadros 6, 7 e 0, quando o corpo afunda e o olho aperta. O pe bom (longe) anda
                     PASSO = 2 px por quadro pra tras: nessa velocidade ele nao patina.
  <id>_dor.png       4 quadros, parado com dor (loop): encolhido, braco apertando a barriga, um olho fechado, ombro sobe e desce.
  <id>_cansado.png   4 quadros, exausto (loop): maos nos joelhos, boca aberta com a lingua, gota de suor escorrendo.
  <id>_curativo.png  4 quadros: de joelho, olhando pro braco. 0 a 2 dao a volta com a faixa (loop), 3 puxa e aperta.
  itens_cura.png     3 quadros de 24x24 (linha 21 = pixel mais baixo): 0 faixa, 1 alcool, 2 lata de comida.

Mesmo metodo de desenhar_quedas.py: a CABECA e a marca do peito saem dos pixels ORIGINAIS do parado (quadro 0), a cabeca so
desce e inclina por colunas inteiras; olhos e boca sao mapas de pixel (la embaixo) carimbados depois da inclinacao. Tronco,
bracos, pernas e rabo sao desenhados em cada pose, com as cores do proprio sprite e 1 px de contorno.
"""
import argparse
import math
import os

import numpy as np
from PIL import Image

import desenhar_quedas as dq
import desenhar_lm_duto as lm          # so pra registrar o LM em dq.PERS (recortes e cores dele)
from desenhar_quedas import emp, cola, dilata4, inclina

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
L, A, CHAO = 52, 64, 61
PASSO = 2
IDS = ('chaz', 'rilley', 'frankie', 'lm')
YS, XS = np.mgrid[0:A, 0:L]

FAIXA, FAIXA_S, VERM = emp((252, 252, 255, 255)), emp((170, 184, 206, 255)), emp((222, 38, 48, 255))
SUOR, SUOR_B = emp((110, 190, 255, 255)), emp((222, 244, 255, 255))
ROSA = emp((226, 98, 146, 255))     # a lingua das bocas de <id>_rostos.png

# apaga = caixas (x0, y0, x1, y1) do rosto que viram pele antes de carimbar; olho / longe / boca = centro dos mapas
ROSTO = {
    'chaz': dict(apaga=[(23, 23, 34, 30), (36, 17, 43, 30), (34, 32, 38, 32)], olho=(29, 26), longe=(41, 26), boca=(33.5, 31),
                 iris=(131, 80, 232, 255), branco=(242, 226, 232, 255), suor=(26, 12)),
    'rilley': dict(apaga=[(21, 24, 33, 29), (37, 24, 42, 28), (34, 31, 36, 31)], olho=(28, 26), longe=(40, 26), boca=(32.5, 31),
                   iris=(131, 80, 232, 255), branco=(242, 228, 214, 255), suor=(23, 14)),
    'frankie': dict(apaga=[(21, 23, 30, 28), (36, 23, 42, 28)], boca_apaga=(31, 31, 39, 32), olho=(26, 25), longe=(39, 25),
                    boca=(34, 31), iris=(58, 17, 24, 255), branco=(248, 226, 207, 255), suor=(24, 11)),
    'lm': dict(apaga=[(24, 24, 36, 31), (39, 24, 45, 31), (37, 34, 41, 34)], olho=(30, 27), longe=(42, 27), boca=(35.5, 33),
               iris=(189, 153, 202, 255), branco=(245, 227, 233, 255), suor=(27, 13)),
}
# O contorno, W branco do olho, I iris, T lingua, D dente, . nada. No LM o traco do olho fechado (X) vai claro: preto some no pelo.
OLHOS = {
    'fechado': (['XX.......', 'XXXX.....', '..XXXXX..', '.....XXXX', '..XXXXX..', 'XXXX.....', 'XX.......'],
                ['...XX', '.XXXX', 'XXX..', 'XX...', 'XXX..', '.XXXX', '...XX']),
    'dor': (['.......OOO.', '....OOOOOOO', '.OOOOWWIIIO', 'OOWWWWWIIIO', '.OWWWWWIIIO', '..OOOOOOOO.'],
            ['OOO...', 'OOOOO.', 'OWIIOO', 'OWIIWO', '.OOOO.']),
    'baixo': (['.....OOOOO.', '..OOOOOOOOO', 'OOOOWWWWWWO', '.OWWWWWIIIO', '..OWWWWIIIO', '...OOOOOOO.'],
              ['OOO...', 'OOOOO.', 'OWWWOO', 'OWIIO.', '.OOO..']),
    'cansado': (['......OOOO.', '..OOOOOOOOO', 'OOOOOOOIIIO', '.OWWWWWIIIO', '..OOOOOOOO.'],
                ['OOO...', 'OOOOO.', 'OIIOOO', 'OWIIO.', '.OOO..']),
    'mole': (['......XXXXX', '..XXXXXXX..', 'XXXXX......'], ['XXX...', '.XXXXX', '....XX']),
}
OLHOS['pisca'] = (OLHOS['fechado'][0], OLHOS['dor'][1])       # o de perto aperta, o de longe fica aberto
BOCAS = {
    'dente': ['.OOOOOOO.', 'ODDODDODO', 'OOOOOOOOO', 'ODDODDODO', '.OOOOOOO.'],
    'torta': ['..OOOO..', '.OO..OO.', 'OO....OO'],
    'arfa': ['.OOOOOO.', 'OOOOOOOO', 'OOTTTTOO', 'OTTTTTTO', '.OTTTTO.', '..OOOO..'],
    'arfa2': ['.OOOOOO.', 'OOTTTTOO', '.OTTTTO.', '..OOOO..'],
}
GOTA = ['..O..', '.OSO.', '.OSO.', 'OWSSO', 'OWSSO', '.OOO.']
PINGO = ['.O.', 'OSO', 'OSO', '.O.']


def cone(p, q, r0, r1=None):
    """capsula com raio diferente em cada ponta."""
    r1 = r0 if r1 is None else r1
    vx, vy = q[0] - p[0], q[1] - p[1]
    t = np.clip(((XS - p[0]) * vx + (YS - p[1]) * vy) / (vx * vx + vy * vy or 1), 0, 1)
    return np.hypot(p[0] + t * vx - XS, p[1] + t * vy - YS) <= r0 + (r1 - r0) * t


def linha(pts):
    m = np.zeros((A, L), bool)
    for a, b in zip(pts, pts[1:]):
        m |= cone(a[:2], b[:2], a[2], b[2])
    return m


def vizinhos(m):
    p = np.pad(m, 1)
    o = np.zeros_like(p)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            if a or b: o |= np.roll(np.roll(p, a, 0), b, 1)
    return o[1:-1, 1:-1]


class Bicho:
    def __init__(self, nome):
        self.nome, self.R, P = nome, ROSTO[nome], dq.PERS[nome]
        pc = dq.Pecas(nome, SPR)
        self.pc, self.k = pc, emp(P['contorno'])
        self.base, self.esc, self.pele = emp(P['corpo']), emp(P['corpo_escuro']), emp(P['pele'])
        self.rabo_cor = self.pele
        self.traco = lm.CLARO if nome == 'lm' else self.k
        c = pc.cabeca.copy()
        for x0, y0, x1, y1 in self.R['apaga']:
            c[y0:y1 + 1, x0:x1 + 1] = self.pele
        if 'boca_apaga' in self.R:
            x0, y0, x1, y1 = self.R['boca_apaga']; c[y0:y1 + 1, x0:x1 + 1] = self.base
        if nome == 'rilley':          # orelhas murchas: perdem 3 linhas de altura e as pontas abrem pros lados
            topo = np.delete(c[:13], [5, 7, 9], 0)
            n = np.zeros_like(c[:13])
            for i, ln in enumerate(topo):
                d = int(round((9 - i) * 0.45))
                n[i + 3, :28 - d] = ln[d:28]
                n[i + 3, 28 + d:] = ln[28:L - d]
            c[:13] = n
            c = dq.limpa(c, self.k)
            so = (c == self.k) & ~vizinhos((c != 0) & (c != self.k))   # contorno que nao contorna nada
            so[14:] = False
            c[so] = 0
        self.cab = c

    def carimba(self, t, mapa, cx, cy):
        cores = {'O': self.k, 'X': self.traco, 'W': emp(self.R['branco']), 'I': emp(self.R['iris']), 'T': ROSA, 'D': FAIXA}
        x0, y0 = int(round(cx - len(mapa[0]) / 2)), int(round(cy - len(mapa) / 2))
        for j, ln in enumerate(mapa):
            for i, ch in enumerate(ln):
                if ch != '.' and 0 <= y0 + j < A and 0 <= x0 + i < L:
                    t[y0 + j, x0 + i] = cores[ch]

    def gota(self, t, mapa, x, y):
        for j, ln in enumerate(mapa):
            for i, ch in enumerate(ln):
                if ch != '.' and 0 <= y + j <= CHAO and 0 <= x + i < L:
                    t[y + j, x + i] = {'O': self.k, 'S': SUOR, 'W': SUOR_B}[ch]

    def pinta(self, t, m, cor, solda=None):
        """forma chapada com 1 px de contorno; em volta de solda = (x, y, raio) o contorno nao risca o proprio corpo."""
        v = sum(np.roll(m, d, e).astype(int) for d in (1, -1) for e in (0, 1))
        m = m & (v > 1)
        anel = dilata4(m) & ~m
        if solda:
            anel &= ~(cone(solda[:2], solda[:2], solda[2]) & (t == self.base))
        t[anel] = self.k
        t[m] = cor

    # ------------------------------------------------------------ pecas
    def rabo(self, t, r, dy, ab=1.0):
        """caido: sai da base das costas e arrasta quase no chao. dy = balanco da ponta, ab = quanto abre pra tras."""
        x, y = r
        if self.nome in ('chaz', 'lm'):
            m = linha([(x, y, 1.6), (x - 4 * ab, y + 3, 2.6), (x - 8 * ab, min(57.4, y + 6 + dy * .5), 2.6), (x - 12 * ab, min(58.5, y + 9 + dy), .7)])
            self.pinta(t, m, self.rabo_cor)
        elif self.nome == 'rilley':
            y2 = min(58, y + 9)
            m = linha([(x, y, 1.7), (x - 3 * ab, y + 5, 1.7), (x - 7 * ab, y2, 1.7), (x - 11 * ab, y2 + .4, 1.7), (x - 13 * ab, y2 - 3 + dy * .6, 1.6)])
            self.pinta(t, m, self.rabo_cor)
            t[m & ~np.roll(m, -1, 0)] = self.esc
        else:                       # o tufo da Frankie: os pixels originais, cada coluna mais baixa quanto mais longe do corpo
            spr = self.pc.rabo
            dy = min(dy, CHAO - (52 + int(y) - 45 + 4))
            for c in range(17):
                d = int(round((16 - c) * .3)) + dy
                for l in range(A):
                    v, xx, yy = spr[l, c], c + int(x) - 14, l + int(y) - 45 + d
                    if v and 0 <= xx < L and yy <= CHAO:
                        t[yy, xx] = v

    def perna(self, t, h, pe, lado, tronco=None):
        """pe = (x do tornozelo, altura, angulo do pe, joelho pra frente). A de perto e uma silhueta so com o tronco."""
        x, alt, ang, dobra = pe
        cor = self.base if lado == 'perto' else self.esc
        tor = (x, 54.5 - alt)
        q = (h[0] + (1.5 if lado == 'perto' else -1.5), h[1] + 1)
        j = ((q[0] + tor[0]) / 2 + dobra, (q[1] + tor[1]) / 2)
        g = self.nome == 'lm'
        r = 3.4 if g else 4.0
        if lado != 'perto': r -= .4
        m = cone(q, j, r + .4, r) | cone(j, tor, r, r - .4)
        a = math.radians(ang)
        a2, b2 = (4.4, 3.2) if g else (5.3, 3.45)
        c = (x + 1.0, 57.2 - alt) if not g else (x + .8, 57.4 - alt)
        # o pe gira em volta da ponta: com a ponta no chao, o calcanhar sobe
        if ang:
            px = c[0] + a2 - 1
            c = (px - (a2 - 1) * math.cos(a), c[1] - (a2 - 1) * math.sin(a) + .6)
        bota = dq.m_bloco(c, 90 + ang, a2, b2, 3.6)[:, :L]
        if not alt: bota = np.roll(bota, CHAO - 1 - int(np.where(bota.any(1))[0].max()), 0)   # sempre encostado no chao
        if tronco is not None: m = m | tronco
        if g:
            self.pinta(t, m | bota, cor)
            for s in (0, 2.6):
                px, py = int(round(c[0] + a2 * .1 + s)), int(round(c[1] + b2 - .6))
                if t[py, px] == cor: t[py, px] = t[py - 1, px] = self.esc if lado == 'perto' else self.k
        else:
            self.pinta(t, m, cor)
            self.pinta(t, bota, cor)

    def braco(self, t, o, c, m_, lado, solda=3.4, fino=0):
        cor = self.base if lado == 'perto' else self.esc
        g = max(fino, .3 if self.nome == 'lm' else 0)
        m = cone(o, c, 2.9 - g, 2.6 - g) | cone(c, m_, 2.5 - g, 2.4 - g) | cone(m_, m_, 3.1 - fino)
        self.pinta(t, m, cor, (o[0], o[1], solda) if lado == 'perto' else None)
        if lado == 'perto':           # dois risquinhos: os dedos fechados em volta do que ela segura
            d = np.array([m_[0] - c[0], m_[1] - c[1]]); d = d / (np.hypot(*d) or 1)
            for q in (-1.3, 1.3):
                a, b = int(round(m_[0] + d[0] * 2.2 - d[1] * q)), int(round(m_[1] + d[1] * 2.2 + d[0] * q))
                if t[b, a] == cor: t[b, a] = self.k

    def pata(self, t, p, lado):
        self.pinta(t, cone(p, p, 3.1), self.base if lado == 'perto' else self.esc)

    def cabeca(self, t, cb):
        dx, dy, ang = cb['d'][0], cb['d'][1], cb.get('ang', 0)
        px, py = self.pc.P['pescoco']
        tg = math.tan(math.radians(ang))
        spr, piv = inclina(self.cab, (px, py), ang)
        xs = np.where(spr.any(0))[0]
        dx = max(-xs[0], min(dx, L - 1 - xs[-1]))
        cola(t, spr, dx, dy - (piv[1] - py))
        onde = lambda c, ex=0, ey=0: (c[0] + dx + ex + .5, c[1] + dy + int(round((c[0] - px) * tg)) + ey + .5)
        o1, o2 = OLHOS[cb['olhos']]
        self.carimba(t, o1, *onde(self.R['olho']))
        self.carimba(t, o2, *onde(self.R['longe']))
        self.carimba(t, BOCAS[cb['boca']], *onde(self.R['boca']))
        if 'suor' in cb:
            x, y = onde(self.R['suor'], 0, cb['suor'])
            self.gota(t, GOTA, int(x) - 2, int(y))

    def quadro(self, P):
        t = np.zeros((A, L), dtype=np.uint32)
        d = P['cabeca']['d']
        px = self.pc.P['pescoco'][0]
        s = px - 26                   # o LM e 2 px mais pra direita
        mv = lambda p: (p[0] + s,) + tuple(p[1:])
        n, h = mv(P['n']), mv(P['h'])
        g = .5 if self.nome == 'lm' else 0
        costas = ((n[0] + h[0]) / 2 - P.get('corcunda', 1), (n[1] + h[1]) / 2)
        tronco = cone(n, costas, 5.2 - g, 6.3 - g) | cone(costas, h, 6.3 - g, 6.0 - g)
        ob, ol = (n[0] - 3.5, n[1] + 3.5), (n[0] + 4, n[1] + 3.5)
        if 'ob' in P: ob = mv(P['ob'])
        bp = [mv(q) for q in P['bp']]
        bl = [mv(q) for q in P['bl']] if P.get('bl') else None
        marca = None
        for parte in P.get('ordem', ['rabo', 'pl', 'bl', 'corpo', 'marca', 'bp', 'cabeca']):
            if parte == 'rabo': self.rabo(t, (h[0] - 5, h[1] + 1), P.get('rabo', 0), P.get('abre', 1))
            elif parte == 'pl': self.perna(t, h, mv(P['pl']), 'longe')
            elif parte == 'joelho':   # perna de longe ajoelhada: joelho no chao, canela e pe pra tras
                x = h[0]
                self.pinta(t, cone((x - 1, h[1] + 2), (x + 1, 57), 3.8, 3.4) | cone((x + 1, 57), (x - 7, 57.4), 3.4, 3.1), self.esc)
                self.pinta(t, dq.m_bloco((x - 9, 56.6), 0, 4, 3.2, 3.2)[:, :L], self.esc)
            elif parte == 'corpo': self.perna(t, h, mv(P['pp']), 'perto', tronco)
            elif parte == 'coxa':     # joelho da frente levantado: coxa quase deitada, canela em pe
                self.pinta(t, tronco, self.base)
                pe = mv(P['pp'])
                m = cone((h[0] + 1, h[1] + 1), (pe[0], h[1] + .5), 4.2, 3.9) | cone((pe[0], h[1] + .5), (pe[0], 55), 3.9, 3.5)
                self.pinta(t, m, self.base, (h[0], h[1], 5.5))
                a2 = 4.6 if self.nome == 'lm' else 5.3
                self.pinta(t, dq.m_bloco((pe[0] + 1.2, 57.2), 90, a2, 3.45, 3.6)[:, :L], self.base,
                           (pe[0], 54, 3.5) if self.nome == 'lm' else None)
            elif parte == 'bl' and bl: self.braco(t, ol, *bl, 'longe')
            elif parte == 'ml' and bl: self.pata(t, bl[1], 'longe')
            elif parte == 'bp':
                self.braco(t, ob, *bp, 'perto', P.get('solda', 3.4), P.get('fino', 0))
                pt = (t == self.k) & ~vizinhos(t == self.k) & ~vizinhos(t == 0)      # pontinho de contorno solto no pelo
                pt[:, :int(ob[0]) - 6] = pt[:, int(ob[0]) + 7:] = pt[int(ob[1]) + 5:] = False
                t[pt] = self.base
            elif parte == 'cabeca': self.cabeca(t, P['cabeca'])
            elif parte == 'faixa': P['faixa'](self, t, bp, bl)
            elif parte == 'marca':
                mh, mw = self.pc.marca.shape
                x0, y0 = int(round(n[0] + self.pc.marca_off[0] - .5 + P.get('md', (0, 0))[0])), int(round(n[1] + 1 + P.get('md', (0, 0))[1]))
                marca = (x0, y0)
                cola(t, self.pc.marca, x0, y0)
        if 'pingo' in P: self.gota(t, PINGO, P['pingo'][0] + s, P['pingo'][1])
        if marca and not P.get('_sem'):   # a marca aparece inteira ou nao aparece
            x0, y0 = marca; mk = self.pc.marca
            rec = t[y0:y0 + mk.shape[0], x0:x0 + mk.shape[1]]
            if ((mk != 0) & (rec != mk)).any():
                od = [q for q in P.get('ordem', ['rabo', 'pl', 'bl', 'corpo', 'marca', 'bp', 'cabeca']) if q != 'marca']
                return self.quadro(dict(P, ordem=od, _sem=1))
        assert np.where(t.any(1))[0].max() == CHAO, (self.nome, np.where(t.any(1))[0].max())
        return t


# ---------------------------------------------------------------- poses
def manca():
    # t: pe bom (longe) x, altura | pe ferido x, altura, angulo (ponta no chao, calcanhar no ar) | quadril y | cabeca dx, dy, ang
    T = [((31, 0), (24, 0, 0), 47.5, (0, 4, 4), 'fechado', 'dente'),
         ((29, 0), (19, 0, 22), 46.5, (0, 3, 3), 'dor', 'dente'),
         ((27, 0), (15, 0, 38), 46, (0, 2, 2), 'dor', 'torta'),
         ((25, 0), (15, 0, 38), 45.5, (0, 1, 2), 'dor', 'torta'),
         ((23, 0), (19, 0, 28), 46, (0, 2, 2), 'dor', 'torta'),
         ((21, 0), (25, 0, 10), 46.5, (0, 3, 3), 'pisca', 'dente'),
         ((24, 3), (28, 0, 0), 48, (1, 5, 5), 'fechado', 'dente'),
         ((29, 2), (26, 0, 0), 48.5, (1, 5, 5), 'fechado', 'dente')]
    out = []
    for i, (l, p, hy, (dx, dy, ang), ol, bo) in enumerate(T):
        n = (26 + dx, 37 + dy)
        h = (20.5, hy)
        mao = (h[0] + 2 + (p[0] - 20) * .2, hy + 3)
        out.append(dict(n=n, h=h, pl=(l[0], l[1], 0, 1), pp=(p[0], p[1], p[2], 1), ob=(20.5, 40.5 + dy), fino=.5, bp=[(15.5, hy - .5), mao],
                        bl=[(33.5, hy - 2.5), (36 - (i in (1, 2, 3)) * 2, hy + 2.5)], cabeca=dict(d=(dx, dy), ang=ang, olhos=ol, boca=bo),
                        rabo=[1, 1, 0, 0, 0, 1, 1, 1][i]))
    return out


def dor():
    out = []
    for i, r in enumerate([0, 1, 2, 1]):
        dy = 4 + r
        out.append(dict(n=(27, 37 + dy), h=(20, 50), corcunda=1.5 + (2 - r) * .5, pl=(17, 0, 0, 1), pp=(25, 0, 0, 1.5),
                        ob=(21 - (2 - r) * .4, 42 + r), bp=[(14.5 - (2 - r) * .5, 48 + r * .5), (28.5, 49.5)],
                        bl=[(34, 47 + r * .5), (34.5, 52)],
                        ordem=['rabo', 'pl', 'corpo', 'marca', 'bl', 'bp', 'cabeca'],
                        cabeca=dict(d=(0, dy), ang=4, olhos='pisca', boca='dente' if i != 2 else 'torta'), rabo=1 + (r > 1)))
    return out


def cansado():
    out = []
    for i, r in enumerate([0, 1, 2, 1]):
        dy = 8 + r
        P = dict(n=(29, 37 + dy), h=(15, 47.5 + r * .3), corcunda=0, pl=(18, 0, 0, 3), pp=(26, 0, 0, 3),
                 ob=(24.5, 45 + r), solda=4.4, bp=[(23.5, 49 + r * .3), (27, 53)], bl=[(35, 49 + r * .5), (35, 52.5)],
                 ordem=['rabo', 'pl', 'bl', 'corpo', 'bp', 'cabeca'],
                 cabeca=dict(d=(3, dy), ang=4, olhos='mole' if i == 2 else 'cansado', boca='arfa' if i != 2 else 'arfa2',
                             suor=[-2, 0, 3, 6][i]), rabo=1, abre=.75)
        out.append(P)
    return out


def curativo():
    # onde a pata de longe esta na volta: atras/em cima, na frente, embaixo; e puxando
    volta = [(38, 44), (45, 49), (39, 56), (46, 46)]
    out = []
    for i in range(4):
        aperta = i == 3
        dy = 5 + (i == 2)
        m = volta[i]

        def faixa(b, t, bp, bl, i=i, aperta=aperta):
            (cx, cy), (mx, my) = bp
            vx, vy = mx - cx, my - cy
            c = math.hypot(vx, vy); ux, uy = vx / c, vy / c
            a = (cx + ux * 5, cy + uy * 5); z = (mx - ux * 6, my - uy * 6)
            mk = cone(a, z, 3.4)
            b.pinta(t, mk, FAIXA)
            for y, x in zip(*np.where(mk)):       # dobras da faixa
                if int(round((x - a[0]) * 1 + (y - a[1]) * .5)) % 3 == 0: t[y, x] = FAIXA_S
            mxx, myy = (a[0] + z[0]) / 2, (a[1] + z[1]) / 2
            for d in ((0, 0), (1, 0), (0, 1), (1, 1)): t[int(myy) + d[1], int(mxx) + d[0]] = VERM
            # a tira esticada ate a outra pata, que segura o rolo
            q = bl[1]
            tira = cone((mxx + 2, myy + (i == 2) * 2 - (i == 0) * 2), q, 1.4)
            b.pinta(t, tira & ~mk, FAIXA)
            b.pata(t, q, 'longe')
            if not aperta: b.pinta(t, cone((q[0] + 1, q[1] - 2), (q[0] + 1, q[1] - 2), 2.1), FAIXA); t[int(q[1]) - 2, int(q[0]) + 1] = FAIXA_S

        out.append(dict(n=(25, 37 + dy), h=(19, 50), corcunda=1.5, pp=(31, 0, 0, 0), ob=(20.5, 42 + dy - 5),
                        bp=[(20, 49), (35, 50 - aperta)], bl=[((m[0] + 30) / 2 + 2, m[1] + 1), m], faixa=faixa,
                        ordem=['rabo', 'joelho', 'bl', 'coxa', 'marca', 'bp', 'cabeca', 'faixa'],
                        cabeca=dict(d=(-1, dy), ang=[4, 4, 5, 2][i], olhos='pisca' if aperta else 'baixo',
                                    boca='dente' if aperta else 'torta'), rabo=0))
    return out


POSES = {'manca': manca, 'dor': dor, 'cansado': cansado, 'curativo': curativo}

# ---------------------------------------------------------------- itens (24x24)
COR = {'K': (24, 18, 26), 'W': (250, 250, 252), 'w': (206, 214, 228), 'g': (150, 162, 186), 'R': (222, 38, 48), 'r': (150, 20, 34),
       'B': (140, 78, 34), 'b': (96, 48, 22), 'H': (206, 136, 72), 'T': (236, 226, 196), 't': (196, 180, 146), 'S': (198, 206, 214),
       's': (134, 144, 158), 'Y': (240, 186, 60)}
ITENS = [
    ['....KKKKKKKK........',
     '..KKWWWWWWWWKK......',
     '.KWWWWWWWWWWWWK.....',
     'KWWWKKKKKKWWWWwK....',
     'KWWKwwwwwwKWWWwK....',
     'KWWWKKKKKKWWWWwK....',
     'KwWWWWWWWWWWWwgK....',
     'KgwwwwwwwwwwwwgK....',
     'KWggggggggggggWK....',
     'KWWWWWRRRWWWWWwK....',
     'KWWWWWRRRWWWWWwK....',
     'KWWWRRRRRRRWWWwKKKK.',
     'KWWWRRRRRRRWWWwKWWWK',
     'KWWWRRRRRRRWWWwKWWWK',
     'KwWWWWRRRWWWWwgWWWwK',
     '.KwwWWRRRWWwwgWWWwK.',
     '..KKggggggggKKwwKK..',
     '....KKKKKKKK..KK....'],
    ['....KKKK....',
     '...KWWWwK...',
     '...KWwwgK...',
     '...KwgggK...',
     '....KBBK....',
     '....KHbK....',
     '..KKHBBbKK..',
     '.KHHBBBBbbK.',
     'KHBBBBBBBbbK',
     'KHBBBBBBBbbK',
     'KTTTTTTTTttK',
     'KTTTTRTTTttK',
     'KTTTRRRTTttK',
     'KTTTTRTTTttK',
     'KTTTTTTTTttK',
     'KHBBBBBBBbbK',
     'KHBBBBBBBbbK',
     'KBBBBBBBbbbK',
     '.KKKKKKKKKK.'],
    ['...KKKKKKKKKK...',
     '.KKSWWSSSSSSsKK.',
     'KSWSSssssssSSSsK',
     'KsSSSSSSSSSSSssK',
     'KWssssssssssssSK',
     'KSSSSSSSSSSSSssK',
     'KRRRRRRRRRRRRrrK',
     'KRRRRYYYYRRRRrrK',
     'KRRRYYWYYYRRRrrK',
     'KRRRYWYYYYRRRrrK',
     'KRRRYYYYYYRRRrrK',
     'KRRRRYYYYRRRRrrK',
     'KRRRRRRRRRRRRrrK',
     'KTTTTTTTTTTTTttK',
     'KSWSSSSSSSSSSssK',
     '.KKssssssssssKK.',
     '...KKKKKKKKKK...'],
]


def itens():
    im = Image.new('RGBA', (72, 24))
    for i, m in enumerate(ITENS):
        x0, y0 = i * 24 + (24 - max(map(len, m))) // 2, 22 - len(m)
        for j, ln in enumerate(m):
            for x, ch in enumerate(ln):
                if ch != '.': im.putpixel((x0 + x, y0 + j), COR[ch] + (255,))
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR)
    ap.add_argument('--contato', help='pasta das folhas de contato')
    a = ap.parse_args()
    it = itens(); it.save(os.path.join(a.out, 'itens_cura.png'), optimize=True)
    for nome in IDS:
        b, linhas = Bicho(nome), []
        parado = dq.para_img(b.pc.orig)
        for pose, f in POSES.items():
            qs = [dq.para_img(b.quadro(P)) for P in f()]
            s = Image.new('RGBA', (L * len(qs), A))
            for i, q in enumerate(qs): s.paste(q, (i * L, 0))
            s.save(os.path.join(a.out, '%s_%s.png' % (nome, pose)), optimize=True)
            linhas.append(s)
        if a.contato:
            c = Image.new('RGBA', (L * 9, A * 3), (118, 128, 138, 255))
            for (s, x, y) in ((linhas[0], 1, 0), (linhas[1], 1, 1), (linhas[2], 5, 1), (linhas[3], 1, 2)):
                c.alpha_composite(s, (x * L, y * A))
            for y in range(3): c.alpha_composite(parado, (0, y * A))
            if nome == 'chaz': c.alpha_composite(it, (5 * L + 120, 2 * A))
            g = c.resize((c.width * 5, c.height * 5), Image.NEAREST)
            for k, y in ((1, 0),) if nome == 'chaz' else ((2, 0),):                 # tamanho de jogo: 1x e 2x
                g.alpha_composite(c.crop((L * 1, 0, L * 9, A * 2)).resize((L * 8 * k, A * 2 * k), Image.NEAREST), (5 * L * 5 + 100 + y * 5, 2 * A * 5 + 40))
            g.convert('RGB').save(os.path.join(a.contato, nome + '.png'))


if __name__ == '__main__':
    main()
