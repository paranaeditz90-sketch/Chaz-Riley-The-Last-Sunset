set -e
cd /home/user/bl && rm -rf out && ./venv/bin/python /mnt/project-files/novo-jogo/blender_teste/scripts/chaz_blender.py /home/user/bl/out > /dev/null 2>&1 && python3 /mnt/project-files/novo-jogo/blender_teste/scripts/pixelar.py out out && python3 -c "
import numpy as np
from PIL import Image
q=np.load('out/quadros.npy'); S=6
pv=Image.new('RGB',(52*S*8+9*8,64*S+16),(58,62,66))
for k in range(8):
    im=Image.fromarray(q[k]).resize((52*S,64*S),Image.NEAREST); pv.paste(im,(8+k*(52*S+8),8),im)
pv.save('/tmp/px.png')
a=q[...,3]>0; print('col min/max', np.where(a.any((0,1)))[0][[0,-1]], 'row', np.where(a.any((0,2)))[0][[0,-1]])"
