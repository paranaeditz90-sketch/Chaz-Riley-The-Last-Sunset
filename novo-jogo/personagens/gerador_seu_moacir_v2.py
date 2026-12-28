from PIL import Image
W=H=32
PAL={
 'C':(92,96,104),'c':(66,69,77),
 'H':(200,196,190),'h':(150,146,140),
 'S':(232,186,156),'s':(198,146,122),
 'E':(42,35,40),
 'R':(160,72,64),'r':(118,50,48),
 'K':(120,92,70),'k':(90,66,52),'L':(146,114,86),
 'P':(72,76,90),'p':(54,57,70),
 'B':(52,44,44),
 'b':(222,150,138),'W':(236,232,222),'F':(224,122,58),'M':(185,182,176),
}
NO_OUTLINE=set('WFM')
# fill-only upper body, facing right (rows 0..)
UP=[
"...........CCCCCCCC",
".........cCCCCCCCCCCC",
".........cCCCCCCCCCCCC",
".........cccccccccccccccc",
".........HHhsssssssssss",
".........HHhSSSSSShhSSS",
".........HhsSSSSSSSESS",
".........HhssSSSSSSESSS",
".........HhsSSSSbbSSSSSs",
".........HhSSSSSSSHHHHHs",
".........hSSSSSSSSHhhhh",
"..........sSSSSSSSSSSs",
"...........ssssssssss",
"...........RRRRRRRRRRR",
"..........rRRRRRRRRRRr",
"..........RrKKKKKkLLLK",
"..........RrkKKKKkLLLL",
"..........rRkKKKKkKLLLSS",
"...........rkKKKKKkkLSSWWF",
"...........kkKKKKKKKKK",
"...........kkKKKKKKKKK",
"...........kkkKKKKKKKk",
]
def blank(): return [['.']*W for _ in range(H)]
def put(g,rows,dy,dx=0):
    for y,row in enumerate(rows):
        for x,ch in enumerate(row):
            if ch!='.':
                yy,xx=y+dy,x+dx
                if 0<=yy<H and 0<=xx<W: g[yy][xx]=ch
def px(g,x,y,ch):
    if 0<=y<H and 0<=x<W: g[y][x]=ch
def leg(g,top,hipx,footx,length,col,shade):
    # 2px wide leg from hip to foot, linear shift
    for i in range(length):
        x=round(hipx+(footx-hipx)*i/max(1,length-1))
        px(g,x,top+i,col); px(g,x+1,top+i,col); px(g,x+2,top+i,shade)
def shoe(g,x,y):
    for i in range(5): px(g,x+i,y,'B')
GROUND=29  # shoe row
def frame(dy_body, legs, smoke):
    g=blank()
    top=GROUND-len(UP)-4+dy_body   # body top row
    hip=top+len(UP)
    # legs first (behind coat)
    for (hx,fx,lift,col,sh) in legs:
        L=GROUND-hip-lift
        leg(g,hip,hx,fx,L,col,sh)
        shoe(g,fx,GROUND-lift)
    put(g,UP,top)
    for (x,y) in smoke: px(g,x,top+y,'M')
    return g
def render(g):
    im=Image.new('RGBA',(W,H),(0,0,0,0))
    for y in range(H):
        for x in range(W):
            ch=g[y][x]
            if ch!='.': im.putpixel((x,y),PAL[ch]+(255,))
    # soft colored outline
    out=im.copy()
    for y in range(H):
        for x in range(W):
            if g[y][x]!='.': continue
            nb=[]
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x+dx,y+dy
                if 0<=X<W and 0<=Y<H and g[Y][X] not in '.' and g[Y][X] not in NO_OUTLINE:
                    nb.append(PAL[g[Y][X]])
            if nb:
                r=sum(c[0] for c in nb)//len(nb);gg=sum(c[1] for c in nb)//len(nb);b=sum(c[2] for c in nb)//len(nb)
                f=0.32
                out.putpixel((x,y),(int(r*f+30*(1-f)*0.6),int(gg*f+24*(1-f)*0.6),int(b*f+34*(1-f)*0.6),255))
    return out
B='P';Sh='p'
idle=[]
for i,(dy,sm) in enumerate([(0,[(24,15),(25,13)]),(0,[(25,14),(24,12)]),(1,[(24,13),(25,11)]),(1,[(25,12),(24,10)])]):
    idle.append(render(frame(dy,[(12,11,0,'p','p'),(16,16,0,'P','p')],sm)))
walk=[]
cyc=[ (0,[(13,10,0,'p','p'),(16,19,0,'P','p')]),
      (-1,[(13,14,1,'p','p'),(16,16,0,'P','p')]),
      (0,[(13,18,0,'p','p'),(16,11,0,'P','p')]),
      (-1,[(13,13,0,'p','p'),(16,16,1,'P','p')]) ]
for dy,lg in cyc:
    walk.append(render(frame(dy,lg,[(24,14)])))
def sheet(frames):
    s=Image.new('RGBA',(W*len(frames),H),(0,0,0,0))
    for i,f in enumerate(frames): s.paste(f,(i*W,0))
    return s
out='/mnt/project-files/novo-jogo/personagens/'
sheet(idle).save(out+'seu_moacir_v2_parado_32x32.png')
sheet(walk).save(out+'seu_moacir_v2_andando_32x32.png')
# preview 8x
S=8
bg=(58,62,66)
prev=Image.new('RGBA',(W*S*4+S*5, H*S*2+S*3),bg+(255,))
for row,frames in enumerate([idle,walk]):
    for i,f in enumerate(frames):
        big=f.resize((W*S,H*S),Image.NEAREST)
        x=S+i*(W*S+S); y=S+row*(H*S+S)
        # ground line
        for gx in range(W*S):
            for gy in range(S):
                prev.putpixel((x+gx,y+(GROUND+1)*S+gy),(40,43,46,255))
        prev.alpha_composite(big,(x,y))
prev.save(out+'seu_moacir_v2_previa_8x.png')
# gif walk
gif=[]
for f in walk*3:
    c=Image.new('RGBA',(W*S,H*S),bg+(255,)); c.alpha_composite(f.resize((W*S,H*S),Image.NEAREST)); gif.append(c.convert('RGB'))
gif[0].save(out+'seu_moacir_v2_andando_8x.gif',save_all=True,append_images=gif[1:],duration=160,loop=0)
print('ok')
