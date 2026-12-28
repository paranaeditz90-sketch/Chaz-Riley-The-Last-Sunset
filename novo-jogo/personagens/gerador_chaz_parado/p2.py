import sys; sys.path.insert(0,'parado')
from base import *
g=tochars(ims[3]); H=len(g);W=len(g[0])
paw={(y,x):g[y][x] for y in range(53,62) for x in range(22,35) if g[y][x] not in '.S'}
out=[row[:] for row in g]
for y in range(53,64):
    for x in range(W): out[y][x]='.'
DX=int(sys.argv[1]) if len(sys.argv)>1 else -7
DY=int(sys.argv[2]) if len(sys.argv)>2 else 0
dark={'B':'S','L':'S','S':'S','O':'O'}
for (y,x),c in paw.items():
    if out[y+DY][x+DX]=='.' or y+DY>=53: out[y+DY][x+DX]=dark[c]
for (y,x),c in paw.items(): out[y][x]=c
for x in range(19,22):
    if out[53][x]=='O' and out[52][x]=='S': out[53][x]='S'
toimg(out).save('/tmp/p2.png')
import pickle; pickle.dump(out,open('/tmp/p2.pkl','wb'))
print(zoom([ims[3],toimg(out)]))
for y in range(44,63): print('%2d '%y+''.join(out[y][8:40]))
