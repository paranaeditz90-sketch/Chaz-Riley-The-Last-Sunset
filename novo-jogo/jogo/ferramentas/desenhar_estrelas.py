#!/usr/bin/env python3
"""Desenha os quatro sentados no chao olhando as estrelas (menu principal): <id>_estrelas.png.

Uso:  python3 ferramentas/desenhar_estrelas.py [--out PASTA] [--contato ARQUIVO.png]

Folha: 6 quadros de 80x64 (loop calmo, uns 2 a 3 quadros por segundo), olhando pra DIREITA, corpo centrado em x=40, pixel mais
baixo na linha 61. Respiracao nos 6 quadros, uma piscada no quadro 4, rabo e ponta da orelha mexem 1 px.

A cabeca NAO e a do parado girada: cada uma e desenhada de novo olhando pra cima (queixo erguido, a parte de baixo do queixo
aparecendo na sombra, olhos subindo pra direita, orelhas caindo retas pela gravidade). As cores, a construcao do olho (tampa
escura, branco a esquerda, iris a direita), a marca do peito e as marcas da testa sao as do <id>_parado.png.
As coordenadas da cabeca sao as do quadro 52x64 do parado; o pescoco fica em (26, 36).
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

SPR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')
L, A, CHAO, N = 80, 64, 61, 6
IDS = ('chaz', 'rilley', 'lm', 'frankie')
MX, MY = 14, 14                   # folga em volta da cabeca
RESP = [0, 0, 1, 1, 1, 0]         # quanto a cabeca e o peito baixam
RABO = [0, 0, 1, 1, 0, 0]
PISCA = 4


def h(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


COR = {
    'chaz': dict(o=h('0e0a22'), p=h('2830da'), s=h('1a1c96'), c=h('2830da'), d=h('1a1c96'), w=h('f2e2e8'), i=h('8350e8'), m=h('eee8c8')),
    'rilley': dict(o=h('1c060c'), p=h('7c1424'), s=h('560c1c'), c=h('7c1424'), d=h('560c1c'), w=h('f2e4d6'), i=h('8350e8'), m=h('eee0c8'),
                   n=h('d4768a')),
    'lm': dict(o=h('100a15'), p=h('38272f'), s=h('251a20'), c=h('38272f'), d=h('251a20'), w=h('f5e3e9'), i=h('bd99ca'), I=h('926da2'),
               W=h('d4b8c1'), m=h('caa3af'), q=h('af8f9a')),
    'frankie': dict(o=h('12030f'), p=h('bd401f'), s=h('86271c'), b=h('b24023'), c=h('efe8d7'), d=h('d8ccbe'), w=h('f8e2cf'), i=h('3a1118'),
                    e=h('703433'), g=h('8496bc'), G=h('bac6dc')),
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


def original(nome):
    return np.array(Image.open(os.path.join(SPR, nome + '_parado.png')).convert('RGBA').crop((0, 0, 52, 64)))


def recorte(nome, cx, cores):
    x0, y0, x1, y1 = cx
    r = original(nome)[y0:y1 + 1, x0:x1 + 1].copy()
    r[~np.any([(r == np.array(c)).all(-1) for c in cores], 0)] = 0
    return r


# ---------------------------------------------------------------- cabecas (coordenadas do parado, pescoco em 26,36)
OLHO = ['........oooo.',
        '.....oooiiiio',
        '..oooowwiiiio',
        '.oowwwwiiiiio',
        '.owwwwwwiiiio',
        '.owwwwwwiiio.',
        '.owwwwwwwoo..',
        '..oowwwoo....',
        '....ooo......']
LONGE = ['....oo.',
         '..ooiio',
         '.owwiio',
         '.owwiio',
         '.owwiio',
         '.owwwo.',
         '..ooo..']


def cab_chaz(T, f, pisca):
    v = RABO[f]
    # o tufo de tras (igual ao do parado, so mais baixo porque a cabeca foi pra tras)
    T.pinta(T.poli((6, 18), (10, 17), (12, 21), (9.5, 24), (11, 28), (9, 31), (6, 30), (6, 26), (4, 23)), 'p')
    # topete: cai pra tras
    T.pinta(T.poli((14, 13, 1), (18, 8.4, 1), (16, 4.6, 1), (20, 5.6, 1), (21, .2, 1), (23, .2, 1), (27, 4.4, 1), (31, 8.6, 1), (24, 13, 1)), 'p')
    rosto = T.poli((24, 36.5), (17, 30), (13.5, 22), (15.5, 14), (21, 9), (28.5, 6.6), (36, 7), (42.6, 10.5), (45.8, 16), (47, 21), (46.5, 26), (44, 29.5), (37, 32.5), (30, 35.8))
    T.pinta(rosto, 'p')
    T.risco([(17, 9), (21, 8), (25, 7)]); T.risco([(18, 8), (22, 7), (24, 6)]); T.risco([(20, 6), (22, 6)])
    T.dentro(T.poli((25, 38, 1), (27, 34.6, 1), (37, 31, 1), (45, 27.4, 1), (46, 31, 1), (38, 35, 1)), 's', 'p')
    # orelha de perto: cai reta
    T.pinta(T.poli((21, 13.5), (15, 14), (11, 19), (8.7, 26), (8.2 - v * .6, 33), (10.5 - v * .6, 37.6), (15 - v * .4, 38.2), (18.7, 35), (20.3, 29), (22, 22), (23, 17)), 'p',
            sem=T.poli((13, 8, 1), (28, 8, 1), (24, 15, 1), (20, 15, 1), (13, 16, 1)))
    T.risco([(24, 16), (22, 21), (21, 27), (20, 32)]); T.risco([(21, 21), (20, 26)], 's')
    if pisca:
        T.mapa(26, 20, ['.........o', 'o......ooo', 'ooo.oooo..', '.ooooo....']); T.mapa(40, 16, ['....o', 'o.ooo', 'ooo..'])
    else:
        T.mapa(25, 16, OLHO); T.mapa(38, 13, LONGE)
    T.risco([(38, 10), (40, 10)])                      # sobrancelha
    T.px(41, 22, 'w'); T.mapa(41, 25, ['.oo', 'o..'])
    T.risco([(45, 22), (46, 21)])


def cab_rilley(T, f, pisca):
    v = RABO[f]
    T.pinta(T.poli((27, 13, 1), (30.6, 5.4), (34, -.6, 1), (36, -.6, 1), (40.6, 5), (44, 15, 1), (36, 15)), 'p')
    T.dentro(T.poli((35.6, 3, 1), (39.4, 7.4), (42.4, 14, 1), (34, 12, 1)), 's', 'p')
    T.pinta(T.poli((12.5, 28, 1), (9.6, 17), (10 - v, 3, 1), (11.6 - v, 3, 1), (19, 7.6), (27, 14, 1), (20, 26)), 'p')
    T.dentro(T.poli((12.4 - v * .6, 8, 1), (17, 10.6), (22, 16, 1), (17, 21), (15, 26, 1), (12, 18)), 's', 'p')
    rosto = T.poli((25, 36, 1), (18, 36.6, 1), (18.6, 33.4, 1), (11.4, 34.4, 1), (13.4, 30.6, 1), (7, 29.4, 1), (12.6, 24.5, 1), (15.6, 18), (21, 13.5), (28, 10.5), (36, 10.5),
                   (42.5, 13), (45.5, 15.5, 1), (49, 15.4, 1), (47.6, 19, 1), (49, 21.5, 1), (46.8, 24, 1), (45.5, 27.8), (39, 31.4), (31, 35))
    T.pinta(rosto, 'p')
    T.dentro(T.poli((23, 38, 1), (28, 33.6, 1), (38, 30, 1), (46, 25.6, 1), (47, 30, 1), (38, 34, 1)), 's', 'p')
    T.mapa(29, 12, ['....m...', 'm...m..m', '.m...m.m', '..m..mmm', '......m.'])
    if pisca:
        T.mapa(25, 21, ['.........o', 'o......ooo', 'ooo.oooo..', '.ooooo....']); T.mapa(40, 17, ['....o', 'o.ooo', 'ooo..'])
    else:
        T.mapa(23, 18, ['.........oooo.',
                        '......oooooooo',
                        '...ooooowiiiio',
                        'ooooowwwwiiiio',
                        '.ooowwwwwiiio.',
                        '...owwwwwiio..',
                        '....oooooo....'])
        T.mapa(38, 16, ['....ooo', '.oooooo', '.owwiio', '.owwio.', '..ooo..'])
    T.px(41, 24, 'n'); T.mapa(41, 26, ['.oo', 'o..'])


def cab_lm(T, f, pisca):
    v = RABO[f]
    T.pinta(T.poli((41, 11), (47, 14), (49.4, 21), (49, 28), (46.5, 33.6), (42, 34), (39, 29)), 's')       # orelha de longe
    T.pinta(T.poli((14, 13, 1), (18, 9.4, 1), (15, 4.6, 1), (20.2, 6.8, 1), (20.8, 1, 1), (22.8, 1, 1), (27, 5.4, 1), (31, 9.6, 1), (24, 14, 1)), 'p')
    rosto = T.poli((24, 36.5), (17, 30), (13.5, 23), (15, 15), (21, 10), (28.5, 7.6), (36, 8), (42.6, 11.4), (45.6, 17), (46.2, 22), (45.4, 27), (43, 30), (37, 32.8), (30, 36))
    T.pinta(rosto, 'p')
    T.risco([(18, 11), (21, 9), (23, 9)]); T.risco([(20, 7), (22, 9)])
    T.dentro(T.poli((25, 38, 1), (27, 35, 1), (37, 31.4, 1), (45, 27.4, 1), (46, 31, 1), (38, 35, 1)), 's', 'p')
    T.pinta(T.poli((20, 13.5), (14.6, 14), (11.4, 17.4), (8.6, 19.6, 1), (10, 22), (8.4, 28), (8 - v * .6, 34), (10.5 - v * .6, 38), (15 - v * .4, 38.4), (18.4, 35), (20, 29), (21.6, 23), (23, 17)), 'p',
            sem=T.poli((13, 9, 1), (28, 9, 1), (24, 16, 1), (20, 16, 1), (14, 15.5, 1)))
    T.risco([(24, 17), (22, 22), (21, 28), (20, 33)]); T.risco([(20, 25), (19, 32)], 's')
    T.mapa(30, 11, ['...q...', '...m...', 'q...m.q', '.q...q.'])
    if pisca:
        T.mapa(26, 20, ['.........q', 'q......qqq', 'qqq.qqqq..', '.qqqqq....']); T.mapa(40, 17, ['....q', 'q.qqq', 'qqq..'])
    else:
        T.mapa(24, 16, ['..........ooo.',
                        '.......oooIIIo',
                        '....oooWIIIIIo',
                        '.ooooWWWwiiiio',
                        '..owwwwwwiiiio',
                        '..owwwwwwiiio.',
                        '..owwwwwwwoo..',
                        '...oowwwoo....',
                        '.....ooo......'])
        T.mapa(38, 14, ['....ooo', '..oooIo', '.oWWIio', '.owwiio', '.owwiio', '.owwwo.', '..ooo..'])
    T.mapa(40, 25, ['..oo', 'oo..'])


def cab_frankie(T, f, pisca):
    v = RABO[f]
    T.pinta(T.poli((33, 8), (38, 5.5), (44, 7), (47.5, 13), (49.5, 19), (51, 21, 1), (49.6, 25), (51, 32), (49, 39 + v * .5), (43, 42), (37, 40.5), (33, 34)), 's')
    rosto = T.poli((25, 36.6), (17, 31), (13.5, 23), (15, 14), (21, 9), (28, 7), (36, 7.5), (42, 10.5), (45, 15), (46.2, 19.6), (47, 23.5), (45, 27.6), (38, 32), (31, 35.8))
    T.pinta(rosto, 'p')
    # focinho e risca brancos: a risca sobe do focinho e vira pra tras com a testa
    T.dentro(T.poli((20, 38, 1), (22, 33.4, 1), (27, 31), (33, 28.6), (36, 24.6), (36.6, 20), (34, 13.5), (28.5, 9), (24, 7.4, 1), (31, 5, 1), (36, 9.4), (39.4, 15), (41, 20), (45, 20.6), (49, 23, 1), (46, 30, 1), (38, 35, 1)), 'c', 'p')
    T.dentro(T.poli((25, 38, 1), (28, 34.2, 1), (37, 30.4, 1), (46, 25.4, 1), (47, 30, 1), (38, 35, 1)), 'd', 'c')
    # orelhona de perto
    T.pinta(T.poli((21, 9.5), (14, 9.5), (9.5, 11.6, 1), (10, 15), (6.5, 21), (6.8, 25), (4.5, 29.5), (5.5, 32), (3, 35, 1), (5.5, 37), (6.4 - v * .5, 41.5), (12 - v * .5, 44), (17, 42),
                   (20, 36), (20.6, 29), (22.6, 23), (24, 16)), 'p', sem=T.poli((12, 5, 1), (26, 5, 1), (25, 13, 1), (20, 11.5, 1), (12, 11, 1)))
    T.risco([(24, 13), (23, 18), (22, 23), (20, 29), (20, 34)]); T.risco([(22, 14), (21, 20)], 'b'); T.risco([(6, 26), (7, 28)], 'b'); T.risco([(5, 36), (7, 40)], 'b')
    T.risco([(27, 14), (30, 13), (31, 13)], 's'); T.risco([(41, 11), (43, 11)], 's')      # sobrancelhas
    if pisca:
        T.mapa(24, 20, ['.........ooo', '......oooo..', 'oooooooo....', '..sss.......']); T.mapa(40, 15, ['...oo', 'oooo.'])
    else:
        T.mapa(24, 17, ['.........ooo',
                        '......oooooo',
                        'oooooooowiio',
                        '.ooooowwiiio',
                        '..owwwwwiie.',
                        '...ewwwwes..',
                        '....eeees...'])
        T.mapa(39, 13, ['...ooo', '.ooooo', '.oowiio'[:6], '.owwie', '..eee.'])
    T.mapa(42, 20, ['oo', 'o.'])                                    # nariz
    T.mapa(38, 23, ['....o..', '.o.o.oo', '.oo....'])               # sorrisinho


CAB = dict(chaz=cab_chaz, rilley=cab_rilley, lm=cab_lm, frankie=cab_frankie)


def cabeca(nome, f):
    T = Tela(52 + 2 * MX, 50 + MY, COR[nome], MX, MY)
    CAB[nome](T, f, f == PISCA)
    return T.t


# ---------------------------------------------------------------- corpos (tela 80x64)
def bota(T, x, y=56.3, pe=False):
    """o pe das folhas: deitado (sola no chao) ou em pe (calcanhar no chao, ponta pra cima)."""
    if pe: return T.poli((x - 3, 60.4), (x - 3.8, 56), (x - 2.6, 51), (x + .8, 49.6), (x + 3.8, 51.6), (x + 4.4, 56), (x + 3.4, 60.4), (x, 60.8))
    return T.poli((x - 5, 60), (x - 5.6, 56.6), (x - 3.6, 53.4), (x + 1, 52.8), (x + 4.8, 54.2), (x + 5.6, 57.4), (x + 4.4, 60.3), (x, 60.6))


def corpo_chaz(T, f):
    r, v = RESP[f], RABO[f]
    n = (31, 39 + r)
    T.pinta(T.tubo((30, 56.6, 1.8), (20, 57.4, 2.8), (12, 55.4 - v, 2.7), (6.6, 49.6 - 2 * v, .8)), 'p')     # rabo no chao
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
    r, v = RESP[f], RABO[f]
    n = (33, 38 + r)
    # rabo: sai de tras, deita no chao e enrola no laco dela
    m = T.tubo((27, 56, 1.7), (20, 58, 1.7), (13.5, 57.6, 1.7), (9.6, 53.4, 1.7), (10.2, 48.4, 1.7), (14, 45.6 - v, 1.7), (17.6, 47.6 - v, 1.6), (17.4, 51 - v, 1.2))
    T.pinta(m, 'p'); T.dentro(m & ~np.roll(m, -1, 0), 's')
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
    r, v = RESP[f], RABO[f]
    n = (38, 38 + r)
    T.pinta(T.tubo((32, 55, 1.8), (22, 57, 2.7), (15, 55 - v, 2.6), (10, 49 - 2 * v, .8)), 'p')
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
    r, v = RESP[f], RABO[f]
    n = (28, 44 + r)
    T.pinta(T.poli((44, 56, 1), (47, 51), (50, 47 - v), (54.5, 44.6 - v, 1), (55, 46.8 - v), (59.4, 46.6 - v, 1), (58, 49.4), (60, 51.6, 1), (54, 54), (52, 57, 1)), 'p')   # rabo, do lado de la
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
    T.cola(cabeca(nome, f), dx - MX, dy - MY)
    ys = np.where(T.t[..., 3].any(1))[0]; xs = np.where(T.t[..., 3].any(0))[0]
    assert ys.max() == CHAO and ys.min() > 0 and xs.min() > 0 and xs.max() < L - 1, (nome, f, ys.min(), ys.max(), xs.min(), xs.max())
    return Image.fromarray(T.t, 'RGBA')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR); ap.add_argument('--contato')
    a = ap.parse_args()
    folhas = {}
    for nome in IDS:
        s = Image.new('RGBA', (L * N, A))
        for f in range(N): s.paste(quadro(nome, f), (f * L, 0))
        s.save(os.path.join(a.out, nome + '_estrelas.png'), optimize=True); folhas[nome] = s
    if a.contato:
        c = Image.new('RGBA', (52 + L * N, A * 4), (92, 104, 116, 255))
        for j, nome in enumerate(IDS):
            c.alpha_composite(Image.fromarray(original(nome), 'RGBA'), (0, j * A)); c.alpha_composite(folhas[nome], (52, j * A))
        c.resize((c.width * 5, c.height * 5), Image.NEAREST).convert('RGB').save(a.contato)


if __name__ == '__main__':
    main()
