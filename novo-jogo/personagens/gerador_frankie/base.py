# Frankie: peças comuns (cabeça e rabo da Frankie #2 do PixelLab, corpo do Chaz recolorido).
import numpy as np
from PIL import Image
P='/mnt/project-files/novo-jogo/'
H,W=64,52
# ---------- #2 do PixelLab em letras ----------
GUIA={'d':(16,3,14),'e':(60,20,22),'R':(189,64,31),'r':(179,60,30),'k':(136,40,29),'m':(118,50,45),
      'W':(240,232,216),'w':(248,227,208),'c':(196,172,156),'g':(145,138,142)}
def ler_02():
    a=np.array(Image.open(P+'pixellab_teste/frankie/pixellab_v3/frankie_02.png').convert('RGBA')).astype(int)
    ks=list(GUIA); arr=np.array([GUIA[k] for k in ks])
    m=np.full((64,64),'.',dtype='<U1'); soma={k:np.zeros(3) for k in ks}; n={k:0 for k in ks}
    for y in range(64):
        for x in range(64):
            if a[y,x,3]:
                k=ks[((arr-a[y,x,:3])**2).sum(1).argmin()]; m[y,x]=k; soma[k]+=a[y,x,:3]; n[k]+=1
    pal={k:tuple(int(round(v)) for v in soma[k]/n[k]) for k in ks if n[k]}
    return m,pal
M2,PAL=ler_02()
PAL['a']=(132,150,188); PAL['b']=(186,198,220)
PAL['C']=(216,204,190)   # sombra do corpo/perna de trás (mais clara que o bege 'c' da cabeça)   # linha da asinha (cinza-azulado claro, como no desenho)
RABO_DX,RABO_DY=1,1
DX,DY=-6,1               # #2 -> quadro 52x64 do Chaz (queixo da #2 na linha 35 -> 36 do Chaz)
def comp(m,seed,ok):
    T={seed};st=[seed]
    while st:
        y,x=st.pop()
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                Y,X=y+dy,x+dx
                if 0<=Y<64 and 0<=X<64 and (Y,X) not in T and m[Y,X] in ok: T.add((Y,X));st.append((Y,X))
    return T
def com_contorno(m,T):
    S=set(T)
    for y,x in T:
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                Y,X=y+dy,x+dx
                if 0<=Y<64 and 0<=X<64 and m[Y,X]=='d': S.add((Y,X))
    return S
# rabo: mancha ruiva de baixo à esquerda
RABO_PX=com_contorno(M2,comp(M2,(47,14),'Rrkme'))
RABO_PX={(y,x) for y,x in RABO_PX if y>=41 and x<=23}
# cabeça: tudo até a linha 35 + orelhas que descem abaixo do queixo
CAB_PX={(y,x) for y in range(36) for x in range(64) if M2[y,x]!='.'}
for y in range(36,44):
    for x in range(64):
        if M2[y,x]=='.' or (y,x) in RABO_PX: continue
        if x<=25 or x>=41:
            if M2[y,x] in 'Rrkmed': CAB_PX.add((y,x))
# corrige: o contorno do corpo encostado na orelha de trás fica com o corpo
def peca(px):
    g=np.full((H,W),'.',dtype='<U1')
    for y,x in px:
        Y,X=y+DY,x+DX
        if 0<=Y<H and 0<=X<W: g[Y,X]=M2[y,x]
    return g
CAB=peca(CAB_PX)       # no lugar certo pro corpo do Chaz com off=0
RABO=np.roll(np.roll(peca(RABO_PX),RABO_DY,0),RABO_DX,1)   # encosta o rabo no quadril
# orelha de trás abaixo do queixo vai atrás do corpo; a da frente fica na frente
ATRAS=np.zeros((H,W),bool)
for y,x in CAB_PX:
    if y>=34 and x>=41: ATRAS[y+DY,x+DX]=True
# parte de baixo das orelhas (linha >= 22 da #2), pra balançar atrasada no parado
OREL_PX=set()
for seed in [(25,15),(25,50)]:
    OREL_PX|=com_contorno(M2,comp(M2,seed,'Rrkme'))
OREL=np.zeros((H,W),bool)
for y,x in OREL_PX:
    if y>=22 and (x<=24 or x>=(45 if y>=33 else 50)) and (y,x) in CAB_PX: OREL[y+DY,x+DX]=True
# ---------- olhos (piscar) ----------
OLHO_E=(range(28,37),25,27)   # colunas, linhas do olho na #2
OLHO_D=(range(42,49),25,27)
def olhos(g,modo,off=0):
    if modo=='aberto': return g
    g=g.copy()
    for xs,y0,y1 in (OLHO_E,OLHO_D):
        for x in xs:
            X=x+DX
            Ys=[y+DY+off for y in (23,24,25,26,27)]
            if modo=='meio':
                if g[Ys[0],X]=='d': g[Ys[0],X]='R'
                if g[Ys[2],X]!='d' and g[Ys[2],X]!='r': g[Ys[2],X]='d'
            else:
                for Y in Ys[:2]:
                    if g[Y,X]=='d': g[Y,X]='R'
                for Y in Ys[2:]: g[Y,X]='R'
                g[Ys[3],X]='d'
    return g
# ---------- corpo ----------
REC={'O':'W','S':'C','d':'d','Y':'W','L':'W','B':'W'}
ASA=["....aa",   # asinha v3: asa cheia azul-clara com contorno e 3 pontas de pena embaixo
     "..abba",
     ".abbba",
     "abbbba",
     "a.a.a."]
def costura(m,y0,x_min=21,x_max=32):
    """tira 1 coluna (costura vertical que anda no máx. 1 px por linha) do corpo, onde menos mexe no desenho"""
    rows=list(range(y0,H)); INF=10**9
    def custo(y,x):
        if m[y,x]=='.' and m[y,x-1]=='.': return 0
        if m[y,x]==m[y,x-1] and m[y,x]==m[y,x+1]: return 1
        if m[y,x]==m[y,x-1]: return 3
        return 40
    C=np.full((len(rows),W),INF); B=np.zeros((len(rows),W),int)
    for x in range(x_min,x_max+1): C[0,x]=custo(rows[0],x)
    for i in range(1,len(rows)):
        for x in range(x_min,x_max+1):
            best=min((C[i-1,px],px) for px in (x-1,x,x+1) if x_min<=px<=x_max)
            C[i,x]=best[0]+custo(rows[i],x); B[i,x]=best[1]
    x=int(np.argmin(C[-1])); seam=[0]*len(rows)
    for i in range(len(rows)-1,-1,-1): seam[i]=x; x=B[i,x]
    out=m.copy()
    for i,y in enumerate(rows):
        x=seam[i]; out[y,x:W-1]=m[y,x+1:W]; out[y,W-1]='.'
    return out
def keep_main(m,y0):
    """fica só o maior pedaço ligado do corpo (tira restos de orelha/cauda do Chaz)"""
    seen=np.zeros(m.shape,bool); comps=[]
    for y in range(y0,H):
        for x in range(W):
            if m[y,x]!='.' and not seen[y,x]:
                c=[];st=[(y,x)];seen[y,x]=1
                while st:
                    a,b=st.pop();c.append((a,b))
                    for dy in(-1,0,1):
                        for dx in(-1,0,1):
                            A,B=a+dy,b+dx
                            if y0<=A<H and 0<=B<W and m[A,B]!='.' and not seen[A,B]: seen[A,B]=1;st.append((A,B))
                comps.append(c)
    comps.sort(key=len)
    for c in comps[:-1]:
        for a,b in c: m[a,b]='.'
    return m
def corpo(c,off,afinar=1):
    """c: quadro do Chaz em letras, já sem a cauda. Devolve corpo da Frankie (linhas >= y0) e o canto da asinha."""
    y0=37+off
    b=keep_main(c.copy(),y0); b[:y0]='.'
    for _ in range(afinar): b=costura(b,y0)
    ys,xs=np.where(b=='Y')
    mx,my=xs.min()-1,ys.min()
    out=np.full((H,W),'.',dtype='<U1')
    for y,x in zip(*np.where(b!='.')): out[y,x]=REC[b[y,x]]
    for dy,row in enumerate(ASA):
        for dx,v in enumerate(row):
            if v in 'ab': out[my+dy,mx+dx]=v
    return out,(mx,my)
def rabo(off,s):
    """rabo da #2 com balanço s (-1..1): as linhas de cima andam mais"""
    g=np.full((H,W),'.',dtype='<U1')
    ys=[y for y in range(H) if (RABO[y]!='.').any()]
    top,bot=min(ys),max(ys)
    for y in ys:
        t=(bot-y)/(bot-top)            # 0 na base, 1 na ponta
        d=int(round(s*1.5*t*t))
        for x in range(W):
            if RABO[y,x]!='.' and 0<=x+d<W and 0<=y+off<H: g[y+off,x+d]=RABO[y,x]
    # tapa buracos de contorno entre linhas que andaram diferente
    return g

# ---------- rabo v2: o formato do rabo do Chaz (já preso no quadril e animado), mais deitado, mais grosso e ruivo ----------
RABO_CAI=0.33   # quanto a ponta desce por coluna (deixa o rabo mais na horizontal, longe da orelha)
def rabo_chaz(c,cut,off,cai=None,ymin=None):
    """c: quadro do Chaz inteiro; cut: o mesmo sem o rabo. Devolve o rabo da Frankie em letras."""
    y0=37+off
    g=np.full((H,W),'.',dtype='<U1')
    if cai is None: cai=RABO_CAI
    msk=(c!='.')&(cut=='.'); msk[:(y0 if ymin is None else ymin)]=False
    ys,xs=np.where(msk)
    if not len(xs): return g
    raiz=xs.max()
    M=np.zeros((H,W),bool)
    for y,x in zip(ys,xs):
        dy=int(round(max(0,raiz-2-x)*cai))
        if y+dy<H: M[y+dy,x]=True
    for y in range(1,H-1):                       # buracos de 1 px do cisalhamento
        for x in range(W):
            if not M[y,x] and M[y-1,x] and M[y+1,x]: M[y,x]=True
    # mais fofo: engrossa 1 px pra baixo longe da raiz, e tufos de 1 px a cada 3 colunas
    cols=sorted(set(np.where(M)[1])); tip=cols[0]
    M2=M.copy()
    for x in cols:
        if x>raiz-3: continue
        b=np.where(M[:,x])[0].max()
        if b+1<H: M2[b+1,x]=True
        if (x-tip)%4 in (1,2) and b+2<H and x<raiz-4: M2[b+2,x]=True   # tufos de 2 px
    # tufo na ponta
    t=np.where(M[:,tip])[0]
    if tip>0:
        for y in range(t.min()+1,t.max()): M2[y,tip-1]=True   # ponta arredondada e mais cheia
    # raiz entra 2 px por baixo do corpo, pra não ficar vão entre rabo e quadril
    r=np.where(M[:,raiz])[0]
    for y in range(r.min(),r.max()+1):
        for dx in (1,2):
            if raiz+dx<W: M2[y,raiz+dx]=True
    M=M2
    for y,x in zip(*np.where(M)):
        borda=any(not(0<=y+a<H and 0<=x+b<W) or not M[y+a,x+b] for a,b in((1,0),(-1,0),(0,1),(0,-1)))
        g[y,x]='d' if borda else 'R'
    # sombra embaixo e um risco de pelo no meio
    for y in range(H-1):
        for x in range(W):
            if g[y,x]=='R' and g[y+1,x]=='d' and x<raiz-1: g[y,x]='k'
    return g

def montar(body,off,s,modo='aberto',ear_dy=0,tail=None):
    """ear_dy: quanto a parte de baixo das orelhas fica deslocada em relação à cabeça (atraso)"""
    y0=37+off
    out=np.full((H,W),'.',dtype='<U1')
    cab=np.full((H,W),'.',dtype='<U1'); atras=np.zeros((H,W),bool)
    for y in range(H):
        sy=y-off
        if 0<=sy<H: cab[y]=CAB[sy]; atras[y]=ATRAS[sy]
    cab=olhos(cab,modo,off)
    if ear_dy:
        orel=np.zeros((H,W),bool)
        for y in range(H):
            sy=y-off
            if 0<=sy<H: orel[y]=OREL[sy]
        cab2=cab.copy(); at2=atras.copy()
        cab2[orel]='.'; at2[orel]=False
        y_seam=min(np.where(orel)[0])
        for y,x in zip(*np.where(orel)):
            for Y in ((y+ear_dy,y) if y==y_seam else (y+ear_dy,)):
                if 0<=Y<H and cab2[Y,x]=='.': cab2[Y,x]=cab[y,x]; at2[Y,x]=atras[y,x]
        cab,atras=cab2,at2
    # 1) orelha de trás (abaixo do queixo)
    for y,x in zip(*np.where(atras&(cab!='.'))): out[y,x]=cab[y,x]
    # 2) rabo
    r=rabo(off,s) if tail is None else tail
    for y,x in zip(*np.where(r!='.')): out[y,x]=r[y,x]
    # 3) corpo
    for y,x in zip(*np.where(body!='.')): out[y,x]=body[y,x]
    # 4) pescoço: fecha o vão entre o queixo e o corpo
    for x in range(W):
        if body[y0,x]=='.': continue
        y=y0-1
        while y>=0 and cab[y,x]=='.':
            out[y,x]='d' if body[y0,x]=='d' else 'W'; y-=1
    # 5) cabeça e orelha da frente
    for y,x in zip(*np.where((~atras)&(cab!='.'))): out[y,x]=cab[y,x]
    # 6) orelha atrasada pode abrir fresta de 1 px: fecha com a cor de cima
    if ear_dy:
        for y in range(1,y0+8):
            for x in range(W):
                if out[y,x]=='.' and out[y-1,x]!='.' and y+1<H and out[y+1,x]!='.' and cab[y-1,x]!='.':
                    out[y,x]=out[y-1,x]
    return out
def img(m):
    a=np.zeros((H,W,4),np.uint8)
    for y,x in zip(*np.where(m!='.')): a[y,x]=(*PAL[m[y,x]],255)
    return Image.fromarray(a)
