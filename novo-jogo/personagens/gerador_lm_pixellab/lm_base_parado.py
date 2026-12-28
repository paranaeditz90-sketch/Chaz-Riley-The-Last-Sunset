# LM base parado (pro PixelLab): corpo do Chaz parado q0 recolorido + cabeça do LM. Derivado de gerador_lm_v4/lm_v4.py.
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
ch=np.array(Image.open(P+'chaz_parado_52x64.png').convert('RGBA'))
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
    m,off,mk=compose(0)
    im=to_img(m)
    base=Image.new('RGBA',(64,64),(0,0,0,0)); base.paste(im,(6,0),im)
    base.save('/mnt/project-files/novo-jogo/pixellab_teste/lm/lm_base_codigo_64x64.png')
    base.resize((384,384),Image.NEAREST).save('/mnt/project-files/novo-jogo/pixellab_teste/lm/lm_base_codigo_6x.png')
    print(off,mk)
