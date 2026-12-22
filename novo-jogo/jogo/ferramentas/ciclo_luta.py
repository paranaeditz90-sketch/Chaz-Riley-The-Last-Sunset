"""Arte FINAL da luta: ciclo (quadros 10..19 de <nome>_luta.png) e as poses 6 a 9. Usado por desenhar_luta.py.

Diferente das poses soltas (capsulas), aqui:
  * tronco + perna de perto sao UMA silhueta so, com coluna curva; o contorno de dentro so aparece onde uma forma
    passa mesmo na frente da outra (o braco se abre no ombro, sem risco cruzando);
  * patas, botas, olhos e bocas sao mapas de pixel escritos a mao (la embaixo);
  * a cabeca usa os pixels originais, mas orelhas, topete e rabo entortam com ATRASO em relacao ao movimento,
    o queixo desce quando a boca abre, e olhos/boca sao carimbados depois da inclinacao (nunca serrilham);
  * o lado de longe do tronco fica na sombra, e a sombra troca de lado quando ele torce.
Tudo por deslocamento inteiro de linhas/colunas (nada de reamostrar) e so com as cores do proprio personagem.
"""
import math

import numpy as np

import desenhar_quedas as Q

N = 10                       # quadros do ciclo
YS, XS = np.mgrid[0:Q.NA, 0:Q.NL]

# ------------------------------------------------------------------ mapas de pixel
# O contorno, B cor do corpo, S sombra do corpo, W branco do olho, I iris, T lingua, P pele do rosto, . nada
PATAS = {
    # palma empurrando pra direita, dedos dobrados em cima da roupa do zumbi
    'empurra': ['..OOOO...',
                '.OBBBBOO.',
                'OBBBBOBBO',
                'BBBBBBOOO',
                'BBBBBOBBO',
                'BBBBBBOOO',
                'OBBBBOBBO',
                '.OBBBBOO.',
                '..OOOO...'],
    # palma pra cima, dedos abertos, enfiada embaixo do queixo dele
    'queixo': ['...OO.OO...',
               '..OBBOBBOO.',
               '.OOBBOBBOBO',
               'OBOBBOBBOBO',
               'OBBOBBBBBBO',
               '.OBBBBBBBBO',
               '.OBBBBBBBO.',
               '..BBBBBBO..',
               '..BBBBB....'],
    # meio caminho: mao virando
    'vira': ['..OOOOO..',
             '.OBBOBBO.',
             'OBBBBOBBO',
             'BBBBBBOBO',
             'BBBBBBBOO',
             'BBBBBOBBO',
             'OBBBBBOO.',
             '.OOOOO...'],
}
# punho fechado de lado, polegar por cima (cotovelada), e a mao que agarra quem esta atras
PATAS['punho'] = ['..OOOOO..',
                  '.OBBBBBO.',
                  'OBBBBBOOO',
                  'BBBOBBBBO',
                  'BBBOBBOOO',
                  'BBBOOBBBO',
                  'OBBBBBOOO',
                  '.OBBBBBO.',
                  '..OOOOO..']
PATAS['agarra_tras'] = [l[::-1] for l in PATAS['queixo']]
PATA_LONGE = ['..OOOO..',
              '.OBBBBO.',
              'BBBBBOBO',
              'BBBBOBBO',
              'BBBBBOBO',
              'OBBBOBBO',
              '.OOOOOO.']
BOTA = ['..OOOOOOOO..',
        '.OBBBBBBBBO.',
        'OBBBBBBBBBBO',
        'OBBBBBBBBBBO',
        'OBBBBBBBBBBO',
        'OBBBBBBBBBBO',
        'OBBBBBBBBBBO',
        '.OBBBBBBBBO.',
        '..OOOOOOOO..']

OLHOS = {
    'chaz': {
        'medo': (['..OOOOOOO..',
                  '.OWWWWWWWO.',
                  'OWWWWWWWWWO',
                  'OWWWWWIIIWO',
                  'OWWWWWIOIWO',
                  'OWWWWWIIIWO',
                  'OWWWWWWWWWO',
                  '.OWWWWWWWO.',
                  '..OOOOOOO..'],
                 ['.OOOO.',
                  'OWWWWO',
                  'OWWWWO',
                  'OWIIWO',
                  'OWOIWO',
                  'OWIIWO',
                  'OWWWWO',
                  'OWWWWO',
                  '.OOOO.']),
        'forca': (['OOO........',
                   'OOOOOO.....',
                   '.OWWOOOOO..',
                   'OWWWWIIOOOO',
                   'OWWWWIIIWO.',
                   '.OWWWIIIWO.',
                   '..OOOOOOO..'],
                  ['....OO',
                   '..OOOO',
                   'OOOWWO',
                   'OWIIWO',
                   'OWIIWO',
                   '.OOOO.']),
    },
    'rilley': {
        'medo': (['...OOOOOOO..',
                  '.OOWWWWWWWO.',
                  'OOWWWWWIIIWO',
                  '.OWWWWWIOIWO',
                  '.OWWWWWIIIWO',
                  '..OWWWWWWWO.',
                  '...OOOOOOO..'],
                 ['.OOOO.',
                  'OWWWWO',
                  'OWIIWO',
                  'OWOIWO',
                  'OWIIWO',
                  'OWWWWO',
                  '.OOOO.']),
        'forca': (['OOOO........',
                   '.OOOOOOO....',
                   '..OWWWOOOOOO',
                   '..OWWWWIIIO.',
                   '...OWWWIIIO.',
                   '....OOOOOO..'],
                  ['...OOO',
                   'OOOOWO',
                   'OWIIWO',
                   'OWIIWO',
                   '.OOOO.']),
    },
    'frankie': {
        'medo': (['.OOOOOOOO.',
                  'OOOOOOOOOO',
                  'OWWWWWWWWO',
                  'OWWWWWIIWO',
                  'OWWWWWIIWO',
                  'OWWWWWWWWO',
                  '.OWWWWWWO.',
                  '..OOOOOO..'],
                 ['.OOOOO.',
                  'OOOOOOO',
                  'OWWWWWO',
                  'OWIIWWO',
                  'OWIIWWO',
                  'OWWWWWO',
                  '.OOOOO.']),
        'forca': (['OOO.......',
                   'OOOOOOO...',
                   '.OOOOOOOOO',
                   'OWWWWIIOOO',
                   '.OWWWIIIO.',
                   '..OOOOOO..'],
                  ['....OOO',
                   'OOOOOOO',
                   'OOIIWWO',
                   '.OIIWO.',
                   '..OOO..']),
    },
}
# olhos apertados com forca: "> <" grosso, igual pros tres
FECHADO = (['OO.......',
            'OOOO.....',
            '..OOOOO..',
            '.....OOOO',
            '..OOOOO..',
            'OOOO.....',
            'OO.......'],
           ['....OO',
            '..OOOO',
            'OOOO..',
            'OO....',
            'OOOO..',
            '..OOOO',
            '....OO'])
# (mapa, quanto o queixo desce)
BOCAS = {
    'cerrada': (['.OOOOOOOO.',
                 'OWWOWWOWWO',
                 'OOOOOOOOOO',
                 'OWWOWWOWWO',
                 '.OOOOOOOO.'], 2),
    'cerrada2': (['..OOOOOOO.',
                  '.OWOWWOWWO',
                  'OOOOOOOOOO',
                  'OWOWWOWWO.',
                  '.OOOOOOO..'], 2),
    'geme': (['.OOOOOOO..',
              'OWWOWWOWO.',
              'OOOOOOOOOO',
              'OOOOTTTOOO',
              '.OWOWWOWO.',
              '..OOOOOO..'], 3),
    'grito': (['..OOOOOO..',
               '.OWWOWWOO.',
               'OOWOOOWOOO',
               'OOOOOOOOOO',
               'OOOTTTTOOO',
               '.OTTTTTTO.',
               '..OOOOOO..'], 4),
}
SOBRANCELHA = (['.....OO',
                '..OOOOO',
                'OOOO...'],
               ['OO...',
                'OOOO.',
                '..OOO'])

# ------------------------------------------------------------------ rosto de cada um (coordenadas do quadro original)
ROSTO = {
    'chaz': dict(apaga=[(23, 23, 34, 30), (36, 17, 43, 30), (34, 31, 38, 32)], olho=(29, 26), longe=(41, 26),
                 boca=(35, 32), iris=(131, 80, 232, 255), lingua=(131, 80, 232, 255), queixo=(23, 45, 33),
                 branco=(242, 226, 232, 255)),
    'rilley': dict(apaga=[(21, 24, 33, 29), (37, 24, 42, 28), (34, 31, 36, 31)], olho=(27, 26), longe=(40, 26),
                   boca=(33, 31), iris=(131, 80, 232, 255), lingua=(212, 118, 138, 255), queixo=(19, 36, 33),
                   branco=(242, 228, 214, 255)),
    'frankie': dict(apaga=[(21, 23, 30, 28), (36, 23, 42, 28)], apaga_boca=(31, 30, 39, 32), olho=(26, 25),
                    longe=(40, 25), boca=(34, 32), iris=(58, 17, 24, 255), lingua=(189, 64, 31, 255),
                    queixo=(22, 38, 33), branco=(248, 226, 207, 255)),
}

# ------------------------------------------------------------------ o movimento
# quadril (x, y) | pescoco (x, y) | inclinacao da cabeca | cabeca em relacao ao pescoco (x, y) | torcao |
# pe de perto x | pe de longe x | calcanhar de tras (graus) | mao perto (x, y) e mapa | mao longe (x, y) | olhos | boca
# O quadril comeca a ir 1-2 quadros antes do pescoco, e o pescoco antes da cabeca.
MOV = [
    ((37.5, 49.0), (42.0, 39.5), 5, (-1, -1), 0.0, 49, 32, 8, (59, 47, 'empurra'), (61, 42), 'forca', 'cerrada'),
    ((39.0, 48.5), (41.5, 39.0), 1, (-1, -1), 0.0, 49, 32, 4, (59, 45, 'empurra'), (61, 42), 'forca', 'cerrada2'),
    ((40.5, 49.0), (40.5, 39.0), -4, (-1, 0), 0.0, 50, 31, 0, (59, 42, 'vira'), (61, 43), 'fechado', 'cerrada'),
    ((41.5, 50.0), (39.5, 40.0), -9, (-2, 0), 0.0, 50, 30, 0, (59, 38, 'queixo'), (60, 45), 'fechado', 'geme'),
    ((42.0, 51.0), (39.0, 41.0), -13, (-3, 1), 0.0, 51, 29, 0, (59, 34, 'queixo'), (60, 46), 'fechado', 'grito'),
    ((41.0, 50.5), (39.0, 40.5), -11, (-3, 0), 0.0, 51, 29, 0, (59, 35, 'queixo'), (60, 45), 'medo', 'grito'),
    ((39.5, 49.5), (40.0, 39.5), -6, (-2, -1), 0.3, 50, 30, 3, (60, 39, 'vira'), (60, 43), 'medo', 'geme'),
    ((38.0, 49.0), (41.0, 39.0), 1, (-2, -1), 0.7, 50, 31, 8, (61, 43, 'empurra'), (60, 41), 'medo', 'geme'),
    ((37.0, 49.5), (42.0, 40.0), 7, (-2, 0), 1.0, 49, 32, 12, (61, 46, 'empurra'), (60, 41), 'medo', 'cerrada2'),
    ((36.8, 49.5), (42.5, 40.0), 8, (-2, -1), 0.5, 49, 32, 12, (60, 47, 'empurra'), (61, 41), 'forca', 'cerrada'),
]


# Poses soltas em arte final (quadros 6 a 9). Mesmos campos do MOV, mais:
#   cot = cotovelo de perto (sem ele, sai sozinho) | atras = o braco de perto passa por tras da cabeca |
#   longe_cot = cotovelo de longe | olha = 'tras' vira as pupilas pra esquerda | olho2 = expressao do olho de longe |
#   lag = (orelhas x, orelhas y, rabo x, rabo sobe) | lagrima
SOLTAS = {
    # arranca: explosao, corpo inteiro numa linha so do pe de tras ate as maos, orelhas ficam pra tras
    6: dict(h=(40.0, 50.0), n=(47.0, 42.0), ang=6, cd=(-3, -1), xp=56, xl=25, calc=20,
            mp=(66, 45, 'empurra'), ml=(67, 40), olhos='forca', boca='grito', lag=(-4.5, 0, -3, -4)),
    # costas_a: puxado por tras, barriga pra frente e queixo pra cima; a mao de perto vai por cima do ombro agarrar
    # quem esta atras, a de longe segura o da frente
    7: dict(h=(44.0, 49.5), n=(39.5, 41.0), ang=-13, cd=(-1, 0), xp=52, xl=36, calc=14,
            mp=(13, 35, 'agarra_tras'), cot=(23, 46.5), atras=True, ml=(61, 43), olhos='medo', boca='grito',
            olha='tras', lag=(3, -1, 1, 1)),
    # cotovelada: cotovelo enterrado em quem esta atras, punho fechado junto das costelas
    8: dict(h=(43.0, 50.0), n=(41.5, 40.5), ang=-4, cd=(1, -1), xp=53, xl=31, calc=0,
            mp=(40, 51, 'punho'), cot=(22.5, 42.5), dobrado=True, ml=(61, 43), olhos='forca', boca='cerrada',
            olha='tras', lag=(4, 0, 2, -2)),
    # mordido: cabeca jogada pra longe, ombro encolhido, o braco de longe preso nos dentes e a mao de
    # perto agarrada nele tentando soltar, um olho fechado e o outro esbugalhado
    9: dict(h=(39.0, 51.0), n=(39.5, 42.5), ang=-17, cd=(-4, 1), xp=48, xl=31, calc=6,
            mp=(53, 46, 'empurra'), ml=(62, 41), olhos='fechado', olho2='medo', boca='grito',
            lag=(4.5, -1, 2, 1), lagrima=True),
}


def ciclico(vals, t):
    """valor da curva periodica no quadro t (fracionario)."""
    i = math.floor(t)
    f = t - i
    return vals[i % N] * (1 - f) + vals[(i + 1) % N] * f


# posicao do alto da cabeca (o que puxa orelha, topete) e do quadril (o que puxa o rabo)
TOPO_X = [m[1][0] + m[3][0] + 22 * math.sin(math.radians(m[2])) for m in MOV]
TOPO_Y = [m[1][1] + m[3][1] for m in MOV]
QUAD_X = [m[0][0] + 2 * m[4] for m in MOV]


def atraso(vals, f, lag):
    return ciclico(vals, f - lag) - vals[f]


def pose_do_ciclo(f):
    h, n, ang, cd, tor, xp, xl, calc, mp, ml, olhos, boca = MOV[f]
    return dict(h=h, n=n, ang=ang, cd=cd, tor=tor, xp=xp, xl=xl, calc=calc, mp=mp, ml=ml, olhos=olhos, boca=boca,
                lag=(atraso(TOPO_X, f, 1.2), atraso(TOPO_Y, f, 1.0), atraso(QUAD_X, f, 1.4),
                     2.5 * math.sin(2 * math.pi * (f - 1.5) / N) - 1.5))


def olha_pra_tras(mapa):
    """espelha so o miolo do olho (branco e iris): a pupila vai pro outro lado e a moldura fica."""
    o = []
    for linha in mapa:
        i = min((linha.find(c) for c in 'WI' if c in linha), default=-1)
        j = max(linha.rfind(c) for c in 'WI')
        o.append(linha if i < 0 else linha[:i] + linha[i:j + 1][::-1] + linha[j + 1:])
    return o


# ------------------------------------------------------------------ utilidades
def carimba(tela, mapa, x0, y0, cores):
    for j, linha in enumerate(mapa):
        for i, ch in enumerate(linha):
            if ch != '.' and 0 <= y0 + j < tela.shape[0] and 0 <= x0 + i < tela.shape[1]:
                tela[y0 + j, x0 + i] = cores[ch]


def curva(pts, n=24):
    """bezier quadratica (3 pontos) ou reta (2), amostrada."""
    t = np.linspace(0, 1, n)[:, None]
    p = [np.array(q, float) for q in pts]
    if len(p) == 2:
        return p[0] * (1 - t) + p[1] * t
    return p[0] * (1 - t) ** 2 + 2 * p[1] * t * (1 - t) + p[2] * t ** 2


def traco(pts, raios):
    """mascara de um tubo que segue os pontos, com raio variando ao longo dele."""
    t = np.linspace(0, len(raios) - 1, len(pts))
    r = np.interp(t, range(len(raios)), raios)
    m = np.zeros(XS.shape, bool)
    for (x, y), q in zip(pts, r):
        m |= (XS - x) ** 2 + (YS - y) ** 2 <= q * q
    return m


def alisa(m):
    """tira pixel que sobra e tapa buraco de 1 px na borda (silhueta limpa)."""
    for _ in range(2):
        v = sum(np.roll(np.roll(m, a, 0), b, 1).astype(int) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        m = (m & (v >= 2)) | (~m & (v >= 3))
    return m


def desloca_linhas(p, fx):
    o = np.zeros_like(p)
    w = p.shape[1]
    for y in range(p.shape[0]):
        d = int(round(fx(y)))
        if d >= 0:
            o[y, d:] = p[y, :w - d]
        else:
            o[y, :d] = p[y, -d:]
    return o


def desloca_colunas(p, fy):
    return desloca_linhas(p.T, fy).T


def penteia(p, k):
    """limpa a silhueta depois de entortar: tira fiapo de 1 px, pixel solto e buraquinho; refaz o contorno."""
    for _ in range(3):
        op = p != 0
        v = sum(np.roll(np.roll(op, a, 0), b, 1).astype(int) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        p[op & (v <= 1)] = 0
        p[~op & (v >= 3)] = k
    nc = (p != 0) & (p != k)
    p[Q.dilata4(nc) & (p == 0)] = k
    return p


def tapa_buracos(t, cor, maximo=9):
    """fresta de fundo presa entre queixo, braco e peito (ate `maximo` px) vira sombra."""
    visto = t != 0
    H, W = t.shape
    for y0, x0 in zip(*np.nonzero(~visto)):
        if visto[y0, x0]:
            continue
        pilha, comp, fora = [(y0, x0)], [], False
        visto[y0, x0] = True
        while pilha:
            y, x = pilha.pop()
            comp.append((y, x))
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if not (0 <= yy < H and 0 <= xx < W):
                    fora = True
                elif not visto[yy, xx]:
                    visto[yy, xx] = True
                    pilha.append((yy, xx))
        if not fora and len(comp) <= maximo:
            for y, x in comp:
                t[y, x] = cor


def sobre(a, b):
    """b por cima de a."""
    return np.where(b != 0, b, a)


# ------------------------------------------------------------------ cabeca em camadas
M = 16     # folga em volta do quadro original pra poder entortar


class Arte:
    def __init__(self, nome, pc):
        self.nome, self.pc = nome, pc
        self.k = pc.contorno
        self.pele = pc.pele
        self.R = ROSTO[nome]
        self.base = Q.emp(pc.P['corpo'])
        self.escuro = Q.emp(pc.P['corpo_escuro'])
        h = pc.cabeca.copy()
        for (x0, y0, x1, y1) in self.R['apaga']:
            h[y0:y1 + 1, x0:x1 + 1] = self.pele
        if nome == 'chaz':
            h[30, 36] = pc.cabeca[30, 36]            # brilho do focinho fica
        if nome == 'frankie':
            x0, y0, x1, y1 = self.R['apaga_boca']
            h[y0:y1 + 1, x0:x1 + 1] = self.base
            h[23:29, 31:36] = pc.cabeca[23:29, 31:36]
            baixo = h[36:, :20]
            baixo[(baixo == self.base) | (baixo == self.escuro)] = 0
            h[37:, 17:30] = 0                        # contorno solto do peito
            h[36, 19:30] = 0
            h[35, 19:24] = 0
        self.testa = None
        if nome == 'rilley':                         # as marcas da testa sao carimbadas depois, intactas
            y0, y1, x0, x1 = 14, 20, 31, 38
            marca = Q.emp((238, 224, 200, 255))
            self.testa = np.where(h[y0:y1 + 1, x0:x1 + 1] == marca, marca, 0).astype(np.uint32)
            z = h[y0:y1 + 1, x0:x1 + 1]
            z[z == marca] = self.pele
        self.separa(h)
        rb = pc.rabo.copy()
        if nome == 'chaz':
            rb[:43, 11:] = 0
        ys, xs = np.nonzero(rb)
        self.rabo = np.pad(max((Q.componente(rb, (int(x), int(y))) for y, x in zip(ys[::7], xs[::7])),
                               key=np.count_nonzero), M)

    def separa(self, h):
        """tira a orelha de perto (Chaz, Frankie) da cabeca, tapando o que ela escondia, pra ela balancar solta."""
        self.orelha = None
        if self.nome in ('chaz', 'frankie'):
            o = np.zeros_like(h)
            y0, y1 = (19, 35) if self.nome == 'chaz' else (15, 41)
            esc = {self.k, Q.emp(self.pc.P['escuro'])}
            risco = {}
            for y in range(y0, y1 + 1):
                if self.nome == 'chaz':
                    lim = [x for x in range(17, 25) if int(h[y, x]) in esc]
                    r = lim[-1] if y <= 31 and lim else (19 if y <= 33 else 17)
                    e = 12 if y <= 22 else 0         # a esquerda, em cima, fica a orelha de tras
                    if y in (23, 24, 25, 26):
                        e = 11
                else:
                    lim = [x for x in range(16, 22) if h[y, x] == self.k]
                    r = lim[0] if lim else 19
                    e = 0
                o[y, e:r + 1] = h[y, e:r + 1]
                risco[y] = r
            fundo = h.copy()
            # o risco da orelha vai embora com ela (senao ficava um fantasma do risco no rosto)
            escuros = [self.k, Q.emp(self.pc.P['escuro']), Q.emp((58, 17, 24, 255)), Q.emp((112, 52, 51, 255)),
                       Q.emp((147, 136, 137, 255))]
            for y, q in risco.items():
                if y <= 31:
                    for x in range(q - 2, q + 4):
                        if int(fundo[y, x]) in escuros:
                            fundo[y, x] = self.pele
            fundo[o != 0] = 0
            yy, xx = np.mgrid[0:h.shape[0], 0:h.shape[1]]
            cx, cy, rx, ry = (29, 21, 17, 14) if self.nome == 'chaz' else (29, 22, 17, 13)
            cranio = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
            fundo[cranio & (o != 0)] = self.pele
            anel = Q.dilata4(cranio) & (fundo == 0) & (o != 0)
            fundo[anel] = self.k
            self.orelha = (np.pad(o, M), y0, y1)
            h = fundo
        self.cab = np.pad(h, M)

    def cabeca(self, p):
        """cabeca da pose p: camadas entortadas com atraso, queixo aberto, inclinada, com olhos e boca novos."""
        dx, dy = p['lag'][:2]                        # dx > 0: as pontas ficaram pra direita
        olhos, boca = p['olhos'], p['boca']
        mapa_boca, queixo = BOCAS[boca]
        c = self.cab.copy()
        # queixo desce: abre linhas de pele logo acima do contorno do queixo
        x0, x1, yq = self.R['queixo']
        for x in range(x0, x1 + 1):
            t = min(x - x0, x1 - x) / 4.0
            n = int(round(queixo * min(1.0, t + 0.2)))
            if n:
                col = c[:, x + M].copy()
                yc = yq + M
                c[yc + n:, x + M] = col[yc:-n]
                c[yc:yc + n, x + M] = col[yc - 1] if col[yc - 1] != self.k else self.pele
                if self.nome == 'frankie':
                    c[yc:yc + n, x + M] = self.base
        lim = lambda v, a: max(-a, min(a, v))
        if self.nome == 'chaz':
            # topete chicoteia; orelha de tras sobe e desce
            topo = c.copy(); topo[9 + M:, :] = 0
            resto = c.copy(); resto[:9 + M, :] = 0
            topo = desloca_linhas(topo, lambda y: lim(dx * 0.9, 4) * max(0, 9 + M - y) / 7.0)
            c = sobre(topo, resto)
            atras = c.copy(); atras[:, 10 + M:] = 0
            c[:, :10 + M] = 0
            atras = desloca_colunas(atras, lambda x: lim(-dx * 0.7 + dy, 4) * max(0, 10 + M - x) / 7.0)
            c = sobre(atras, c)
        elif self.nome == 'rilley':
            # orelhas murcham de medo e as pontas ficam pra tras; bigode do rosto acompanha
            baixa = {'forca': 1, 'fechado': 2, 'medo': 2}[olhos]
            topo = c[:13 + M].copy()
            topo = np.vstack([np.zeros((baixa, topo.shape[1]), topo.dtype),
                              np.delete(topo, [8 + M, 6 + M][:baixa], 0)])
            topo = desloca_linhas(topo, lambda y: (lim(dx * 0.8, 3) - baixa * 0.7) * max(0, 12 + M - y) / 11.0)
            c[:13 + M] = topo
            lado = c.copy(); lado[:, 16 + M:] = 0; lado[:21 + M] = 0
            c[21 + M:, :16 + M] = 0
            lado = desloca_colunas(lado, lambda x: lim(-dx * 0.5 + dy, 2) * max(0, 16 + M - x) / 6.0)
            c = sobre(lado, c)
        else:
            # orelha de longe: a borda de fora abre e fecha (estica por dentro, sem buraco)
            cor = Q.emp((134, 39, 28, 255))
            for y in range(22 + M, 44 + M):
                d = int(round(lim(dx * 0.9, 4) * (y - 21 - M) / 20.0))
                xs = [x for x in range(38 + M, 52 + M) if c[y, x] == cor]
                if not xs or d == 0:
                    continue
                meio = xs[len(xs) // 2]
                ln = c[y].copy()
                if d > 0:
                    c[y, meio + d:] = ln[meio:-d]
                    c[y, meio:meio + d] = cor
                else:
                    d = -min(-d, max(0, len(xs) - 3))
                    if d:
                        c[y, meio + d:d] = ln[meio:]
        if self.orelha:
            o, ya, yb = self.orelha
            am = 3 if self.nome == 'chaz' else 5
            o = desloca_linhas(o, lambda y: lim(dx, am) * (max(0, y - ya - M) / float(yb - ya)) ** 1.3)
            sobe = lim(-abs(dx) * 0.35 + dy, 3)
            if sobe < -0.5:                          # a ponta levanta quando a cabeca chicoteia
                for _ in range(int(round(-sobe))):
                    o = np.vstack([np.delete(o, yb - 8 + M, 0), np.zeros((1, o.shape[1]), o.dtype)])
            c = sobre(c, o)
        # inclinacao: tres cisalhamentos inteiros = rotacao sem perder pixel
        ang = math.radians(p['ang'])
        px, py = self.pc.P['pescoco'][0] + M, self.pc.P['pescoco'][1] + M - 3
        a, b = -math.tan(ang / 2), math.sin(ang)
        c = desloca_linhas(c, lambda y: a * (y - py))
        c = desloca_colunas(c, lambda x: b * (x - px))
        c = desloca_linhas(c, lambda y: a * (y - py))
        c = penteia(c, self.k)

        def leva(q):
            x, y = q[0] + M, q[1] + M
            x += a * (y - py); y += b * (x - px); x += a * (y - py)
            return x, y
        cores = {'O': self.k, 'W': Q.emp(self.R['branco']), 'I': Q.emp(self.R['iris']), 'T': Q.emp(self.R['lingua'])}
        def mapas(nome):
            return FECHADO if nome == 'fechado' else OLHOS[self.nome][nome]
        longe = p.get('olho2', olhos)
        par = [mapas(olhos)[0], mapas(longe)[1]]
        if p.get('olha') == 'tras':
            par = [olha_pra_tras(q) for q in par]

        def poe(mp, q, ddx=0, ddy=0):
            x, y = leva(q)
            carimba(c, mp, int(round(x + ddx - (len(mp[0]) - 1) / 2.0)), int(round(y + ddy - (len(mp) - 1) / 2.0)), cores)
        if self.testa is not None:
            x, y = leva((34.5, 17))
            Q.cola(c, self.testa, int(round(x - 3.5)), int(round(y - 3)))
        poe(par[0], self.R['olho'])
        poe(par[1], self.R['longe'])
        if olhos == 'medo':
            poe(SOBRANCELHA[0], self.R['olho'], 0, -8)
        if longe == 'medo':
            poe(SOBRANCELHA[1], self.R['longe'], 0, -8)
        if p.get('lagrima'):
            poe(['.W', 'WW', 'WW'], self.R['olho'], -1, 7)
        poe(mapa_boca, self.R['boca'], 0, queixo * 0.5)
        return c, (self.pc.P['pescoco'][0] + M, self.pc.P['pescoco'][1] + M)

    # -------------------------------------------------------------- quadro inteiro
    def quadro(self, f):
        return self.pose(pose_do_ciclo(f))

    def solta(self, i):
        return self.pose(SOLTAS[i])

    def pose(self, p):
        (hx, hy), (nx, ny), (cdx, cdy) = p['h'], p['n'], p['cd']
        ang, tor, xp, xl, calc, mp, ml = p['ang'], p.get('tor', 0.0), p['xp'], p['xl'], p['calc'], p['mp'], p['ml']
        k, base, esc = self.k, self.base, self.escuro
        t = np.zeros((Q.NA, Q.NL), dtype=np.uint32)
        cb = {'O': k, 'B': base, 'S': esc}
        ce = {'O': k, 'B': esc, 'S': esc}

        def rabo():
            lag, sob = p['lag'][2:]
            R = self.pc.P['rabo']['raiz']
            rx, ry = R[0] + M, R[1] + M
            r = desloca_colunas(self.rabo, lambda x: (sob * 0.5 * (rx - x) + sob * 0.05 * (rx - x) ** 2) / 12.0)
            r = desloca_linhas(r, lambda y: lag * 0.8 * max(0, ry - y) / 10.0)
            nc = (r != 0) & (r != k)
            r[Q.dilata4(nc) & (r == 0)] = k
            Q.cola(t, r, int(round(hx - 5.5 + 2.5 * tor - rx)), int(round(hy - 2.5 - ry)))

        def bota(x, cores, calcanhar=0):
            b = np.zeros((20, 14), dtype=np.uint32)
            carimba(b, BOTA, 1, 6, cores)
            if calcanhar:                            # calcanhar sobe, a ponta fica no chao
                tg = math.tan(math.radians(calcanhar))
                b = desloca_colunas(b, lambda q: -tg * max(0, 8 - q))
            Q.cola(t, b, int(round(x)) - 6, 61 - 14)

        # rabo e membros de longe (na sombra, atras)
        if tor < 0.6:
            rabo()
        ql = (hx - 2.5, hy + 0.5)
        torn = (xl, 55.0 - calc * 0.1)
        jl, el = Q.ik(ql, torn, 6.2, 6.2, -1)
        jl = (jl[0], min(jl[1], 56.0))
        Q.pinta(t, alisa(traco(np.vstack([curva([ql, jl], 12), curva([jl, torn], 12)]), [4.2, 4.0, 3.6])), esc, k)
        bota(xl, ce, calc)
        ol = (nx + 3 - 5 * tor, ny + 5)
        px, py = ml
        cl = ((ol[0] + px) / 2 - 1, (ol[1] + py) / 2 + 4)
        Q.pinta(t, alisa(traco(curva([ol, cl, (px - 4, py)]), [2.8, 2.5, 2.3])), esc, k)
        carimba(t, PATA_LONGE, px - 4, py - 3, ce)

        # tronco curvo + perna de perto: uma silhueta so
        bx = (hx + nx) / 2 + (hx - nx) * 0.25 + (1.5 if ang < 0 else -1.5 * tor)
        by = (hy + ny) / 2
        tronco = traco(curva([(nx, ny - 1), (bx, by), (hx, hy)], 30), [6.0, 6.2, 5.2, 5.0])
        qp = (hx + 1.5, hy + 1)
        tp = (xp, 55.0)
        jp, ep = Q.ik(qp, tp, 6.6, 6.2, -1)
        perna = traco(np.vstack([curva([qp, jp], 14), curva([jp, tp], 14)]), [4.6, 4.6, 4.2])
        corpo = alisa(tronco | perna)
        Q.pinta(t, corpo, base, k)
        # sombra do lado de longe: na frente quando esta de 3/4, passa pras costas quando torce
        so_tronco = corpo & tronco & ~perna
        w = int(round(2 - 5 * tor))
        if w > 0:
            som = so_tronco & ~np.roll(corpo, -w, 1)
        elif w < 0:
            som = so_tronco & ~np.roll(corpo, -w, 1)
        else:
            som = np.zeros_like(corpo)
        t[som] = esc
        bota(xp, cb)
        if tor >= 0.6:
            rabo()

        # marca do peito: so com o peito virado pra ca
        caixa = None
        op = (nx - 2.5 + 5.5 * tor, ny + 4.5)
        if tor < 0.2:
            mh, mw = self.pc.marca.shape
            x0, y0 = int(round(nx + 2)), int(round(ny + 1))
            Q.cola(t, self.pc.marca, x0, y0)
            caixa = [x0, y0, x0 + mw - 1, y0 + mh - 1]

        # braco de perto, aberto no ombro (sem risco onde ele nasce do corpo)
        mx, my, mapa = mp
        pata = PATAS[mapa]

        def braco():
            punho = {'queixo': (mx - 1.5, my + 4), 'agarra_tras': (mx + 1.5, my + 4), 'punho': (mx - 2, my),
                     }.get(mapa, (mx - 3, my))
            if 'cot' in p:
                jb = p['cot']
                pts = np.vstack([curva([op, jb], 16), curva([jb, punho], 16)])
            else:
                lb = 0.55 * math.hypot(punho[0] - op[0], punho[1] - op[1]) + 0.4
                jb, _ = Q.ik(op, punho, lb, lb, 1)
                pts = np.vstack([curva([op, jb], 16), curva([jb, punho], 16)])
            if p.get('dobrado'):                     # antebraco passa na frente do braco: risco entre os dois
                cima = alisa(traco(pts[:16], [3.4, 3.2]))
                aberto = ((XS - op[0]) ** 2 + (YS - op[1]) ** 2 <= 5.2 ** 2) & corpo
                t[Q.dilata4(cima) & ~cima & ~aberto] = k
                t[cima] = base
                baixo = alisa(traco(pts[16:], [3.2, 2.7]))
                junta = (XS - jb[0]) ** 2 + (YS - jb[1]) ** 2 <= 4.0 ** 2
                t[Q.dilata4(baixo) & ~baixo & ~(junta & cima)] = k
                t[baixo] = base
                return
            b = alisa(traco(pts, [3.4, 3.1, 2.7]))
            anel = Q.dilata4(b) & ~b
            aberto = ((XS - op[0]) ** 2 + (YS - op[1]) ** 2 <= 4.8 ** 2) & corpo
            t[anel & ~aberto] = k
            t[b] = base

        if p.get('atras'):
            braco()
        c, piv = self.cabeca(p)
        Q.cola(t, c, int(round(nx + cdx)) - piv[0], int(round(ny + cdy)) - piv[1] - 1)
        if not p.get('atras'):
            braco()
        ph, pw = len(pata), len(pata[0])
        carimba(t, pata, mx - pw // 2, my - ph // 2, cb)

        tapa_buracos(t, esc)
        if caixa is not None:
            x0, y0 = caixa[:2]
            for yy, xx in zip(*np.nonzero(self.pc.marca)):
                if t[y0 + yy, x0 + xx] != self.pc.marca[yy, xx]:
                    # coberta: tira o que sobrou dela
                    for y2, x2 in zip(*np.nonzero(self.pc.marca)):
                        if t[y0 + y2, x0 + x2] == self.pc.marca[y2, x2]:
                            t[y0 + y2, x0 + x2] = base
                    caixa = None
                    break
        return t, caixa
