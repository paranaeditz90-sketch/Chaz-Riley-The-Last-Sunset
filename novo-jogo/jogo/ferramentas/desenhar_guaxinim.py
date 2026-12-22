#!/usr/bin/env python3
"""O frentista da Cena 8B: um guaxinim magro com a camisa do posto, derivado do sprite do urso (mesmo corpo e traco).
Gera assets/sprites/npcs/guaxinim_parado.png (com o galao), guaxinim_sem.png (sem) e guaxinim_correr.png (4 quadros)."""
import os
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
NPCS = os.path.join(AQUI, '..', 'assets', 'sprites', 'npcs')
cor = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
ESCURO = cor('#17111c')
TROCA = {'#8a572d': '#7b7787', '#5a341b': '#55515f', '#502d18': '#4c4856', '#663b1d': '#5e5a68', '#794923': '#6c6878', '#835027': '#74707f',
         '#432613': '#3c3846', '#e2b467': '#d8d2cc', '#e6bb6f': '#e4dfd8', '#e9c278': '#e4dfd8', '#cd9b48': '#b9b2aa', '#bb8740': '#a8a09a',
         '#9a6323': '#8c8478', '#a56e25': '#968e84', '#1d0f06': '#17111c', '#1a0d05': '#17111c', '#2a1607': '#201a28', '#341f0f': '#2a2433',
         '#26150b': '#1c1622', '#221105': '#17111c'}
TROCA = {cor(a): cor(b) for a, b in TROCA.items()}
FUR = {cor(c) for c in ('#7b7787', '#55515f', '#4c4856', '#5e5a68', '#6c6878', '#74707f', '#3c3846')}
CAMISA, CAMISA_S, CAMISA_C = cor('#a8453a'), cor('#7e322c'), cor('#c65f4c')


def base():
    urso = Image.open(os.path.join(NPCS, 'urso_parado.png')).convert('RGBA')
    im = Image.new('RGBA', urso.size, (0, 0, 0, 0))
    for y in range(urso.height):
        for x in range(urso.width):
            p = urso.getpixel((x, y))
            if p[3] > 40:
                im.putpixel((x, y), TROCA.get(p, p))
    px = im.load()
    # orelhas pontudas por cima das redondas
    d = ImageDraw.Draw(im)
    for pts, dentro in (([(7, 11), (8, 1), (17, 7)], [(9, 9), (9, 4), (14, 7)]), ([(43, 11), (42, 1), (34, 7)], [(41, 9), (41, 4), (37, 7)])):
        d.polygon(pts, fill=cor('#7b7787'), outline=ESCURO)
        d.polygon(dentro, fill=cor('#c9a0a8'))
    # a mascara em volta dos olhos e as sobrancelhas claras
    for cx, cy in ((23, 26), (39, 26)):
        for y in range(cy - 5, cy + 6):
            for x in range(cx - 9, cx + 9):
                if 0 <= x < im.width and ((x - cx) / 8.6) ** 2 + ((y - cy) / 4.8) ** 2 <= 1 and px[x, y] in FUR:
                    px[x, y] = cor('#2b2634')
        for x in range(cx - 6, cx + 5):
            y = cy - 6 + (abs(x - cx) > 3)
            if 0 <= x < im.width and px[x, y] in FUR:
                px[x, y] = cor('#cfcad2')
                if px[x, y - 1] in FUR:
                    px[x, y - 1] = cor('#b6b0bc')
    # camisa do posto: o tronco todo, com gola e cracha
    for y in range(37, 51):
        for x in range(13, 44):
            p = px[x, y]
            if p in FUR or p in (cor('#d8d2cc'), cor('#8c8478'), cor('#a8a09a')):
                px[x, y] = CAMISA_S if (x < 19 or y > 47) else CAMISA
    for x in range(21, 36):
        if px[x, 37] == CAMISA:
            px[x, 37] = CAMISA_C
    for x, y, c in [(30, 40, '#f4ebdb'), (31, 40, '#f4ebdb'), (32, 40, '#f4ebdb'), (33, 40, '#f4ebdb'), (30, 41, '#f4ebdb'), (31, 41, '#17111c'),
                    (32, 41, '#17111c'), (33, 41, '#f4ebdb'), (30, 42, '#f4ebdb'), (31, 42, '#f4ebdb'), (32, 42, '#f4ebdb'), (33, 42, '#f4ebdb')]:
        if px[x, y][3]:
            px[x, y] = cor(c)
    return im


def rabo(fase=0):
    """rabo grosso e listrado, por tras do corpo"""
    r = Image.new('RGBA', (52, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(r)
    pts, f = [], [0, 1, 0, -1][fase % 4]
    for i in range(31):
        t = i / 30
        x = 16 - 12 * min(1, t * 1.4) + 2 * max(0, t - .7) / .3
        y = 50 - 3 * t - 17 * t * t + f * t * 2
        pts.append((x, y))
    for x, y in pts:
        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=ESCURO)
    for i, (x, y) in enumerate(pts):
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=cor('#8a8694') if (i // 5) % 2 == 0 else cor('#35303f'))
    return r


def galao(im, dy=0):
    d = ImageDraw.Draw(im)
    d.rectangle((27, 41 + dy, 41, 54 + dy), fill=ESCURO)
    d.rectangle((28, 42 + dy, 40, 53 + dy), fill=cor('#c2453a'))
    d.rectangle((28, 42 + dy, 30, 53 + dy), fill=cor('#e0685a'))
    d.rectangle((38, 42 + dy, 40, 53 + dy), fill=cor('#8e2c26'))
    d.line((31, 45 + dy, 37, 51 + dy), fill=cor('#8e2c26'))
    d.line((37, 45 + dy, 31, 51 + dy), fill=cor('#8e2c26'))
    d.rectangle((31, 38 + dy, 37, 41 + dy), outline=ESCURO)
    d.rectangle((38, 39 + dy, 40, 41 + dy), fill=cor('#d8b050'), outline=ESCURO)
    d.ellipse((24, 44 + dy, 32, 50 + dy), fill=cor('#7b7787'), outline=ESCURO)   # a pata por cima


def montar(corpo, fase=0, com_galao=True, correndo=False):
    q = Image.new('RGBA', (52, 64), (0, 0, 0, 0))
    q.alpha_composite(rabo(fase))
    if not correndo:
        q.alpha_composite(corpo)
        if com_galao:
            galao(q)
        return q
    # correndo: as pernas trocam de lugar e o tronco sobe 1 px
    perna = [(3, -2, -3, 0), (0, 0, 0, 0), (-3, 0, 3, -2), (0, 0, 0, 0)][fase]
    sobe = [0, -1, 0, -1][fase]
    cima = corpo.crop((0, 0, 52, 53))
    q.alpha_composite(cima, (0, sobe))
    q.alpha_composite(corpo.crop((12, 53, 25, 64)), (12 + perna[0], 53 + perna[1]))
    q.alpha_composite(corpo.crop((25, 53, 40, 64)), (25 + perna[2], 53 + perna[3]))
    if com_galao:
        galao(q, sobe)
    return q


def main():
    corpo = base()
    montar(corpo).save(os.path.join(NPCS, 'guaxinim_parado.png'))
    montar(corpo, com_galao=False).save(os.path.join(NPCS, 'guaxinim_sem.png'))
    folha = Image.new('RGBA', (52 * 4, 64), (0, 0, 0, 0))
    for i in range(4):
        folha.paste(montar(corpo, i, correndo=True), (i * 52, 0))
    folha.save(os.path.join(NPCS, 'guaxinim_correr.png'))


if __name__ == '__main__':
    main()
