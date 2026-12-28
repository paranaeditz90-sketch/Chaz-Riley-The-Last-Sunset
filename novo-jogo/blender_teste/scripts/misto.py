# Misto: corpo/bracos/pernas do Blender + cabeca e rabo do Chaz v10, com o sobe-desce e balanco do Blender
import sys, math, numpy as np
from PIL import Image
SRC, D = sys.argv[1], sys.argv[2]
P = '/mnt/project-files/novo-jogo/personagens/chaz_v10_andar_52x64.png'
CW, CH, BOB = 52, 64, 1.0
corpo = np.load(f'{SRC}/quadros.npy')
v10 = np.array(Image.open(P).convert('RGBA'))[:, :CW]      # quadro 0 (contato, cabeca na posicao baixa)
CAB = {(y, x): v10[y, x] for y in range(0, 37) for x in range(CW) if v10[y, x, 3]}
RABO = {(y, x): v10[y, x] for y in range(37, 53) for x in range(0, 17) if v10[y, x, 3]}
DY_CORPO, DX_CORPO, DX_RABO = -2, 0, 1
def bob(p): return BOB*(1 - math.cos(4*math.pi*p))/2
out = []
for f in range(8):
    p = f/8.0
    q = np.zeros((CH, CW, 4), np.uint8)
    b = int(round(bob(p)))
    onda = math.sin(2*math.pi*(p - 0.2))
    for (y, x), v in RABO.items():
        extra = round(1.6*onda) if x <= 6 else (round(0.8*onda) if x <= 10 else 0)
        yy = y - b - extra
        if 0 <= yy < CH: q[yy, x + DX_RABO] = v
    c = np.roll(np.roll(corpo[f], DY_CORPO, 0), DX_CORPO, 1)
    m = c[..., 3] > 0; q[m] = c[m]
    bc = int(round(bob(p - 0.06)))
    for (y, x), v in CAB.items():
        yy = y - bc
        if 0 <= yy < CH: q[yy, x] = v
    out.append(q)
np.save(f'{D}/misto.npy', np.array(out))
print('ok')
