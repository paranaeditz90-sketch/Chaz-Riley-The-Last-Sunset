from PIL import Image
import numpy as np
F=np.load('chaz4/frames_raw.npy',allow_pickle=True)
REF={'O':(8,7,26),'B':(31,40,193),'S':(25,32,148),'D':(20,22,95),'L':(101,93,206),'Y':(237,221,205),'I':(79,46,148),'K':(14,15,60)}
keys=list(REF); R=np.array([REF[k] for k in keys],float)
maps=[]
for f in F:
    f=f.astype(float); r,g,b=f[...,0],f[...,1],f[...,2]
    bg=(g>r+30)&(g>b+10)
    d=((f[...,None,:]-R)**2).sum(-1); lab=d.argmin(-1)
    m=np.array(keys)[lab]; m[bg]='.'
    m[m=='K']='O'
    maps.append(m)
np.save('chaz4/mapas.npy',np.array(maps,dtype=object),allow_pickle=True)
PAL={'.':(58,62,66),'O':(14,10,22),'B':(40,46,200),'S':(32,34,150),'D':(24,24,96),'L':(120,110,220),'Y':(250,240,208),'I':(130,70,200)}
S=8
img=Image.new('RGB',(40*4*S+3*S,52*2*S+S),(30,30,30))
for k,m in enumerate(maps):
    h,w=m.shape; t=Image.new('RGB',(w,h))
    for y in range(h):
        for x in range(w): t.putpixel((x,y),PAL[m[y,x]])
    img.paste(t.resize((w*S,h*S),Image.NEAREST),((k%4)*(40*S+S),(k//4)*(52*S+S)))
img.save('chaz4/mapas_8x.png')
m=maps[0]
for y,row in enumerate(m): print('%2d '%y+''.join(row))
