# offsets.py: acha, em cada quadro de cada folha, quanto a cara andou em relacao ao parado quadro 0
from PIL import Image
import os
N=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))+'/'   # novo-jogo/
S=N+'jogo/assets/sprites/'
CAIXA={'chaz':(22,22,45,35),'rilley':(21,23,44,33),'frankie':(19,22,44,35),'lm':(24,22,46,35)}
def quadro(im,i): return im.crop((i*52,0,i*52+52,64))
def achar(ref,fr,caixa,r=4):
    x0,y0,x1,y1=caixa
    melhor=None
    for dy in range(-r,r+1):
        for dx in range(-r,r+1):
            erro=0
            for y in range(y0,y1):
                for x in range(x0,x1):
                    a=ref.getpixel((x,y)); X,Y=x+dx,y+dy
                    b=fr.getpixel((X,Y)) if 0<=X<52 and 0<=Y<64 else (0,0,0,0)
                    if a[:3]!=b[:3] or (a[3]>0)!=(b[3]>0): erro+=1
            if melhor is None or erro<melhor[0]: melhor=(erro,dx,dy)
    return melhor
def todos():
    res={}
    for n in CAIXA:
        ref=quadro(Image.open(S+n+'_parado.png').convert('RGBA'),0)
        for k in ['parado','andar','correr']:
            im=Image.open(S+f'{n}_{k}.png').convert('RGBA')
            res[(n,k)]=[achar(ref,quadro(im,i),CAIXA[n]) for i in range(im.width//52)]
    return res
if __name__=='__main__':
    for key,v in todos().items(): print(key,v)
