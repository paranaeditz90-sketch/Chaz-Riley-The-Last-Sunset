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
SAI = os.path.join(AQUI, '..', 'assets', 'mochila')
folha = lambda n, s, c, w=52: dq.para_u32(Image.open(os.path.join(SPR, f'{n}_{s}.png')).convert('RGBA').crop((c * w, 0, c * w + w, 64)))

class Quem(T.Ator):
    def __init__(self, nome):
        super().__init__(nome); self.limpa_cab = self.cab.copy()
    def cara(self, caras):   # 'f8' = quadro 8 dos rostos, 'o2' = quadro 2 dos olhares; na ordem
        c = self.limpa_cab.copy(); dono = c != 0; bx, by = self.R['boca']; YY, XX = np.mgrid[0:A, 0:L]; aboca = (YY >= by - 1.5) & (abs(XX - bx) < 9)
        for q in caras:   # 'b3' = so a boca do quadro 3 dos rostos; 's3' = o quadro 3 sem a lagrima (o olho triste, sem chorar)
            r = folha(self.nome, 'olhar' if q[0] == 'o' else 'rostos', int(q[1:])); m = (r != 0) & dono
            if q[0] == 'b': m &= aboca
            if q[0] == 's': im = np.array(dq.para_img(r)).astype(int); m &= ~((im[..., 2] > 150) & (im[..., 2] - im[..., 0] > 12))
            c[m] = r[m]
        self.cab = c
    def quadro(self, P, caras=(), item=None):
        self.cara(caras); t, fr, _ = self.monta(P); t = t.copy(); m = fr != 0; t[m] = fr[m]
        if item: item(self, t)
        return t
    def virado(self, t, P):   # a folha do outro lado: tudo espelhado, menos a marca, que volta a ler certo
        v = t[:, ::-1].copy()
        if self.nome == 'frankie' or 'marca' not in P['ordem']: return v
        s = self.pc.P['pescoco'][0] - 26; mk = self.pc.marca; h, w = mk.shape; x = int(round(P['n'][0] + s + self.pc.marca_off[0] - .5)); y = int(round(P['n'][1] + 1))
        if ((mk != 0) & (t[y:y + h, x:x + w] != mk)).any(): return v
        d = L - x - w; v[y:y + h, d:d + w] = t[y:y + h, x:x + w]; return v

COR = lambda h: dq.emp(tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
def lata(x, y):   # a lata de leite condensado na pata (a mesma cor da que vai pro Chaz)
    def f(b, t):
        for c, a, e, w, h in (('#100a15', 0, 0, 8, 10), ('#e8ecf4', 1, 1, 6, 2), ('#5a6a8a', 1, 3, 6, 6), ('#3a5ab0', 1, 4, 6, 3), ('#d8dce8', 2, 1, 1, 8)): t[y + e:y + e + h, x + a:x + a + w] = COR(c)
    return f
def colher(x, y):   # a colher de pau, pingando pra baixo: pra cima ela tapava a cara dele
    def f(b, t):
        for i in range(-3, 9): t[y + i, x - 1:x + 2] = [COR('#100a15'), COR('#b07a48'), COR('#100a15')]
        t[y - 4, x - 1:x + 2] = COR('#100a15'); t[y + 9:y + 13, x - 2:x + 3] = COR('#100a15'); t[y + 9:y + 12, x - 1:x + 2] = COR('#6a3e22'); t[y + 9:y + 11, x - 1] = COR('#8a5632')
        m = [(x - 2, y - 1, 1), (x + 2, y, 1)]
        for a, c, h in m: t[c:c + h + 2, a] = b.esc
    return f

PE = ['rabo', 'pl', 'bl', 'corpo', 'marca', 'cabeca', 'bp']
def pe(dx=0, dy=0, ang=0, bp=((20.5, 45), (21, 51)), bl=((32.5, 44), (34, 50)), frente=False, h=(21, 49), corc=.6, **k):
    """em pe: dx, dy = quanto o peito foi pra frente e desceu; a cabeca vai junto"""
    ordem = ['rabo', 'pl', 'bl', 'corpo', 'marca', 'cabeca', 'bpF'] if frente else PE
    if frente == 2: ordem = ['rabo', 'pl', 'corpo', 'marca', 'cabeca', 'blF', 'bpF']
    return dict(dict(n=(26 + dx, 37 + dy), h=h, corcunda=corc, pl=(17, 0, 0, 0), pp=(25.5, 0, 0, 0), bp=list(bp), bl=list(bl), ordem=ordem, rabo=0, abre=1, corta=True, cabeca=dict(d=(dx + k.pop('cx', 0), dy + k.pop('cy', 0)), ang=ang)), **k)
def joelho(dy=8, ang=5, bp=((32.5, 52), (39.5, 56)), bl=((37, 50), (43, 54)), cx=4, cy=1, dx=0, corc=2):
    return dict(n=(30 + dx, 38 + dy), h=(19, 49.5), corcunda=corc, pp=(30, 0, 0, 0), ob=(28.5 + dx, 40 + dy), bp=list(bp), bl=list(bl), ordem=['rabo', 'joelho', 'bl', 'coxa', 'cabeca', 'bp'], solda=4, cabeca=dict(d=(cx + dx, dy + cy), ang=ang), rabo=0)

# nome do quadro: (pose, cara, coisa na mao)
MAO_BOCA, CRUZA, SEGURA = ((29, 45), (37, 36)), ((22, 46), (31, 46.5)), ((32, 46), (25, 45))
FR = {
  'para': (pe(), []),
  'espia': (pe(3, 2, 6, bp=((19, 46), (17, 50))), ['o2']), 'espia2': (pe(4, 3, 8, bp=((20, 46), (17.5, 49.5))), ['o2']),
  'perg0': (pe(2, 1, 2), ['o3']), 'perg1': (pe(2, 1, 2), ['o3', 'f14']), 'perg2': (pe(2, 1, 2), ['o3', 'f15']),
  'pende': (pe(1, 0, -5, bl=((33, 44), (36, 49))), ['o3']), 'pende2': (pe(1, 1, -5, bl=((33, 44), (36, 49))), []),
  'solta': (pe(0, 1, -2), ['f1']),   # segura o riso
  'ri0': (pe(-1, -1, -6, bp=MAO_BOCA, bl=((33, 45), (28, 47)), frente=True), ['f0']), 'ri1': (pe(0, 2, 1, bp=((29, 47), (37, 38)), bl=((33, 46), (28, 48)), frente=True, corc=1.4), ['f0']), 'ri2': (pe(1, 3, 4, bp=((29, 48), (37, 39)), bl=((33, 47), (28, 49)), frente=True, corc=1.8), ['f0']),
  'rifim': (pe(0, 1, 0, bp=((28, 46), (34, 42)), bl=((33, 45), (29, 48)), frente=True), ['f1']),
  'morre0': (pe(0, 1, 2, bp=((26, 47), (31, 45)), frente=True), ['o2', 'b14']), 'morre1': (pe(0, 0, 2), ['o2', 'b3']), 'susto': (pe(-2, 0, -3, bp=((19, 45), (22, 49)), corc=.2), ['f8']), 'susto2': (pe(-2, 0, -3, bp=((19, 45), (22, 49)), corc=.2), ['f9']),
  'lado': (pe(-1, 0, -1), ['o1']), 'ladoS': (pe(-1, 0, -1), ['s3', 'o1']),
  'cruza': (pe(-1, 1, 3, bp=CRUZA, bl=SEGURA, frente=True), ['s3', 'o2']),
  'fere0': (pe(-1, 1, 1, bp=CRUZA, bl=SEGURA, frente=True), ['s3', 'b14']), 'fere1': (pe(-1, 1, 1, bp=CRUZA, bl=SEGURA, frente=True), ['s3', 'b15']), 'fere': (pe(-1, 1, 1, bp=CRUZA, bl=SEGURA, frente=True), ['s3']),
  'denovo0': (pe(-1, 2, 5, bp=CRUZA, bl=SEGURA, frente=True), ['s3', 'o2', 'b14']), 'denovo1': (pe(-1, 2, 5, bp=CRUZA, bl=SEGURA, frente=True), ['s3', 'o2', 'b15']),
  'ombro': (pe(0, -1, -3, bp=((19.5, 43), (15.5, 46)), bl=((34, 43), (39, 45)), ob=(22.5, 38.5)), ['o1']),   # da de ombro
}
DENTRO = ((33, 52), (40, 57)); LADO = ((37, 50), (43.5, 55))
LM = {
  'mexe0': (joelho(9, 7), ['o2']), 'mexe1': (joelho(10, 8, bp=((33, 53), (41, 57.5)), bl=((37, 51), (44, 56))), ['o2']), 'mexe2': (joelho(9, 6, bp=((32, 52), (38.5, 56))), ['o2']),
  'ouve': (joelho(9, 4), ['o1']), 'olha': (joelho(7, -5, cy=0, cx=3), ['o3']), 'gela': (joelho(7, -3, cy=0, cx=3), ['f8']),
  'lata': (joelho(7, -4, cy=0, cx=3, bl=((38, 48), (45, 47))), ['o3'], lata(43, 38)),
  'pao0': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (44, 47))), ['o3', 'f14']), 'pao1': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (45, 46))), ['o3', 'f15']), 'pao': (joelho(7, -3, cy=0, cx=3, bl=((38, 48), (44, 47))), ['f1']),
  'engole': (joelho(8, 3), ['o2']), 'conta0': (joelho(8, 1), ['f14']), 'conta1': (joelho(8, 1), ['f15']), 'conta': (joelho(8, 1), []),
  'abre0': (joelho(9, 5, bp=((32, 51), (37, 54)), bl=((37, 50), (42, 53))), ['o2']), 'abre1': (joelho(9, 5, bp=((30, 51), (33.5, 55)), bl=((39, 50), (47, 54))), ['o2']),
  'mae0': (joelho(9, 6), ['o2', 'f14']), 'mae1': (joelho(9, 6), ['o2', 'f15']), 'defesa0': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), ['f14']), 'defesa1': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), ['f15']), 'defesa': (joelho(7, -2, cy=0, cx=3, bp=((30, 50), (34, 48))), []),
  'tampa': (joelho(9, 2, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1']), 'blusa0': (joelho(9, 1, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1', 'f14']), 'blusa1': (joelho(9, 1, cx=5, bp=((34, 51), (42, 54)), bl=((39, 50), (46, 53))), ['o1', 'f15']),
  'vira': (joelho(8, -6, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['f8']), 'fuzila': (joelho(8, -4, cy=0, cx=3, bp=((34, 50), (42, 54)), bl=((39, 49), (46, 53))), ['f5']), 'alivio': (joelho(10, 5, bp=((34, 52), (42, 55)), bl=((39, 51), (46, 54))), ['o0']),
  'fecha0': (joelho(9, 6, bp=((30, 51), (34, 55))), ['o2']), 'fecha1': (joelho(9, 6, bp=((34, 52), (43, 55))), ['o2']),
}
CO = ((19, 45), (21, 50))
CZ = {   # de lado, com a colher na pata
  'para': (pe(bl=((33, 43), (39, 43))), [], colher(40, 43)),
  'baixa': (pe(1, 1, 5, bl=((33, 45), (38, 47))), ['o2'], colher(39, 47)),
  'cai': (pe(-1, -1, -5, bl=((33, 42), (39, 41))), ['f8'], colher(40, 41)), 'cai2': (pe(-1, 0, -4, bl=((33, 42), (39, 42))), ['f9'], colher(40, 42)),
  'ah0': (pe(0, 1, 1, bp=((17, 42), (21, 33)), frente=True, bl=((33, 43), (39, 43))), ['o1', 'f14'], colher(40, 43)), 'ah1': (pe(0, 1, 1, bp=((17, 42), (21, 32)), frente=True, bl=((33, 43), (39, 43))), ['o1', 'f15'], colher(40, 43)), 'ah': (pe(0, 1, 1, bp=((17, 42), (21, 33)), frente=True, bl=((33, 43), (39, 43))), ['o1'], colher(40, 43)),
  'outra0': (pe(0, 0, -2, bl=((33, 43), (40, 42))), ['f14'], colher(41, 42)), 'outra1': (pe(0, 0, -2, bl=((33, 43), (40, 42))), ['f15'], colher(41, 42)), 'outra': (pe(0, 0, -2, bl=((33, 43), (40, 42))), ['f1'], colher(41, 42)),
}
# Vida: todo quadro parado ganha tres irmaos feitos da mesma pose. R = soltou o ar (a cabeca desce 1), P = piscou, X = chegou na pose passando do ponto (afunda e
# inclina mais, por um instante, antes de assentar). Boca mexendo, riso e pata trabalhando ja tem os proprios quadros
RAPIDO = re.compile(r'(perg[12]|(pao|conta|mae|defesa|blusa|fere|denovo|ah|outra)[01]|ri\d|mexe\d|abre\d|fecha\d)$')
def vida(D):
    o = {}
    for k, d in D.items():
        o[k] = d
        if RAPIDO.match(k): continue
        P, caras, resto = d[0], list(d[1]), d[2:]; c = P['cabeca']; muda = lambda dy, a, dn: dict(P, n=(P['n'][0], P['n'][1] + dn), cabeca=dict(d=(c['d'][0], c['d'][1] + dy), ang=c['ang'] + a))
        o[k + 'R'] = (muda(1, 0, .5), caras) + resto; o[k + 'X'] = (muda(2, 3 if c['ang'] >= 0 else -3, 1), caras) + resto
        if 'o0' not in caras and not {'f0', 'f8', 'f9', 'f5'} & set(caras): o[k + 'P'] = (P, [q for q in caras if q[0] in 'bs' or q == 'f1'] + ['o0']) + resto
    return o

def panela():
    """O Chaz de costas no fogao: o cotovelo de fora vai e volta, a cabeca acompanha. 0 a 3 mexendo, 4 parou, 5 parou e levantou a cabeca, 6 e 7 encolhido mexendo depressa"""
    F = Image.open(os.path.join(SPR, 'chaz_costas.png')).convert('RGBA'); base = F.crop((0, 0, 64, 64)); alto = F.crop((320, 0, 384, 64)); a = np.array(base); corpo = 33   # linha do pescoco
    tint = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,); cor = tuple(int(v) for v in a[44, 32]); K = tuple(int(v) for v in a[a[..., 3] > 0][a[a[..., 3] > 0][:, :3].sum(1).argmin()]); esc = tuple(int(v * .72) for v in cor[:3]) + (255,)
    def q(cx, cy, cot, ombro=0, cab=base):
        im = Image.new('RGBA', (64, 64)); im.paste(base.crop((0, corpo, 64, 64)), (0, corpo)); im.paste(base.crop((22, corpo - 4, 43, corpo)), (22, corpo - 4)); p = im.load()
        if cot is not None:   # o braco direito dobra: some a pata caida e aparece o cotovelo
            for y in range(36, 53):
                for x in range(43, 52): p[x, y] = (0, 0, 0, 0)
            YY, XX = np.mgrid[0:64, 0:64]; seg = lambda P, Q, r: (lambda t: np.hypot(P[0] + t * (Q[0] - P[0]) - XX, P[1] + t * (Q[1] - P[1]) - YY) <= r)(np.clip(((XX - P[0]) * (Q[0] - P[0]) + (YY - P[1]) * (Q[1] - P[1])) / ((Q[0] - P[0]) ** 2 + (Q[1] - P[1]) ** 2), 0, 1))
            m = seg((41, 38 - ombro), cot, 3.1) | seg(cot, (cot[0] - 5, cot[1] - 5), 2.8); an = np.array(im); v = np.pad(m, 1); anel = (v[:-2, 1:-1] | v[2:, 1:-1] | v[1:-1, :-2] | v[1:-1, 2:]) & ~m; dentro = (XX < 42) & (an[..., 3] > 0); an[anel & ~dentro] = K; an[m] = cor; an[m & (YY > cot[1] + .6)] = esc; im = Image.fromarray(an)
            p = im.load()
            for y in range(36, 53):
                if p[42, y][3] == 0 and p[41, y][3] and p[41, y] != K: p[42, y] = K
        im.alpha_composite(cab.crop((0, 0, 64, corpo + 1)), (max(0, cx), max(0, cy))) if cx >= 0 and cy >= 0 else im.alpha_composite(cab.crop((max(0, -cx), max(0, -cy), 64, corpo + 1)), (max(0, cx), max(0, cy))); return im
    return [q(0, 0, (46, 43)), q(1, 0, (49, 41)), q(2, 1, (50, 44)), q(1, 1, (47, 46)), q(0, 1, (46, 46)), q(0, -2, (46, 46), 0, alto), q(1, 4, (50, 41), 2), q(2, 3, (47, 45), 2)]

if __name__ == '__main__':
    os.makedirs(SAI, exist_ok=True); info = {'larg': {}, 'nomes': {}}; prev = []
    for nome, D in (('frankie', FR), ('lm', LM), ('chaz', CZ)):
        D = vida(D); b, qs, vs = Quem(nome), [], []
        for k, d in D.items():
            P = d[0]; t = b.quadro(P, *d[1:]); qs.append(t); vs.append(b.virado(t, P))
        for i in range(0, len(qs), 70):   # 70 quadros por folha: textura de celular vai ate 4096
            for s, l in (('', qs), ('_v', vs)): dq.para_img(np.concatenate(l[i:i + 70], 1)).save(os.path.join(SAI, nome + 'Moc' + 'AB'[i // 70] + s + '.png'), optimize=True)
            info['larg'][nome + 'Moc' + 'AB'[i // 70]] = L
        info['nomes'][nome] = list(D); prev += [(nome + ' ' + k, dq.para_img(q)) for k, q in zip(D, qs)]
    p = panela(); s = Image.new('RGBA', (64 * len(p), 64)); [s.paste(q, (64 * i, 0)) for i, q in enumerate(p)]; s.save(os.path.join(SAI, 'chazPanela.png'), optimize=True); info['larg']['chazPanela'] = 64; prev += [('panela %d' % i, q) for i, q in enumerate(p)]
    json.dump(info, open(os.path.join(SAI, 'quadros.json'), 'w'), ensure_ascii=False)
    if len(sys.argv) > 1:
        from PIL import ImageDraw
        c = 13; o = Image.new('RGB', (c * 132, ((len(prev) + c - 1) // c) * 200), (128, 134, 128)); d = ImageDraw.Draw(o)
        for i, (n, q) in enumerate(prev): x, y = i % c * 132, i // c * 200; z = q.resize((q.width * 2 + q.width // 2, 160), 0); o.paste(z, (x, y + 14), z); d.text((x + 2, y), n, fill='white')
        o.save(sys.argv[1]); print(o.size)
