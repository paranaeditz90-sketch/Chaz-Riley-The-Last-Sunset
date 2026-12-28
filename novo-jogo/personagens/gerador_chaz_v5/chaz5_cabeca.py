import pickle, numpy as np
from PIL import Image
maps,info=pickle.load(open('chaz5/limpo.pkl','rb'))
PAL={'O':(14,10,34),'D':(22,14,84),'S':(26,28,150),'B':(40,48,218),'L':(70,84,236),'Y':(242,226,232),'I':(131,80,232)}
REF=0
m0,i0=maps[REF],info[REF]
HEAD=m0[i0['t']:i0['chin']].copy()          # cabeça padrão
hx=i0['cx']                                    # centro do tronco no quadro de referência
BOB=[25,24,25,26,25,24,25,26]                  # altura do queixo acima do chão
CW,CH=52,64; G=CH-2; CX=26
frames=[]
for k,(m,i) in enumerate(zip(maps,info)):
    g=np.full((CH,CW),'.',dtype='<U1')
    sx=int(round(CX-i['cx']))
    body=m[i['chin']:i['bot']+1]
    top=G-(body.shape[0]-1)
    for y in range(body.shape[0]):
        for x in range(m.shape[1]):
            if body[y,x]!='.' and 0<=x+sx<CW: g[top+y,x+sx]=body[y,x]
    hb=G-BOB[k]                                  # linha do queixo da cabeça
    # se a cabeça ficar acima do tronco, estica o pescoço repetindo a linha de cima do tronco
    for y in range(hb,top):
        for x in range(m.shape[1]):
            if body[0,x]!='.' and 0<=x+sx<CW: g[y,x+sx]=body[0,x]
    hsx=int(round(CX-hx))
    oy=hb-HEAD.shape[0]
    for y in range(HEAD.shape[0]):
        for x in range(HEAD.shape[1]):
            if HEAD[y,x]!='.' and 0<=x+hsx<CW: g[oy+y,x+hsx]=HEAD[y,x]
    frames.append(g)
tops=[min(y for y in range(CH) if (f[y]!='.').any()) for f in frames]
print('topo',tops)
def img(g):
    im=Image.new('RGBA',(CW,CH),(0,0,0,0))
    for y in range(CH):
        for x in range(CW):
            if g[y,x]!='.': im.putpixel((x,y),PAL[g[y,x]]+(255,))
    return im
ims=[img(f) for f in frames]
pickle.dump(ims,open('chaz5/ims.pkl','wb'))
S=5; BG=(58,62,66)
pv=Image.new('RGB',(CW*S*8+8*9,CH*S+16),BG)
for k in range(8):
    big=ims[k].resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+k*(CW*S+8),8),big)
pv.save('chaz5/todos.png')
