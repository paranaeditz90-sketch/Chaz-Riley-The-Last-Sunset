from ld import load
import numpy as np
R=load('/mnt/project-files/novo-jogo/jogo/assets/sprites/chaz_correr.png')
W=load('/mnt/project-files/novo-jogo/jogo/assets/sprites/chaz_andar.png')
# offset da cara: casar janela dos olhos do andar q0 (y22..31, x22..48)
ref=W[0][22:32,22:48]
def off(m):
    best=None
    for dy in range(-4,4):
        for dx in range(-3,4):
            w=m[22+dy:32+dy,22+dx:48+dx]; s=(w==ref).sum()
            if best is None or s>best[0]: best=(s,dx,dy)
    return best
for k in range(8): print(k,off(R[k]))
