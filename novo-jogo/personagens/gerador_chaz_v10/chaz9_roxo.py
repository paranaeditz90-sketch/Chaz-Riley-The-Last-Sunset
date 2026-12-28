import pickle, numpy as np
from PIL import Image
ims=pickle.load(open('chaz8/ims.pkl','rb'))
O=(14,10,34); D=(22,14,84); S=(26,28,150); B=(40,48,218); I=(131,80,232)
def comp(mask):
    lab=np.zeros(mask.shape,int); n=0; H,W=mask.shape
    for y0 in range(H):
        for x0 in range(W):
            if mask[y0,x0] and not lab[y0,x0]:
                n+=1; st=[(y0,x0)]; lab[y0,x0]=n
                while st:
                    y,x=st.pop()
                    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                        yy,xx=y+dy,x+dx
                        if 0<=yy<H and 0<=xx<W and mask[yy,xx] and not lab[yy,xx]:
                            lab[yy,xx]=n; st.append((yy,xx))
    return lab,n
out=[]; marks=[]
for im in ims:
    a=np.array(im); H,W=a.shape[:2]
    rgb=[[tuple(a[y,x,:3]) if a[y,x,3] else None for x in range(W)] for y in range(H)]
    b=a.copy(); mk=np.zeros((H,W),int)   # 1 = virou contorno, 2 = virou azul
    for y in range(H):
        for x in range(W):
            if rgb[y][x]!=D: continue
            nb=[rgb[y+dy][x+dx] if 0<=y+dy<H and 0<=x+dx<W else None for dy in(-1,0,1) for dx in(-1,0,1) if dy or dx]
            vazio=any(rgb[y+dy][x+dx] is None if 0<=y+dy<H and 0<=x+dx<W else True for dy,dx in((1,0),(-1,0),(0,1),(0,-1)))
            nO=sum(p in (O,D) for p in nb)
            if vazio or nO>=3: b[y,x,:3]=O; mk[y,x]=1
            else: b[y,x,:3]=S; mk[y,x]=2
    # roxo da íris fora do olho (ex.: lados do nariz): pedaço pequeno vira azul
    mI=np.array([[rgb[y][x]==I for x in range(W)] for y in range(H)])
    lab,n=comp(mI)
    for c in range(1,n+1):
        if (lab==c).sum()<4:
            b[lab==c,:3]=B; mk[lab==c]=2
    out.append(Image.fromarray(b)); marks.append(mk)
print('trocados por quadro:',[int((m>0).sum()) for m in marks])
pickle.dump(out,open('chaz9/ims.pkl','wb'))
# antes/depois do 1º quadro, com marca nos pixels trocados
S_=10; CW,CH=ims[0].size; BG=(58,62,66)
def big(im,mk=None):
    f=Image.new('RGB',(CW*S_,CH*S_),BG); g=im.resize((CW*S_,CH*S_),Image.NEAREST); f.paste(g,(0,0),g)
    if mk is not None:
        for y,x in zip(*np.where(mk>0)):
            col=(255,60,60) if mk[y,x]==1 else (60,255,120)
            for t in range(S_):
                for e in (0,S_-1):
                    f.putpixel((x*S_+t,y*S_+e),col); f.putpixel((x*S_+e,y*S_+t),col)
    return f
for k in (0,):
    pv=Image.new('RGB',(CW*S_*3+40,CH*S_),(30,30,30))
    pv.paste(big(ims[k]),(0,0)); pv.paste(big(ims[k],marks[k]),(CW*S_+20,0)); pv.paste(big(out[k]),(2*(CW*S_+20),0))
    pv.save('/mnt/project-files/novo-jogo/personagens/chaz_v9_andar_roxo_antes_depois.png')
