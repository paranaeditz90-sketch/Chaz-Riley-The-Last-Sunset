import numpy as np
from PIL import Image
from collections import deque
g=np.load('/tmp/lm/grid.npy').astype(int)
N=63
G=np.zeros((64,64,3),int); G[:]=(42,31,40); G[:N,:N]=g
bg=np.array([42,31,40])
d=np.abs(G-bg).sum(2)
mask=np.zeros((64,64),bool)  # True = background
q=deque([(y,x) for y in range(64) for x in (0,63)]+[(y,x) for x in range(64) for y in (0,63)])
while q:
  y,x=q.popleft()
  if mask[y,x] or d[y,x]>12: continue
  mask[y,x]=True
  for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
    yy,xx=y+dy,x+dx
    if 0<=yy<64 and 0<=xx<64 and not mask[yy,xx]: q.append((yy,xx))
# leftover bg-like isolated pixels touching bg region more than half -> bg
fg=~mask
pix=G[fg].astype(float)
# kmeans
rng=np.random.default_rng(0)
K=16
cent=[pix[rng.integers(len(pix))]]
for _ in range(K-1):
  dd=np.min(((pix[:,None,:]-np.array(cent)[None])**2).sum(2),1)
  cent.append(pix[dd.argmax()])
cent=np.array(cent)
for it in range(50):
  lab=((pix[:,None,:]-cent[None])**2).sum(2).argmin(1)
  for k in range(K):
    if (lab==k).any(): cent[k]=pix[lab==k].mean(0)
cent=cent.round().astype(int)
out=np.zeros((64,64,4),np.uint8)
out[fg,:3]=cent[lab]; out[fg,3]=255
for k in range(K): print(k,cent[k],(lab==k).sum())
Image.fromarray(out).save('/tmp/lm/base_k.png')
bgv=np.zeros((64,64,4),np.uint8); bgv[:]=(120,200,120,255)
im=Image.alpha_composite(Image.fromarray(bgv),Image.fromarray(out))
im.resize((640,640),Image.NEAREST).save('/tmp/lm/base_k10.png')
