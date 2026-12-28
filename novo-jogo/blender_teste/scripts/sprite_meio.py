# Reduz um quadro de 52x64 pra metade (26x32) pros planos abertos: voto de cor por bloco 2x2 + contorno escuro na silhueta.
import numpy as np
from PIL import Image
CONT = (34, 26, 30)
def meio(im, contorno=CONT):
    a = np.array(im.convert('RGBA')); H, W = a.shape[0]//2, a.shape[1]//2
    b = a[:H*2, :W*2].reshape(H, 2, W, 2, 4).transpose(0, 2, 1, 3, 4).reshape(H, W, 4, 4)
    out = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            px = b[y, x][b[y, x, :, 3] > 127]
            if len(px) < 2: continue
            lum = px[:, :3].astype(int).sum(1)
            claros = px[lum > 120]                       # prefere a cor do corpo ao traco, pra nao virar mancha preta
            src = claros if len(claros) >= 2 else px
            cs, cc = np.unique(src[:, :3], axis=0, return_counts=True)
            out[y, x, :3] = cs[cc.argmax()]; out[y, x, 3] = 255
    al = out[..., 3] > 0; pad = np.pad(al, 1)
    borda = al & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    out[borda, :3] = contorno
    return Image.fromarray(out)
def silhueta(im, cor):
    a = np.array(im.convert('RGBA')); c = tuple(int(cor.lstrip('#')[i:i+2], 16) for i in (0, 2, 4))
    a[a[..., 3] > 0, :3] = c; return Image.fromarray(a)
def pessoa(cor, olha=1, esc=(23, 17, 14), sentado=False):
    """Silhueta de gente igual a do jogo (desenharSilhueta em cenarios.js), em pe, pes na ultima linha."""
    from PIL import ImageDraw
    W, H = 32, 56; im = Image.new('RGBA', (W, H)); g = ImageDraw.Draw(im)
    def px(x, y, w, h, c): g.rectangle([x, y, x+w-1, y+h-1], fill=c)
    sx, yb, lado = 16, H, (1 if olha > 0 else -1)
    if sentado:
        yb -= 9; px(sx+(-3 if lado > 0 else -10), yb-15, 13, 6, esc); px(sx+(-2 if lado > 0 else -9), yb-14, 11, 4, cor)
    else:
        px(sx-5, yb-15, 5, 15, esc); px(sx-4, yb-15, 3, 14, cor); px(sx+1, yb-15, 5, 15, esc); px(sx+2, yb-15, 3, 14, cor)
        px(sx-5+lado, yb-2, 6, 2, esc); px(sx+1+lado, yb-2, 6, 2, esc)
    tr = [10, 13, 15, 16, 16, 16, 16, 16, 16, 15, 15, 15, 15, 15, 15, 14, 14, 14, 14, 14, 14, 14, 13]
    y0 = yb-15-len(tr)
    for i, w in enumerate(tr): px(sx-w//2-1, y0+i, w+2, 1, esc)
    px(sx-8, yb-16, 16, 2, esc)
    for i, w in enumerate(tr): px(sx-w//2, y0+i, w, 1, cor)
    px(sx-lado*6-2, yb-34, 4, 17, esc); px(sx-lado*6-1, yb-33, 2, 15, cor)
    cab = [6, 10, 12, 12, 12, 12, 12, 12, 12, 10, 8]; yc = y0-len(cab)-1; xc = sx+lado
    for i, w in enumerate(cab): px(xc-w//2-1, yc+i, w+2, 1, esc)
    px(xc-4, yc-1, 8, 1, esc); px(xc-3, yc+len(cab), 6, 1, esc)
    for i, w in enumerate(cab): px(xc-w//2, yc+i, w, 1, cor)
    px(xc-5, yc, 10, 3, (42, 31, 26)); px(xc+lado*3-(1 if lado < 0 else 0), yc+5, 2, 2, esc); px(xc+lado*6-(1 if lado < 0 else 0), yc+6, 1, 2, cor)
    return im
