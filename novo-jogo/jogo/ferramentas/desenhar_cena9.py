#!/usr/bin/env python3
"""As poses novas da Cena 9 (cinema), pedidas pelo LM em 23/12/2026 ("sprites novos = precisa ser consistente").
Mesmo metodo de desenhar_lm_corrida.py e desenhar_estrelas.py: cabeca, rabo, tronco e pernas sao os PIXELS das folhas de cada um
(parado, andar_arma2, lmBackRun); so os bracos (e as pernas de quem senta) sao desenhados, com a paleta, a grossura e o contorno deles.
Os olhos sao os do parado com a iris em outro lugar, a boca e a da folha de rostos. Ninguem novo: LM, Rilley, Frankie e Chaz.
Uso: python3 ferramentas/desenhar_cena9.py [--contato ARQUIVO.png]   (grava assets/cena9; X_v.png = virada, com o "3" certo)"""
import json, os, sys
import numpy as np
from PIL import Image
import desenhar_estrelas as de
import desenhar_lm_corrida as lc
AQUI = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQUI, '..', 'assets', 'cena9'); SPR = de.SPR
OX = 14   # a folha tem 80 de largura; o quadro de 52 fica no meio
MARCA_EM = {'chaz': (29, 37), 'rilley': (29, 37), 'lm': (31, 38), 'frankie': (27, 37)}
MEIO = {'lm': (24, 41), 'chaz': (20, 34), 'rilley': (19, 35), 'frankie': (18, 34)}   # colunas da cabeca que nunca se separam (nada de degrau no olho)

def folha(nome, i=0): return np.array(Image.open(os.path.join(SPR, nome + '.png')).convert('RGBA').crop((i * 52, 0, i * 52 + 52, 64)))
def cabeca(q, olhos=None, boca=0, inclina=0, espelha=False):
    """olhos: None (parado), 'fecha', 7 tras, 8 baixo, 9 alto. inclina: 1 = nariz pra baixo, -1 = nariz pra cima (degraus de 1 px, como nas estrelas)"""
    c = de.cabeca_reta(q, pisca=olhos == 'fecha', olhar=False, f=olhos if isinstance(olhos, int) else 0)
    if boca:
        r = np.array(Image.open(os.path.join(SPR, q + '_rostos.png')).convert('RGBA').crop(((10 + boca - 1) * 52, 0, (10 + boca) * 52, 64))); m = r[..., 3] > 0; c[m] = r[m]
    a, b = de.DEGRAUS[q]; o = np.zeros((72, 52, 4), np.uint8)
    for x in range(52):
        d = 4 + (inclina * ((x >= a) + (x >= b) - 1) if inclina else 0); o[d:d + 64, x] = c[:, x]
    return o[:, ::-1] if espelha else o
def corpo(q, bracos=False, i=0, nome=None):
    """o corpo do parado sem a cabeca; onde a cabeca cobria o pescoco, a cor do peito sobe um pouco"""
    b = folha(nome or q + ('_parado' if bracos else '_parado_arma2'), i); cab = de.PC[q].cabeca != 0; b[cab] = 0
    if q == 'rilley': b[:34, 10:] = 0
    for x in range(22 if q == 'lm' else 19, 36 if q == 'lm' else 32):
        ys = np.where(b[34:46, x, 3] > 0)[0]
        if len(ys): y = 34 + ys[0]; b[max(0, y - 5):y, x] = b[y + 2, x] if b[y + 2, x, :3].sum() > 60 else b[y + 3, x]
    return b
def papel(T, x, y, w, h, linhas=0, dobrado=False):
    t = T.t; X, Y = x + T.ox, y + T.oy
    t[Y - 1:Y + h + 1, X - 1:X + w + 1] = T.C['o']; t[Y:Y + h, X:X + w] = de.h('f2ead2'); t[Y + h - 1, X:X + w] = de.h('d2c6a4')
    for k in range(linhas): t[Y + 2 + k * 2, X + 2:X + w - 2 - k % 2 * 2] = de.h('7a88b8')
    if dobrado: t[Y:Y + h, X + w // 2] = de.h('c9bd9c')
CORB = {'frankie': ('c', 'd')}
def pose(q, cab, dcab=(0, 0), perto=None, longe=None, item=None, dedos=1, bracos=False, frente_item=True):
    """perto e longe: pontos (x, y) ombro, cotovelo, pata, nas medidas do quadro de 52. A pata longe fica atras do corpo"""
    T = de.Tela(80, 64, de.COR[q], OX, 0); p, s = CORB.get(q, ('p', 's' if q == 'lm' else 'd')); R = (2.6, 2.3, 2.7)
    if longe: T.pinta(T.tubo(*[(x, y, r) for (x, y), r in zip(longe, R)]), s)
    T.cola(corpo(q, bracos), OX, 0)
    if item and not frente_item: item(T)
    T.cola(cab, OX + dcab[0], dcab[1] - 4)
    if item and frente_item: item(T)
    if perto:
        o = perto[0]; T.pinta(T.tubo(*[(x, y, r) for (x, y), r in zip(perto, R)]), p, sem=T.tubo((o[0], o[1] - 1.5, 3.4), (o[0] + 1.5, o[1], 3.2)))
        if dedos: x, y = perto[-1]; T.px(x + 2, y - 1, 'o'); T.px(x + 2, y + 1, 'o')
    T.t[63:] = 0
    return T.t
def virada(t, q, em=None):
    v = t[:, ::-1].copy(); m, (mx, my) = de.MARCA[q], MARCA_EM[q]; h, w = m.shape[:2]; X, Y = em or (OX + mx, my); Vx = 80 - X - w
    igual = lambda a: (a[..., 3] > 0) & (np.abs(a[..., :3].astype(int) - np.array(de.COR[q]['m' if q != 'frankie' else 'g'][:3])).sum(-1) < 90)
    tem = igual(v[Y:Y + h, Vx:Vx + w])
    if tem.sum() < 5: return v
    base = de.COR[q]['c' if q == 'frankie' else 'p']; pedaco = v[Y:Y + h, Vx:Vx + w]; pedaco[tem] = base; k = m[..., 3] > 0; pedaco[k] = m[k]; return v

# ---------- LM ----------
L_, C = 'lm', cabeca
baixo = lambda b=0: C(L_, 8, b, 1)
OP, OL = (22.5, 43), (37.5, 43)     # os ombros
le = lambda dy: pose(L_, baixo(), (0, 1 + dy), (OP, (27.5, 49.5), (34.5, 49)), (OL, (42.5, 47), (47, 48)), lambda T: papel(T, 36, 41 + dy, 12, 9, 3))
dobra = lambda a, w: pose(L_, baixo(), (0, 1), (OP, (27, 50), (34 + a, 48.5)), (OL, (42, 47.5), (45 - a, 48)), lambda T: papel(T, 40 - w // 2, 43, w, 7, 0, True))
segura = lambda cab, d=(0, 1): pose(L_, cab, d, (OP, (25, 50), (32.5, 49)), (OL, (40.5, 47), (40, 51)), lambda T: papel(T, 33, 43, 6, 5, 0, True))
cai = lambda d, cab: pose(L_, cab, (1 if d > 2 else 0, d), ((22, 43 + d * .6), (20.8, 48 + d * .6), (21.4, 52.5 + d * .5)), ((37.5, 43 + d * .6), (39.6, 48 + d * .6), (39.6, 52 + d * .5)), dedos=0)
estende = lambda k, nota: pose(L_, C(L_, 8, 0, 1), (1, 1), (OP, (29 + k, 48 - k * .4), (36.5 + k * 2, 46.5)), (OL, (40.6, 47), (40.6, 51)), (lambda T: papel(T, int(39 + k * 2), 43, 6, 5, 0, True)) if nota else None)
LM9 = [le(0), le(1), dobra(0, 10), dobra(3, 6), segura(baixo()), cai(1, C(L_, 8, 0, 0)), cai(2, C(L_, 'fecha', 0, 1)), cai(3, C(L_, 8, 0, 1)), estende(0, True), estende(2, True), estende(2, False),
       pose(L_, C(L_, None, 0, 0, True), (-2, 0), bracos=True), segura(C(L_, 8, 1, 1)), segura(C(L_, 8, 2, 1)), pose(L_, C(L_, 9, 0, -1), (-1, 0), bracos=True), pose(L_, C(L_, 8, 0, 1), (0, 1), bracos=True)]
# levando a escada: o corpo andando sem braco; o braco vai numa folha separada porque a escada passa entre os dois
leva, braco = [], []
for i in range(8):
    b = folha('lm_andar_arma2', i); cab = de.PC[L_].cabeca != 0; ref = np.where(b[..., 3].any(1))[0].min() - np.where(folha('lm_parado')[..., 3].any(1))[0].min()
    T = de.Tela(80, 64, de.COR[L_], OX, 0); T.pinta(T.tubo((37.5, 43 + ref, 2.6), (41, 46.5 + ref, 2.3), (44.5, 45 + ref, 2.6)), 's'); T.cola(b, OX, 0); leva.append(T.t)
    T = de.Tela(80, 64, de.COR[L_], OX, 0); T.pinta(T.tubo((23.5, 42.5 + ref, 2.7), (25, 47.5 + ref, 2.4), (30, 51 + ref, 2.8)), 'p'); T.px(32, 50 + ref, 'o'); T.px(32, 52 + ref, 'o'); braco.append(T.t)
# sentado, com o colo livre pra escopeta: corpo_lm das estrelas sem o braco de perto, que vai separado
def senta(f, cab, d=(0, 0)):
    T = de.Tela(80, 64, de.COR[L_]); r = f; n = (38, 38 + r); de.rabo(T, L_, 0, 5, 8)
    T.pinta(T.tubo((n[0], n[1], 4.6), (38, 46 + r * .5, 5.8), (38, 54, 5.8)), 'p'); T.pinta(T.tubo((43, 54.4, 3.6), (53, 53.8, 3.9), (52, 57, 3.4), (44, 58, 2.6)), 's')
    T.pinta(T.tubo((34, 53.8, 3.6), (26, 53.6, 4.1)), 'p', sem=T.tubo((37.5, 52, 5), (38, 52, 5))); T.pinta(T.tubo((26, 56.4, 3.9), (36, 57.6, 2.9), (44, 57.6, 3)), 'p', sem=T.tubo((25, 54, 4), (26, 54, 4)))
    T.risco([(45, 59), (46, 59)]); T.risco([(46, 57), (47, 57)]); T.pinta(T.tubo((44.5, 44.4 + r, 2.2), (48, 47.6 + r, 2.1), (50, 50.4, 2.6)), 's'); T.cola(de.MARCA[L_], 39, 41 + r)
    T.t[62:] = 0; T.cola(cab, n[0] - 27 + d[0], n[1] - 37 + d[1] - 4); return T.t
def senta_braco(r):
    T = de.Tela(80, 64, de.COR[L_]); T.pinta(T.tubo((33.5, 43 + r, 2.7), (32, 48.5 + r * .5, 2.4), (38, 51.4, 2.7)), 'p'); T.px(40, 50, 'o'); T.px(40, 52, 'o'); return T.t
SENTA = [senta(0, C(L_)), senta(1, C(L_)), senta(1, C(L_, 'fecha')), senta(1, C(L_, 8, 0, 1), (0, 1)), senta(0, C(L_, None, 0, 0, True), (-2, 0))]
SBRACO = [senta_braco(r) for r in (0, 1, 1, 1, 0)]
# ---------- LM de costas ----------
_corpo0 = lc.f0.copy(); _corpo0.paste((0, 0, 0, 0), (0, 0), Image.fromarray(np.where(np.array(lc.cabeca)[..., 3] > 0, 255, 0).astype(np.uint8)))
def costas(dcab=0, mao=None, maoE=None):
    """o corpo de costas do lmBackRun, so com a cabeca mais baixa (dcab) ou com uma pata levantada; o braco sai por tras da orelha"""
    cv = Image.new('RGBA', (lc.LW, lc.LA)); X, Y = lc.OX, lc.OY
    for s, m in ((1, mao), (-1, maoE)):
        if not m: continue
        lc.membro(cv, [(29.5 + s * 8 + X, 42 + Y), (29.5 + s * 16.5 + X, max(m[1] + 9, 37) + Y), (m[0] + X, m[1] + 4 + Y)], [3.2, 3.1, 3], lado=1); lc.cola(cv, lc.pata, round(m[0] + X) - 7, round(m[1] + Y) - 4)
    lc.membro(cv, [(29.5 + X, 38 + Y), (29.5 + X, 42 + Y)], [6, 6], lado=0); lc.cola(cv, _corpo0, X, Y); lc.cola(cv, lc.cabeca, X, Y + dcab); return cv
COSTAS9 = [costas(0), costas(2), costas(4), costas(0, (48, 30)), costas(0, (48, 24)), costas(0, (48, 25), (11, 25))]
def senta_costas(dcab=0):
    cv = Image.new('RGBA', (80, 64)); m = lc.membro; X, Y = 10, 2; mx = 29.5 + X
    for s in (-1, 1): m(cv, [(mx + s * 5, 54), (mx + s * 17, 54.5), (mx + s * 13, 58)], [3.8, 3.9, 3.2], lado=1 if s > 0 else 0)      # os joelhos, um pra cada lado
    for s in (-1, 1): m(cv, [(mx + s * 8.4, 41), (mx + s * 13.4, 46.5), (mx + s * 11, 51)], [3, 2.8, 2.8], lado=1)                  # os bracos vao pro colo
    m(cv, [(mx, 41), (mx, 47), (mx, 54.5)], [7.6, 7.8, 8.4], lado=2); lc.cola(cv, lc.rabo, X - 1, 6)
    lc.cola(cv, lc.cabeca, X, Y - 3 + dcab)
    a = np.array(cv); a[62:] = 0; return a
SCOSTAS = [senta_costas(0), senta_costas(1), senta_costas(3)]
# ---------- Rilley, Frankie e Chaz ----------
RP, RL = (19, 42), (33, 42); r_ = 'rilley'
porta = lambda b: pose(r_, C(r_, None, b), (0, 0), ((19, 42), (16.5, 47), (18, 51.5)), (RL, (39.5, 39.5), (42.5, 33)), dedos=0)
nota = lambda cab, d=(0, 0): pose(r_, cab, d, (RP, (22, 48.5), (29.5, 47.5)), (RL, (36.5, 46.5), (36.5, 50)), lambda T: papel(T, 30, 41, 6, 5, 0, True))
RI9 = [porta(0), porta(1), porta(2), pose(r_, C(r_, 8, 0, 1), (1, 1), (RP, (26, 47.5), (35.5, 46)), (RL, (36.5, 46.5), (36.5, 50))), nota(C(r_, 8, 0, 1), (0, 1)), nota(C(r_, 8, 0, 1), (0, 2)), nota(C(r_, 9, 0, -1)), nota(C(r_, 9, 1, -1)), nota(C(r_, 9, 2, -1)), nota(C(r_, 'fecha', 0, 0))]
cima = lambda q, b=0, d=0, o=9: pose(q, C(q, o, b, -1), (-1, d), bracos=True)
FR9 = [cima('frankie'), cima('frankie', 0, 1), cima('frankie', 1), cima('frankie', 2), cima('frankie', 0, 1, 'fecha')]
CH9 = [cima('chaz'), cima('chaz', 0, 1), cima('chaz', 0, 1, 'fecha'), pose('chaz', C('chaz', 8, 0, 1), (0, 1), bracos=True)]

def grava(nome, fs, q=None, em=None):
    fs = [np.array(f) for f in fs]; Image.fromarray(np.concatenate(fs, 1)).save(os.path.join(SAI, nome + '.png'), optimize=True); LARG[nome] = fs[0].shape[1]; TODAS[nome] = fs
    if q: Image.fromarray(np.concatenate([virada(f, q, em and em[i]) for i, f in enumerate(fs)], 1)).save(os.path.join(SAI, nome + '_v.png'), optimize=True)
LARG, TODAS = {}, {}
if __name__ == '__main__':
    os.makedirs(SAI, exist_ok=True)
    grava('lmGesto', LM9, 'lm'); grava('lmLeva', leva, 'lm'); grava('lmLevaBraco', braco); grava('lmSenta', SENTA, 'lm', [(39, 41 + r) for r in (0, 1, 1, 1, 0)]); grava('lmSentaBraco', SBRACO); grava('lmCostas', COSTAS9); grava('lmSentaCostas', SCOSTAS)
    grava('rilleyGesto', RI9, 'rilley'); grava('frankieGesto', FR9, 'frankie'); grava('chazGesto', CH9, 'chaz')
    json.dump(LARG, open(os.path.join(SAI, 'quadros.json'), 'w'), indent=1)
    if '--contato' in sys.argv:
        orig = {'lm': folha('lm_parado'), 'rilley': folha('rilley_parado'), 'frankie': folha('frankie_parado'), 'chaz': folha('chaz_parado')}
        for n, fs in TODAS.items():
            o = orig[[k for k in orig if n.startswith(k)][0]]; if_ = [np.array(lc.f0)] if 'Costas' in n else [o]; al = if_ + fs; W = sum(f.shape[1] + 2 for f in al); H = max(f.shape[0] for f in al)
            c = Image.new('RGBA', (W, H), (110, 130, 150, 255)); x = 0
            for f in al: c.alpha_composite(Image.fromarray(f), (x, H - f.shape[0])); x += f.shape[1] + 2
            c.resize((W * 4, H * 4), 0).save(sys.argv[sys.argv.index('--contato') + 1] + n + '.png')
