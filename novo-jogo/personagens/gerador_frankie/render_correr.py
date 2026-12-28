# GIF e comparação andar x correr da Frankie (saída em personagens/frankie_correr/)
import sys
from PIL import Image
from base import img, W, H, P
import correr, andar
D=P+'personagens/frankie_correr/'
R=correr.quadros(); A=andar.quadros()
sh=Image.new('RGBA',(W*8,H),(0,0,0,0))
for i,m in enumerate(R): sh.paste(img(m),(i*W,0))
sh.save(D+'frankie_correr_52x64.png')
BG=(58,62,66); S=6
def fr(m):
    f=Image.new('RGB',(W*S,H*S),BG); b=img(m).resize((W*S,H*S),Image.NEAREST); f.paste(b,(0,0),b); return f
F=[fr(m) for m in R]
F[0].save(D+'frankie_correr_6x.gif',save_all=True,append_images=F[1:],duration=80,loop=0)
pv=Image.new('RGB',(W*S*4+40,(H*S+8)*2+8),BG)
for k,f in enumerate(F): pv.paste(f,(8+(k%4)*(W*S+8),8+(k//4)*(H*S+8)))
pv.save(D+'frankie_correr_previa_6x.png')
# andar x correr lado a lado, cada um no seu ritmo (andar 110 ms, correr 80 ms) -> GIF de 880 ms em passos de 10 ms ~ usa 40 ms
S2=5; G=[]
for t in range(0,880,40):
    a=A[(t//110)%8]; r=R[(t//80)%8]
    f=Image.new('RGB',(W*S2*2+30,H*S2+10),BG)
    for i,m in enumerate((a,r)):
        b=img(m).resize((W*S2,H*S2),Image.NEAREST); f.paste(b,(10+i*(W*S2+10),5),b)
    G.append(f)
G[0].save(D+'frankie_andar_x_correr_5x.gif',save_all=True,append_images=G[1:],duration=40,loop=0)
print('ok')
