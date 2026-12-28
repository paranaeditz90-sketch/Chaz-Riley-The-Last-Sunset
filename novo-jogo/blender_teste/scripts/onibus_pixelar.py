# Reduz as camadas 4x do Blender pro tamanho do jogo (1 px = 1 px do jogo) e poe contorno entre pecas.
import sys, json, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
S = 4
meta = json.load(open(f'{src}/meta.json'))
W, H = meta['W'], meta['H']

def camada(nome):
    cor = np.array(Image.open(f'{src}/{nome}_cor.png').convert('RGBA'))
    idi = np.array(Image.open(f'{src}/{nome}_id.png').convert('RGBA'))
    hh, ww = H*S, W*S
    cor, idi = cor[:hh, :ww], idi[:hh, :ww]
    ids = idi[..., 0].astype(int) + 256*idi[..., 1].astype(int)
    ids[idi[..., 3] < 128] = 0
    cb = cor.reshape(H, S, W, S, 4).transpose(0, 2, 1, 3, 4).reshape(H, W, S*S, 4)
    ib = ids.reshape(H, S, W, S).transpose(0, 2, 1, 3).reshape(H, W, S*S)
    out = np.zeros((H, W, 4), np.uint8); oid = np.zeros((H, W), int)
    for y in range(H):
        for x in range(W):
            v, c = np.unique(ib[y, x], return_counts=True)
            i = v[c.argmax()]
            if i == 0 or c.max() < 6: continue      # bloco quase vazio = transparente
            m = ib[y, x] == i
            px = cb[y, x][m][:, :3]
            cs, cc = np.unique(px, axis=0, return_counts=True)
            out[y, x, :3] = cs[cc.argmax()]; out[y, x, 3] = 255; oid[y, x] = i
    # contorno: onde muda de peca (vizinho de cima/esquerda), escurece o pixel mais "da frente" (o de baixo/direita)
    res = out.copy()
    for y in range(H):
        for x in range(W):
            if not oid[y, x]: continue
            borda = False
            for dy, dx in ((-1, 0), (0, -1), (1, 0), (0, 1)):
                yy, xx = y+dy, x+dx
                if 0 <= yy < H and 0 <= xx < W:
                    if oid[yy, xx] and oid[yy, xx] != oid[y, x] and oid[yy, xx] < oid[y, x] and dy+dx < 0: borda = True
                    if not oid[yy, xx]: borda = True
                else: borda = True
            if borda:
                c = out[y, x, :3].astype(float)
                res[y, x, :3] = (c*0.55 + np.array([42, 36, 32])*0.45).astype(np.uint8)
    return Image.fromarray(res)

for n in ('fundo', 'assentos', 'frente'):
    camada(n).save(f'{dst}/onibus_{n}.png')
json.dump(meta, open(f'{dst}/onibus_meta.json', 'w'), indent=1)
print('ok', W, H)
