# Frankie correndo: corpo da corrida do Chaz (jogo/assets/sprites/chaz_correr.png) recolorido e afinado,
# cabeça/orelhas da #2 seguindo o deslocamento da cara de cada quadro (OFF do gerador do Rilley),
# orelhas compridas esticando pra trás no vento, rabo do próprio Chaz (preso no quadril) ruivo e fofo.
import sys, math, numpy as np
from PIL import Image
sys.path.insert(0,'/mnt/project-files/novo-jogo/personagens/gerador_rilley_correr')
from ld import load
from tail import tail_comp, OFF
from base import *

RUN=load(P+'jogo/assets/sprites/chaz_correr.png')

def cut(m,dy):
    """igual ao do Rilley: tira a cauda do Chaz da corrida"""
    m=m.copy(); T=tail_comp(m,dy); y0=37+dy
    fill=lambda Y,X: 0<=Y<H and 0<=X<W and m[Y,X] in 'OSY' and (Y,X) not in T
    rm=set(T)
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x] in 'dS' and (y,x) not in T and any((y+a,x+b) in T for a in(-1,0,1) for b in(-1,0,1)):
                if not any(fill(y+a,x+b) for a,b in((1,0),(-1,0),(0,1),(0,-1))): rm.add((y,x))
    for p in rm: m[p]='.'
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x] in 'OS' and any(0<=y+a<H and 0<=x+b<W and m[y+a,x+b]=='.' for a,b in((1,0),(-1,0),(0,1),(0,-1))): m[y,x]='d'
    for y in range(y0-3,H):
        for x in range(W):
            if m[y,x]=='d' and sum(1 for a in(-1,0,1) for b in(-1,0,1) if (a or b) and 0<=y+a<H and 0<=x+b<W and m[y+a,x+b]!='.')<=1: m[y,x]='.'
    return m

def corpo_run(c,dy,afinar=1):
    y0=37+dy
    b=keep_main(c.copy(),y0); b[:y0]='.'
    ys,xs=np.where(b=='Y')
    for _ in range(afinar): b=costura(b,y0)
    yy,xx=np.where(b=='Y')
    out=np.full((H,W),'.',dtype='<U1')
    for y,x in zip(*np.where(b!='.')): out[y,x]=REC[b[y,x]]
    # asinha: canto ancorado no lado direito do 3 (nos quadros em que o 3 some em parte, a asa some junto)
    if len(xx)>=6:
        mx,my=xx.min()-1,yy.min()
        for a,row in enumerate(ASA):
            for bb,v in enumerate(row):
                Y,X=my+a,mx+bb
                if v in 'ab' and 0<=Y<H and 0<=X<W and out[Y,X]=='W': out[Y,X]=v
    return out

# vento v2: orelha de trás esvoaça pra trás e pra cima em onda; orelha da frente levanta e abre
ABRE =[4,6,7,5,4,6,7,5]     # quanto a ponta da orelha de trás vai pra trás (px)
LEVA =[2,3,4,3,2,3,4,3]     # quanto a ponta sobe (px)
ONDA =[0,1,0,-1,0,1,0,-1]   # fase da onda ao longo da orelha
SOBE =[1,2,2,1,1,2,2,1]     # orelha da frente
OREL_E=np.zeros((H,W),bool); OREL_D=np.zeros((H,W),bool)
for y,x in zip(*np.where(OREL)):
    (OREL_E if x<=24+DX else OREL_D)[y,x]=True
HEAD_BOT=34   # abaixo disso a orelha de trás fica solta (não encosta na bochecha)

def _resample(row,arow,xa,xb,na,nb):
    """leva o trecho [xa,xb] pra [na,nb] (vizinho mais próximo)"""
    o=np.full(W,'.',dtype='<U1'); oa=np.zeros(W,bool)
    for X in range(max(0,na),min(W-1,nb)+1):
        sx=xa if nb==na else int(round(xa+(X-na)*(xb-xa)/(nb-na)))
        o[X]=row[sx]; oa[X]=arow[sx]
    return o,oa

def cabeca_vento(k):
    g=CAB.copy(); at=ATRAS.copy()
    ys=np.where(OREL_E.any(1))[0]; top,bot=ys.min(),ys.max()
    A,L=ABRE[k],LEVA[k]
    def ny(y):
        u=max(0,(y-(top+6))/(bot-(top+6)))
        return y-L*u*u
    # 1) cada linha da orelha estica/desliza pra trás
    EL=np.full((H,W),'.',dtype='<U1'); EA=np.zeros((H,W),bool)
    for y in ys:
        xs=np.where(OREL_E[y])[0]; xa,xb=xs.min(),xs.max()
        t=(y-top)/(bot-top)
        e_out=A*t**1.15
        yl=ny(y)
        e_in=0 if yl<=HEAD_BOT+1.5 else A*0.8*min(1,(yl-HEAD_BOT-1.5)/(bot-L-HEAD_BOT-1.5))
        w=0.9*math.sin(2*math.pi*(t*1.3)+ONDA[k]*math.pi/2)*t if t>0.35 else 0
        na=int(round(xa-e_out+w)); nb=int(round(xb-e_in+w))
        na=max(1,na)
        if nb-na<2: nb=na+2
        EL[y],EA[y]=_resample(CAB[y],ATRAS[y],xa,xb,na,nb)
    # 2) parte de baixo sobe (curva): linha y vai pra y-L*u²
    g[OREL_E]='.'; at[OREL_E]=False
    # restos de traço da nuca que ficavam escondidos embaixo da orelha
    for y in range(HEAD_BOT+3,H):
        for x in range(0,19):
            if not OREL_E[y,x]: g[y,x]='.'; at[y,x]=False
    for Y in range(top,bot+1):
        # acha a linha de origem que cai em Y (mais baixa ganha: fica por cima)
        src=[y for y in ys if int(round(ny(y)))==Y]
        for y in src:
            m=EL[y]!='.'
            g[Y,m]=EL[y][m]; at[Y,m]=EA[y][m]
    # buracos de 1 linha que a compressão abriu
    for Y in range(top+1,bot):
        for X in range(W):
            if g[Y,X]=='.' and g[Y-1,X]!='.' and g[Y+1,X]!='.' and X<=24+DX: g[Y,X]=g[Y+1,X]; at[Y,X]=at[Y+1,X]
    for Y in range(top,HEAD_BOT+3):
        xs=[X for X in range(0,26) if g[Y,X]!='.']
        for X in range(0,25):
            if g[Y,X]=='.' and any(g[Y,x2]!='.' for x2 in range(max(0,X-3),X)) and any(g[Y,x2]!='.' for x2 in range(X+1,min(W,X+4))):
                if any(OREL_E[Y,x2] for x2 in range(max(0,X-3),X+1)) or Y<=HEAD_BOT:
                    g[Y,X]='R'
    # 3) orelha da frente sobe SOBE px e a ponta abre 1 px pra fora nos passos fortes
    s=SOBE[k]
    g2=g.copy(); a2=at.copy(); g2[OREL_D]='.'; a2[OREL_D]=False
    yd=np.where(OREL_D.any(1))[0]; ytop,ybot=yd.min(),yd.max()
    for y,x in zip(*np.where(OREL_D)):
        tt=(y-ytop)/(ybot-ytop)
        X=x
        for Y in range(y-s,(y if y==ytop else y-s)+1):
            if 0<=Y<H and 0<=X<W and g2[Y,X]=='.': g2[Y,X]=g[y,x]; a2[Y,X]=at[y,x]
    return g2,a2

RAIZ=(19,49)   # quadril no quadro 0 da corrida (anda junto com OFF)
def rabo_vento(k,dx,dy,bend=0.0,rs=1.0):
    """rabo grosso e fofo saindo do quadril, esticado pra trás, ondulando no ritmo do passo"""
    ph=2*math.pi*k/8
    bx,by=RAIZ[0]+dx,RAIZ[1]+dy
    def wv(i,amp): return amp*math.sin(ph-i*0.9)
    P=[(bx+1,by-1),(bx-3,by-1.5+wv(1,.4)),(bx-7,by-2.5+wv(2,1.2)),(bx-11,by-3.2+wv(3,2.0)),(bx-14.5,by-3.5+wv(4,2.6))]
    P=[(max(x,3.5),y) for x,y in P]
    Q=[P[0]]+P+[P[-1]]; pts=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,12,endpoint=False):
            p0,p1,p2,p3=[np.array(Q[j]) for j in (i-1,i,i+1,i+2)]
            pts.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    pts.append(np.array(P[-1])); n=len(pts)
    M=np.zeros((H,W),bool)
    for i,(x,y) in enumerate(pts):
        u=i/(n-1); y=y+bend*u**1.4; r=(2.7+1.2*math.sin(math.pi*min(1,u*1.1)))*(1 if u<0.25 else rs)
        for yy in range(int(y-r)-1,int(y+r)+2):
            for xx in range(int(x-r)-1,int(x+r)+2):
                if 0<=yy<H and 0<=xx<W and (xx+.5-x)**2+(yy+.5-y)**2<=r*r: M[yy,xx]=True
    cols=sorted(set(np.where(M)[1])); tip=cols[0]
    M2=M.copy()
    for x in cols:
        if x>bx-4: continue
        b=np.where(M[:,x])[0].max()
        if (x-tip+k)%4 in (0,1) and b+1<H: M2[b+1,x]=True
    t=np.where(M[:,tip])[0]
    for j,y in enumerate(range(t.min(),t.max()+1)):
        if j%2==0 and tip-1>=0: M2[y,tip-1]=True
    M=M2
    g=np.full((H,W),'.',dtype='<U1')
    for y,x in zip(*np.where(M)):
        borda=any(not(0<=y+a<H and 0<=x+b<W) or not M[y+a,x+b] for a,b in((1,0),(-1,0),(0,1),(0,-1)))
        g[y,x]='d' if borda else 'R'
    for y in range(H-1):
        for x in range(W):
            if g[y,x]=='R' and g[y+1,x]=='d': g[y,x]='k'
    return g,bx

def melhor_rabo(k,dx,dy,cab,body):
    """rabo fica atrás da perna: entre as curvas possíveis, a que mais aparece
    sem encostar na orelha (1 px de folga) e sem a ponta sumir atrás da perna"""
    orelha=np.zeros((H,W),bool); orelha[:, :22]=(cab[:, :22]!='.')
    perto=orelha.copy()
    for a in (-1,0,1):
        for b in (-1,0,1): perto|=np.roll(np.roll(orelha,a,0),b,1)
    corpo=body!='.'
    best=None
    for rs in (1.0,0.85,0.72):
        for bend in np.arange(-7,4.5,0.5):
            t,bx=rabo_vento(k,dx,dy,bend,rs)
            m=t!='.'
            vis=(m&~corpo).sum(); toca=(m&perto).sum()
            ponta=m[:, :bx-8]&~corpo[:, :bx-8]
            sc=vis-25*toca+0.6*ponta.sum()+3*rs-0.3*abs(bend)
            if best is None or sc>best[0]: best=(sc,t,bx,bend,rs,vis,toca)
    return best[1],best[2]

def montar_run(k):
    dx,dy=OFF[k]; y0=37+dy
    c=RUN[k]; ct=cut(c,dy)
    body=corpo_run(ct,dy)
    cg,ca=cabeca_vento(k)
    cab=np.full((H,W),'.',dtype='<U1'); atras=np.zeros((H,W),bool)
    for y in range(H):
        for x in range(W):
            sy,sx=y-dy,x-dx
            if 0<=sy<H and 0<=sx<W: cab[y,x]=cg[sy,sx]; atras[y,x]=ca[sy,sx]
    tail,bx=melhor_rabo(k,dx,dy,cab,body)
    out=np.full((H,W),'.',dtype='<U1')
    for y,x in zip(*np.where(atras&(cab!='.'))): out[y,x]=cab[y,x]
    for y,x in zip(*np.where(tail!='.')): out[y,x]=tail[y,x]
    for y,x in zip(*np.where(body!='.')): out[y,x]=body[y,x]
    for x in range(W):
        if body[y0,x]=='.': continue
        y=y0-1
        while y>=0 and cab[y,x]=='.':
            out[y,x]='d' if body[y0,x]=='d' else 'W'; y-=1
    for y,x in zip(*np.where((~atras)&(cab!='.'))): out[y,x]=cab[y,x]
    # fresta de 1 px que a orelha levantada pode abrir
    for y in range(1,y0+8):
        for x in range(W):
            if out[y,x]=='.' and out[y-1,x]!='.' and y+1<H and out[y+1,x]!='.' and cab[y-1,x]!='.':
                out[y,x]=out[y-1,x]
    return out

def quadros():
    return [montar_run(k) for k in range(8)]

if __name__=='__main__':
    D=sys.argv[1]
    R=quadros()
    sh=Image.new('RGBA',(W*8,H),(0,0,0,0))
    for i,m in enumerate(R): sh.paste(img(m),(i*W,0))
    sh.save(D+'frankie_correr_52x64.png'); print('ok')
