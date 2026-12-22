#!/usr/bin/env python3
"""Os desenhos do LM pra corrida da Cena 8B, pedidos por ele em 22/12/2026: subindo escada (de costas), se puxando na beirada
e deslizando no chao. Tudo sai das folhas dele: a cabeca, o rabo, as pernas e as patas sao pixels de lmBackRun, lmPega, lmRun
e lm_tombo; aqui so se desenham os bracos, o tronco e as pernas esticadas, com as cores delas.
Uso: python3 ferramentas/desenhar_lm_corrida.py  (grava assets/cutscene8b/lmSobe, lmBorda, lmPata e lmDesliza)"""
import os
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__))
C8, SPR = os.path.join(AQUI, '..', 'assets', 'cutscene8b'), os.path.join(AQUI, '..', 'assets', 'sprites')
PELO, SOMBRA, TRACO, ROSA = (58, 40, 48, 255), (37, 26, 32, 255), (14, 8, 20, 255), (175, 143, 154, 255)

def quadro(pasta, nome, fw, i):
    im = Image.open(os.path.join(pasta, nome + '.png')).convert('RGBA')
    return im.crop((fw * i, 0, fw * (i + 1), im.height))
def recorta(im, pol):
    """so os pixels dentro do poligono"""
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(pol, fill=255, outline=255)
    r = Image.new('RGBA', im.size); r.paste(im, (0, 0), m); return r
def membro(cv, pts, raios, cor=PELO, lado=1):
    """tubo com contorno de 1 px e a faixa escura de um lado, como nas folhas dele"""
    W, H = cv.size; m = set()
    for (x0, y0, r0), (x1, y1, r1) in zip([(*p, r) for p, r in zip(pts, raios)], [(*p, r) for p, r in zip(pts[1:], raios[1:])]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for k in range(n + 1):
            t = k / n; x, y, r = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t
            for yy in range(int(y - r) - 1, int(y + r) + 2):
                for xx in range(int(x - r) - 1, int(x + r) + 2):
                    if (xx - x) ** 2 + (yy - y) ** 2 <= r * r + .3: m.add((xx, yy))
    px = cv.load(); dentro = lambda x, y: 0 <= x < W and 0 <= y < H
    for x, y in m:
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + d[0], y + d[1])
            if q not in m and dentro(*q): px[q] = TRACO
    for x, y in m:
        if dentro(x, y): px[x, y] = SOMBRA if cor == PELO and lado and (x + 2 * lado, y) not in m else cor
def cola(cv, im, x=0, y=0): cv.alpha_composite(im, (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))

# ---------- de costas ----------
OX, OY, LW, LA = 6, 10, 68, 82          # folga em volta do quadro de lmBackRun (56x72); o pe fica em y = 78
f0, f1, f5 = (quadro(C8, 'lmBackRun', 56, i) for i in (0, 1, 5))
cabeca = recorta(f0, [(10, 6), (48, 6), (48, 38), (40, 38), (39, 37), (19, 37), (18, 38), (10, 38)])
rabo = recorta(f0, [(37, 48), (41, 44), (44, 40), (52, 40), (52, 48), (45, 52), (40, 55), (36, 55)])
pernas = {'junto': recorta(f0, [(20, 55), (39, 55), (39, 69), (17, 69), (17, 62), (20, 62)]),
          'esq': recorta(f1, [(18, 52), (39, 50), (39, 69), (17, 69)]), 'dir': recorta(f5, [(20, 50), (40, 52), (40, 69), (17, 69)])}
pata = Image.open(os.path.join(C8, 'lmPega.png')).convert('RGBA').crop((3, 86, 17, 95)).transpose(Image.FLIP_TOP_BOTTOM)   # 14x9, dedos pra cima
def costas(maoE, maoD, perna, sobe=0):
    """maoE e maoD: (x, y) do meio da pata, nas medidas de lmBackRun; o braco sai do ombro, por tras da orelha"""
    cv = Image.new('RGBA', (LW, LA))
    for s, (mx, my) in ((-1, maoE), (1, maoD)):
        ombro, baixo = (29.5 + s * 9 + OX, 41 + OY - sobe), my > 35
        cot = (29.5 + s * 17 + OX, (my - 5 if baixo else max(my + 8, 37)) + OY)
        membro(cv, [ombro, cot, (mx + OX, my + (-3 if baixo else 4) + OY)], [3.2, 3.2, 3], lado=1)
        cola(cv, pata.transpose(Image.FLIP_TOP_BOTTOM) if baixo else pata, round(mx + OX) - 7, round(my + OY) - 4)   # embaixo, a mao apoia
    dy = 3 if perna != 'junto' else 0          # f1 e f5 estao 3 px mais altos que f0
    cola(cv, pernas[perna], OX + (-1 if perna == 'esq' else 2 if perna == 'dir' else 0), OY + (0 if perna != 'junto' else -sobe))
    membro(cv, [(29.5 + OX, 43 + OY - sobe), (29.5 + OX, 47.5 + OY - sobe)], [8.2, 7.4], lado=2)
    cola(cv, rabo, OX - 1, OY - sobe); cola(cv, cabeca, OX, OY - sobe); return cv
XE, XD = 9.5, 49.5
sobe = [costas((XE, 32), (XD, 18), 'esq'), costas((XE, 25), (XD, 24), 'junto', 2), costas((XE, 18), (XD, 32), 'dir'), costas((XE, 24), (XD, 25), 'junto', 2)]
borda = [costas((XE, y), (XD, y), 'junto') for y in range(19, 48, 4)]   # a mao fica parada na beirada e o corpo sobe
# ---------- de lado, deslizando de pe na frente ----------
def cabeca_lado(i):                          # a cabeca com a orelha no vento, de lmRun
    im = quadro(C8, 'lmRun', 52, i); return im
def lado(fcab, cx, cy, ombro, quadril, longe, perto, braco, orelha=0, rabo_=None):
    cv = Image.new('RGBA', (80, 64))
    if rabo_: membro(cv, rabo_, [2.6, 2.6, 1.4], lado=0)
    membro(cv, longe, [3.6] * (len(longe) - 1) + [3.4], SOMBRA)
    membro(cv, braco, [3, 2.8, 3], SOMBRA)
    membro(cv, [ombro, quadril], [6.4, 6.6], lado=0)
    membro(cv, perto, [4, 3.8, 3.6][:len(perto)], lado=0)
    cola(cv, fcab, cx, cy); return cv
if __name__ == '__main__':
    import sys
    r2, r1 = quadro(C8, 'lmRun', 52, 2), quadro(C8, 'lmRun', 52, 1)
    c2 = recorta(r2, [(0, 2), (48, 2), (48, 34), (44, 36), (16, 36), (12, 30), (0, 27)])
    c1 = recorta(r1, [(0, 2), (48, 2), (48, 33), (42, 34), (18, 34), (14, 30), (0, 30)])
    desliza = [
        lado(c1, 9, 6, (37, 42), (39, 50), [(40, 52), (50, 53), (60, 58)], [(38, 52), (32, 56), (42, 58)], [(34, 42), (24, 46), (18, 50)], rabo_=[(33, 50), (24, 52), (17, 46)]),
        lado(c2, 0, 20, (33, 49), (43, 54), [(45, 55), (58, 56), (70, 57)], [(45, 53), (54, 47), (61, 56)], [(28, 50), (18, 55), (10, 58)], rabo_=[(36, 56), (26, 58), (17, 53)]),
        lado(c1, 0, 21, (33, 49), (43, 54), [(45, 55), (58, 55), (71, 56)], [(45, 53), (54, 46), (62, 55)], [(28, 50), (18, 55), (9, 58)], rabo_=[(36, 56), (26, 58), (16, 51)]),
        lado(c2, 0, 19, (33, 48), (43, 54), [(45, 55), (58, 56), (70, 56)], [(45, 53), (53, 47), (60, 57)], [(28, 50), (19, 55), (11, 58)], rabo_=[(36, 56), (25, 57), (17, 50)]),
        quadro(SPR, 'lm_tombo', 80, 5)]
    tres = quadro(SPR, 'lm_parado', 52, 0).crop((31, 38, 36, 43)); q = tres.load()   # o 3 do peito
    for y in range(5):
        for x in range(5):
            if q[x, y][0] > 120: desliza[0].putpixel((39 + x, 42 + y), q[x, y])
    def grava(nome, fs):
        o = Image.new('RGBA', (sum(f.width for f in fs), fs[0].height)); x = 0
        for f in fs: o.paste(f, (x, 0)); x += f.width
        o.save(os.path.join(C8, nome + '.png')); print(nome, fs[0].size, len(fs))
    grava('lmSobe', sobe); grava('lmBorda', borda); grava('lmPata', [pata]); grava('lmDesliza', desliza)
