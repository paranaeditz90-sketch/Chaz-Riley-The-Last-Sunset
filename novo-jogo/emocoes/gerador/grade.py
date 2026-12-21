# grade.py: amplia um recorte com grade e numeros de coordenada (pra desenhar pixel a pixel)
import sys
from PIL import Image, ImageDraw
def grade(im, x0,y0,x1,y1, s=16, saida=None):
    w,h=x1-x0,y1-y0
    out=Image.new('RGBA',((w+2)*s,(h+2)*s),(70,70,70,255))
    d=ImageDraw.Draw(out)
    for y in range(h):
        for x in range(w):
            p=im.getpixel((x0+x,y0+y))
            if p[3]: d.rectangle([(x+1)*s,(y+1)*s,(x+2)*s-1,(y+2)*s-1],fill=p)
    for x in range(w+1): d.line([((x+1)*s,s),((x+1)*s,(h+1)*s)],fill=(110,110,110),width=1)
    for y in range(h+1): d.line([(s,(y+1)*s),((w+1)*s,(y+1)*s)],fill=(110,110,110),width=1)
    for x in range(w): d.text(((x+1)*s+2,2),str((x0+x)%100),fill=(255,255,0))
    for y in range(h): d.text((1,(y+1)*s+3),str(y0+y),fill=(255,255,0))
    if saida: out.save(saida)
    return out
if __name__=='__main__':
    f=sys.argv[1]; q=int(sys.argv[2]); x0,y0,x1,y1=map(int,sys.argv[3:7])
    im=Image.open(f).convert('RGBA').crop((q*52,0,q*52+52,64))
    grade(im,x0,y0,x1,y1,saida=sys.argv[7])
