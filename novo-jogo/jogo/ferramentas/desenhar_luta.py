#!/usr/bin/env python3
"""Desenha as folhas de LUTA (agarrado por zumbi, lutando pela vida) do Chaz, da Rilley e da Frankie.

Uso:  python3 desenhar_luta.py [--src PASTA_DOS_SPRITES] [--out PASTA] [--contato ARQUIVO.png]

Mesmo motor de desenhar_quedas.py (cabeca, rabo e marca do peito sao os pixels ORIGINAIS do parado; tronco,
bracos, pernas e botas desenhados por pose, 1 px de contorno, membro de perto na cor base e o de longe na escura).
Aqui a cara tambem muda: olhos arregalados (pupila pequena), olhos bravos (palpebra de cima inclinada), olhos
apertados, boca de dente cerrado e boca aberta gritando, tudo com as cores do proprio personagem.

O zumbi fica na frente (direita): o centro dele fica uns 31 px a frente do centro do personagem (x=40 aqui),
entao o peito dele fica em x ~ 60-62; as maos do personagem chegam ali, entre as linhas 38 e 48.
Saida: <nome>_luta.png (20 quadros de 80x64, olhando pra direita, pe na linha 61) e luta_3.json
(caixa do "3" no peito em cada quadro, ou null).

Quadros: 0 empurra_a, 1 empurra_b, 2 cede_a, 3 cede_b, 4 aperto, 5 chute, 6 arranca, 7 costas_a,
         8 cotovelada, 9 mordido (poses soltas);
         10..19 ciclo_0..ciclo_9: UM ciclo continuo de luta (o 19 emenda no 10, uns 8 quadros por segundo):
         10-11 travado com as maos no zumbi, 12-14 inclina pra tras e o antebraco sobe por baixo do queixo dele
         (auge no 14, cabeca jogada pra tras), 15-16 o braco desce e a cabeca volta, 17-19 torce o tronco
         (ombro de perto cruza na frente do peito, cabeca cai pro outro lado) e volta pro comeco.
"""
import argparse
import copy
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import desenhar_quedas as Q  # noqa: E402

NOMES = ['empurra_a', 'empurra_b', 'cede_a', 'cede_b', 'aperto', 'chute', 'arranca', 'costas_a',
         'cotovelada', 'mordido'] + ['ciclo_%d' % i for i in range(10)]

# cor do branco do olho e ponto da boca (coordenadas do quadro original) de cada um
CARA = {
    'chaz': {'branco': (242, 226, 232, 255), 'boca': (36, 32)},
    'rilley': {'branco': (242, 228, 214, 255), 'boca': (36, 31)},
    'frankie': {'branco': (248, 226, 207, 255), 'boca': (35, 31)},
}
# bocas: B contorno, W branco do olho (dente), . nao mexe
BOCAS = {
    'dentes': ['BBBBB',
               'BWBWB',
               'BBBBB'],
    'grito': ['.BBB.',
              'BWWWB',
              'BBBBB',
              'BBBBB',
              '.BBB.'],
}


class PecasLuta(Q.Pecas):
    def __init__(self, nome, src):
        super().__init__(nome, src)
        self.C = CARA[nome]

    def cabeca_com(self, cara):
        """cara = 'olhos+boca' (ex.: 'bravo+dentes'). olhos: aberto, fechado, apertado, tonto, arregalado, bravo."""
        olhos, _, boca = cara.partition('+')
        if olhos in ('arregalado', 'bravo'):
            c = super().cabeca_com('aberto')
        else:
            c = super().cabeca_com(olhos)
        k = self.contorno
        pele = self.pele
        branco = Q.emp(self.C['branco'])
        for i, (x0, y0, x1, y1) in enumerate(self.P['olhos']):
            perto = i == 0
            if olhos == 'arregalado':
                c[y0:y1 + 1, x0:x1 + 1] = k
                c[y0 + 1:y1, x0 + 1:x1] = branco
                for (xx, yy) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
                    c[yy, xx] = pele
                # pupila pequena olhando pra frente (pro zumbi)
                cy = (y0 + y1) // 2
                px = x1 - 3 if perto else x1 - 2
                c[cy:cy + 2, px:px + (2 if perto else 1)] = k
            elif olhos == 'bravo':
                # palpebra de cima desce inclinada pro nariz (perto: desce pra direita; longe: pra esquerda)
                h = y1 - y0 + 1
                corte = y0 + max(2, int(h * 0.45))
                w = x1 - x0 + 1
                for j in range(w):
                    x = x0 + j
                    t = j / max(1, w - 1)
                    yl = corte - 1 + int(round((t if perto else 1 - t) * 2))
                    c[y0:yl, x] = pele
                    c[yl, x] = k
        if boca:
            mx, my = self.C['boca']
            pad = BOCAS[boca]
            h, w = len(pad), len(pad[0])
            ox, oy = mx - w // 2, my - 1
            for yy, linha in enumerate(pad):
                for xx, ch in enumerate(linha):
                    if ch == 'B':
                        c[oy + yy, ox + xx] = k
                    elif ch == 'W':
                        c[oy + yy, ox + xx] = branco
        return c


ORD = ['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'cabeca', 'braco_perto']
# perna/braco: j = joelho/cotovelo, e = tornozelo/mao (coordenadas do quadro novo 80x64); pe = angulo da bota
POSES = [
    # 0 empurra_a: base larga, inclinado pra frente, as duas maos no peito do zumbi, dente cerrado
    dict(tronco=(44, 44, 20), cabeca=dict(d=(1, 1), ang=6, olhos='bravo+dentes'), pescoco=(-2, -3),
         braco_perto=dict(j=(50, 47), e=(58, 47)), braco_longe=dict(j=(53, 45), e=(60, 44)),
         perna_perto=dict(j=(50, 50), e=(51, 55.5), pe=0), perna_longe=dict(j=(37, 51), e=(32, 55.5), pe=0),
         rabo=-25, ordem=ORD),
    # 1 empurra_b: empurrao maximo, bracos esticados, perna de tras esticada
    dict(tronco=(46, 45, 34), cabeca=dict(d=(1, 2), ang=12, olhos='apertado+dentes'), pescoco=(-2, -3),
         braco_perto=dict(j=(53, 47), e=(60, 47)), braco_longe=dict(j=(56, 45), e=(62, 44)),
         perna_perto=dict(j=(53, 50), e=(53, 55.5), pe=0), perna_longe=dict(j=(35, 52), e=(27, 55.5), pe=0),
         rabo=-40, ordem=ORD),
    # 2 cede_a: sendo vencido: tronco pra tras, cotovelos dobrados, cabeca fugindo da mordida, olho arregalado
    dict(tronco=(37, 43, -14), cabeca=dict(d=(-2, 1), ang=-10, olhos='arregalado+dentes'), pescoco=(2, -3),
         braco_perto=dict(j=(44, 47), e=(55, 42)), braco_longe=dict(j=(46, 44), e=(57, 39)),
         perna_perto=dict(j=(44, 50), e=(47, 55.5), pe=0), perna_longe=dict(j=(33, 51), e=(30, 55.5), pe=0),
         rabo=10, ordem=ORD),
    # 3 cede_b: mais pra tras, joelho cedendo, cabeca virada pra longe, boca aberta
    dict(tronco=(33, 47, -26), cabeca=dict(d=(-3, 2), ang=-18, olhos='arregalado+grito'), pescoco=(3, -3),
         braco_perto=dict(j=(42, 50), e=(53, 44)), braco_longe=dict(j=(44, 47), e=(55, 41)),
         perna_perto=dict(j=(42, 52), e=(46, 55.5), pe=0), perna_longe=dict(j=(30, 54), e=(26, 55.5), pe=0),
         rabo=20, ordem=ORD),
    # 4 aperto: cara a cara, antebracos enfiados entre ele e os dentes, olhos apertados com forca
    dict(tronco=(43, 44, 6), cabeca=dict(d=(-2, 1), ang=-4, olhos='apertado+dentes'), pescoco=(1, -3),
         braco_perto=dict(j=(52, 46), e=(55, 37)), braco_longe=dict(j=(54, 44), e=(58, 36)),
         perna_perto=dict(j=(49, 50), e=(50, 55.5), pe=0), perna_longe=dict(j=(38, 51), e=(34, 55.5), pe=0),
         rabo=-15, ordem=['rabo', 'perna_longe', 'tronco', 'marca', 'perna_perto', 'cabeca', 'braco_longe',
                          'braco_perto']),
    # 5 chute: joelhada / chute pra tirar o zumbi, uma perna levantada
    dict(tronco=(39, 42, -12), cabeca=dict(d=(-1, 1), ang=-6, olhos='bravo+grito'), pescoco=(1, -3),
         braco_perto=dict(j=(46, 44), e=(54, 41)), braco_longe=dict(j=(48, 41), e=(56, 38)),
         perna_perto=dict(j=(50, 44), e=(56, 49), pe=-10), perna_longe=dict(j=(38, 51), e=(38, 55.5), pe=0),
         rabo=0, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'cabeca', 'perna_perto',
                        'braco_perto']),
    # 6 arranca: empurrao final explosivo, bracos lancados, corpo inteiro avancando, gritando
    dict(tronco=(47, 47, 40), cabeca=dict(d=(-3, -2), ang=4, olhos='bravo+grito'), pescoco=(0, -3),
         braco_perto=dict(j=(56, 46), e=(65, 44)), braco_longe=dict(j=(58, 44), e=(67, 42)),
         perna_perto=dict(j=(55, 51), e=(56, 55.5), pe=0), perna_longe=dict(j=(35, 53), e=(25, 55.5), pe=-10),
         rabo=-50, ordem=ORD),
    # 7 costas_a: agarrado por tras: costas arqueadas, queixo pra cima, uma mao indo pra tras por cima do ombro
    dict(tronco=(41, 44, -14), cabeca=dict(d=(-1, 1), ang=-14, olhos='arregalado+grito'), pescoco=(2, -3),
         braco_perto=dict(j=(36, 36), e=(28, 33)), braco_longe=dict(j=(48, 44), e=(54, 47)),
         perna_perto=dict(j=(48, 50), e=(50, 55.5), pe=0), perna_longe=dict(j=(36, 51), e=(33, 55.5), pe=0),
         rabo=15, ordem=['rabo', 'perna_longe', 'braco_longe', 'tronco', 'marca', 'perna_perto', 'cabeca',
                         'braco_perto']),
    # 8 cotovelada: cotovelo enfiado pra tras
    dict(tronco=(42, 45, 18), cabeca=dict(d=(1, 1), ang=6, olhos='bravo+dentes'), pescoco=(-1, -3),
         braco_perto=dict(j=(28, 43), e=(36, 46)), braco_longe=dict(j=(49, 46), e=(55, 47)),
         perna_perto=dict(j=(49, 50), e=(51, 55.5), pe=0), perna_longe=dict(j=(36, 51), e=(31, 55.5), pe=0),
         rabo=25, ordem=ORD),
    # 9 mordido: acabou de levar a mordida: cabeca jogada de lado, boca escancarada, ombros encolhidos
    dict(tronco=(39, 46, -6), cabeca=dict(d=(-3, 4), ang=-20, olhos='apertado+grito'), pescoco=(3, -2),
         braco_perto=dict(j=(43, 46), e=(44, 40)), braco_longe=dict(j=(32, 44), e=(27, 47)),
         perna_perto=dict(j=(45, 51), e=(46, 55.5), pe=0), perna_longe=dict(j=(35, 52), e=(32, 55.5), pe=0),
         rabo=25, ordem=['rabo', 'braco_longe', 'perna_longe', 'tronco', 'marca', 'perna_perto', 'cabeca',
                         'braco_perto']),
]


# ---------------------------------------------------------------- ciclo continuo (quadros 10..19)
BOCAS['dentao'] = ['.BBBBB.',      # dentes cerrados, forcando
                   'BWBWBWB',
                   'BWBWBWB',
                   '.BBBBB.']
BOCAS['gemido'] = ['.BBBBB.',      # boca abrindo no auge do esforco
                   'BWWWWWB',
                   'BBBBBBB',
                   '.BBBBB.']
# caixa inteira do olho de perto, com a moldura (no ciclo o olho original some todo antes de redesenhar)
OLHO_INTEIRO = {'chaz': (23, 23, 34, 30), 'rilley': (21, 24, 33, 29), 'frankie': (21, 23, 30, 27)}


class PecasCiclo(PecasLuta):
    def __init__(self, nome, src):
        super().__init__(nome, src)
        self.P = copy.deepcopy(self.P)
        # boca maior que a das poses soltas: ajusta o lugar pra nao vazar do queixo nem grudar no nariz
        self.C = dict(self.C, boca={'chaz': (36, 32), 'rilley': (34, 31), 'frankie': (35, 32)}[nome])
        if nome == 'frankie':              # restos claros do peito que vinham junto com a orelha
            baixo = self.cabeca[36:, :20]
            for cor in (self.P['corpo'], self.P['corpo_escuro']):
                baixo[baixo == Q.emp(cor)] = 0
        # rabo sem os farelos do contorno do braco, que ficavam soltos no ar quando ele gira
        rb = self.rabo.copy()
        if nome == 'chaz':
            rb[:43, 11:] = 0
        ys, xs = np.nonzero(rb)
        partes = [Q.componente(rb, (int(x), int(y))) for y, x in zip(ys[::7], xs[::7])]
        self.rabo = max(partes, key=np.count_nonzero)

    def cabeca_com(self, cara):
        olhos = cara.partition('+')[0]
        if olhos == 'bravo':
            return super().cabeca_com(cara)
        guarda = self.cabeca
        x0, y0, x1, y1 = OLHO_INTEIRO[self.nome]
        self.cabeca = guarda.copy()
        self.cabeca[y0:y1 + 1, x0:x1 + 1] = self.pele
        c = super().cabeca_com(cara)
        self.cabeca = guarda
        if olhos == 'arregalado':          # canto de dentro escuro: olho redondo em vez de quadrado
            for (a0, b0, a1, b1) in self.P['olhos'][:1]:   # so o de perto: o de longe e pequeno demais
                for (xx, yy) in ((a0 + 1, b0 + 1), (a1 - 1, b0 + 1), (a0 + 1, b1 - 1), (a1 - 1, b1 - 1)):
                    c[yy, xx] = self.contorno
        return c


# no auge o corpo afunda 1-2 px nos joelhos (e a orelha da Rilley nao bate no alto do quadro).
# uma linha por quadro; vizinhas mudam pouco de proposito, e a ultima emenda na primeira.
# tronco (x, y, ang) | cabeca (dx, dy, ang) | mao perto | cotovelo perto | mao longe | cotovelo longe |
# pe perto x | pe longe x | giro do rabo | torcao 0..1 | cara
CICLO = [
    ((42.0, 44.0, 14), (-1.0, 1, 4), (58, 46), (50, 48.5), (60, 43), (53, 44), 50, 33, -20, 0.0, 'bravo+dentao'),
    ((41.0, 43.5, 8), (-1.0, 1, 0), (58, 44), (50, 48), (60, 43), (52, 44), 50, 32, -13, 0.0, 'bravo+dentao'),
    ((39.5, 44.5, 2), (-1.5, 1, -5), (57.5, 41), (49.5, 47), (59, 44), (51, 45), 49, 31, -6, 0.0, 'apertado+dentao'),
    ((38.0, 45.3, -5), (-2.0, 2, -10), (57.5, 37), (49.5, 45.5), (58, 45), (50, 46), 48, 30, 2, 0.0, 'apertado+gemido'),
    ((37.0, 46.0, -9), (-2.5, 2, -14), (58, 33.5), (50, 43.5), (58, 46), (49, 47), 48, 30, 8, 0.0, 'apertado+gemido'),
    ((38.0, 45.5, -5), (-2.0, 2, -10), (58, 35.5), (50, 44.5), (58, 45), (50, 46), 48, 30, 2, 0.0, 'apertado+gemido'),
    ((39.5, 44.8, 2), (-2.0, 1, -4), (58, 39.5), (50.5, 46.5), (58, 44), (51, 45), 49, 31, -6, 0.2, 'arregalado+dentao'),
    ((40.5, 44.5, 9), (-2.5, 1, 4), (59, 42.5), (52.5, 47.5), (55, 44), (49, 46), 50, 32, -14, 0.6, 'arregalado+dentao'),
    ((41.5, 45.0, 16), (-3.5, 2, 12), (60, 45), (54, 49.5), (53, 45), (48, 46), 51, 33, -22, 1.0, 'arregalado+dentao'),
    ((42.5, 44.5, 16), (-2.0, 1, 8), (59, 46.5), (52, 49.5), (57, 44), (51, 45), 51, 34, -23, 0.5, 'bravo+dentao'),
]


def pose_ciclo(linha):
    """devolve (pose, encaixes): na torcao o ombro de perto cruza o peito e a raiz do rabo aparece nas costas."""
    tr, cab, mp, cp, ml, cl, xp, xl, rabo, tor, cara = linha
    enc = dict(Q.ENC)
    enc['ombro_perto'] = (-1.0 + 5.0 * tor, -3.6 + 0.6 * tor)
    enc['ombro_longe'] = (3.0 - 3.0 * tor, -4.0)
    enc['rabo'] = (-4.6 + 3.2 * tor, 5.6 - 1.2 * tor)
    C = (tr[0], tr[1])
    qp = Q.soma(C, Q.rot(enc['quadril_perto'], tr[2]))
    ql = Q.soma(C, Q.rot(enc['quadril_longe'], tr[2]))
    jp = ((qp[0] + xp) / 2 + 2.5, (qp[1] + 55.5) / 2 - 0.5)
    jl = ((ql[0] + xl) / 2 + 1.0, (ql[1] + 55.5) / 2)
    ordem = [x for x in ORD if not (x == 'marca' and tor > 0)]
    if tor >= 0.5:                         # costas viradas pra ca: o rabo sai na frente do tronco
        ordem.remove('rabo')
        ordem.insert(ordem.index('tronco') + 1, 'rabo')
    pose = dict(tronco=tr, cabeca=dict(d=(cab[0], cab[1]), ang=cab[2], olhos=cara), pescoco=(0, -3),
                braco_perto=dict(j=cp, e=mp), braco_longe=dict(j=cl, e=ml),
                perna_perto=dict(j=jp, e=(xp, 55.5), pe=0), perna_longe=dict(j=jl, e=(xl, 55.5), pe=0),
                rabo=rabo, ordem=ordem)
    return pose, enc


def desenha_ciclo(pc, linha):
    pose, enc = pose_ciclo(linha)
    antes = Q.ENC
    Q.ENC = enc
    try:
        return Q.desenha_quadro(pc, pose)
    finally:
        Q.ENC = antes


def gera(src, out, contato=None):
    folhas = {}
    caixas = {}
    for nome in ('chaz', 'rilley', 'frankie'):
        pc = PecasLuta(nome, src)
        pcc = PecasCiclo(nome, src)
        feitos = [Q.desenha_quadro(pc, p) for p in POSES] + [desenha_ciclo(pcc, l) for l in CICLO]
        img = Q.para_img(np.concatenate([f[0] for f in feitos], axis=1))
        img.save(os.path.join(out, nome + '_luta.png'))
        folhas[nome] = (img, pc)
        caixas[nome + 'Luta'] = [f[1] for f in feitos]
    with open(os.path.join(out, 'luta_3.json'), 'w') as f:
        json.dump({'chazLuta': caixas['chazLuta'], 'rilleyLuta': caixas['rilleyLuta']}, f)
        f.write('\n')
    if contato:
        folha_contato(folhas, contato)


def folha_contato(folhas, arq, z=6):
    cel = Q.NL * z
    topo = 14
    W = cel * (1 + len(NOMES))
    H = (Q.NA * z + topo) * len(folhas)
    im = Image.new('RGBA', (W, H), (196, 200, 206, 255))
    dr = ImageDraw.Draw(im)
    for r, (nome, (img, pc)) in enumerate(folhas.items()):
        y0 = r * (Q.NA * z + topo)
        orig = Image.new('RGBA', (Q.NL, Q.NA), (0, 0, 0, 0))
        orig.alpha_composite(Q.para_img(pc.orig), (Q.DX, 0))
        quadros = [orig] + [img.crop((i * Q.NL, 0, (i + 1) * Q.NL, Q.NA)) for i in range(len(NOMES))]
        rot_ = [nome + ' parado'] + ['%d %s' % (i, n) for i, n in enumerate(NOMES)]
        for i, q in enumerate(quadros):
            x0 = i * cel
            dr.rectangle([x0, y0 + topo, x0 + cel - 1, y0 + topo + Q.NA * z - 1],
                         fill=(214, 218, 224, 255) if i % 2 else (204, 208, 214, 255))
            im.alpha_composite(q.resize((Q.NL * z, Q.NA * z), Image.NEAREST), (x0, y0 + topo))
            dr.line([x0, y0 + topo + 62 * z, x0 + cel - 1, y0 + topo + 62 * z], fill=(220, 40, 40, 255), width=2)
            # peito do zumbi (x 60-62), so de referencia
            dr.rectangle([x0 + 60 * z, y0 + topo + 38 * z, x0 + 63 * z - 1, y0 + topo + 48 * z],
                         outline=(40, 150, 40, 255))
            dr.text((x0 + 4, y0 + 2), rot_[i], fill=(0, 0, 0, 255))
    im.save(arq)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(AQUI, '..', 'assets', 'sprites'))
    ap.add_argument('--out', default=None, help='pasta de saida (padrao: a mesma do --src)')
    ap.add_argument('--contato', default=None, help='salva tambem uma folha de contato ampliada')
    a = ap.parse_args()
    gera(a.src, a.out or a.src, a.contato)
