# Reduz os renders 4x pra 52x64: maioria por bloco, paleta do Chaz v10, contorno por fora e linhas internas por profundidade.
import sys, json, numpy as np
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
S, W, H = 4, 52, 64
meta = json.load(open(f'{SRC}/meta.json'))
G = meta['grupos']
PAL = np.array([(40,48,218),(26,28,150),(14,10,34),(131,80,232),(242,226,232),(238,232,200)])
AZUL, SOMBRA, CONT, IRIS, BRANCO, CREME = range(6)
PESO = {IRIS: 3.0, BRANCO: 2.2, CONT: 3.0}   # detalhes pequenos do rosto ganham do pelo
LONGE = {G.index('orelha_longe'), G.index('braco_longe'), G.index('perna_longe')}
# "3" tirado do v10 (3x5)
TRES = ["###", "..#", ".##", "..#", "###"]

def quadro(f):
    c = np.array(Image.open(f'{SRC}/cor_{f}.png').convert('RGBA')).astype(int)
    i = np.array(Image.open(f'{SRC}/id_{f}.png').convert('RGBA')).astype(int)
    alfa = c[..., 3] > 127
    pal_i = np.argmin(((c[..., None, :3] - PAL[None, None]) ** 2).sum(-1), -1)
    # id gravado como cinza (k+1)*25 em sRGB; casa pelo mais proximo
    vals = np.array([(k+1)*25 for k in range(len(G))])
    gid = np.where(i[..., 3] > 127, np.argmin(np.abs(i[..., 0][..., None] - vals[None, None]), -1), -1)
    out_g = np.full((H, W), -1); out_c = np.zeros((H, W), int)
    for y in range(H):
        for x in range(W):
            bg = gid[y*S:(y+1)*S, x*S:(x+1)*S].ravel()
            bc = pal_i[y*S:(y+1)*S, x*S:(x+1)*S].ravel()
            ba = alfa[y*S:(y+1)*S, x*S:(x+1)*S].ravel()
            if ba.sum() < 7: continue
            gs, n = np.unique(bg[ba], return_counts=True)
            g = gs[np.argmax(n)]
            cs = bc[ba & (bg == g)]
            sc = {}
            for v in cs: sc[v] = sc.get(v, 0) + PESO.get(v, 1.0)
            out_g[y, x] = g; out_c[y, x] = max(sc, key=sc.get)
    return out_g, out_c

def finaliza(g, c, peito):
    op = g >= 0
    res = c.copy()
    # linhas internas: pixel da parte de tras que encosta em parte da frente vira contorno
    for y in range(H):
        for x in range(W):
            if not op[y, x]: continue
            for dy, dx in ((0,1),(1,0),(0,-1),(-1,0)):
                yy, xx = y+dy, x+dx
                if 0 <= yy < H and 0 <= xx < W and op[yy, xx] and g[yy, xx] > g[y, x] + 0 and g[yy, xx] != g[y, x]:
                    # cabeca x corpo e membros x corpo: linha so se as partes forem de grupos diferentes
                    res[y, x] = CONT; break
    # contorno por fora (1 px), 4-vizinhos
    img = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            if op[y, x]:
                img[y, x, :3] = PAL[res[y, x]]; img[y, x, 3] = 255
            else:
                for dy, dx in ((0,1),(1,0),(0,-1),(-1,0)):
                    yy, xx = y+dy, x+dx
                    if 0 <= yy < H and 0 <= xx < W and op[yy, xx]:
                        img[y, x, :3] = PAL[CONT]; img[y, x, 3] = 255; break
    # "3" no peito
    px, py = peito
    x0, y0 = int(round(px)) - 1, int(round(py)) - 2
    for j, lin in enumerate(TRES):
        for k, ch in enumerate(lin):
            if ch == '#' and img[y0+j, x0+k, 3]:
                img[y0+j, x0+k, :3] = PAL[CREME]
    return img

quadros = []
for f in range(8):
    g, c = quadro(f)
    quadros.append(finaliza(g, c, meta['peito'][f]))
np.save(f'{DST}/quadros.npy', np.array(quadros))
print('ok')
