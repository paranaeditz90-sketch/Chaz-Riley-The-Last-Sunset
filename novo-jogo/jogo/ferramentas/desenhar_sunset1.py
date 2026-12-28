#!/usr/bin/env python3
"""Project Sunset, capitulo 1 (LM, 28/12/2026: "Sprite do susto de Chaz e cara de odio deles"). Nada redesenhado: sao os corpos de <id>_atuacao.png
(susto e agachado) com as caras de <id>_rostos.png / _careta.png coladas no lugar e no angulo que dados/atuacao.json manda, como na cena 2D.
chazSusto: 0 e 1 encolhe de olho fechado, 2 e 3 panico tremendo, 4 e 5 agachado em panico, 6 e 7 agachado com odio.
lmSusto: 0 e 1 agachado em panico, 2 e 3 agachado com odio (o agachado do LM e montado aqui, com a receita do agachado do Chaz e as pecas do LM). Uso: python3 ferramentas/desenhar_sunset1.py [contato.png]"""
import json, os, sys
import numpy as np
from PIL import Image
import desenhar_atuacao as da
from desenhar_atuacao import dq, SPR, inclina, cola
SAI = os.path.join(SPR, '..', 'sunset'); ATU = json.load(open(da.DADOS, encoding='utf-8'))['personagens']
FECHA, PANICO, ODIO = 'careta', 10, 4
MONTA = {}
def agachado_lm(k, cara):
    if not MONTA: a = da.Ator('lm'); MONTA['l'] = [a.monta(P) for P in da.agachado('lm')]
    t, fr, (dx, dy, ang) = MONTA['l'][k]; t = t.copy(); f = Image.open(os.path.join(SPR, 'lm_rostos.png')).convert('RGBA').crop((cara * 52, 0, cara * 52 + 52, 64)); pe = PESC['lm']
    m, piv = inclina(dq.para_u32(f), pe, ang); cola(t, m, dx, dy - (piv[1] - pe[1])); cola(t, fr, 0, 0); return dq.para_img(t)
def quadro(nome, pose, k, cara):
    if nome == 'lm' and pose == 'agachado': return agachado_lm(k, cara)
    ab = lambda s: Image.open(os.path.join(SPR, nome + s + '.png')).convert('RGBA'); p = ATU[nome][pose]; i = p['i'] + k; dx, dy, ang = p['rosto'][k]
    corte = lambda im, n: im.crop((n * 52, 0, n * 52 + 52, 64)); t = dq.para_u32(corte(ab('_atuacao'), i)).copy(); fr = dq.para_u32(corte(ab('_atuacao_frente'), i))
    f = corte(ab('_careta'), 2) if cara == FECHA else corte(ab('_rostos'), cara); pe = PESC[nome]
    m, piv = inclina(dq.para_u32(f), pe, ang); cola(t, m, dx, dy - (piv[1] - pe[1])); cola(t, fr, 0, 0); return dq.para_img(t)
PESC = {}
if __name__ == '__main__':
    for n in ('chaz', 'lm'): PESC[n] = da.Ator(n).pc.P['pescoco']
    F = {'chazSusto': ('chaz', [('susto', 0, FECHA), ('susto', 1, FECHA), ('susto', 2, PANICO), ('susto', 3, PANICO + 1), ('agachado', 0, PANICO), ('agachado', 2, PANICO + 1), ('agachado', 0, ODIO), ('agachado', 2, ODIO)]),
         'lmSusto': ('lm', [('agachado', 0, PANICO), ('agachado', 2, PANICO + 1), ('agachado', 0, ODIO), ('agachado', 2, ODIO)])}
    os.makedirs(SAI, exist_ok=True); tiras = []
    for nome, (q, l) in F.items():
        o = Image.new('RGBA', (52 * len(l), 64)); [o.paste(quadro(q, *x), (i * 52, 0)) for i, x in enumerate(l)]; o.save(os.path.join(SAI, nome + '.png'), optimize=True); tiras.append(o); print('ok', nome, o.size)
    if len(sys.argv) > 1:
        c = Image.new('RGBA', (52 * 8, 128), (120, 130, 140, 255)); [c.alpha_composite(t, (0, i * 64)) for i, t in enumerate(tiras)]; c.resize((c.width * 4, c.height * 4), 0).save(sys.argv[1])
