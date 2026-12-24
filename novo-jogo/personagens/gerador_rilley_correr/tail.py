import numpy as np
from an import R, off
H,W=64,52
OFF=[(0,0),(1,-1),(1,-2),(1,-1),(1,0),(1,0),(1,-1),(1,-2)]
def tail_comp(m,dy):
    y0=37+dy
    seed=None
    for x in range(W):
        for y in range(y0,y0+16):
            if m[y,x] in 'OS': seed=(y,x);break
        if seed:break
    T={seed};st=[seed]
    while st:
        y,x=st.pop()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            Y,X=y+a,x+b
            if y0-3<=Y<H and 0<=X<W and (Y,X) not in T and m[Y,X] in 'OS': T.add((Y,X));st.append((Y,X))
    return T
if __name__=='__main__':
    from PIL import Image
    S=6; bg=Image.new('RGB',(52*S*4+40,64*S*2+24),(58,62,66))
    PAL={'O':(40,48,218),'S':(26,28,150),'d':(14,10,34),'L':(242,226,232),'B':(131,80,232),'Y':(238,232,200)}
    for k in range(8):
        m=R[k]; T=tail_comp(m,OFF[k][1])
        im=Image.new('RGB',(52,64),(58,62,66))
        for y in range(H):
            for x in range(W):
                if m[y,x]!='.': im.putpixel((x,y),(230,60,60) if (y,x) in T else PAL[m[y,x]])
        bg.paste(im.resize((52*S,64*S),Image.NEAREST),(8+(k%4)*(52*S+8),8+(k//4)*(64*S+8)))
    bg.save('tail6.png')
