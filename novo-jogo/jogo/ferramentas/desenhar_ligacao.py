#!/usr/bin/env python3
"""A atuacao da ligacao da mae (sistemas/ligacao3d.js): o LM com o celular na orelha, de frente e andando de costas.   Uso: python3 ferramentas/desenhar_ligacao.py [previa.png]

O corpo e a cabeca sao os pixels aprovados (lm_parado, lm_rostos, lm_olhar, lmBackRun): so o braco que segura o celular e redesenhado, com as cores do sprite.
Sai em assets/ligacao: lmFone.png, lmFoneCostas.png e quadros.json (nome de cada quadro). Mesmo metodo de desenhar_mochila.py."""
import json, os, sys
import numpy as np
from PIL import Image
import desenhar_mochila as M
import desenhar_quedas as dq
from desenhar_ferido import L, A, AQUI, cone
from desenhar_quedas import cola
SAI = os.path.join(AQUI, '..', 'assets', 'ligacao'); COR = M.COR

class Fone(M.Quem):
    def __init__(self):
        super().__init__('lm'); o = self.pc.orig; k = self.k; resto = np.where((self.pc.cabeca == 0) & (self.pc.rabo == 0), o, 0); resto[:36] = 0
        div = {37: 22, 38: 23, 39: 26, 40: 26, 41: 26, 42: 25, 43: 25, 44: 24, 45: 25, 46: 25, 47: 25, 48: 25, 49: 25}; self.tor = resto.copy(); self.bperto = np.zeros_like(o)
        for y, d in div.items():
            self.bperto[y, :d + 1] = resto[y, :d + 1]; self.tor[y, :d] = 0; self.tor[y, d] = k
        for y, x in ((45, 23), (46, 22), (47, 20), (48, 18), (49, 18), (50, 19)): self.tor[y, x:26] = self.base; self.tor[y, x] = k   # o quadril que a pata tampava, ate o rabo
        for y, x in ((49, 24), (50, 24)): self.tor[y, 18:x] = self.esc
        self.tor[50, 18:25] = k
    def em_pe(self, P):
        t = np.zeros((A, L), np.uint32); dx, dy = P['dx'], P['dy']; sh = lambda y: int(round(dx * max(0, min(1, (50 - y) / 13)))); tira = {1: [50], 2: [51, 53], 3: [51, 53, 54]}.get(max(0, dy), []); linhas = [y for y in range(36, 62) if y not in tira]
        if dy < 0: linhas = [y for y in linhas for _ in range(1 + (y == 52) * -dy)]
        cola(t, self.pc.rabo, int(round(dx * .3)), max(0, dy) + P.get('rabo', 0))
        for i, y in enumerate(reversed(linhas)):
            for x in range(L):
                if self.tor[y, x] and 0 <= x + sh(y) < L: t[61 - i, x + sh(y)] = self.tor[y, x]
        t = M.tampa(t, 46); self.cabeca(t, P['cabeca']); t = M.tampa(t, 45)
        if P['bp'] is None: cola(t, self.bperto, dx, dy)
        else: self.braco(t, (22.5 + dx, 41 + dy), *P['bp'], 'perto', 3.0, .3)
        return t

def fone(x, y, tela=False):   # o aparelho na pata. tela: virado pra ele, com a luz
    def f(b, t):
        K = COR('#100a15'); t[y:y + 11, x:x + 6] = K; t[y + 1:y + 10, x + 1:x + 5] = COR('#3a3e4c'); t[y + 1:y + 10, x + 1] = COR('#7c8294')
        if tela: t[y + 1:y + 9, x + 2:x + 5] = COR('#c9ecff'); t[y + 3:y + 5, x + 2:x + 5] = COR('#8ab4d8')
        else: t[y + 2:y + 4, x + 3:x + 5] = COR('#1b1310')
    return f
def dedos(px, py):   # a pata por cima do aparelho
    def f(b, t): b.pinta(t, cone((px, py), (px + 2.6, py - 1), 2.5), b.base); t[int(py) - 1, int(px) + 3:int(px) + 5] = b.k; t[int(py) + 1, int(px) + 3:int(px) + 5] = b.k
    return f
def junto(*fs):
    def f(b, t):
        for g in fs: g(b, t)
    return f
def pe(dx=0, dy=0, ang=0, cx=0, cy=0, rabo=0, orelha=True, bp=None):   # orelha: o celular colado nela; sobe e desce com a cabeca
    P = dict(dx=dx, dy=dy, rabo=rabo, cabeca=dict(d=(dx + cx, dy + cy), ang=ang)); X, Y = 12 + dx + cx, 20 + dy + cy
    if orelha: P['bp'] = ((14 + dx, 45 + dy), (12.5 + dx + cx, 33 + dy + cy)); return P, junto(fone(X, Y), dedos(X + 1.5, Y + 9))
    P['bp'] = bp; return P, None
def tela(x, y): return junto(fone(x, y, True), dedos(x + 1, y + 9))

def poses():
    D = {}; na = lambda n, faces, **k: D.__setitem__(n, (*(lambda a: (a[0], faces, a[1]))(pe(**k)),))
    na('ouve', []); na('ouveR', [], dy=1); na('ouveP', ['o0']); na('ouveX', [], dy=1, ang=2); na('ouveB', ['o2'], ang=3, cy=1); na('ouveBR', ['o2'], ang=3, cy=1, dy=1); na('ouveBP', ['o0'], ang=3, cy=1)
    na('fala0', ['b14']); na('fala1', ['b15'], ang=-2); na('ergue', ['o3'], dy=-1, ang=-3); na('ergueR', ['o3'], ang=-3); na('susto', ['f8'], dy=-1, dx=-1)
    na('lado', ['o1'], ang=2); na('ladoR', ['o1'], ang=2, dy=1); na('ladoP', ['o0'], ang=2); na('lado0', ['o1', 'b14'], ang=2); na('lado1', ['o1', 'b15'], ang=2)   # mentindo: o olho foge
    na('engole', ['o0'], ang=5, dy=1, cy=1); na('baixa', ['o2'], dy=1, ang=7, cy=1, rabo=1); na('baixaR', ['o2'], dy=2, ang=7, cy=1, rabo=1); na('baixaP', ['o0'], dy=1, ang=7, cy=1, rabo=1); na('baixa0', ['o2', 'b14'], dy=1, ang=6, cy=1, rabo=1); na('baixa1', ['o2', 'b15'], dy=1, ang=6, cy=1, rabo=1)
    for n, dy, y, f in (('desce0', 0, 30, ['o2']), ('tela', 0, 36, ['o2']), ('telaR', 1, 37, ['o2']), ('telaP', 0, 36, ['o0']), ('telaB', 1, 38, ['o2'])):   # tira da orelha e olha a tela
        P, _ = pe(dy=dy, ang=6, cy=1, orelha=False, bp=((17, 47 + dy), (29, 43 + dy) if n != 'desce0' else (24, 38))); D[n] = (P, f, tela(31 if n != 'desce0' else 25, y + dy - 4))
    P, _ = pe(dy=1, ang=6, cy=1, orelha=False); D['solta'] = (P, ['o2'], None); P, _ = pe(dy=2, ang=6, cy=1, orelha=False); D['soltaR'] = (P, ['o2'], None); P, _ = pe(dy=0, ang=0, orelha=False); D['para'] = (P, [], None)
    P, _ = pe(dx=1, ang=1, orelha=False, bp=((17, 47), (29, 43))); D['apoia'] = (P, ['o2'], None)
    for n, f, k in (('dec', [], {}), ('decR', [], dict(dy=1)), ('decP', ['o0'], {}), ('decM', ['o2'], dict(ang=4, cy=1)), ('decMR', ['o2'], dict(ang=4, cy=1, dy=1)), ('decMP', ['o0'], dict(ang=4, cy=1)), ('decL', ['o1'], dict(ang=-2)), ('decLR', ['o1'], dict(ang=-2, dy=1)), ('decE', ['o0'], dict(ang=5, dy=1, cy=1)), ('decC', ['o3'], dict(dy=-1, ang=-3))):   # em pe, sem o celular, decidindo: olha a mao, desvia, engole, encara
        P, _ = pe(orelha=False, **k); D[n] = (P, f, None)
    return D
def virado(f, claro=(200, 170)):   # o quadro virado, com o 3 do lado certo
    v = f[:, ::-1].copy(); m = (f[..., 0] > claro[0]) & (f[..., 2] > claro[1]) & (f[..., 3] > 0); m[:35] = False; ys, xs = np.nonzero(m)
    if len(ys): a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; v[a:b, 52 - d:52 - c] = f[a:b, c:d]
    return v
def rilley():
    """Rilley com a mao estendida enquanto o celular toca: os quadros de rilley_pegar com os olhos (rilley_olhar) e a boca (rilley_rostos) aprovados por cima, e a orelha que baixa.
    Devolve a folha, a mesma virada (com o 3 do lado certo) e os nomes"""
    S = lambda n: np.array(Image.open(os.path.join(AQUI, '..', 'assets', 'sprites', n + '.png')).convert('RGBA')); pg, ol, ro, pa = S('rilley_pegar'), S('rilley_olhar'), S('rilley_rostos'), S('rilley_parado')[:, :52]; q = lambda F, i: F[:, 52 * i:52 * i + 52]
    def desl(f):   # quanto a cabeca andou do parado ate este quadro
        r = pa[8:32, 8:48].astype(int); return min(((np.abs(f[8 + dy:32 + dy, 8 + dx:48 + dx].astype(int) - r).sum(), dx, dy) for dy in range(-6, 7) for dx in range(-4, 5)))[1:]
    def monta(k, caras=(), orelha=0, desce=0):
        f = q(pg, k).copy(); dx, dy = desl(f)
        for c in caras:
            o = q(ol if c[0] == 'o' else ro, int(c[1:]))
            for y, x in zip(*np.nonzero(o[..., 3])):
                if 0 <= y + dy < 64 and 0 <= x + dx < 52: f[y + dy, x + dx] = o[y, x]
        if orelha:   # a orelha perde linhas no meio e a ponta desce: o topo da cabeca fica onde estava
            t = 6 + dy; meio = [t + 3 + 2 * i for i in range(orelha)]; f = np.concatenate([np.zeros((orelha, 52, 4), np.uint8), np.delete(f, [m for m in meio if 0 <= m < 64], 0)])[-64:]
        if desce: f = np.concatenate([np.zeros((desce, 52, 4), np.uint8), np.delete(f, [50 - i for i in range(desce)], 0)])   # respira: o tronco assenta
        return f
    D = {'pede': (3,), 'pedeR': (3, (), 0, 1), 'pedeP': (3, ['o0']), 'alerta': (4,), 'cel': (3, ['o2']), 'celR': (3, ['o2'], 0, 1), 'cansa': (2,), 'cansaR': (2, (), 0, 1), 'cansaP': (2, ['o0']), 'cansaC': (2, ['o2']), 'fala0': (2, ['b14']), 'fala1': (2, ['b15']),
         'recolhe': (0, ['o2']), 'murcha': (0, ['o2'], 2), 'murchaR': (0, ['o2'], 2, 1), 'murchaP': (0, ['o0'], 2), 'desvia': (0, ['o1'], 2), 'desviaP': (0, ['o0'], 3)}
    fs = [monta(*d) for d in D.values()]; vs = []
    vs = [virado(f) for f in fs]
    return Image.fromarray(np.concatenate(fs, 1)), Image.fromarray(np.concatenate(vs, 1)), list(D)
def costas():
    """lmBackRun com o braco direito dobrado e o celular na orelha direita, nos 24 quadros. O braco solto sai, no lugar em que o corpo esta em cada quadro"""
    R = np.array(Image.open(os.path.join(AQUI, '..', 'assets', 'cutscene8b', 'lmBackRun.png')).convert('RGBA')); n = R.shape[1] // 64; o = Image.new('RGBA', (64 * n, 72)); ref = R[:41, 16 * 64:17 * 64]; K = (16, 10, 21, 255); cor = (56, 39, 47, 255); esc = (37, 26, 32, 255); YY, XX = np.mgrid[0:72, 0:64]
    seg = lambda P, Q, r: (lambda t: np.hypot(P[0] + t * (Q[0] - P[0]) - XX, P[1] + t * (Q[1] - P[1]) - YY) <= r)(np.clip(((XX - P[0]) * (Q[0] - P[0]) + (YY - P[1]) * (Q[1] - P[1])) / (((Q[0] - P[0]) ** 2 + (Q[1] - P[1]) ** 2) or 1), 0, 1))
    for i in range(n):
        f = R[:, 64 * i:64 * i + 64].copy(); melhor = None
        for dy in range(-6, 7):
            for dx in range(-6, 7):
                a = np.zeros_like(ref); ys = slice(max(0, dy), min(41, 41 + dy)); yr = slice(max(0, -dy), min(41, 41 - dy)); xs = slice(max(0, dx), min(64, 64 + dx)); xr = slice(max(0, -dx), min(64, 64 - dx)); a[yr, xr] = f[ys, xs]; e = np.abs(a.astype(int) - ref.astype(int)).sum()
                if melhor is None or e < melhor[0]: melhor = (e, dx, dy)
        _, dx, dy = melhor; cab = f.copy(); cab[41 + dy:] = 0
        for y in range(43 + dy, 56 + dy):   # o braco direito: do risco dele pra fora
            lim = (38 if y - dy < 46 else 40 if y - dy < 50 else 41) + dx; col = [x for x in range(lim, min(64, lim + 5)) if tuple(f[y, x, :3]) == K[:3]]; x0 = col[0] if col else lim; f[y, x0 + 1:] = 0
            if f[y, x0 - 1, 3]: f[y, x0] = K
        cot = (45.5 + dx, 46 + dy); mao = (46 + dx, 36.5 + dy); m = seg((37 + dx, 45.5 + dy), cot, 2.9) | seg(cot, mao, 2.5) | seg(mao, mao, 3.0); v = np.pad(m, 1); anel = (v[:-2, 1:-1] | v[2:, 1:-1] | v[1:-1, :-2] | v[1:-1, 2:]) & ~m; dentro = (XX < 39 + dx) & (f[..., 3] > 0)
        q = cab[..., 3] > 0; f[q] = cab[q]; X, Y = 45 + dx, 24 + dy; f[Y:Y + 12, X:X + 5] = K; f[Y + 1:Y + 11, X + 1:X + 4] = (58, 62, 76, 255); f[Y + 1:Y + 11, X + 3] = (124, 130, 148, 255)
        f[anel & ~dentro] = K; f[m] = cor; f[m & ~np.roll(m, -2, 0)] = esc; o.paste(Image.fromarray(f), (64 * i, 0))
    # falando de costas: a cabeca (com a orelha, o celular e a pata) sobe, tomba e assenta; o corpo passa o peso. 24..29
    b = np.array(o)[:, 64 * 16:64 * 17]; x = Image.new('RGBA', (64 * (n + 6), 72)); x.paste(o, (0, 0))
    for j, (sobe, torto, peso) in enumerate(((1, 0, 0), (1, 2, 0), (0, 2, 1), (0, -1, 1), (-1, -2, 0), (-1, 0, 1))):
        t = np.zeros_like(b)
        for y in range(72):
            k = max(0, min(1, (46 - y) / 40)); d = int(round(torto * k)) + (peso if y < 60 else 0); yy = y + (sobe if y < 42 else 0)
            if 0 <= yy < 72: t[y] = np.roll(b[yy], d, 0)
        x.paste(Image.fromarray(t), (64 * (n + j), 0))
    return x

if __name__ == '__main__':
    os.makedirs(SAI, exist_ok=True); b = Fone(); D = poses(); qs = {k: dq.para_img(b.quadro(*d)) for k, d in D.items()}
    f = Image.new('RGBA', (52 * len(qs), 64)); [f.paste(q, (52 * i, 0)) for i, q in enumerate(qs.values())]; f.save(os.path.join(SAI, 'lmFone.png'), optimize=True)
    Image.fromarray(np.concatenate([virado(np.array(q), (150, 110)) for q in qs.values()], 1)).save(os.path.join(SAI, 'lmFoneV.png'), optimize=True)
    r, rv, rn = rilley(); r.save(os.path.join(SAI, 'rilleyEspera.png'), optimize=True); rv.save(os.path.join(SAI, 'rilleyEsperaV.png'), optimize=True); c = costas(); c.save(os.path.join(SAI, 'lmFoneCostas.png'), optimize=True); json.dump({'nomes': {'lmFone': list(qs), 'rilleyEspera': rn}, 'virados': ['rilleyEspera', 'lmFone'], 'larg': {'lmFone': 52, 'lmFoneCostas': 64, 'rilleyEspera': 52}}, open(os.path.join(SAI, 'quadros.json'), 'w'))
    if len(sys.argv) > 1:
        from PIL import ImageDraw
        cs = 11; ln = (len(qs) + cs - 1) // cs; o = Image.new('RGB', (cs * 170, (ln + 1) * 215 + 150), (128, 134, 128)); dr = ImageDraw.Draw(o)
        for i, (k, q) in enumerate(qs.items()): z = q.resize((156, 192), 0); o.paste(z, (i % cs * 170, i // cs * 215 + 14), z); dr.text((i % cs * 170 + 3, i // cs * 215 + 1), k, fill='white')
        z = c.crop((0, 0, 64 * 13, 72)).resize((64 * 26, 144), 0); o.paste(z, (0, ln * 215 + 10), z); z = c.crop((64 * 13, 0, 64 * 24, 72)).resize((64 * 22, 144), 0); o.paste(z, (0, ln * 215 + 165), z); o.save(sys.argv[1]); print(o.size, len(qs))
        o = Image.new('RGB', (52 * 3 * 9, 64 * 3 * 4 + 72 * 3), (128, 134, 128))
        for l, im in enumerate((r, rv)):
            for i in range(len(rn)): z = im.crop((52 * i, 0, 52 * i + 52, 64)).resize((156, 192), 0); o.paste(z, (i % 9 * 156, (l * 2 + i // 9) * 192), z)
        z = c.crop((64 * 24, 0, c.width, 72)).resize(((c.width - 64 * 24) * 3, 216), 0); o.paste(z, (0, 768), z); o.save(sys.argv[1].replace('.png', '_r.png'))
