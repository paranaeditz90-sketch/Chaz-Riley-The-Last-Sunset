#!/usr/bin/env python3
"""Chaz sentado na mureta com o violao (modo Mundo, "antes"). LM, 23/12/2026: o violao e do Chaz.
Mesmo metodo de desenhar_estrelas.py e desenhar_cena9.py: a cabeca, o rabo e o "3" sao os PIXELS da folha dele; braco, perna e violao sao desenhados
na paleta, na grossura e com o contorno dele. Provisorio ate o LM mandar um quadro do video dele tocando.
Uso: python3 ferramentas/desenhar_violao.py [--contato ARQUIVO.png]
Grava assets/mundo/chaz_violao.png: quadros de 80x72, chao na linha 70, a mureta (15 px) na linha 55.
  linha 0 = corpo e violao: 0 a 2 a pata batendo na corda (cima, meio, baixo) com o acorde 1; 3 a 5 o mesmo com o acorde 2; 6 parado com a pata no tampo
  linha 1 = as cabecas: 0 olhando a pata no braco do violao, 1 olho fechado, 2 pra frente, 3 pro alto, 4 pra tras (quem chegou), 5 pra baixo piscando"""
import os, sys
import numpy as np
from PIL import Image
import desenhar_estrelas as de
import desenhar_cena9 as c9
AQUI = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQUI, '..', 'assets', 'mundo'); L, A = 80, 72
C = dict(de.COR['chaz']); C.update(j=de.h('e0a862'), J=de.h('b87a3c'), k=de.h('8a4f26'), K=de.h('2a1410'), e=de.h('54301e'), E=de.h('7c4a2c'), f=de.h('f4dca8'), F=de.h('f8f0dc'))
def violao(T):
    """de ladinho: a caixa encostada na barriga, o braco subindo pra direita"""
    caixa = T.tubo((28.6, 51, 6.6), (30.6, 50.2, 6.4)) | T.tubo((37.4, 47, 5), (39, 46.4, 4.8)) | T.tubo((31, 50, 4.4), (37, 47.2, 4.2))
    beira = np.roll(np.roll(caixa, 1, 0), -1, 1) | caixa   # a lateral da caixa aparece embaixo e atras
    o = T.C['o']; T.C['o'] = T.C['K']
    T.pinta(T.tubo((43, 44.4, 1.35), (59, 37, 1.25)), 'e'); T.risco([(44, 43), (58, 36)], 'E')                  # braco e trastes
    for k in (0.12, .3, .48, .66, .84): x = 43.5 + 15 * k; T.px(round(x), round(44.4 - 7 * k), 'f')
    T.pinta(T.poli((58.6, 34.6, 1), (64, 31, 1), (65.6, 33.6, 1), (60.4, 37.6, 1)), 'e'); [T.px(x, y, 'F') for x, y in ((60, 34), (62, 32), (62, 36), (64, 34))]   # mao do violao e tarraxas
    T.pinta(beira, 'k'); T.pinta(caixa, 'j'); T.dentro(T.tubo((24, 54.4, 2.4), (30, 56.4, 1.6), (36, 52.6, 1)), 'J', 'j'); T.dentro(T.tubo((26, 46.4, .8), (31, 45, .8)), 'f', 'j'); T.dentro(T.tubo((36, 43.4, .7), (39, 42.6, .6)), 'f', 'j')
    m = T.tubo((35, 48.4, 2.1), (35.4, 48.2, 2.1)); T.dentro(T.tubo((35, 48.4, 2.9), (35.4, 48.2, 2.9)), 'J', None); T.dentro(m, 'K'); T.pinta(T.tubo((26, 52.6, .7), (28.4, 54.6, .7)), 'e')     # boca e cavalete
    for d in (0, 1.2): T.risco([(27 + d, 52 + d), (43, 44 + d)], 'F' if not d else 'f')
    T.C['o'] = o
def corpo(bate, acorde, parado=False):
    T = de.Tela(L, A, C); r = 1 if bate == 2 else 0; n = (31, 39 + r)
    de.rabo(T, 'chaz', [0, 1, 2][bate], 5, 11)
    pe = lambda x, y: T.poli((x - 5, y + 3.6), (x - 5.4, y), (x - 3.4, y - 3), (x + 1, y - 3.6), (x + 4.8, y - 2.2), (x + 5.4, y + 1), (x + 4.2, y + 3.8), (x, y + 4.1))
    T.pinta(T.tubo((38, 54, 3.4), (46.6, 53.6, 3.4), (47.4, 61, 3)), 'd'); T.pinta(pe(50, 65 - (1 if bate == 0 else 0)), 'd')                        # perna de longe: bate o pe no tempo
    T.pinta(T.tubo((36.6, 44 + r, 2.2), (42.6, 46.8 + r, 2.1), (47 + acorde * 3, 45.4 - acorde * 1.4, 2.4)), 'd')                                 # braco de longe, por tras do braco do violao
    tr = T.tubo((n[0] + .5, n[1], 5), (31.6, 47 + r * .5, 6), (31.4, 52.6, 6.2)); T.pinta(tr, 'p'); T.cola(de.MARCA['chaz'], 33, 41 + r)
    T.pinta(T.tubo((31, 53.6, 4.3), (41.6, 54, 4.1), (42, 61, 3.4)), 'p', sem=T.tubo((30, 51, 5.6), (32, 51, 5.6))); T.pinta(pe(44.6, 66), 'p'); T.dentro(T.tubo((40, 69.6, .8), (48, 69.6, .8)), 's', 'p'); T.risco([(37, 57), (39, 58)], 's')
    violao(T)
    hx, hy = 47 + acorde * 3, 42.6 - acorde * 1.5                                                                                                # os dedos por cima do braco do violao
    T.pinta(T.tubo((hx, hy + 1.6, 1.5), (hx + .8, hy - 1, 1.3)), 'd'); T.px(hx, hy - 1, 'p'); T.px(hx + 1, hy - 1, 'p')
    mao = (31.6, 53) if parado else [(33.4, 45), (34.6, 48), (35.4, 51.4)][bate]; cot = (22.4, 49.4) if parado else [(22, 47.6), (22.4, 48.6), (23, 50)][bate]
    T.pinta(T.tubo((26.6, 43.4 + r, 2.9), (*cot, 2.6), (*mao, 2.5)), 'p', sem=T.tubo((28, 41.6 + r, 3.2), (28.4, 42.6 + r, 3))); T.px(round(mao[0]) + 2, round(mao[1]), 'o')
    return T.t, (n[0] - 26, n[1] - 37)
CAB = [lambda: c9.cabeca('chaz', 8, 0, 1), lambda: c9.cabeca('chaz', 'fecha', 0, 0), lambda: c9.cabeca('chaz'), lambda: c9.cabeca('chaz', 9, 0, -1), lambda: c9.cabeca('chaz', 7, 0, 0), lambda: c9.cabeca('chaz', 'fecha', 0, 1)]
if __name__ == '__main__':
    F = [corpo(b, a) for a in (0, 1) for b in (0, 1, 2)] + [corpo(1, 0, True)]; n = len(F); o = np.zeros((A * 2, L * n, 4), np.uint8)
    for i, (t, d) in enumerate(F): o[:A, i * L:(i + 1) * L] = t
    for i, f in enumerate(CAB): T = de.Tela(L, A, C); T.cola(f(), 5, 2 - 4); o[A:, i * L:(i + 1) * L] = T.t      # a cabeca na altura do quadro com r = 0
    os.makedirs(SAI, exist_ok=True); Image.fromarray(o).save(os.path.join(SAI, 'chaz_violao.png'), optimize=True); print('chaz_violao.png', o.shape)
    if '--contato' in sys.argv:
        z = 5; im = Image.new('RGBA', (L * n, A), (138, 146, 150, 255))
        for i, (t, d) in enumerate(F):
            im.alpha_composite(Image.fromarray(t), (i * L, 0)); k = [0, 0, 1, 2, 3, 5, 4][i]; r = d[1] - 2; im.alpha_composite(Image.fromarray(o[A:, k * L:(k + 1) * L]).crop((0, 0, L, A - max(0, r))), (i * L, max(0, r)))
        ref = Image.open(os.path.join(de.SPR, 'chaz_parado.png')).convert('RGBA').crop((0, 0, 52, 64)); im.alpha_composite(ref, (L * n - 40, 8)) if False else None
        im.resize((im.width * z, im.height * z), 0).save(sys.argv[sys.argv.index('--contato') + 1])
