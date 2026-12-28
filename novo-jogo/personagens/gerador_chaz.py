from PIL import Image
import math
W=H=32
PAL={
 'A':(46,78,212),   # azul principal
 'L':(104,138,240), # luz
 'a':(34,54,166),   # sombra
 'd':(24,34,112),   # sombra funda / costura
 'Y':(244,236,204), # branco do olho
 'I':(132,82,196),  # íris roxa
 'Q':(52,30,78),    # pupila
 'G':(255,255,255), # brilho do olho
 'N':(20,22,48),    # nariz/boca
 'm':(226,108,120), # boca rosa
 'T':(206,218,248), # número 3
}
NO_OUTLINE=set('G')
GROUND=29
def blank(): return [['.']*W for _ in range(H)]
def px(g,x,y,ch):
    if 0<=y<H and 0<=x<W: g[y][x]=ch
def ell(g,cx,cy,rx,ry,ch,only=None):
    for y in range(H):
        for x in range(W):
            if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1:
                if only is None or g[y][x] in only: g[y][x]=ch

def span(g,y,x0,x1,ch):
    for x in range(x0,x1+1): px(g,x,y,ch)
def head(g,oy):
    sk={4:(12,20),5:(10,22),6:(9,23),7:(8,24),8:(8,24),9:(8,25),10:(8,25),11:(8,25),
        12:(8,25),13:(8,25),14:(8,25),15:(9,24),16:(10,23),17:(12,21)}
    for y,(a,b) in sk.items():
        for x in range(a,b+1):
            px(g,x,y+oy,'a' if (x<12 or y>=15) else 'A')
    for (x,y) in [(16,2),(16,3),(17,3),(15,3)]: px(g,x,y+oy,'A')
    px(g,16,2+oy,'L')
    # asinha de pelo
    for (x,y) in [(6,6),(4,7),(5,7),(6,7),(7,7),(5,8),(6,8),(7,8),(4,9),(5,9),(6,9),(7,9),(6,10),(7,10)]:
        px(g,x,y+oy,'A')
    for (x,y) in [(5,7),(4,9)]: px(g,x,y+oy,'L')
    for (x,y) in [(6,10),(7,10),(7,9)]: px(g,x,y+oy,'a')
    # franja/brilho
    for (x,y) in [(17,5),(18,5),(19,6),(20,6),(21,7),(22,8),(18,7)]: px(g,x,y+oy,'L')
    # orelha caída
    ear={5:(13,16),6:(12,16)}
    for y in range(7,16): ear[y]=(10,16)
    ear.update({16:(9,15),17:(9,15),18:(9,15),19:(10,15),20:(11,14)})
    for y,(a,b) in ear.items():
        for x in range(a,b+1): px(g,x,y+oy,'A')
        px(g,b,y+oy,'a')
    for (x,y) in [(13,7),(12,8),(12,9),(11,10),(11,11),(11,12)]: px(g,x,y+oy,'L')
    for x in range(11,15): px(g,x,20+oy,'a')
    px(g,9,18+oy,'a'); px(g,10,19+oy,'a')
    # olho
    eye={9:(20,22),10:(19,23),11:(19,23),12:(19,23),13:(20,22)}
    for y,(a,b) in eye.items(): span(g,y+oy,a,b,'Y')
    for (x,y) in [(21,10),(22,10),(21,11),(22,11),(21,12),(22,12)]: px(g,x,y+oy,'I')
    px(g,22,11+oy,'Q'); px(g,21,10+oy,'G')
    span(g,8+oy,20,22,'a')
    # nariz e boca
    px(g,25,13+oy,'N'); px(g,25,12+oy,'A')
    px(g,22,15+oy,'N'); px(g,23,15+oy,'m'); px(g,24,14+oy,'N')

def body(g,oy,arm_dx=0):
    rows={18:(15,19),19:(14,20),20:(14,20),21:(14,20),22:(14,20),23:(14,20),24:(14,19),25:(14,19)}
    for y,(a,b) in rows.items():
        for x in range(a,b+1): px(g,x,y+oy,'a' if x<16 else 'A')
    for y in range(19,24): px(g,20,y+oy,'L')
    for (x,y) in [(18,20),(19,20),(20,20),(20,21),(19,22),(20,22),(20,23),(18,24),(19,24),(20,24)]: px(g,x,y+oy,'T')
    ax=15+arm_dx
    for y in range(19,24):
        px(g,ax-1,y+oy,'a'); px(g,ax,y+oy,'A'); px(g,ax+1,y+oy,'A')
    px(g,ax+1,19+oy,'L')
    for (x,y) in [(0,24),(1,24),(2,24),(0,25),(1,25),(2,25)]: px(g,ax+x,y+oy,'A')
    px(g,ax-1,24+oy,'a'); px(g,ax,25+oy,'a')

def tail(g,oy,wag):
    w=-1 if wag else 0
    pts=[(8,20+w),(10,20+w),(8,21+w),(9,21+w),(10,21+w),(11,21+w),(7,21+w),
         (9,22),(10,22),(11,22),(12,22),(13,22),(10,23),(11,23),(12,23),(13,23),(12,24),(13,24)]
    for (x,y) in pts: px(g,x,y+oy,'A')
    for (x,y) in [(8,20+w),(10,20+w),(7,21+w)]: px(g,x,y+oy,'L')
    for (x,y) in [(10,23),(12,24),(9,22)]: px(g,x,y+oy,'a')

def leg(g,top,hipx,footx,length,col,shade):
    for i in range(length):
        x=round(hipx+(footx-hipx)*i/max(1,length-1))
        px(g,x,top+i,col); px(g,x+1,top+i,col); px(g,x+2,top+i,shade)
def paw(g,x,y,col,shade):
    for i in range(5): px(g,x+i,y,col)
    px(g,x+4,y,shade); px(g,x+2,y,shade)

def frame(dy,legs,wag=0,arm_dx=0):
    g=blank()
    hip=26+dy
    tail(g,dy,wag)
    for (hx,fx,lift,col,sh) in legs:
        L=GROUND-hip-lift
        leg(g,hip,hx,fx,L,col,sh)
        paw(g,fx,GROUND-lift,col,sh)
    body(g,dy,arm_dx)
    head(g,dy)
    return g

def render(g):
    im=Image.new('RGBA',(W,H),(0,0,0,0))
    for y in range(H):
        for x in range(W):
            ch=g[y][x]
            if ch!='.': im.putpixel((x,y),PAL[ch]+(255,))
    out=im.copy()
    for y in range(H):
        for x in range(W):
            if g[y][x]!='.': continue
            nb=[]
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x+dx,y+dy
                if 0<=X<W and 0<=Y<H and g[Y][X]!='.' and g[Y][X] not in NO_OUTLINE:
                    nb.append(PAL[g[Y][X]])
            if nb:
                r=sum(c[0] for c in nb)//len(nb);gg=sum(c[1] for c in nb)//len(nb);b=sum(c[2] for c in nb)//len(nb)
                f=0.32
                out.putpixel((x,y),(int(r*f+30*(1-f)*0.6),int(gg*f+24*(1-f)*0.6),int(b*f+34*(1-f)*0.6),255))
    return out

idle=[render(frame(dy,[(13,12,0,'a','d'),(16,16,0,'A','a')],wag)) for dy,wag in [(0,0),(0,1),(1,1),(1,0)]]
cyc=[ (0,[(13,10,0,'a','d'),(16,19,0,'A','a')]),
      (-1,[(13,14,1,'a','d'),(16,16,0,'A','a')]),
      (0,[(13,18,0,'a','d'),(16,11,0,'A','a')]),
      (-1,[(13,13,0,'a','d'),(16,16,1,'A','a')]) ]
walk=[render(frame(dy,lg,i%2,arm_dx=[-1,0,1,0][i])) for i,(dy,lg) in enumerate(cyc)]

import sys
name=sys.argv[1] if len(sys.argv)>1 else 'cachorro_azul'
out='/mnt/project-files/novo-jogo/personagens/'
def sheet(fr):
    s=Image.new('RGBA',(W*len(fr),H),(0,0,0,0))
    for i,f in enumerate(fr): s.paste(f,(i*W,0))
    return s
sheet(idle).save(out+name+'_parado_32x32.png')
sheet(walk).save(out+name+'_andando_32x32.png')
S=8; bg=(58,62,66)
prev=Image.new('RGBA',(W*S*4+S*5,H*S*2+S*3),bg+(255,))
for row,fr in enumerate([idle,walk]):
    for i,f in enumerate(fr):
        x=S+i*(W*S+S); y=S+row*(H*S+S)
        for gx in range(W*S):
            for gy in range(S): prev.putpixel((x+gx,y+(GROUND+1)*S+gy),(40,43,46,255))
        prev.alpha_composite(f.resize((W*S,H*S),Image.NEAREST),(x,y))
prev.save(out+name+'_previa_8x.png')
gif=[]
for f in walk*3:
    c=Image.new('RGBA',(W*S,H*S),bg+(255,)); c.alpha_composite(f.resize((W*S,H*S),Image.NEAREST)); gif.append(c.convert('RGB'))
gif[0].save(out+name+'_andando_8x.gif',save_all=True,append_images=gif[1:],duration=160,loop=0)
print('ok')
