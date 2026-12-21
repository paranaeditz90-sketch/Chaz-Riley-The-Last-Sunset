import numpy as np
from load import frames
F=frames()
def head_off(m):
    top=min(y for y in range(64) if (m[y]!='.').any())
    return top-3
def cut_tail(m,off):
    m=m.copy(); h,w=m.shape
    y0=37+off
    # seed: leftmost O in rows y0+2..y0+16
    seed=None
    for x in range(w):
        for y in range(y0+2,y0+17):
            if m[y,x]=='O': seed=(y,x);break
        if seed:break
    T=set([seed]);st=[seed]
    while st:
        y,x=st.pop()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            Y,X=y+dy,x+dx
            if y0<=Y<h and 0<=X<w and (Y,X) not in T and m[Y,X] in 'O': T.add((Y,X));st.append((Y,X))
    fill=lambda Y,X: 0<=Y<h and 0<=X<w and Y>=y0 and m[Y,X] in 'OSY' and (Y,X) not in T
    rm=set(T)
    for y in range(y0,h):
        for x in range(w):
            if m[y,x] in 'dS' and (y,x) not in T:
                nb=[(y+dy,x+dx) for dy in(-1,0,1) for dx in(-1,0,1) if dy or dx]
                touchT=any(p in T for p in nb)
                if touchT:
                    # keep if 4-neighbor is body fill (not a line of the tail)
                    body=any(fill(Y,X) and m[Y,X]=='O' for Y,X in [(y+1,x),(y-1,x),(y,x+1),(y,x-1)])
                    if not body: rm.add((y,x))
    for y,x in rm: m[y,x]='.'
    # re-close: S touching '.' -> d ; O touching '.' -> d
    for y in range(y0,h):
        for x in range(w):
            if m[y,x] in 'OS' and any(0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx]=='.' for dy,dx in((1,0),(-1,0),(0,1),(0,-1))):
                m[y,x]='d'
    # drop isolated outline crumbs
    for y in range(y0,h):
        for x in range(w):
            if m[y,x]=='d' and sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx]!='.')<=1: m[y,x]='.'
    return m
if __name__=='__main__':
    for g in (0,4):
        R=[]
        for k in range(g,g+4):
            off=head_off(F[k]); R.append(cut_tail(F[k],off)); print(k,off)
        for y in range(34,64): print('%2d '%y+'  '.join(''.join(r[y][:42]) for r in R))
