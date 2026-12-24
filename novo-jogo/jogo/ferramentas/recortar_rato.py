import sys
from PIL import Image
import numpy as np
from collections import deque
J = '/home/user/Chaz-Riley-The-Last-Sunset/novo-jogo/jogo/assets/sprites/'
a = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
fig = ~((r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 90))
H, W = fig.shape; rot = np.zeros((H, W), int); areas = []
for y0, x0 in zip(*np.nonzero(fig)):
    if rot[y0, x0]: continue
    n = len(areas) + 1; q = deque([(y0, x0)]); rot[y0, x0] = n; area = 0
    while q:
        y, x = q.popleft(); area += 1
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                j, i = y + dy, x + dx
                if 0 <= j < H and 0 <= i < W and fig[j, i] and not rot[j, i]: rot[j, i] = n; q.append((j, i))
    areas.append(area)
grandes = sorted(range(len(areas)), key=lambda k: -areas[k])[:3]
figs = []
for k in grandes:
    ys, xs = np.nonzero(rot == k + 1); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    m = (rot[box[1]:box[3], box[0]:box[2]] == k + 1)
    rgba = np.dstack([a[box[1]:box[3], box[0]:box[2]], m * 255]).astype(np.uint8)
    e = m.copy()
    for _ in range(3):
        n_ = e.copy(); n_[1:] &= e[:-1]; n_[:-1] &= e[1:]; n_[:, 1:] &= e[:, :-1]; n_[:, :-1] &= e[:, 1:]; e = n_
    c = rgba[..., :3].astype(int); tinta = np.minimum(c[..., 0] - c[..., 1], c[..., 2] - c[..., 1]); t = tinta > 25
    c[..., 0] = np.where(t, c[..., 0] - tinta, c[..., 0]); c[..., 2] = np.where(t, c[..., 2] - tinta, c[..., 2])
    rgba[..., :3] = np.clip(c, 0, 255); rgba[..., 3] = e * 255
    figs.append((box, Image.fromarray(rgba, 'RGBA')))
figs.sort(key=lambda f: f[0][0])
for n, (box, im) in zip(('quatro', 'pe', 'cabeca'), figs): print(n, 'no original', im.size)
s = 177 / figs[1][1].height
def pixel(im):
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    p = np.array(im).astype(float); al = p[..., 3:] / 255
    pm = Image.fromarray(np.dstack([p[..., :3] * al, p[..., 3]]).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)
    q = np.array(pm).astype(float); m = q[..., 3] >= 128
    rgb = np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0, 255).astype(np.uint8)
    px = rgb[m].astype(int); verde = (px[:, 1] - px[:, 0] > 6) & (px[:, 1] - px[:, 2] > 10)
    pal = np.zeros_like(rgb[m])
    for sel, n_ in ((verde, 4), (~verde, 24)):
        if sel.sum(): pal[sel] = np.array(Image.fromarray(rgb[m][sel].reshape(-1, 1, 3), 'RGB').quantize(n_, Image.MEDIANCUT).convert('RGB')).reshape(-1, 3)
    if len(px): pal[verde] = np.clip(pal[verde].astype(int) + [-6, 16, -10], 0, 255)
    print('  pixels verdes', int(verde.sum()), 'de', len(px))
    out = np.zeros((h + 2, w + 2, 4), np.uint8); cor = np.zeros((h, w, 3), np.uint8); cor[m] = pal
    out[1:-1, 1:-1, :3] = cor; out[1:-1, 1:-1, 3] = m * 255
    cheio = out[..., 3] > 0
    viz = np.zeros_like(cheio); viz[1:] |= cheio[:-1]; viz[:-1] |= cheio[1:]; viz[:, 1:] |= cheio[:, :-1]; viz[:, :-1] |= cheio[:, 1:]
    out[viz & ~cheio] = (20, 13, 20, 255)
    return Image.fromarray(out, 'RGBA')
ratos = [pixel(f[1]) for f in figs]
for n, im in zip(('quatro', 'pe', 'cabeca'), ratos): im.save(n + '.png'); print(n, 'no jogo', im.size)
def q52(f, i): return Image.open(J + f).convert('RGBA').crop((i * 52, 0, (i + 1) * 52, 64))
lm = q52('lm_andar.png', 0); z = Image.new('RGBA', (52, 64))
for c in (q52('zumbi_bracos.png', 1), q52('zumbi_corpo.png', 0), q52('zumbi_cabecas.png', 0), q52('zumbi_bracos.png', 0)): z.alpha_composite(c)
# a tela do celular com a camera um degrau aberta: cerca de 595 x 267
T = Image.new('RGBA', (595, 267), (34, 36, 52, 255)); chao = 232
for x in range(0, 595):
    for y in range(chao, 267): T.putpixel((x, y), (56, 50, 56, 255))
def poe(im, x): T.alpha_composite(im, (x, chao - im.getbbox()[3]))
poe(lm, 30); poe(z, 82); poe(ratos[0], 150); poe(ratos[1], 390)
T.resize((595 * 2, 267 * 2), Image.NEAREST).convert('RGB').save('no_jogo.png')
