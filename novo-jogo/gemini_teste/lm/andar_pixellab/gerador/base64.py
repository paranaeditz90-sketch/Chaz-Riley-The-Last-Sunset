import numpy as np
from PIL import Image
from collections import deque
src='/mnt/project-files/novo-jogo/gemini_teste/lm/parado/lm_gemini_parado_final_bruto.jpg'
a=np.asarray(Image.open(src).convert('RGB')).astype(float)
s,ox,oy=16.2,10,5
N=63
g=np.zeros((N,N,3))
for i in range(N):
  for j in range(N):
    y=oy+s*i+s/2; x=ox+s*j+s/2
    y0,y1=int(y-4),int(y+4); x0,x1=int(x-4),int(x+4)
    patch=a[max(0,y0):min(1024,y1), max(0,x0):min(1024,x1)].reshape(-1,3)
    g[i,j]=np.median(patch,axis=0) if len(patch) else 0
g=g.round().astype(int)
np.save('/tmp/lm/grid.npy',g)
Image.fromarray(g.astype(np.uint8)).resize((N*12,N*12),Image.NEAREST).save('/tmp/lm/grid12.png')
print(g[0,0],g[N-1,N-1],g[N//2,0])
