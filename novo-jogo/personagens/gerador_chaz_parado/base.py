import pickle,numpy as np
from PIL import Image
ims=pickle.load(open('chaz10/ims.pkl','rb'))
P={(14,10,34):'O',(22,14,84):'D',(26,28,150):'S',(40,48,218):'B',(70,84,236):'L',(242,226,232):'Y',(131,80,232):'I',(238,232,200):'C'}
R={v:k for k,v in P.items()}
def tochars(im):
    a=np.array(im); H,W=a.shape[:2]
    return [[P.get(tuple(a[y,x,:3]),'?') if a[y,x,3] else '.' for x in range(W)] for y in range(H)]
def toimg(g):
    H=len(g);W=len(g[0]); a=np.zeros((H,W,4),np.uint8)
    for y in range(H):
        for x in range(W):
            c=g[y][x]
            if c!='.': a[y,x,:3]=R[c]; a[y,x,3]=255
    return Image.fromarray(a)
def zoom(imgs,S=8,path='/tmp/z.png'):
    W,H=imgs[0].size
    out=Image.new('RGB',((W*S+8)*len(imgs)+8,H*S+16),(58,62,66))
    for i,im in enumerate(imgs):
        big=im.resize((W*S,H*S),Image.NEAREST); out.paste(big,(8+i*(W*S+8),8),big)
        for x in range(W*S):
            out.putpixel((8+i*(W*S+8)+x,8+62*S),(255,0,0))
    out.save(path); return path
