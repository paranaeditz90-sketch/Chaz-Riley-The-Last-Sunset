#!/usr/bin/env python3
"""Caretas de dor por cima da cabeca normal: <id>_careta.png, 6 colunas de 52x64 (cabeca do parado, quadro 0).

Uso:  python3 ferramentas/desenhar_caretas.py      (depois rode construir.py)
Os olhos e as bocas sao os MESMOS mapas das folhas de ferido (desenhar_ferido.py: OLHOS e BOCAS), com a iris e o branco de cada um.
0 olho pesado de dor | 1 um olho apertado | 2 os dois apertados | 3 piscada | 4 boca torta | 5 dente cerrado
Quem usa: sistemas/sofrer.js e sistemas/rostos.js.
"""
import os

import numpy as np

import desenhar_ferido as F
import desenhar_quedas as dq

COLUNAS = [('dor', None), ('pisca', None), ('fechado', None), ('mole', None), (None, 'torta'), (None, 'dente')]


def main():
    for nome in F.IDS:
        b = F.Bicho(nome); R = b.R; cols = []
        for olhos, boca in COLUNAS:
            t = np.zeros((F.A, F.L), np.uint32)
            limpa = R['apaga'][:2] if olhos else R['apaga'][2:]
            for x0, y0, x1, y1 in limpa: t[y0:y1 + 1, x0:x1 + 1] = b.pele
            if boca and 'boca_apaga' in R:
                x0, y0, x1, y1 = R['boca_apaga']; t[y0:y1 + 1, x0:x1 + 1] = b.base
            t[b.pc.cabeca == 0] = 0
            onde = lambda c: (c[0] + .5, c[1] + .5)
            if olhos: b.carimba(t, F.OLHOS[olhos][0], *onde(R['olho'])); b.carimba(t, F.OLHOS[olhos][1], *onde(R['longe']))
            if boca: b.carimba(t, F.BOCAS[boca], *onde(R['boca']))
            cols.append(t)
        dq.para_img(np.concatenate(cols, 1)).save(os.path.join(F.SPR, nome + '_careta.png'), optimize=True)


if __name__ == '__main__':
    main()
