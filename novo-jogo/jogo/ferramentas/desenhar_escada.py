#!/usr/bin/env python3
"""LM de costas com a escopeta apontada, pra escolha na escada (sistemas/escada_decisao.js).
Parte da folha de costas que ja existe (assets/cena9/lmCostas.png, quadro 0): mesma cabeca, mesmo corpo, mesma paleta e contorno.
So os dois bracos mudam: o esquerdo vai pra frente (some atras do corpo) e o direito segura a arma no ombro.
Quadros (80x82, pe na mesma linha): 0 e 1 mirando (a arma respira 1 px), 2 baixando, 3 com o cano pro chao.
Uso: python3 ferramentas/desenhar_escada.py   (gera assets/escada6/lmMira.png e quadros.json)"""
import json, math, os
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
LARG, ALT, DX = 80, 82, 0
CONT = (14, 8, 20, 255); PELO = (61, 41, 49, 255); SOMBRA = (37, 26, 32, 255)
COR = {'W': '#7e4a25', 'L': '#b37339', 'D': '#4c2a16', 'k': '#272b36', 'm': '#4d5564', 'l': '#848fa1', 'h': '#d5dde8'}   # as mesmas da escopeta (sistemas/armas_arte.js)
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def massa(pontos=None, linha=None, raio=2.6, z=8):
    """conjunto de pixels de um poligono (ou de um braco: linha grossa), sem suavizar"""
    im = Image.new('L', (LARG * z, ALT * z), 0); d = ImageDraw.Draw(im)
    if pontos: d.polygon([(x * z, y * z) for x, y in pontos], fill=255)
    if linha:
        for (a, b), (c, e) in zip(linha, linha[1:]):
            n = max(1, int(math.hypot(c - a, e - b) * 4))
            for i in range(n + 1):
                x, y = a + (c - a) * i / n, b + (e - b) * i / n; d.ellipse([(x - raio) * z, (y - raio) * z, (x + raio) * z, (y + raio) * z], fill=255)
    px = im.resize((LARG, ALT), Image.BOX).load()
    return {(x, y) for y in range(ALT) for x in range(LARG) if px[x, y] > 127}

def contornar(im, pts):
    """1 px escuro em volta da peca, por cima do que estiver atras"""
    for x, y in pts:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + a, y + b)
            if q not in pts and 0 <= q[0] < LARG and 0 <= q[1] < ALT: im.putpixel(q, CONT)

def quadro(base, ang, sobe):
    im = Image.new('RGBA', (LARG, ALT), (0, 0, 0, 0)); im.alpha_composite(base, (DX, 0))
    # braco esquerdo: sai o que pendia; fica o ombro, que vai pra frente
    for y in range(50, 66):
        for x in range(20, 28):
            if y > 48 and not (y < 57 and x > 22): im.putpixel((x, y), (0, 0, 0, 0))
    ombro = massa(linha=[(26.4, 52.4), (27.5, 53)], raio=2.7)
    contornar(im, ombro)
    for p in ombro: im.putpixel(p, PELO)
    for y in range(50, 56):   # o ombro continua no tronco: sem linha entre os dois
        for x in range(27, 32): im.putpixel((x, y), PELO)
    for x in range(24, 28): im.putpixel((x, 55), SOMBRA if im.getpixel((x, 55)) == PELO else im.getpixel((x, 55)))
    for y in range(57, 65): im.putpixel((28, y), CONT); im.putpixel((29, y), PELO)
    for y in range(50, 64):   # o lado direito do tronco, sem o braco escuro que pendia
        for x in range(41, 48):
            if im.getpixel((x, y))[3] and x < 44: im.putpixel((x, y), SOMBRA)
    # a arma: gira em volta do punho (51, 51). No desenho ela aponta pra dentro da tela, entao vai afinando ate a boca
    cx, cy = 51, 51 - sobe; s, c = math.sin(ang), math.cos(ang)
    G = lambda pts: [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts]
    pecas = [
        ('W', [(-9, .5), (-3, -2.8), (1, -3.2), (1.6, .6), (-3, 1.6), (-8, 5)]), ('L', [(-8.6, .4), (-3, -2.8), (1, -3.2), (1, -2), (-3, -1.5), (-8, 1.8)]), ('D', [(-8.4, 3.6), (-3, .8), (1, 0), (1.6, .8), (-3, 1.9), (-8, 5)]),
        ('m', [(.6, -3.4), (6, -4.4), (6.4, -.6), (1.4, .8)]), ('l', [(.6, -3.4), (6, -4.4), (6.1, -3.4), (.8, -2.3)]), ('k', [(2, -1.2), (5, -1.9), (5.2, -.7), (2.2, 0)]),
        ('m', [(6, -4.2), (15, -5.2), (15.2, -3.2), (6.2, -1.6)]), ('h', [(6, -4.3), (15, -5.3), (15, -4.5), (6, -3.4)]),
        ('W', [(7.6, -2.2), (12, -3), (12.2, -1), (7.8, .2)]), ('D', [(7.6, -.6), (12, -1.5), (12.2, -.9), (7.8, .3)]), ('k', [(14.4, -5.4), (16, -5.6), (16.2, -3), (14.6, -2.9)])]
    arma = set(); cores = {}
    for k, pts in pecas:
        for p in massa(G(pts)): arma.add(p); cores[p] = rgb(COR[k])
    longe = massa(linha=[(G([(9.4, .2)])[0]), (G([(11, -.2)])[0])], raio=2.0)   # a pata esquerda por baixo da bomba
    contornar(im, longe)
    for p in longe: im.putpixel(p, SOMBRA)
    contornar(im, arma)
    for p in arma: im.putpixel(p, cores[p])
    # braco direito: do ombro pro cotovelo aberto e de volta pro punho
    punho = G([(1.5, 1.6)])[0]; cot = (53.5, 60.5 - sobe * .5) if ang < .3 else (52, 60)
    braco = massa(linha=[(43.5, 52.5), cot, punho], raio=2.7)
    contornar(im, braco)
    for x, y in braco: im.putpixel((x, y), SOMBRA if (x, y + 1) not in braco or (x, y + 2) not in braco else PELO)
    return im

def main():
    base = Image.open(os.path.join(RAIZ, 'assets/cena9/lmCostas.png')).convert('RGBA').crop((0, 0, 68, 82))
    qs = [quadro(base, -.42, 0), quadro(base, -.42, 1), quadro(base, .25, 0), quadro(base, .95, -1)]
    f = Image.new('RGBA', (LARG * len(qs), ALT), (0, 0, 0, 0))
    for i, q in enumerate(qs): f.alpha_composite(q, (i * LARG, 0))
    pasta = os.path.join(RAIZ, 'assets/escada6'); os.makedirs(pasta, exist_ok=True)
    f.save(os.path.join(pasta, 'lmMira.png')); json.dump({'lmMira': LARG}, open(os.path.join(pasta, 'quadros.json'), 'w')); print('ok', f.size)

if __name__ == '__main__': main()
