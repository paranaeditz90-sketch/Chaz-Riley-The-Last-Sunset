from PIL import Image
import numpy as np, sys
A=np.load('chaz2/montado.npy')
PAL={'O':(18,14,34),'B':(36,44,196),'H':(78,94,228),'L':(112,128,240),'S':(28,30,148),'D':(22,22,98),
     'Y':(246,236,206),'G':(255,255,255),'I':(128,86,200),'Q':(42,26,72),'T':(238,242,252)}
# recorte comum
ys,xs=np.where((A!='.').any(0))
y0,y1,x0,x1=ys.min()-1,ys.max()+1,xs.min()-1,xs.max()+1
A=A[:,y0:y1+1,x0:x1+1]
h,w=A.shape[1:]
CW,CH=48,max(48,h)
def tile(m):
    im=Image.new('RGBA',(CW,CH),(0,0,0,0))
    ox=(CW-w)//2; oy=CH-h
    for y in range(h):
        for x in range(w):
            c=m[y,x]
            if c!='.': im.putpixel((x+ox,y+oy),PAL.get(c,(255,0,255))+(255,))
    return im
fr=[tile(m) for m in A]
name=sys.argv[1]
out='/mnt/project-files/novo-jogo/personagens/'
s=Image.new('RGBA',(CW*8,CH),(0,0,0,0))
for i,f in enumerate(fr): s.paste(f,(i*CW,0))
s.save(out+name+'_andando_%dx%d.png'%(CW,CH))
S=6; bg=(58,62,66)
prev=Image.new('RGBA',(CW*S*4+S*5,CH*S*2+S*3),bg+(255,))
for i,f in enumerate(fr):
    x=S+(i%4)*(CW*S+S); y=S+(i//4)*(CH*S+S)
    prev.alpha_composite(f.resize((CW*S,CH*S),Image.NEAREST),(x,y))
prev.save(out+name+'_previa_6x.png')
gif=[]
for f in fr*3:
    c=Image.new('RGBA',(CW*S,CH*S),bg+(255,)); c.alpha_composite(f.resize((CW*S,CH*S),Image.NEAREST)); gif.append(c.convert('RGB'))
gif[0].save(out+name+'_andando_6x.gif',save_all=True,append_images=gif[1:],duration=110,loop=0)
print(CW,CH,w,h)
