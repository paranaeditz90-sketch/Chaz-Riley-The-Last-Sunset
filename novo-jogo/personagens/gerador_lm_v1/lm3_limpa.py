# Limpeza básica: tira ruído solto, fecha o contorno, acha queixo/fundo de cada quadro.
import sys, pickle, numpy as np
from PIL import Image
W_=sys.argv[1]
M=np.load(f'{W_}/mapas_raw.npy',allow_pickle=True)
PAL={'O':(16,8,14),'D':(50,21,40),'S':(72,34,57),'B':(101,52,79),'L':(133,77,108),'l':(157,98,132),'Y':(240,204,224),'I':(168,96,176)}
def n8(m,y,x,ch):
    h,w=m.shape
    return sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx] in ch)
maps=[]
for m in M:
    g=np.full((m.shape[0]+6,m.shape[1]+6),'.',dtype='<U1'); g[3:-3,3:-3]=m; m=g
    h,w=m.shape
    for it in range(2):
        for y in range(h):
            for x in range(w):
                c=m[y,x]
                if c!='.' and n8(m,y,x,'.')>=6: m[y,x]='.'
                elif c=='.' and n8(m,y,x,'.')<=1: m[y,x]='O'
    add=[]
    for y in range(h):
        for x in range(w):
            if m[y,x]=='.':
                for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                    Y,X=y+dy,x+dx
                    if 0<=Y<h and 0<=X<w and m[Y,X] not in '.O': add.append((y,x)); break
    for y,x in add: m[y,x]='O'
    maps.append(m)
pickle.dump(maps,open(f'{W_}/limpo.pkl','wb'))
S=8; h=max(m.shape[0] for m in maps); w=max(m.shape[1] for m in maps)
img=Image.new('RGB',(4*(w*S+S),2*(h*S+S)),(58,62,66))
for k,m in enumerate(maps):
    t=Image.new('RGB',(m.shape[1],m.shape[0]),(58,62,66))
    for y in range(m.shape[0]):
        for x in range(m.shape[1]):
            if m[y,x]!='.': t.putpixel((x,y),PAL[m[y,x]])
    img.paste(t.resize((m.shape[1]*S,m.shape[0]*S),Image.NEAREST),((k%4)*(w*S+S),(k//4)*(h*S+S)))
img.save(f'{W_}/limpo_8x.png')
