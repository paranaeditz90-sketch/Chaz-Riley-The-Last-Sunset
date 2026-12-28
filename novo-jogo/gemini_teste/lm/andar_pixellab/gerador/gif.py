import numpy as np
from PIL import Image
D='/mnt/project-files/novo-jogo/gemini_teste/lm/andar_pixellab/'
out=np.load('/tmp/lm/out.npy')
BG=(205,205,215,255)
frames=[]
for f in out:
    bg=Image.new('RGBA',(64,64),BG); bg.alpha_composite(Image.fromarray(f))
    frames.append(bg.convert('RGB').resize((384,384),Image.NEAREST))
frames[0].save(D+'lm_pixellab_andar_6x.gif',save_all=True,append_images=frames[1:],duration=110,loop=0,disposal=2)
# folha 6x
s=Image.open(D+'lm_pixellab_andar_8q.png'); bg=Image.new('RGBA',s.size,BG); bg.alpha_composite(s)
bg.resize((s.width*6,s.height*6),Image.NEAREST).save(D+'lm_pixellab_andar_folha_6x.png')
# bruto gif for comparison
br=[]
for i in range(8):
    b=Image.new('RGBA',(64,64),BG); b.alpha_composite(Image.open(D+f'bruto/lm_pl_{i}.png').convert('RGBA')); br.append(b.convert('RGB').resize((384,384),Image.NEAREST))
br[0].save(D+'lm_pixellab_bruto_6x.gif',save_all=True,append_images=br[1:],duration=110,loop=0)
