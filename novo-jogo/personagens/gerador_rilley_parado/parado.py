import numpy as np, math, pickle
from PIL import Image
import rilley as R1
from rilley import F, H, W, keep_main, cut_tail, head_off, to_img
from head2 import head_frame
HEAD=head_frame()
K=3
OFF=head_off(F[K]); Y0=37+OFF
def tail_s(s,off):
    # igual a rilley.tail_mask, mas com o balanço s passado direto
    orig=R1.math.sin
    R1.math.sin=lambda v: s
    try: return R1.tail_mask(0,off)
    finally: R1.math.sin=orig
def corpo_parado():
    body=keep_main(cut_tail(F[K],OFF),Y0); body[:Y0]='.'
    g=body.copy()
    paw={(y,x):g[y,x] for y in range(53,62) for x in range(22,35) if g[y,x] not in '.S'}
    out=g.copy(); out[53:64]='.'
    DX=-7; dark={'O':'S','S':'S','d':'d','Y':'S'}
    for (y,x),c in paw.items():
        if out[y,x+DX]=='.' or y>=53: out[y,x+DX]=dark[c]
    for (y,x),c in paw.items(): out[y,x]=c
    for x in range(19,22):
        if out[53,x]=='d' and out[52,x]=='S': out[53,x]='S'
    return out
BODY=corpo_parado()
# orelhas: tudo da cabeça acima da linha onde o crânio fica largo
def split_ears(hd):
    rows=[y for y in range(H) if (hd[y]!='.').any()]
    top=rows[0]
    # linha do crânio: primeira linha com mais de 26 px preenchidos
    sk=next(y for y in rows if (hd[y]!='.').sum()>26)
    ears=np.full_like(hd,'.'); rest=hd.copy()
    ears[top:sk]=hd[top:sk]; rest[top:sk]='.'
    return ears,rest,sk
EYES=[(slice(24,31),slice(20,35)),(slice(24,30),slice(36,44))]
def olhos(hd,modo):
    h=hd.copy()
    if modo=='aberto': return h
    for ys,xs in EYES:
        for x in range(xs.start,xs.stop):
            col=[y for y in range(ys.start,ys.stop) if h[y,x] in 'LB']
            if not col: continue
            lid=col[0]-1
            if modo=='meio':
                if h[lid,x]=='d': h[lid,x]='O'
                h[col[0],x]='d'
            else:
                if h[lid,x]=='d': h[lid,x]='O'
                for y in col: h[y,x]='O'
        if modo=='fechado':
            # cantos verticais do olho viram pele, fica só a linha de baixo
            for y in range(ys.start,ys.stop):
                for x in range(xs.start,xs.stop):
                    if h[y,x]=='d' and h[y+1,x]!='d' and h[y-1,x]=='O' and any(h[y,x+d]=='O' for d in(-1,1)) and y<ys.stop-2:
                        pass
    return h
def quadro(hdy,edy,s,modo):
    off=OFF+hdy
    out=tail_s(s,OFF)
    for y in range(H):
        for x in range(W):
            if BODY[y,x]!='.': out[y,x]=BODY[y,x]
    for (y,x) in [(Y0,21),(Y0,23),(Y0,24),(Y0,26),(Y0+1,22),(Y0+1,25)]:
        if out[y,x]!='.': out[y,x]='d'
    hd=np.full((H,W),'.',dtype='<U1')
    for y in range(H):
        sy=y-off
        if 0<=sy<H: hd[y]=HEAD[sy]
    hd=olhos(hd,modo)
    ears,rest,sk=split_ears(hd)
    for x in range(W):
        if BODY[Y0,x]=='.': continue
        y=Y0-1
        while y>=0 and hd[y,x]=='.':
            out[y,x]='d' if BODY[Y0,x]=='d' else 'S'; y-=1
    def paint(m,dy=0):
        for y in range(H):
            for x in range(W):
                if m[y,x]!='.' and 0<=y+dy<H: out[y+dy,x]=m[y,x]
    if edy<hdy: paint(ears,0)          # orelha ainda em cima: desenha também na posição nova
    paint(ears,edy-hdy)
    paint(rest,0)
    return out
N=16
HDY=[0,0,0,1,1,1,1,0, 0,0,0,1,1,1,1,0]
EDY=[0,0,0,0,1,1,1,1, 0,0,0,0,1,1,1,1]
T  =[0,.5,1,1.5,2,2,2,1.5, 1,.5,0,-.5,-1,-1,-1,-.5]
OLH=['aberto']*16; OLH[12]='meio'; OLH[13]='fechado'; OLH[14]='meio'
def frames():
    return [to_img(quadro(HDY[i],EDY[i],T[i],OLH[i])) for i in range(N)]
if __name__=='__main__':
    fr=frames()
    pickle.dump(fr,open('/home/user/rp/fr.pkl','wb'))
    S=6; BG=(58,62,66)
    pv=Image.new('RGB',(52*S*8+8*9,(64*S+8)*2+8),BG)
    for k,im in enumerate(fr):
        big=im.resize((52*S,64*S),Image.NEAREST); pv.paste(big,(8+(k%8)*(52*S+8),8+(k//8)*(64*S+8)),big)
    pv.save('/home/user/rp/pv.png'); print('ok', HEAD.shape)
