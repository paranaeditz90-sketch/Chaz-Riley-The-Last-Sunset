import numpy as np
from samp2 import sample2
R=sample2(28,14,14)   # coordenadas "amostradas"
def S(y,x,c): R[y,x]=c
# testa: limpa e redesenha os 3 risquinhos
for y in range(15,24):
    for x in range(24,35):
        if R[y,x]=='L': R[y,x]='O'
for p in [(16,29),(17,29),(18,30),(19,30),(20,30),(21,31),(22,31),(19,26),(20,27),(21,28),(19,33),(20,33),(21,32),(22,32)]: S(*p,'Y')
# olhos
for y in range(26,32):
    for x in range(18,38):
        if R[y,x] in 'LBdS': R[y,x]='O'
for x in range(18,29): S(26,x,'d')
S(27,17,'d')
for y,(a,l,b,e) in {27:(18,(19,23),(24,27),28),28:(18,(19,23),(24,27),28),29:(19,(20,23),(24,27),28),30:(20,(21,23),(24,26),27)}.items():
    S(y,a,'d'); S(y,e,'d')
    for x in range(l[0],l[1]+1): S(y,x,'L')
    for x in range(b[0],b[1]+1): S(y,x,'B')
for x in range(21,27): S(31,x,'d')
# olho da direita + bochecha
for x in range(34,37): S(25,x,'O')
for x in range(37,41): S(25,x,'d')
rows={26:{33:'d',34:'d',35:'d',36:'d',37:'d',38:'O',39:'O',40:'O',41:'d'},
      27:{32:'d',33:'L',34:'L',35:'B',36:'B',37:'d',38:'O',39:'O',40:'O',41:'O',42:'d'},
      28:{32:'d',33:'L',34:'L',35:'B',36:'B',37:'d',38:'O',39:'O',40:'d',41:'d',42:'.'},
      29:{32:'d',33:'L',34:'L',35:'B',36:'d',37:'O',38:'O',39:'O',40:'O',41:'d'},
      30:{32:'O',33:'d',34:'d',35:'d',36:'O',37:'O',38:'O',39:'O',40:'O',41:'d'},
      31:{31:'N',32:'O',33:'O',34:'O',35:'O',36:'O',37:'O',38:'O',39:'d',40:'d',41:'d'}}
for y,d in rows.items():
    for x,c in d.items(): S(y,x,c)
for x in range(42,46):
    for y in range(26,32):
        if R[y,x]!='.' and x>=42 and y in(26,29,30,31): R[y,x]='.'
S(33,30,'d'); S(33,31,'d')
# migalhas: pixel cercado só de vazio
h,w=R.shape
for y in range(h):
    for x in range(w):
        if R[y,x]!='.' and sum(1 for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and 0<=y+dy<h and 0<=x+dx<w and R[y+dy,x+dx]!='.')<=1: R[y,x]='.'
# contorno fechado: preenchido encostando no vazio vira contorno
for y in range(h):
    for x in range(w):
        if R[y,x] in 'OS' and any(not(0<=y+dy<h and 0<=x+dx<w) or R[y+dy,x+dx]=='.' for dy,dx in((1,0),(-1,0),(0,1),(0,-1))): R[y,x]='d'
DX,DY=5,-1
def head_frame(H=64,W=52):
    g=np.full((H,W),'.',dtype='<U1')
    for y in range(R.shape[0]):
        for x in range(R.shape[1]):
            if R[y,x]!='.':
                Y,X=y+DY,x+DX
                if 0<=Y<H and 0<=X<W: g[Y,X]=R[y,x]
    return g
if __name__=='__main__':
    for j,r in enumerate(R): print('%2d '%j+''.join(r))
