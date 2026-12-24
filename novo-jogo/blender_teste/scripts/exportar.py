# Gera folha, GIF 6x e comparacao com o Chaz v10 (oficial)
import sys, numpy as np
from PIL import Image
SRC, D = sys.argv[1], sys.argv[2]
ARQ = sys.argv[3] if len(sys.argv) > 3 else 'quadros.npy'
NOME = sys.argv[4] if len(sys.argv) > 4 else 'chaz_blender'
P = '/mnt/project-files/novo-jogo/personagens/'
q = np.load(f'{SRC}/{ARQ}')
if ARQ == 'quadros.npy': q = np.roll(q, 3, axis=2)   # centraliza no quadro como o v10
CW, CH, S, BG = 52, 64, 6, (58, 62, 66)
bl = [Image.fromarray(x) for x in q]
v10s = Image.open(P + 'chaz_v10_andar_52x64.png').convert('RGBA')
v10 = [v10s.crop((i*CW, 0, (i+1)*CW, CH)) for i in range(8)]
sh = Image.new('RGBA', (CW*8, CH), (0, 0, 0, 0))
for i, im in enumerate(bl): sh.paste(im, (i*CW, 0))
sh.save(f'{D}/{NOME}_andar_52x64.png')
def gif(seqs, nome):
    fr = []
    for k in range(8):
        f = Image.new('RGB', (len(seqs)*(CW*S+12)+12, CH*S+12), BG)
        for j, seq in enumerate(seqs):
            big = seq[k].resize((CW*S, CH*S), Image.NEAREST)
            f.paste(big, (12+j*(CW*S+12), 6), big)
        fr.append(f)
    fr[0].save(f'{D}/{nome}', save_all=True, append_images=fr[1:], duration=110, loop=0)
gif([bl], f'{NOME}_andar_6x.gif')
gif([v10, bl], f'comparacao_v10_x_{NOME}_6x.gif')
pv = Image.new('RGB', (CW*S*8+12*9, (CH*S+12)*2+12), BG)
for r, seq in enumerate((v10, bl)):
    for k, im in enumerate(seq):
        big = im.resize((CW*S, CH*S), Image.NEAREST)
        pv.paste(big, (12+k*(CW*S+12), 12+r*(CH*S+12)), big)
pv.save(f'{D}/comparacao_v10_em_cima_{NOME}_embaixo_6x.png')
print('ok')
