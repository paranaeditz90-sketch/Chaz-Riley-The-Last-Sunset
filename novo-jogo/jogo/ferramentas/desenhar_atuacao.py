#!/usr/bin/env python3
"""Poses de ATUACAO das cenas de historia: o corpo que reage (Chaz, Rilley, LM e Frankie).

Uso:  python3 ferramentas/desenhar_atuacao.py [--contato ARQUIVO.png]     (depois rode construir.py)

  <id>_atuacao.png         quadros de 52x64, pe na linha 61, olhando pra direita. A cabeca vai com a cara NEUTRA do parado.
  <id>_atuacao_frente.png  a mesma grade, so com o que passa na frente da cara (as patas na boca, os bracos no susto).
  abraco_chaz_lm.png       quadros de 80x64: os dois abracados, a cara do Chaz por cima do ombro do LM.
  dados/atuacao.json       onde cada pose comeca, quantos quadros tem e onde a cabeca ficou em cada um: [dx, dy, angulo].
A cara (emocao, boca falando, lagrima, piscada) o jogo desenha por cima, com as folhas de rosto de sempre (sistemas/atuacao.js).

Mesmo metodo e mesmas pecas de desenhar_ferido.py: a cabeca e a marca do peito sao os pixels do proprio parado; tronco,
bracos, pernas e rabo sao desenhados em cada pose, nas cores do sprite, com 1 px de contorno.
Poses: susto (encolhe, bracos na cara, depois fica encolhido tremendo) | boca (patas na boca) | maos (olhando a propria pata
tremer, a outra segura a arma pra baixo) | agachado (um joelho no chao, a pata no chao) | sentada (no chao, mexendo na unha).
"""
import argparse
import json
import math
import os

import numpy as np
from PIL import Image

import desenhar_ferido as F
import desenhar_quedas as dq
from desenhar_ferido import L, A, CHAO, SPR, cone
from desenhar_quedas import cola, inclina

DADOS = os.path.join(F.AQUI, '..', 'dados', 'atuacao.json')


class Ator(F.Bicho):
    def __init__(self, nome):
        super().__init__(nome)
        murcha = self.cab
        self.cab = self.pc.cabeca.copy()
        self.cab_murcha = self.cab.copy()
        if nome == 'rilley': self.cab_murcha[:14] = murcha[:14]     # orelha pra tras, a mesma das folhas de ferido

    def cabeca(self, t, cb):
        dx, dy, ang = cb['d'][0], cb['d'][1], cb.get('ang', 0)
        px, py = self.pc.P['pescoco']
        spr, piv = inclina(self.cab_murcha if cb.get('murcha') else self.cab, (px, py), ang)
        xs = np.where(spr.any(0))[0]
        dx = max(-xs[0], min(dx, L - 1 - xs[-1]))
        cola(t, spr, dx, dy - (piv[1] - py))
        self.rosto = [int(dx), int(dy), ang]

    def perna_sentada(self, t, h, pe, lado):
        """sentado no chao: coxa deitada pra frente, joelho um pouco alto, sola do pe virada pra direita"""
        cor = self.base if lado == 'perto' else self.esc
        g = .4 if self.nome == 'lm' else 0
        j = ((h[0] + pe[0]) / 2, 52.5 if lado == 'perto' else 51.5)
        m = cone(h, j, 4.2 - g, 3.7 - g) | cone(j, (pe[0] - 2, 57), 3.7 - g, 3.3 - g)
        self.pinta(t, m, cor, (h[0], h[1], 5) if lado == 'perto' else None)
        self.pinta(t, dq.m_bloco((pe[0], 55.4), 12, 5.0, 3.3, 3.4)[:, :L], cor, (pe[0] - 3, 57, 3) if lado == 'perto' else None)

    def abana(self, t, h, k):
        """o rabo do proprio parado, levantado: cada coluna sobe ou desce um tanto conforme a distancia do corpo"""
        spr, (rx, ry) = self.pc.rabo.copy(), self.pc.P['rabo']['raiz']
        spr[:ry - 2, rx - 1:] = 0; spr[:ry - 4, rx - 4:] = 0     # risco do braco que veio junto no recorte do rabo
        for c in range(rx + 4):
            for l in range(A):
                x, y = c + int(round(h[0] - 5.5)) - rx, l + int(round(h[1] - 3)) - ry + int(round((rx - c) * k))
                if spr[l, c] and 0 <= x < L and 0 <= y <= CHAO: t[y, x] = spr[l, c]

    def monta(self, P):
        t, fr = np.zeros((A, L), np.uint32), np.zeros((A, L), np.uint32)
        s = self.pc.P['pescoco'][0] - 26
        mv = lambda p: (p[0] + s,) + tuple(p[1:])
        n, h = mv(P['n']), mv(P['h'])
        g = .5 if self.nome == 'lm' else 0
        costas = ((n[0] + h[0]) / 2 - P.get('corcunda', 1), (n[1] + h[1]) / 2)
        tronco = cone(n, costas, 5.2 - g, 6.3 - g) | cone(costas, h, 6.3 - g, 6.0 - g)
        ob = mv(P['ob']) if 'ob' in P else (n[0] - 3.5, n[1] + 3.5)
        ol = mv(P['ol']) if 'ol' in P else (n[0] + 4, n[1] + 3.5)
        bp, bl = [mv(q) for q in P['bp']], [mv(q) for q in P['bl']]
        marca = None
        def pontinhos(c):
            pt = (c == self.k) & ~F.vizinhos(c == self.k) & ~F.vizinhos(c == 0)
            pt[:, :int(ob[0]) - 6] = pt[:, int(ob[0]) + 7:] = pt[int(ob[1]) + 5:] = False
            c[pt] = self.base
        ordem = [q for q in P['ordem'] if not (P.get('_sem') and q == 'marca')]
        for q in ordem:
            if q == 'rabo': self.rabo(t, (h[0] - 5, h[1] + 1), P.get('rabo', 0), P.get('abre', 1))
            elif q == 'abana': self.abana(t, h, P.get('rabo', 0))
            elif q == 'pl': self.perna(t, h, mv(P['pl']), 'longe')
            elif q == 'corpo': self.perna(t, h, mv(P['pp']), 'perto', tronco)
            elif q == 'tronco': self.pinta(t, tronco, self.base)
            elif q == 'joelho':
                x = h[0]
                self.pinta(t, cone((x - 1, h[1] + 2), (x + 1, 57), 3.8, 3.4) | cone((x + 1, 57), (x - 7, 57.4), 3.4, 3.1), self.esc)
                self.pinta(t, dq.m_bloco((x - 9, 56.6), 0, 4, 3.2, 3.2)[:, :L], self.esc)
            elif q == 'coxa':
                self.pinta(t, tronco, self.base)
                pe = mv(P['pp'])
                m = cone((h[0] + 1, h[1] + 1), (pe[0], h[1] + .5), 4.2, 3.9) | cone((pe[0], h[1] + .5), (pe[0], 55), 3.9, 3.5)
                self.pinta(t, m, self.base, (h[0], h[1], 5.5))
                self.pinta(t, dq.m_bloco((pe[0] + 1.2, 57.2), 90, 4.6 if self.nome == 'lm' else 5.3, 3.45, 3.6)[:, :L], self.base, (pe[0], 54, 3.5) if self.nome == 'lm' else None)
            elif q == 'spl': self.perna_sentada(t, h, mv(P['pl']), 'longe')
            elif q == 'spp': self.perna_sentada(t, h, mv(P['pp']), 'perto')
            elif q in ('bl', 'blF'): self.braco(t if q == 'bl' else fr, ol, *bl, 'longe', 3.4, P.get('fino', .3))
            elif q in ('bp', 'bpF'): c = t if q == 'bp' else fr; self.braco(c, ob, *bp, 'perto', P.get('solda', 3.4), P.get('fino', .3)); pontinhos(c)
            elif q == 'maoL': self.pata(fr, bl[1], 'longe')
            elif q == 'maoP': self.pata(fr, bp[1], 'perto')
            elif q == 'cabeca': self.cabeca(t, P['cabeca'])
            elif q == 'marca':
                mh, mw = self.pc.marca.shape
                marca = (int(round(n[0] + self.pc.marca_off[0] - .5 + P.get('md', (0, 0))[0])), int(round(n[1] + 1 + P.get('md', (0, 0))[1])))
                cola(t, self.pc.marca, *marca)
        if marca and not P.get('corta'):   # aparece inteira ou nao aparece (corta: o braco pode passar na frente de um pedaco)
            mk = self.pc.marca; x0, y0 = marca
            rec = np.where(fr != 0, fr, t)[y0:y0 + mk.shape[0], x0:x0 + mk.shape[1]]
            if ((mk != 0) & (rec != mk)).any(): return self.monta(dict(P, _sem=1))
        # contorno fechado: pixel de cor encostado no vazio (fora da cabeca, que vai igual ao original) vira contorno
        cab = np.zeros_like(t); self.cabeca(cab, P['cabeca'])
        v = np.pad(t == 0, 1, constant_values=True); furo = (t != 0) & (t != self.k) & (cab == 0) & (v[:-2, 1:-1] | v[2:, 1:-1] | v[1:-1, :-2] | v[1:-1, 2:])
        t[furo] = self.k
        if P.get('chao', True): assert np.where(t.any(1))[0].max() == CHAO, (self.nome, P, np.where(t.any(1))[0].max())
        return t, fr, self.rosto


# ---------------------------------------------------------------- as poses
EM_PE = ['rabo', 'pl', 'bl', 'corpo', 'marca', 'cabeca', 'bp']
def susto(nome):
    out = []
    # 0 o tranco: o corpo vai pra tras e os bracos sobem na frente da cara | 1 encolhe mais | 2 e 3 (loop) encolhido, patas no peito, tremendo
    for i, (nx, dy, hy, hx) in enumerate([(23, 3, 49, 22), (24, 7, 51, 21), (24, 5, 50, 21), (24, 5, 50, 21)]):
        if i < 2:
            bp, bl, ordem = [(27, 46 + dy * .4), (34, 34 + dy)], [(34, 45 + dy * .4), (39.5, 32 + dy)], ['rabo', 'pl', 'corpo', 'marca', 'cabeca', 'blF', 'bpF']
        else:
            j = i - 2
            bp, bl, ordem = [(23.5, 48.5), (31 + j, 45)], [(32, 48), (35.5 - j, 43.5)], ['rabo', 'pl', 'bl', 'corpo', 'bp', 'cabeca']
        out.append(dict(n=(nx, 37 + dy), h=(hx, hy), corcunda=1.6, pl=(16, 0, 0, 2.5), pp=(26, 0, 0, 2.5), ob=(nx - 3, 40.5 + dy), bp=bp, bl=bl, ordem=ordem,
                        cabeca=dict(d=(nx - 26 + (i == 3) * (1 if i == 3 else 0), dy), ang=[-3, 2, 0, 0][i], murcha=True), rabo=2, abre=.7))
    return out


def boca(nome):
    out = []
    for i, r in enumerate([0, 0, 1, 1]):        # 0 e 1: segurando; 2 e 3: o soluco (o ombro sobe e a cabeca desce)
        dy = 3 + r
        out.append(dict(n=(26, 37 + dy), h=(21, 49.5), corcunda=1.4 + r * .4, pl=(17, 0, 0, 1.5), pp=(25.5, 0, 0, 1.5), ob=(22.5, 41 + dy - r),
                        bp=[(27, 47 + dy * .4), (33.5 + (i % 2) * .6, 33.6 + dy)], bl=[(35, 46 + dy * .4), (38.5, 33 + dy)],
                        ordem=['rabo', 'pl', 'corpo', 'marca', 'cabeca', 'blF', 'bpF'], cabeca=dict(d=(0, dy), ang=0, murcha=True), rabo=1, abre=.8))
    return out


def maos(nome):
    out = []
    for i in range(4):                         # a pata de longe treme na frente dele; a de perto fica pra baixo, com a arma
        dy, tr = 3, [(0, 0), (1, -1), (0, 1), (-1, 0)][i]
        out.append(dict(n=(26, 37 + dy), h=(21, 49), corcunda=1.2, pl=(17, 0, 0, 1), pp=(25, 0, 0, 1), ob=(21.5, 41.5 + dy),
                        bp=[(20, 48), (26, 52)], bl=[(35.5, 49.5), (42.5 + tr[0], 45.5 + tr[1])], solda=3.6,
                        ordem=['rabo', 'pl', 'bl', 'corpo', 'cabeca', 'bpF'], cabeca=dict(d=(0, dy), ang=4, murcha=True), rabo=1, abre=.8))
    return out


def agachado(nome):
    out = []
    for i, r in enumerate([0, 0, 1, 1]):       # um joelho no chao, a pata no chao (o urso, a chave); respira
        dy = 8 + r
        out.append(dict(n=(30, 38 + dy), h=(19, 49.5), corcunda=2, pp=(30, 0, 0, 0), ob=(28.5, 42 + dy - 2), bp=[(32.5, 52 + r * .3), (39.5, 56)], bl=[(36, 50), (37, 53)],
                        ordem=['rabo', 'joelho', 'bl', 'coxa', 'cabeca', 'bp'], solda=4, cabeca=dict(d=(4, dy + 1), ang=5, murcha=True), rabo=0))
    return out


def sentada(nome):
    out = []
    for i in range(4):                         # no chao, pernas pra frente, uma pata raspando a unha da outra
        dy, m = 11 + (i == 3), [(0, 0), (1.4, -1), (0, 0), (1.4, 1)][i]
        out.append(dict(n=(24, 37 + dy), h=(20, 53.6), corcunda=1.6, pl=(39, 0), pp=(36, 0), ob=(21, 41 + dy), bp=[(22, 56 - (dy > 11)), (30 + m[0], 53 + m[1])], bl=[(32, 52), (35, 51)],
                        ordem=['rabo', 'spl', 'bl', 'tronco', 'spp', 'cabeca', 'bp'], solda=4, cabeca=dict(d=(-1, dy), ang=5, murcha=True), rabo=0, abre=.8, chao=False))
    return out


POSES = {'susto': susto, 'boca': boca, 'maos': maos, 'agachado': agachado, 'sentada': sentada}
QUEM = {'chaz': ['susto', 'agachado', 'boca'], 'rilley': ['susto', 'boca'], 'lm': ['susto', 'maos'], 'frankie': ['susto', 'boca', 'sentada']}


# ---------------------------------------------------------------- o abraco (80x64): Chaz na esquerda, LM na direita
def abraco():
    chaz, lm = Ator('chaz'), Ator('lm')
    NL = 80
    rosto = lambda n, c: dq.para_u32(Image.open(os.path.join(SPR, n + '_rostos.png')).crop((c * 52, 0, c * 52 + 52, 64)))
    feliz = {'chaz': rosto('chaz', 0), 'lm': rosto('lm', 0)}
    feliz['lm'][31:, 32:] = 0; feliz['lm'][32:, :] = 0      # a boca do LM fica escondida no ombro do Chaz

    def corpo(b, P, espelha):
        t, fr, (dx, dy, ang) = b.monta(P)
        cara, piv = inclina(feliz[b.nome], b.pc.P['pescoco'], ang)
        cola(t, cara, dx, dy - (piv[1] - b.pc.P['pescoco'][1]))
        return (t[:, ::-1], fr[:, ::-1]) if espelha else (t, fr)
    out, onde = [], []
    # quadro: distancia entre os dois, afunda, bracos (abre = de bracos abertos), tapinha, rabo
    for i, (dist, dy, abre, tapa, rb) in enumerate([(30, 0, 1, 0, .15), (17, 2, 0, 0, .25), (16, 1, 0, 0, -.2), (16, 1, 0, 2, .2), (17, 1, 0, 0, -.2), (17, 1, 0, 2, .2)]):
        comum = dict(h=(21, 48.5), corcunda=.4, pl=(18, 0, 0, .5), pp=(25, 0, 0, .5), rabo=rb)
        if abre:
            c = dict(comum, n=(26, 37 + dy), ob=(23, 41), bp=[(28, 44), (35, 40)], bl=[(33, 43), (39, 38)], ordem=['abana', 'pl', 'bl', 'corpo', 'cabeca', 'bpF'], cabeca=dict(d=(0, dy), ang=-2))
            l = dict(c, cabeca=dict(d=(0, dy), ang=-2))
        else:      # o braco do Chaz passa por cima, no ombro; o do LM por baixo, nas costas do Chaz
            c = dict(comum, n=(27, 37 + dy), ob=(25, 41 + dy), bp=[(32, 42 + dy), (40, 41.5 + dy - tapa)], bl=[(33, 44), (38, 44)], ordem=['abana', 'pl', 'corpo', 'cabeca', 'bpF'], cabeca=dict(d=(-1, dy), ang=-3))
            l = dict(comum, n=(27, 38 + dy), ob=(25, 44 + dy), bp=[(32, 47.5 + dy), (39, 47 + dy + tapa * .5)], bl=[(33, 44), (38, 44)], ordem=['abana', 'pl', 'corpo', 'cabeca', 'bpF'], cabeca=dict(d=(2, dy + 3), ang=4))
        (ct, cf), (lt, lf) = corpo(chaz, c, False), corpo(lm, l, True)
        q = np.zeros((A, NL), np.uint32)
        xc = 40 - 26 - dist // 2; xl = 40 - (51 - 28) + (dist - dist // 2)     # o pescoco do LM espelhado cai em 51 - 28
        for camada, x in ((lt, xl), (ct, xc), (lf, xl), (cf, xc)): cola(q, camada, x, 0)
        out.append(q); onde.append([xl, dy])
    return out, onde


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--contato')
    a = ap.parse_args()
    info, linhas = {'_sobre': 'Gerado por ferramentas/desenhar_atuacao.py, nao editar a mao. poses[nome] = i: primeiro quadro, rosto: um [dx, dy, angulo] por quadro. abraco: [x, y] do quadro do LM em cada quadro do abraco (a mochila dele).', 'personagens': {}}, []
    for nome in F.IDS:
        b, qs, fs, ps = Ator(nome), [], [], {}
        for pose in QUEM[nome]:
            r = [b.monta(P) for P in POSES[pose](nome)]
            for t, _, _ in r:
                baixo = int(np.where(t.any(1))[0].max()); assert baixo <= CHAO, (nome, pose, baixo)
            ps[pose] = {'i': len(qs), 'rosto': [x[2] for x in r]}
            qs += [x[0] for x in r]; fs += [x[1] for x in r]
        dq.para_img(np.concatenate(qs, 1)).save(os.path.join(SPR, nome + '_atuacao.png'), optimize=True)
        dq.para_img(np.concatenate(fs, 1)).save(os.path.join(SPR, nome + '_atuacao_frente.png'), optimize=True)
        info['personagens'][nome] = ps
        linhas.append((nome, b, qs, fs, ps))
    ab, info['abraco'] = abraco()
    dq.para_img(np.concatenate(ab, 1)).save(os.path.join(SPR, 'abraco_chaz_lm.png'), optimize=True)
    json.dump(info, open(DADOS, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if a.contato:
        c = Image.new('RGBA', (L * 13, A * 5), (118, 128, 138, 255))
        cara = {'susto': 10, 'boca': 12, 'maos': 10, 'agachado': 2, 'sentada': 12}
        for y, (nome, b, qs, fs, ps) in enumerate(linhas):
            R = Image.open(os.path.join(SPR, nome + '_rostos.png')).convert('RGBA'); C = Image.open(os.path.join(SPR, nome + '_careta.png')).convert('RGBA')
            c.alpha_composite(dq.para_img(b.pc.orig), (0, y * A))
            for pose, p in ps.items():
                for k, (dx, dy, ang) in enumerate(p['rosto']):
                    i = p['i'] + k; t = qs[i].copy()
                    f = C.crop((104, 0, 156, 64)) if pose == 'susto' and k < 2 else R.crop((cara[pose] * 52 + (k > 1) * 52 * (pose == 'boca'), 0, cara[pose] * 52 + 52 + (k > 1) * 52 * (pose == 'boca'), 64))
                    m, piv = inclina(dq.para_u32(f), b.pc.P['pescoco'], ang)
                    cola(t, m, dx, dy - (piv[1] - b.pc.P['pescoco'][1])); cola(t, fs[i], 0, 0)
                    c.alpha_composite(dq.para_img(t), ((1 + i) * L, y * A))
        for i, q in enumerate(ab): c.alpha_composite(dq.para_img(q), (i * 84, 4 * A))
        c.resize((c.width * 3, c.height * 3), Image.NEAREST).convert('RGB').save(a.contato)


if __name__ == '__main__':
    main()
