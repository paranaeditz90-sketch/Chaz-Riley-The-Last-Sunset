# Corta a grade 192x64 do PixelLab em NPCs 52x64 (pes no chao y=62, como o elenco) e tira pixel solto.
import sys
from PIL import Image
src, nomes, outdir = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
im=Image.open(src).convert('RGBA')
# alfa binario
px=im.load()
for y in range(im.height):
    for x in range(im.width):
        r,g,b,a=px[x,y]; px[x,y]=(r,g,b,255) if a>=128 else (0,0,0,0)
def solto(c):
    p=c.load(); W,H=c.size
    for y in range(H):
        for x in range(W):
            if p[x,y][3] and not any(0<=x+dx<W and 0<=y+dy<H and p[x+dx,y+dy][3] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
                p[x,y]=(0,0,0,0)
for i,n in enumerate(nomes):
    c=im.crop((64*i,0,64*i+64,64)); solto(c)
    bb=c.getbbox(); s=c.crop(bb)
    w,h=s.size
    out=Image.new('RGBA',(52,64),(0,0,0,0))
    x=max(0,(52-w)//2) if w<=52 else 0
    if w>52: s=s.crop(((w-52)//2,0,(w-52)//2+52,h))
    out.paste(s,(x,62-h))
    out.save(f'{outdir}/{n}_parado.png'); print(n,bb,s.size)
