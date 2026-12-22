"""Olhos e bocas da luta, do bote e do tombo: a cara e SEMPRE a do proprio personagem.

Os olhos sao recortados do quadro 0 de <nome>_parado.png (mesma moldura, mesmo branco, mesma iris). Nada de olho quadrado com
pupila de ponto. A expressao vem so da palpebra, que desce por colunas inteiras:
  aberto = o olho original; aflito = a palpebra cai do lado de fora; bravo = cai do lado do nariz;
  tras = o original olhando pra tras (o mesmo de <nome>_olhar.png); fechado = o "> <" das folhas de dor.
As bocas sao as de desenhar_ferido.py (dente) e a aberta delas com mais goela (grito, geme).
Tudo e carimbado DEPOIS de girar ou inclinar a cabeca, em pe ou virado em 90 graus, entao nenhum pixel se perde.
"""
import math

import numpy as np

import desenhar_quedas as dq

# caixas dos olhos no parado: perto, longe
CAIXA = {'chaz': [(23, 23, 34, 30), (38, 23, 43, 29)], 'rilley': [(21, 24, 33, 29), (37, 24, 42, 28)],
         'lm': [(24, 24, 35, 31), (39, 24, 44, 31)], 'frankie': [(21, 23, 30, 28), (36, 23, 42, 28)]}
# o que e pelo dentro da caixa (fica de fora do recorte)
PELO = {'chaz': ['2830da', '1a1c96'], 'rilley': ['7c1424', '560c1c'],
        'lm': ['38272f', '36292c', '3a2a31', '251a20', '20151d'], 'frankie': ['bd401f', 'b24023', '86271c', 'efe8d7']}
DESCE = {'chaz': 2, 'rilley': 2, 'lm': 2, 'frankie': 1}       # quanto a palpebra desce na ponta
_guarda = {}


def _h(s): return dq.emp(tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,))


def meio(nome, i):
    x0, y0, x1, y1 = CAIXA[nome][i]
    return (x0 + x1) / 2, (y0 + y1) / 2


def olho(nome, i, tipo='aberto'):
    """sprite (u32) do olho i (0 = perto, 1 = longe), do tamanho da CAIXA dele."""
    if (nome, i, tipo) in _guarda: return _guarda[nome, i, tipo].copy()
    import desenhar_estrelas as E                # aqui dentro: os geradores se importam entre si
    import desenhar_ferido as F
    if tipo == 'fechado':
        o = mapa(nome, F.OLHOS['fechado'][i])
    else:
        x0, y0, x1, y1 = CAIXA[nome][i]
        c = E.cabeca_reta(nome, olhar=False, f=7 if tipo == 'tras' else 6)
        o = dq.para_u32(dq.Image.fromarray(c))[y0:y1 + 1, x0:x1 + 1].copy()
        o[np.isin(o, [_h(s) for s in PELO[nome]])] = 0
        k = dq.emp(dq.PERS[nome]['contorno'])
        if tipo in ('aflito', 'bravo'):
            xs = np.where((o != 0).any(0))[0]
            for x in xs:
                t = (x - xs[0]) / max(1, xs[-1] - xs[0])
                if i == 1: t = 1 - t                             # t = 1 do lado do nariz
                d = int(round((t if tipo == 'bravo' else 1 - t) * DESCE[nome]))
                ys = np.where(o[:, x] != 0)[0]
                n = 0
                while n < len(ys) and o[ys[n], x] == k: n += 1   # grossura da palpebra
                if not d or n == len(ys): continue
                fim = ys[0] + d
                o[ys[0]:fim, x] = 0
                o[fim:min(fim + n, ys[-1] + 1), x] = k
    _guarda[nome, i, tipo] = o
    return o.copy()


def mapa(nome, linhas):
    import desenhar_ferido as F
    P = dq.PERS[nome]
    cores = {'O': dq.emp(P['contorno']), 'X': dq.emp((212, 184, 193, 255)) if nome == 'lm' else dq.emp(P['contorno']),
             'D': F.FAIXA, 'T': F.ROSA, '.': 0}
    if nome == 'lm' and linhas is F.OLHOS['fechado'][0] or nome == 'lm' and linhas is F.OLHOS['fechado'][1]:
        cores['O'] = cores['X']
    return np.array([[cores[ch] for ch in ln] for ln in linhas], dtype=np.uint32)


# a boca aberta das folhas de dor (arfa) com mais goela e menos lingua: grito, e nao lingua pra fora
GRITO = ['.OOOOOO.', 'OOOOOOOO', 'OOOOOOOO', 'OOOTTTOO', '.OOTTTO.', '..OOOO..']
GEME = ['.OOOOOO.', 'OOOOOOOO', 'OOTTTTOO', '.OOOOOO.']


def boca(nome, qual):
    import desenhar_ferido as F
    return mapa(nome, {'grito': GRITO, 'geme': GEME}.get(qual) or F.BOCAS[qual])


def carimba(t, spr, x, y, giro=0):
    """cola spr centrado em (x, y); com a cabeca deitada (mais de 45 graus) ele vai virado em 90."""
    if giro <= -45: spr = np.rot90(spr)
    elif giro >= 45: spr = np.rot90(spr, -1)
    h, w = spr.shape
    s = np.zeros_like(t)
    dq.cola(s, spr, int(math.floor(x - (w - 1) / 2 + .5)), int(math.floor(y - (h - 1) / 2 + .5)))
    p = np.pad(t != 0, 1)                    # nunca por cima do contorno de fora: a silhueta da cabeca fica igual
    dentro = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    m = (s != 0) & dentro
    t[m] = s[m]
