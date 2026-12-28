#!/usr/bin/env python3
"""Chaz, Rilley e Frankie de costas no papel do LM (LM, 26/12/2026: escolher quem chega da roca). As mesmas folhas de desenhar_lm_costas.py (andando, subindo,
de escopeta na mao...), com o corpo e os movimentos de lm_costas.py. A cabeca, o rabo e a paleta sao os do desenho de costas aprovado de cada um (desenhar_costas.py),
ponto por ponto. Uso: python3 ferramentas/papel_costas.py chaz|rilley|frankie [previa.png]      Sai em assets/papeis/<quem>/<nome da folha do LM>.png"""
import json, os, re, sys
import numpy as np
from PIL import Image
import desenhar_costas as dc
import lm_costas as L
H, W, DX, DY = L.H, L.W, L.DX, L.DY

def veste(quem):
    """troca a cabeca, o rabo e a paleta de lm_costas pelos de 'quem'"""
    p = dc.PAL[quem]; g0 = dc.retoca(quem, dc.base(quem)); alt, ox = g0.shape[0], {'chaz': 4, 'rilley': 6, 'frankie': 6}[quem]; oy = 62 - alt   # o pe na mesma linha
    rab = dc.rabo_de(quem, g0) & (g0 != '.'); g = g0.copy()
    if quem == 'frankie':   # o corpo dela e claro: 'b' e 's' sao o creme; o ruivo da cabeca e do rabo vira 'R' e 'Q'
        g = np.where(g0 == 'b', 'R', np.where(g0 == 's', 'Q', np.where(g0 == 'w', 'b', np.where(g0 == 'c', 's', g0)))); L.PAL.update({'b': p['w'], 's': p['c'], 'r': (222, 150, 140), 'R': p['b'], 'Q': p['s'], 'o': p['o']})
    else: L.PAL.update({k: p[k] for k in 'obs'}); L.PAL['r'] = {'chaz': (62, 72, 232), 'rilley': (168, 52, 66)}[quem]
    yy, xx = np.mgrid[0:alt, 0:g.shape[1]]
    if quem == 'frankie': cab = (yy <= 29) | ((yy <= 35) & ((xx <= 14) | (xx >= 33)) & np.isin(g, ['R', 'Q', 'o']) & ~((yy == 35) & (xx < 8)))
    else: cab = yy <= dc.CABECA[quem] - (quem == 'rilley')
    CAB = L.vazio(); ys, xs = np.where(cab & (g != '.')); CAB[ys + oy + DY, xs + ox + DX] = g[ys, xs]; X, Y = L.X_ - ox, L.Y_ - oy; tem = CAB != '.'; nada = np.zeros(tem.shape, bool)
    if quem == 'chaz': E = tem & (Y >= 14) & (X <= np.where(Y >= 25, 14, 15)); D = tem & (Y >= 13) & (X >= np.where(Y >= 25, 39, 40)); a0, a1, topo, fim, afina = 11, 41, 14, 30, 20
    elif quem == 'frankie': E = tem & (Y >= 8) & (X <= np.where(Y >= 24, 14, 10)); D = tem & (Y >= 8) & (X >= np.where(Y >= 24, 32, 37)); a0, a1, topo, fim, afina = 9, 38, 10, 29, 20
    else: E = D = nada
    CR = CAB.copy(); CR[E | D] = '.'
    if quem != 'rilley':
        claro, escuro = ('R', 'Q') if quem == 'frankie' else ('b', 's')
        for y in range(topo, fim):
            a, b = a0 + max(0, y - afina), a1 - max(0, y - afina - 1); l = CR[y + oy + DY]; m = (l == '.') & (X[0] >= a) & (X[0] <= b); l[m] = escuro if y > 25 else claro
    L.CAB, L.M_ESQ, L.M_DIR, L.CRANIO = CAB, E, D, CR; _o = L.orelha
    L.orelha = lambda gg, m, lado, abre, dx, dy: _o(gg, m, lado, abre, dx, dy) if m.any() else None
    # o rabo: os pontos do desenho, mexendo coluna por coluna; a raiz fica parada. O contorno e refeito em volta
    raiz = {'chaz': 24, 'rilley': 22, 'frankie': 23}[quem]; fora = {'chaz': 'bs', 'rilley': 'bs', 'frankie': 'RQ'}[quem]
    if quem == 'chaz': FIM = {**{y: 11 for y in range(37, 44)}, 44: 12, 45: 13, 46: 16, 47: 25, 48: 24, 49: 21, 50: 20, 51: 20}; miolo = [(x, y, g[y, x]) for y, x1 in FIM.items() for x in range(x1 + 1) if g[y, x] in fora]
    elif quem == 'rilley': miolo = [(x, y, g[y, x]) for y in range(35, 55) for x in range(24) if rab[y, x] and g[y, x] in fora and (x < 13 or y >= 49)]
    else: miolo = [(x, y, g[y, x]) for y in range(35, 52) for x in range(26) if rab[y, x] and g[y, x] in fora]
    n = raiz + 3
    def rabo(gg, k=0.0, alto=0.0, dx=0, dy=0):
        m = np.zeros(gg.shape, bool); peso = lambda x: min(1, max(0, (raiz - x) / 14)) ** 1.25; f = .6 if quem == 'frankie' else 1; sobe, vai = (1.5 * (alto - 1.2) + abs(k) * .5) * f, 1.6 * k * f; col = {}
        for x, y, c in miolo: col.setdefault(x, []).append((y, c))
        a = [x + round(vai * peso(x)) for x in range(n)]
        for px in range(min(a), n):
            x = min(range(n), key=lambda q: abs(a[q] - px))
            for y, c in col.get(x, []):
                X_, Y_ = px + ox + dx + DX, y + oy + dy - round(sobe * peso(x)) + DY
                if 0 <= X_ < W and 0 <= Y_ < H: gg[Y_, X_] = c; m[Y_, X_] = True
        q = np.pad(m, 1); borda = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~m; borda &= ~((X > raiz - 2 + dx) & (Y > 38 + dy) & (Y < 53 + dy)); gg[borda] = 'o'
    L.rabo = rabo
    if quem == 'chaz':
        _p = L.perna
        def perna(gg, lado, *a, **k):
            t = L.vazio(); _p(t, lado, *a, **k)
            if lado < 0: t[t == 'b'] = 's'
            else:
                t[t == 's'] = 'b'
                for y in np.where((t != '.').any(1))[0]:
                    q = np.where(t[y] == 'b')[0]
                    if len(q) and not (t[y] == 'r').any(): t[y, q[:2]] = 's'
            gg[t != '.'] = t[t != '.']
        L.perna = perna

if __name__ == '__main__':
    quem = sys.argv[1]; veste(quem); sai = os.path.join(dc.RAIZ, 'assets', 'papeis', quem); os.makedirs(sai, exist_ok=True)
    src = open(os.path.join(dc.AQUI, 'desenhar_lm_costas.py')).read()      # as mesmas folhas, com o mesmo enquadramento
    a = src.index('def grava('); b = src.index('# de maos vazias'); src = src[:a] + "def grava(pasta, nome, qs): im = L.pinta(np.concatenate(qs, 1)); im.save(os.path.join(SAI, nome + '.png'), optimize=True); FOLHAS[nome] = qs\n" + src[b:]
    # a orelha da Frankie cobria a coronha: a escopeta e o braco dela vao por cima da orelha
    if quem == 'frankie':
        _q = L.quadro
        def quadro(*a, **k):
            g = _q(*a, **k)
            if k.get('antes'): c = k.get('corpo', (0, 0)); k['antes'](g, *c)
            return g
        L.quadro = quadro
    # sentado, o rabo e o de cada um: o ruivo e cheio da Frankie, o fino e enrolado do Rilley
    velho = "L.tubo(g, [(28, 53, 2.4), (22, 56.4, 3.0), (15, 57.2, 3.0), (8.6, 55.4, 2.3), (3.6, 52, .5)], 4.6)"; assert velho in src
    if quem == 'frankie': src = src.replace(velho, "t = L.vazio(); L.tubo(t, [(28, 53, 2.6), (22, 55.6, 4.0), (15, 55.8, 4.6), (9, 54, 4.0), (5, 51, 2.6)], 4.6); t[t == 'b'] = 'R'; t[t == 's'] = 'Q'; g[t != '.'] = t[t != '.']")
    if quem == 'rilley': src = src.replace(velho, "L.tubo(g, [(28, 53, 1.9), (21, 56.8, 2.0), (13, 57.2, 1.9), (7.6, 54.4, 1.8), (6.4, 49.6, 1.7), (9.4, 46.4, 1.5)], 4.6)").replace('g[3 + L.DY:52 + L.DY', 'g[L.DY:52 + L.DY').replace('np.full((49, 49)', 'np.full((52, 49)')   # e a janela cresce pra cima: as orelhas dele passam da do LM
    sys.argv = ['x'] + sys.argv[2:]; exec(compile(src, 'desenhar_lm_costas', 'exec'), {'__name__': 'folhas', 'SAI': sai})
