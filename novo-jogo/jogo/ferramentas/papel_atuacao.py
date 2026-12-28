"""As poses das cenas (susto, patas na boca, a pata tremendo, agachado, sentada) e o abraco, de quem esta no papel de outro.
Quem escolhe Rilley na tela "Quem chega da roca?" ve Rilley no papel do LM, e o LM no papel de Rilley: cada papel precisa das poses que a cena pede.
Mesma receita de ferramentas/desenhar_atuacao.py, sem desenho novo. Saida: assets/papeis/<quem>/<papel>Atuacao.png, <papel>AtuacaoFrente.png, assets/papeis/atuacao.json e abraco_<quem>.png
Uso: python3 ferramentas/papel_atuacao.py [previa.png]"""
import os, sys, json
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import desenhar_atuacao as DA
dq = DA.dq; SAI = os.path.join(AQUI, '..', 'assets', 'papeis'); info = {}; previa = []
def folha(quem, papel):
    b, qs, fs, ps = DA.Ator(quem), [], [], {}
    for pose in DA.QUEM[papel]:
        r = [b.monta(P) for P in DA.POSES[pose](quem)]; ps[pose] = {'i': len(qs), 'rosto': [x[2] for x in r]}; qs += [x[0] for x in r]; fs += [x[1] for x in r]
    d = os.path.join(SAI, quem); os.makedirs(d, exist_ok=True)
    for n, l in ((papel + 'Atuacao', qs), (papel + 'AtuacaoFrente', fs)): dq.para_img(np.concatenate(l, 1)).save(os.path.join(d, n + '.png'), optimize=True)
    info.setdefault(quem, {})[papel] = ps; previa.append(dq.para_img(np.concatenate([np.where(f != 0, f, q) for q, f in zip(qs, fs)], 1)))
for q in ('chaz', 'rilley', 'frankie'): folha(q, 'lm'); folha('lm', q)
src = open(os.path.join(AQUI, 'desenhar_atuacao.py'), encoding='utf-8').read().replace('(30, 0, 1, 0, .15)', '(25, 0, 1, 0, .15)'); a, z = src.index('def abraco():'), src.index('def main():')
for quem, esq, dir_ in (('chaz', 'lm', 'chaz'), ('rilley', 'chaz', 'rilley'), ('frankie', 'chaz', 'frankie')):   # quem arruma a casa na esquerda, quem chega na direita
    g = dict(vars(DA)); exec(compile(src[a:z].replace("'chaz'", "'ESQ'").replace("'lm'", "'%s'" % dir_).replace("'ESQ'", "'%s'" % esq), 'abraco', 'exec'), g); ab, onde = g['abraco']()
    im = dq.para_img(np.concatenate(ab, 1)); im.save(os.path.join(SAI, quem, 'abracoChazLm.png'), optimize=True); info[quem]['abraco'] = onde; previa.append(im)
json.dump(info, open(os.path.join(SAI, 'atuacao.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if len(sys.argv) > 1:
    o = Image.new('RGBA', (max(p.width for p in previa), 66 * len(previa)), (110, 130, 120, 255))
    for i, p in enumerate(previa): o.alpha_composite(p, (0, 66 * i))
    o.resize((o.width * 3, o.height * 3), 0).save(sys.argv[1])
