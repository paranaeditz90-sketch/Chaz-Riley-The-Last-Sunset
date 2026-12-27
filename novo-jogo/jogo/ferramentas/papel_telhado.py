"""O telhado (Cena 8B) quando quem joga e o Chaz: o LM fica no lugar dele, pendurado. O corpo de cada quadro e o aprovado, so com as cores do LM;
a cabeca do Chaz sai e entra a do LM, com a cara que o momento pede. Saida: assets/papeis/lm/{chSit,chPend,chCai,chRun,briga,pLongo,pDentro}.png
Uso: python3 ferramentas/papel_telhado.py [previa.png]"""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); AS = os.path.join(AQUI, '..', 'assets'); SPR = os.path.join(AS, 'sprites'); C8 = os.path.join(AS, 'cutscene8b'); SAI = os.path.join(AS, 'papeis', 'lm'); sys.path.insert(0, AQUI)
import desenhar_quedas as dq
ab = lambda p, n: np.array(Image.open(os.path.join(p, n + '.png')).convert('RGBA'))
CZ = [(40, 48, 218), (26, 28, 150), (14, 10, 34)]; LM = [(56, 39, 47), (37, 26, 32), (16, 10, 21)]; MARCA = (202, 163, 175)
cz = ab(SPR, 'chaz_parado')[:, :52]; lm = ab(SPR, 'lm_parado')[:, :52]; R = ab(SPR, 'lm_rostos'); K = ab(SPR, 'lm_careta')
ONDE3 = 42
def pinta(a):   # cada azul vai pro marrom do mesmo tom; o que nao e dele (o frentista, o galao) nem encosta
    o = a.copy(); p = a[..., :3].astype(int); v = a[..., 3] > 0; azul = v & (p[..., 2] > p[..., 0] + 60) & (p[..., 2] > p[..., 1] + 60)
    claro = azul & (p[..., 2] > 184); esc = azul & ~claro & (p[..., 2] > 70); o[claro, :3] = LM[0]; o[esc, :3] = LM[1]; o[v & (abs(p - CZ[2]).sum(-1) < 30), :3] = LM[2]; o[v & (p.min(-1) > 180) & (abs(np.arange(a.shape[0])[:, None] - ONDE3) < 9), :3] = MARCA; return o
def cabeca(cara):   # cara: lista de (folha, coluna)
    t = lm.copy(); t[38:] = 0
    for f, c in cara: m = f[:, c * 52:c * 52 + 52]; w = m[..., 3] > 0; t[w] = m[w]
    t[39:] = 0; return t
MOLDE = cz.copy(); MOLDE[37:] = 0
def acha(q, vira=False):   # onde a cabeca do Chaz caiu neste quadro
    M = MOLDE[:, ::-1] if vira else MOLDE; w = M[..., 3] > 0; h, L = q.shape[:2]; best = (-1, 0, 0); g = np.pad(q.astype(int), ((40, 40), (40, 40), (0, 0)))
    for dy in range(-12, 40):
        for dx in range(-14, L - 30):
            s = g[40 + dy:104 + dy, 40 + dx:92 + dx]
            if s.shape[:2] != (64, 52): continue
            n = int(((abs(s[..., :3] - M[..., :3]).sum(-1) < 12) & w & (s[..., 3] > 0)).sum())
            if n > best[0]: best = (n, dx, dy)
    return best, w
def troca(q, cara, vira=False, ang=0, d=(0, 0), braco=()):
    (n, dx, dy), w = acha(q, vira); o = pinta(q); h, L = q.shape[:2]; fora = np.zeros((h, L), bool)
    for y, x in zip(*np.where(w)):
        if 0 <= y + dy < h and 0 <= x + dx < L: fora[y + dy, x + dx] = True
    for _ in range(4): f = np.pad(fora, 1); fora = fora | f[:-2, 1:-1] | f[2:, 1:-1] | f[1:-1, :-2] | f[1:-1, 2:]   # a cabeca torta passa um pouco do molde
    fora[dy + 36:] = False; p = q[..., :3].astype(int); dele = (p[..., 2] > p[..., 0] + 60) | (p.sum(-1) < 80); sobra = fora & dele & (np.arange(L)[None] > (56 if vira else -1))
    for x0, x1, y0, y1 in braco: sobra[:y0, x0:x1] = False
    o[sobra] = 0
    for x0, x1, y0, y1 in braco: o[y0:y1, x0:x1] = o[y0 - 1, x0:x1]   # o braco que passava por tras da cabeca continua ate embaixo dela
    c = cabeca(cara); c = c[:, ::-1] if vira else c; ox, oy = dx + (2 if vira else -2) + d[0], dy - 1 + d[1]
    for y, x in zip(*np.where(c[..., 3] > 0)):
        if 0 <= y + oy < h and 0 <= x + ox < L: o[y + oy, x + ox] = c[y, x]
    cheio = o[..., 3] > 0; visto = np.zeros((h, L), bool)   # pixel solto que sobrou da orelha dele
    for y, x in zip(*np.where(cheio)):
        if visto[y, x]: continue
        visto[y, x] = True; fila = [(y, x)]
        for a, b in fila:
            for c_ in range(max(0, a - 1), min(h, a + 2)):
                for e in range(max(0, b - 1), min(L, b + 2)):
                    if cheio[c_, e] and not visto[c_, e]: visto[c_, e] = True; fila.append((c_, e))
        if len(fila) < 40:
            for a, b in fila: o[a, b] = 0
    return o, (n, dx, dy)
def acerta(o, pes=False):   # o 3 do peito e o dele (torto), nao o do Chaz; e o pe tem dedos
    marca = lambda a, y0: np.where((a[..., 3] > 0) & (a[..., 0] > 150) & (a[..., 1] > 110) & (a[..., 2] < 200) & (np.arange(a.shape[0])[:, None] >= y0)); ys, xs = marca(o, ONDE3 - 6)
    if not len(ys): return o
    a, b = ys.min(), xs.min(); o[ys, xs] = o[a, b - 2]; ly, lx = marca(lm, 37); k = ly < 45; ly, lx = ly[k], lx[k]; y, x = ly - ly.min() + a, lx - lx.min() + b; o[y, x] = lm[ly, lx]
    if pes:   # o pe da frente: os cantos arredondados e os dois riscos dos dedos
        f = np.where(o[..., 3].any(1))[0].max(); pe = np.where((abs(o[f - 3, :, :3].astype(int) - LM[0]).sum(-1) < 12) & (o[f - 3, :, 3] > 0))[0]
        for c in (pe[0] + 3, pe[0] + 6): o[f - 3:f, c, :3] = LM[2]
        for c in (pe[0] - 1, pe[-1] + 1): o[f, c] = 0; o[f - 1, c, :3] = LM[2]
    return o
def faz(nome, larg, caras, tres=42, **k):
    global ONDE3; ONDE3 = tres
    a = ab(C8, nome); fs = []
    for i in range(a.shape[1] // larg): f, r = troca(a[:, i * larg:i * larg + larg], caras[min(i, len(caras) - 1)], **k); fs.append(acerta(f, nome == 'chPend') if tres > 0 else f); print(nome, i, r)
    s = np.concatenate(fs, 1); Image.fromarray(s).save(os.path.join(SAI, nome + '.png'), optimize=True); return s
if __name__ == '__main__':
    import json; ro = json.load(open(os.path.join(AQUI, '..', 'dados', 'rostos.json'))); em = lambda e: (R, ro['emocoes'].index(e) * 2); boca = lambda b: (R, len(ro['emocoes']) * 2 + b); print(ro['emocoes'], ro['bocas'])
    fs = [faz('chPend', 56, [[em('assustado'), boca(1)]] * 4 + [[(K, 1), (K, 5)]] * 2, tres=55, braco=[(0, 17, 28, 36), (37, 49, 28, 36)]), faz('chSit', 80, [[], []]), faz('briga', 120, [[(K, 0), (K, 5)]], tres=-99, vira=True), faz('chCai', 80, [[em('assustado'), boca(1)]], tres=34)]
    for n in ('pLongo', 'pDentro'): s = pinta(ab(C8, n)); Image.fromarray(s).save(os.path.join(SAI, n + '.png'), optimize=True); fs.append(s)
    Image.open(os.path.join(C8, 'lmRun.png')).save(os.path.join(SAI, 'chRun.png'), optimize=True)
    if len(sys.argv) > 1:
        o = Image.new('RGBA', (max(f.shape[1] for f in fs), sum(f.shape[0] + 2 for f in fs)), (110, 130, 120, 255)); y = 0
        for f in fs: o.alpha_composite(Image.fromarray(f), (0, y)); y += f.shape[0] + 2
        o.resize((o.width * 3, o.height * 3), 0).save(sys.argv[1])
