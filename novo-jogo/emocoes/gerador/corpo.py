# corpo.py: poses novas montadas por codigo em cima dos quadros oficiais (agachar, esticar, braco novo)
import math
from PIL import Image
S='/mnt/project-files/novo-jogo/jogo/assets/sprites/'
def quadro(nome,tipo,i):
    im=Image.open(S+f'{nome}_{tipo}.png').convert('RGBA'); return im.crop((i*52,0,i*52+52,64))
def agachar(fr, y0=49, n=3):
    # tira n linhas a partir de y0 (barriga/coxa) e desce o resto do corpo
    out=Image.new('RGBA',fr.size,(0,0,0,0))
    out.paste(fr.crop((0,y0+n,52,64)),(0,y0+n))
    out.paste(fr.crop((0,0,52,y0)),(0,n))
    return out
def esticar(fr, y0=46, n=1):
    # repete n linhas em y0 e sobe a parte de cima
    out=Image.new('RGBA',fr.size,(0,0,0,0))
    out.paste(fr.crop((0,y0,52,64)),(0,y0))
    for k in range(n): out.paste(fr.crop((0,y0,52,y0+1)),(0,y0-1-k))
    out.paste(fr.crop((0,n,52,y0)),(0,0))
    return out
def cores_braco(fr, contorno):
    cont={}
    for y in range(40,45):
        for x in range(33,37):
            p=fr.getpixel((x,y))
            if p[3] and p[:3]!=contorno: cont[p[:3]]=cont.get(p[:3],0)+1
    return max(cont,key=cont.get)
def tirar_braco(fr, contorno, dy=0):
    fr=fr.copy(); px=fr.load()
    arm=cores_braco(fr if dy==0 else fr, contorno)
    R=[(x,y) for y in range(36+dy,48+dy) for x in range(31,41)]
    for y in range(36+dy,48+dy):
        xs=[x for x in range(31,41) if px[x,y][3] and px[x,y][:3]==arm]
        if not xs: continue
        for x in range(min(xs),41):
            if px[x,y][3] and (px[x,y][:3]==arm or px[x,y][:3]==contorno): px[x,y]=(0,0,0,0)
    def corpo(x,y):
        p=px[x,y]; return p[3] and p[:3]!=contorno
    for _ in range(2):
        for (x,y) in R:
            p=px[x,y]
            if p[3] and p[:3]==contorno:
                viz=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]
                if not any(corpo(a,b) for a,b in viz if 0<=a<52 and 0<=b<64): px[x,y]=(0,0,0,0)
    # fecha o contorno do lado do tronco
    for y in range(36+dy,48+dy):
        for x in range(40,29,-1):
            if px[x,y][3]:
                if px[x,y][:3]!=contorno and not px[x+1,y][3]: px[x+1,y]=contorno+(255,)
                break
    return fr, arm
def braco(fr, ombro, mao, cor, contorno, raio=1.6):
    fr=fr.copy(); px=fr.load()
    (ax,ay),(bx,by)=ombro,mao
    def dist(x,y):
        vx,vy=bx-ax,by-ay; L=vx*vx+vy*vy
        t=max(0,min(1,((x-ax)*vx+(y-ay)*vy)/L)) if L else 0
        return math.hypot(x-(ax+t*vx),y-(ay+t*vy))
    novo={}
    for y in range(64):
        for x in range(52):
            d=dist(x,y); dm=math.hypot(x-bx,y-by)
            if d<=raio or dm<=raio+0.6: novo[(x,y)]='f'
            elif d<=raio+1.1 or dm<=raio+1.6: novo[(x,y)]='o'
    for (x,y),k in novo.items():
        if k=='o' and px[x,y][3] and px[x,y][:3]!=contorno and math.hypot(x-ax,y-ay)<2.5: continue
        px[x,y]=(cor if k=='f' else contorno)+(255,)
    return fr

def pegar_braco(fr, contorno, dy=0):
    # recorta o braco de tras (cor do braco + contorno colado nele)
    px=fr.load(); arm=cores_braco(fr,contorno)
    m=set()
    for y in range(36+dy,49+dy):
        for x in range(31,41):
            if px[x,y][3] and px[x,y][:3]==arm: m.add((x,y))
    borda=set()
    for (x,y) in m:
        for a in range(-1,2):
            for b in range(-1,2):
                q=(x+a,y+b)
                if q not in m and px[q][3] and px[q][:3]==contorno and q[0]>=x: borda.add(q)
    return {q:px[q] for q in m|borda}
def colar(fr, pecas, dx, dy, rot=0):
    fr=fr.copy(); px=fr.load()
    if rot:
        # gira em volta do ombro (menor y)
        oy=min(y for x,y in pecas); ox=min(x for x,y in pecas if y==oy)
        c,s=math.cos(rot),math.sin(rot); novo={}
        for (x,y),p in pecas.items():
            X=ox+(x-ox)*c-(y-oy)*s; Y=oy+(x-ox)*s+(y-oy)*c
            novo[(round(X),round(Y))]=p
        pecas=novo
    for (x,y),p in sorted(pecas.items(),key=lambda t: t[1][:3]!=(0,0,0)):
        X,Y=x+dx,y+dy
        if 0<=X<52 and 0<=Y<64: px[X,Y]=p
    return fr
def inclinar(fr, y_corte=49, dx=1):
    # empurra tudo acima do corte dx pixels pra frente (direita); cabeca mais
    out=Image.new('RGBA',fr.size,(0,0,0,0))
    out.paste(fr.crop((0,y_corte,52,64)),(0,y_corte))
    tronco=fr.crop((0,0,52,y_corte))
    out.alpha_composite(tronco,(dx,0))
    return out
