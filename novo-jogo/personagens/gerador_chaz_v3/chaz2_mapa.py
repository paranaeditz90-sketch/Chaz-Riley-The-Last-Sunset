from PIL import Image
import numpy as np
F=np.load('chaz2/frames_raw.npy')
REF={'O':(14,10,22),'B':(29,29,198),'S':(27,24,136),'D':(23,23,96),'P':(111,84,196),'Y':(251,241,207),'L':(90,90,225)}
keys=list(REF); R=np.array([REF[k] for k in keys],float)
maps=[]
for f in F:
    r,g,b=f[...,0],f[...,1],f[...,2]
    bg=(g>r+30)&(g>b+10)
    d=((f[...,None,:]-R)**2).sum(-1); lab=d.argmin(-1)
    m=np.array(keys)[lab]; m[bg]='.'
    maps.append(m)
maps=np.array(maps)
np.save('chaz2/mapas.npy',maps)
PAL={'.':(58,62,66),'O':(14,10,22),'B':(40,46,200),'S':(32,34,140),'D':(24,24,96),'P':(140,100,210),'Y':(250,240,208),'L':(100,110,230)}
S=8; h,w=maps.shape[1:]
img=Image.new('RGB',(w*4*S+3*S,h*2*S+S),(30,30,30))
for k,m in enumerate(maps):
    t=Image.new('RGB',(w,h))
    for y in range(h):
        for x in range(w): t.putpixel((x,y),PAL[m[y,x]])
    img.paste(t.resize((w*S,h*S),Image.NEAREST),((k%4)*(w*S+S),(k//4)*(h*S+S)))
img.save('chaz2/mapas_8x.png')
# print frame 0 as text
for row in maps[0]: print(''.join(row))
