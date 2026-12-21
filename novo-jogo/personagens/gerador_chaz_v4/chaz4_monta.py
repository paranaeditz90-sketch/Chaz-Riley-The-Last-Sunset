from PIL import Image
import numpy as np
M=[m.copy() for m in np.load('chaz4/mapas.npy',allow_pickle=True)]
PAL={'O':(10,9,28),'B':(32,41,196),'S':(25,32,148),'D':(20,22,95),'L':(101,93,206),
     'Y':(237,221,205),'J':(135,90,193),'I':(101,64,141)}
def neck(m):
    cnt=[(m[y]!='.').sum() for y in range(m.shape[0])]
    for y in range(20,m.shape[0]-1):
        if cnt[y]>18 and cnt[y+1]<=16: return y+1
    return 28
def n8(m,y,x,ch):
    h,w=m.shape
    return sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx]==ch)
out=[]
for k,m in enumerate(M):
    h,w=m.shape; nk=neck(m)
    # --- olhos: acha os pixels de olho (Y) na cabeça e separa olho de cá / de lá
    eye=[(y,x) for y in range(nk) for x in range(w) if m[y,x]=='Y']
    xs=sorted(set(x for y,x in eye))
    # o maior salto em x separa os dois olhos
    gaps=[(xs[i+1]-xs[i],xs[i]) for i in range(len(xs)-1)]
    g=max(gaps); split=g[1]+g[0]-0.5 if gaps else 99
    ys=[y for y,x in eye]; ey0,ey1=min(ys),max(ys)+1
    for y in range(ey0,ey1):
        for x in range(w):
            c=m[y,x]
            if x<split and c=='I': m[y,x]='J'
            if x<split and c=='L' and any(m[yy,xx]=='Y' for yy,xx in((y,x-1),(y,x+1),(y-1,x),(y+1,x)) if 0<=xx<w): m[y,x]='J'
            if x>split and c=='L': m[y,x]='J'
    # parte de baixo da íris de cá mais escura, igual à de lá
    for x in range(w):
        col=[y for y in range(ey0,ey1) if x<split and m[y,x]=='J']
        if len(col)>=3: m[max(col),x]='I'
    # --- limpeza
    for it in range(2):
        for y in range(h):
            for x in range(1,w-1):
                c=m[y,x]
                if c in 'SD' and n8(m,y,x,c)==0 and n8(m,y,x,'B')>=5: m[y,x]='B'
                if c not in '.O' and n8(m,y,x,'.')>=6: m[y,x]='.'
                if c=='O' and n8(m,y,x,'.')>=6: m[y,x]='.'
                if c=='O' and n8(m,y,x,'.')==0 and n8(m,y,x,'O')<=1 and y>nk: m[y,x]='S'
    add=[]
    for y in range(h):
        for x in range(w):
            if m[y,x]=='.':
                for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                    Y,X=y+dy,x+dx
                    if 0<=Y<h and 0<=X<w and m[Y,X] not in '.O': add.append((y,x)); break
    for y,x in add: m[y,x]='O'
    out.append(m)
# --- alinhar: chão embaixo, cabeça na mesma coluna
CW,CH=48,54; G=CH-2
frames=[]
for m in out:
    h,w=m.shape; nk=neck(m)
    rows=[y for y in range(h) if (m[y]!='.').any()]; bot=rows[-1]
    hx=[x for y in range(nk) for x in range(w) if m[y,x]!='.']
    cx=(min(hx)+max(hx))/2
    g=np.full((CH,CW),'.',dtype='<U1')
    oy=G-bot; ox=int(round(CW/2-cx))
    for y in range(h):
        for x in range(w):
            if m[y,x]!='.' and 0<=y+oy<CH and 0<=x+ox<CW: g[y+oy,x+ox]=m[y,x]
    frames.append(g)
tops=[min(y for y in range(CH) if (f[y]!='.').any()) for f in frames]
print('topo:',tops)
def img(g):
    im=Image.new('RGBA',(CW,CH),(0,0,0,0))
    for y in range(CH):
        for x in range(CW):
            if g[y,x]!='.': im.putpixel((x,y),PAL[g[y,x]]+(255,))
    return im
ims=[img(f) for f in frames]
import pickle; pickle.dump(ims,open('chaz4/ims.pkl','wb'))

# ===== olho padrão colado igual em todos os quadros =====
STAMP={}
def put(r,c,s):
    for i,ch in enumerate(s):
        if ch!=' ': STAMP[(r,c+i)]=ch
#        cols: 0 = contorno esquerdo do olho de cá; 11-15 = olho de lá
put(0,1,'OOOOOOO');            put(0,11,'OOOO')
put(1,0,'OYYYJJJO');           put(1,11,'OYJJO')
put(2,0,'OYYYJJJO');           put(2,11,'OYJJO')
put(3,0,'OYYYJJJO');           put(3,11,'OYJJO')
put(4,1,'OYYIIIO');            put(4,11,'DJIID')
put(5,2,'OOOOO');              put(5,12,'SSS')
put(6,9,'L')   # focinho/bochecha (também piscava)
info=[]
for k,g in enumerate(frames):
    top=min(y for y in range(CH) if (g[y]!='.').any())
    Ys=[(y,x) for y in range(top,top+30) for x in range(CW) if g[y,x]=='Y']
    ty=min(y for y,x in Ys); tx=min(x for y,x in Ys if y==ty)
    info.append((k,ty-1-top,tx-1,top))
print('origem do olho (quadro, y-topo, x, topo):',info)
# posição relativa à cabeça: mesma distância do topo da cabeça em todos
dy=round(np.median([i[1] for i in info]))
for (k,_,ox,top),g in zip(info,frames):
    oy=top+dy
    for r in range(7):
        for c in range(16):
            if g[oy+r,ox+c] in 'YJILOSD' : g[oy+r,ox+c]='B'
    for (r,c),ch in STAMP.items(): g[oy+r,ox+c]=ch
    g.flags  # noop
# verificação quadro a quadro
ref=None
for (k,_,ox,top),g in zip(info,frames):
    reg=''.join(g[top+dy+r,ox+c] for r in range(7) for c in range(16) if (r,c) in STAMP)
    ref=ref or reg
    print(k,'olho igual ao quadro 0:',reg==ref)
ims=[img(f) for f in frames]
pickle.dump(ims,open('chaz4/ims.pkl','wb'))
for (k,_,ox,top),g in zip(info,frames):
    y=top+dy+2
    xs=[x for x in range(CW) if g[y,x]!='.']
    print(k,'olho x',ox,'borda dir rosto',max(xs),'dist',max(xs)-ox, 'borda esq', min(xs))

# ===== cabeça padrão (do quadro 0) em todos os quadros =====
def chin(g,top):
    w=[(g[y]!='.').sum() for y in range(CH)]
    for y in range(top+20,top+34):
        if w[y]-w[y+1]>=6: return y+1
    return None
necks=[]
for (k,_,ox,top),g in zip(info,frames):
    n=chin(g,top); row=[x for x in range(CW) if g[n,x]!='.']
    necks.append((n,np.mean(row),top))
print('pescoço:',[(n,round(c,1),t) for n,c,t in necks])
n0,c0,t0=necks[0]; H=frames[0][t0:n0].copy()
for k,g in enumerate(frames):
    if k==0: continue
    n,c,t=necks[k]; sx=int(round(c-c0)); oy=n-(n0-t0)
    g[t:n]='.'
    for y in range(H.shape[0]):
        for x in range(CW):
            if H[y,x]!='.' and 0<=x+sx<CW: g[oy+y,x+sx]=H[y,x]
ims=[img(f) for f in frames]
pickle.dump(ims,open('chaz4/ims.pkl','wb'))
