set -e
cd /home/user/bl && rm -rf outm && MISTO=1 ./venv/bin/python /mnt/project-files/novo-jogo/blender_teste/scripts/chaz_blender.py /home/user/bl/outm >/dev/null 2>&1; python3 /mnt/project-files/novo-jogo/blender_teste/scripts/pixelar.py outm outm && python3 /mnt/project-files/novo-jogo/blender_teste/scripts/misto.py outm outm && python3 -c "
import numpy as np
from PIL import Image
q=np.load('outm/misto.npy'); v=np.array(Image.open('/mnt/project-files/novo-jogo/personagens/chaz_v10_andar_52x64.png').convert('RGBA'))
S=6; pv=Image.new('RGB',(52*S*8+9*8,(64*S+8)*2+8),(58,62,66))
for r,seq in enumerate([[v[:,k*52:(k+1)*52] for k in range(8)], list(q)]):
  for k in range(8):
    im=Image.fromarray(np.ascontiguousarray(seq[k])).resize((52*S,64*S),Image.NEAREST); pv.paste(im,(8+k*(52*S+8),8+r*(64*S+8)),im)
pv.save('/tmp/m.png')
b=np.load('outm/quadros.npy')[...,3]>0; print('corpo col', np.where(b.any((0,1)))[0][[0,-1]])"
