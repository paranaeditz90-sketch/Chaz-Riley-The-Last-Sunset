#!/usr/bin/env python3
"""As patas do LM segurando a escopeta em primeira pessoa (sistemas/proto3d.js). Uso: python3 ferramentas/desenhar_patas_3d.py [previa.png]

A escopeta e as patas sao esculpidas aqui com as MESMAS medidas do desenho de lado (1 unidade = 1 pixel da folha do LM: a arma de
sistemas/armas_arte.js tem 36 de comprimento, a pata tem raio 3,3, o braco 2,5) e fotografadas de dentro da cabeca dele, um raio por
pixel de arte. Depois vira pixel art do jeito das folhas: cor chapada da paleta (dados/armas.json, "maos", e COR_ARTE), uma sombra, e o
contorno escuro de 1 pixel por fora e entre os dedos, como na pata da 8B (assets/cutscene8b/lmPega.png).
Sai em assets/proto3d: lmFpTiro.png (parado, tiro, bombeada, correndo) e lmFpRecarga.png (recarga e a pata que alcanca), quadros de 240."""
import json, os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQUI, '..', 'assets', 'proto3d')
W, H, SOBRA, F = 240, 135, 14, 170.0     # SOBRA: linhas a mais embaixo, pro balanco do passo nunca mostrar o corte
MAO = json.load(open(os.path.join(AQUI, '..', 'dados', 'armas.json'), encoding='utf-8'))['maos']['lm']
cor = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
CONT_LM, CONT_ARMA = cor(MAO['contorno']), cor('#160f18')
k, m, l, h = cor('#272b36'), cor('#4d5564'), cor('#848fa1'), cor('#d5dde8')
D, Wd, L = cor('#4c2a16'), cor('#7e4a25'), cor('#b37339')
RAMPAS = {'pelo': [cor(MAO['sombra']), cor(MAO['cor']), cor(MAO['cor'])], 'metal': [k, m, l], 'cano': [m, l, h], 'tubo': [k, m, l], 'pau': [D, Wd, L], 'telha': [D, Wd, L], 'couro': [cor('#3b2a21')] * 3,
          'cartucho': [cor('#7c201c'), cor('#c0372e'), cor('#e8695a')], 'latao': [cor('#8a611d'), cor('#e2b045'), cor('#e2b045')], 'furo': [cor('#160f18')] * 3}
LUZ = np.array([-0.45, 0.8, -0.4]); LUZ /= np.linalg.norm(LUZ)

def giro(yaw, pit, rol):
    a, b, c = np.radians([yaw, pit, rol]); ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    Y = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]); X = np.array([[1, 0, 0], [0, cb, sb], [0, -sb, cb]]); Z = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])
    return Y @ X @ Z     # pit > 0 levanta a ponta

def capsula(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); v = b - a; q = p - a; t = np.clip((q @ v) / max(1e-9, v @ v), 0, 1); return np.linalg.norm(q - t[:, None] * v, axis=1) - (ra + (rb - ra) * t)
def caixa(p, c, meia, r):
    q = np.abs(p - np.array(c, float)) - (np.array(meia, float) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def ovo(p, c, raios):
    q = (p - np.array(c, float)) / np.array(raios, float); n = np.linalg.norm(q, axis=1); return (n - 1) * min(raios)
def liso(a, b, r): e = np.clip(0.5 + 0.5 * (b - a) / r, 0, 1); return b + (a - b) * e - r * e * (1 - e)

def cena(P):
    """lista de pecas: (grupo do contorno, material, funcao de distancia). As da arma sao no espaco dela (z = pra ponta, y = pra cima, 0 = o cabo)."""
    R, G, tel = giro(*P['rot']), np.array(P['pos'], float), P.get('telha', 0.0)
    arma = lambda p: (p - G) @ R; mundo = lambda q: G + R @ np.array(q, float); pecas = []
    A = lambda mat, f, g='arma': pecas.append((g, mat, lambda p: f(arma(p)))); C = lambda g, mat, f: pecas.append((g, mat, f))
    A('cano', lambda q: capsula(q, (0, 3, 8), (0, 3, 25.6), 1.25, 1.25)); A('furo', lambda q: capsula(q, (0, 3, 25.8), (0, 3, 26.6), .75, .75)); A('latao', lambda q: ovo(q, (0, 4.6, 24.6), (.5, .6, .5)))
    A('tubo', lambda q: capsula(q, (0, .3, 8), (0, .3, 21.8), 1.15, 1.15)); A('metal', lambda q: caixa(q, (0, 1.7, 4.8), (1.75, 2.6, 5), .8), 'caixa')
    A('pau', lambda q: capsula(q, (0, 1.5, .5), (0, -1.0, -9.5), 1.35, 1.9), 'coronha')
    A('telha', lambda q: caixa(q, (0, .2, 15.8 - tel), (2.1, 2.2, 5.1), 1.1), 'telha')
    # pata direita no cabo: a bola da pata, tres dedos fechando por fora e o polegar por cima
    cb = [.7, .1, -.8]; C('dir', 'pelo', lambda p: liso(ovo(arma(p), cb, (3.0, 2.9, 3.4)), capsula(p, mundo(cb), P['cotD'], 2.35, 3.6), 1.6))
    for i, (y, z) in enumerate([(1.75, 2.0), (-.1, 2.35), (-1.9, 1.9)]): A('pelo', lambda q, y=y, z=z: capsula(q, (2.5, y, z - 1.6), (1.7, y - .1, z + .5), 1.12, 1.02), 'dd%d' % i)
    A('pelo', lambda q: capsula(q, (-.9, 2.6, -1.6), (-1.5, 2.7, 1.2), 1.15, 1.0), 'dp')
    # pata esquerda: na telha, no cartucho ou esticada
    E = P.get('esq', 'telha')
    if E == 'telha':
        c = np.array([-1.0, -1.1, 15.6 - tel]); C('esq', 'pelo', lambda p: liso(ovo(arma(p), c, (3.0, 2.7, 3.1)), capsula(p, mundo(c + [-.8, -1.2, -1.2]), P['cotE'], 2.3, 3.5), 1.6))
        for i, z in enumerate([-2.3, 0., 2.3]): A('pelo', lambda q, z=z: capsula(q, (-2.75, -.1, 15.4 - tel + z), (-1.75, 2.25 - abs(z) * .1, 15.7 - tel + z), 1.12, 1.0), 'de%d' % i)
    elif E:
        c, ab = np.array(E, float), P.get('aberta', 0); v = c - np.array(P['cotE'], float); v /= np.linalg.norm(v); lado = np.cross([0, 1, 0], v); lado /= np.linalg.norm(lado); cima = np.cross(v, lado)
        C('esq', 'pelo', lambda p: liso(ovo(p, c, (2.95, 2.75, 2.95)), capsula(p, c, P['cotE'], 2.3, 3.5), 1.4))
        for i, d in enumerate([-1.0, 0., 1.0]):
            a = c + v * 1.5 + lado * d * 1.75 + cima * .9; b = c + v * (3.3 if ab else 2.7) + lado * d * (2.2 if ab else 1.8) + cima * (.9 if ab else -.1); C('de%d' % i, 'pelo', lambda p, a=a, b=b: capsula(p, a, b, 1.2, 1.3))
        a = c + lado * 2.3 + v * .2; b = c + lado * (3.1 if ab else 2.6) + v * (1.2 if ab else 2.0); C('dq', 'pelo', lambda p: capsula(p, a, b, 1.05, 1.0))
        if P.get('bala'):
            a2 = c + v * 2.7 + cima * 1.0; t = R @ np.array([0, 0, 1.0]); C('bala', 'cartucho', lambda p: capsula(p, a2 + t * .6, a2 + t * 3.2, .95, .95)); C('bala', 'latao', lambda p: capsula(p, a2 - t * .3, a2 + t * .1, 1.0, 1.0))
    if P.get('capsula'): a = np.array(P['capsula'][:3], float); v = np.array(P['capsula'][3:], float); C('solta', 'cartucho', lambda p: capsula(p, a, a + v * 2.4, .9, .9)); C('solta', 'latao', lambda p: capsula(p, a - v * .7, a - v * .3, .95, .95))
    return pecas

def foto(P):
    A = H + SOBRA; x, y = np.meshgrid(np.arange(W) + .5, np.arange(A) + .5); d = np.stack([(x - W / 2) / F, (H / 2 - y) / F, np.ones_like(x)], -1).reshape(-1, 3); n = np.linalg.norm(d, axis=1); d /= n[:, None]
    pecas = cena(P); t = np.full(len(d), 6.0); vivo = np.ones(len(d), bool); quem = np.full(len(d), -1)
    def dist(p): v = np.stack([f(p) for _, _, f in pecas]); return v.min(0), v.argmin(0)
    for _ in range(70):
        i = np.nonzero(vivo)[0]
        if not len(i): break
        e, q = dist(d[i] * t[i, None]); t[i] += e * .9; ok = e < .02; quem[i[ok]] = q[ok]; vivo[i[ok]] = False; vivo[i[t[i] > 90]] = False
    img = np.zeros((A * W, 4), np.uint8); i = np.nonzero(quem >= 0)[0]; p = d[i] * t[i, None]; e = .05
    nor = np.stack([dist(p + np.eye(3)[a] * e)[0] - dist(p - np.eye(3)[a] * e)[0] for a in range(3)], -1); nor /= np.linalg.norm(nor, axis=1)[:, None] + 1e-9; b = nor @ LUZ
    R, G = giro(*P['rot']), np.array(P['pos'], float); q = (p - G) @ R; tel = P.get('telha', 0.0)
    for j, ii in enumerate(i):
        g, mat, _ = pecas[quem[ii]]; r = RAMPAS[mat]; v = b[j]
        if mat == 'pelo': c = r[0] if v < .02 else r[1]
        else:
            c = r[0] if v < .1 else r[1] if v < (.9 if mat in ('cano', 'pau') else .72) else r[2]
            if mat == 'pau' and v >= .1: s = q[j, 0] + .35 * np.sin(q[j, 2] * .55); c = L if -.75 < s < .5 else Wd if abs(s) < 1.25 else c; c = D if abs(s - .95) < .1 and np.sin(q[j, 2] * 1.7) > .2 else c     # o veio da madeira
            if mat == 'telha' and int(np.floor((q[j, 2] - 15.8 + tel) * 1.0 + 40)) % 2 and v >= .1 and abs(q[j, 2] - 15.8 + tel) < 4.2: c = r[0] if v < .72 else r[1]     # as ranhuras da telha
            if mat == 'metal' and q[j, 0] > 1.2 and 3.2 < q[j, 2] < 7.2 and .8 < q[j, 1] < 2.9: c = k     # a janela por onde a capsula sai
        img[ii] = (*c, 255)
    img = img.reshape(A, W, 4); grupo = np.full(A * W, '', object); grupo[i] = [pecas[quem[ii]][0] for ii in i]; grupo = grupo.reshape(A, W); z = t.reshape(A, W); cheio = img[..., 3] > 0; fim = img.copy(); pelo = {'dir', 'esq', 'dp', 'dq', 'dd0', 'dd1', 'dd2', 'de0', 'de1', 'de2'}
    for yy in range(A):
        for xx in range(W):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                X, Y = xx + dx, yy + dy
                if not (0 <= X < W and 0 <= Y < A) or not cheio[Y, X]: continue
                ga, gb = grupo[yy, xx], grupo[Y, X]
                if not cheio[yy, xx]: fim[yy, xx] = (*(CONT_LM if gb in pelo else CONT_ARMA), 255); break
                if ga != gb and z[yy, xx] > z[Y, X] + (.0 if ga in pelo and gb in pelo else .25): fim[yy, xx] = (*(CONT_LM if gb in pelo else CONT_ARMA), 255); break
    return Image.fromarray(fim).copy(), (np.array(P['pos'], float) + giro(*P['rot']) @ np.array([0, 3, 27.0]))

FOGO = ['#ff9d2e', '#ffb43c', '#ffe27a', '#fff6cc', '#ffffff']     # as cores de desenharClarao (sistemas/arma.js)
def clarao(im, boca, raio, semente):
    r = np.random.RandomState(semente); cx, cy = W / 2 + F * boca[0] / boca[2], H / 2 - F * boca[1] / boca[2]; pt = im.load(); n = 7; pon = [(a / n * 2 * np.pi + r.rand() * .4, raio * (.72 + .4 * r.rand())) for a in range(n)]
    for y in range(int(cy - raio * 1.3), int(cy + raio * 1.3)):
        for x in range(int(cx - raio * 1.3), int(cx + raio * 1.3)):
            dx, dy = x + .5 - cx, y + .5 - cy; e = np.hypot(dx, dy); a = np.arctan2(dy, dx) % (2 * np.pi); alc = raio * .56
            for pa, pr in pon: q = abs((a - pa + np.pi) % (2 * np.pi) - np.pi); alc = max(alc, pr * max(0, 1 - q / .42))
            s = e / alc
            if s < 1 and 0 <= x < W and 0 <= y < im.height: pt[x, y] = (*cor(FOGO[4 if s < .3 else 3 if s < .45 else 2 if s < .65 else 1 if s < .82 else 0]), 255)

BASE = dict(pos=(6.2, -7.6, 25), rot=(-3, 1.5, 0), cotD=(15, -24, 12), cotE=(-13, -21, 17))
def q(**o): return {**BASE, **o}
TIRO = [q(), q(pos=(6.3, -7.3, 23.2), rot=(-3, 4, 0), fogo=(30, 3)), q(pos=(6.6, -6.6, 21), rot=(-4, 11, -3), fogo=(13, 5)), q(pos=(6.4, -7.2, 23.4), rot=(-3.5, 6, -1)),
        q(pos=(6.0, -7.8, 24.6), rot=(-5, 3, 7), telha=2.6), q(pos=(5.8, -8.0, 24.4), rot=(-6, 3, 10), telha=5.4, capsula=(11, -3.0, 29, .8, .5, .3)), q(pos=(6.0, -7.8, 24.6), rot=(-5, 2.5, 6), telha=2.6, capsula=(16, -2.2, 29, .3, -.8, .4)),
        q(pos=(8, -9.6, 25), rot=(-42, 16, 8), cotD=(17, -24, 14), cotE=(-9, -23, 19))]
INC = dict(pos=(7.4, -7.4, 26), rot=(-14, 13, 38), cotD=(17, -23, 13), cotE=(-13, -22, 17))
RECARGA = [q(pos=(6.8, -7.5, 25.4), rot=(-8, 7, 18)), q(**{**INC, 'esq': (-4.5, -14.0, 24), 'bala': 1}), q(**{**INC, 'esq': (1.2, -10.0, 28.5), 'bala': 1}), q(**{**INC, 'pos': (7.4, -7.0, 26.2), 'esq': (3.0, -8.4, 30)}), q(**{**INC, 'esq': (-1.5, -11.6, 26.5)}),
           q(pos=(8.2, -10.6, 25), rot=(-5, -5, 4), esq=(-6.5, -8.5, 27), aberta=1, cotE=(-15, -22, 14)), q(pos=(8.4, -11, 25), rot=(-5, -6, 4), esq=(-3.0, -4.6, 34), aberta=1, cotE=(-15, -21, 15)), q(pos=(8.4, -11, 25), rot=(-5, -6, 4), esq=(-3.6, -6.0, 31), cotE=(-15, -21, 15))]

if __name__ == '__main__':
    folhas = {'lmFpTiro': TIRO, 'lmFpRecarga': RECARGA}
    for nome, qs in folhas.items():
        s = Image.new('RGBA', (W * len(qs), H + SOBRA))
        for i, P in enumerate(qs):
            im, boca = foto(P)
            if P.get('fogo'): clarao(im, boca, *P['fogo'])
            s.paste(im, (W * i, 0))
        s.save(os.path.join(SAI, nome + '.png'), optimize=True); folhas[nome] = s
    f = os.path.join(SAI, 'quadros.json'); j = json.load(open(f)) if os.path.exists(f) else {}; j.update({n: W for n in folhas}); json.dump(j, open(f, 'w'))
    if len(sys.argv) > 1:
        v = Image.new('RGBA', (W * 4 + 12, (H + SOBRA + 4) * 4), (120, 132, 110, 255))
        for a, s in enumerate(folhas.values()):
            for i in range(8): v.alpha_composite(s.crop((W * i, 0, W * i + W, H + SOBRA)), ((i % 4) * (W + 4), (a * 2 + i // 4) * (H + SOBRA + 4)))
        v.resize((v.width * 2, v.height * 2), 0).save(sys.argv[1])
