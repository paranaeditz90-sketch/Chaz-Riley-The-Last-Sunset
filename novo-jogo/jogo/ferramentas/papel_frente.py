#!/usr/bin/env python3
"""As folhas que so o LM tinha (celular na orelha, ajoelhado na mochila, agachado, sentado, deslizando...), agora com Chaz, Rilley e Frankie: quem chega da roca
pode ser qualquer um dos quatro (LM, 26/12/2026). E as que so os outros tinham, com o LM. Ninguem e desenhado do zero: cabeca, cara, rabo e marca do peito sao os pixels
aprovados de cada um; tronco, bracos e pernas saem das mesmas poses, na cor dele. As de costas: papel_costas.py.
Uso: python3 ferramentas/papel_frente.py chaz|rilley|frankie|lm [previa.png]      Sai em assets/papeis/<quem>/<nome da folha original>.png"""
import json, os, sys
import numpy as np
from PIL import Image
QUEM = sys.argv[1]; PREVIA = sys.argv[2] if len(sys.argv) > 2 else None; sys.argv = ['x']
import desenhar_quedas as dq
import desenhar_lm_duto as du
import desenhar_ligacao as LG
import desenhar_mochila as M
from desenhar_ferido import L, A, SPR, AQUI, cone
from desenhar_quedas import cola
RAIZ = os.path.join(AQUI, '..'); AS = os.path.join(RAIZ, 'assets'); SAI = os.path.join(AS, 'papeis', QUEM); os.makedirs(SAI, exist_ok=True)
abre = lambda *p: Image.open(os.path.join(AS, *p)).convert('RGBA'); FEITAS = {}
def grava(nome, fs):
    fs = [f if isinstance(f, Image.Image) else dq.para_img(f) if f.ndim == 2 else Image.fromarray(f) for f in fs]; o = Image.new('RGBA', (sum(f.width for f in fs), fs[0].height)); x = 0
    for f in fs: o.paste(f, (x, 0)); x += f.width
    o.save(os.path.join(SAI, nome + '.png'), optimize=True); FEITAS[nome] = o
MARCA_CLARA = {'lm': (150, 110), 'chaz': (200, 170), 'rilley': (200, 170), 'frankie': (999, 999)}[QUEM]
def vira(t):      # espelhado, com o 3 do lado certo
    f = np.array(dq.para_img(t)); v = f[:, ::-1].copy(); m = (f[..., 0] > MARCA_CLARA[0]) & (f[..., 2] > MARCA_CLARA[1]) & (f[..., 3] > 0); m[:37] = False; m[:, :26] = m[:, 40:] = False; ys, xs = np.nonzero(m)
    if len(ys): a, z, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; v[a:z, 52 - d:52 - c] = f[a:z, c:d]
    return v

class EmPe(M.Quem):
    """de pe, com os pixels do proprio parado: o tronco sem o braco de perto (parado_arma1) e o braco separado, que pode dar lugar a um dobrado"""
    OMBRO = {'lm': (22.5, 41), 'chaz': (19.5, 41), 'rilley': (19, 41), 'frankie': (20, 40.5)}
    def __init__(self, nome):
        super().__init__(nome); o = self.pc.orig; s1 = M.folha(nome, 'parado_arma1', 0); fora = (self.pc.cabeca != 0) | (self.pc.rabo != 0); self.tor = np.where(fora, 0, s1); self.tor[:34] = 0
        self.bperto = np.where((o != s1) & (o != 0) & ~fora, o, 0); self.bperto[:34] = 0
        k = np.pad(self.bperto != 0, 1); borda = (k[:-2, 1:-1] | k[2:, 1:-1] | k[1:-1, :-2] | k[1:-1, 2:]) & (o == self.k) & ~fora; borda[:35] = False; self.bperto[borda] = self.k
    def em_pe(self, P):
        t = np.zeros((A, L), np.uint32); dx, dy = P['dx'], P['dy']; sh = lambda y: int(round(dx * max(0, min(1, (50 - y) / 13)))); meio = {'frankie': (47, 48, 50)}.get(self.nome, (50, 51, 53))
        tira = meio[:max(0, min(3, dy))]; linhas = [y for y in range(34, 62) if y not in tira]
        if dy < 0: linhas = [y for y in linhas for _ in range(1 + (y == meio[-1]) * -dy)]
        cola(t, self.pc.rabo, int(round(dx * .3)), max(0, dy) + P.get('rabo', 0))
        if P.get('bl'): self.braco(t, (33.5 + dx, 40.5 + dy), *P['bl'], 'longe', 3.2, .3)
        for i, y in enumerate(reversed(linhas)):
            for x in range(L):
                if self.tor[y, x] and 0 <= x + sh(y) < L and 0 <= 61 - i: t[61 - i, x + sh(y)] = self.tor[y, x]
        t = M.tampa(t, 47)
        if P.get('bp') is not None:   # o risco do braco que saiu: os pontinhos soltos no meio do peito viram pelo
            for _ in range(2):
                k = np.pad(t == self.k, 1).astype(int); viz = sum(k[1 + a:k.shape[0] - 1 + a, 1 + c:k.shape[1] - 1 + c] for a in (-1, 0, 1) for c in (-1, 0, 1)) - (t == self.k); vaz = np.pad(t == 0, 1); perto = vaz[:-2, 1:-1] | vaz[2:, 1:-1] | vaz[1:-1, :-2] | vaz[1:-1, 2:]
                m = (t == self.k) & (viz <= 2) & ~perto; m[:36] = m[52:] = False; m[:, 32:] = False; t[m] = self.base
        self.cabeca(t, P['cabeca']); t = M.tampa(t, 46)
        if P.get('bp') is None: cola(t, self.bperto, dx, dy)
        elif P.get('frente', 1):
            ox, oy = self.OMBRO[self.nome]; self.braco(t, (ox + dx, oy + dy), *P['bp'], 'perto', 3.0, .3); k = np.pad(t == self.k, 1).astype(int); viz = sum(k[1 + a:k.shape[0] - 1 + a, 1 + c:k.shape[1] - 1 + c] for a in (-1, 0, 1) for c in (-1, 0, 1)) - (t == self.k)
            m = (t == self.k) & (viz == 0); m[:35] = m[50:] = False; t[m] = self.base
        return t
b = EmPe(QUEM)
pal = {'chaz': ((40, 48, 218), (26, 28, 150), (14, 10, 34)), 'rilley': ((124, 20, 36), (86, 12, 28), (28, 6, 12)), 'frankie': ((239, 232, 215), (216, 204, 190), (18, 3, 15)), 'lm': ((56, 39, 47), (37, 26, 32), (16, 10, 21))}
def recolore(im, de, para=QUEM, contorno=True):
    """troca so a paleta: pelo, sombra e contorno, com a mesma distancia de claro que tinham"""
    a = np.array(im).astype(int); d, p = np.array(pal[de]), np.array(pal[para]); rgb = a[..., :3]; dist = np.abs(rgb[:, :, None] - d[None, None]).sum(-1); q = dist.argmin(-1); m = (dist.min(-1) < 40) & (a[..., 3] > 0)
    for i in range(3 if contorno else 2): k = m & (q == i); a[k, :3] = np.clip(p[i] + (rgb[k] - d[i]), 0, 255)
    return Image.fromarray(a.astype(np.uint8))

def duto():
    """agachado, no duto e o tombo (desenhar_lm_duto.py), com as cores e a cara de quem for"""
    if QUEM != 'lm':
        p = dq.PERS[QUEM]; du.K, du.PELO, du.SOMBRA = du.emp(p['contorno']), du.emp(p['corpo']), du.emp(p['corpo_escuro']); cara = {None: None, 'susto': None, 'baixo': None, 'susto_baixo': None}
        olh = {'baixo': 2, 'susto_baixo': 2}
        def cabeca_com(pc, olhos, boca=None, orelha=None):
            if olhos in ('apertado', 'tonto'): return pc.cabeca_com(olhos)
            c = pc.cabeca.copy(); fs = ([M.folha(QUEM, 'olhar', olh[olhos])] if olhos in olh else []) + ([M.folha(QUEM, 'rostos', 8)] if olhos == 'susto' else [])
            for f in fs: m = (f != 0) & (c != 0); c[m] = f[m]
            return c
        du.cabeca_com = cabeca_com; du.riscos = lambda *a: None
    pc = dq.Pecas(QUEM, SPR); D = lambda P: du.desenha(pc, P); return pc, D

if QUEM != 'lm':
    # ---------- a mochila: as mesmas poses do LM ajoelhado ----------
    D = M.vida(M.LM); qs, vs = [], []
    for d in D.values(): t = b.quadro(d[0], *d[1:]); qs.append(t); vs.append(t[:, ::-1].copy())   # ajoelhado, a marca do peito fica escondida: vira sem mexer nela
    for i in range(0, len(qs), 70): grava('lmMoc' + 'AB'[i // 70], qs[i:i + 70]); grava('lmMoc' + 'AB'[i // 70] + '_v', vs[i:i + 70])
    # ---------- o celular na orelha ----------
    EX = {'chaz': (0, 1), 'rilley': (3, 3), 'frankie': (-2, 3)}[QUEM]; _fone, _dedos = LG.fone, LG.dedos
    def pe(dx=0, dy=0, ang=0, cx=0, cy=0, rabo=0, orelha=True, bp=None):
        P = dict(dx=dx, dy=dy, rabo=rabo, cabeca=dict(d=(dx + cx, dy + cy), ang=ang)); X, Y = 12 + EX[0] + dx + cx, 20 + EX[1] + dy + cy
        if orelha: P['bp'] = ((13 + EX[0] + dx, 45 + dy), (12.5 + EX[0] + dx + cx, 33 + EX[1] + dy + cy)); return P, LG.junto(_fone(X, Y), _dedos(X + 1.5, Y + 9))
        P['bp'] = bp; return P, None
    LG.pe = pe; F = {k: b.quadro(*d) for k, d in LG.poses().items()}; grava('lmFone', list(F.values())); grava('lmFoneV', [vira(t) for t in F.values()])
    src = open(os.path.join(AQUI, 'desenhar_ligacao.py')).read(); a_, z_ = src.index('def costas():'), src.index("if __name__ == '__main__'"); src = src[a_:z_].replace("os.path.join(AQUI, '..', 'assets', 'cutscene8b', 'lmBackRun.png')", "BACK").replace('(16, 10, 21, 255)', str(pal[QUEM][2] + (255,))).replace('(56, 39, 47, 255)', str(pal[QUEM][0] + (255,))).replace('(37, 26, 32, 255)', str(pal[QUEM][1] + (255,)))
    g = dict(vars(LG)); g['BACK'] = os.path.join(SAI, 'lmBackRun.png'); exec(compile(src, 'fone', 'exec'), g); grava('lmFoneCostas', [g['costas']()])
    # ---------- agachado, duto e tombo ----------
    pc, D = duto(); grava('lm_agacha', [D(p) for p in du.AGACHA]); grava('lm_duto', [D(du.pose_duto(i)) for i in range(6)]); grava('lm_tombo', [D(p) for p in du.TOMBO])
    # olhando pra dentro (a grade do telhado, a mochila): agachado, a cara baixa; depois a pata entra
    olha = dict(tronco=(29, 49, 66), cabeca=dict(em=(43, 53), gira=16, olhos='baixo'), braco_perto=((39, 55), (44, 58), 20), braco_longe=((52, 55), (57, 58), 10), perna_perto=((32, 53), (25, 57), 0), perna_longe=((38, 53), (32, 57), 0), rabo=30, ordem=du.ORDEM_AG)
    if QUEM == 'frankie': olha['ordem'] = ['rabo', 'perna_longe', 'braco_longe', 'tronco', 'perna_perto', 'braco_perto', 'cabeca']   # o ombro sai de baixo da orelha
    pega = dict(olha, tronco=(31, 49, 70), cabeca=dict(em=(45, 52), gira=10, olhos='baixo'), braco_longe=((57, 50), (69, 49), 0)); pisca = lambda P: dict(P, cabeca=dict(P['cabeca'], olhos='fecha'))
    _c = du.cabeca_com
    def com_pisca(pc, olhos, boca=None, orelha=None):
        if olhos != 'fecha': return _c(pc, olhos, boca, orelha)
        c = pc.cabeca.copy(); f = M.folha(QUEM, 'olhar', 0); m = (f != 0) & (c != 0); c[m] = f[m]; return c
    du.cabeca_com = com_pisca; R = [D(olha), D(pega)]; grava('lmReach', R); grava('lmDentro', [R[0], D(pisca(olha)), R[1], D(pisca(pega))])
    # ---------- a 8B: parado, correndo, as caras e o deslize ----------
    f52 = lambda n, i: abre('sprites', f'{QUEM}_{n}.png').crop((i * 52, 0, i * 52 + 52, 64)); lm52 = lambda n, i: abre('sprites', f'lm_{n}.png').crop((i * 52, 0, i * 52 + 52, 64))
    def com(n0, caras, n='parado'):
        im = np.array(f52(n, n0)); base = np.array(f52('parado', 0)); al = im[..., 3] > 0
        for nome, i in caras: r = np.array(f52(nome, i)); m = (r[..., 3] > 0) & al; im[m] = r[m]
        return Image.fromarray(im)
    grava('lmIdle', [f52('parado', i) for i in (0, 4, 8, 12)]); grava('lmRun', [f52('correr', i) for i in range(8)]); grava('lmFace', [com(0, c) for c in ([], [('rostos', 14)], [('rostos', 15)], [('olhar', 1)], [('olhar', 0)])])
    import desenhar_lm_corrida as lc
    src = open(os.path.join(AQUI, 'desenhar_lm_corrida.py')).read(); p = pal[QUEM]; src = src.replace("quadro(C8, 'lmRun', 52,", f"quadro(SPR, '{QUEM}_correr', 52,").replace("'lm_parado'", f"'{QUEM}_parado'")
    src = src.replace("PELO, SOMBRA, TRACO, ROSA = (58, 40, 48, 255), (37, 26, 32, 255), (14, 8, 20, 255), (175, 143, 154, 255)", f"PELO, SOMBRA, TRACO, ROSA = {p[0] + (255,)}, {p[1] + (255,)}, {p[2] + (255,)}, (175, 143, 154, 255)")
    src = src.replace("crop((31, 38, 36, 43))", "crop((29, 37, 34, 43))" if QUEM != 'frankie' else "crop((0, 0, 1, 1))").replace("for y in range(5) for x in range(5) if _t.getpixel((x, y))[0] > 120", "for y in range(_t.height) for x in range(_t.width) if _t.getpixel((x, y))[0] > 150 and _t.getpixel((x, y))[1] > 100")
    src = src.replace("desliza[4].paste(quadro(SPR, 'lm_tombo', 80, 5), (4, 0))", "desliza[4].paste(TOMBO5, (4, 0))").replace("grava('lmPata', [pata]); grava('lmDesliza', desliza)", "GRAVA('lmDesliza', desliza)")
    if QUEM in ('frankie', 'rilley'): a_, z_ = src.index('    c2 = recorta('), src.index('    # de pe na frente'); src = src[:a_] + '    c1 = c2 = CABECA\n' + src[z_:]   # as orelhas passam do recorte, e a ponta do rabo do Rilley vinha junto
    exec(compile(src, 'corrida', 'exec'), {'__name__': '__main__', '__file__': os.path.join(AQUI, 'x.py'), 'GRAVA': grava, 'CABECA': dq.para_img(b.pc.cabeca), 'TOMBO5': FEITAS['lm_tombo'].crop((400, 0, 480, 64))})
    # ---------- so a cor muda: a pata de perto e as patas na escopeta ----------
    for pasta, n in (('cutscene8b', 'lmPata'), ('cutscene8b', 'lmPega'), ('proto3d', 'lmFpRecarga'), ('proto3d', 'lmFpTiro')): grava(n, [recolore(abre(pasta, n + '.png'), 'lm')])
    # ---------- Cena 9: a carta, a escada no ombro e sentado ----------
    src = open(os.path.join(AQUI, 'desenhar_cena9.py')).read(); a, z = src.index('# ---------- LM ----------'), src.index('# ---------- Rilley, Frankie e Chaz'); g = {'__name__': 'c9', '__file__': os.path.join(AQUI, 'desenhar_cena9.py')}
    ox, oy = EmPe.OMBRO[QUEM]; c9 = src[:a].replace('((10 + boca - 1) * 52, 0, (10 + boca) * 52, 64)', '((14 + boca - 1) * 52, 0, (14 + boca) * 52, 64)') + src[a:z].replace("L_, C = 'lm', cabeca", f"L_, C = '{QUEM}', cabeca").replace("OP, OL = (22.5, 43), (37.5, 43)", f"OP, OL = ({ox}, 42), (33.5, 42)").replace("'lm_andar_arma2'", f"'{QUEM}_andar_arma2'").replace("'lm_parado'", f"'{QUEM}_parado'").replace("(22, 43 + d * .6), (20.8", f"({ox}, 42 + d * .6), ({ox - 1.4}").replace("(21.4, 52.5", f"({ox - .8}, 51.5").replace("(37.5, 43 + d * .6), (39.6, 48", "(33.5, 42 + d * .6), (35.6, 47").replace("(39.6, 52 + d", "(35.6, 51 + d").replace("T.tubo((37.5, 43 + ref, 2.6), (41, 46.5 + ref, 2.3), (44.5, 45 + ref, 2.6))", "T.tubo((33.5, 42 + ref, 2.6), (38.5, 46 + ref, 2.3), (43, 45 + ref, 2.6))").replace("(23.5, 42.5 + ref, 2.7)", f"({ox + 1}, 41.5 + ref, 2.7)")
    c9 = c9.replace("b[cab] = 0\n", "b[cab] = 0; rb = np.array(__import__('desenhar_quedas').para_img(de.PC[q].rabo)); k = rb[..., 3] > 0\n    if q == 'rilley': o_ = folha('rilley_parado'); p_ = (o_[..., 3] > 0) & (np.mgrid[0:64, 0:52][1] <= 9) & (np.mgrid[0:64, 0:52][0] >= 27) & (np.mgrid[0:64, 0:52][0] < 40); rb[p_] = o_[p_]; k |= p_\n    RB = (k, rb)\n", 1).replace("    return b\n", "    if i == 0: b[RB[0]] = RB[1][RB[0]]\n    return b\n", 1)   # a ponta do rabo que a cabeca tapava
    if QUEM == 'frankie': c9 = c9.replace("b = folha('frankie_andar_arma2', i); ", "b = limpa_orelha(folha('frankie_andar_arma2', i)); ")
    if QUEM == 'frankie': c9 = c9.replace("'p')", "'c')").replace("'p', sem", "'c', sem").replace("'s')", "'d')")
    elif QUEM != 'lm': c9 = c9.replace("'s')", "'d')")
    def limpa_orelha(f):   # os riscos da orelha que ficam soltos em cima do rabo quando ela anda sem o braco
        a = f[..., :3].astype(int); ruivo = (f[..., 3] > 0) & (a[..., 0] - a[..., 2] > 90) & (np.mgrid[0:64, 0:52][0] > 42); k = np.pad(ruivo, 1); viz = k[:-2, 1:-1] | k[2:, 1:-1] | k[1:-1, :-2] | k[1:-1, 2:] | ruivo; z = np.zeros((64, 52), bool); z[42:47, :18] = True; f[z & ~viz] = 0; return f
    g['limpa_orelha'] = limpa_orelha; exec(compile(c9, 'cena9', 'exec'), g); 
    def fecha(f):   # tira ponto solto e fecha o contorno onde a peca foi cortada (a ponta do rabo, a orelha)
        f = np.array(f); m = f[..., 3] > 0; visto = np.zeros(m.shape, bool)
        for y, x in zip(*np.nonzero(m)):
            if visto[y, x]: continue
            pilha, comp = [(y, x)], []; visto[y, x] = True
            while pilha:
                a, c = pilha.pop(); comp.append((a, c))
                for e, h in ((a + 1, c), (a - 1, c), (a, c + 1), (a, c - 1), (a + 1, c + 1), (a - 1, c - 1), (a + 1, c - 1), (a - 1, c + 1)):
                    if 0 <= e < m.shape[0] and 0 <= h < m.shape[1] and m[e, h] and not visto[e, h]: visto[e, h] = True; pilha.append((e, h))
            if len(comp) < 7:
                for a, c in comp: f[a, c] = 0
        k = np.array(p[2]); claro = (f[..., 3] > 0) & (np.abs(f[..., :3].astype(int) - k).sum(-1) > 40); q = np.pad(claro, 1); viz = q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]; f[viz & (f[..., 3] == 0)] = tuple(p[2]) + (255,); return f
    for n_ in ('LM9', 'leva', 'SENTA', 'braco', 'SBRACO'): g[n_] = [fecha(f) for f in g[n_]]
    def sem_risco(f):   # contorno que ficou sem corpo (o braco e a orelha que sairam deixavam riscos soltos)
        f = f.copy(); claro = (f[..., 3] > 0) & (np.abs(f[..., :3].astype(int) - np.array(p[2])).sum(-1) > 40); q = np.pad(claro, 1); perto = np.zeros(claro.shape, bool)
        for a in (0, 1, 2):
            for c in (0, 1, 2): perto |= q[a:a + claro.shape[0], c:c + claro.shape[1]]
        f[~perto] = 0; return f
    if QUEM != 'chaz': g['leva'] = [sem_risco(f) for f in g['leva']]
    vv = lambda fs, em=None: [g['virada'](f, QUEM, em and em[i]) for i, f in enumerate(fs)]
    grava('lmGesto', g['LM9']); grava('lmGesto_v', vv(g['LM9'])); grava('lmLeva', g['leva']); grava('lmLeva_v', vv(g['leva'])); grava('lmLevaBraco', g['braco']); grava('lmSenta', g['SENTA']); grava('lmSenta_v', vv(g['SENTA'], [(39, 41 + r) for r in (0, 1, 1, 1, 0)])); grava('lmSentaBraco', g['SBRACO'])

else:
    # ---------- o LM no lugar dos outros ----------
    import lm_costas as LC
    from PIL import ImageOps
    parado = dict(dx=0, dy=0, cabeca=dict(d=(0, 0), ang=0)); P_ = lambda bp, dx=0, dy=0, ang=0: dict(dx=dx, dy=dy, bp=bp, cabeca=dict(d=(dx, dy), ang=ang))
    PEGAR = [b.quadro(P_(*a), c) for a, c in (((None,), []), ((((22, 47.5), (28, 51)), 0, 0, 2), ['o2']), ((((25, 48), (33, 49.5)), 1, 0, 2), ['o2']), ((((30, 47.5), (41.5, 46.5)), 1), []), ((((32, 46), (46, 42.5)), 2, 0, -1), []))]; grava('lm_pegar', PEGAR)
    costas = lambda g, larg=64, alt=64, pe=62: (lambda o, y0, x0: (lambda ys, xs: ([o.__setitem__((y + y0, x + x0), g[y, x]) for y, x in zip(ys, xs) if 0 <= y + y0 < alt and 0 <= x + x0 < larg], LC.pinta(o))[1])(*np.where(g != '.')))(np.full((alt, larg), '.'), pe - LC.CHAO, larg // 2 - LC.CX)
    CO = [costas(LC.para(0)), costas(LC.anda(1)), costas(LC.anda(3)), costas(LC.anda(5)), costas(LC.anda(7)), costas(LC.quadro(cab=(0, -2), orl=(1, 1)))]; grava('lm_costas', CO); grava('chazCostasAnda', [abre('cutscene8b', 'lmBackRun.png')])
    # a conversa da mochila no papel da Frankie
    D = M.vida(M.FR); qs = [b.quadro(d[0], *d[1:]) for d in D.values()]; vs = [vira(t) for t in qs]
    for i in range(0, len(qs), 70): grava('frankieMoc' + 'AB'[i // 70], qs[i:i + 70]); grava('frankieMoc' + 'AB'[i // 70] + '_v', vs[i:i + 70])
    def fina(im, k): a = np.array(im); xs = np.where(a[..., 3].any(0))[0]; x0, x1 = xs[0], xs[-1]; w = int((x1 - x0 + 1) * k); o = np.zeros_like(a); i = (x0 + x1 - w) // 2; o[:, i:i + w] = a[:, [x0 + int(round(x * (x1 - x0) / (w - 1))) for x in range(w)]]; return Image.fromarray(o)
    t = Image.new('RGBA', (64, 64)); P0, c0 = M.FR['chaz'][:2]; t.paste(Image.fromarray(vira(b.quadro(P0, c0))), (6, 1)); q = lambda **k: costas(LC.quadro(**k))
    AT = {'fina': fina(t, .8), 'quarto': fina(q(corpo=(0, 1)), .8), 'quase': fina(q(corpo=(0, 1), cab=(0, 1), orl=(1, 1)), .9), 'costas': q(), 'costasX': q(corpo=(0, 2), cab=(0, 1), orl=(1, 1)), 'costasV': q(corpo=(0, 1), cab=(0, -1)), 'baixa': q(cab=(0, 2), orl=(1, 1)), 'baixaR': q(corpo=(0, 1), cab=(0, 2)), 'ouviu': q(orl=(0, 2)), 'ouviu2': q(cab=(0, -1), orl=(1, 2))}
    nomes = json.load(open(os.path.join(AS, 'mochila', 'quadros.json')))['nomes']['frankieAtras']; grava('frankieAtras', [AT.get(n, AT['costas']) for n in nomes]); print('atras', [n for n in nomes if n not in AT])
    # no fogao, no papel do Chaz
    src = open(os.path.join(AQUI, 'desenhar_mochila.py')).read(); a_, z_ = src.index('def panela():'), src.index('def atras():'); p = pal['lm']; src = src[a_:z_].replace("os.path.join(SPR, 'chaz_costas.png')", "LMCOSTAS").replace("Quem('chaz')", "Quem('lm')").replace('(14, 10, 34, 255)', str(p[2] + (255,))).replace('(26, 28, 150, 255)', str(p[1] + (255,)))
    src = src.replace("base = F.crop((0, 0, 64, 64)); a = np.array(base)", "base = F.crop((0, 0, 64, 64)); a = np.array(base); r_ = a.copy(); a[34:58, :20] = 0\n    for x_ in range(20): d_ = round((20 - x_) * .5); a[34 + d_:58, x_] = r_[34:58 - d_, x_]\n    base = Image.fromarray(a)").replace("cab = cab[:36]", "cab = cab[:38]")   # o rabo do LM sobe ate o queixo quando ele vira: aqui a ponta fica mais baixa. E a cabeca dele e 2 linhas mais comprida
    assert 'r_ = a.copy()' in src and 'cab[:38]' in src
    g = dict(vars(M)); g['LMCOSTAS'] = os.path.join(SAI, 'lm_costas.png'); exec(compile(src, 'panela', 'exec'), g); grava('chazPanela', list(g['panela']().values()))
    # esperando com a pata estendida, no papel de Rilley
    src = open(os.path.join(AQUI, 'desenhar_ligacao.py')).read(); a_, z_ = src.index('def virado('), src.index('def costas():'); src = src[a_:z_].replace("os.path.join(AQUI, '..', 'assets', 'sprites', n + '.png')", "ONDE(n)").replace("'rilley_", "'lm_").replace("claro=(200, 170)", "claro=(150, 110)")
    g = dict(vars(LG)); g['ONDE'] = lambda n: os.path.join(SAI if n == 'lm_pegar' else SPR, n + '.png'); exec(compile(src, 'espera', 'exec'), g); r_, rv, _ = g['rilley'](); grava('rilleyEspera', [r_]); grava('rilleyEsperaV', [rv])
    for n in ('rilleyPalma', 'rilleyMao'): grava(n, [recolore(abre('janela', n + '.png'), 'rilley')])
    # a Cena 9: as poses de cada um, com ele
    src = open(os.path.join(AQUI, 'desenhar_cena9.py')).read(); a_, m_, z_ = src.index('# ---------- LM ----------'), src.index('# ---------- Rilley, Frankie e Chaz'), src.index('def grava(')
    ril = src[m_:z_].replace("r_ = 'rilley'", "r_ = 'lm'").replace("RP, RL = (19, 42), (33, 42)", "RP, RL = (22.5, 43), (37.5, 43)").replace("((19, 42), (16.5, 47), (18, 51.5))", "((22.5, 43), (20, 48), (21.5, 52.5))").replace("(39.5, 39.5), (42.5, 33)", "(44, 40.5), (47, 34)").replace("(36.5, 46.5), (36.5, 50)", "(40.5, 47), (40.5, 51)").replace("cima('frankie'", "cima('lm'").replace("cima('chaz'", "cima('lm'").replace("pose('chaz', C('chaz'", "pose('lm', C('lm'")
    g = {'__name__': 'c9', '__file__': os.path.join(AQUI, 'desenhar_cena9.py')}; exec(compile(src[:a_].replace('((10 + boca - 1) * 52, 0, (10 + boca) * 52, 64)', '((14 + boca - 1) * 52, 0, (14 + boca) * 52, 64)') + "C = cabeca\n" + ril, 'cena9', 'exec'), g)
    for n, k in (('rilleyGesto', 'RI9'), ('frankieGesto', 'FR9'), ('chazGesto', 'CH9')): grava(n, g[k]); grava(n + '_v', [g['virada'](f, 'lm') for f in g[k]])

if PREVIA:
    W = 2100; esc = 2; y = 0; ls = []
    for n, im in FEITAS.items():
        fw = im.width if im.width <= W // esc else W // esc // 52 * 52; k = im.crop((0, 0, fw, im.height)); ls.append((n, k.resize((k.width * esc, k.height * esc), 0)))
    linhas, x, y, h = [], 0, 0, 0
    for n, k in ls:
        if x + k.width > W: x = 0; y += h + 4; h = 0
        linhas.append((k, x, y)); x += k.width + 10; h = max(h, k.height)
    o = Image.new('RGB', (W, y + h), (110, 130, 120)); [o.paste(k, (x, y), k) for k, x, y in linhas]; o.save(PREVIA); print(o.size, len(FEITAS))
