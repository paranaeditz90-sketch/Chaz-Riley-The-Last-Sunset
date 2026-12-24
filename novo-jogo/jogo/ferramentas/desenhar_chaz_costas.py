#!/usr/bin/env python3
"""O Chaz de costas pra quem joga com ele em 3D (mercado): 0 a 7 correndo, 8 a 15 andando, 16 a 23 parado, a mesma ordem do lmBackRun.
O tronco, os bracos, as pernas e os movimentos sao os de lm_costas.py, que ja nasceram do desenho do Chaz feito no Gemini. A cabeca, as orelhas,
o topete e a paleta sao do proprio Chaz (desenhar_costas.py), e o rabo e o do desenho do Gemini, ponto por ponto, so que se mexendo. Uso: python3 ferramentas/desenhar_chaz_costas.py [previa.png]"""
import os, sys
import numpy as np
from PIL import Image
import desenhar_costas as dc
import lm_costas as L
H, W, DX, DY = L.H, L.W, L.DX, L.DY

L.PAL = {k: dc.PAL['chaz'][k] for k in 'obs'}; L.PAL['r'] = (62, 72, 232)   # r: a almofada da pata, um tom acima do pelo dele
_g = dc.retoca('chaz', dc.base('chaz')); CAB = L.vazio(); CAB[DY + 2:DY + 34, DX + 4:DX + 4 + _g.shape[1]] = _g[:32]
X, Y = L.X_ - 4, L.Y_ - 2     # as medidas do desenho dele
M_ESQ = (CAB != '.') & (Y >= 14) & (X <= np.where(Y >= 25, 14, 15)); M_DIR = (CAB != '.') & (Y >= 13) & (X >= np.where(Y >= 25, 39, 40))
def cranio():
    g = CAB.copy(); g[M_ESQ | M_DIR] = '.'
    for y in range(14, 30):
        a, b = 11 + max(0, y - 20), 41 - max(0, y - 21); linha = g[y + 2 + DY]; m = (linha == '.') & (X[0] >= a) & (X[0] <= b); linha[m] = 's' if y > 25 else 'b'
    return g
L.CAB, L.M_ESQ, L.M_DIR = CAB, M_ESQ, M_DIR; L.CRANIO = cranio()

# o rabo: os pontos do desenho do Gemini, sem redesenhar (LM, 24/12/2026: "Pega a versao do Gemini, ficou estranho o rabo"). Aqui so o miolo, linha por
# linha (y: x0, x1); o contorno e refeito em volta depois que ele se mexe. A ponta de tres mechas (x ate 10) anda inteira, nunca entorta
FIM = {**{y: 11 for y in range(37, 44)}, 44: 12, 45: 13, 46: 16, 47: 25, 48: 24, 49: 21, 50: 20, 51: 20}
MIOLO = [(x, y, _g[y, x]) for y, x1 in FIM.items() for x in range(x1 + 1) if _g[y, x] in 'bs']
def rabo(g, k=0.0, alto=0.0, dx=0, dy=0):
    """k: -1 a 1, a ponta vai e volta; alto: quanto ela sobe a mais que no desenho. A raiz (x 24) fica parada e o meio acompanha"""
    m = np.zeros(g.shape, bool); peso = lambda x: min(1, max(0, (24 - x) / 14)) ** 1.25
    sobe, vai = 1.5 * (alto - 1.2) + abs(k) * .5, 1.6 * k; col = {}
    for x, y, c in MIOLO: col.setdefault(x, []).append((y, c))
    a = [x + round(vai * peso(x)) for x in range(26)]
    for px in range(min(a), 26):                                   # coluna por coluna: repete ou pula uma no meio, nunca abre buraco
        x = min(range(26), key=lambda q: abs(a[q] - px))
        for y, c in col.get(x, []):
            xx, yy = px + 4 + dx + DX, y + 2 + dy - round(sobe * peso(x)) + DY
            if 0 <= xx < W and 0 <= yy < H: g[yy, xx] = c; m[yy, xx] = True
    q = np.pad(m, 1); borda = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~m; borda &= ~((X > 22 + dx) & (Y > 45 + dy) & (Y < 49 + dy)); g[borda] = 'o'   # na raiz ele nasce do corpo, sem risco
L.rabo = rabo
# as pernas dele no desenho: a esquerda inteira na sombra, a direita com a sombra do lado de dentro
_perna = L.perna
def perna(g, lado, *a, **k):
    t = L.vazio(); _perna(t, lado, *a, **k)
    if lado < 0: t[t == 'b'] = 's'
    else:
        t[t == 's'] = 'b'
        for y in np.where((t != '.').any(1))[0]:
            xs = np.where(t[y] == 'b')[0]
            if len(xs) and not (t[y] == 'r').any(): t[y, xs[:2]] = 's'
    g[t != '.'] = t[t != '.']
L.perna = perna

def corta(g, larg=72, alt=72, pe=68):
    o = np.full((alt, larg), '.'); y0, x0 = pe - L.CHAO, larg // 2 - L.CX; ys, xs = np.where(g != '.'); yy, xx = ys + y0, xs + x0; k = (yy >= 0) & (yy < alt) & (xx >= 0) & (xx < larg)
    if not k.all(): print('  aviso: saiu do quadro', int((~k).sum()))
    o[yy[k], xx[k]] = g[ys[k], xs[k]]; return o
qs = [corta(g) for g in [L.corre(q) for q in range(8)] + [L.anda(q) for q in range(8)] + [L.para(q) for q in range(8)]]
im = L.pinta(np.concatenate(qs, 1)); im.save(os.path.join(dc.SPR, 'chaz_costas_anda.png'), optimize=True); print('ok', im.size)
if len(sys.argv) > 1:
    k = 3; o = Image.new('RGBA', (72 * 8 * k, 72 * 4 * k), (110, 110, 130, 255))
    for i in range(24): q = im.crop((i * 72, 0, i * 72 + 72, 72)).resize((72 * k, 72 * k), 0); o.paste(q, (i % 8 * 72 * k, i // 8 * 72 * k), q)
    v = Image.open(os.path.join(dc.SPR, 'chaz_costas.png')).convert('RGBA'); v = v.resize((v.width * k, v.height * k), 0); o.paste(v, (0, 72 * 3 * k), v); o.save(sys.argv[1])
