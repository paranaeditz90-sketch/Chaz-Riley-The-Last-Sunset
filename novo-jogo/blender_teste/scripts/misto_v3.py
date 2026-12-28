# Misto v3: skin 100% do Chaz v10 (pixels do ChatGPT) posta no movimento do Blender.
# Cabeca/rabo/tronco = pixels do v10; pernas = carimbos do v10 (perna perto do quadro 0, perna longe do quadro 4)
# colocados onde o Blender poe cada pe (pe preso no chao, sobe no passo), com cisalhamento pixel a pixel do quadril ate o pe.
import sys, json, math, numpy as np
from PIL import Image
SRC, D = sys.argv[1], sys.argv[2]
P = '/mnt/project-files/novo-jogo/personagens/chaz_v10_andar_52x64.png'
CW, CH = 52, 64
V = np.array(Image.open(P).convert('RGBA'))
Q = [V[:, k*CW:(k+1)*CW] for k in range(8)]
J = json.load(open(f'{SRC}/meta.json'))['juntas']
CONT = np.array([14, 10, 34, 255], np.uint8)
def bob(p): return (1 - math.cos(4*math.pi*p))/2

def recorte(q, y0, y1, lim):            # lim[y] = primeiro x da peca naquela linha
    pts = {}
    for y in range(y0, y1+1):
        for x in range(lim.get(y, 99), CW):
            if q[y, x, 3]: pts[(y, x)] = q[y, x].copy()
    return pts
# perna perto: quadro 0, a direita da divisa com a perna longe
LIM_PERTO = {50: 23, 51: 23, 52: 24, 53: 25, 54: 25, 55: 26, 56: 27, 57: 27, 58: 27, 59: 27, 60: 27, 61: 28, 62: 99}
# perna longe: quadro 4, a direita da perna perto (que esta atras)
LIM_LONGE = {53: 26, 54: 25, 55: 25, 56: 26, 57: 25, 58: 27, 59: 27, 60: 27, 61: 27, 62: 28}
PERTO = recorte(Q[0], 50, 62, LIM_PERTO)
LONGE = recorte(Q[4], 53, 62, LIM_LONGE)

def info(st):
    ys = [y for y, x in st]; yb = max(ys); yt = min(ys)
    xb = [x for y, x in st if y >= yb-1]; xt = [x for y, x in st if y <= yt+1]
    return yt, yb, (min(xb)+max(xb))/2, (min(xt)+max(xt))/2
def estica(st, n):                       # repete a linha de cima n vezes pra perna ter "sobra" escondida sob o tronco
    yt = min(y for y, x in st); top = {x: v for (y, x), v in st.items() if y == yt}
    out = dict(st)
    for k in range(1, n+1):
        for x, v in top.items(): out[(yt-k, x)] = v
    return out
PERTO = estica(PERTO, 4); LONGE = estica(LONGE, 6)

def poe_perna(q, st, quadril_x, quadril_y, pe_x, sola_y, topo_pe):
    yt, yb, sx_pe, sx_top = info(st)
    dy = sola_y - yb
    for (y, x), v in st.items():
        yy = y + dy
        t = 1.0 if y >= topo_pe else max(0.0, (y - yt) / max(1, topo_pe - yt))
        dx = (quadril_x - sx_top)*(1-t) + (pe_x - sx_pe)*t
        xx = x + int(round(dx))
        if yy < quadril_y or not (0 <= yy < CH and 0 <= xx < CW): continue
        q[yy, xx] = v

TRONCO_Y1 = 48
RABO = {(y, x): Q[0][y, x] for y in range(37, 53) for x in range(0, 17) if Q[0][y, x, 3]}
CAB = {(y, x): Q[0][y, x] for y in range(0, 37) for x in range(CW) if Q[0][y, x, 3]}
# pe do v10 no apoio: sola perto na linha 61, longe na 60; centro x ~ do Blender
out = []
for f in range(8):
    p = f/8.0; j = J[f]
    b = int(round(bob(p))); bc = int(round(bob(p - 0.06)))
    q = np.zeros((CH, CW, 4), np.uint8)
    # rabo (balanca com o Blender)
    onda = math.sin(2*math.pi*(p - 0.2))
    for (y, x), v in RABO.items():
        extra = round(1.6*onda) if x <= 6 else (round(0.8*onda) if x <= 10 else 0)
        yy = y - b - extra
        if 0 <= yy < CH: q[yy, x+1] = v
    # perna longe (atras de tudo)
    pl = j['pe_longe']
    poe_perna(q, LONGE, 22, 0, pl[0] - 1.5, int(round(pl[1] - 1.1)), 56)
    # tronco do v10 (mesmo quadro de fase), sobe com o Blender
    tr = Q[f]
    for y in range(37, TRONCO_Y1+1):
        for x in range(16, CW):
            if tr[y, x, 3]: q[y-b, x] = tr[y, x]
    # contorno embaixo do tronco
    yb = TRONCO_Y1 + 1 - b
    for x in range(17, CW):
        if tr[TRONCO_Y1, x, 3] and not q[yb, x, 3] or (tr[TRONCO_Y1, x, 3] and q[yb, x, 3] and x < 26):
            q[yb, x] = CONT
    # perna perto (na frente, nasce embaixo do tronco)
    pp = j['pe_perto']
    poe_perna(q, PERTO, 28.5, yb, pp[0] + 0.5, int(round(pp[1] - 1.3)), 54)
    # cabeca
    for (y, x), v in CAB.items():
        yy = y - bc
        if 0 <= yy < CH: q[yy, x] = v
    # contorno de fora: vazio encostado em cor (nao contorno) vira contorno
    cor = (q[..., 3] > 0) & ~np.all(q == CONT, -1)
    viz = np.zeros_like(cor)
    viz[1:] |= cor[:-1]; viz[:-1] |= cor[1:]; viz[:, 1:] |= cor[:, :-1]; viz[:, :-1] |= cor[:, 1:]
    q[viz & (q[..., 3] == 0)] = CONT
    out.append(q)
np.save(f'{D}/misto_v3.npy', np.array(out))
print('ok')
