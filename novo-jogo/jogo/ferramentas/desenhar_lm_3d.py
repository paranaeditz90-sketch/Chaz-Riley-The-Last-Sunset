#!/usr/bin/env python3
"""O LM de costas com a escopeta nas patas, andando (sistemas/proto3d.js, visto de cima). Uso: python3 ferramentas/desenhar_lm_3d.py [previa.png]
Nada de desenho novo: o tronco, os bracos e a arma sao os de assets/escada6/lmMira.png; as pernas, as de assets/cutscene8b/lmBackRun.png; o rabo, ponto
por ponto e no mesmo lugar, o de assets/cena9/lmCostas.png: sai pela DIREITA e passa POR CIMA do braco e da arma, porque de costas o rabo e o que esta
mais perto da camera (LM, 24/12/2026). Andando, balanca.
Sai assets/proto3d/lmCostasArma.png, quadros de 80x82: 0 parado (arma baixa), 1 a 8 andando, 9 mirando, 10 tranco do tiro, 11 bombeando, 12 a 19 andando com a arma apontada."""
import json, os, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(AQUI, '..', 'assets'); abre = lambda *p: Image.open(os.path.join(A, *p)).convert('RGBA')
mira, corre, saida = abre('escada6', 'lmMira.png'), abre('cutscene8b', 'lmBackRun.png'), os.path.join(A, 'proto3d')
M = [mira.crop((i * 80, 0, i * 80 + 80, 82)) for i in range(4)]; R = [corre.crop((i * 56, 0, i * 56 + 56, 72)) for i in range(8)]
# o rabo: em que coluna ele comeca em cada linha do quadro 0 de lmCostas.png (o resto da linha e corpo)
RABO = {52: 51, 53: 50, 54: 49, 55: 48, 56: 47, 57: 46, 58: 43, 59: 43, 60: 43, 61: 43, 62: 43, 63: 43}; costas = abre('cena9', 'lmCostas.png'); rabo = Image.new('RGBA', (16, 14))
for y, x0 in RABO.items(): rabo.alpha_composite(costas.crop((x0, y, 57, y + 1)), (x0 - 43, y - 51))
# o contorno fecha em volta dele todo (no desenho de la, do lado do corpo quem fecha e o corpo): assim ele se le em cima do braco, que e da mesma cor
cheio = {(x, y) for x in range(16) for y in range(14) if rabo.getpixel((x, y))[3]}
for x, y in cheio:
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        if (x + a, y + b) not in cheio and x + a > 2 and 0 <= x + a < 16 and 0 <= y + b < 14: rabo.putpixel((x + a, y + b), (14, 8, 20, 255))
def com_rabo(im, sobe=0, b=0):
    """poe o rabo na frente de tudo. sobe: quantos pontos a ponta dele levanta (a raiz nao sai do lugar); b: quanto o corpo desceu"""
    o = im.copy()
    for x in range(16): o.alpha_composite(rabo.crop((x, 0, x + 1, 14)), (46 + x, 49 + b - round(sobe * x / 13)))   # 3 pra fora e 2 pra cima do lugar de la: a ponta passa do cano
    return o
for m in M:   # uma sobra de pelo do lado de fora do contorno do cotovelo esquerdo
    for x, y in ((23, 54), (23, 55), (24, 55), (23, 56), (24, 56), (25, 56)): m.putpixel((x, y), (0, 0, 0, 0))
QUADRIL, DX, DY = 62, 6, 10; topo = [r.getbbox()[1] for r in R]
def andando(q, t=3):   # t: qual tronco vai em cima (3 arma baixa, 0 mirando)
    im, b = Image.new('RGBA', (80, 82)), topo[q] - topo[0]; l = QUADRIL - DY + b
    im.alpha_composite(R[q].crop((0, l, 56, 72)), (DX, l + DY))                                   # pernas
    if q in (0, 4): im.paste((0, 0, 0, 0), (0, 0, DX + 21, 65))                                   # a ponta da pata solta da corrida: aqui as duas seguram a arma
    im.alpha_composite(M[t].crop((0, 0, 80, QUADRIL + 1)), (0, max(0, b)), (0, max(0, -b)))
    im.alpha_composite(M[t].crop((46, QUADRIL + 1, 80, QUADRIL + 4)), (46, QUADRIL + 1 + b)); return com_rabo(im, (0, 1, 2, 1, 0, -1, -2, -1)[q], b)   # o fim do braco e da arma passa um pouco do quadril
qs = [com_rabo(M[3])] + [andando(q) for q in range(8)] + [com_rabo(M[0]), com_rabo(M[1], 1), com_rabo(M[2])] + [andando(q, 0) for q in range(8)]
s = Image.new('RGBA', (80 * len(qs), 82))
for i, q in enumerate(qs): s.paste(q, (80 * i, 0))
s.save(os.path.join(saida, 'lmCostasArma.png'), optimize=True); f = os.path.join(saida, 'quadros.json'); j = json.load(open(f)); j['lmCostasArma'] = 80; json.dump(j, open(f, 'w'))
if len(sys.argv) > 1: p = Image.new('RGBA', s.size, (120, 135, 110, 255)); p.alpha_composite(s); p.resize((s.width * 2, s.height * 2), 0).save(sys.argv[1])
