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
# olho de cá (menor que o da base)
for x in (25,26,27,28): P(head,x,21,'O')
for x,c in zip(range(24,30),'OGYIIO'): P(head,x,22,c)
for x,c in zip(range(24,30),'OYYIQO'): P(head,x,23,c)
for x,c in zip(range(24,30),'OYYIIO'): P(head,x,24,c)
for x in (25,26,27,28): P(head,x,25,'O')
# olho de lá (mais estreito, mesma lógica)
for x in (34,35): P(head,x,21,'O')
for x,c in zip(range(33,37),'OYIO'): P(head,x,22,c)
for x,c in zip(range(33,37),'OYQO'): P(head,x,23,c)
for x,c in zip(range(33,37),'OYIO'): P(head,x,24,c)
for x in (34,35): P(head,x,25,'O')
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
