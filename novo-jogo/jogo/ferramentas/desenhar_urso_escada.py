#!/usr/bin/env python3
"""Desenha a cena do vizinho na escada: urso_escada, objetos_escada, cadeirinha e galinha.

Uso:  python3 ferramentas/desenhar_urso_escada.py [--out PASTA] [--contato ARQUIVO.png]     (depois rode construir.py)

  urso_escada.png    16 quadros de 80x64, olhando pra ESQUERDA, linha 61 = pixel mais baixo, corpo em x = 40:
                     0-3 subindo (loop), 4 implorando, 5 um passo com a mao estendida, 6 o tranco do tiro, 7 morto, recostado. Com o curativo que o
                     LM joga: 8 pegou a caixinha, 9 tirando o pano, 10 o corte reto a mostra, 11 enrolando, 12-15 subindo de curativo limpo.
  objetos_escada.png 7 quadros de 32x32 (linha 29): 0 sacola cheia, 1 sacola caida aberta, 2 lata de leite em po, 3 lata
                     deitada, 4 pacote de fralda, 5 chave do carro, 6 caneca esmaltada com vapor.
  cadeirinha.png     32x40, a cadeirinha de carro vazia, de lado (linha 37).
  galinha.png        6 quadros de 32x32 olhando pra esquerda (linha 29): 0-1 parada, 2-3 bicando, 4-5 andando.

A cabeca e o rabo do urso sao os pixels ORIGINAIS de npcs/urso_parado.png; so olho, sobrancelha e boca mudam. O resto e desenhado
em cada pose, nas cores dele. O urso e montado olhando pra direita (como o original) e espelhado no fim.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import desenhar_quedas as dq
from desenhar_quedas import emp, m_bloco, m_capsula, dilata4, cola, inclina, gira, soma, rot

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')
NL, NA, CHAO = 80, 64, 61


def cor(h):
    return emp((int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255))


K = cor('1d0f06')
PELO, SOMB, LONGE = cor('8a572d'), cor('5a341b'), cor('794923')
CREME, CREME_S = cor('e2b467'), cor('bb8740')
OLHO, PUPILA = cor('f4ebdb'), cor('26150b')
BOCA, LINGUA = cor('4a0e14'), cor('a8424a')
SANG, SANG_E, SANG_S = cor('a81820'), cor('6e0c14'), cor('4a1414')
PANO, PANO_S = cor('ddd6c8'), cor('a9a193')
PLAS, PLAS_S, PLAS_L = cor('e6ebe8'), cor('b3bebd'), cor('ffffff')
VERDE, VERDE_E = cor('3f8f5c'), cor('2b6644')

# letra -> cor, pros desenhos em texto
PAL = {'#': K, 'f': PELO, 'd': SOMB, 'g': OLHO, 'p': PUPILA, 'e': CREME, 'q': CREME_S, 'm': BOCA, 't': LINGUA,
       'r': SANG, 'R': SANG_E, 'w': PANO, 'W': PANO_S, 'P': PLAS, 'S': PLAS_S, 'L': PLAS_L, 'v': VERDE, 'V': VERDE_E,
       'x': cor('8fd0d8'), 'z': cor('e8c65a')}


def texto(linhas, pal=None):
    pal = {**PAL, **(pal or {})}
    w = max(len(l) for l in linhas)
    o = np.zeros((len(linhas), w), dtype=np.uint32)
    for y, l in enumerate(linhas):
        for x, c in enumerate(l):
            if c not in '. ':
                o[y, x] = pal[c]
    return o


# ---------------------------------------------------------------- cabeca do urso (coordenadas do sprite original)
ORIG = dq.para_u32(Image.open(os.path.join(SPR, 'npcs', 'urso_parado.png')))
for _c in ('1a0d05', '221105'):      # um contorno so
    ORIG[ORIG == cor(_c)] = K

OLHOS = {
    # cansado: palpebra pesada, caida pro lado de fora
    'cansado': (20, 20, ['.......##...', '....###.....', '............', '......####..', '..####ggpp#.', '.##ggggppp#.',
                         '.#gggggppp#.', '..########..'],
                35, 20, ['..##.....', '....##...', '.........', '.###.....', '.#gg##...', '.#ggpp#..', '.#ggpp#..',
                         '..####...']),
    # medo: olho aberto, sobrancelha e palpebra levantadas no meio
    'medo': (20, 18, ['........##..', '.....###....', '....#.......', '......####..', '...###gggg#.', '..#ggggppg#.',
                      '.#gggggppg#.', '.#gggggppg#.', '..#ggggggg#.', '...#######..'],
             35, 18, ['..##.....', '....##...', '......#..', '..###....', '.#ggg##..', '.#gppgg#.', '.#gppgg#.', '.#gppgg#.',
                      '.#ggggg#.', '..#####..']),
    # dor: apertado
    'dor': (20, 21, ['........##..', '.....###....', '............', '..##........', '....###.....', '.......###..', '....###.....',
                     '..##........'],
            35, 21, ['..##.....', '....##...', '.........', '......##.', '...###...', '.##......', '...###...', '......##.']),
    # fechado: so a curva da palpebra
    'fechado': (20, 25, ['.#........#.', '..##....##..', '....####....'], 35, 27, ['..#####..']),
}
BOCAS = {
    'fechada': [],
    'ofega': [(31, 32, '####'), (32, 32, '#tt#'), (33, 32, '.##.')],
    'ofega2': [(31, 31, '.####.'), (32, 31, '#mmmm#'), (33, 31, '#tttt#'), (34, 32, '####')],
    'caida': [(31, 32, 'e##e'), (32, 32, '####')],
}


def cabeca(olhos, boca):
    c = ORIG.copy()
    c[36:] = 0
    # apaga os olhos sem encostar no focinho
    foc = {CREME, cor('e6bb6f'), cor('e9c278'), cor('cd9b48')}
    for x0, y0, x1, y1 in ((20, 22, 30, 29), (35, 22, 43, 29)):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if int(c[y, x]) not in foc and not (y >= 28 and 30 < x < 37):
                    c[y, x] = PELO
    c[28, 31:33] = CREME
    c[27, 30:38] = CREME
    c[28, 36:39] = CREME
    c[29, 36:39] = CREME
    c[28, 32:36] = K
    ax, ay, a, bx, by, b = OLHOS[olhos]
    cola(c, texto(a), ax, ay)
    cola(c, texto(b), bx, by)
    for y, x, l in BOCAS[boca]:
        cola(c, texto([l]), x, y)
    return c


RABO = np.zeros_like(ORIG)
RABO[44:53, 8:14] = ORIG[44:53, 8:14]


# ---------------------------------------------------------------- pecas
def gira_limpo(p, piv, ang):
    """gira e tira as farpas: contorno de fora que nao encosta em nenhuma cor sai (volta a ter 1 px)."""
    o, piv = gira(p, piv, ang, K)
    v = np.pad(o, 1)
    cheio = (v != 0) & (v != K)
    viz = dilata4(cheio)[1:-1, 1:-1]
    fora = dilata4(v == 0)[1:-1, 1:-1]
    o[(o == K) & ~viz & fora] = 0
    return o, piv


def shift(m, dx, dy):
    o = np.zeros_like(m)
    h, w = m.shape
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return o


def forma(t, m, base, sombra=None, dx=1, dy=-1, contorno=K):
    """forma chapada com 1 px de contorno; a sombra e a beirada de tras e de baixo."""
    t[dilata4(m) & ~m] = contorno
    t[m] = base
    if sombra is not None:
        t[m & ~(shift(m, dx, 0) & shift(m, 0, dy))] = sombra


def perna(t, quadril, joelho, pe, perto, sola=False):
    base = PELO if perto else LONGE
    r = 4.5 if perto else 4.0
    m = m_capsula(quadril, joelho, r) | m_capsula(joelho, (pe[0], pe[1] - 3), r - .3)
    m |= m_bloco((pe[0] + 1, pe[1] - 3), 90, 5.2, 3.4)
    m &= dq.YS <= pe[1] if not sola else True
    forma(t, m, base, SOMB)


def braco(t, ombro, cotov, mao, perto, palma=False, r=3.2):
    base = PELO if perto else LONGE
    m = m_capsula(ombro, cotov, r) | m_capsula(cotov, mao, r - .4) | m_capsula(mao, mao, 3.6)
    forma(t, m, base, SOMB if perto else None)
    if palma:
        x, y = int(round(mao[0])), int(round(mao[1]))
        t[y:y + 2, x - 1:x + 2] = CREME
        for dx in (-2, 0, 2):
            t[y - 2, x + dx] = CREME


def curativo(t, cotov, mao, r=3.6, pingos=True, limpo=False):
    """pano enrolado no antebraco; o sangue escorre dele ate o cotovelo."""
    a = soma(cotov, (mao[0] - cotov[0], mao[1] - cotov[1]), .30)
    b = soma(cotov, (mao[0] - cotov[0], mao[1] - cotov[1]), .66)
    if not limpo:      # sangue do pano pro cotovelo, por cima do pelo
        alvo = m_capsula(soma(cotov, (0, .8)), a, 1.7)
        t[alvo & (t != K)] = SANG
        baixo = m_capsula(soma(cotov, (-1, 1.8)), soma(a, (0, 1.6)), .9)
        t[baixo & (t != K)] = SANG_E
    m = m_capsula(a, b, r)
    # corta as pontas redondas: so a faixa entre a e b
    vx, vy = b[0] - a[0], b[1] - a[1]
    L = (vx * vx + vy * vy) or 1
    s = ((dq.XS - a[0]) * vx + (dq.YS - a[1]) * vy) / L
    m &= (s > -.25) & (s < 1.25)
    if limpo:          # a faixa nova: branca, com as voltas aparecendo
        forma(t, m, PLAS_L, PLAS)
        t[m & ((np.abs(s - .2) < .1) | (np.abs(s - .75) < .1))] = PLAS_S
        return
    forma(t, m, PANO, PANO_S)
    t[m & (np.abs(s - .5) < .12)] = PANO_S
    cx, cy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    t[m & m_capsula((cx, cy), (cx - .5, cy + 1), 1.6)] = SANG
    if pingos:
        x, y = int(round(cotov[0])), int(round(cotov[1] + 5))
        t[y, x] = SANG_E


SACOLINHA = texto([
    '....##..##....',
    '...#PP##PP#...',
    '...#P#..#P#...',
    '..#PP####PP#..',
    '..#PPPPPPPS#..',
    '.#PLPPPPPPPS#.',
    '.#PLPPPPPPPS#.',
    '#vvvvvvvvvvVV#',
    '#vLvLLvLvLvVV#',
    '#vvvvvvvvvvVV#',
    '#PPPPPPPPPPSS#',
    '#SPPSPPPPSPSS#',
    '.#SSSSSSSSSS#.',
    '..##########..'])


def sacola(t, mao, ang=0):
    """pendurada na mao: mao = onde a alca passa."""
    s, piv = gira_limpo(SACOLINHA, (7, 1), ang)
    cola(t, s, int(round(mao[0] - piv[0])), int(round(mao[1] - piv[1])))


def barriga(t, c, ang, a, b, mancha=0):
    m = m_bloco(soma(c, rot((3.2, 1.0), ang)), ang, a - 2.2, b - 3.2, 2.4) & (t != K)
    t[m] = CREME
    t[m & ~shift(m, 0, -1)] = CREME_S
    if mancha:
        p = soma(c, rot((3.6, -1.5 if mancha > 1 else -2.5), ang))
        g = m_bloco(p, ang, 1.9 + mancha, 1.4 + mancha * .8, 2) & (t != K)
        t[g] = SANG_E
        if mancha > 1:
            t[g & m_bloco(soma(p, (0, -1)), ang, 1.6, 1.4, 2)] = SANG_S
            t[m_capsula(p, soma(p, (0, 6)), .8) & (t != K)] = SANG_E
        else:
            t[g & m_bloco(p, ang, 1.2, 1.2, 2)] = SANG_S


def urso(p):
    t = np.zeros((NA, NL), dtype=np.uint32)
    c, ang = p['tronco'], p.get('ang', 0)
    A, B = p.get('tam', (9.6, 10.0))
    on = lambda v: soma(c, rot(v, ang))
    q = p['pes']
    if p.get('sacola_atras'):
        sacola(t, *p['sacola_atras'])
    braco(t, on((6.5, -5)), *p['longe'], False, p.get('palma_longe', False))
    if 'sacola' in p:
        sacola(t, *p['sacola'])
        # os dedos por cima da alca
        mx, my = p['longe'][1]
        if not p.get('solta'):
            forma(t, m_capsula((mx, my), (mx, my), 2.4), LONGE)
            if p.get('palma_longe'):
                x, y = int(round(mx)), int(round(my))
                t[y:y + 2, x - 1:x + 2] = CREME
    rx, ry = on((-9, 3))
    cola(t, RABO, int(round(rx - 12)), int(round(ry - 48)))
    perna(t, on((4.5, 6)), q[2], q[3], False, p.get('sola'))
    corpo = m_bloco(c, ang, A, B, 2.7)
    forma(t, corpo, PELO, SOMB)
    barriga(t, c, ang, A, B, p.get('mancha', 0))
    perna(t, on((-4, 6)), q[0], q[1], True, p.get('sola'))
    # a raiz da perna de perto e o mesmo pelo do tronco: tira o risco de cima
    raiz = m_capsula(on((-4.6, 3)), on((-4.4, 6)), 4.0)
    t[raiz & corpo & (t == K)] = PELO
    # cabeca
    cab, piv = (gira_limpo if p.get('gira') else inclina)(cabeca(p['olhos'], p['boca']), (25, 35), p.get('cab', 0))
    cola(t, cab, int(round(p['pesc'][0] - piv[0])), int(round(p['pesc'][1] - piv[1])))
    om = on((-6.5, -4.5))
    cot, mao = p['perto']
    braco(t, om, cot, mao, True, p.get('palma', False))
    if p.get('corte'):
        # sem o pano: pelo sujo e UM corte reto e fundo
        d = (mao[0] - cot[0], mao[1] - cot[1])
        def risco(k0, k1, dy, r, c):
            m = m_capsula(soma(soma(cot, d, k0), (0, dy)), soma(soma(cot, d, k1), (0, dy)), r)
            t[m & (t != K)] = c
        risco(-.1, .15, 1.2, 1.6, SANG_E)      # o que ja escorreu ate o cotovelo
        x0, x1 = int(round(cot[0] + 1)), int(round(cot[0] + d[0] * .85))
        for x in range(x0, x1 + 1):            # o corte: uma linha reta e escura, a borda clara e o sangue embaixo
            y = int(round(cot[1] + d[1] * (x - cot[0]) / d[0]))
            t[y, x] = cor('2e0306')
            if x0 < x < x1:
                t[y - 1, x] = cor('d98a7a')
                t[y + 1, x] = SANG
    elif not p.get('sem_pano'):
        curativo(t, cot, mao, pingos=p.get('pingo', False), limpo=p.get('limpo', False))
    for spr, x, y in p.get('extra', []):
        cola(t, spr, x, y)
    for x, y in p.get('dedos', []):      # a pata por cima do que ela segura
        forma(t, m_capsula((x, y), (x, y), 2.4), LONGE)
    ys = np.nonzero(t.any(axis=1))[0]
    if ys.max() != CHAO:
        t = shift(t, 0, CHAO - int(ys.max()))
    o = np.zeros_like(t)
    o[:, 1:] = t[:, :0:-1]       # espelha: x -> 80 - x
    return o


PANO_CAINDO = texto(['###.....', '#ww##...', '#wrrw#..', '.#rRrw#.', '.#wrrwW#', '..#wwwW#', '.#wwWW#.', '.#wW##..', '..##....'])
PANO_CHAO = texto(['...###......', '.##ww###....', '#wwrrwwW##..', '#WwRrrwwwW##', '.##WWwWWwWW#', '...########.'])

POSES = [
    # 0 pe de perto no degrau de cima
    dict(tronco=(37, 45), ang=12, pesc=(43, 38), cab=7, olhos='cansado', boca='ofega2', tam=(8.8, 9.6),
         perto=((33, 48), (45, 46)), longe=((53, 44), (59, 43)), sacola=((60, 43), 4),
         pes=((41, 52), (45, 56), (33, 54), (27, 61))),
    # 1 peso em cima, a de longe passando
    dict(tronco=(38, 43.5), ang=9, pesc=(43, 36), cab=5, olhos='cansado', boca='ofega', tam=(8.8, 9.6),
         perto=((34, 47), (46, 44)), longe=((53, 43), (59, 42)), sacola=((60, 42), 0),
         pes=((35, 54), (34, 61), (45, 52), (45, 57)), pingo=True),
    # 2 o de longe no degrau de cima
    dict(tronco=(37, 45), ang=12, pesc=(43, 38), cab=7, olhos='cansado', boca='ofega2', tam=(8.8, 9.6),
         perto=((33, 48), (45, 46)), longe=((53, 44), (59, 43)), sacola=((60, 43), -4),
         pes=((32, 54), (26, 61), (45, 52), (48, 56))),
    # 3 a de perto passando
    dict(tronco=(38, 43.5), ang=9, pesc=(43, 36), cab=5, olhos='cansado', boca='ofega', tam=(8.8, 9.6),
         perto=((34, 47), (46, 44)), longe=((53, 43), (59, 42)), sacola=((60, 42), 0),
         pes=((36, 52), (34, 57), (43, 54), (43, 61))),
    # 4 implorando: as duas maos na frente, abertas
    dict(tronco=(35, 45), ang=0, pesc=(36, 36), cab=-3, olhos='medo', boca='ofega2',
         perto=((40, 48), (54, 41)), longe=((55, 45), (64, 36)), palma=True, palma_longe=True, sacola=((63, 40), 0),
         pes=((30, 55), (29, 61), (41, 55), (42, 61))),
    # 5 um passo: pe no degrau, a mao machucada estendida
    dict(tronco=(37, 45), ang=12, pesc=(41, 36), cab=2, olhos='medo', boca='ofega2',
         perto=((45, 45), (65, 36)), longe=((56, 46), (64, 46)), palma=True, sacola=((65, 46), 6),
         pes=((31, 54), (25, 61), (46, 50), (48, 54))),
    # 6 o tranco
    dict(tronco=(37, 45), ang=-14, pesc=(32, 37), cab=-14, gira=1, olhos='dor', boca='ofega2', mancha=1,
         perto=((44, 45), (55, 41)), longe=((53, 40), (61, 34)), sacola=((68, 42), -24), solta=True, sem_pano=True,
         corte=True, extra=[(PANO_CAINDO, 52, 45)],
         pes=((35, 55), (32, 61), (46, 53), (49, 58))),
    # 7 morto, recostado
    dict(tronco=(31, 49), ang=-24, pesc=(28, 40), cab=13, olhos='fechado', boca='caida', mancha=2, sola=True,
         perto=((34, 54), (49, 55)), longe=((48, 51), (55, 56)), corte=True, extra=[(PANO_CHAO, 51, 57)],
         pes=((44, 57), (58, 61), (52, 56), (64, 59))),
]

# a caixinha de curativo do mercado (a mesma de sistemas/mercado3d_lugar.js, menor)
CAIXINHA = texto(['###########', '#LLLLrLLLS#', '#LLLLrLLLS#', '#LLrrrrrLS#', '#LLLLrLLLS#', '#LLLLrLLLS#', '#rrrrrrrrR#', '###########'])
PANO_SOLTO = texto(['.####..', '#wwwW#.', '#wrwW#.', '#wrrw#.', '.#rRrw#', '.#wrrw#', '.#wwrW#', '#wwwW#.', '#wwW#..', '.###...'])
FAIXA = texto(['.####.', '#LLLS#', '#LPPS#', '#LLLS#', '.####.'])
CHAO_SAC = dict(sacola=((70, 47), 0), solta=True)      # a sacola no degrau: ele precisa das duas maos
POSES += [
    # 8 pegou a caixinha no ar e olha pra ela
    dict(tronco=(35, 45), ang=0, pesc=(36, 37), cab=6, olhos='medo', boca='fechada', **CHAO_SAC,
         perto=((38, 49), (50, 46)), longe=((53, 47), (57, 42)), extra=[(CAIXINHA, 50, 35)], dedos=[(57, 43)],
         pes=((30, 55), (29, 61), (41, 55), (42, 61))),
    # 9 puxa o pano sujo: doi
    dict(tronco=(35, 45), ang=-3, pesc=(35, 36), cab=-4, olhos='dor', boca='ofega2', **CHAO_SAC, sem_pano=True, corte=True,
         perto=((38, 49), (54, 47)), longe=((55, 41), (62, 31)), extra=[(PANO_SOLTO, 60, 31)], dedos=[(62, 30)],
         pes=((30, 55), (29, 61), (41, 55), (42, 61))),
    # 10 o braco estendido, virado pro LM ver: um corte reto e mais nada
    dict(tronco=(35, 45), ang=4, pesc=(38, 36), cab=2, olhos='cansado', boca='ofega', **CHAO_SAC, sem_pano=True, corte=True,
         perto=((43, 46), (63, 45)), longe=((52, 50), (57, 51)), extra=[(PANO_CHAO, 50, 57)],
         pes=((30, 55), (29, 61), (41, 55), (42, 61))),
    # 11 enrolando a faixa nova
    dict(tronco=(35, 45), ang=2, pesc=(36, 37), cab=6, olhos='fechado', boca='fechada', **CHAO_SAC, limpo=True,
         perto=((40, 48), (54, 44)), longe=((54, 43), (56, 38)), extra=[(PANO_CHAO, 50, 57), (FAIXA, 52, 34)], dedos=[(57, 39)],
         pes=((30, 55), (29, 61), (41, 55), (42, 61))),
] + [dict(p, limpo=True, pingo=False) for p in POSES[:4]]      # 12 a 15: os quatro de subir, de curativo novo


# ---------------------------------------------------------------- objetos
def faz(linhas, w, h, chao, pal=None, cx=None):
    s = texto(linhas, pal)
    ys, xs = np.nonzero(s)
    s = s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    o = np.zeros((h, w), dtype=np.uint32)
    cola(o, s, (cx if cx is not None else w // 2) - s.shape[1] // 2, chao - s.shape[0] + 1)
    return o


SACOLA = [
    '.......####..####.......',
    '......#PPPP##PPPP#......',
    '.....#PS##PSPP##SP#.....',
    '.....#P#..#PP#..#P#.....',
    '....#PP##xx##zz##PP#....',
    '....#PPS#xxx#zzz#SPP#...',
    '...#PPPPPPPPPPPPPPS#....',
    '...#PLPPSPPPPPPSPPSS#...',
    '..#PLPPSPPPPPPPPSPPS#...',
    '..#PLPPPPPPPPPPPPPPS#...',
    '..#PPPPPPPPPPPPPPPPSS#..',
    '.#vvvvvvvvvvvvvvvvvVV#..',
    '.#vLLvLvLvLLvLLvLvvVV#..',
    '.#vLvvLLLvLLvLvvLLvVVV#.',
    '.#vLLvLvLvLvvLLvLvvVVV#.',
    '.#vvvvvvvvvvvvvvvvvVVV#.',
    '.#PPPSPPPPPPPPPPPPSPSS#.',
    '.#SPPSPPPPPPPPPPPSPPSS#.',
    '.#SPPPSPPPPPPPPPSPPSSS#.',
    '..#SSPPPPPPSPPPPPPSSS#..',
    '...#SSSSSSSSSSSSSSSS#...',
    '....################....']
SACOLA_CAIDA = [
    '.................####.......',
    '........#########PPPP##.....',
    '......##PPPPPPvvvPPPPPP#....',
    '....##PPLLPPPvvvPPPPS##P#...',
    '...#SPPPPPPPPvLvPSPPPPS#P#..',
    '..##mSPPPPPPvvLvPPSPPPS#P#..',
    '.#mmmSPPPPPPvLvvPPPPPPPPP#..',
    '.#mmmmSPPPPPvLLvPPPSPPPS##..',
    '.#mmmmSPPPPPvvvvPPPPPPPSS#..',
    '.#mmmmSPSPPPvLLvPSPPPPPSS#..',
    '#PPmmSPPPSPPvvLvPSPPPPSSS#..',
    '#PPPSPPSSSPPPvvvVSPPSSSS#...',
    '.#SSSSSSSSSSSVVVSSSSSSS#....',
    '..#####################.....']
LATA_PAL = {'y': cor('e8c65a'), 'Y': cor('b98f34'), 'a': cor('3c78b4'), 'A': cor('28527e'), 'h': cor('7fb0dc'),
            'c': cor('c9ced2'), 'C': cor('8a9298'), 'i': cor('f3c9a4'), 'o': cor('c98f6a'), 'k': K}
LATA = [
    '..############..',
    '.#yyyyyyyyyyYY#.',
    '#yyyyyyyyyyyyYY#',
    '#YyyyyyyyyyyYYY#',
    '#cYYYYYYYYYYYYC#',
    '#ccccccccccccCC#',
    '#haaaaaaaaaaaAA#',
    '#haaaggggggaaAA#',
    '#haagiiiiiigaAA#',
    '#hagiiiiiiiigAA#',
    '#hagikkiikkigAA#',
    '#hagiiiiiiiigAA#',
    '#hagioikkioigAA#',
    '#haagiiiiiigaAA#',
    '#haaaggggggaaAA#',
    '#haaaaaaaaaaaAA#',
    '#ggggggggggggWW#',
    '#gaagaagaagagWW#',
    '#ggggggggggggWW#',
    '#ccccccccccccCC#',
    '.#CCCCCCCCCCCC#.',
    '..############..']
FRALDA_PAL = {'l': cor('8fd0d8'), 'n': cor('5fa6b4'), 'N': cor('3f7c8c'), 'B': cor('c9ecee'), 'i': cor('f3c9a4'),
              'o': cor('e08a80'), 'k': K, 'z': cor('9a6a3c'), 'x': cor('f0a0b0')}
FRALDA = [
    '......####....####......',
    '.....#llll####llll#.....',
    '....#ln##llllll##ln#....',
    '..###nllllllllllllln###.',
    '.#BBlllllllllllllllllnn#',
    '#BBllllllllggggggglllnn#',
    '#Bllgglllgggzzgggggllln#',
    '#Blggggllggiizziiggllln#',
    '#llggggggiiiiiiiiigglln#',
    '#llllggggikkiiikkigglnn#',
    '#llllllggikkiiikkigglnn#',
    '#llxxllggoiiiiiiiogglnN#',
    '#lxxxxlgggiikkkiigglllN#',
    '#lxxxxllgggiiiiigglllnN#',
    '#llxxlllllgggggggllllnN#',
    '#lnllllllllllllllllnlnN#',
    '#ggggggggggggggggggggWW#',
    '#gNNgNNgNggNNgNNgNgggWW#',
    '#ggggggggggggggggggggWW#',
    '#nlnlllllllllllllllnnNN#',
    '.#nnnnnnnnnnnnnnnnnNNN#.',
    '..####################..']
CHAVE_PAL = {'k': cor('2b2b33'), 'j': cor('4a4a56'), 'c': cor('d3d8dc'), 'C': cor('8a9298'), 'o': cor('d2483c'),
             'O': cor('962c28'), 'y': cor('e8c65a'), 'Y': cor('b98f34')}
CHAVE = [
    '......####..................',
    '....##jjjj##................',
    '...#jjkkkkkk##..............',
    '.###jkkkkkkkkk##############',
    '#Cc#kkggkkkkkk#cccccccccccc#',
    '#c#ckkgkkkoOkk#cCCCCCCCCCC#.',
    '#c##kkggkkkkkk#cccccccccc#..',
    '#Cc#kkkkkkkkkk##c#c##c#c##..',
    '.#c##kkkkkkk##..#.#..#.#....',
    '.#c#.#######................',
    '#yyy#.......................',
    'yyyyY#......................',
    'ykyky#......................',
    'yyyyY#......................',
    'yykyY#......................',
    '#YYY#.......................',
    '.###........................']
CANECA_PAL = {'b': cor('e9e6da'), 'B': cor('bcb8aa'), 'a': cor('35588c'), 'c': cor('5b3520'), 'C': cor('3d2213'),
              's': emp((232, 236, 240, 170)), 'u': emp((232, 236, 240, 90))}
CANECA = [
    '.....u......s.......',
    '....s......s........',
    '....s.....s.........',
    '.....s....s.........',
    '......s....s........',
    '......s.....s.......',
    '.....s......s.......',
    '....u......u........',
    '....................',
    '..#############.....',
    '.#aaaaaaaaakkaa#....',
    '#aCcccccccccccCa###.',
    '#baaaaaaaakkkaaBbbb#',
    '#bbbbbbbbbbbbbBB##b#',
    '#bbbbbbbbbbbbbBB##b#',
    '#bbbbbbbbbbbbbBB##b#',
    '#bbbbbbbbbbbbbBB##b#',
    '#bbbbbbbbbbbbbBBbbB#',
    '#bbbbbbbbbbbbbBB###.',
    '#bbbbbbbbbbbbbBB#...',
    '.#aaaaaaaaaaaaa#....',
    '..#############.....']


def lata_deitada():
    s = np.rot90(texto(LATA, LATA_PAL), 1)   # tampa pra esquerda
    return s.copy()


CADEIRA_PAL = {'k': cor('33343c'), 'j': cor('4b4d58'), 'J': cor('24252b'), 'a': cor('6b7f99'), 'A': cor('4c5d75'),
               'h': cor('8fa3ba'), 's': cor('c9c3b4'), 'o': cor('d2483c'), 'y': cor('e8c65a'), 'Y': cor('b98f34'),
               'c': cor('c9ced2')}
BRINQUEDO = [   # girafinha de pano presa na borda
    '.#.#...',
    '#y#y##.',
    '#yyyyY#',
    '#ykyky#',
    '#yyyyY#',
    '.#ooo#.',
    '#yYyyY#',
    '#yyyYy#',
    '#y#y#y#',
    '.#.#.#.']


def m_bloco_g(c, a, b):
    y, x = np.mgrid[0:40, 0:32]
    return np.abs((x - c[0]) / a) ** 2.6 + np.abs((y - c[1]) / b) ** 2.6 <= 1


def poli(pts):
    im = Image.new('1', (32, 40))
    ImageDraw.Draw(im).polygon(pts, fill=1)
    return np.array(im)


def linha(pts, w=1):
    im = Image.new('1', (32, 40))
    ImageDraw.Draw(im).line(pts, fill=1, width=w)
    return np.array(im)


def cadeirinha():
    P = CADEIRA_PAL
    o = np.zeros((40, 32), dtype=np.uint32)
    # base e concha de plastico
    forma(o, poli([(8, 31), (27, 31), (28, 36), (6, 36)]), P['J'], P['k'], 1, 1)
    forma(o, poli([(20, 3), (26, 3), (29, 8), (28, 32), (8, 32), (4, 28), (4, 24), (15, 24)]), P['j'], P['k'], 1, -1)
    # estofado: encosto e assento
    forma(o, poli([(17, 11), (24, 10), (24, 27), (13, 27), (15, 20)]), P['a'], P['h'], 1, 1)
    forma(o, poli([(5, 23), (14, 22), (24, 24), (24, 28), (6, 28)]), P['h'], P['a'], 1, -1)
    # cintos soltos, fecho do peito e fivela
    for l in ([(18, 13), (16, 18), (13, 23)], [(23, 13), (21, 18), (15, 23)]):
        m = linha(l, 2)
        o[dilata4(m) & ~m & (o != K)] = P['A']
        o[m] = cor('efe8d6')
    o[17:19, 17:22] = P['J']
    forma(o, poli([(12, 22), (15, 22), (15, 25), (12, 25)]), P['o'])
    # aba da cabeca e aba do quadril (o lado de perto)
    forma(o, m_bloco_g((20, 7), 6, 4.6), P['a'], P['h'], 1, 1)
    o[m_bloco_g((19, 7.5), 3.2, 2.6)] = P['A']
    forma(o, poli([(10, 32), (12, 29), (18, 28), (23, 24), (25, 18), (28, 18), (28, 32)]), P['j'], P['k'], -1, -1)
    o[linha([(13, 30), (19, 29), (24, 25), (26, 20)]) & (o != K)] = P['a']
    # cordinha + bichinho pendurado na borda da frente
    for y in range(23, 27):
        o[y, 5] = cor('c9ced2')
    cola(o, texto(BRINQUEDO, CADEIRA_PAL), 2, 26)
    return o


# ---------------------------------------------------------------- galinha
GAL = {'b': cor('b8683a'), 'B': cor('8a4426'), 'h': cor('d99a5c'), 't': cor('3a3a44'), 'T': cor('565a68'), 'r': cor('c8302c'),
       'y': cor('e3a93c'), 'k': cor('1c0c10'), 'g': cor('f4ebdb')}
CG = cor('1c0c10')
G_CORPO = [
    '................##..',
    '..............##tT#.',
    '..............#tTt#.',
    '..............#ttT##',
    '..####.......#ttTtT#',
    '.#hhbb###..##BttTtt#',
    '#hbbbbbbb##bbBBttt#.',
    '#hbbbBBBBBBbbbBBt#..',
    '#hbbbbbBTTBBbbBB#...',
    '.#hbbbbbbBBBBBB#....',
    '..#hbbbbbbbBBB#.....',
    '...##bbbbbBB##......',
    '.....#######........']
G_CABECA = [
    '...#r#r#..',
    '..#rrrrr#.',
    '..##hhh##.',
    '.#yhghhb#.',
    '#yyhkhhb#.',
    '.##hhhbb#.',
    '..#rrhb#..',
    '..#rrb#...',
    '...###....']


def galinha(cab, pes, corpo_dy=0, pescoco=True):
    """cab = canto da cabeca; pes = [(x do quadril, x do pe, altura do pe)]"""
    o = np.zeros((32, 32), dtype=np.uint32)
    k, y1, y2 = GAL['k'], GAL['y'], cor('b57e24')
    for i, (q, p, alto) in enumerate(pes):
        c = y2 if i == 0 else y1
        jy, fy = 25, 29 - alto
        n = fy - 22
        for j in range(n + 1):
            x = int(round(q + (p - q) * j / n))
            o[22 + j, x] = c
        o[fy, p - 2:p + 2] = c
    s = texto(G_CORPO, GAL)
    s[s == K] = CG
    bx, by = 10, 10 + corpo_dy
    h = texto(G_CABECA, GAL)
    h[h == K] = CG
    cola(o, s, bx, by)
    # pescoco fino, da cabeca ate o peito
    a, b = (cab[0] + 6, cab[1] + 6), (bx + 3.5, by + 7)
    Y, X = np.mgrid[0:32, 0:32]
    vx, vy = b[0] - a[0], b[1] - a[1]
    u = np.clip(((X - a[0]) * vx + (Y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1)
    m = (a[0] + u * vx - X) ** 2 + (a[1] + u * vy - Y) ** 2 <= (1.5 + u * 1.5) ** 2
    anel = dilata4(m) & ~m & ((o == 0) | (u < .55))
    o[anel] = CG
    o[m] = GAL['b']
    o[m & ~shift(m, 1, 0)] = GAL['h']
    cola(o, h, *cab)
    return o


GALINHAS = [
    galinha((5, 5), [(19, 20, 0), (16, 16, 0)]),
    galinha((4, 6), [(19, 20, 0), (16, 16, 0)]),
    galinha((2, 15), [(19, 20, 0), (16, 16, 0)]),
    galinha((2, 20), [(19, 20, 0), (16, 16, 0)], 1),
    galinha((3, 5), [(19, 22, 0), (16, 13, 0)]),
    galinha((6, 4), [(19, 18, 0), (15, 13, 3)], -1),
]


def folha(qs):
    return dq.para_img(np.concatenate(qs, axis=1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=SPR)
    ap.add_argument('--contato')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    f = {
        'urso_escada': folha([urso(p) for p in POSES]),
        'objetos_escada': folha([faz(SACOLA, 32, 32, 29), faz(SACOLA_CAIDA, 32, 32, 29, {'m': cor('4c5558')}), faz(LATA, 32, 32, 29, LATA_PAL),
                                 np.pad(lata_deitada(), ((14, 2), (5, 5))), faz(FRALDA, 32, 32, 29, FRALDA_PAL),
                                 faz(CHAVE, 32, 32, 29, CHAVE_PAL), faz(CANECA, 32, 32, 29, {**CANECA_PAL, 'k': cor('2a2430')})]),
        'cadeirinha': dq.para_img(cadeirinha()),
        'galinha': folha(GALINHAS),
    }
    for n, im in f.items():
        im.save(os.path.join(a.out, n + '.png'))
    if a.contato:
        E = 5
        im = f['urso_escada']
        pecas = [im.crop((0, 0, 320, 64)), im.crop((320, 0, 640, 64)), f['objetos_escada'], f['galinha'], f['cadeirinha']]
        W = 320 * E
        H = 64 * E * 2 + 32 * E + 40 * E
        c = Image.new('RGBA', (W, H + 80), (92, 98, 112, 255))
        pos = [(0, 0), (0, 64 * E), (0, 128 * E), (0, 160 * E), (200 * E, 160 * E)]
        for p, xy in zip(pecas, pos):
            b = p.resize((p.width * E, p.height * E), 0)
            c.paste(b, xy, b)
        c.paste(im, (0, H + 8), im)      # tamanho 1x, num fundo so
        c.paste(f['objetos_escada'], (660, H + 24), f['objetos_escada'])
        c.paste(f['galinha'], (900, H + 24), f['galinha'])
        c.paste(f['cadeirinha'], (1110, H + 16), f['cadeirinha'])
        c.save(a.contato)


if __name__ == '__main__':
    main()
