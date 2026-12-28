import sys, pickle; sys.path.insert(0,'parado')
from base import *
base=pickle.load(open('/tmp/p2.pkl','rb'))   # quadro 3 + pernas de parado
H=len(base); W=len(base[0])
def empty(): return [['.']*W for _ in range(H)]
HEAD={(y,x):base[y][x] for y in range(0,36) for x in range(W) if base[y][x]!='.'}
EARLOW={k:v for k,v in HEAD.items() if 28<=k[0]<=35 and k[1]<=18}
HEADM={k:v for k,v in HEAD.items() if k not in EARLOW}
TAIL={(y,x):base[y][x] for y in range(36,49) for x in range(0,15) if base[y][x]!='.'}
BODY={(y,x):base[y][x] for y in range(36,H) for x in range(W) if base[y][x]!='.' and (y,x) not in TAIL}

def olhos(head,modo):
    h=dict(head)
    if modo=='aberto': return h
    def setp(y,x,c): h[(y,x)]=c
    if modo=='meio':
        for y in range(23,26):
            for x in range(23,35):
                if (y,x) in h and h[(y,x)] in 'YIOS': setp(y,x,'B')
            for x in range(38,44):
                if (y,x) in h: setp(y,x,'B')
        for x in range(24,34): setp(26,x,'O')
        for x in range(38,44): setp(26,x,'O')
        return h
    # fechado
    for y in range(23,31):
        for x in range(23,35):
            if (y,x) in h and h[(y,x)] in 'YIOS': setp(y,x,'B')
        for x in range(38,44):
            if (y,x) in h and h[(y,x)] in 'YIO': setp(y,x,'B')
    for x in range(25,33): setp(28,x,'O')
    setp(27,24,'O'); setp(27,33,'O')
    for x in range(39,43): setp(28,x,'O')
    setp(27,38,'O'); setp(27,43,'O')
    return h

def quadro(hdy,edy,t2,modo):
    c=empty()
    t1=int(t2/2)
    for (y,x),v in TAIL.items():
        d=t2 if x<=6 else (t1 if x<=10 else 0)
        c[y+d][x]=v
    for (y,x),v in BODY.items(): c[y][x]=v
    hm=olhos(HEADM,modo)
    for (y,x),v in hm.items(): c[y+hdy][x]=v
    if edy>hdy:
        for (y,x),v in EARLOW.items(): c[y+hdy][x]=v
    for (y,x),v in EARLOW.items(): c[y+edy][x]=v
    return c

N=16
HDY=[0,0,0,1,1,1,1,0, 0,0,0,1,1,1,1,0]
EDY=[0,0,0,0,1,1,1,1, 0,0,0,0,1,1,1,1]
T2 =[0,0,1,1,2,2,2,1, 1,0,0,-1,-1,-1,-1,0]
OLH=['aberto']*16; OLH[12]='meio'; OLH[13]='fechado'; OLH[14]='meio'
fr=[toimg(quadro(HDY[i],EDY[i],T2[i],OLH[i])) for i in range(N)]
pickle.dump(fr,open('parado/ims.pkl','wb'))
print(zoom(fr[:8],S=5,path='/tmp/a.png'), zoom(fr[8:],S=5,path='/tmp/b.png'))
