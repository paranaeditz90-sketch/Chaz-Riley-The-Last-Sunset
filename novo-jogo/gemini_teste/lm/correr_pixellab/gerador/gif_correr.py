import numpy as np
from PIL import Image
D='/mnt/project-files/novo-jogo/gemini_teste/lm/correr_pixellab/'
BG=(205,205,215,255)
def save(npy,name):
    out=np.load(npy)
    Image.fromarray(np.concatenate(out,1)).save(D+f'{name}_8q.png')
    fr=[]
    for f in out:
        bg=Image.new('RGBA',(64,64),BG); bg.alpha_composite(Image.fromarray(f)); fr.append(bg.convert('RGB').resize((384,384),Image.NEAREST))
    fr[0].save(D+f'{name}_6x.gif',save_all=True,append_images=fr[1:],duration=85,loop=0,disposal=2)
    s=Image.open(D+f'{name}_8q.png'); bg=Image.new('RGBA',s.size,BG); bg.alpha_composite(s)
    bg.resize((s.width*6,s.height*6),Image.NEAREST).save(D+f'{name}_folha_6x.png')
save('/tmp/lmr/rosto.npy','lm_pixellab_correr')
save('/tmp/lmr/cabeca.npy','lm_pixellab_correr_cabecafixa')
br=[]
for i in range(1,9):
    b=Image.new('RGBA',(64,64),BG); b.alpha_composite(Image.open(D+f'bruto/lm_pl_{i}.png').convert('RGBA')); br.append(b.convert('RGB').resize((384,384),Image.NEAREST))
br[0].save(D+'lm_pixellab_correr_bruto_6x.gif',save_all=True,append_images=br[1:],duration=85,loop=0)
