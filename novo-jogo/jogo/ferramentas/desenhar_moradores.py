#!/usr/bin/env python3
"""Os moradores do modo Mundo (planos/mundo.md): gente comum do quarteirao, em cima dos quatro NPCs aprovados pelo LM.
A cabeca e o PIXEL ORIGINAL de npcs/*_parado.png (so muda a cor do pelo, o olho e a boca de cada cara). O tronco segue o desenho deles; braco e
perna sao desenhados em cada pose, na mesma grossura, com o contorno de 1 px e a sombra de cada um. Nenhum lembra os personagens da historia.
Quem existe, o pelo e a roupa: dados/mundo.json (moradores). Uso: python3 ferramentas/desenhar_moradores.py [--contato ARQUIVO.png]
Grava assets/mundo/<id>.png e <id>_d.png (3 anos depois: roupa gasta e remendada), quadros de 52x64 olhando pra direita, pe na linha 62:
  linha 0 = corpo sem cabeca; linha 1 = o que passa na frente da cabeca (braco levantado); linha 2 = as caras
e assets/mundo/moradores.json: onde fica a cabeca e a pata em cada quadro."""
import argparse, json, math, os
import numpy as np
from PIL import Image
from desenhar_estrelas import Tela, dil
AQUI = os.path.dirname(os.path.abspath(__file__)); SPR = os.path.join(AQUI, '..', 'assets', 'sprites', 'npcs'); SAI = os.path.join(AQUI, '..', 'assets', 'mundo')
W, H = 52, 64
def h(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def mist(a, b, k): return tuple(int(round(a[i] + (b[i] - a[i]) * k)) for i in range(3)) + (255,)

# ---------- especies: o que e de cada bicho no desenho aprovado ----------
# cor: o contorno, p pelo, s sombra, l membro de longe, b barriga, B sombra da barriga | troca: cor do original -> letra (pra mudar a pelagem)
ESP = {
    'urso': dict(o='1d0f06', p='8a572d', s='5a341b', l='794923', b='e2b467', B='bb8740', dx=0, rabo=(6, 41, 13, 52), corte=35,
                 olho=[(21, 23, 30, 28), (36, 23, 43, 28)], boca=(33, 31), fundo='p',
                 pelo={'8a572d': 'p', '835027': 'p', '5a341b': 's', '502d18': 's', '663b1d': 's', '432613': 's', '794923': 'l'}),
    'onca': dict(o='251306', p='d79733', s='a56e25', l='c08229', b='fef6c9', B='e2cf96', dx=3, rabo=(3, 32, 22, 52), corte=35,
                 olho=[(25, 24, 34, 28), (39, 24, 46, 28)], boca=(38, 31), fundo='p', pinta=True,
                 pelo={'d69532': 'p', 'd99732': 'p', 'da9934': 'p', 'a56e25': 's', 'b07625': 's', 'c98a2c': 's', 'c08229': 's', '9a6323': 's'}),
    'panda': dict(o='000519', p='262627', s='18181a', l='18181a', b='fbfaed', B='d8d3cd', dx=0, rabo=(6, 42, 12, 52), corte=35,
                  olho=[(20, 20, 30, 30), (36, 20, 42, 30)], boca=(34, 31), fundo='b', pelo={'262627': 'p', '18181a': 's', '0e0714': 's'}),
    'caramelo': dict(o='190c04', p='b7732b', s='794a18', l='8f5a20', b='feb163', B='d98f45', dx=0, rabo=(4, 40, 13, 52), corte=35,
                     olho=[(22, 21, 31, 29), (37, 21, 45, 28)], boca=(35, 32), fundo='p', pelo={'b7732b': 'p', '794a18': 's', 'feb163': 'b'}),
}
# pelagens que nao sao a do original (nenhuma azul, vinho, preta de cachorro, nem branca com ruivo: essas sao dos personagens)
PELO = {
    'grisalho': dict(p='8b8580', s='5d5856', l='77716d', b='cfc6b8', B='aaa093'), 'mel': dict(p='c08a3e', s='86592a', l='a87634', b='f0d59a', B='cda766'),
    'neve': dict(p='b9b6b4', s='85808a', l='9f9b9c', b='f4f0e6', B='d2ccc4'), 'cinza': dict(p='8e8a86', s='615c5c', l='797472', b='d9d2c6', B='b3aa9e'),
    'marrom': dict(p='6e4630', s='4a2c20', l='573524', b='f6ecd8', B='d6c6ae'), 'clara': dict(p='a89078', s='776250', l='917a64', b='e8dcc4', B='c6b69c'),
}

# ---------- cabecas ----------
def base(esp): return np.array(Image.open(os.path.join(SPR, esp + '_parado.png')).convert('RGBA'))
def cores(esp, pelo):
    E = ESP[esp]; C = {k: h(E[k]) for k in 'opslbB'}; C.update({k: h(v) for k, v in PELO.get(pelo, {}).items()}); C.update(w=h('f4ebdb'), i=h('26150b'), v=h('4a0e14'), t=h('b8505a'), n=h('fffdf4'), x=h('8fc8e8')); return C
def pintar_pelo(img, esp, C):
    o = img.copy()
    for de, letra in ESP[esp]['pelo'].items(): o[(img == np.array(h(de))).all(-1)] = C[letra]
    if esp == 'panda' and C['b'] != h(ESP['panda']['b']): o[(img == np.array(h('fbfaed'))).all(-1)] = C['b']; o[(img == np.array(h('d8d3cd'))).all(-1)] = C['B']
    return o
CARAS = ['neutra', 'pisca', 'fala', 'feliz', 'brava', 'susto', 'triste']
def rosto(esp, C, cara):
    E = ESP[esp]; c = pintar_pelo(base(esp), esp, C); c[E['corte']:] = 0
    # tira o que sobrou do rabo e do ombro
    if esp == 'onca': c[22:, :12] = 0
    T = Tela(W, H, C); T.t = c; fundo = E['fundo']; o1, o2 = E['olho']
    def limpa(x0, y0, x1, y1):
        if esp == 'panda':   # a mancha fica, so some o brilho do olho
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    if y0 + 2 < y < y1 - 1 and x0 + 2 < x < x1 - 1: T.px(x, y, 'p')
            return
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if c[y, x, 3] and x + 1 < W and c[y, x + 1, 3] and not (y >= 27 and abs(x - E['boca'][0]) < 5): T.px(x, y, fundo)   # a beirada da cabeca fica
    tinta = 'n' if esp == 'panda' else 'o'
    if cara in ('pisca', 'feliz', 'brava', 'susto', 'triste'):
        for k, (x0, y0, x1, y1) in enumerate((o1, o2)):
            if esp == 'panda': x0, x1 = (x0 + 2, x1 - 1) if k == 0 else (x0 + 1, x1 - 1); y0, y1 = y0 + 3, y1 - 3
            m, l = (x0 + x1) / 2, x1 - x0
            if cara == 'pisca': limpa(*(o1, o2)[k]); T.risco([(x0 + 1, y1 - 2), (x0 + 2, y1 - 1), (x1 - 2, y1 - 1), (x1 - 1, y1 - 2)], tinta)
            elif cara == 'feliz': limpa(*(o1, o2)[k]); T.risco([(x0 + 1, y1 - 1), (math.floor(m) - 1, y0 + 2), (math.floor(m) + 1, y0 + 2), (x1 - 1, y1 - 1)], tinta)
            elif cara == 'susto':
                limpa(*(o1, o2)[k]); r = min(3.1, l * .36); a, b = (y0 + y1) / 2 - .8, (y0 + y1) / 2 + .8; T.pinta(T.tubo((m, a, r), (m, b, r)), 'w'); T.dentro(T.tubo((m + .8, a, 1.2), (m + .8, b, 1.2)), 'i')
            elif cara == 'brava':
                if esp == 'panda': T.risco([(x0, y0 - 1), (x1, y0 + 2)] if k == 0 else [(x0, y0 + 2), (x1, y0 - 1)], 'n'); continue
                for x in range(x0, x1 + 1):   # a palpebra desce pro meio da cara
                    u = (x - x0) / l; u = u if k == 0 else 1 - u; yy = y0 + round(u * 2.4)
                    for y in range(y0 - 1, yy): T.px(x, y, fundo)
                    T.px(x, yy, 'o')
            elif cara == 'triste':
                if esp == 'panda': limpa(*(o1, o2)[k]); T.risco([(x0 + 1, y1 - 1), (x1 - 1, y1 - 2)] if k else [(x0 + 1, y1 - 2), (x1 - 1, y1 - 1)], 'n'); continue
                for x in range(x0, x1 + 1):   # a palpebra cai pro lado de fora
                    u = (x - x0) / l; u = 1 - u if k == 0 else u; yy = y0 + round(u * 2.4)
                    for y in range(y0 - 1, yy): T.px(x, y, fundo)
                    T.px(x, yy, 'o')
    bx, by = E['boca']
    if cara == 'fala': T.mapa(bx - 2, by, ['.oo.', 'ovvo', 'otto', '.oo.'])
    if cara == 'susto': T.mapa(bx - 1, by, ['oo', 'vv', 'oo'])
    if cara == 'feliz': T.mapa(bx - 2, by, ['oooo', '.tt.', '.oo.'] if esp != 'panda' else ['o..o', '.oo.'])
    return T.t

# ---------- chapeus e coisas na cabeca: (x, y) contados do meio do cocuruto ----------
TOPO = {'urso': (25, 7), 'onca': (30, 8), 'panda': (25, 7), 'caramelo': (27, 8)}
def chapeu(t, esp, qual, cor, C, gasto=0):
    if not qual: return t
    x, y = TOPO[esp]; K = dict(C); a = h(cor or 'c8453a'); K.update(a=a, A=mist(a, h('140c1c'), .32), L=mist(a, h('ffffff'), .35), k=h('17121c'), g=h('cfe6ee'), G=h('8fb4c4'))
    T = Tela(W, H, K); T.t = t.copy()
    if qual == 'touca':       # padeiro
        T.pinta(T.tubo((x - 7, y - 3.4, 3.6), (x, y - 4.4, 3.4), (x + 7, y - 3, 3.4)), 'a'); T.dentro(T.tubo((x - 9, y - 1, 1.6), (x + 8, y - .6, 1.2)), 'A', 'a'); T.pinta(T.poli((x - 9, y, 1), (x + 9, y, 1), (x + 9.4, y + 3.4, 1), (x - 9.4, y + 3.4, 1)), 'a'); T.risco([(x - 9, y + 3), (x + 9, y + 3)], 'A'); T.risco([(x - 4, y - 5), (x - 5, y - 2)], 'A'); T.risco([(x + 3, y - 5), (x + 3, y - 2)], 'A')
    elif qual == 'bone':
        T.pinta(T.poli((x - 10, y + 3, 1), (x - 9, y - 1), (x - 2, y - 4), (x + 6, y - 2.6), (x + 10, y + 3, 1)), 'a'); T.dentro(T.tubo((x - 9, y + 1.6, 1.4), (x - 3, y + 2, 1)), 'A', 'a'); T.dentro(T.tubo((x - 1, y - 2.4, .8), (x + 4, y - 1.8, .8)), 'L', 'a'); T.pinta(T.tubo((x + 8, y + 4, 1.3), (x + 17, y + 5.4, 1.1)), 'A')
    elif qual == 'boina':
        T.pinta(T.poli((x - 12, y + 2), (x - 9, y - 2.4), (x + 1, y - 4.4), (x + 11, y - .4), (x + 13, y + 3), (x + 4, y + 4), (x - 8, y + 4)), 'a'); T.dentro(T.tubo((x - 11, y + 3, 1.3), (x + 10, y + 3.4, 1.1)), 'A', 'a'); T.risco([(x, y - 5), (x, y - 5)], 'o')
        for i in range(-9, 11, 4): T.dentro(T.tubo((x + i, y - 3, .4), (x + i + 1, y + 2, .4)), 'L', 'a')
    elif qual == 'capacete':
        T.pinta(T.poli((x - 11, y + 3, 1), (x - 10, y - 2), (x - 1, y - 6), (x + 9, y - 2), (x + 11, y + 3, 1)), 'a'); T.dentro(T.tubo((x - 10, y + 2, 2), (x - 5, y + 2, 1.4)), 'A', 'a'); T.pinta(T.tubo((x - 1, y - 6, 1), (x, y + 1, 1)), 'L'); T.pinta(T.tubo((x - 13, y + 4, 1), (x + 15, y + 4, 1)), 'a')
    elif qual == 'lenco':     # lenco amarrado na cabeca, o no atras
        T.pinta(T.poli((x - 12, y + 5, 1), (x - 11, y - 1), (x - 3, y - 4), (x + 7, y - 3), (x + 11, y + 2, 1), (x + 2, y + 2.4)), 'a')
        for (i, j) in ((-7, 0), (-1, -2), (4, 0), (-10, 3), (8, 0)): T.px(x + i, y + j, 'L')
        T.pinta(T.tubo((x - 13, y + 6, 1.7), (x - 15, y + 10, 1.2)), 'a')
    elif qual == 'fone':
        T.risco([(x - 12, y + 8), (x - 11, y + 1), (x - 6, y - 4), (x + 5, y - 5), (x + 12, y - 1), (x + 14, y + 4)], 'k'); T.risco([(x - 6, y - 3), (x + 5, y - 4)], 'A'); T.pinta(T.tubo((x - 11, y + 11, 3), (x - 11, y + 15, 3)), 'a'); T.dentro(T.tubo((x - 13, y + 11, 1), (x - 13, y + 15, 1)), 'A', 'a')
    elif qual == 'palha':     # chapeu de palha, aba larga
        T.pinta(T.poli((x - 9, y + 3, 1), (x - 8, y - 3), (x, y - 6), (x + 8, y - 3), (x + 10, y + 3, 1)), 'a'); T.dentro(T.tubo((x - 8, y + 1, 1.6), (x - 4, y + 1, 1)), 'A', 'a'); T.dentro(T.tubo((x - 8, y + 1.6, .9), (x + 9, y + 1.6, .9)), 'k', 'a'); T.pinta(T.poli((x - 19, y + 5), (x - 8, y + 2.6), (x + 10, y + 2.6), (x + 21, y + 5), (x + 8, y + 7.4), (x - 8, y + 7.4)), 'a'); T.dentro(T.tubo((x - 14, y + 6, .8), (x + 14, y + 6, .8)), 'A', 'a')
        for i in range(-15, 18, 5): T.px(x + i, y + 4, 'L')
    elif qual == 'faixa':
        T.pinta(T.poli((x - 16, y + 5, 1), (x - 4, y + 2.6), (x + 12, y + 3.4, 1), (x + 12, y + 6, 1), (x - 4, y + 5.4), (x - 16, y + 8, 1)), 'a')
    elif qual == 'bobes':     # rolinhos no cabelo
        for i in (-8, -1, 6): T.pinta(T.tubo((x + i - 1.6, y - 1, 2.3), (x + i + 1.6, y - 1.6, 2.3)), 'a'); T.risco([(x + i - 2, y), (x + i + 3, y - 1)], 'A')
    if gasto and qual in ('bone', 'touca', 'boina', 'lenco', 'capacete'): T.px(x - 4, y, 'A'); T.px(x - 3, y + 1, 'A'); T.px(x + 5, y - 1, 'A'); T.px(x + 1, y - 2, 'A')
    return T.t
def oculos(t, esp, C):
    K = dict(C); K.update(k=h('17121c'), g=h('dff2f6')); T = Tela(W, H, K); T.t = t.copy()
    for x0, y0, x1, y1 in ESP[esp]['olho']:
        if esp == 'panda': y0 += 2; y1 -= 2
        T.risco([(x0, y0 - 1), (x1, y0 - 1), (x1 + 1, y0), (x1 + 1, y1), (x1, y1 + 1), (x0, y1 + 1), (x0 - 1, y1), (x0 - 1, y0), (x0, y0 - 1)], 'k')
    a, b = ESP[esp]['olho']; T.risco([(a[2] + 1, a[1] + 1), (b[0] - 1, b[1] + 1)], 'k'); T.risco([(a[0] - 1, a[1] + 1), (a[0] - 8, a[1])], 'k'); return T.t

# ---------- corpo ----------
def pata(k, frente=8, tras=-8, sobe=4.5):
    f = (k % 8) / 8
    if f < .5: return frente + (tras - frente) * f * 2, 0
    u = (f - .5) * 2; return tras + (frente - tras) * (.5 - .5 * math.cos(math.pi * u)), sobe * math.sin(math.pi * u)
BOB = [0, 1, 0, -1, 0, 1, 0, -1]
class Corpo:
    def __init__(s, P, gasto):
        s.P, s.esp, s.E, s.g = P, P['especie'], ESP[P['especie']], gasto; s.C = cores(s.esp, P.get('pelo')); C = s.C
        r = h(P.get('cor') or 'c8453a'); q = h(P.get('cor2') or 'f2ead8')
        if gasto: r, q = (mist(mist(c, h('6f6a62'), .34), h('1a1420'), .12) for c in (r, q))
        C.update(r=r, R=mist(r, h('140c1c'), .3), q=q, Q=mist(q, h('140c1c'), .24), z=mist(r, h('ffffff'), .3), y=h('e8d23a') if not gasto else h('a89a4a'), f=h('f4f0e2') if not gasto else h('b0a896'))
        s.dx = s.E['dx']; s.roupa = P.get('roupa', '')
    def tela(s): return Tela(W, H, s.C, s.dx, 0)
    def rabo(s, T, dy, abana=0):
        x0, y0, x1, y1 = s.E['rabo']; b = pintar_pelo(base(s.esp), s.esp, s.C); o = np.zeros_like(b); o[y0:y1 + 1, x0:x1 + 1] = b[y0:y1 + 1, x0:x1 + 1]
        if s.esp == 'onca': o[:36, 14:] = 0; o[36:44, 17:] = 0
        if s.esp == 'urso' or s.esp == 'panda': o[:43, 11:] = 0
        ys, xs = np.where(o[..., 3] > 0)
        for y, x in zip(ys, xs):
            d = dy + (abana if x < x0 + (x1 - x0) * .5 else 0)
            if 0 <= y + d < H: T.t[y + d, x] = o[y, x]
    def manga(s, perto): return s.roupa in ('camisa', 'moletom', 'xadrez', 'social', 'vestido', 'listrada', 'jardineira')
    def braco(s, T, om, cot, mao, perto=True):
        c = 'p' if perto else 'l'; m = T.tubo((*om, 3.1), (*cot, 2.8), (*mao, 2.9)); T.pinta(m, c, sem=T.tubo((om[0] + .5, om[1] - .5, 2.4), (om[0] + 1, om[1] - .5, 2.4)) if perto and not s.manga(1) else None)
        if perto: T.dentro(T.tubo((om[0] - 2.4, om[1] + 1, 1), (cot[0] - 1.6, cot[1] + 1.6, 1.1), (mao[0] - 1, mao[1] + 2.4, 1)), 's', 'p')
        if s.manga(1):
            longa = s.roupa in ('moletom', 'social'); k = .8 if longa else .55; ate = (om[0] + (cot[0] - om[0]) * (1 if longa else k), om[1] + (cot[1] - om[1]) * (1 if longa else k)); cor = {'vestido': 'r', 'social': 'q', 'jardineira': 'q'}.get(s.roupa, 'r')
            pts = [(*om, 3.1), (*ate, 3)] + ([(cot[0] + (mao[0] - cot[0]) * .7, cot[1] + (mao[1] - cot[1]) * .7, 2.8)] if longa else [])
            mm = T.tubo(*pts) & m; T.t[mm] = s.C[cor if perto else {'r': 'R', 'q': 'Q'}[cor]]
            if perto: T.dentro(T.tubo((om[0] - 2.4, om[1] + 1, 1), (ate[0] - 1.8, ate[1] + 1, 1)), {'r': 'R', 'q': 'Q'}[cor], cor)
            if s.roupa == 'listrada' and perto: T.dentro(T.tubo((om[0] - 3, om[1] + 2, .5), (om[0] + 3, om[1] + 2, .5)), 'q', 'r')
        if s.esp == 'onca' and not s.manga(1): T.px(round((om[0] + cot[0]) / 2), round((om[1] + cot[1]) / 2), 'o'); T.px(round(mao[0]), round(mao[1] - 1), 'o')
        x, y = round(mao[0]), round(mao[1]); T.px(x + 2, y + 1, 'o') if perto and mao[1] < 50 and mao[0] > om[0] + 8 else None
    def perna(s, T, q, pe, perto=True, joelho=None, giro=0):
        c = 'p' if perto else 'l'; x, y = pe; j = joelho or ((q[0] + x) / 2 + .8, (q[1] + y - 3) / 2)
        m = T.tubo((*q, 4.3), (*j, 4), (x, y - 3.4, 3.7)) | T.tubo((x - .8, y - 2.4, 2.9), (x + 3.2, y - 2.1, 2.6)); m[y_max(y):] = False; T.pinta(m, c)
        if perto: T.dentro(T.tubo((q[0] - 3.6, q[1], 1.1), (x - 3.6, y - 3, 1.3), (x + 4, y - .4, .7)), 's', 'p')
        if s.esp == 'onca':
            T.px(round(j[0]) - 2, round(j[1]), 'o'); T.px(round(j[0]) + 1, round(j[1]) + 1, 'o')
            for i in (0, 2, 4): T.px(round(x) + i, round(y) - 1, 'b')
        if s.roupa == 'jardineira': T.t[m & (T.t != s.C['o']).any(-1) & (np.arange(H)[:, None] < y - 3)] = s.C['r' if perto else 'R']
        if s.roupa == 'social': T.t[m & (T.t != s.C['o']).any(-1) & (np.arange(H)[:, None] < y - 3)] = h('3a3f58') if perto else h('2c3046')
    def camadas(s, tronco, perna):   # de vestido a perna de perto passa por baixo da barra
        for f in ((perna, tronco) if s.roupa == 'vestido' else (tronco, perna)): f()
    def tronco(s, T, dy, inc=0):
        X = lambda x, y: x + inc * (53 - y) / 16
        m = T.poli((X(15, 38), 36.5 + dy), (X(24, 35), 34.5 + dy), (X(34, 37), 36.5 + dy), (X(37, 45), 45 + dy), (36.4, 52 + dy), (26, 54.4 + dy), (15, 53 + dy), (X(13.6, 45), 46 + dy)); T.pinta(m, 'b' if s.esp == 'panda' else 'p'); tudo = T.t.copy()
        pele = 'b' if s.esp == 'panda' else 'p'; T.dentro(T.tubo((X(15, 40), 40 + dy, 1.6), (15.2, 48 + dy, 1.8), (18, 53 + dy, 1.4), (30, 53.6 + dy, .8)), 'B' if s.esp == 'panda' else 's', pele)
        if s.esp == 'panda': T.dentro(T.poli((X(14, 36), 35 + dy), (X(36, 36), 35 + dy), (X(36, 38), 38 + dy), (X(24, 38), 36.6 + dy), (X(14, 42), 43 + dy)), 'p'); T.dentro(T.tubo((14, 53.5 + dy, 2.2), (36, 53.5 + dy, 2.2)), 'p')
        else: T.dentro(T.poli((X(23, 38), 38.6 + dy), (X(30, 37), 36.8 + dy), (X(35.6, 42), 42 + dy), (35, 49 + dy), (29, 52.4 + dy), (23, 50.6 + dy), (X(20.8, 45), 45 + dy)), 'b')
        if s.esp == 'onca': [T.px(X(x, y), y + dy, 'o') for x, y in ((17, 47), (18, 47), (17, 48), (19, 51), (20, 51), (16, 43), (17, 42))]
        R, faixa = s.roupa, lambda a, b: m & (np.arange(H)[:, None] >= a + dy) & (np.arange(H)[:, None] < b + dy); som = T.tubo((X(15, 40), 40 + dy, 1.8), (15.2, 48 + dy, 2), (18, 53 + dy, 1.4)); lum = T.tubo((X(31, 38), 38 + dy, .9), (X(35, 43), 44 + dy, .9))
        def veste(mm, c='r', C_='R', L=None):
            T.t[mm] = s.C[c]; T.dentro(som, C_, c)
            if L: T.dentro(lum, L, c)
        if R in ('camisa', 'xadrez', 'listrada', 'social', 'moletom'):
            c, C_ = ('q', 'Q') if R == 'social' else ('r', 'R'); veste(faixa(0, 51 if R != 'moletom' else 52), c, C_, 'z' if c == 'r' else None)
            yb = 50 if R != 'moletom' else 51; T.t[faixa(yb, yb + 1)] = s.C[C_]
            if R == 'listrada': [T.t.__setitem__(faixa(a, a + 1) & (T.t == s.C['r']).all(-1), s.C['q']) for a in (39, 42, 45, 48)]
            if R == 'xadrez':
                for a in (39, 43, 47): T.t[faixa(a, a + 1)] = s.C['R']
                for x in (19, 24, 29, 34): T.dentro(T.tubo((X(x, 36), 36 + dy, .4), (x, 49 + dy, .4)), 'q')
            if R == 'social': T.pinta(T.poli((X(29, 38), 37 + dy, 1), (X(32, 38), 37 + dy, 1), (32.6, 46 + dy, 1), (31, 48 + dy, 1), (29.4, 46 + dy, 1)), 'r')
            if R == 'moletom': T.dentro(T.tubo((25, 48 + dy, 1.4), (33, 48 + dy, 1.4)), 'R'); T.risco([(X(28, 38), 38 + dy), (X(28, 41), 41 + dy)], 'f'); T.risco([(X(31, 38), 38 + dy), (X(31, 40), 40 + dy)], 'f')
        elif R == 'jardineira':   # camisa clara e macacao por cima, com duas alcas
            veste(faixa(0, 47), 'q', 'Q'); veste(faixa(45, 56)); a = T.poli((X(22, 40), 40 + dy, 1), (X(34, 40), 40 + dy, 1), (35.6, 47 + dy, 1), (20.6, 47 + dy, 1)); T.pinta(a, 'r')
            T.risco([(X(22, 36), 36 + dy), (X(23, 40), 40 + dy)], 'R'); T.risco([(X(33, 36), 36 + dy), (X(33, 40), 40 + dy)], 'R'); T.px(X(23, 41), 41 + dy, 'y'); T.px(X(33, 41), 41 + dy, 'y'); T.risco([(26, 43 + dy), (31, 43 + dy)], 'R')
        elif R == 'vestido':
            sa = T.poli((X(15, 38), 36.5 + dy), (X(34, 37), 36.5 + dy), (37, 45 + dy), (40, 55 + dy, 1), (11, 55 + dy, 1), (13.6, 46 + dy)); T.pinta(sa, 'r'); T.dentro(T.tubo((15, 40 + dy, 1.8), (13, 54 + dy, 2)), 'R', 'r'); T.dentro(T.tubo((13, 54.6 + dy, .7), (39, 54.6 + dy, .7)), 'z', 'r')
            for (x, y) in ((20, 41), (27, 39), (33, 43), (18, 48), (25, 46), (31, 50), (22, 52), (36, 51), (15, 52)): T.px(X(x, y), y + dy, 'q'); T.px(X(x, y) + 1, y + dy, 'q')
        elif R == 'avental':
            T.risco([(X(22, 36), 36 + dy), (X(24, 39), 39 + dy)], 'R'); T.risco([(X(33, 36), 36 + dy), (X(33, 39), 39 + dy)], 'R')
            a = T.poli((X(22, 39), 39 + dy, 1), (X(34, 39), 39 + dy, 1), (36.6, 45 + dy), (36.6, 54.6 + dy, 1), (19, 54.6 + dy, 1), (20, 45 + dy)); T.pinta(a, 'r'); T.dentro(T.tubo((20.6, 46 + dy, 1), (20, 54 + dy, 1)), 'R', 'r'); T.risco([(15, 46 + dy), (20, 46 + dy)], 'R'); T.risco([(25, 48 + dy), (33, 48 + dy)], 'R'); T.risco([(25, 49 + dy), (25, 51 + dy)], 'R'); T.risco([(33, 49 + dy), (33, 51 + dy)], 'R')
        elif R == 'colete':
            veste(faixa(0, 50)); T.dentro(T.poli((X(27, 36), 35 + dy), (X(33, 36), 35 + dy), (X(33, 44), 44 + dy), (31, 51 + dy), (29, 51 + dy)), 'b'); T.t[faixa(49, 50) & (T.t != s.C['b']).any(-1)] = s.C['R']
            if P_refl(s.P): [T.t.__setitem__(faixa(a, a + 2) & (T.t != s.C['b']).any(-1) & (T.t != s.C['o']).any(-1), s.C['y']) for a in (41, 46)]
        if s.g and R:   # 3 anos depois: remendo costurado, barra puida, sujeira
            T.dentro(T.poli((26, 43 + dy, 1), (31, 43 + dy, 1), (31, 47 + dy, 1), (26, 47 + dy, 1)), 'Q', 'r' if R != 'social' else 'q'); [T.px(x, y + dy, 'o') for x, y in ((26, 42), (29, 42), (32, 44), (32, 47), (28, 48), (25, 46))]
            for (x, y) in ((18, 50), (21, 48), (34, 49), (19, 42), (35, 46), (23, 52), (30, 51)): T.dentro(T.tubo((x, y + dy, .5), (x + 1, y + dy, .5)), 's')
def y_max(y): return int(round(y)) + 1
def P_refl(P): return P.get('refletivo')

# ---------- os quadros ----------
# cada pose devolve (corpo, frente, (dx, dy) da cabeca, (x, y) da pata de perto, (x, y) da pata de longe)
def quadros(P, gasto):
    out = []
    def quadro(f):
        s = Corpo(P, gasto); T, F = s.tela(), s.tela(); r = f(s, T, F); T.t[63:] = 0; out.append((T.t, F.t, r[0], (r[1][0] + s.dx, r[1][1]), (r[2][0] + s.dx, r[2][1])))
    OP, OL = (17, 39.5), (35.4, 40)
    def anda(k):
        def f(s, T, F):
            dy = BOB[k]; a, sa = pata(k, 6.6, -7); b, sb = pata(k + 4, 7.4, -6.4); g = math.cos(k / 8 * 2 * math.pi)
            ml = (37 + 4 * g, 47.4 + dy - abs(g)); s.braco(T, (OL[0], OL[1] + dy), (37 + 2 * g, 44 + dy), ml, False)
            s.rabo(T, dy, [0, 0, 1, 1, 0, 0, -1, -1][k]); s.perna(T, (30, 52 + dy), (27.4 + b, 61 - sb), False, ((30 + 27.4 + b) / 2 + 1.4, 56 - sb * .5)); perto = lambda: s.perna(T, (20.6, 52 + dy), (20.6 + a, 61 - sa), True, ((20.6 + 20.6 + a) / 2 + 1.2, 56 - sa * .5)); s.camadas(lambda: s.tronco(T, dy, .6), perto)
            mp = (17 - 5 * g, 48 + dy - abs(g) * .8); s.braco(T, (OP[0], OP[1] + dy), (15.4 - 2 * g, 44.4 + dy), mp); return (0, dy), mp, ml
        return f
    for k in range(8): quadro(anda(k))
    def pe(dy=0, mp=None, cp=None, ml=None, cl=None, cab=(0, 0), frente=False, inc=0, abana=0, frenteL=False):
        def f(s, T, F):
            a, b = mp or (15.4, 47.6 + dy), ml or (37.4, 47 + dy); s.braco(F if frenteL else T, (OL[0] + inc * .8, OL[1] + dy), cl or (37.2, 43.8 + dy), b, False); s.rabo(T, dy, abana)
            s.perna(T, (31, 52 + dy), (31.6, 61), False, (31.4, 56)); s.camadas(lambda: s.tronco(T, dy, inc), lambda: s.perna(T, (19.6, 52 + dy), (18.6, 61), True, (19, 56))); s.braco(F if frente else T, (OP[0] + inc * .8, OP[1] + dy), cp or (15, 44 + dy), a); return (cab[0] + round(inc * .9), dy + cab[1]), a, b
        return f
    quadro(pe()); quadro(pe(1, abana=1))                                                                                   # 8, 9 parado e respirando
    quadro(pe(0, (30, 43), (22.6, 47), abana=1)); quadro(pe(0, (33.6, 41.6), (24.6, 46.4), (45, 41.6), (41.6, 45), abana=-1))    # 10, 11 falando: uma pata, as duas abertas
    quadro(pe(0, (36, 33), (28, 42.4), frente=True, abana=2)); quadro(pe(0, (41, 34.4), (29, 43), frente=True, abana=-1))      # 12, 13 acenando
    def senta(dy=0, mp=None, cp=None, ml=None, cab=(0, 0), inc=0):   # 14 sentado (assento 11 px), 15 respirando, 16 esticando a pata pra mesa
        def f(s, T, F):
            a, b = mp or (27.6, 48 + dy), ml or (38, 48.6 + dy); d = dy - 1; s.braco(T, (OL[0] + inc, OL[1] + d), (38.6, 45 + d), b, False); s.rabo(T, d)
            s.perna(T, (32, 51), (42.4, 61), False, (42, 51.6)); s.tronco(T, d, inc); s.perna(T, (21, 51), (34.4, 61), True, (33.6, 51.8)); s.braco(T, (OP[0] + inc, OP[1] + d), cp or (19.6, 46 + d), a); return (cab[0] + round(inc), d + cab[1]), a, b
        return f
    quadro(senta()); quadro(senta(1)); quadro(senta(0, (40, 45), (29, 47), inc=2.4))
    quadro(pe(0, (32.6, 44.4), (22.4, 48.4), (39.6, 45), (39.4, 46.4)))                                                      # 17 segurando na frente (celular, jornal, xicara)
    quadro(pe(-1, (31, 38), (23, 43), (42.6, 37), (40.6, 41), frente=True, inc=-1.4))                                         # 18 susto
    quadro(pe(1, (36, 49.6), (25, 48), (43, 48), (40.6, 46), cab=(1, 1), inc=3)); quadro(pe(0, (32, 43), (23, 46.4), (40.6, 41.6), (40, 44.4), inc=.8))   # 19, 20 trabalhando embaixo / em cima (varrer, martelar, regar)
    quadro(pe(0, (29.6, 45.6), (20.8, 47.2), (41, 45.4), (39, 45.8)))                                                         # 21 carregando caixa
    quadro(pe(0, (35.6, 42.6), (24.6, 46.6), (31.6, 44.6), (38.4, 46)))                                                       # 22 bracos cruzados
    return out
NOMES = {'andar': [0, 8], 'parado': [8, 2], 'fala': [10, 2], 'acena': [12, 2], 'senta': [14, 2], 'mesa': [16, 1], 'segura': [17, 1], 'susto': [18, 1], 'trabalha': [19, 2], 'caixa': [21, 1], 'cruza': [22, 1]}
def folha(P, gasto):
    C = cores(P['especie'], P.get('pelo')); Q = quadros(P, gasto); n = len(Q); o = np.zeros((H * 3, W * n, 4), np.uint8)
    for i, (t, f, *_) in enumerate(Q): o[:H, i * W:(i + 1) * W] = t; o[H:2 * H, i * W:(i + 1) * W] = f
    for i, c in enumerate(CARAS):
        cor = P.get('corCabeca'); 
        if cor and gasto: cor = '%02x%02x%02x' % mist(mist(h(cor), h('6f6a62'), .3), h('1a1420'), .1)[:3]
        t = rosto(P['especie'], C, c); t = oculos(t, P['especie'], C) if P.get('oculos') else t; t = chapeu(t, P['especie'], P.get('cabeca'), cor, C, gasto); o[2 * H:, i * W:(i + 1) * W] = t
    return o, Q
def grava(a, arq):
    """PNG de paleta com as cores EXATAS (o jogo compara cor de pele pixel a pixel): menos da metade do tamanho"""
    v = (a[..., 0].astype(np.uint32) << 16) | (a[..., 1].astype(np.uint32) << 8) | a[..., 2]; v[a[..., 3] == 0] = 0xFFFFFFFF; cores_, ind = np.unique(v, return_inverse=True); ind = ind.reshape(v.shape); n = len(cores_); assert n <= 256, (arq, n)
    im = Image.fromarray(ind.astype(np.uint8), 'P'); im.putpalette([c for k in cores_ for c in ((0, 0, 0) if k == 0xFFFFFFFF else ((int(k) >> 16) & 255, (int(k) >> 8) & 255, int(k) & 255))]); im.save(arq, optimize=True, **({'transparency': n - 1} if cores_[-1] == 0xFFFFFFFF else {}))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--contato'); A = ap.parse_args(); os.makedirs(SAI, exist_ok=True)
    G = json.load(open(os.path.join(AQUI, '..', 'dados', 'mundo.json'), encoding='utf-8')); G = G['moradores'] + G.get('figurantes', []); meta, conta = {'quadros': NOMES, 'caras': CARAS, 'cabeca': [], 'perto': {}, 'longe': {}}, []
    for P in G:
        for g in (0, 1) if P['id'] != 'agricultor' else (0,):   # o agricultor so existe na abertura
            o, Q = folha(P, g); grava(o, os.path.join(SAI, P['id'] + ('_d' if g else '') + '.png')); conta.append((P, g, o, Q))
        meta['cabeca'] = [q[2] for q in Q]; meta['perto'][P['especie']] = [[round(v) for v in q[3]] for q in Q]; meta['longe'][P['especie']] = [[round(v) for v in q[4]] for q in Q]; E = ESP[P['especie']]; C = cores(P['especie'], P.get('pelo'))
        num = lambda c: (c[0] << 16) | (c[1] << 8) | c[2]; o1, o2 = E['olho']   # pro infectado que ja foi vizinho (sistemas/mundo.js): que cor e pele, onde fica o olho e a boca
        pele = {num(C[k]) for k in 'pslbB'} | {num(h(c)) for c in E['pelo']} | ({num(h(c)) for c in ('fbfaed', 'd8d3cd')} if P['especie'] == 'panda' else {num(h(c)) for c in ('e2b467', 'e6bb6f', 'e9c278', 'cd9b48', 'bb8740')} if P['especie'] == 'urso' else {num(h(c)) for c in ('fef6c9', 'c98a2c', 'cd9b48')})
        meta.setdefault('pelos', {})[P['id']] = sorted(pele); meta.setdefault('olhos', {})[P['id']] = [[(o1[0] + o1[2]) // 2, (o1[1] + o1[3]) // 2], [(o2[0] + o2[2]) // 2, (o2[1] + o2[3]) // 2]]; meta.setdefault('boca', {})[P['id']] = list(E['boca'])
    json.dump(meta, open(os.path.join(SAI, 'moradores.json'), 'w'), separators=(',', ':')); print(len(G), 'moradores;', sum(os.path.getsize(os.path.join(SAI, f)) for f in os.listdir(SAI)) // 1024, 'KB em assets/mundo')
    if A.contato:
        z, n = 3, len(conta[0][3]); im = Image.new('RGBA', (W * n, H * len(conta)), (138, 146, 150, 255))
        for j, (P, g, o, Q) in enumerate(conta):
            for i, (t, f, (dx, dy), *_) in enumerate(Q):
                c = Image.new('RGBA', (W, H)); c.alpha_composite(Image.fromarray(t)); k = {10: 2, 11: 2, 12: 3, 13: 3, 18: 5, 22: 4, 9: 1, 15: 1, 19: 6}.get(i, 0); cab = Image.fromarray(o[2 * H:, k * W:(k + 1) * W]); c2 = Image.new('RGBA', (W, H)); c2.paste(cab, (dx, dy)); c.alpha_composite(c2); c.alpha_composite(Image.fromarray(f)); im.alpha_composite(c, (i * W, j * H))
        im.resize((im.width * z, im.height * z), 0).save(A.contato)
