#!/usr/bin/env python3
"""Diz ao jogo ONDE esta cada parte do corpo em cada quadro de cada folha (Chaz, Rilley, Frankie e LM).

Uso:  python3 ferramentas/mapear_corpo.py [--ver PASTA]      (depois rode construir.py)
Mudou alguma folha de personagem ou um desenhador? Rode de novo. Saida: dados/corpo_mapa.json, usado por sistemas/corpo_mapa.js
(sangue, curativo e ferida grudados no braco, na perna, no tronco e no pescoco).

Pra cada quadro:
  braco  = [ombro, cotovelo, mao] do braco de PERTO;  corpo = [pescoco, (costas), quadril, joelho, tornozelo, ponta do pe] da perna de PERTO
           (n = quantos pontos do corpo sao tronco)
  mascara = letras por pixel, comprimidas ("12.3a" = 12 vazios e 3 do braco): a pelo do braco, A contorno dele,
            c pelo do tronco e da perna, C contorno, l o resto do pelo (membro de longe, rabo)
  cara   = pontos de pelo da cabeca que podem sujar de sangue, e nariz = de onde pinga
As folhas desenhadas por codigo (ferido, quedas, luta, bote) sao refeitas aqui com cada peca anotada; nas folhas de pixel
(parado, andar, correr, pulo, pegar) os pontos foram marcados a mao, olhando quadro por quadro.
"""
import argparse
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import ciclo_luta as CL          # noqa: E402
import desenhar_bote as B        # noqa: E402
import desenhar_bote_golpe as BG # noqa: E402
import desenhar_ferido as F      # noqa: E402
import desenhar_luta as LU       # noqa: E402
import desenhar_quedas as dq     # noqa: E402
import desenhar_sem_braco as SB  # noqa: E402

SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
SAIDA = os.path.join(AQUI, '..', 'dados', 'corpo_mapa.json')
IDS = ('chaz', 'rilley', 'frankie', 'lm')
A = 64

# ------------------------------------------------------------------ folhas de pixel: pontos marcados a mao
# (braco, tronco, perna). Chaz, Rilley e Frankie tem o mesmo corpo.
IDLE = ([(19, 38), (18, 42), (18.5, 46)], [(26.5, 36), (27, 46)], [(27, 49), (27, 52), (27.5, 57), (31.5, 58.5)])
ANDAR = [
    ([(20.5, 38), (19.5, 43), (20, 48)], [(27.5, 37), (26.5, 46)], [(29, 52), (32, 57.5), (37, 58)]),
    ([(22, 39), (20.5, 44), (21.5, 49)], [(28, 38), (28, 47)], [(28.5, 53), (29.5, 58), (33.5, 59)]),
    ([(22, 38), (20.5, 43), (21.5, 47)], [(28, 37), (27, 46)], [(29.5, 50), (29, 53.5), (28, 56)]),
    IDLE,
    ([(21, 39), (20, 44), (20, 49)], [(28, 37), (25.5, 47)], [(21, 52), (19.5, 57), (22, 59)]),
    ([(23, 39), (20.5, 44), (20.5, 49)], [(28.5, 38), (26.5, 48)], [(22, 53), (21, 57.5), (23, 60)]),
    ([(23, 38), (20.5, 43), (21.5, 48)], [(28, 37), (27.5, 47)], [(29.5, 52), (28.5, 56), (28, 60)]),
    ([(22, 38), (20, 43), (20, 48)], [(28.5, 37), (27, 46)], [(30, 51.5), (33, 56), (36.5, 57)]),
]
CORRER = [
    ([(22.5, 38), (22.5, 43), (24, 47)], [(28, 37), (24, 47)], [(22.5, 52), (21.5, 57), (18.5, 58)]),
    ([(26, 38.5), (28.5, 43), (33, 45)], [(28.5, 36), (23.5, 46)], [(18, 51), (15, 56), (15, 60)]),
    ([(26.5, 37), (31, 41), (36.5, 39.5)], [(28, 35), (23.5, 44)], [(19, 48.5), (13, 48.5), (10, 49)]),
    ([(26.5, 38), (31, 42), (36.5, 40.5)], [(28, 36), (24, 45)], [(19.5, 49), (13.5, 48.5), (10.5, 48.5)]),
    ([(26.5, 38), (29.5, 43), (33, 45.5)], [(28, 37), (24, 47)], [(21, 51.5), (16, 51.5), (13.5, 50)]),
    ([(23.5, 39), (23.5, 44), (26, 48)], [(29, 37), (28, 47)], [(26.5, 52), (21, 54), (20, 56)]),
    ([(22, 37), (20, 41), (20, 44.5)], [(28, 36), (27.5, 46)], [(29.5, 51), (29, 55), (30, 57)]),
    ([(21, 36.5), (18, 39.5), (17, 42)], [(28.5, 35), (27.5, 43)], [(32, 48), (36, 53), (40, 54)]),
]
LM_IDLE = ([(22.5, 38.5), (21.5, 44), (21, 49)], [(29, 37), (27, 47)], [(24.5, 53), (23.5, 58), (25, 60)])
LM_ANDAR = [
    None,
    ([(25, 41), (24.5, 46), (24, 51)], [(29, 39), (28, 49)], [(25, 54), (22.5, 59), (25, 60)]),
    ([(25.5, 40), (25, 45), (26, 50)], [(29, 38), (27.5, 49)], [(25, 54), (23.5, 59), (25, 60)]),
    ([(27, 39), (27, 44), (29, 48)], [(30, 37), (29, 49)], [(28.5, 54), (27, 59), (29, 60)]),
    ([(26, 39), (26, 44), (28.5, 48.5)], [(29.5, 38), (28.5, 49)], [(29, 55), (29, 59), (32, 60)]),
    ([(26, 40), (24.5, 45), (25.5, 50)], [(29.5, 39), (29, 50)], [(30, 55), (30, 59), (33, 60)]),
    ([(24.5, 40), (22.5, 45), (22.5, 50)], [(29.5, 38), (28, 49)], [(28, 55), (28, 59), (31, 60.5)]),
    ([(24, 39), (21.5, 44), (20.5, 49)], [(29.5, 37), (27, 48)], [(26, 55), (26.5, 59), (29, 60.5)]),
]
LM_CORRER = [
    ([(27, 39), (27, 43), (28, 47)], [(29, 37), (26, 47)], [(21.5, 53), (19, 58), (20, 60.5)]),
    ([(27, 40), (28.5, 44), (32, 46)], [(29, 38), (25, 47)], [(19, 51.5), (15.5, 56), (14, 59)]),
    ([(27, 41), (30, 45), (35, 46)], [(29, 40), (24, 48)], [(18.5, 53), (14, 54.5), (13, 56)]),
    ([(27, 41), (28.5, 45), (33, 47)], [(29.5, 40), (25, 49)], [(20.5, 53), (17, 54), (16, 57)]),
    ([(27, 39), (28, 44), (32, 47)], [(28.5, 38), (27, 48)], [(26.5, 53.5), (26.5, 57), (27, 58)]),
    ([(24, 38), (20, 42), (19, 45)], [(29, 37), (28.5, 47)], [(33, 52), (36, 56), (39, 56.5)]),
    ([(25, 40), (21.5, 43), (19.5, 46)], [(29, 39), (28.5, 48)], [(33, 54), (37, 58.5), (42, 57.5)]),
    ([(24, 39), (20, 43), (19, 46)], [(29, 39), (29.5, 48)], [(32, 54), (33, 59), (37, 60)]),
]


def move(q, dx, dy, pe=None):
    """desloca os pontos; pe = linha a partir da qual o pe fica onde esta (abaixando pra pegar, o pe nao desce)"""
    f = lambda pts: [(x + dx, min(y + dy, pe) if pe else y + dy) for x, y in pts]
    if pe is None: return tuple(f(p) for p in q)
    b, t, l = q
    return (f(b), f(t), [(x + dx * (y < 55), max(t[-1][1] + dy + .5, y)) for x, y in l])


LM_ANDAR[0] = move(LM_IDLE, 0, 1)
PULO = [move(IDLE, 0, 3, 60), move(CORRER[3], 0, -1), CORRER[2], move(CORRER[0], 0, 1), move(IDLE, 0, 2, 60)]
PEGAR = [move(IDLE, 1, 3, 60), move(IDLE, 1, 5, 60), move(IDLE, 1, 5, 60), move(IDLE, 1, 3, 60), IDLE]
MAO = {'parado': [IDLE] * 16, 'andar': ANDAR, 'correr': CORRER, 'pulo': PULO, 'pegar': PEGAR}
MAO_LM = {'parado': [LM_IDLE] * 16, 'andar': LM_ANDAR, 'correr': LM_CORRER}
PEGAR_D = [(1, 3), (1, 5), (1, 5), (1, 3), (0, 0)]


# ------------------------------------------------------------------ gravador: que peca pintou cada pixel
class Gravador:
    def __init__(self):
        self.nova(80)

    def nova(self, larg):
        self.tag = np.full((A, larg), '.', dtype='<U1')
        self.parte, self.seg = None, []

    def cheio(self, m, parte):
        self.tag[dq.dilata4(m)] = '#'        # contorno: a cor do pixel decide
        self.tag[m] = parte

    def cola(self, spr, x0, y0, parte):
        for y, x in zip(*np.nonzero(spr)):
            if 0 <= y + y0 < A and 0 <= x + x0 < self.tag.shape[1]: self.tag[y + y0, x + x0] = parte


G = Gravador()


class Pose(dict):
    """a pose avisa qual peca vai ser desenhada: os desenhadores leem P['braco_perto'] logo antes de pintar o braco"""
    NOMES = {'braco_perto': 'a', 'braco_longe': 'l', 'perna_perto': 'c', 'perna_longe': 'l', 'rabo': 'l', 'cabeca': 'h'}

    def __getitem__(self, k):
        if k in self.NOMES: G.parte = self.NOMES[k]
        return dict.__getitem__(self, k)


def segmentos(parte, tipos=None):
    return [s for s in G.seg if s[0] == parte and np.hypot(s[1][0] - s[2][0], s[1][1] - s[2][1]) > .5]


def liga(segs):   # segmentos em sequencia -> lista de pontos
    pts = [segs[0][1], segs[0][2]]
    for s in segs[1:]: pts.append(s[2])
    return [tuple(map(float, p)) for p in pts]


# ---- quedas (e as poses soltas da luta que ainda usam o mesmo motor)
_qpinta, _qcola, _qcaps, _qbloco = dq.pinta, dq.cola, dq.m_capsula, dq.m_bloco


def quadro_queda(pc, pose):
    G.nova(80)

    def pinta(t, m, cor, k):
        _qpinta(t, m, cor, k); G.cheio(m, 'c' if G.parte == 'h' else G.parte or 'c')

    def cola(t, s, x, y):
        _qcola(t, s, x, y)
        if t.shape == (A, 80): G.cola(s, x, y, 'c' if s.shape == pc.marca.shape else G.parte)

    def caps(p, q, r):
        if G.parte in ('a', 'c'): G.seg.append((G.parte, p, q))
        return _qcaps(p, q, r)

    def bloco(c, ang, a, b, n=2.6):
        if a == dq.TRONCO_A: G.parte = 'c'; G.seg.append(('t', dq.soma(c, dq.rot((0, -a), ang)), dq.soma(c, dq.rot((0, a - 1), ang))))
        elif G.parte == 'c': G.seg.append(('p', c, dq.soma(c, dq.rot((0, -a + .5), ang))))
        return _qbloco(c, ang, a, b, n)
    dq.pinta, dq.cola, dq.m_capsula, dq.m_bloco = pinta, cola, caps, bloco
    try: t, _, desc = dq.desenha_quadro(pc, Pose(pose))
    finally: dq.pinta, dq.cola, dq.m_capsula, dq.m_bloco = _qpinta, _qcola, _qcaps, _qbloco
    G.tag = np.roll(G.tag, desc, 0)
    d = lambda pts: [(x, y + desc) for x, y in pts]
    braco = d(liga(segmentos('a'))) if segmentos('a') else None
    return t, braco, d(liga(segmentos('t'))), d(liga(segmentos('c'))[1:] + [segmentos('p')[-1][2]])


# ---- luta, arte final
_ctraco, _ccar = CL.traco, CL.carimba


def quadro_luta(arte, p):
    G.nova(80)
    corpo = {}

    def traco(pts, raios):
        m = _ctraco(pts, raios); r = raios[0]
        if r == 6.0: corpo['t'] = pts; G.parte = 'c'
        elif r == 4.6: corpo['p'] = pts; G.parte = 'c'
        elif r in (4.2, 2.8): G.parte = 'l'
        elif r in (3.4, 3.2):
            corpo.setdefault('a', []).append(pts); G.cheio(CL.alisa(m), 'a')
        return m

    def pinta(t, m, cor, k): _qpinta(t, m, cor, k); G.cheio(m, G.parte)

    def cola(t, s, x, y):
        _qcola(t, s, x, y)
        if t.shape != (A, 80): return
        if s.shape == arte.pc.marca.shape: q = 'c'
        elif s.shape == (20, 14): q = 'c' if (s == arte.base).any() else 'l'
        else: q = 'h' if np.count_nonzero(s) > 900 else 'l'
        G.cola(s, x, y, q)

    def car(t, mapa, x, y, cores):
        _ccar(t, mapa, x, y, cores)
        if t.shape == (A, 80):
            for j, ln in enumerate(mapa):
                for i, ch in enumerate(ln):
                    if ch != '.' and 0 <= y + j < A and 0 <= x + i < 80: G.tag[y + j, x + i] = 'l' if mapa is CL.PATA_LONGE else 'a'
    CL.traco, dq.pinta, dq.cola, CL.carimba = traco, pinta, cola, car
    try: t, _ = arte.pose(p)
    finally: CL.traco, dq.pinta, dq.cola, CL.carimba = _ctraco, _qpinta, _qcola, _ccar
    a = corpo['a']
    pts = np.vstack(a) if len(a) > 1 else a[0]
    pega = lambda v, n: [tuple(map(float, v[int(round(i * (len(v) - 1) / (n - 1)))])) for i in range(n)]
    xp = p['xp']
    return t, pega(pts, 5), pega(corpo['t'], 4), pega(corpo['p'], 4)[1:] + [(xp + 4.0, 57.0)]


# ---- bote e golpe do bote
_bforma, _bcola, _bcaps, _bbloco = B.Tela.forma, B.cola, B.m_capsula, B.m_bloco


def quadro_bote(pc, nome, P, so_braco=False):
    G.nova(80)
    TA = B.LM.TA if nome == 'lm' else dq.TRONCO_A
    C, ang = P['tronco'][:2], P['tronco'][2]

    def forma(self, m, c, solda=None):
        m = _bforma(self, m, c, solda); G.cheio(m, 'c' if G.parte == 'h' else G.parte); return m

    def cola(t, s, x, y):
        _bcola(t, s, x, y); G.cola(s, x, y, 'c' if s.size == pc.marca.size else G.parte)

    def caps(p, q, r):
        if G.parte in ('a', 'c'): G.seg.append((G.parte, p, q))
        return _bcaps(p, q, r)

    def bloco(c, an, a, b, n=2.6):
        if a == TA and tuple(c) == tuple(C): G.parte = 'c'
        elif G.parte == 'c': G.seg.append(('p', c, dq.soma(c, dq.rot((0, -a + .5), an))))
        return _bbloco(c, an, a, b, n)
    B.Tela.forma, B.cola, B.m_capsula, B.m_bloco = forma, cola, caps, bloco
    try: t = B.desenha_vitima(pc, nome, Pose(P), so_braco)
    finally: B.Tela.forma, B.cola, B.m_capsula, B.m_bloco = _bforma, _bcola, _bcaps, _bbloco
    tr = [dq.soma(C, dq.rot((0, -TA), ang)), dq.soma(C, dq.rot((0, TA - 1), ang))]
    perna = [] if so_braco else liga(segmentos('c')[:2])[1:] + [segmentos('p')[-1][2]]
    return t, liga(segmentos('a')[:2]), tr, perna


# ---- manca, dor, cansado, curativo
def quadro_ferido(b, P):
    G.nova(52)
    guarda = {n: getattr(F.Bicho, n) for n in ('pinta', 'rabo', 'perna', 'braco', 'pata', 'cabeca')}
    fcone, fcola, fazdedo = F.cone, F.cola, F.dq.m_bloco

    def pinta(self, t, m, cor, solda=None):
        guarda['pinta'](self, t, m, cor, solda)
        v = sum(np.roll(m, d, e).astype(int) for d in (1, -1) for e in (0, 1)); m = m & (v > 1)
        G.cheio(m, G.parte or ('c' if cor == self.base else 'x' if cor == F.FAIXA else 'l'))

    def com(nome, parte):
        def f(self, *a, **k):
            antes, G.parte = G.parte, parte(a)
            try: return guarda[nome](self, *a, **k)
            finally: G.parte = antes
        return f
    lado = lambda i, perto: lambda a: perto if a[i] == 'perto' else 'l'

    def cone(p, q, r0, r1=None):
        G.seg.append((G.parte or 't', p, q)); return fcone(p, q, r0, r1)

    def cola(t, s, x, y):
        fcola(t, s, x, y)
        if t.shape == (A, 52): G.cola(s, x, y, 'h' if G.parte == 'h' else 'l' if G.parte == 'l' else 'c')
    for n, f in dict(pinta=pinta, rabo=com('rabo', lambda a: 'l'), perna=com('perna', lado(3, 'c')), braco=com('braco', lado(4, 'a')),
                     pata=com('pata', lado(2, 'a')), cabeca=com('cabeca', lambda a: 'h')).items(): setattr(F.Bicho, n, f)
    F.cone, F.cola = cone, cola
    try: t = b.quadro(P)
    finally:
        for n, f in guarda.items(): setattr(F.Bicho, n, f)
        F.cone, F.cola = fcone, fcola
    # quando a marca do peito nao cabe, o quadro e refeito: vale so a ultima volta
    ts = segmentos('t'); s = b.pc.P['pescoco'][0] - 26
    tr = [ts[0][1], ts[0][2], ts[1][2]]
    if P.get('faixa'):   # de joelho: coxa e canela sao pintadas soltas
        h = tr[-1]; x = P['pp'][0] + s
        perna = [(x, h[1] + .5), (x, 55), (x + 4, 57)]
    else:
        c = segmentos('c')[-2:]
        perna = liga(c)[1:] + [(c[-1][2][0] + 4, 58)]
    return t, liga(segmentos('a')[-2:]), tr, perna


# ------------------------------------------------------------------ do quadro pronto pra mascara
def lum(v): r, g, b, _ = dq.desemp(v); return .3 * r + .59 * g + .11 * b


def dist_linha(pts, xs, ys):
    d = np.full(xs.shape, 1e9)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        vx, vy = bx - ax, by - ay
        t = np.clip(((xs - ax) * vx + (ys - ay) * vy) / (vx * vx + vy * vy or 1), 0, 1)
        d = np.minimum(d, np.hypot(ax + t * vx - xs, ay + t * vy - ys))
    return d


def cores_pelo(nome):
    P = dq.PERS[nome]
    lst = [P['corpo'], P['corpo_escuro']] + ([(238, 232, 200, 255), (238, 224, 200, 255), (132, 150, 188, 255), (186, 198, 220, 255), (202, 163, 175, 255)])
    cab = [P['pele']] + ([P['corpo']] if nome == 'frankie' else [])
    return {dq.emp(c) for c in lst}, {dq.emp(c) for c in cab}, dq.emp(P['contorno'])


def fecha(nome, t, tag):
    """tag por peca + cor de verdade -> letras a A c C l . e o recorte da cabeca (h)"""
    contorno = dq.emp(dq.PERS[nome]['contorno'])
    lim = lum(contorno) + (7 if nome == 'lm' else 9)
    escuro = np.vectorize(lambda v: v != 0 and lum(v) <= lim)(t)
    out = np.where((t != 0) & ~escuro, tag, '.')
    out[out == '#'] = '.'
    if nome == 'lm': out[(out == 'x')] = '.'
    faixa = np.isin(t, [F.FAIXA, F.FAIXA_S, F.VERM]); out[faixa & (out != 'h')] = '.'
    sg = np.isin(t, [B.SG, B.SG2, B.SGK] + [dq.emp(c) for c in dq.SANGUE.values()]); out[sg] = '.'
    out[out == 'x'] = '.'
    for f, g in (('a', 'A'), ('c', 'C')):
        borda = escuro & dq.dilata4(out == f) & ~np.isin(out, ['A'])
        out[borda] = g
    return out


def comprime(tag):
    tag = np.where(np.isin(tag, list('aAcCl')), tag, '.').ravel()
    s, i, n = [], 0, len(tag)
    while i < n:
        j = i
        while j < n and tag[j] == tag[i]: j += 1
        s.append((str(j - i) if j - i > 1 else '') + tag[i]); i = j
    return ''.join(s[:-1] if s[-1][-1] == '.' else s)


# pontos da cabeca que podem respingar (quadro parado) e o nariz
PINGOS = [(17, 28), (20, 21), (24, 33), (26, 20), (27, 32), (30, 21), (32, 33), (33, 21), (36, 27), (37, 33), (39, 32), (40, 21), (43, 31), (22, 16), (35, 24), (29, 34)]
NARIZ = {'chaz': (37, 32), 'rilley': (36, 31), 'frankie': (37, 30), 'lm': (38, 33)}


def acha_cabeca(nome, ref, t, larg):
    """quanto a cabeca andou em relacao ao parado: procura o focinho de perfil (a silhueta da frente) no quadro"""
    x0, x1, y0, y1 = (33, 50, 10, 34)
    alvo = ref[y0:y1, x0:x1]; m = alvo != 0
    melhor, onde = -1, (0, 0)
    base = (larg - 52) // 2
    for dy in range(-6, 22):
        for dx in range(base - 12, base + 14):
            a, b = x0 + dx, y0 + dy
            if a < 0 or b < 0 or b + (y1 - y0) > A: continue
            r = t[b:b + y1 - y0, a:min(larg, a + x1 - x0)]
            k = (r == alvo[:, :r.shape[1]]); n = np.count_nonzero(k)
            if n > melhor: melhor, onde = n, (dx, dy)
    return onde, melhor / alvo.size


class Saida:
    def __init__(self): self.quadros, self.idx, self.folhas = [], {}, {}

    def poe(self, chave, linhas):
        l = []
        for q in linhas:
            s = json.dumps(q, separators=(',', ':'))
            if s not in self.idx: self.idx[s] = len(self.quadros); self.quadros.append(q)
            l.append(self.idx[s])
        self.folhas[chave] = l


def arred(pts): return [[round(float(x) * 2) / 2, round(float(y) * 2) / 2] for x, y in pts] if pts else None


def ficha(nome, t, tag, braco, tronco, perna, cabd, larg):
    m = fecha(nome, t, tag)
    pelo, pele, _ = cores_pelo(nome)
    cara, nariz = [], None
    if cabd is not None:
        dx, dy = cabd
        for x, y in PINGOS:
            if 0 <= y + dy < A and 0 <= x + dx < larg and int(t[y + dy, x + dx]) in pele and tag[y + dy, x + dx] == 'h': cara.append([x + dx, y + dy])
        nx, ny = NARIZ[nome]; nariz = [nx + dx, ny + dy]
    q = {'m': comprime(m), 'b': arred(braco), 't': arred(tronco), 'p': arred(perna)}
    if cara: q['c'] = cara
    if nariz: q['n'] = nariz
    return q


def folha(nome, t): return dq.para_u32(Image.open(os.path.join(SPR, nome + '_' + t + '.png')))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--ver'); a = ap.parse_args()
    S, vis = Saida(), {}
    rostos = json.load(open(os.path.join(AQUI, '..', 'dados', 'rostos.json')))['personagens']

    def confere(nome, tipo, q, t, real):
        dif = int((t != real).sum())
        if dif: sys.exit('o desenhador nao bate com %s_%s quadro %d (%d px): rode o desenhador antes' % (nome, tipo, q, dif))

    for nome in IDS:
        lm = nome == 'lm'
        ref = folha(nome, 'parado')[:, :52]
        # folhas de pixel
        x0 = SB.PERS[nome]['x0']; rec = SB.PERS[nome]['folhas']
        for tipo, juntas in (MAO_LM if lm else MAO).items():
            im = folha(nome, tipo); linhas = []
            sem = {v: folha(nome, '%s_arma%d' % (tipo, v)) for v in (1, 2)} if tipo != 'pegar' else {}
            ls = {1: [], 2: []}
            for i, (braco, tronco, perna) in enumerate(juntas):
                t = im[:, i * 52:i * 52 + 52]
                off = rostos[nome]['quadros'][tipo][i][:2]
                R, (ox, oy) = (rec[tipo][i], (0, 0)) if tipo != 'pegar' else (rec['parado'][0], PEGAR_D[i])
                ny = tronco[0][1]
                ys, xs = np.mgrid[0:A, 0:52]
                tag = np.full((A, 52), 'l', dtype='<U1')
                corpo = [tronco[0], *tronco[1:], *perna]
                claro = t == dq.emp(dq.PERS[nome]['corpo'])
                perto = (dist_linha(tronco, xs, ys) <= (7 if lm else 6.6)) | (dist_linha([tronco[-1], *perna], xs, ys) <= 6.2)
                mc = perto & (claro | (lm & (xs < 99)) | np.isin(t, list(cores_pelo(nome)[0] - {dq.emp(dq.PERS[nome]['corpo_escuro'])})))
                tag[mc] = 'c'
                tag[ys < ny - .5] = 'h'
                if nome == 'frankie': tag[(ys < ny + 8) & np.isin(t, [dq.emp(dq.PERS[nome]['pele']), dq.emp(dq.PERS[nome]['escuro'])])] = 'h'
                tb = tag.copy()
                da = dist_linha(braco, xs, ys)
                for y, (c0, c1, c2) in R['perto'].items():
                    for x in range(x0 + c0 + ox, x0 + c2 + ox):
                        if 0 <= y + oy < A and da[y + oy, x] <= 4.6 and tag[y + oy, x] != 'h': tb[y + oy, x] = 'a'
                for y, (c0, c1) in (R.get('tira') or {}).items():
                    for x in range(x0 + c0, x0 + c1):
                        if da[y, x] <= 5: tb[y, x] = 'a'
                linhas.append(ficha(nome, t, tb, braco, tronco, perna, off, 52))
                vis.setdefault(nome, []).append((tipo, i, t, linhas[-1]))
                for v, s in sem.items():
                    ts = s[:, i * 52:i * 52 + 52]
                    claro = ts == dq.emp(dq.PERS[nome]['corpo'])
                    tg = tag.copy(); mc = perto & (claro | (lm & (xs < 99)) | (ts == t) & (tag == 'c')); tg[mc & (tag != 'h')] = 'c'
                    q = ficha(nome, ts, tg, None, tronco, perna, off, 52); ls[v].append(q)
                    if tipo in ('andar', 'correr'): vis[nome].append((tipo + 'Arma%d' % v, i, ts, q))
            S.poe(nome + tipo.capitalize(), linhas)
            for v in sem: S.poe(nome + tipo.capitalize() + 'Arma%d' % v, ls[v])
        # folhas de ferido
        b = F.Bicho(nome)
        for tipo, f in F.POSES.items():
            im = folha(nome, tipo); linhas = []
            for i, P in enumerate(f()):
                r = quadro_ferido(b, P); real = im[:, i * 52:i * 52 + 52]; confere(nome, tipo, i, r[0], real)
                cab, ok = acha_cabeca(nome, ref, real, 52)
                linhas.append(ficha(nome, real, G.tag, *r[1:], cab if ok > .5 else None, 52)); vis[nome].append((tipo, i, real, linhas[-1]))
            S.poe(nome + tipo.capitalize(), linhas)
        pc = LU.PecasLuta(nome, SPR)
        if not lm:
            im, linhas, pq = folha(nome, 'queda'), [], dq.Pecas(nome, SPR)
            for i, P in enumerate(dq.POSES):
                r = quadro_queda(pq, P); real = im[:, i * 80:i * 80 + 80]; confere(nome, 'queda', i, r[0], real)
                cab, ok = acha_cabeca(nome, ref, real, 80)
                linhas.append(ficha(nome, real, G.tag, *r[1:], cab if ok > .45 else None, 80)); vis[nome].append(('queda', i, real, linhas[-1]))
            S.poe(nome + 'Queda', linhas)
            im, linhas, arte = folha(nome, 'luta'), [], CL.Arte(nome, pc)
            for i in range(20):
                if i < 10 and i not in CL.SOLTAS: r = quadro_queda(pc, LU.POSES[i])
                else: r = quadro_luta(arte, CL.SOLTAS[i] if i < 10 else CL.pose_do_ciclo(i - 10))
                real = im[:, i * 80:i * 80 + 80]; confere(nome, 'luta', i, r[0], real)
                cab, ok = acha_cabeca(nome, ref, real, 80)
                linhas.append(ficha(nome, real, G.tag, *r[1:], cab if ok > .45 else None, 80)); vis[nome].append(('luta', i, real, linhas[-1]))
            S.poe(nome + 'Luta', linhas)
        for tipo, chave, poses in (('bote', 'Bote', B.VITIMA), ('bote_frente', 'BoteFrente', B.VITIMA), ('bote_golpe', 'BoteGolpe', BG.GOLPE)):
            im, linhas = folha(nome, tipo), []
            for i, P in enumerate(poses):
                fr = tipo == 'bote_frente'; real = im[:, i * 80:i * 80 + 80]
                if fr and not 1 <= i <= 5: linhas.append({'m': '', 'b': None, 't': None, 'p': None}); continue
                r = quadro_bote(pc, nome, P, fr); t, tag = r[0], G.tag; pts = list(r[1:])
                if tipo == 'bote_golpe':
                    d = CHAO_D(t); t = np.roll(t, d, 0); tag = np.roll(tag, d, 0); pts = [[(x, y + d) for x, y in p] for p in pts]
                confere(nome, tipo, i, t, real)
                if fr: pts[1] = pts[2] = None
                linhas.append(ficha(nome, real, tag, *pts, None, 80)); vis[nome].append((tipo, i, real, linhas[-1]))
            S.poe(nome + chave, linhas)
    json.dump({'_sobre': 'Gerado por ferramentas/mapear_corpo.py, nao editar a mao. folhas: nome -> indice em quadros, por quadro da folha. '
               'm = mascara comprimida (a braco, A contorno do braco, c tronco e perna, C contorno, l resto), b/t/p = pontos do braco, tronco e perna de perto, c = respingos da cabeca, n = nariz.',
               'folhas': S.folhas, 'quadros': S.quadros}, open(SAIDA, 'w'), separators=(',', ':'))
    print('ok: %d folhas, %d quadros diferentes, %d KB' % (len(S.folhas), len(S.quadros), os.path.getsize(SAIDA) // 1024))
    if a.ver:
        for nome, l in vis.items(): previa(l, os.path.join(a.ver, 'mapa_%s.png' % nome))


def CHAO_D(t): return dq.CHAO - int(np.nonzero(t)[0].max())


def abre(s, larg):
    import re
    o = ''.join(c * int(n or 1) for n, c in re.findall(r'(\d*)([.aAcCl])', s)).ljust(larg * A, '.')
    return np.array(list(o)).reshape(A, larg)


def previa(l, arq, z=5):
    cel, col = 80 * z, 12
    im = Image.new('RGB', (cel * col, -(-len(l) // col) * 46 * z), (120, 130, 140)); d = ImageDraw.Draw(im)
    CORES = {'a': (255, 200, 0), 'A': (120, 90, 0), 'c': (0, 190, 90), 'C': (0, 80, 40), 'l': (150, 150, 220)}
    for n, (tipo, i, t, q) in enumerate(l):
        larg = t.shape[1]; X, Y = n % col * cel, n // col * 46 * z - 18 * z
        fr = dq.para_img(t).resize((larg * z, A * z), 0).crop((0, 18 * z, larg * z, A * z)); im.paste(fr, (X, Y + 18 * z), fr)
        m = abre(q['m'], larg)
        for y, x in zip(*np.nonzero(m != '.')):
            if y >= 18: d.rectangle([X + x * z, Y + y * z, X + x * z + z - 2, Y + y * z + z - 2], fill=CORES[m[y, x]])
        for pts, c in ((q['b'], (255, 0, 0)), (q['t'], (0, 0, 255)), (q['p'], (255, 0, 255))):
            if pts: d.line([(X + (x + .5) * z, Y + (y + .5) * z) for x, y in pts], fill=c, width=2)
        for x, y in q.get('c', []): d.ellipse([X + x * z, Y + y * z, X + x * z + z, Y + y * z + z], fill=(255, 255, 255))
        if 'n' in q: x, y = q['n']; d.ellipse([X + x * z, Y + y * z, X + x * z + z, Y + y * z + z], fill=(255, 0, 0))
        d.text((X + 3, Y + 18 * z + 2), '%s %d' % (tipo, i), fill=(0, 0, 0))
    im.save(arq)


if __name__ == '__main__':
    main()
