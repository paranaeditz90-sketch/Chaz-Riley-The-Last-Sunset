#!/usr/bin/env python3
"""O LM de costas com a escopeta nas patas, andando (sistemas/proto3d.js, visto de cima). Uso: python3 ferramentas/desenhar_lm_3d.py [previa.png]
Nada de desenho novo: o tronco, os bracos e a arma sao os de assets/escada6/lmMira.png; as pernas e o rabo, os de assets/cutscene8b/lmBackRun.png.
Sai assets/proto3d/lmCostasArma.png, quadros de 80x82: 0 parado (arma baixa), 1 a 8 andando, 9 mirando, 10 tranco do tiro, 11 bombeando, 12 a 19 andando com a arma apontada."""
import json, os, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(AQUI, '..', 'assets'); abre = lambda *p: Image.open(os.path.join(A, *p)).convert('RGBA')
mira, corre, saida = abre('escada6', 'lmMira.png'), abre('cutscene8b', 'lmBackRun.png'), os.path.join(A, 'proto3d')
M = [mira.crop((i * 80, 0, i * 80 + 80, 82)) for i in range(4)]; R = [corre.crop((i * 56, 0, i * 56 + 56, 72)) for i in range(8)]
QUADRIL, DX, DY = 62, 6, 10; topo = [r.getbbox()[1] for r in R]
def andando(q, t=3):   # t: qual tronco vai em cima (3 arma baixa, 0 mirando)
    im, b = Image.new('RGBA', (80, 82)), topo[q] - topo[0]; l = QUADRIL - DY + b
    im.alpha_composite(R[q].crop((0, l, 56, 72)), (DX, l + DY))                                   # pernas
    if q in (0, 4): im.paste((0, 0, 0, 0), (0, 0, DX + 21, 65))                                   # a ponta da pata solta da corrida: aqui as duas seguram a arma
    im.alpha_composite(R[q].crop((37, 36, 56, l)), (DX + 37, 36 + DY))                            # rabo, atras do braco
    im.alpha_composite(M[t].crop((0, 0, 80, QUADRIL + 1)), (0, max(0, b)), (0, max(0, -b)))
    im.alpha_composite(M[t].crop((46, QUADRIL + 1, 80, QUADRIL + 4)), (46, QUADRIL + 1 + b)); return im   # o fim do braco e da arma passa um pouco do quadril
qs = [M[3]] + [andando(q) for q in range(8)] + [M[0], M[1], M[2]] + [andando(q, 0) for q in range(8)]
s = Image.new('RGBA', (80 * len(qs), 82))
for i, q in enumerate(qs): s.paste(q, (80 * i, 0))
s.save(os.path.join(saida, 'lmCostasArma.png'), optimize=True); f = os.path.join(saida, 'quadros.json'); j = json.load(open(f)); j['lmCostasArma'] = 80; json.dump(j, open(f, 'w'))
if len(sys.argv) > 1: p = Image.new('RGBA', s.size, (120, 135, 110, 255)); p.alpha_composite(s); p.resize((s.width * 2, s.height * 2), 0).save(sys.argv[1])
