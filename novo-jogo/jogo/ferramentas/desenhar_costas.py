#!/usr/bin/env python3
"""Chaz, Rilley e Frankie de costas (assets/sprites/<nome>_costas.png), a partir dos desenhos que o LM mandou fazer no Gemini
(assets/gemini/costas/*.jpg, 23/12/2026). O desenho e o deles; aqui ele vira sprite do jogo:
  1. acha a grade de pixels do JPEG e le uma cor por pixel;
  2. troca cada cor pela cor EXATA da folha do personagem (o azul do Chaz veio errado: so a cor muda, o desenho dele fica);
  3. passa pro tamanho do jogo (a mesma altura do sprite de frente) sem suavizar, e refaz o contorno de 1 px;
  4. retoques a mao, pixel a pixel (RETOQUE), e o rabo da Frankie mais cheio, do mesmo tamanho e felpa do sprite de frente;
  5. anda: 4 quadros montados do parado em camadas (pernas, tronco, bracos, rabo, cabeca), e mais um com a cabeca pra tras.
Folha: 6 quadros de 64x64 (0 parado, 1 a 4 andando, 5 olhando pra cima), pe na linha 62. Uso: python3 ferramentas/desenhar_costas.py [--nativo PASTA]"""
import os, sys
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
SPR = os.path.join(RAIZ, 'assets/sprites'); GEM = os.path.join(RAIZ, 'assets/gemini/costas')
L, A, PE = 64, 64, 63
# o = contorno, b = pelo, s = sombra, e os claros da Frankie. As cores sao lidas de <nome>_parado.png (conferidas em cores())
PAL = {
    'chaz': {'o': (14, 10, 34), 'b': (40, 48, 218), 's': (26, 28, 150)},
    'rilley': {'o': (28, 6, 12), 'b': (124, 20, 36), 's': (86, 12, 28)},
    'frankie': {'o': (18, 3, 15), 'b': (189, 64, 31), 's': (134, 39, 28), 'w': (239, 232, 215), 'c': (216, 204, 190)},
}
# grade do JPEG: tamanho do pixel e fase; e as cores que o Gemini usou, na mesma letra
GRADE = {'chaz': (13.98, 0.0, 13.985, 13.5), 'rilley': (11.45, 10.5, 11.45, 10.5), 'frankie': (11.45, 10.5, 11.45, 10.5)}
VEIO = {
    'chaz': {'o': (18, 20, 40), 'b': (38, 88, 218), 's': (44, 44, 142)},
    'rilley': {'o': (28, 4, 12), 'b': (130, 16, 32), 's': (88, 8, 26)},
    'frankie': {'o': (24, 6, 18), 'b': (190, 60, 28), 's': (136, 38, 22), 'w': (242, 234, 218), 'c': (220, 204, 192)},
}
ALTURA = {'chaz': 60, 'rilley': 62, 'frankie': 56}   # a do sprite de frente

def cores(nome):
    im = np.array(Image.open(os.path.join(SPR, nome + '_parado.png')).convert('RGBA').crop((0, 0, 52, 64))); tem = {tuple(int(v) for v in p[:3]) for p in im.reshape(-1, 4) if p[3]}
    for k, c in PAL[nome].items(): assert c in tem, (nome, k, c, 'nao esta na folha de frente')

def nativo(nome):
    """le uma letra por pixel do desenho: a cor mais comum do miolo de cada quadradinho"""
    im = np.array(Image.open(os.path.join(GEM, nome + '_costas_gemini.jpg')).convert('RGB')).astype(int); h, w = im.shape[:2]; px, fx, py, fy = GRADE[nome]
    letras = list(VEIO[nome]) + ['.']; ref = np.array([VEIO[nome][k] for k in VEIO[nome]] + [(0, 255, 0)]); linhas = []
    for j in range(int((h - fy) / py)):
        l = ''
        for i in range(int((w - fx) / px)):
            x, y = fx + (i + 0.5) * px, fy + (j + 0.5) * py; q = im[int(y - py * 0.28):int(y + py * 0.28) + 1, int(x - px * 0.28):int(x + px * 0.28) + 1].reshape(-1, 3)
            d = ((q[:, None] - ref[None]) ** 2).sum(-1).argmin(1); l += letras[np.bincount(d, minlength=len(letras)).argmax()]
        linhas.append(l)
    g = np.array([list(l) for l in linhas]); ys, xs = np.where(g != '.'); return g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def dobra(g):
    """Scale2x: dobra sem inventar cor, arredondando a escadinha das diagonais"""
    p = np.pad(g, 1, mode='edge'); C, U, D, E, R = p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]; o = np.empty((g.shape[0] * 2, g.shape[1] * 2), g.dtype)
    o[::2, ::2] = np.where((E == U) & (E != D) & (U != R), U, C); o[::2, 1::2] = np.where((U == R) & (U != E) & (R != D), R, C)
    o[1::2, ::2] = np.where((D == E) & (D != R) & (E != U), E, C); o[1::2, 1::2] = np.where((R == D) & (R != U) & (D != E), D, C); return o

def tirar_contorno(g):
    """o contorno de fora sai (ele e refeito no tamanho certo); os riscos de dentro ficam"""
    g = g.copy(); fora = np.pad(g == '.', 1, constant_values=True); viz = fora[:-2, 1:-1] | fora[2:, 1:-1] | fora[1:-1, :-2] | fora[1:-1, 2:]; g[(g == 'o') & viz] = '.'; return g

def reduz(g, escala, H, W):
    """cada pixel novo fica com a letra que mais ocupa a area dele; risco escuro ganha empate, pra linha fina nao sumir"""
    f = 8; b = dobra(dobra(dobra(g))); h, w = b.shape; k = f / escala; o = np.full((H, W), '.')
    peso = {'o': 1.35, '.': 1.0}
    for y in range(H):
        for x in range(W):
            y0, y1, x0, x1 = int(y * k), int(min(h, (y + 1) * k)), int(x * k), int(min(w, (x + 1) * k))
            if y0 >= h or x0 >= w or y1 <= y0 or x1 <= x0: continue
            v, n = np.unique(b[y0:y1, x0:x1], return_counts=True); o[y, x] = v[max(range(len(v)), key=lambda i: n[i] * peso.get(str(v[i]), 1.0))]
    return o

def contornar(g):
    d = g != '.'; p = np.pad(d, 1); viz = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]; g = g.copy(); g[~d & viz] = 'o'; return g

def base(nome):
    n = tirar_contorno(nativo(nome)); ys, xs = np.where(n != '.'); n = n[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; e = (ALTURA[nome] - 2) / n.shape[0]
    r = reduz(n, e, ALTURA[nome] - 2, int(np.ceil(n.shape[1] * e))); r = np.pad(r, 1, constant_values='.'); return contornar(r)

# retoques a mao no sprite ja do tamanho do jogo: (letra, y, x0, x1). Coordenadas do quadro sem folga
RETOQUE = {
    'chaz': [('s', 32, 20, 32), ('o', 32, 18, 19), ('o', 32, 33, 34), ('s', 50, 18, 18), ('o', 31, 18, 21), ('s', 31, 22, 29)],
    'rilley': [('.', 28, 4, 4)],
    'frankie': [('w', 2, 21, 26), ('b', 2, 19, 20), ('b', 2, 27, 28)],
}
# o rabo da Frankie, linha por linha (y: trechos x0-x1): da mesma altura do rabo dela de frente, com os tufos na borda de baixo
RABO_FRANKIE = {35: [(6, 6)], 36: [(5, 7), (9, 9)], 37: [(5, 10)], 38: [(4, 11)], 39: [(4, 13), (22, 23)], 40: [(3, 15), (20, 24)], 41: [(3, 24)], 42: [(4, 24)], 43: [(4, 24)], 44: [(3, 23)], 45: [(4, 23)], 46: [(5, 22)],
                47: [(5, 21)], 48: [(6, 21)], 49: [(7, 19)], 50: [(8, 12), (14, 17)], 51: [(10, 11)]}
SOMBRA_RABO = [(3, 44), (4, 45), (5, 46), (5, 47), (6, 47), (6, 48), (7, 48), (7, 49), (8, 49), (8, 50), (9, 50), (10, 50), (11, 50), (10, 51), (11, 51), (12, 50), (12, 49), (13, 49), (14, 49), (14, 50), (15, 50), (16, 50), (17, 50), (17, 49), (18, 49), (19, 49), (19, 48), (20, 48), (21, 48),
               (20, 47), (21, 47), (21, 46), (22, 46), (22, 45), (23, 45), (23, 44), (23, 43), (24, 43), (24, 42), (24, 41), (9, 45), (10, 46), (10, 47), (15, 46), (16, 47), (16, 48), (6, 42), (7, 43)]
def retoca(nome, g):
    for k, y, a, b in RETOQUE[nome]: g[y, a:b + 1] = k
    if nome == 'frankie':
        # sai o rabo fino: o que ele tapava vira pelo claro (corpo e perna) ou nada
        velho = [(x, y) for y in range(37, 50) for x in range(4, 26) if g[y, x] in 'bso' and (x < 13 or y < 48) and not (x > 21 and y > 44)]
        for x, y in velho:
            dentro = (13 <= x <= 25 and y <= 41) or (17 <= x <= 25 and y <= 46) or (16 <= x <= 20 and y >= 46); g[y, x] = 'w' if dentro else '.'
        for y in range(36, 42): g[y, 12 if y > 38 else 13] = 'o'
        for y in range(37, 47): g[y, 17] = 'o' if y < 43 else g[y, 17]   # o risco do braco
        g[42, 13:17] = 'o'; g[43:47, 16] = 'o'; g[41, 13] = 'o'
        r = np.full(g.shape, '.')
        for y, tr in RABO_FRANKIE.items():
            for a, b in tr: r[y, a:b + 1] = 'b'
        for x, y in SOMBRA_RABO: r[y, x] = 's'
        d = r != '.'; p = np.pad(d, 1); viz = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~d; viz[:41, 22:] = False   # na raiz ele nasce do corpo, sem risco
        g[viz] = 'o'; g[d] = r[d]
    return g

# pra andar. PERNA: x0, x1, de que linha pra baixo ela e perna, e uma linha limpa (a coxa) que se repete ou some quando ela estica ou encolhe.
# BRACO: x0, x1, a linha do cotovelo (e ela que some quando o braco vai pra frente) e a ultima linha da pata
PERNA = {'chaz': ((12, 24, 51, 53), (27, 40, 50, 52)), 'rilley': ((12, 23, 51, 55), (24, 35, 51, 53)), 'frankie': ((13, 23, 46, 52), (24, 34, 45, 48))}
BRACO = {'chaz': (None, (36, 42, 41, 49)), 'rilley': ((10, 17, 41, 47), (31, 38, 41, 48)), 'frankie': ((12, 16, 37, 40), (31, 37, 37, 44))}
CABECA = {'chaz': 31, 'rilley': 34, 'frankie': 29}
def rabo_de(nome, g):
    m = np.zeros(g.shape, bool)
    if nome == 'frankie':
        for y, tr in RABO_FRANKIE.items():
            for a, b in tr: m[y, a:b + 1] = True
        p = np.pad(m, 1); m |= (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
    else:   # o rabo e o que esta a esquerda da perna, mais o arco que cruza na frente dela
        lim = {'chaz': lambda x, y: y >= 37 and (x < 12 or (y >= 44 and y <= 53 and x <= 26 - (y > 49) * (y - 49) * 2 and x >= y - 42)), 'rilley': lambda x, y: y >= 35 and (x < 10 or (y >= 43 and y <= 54 and x <= 24 - max(0, y - 47) * 1.3 and x >= 8 and (y > 47 or x > 17)))}[nome]
        for y in range(g.shape[0]):
            for x in range(g.shape[1]): m[y, x] = g[y, x] != '.' and lim(x, y)
    return m

def andar(nome, g, esq, dir_, corpo, be=0, bd=0, nuca=0):
    """monta um quadro: quanto cada pe, o corpo e a cabeca sobem (px, negativo = pra cima). be, bd: 1 encurta aquele braco (foi pra frente).
    Nada desliza solto: perna e braco encolhem ou esticam tirando ou repetindo linhas, entao nunca abre buraco"""
    H, W = g.shape; o = np.full((H + 8, W), '.'); rab = rabo_de(nome, g); g = g.copy(); limpo = g.copy()
    def cola(src, m, dy):
        ys, xs = np.where(m & (src != '.')); yy = ys + 4 + dy; k = (yy >= 0) & (yy < H + 8); o[yy[k], xs[k]] = src[ys[k], xs[k]]
    Y, X = np.mgrid[0:H, 0:W]; perna = np.zeros(g.shape, bool)
    for (x0, x1, y0, yc), dy in zip(PERNA[nome], (esq, dir_)):
        m = (X >= x0) & (X <= x1) & (Y >= y0) & ~rab; perna |= m; coxa = g[yc, x0:x1 + 1]
        for y in range(y0 - 3 + corpo, yc + dy): o[y + 4, x0:x1 + 1] = np.where(coxa != '.', coxa, o[y + 4, x0:x1 + 1])
        cola(g, m & (Y >= yc), dy)
    for br, enc in zip(BRACO[nome], (be, bd)):   # o braco que foi pra frente fica uma linha mais curto
        if not br or not enc: continue
        x0, x1, yc, yf = br; m = ~rab[yc:yf + 2, x0:x1 + 1]; b = limpo[yc:yf + 2, x0:x1 + 1]; c = np.vstack([b[1:], np.full((1, b.shape[1]), '.')]); fim = np.zeros(m.shape, bool); fim[:-1] = True
        g[yc:yf + 2, x0:x1 + 1] = np.where(m & fim, c, b)
    cab = Y <= CABECA[nome]
    cola(g, ~(perna | rab | cab), corpo); cola(g, rab, corpo); cola(g, cab, corpo + nuca)
    return o

def quadros(nome):
    g = retoca(nome, base(nome)); H, W = g.shape; fs = [None, andar(nome, g, -1, 0, 0, 0, 1), andar(nome, g, 0, -4, -1), andar(nome, g, 0, -1, 0, 1, 0), andar(nome, g, -4, 0, -1), andar(nome, g, 0, 0, 0, 0, 0, 2)]
    fs[0] = np.pad(g, ((4, 4), (0, 0)), constant_values='.'); eixo = {'chaz': 26, 'rilley': 24, 'frankie': 24}[nome]; folha = Image.new('RGBA', (L * len(fs), A), (0, 0, 0, 0))
    for i, f in enumerate(fs): im = pinta(nome, f); folha.alpha_composite(im, (i * L + L // 2 - eixo, PE - H - 4 + 0)) if PE - H - 4 >= 0 else folha.alpha_composite(im.crop((0, H + 4 - PE, W, H + 8)), (i * L + L // 2 - eixo, 0))
    return folha

def pinta(nome, g):
    im = np.zeros(g.shape + (4,), np.uint8)
    for k, c in PAL[nome].items(): im[g == k] = c + (255,)
    return Image.fromarray(im)

if __name__ == '__main__':
    if '--nativo' in sys.argv:
        pasta = sys.argv[-1]
        for n in PAL:
            cores(n); g = nativo(n); pinta(n, g).save(os.path.join(pasta, n + '_nativo.png')); b = base(n); pinta(n, b).save(os.path.join(pasta, n + '_base.png')); print(n, g.shape, b.shape); pinta(n, retoca(n, base(n))).save(os.path.join(pasta, n + '_final.png'))
            open(os.path.join(pasta, n + '_base.txt'), 'w').write('\n'.join(''.join(l) for l in b))
    else:
        for n in PAL: cores(n); f = quadros(n); f.save(os.path.join(SPR, n + '_costas.png')); print('ok', n, f.size)
