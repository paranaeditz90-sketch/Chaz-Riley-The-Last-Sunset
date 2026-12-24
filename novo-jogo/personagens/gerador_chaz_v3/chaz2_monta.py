from PIL import Image
import numpy as np
M=np.load('chaz2/mapas.npy')            # 8,56,50 chars
M=np.where(M=='P','L',M)                 # P vira luz/íris conforme lugar (íris refeita à mão)
M=np.where(M=='L','L',M)

def nonempty(m,y): return (m[y]!='.').sum()
def body_top(m):
    for y in range(26,40):
        if nonempty(m,y)>18 and nonempty(m,y+1)<=15: return y+1
    raise Exception('sem pescoço')

# ---------- cabeça mestre (quadro 0) ----------
m0=M[0].copy(); bt0=body_top(m0)
ys=[y for y in range(bt0) if nonempty(m0,y)>0]; htop=ys[0]
head=m0[htop:bt0].copy()                 # linhas da cabeça
hh=head.shape[0]
def P(g,x,y,c):
    yy=y-htop
    if 0<=yy<g.shape[0] and 0<=x<g.shape[1]: g[yy,x]=c
# íris roxa de origem vira B antes de redesenhar
for y in range(21,28):
    for x in list(range(22,31))+list(range(33,38)):
        if head[y-htop,x] in 'YLO': P(head,x,y,'B')
# olho de cá: tamanho médio (entre v1 e v2), íris roxa com brilho e pupila
for x in range(24,29): P(head,x,21,'O')
for x,c in zip(range(23,30),'OYYGIIO'): P(head,x,22,c)
for x,c in zip(range(23,30),'OYYIQIO'): P(head,x,23,c)
for x,c in zip(range(23,30),'OYYIQIO'): P(head,x,24,c)
for x,c in zip(range(24,30),'OYIIIO'): P(head,x,25,c)
for x in range(25,29): P(head,x,26,'O')
# olho de lá: um pouco menor por causa do 3/4
for x in (34,35,36): P(head,x,21,'O')
for x,c in zip(range(33,38),'OYGIO'): P(head,x,22,c)
for x,c in zip(range(33,38),'OYIQO'): P(head,x,23,c)
for x,c in zip(range(33,38),'OYIQO'): P(head,x,24,c)
for x in (34,35,36): P(head,x,25,'O')
# sombra e brilho na cabeça (pelo)
for x in range(22,31): 
    if head[14-htop,x]=='B': P(head,x,14,'H')
for x in range(24,32):
    if head[15-htop,x]=='B' and x%3!=0: P(head,x,15,'H')
for (x,y) in [(18,15),(17,16),(16,18),(16,19),(15,21),(19,14)]: 
    if head[y-htop,x]=='B': P(head,x,y,'H')
for (x,y) in [(15,27),(16,28),(17,28),(18,28),(15,28),(19,29),(14,25),(14,26)]:
    if head[y-htop,x]=='B': P(head,x,y,'S')
for (x,y) in [(24,29),(25,30),(26,30),(27,30),(28,30),(29,30),(30,30),(23,29)]:
    if 0<=y-htop<hh and head[y-htop,x]=='B': P(head,x,y,'S')

# ---------- montar quadros ----------
frames=[]
for k in range(8):
    m=M[k].copy(); bt=body_top(m)
    out=np.full(m.shape,'.',dtype='<U1')
    out[bt:]=m[bt:]
    # limpa pontinhos S/D soltos no corpo
    for y in range(bt,m.shape[0]):
        for x in range(1,m.shape[1]-1):
            if out[y,x] in 'SD':
                nb=[out[y,x-1],out[y,x+1],out[y-1,x] if y>0 else '.',out[y+1,x] if y+1<m.shape[0] else '.']
                if sum(c==out[y,x] for c in nb)==0 and sum(c=='B' for c in nb)>=2: out[y,x]='B'
    # cabeça mestre encaixada no pescoço
    top=bt-hh
    for yy in range(hh):
        for x in range(m.shape[1]):
            if head[yy,x]!='.': out[top+yy,x]=head[yy,x]
    # número 3 no peito
    Ls=[(y,x) for y in range(bt,bt+8) for x in range(m.shape[1]) if out[y,x]=='L']
    if Ls:
        ly=min(y for y,x in Ls); lx=min(x for y,x in Ls)
        tx,ty=lx+1,ly+1
        for dy,row in enumerate(['TTT','..T','.TT','..T','TTT']):
            for dx,c in enumerate(row):
                if c=='T': out[ty+dy,tx+dx]='T'
    # limpeza de contorno no corpo
    hgt,wid=out.shape
    def n8(y,x,ch):
        return sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<hgt and 0<=x+dx<wid and out[y+dy,x+dx]==ch)
    for it in range(2):
        # pixel colorido solto fora do corpo some
        for y in range(bt,hgt):
            for x in range(wid):
                if out[y,x] not in '.O' and n8(y,x,'.')>=6: out[y,x]='.'
        # contorno solto (sem continuidade) dentro do corpo vira sombra
        for y in range(bt,hgt):
            for x in range(wid):
                if out[y,x]=='O' and n8(y,x,'.')==0 and n8(y,x,'O')<=1: out[y,x]='S'
        # contorno solto fora do corpo some
        for y in range(bt,hgt):
            for x in range(wid):
                if out[y,x]=='O' and n8(y,x,'.')>=6: out[y,x]='.'
    # fecha buracos da silhueta: todo pixel colorido que encosta no vazio ganha contorno
    add=[]
    for y in range(bt,hgt):
        for x in range(wid):
            if out[y,x]=='.':
                for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                    Y,X=y+dy,x+dx
                    if 0<=Y<hgt and 0<=X<wid and out[Y,X] not in '.O': add.append((y,x)); break
    for y,x in add: out[y,x]='O'
    # sombra simples: borda de baixo e de trás no corpo
    for y in range(bt,m.shape[0]-1):
        for x in range(1,m.shape[1]):
            if out[y,x]=='B' and (out[y+1,x]=='O' or out[y,x-1]=='O'):
                out[y,x]='S'
    frames.append(out)

# alinhar o chão: a linha mais baixa de cada quadro vai pro mesmo lugar
def bottom(m): return max(y for y in range(m.shape[0]) if nonempty(m,y)>0)
G=max(bottom(f) for f in frames)
al=[]
for f in frames:
    sh=G-bottom(f); g=np.full(f.shape,'.',dtype='<U1'); g[sh:]=f[:f.shape[0]-sh]; al.append(g)
tops=[min(y for y in range(f.shape[0]) if nonempty(f,y)>0) for f in al]
print('topo da cabeça por quadro:',tops,'chão',G)
np.save('chaz2/montado.npy',np.array(al))

# suaviza o sobe-desce: quadro com cabeça 2 px acima do mais baixo desce 1 px do quadril pra cima
al=list(np.load('chaz2/montado.npy'))
tops=[min(y for y in range(f.shape[0]) if nonempty(f,y)>0) for f in al]
low=max(tops)
for k,f in enumerate(al):
    if low-tops[k]>=2:
        bt=body_top(f)            # pescoço depois do alinhamento
        cut=bt+8                  # altura do quadril
        g=f.copy()
        g[1:cut+1]=f[0:cut]
        # costura: mantém o que já existia na linha do corte onde a cópia deixou vazio
        for x in range(f.shape[1]):
            if g[cut+1,x]=='.' and f[cut+1,x]!='.': g[cut+1,x]=f[cut+1,x]
        al[k]=g
tops=[min(y for y in range(f.shape[0]) if nonempty(f,y)>0) for f in al]
print('depois:',tops)
np.save('chaz2/montado.npy',np.array(al))
