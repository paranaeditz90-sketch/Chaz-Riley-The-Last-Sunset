#!/usr/bin/env python3
"""Desenha o zumbi NO CHAO (se arrastando, caindo morto e morto) do normal e das variantes.

Uso:  python3 desenhar_chao.py [--ref PASTA_DO_ZUMBI_NORMAL] [--out PASTA] [--contato ARQUIVO.png]

A cabeca e a original (zumbi_cabecas.png ou a de desenhar_variantes.py); o corpo deitado e desenhado com as
mesmas cores e roupas, preso na cabeca pelo pescoco. Quadros de 80x64 olhando pra direita, contorno de baixo na
linha 61, bicho centrado em x = 40:
  0-3 se arrastando (0 esticado, 1 junta as pernas, 2 empurra e morde, 3 desce), 4 caindo morto, 5 morto, 6 morto sem cabeca
Saida: zumbi_chao.png, zumbi_<v>_chao.png (cabeca A) e os mesmos com _chao_b.png (cabeca B).
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import desenhar_variantes as D  # noqa: E402

W, H, CHAO = 80, 64, 60      # CHAO = ultima linha pintada; o contorno fica na 61
K, OSSO, SG, SG2 = D.K, D.OSSO, D.SANGUE, D.SANGUE2
TODOS = ['normal'] + D.VARIANTES
PELE = dict(D.PELE, normal=D.PELE['sapador'])
#        raio do quadril, do meio, do peito, da coxa, da canela, do pe
FORMA = {'normal': (6.5, 7, 7.5, 4.2, 3.2, 2.8), 'corredor': (4.6, 5, 6, 3, 2, 2.3),
         'vomitador': (8.5, 10.5, 9, 4.4, 3.6, 2.8), 'sapador': (8, 8.5, 9, 4.8, 4, 3.3),
         'incendiario': (6, 6.5, 7, 3.6, 2.8, 2.7)}
PERNA = {'corredor': (D.CALCA, D.PELE['corredor']), 'sapador': (D.FARDA, D.BOTA + [D.BOTA[1]]),
         'incendiario': (PELE['incendiario'], [(86, 74, 78), (50, 43, 42), (50, 43, 42)])}
OLHOS = {'normal': [D.OLHO, SG], 'sapador': [D.OLHO, SG], 'vomitador': [(232, 226, 160), SG],
         'corredor': [(214, 40, 36), (255, 214, 120), SG2], 'incendiario': D.FOGO[:3]}

# pose: quadril, meio, peito (x,y), pernas (joelho, tornozelo) de perto e de longe, cabeca (centro x, altura do queixo, giro, boca)
POSES = [
    dict(q=(23, 53), m=(32, 51), p=(42, 50), perto=((15, 56), (8, 57)), longe=((18, 55), (12, 56)), cab=(28, 0, 0, 0), rabo=0),
    dict(q=(26, 50), m=(33, 48), p=(42, 49), perto=((24, 57), (15, 57)), longe=((17, 56), (9, 57)), cab=(26, 1, 0, 0), rabo=-1),
    dict(q=(26, 52), m=(34, 48), p=(43, 45), perto=((18, 56), (10, 57)), longe=((25, 57), (16, 57)), cab=(28, 7, 0, 1), rabo=-2),
    dict(q=(24, 53), m=(33, 50), p=(43, 48), perto=((16, 57), (9, 57)), longe=((22, 57), (14, 57)), cab=(28, 3, 0, 1), rabo=-1),
    dict(q=(27, 48), m=(33, 44), p=(41, 40), perto=((33, 56), (22, 57)), longe=((37, 56), (27, 57)), cab=(26, 11, -14, 1), rabo=-3),
    dict(q=(22, 55), m=(31, 54), p=(41, 54), perto=((14, 57), (7, 57)), longe=((17, 53), (9, 55)), cab=(27, 0, -20, 0), rabo=3),
]


def girar(im, graus):
    """gira sem borrar e refaz o contorno de 1 px"""
    if not graus:
        return im
    g = im.resize((im.width * 8, im.height * 8), 0).rotate(graus, 0, center=(27 * 8, 24 * 8)).resize(im.size, 0)
    a = np.array(g)
    m = a[:, :, 3] > 0
    viz = sum(D.move(m, *d).astype(int) for d in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    m &= viz >= 2
    a[~m] = 0
    a[m & ~(D.move(m, 1, 0) & D.move(m, -1, 0) & D.move(m, 0, 1) & D.move(m, 0, -1))] = K + (255,)
    return Image.fromarray(a, 'RGBA')


def fechar_olhos(im, v):
    """morto: palpebra fechada (no incendiario, a brasa apagou)"""
    a = np.array(im)
    yy, xx = np.mgrid[0:H, 0:D.QL]
    m = np.zeros((H, D.QL), bool)
    for c in OLHOS[v]:
        m |= (a[:, :, :3] == c).all(2) & (a[:, :, 3] > 0)
    m &= (yy >= 18) & (yy <= 28) & (xx >= 20)
    a[m] = PELE[v][2] + (255,)
    a[m & ~D.move(m, 0, -1)] = K + (255,)
    return Image.fromarray(a, 'RGBA')


def perna(t, v, q, pts, longe):
    f, (c, p) = FORMA[v], PERNA.get(v, (PELE[v], PELE[v]))
    e = 1 if longe else 0
    j, tor = pts
    m = t.membro([q, j, tor], [f[3], f[3] - .4, f[4]]) & (t.yy <= CHAO)
    t.forma(m, c[e], c[min(2, e + 1)], (0, -2))
    if v == 'corredor':
        t.pinta(m & (np.hypot(t.xx - tor[0], t.yy - tor[1]) < 3.6), p[e])
    # deitado de brucos: peito do pe no chao, dedos pra tras
    pe = t.membro([(tor[0] + 1, tor[1]), (max(f[5] + 1.5, tor[0] - 4), CHAO - f[5] + .4)], [f[5], f[5] + .3]) & (t.yy <= CHAO)
    t.forma(pe, p[e], p[min(2, e + 1)], (0, -2))


def toco(t, v, x, y, dx, dy):
    """braco arrancado no ombro: pedaco curto com carne e osso na ponta"""
    r = {'sapador': 4, 'vomitador': 3.6, 'corredor': 2.4}.get(v, 3)
    m = t.membro([(x, y), (x + dx, y + dy)], [r, r - .2]) & (t.yy <= CHAO)
    pano = {'corredor': D.PANO, 'sapador': D.FARDA, 'incendiario': D.CASACO}.get(v, PELE[v])
    t.forma(m, pano[0], pano[1], (0, -2))
    fim = m & (((t.xx - x) * dx + (t.yy - y) * dy) / np.hypot(dx, dy) > np.hypot(dx, dy) + r - 2.4)
    t.pinta(fim, SG)
    ex, ey = round(x + dx * 1.25), round(y + dy * 1.25)
    t.px(OSSO, (ex, ey), (ex - 1, ey))


def rabo(t, v, q, d, rab):
    x, y = q[0] - FORMA[v][0] + 3, q[1] - 2
    P = PELE[v]
    if v == 'normal':         # o rabo original, encostado no quadril
        im = rab
        ox, oy = round(x) - 11, round(y) - 9 + (d if d < 3 else -4)
        a = np.array(im)
        ys, xs = np.nonzero(a[:, :, 3])
        for yy, xx in zip(ys, xs):
            if 0 <= oy + yy <= CHAO + 1 and 0 <= ox + xx < W:
                t.a[oy + yy, ox + xx] = a[yy, xx]
    elif v == 'vomitador':
        t.forma(t.membro([(x, y - 1), (x - 5, y - 4 + d)], [2.4, 1.5]), P[0], P[1])
    elif v == 'corredor':
        t.forma(t.membro([(x, y), (x - 7, y - 5 + d), (x - 13, y - 5 + d * 1.5)], [1.6, 1.3, .9]) & (t.yy <= CHAO), P[1])


def corpo(t, v, s, k, rab, sem_cabeca):
    P, f = PELE[v], FORMA[v]
    q, m_, p = s['q'], s['m'], s['p']
    dy = min(0, CHAO - 1 - (max(q[1] + f[0], m_[1] + f[1])) + 1.5) if v in ('vomitador', 'sapador') else 0
    q, m_, p = [(a, b + dy) for a, b in (q, m_, p)]
    rabo(t, v, q, s['rabo'], rab)
    perna(t, v, (q[0], q[1] + 1), s['longe'], True)
    toco(t, v, p[0] + 1, p[1] + 2, 6, 5)
    if v == 'corredor':       # camisa rasgada
        o = [0, 1, -1, 0, -2, 2][k]
        t.forma(t.poli((q[0] + 7, q[1] - 5), (q[0] - 1, q[1] - 6 + o), (q[0] - 9, q[1] - 8 + o), (q[0] - 5, q[1] - 4 + o),
                       (q[0] - 11, q[1] - 2 + o), (q[0] - 4, q[1]), (q[0] - 7, q[1] + 4), (q[0] + 6, q[1] + 4)), D.PANO[1])
    perna(t, v, (q[0], q[1] + 1), s['perto'], False)
    if v in ('sapador', 'incendiario'):   # aba do casaco caida em cima das pernas
        C = D.FARDA if v == 'sapador' else D.CASACO
        ab = t.poli((q[0] + 8, q[1] - f[0]), (q[0] - 4, q[1] - f[0] + 1), (q[0] - 11, q[1] + 1), (q[0] - 8, q[1] + 2), (q[0] - 9, q[1] + 5),
                    (q[0] - 4, q[1] + 3), (q[0] - 3, q[1] + 6), (q[0] + 6, q[1] + 5)) & (t.yy <= CHAO)
        t.forma(ab, C[1], C[2])
        if v == 'incendiario':
            br = ab & ~D.move(ab, 1, 0) & (t.xx < q[0] - 2)
            t.pinta(br, D.FOGO[2] if k < 5 else D.FOGO[3])
            if k < 5:
                t.pinta(br & (t.yy.astype(int) % 2 == k % 2), D.FOGO[0])
    # tronco e pescoco numa peca so
    fim = (p[0] + 10, p[1] + 1) if sem_cabeca else (p[0] + 11, p[1] - 3)
    tr = t.membro([q, m_, p], f[:3]) & (t.yy <= CHAO)
    pes = t.membro([p, fim], [f[2] - 1, max(3.4, f[2] - 3.4)]) & (t.yy <= CHAO)
    pele = P[0]
    if v == 'normal':
        t.forma(tr | pes, pele, P[1], (0, -3))
    else:
        t.forma(tr | pes, {'sapador': D.FARDA, 'incendiario': D.CASACO}.get(v, P)[0],
                {'sapador': D.FARDA, 'incendiario': D.CASACO}.get(v, P)[1], (0, -3))
        t.pinta(pes & (t.xx > p[0] + f[2] - 1), pele)
    x, y = round(m_[0]), round(m_[1])
    if v == 'normal':         # costela exposta, a mesma ferida do peito
        t.px(P[2], (x - 6, y - 2), (x - 5, y - 1), (x - 9, y), (x + 1, y + 4), (x - 3, y + 3))
        t.px(SG, (x - 1, y - 3), (x, y - 3), (x + 1, y - 2), (x + 2, y - 1), (x - 1, y - 1), (x, y), (x + 1, y), (x + 1, y + 1))
        t.px(OSSO, (x, y - 2), (x - 1, y - 2), (x, y - 1), (x + 1, y - 1))
    elif v == 'corredor':
        c = tr & (t.xx < x + 1 + (t.yy.astype(int) % 2) * 2)
        t.pinta(c, D.PANO[0])
        t.pinta(c & ~D.move(tr, 0, -3), D.PANO[1])
        for i in (4, 7):
            t.px(P[2], (x + i, y - 2), (x + i, y - 1), (x + i + 1, y), (x + i + 1, y + 1))
        t.px(SG, (x - 4, y), (x - 3, y), (x - 3, y + 1))
    elif v == 'vomitador':    # colete nas costas, barriga espalhada no chao
        t.pinta(tr & (t.yy > y + 1 - (t.xx - x) * .1), (208, 204, 128))
        t.pinta(tr & ~D.move(tr, 0, -2), P[1])
        c = tr & (t.yy < y - 1 - np.abs(t.xx - x + 2) * .12) & (t.xx < p[0])
        t.pinta(c, (120, 92, 66))
        t.pinta(D.borda(c) & tr, K)
        t.px(P[2], (x - 5, y + 4), (x - 4, y + 5), (x + 3, y + 4), (x + 4, y + 5), (x + 5, y + 4))
        t.px(D.VOM[1], (x - 4, y + 4), (x + 4, y + 4), (x + 4, y + 6))
    elif v == 'sapador':      # avental por baixo, tira do avental nas costas, dragona
        c = tr & (t.yy > y + 2)
        t.pinta(c, D.COURO[0])
        t.pinta(c & ~D.move(tr, 0, -2), D.COURO[1])
        t.pinta(D.borda(c) & tr, K)
        t.pinta(tr & (np.abs(t.xx - x + 3) < 1), D.COURO[1])
        t.pinta(t.ret(x - 5, y - 2, x - 2, y), D.LATAO[0])
        t.px(SG, (x + 3, y + 5), (x + 4, y + 5), (x + 4, y + 6), (x - 8, y - 3), (x - 7, y - 3))
    elif v == 'incendiario':
        c1, c2 = (D.FOGO[1], D.FOGO[2]) if k in (0, 2, 4) else (D.FOGO[2], D.FOGO[3])
        t.px(c2, (x - 7, y - 2), (x - 6, y - 1), (x - 6, y), (x - 5, y + 1), (x + 2, y - 3), (x + 3, y - 2), (x + 3, y - 1), (x + 4, y), (x + 3, y + 1))
        t.px(c1, (x - 5, y), (x + 4, y - 1), (x + 2, y - 2))
        t.px(P[2], (x - 2, y + 2), (x - 1, y + 3), (x - 1, y - 4))
    if v == 'sapador':
        t.forma(t.elipse(p[0] - 3, p[1] - 6, 4.6, 2.6), (176, 48, 42), (120, 30, 32))
        t.px(D.LATAO[0], *[(round(p[0]) - 7 + i, round(p[1]) - 3) for i in (0, 2, 4, 6, 8)])
    toco(t, v, p[0] - 4, p[1] + 3, 3.5, 4)
    if sem_cabeca:            # pescoco cortado
        lim = max(np.nonzero(pes.any(0))[0])
        c = pes & (t.xx > lim - 3 + (t.yy.astype(int) % 2))
        t.pinta(c, SG)
        t.pinta(c & (t.xx == lim), SG2)
        yy = round(fim[1])
        t.pinta(t.ret(lim - 2, yy - 1, lim + 1, yy), OSSO)
        t.px(K, (lim + 2, yy - 1), (lim + 2, yy), (lim + 1, yy - 2), (lim + 1, yy + 1))
        t.px(SG, (lim - 4, yy + 2), (lim - 5, yy + 3), (lim - 4, yy + 3))


def quadro(v, k, cabs, rab):
    sem = k == 6
    s = POSES[min(k, 5)]
    t = D.Tela(W, H)
    corpo(t, v, s, min(k, 5), rab, sem)
    t.a[CHAO + 2:] = 0
    o = t.img()
    if sem:
        return o
    cx, alto, giro, boca = s['cab']
    im = cabs[boca]
    if k == 5:
        im = fechar_olhos(im, v)
    im = girar(im, giro)
    x0, _, x1, y1 = im.getbbox()
    dx, dy = min(cx, W - x1), 62 - y1 - alto
    c = Image.new('RGBA', (W, H))
    c.paste(im, (dx, dy))
    o.alpha_composite(c)
    return o


def main():
    a = argparse.ArgumentParser()
    sp = os.path.join(AQUI, '..', 'assets', 'sprites')
    a.add_argument('--ref', default=sp)
    a.add_argument('--out', default=sp)
    a.add_argument('--contato')
    a = a.parse_args()
    cn = Image.open(os.path.join(a.ref, 'zumbi_cabecas.png')).convert('RGBA')
    rab = Image.open(os.path.join(a.ref, 'zumbi_corpo.png')).convert('RGBA').crop((2, 37, 15, 49))
    a_ = np.array(rab)             # so o rabo: tira os fiapos do tronco que entram no recorte
    a_[:6, 9:] = 0
    rab = Image.fromarray(a_, 'RGBA')
    tiras = []
    for v in TODOS:
        for tipo in (0, 1):
            if v == 'normal':
                cabs = [cn.crop((i * 52, 0, i * 52 + 52, 64)) for i in (tipo * 2, tipo * 2 + 1)]
            else:
                cabs = [getattr(D, 'cabeca_' + v)(tipo, b) for b in (False, True)]
            f = D.tira([quadro(v, k, cabs, rab) for k in range(7)])
            f.save(os.path.join(a.out, 'zumbi%s_chao%s.png' % ('' if v == 'normal' else '_' + v, '_b' * tipo)))
            tiras.append(f)
    if a.contato:
        o = Image.new('RGBA', (W * 7, H * len(tiras)), (120, 130, 150, 255))
        for i, f in enumerate(tiras):
            o.alpha_composite(f, (0, i * H))
        o.resize((o.width * 8, o.height * 8), 0).save(a.contato)
        o.resize((o.width * 3, o.height * 3), 0).save(a.contato.replace('.png', '_3x.png'))


if __name__ == '__main__':
    main()
