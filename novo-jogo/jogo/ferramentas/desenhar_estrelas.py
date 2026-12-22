#!/usr/bin/env python3
"""Desenha os quatro sentados no chao olhando as estrelas (menu principal): <id>_estrelas.png.

Uso:  python3 ferramentas/desenhar_estrelas.py [--out PASTA] [--contato ARQUIVO.png]

Folha: 10 quadros de 80x64 (0 a 5 = loop calmo; 6 a 9 = olhar em volta, com o corpo do quadro 0), olhando pra DIREITA, corpo centrado em x=40, pixel mais
baixo na linha 61. Respiracao nos 6 quadros, uma piscada no quadro 4, rabo e ponta da orelha mexem 1 px.

A CABECA e o RABO sao os pixels ORIGINAIS de <id>_parado.png. O olhar pra cima vem de duas coisas so: a iris sobe 1 px dentro
do olho (iris_acima) e a cabeca inclina bem pouco, com faixas de colunas inteiras subindo 1 px cada (DEGRAUS; nenhum degrau
corta olho nem boca). A piscada e a do quadro 13 do parado; o LM nao tem piscada na folha, entao a dele e desenhada aqui.
Tronco, bracos e pernas sentados sao desenhados aqui, com as cores do sprite. Olhares: 6 = pra frente (os olhos exatos do parado), 7 = pra tras, 8 = pro fogo embaixo, 9 = bem pro alto. So a iris muda de
lugar dentro do branco do olho (IRIS_EM); no 8 a cabeca perde um degrau da inclinacao e no 9 ganha um (1 px).
Tambem faz <id>_olhar.png (olhos no jogo): 4 quadros de 52x64 transparentes, so com os pixels do olho que mudam em cima do quadro
0 do parado, sem inclinar: 0 fechado, 1 pra tras, 2 pra baixo, 3 pra cima.
--confere desfaz a inclinacao e compara a cabeca
com o original, pixel a pixel.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import desenhar_quedas as dq
import desenhar_lm_duto          # noqa: F401  (registra o LM em dq.PERS)

SPR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')
L, A, CHAO, N = 80, 64, 61, 10
IDS = ('chaz', 'rilley', 'lm', 'frankie')
# colunas do parado onde a cabeca sobe mais 1 px (a 1a coluna de cada faixa); a faixa da esquerda desce 1
DEGRAUS = {'chaz': (12, 37), 'rilley': (17, 37), 'lm': (13, 39), 'frankie': (10, 32)}
DEGRAU_ALTO = {'chaz': 23, 'rilley': 19, 'lm': 24, 'frankie': 20}     # quadro 9: a esquerda daqui desce mais 1
# caixas dos olhos (x0, y0, x1, y1) no parado
OLHOS = {'chaz': [(23, 23, 34, 31), (36, 23, 43, 29)], 'rilley': [(21, 24, 34, 29), (36, 24, 43, 28)],
         'lm': [(24, 24, 36, 31), (39, 24, 45, 31)], 'frankie': [(20, 22, 30, 28), (35, 22, 42, 28)]}
RESP = [0, 0, 1, 1, 1, 0, 0, 0, 0, 0]         # quanto a cabeca e o peito baixam
PISCA = 4


def h(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


COR = {
    'chaz': dict(o=h('0e0a22'), p=h('2830da'), s=h('1a1c96'), c=h('2830da'), d=h('1a1c96'), w=h('f2e2e8'), i=h('8350e8'), m=h('eee8c8')),
    'rilley': dict(o=h('1c060c'), p=h('7c1424'), s=h('560c1c'), c=h('7c1424'), d=h('560c1c'), w=h('f2e4d6'), i=h('8350e8'), m=h('eee0c8'),
                   n=h('d4768a')),
    'lm': dict(o=h('100a15'), p=h('38272f'), s=h('251a20'), c=h('38272f'), d=h('251a20'), w=h('f5e3e9'), i=h('bd99ca'), I=h('926da2'),
               W=h('d4b8c1'), m=h('caa3af'), q=h('af8f9a')),
    'frankie': dict(o=h('12030f'), p=h('bd401f'), s=h('86271c'), b=h('b24023'), c=h('efe8d7'), d=h('d8ccbe'), w=h('f8e2cf'), i=h('3a1118'),
                    e=h('703433'), W=h('c4ab9b'), g=h('8496bc'), G=h('bac6dc')),
}


# ---------------------------------------------------------------- formas
def poli(pts, tam, reto=False):
    """forma fechada; pontos (x, y) curvos ou (x, y, 1) = canto vivo."""
    w, a = tam
    E, n, out = 8, len(pts), []
    for k in range(n):
        p0, p1, p2, p3 = (pts[(k + j) % n] for j in (-1, 0, 1, 2))
        t1 = (0, 0) if len(p1) > 2 or reto else ((p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2)
        t2 = (0, 0) if len(p2) > 2 or reto else ((p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2)
        for j in range(12):
            t = j / 12
            a0, a1, a2, a3 = 2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2
            out.append(tuple((a0 * p1[z] + a1 * t1[z] + a2 * p2[z] + a3 * t2[z] + .5) * E for z in (0, 1)))
    im = Image.new('L', (w * E, a * E)); ImageDraw.Draw(im).polygon(out, fill=1)
    return np.asarray(im).reshape(a, E, w, E).sum((1, 3)) > E * E / 2


def cone(p, q, r0, r1, tam):
    ys, xs = np.mgrid[0:tam[1], 0:tam[0]]
    vx, vy = q[0] - p[0], q[1] - p[1]
    t = np.clip(((xs - p[0]) * vx + (ys - p[1]) * vy) / (vx * vx + vy * vy or 1), 0, 1)
    return np.hypot(p[0] + t * vx - xs, p[1] + t * vy - ys) <= r0 + (r1 - r0) * t


def dil(m):
    d = m.copy()
    d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
    return d


class Tela:
    def __init__(self, w, a, C, ox=0, oy=0):
        self.tam, self.C, self.ox, self.oy = (w, a), C, ox, oy
        self.t = np.zeros((a, w, 4), np.uint8)

    def mv(self, pts): return [(p[0] + self.ox, p[1] + self.oy) + tuple(p[2:]) for p in pts]
    def poli(self, *pts): return poli(self.mv(pts), self.tam)
    def tubo(self, *pts):
        """pontos (x, y, raio) ligados."""
        m = np.zeros(self.tam[::-1], bool)
        for a, b in zip(pts, pts[1:]):
            (x0, y0), (x1, y1) = self.mv([a[:2], b[:2]])
            m |= cone((x0, y0), (x1, y1), a[2], b[2], self.tam)
        return m

    def pinta(self, m, cor, sem=None):
        """forma chapada com 1 px de contorno; onde `sem` vale, o contorno nao risca (solda no proprio corpo)."""
        anel = dil(m) & ~m
        if sem is not None: anel &= ~sem
        self.t[anel] = self.C['o']; self.t[m] = self.C[cor]

    def dentro(self, m, cor, so=None):
        """sombra / mancha: so por cima de pixel da cor `so` (ou de qualquer um que nao seja contorno)."""
        alvo = (self.t[..., 3] > 0) & (self.t != self.C['o']).any(-1) if so is None else (self.t == self.C[so]).all(-1)
        self.t[m & alvo] = self.C[cor]

    def risco(self, pts, cor='o'):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for k in range(int(n) + 1):
                self.px(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), cor)

    def px(self, x, y, cor):
        x, y = int(x + self.ox), int(y + self.oy)
        if 0 <= x < self.tam[0] and 0 <= y < self.tam[1]: self.t[y, x] = self.C[cor]

    def mapa(self, x0, y0, linhas):
        for j, ln in enumerate(linhas):
            for i, ch in enumerate(ln):
                if ch not in '. ': self.px(x0 + i, y0 + j, ch)

    def cola(self, img, dx, dy):
        ys, xs = np.where(img[..., 3] > 0)
        for y, x in zip(ys, xs):
            if 0 <= y + dy < self.tam[1] and 0 <= x + dx < self.tam[0]: self.t[y + dy, x + dx] = img[y, x]


def original(nome, q=0):
    return np.array(Image.open(os.path.join(SPR, nome + '_parado.png')).convert('RGBA').crop((q * 52, 0, q * 52 + 52, 64)))


def recorte(nome, cx, cores):
    x0, y0, x1, y1 = cx
    r = original(nome)[y0:y1 + 1, x0:x1 + 1].copy()
    r[~np.any([(r == np.array(c)).all(-1) for c in cores], 0)] = 0
    return r


# ---------------------------------------------------------------- cabeca e rabo: pixels do parado
PC = {n: dq.Pecas(n, SPR) for n in IDS}
IRIS = {'chaz': ['8350e8'], 'rilley': ['8350e8'], 'lm': ['926da2', 'bd99ca', 'b995c9'], 'frankie': ['3a1118']}


# olhares 7, 8 e 9: retangulos (x0, y0, x1, y1) da iris em cada olho, cortados pelo branco do olho original
IRIS_EM = {
    'chaz': {7: [[(24, 24, 28, 28)], [(39, 24, 40, 27)]], 8: [[(28, 26, 32, 29)], [(40, 26, 42, 28)]], 9: [[(29, 24, 33, 26)], [(41, 24, 42, 25)]]},
    'rilley': {7: [[(25, 25, 28, 28)], [(38, 25, 39, 27)]], 8: [[(28, 26, 31, 28)], [(39, 26, 40, 27)]], 9: [[(29, 25, 32, 26)], [(40, 25, 41, 25)]]},
    'lm': {7: [[(25, 25, 29, 29)], [(40, 25, 42, 29)]], 8: [[(29, 27, 33, 30)], [(41, 27, 43, 30)]], 9: [[(30, 25, 34, 27)], [(41, 25, 43, 27)]]},
    'frankie': {7: [[(23, 25, 26, 25), (24, 26, 26, 26)], [(38, 25, 40, 25), (39, 26, 39, 26)]],
                8: [[(26, 26, 29, 26), (27, 27, 28, 27)], [(39, 26, 41, 26), (40, 27, 40, 27)]],
                9: [[(27, 25, 29, 25)], [(40, 25, 41, 25)]]},
}
BRANCO = {'chaz': ['f2e2e8'], 'rilley': ['f2e4d6'], 'lm': ['d4b8c1', 'd0afba', 'f5e3e9', 'f9e8ee'], 'frankie': ['f8e2cf', 'c4ab9b']}


def olha(nome, c, f):
    """apaga a iris (vira o branco da mesma linha) e pinta de novo no lugar do olhar f. Nada fora do olho muda."""
    iris, branco = [h(i) for i in IRIS[nome]], [h(i) for i in BRANCO[nome]]
    # a tampa faz sombra nas linhas de cima do olho do LM e da Frankie, como no original
    tom = lambda y: ('W', 'I') if nome == 'lm' and y <= 26 else ('W', 'i') if nome == 'frankie' and y == 25 else ('w', 'i')
    for k, (x0, y0, x1, y1) in enumerate(OLHOS[nome]):
        if nome == 'frankie': x0, y0, x1, y1 = [(22, 25, 29, 27), (38, 25, 41, 27)][k]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                eh = any(igual(c[y, x], i) for i in iris)
                if not eh and not any(igual(c[y, x], b) for b in branco): continue
                w, i = tom(y)
                if k and nome == 'frankie': w = 'w'
                if any(a <= x <= d and b <= y <= e for a, b, d, e in IRIS_EM[nome][f][k]): c[y, x] = COR[nome][i]
                elif eh: c[y, x] = COR[nome][w]


def igual(p, cor): return tuple(int(v) for v in p) == cor


def cabeca_reta(nome, pisca=False, olhar=True, f=0):
    """a cabeca do quadro 0, com a iris 1 px mais alta ou com os olhos do quadro 13."""
    c = np.array(dq.para_img(PC[nome].cabeca))
    if pisca and nome != 'lm':
        q = np.roll(original(nome, 13), -1, 0)            # no quadro 13 a cabeca esta 1 px mais baixa
        for x0, y0, x1, y1 in OLHOS[nome]: c[y0:y1 + 1, x0:x1 + 1] = q[y0:y1 + 1, x0:x1 + 1]
    elif pisca:
        for x0, y0, x1, y1 in OLHOS[nome]: c[y0:y1 + 1, x0:x1 + 1] = COR['lm']['p']
        for x in range(26, 35): c[28 + (28 <= x <= 32), x] = COR['lm']['q']
        for x in range(40, 44): c[28 + (41 <= x <= 42), x] = COR['lm']['q']
    elif f > 6: olha(nome, c, f)
    elif olhar and f != 6:
        iris = [h(i) for i in IRIS[nome]]
        for x0, y0, x1, y1 in OLHOS[nome]:
            for x in range(x0, x1 + 1):
                ys = [y for y in range(y0, y1 + 1) if any(igual(c[y, x], i) for i in iris)]
                if len(ys) < 2: continue
                c[ys[0]:ys[-1], x] = c[ys[0] + 1:ys[-1] + 1, x].copy()
                c[ys[-1], x] = COR[nome]['w']
    return c


def sobe(nome, x, f=0):
    a, b = DEGRAUS[nome]
    return -1 + (x >= a) + (x >= b and f != 8) - (f == 9 and x < DEGRAU_ALTO[nome])


def cabeca(nome, f):
    c = cabeca_reta(nome, f == PISCA, f=f)
    o = np.zeros((68, 52, 4), np.uint8)                   # 2 linhas de folga em cima
    for x in range(52):
        d = 2 - sobe(nome, x, f)
        o[d:d + 63, x] = c[:63, x]
    return o


def rabo(T, nome, f, dx, dy):
    """o rabo original no balanco dele (quadros 0, 1 e 2 do parado), so movido."""
    q = [0, 1, 2, 2, 1, 0, 0, 0, 0, 0][f]
    p, R, o = original(nome, q), dq.PERS[nome]['rabo'], np.zeros((64, 52, 4), np.uint8)
    cab = PC[nome].cabeca != 0
    for y in range(R['linhas'][0], min(64, R['linhas'][1] + 3)):
        xm = R.get('xmax_alto', R['xmax']) if y < R.get('linha_alta', 0) else R['xmax']
        o[y, :xm + 1] = p[y, :xm + 1]
        o[y, cab[y]] = 0
        if nome == 'rilley' and y < 34: o[y, 10:] = 0       # pontinhos soltos entre o rabo e a bochecha
        if nome == 'frankie':                               # tira o braco e a orelha, que dividem essas linhas com o rabo
            if y < 45: o[y, 13:] = 0
            o[y, np.any([(o[y] == np.array(COR[nome][k])).all(-1) for k in 'cdw'], 0)] = 0
    T.cola(o, dx + T.ox, dy)


def confere():
    """desfaz a inclinacao de cada quadro e compara com o quadro 0 do parado."""
    for nome in IDS:
        base = np.array(dq.para_img(PC[nome].cabeca))
        for f in range(N):
            t, volta = cabeca(nome, f), np.zeros((64, 52, 4), np.uint8)
            for x in range(52):
                d = 2 - sobe(nome, x, f); volta[:63, x] = t[d:d + 63, x]
            dif = (volta != base).any(-1)
            fora = dif.copy()
            for x0, y0, x1, y1 in OLHOS[nome]: fora[y0:y1 + 1, x0:x1 + 1] = False
            print(nome, f, 'pixels da cabeca:', int((base[..., 3] > 0).sum()), 'diferentes:', int(dif.sum()), 'fora dos olhos:', int(fora.sum()))


# ---------------------------------------------------------------- corpos (tela 80x64)
def bota(T, x, y=56.3, pe=False):
    """o pe das folhas: deitado (sola no chao) ou em pe (calcanhar no chao, ponta pra cima)."""
    if pe: return T.poli((x - 3, 60.4), (x - 3.8, 56), (x - 2.6, 51), (x + .8, 49.6), (x + 3.8, 51.6), (x + 4.4, 56), (x + 3.4, 60.4), (x, 60.8))
    return T.poli((x - 5, 60), (x - 5.6, 56.6), (x - 3.6, 53.4), (x + 1, 52.8), (x + 4.8, 54.2), (x + 5.6, 57.4), (x + 4.4, 60.3), (x, 60.6))


def corpo_chaz(T, f):
    r = RESP[f]
    n = (31, 39 + r)
    rabo(T, 'chaz', f, 5, 10)
    T.pinta(T.tubo((35, 45 + r, 2.4), (28, 52, 2.4), (26.5, 58, 2.6)), 'd')                                  # braco de longe
    T.pinta(bota(T, 57), 'd'); T.pinta(T.tubo((41, 54, 3.2), (50, 44.6, 3.1), (55.4, 55, 2.8)), 'd')       # perna de longe, joelho em pe
    tr = T.tubo((n[0] + .5, n[1], 5), (33, 47 + r * .5, 5.9), (37, 54.4, 5.9))
    T.pinta(tr | T.tubo((38, 56, 4.4), (50, 57.3, 3.4), (59, 57.4, 3.1)), 'p')
    T.pinta(bota(T, 63, pe=True), 'p')
    T.dentro(T.tubo((36, 60, .8), (57, 60.2, .8)), 's', 'p')
    T.risco([(43, 52), (44, 53)]); T.risco([(37, 55), (39, 53)], 's')
    T.cola(MARCA['chaz'], 34, 43 + r)
    T.pinta(T.tubo((28, 44 + r, 2.9), (22.5, 50.5 + r * .5, 2.6), (18.5, 57, 2.6)) | T.tubo((18, 57.6, 3), (16, 57.8, 2.6)), 'p',
            sem=T.tubo((29.5, 42.5 + r, 3.4), (29.5, 43 + r, 3.4)))
    T.risco([(14, 58), (14, 59)]); T.risco([(17, 58), (17, 59)])
    return (n[0] - 26, n[1] - 37)


def corpo_rilley(T, f):
    T.ox = 4
    r = RESP[f]
    n = (33, 38 + r)
    rabo(T, 'rilley', f, 8, 9)
    T.pinta(bota(T, 55.5), 'd'); T.pinta(T.tubo((42, 53, 3.4), (50.5, 44.6, 3.4), (52.5, 55, 3)), 'd')
    T.pinta(T.tubo((n[0] - .5, n[1], 5), (30.5, 47 + r * .5, 5.9), (31, 54.2, 6.2)), 'p')
    T.cola(MARCA['rilley'], 35, 40 + r)
    T.pinta(bota(T, 50.5), 'p')
    T.pinta(T.tubo((33, 56, 4.3), (45, 46.4, 3.9), (47.6, 54.6, 3.3)), 'p', sem=T.tubo((31, 54, 5.4), (32, 54, 5.4)))
    T.risco([(41, 58), (43, 55)])
    T.pinta(T.tubo((27.4, 45 + r, 2.7), (30, 51.6 + r * .4, 2.5), (43, 51.8, 2.3), (50.4, 50.4, 2.6)), 'p', sem=T.tubo((28.6, 42.4 + r, 3.2), (28.6, 43 + r, 3.2)))
    T.risco([(51, 49), (52, 49)]); T.risco([(51, 51), (52, 51)])
    return (n[0] - 26 + 4, n[1] - 36)


def corpo_lm(T, f):
    r = RESP[f]
    n = (38, 38 + r)
    rabo(T, 'lm', f, 5, 8)
    T.pinta(T.tubo((n[0], n[1], 4.6), (38, 46 + r * .5, 5.8), (38, 54, 5.8)), 'p')
    # pernas cruzadas: um joelho pra cada lado, a canela de perto passa na frente e a pata aparece do outro lado
    T.pinta(T.tubo((43, 54.4, 3.6), (53, 53.8, 3.9), (52, 57, 3.4), (44, 58, 2.6)), 's')
    T.pinta(T.tubo((34, 53.8, 3.6), (26, 53.6, 4.1)), 'p', sem=T.tubo((37.5, 52, 5), (38, 52, 5)))
    T.pinta(T.tubo((26, 56.4, 3.9), (36, 57.6, 2.9), (44, 57.6, 3)), 'p', sem=T.tubo((25, 54, 4), (26, 54, 4)))
    T.risco([(45, 59), (46, 59)]); T.risco([(46, 57), (47, 57)])
    T.pinta(T.tubo((45, 44.4 + r, 1.9), (49, 47.6 + r * .7, 2), (51.6, 51.4, 2.6)), 's')
    T.cola(MARCA['lm'], 39, 41 + r)
    T.pinta(T.tubo((33.8, 43 + r, 2.6), (28.6, 47.4 + r * .7, 2.4), (26.4, 51.6, 2.8)), 'p', sem=T.tubo((35, 42 + r, 3.2), (35, 43 + r, 3.2)))
    T.risco([(26, 53), (26, 54)]); T.risco([(28, 53), (28, 54)])
    return (n[0] - 27, n[1] - 37)


def corpo_frankie(T, f):
    r = RESP[f]
    n = (28, 44 + r)
    rabo(T, 'frankie', f, 4, 8)
    T.pinta(T.tubo((44, 56, 3.6), (56, 56.6, 3.4), (62, 57, 3)), 'd'); T.pinta(bota(T, 67, pe=True), 'd')
    T.pinta(T.tubo((n[0], n[1], 5), (35, 50 + r * .6, 5.4), (42, 55, 5.4)) | T.tubo((43, 56, 4.4), (53, 57.3, 3.4), (60, 57.4, 3.1)), 'c')
    T.pinta(bota(T, 62, pe=True), 'c')
    T.dentro(T.tubo((38, 60, .8), (58, 60.2, .9)), 'd', 'c')
    T.cola(MARCA['frankie'], 30, 46 + r)
    T.pinta(T.tubo((26, 48 + r, 2.7), (21, 56.6, 2.9), (31, 57.8, 2.5)) | T.tubo((32, 57.6, 3), (33, 57.6, 3)), 'c', sem=T.tubo((27.5, 46 + r, 3), (28, 47 + r, 2.6)))
    T.risco([(25, 55), (28, 55)])
    T.risco([(34, 57), (35, 57)]); T.risco([(34, 59), (35, 59)])
    return (n[0] - 26, n[1] - 37)


CORPO = dict(chaz=corpo_chaz, rilley=corpo_rilley, lm=corpo_lm, frankie=corpo_frankie)
MARCA = {
    'chaz': recorte('chaz', (29, 37, 31, 41), [COR['chaz']['m']]),
    'rilley': recorte('rilley', (29, 37, 31, 41), [COR['rilley']['m']]),
    'lm': recorte('lm', (31, 38, 34, 42), [COR['lm']['m']]),
    'frankie': recorte('frankie', (27, 37, 32, 41), [COR['frankie']['g'], COR['frankie']['G']]),
}


def quadro(nome, f):
    T = Tela(L, A, COR[nome])
    dx, dy = CORPO[nome](T, f)
    T.t[CHAO + 1:] = 0
    T.cola(cabeca(nome, f), dx, dy - 2)
    ys = np.where(T.t[..., 3].any(1))[0]; xs = np.where(T.t[..., 3].any(0))[0]
    assert ys.max() == CHAO and ys.min() > 0 and xs.min() > 0 and xs.max() < L - 1, (nome, f, ys.min(), ys.max(), xs.min(), xs.max())
    return Image.fromarray(T.t, 'RGBA')


def olhar(nome):
    """camadas pra colar em cima do quadro 0 do parado (como as de <id>_rostos.png)."""
    base = cabeca_reta(nome, olhar=False)
    # pra cima: na Frankie a iris do quadro 9 quase some, entao vale a do quadro 0 (1 px mais alta)
    alvos = [cabeca_reta(nome, pisca=True), cabeca_reta(nome, f=7), cabeca_reta(nome, f=8), cabeca_reta(nome, f=0 if nome == 'frankie' else 9)]
    s = np.zeros((64, 52 * 4, 4), np.uint8)
    for k, c in enumerate(alvos):
        m = (c != base).any(-1)
        assert (c[m][:, 3] == 255).all()
        s[:, k * 52:k * 52 + 52][m] = c[m]
    return Image.fromarray(s, 'RGBA')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR); ap.add_argument('--contato'); ap.add_argument('--confere', action='store_true')
    a = ap.parse_args()
    if a.confere: confere()
    folhas = {}
    for nome in IDS:
        s = Image.new('RGBA', (L * N, A))
        for f in range(N): s.paste(quadro(nome, f), (f * L, 0))
        s.save(os.path.join(a.out, nome + '_estrelas.png'), optimize=True); folhas[nome] = s
    for nome in IDS: olhar(nome).save(os.path.join(a.out, nome + '_olhar.png'), optimize=True)
    if a.contato:
        c = Image.new('RGBA', (52 + L * N, A * 4), (92, 104, 116, 255))
        for j, nome in enumerate(IDS):
            c.alpha_composite(Image.fromarray(original(nome), 'RGBA'), (0, j * A)); c.alpha_composite(folhas[nome], (52, j * A))
        c.resize((c.width * 5, c.height * 5), Image.NEAREST).convert('RGB').save(a.contato)


if __name__ == '__main__':
    main()
