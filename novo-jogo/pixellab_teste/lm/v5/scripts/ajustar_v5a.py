# Ajusta o v5a do PixelLab: tira o peito rosa cheio, desenha nuvem só contornada, apaga a listra rosa forte.
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); px = im.load()
FUR=(69,42,52,255); FURL=(84,55,66,255); STREAK=(96,66,80,255); PINK=(238,186,214,255)
def pinkish(p): return p[3] and p[0]>140 and p[0]>p[2]+20
# listra da testa (y<34) -> marrom mais claro, chest (y>=34) -> pelo
patch=[]
for y in range(im.height):
  for x in range(im.width):
    p=px[x,y]
    if pinkish(p):
      if y<34: px[x,y]=STREAK
      else: px[x,y]=FUR; patch.append((x,y))
xs=[x for x,_ in patch]; ys=[y for _,y in patch]
print('patch', min(xs),max(xs),min(ys),max(ys))
cx=(min(xs)+max(xs))//2; cy=(min(ys)+max(ys))//2
CLOUD=["..XX...",
       ".X..XX.",
       "X.....X",
       "X.....X",
       ".XXXXX."]
ox=cx-3; oy=cy-3
for j,row in enumerate(CLOUD):
  for i,c in enumerate(row):
    if c=='X' and px[ox+i,oy+j][3]: px[ox+i,oy+j]=PINK
im.save(dst)
