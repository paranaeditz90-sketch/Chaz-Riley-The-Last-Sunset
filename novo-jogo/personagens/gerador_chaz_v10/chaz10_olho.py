import pickle, numpy as np
from PIL import Image
ims=pickle.load(open('chaz9/ims.pkl','rb'))
O=(14,10,34); S=(26,28,150); B=(40,48,218); Y=(242,226,232)
# a cabeça é a mesma nos 8 quadros; só sobe e desce. Âncora: 1º pixel branco do olho grande (quadro 1: linha 25, x 26)
FIX=[((0,-1),B,Y),   # canto de cima à esquerda do branco: azul vira branco
     ((5,-1),S,O),((5,0),S,O),   # borda de baixo do branco: azul-escuro vira contorno
     ((4,17),S,O)]   # mesmo caso no canto de baixo do olho pequeno
out=[]; info=[]
for k,im in enumerate(ims):
    a=np.array(im); ys,xs=np.where((a[...,0]==242)&(a[...,1]==226)&(a[...,3]>0))
    y0=ys.min(); x0=xs[ys==y0].min()
    n=0
    for (dy,dx),de,para in FIX:
        p=tuple(a[y0+dy,x0+dx,:3])
        if p==de: a[y0+dy,x0+dx,:3]=para; n+=1
    info.append((int(y0),int(x0),n)); out.append(Image.fromarray(a))
print(info)
pickle.dump(out,open('chaz10/ims.pkl','wb'))
# prévia ampliada do olho, antes e depois (quadro 1)
S_=24; BG=(58,62,66)
def crop(im,y0,x0):
    c=im.crop((x0-4,y0-3,x0+20,y0+9)); f=Image.new('RGB',c.size,BG); f.paste(c,(0,0),c)
    return f.resize((c.size[0]*S_,c.size[1]*S_),Image.NEAREST)
y0,x0,_=info[0]
a=crop(ims[0],y0,x0); b=crop(out[0],y0,x0)
pv=Image.new('RGB',(a.width*2+30,a.height),(30,30,30)); pv.paste(a,(0,0)); pv.paste(b,(a.width+30,0))
pv.save('/mnt/project-files/novo-jogo/personagens/chaz_v10_andar_olho_antes_depois.png')
