#!/usr/bin/env python3
# Corta o rato do esgoto (os recortes de assets/chefes/, arte do LM) em pecas pra sistemas/chefe_corpo.js mexer: rabo, pernas,
# pes, cabeca, braco e a mao. Nada e desenhado do zero: onde a peca sai do lugar, o buraco e preenchido com as cores vizinhas.
# A cabeca de boca aberta e a do terceiro desenho da referencia, no tamanho das outras.
# Uso: python3 ferramentas/cortar_rato.py      (precisa de Pillow e numpy)   -> assets/chefes/partes/*.png
import os
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
CH = os.path.join(AQUI, '..', 'assets', 'chefes')
REF = os.path.join(AQUI, '..', '..', 'planos', 'chefe_rato_referencia.jpg')
SAIDA = os.path.join(CH, 'partes')
TINTA = (20, 13, 20, 255)

def abrir(n): return np.array(Image.open(os.path.join(CH, n + '.png')).convert('RGBA'))
def poli(a, pts):
    m = Image.new('1', (a.shape[1], a.shape[0])); ImageDraw.Draw(m).polygon(pts, fill=1, outline=1); return np.array(m)
def peca(a, m): r = a.copy(); r[~m] = 0; return r
def vizinhos(m):
    v = np.zeros_like(m); v[1:] |= m[:-1]; v[:-1] |= m[1:]; v[:, 1:] |= m[:, :-1]; v[:, :-1] |= m[:, 1:]; return v
def encher(a, onde, fonte):
    """Pinta 'onde' andando de vizinho em vizinho a partir de 'fonte' (pixels bons, sem o contorno)."""
    r = a.copy(); escuro = a[..., :3].astype(int).sum(2) < 120
    pronto = fonte & (a[..., 3] > 0) & ~escuro & ~onde; falta = onde.copy(); sorte = np.random.RandomState(7)
    while falta.any():
        novo = []
        for y, x in zip(*np.nonzero(falta & vizinhos(pronto))):
            ops = [(y + j, x + i) for j, i in ((0, -1), (0, 1), (-1, 0), (1, 0), (-1, -1), (1, 1), (-1, 1), (1, -1)) if 0 <= y + j < a.shape[0] and 0 <= x + i < a.shape[1] and pronto[y + j, x + i]]
            novo.append((y, x, r[ops[sorte.randint(len(ops))]].copy()))
        if not novo: break
        for y, x, c in novo: r[y, x] = c; pronto[y, x] = True; falta[y, x] = False
    return r
def pelo(r, onde, a, x0, y0, w, h, luz):
    """Cobre 'onde' com um pedaco do proprio pelo dele (canto x0,y0, w por h, repetido em vai e volta)."""
    r = r.copy()
    for y, x in zip(*np.nonzero(onde)):
        i, j = x % (2 * w), y % (2 * h); c = a[y0 + (j if j < h else 2 * h - 1 - j), x0 + (i if i < w else 2 * w - 1 - i)]
        r[y, x] = [*(c[:3] * luz).astype(int), 255]
    return r
def contornar(a, onde):
    """Onde o corte deixou o corpo sem borda, poe o contorno escuro."""
    ch = a[..., 3] > 0; fora = ~ch; borda = ch & (vizinhos(fora)) & onde
    r = a.copy(); r[borda] = TINTA; return r
def alargar(m, n):
    for _ in range(n): m = m | vizinhos(m)
    return m
def disco(a, cx, cy, r):
    y, x = np.mgrid[:a.shape[0], :a.shape[1]]; return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
def sem_pontos(a):
    """Tira os pontinhos soltos que sobram do corte."""
    ch = a[..., 3] > 0; visto = np.zeros_like(ch); r = a.copy()
    for y0, x0 in zip(*np.nonzero(ch)):
        if visto[y0, x0]: continue
        pilha, grupo = [(y0, x0)], []; visto[y0, x0] = True
        while pilha:
            y, x = pilha.pop(); grupo.append((y, x))
            for j, i in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= j < ch.shape[0] and 0 <= i < ch.shape[1] and ch[j, i] and not visto[j, i]: visto[j, i] = True; pilha.append((j, i))
        if len(grupo) < 14:
            for y, x in grupo: r[y, x] = 0
    return r
def sem_colete(a):
    """Uma perna ou cabeca nao leva pedaco do colete junto."""
    c = a[..., :3].astype(int); r = a.copy(); r[(c[..., 0] - c[..., 2] > 70) & (c[..., 0] > 130)] = 0; return sem_pontos(r)
def salvar(n, a):
    a = sem_pontos(a)
    im = Image.fromarray(a.astype(np.uint8), 'RGBA'); im.quantize(64, Image.FASTOCTREE).save(os.path.join(SAIDA, n + '.png'), optimize=True)

def cabeca_aberta(modelo):
    """Terceiro desenho da referencia, so a cabeca, com as cores do recorte do rato de pe."""
    a = np.array(Image.open(REF).convert('RGB')).astype(int)[240:545, 950:1325]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fig = ~((r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 90))
    t = np.minimum(r - g, b - g); t = np.where(t > 25, t, 0)
    a = np.dstack([r - t, g, b - t, fig * 255]).clip(0, 255).astype(float)
    # so a parte da cabeca (na referencia, com o canto em 950,240)
    H = poli(a, [(80, 2), (130, 2), (165, 25), (218, 20), (222, 2), (262, 2), (268, 40), (330, 80), (345, 128), (285, 170), (285, 245), (225, 242), (200, 222), (160, 190), (118, 160), (96, 112), (80, 80)])
    a[~H] = 0
    s = 177 / 422 * 0.655
    w, h = round(a.shape[1] * s), round(a.shape[0] * s)
    al = a[..., 3:] / 255
    pm = np.array(Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3]]).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)).astype(float)
    m = pm[..., 3] >= 128
    rgb = (pm[..., :3] / np.maximum(pm[..., 3:] / 255, 1e-3)).clip(0, 255)
    pal = np.unique(modelo[modelo[..., 3] > 0][:, :3], axis=0).astype(int)
    d = ((rgb[m][:, None, :] - pal[None]) ** 2).sum(2); cor = pal[d.argmin(1)]
    out = np.zeros((h + 2, w + 2, 4), np.uint8); miolo = np.zeros((h, w, 4), np.uint8); miolo[m] = np.concatenate([cor, np.full((len(cor), 1), 255)], 1); out[1:-1, 1:-1] = miolo
    ch = out[..., 3] > 0; claro = ch & (out[..., :3].astype(int).sum(2) > 190); out[vizinhos(claro) & ~ch] = TINTA
    return out

def quatro():
    a = abrir('rato_quatro'); P = lambda pts: poli(a, pts)
    rabo = P([(33, 60), (31, 72), (16, 90), (16, 104), (30, 108), (98, 108), (98, 127), (0, 127), (0, 78), (20, 58)])
    perna = P([(40, 48), (64, 48), (70, 62), (68, 78), (61, 87), (46, 89), (48, 97), (32, 97), (32, 79), (38, 72)])
    pe = P([(33, 93), (47, 93), (59, 101), (58, 108), (33, 108)])
    pernaL = P([(69, 80), (82, 82), (93, 92), (101, 96), (102, 103), (82, 103), (67, 90)])
    braco = P([(97, 43), (106, 40), (118, 43), (121, 56), (119, 70), (116, 80), (119, 95), (121, 101), (108, 101), (98, 85), (93, 78), (94, 56)])
    mao = P([(107, 97), (121, 97), (136, 102), (135, 110), (108, 110)])
    bracoL = P([(150, 71), (157, 72), (164, 80), (172, 88), (172, 103), (160, 102), (155, 96), (156, 86), (149, 85)])
    cab = P([(129, 28), (129, 11), (140, 9), (150, 17), (165, 18), (167, 8), (176, 9), (178, 24), (185, 29), (197, 44), (197, 54), (190, 67), (180, 72), (168, 70), (152, 65), (147, 57), (143, 48), (141, 36), (133, 35)])
    # o corpo sem as pecas
    c = a.copy()
    for m in (rabo & ~P([(29, 57), (60, 57), (60, 90), (34, 78)]), P([(30, 79), (36, 82), (44, 88), (62, 100), (62, 110), (28, 110)]), P([(66, 82), (72, 81), (82, 84), (103, 94), (103, 105), (66, 105)]),
              P([(92, 84), (118, 81), (122, 96), (138, 102), (138, 111), (104, 111)]), P([(154, 64), (173, 64), (173, 105), (153, 105), (155, 86)])): c[m] = 0
    pesc = cab & P([(126, 15), (134, 15), (144, 22), (151, 34), (154, 50), (154, 66), (126, 66)])
    c[cab & ~pesc] = 0
    c = pelo(c, pesc, a, 48, 26, 20, 20, 0.8)
    cortes = alargar(rabo | perna | pe | pernaL | braco | mao | bracoL | cab, 2)
    c = contornar(c, cortes)
    salvar('q_corpo', c); salvar('q_rabo', peca(a, rabo)); salvar('q_perna', peca(a, perna)); salvar('q_pe', peca(a, pe)); salvar('q_braco', sem_colete(peca(a, braco))); salvar('q_mao', peca(a, mao)); q = peca(a, cab); q[:, :134] = sem_colete(q[:, :134]); salvar('q_cabeca', q)
    for n, m, cx, cy, r in (('q_perna_longe', pernaL, 75, 78, 9), ('q_braco_longe', bracoL, 149, 77, 8)):   # as de tras ganham um toco escondido atras do corpo
        p = peca(a, m); toco = disco(a, cx, cy, r) & (p[..., 3] == 0); p = pelo(p, toco, a, 48, 26, 20, 20, 0.72); p = contornar(p, alargar(toco, 1)); salvar(n, p)

def pe():
    a = abrir('rato_pe'); P = lambda pts: poli(a, pts)
    rabo = P([(36, 122), (36, 136), (18, 152), (20, 160), (40, 163), (96, 163), (96, 179), (0, 179), (0, 138), (22, 124)])
    longe = P([(125, 60), (130, 62), (133, 74), (150, 84), (172, 86), (172, 113), (140, 113), (140, 95), (125, 93)])
    mao = P([(141, 88), (150, 86), (172, 86), (172, 113), (140, 113)])
    perto = P([(60, 38), (74, 38), (81, 50), (81, 62), (74, 72), (74, 80), (82, 90), (95, 97), (96, 118), (84, 121), (71, 118), (69, 98), (56, 86), (48, 80), (48, 66), (52, 52)])
    cab = P([(90, 6), (92, 0), (108, 0), (113, 9), (128, 9), (131, 0), (140, 2), (141, 18), (148, 24), (157, 40), (156, 48), (146, 62), (128, 62), (118, 58), (108, 54), (101, 46), (98, 38), (98, 27), (90, 21)])
    c = a.copy()
    c[rabo & ~P([(30, 100), (60, 100), (60, 150), (36, 137)])] = 0; c[longe] = 0
    dedos = P([(74, 80), (82, 90), (96, 97), (96, 119), (84, 122), (70, 119), (68, 98), (72, 90)]) & (a[..., 3] > 0)
    barriga = P([(88, 92), (100, 92), (112, 100), (108, 122), (90, 132), (76, 130), (74, 121), (88, 120)])
    pano = P([(60, 96), (68, 99), (70, 110), (62, 106)]) | P([(82, 60), (92, 62), (92, 90), (80, 88)])
    c = encher(c, dedos & P([(60, 80), (86, 80), (80, 108), (60, 112)]), pano); c = encher(c, dedos & ~P([(60, 80), (86, 80), (80, 108), (60, 112)]), barriga)
    pesc = cab & P([(90, 20), (104, 20), (118, 28), (125, 42), (127, 62), (90, 62)])
    c[cab & ~pesc] = 0
    c = pelo(c, pesc, a, 42, 108, 22, 22, 0.8)
    c = contornar(c, alargar(rabo | longe | cab, 2))
    salvar('p_corpo', c); salvar('p_rabo', peca(a, rabo)); 
    q = sem_colete(peca(a, perto)); cc = q[..., :3].astype(int); rosa = (q[..., 3] > 0) & (cc[..., 0] - cc[..., 1] > 24) & (cc[..., 0] > 120)
    fora = P([(68, 92), (100, 92), (100, 124), (66, 124)]) & ~alargar(rosa, 1); q[fora] = 0; salvar('p_perto', q)
    salvar('p_cabeca', peca(a, cab)); salvar('p_mao', peca(a, mao))
    p = peca(a, longe); toco = disco(a, 122, 78, 14) & (p[..., 3] == 0); p = pelo(p, toco, a, 42, 108, 22, 22, 0.75); salvar('p_longe', contornar(p, alargar(toco, 1)))
    salvar('p_boca', cabeca_aberta(a)); print('boca', cabeca_aberta(a).shape)

if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True); quatro(); pe()
    print('ok:', sum(os.path.getsize(os.path.join(SAIDA, f)) for f in os.listdir(SAIDA)) // 1024, 'KB')
