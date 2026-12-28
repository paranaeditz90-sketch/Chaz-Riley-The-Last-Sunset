#!/usr/bin/env python3
"""A atuacao da conversa da mochila (sistemas/mochila3d.js): Frankie, LM e Chaz reagindo quadro a quadro.   Uso: python3 ferramentas/desenhar_mochila.py [previa.png]

O mesmo metodo de desenhar_atuacao.py: a cabeca, a cara, os olhos e a marca do peito sao os pixels aprovados (<id>_parado, _rostos, _olhar); tronco, bracos,
pernas e rabo saem em cada pose com as cores do sprite. Aqui a cara ja vai pintada na cabeca, antes de inclinar. Nada e espelhado com o 3 junto: a folha _v
traz a marca do lado certo. Sai em assets/mochila: <id>Moc.png, <id>Moc_v.png, chazPanela.png (de costas, mexendo) e quadros.json (nome de cada quadro)."""
import json, os, re, sys
import numpy as np
from PIL import Image
import desenhar_atuacao as T
import desenhar_quedas as dq
from desenhar_ferido import L, A, SPR, AQUI
from desenhar_quedas import cola
SAI = os.path.join(AQUI, '..', 'assets', 'mochila')
folha = lambda n, s, c, w=52: dq.para_u32(Image.open(os.path.join(SPR, f'{n}_{s}.png')).convert('RGBA').crop((c * w, 0, c * w + w, 64)))

def tampa(t, y1):   # fecha as frestas de ate 3 px que o deslocamento abre entre as pecas (acima da linha y1); a cor e a do vizinho de cima ou do lado
    vazio = t == 0 if t.ndim == 2 else t[..., 3] == 0
    for _ in range(2):
        n = t.copy(); mudou = False
        for y in range(1, y1):
            for x in range(1, t.shape[1] - 1):
                if not vazio[y, x]: continue
                V = [k for k in (1, 2, 3) if y - k >= 0 and not vazio[y - k, x]], [k for k in (1, 2, 3) if y + k < t.shape[0] and not vazio[y + k, x]]
                H = [k for k in (1, 2, 3) if x - k >= 0 and not vazio[y, x - k]], [k for k in (1, 2, 3) if x + k < t.shape[1] and not vazio[y, x + k]]
                if V[0] and V[1] and (V[0][0] + V[1][0] <= 3 or V[0][0] + V[1][0] <= 4 and (H[0] or H[1])): n[y, x] = t[y - V[0][0], x]
                elif H[0] and H[1] and (H[0][0] + H[1][0] <= 3 or H[0][0] + H[1][0] <= 4 and (V[0] or V[1])): n[y, x] = t[y, x - H[0][0]]
                else: continue
                mudou = True
        t = n; vazio = t == 0 if t.ndim == 2 else t[..., 3] == 0
        if not mudou: break
    return t

class Quem(T.Ator):
    def __init__(self, nome):
        super().__init__(nome); self.limpa_cab = self.cab.copy()
        if nome == 'frankie': self.corta()
    def cara(self, caras):   # 'f8' = quadro 8 dos rostos, 'o2' = quadro 2 dos olhares; na ordem. 'b3' = so a boca; 's3' = so os olhos e a boca, sem a lagrima e sem o risco da testa
        c = self.limpa_cab.copy(); dono = c != 0; bx, by = self.R['boca']; YY, XX = np.mgrid[0:A, 0:L]; aboca = (YY >= by - 1.5) & (abs(XX - bx) < 9)
        for q in caras:
            r = folha(self.nome, 'olhar' if q[0] == 'o' else 'rostos', int(q[1:])); m = (r != 0) & dono
            if q[0] == 'b': m &= aboca
            if q[0] == 's': im = np.array(dq.para_img(r)).astype(int); m &= ~((im[..., 2] > 150) & (im[..., 2] - im[..., 0] > 12)) & (YY >= 21)
            c[m] = r[m]
        self.cab = c
    def corta(self):   # a Frankie EM PE sai dos pixels do proprio parado: tronco com as pernas, cada braco e o rabo separados
        o = self.pc.orig; resto = np.where((self.pc.cabeca == 0) & (self.pc.rabo == 0), o, 0); resto[:36] = 0; k = self.k
        div = {36: 23, 37: 23, 38: 23, 39: 23, 45: 21, 46: 21}; self.tor = resto.copy(); self.bperto = np.zeros_like(o); self.blonge = np.zeros_like(o)
        for y in range(36, 47):
            d = div.get(y, 22); self.bperto[y, 13:d + 1] = resto[y, 13:d + 1]; self.tor[y, :d] = 0; self.blonge[y, 32:] = resto[y, 32:]; self.tor[y, 33:] = 0
            if self.tor[y, d]: self.tor[y, d] = k
            if self.tor[y, 32]: self.tor[y, 32] = k
        for y in (45, 46): self.tor[y, 31:] = 0; self.tor[y, 31] = k
        self.bperto[37:45, 22:] = np.where(self.bperto[37:45, 22:] == self.base, self.base, self.bperto[37:45, 22:])
    def em_pe(self, P):
        t = np.zeros((A, L), np.uint32); dx, dy, z = P['dx'], P['dy'], P.get('puxa', 0); sh = lambda y: int(round(dx * max(0, min(1, (50 - y) / 13))))
        tira = {1: [50], 2: [48, 50], 3: [48, 50, 51], 4: [47, 48, 50, 51]}.get(max(0, dy), []); linhas = [y for y in range(36, 62) if y not in tira]
        if dy < 0: linhas = [y for y in linhas for _ in range(1 + (y == 49) * -dy)]
        base = 61; cola(t, self.pc.rabo, int(round(dx * .3)) - z, dy if dy > 0 else 0)
        if P['bl'] is None: cola(t, self.blonge, dx, dy)
        else: self.braco(t, (33.5 + dx, 40.5 + dy), *P['bl'], 'longe', 3.4, .3)
        for i, y in enumerate(reversed(linhas)):
            q = base - i; d = sh(y)
            for x in range(L):
                if self.tor[y, x] and 0 <= x + d < L: t[q, x + d] = self.tor[y, x]
        if P['bp'] is None: cola(t, self.bperto, dx, dy)
        elif P['frente'] == 0: self.braco(t, (20 + dx, 40.5 + dy), *P['bp'], 'perto', 3.4, .3)
        t = tampa(t, 48); self.cabeca(t, P['cabeca']); t = tampa(t, 46)
        if P['bp'] is not None and P['frente']: self.braco(t, (20 + dx, 40.5 + dy), *P['bp'], 'perto', 3.4, .3)
        return t
    def quadro(self, P, caras=(), item=None):
        self.cara(caras)
        if 'dx' in P: t = self.em_pe(P)
        else: t, fr, _ = self.monta(P); t = t.copy(); m = fr != 0; t[m] = fr[m]
        if item: item(self, t)
        return t
    def virado(self, t): return t[:, ::-1].copy()   # so a Frankie vira nesta cena (o LM so olha pra direita, e o 3 dele fica escondido)

COR = lambda h: dq.emp(tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
def lata(x, y):   # a lata de leite condensado na pata (a mesma cor da que vai pro Chaz)
    def f(b, t):
        for c, a, e, w, h in (('#100a15', 0, 0, 8, 10), ('#e8ecf4', 1, 1, 6, 2), ('#5a6a8a', 1, 3, 6, 6), ('#3a5ab0', 1, 4, 6, 3), ('#d8dce8', 2, 1, 1, 8)): t[y + e:y + e + h, x + a:x + a + w] = COR(c)
    return f
def pao(x, y):   # o pao com mortadela, no plastico
    def f(b, t):
        for j, (a, c) in enumerate(((2, 9), (1, 11), (0, 13), (0, 13), (0, 13), (1, 11), (2, 9))): t[y + j, x + a:x + a + c] = COR('#100a15'); t[y + j, x + a + 1:x + a + c - 1] = COR(['#100a15', '#f0c27e', '#e2ae6a', '#e58f9c', '#f3ead6', '#cf944f', '#100a15'][j])
        t[y + 1, x + 4:x + 7] = COR('#fff4dc'); t[y + 2, x + 9] = COR('#fff4dc')
    return f
def colher(x, y):   # a colher de pau, pingando pra baixo: pra cima ela tapava a cara dele
    def f(b, t):
        for i in range(-3, 9): t[y + i, x - 1:x + 2] = [COR('#100a15'), COR('#b07a48'), COR('#100a15')]
        t[y - 4, x - 1:x + 2] = COR('#100a15'); t[y + 9:y + 13, x - 2:x + 3] = COR('#100a15'); t[y + 9:y + 12, x - 1:x + 2] = COR('#6a3e22'); t[y + 9:y + 11, x - 1] = COR('#8a5632')
        m = [(x - 2, y - 1, 1), (x + 2, y, 1)]
        for a, c, h in m: t[c:c + h + 2, a] = b.esc
    return f

def pe(dx=0, dy=0, ang=0, bp=None, bl=None, frente=0, cx=0, cy=0, puxa=0):   # dx, dy = quanto o peito foi pra frente e desceu; a cabeca vai junto. bp, bl = [cotovelo, pata] do braco de perto e do de longe (None: o do sprite)
    return dict(dx=dx, dy=dy, bp=bp, bl=bl, frente=frente, puxa=puxa, cabeca=dict(d=(dx + cx, dy + cy), ang=ang))
def joelho(dy=8, ang=5, bp=((32.5, 52), (39.5, 56)), bl=((37, 50), (43, 54)), cx=4, cy=1, dx=0, corc=2):
    return dict(n=(30 + dx, 38 + dy), h=(19, 49.5), corcunda=corc, pp=(30, 0, 0, 0), ob=(28.5 + dx, 40 + dy), bp=list(bp), bl=list(bl), ordem=['rabo', 'joelho', 'bl', 'coxa', 'cabeca', 'bp'], solda=4, cabeca=dict(d=(cx + dx, dy + cy), ang=ang), rabo=0)

# nome do quadro: (pose, cara, coisa na mao)
RISO, RISO2, CRUZA = ((27, 46), (36, 37)), ((27, 48), (36, 39)), ((22, 47), (32, 46))
FR = {
  'para': (pe(), []), 'espia': (pe(2, 1, 5), ['o2']), 'espia2': (pe(3, 2, 7), ['o2']), 've': (pe(3, 2, 7), ['o2', 'b14']), 'perg0': (pe(1, 1, 2), ['o3']),
  'pende': (pe(1, 0, -5), ['o3']), 'pende2': (pe(1, 1, -5), []), 'atende': (pe(1, 0, -5), []), 'atende0': (pe(1, 0, -5), ['b14']), 'atende1': (pe(1, 0, -5), ['b15']), 'trava': (pe(-1, 0, -2), ['f8']), 'solta': (pe(0, 1, -2), ['f1']),   # solta: segura o riso
  'ri0': (pe(-1, -1, -6, bp=RISO, frente=1), ['f0']), 'ri1': (pe(0, 2, 1, bp=RISO2, frente=1), ['f0']), 'ri2': (pe(1, 3, 4, bp=RISO2, frente=1), ['f0']), 'rifim': (pe(0, 1, 0, bp=((26, 47), (33, 42)), frente=1), ['f1']),
  'morre0': (pe(0, 1, 2, bp=((24, 47), (30, 45)), frente=1), ['o2', 'b14']), 'morre1': (pe(0, 0, 2), ['o2', 'b3']), 'susto': (pe(-2, 0, -3), ['f8']), 'susto2': (pe(-2, 0, -3), ['f9']),
  'chaz': (pe(1, 0, -3, cx=1), ['s3']), 'chazO': (pe(1, 0, -3, cx=1), []),   # os olhos vao pra frente, onde o Chaz esta
  'cruza': (pe(-1, 1, 3, bp=CRUZA, frente=1), ['s3', 'o2']), 'fere': (pe(-1, 1, 0, bp=CRUZA, frente=1), ['s3']), 'fere0': (pe(-1, 1, 0, bp=CRUZA, frente=1), ['s3', 'b14']), 'fere1': (pe(-1, 1, 0, bp=CRUZA, frente=1), ['s3', 'b15']),
  'denovo0': (pe(-1, 2, 5, bp=CRUZA, frente=1), ['s3', 'o2', 'b14']), 'denovo1': (pe(-1, 2, 5, bp=CRUZA, frente=1), ['s3', 'o2', 'b15']),
  'junta0': (pe(-1, 2, 6, bp=CRUZA, frente=1), ['s3', 'o0']), 'junta1': (pe(-2, 4, 7, cy=1), ['s3', 'o0']), 'junta2': (pe(-2, 1, -4), ['s3', 'o1']),   # antes de virar: fecha o olho, recolhe, e o corpo puxa pro outro lado
  'ombro': (pe(0, -1, -3, bp=((16, 43), (12, 46)), bl=((37, 43), (42, 45))), ['o1']), 'ombro2': (pe(0, 1, 2), ['o1']),
}
DENTRO = ((33, 52), (40, 57)); LADO = ((37, 50), (43.5, 55))
LM = {
  'mexe0': (joelho(9, 7), ['o2']), 'mexe1': (joelho(10, 8, bp=((33, 53), (41, 57.5)), bl=((37, 51), (44, 56))), ['o2']), 'mexe2': (joelho(9, 6, bp=((32, 52), (38.5, 56))), ['o2']),
  'ouve': (joelho(9, 4), ['o1']), 'olha': (joelho(7, -5, cy=0, cx=3), ['o3']), 'gela': (joelho(7, -3, cy=0, cx=3), ['f8']),
  'lata': (joelho(7, -3, cy=0, cx=3, bl=((38, 47), (44, 46))), ['o3'], lata(43, 39)),
  'paoS': (joelho(9, 2, cx=2, bl=((38, 50), (43, 55))), ['o0'], pao(38, 50)), 'paoM': (joelho(8, 0, cx=3, bl=((38, 49), (43, 51))), ['o2'], pao(38, 45)), 'pao0': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (43, 47))), ['o3', 'f14'], pao(38, 41)), 'pao1': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (43, 46))), ['o3', 'f15'], pao(38, 40)), 'pao': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (43, 47))), ['f1'], pao(38, 41)),
  'engole': (joelho(8, 3), ['o2']), 'conta0': (joelho(8, 1), ['f14']), 'conta1': (joelho(8, 1), ['f15']), 'conta': (joelho(8, 1), []),
  'mae': (joelho(8, -1, cx=3), ['o3']), 'mae2': (joelho(8, -1, cx=3), ['o3', 'f14']), 'mae3': (joelho(8, -1, cx=3), ['o3', 'f15']), 'ombros': (joelho(10, 4, corc=2.6), ['o0']), 'ombros2': (joelho(10, 4, corc=2.6), ['o2']), 'fuzO': (joelho(8, -4, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['o0']), 'fuzB': (joelho(8, -4, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['o3']),
  'abre0': (joelho(9, 5, bp=((32, 51), (37, 54)), bl=((37, 50), (42, 53))), ['o2']), 'abre1': (joelho(9, 5, bp=((30, 51), (33.5, 55)), bl=((39, 50), (47, 54))), ['o2']),
  'mae0': (joelho(9, 6), ['o2', 'f14']), 'mae1': (joelho(9, 6), ['o2', 'f15']), 'defesa0': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), ['f14']), 'defesa1': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), ['f15']), 'defesa': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), []),
  'tampa': (joelho(9, 2, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1']), 'blusa0': (joelho(9, 1, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1', 'f14']), 'blusa1': (joelho(9, 1, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1', 'f15']),
  'vira': (joelho(8, -6, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['f8']), 'fuzila': (joelho(8, -4, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['f5']), 'alivio': (joelho(10, 5, bp=((34, 52), (42, 55)), bl=((39, 51), (46, 54))), ['o0']),
  'fecha0': (joelho(9, 6, bp=((30, 51), (34, 55))), ['o2']), 'fecha1': (joelho(9, 6, bp=((34, 52), (43, 55))), ['o2']),
}
# Vida: todo quadro parado ganha tres irmaos feitos da mesma pose. R = soltou o ar (a cabeca desce 1), P = piscou, X = chegou na pose passando do ponto (afunda e
# inclina mais, por um instante, antes de assentar). Boca mexendo, riso e pata trabalhando ja tem os proprios quadros
RAPIDO = re.compile(r'pao[SM]$|(atende|pao|conta|mae|defesa|blusa|fere|denovo)[01]$|mae[23]$|(ri|mexe|abre|fecha|junta)\d$')
def vida(D):
    o = {}
    for k, d in D.items():
        o[k] = d
        if RAPIDO.match(k): continue
        P, caras, resto = d[0], list(d[1]), d[2:]; c = P['cabeca']
        muda = lambda dy, a, dn: dict(P, **({'dy': P['dy'] + dn} if 'dx' in P else {'n': (P['n'][0], P['n'][1] + dn)}), cabeca=dict(d=(c['d'][0], c['d'][1] + dy), ang=c['ang'] + a))
        o[k + 'R'] = (muda(1, 0, 0 if 'dx' in P else .5), caras) + resto; o[k + 'X'] = (muda(2, 3 if c['ang'] >= 0 else -3, 1), caras) + resto
        if 'o0' not in caras and not {'f0', 'f8', 'f9', 'f5'} & set(caras): o[k + 'P'] = (P, [q for q in caras if q[0] in 'bs' or q == 'f1'] + ['o0']) + resto
    return o

def panela():
    """O Chaz de costas no fogao, em cima do banquinho, com a colher dentro da panela que fica do lado dele (a borda dela cai na linha 31). O corpo nao sai do lugar: quem atua e a cabeca, o ombro e a colher"""
    F = Image.open(os.path.join(SPR, 'chaz_costas.png')).convert('RGBA'); base = F.crop((0, 0, 64, 64)); a = np.array(base); corpo = 33; b = Quem('chaz')
    cor = tuple(int(v) for v in a[44, 32]); K = (14, 10, 34, 255); esc = (26, 28, 150, 255); YY, XX = np.mgrid[0:64, 0:64]
    seg = lambda P, Q, r: (lambda t: np.hypot(P[0] + t * (Q[0] - P[0]) - XX, P[1] + t * (Q[1] - P[1]) - YY) <= r)(np.clip(((XX - P[0]) * (Q[0] - P[0]) + (YY - P[1]) * (Q[1] - P[1])) / (((Q[0] - P[0]) ** 2 + (Q[1] - P[1]) ** 2) or 1), 0, 1))
    def q(cx=0, cy=0, mao=(55, 23), ombro=0, caras=None, orelha=0, fino=0):   # caras: a cabeca vira por cima do ombro, com esses olhos. orelha: quanto a orelha atrasa
        im = Image.new('RGBA', (64, 64)); im.paste(base.crop((0, corpo, 64, 64)), (0, corpo)); im.paste(base.crop((22, corpo - 5, 43, corpo)), (22, corpo - 5)); an = np.array(im); an[33:54, 43:54] = 0; m0 = (an[36:47, 42, 3] == 0) & (an[36:47, 41, 3] > 0); an[36:47, 42][m0] = K
        cot = (48 - ombro, 36 - ombro); c = [(176, 122, 72, 255), (106, 62, 34, 255)]
        m = seg((41, 38 - ombro), cot, 3.0) | seg(cot, mao, 2.6) | seg(mao, mao, 3.1); v = np.pad(m, 1); anel = (v[:-2, 1:-1] | v[2:, 1:-1] | v[1:-1, :-2] | v[1:-1, 2:]) & ~m; dentro = (XX < 42) & (an[..., 3] > 0); an[anel & ~dentro] = K; an[m] = cor; an[m & ~np.roll(m, -2, 0) & (XX > 43)] = esc
        for y in range(mao[1] - 4, 34): x = mao[0] + 2; an[y, x - 1:x + 2] = [K, c[0] if y < 31 else c[1], K]   # a colher, na frente da pata; os dedos por cima dela
        an[mao[1] - 5, mao[0] + 2] = K; an[mao[1] - 1:mao[1] + 1, mao[0] + 1:mao[0] + 4] = cor; an[mao[1] - 1:mao[1] + 1, mao[0] + 4] = K; im = Image.fromarray(an)
        if caras is None: cab = np.array(base)[:corpo + 1].copy(); lado = 6
        else: b.cara(caras); cb = b.cab[:, ::-1]; cab = np.zeros((A, 64, 4), np.uint8); cab[:, 4:56] = np.array(dq.para_img(cb)); cab = cab[:36]
        if orelha and caras is None:   # as pontas das orelhas chegam depois
            o = cab.copy(); cab[:, :19] = 0; cab[:, 45:] = 0; r = np.roll(o, orelha, 0); r[:max(0, orelha)] = 0; cab[:, :19] = r[:, :19]; cab[:, 45:] = r[:, 45:]
        if fino:   # no meio da virada: a cabeca de quina, mais estreita
            xs = np.where(cab[..., 3].any(0))[0]; a0, a1 = xs[0], xs[-1]; w = int((a1 - a0 + 1) * fino); n = np.zeros_like(cab); ini = (a0 + a1 - w) // 2
            for x in range(w): n[:, ini + x] = cab[:, a0 + int(round(x * (a1 - a0) / (w - 1)))]
            cab = n
        h = Image.fromarray(cab); x0, y0 = max(0, -cx), max(0, -cy); im.alpha_composite(h.crop((x0, y0, 64, h.height)), (max(0, cx), max(0, cy))); return im
    P = {'mexe0': q(), 'mexe1': q(1, 0, (57, 22)), 'mexe2': q(1, 1, (56, 25), 0, None, -1), 'mexe3': q(0, 1, (53, 24), 0, None, 1), 'para': q(0, 0, (55, 24)), 'paraR': q(0, 1, (55, 24), 0, None, -1), 'ergue': q(0, -2, (55, 24), 0, None, 1), 'ergue2': q(0, -1, (55, 24)),
         'corre0': q(1, 4, (57, 22), 2), 'corre1': q(0, 4, (53, 22), 2, None, 1), 'corre2': q(1, 3, (54, 25), 1), 'corre3': q(1, 4, (57, 25), 2, None, -1), 'fala0': q(1, -1, (55, 24), 0, None, 1), 'fala1': q(2, 1, (55, 24), 0, None, -1), 'fala2': q(1, 0, (55, 24))}
    P['quina'] = q(-1, 0, (55, 24), 0, None, 0, .82); P['quina2'] = q(-1, 1, (55, 24), 0, ['o0'], 0, .82)
    for k, c, dy in (('olha', [], 0), ('olhaB', ['o2'], 1), ('olhaP', ['o0'], 0), ('olhaL', ['o3'], -1), ('entende', ['f8'], -2), ('entende2', ['f9'], -1), ('ah0', ['f14'], 0), ('ah1', ['f15'], -1), ('ah', [], 0), ('outra0', ['o3', 'f14'], -1), ('outra1', ['o3', 'f15'], 0), ('outra', ['o3'], 0), ('engoleC', ['o3'], 2)): P[k] = q(0, dy, (55, 24), 0, c)
    return P
def atras():
    """A Frankie de costas: 0 parada, 1 acabou de virar (afunda e as orelhas passam), 2 as orelhas voltam, 3 cabeca baixa, 4 cabeca baixa respirando, 5 orelha levanta (ouviu)"""
    a = np.array(Image.open(os.path.join(SPR, 'frankie_costas.png')).convert('RGBA').crop((0, 0, 64, 64))); corpo = 34
    def q(desce=0, cab=0, ore=0, passa=0):
        o = np.zeros_like(a); linhas = [y for y in range(corpo, 62) if y not in {1: (52,), 2: (50, 52)}.get(desce, ())]
        for i, y in enumerate(reversed(linhas)): o[61 - i] = a[y]
        h = np.zeros_like(a); d = desce + cab; ORE = np.zeros((64, 64), bool); ORE[:46, :21] = True; ORE[:46, 44:] = True; vermelho = (a[..., 0].astype(int) - a[..., 2] > 60) | (a[..., :3].sum(2) < 80); m = (a[..., 3] > 0) & ((np.mgrid[0:64, 0:64][0] < corpo) | (ORE & vermelho & (np.mgrid[0:64, 0:64][0] < 45)))
        for y in range(64):
            for x in range(64):
                if not m[y, x]: continue
                e = ORE[y, x] and y > 14; Y, X = y + d + (ore if e else 0), x + (passa if e else 0)
                if 0 <= Y < 64 and 0 <= X < 64: h[Y, X] = a[y, x]
        k = h[..., 3] > 0; o[k] = h[k]; return Image.fromarray(tampa(o, 46))
    def gira(im, graus):   # a cabeca ainda nao chegou: a listra e a nuca escorregam pro lado do rosto, como num cilindro
        o = np.array(im); n = o.copy(); c, R, th = 32.5, 12.0, np.radians(graus)
        for y in range(4, 36):
            for x in range(21, 45):
                if o[y, x, 3] == 0: continue
                fi = np.arcsin(max(-1, min(1, (x - c) / R))) + th; X = int(round(c + R * np.sin(min(fi, np.pi / 2)))); X = max(21, min(43, X)); p = o[y, X]
                n[y, x] = p if p[3] and p[:3].astype(int).sum() > 90 and not (x > 30 and p[0] < 170) else o[y, x] if o[y, x, :3].sum() <= 90 else (189, 64, 31, 255)
                if x > 28 and 90 < n[y, x, :3].astype(int).sum() < 215 and y < 34: n[y, x] = (189, 64, 31, 255)
        return Image.fromarray(n)
    def fina(id_, nome):   # de lado pra costas: a pose de frente mais estreita (o corpo de quina)
        P_, c_ = FR[nome][:2]; b = Quem('frankie'); t = np.array(dq.para_img(b.virado(b.quadro(P_, c_)))); xs = np.where(t[..., 3].any(0))[0]; x0, x1 = xs[0], xs[-1]; w = int((x1 - x0 + 1) * .8); o = np.zeros((64, 64, 4), np.uint8); ini = 32 - w // 2
        for x in range(w): o[:, ini + x] = t[:, x0 + int(round(x * (x1 - x0) / (w - 1)))]
        return Image.fromarray(o)
    return {'fina': fina('frankie', 'chaz'), 'quarto': gira(q(1), 52), 'quase': gira(q(1, 1, 1, 1), 24), 'costas': q(), 'costasX': q(2, 1, 1, 1), 'costasV': q(1, 0, -1, -1), 'baixa': q(0, 2, 1), 'baixaR': q(1, 2, 0), 'ouviu': q(0, -2, 2), 'ouviu2': q(0, -1, -2), 'ouve0': q(2, 1, -1)}
def dentro():
    """O LM visto de dentro da mochila: o lmReach aprovado, mais a piscada dele (a palpebra na inclinacao do olho)"""
    R = Image.open(os.path.join(AQUI, '..', 'assets', 'cutscene8b', 'lmReach.png')).convert('RGBA'); out = []
    for i in (0, 1):
        f = R.crop((80 * i, 0, 80 * i + 80, 64)); a = np.array(f); claro = (a[..., 3] > 0) & (a[..., :3].astype(int).sum(2) > 380) & (np.mgrid[0:64, 0:80][0] > 36); out.append(f); p = a.copy(); pele = (56, 40, 45, 255)
        for x0, y0, x1, y1 in (((44, 40, 55, 48), (56, 46, 64, 51)), ((35, 42, 46, 49), (50, 41, 56, 48)))[i]:   # a caixa de cada olho
            m = np.zeros_like(claro); m[y0:y1 + 1, x0:x1 + 1] = claro[y0:y1 + 1, x0:x1 + 1]; cols = [x for x in range(x0, x1 + 1) if m[:, x].any()]; g = m.copy()
            for _ in range(2): h = np.pad(g, 1); g = h[1:-1, 1:-1] | h[:-2, 1:-1] | h[2:, 1:-1] | h[1:-1, :-2] | h[1:-1, 2:]
            p[g & (a[..., 3] > 0) & (a[..., :3].astype(int).sum(2) != 175 + 143 + 154)] = pele; med = [(np.where(m[:, x])[0].min() + np.where(m[:, x])[0].max()) / 2 + 1 for x in cols]; k, b = np.polyfit(cols, med, 1)
            for x in cols: u = (x - cols[0]) / (cols[-1] - cols[0]) * 2 - 1; p[int(round(k * x + b + 1.2 * (1 - u * u))), x] = (176, 138, 144, 255)
        out.append(Image.fromarray(p))
    return dict(zip(('olha', 'olhaP', 'acha', 'achaP'), out))

if __name__ == '__main__':
    os.makedirs(SAI, exist_ok=True); info = {'larg': {}, 'nomes': {}}; prev = []
    for nome, D in (('frankie', FR), ('lm', LM)):
        D = vida(D); b, qs, vs = Quem(nome), [], []
        for k, d in D.items():
            P = d[0]; t = b.quadro(P, *d[1:]); qs.append(t); vs.append(b.virado(t))
        for i in range(0, len(qs), 70):   # 70 quadros por folha: textura de celular vai ate 4096
            for s, l in (('', qs), ('_v', vs)): dq.para_img(np.concatenate(l[i:i + 70], 1)).save(os.path.join(SAI, nome + 'Moc' + 'AB'[i // 70] + s + '.png'), optimize=True)
            info['larg'][nome + 'Moc' + 'AB'[i // 70]] = L
        info['nomes'][nome] = list(D); prev += [(nome + ' ' + k, dq.para_img(q)) for k, q in zip(D, qs)]
    for folha_, D in (('chazPanela', panela()), ('frankieAtras', atras()), ('lmDentro', dentro())):
        w = next(iter(D.values())).width; o = Image.new('RGBA', (w * len(D), 64)); [o.paste(q, (w * i, 0)) for i, q in enumerate(D.values())]; o.save(os.path.join(SAI, folha_ + '.png'), optimize=True); info['larg'][folha_] = w; info['nomes'][folha_] = list(D); prev += [(folha_[:6] + ' ' + k, q) for k, q in D.items()]
    json.dump(info, open(os.path.join(SAI, 'quadros.json'), 'w'), ensure_ascii=False)
    if len(sys.argv) > 1:
        from PIL import ImageDraw
        c = 14; o = Image.new('RGB', (c * 132, ((len(prev) + c - 1) // c) * 200), (128, 134, 128)); d = ImageDraw.Draw(o)
        for i, (n, q) in enumerate(prev): x, y = i % c * 132, i // c * 200; z = q.resize((q.width * 2 + q.width // 2, 160), 0); o.paste(z, (x, y + 14), z); d.text((x + 2, y), n, fill='white')
        o.save(sys.argv[1]); print(o.size)
