# LM v4 andando: movimento do Chaz v10 (andar oficial) com a cabeça do LM.
#  - corpo, pernas, braços e cauda: Chaz v10 recolorido pra paleta do LM (perna de trás já vem em sombra);
#  - o "3" do peito sai e entra a nuvem rosa do LM, acompanhando o peito do Chaz em cada quadro;
#  - cabeça: a do LM v2 quadro 1 (= v1), subindo e descendo junto com a cabeça do Chaz.
# uso: python3 lm_v4.py [pasta_saida]
import sys, numpy as np
from PIL import Image
P='/mnt/project-files/novo-jogo/personagens/'
OUT=sys.argv[1] if len(sys.argv)>1 else P
CW,CH=52,64
# --- Chaz v10 em letras ---
ch=np.array(Image.open(P+'chaz_v10_andar_52x64.png').convert('RGBA'))
CCOL={(40,48,218):'O',(14,10,34):'d',(26,28,150):'S',(131,80,232):'B',(242,226,232):'L',(238,232,200):'Y'}
def chaz(k):
    f=ch[:,k*CW:(k+1)*CW]; m=np.full((CH,CW),'.',dtype='<U1')
    for y in range(CH):
        for x in range(CW):
            if f[y,x,3]: m[y,x]=CCOL[tuple(int(v) for v in f[y,x,:3])]
    return m
# --- cabeça do LM (v2 quadro 1), em letras do LM ---
LPAL={'O':(16,8,14),'D':(50,21,40),'S':(72,34,57),'B':(101,52,79),'L':(133,77,108),
      'Y':(240,204,224),'I':(168,96,176),'P':(238,186,214)}
inv={v:k for k,v in LPAL.items()}
lm=np.array(Image.open(P+'lm_v2_andar_52x64.png').convert('RGBA'))[:,0:CW]
LM=np.full((CH,CW),'.',dtype='<U1')
for y in range(CH):
    for x in range(CW):
        if lm[y,x,3]: LM[y,x]=inv[tuple(int(v) for v in lm[y,x,:3])]
CHIN=37                      # linha do contorno do queixo do LM (cabeça do Chaz termina na 36)
HEAD=np.full((CH,CW),'.',dtype='<U1')
HEAD[:CHIN+1]=LM[:CHIN+1]
HEAD[CHIN+1:CHIN+4,:20]=LM[CHIN+1:CHIN+4,:20]   # pontinha da orelha que desce abaixo do queixo
MARCA=[".PPPP.","P...P.",".P.PP.","P...P.","P....P",".PPPP."]
REC={'O':'B','S':'S','d':'O','Y':'B','L':'B','B':'B'}   # Chaz -> LM
def head_off(m):
    return min(y for y in range(CH) if (m[y]!='.').any())-3
def compose(k):
    c=chaz(k); off=head_off(c); y0=37+off
    out=np.full((CH,CW),'.',dtype='<U1')
    ys,xs=np.where(c=='Y'); ys,xs=ys[ys>=y0],xs[ys>=y0]   # o "3" do peito
    my,mx=ys.min()+1,xs.min()-1
    for y in range(y0,CH):
        for x in range(CW):
            if c[y,x]!='.': out[y,x]=REC[c[y,x]]
    for dy,row in enumerate(MARCA):
        for dx,v in enumerate(row):
            if v=='P': out[my+dy,mx+dx]='P'
    for y in range(CH):
        sy=y-off
        if 0<=sy<CH:
            for x in range(CW):
                if HEAD[sy,x]!='.': out[y,x]=HEAD[sy,x]
    return out,off,(mx,my)
def to_img(m):
    a=np.zeros((CH,CW,4),np.uint8)
    for y,x in zip(*np.where(m!='.')): a[y,x]=(*LPAL[m[y,x]],255)
    return Image.fromarray(a)
if __name__=='__main__':
    R=[compose(k) for k in range(8)]
    print('sobe-desce da cabeça:',[r[1] for r in R],' marca (x,y):',[r[2] for r in R])
    ims=[to_img(r[0]) for r in R]
    BG=(58,62,66); S=6; NOME='lm_v4_andar'
    sh=Image.new('RGBA',(CW*8,CH),(0,0,0,0))
    for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
    sh.save(f'{OUT}{NOME}_{CW}x{CH}.png')
    pv=Image.new('RGB',(CW*S*4+8*5,(CH*S+8)*2+8),BG)
    for k,im in enumerate(ims):
        big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(CW*S+8),8+(k//4)*(CH*S+8)),big)
    pv.save(f'{OUT}{NOME}_previa_6x.png')
    fr=[]
    for im in ims:
        f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
        for x in range(CW*S):
            for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
        fr.append(f)
    fr[0].save(f'{OUT}{NOME}_6x.gif',save_all=True,append_images=fr[1:],duration=110,loop=0)
    # lado a lado com o Chaz v10
    chz=Image.open(P+'chaz_v10_andar_52x64.png').convert('RGBA')
    lado=[]
    for k,im in enumerate(ims):
        f=Image.new('RGB',(CW*S*2+24,CH*S),BG)
        for j,src in enumerate((chz.crop((k*CW,0,(k+1)*CW,CH)),im)):
            big=src.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(j*(CW*S+24),0),big)
        for x in range(f.width):
            for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
        lado.append(f)
    lado[0].save(f'{OUT}lm_v4_x_chaz_v10_andar_6x.gif',save_all=True,append_images=lado[1:],duration=110,loop=0)
    print('ok')
