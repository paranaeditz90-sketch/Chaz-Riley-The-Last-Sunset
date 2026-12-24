import numpy as np
from PIL import Image
a=np.asarray(Image.open('/tmp/lm/base_k.png')).copy()
body=np.array([56,39,47,255],np.uint8)
for (y,x) in [(16,36),(17,36),(20,35),(21,38)]: a[y,x]=body
mark=np.array([175,143,154,255],np.uint8)
for (y,x) in [(16,36),(17,36),(18,36),(19,34),(20,35),(19,38),(20,38)]: a[y,x]=mark
out='/mnt/project-files/novo-jogo/gemini_teste/lm/andar_pixellab/'
import os; os.makedirs(out,exist_ok=True)
Image.fromarray(a).save(out+'lm_base_64x64.png')
bg=np.zeros_like(a); bg[:]=(120,200,120,255)
Image.alpha_composite(Image.fromarray(bg),Image.fromarray(a)).resize((640,640),Image.NEAREST).save('/tmp/lm/base_final10.png')
