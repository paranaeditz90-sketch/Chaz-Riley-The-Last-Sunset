from PIL import Image
import numpy as np, pickle
M=np.load('chaz5/mapas_raw.npy',allow_pickle=True)
MERGE={'P':'O','b':'B','h':'B','H':'B','s':'S'}
PAL={'O':(14,10,34),'D':(22,14,84),'S':(26,28,150),'B':(40,48,218),'L':(70,84,236),'Y':(242,226,232),'I':(131,80,232)}
def n8(m,y,x,ch):
    h,w=m.shape
    return sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx]==ch)
maps=[]
for m in M:
    m=m.copy()
    for a,b in MERGE.items(): m[m==a]=b
    h,w=m.shape
    for it in range(2):
        for y in range(h):
            for x in range(w):
                c=m[y,x]
                if c!='.' and n8(m,y,x,'.')>=6: m[y,x]='.'
                elif c in 'SD' and n8(m,y,x,'S')+n8(m,y,x,'D')==0 and n8(m,y,x,'B')>=6: m[y,x]='B'
    # contorno fechado
    add=[]
    for y in range(h):
        for x in range(w):
            if m[y,x]=='.':
                for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                    Y,X=y+dy,x+dx
                    if 0<=Y<h and 0<=X<w and m[Y,X] not in '.O': add.append((y,x)); break
    for y,x in add: m[y,x]='O'
    maps.append(m)
def rows(m): return [y for y in range(m.shape[0]) if (m[y]!='.').any()]
def chin(m):
    t=rows(m)[0]; w=[(m[y]!='.').sum() for y in range(m.shape[0])]
    for y in range(t+22,t+40):
        if w[y]-w[y+1]>=6: return y+1
info=[]
for k,m in enumerate(maps):
    r=rows(m); t,bot=r[0],r[-1]; n=chin(m)
    tor=[x for x in range(m.shape[1]) if m[n+4,x]!='.']
    # tronco: maior trecho contínuo na linha n+4 (tira rabo)
    runs=[];s=None
    for x in range(m.shape[1]+1):
        on=x<m.shape[1] and m[n+4,x]!='.'
        if on and s is None: s=x
        if not on and s is not None: runs.append((x-s,s,x-1)); s=None
    L,a,b=max(runs)
    info.append(dict(t=t,bot=bot,chin=n,cx=(a+b)/2,hh=n-t))
    print(k,info[-1])
pickle.dump((maps,info),open('chaz5/limpo.pkl','wb'))
