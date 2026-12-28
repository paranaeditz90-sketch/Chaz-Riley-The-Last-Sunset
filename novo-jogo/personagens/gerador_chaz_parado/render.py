import pickle
from PIL import Image
ims=pickle.load(open('parado/ims.pkl','rb'))
D='/mnt/project-files/novo-jogo/personagens/'
CW,CH=ims[0].size; BG=(58,62,66); N=len(ims)
sh=Image.new('RGBA',(CW*N,CH),(0,0,0,0))
for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
sh.save(f'{D}chaz_parado_{CW}x{CH}.png')
S=6
pv=Image.new('RGB',(CW*S*8+8*9,(CH*S+8)*2+8),BG)
for k,im in enumerate(ims):
    big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%8)*(CW*S+8),8+(k//8)*(CH*S+8)),big)
pv.save(f'{D}chaz_parado_previa_6x.png')
fr=[]
for im in ims:
    f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
    for x in range(CW*S):
        for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
    fr.append(f)
fr[0].save(f'{D}chaz_parado_6x.gif',save_all=True,append_images=fr[1:],duration=150,loop=0)
print('ok',N)
