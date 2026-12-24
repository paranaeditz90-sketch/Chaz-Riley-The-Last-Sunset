import pickle, numpy as np
from PIL import Image
def label(mask):
    lab=np.zeros(mask.shape,int); n=0
    H,W=mask.shape
    for y0 in range(H):
        for x0 in range(W):
            if mask[y0,x0] and not lab[y0,x0]:
                n+=1; st=[(y0,x0)]; lab[y0,x0]=n
                while st:
                    y,x=st.pop()
                    for dy in(-1,0,1):
                        for dx in(-1,0,1):
                            yy,xx=y+dy,x+dx
                            if 0<=yy<H and 0<=xx<W and mask[yy,xx] and not lab[yy,xx]:
                                lab[yy,xx]=n; st.append((yy,xx))
    return lab,n
maps,info=pickle.load(open('chaz6/junto.pkl','rb'))
PAL={'O':(14,10,34),'D':(22,14,84),'S':(26,28,150),'B':(40,48,218),'L':(70,84,236),'Y':(242,226,232),'I':(131,80,232),'C':(238,232,200)}
REF=0
m0,i0=maps[REF],info[REF]
HEAD=m0[i0['t']:i0['chin']].copy()          # cabeça padrão (já termina no próprio contorno do queixo)
hx=i0['cx']
BOB=[25,24,25,26,25,24,25,26]
CW,CH=52,64; G=CH-2; CX=26
DIG=["CCC","..C",".CC","..C","CCC"]          # "3" de 3x5, traço de 1 px
def limpa_corpo(m,i):
    body=m[i['chin']:i['bot']+1].copy()
    # 1) tira as linhas de cima que ainda são o contorno do queixo da imagem original
    while True:
        r=body[0]; cheio=(r!='.').sum()
        if cheio and (r=='O').sum()/cheio>0.6: body=body[1:]
        else: break
    # 2) tira pedaços soltos que ficaram só no alto (ponta de orelha da imagem original)
    lab,n=label(body!='.')
    for c in range(1,n+1):
        ys,xs=np.where(lab==c)
        if ys.max()<6: body[lab==c]='.'
    # 3) "3" do peito: apaga o carimbo roxo e desenha um 3 creme legível
    ys,xs=np.where(body=='I')
    if len(ys):
        body[body=='I']='B'
        return body,int(round(xs.mean()))-1
    return body,None
frames=[]
# tronco preso embaixo da cabeça: o "3" (meio do peito) fica no mesmo x em todos os quadros
_,d0=limpa_corpo(m0,i0); ANCORA=d0+int(round(CX-i0['cx']))
for k,(m,i) in enumerate(zip(maps,info)):
    g=np.full((CH,CW),'.',dtype='<U1')
    body,dx3=limpa_corpo(m,i)
    sx=ANCORA-dx3
    print('quadro',k+1,'desloc. do tronco antes:',int(round(CX-i['cx']))-sx)
    top=G-(body.shape[0]-1)
    for y in range(body.shape[0]):
        for x in range(m.shape[1]):
            if body[y,x]!='.' and 0<=x+sx<CW: g[top+y,x+sx]=body[y,x]
    hb=G-BOB[k]
    # pescoço: se sobrar espaço, repete a 1ª linha do tronco (cor por dentro, contorno só nas pontas)
    neck=body[0]
    for y in range(hb,top):
        for x in range(m.shape[1]):
            if neck[x]!='.' and 0<=x+sx<CW: g[y,x+sx]=neck[x]
    hsx=int(round(CX-hx))
    oy=hb-HEAD.shape[0]
    for y in range(HEAD.shape[0]):
        for x in range(HEAD.shape[1]):
            if HEAD[y,x]!='.' and 0<=x+hsx<CW: g[oy+y,x+hsx]=HEAD[y,x]
    # "3": sempre 2 linhas abaixo do contorno do queixo, na mesma altura em todos os quadros
    if dx3 is not None:
        for dy,row in enumerate(DIG):
            for dx,ch in enumerate(row):
                if ch=='C': g[hb+1+dy,dx3+sx+dx]='C'
    frames.append((g,hb,top))
for k,(g,hb,top) in enumerate(frames):
    print(k,'queixo',hb,'tronco',top)
    for y in range(hb-2,hb+3): print('   ',''.join(g[y]))
def img(g):
    im=Image.new('RGBA',(CW,CH),(0,0,0,0))
    for y in range(CH):
        for x in range(CW):
            if g[y,x]!='.': im.putpixel((x,y),PAL[g[y,x]]+(255,))
    return im
ims=[img(f[0]) for f in frames]
pickle.dump(ims,open('chaz8/ims.pkl','wb'))
S=5; BG=(58,62,66)
pv=Image.new('RGB',(CW*S*8+8*9,CH*S+16),BG)
for k in range(8):
    big=ims[k].resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+k*(CW*S+8),8),big)
pv.save('chaz8/todos.png')
