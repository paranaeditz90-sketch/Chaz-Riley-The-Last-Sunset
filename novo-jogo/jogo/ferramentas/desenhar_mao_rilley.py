#!/usr/bin/env python3
"""A mao de Rilley de perto, na cena da janela (sistemas/janela3d.js). Uso: python3 ferramentas/desenhar_mao_rilley.py [previa.png]

E a mesma escultura das patas do LM (ferramentas/desenhar_patas_3d.py): as mesmas medidas, tres dedos e o polegar, cor chapada, uma sombra e o contorno
de 1 pixel, com as cores que Rilley ja tem no jogo (dados/armas.json, "maos"). PROVISORIA: o LM pode gerar a dele; o tamanho e os quadros sao estes.
Sai em assets/janela: rilleyMao.png (de frente: 0 aberta, 1 fechando, 2 fechada), rilleyPalma.png (de cima: 0 a 6 cartuchos, 7 fechando, 8 fechada) e
cartuchoCai.png (o cartucho caindo, 4 quadros de 40)."""
import json, os, sys
import numpy as np
from PIL import Image
import desenhar_patas_3d as D
SAI = os.path.join(D.AQUI, '..', 'assets', 'janela'); V = lambda *a: np.array(a, float); un = lambda v: v / np.linalg.norm(v)
M = json.load(open(os.path.join(D.AQUI, '..', 'dados', 'armas.json'), encoding='utf-8'))['maos']['rilley']
D.RAMPAS['pelo'] = [D.cor(M['sombra']), D.cor(M['cor']), D.cor(M['cor'])]; D.CONT_LM = D.cor(M['contorno'])

def mao(P):
    """palma c, dedos pra v, lado l, o lado de dentro da mao pra n; f: 0 aberta, 1 fechada"""
    c, v, n, f, e = V(*P['c']), un(V(*P['v'])), un(V(*P['n'])), P.get('f', 0), P.get('k', 1.0); l = np.cross(n, v); base = np.stack([l, n, v]); pecas = []
    C = lambda g, mat, fn: pecas.append((g, mat, fn)); cot, u, alto = V(*P['cot']), P.get('dedo', 1.0), P.get('alto', 1.0)
    C('dir', 'pelo', lambda p: D.liso(D.ovo((p - c) @ base.T, (0, 0, 0), (3.5 * e, 1.5 * e + f * .9, 3.3 * e)), D.capsula(p, c - v * 2.0 * e - n * .2, cot, 2.1 * e, 3.4 * e), 1.6))
    for i, d in enumerate([-1., 0., 1.]):
        r = c + v * 2.6 * e + l * d * 2.15 * e + n * .25; j = r + v * (2.2 * u - f * 1.0) * e + n * (.3 + f * 2.0 * alto) * e + l * d * (.45 - f * .45) * e; q = j + v * (1.7 * u - f * (1.9 + 1.7 * u) * (.6 + .4 * alto)) * e + n * (.55 + f * .9 * alto) * e
        C('de%d' % i, 'pelo', lambda p, a=r, b=j: D.capsula(p, a, b, 1.3 * e, 1.25 * e)); C('de%d' % i, 'pelo', lambda p, a=j, b=q: D.capsula(p, a, b, 1.25 * e, 1.12 * e))
    s = P.get('polegar', 1); a = c + l * s * 2.7 * e - v * .6 * e + n * .3; b = c + l * s * (4.5 - f * 2.6) * e + v * (1.5 + f * .4) * e + n * (.9 + f * 2.3 * alto) * e
    C('dq', 'pelo', lambda p: D.capsula(p, a, b, 1.25 * e, 1.1 * e))
    for i, (x, z, g) in enumerate([(-1.7, .9, .25), (.1, 1.5, -.2), (1.8, .7, .35), (-.9, -1.0, -.35), (1.0, -1.2, .15), (.2, .2, 1.2)][:P.get('balas', 0)]):
        o = c + l * x * e + v * z * e + n * ((2.0 if i < 5 else 3.5) * e); t = l * np.sin(g) + v * np.cos(g); bala(C, ('dp', 'dd0', 'dd1', 'dd2', 'esq', 'b5')[i], o, t, .8 * e)
    return pecas
def bala(C, g, o, t, r):
    C(g, 'cartucho', lambda p: D.capsula(p, o - t * r * .7, o + t * r * 1.6, r, r)); C(g, 'latao', lambda p: D.capsula(p, o - t * r * 1.75, o - t * r * 1.25, r * 1.08, r * 1.08))
def solta(P):
    pecas = []; bala(lambda g, m, f: pecas.append((g, m, f)), 'b', V(0, 0, 30), un(V(*P['t'])), 1.3); return pecas

D.cena = lambda P: P['faz'](P); FIXO = dict(pos=(0, 0, 0), rot=(0, 0, 0))
FRENTE = dict(c=(-3.4, -5.2, 24), v=(1, .16, -.08), n=(-.12, 1, -.42), cot=(-22, -14.5, 16), polegar=-1, dedo=.72, k=1.2, faz=mao, **FIXO)
CIMA = dict(c=(0, -1.6, 21), v=(.1, 1, .12), n=(0, .12, -1), cot=(-5, -20, 19), polegar=-1, dedo=.62, k=1.28, faz=mao, **FIXO)
if __name__ == '__main__':
    folhas = {'rilleyMao': [dict(FRENTE, f=f) for f in (0, .55, 1)], 'rilleyPalma': [dict(CIMA, balas=i) for i in range(7)] + [dict(CIMA, balas=3, f=.6, alto=1.35), dict(CIMA, balas=2, f=1, alto=1.75)]}
    for n, qs in folhas.items():
        s = Image.new('RGBA', (D.W * len(qs), D.H + D.SOBRA))
        for i, P in enumerate(qs): s.paste(D.foto(P)[0], (D.W * i, 0))
        s.save(os.path.join(SAI, n + '.png'), optimize=True); folhas[n] = s
    s = Image.new('RGBA', (160, 40))
    for i, t in enumerate([(.35, 1, -.2), (1, .35, -.4), (.7, -.7, .2), (-.5, -.8, -.5)]): s.paste(D.foto(dict(FIXO, t=t, faz=solta))[0].crop((100, 47, 140, 87)), (40 * i, 0))
    s.save(os.path.join(SAI, 'cartuchoCai.png'), optimize=True)
    json.dump({'rilleyMao': D.W, 'rilleyPalma': D.W, 'cartuchoCai': 40}, open(os.path.join(SAI, 'quadros.json'), 'w'))
    if len(sys.argv) > 1:
        v = Image.new('RGBA', (D.W * 4, 150 * 4), (150, 130, 100, 255)); k = 0
        for n in ('rilleyMao', 'rilleyPalma'):
            for i in range(folhas[n].width // D.W): v.alpha_composite(folhas[n].crop((D.W * i, 0, D.W * i + D.W, 149)), ((k % 4) * D.W, k // 4 * 150)); k += 1
        v.alpha_composite(s, (0, 450)); v.resize((v.width * 2, v.height * 2), 0).save(sys.argv[1])
