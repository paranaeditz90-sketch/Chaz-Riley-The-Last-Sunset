#!/usr/bin/env python3
"""A vitima do bote se solta: chute com os dois pes ou socao no queixo, e o corredor voa longe.

Uso:  python3 desenhar_bote_golpe.py [--src PASTA] [--out PASTA] [--contato PASTA]

Mesmos desenhos e a mesma ancora de desenhar_bote.py (80x64, chao na linha 61, x = 40 = meio da dupla).
  <nome>_bote_golpe.png (chaz, rilley, frankie, lm), 6 quadros, olhando pra DIREITA:
      0 encolhe as pernas, 1 chute com os dois pes, 2 apoiada nos cotovelos, 3 arma o soco, 4 soco no queixo, 5 fim do soco
      Nos quadros 1 e 4 desenhe a vitima POR CIMA do corredor: a bota e o punho aparecem batendo nele.
  zumbi_corredor_arremesso.png / _b.png, 7 quadros, olhando pra ESQUERDA e voando pra DIREITA:
      0 leva o golpe (mesma ancora dos quadros 1 e 4 da vitima), 1 voando de costas, 2 capotando, 3 bate de costas,
      4 caido tonto, 5 num joelho, 6 quase em pe. Do 1 ao 6 ele esta centrado em x = 40 (o jogo e que anda com ele).
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import desenhar_bote as B
from desenhar_bote import CHAO, D, L, NA, NL, NOMES, ORD, dq

ORD_CHUTE = ['braco_longe', 'tronco', 'marca', 'cabeca', 'perna_longe', 'perna_perto', 'braco_perto']
# nos quadros 0-2 o rabo fica embaixo do corpo (so sobrariam pontinhas soltas)
GOLPE = [
    dict(tronco=(43, 54, -78), cabeca=((35, 49), -72, 'bravo', 'dentes'), rabo=112,
         braco_perto=((41, 57), (35, 58.5)), braco_longe=((44, 46), (41, 43)),
         perna_perto=((46, 43), (54, 45), -95), perna_longe=((50, 41), (58, 41), -100), ordem=ORD_CHUTE),
    dict(tronco=(43, 53, -74), cabeca=((35, 49), -80, 'bravo', 'grito'), rabo=80,
         braco_perto=((40, 57), (34, 58.5)), braco_longe=((44, 46), (41, 43)),
         perna_perto=((54, 49), (62, 46), -108), perna_longe=((53, 45), (61, 38), -120), ordem=ORD_CHUTE),
    dict(tronco=(41, 52, -52), cabeca=((33, 44), -38, 'bravo', 'dentes'), rabo=50,
         braco_perto=((34, 56), (41, 58)), braco_longe=((40, 56), (46, 58)),
         perna_perto=((54, 50), (60, 56), -10), perna_longe=((56, 53), (65, 56), -40), ordem=ORD[1:]),
    dict(tronco=(41, 49, -16), cabeca=((40, 41), -14, 'bravo', 'dentes'), rabo=70, punho=4.6,
         braco_perto=((31, 48), (24, 54)), braco_longe=((50, 47), (56, 46)),
         perna_perto=((52, 51), (57, 56), 0), perna_longe=((55, 54), (64, 56), -40), ordem=ORD),
    dict(tronco=(41, 50, -24), cabeca=((34, 44), -44, 'bravo', 'grito'), rabo=10, punho=5.3,
         braco_perto=((48, 43), (56, 36)), braco_longe=((37, 52), (32, 57)),
         perna_perto=((52, 51), (57, 56), 0), perna_longe=((55, 54), (64, 56), -40), ordem=ORD),
    dict(tronco=(41, 49, 2), cabeca=((36, 41), -16, 'bravo', 'dentes'), rabo=-5, punho=4.6,
         braco_perto=((51, 42), (60, 35)), braco_longe=((36, 52), (31, 57)),
         perna_perto=((51, 52), (57, 56), 0), perna_longe=((53, 55), (62, 56), -40), ordem=ORD),
]
ARREMESSO = [
    dict(nome='golpe', q=(71, 48), p=(67, 41), nuca=(61, 35), giro=20, boca=1, aba=(7, 3), dobra=1,
         perto=((68, 53), (71, 57), 40), braco_perto=((71, 49), (65, 54)), braco_longe=((63, 47), (58, 51))),
    dict(nome='voa', q=(27, 41), p=(39, 38), nuca=(44, 37), giro=36, boca=1, aba=(-9, 1),
         perto=((20, 45), (13, 41), 200), longe=((21, 38), (15, 33), 215),
         braco_perto=((32, 34), (24, 30)), braco_longe=((35, 29), (28, 23))),
    dict(nome='capota', q=(24, 22), p=(31, 29), nuca=(34, 31), giro=118, boca=1, aba=(-8, 6),
         perto=((29, 14), (37, 12), 10), longe=((20, 14), (24, 7), -40),
         braco_perto=((26, 38), (20, 46)), braco_longe=((20, 36), (12, 40))),
    dict(nome='bate', q=(29, 53), p=(41, 54), nuca=(45, 50), giro=84, boca=1, aba=(-8, 1), dobra=1, tonto=1,
         perto=((23, 45), (15, 41), 215), longe=((27, 43), (23, 34), 250),
         braco_perto=((37, 45), (31, 39)), braco_longe=((43, 45), (40, 36))),
    dict(nome='caido', q=(29, 55), p=(41, 55), nuca=(45, 51), giro=94, boca=0, aba=(-8, 4), dobra=1, tonto=1,
         perto=((20, 57), (11, 58), 200), longe=((20, 52), (12, 56), 215),
         braco_perto=((38, 58), (30, 58)), braco_longe=((38, 48), (33, 50))),
    dict(nome='joelho', q=(48, 49), p=(43, 43), nuca=(41, 40), giro=-20, boca=0, aba=(9, -1), tonto=1,
         perto=((48, 56), (56, 58), 0), longe=((38, 50), (38, 58), 180),
         braco_perto=((40, 51), (36, 57)), braco_longe=((33, 48), (31, 53))),
    dict(nome='levantando', q=(47, 47), p=(42, 40), nuca=(39, 37), giro=-10, boca=1, aba=(9, -1),
         perto=((44, 53), (48, 58), 180), longe=((51, 53), (56, 58), 180),
         braco_perto=((41, 48), (35, 53)), braco_longe=((35, 45), (28, 49))),
]


def no_chao(q):
    return np.roll(q, CHAO - int(np.nonzero(q)[0].max()), 0)


def main():
    ap = argparse.ArgumentParser()
    sp = os.path.join(B.AQUI, '..', 'assets', 'sprites')
    ap.add_argument('--src', default=sp)
    ap.add_argument('--out', default=None)
    ap.add_argument('--contato', default=None)
    a = ap.parse_args()
    out = a.out or a.src
    vit, zum = {}, {}
    for nome in NOMES:
        pc = L.PecasLuta(nome, a.src)
        vit[nome] = [dq.para_img(no_chao(B.desenha_vitima(pc, nome, P))) for P in GOLPE]
        D.tira(vit[nome]).save(os.path.join(out, nome + '_bote_golpe.png'), optimize=True)
    for tipo, suf in ((0, ''), (1, '_b')):
        cabs = [D.cabeca_corredor(tipo, b) for b in (False, True)]
        zum[suf] = []
        for i, P in enumerate(ARREMESSO):
            q = B.desenha_corredor(cabs, P)
            ys, xs = np.nonzero(q)
            if i >= 3:                                   # no chao: linha 61 certinha
                q = no_chao(q)
            if i:                                        # centro da caixa em x = 40
                q = np.roll(q, 40 - int(round((xs.min() + xs.max()) / 2)), 1)
            zum[suf].append(dq.para_img(q))
        D.tira(zum[suf]).save(os.path.join(out, 'zumbi_corredor_arremesso%s.png' % suf), optimize=True)
    if a.contato:
        z = 4
        linhas = []
        for n in NOMES:
            v = vit[n]
            linhas.append([v, [None, zum['_b' if n in ('rilley', 'lm') else ''][0], None, None,
                               zum['_b' if n in ('rilley', 'lm') else ''][0], None]])
        for suf in ('', '_b'):
            linhas.append([zum[suf], [None] * 7])
        o = Image.new('RGBA', (NL * 7, NA * len(linhas)), (120, 132, 146, 255))
        dr = ImageDraw.Draw(o)
        for y, (baixo, cima) in enumerate(linhas):
            for x, q in enumerate(baixo):
                dr.rectangle([x * NL, y * NA + CHAO + 1, x * NL + NL, y * NA + NA], fill=(84, 92, 100, 255))
                dr.line([x * NL, y * NA, x * NL, y * NA + NA], fill=(100, 110, 124, 255))
                for im in (cima[x], q):
                    if im:
                        o.alpha_composite(im, (x * NL, y * NA))
        o.resize((o.width * z, o.height * z), 0).save(os.path.join(a.contato, 'golpe.png'))
        o = Image.new('RGBA', (NL * 6, NA * 4), (120, 132, 146, 255))
        for y, n in enumerate(NOMES):
            for x, q in enumerate(vit[n]):
                o.alpha_composite(q, (x * NL, y * NA))
        o.resize((o.width * z, o.height * z), 0).save(os.path.join(a.contato, 'golpe_vitimas.png'))


if __name__ == '__main__':
    main()
