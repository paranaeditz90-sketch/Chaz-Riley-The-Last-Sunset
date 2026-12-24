# Monta os 8 quadros no grid 52x64 do Chaz v10:
#  - cada quadro é alinhado pela cabeça (o tronco e a marca já ficam presos junto);
#  - a cabeça do quadro 1 vai em todos (olhos e cabelo iguais, sem "ferver");
#  - tira os rabiscos rosa do cabelo/orelha e redesenha a marca de nuvem limpa;
#  - pé de apoio no chão (linha 62).
import sys, pickle, numpy as np
from PIL import Image
W_=sys.argv[1]
maps=pickle.load(open(f'{W_}/limpo.pkl','rb'))
# argv[2] opcional: pasta de uma limpeza anterior; a cabeça de referência vira o quadro 1 de lá
REFM=pickle.load(open(f'{sys.argv[2]}/limpo.pkl','rb'))[0] if len(sys.argv)>2 else None
PAL={'O':(16,8,14),'D':(50,21,40),'S':(72,34,57),'B':(101,52,79),'L':(133,77,108),
     'Y':(240,204,224),'I':(168,96,176),'P':(238,186,214)}
TODOS=maps+([REFM] if REFM is not None else [])
H=max(m.shape[0] for m in TODOS); W=max(m.shape[1] for m in TODOS)
def pad(m):
    g=np.full((H+10,W+10),'.',dtype='<U1'); g[5:5+m.shape[0],5:5+m.shape[1]]=m; return g
G=[pad(m) for m in maps]
ref=pad(REFM) if REFM is not None else G[0]
CHIN=39+5                      # última linha da cabeça (contorno do queixo), coords com margem
EAR=(CHIN+1,CHIN+3,18+5)       # pontinha da orelha que desce abaixo do queixo: linhas e x máximo
# 1) alinha cada quadro na cabeça do quadro 1
al=[]; AL=[]
for g in G:
    best=None
    for dy in range(-5,6):
        for dx in range(-5,6):
            s=np.roll(np.roll(g,dy,0),dx,1)
            a=ref[5:CHIN-2]; b=s[5:CHIN-2]; mk=(a!='.')|(b!='.'); sc=(a[mk]==b[mk]).mean()
            if best is None or sc>best[0]: best=(sc,dy,dx)
    AL.append(best); al.append(np.roll(np.roll(g,best[1],0),best[2],1))
# 2) cabeça padrão (quadro 1), sem rabiscos
head=np.full(ref.shape,'.',dtype='<U1')
head[:CHIN+1]=ref[:CHIN+1]
head[EAR[0]:EAR[1]+1,:EAR[2]+1]=ref[EAR[0]:EAR[1]+1,:EAR[2]+1]
EYE_TOP=29+5
for y in range(head.shape[0]):
    for x in range(head.shape[1]):
        c=head[y,x]
        if c=='l': head[y,x]='L'; c='L'
        if c=='L' and (y<EYE_TOP or x<16+5): head[y,x]='B'   # rabiscos do cabelo e manchas da orelha
# 3) marca de nuvem (ε), mesma posição em todos
MARCA=[".PPPP.",
       "P...P.",
       ".P.PP.",
       "P...P.",
       "P....P",
       ".PPPP."]   # copiada do desenho do ChatGPT, traço de 1 px
MY,MX=41+5,28+5
frames=[]
for k,g in enumerate(al):
    g=g.copy()
    g[:CHIN+1]='.'
    g[EAR[0]:EAR[1]+1,:EAR[2]+1]='.'
    g[g=='l']='L'
    # apaga a marca velha (tons claros no peito) e o resto de L do corpo
    for y in range(CHIN+1,CHIN+12):
        for x in range(MX-3,MX+9):
            if g[y,x] in 'YIL': g[y,x]='B'
    # manchas de olho/rosa que o ChatGPT deixa no corpo, cauda e pés (abaixo do queixo): viram sombra/corpo
    for y in range(CHIN+1,g.shape[0]):
        for x in range(g.shape[1]):
            if g[y,x] in 'YIP': g[y,x]='S'
            elif g[y,x]=='L': g[y,x]='B'
    g[head!='.']=head[head!='.']
    for dy,row in enumerate(MARCA):
        for dx,ch in enumerate(row):
            if ch=='P': g[MY+dy,MX+dx]='P'
    frames.append(g)
# 4) chão: o pé mais baixo de cada quadro na linha 62; recorta 52x64
CW,CH_=52,64; GROUND=62
ys,xs=np.where((ref if REFM is not None else frames[0])!='.'); X0=xs.min(); XW=xs.max()-xs.min()+1
x_off=(CW-XW)//2+1   # um pouco à direita, igual ao Chaz (x 3..47)
out=[]; info=[]; perdidos=0
for k,g in enumerate(frames):
    ys,_=np.where(g!='.'); bot=ys.max()
    c=np.full((CH_,CW),'.',dtype='<U1')
    for y,x in zip(*np.where(g!='.')):
        Y=y-bot+GROUND; X=x-X0+x_off
        if 0<=Y<CH_ and 0<=X<CW: c[Y,X]=g[y,x]
        else: perdidos+=1
    out.append(c); info.append(int(bot))
print('pixels fora do quadro:',perdidos); print('fundo antes (cabeça alinhada):',info); print('alinhamento:',[round(float(b[0]),3) for b in AL])
pickle.dump(out,open(f'{W_}/final.pkl','wb'))
def img(c):
    im=Image.new('RGBA',(CW,CH_),(0,0,0,0))
    for y,x in zip(*np.where(c!='.')): im.putpixel((int(x),int(y)),PAL[c[y,x]]+(255,))
    return im
ims=[img(c) for c in out]
pickle.dump(ims,open(f'{W_}/ims.pkl','wb'))
for c in out:
    ys,xs=np.where(c!='.'); print('caixa',ys.min(),ys.max(),xs.min(),xs.max())
