#!/usr/bin/env python3
"""O LM de costas, em cima do desenho do Gemini (LM, 24/12/2026: "Troque o de costas para a versao do Gemini, so que animada").
O Gemini fez o Chaz de costas (assets/gemini/costas/chaz_costas_gemini.jpg) e os dois "sao quase iguais" (LM, 23/12): a cabeca, as orelhas,
a nuca, o tronco, os bracos e as pernas saem de la, ponto por ponto (desenhar_costas.py le a grade). Do LM de frente (lm_parado.png) vem o que e dele:
o cabelo, os tufos do lado da cabeca, a largura, a paleta e o rabo liso de ponta fina.
Cada pedaco e uma camada; quadro() monta uma pose. Quem usa: desenhar_lm_costas.py (parado, andando, correndo e as outras folhas de costas).
Medidas: as do quadro de frente, 52x64, pe em y = 61; a tela aqui tem folga em volta (DX, DY)."""
import math, os
import numpy as np
from PIL import Image, ImageDraw
import desenhar_costas as dc

SPR = dc.SPR
PAL = {'o': (16, 10, 21), 'b': (56, 39, 47), 's': (37, 26, 32), 'r': (118, 88, 100)}   # contorno, pelo, sombra: as de lm_parado.png; r: a almofada da pata, a rosa dele na sombra
W, H, DX, DY = 84, 82, 10, 14          # a tela de trabalho e a folga; o centro do corpo fica em x = 30 + DX, o pe em y = 61 + DY
CX, CHAO = 30 + DX, 61 + DY

def vazio(): return np.full((H, W), '.')
def _frente():
    im = Image.open(os.path.join(SPR, 'lm_parado.png')).convert('RGBA').crop((0, 0, 52, 64)); a = np.array(im).astype(int); s = a[..., :3].sum(-1)
    return np.where(a[..., 3] == 0, '.', np.where(s < 70, 'o', np.where(s < 115, 's', 'b')))
def risca(g, letra, *trechos):
    """(y, x0, x1) nas medidas do quadro de frente"""
    for y, a, b in trechos: g[y + DY, a + DX:b + DX + 1] = letra

# ---------- a cabeca ----------
def _cabeca():
    gem = np.delete(dc.retoca('chaz', dc.base('chaz'))[:32], [20, 25, 30], 1); fr = _frente(); g = vazio()   # 3 colunas do meio a menos: a cabeca do LM tem 42 de largura
    for y in range(17, 32): g[y + 3 + DY, 6 + DX:6 + DX + gem.shape[1]] = gem[y]
    for y in range(3, 20):                       # o topo e o dele: cabelo e tufos, sem a marca da testa
        l = fr[y].copy(); xs = np.where(l != '.')[0]; g[y + DY, DX:DX + 52] = l
    return g
CAB = _cabeca()

# a orelha de la, sem a franja do Chaz: uma linha so, lisa como a do LM
for _y in range(20, 32): risca(CAB, 'b', (_y, 37, 43))
risca(CAB, 'o', (19, 41, 41), (20, 42, 42), (21, 42, 42), (22, 42, 42), (23, 42, 42), (24, 42, 42), (25, 42, 42), (26, 42, 42), (27, 42, 42), (28, 41, 42), (29, 41, 42), (30, 40, 42), (31, 38, 41))
risca(CAB, 's', *[(y, 43, 43) for y in range(20, 31)], (27, 41, 41), (28, 40, 40), (29, 39, 40), (30, 37, 39), (31, 35, 37)); CAB[18 + DY, 25 + DX:27 + DX] = 'b'; CAB[19 + DY, 23 + DX:25 + DX] = 'b'
risca(CAB, 'o', (19, 21, 21), (18, 22, 22)); risca(CAB, 'b', (19, 25, 26), (19, 22, 24))
risca(CAB, 's', *[(y, 43, 45) for y in range(22, 30)], (21, 43, 44)); risca(CAB, 'o', (30, 40, 42), (29, 41, 42), (28, 42, 42)); risca(CAB, 's', (27, 41, 41), (28, 40, 41), (26, 41, 41), (31, 42, 43)); risca(CAB, 'o', (31, 38, 41), (31, 42, 43))
for _y, _x in ((20, 41), (21, 41), (22, 41), (23, 41)): risca(CAB, 'b', (_y, _x, _x))
Y_, X_ = np.mgrid[0:H, 0:W]; Y_ -= DY; X_ -= DX
M_ESQ = (CAB != '.') & (Y_ >= 19) & (X_ <= np.where(Y_ >= 29, 19, 21)); M_DIR = (CAB != '.') & (Y_ >= 20) & (X_ >= np.where(Y_ >= 30, 41, 42))
def _cranio():
    """a cabeca sem as orelhas, com pelo no lugar delas: quando a orelha balanca, e isso que aparece"""
    g = CAB.copy(); g[M_ESQ | M_DIR] = '.'
    for y in range(19, 31):
        a, b = 17 + max(0, y - 26), 45 - max(0, y - 25); m = (g[y + DY] == '.') & (X_[0] >= a) & (X_[0] <= b); g[y + DY][m] = 's' if y > 27 else 'b'
    return g
CRANIO = _cranio()

# ---------- o corpo (24/12: as linhas do desenho do Gemini, na cor do LM) ----------
def bloco(x0, y0, linhas):
    return [(x0, y0 + i, l) for i, l in enumerate(linhas)]
def poe(g, bl, dx=0, dy=0):
    """cola um bloco; espaco e vazio"""
    for x0, y, l in bl:
        for i, c in enumerate(l):
            X, Yy = x0 + i + dx + DX, y + dy + DY
            if c != ' ' and 0 <= X < W and 0 <= Yy < H: g[Yy, X] = c
TRONCO = bloco(20, 34, [
    '    ossssssssssso    ',
    '   ossssssssssssso   ',
    '  obbbbbbbbbbbbbbso  ',
    '  obbbbbbbbbbbbbbbo  ',
    ' obbbbbbbbbbbbbbbbbo ',
    ' obbbbbbbbbbbbbbbbbo ',
    ' obbbbbbbbbbbbbbbbbo ',
    ' obbbbbbbbbbbbbbbbbo ',
    ' obbbbbbbbbbbbbbbbbo ',
    'obbbbbbbbbbbbbbbbbbso',
    'obbbbbbbbbbbbbbbbbbso',
    'obbbbbbbbbbbbbbbbbbso',
    'obbbbbbbbbbbbbbbbbbso',
    'obbbbbbbbbbbbbbbbbsso',
    'obbbbbbbbbbbbbbbbbsso',
    'osbbbbbbbbbbbbbbbssso',
    ' osssbbbbbssbbbsssso ',
])
# braco direito (o esquerdo e o espelho): 0 solto, 1 indo pra frente (mais curto, a pata some um pouco), 2 vindo pra tras (mais comprido, a pata aberta)
BRACO = bloco(37, 37, [
    ' oo    ',
    'obbo   ',
    'obbbo  ',
    'obbbbo ',
    'osbbbo ',
    'osbbbo ',
    'oosbbbo',
    ' osbbbo',
    ' osbbbo',
    ' osbbbo',
    ' ossbbo',
    '  osso ',
    '   oo  ',
])
def braco(g, lado, f, dx=0, dy=0, abre=0):
    """f: -2 (foi pra frente: encurta) a 2 (veio pra tras: estica). abre: quanto a pata sai pro lado"""
    ls = [l for _, _, l in BRACO]; meio = 7
    if f < 0: ls = ls[:meio + f] + ls[meio:]
    elif f > 0: ls = ls[:meio + 1] + [ls[meio + 1]] * f + ls[meio + 1:]
    n = len(ls)
    for i, l in enumerate(ls):
        d = round(abre * max(0, i - 3) / max(1, n - 4))
        for k, c in enumerate(l):
            if c == ' ': continue
            x = 37 + k + d; x = x if lado > 0 else 60 - x; X, Yy = x + dx + DX, 37 + i + dy + DY
            if lado < 0 and c == 's': c = 'b' if k < 3 else 's'
            if 0 <= X < W and 0 <= Yy < H: g[Yy, X] = c
COXA = 'obbbbbbso'
PE = {
    'chao': ['obbbbbbsoo ', 'obbbbbbbbso', 'obbbbbbbbbo', 'obbbbbbbbso', 'osbbbbbbsso', ' ooooooooo '],
    'ponta': ['obbbbbbsoo ', 'obbbbbbbbo ', 'obbbbbbbbo ', 'osbrrrrbso ', 'osbrrrrbso ', ' osbbbbso  ', '  oooooo   '],
    'sola': ['  ooooooo  ', ' obbbbbbbo ', 'obbrrrrbbso', 'obbrrrrbbso', 'obbbrrbbbso', 'obbbbbbbbso', ' obrbrbrso ', ' osbbbbsso ', '  ooooooo  '],
}
def perna(g, lado, sobe=0, pe='chao', dx=0, quadril=50):
    """uma perna vista de tras. sobe: quanto o pe sai do chao; a coxa vai do quadril ate o pe"""
    p = PE[pe]; topo = 61 - sobe - len(p) + 1
    def linha(l, y, dx_=0):
        for k, c in enumerate(l):
            if c == ' ': continue
            x = 31 + k + dx_; x = x if lado > 0 else 60 - x; X, Yy = x + dx + DX, y + DY
            if 0 <= X < W and 0 <= Yy < H: g[Yy, X] = c
    for y in range(quadril - 2, topo): linha(COXA, y)
    for i, l in enumerate(p): linha(l, topo + i)
def tubo(g, pts, solto=None, sombra=1):
    """o rabo: um tubo que afina, com contorno de 1 ponto e a sombra embaixo. pts: (x, y, raio), da raiz pra ponta. solto: raio em volta da raiz onde nao tem contorno (nasce do corpo)"""
    P_ = []; n = 60
    for k in range(n + 1):      # Catmull-Rom
        t = k / n * (len(pts) - 1); i = min(int(t), len(pts) - 2); f = t - i; a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        P_.append([0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3) for j in range(3)])
    P_ = np.array(P_); d = np.sqrt((X_[..., None] - P_[:, 0]) ** 2 + (Y_[..., None] - P_[:, 1]) ** 2) - P_[:, 2]; m = d.min(-1) <= 0
    q = np.pad(m, 1); borda = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~m
    if solto: borda &= ~((X_ - pts[0][0]) ** 2 + (Y_ - pts[0][1]) ** 2 < solto ** 2)
    g[borda] = 'o'; g[m] = 'b'
    if sombra: baixo = m & (~q[2:, 1:-1] | ~np.pad(m, 2)[4:, 2:-2]); g[baixo] = 's'
RABO0 = [(28.5, 47.2, 2.4), (22.5, 49.6, 3.3), (16, 49.0, 3.4), (10.8, 45.6, 2.6), (7.8, 41.2, .5)]
def rabo(g, k=0.0, alto=0.0, dx=0, dy=0):
    """k: -1 a 1, pra que lado a ponta esta (a raiz fica parada); alto: quanto a ponta sobe"""
    pts = [(x + dx + k * a, y + dy - alto * a * .8 + abs(k) * a * .25, r) for (x, y, r), a in zip(RABO0, (0, .5, 1.6, 3.0, 4.6))]; tubo(g, pts, 4.6)
def orelha(g, m, lado, abre, dx, dy):
    """a orelha gira pela raiz: cada linha sai um pouco mais que a de cima; bem aberta, a ponta levanta"""
    ys = np.where(m.any(1))[0]; y0, n = ys.min(), len(ys); corta = 1 if abre >= 2 else 0
    for i, y in enumerate(ys):
        if corta and i == n // 2: continue
        d = round(lado * abre * i / n); yy = y + dy - (corta if i > n // 2 else 0); xs = np.where(m[y])[0]
        for x in xs:
            X = x + d + dx
            if 0 <= X < W and 0 <= yy < H: g[yy, X] = CAB[y, x]
def cabeca(g, dx=0, dy=0, oe=0, od=0):
    ys, xs = np.where(CRANIO != '.'); k = (ys + dy >= 0) & (ys + dy < H); g[ys[k] + dy, xs[k] + dx] = CRANIO[ys[k], xs[k]]
    orelha(g, M_ESQ, -1, oe, dx, dy); orelha(g, M_DIR, 1, od, dx, dy)
def quadro(corpo=(0, 0), cab=(0, 0), pe=((0, 'chao', 0), (0, 'chao', 0)), br=(0, 0), abre=(0, 0), rab=(0, 0), orl=(0, 0), partes='pbtrc', antes=None, atras=None):
    """monta uma pose. cab soma com corpo. partes: p pernas, t tronco, b bracos, r rabo, c cabeca. antes(g): o que vai por cima do tronco e por baixo da cabeca; atras(g): por tras do tronco"""
    g = vazio(); cx, cy = corpo
    if 'p' in partes:      # a perna que esta mais longe primeiro
        for lado, (s, k, d) in sorted(zip((-1, 1), pe), key=lambda v: 99 if v[1][1] != 'chao' else -v[1][0]):
            if k != 'sola': perna(g, lado, s, k, d, 50 + cy)
    if atras: atras(g, cx, cy)
    if 't' in partes: poe(g, TRONCO, cx, cy)
    if 'p' in partes:      # o pe que subiu pra tras esta mais perto da camera que o corpo
        for lado, (s, k, d) in zip((-1, 1), pe):
            if k == 'sola': perna(g, lado, s, k, d, 50 + cy)
    if 'b' in partes:
        for lado, f, a in zip((-1, 1), br, abre):
            if f is not None: braco(g, lado, f, cx, cy, a)
    if antes: antes(g, cx, cy)
    if 'r' in partes: rabo(g, rab[0], rab[1], cx, cy)
    if 'c' in partes: cabeca(g, cx + cab[0], cy + cab[1], *orl)
    fora = g == '.'; q = np.pad(~fora & (g != 'o') & np.isin(g, ['b', 's', 'r']), 1); g[fora & (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:])] = 'o'   # pelo nunca encosta no fundo sem contorno
    return g

def membro(g, pts, raios, cor='b', sombra=1):
    """braco ou perna dobrada: linha grossa com contorno de 1 ponto e sombra embaixo. pts nas medidas do quadro de frente"""
    m = np.zeros(g.shape, bool)
    for (x0, y0), (x1, y1), r0, r1 in zip(pts, pts[1:], raios, raios[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for k in range(n + 1): t = k / n; m |= (X_ - x0 - (x1 - x0) * t) ** 2 + (Y_ - y0 - (y1 - y0) * t) ** 2 <= (r0 + (r1 - r0) * t) ** 2 + .3
    contorna(g, m); g[m] = cor
    if sombra and cor == 'b': q = np.pad(m, 1); g[m & ~q[2:, 1:-1]] = 's'
def contorna(g, m): q = np.pad(m, 1); g[(q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~m] = 'o'
_p = np.array(Image.open(os.path.join(dc.RAIZ, 'assets/cutscene8b/lmPega.png')).convert('RGBA').crop((3, 86, 17, 95)).transpose(Image.FLIP_TOP_BOTTOM)).astype(int); _s = _p[..., :3].sum(-1)
PATA = np.where(_p[..., 3] == 0, '.', np.where(_s < 70, 'o', np.where(_s < 115, 's', np.where(_s < 200, 'b', 'r'))))     # 14x9, os dedos pra cima
def pata(g, x, y, baixo=False):
    p = PATA[::-1] if baixo else PATA; ys, xs = np.where(p != '.'); yy, xx = ys + round(y) - 4 + DY, xs + round(x) - 7 + DX; k = (yy >= 0) & (yy < H) & (xx >= 0) & (xx < W); g[yy[k], xx[k]] = p[ys[k], xs[k]]
def mao(lado, x, y):
    """um braco levantado (pra usar em atras=): sai do ombro, abre o cotovelo e a pata aberta fica em (x, y)"""
    def f(g, cx, cy):
        baixo = y > 30; ombro, cot = (30 + lado * 8.5 + cx, 39.5 + cy), (30 + lado * 19 + (x - 30 - lado * 22) * .5, y - 4 if baixo else max(y + 9, 31))
        membro(g, [ombro, cot, (x, y + (-3 if baixo else 4))], [3, 3, 2.9]); pata(g, x, y, baixo)
    return f

# ---------- a escopeta nas patas (as pecas e as cores de sistemas/armas_arte.js) ----------
PAL.update({k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for k, v in {'W': '#7e4a25', 'L': '#b37339', 'D': '#4c2a16', 'k': '#272b36', 'm': '#4d5564', 'l': '#848fa1', 'h': '#d5dde8'}.items()})
def massa(pts, z=8):
    im = Image.new('L', (W * z, H * z), 0); ImageDraw.Draw(im).polygon([((x + DX) * z, (y + DY) * z) for x, y in pts], fill=255); return np.array(im.resize((W, H), Image.BOX)) > 127
ARMA = [('W', [(-9, .5), (-3, -2.8), (1, -3.2), (1.6, .6), (-3, 1.6), (-8, 5)]), ('L', [(-8.6, .4), (-3, -2.8), (1, -3.2), (1, -2), (-3, -1.5), (-8, 1.8)]), ('D', [(-8.4, 3.6), (-3, .8), (1, 0), (1.6, .8), (-3, 1.9), (-8, 5)]),
        ('m', [(.6, -3.4), (6, -4.4), (6.4, -.6), (1.4, .8)]), ('l', [(.6, -3.4), (6, -4.4), (6.1, -3.4), (.8, -2.3)]), ('k', [(2, -1.2), (5, -1.9), (5.2, -.7), (2.2, 0)]),
        ('m', [(6, -4.2), (15, -5.2), (15.2, -3.2), (6.2, -1.6)]), ('h', [(6, -4.3), (15, -5.3), (15, -4.5), (6, -3.4)]),
        ('W', [(7.6, -2.2), (12, -3), (12.2, -1), (7.8, .2)]), ('D', [(7.6, -.6), (12, -1.5), (12.2, -.9), (7.8, .3)]), ('k', [(14.4, -5.4), (16, -5.6), (16.2, -3), (14.6, -2.9)])]
def escopeta(ang, sobe=0, bomba=0):
    """pra usar em antes=: a arma aponta pra dentro da tela e gira em volta do punho; o braco direito vai do ombro ao cotovelo aberto e volta. bomba: quanto a pata esquerda puxou"""
    def f(g, dx, dy):
        cx, cy = 49 + dx, 38 + dy - sobe; s, c = math.sin(ang), math.cos(ang); G = lambda x, y: (cx + x * c - y * s, cy + x * s + y * c)
        membro(g, [G(9.4 - bomba, .2), G(11 - bomba, -.2)], [2, 2], 's'); m = np.zeros(g.shape, bool); ps = [(k, massa([G(x - (bomba if k in 'WD' and x > 7 else 0), y) for x, y in pts])) for k, pts in ARMA]
        for _, q in ps: m |= q
        contorna(g, m)
        for k, q in ps: g[q] = k
        membro(g, [(39 + dx, 40 + dy), (50.5 + dx, 46.5 + dy - sobe * .5) if ang < .5 else (49.5 + dx, 47 + dy), G(1.5, 1.6)], [2.8, 2.8, 2.7])
    return f

# ---------- os movimentos ----------
# cada pe, no passo (quadros 0 a 7): pousa la na frente (mais longe = 2 pontos acima), vem vindo, apoia atras, tira o calcanhar, mostra a sola, passa e vai
PASSO = [(2, 'chao', 0), (1, 'chao', 0), (0, 'chao', 0), (0, 'chao', 0), (1, 'ponta', 0), (3, 'ponta', 0), (5, 'chao', 0), (4, 'chao', 0)]
def anda(q, **k):
    a = 2 * math.pi * q / 8; e, d = PASSO[(q + 4) % 8], PASSO[q % 8]; s = [0, 1, 0, -1, 0, 1, 0, -1][q]; lado = round(math.sin(a + .6))   # o corpo desce quando o pe pousa, sobe quando um passa pelo outro, e vai pro lado de quem segura o peso
    b = [-2, -1, 0, 1, 2, 1, 0, -1][q]                                                                      # o braco vai junto com a perna do outro lado
    return quadro(**{**dict(corpo=(lado, s), cab=(0, [0, 0, 1, 0, 0, 0, 1, 0][q]), pe=(e, d), br=(b, -b), abre=(max(0, b) * .5, max(0, -b) * .5), rab=(math.sin(a - .7), 1.5 + .8 * math.cos(2 * a)), orl=([0, 0, 1, 1, 0, 0, 1, 1][q],) * 2), **k})
# correndo: 0 e 4 os dois pes perto do chao; 1 a 3 o pe esquerdo sobe atras, 5 a 7 o direito (a mesma ordem da folha antiga: a Cena 8B e o LM mancando contam com ela)
CORRE = [(2, 'ponta'), (5, 'sola'), (8, 'sola'), (4, 'sola')]
def corre(q, **kw):
    k = q % 4; s, tp = CORRE[k]; sobe = (s, tp, 0); chao = (1, 'ponta', 0) if k == 2 else (0, 'chao', 0); esq = q < 4
    cy = [1, 0, -2, -1][k]; lado = [0, 1, 1, 1][k] * (1 if esq else -1); t = 2 * math.pi * q / 8
    f = [(-2, -2), (-1, -3), (-1, -4), (-1, -3)][k]; ab = [(1, 1), (2, 0), (2, 0), (2, 0)][k]                          # os bracos dobrados: o cotovelo que veio pra tras abre, o outro some na frente do corpo
    if esq: f, ab = f[::-1], ab[::-1]
    return quadro(**{**dict(corpo=(lado, cy), cab=(0, [0, 1, 0, 0][k]), pe=(sobe, chao) if esq else (chao, sobe), br=f, abre=ab, rab=(-math.sin(t), 1.1 + [0, .3, .5, .2][k]), orl=([0, 1, 2, 2][k],) * 2), **kw})
def para(q, **k):
    """parado: respira, e o rabo vai e volta devagar"""
    a = 2 * math.pi * q / 8; r = [0, 0, 0, 1, 1, 1, 1, 0][q]
    return quadro(**{**dict(corpo=(0, r), cab=(0, [0, 0, 0, 0, 0, 0, -1, 0][q]), rab=(math.sin(a) * .9, .6 + .6 * math.cos(a)), orl=([0, 0, 0, 0, 1, 1, 0, 0][q],) * 2), **k})

def mostra(g, k=10, fundo=(96, 130, 110)):
    a = np.zeros(g.shape + (4,), np.uint8); a[...] = fundo + (255,)
    for l, c in PAL.items(): a[g == l] = c + (255,)
    im = Image.fromarray(a); return im.resize((im.width * k, im.height * k), 0)
def pinta(g):
    a = np.zeros(g.shape + (4,), np.uint8)
    for l, c in PAL.items(): a[g == l] = c + (255,)
    return Image.fromarray(a)
def texto(g):
    print('   ' + ''.join(str((x - DX) // 10 % 10) if (x - DX) % 10 == 0 else ' ' for x in range(W)))
    for y in range(H):
        if (g[y] != '.').any(): print('%2d ' % (y - DY) + ''.join(g[y]))
if __name__ == '__main__':
    import sys
    texto(quadro()); mostra(quadro(), 12).save(sys.argv[1])
