import pickle, numpy as np
m5,i5=pickle.load(open('chaz5/limpo.pkl','rb'))
m6,i6=pickle.load(open('chaz6/limpo.pkl','rb'))
m6=[m.copy() for m in m6]
# --- peito: o "3" do quadro 1 do v5
def ibox(m,i):
    pts=[(y,x) for y in range(i['chin'],i['chin']+10) for x in range(m.shape[1]) if m[y,x]=='I']
    ys=[p[0] for p in pts]; xs=[p[1] for p in pts]
    return min(ys),max(ys),min(xs),max(xs)
y0,y1,x0,x1=ibox(m5[0],i5[0])
ST=m5[0][y0:y1+1,x0:x1+1].copy()
print('peito v5:'); [print('  ',''.join(r)) for r in ST]
for m,i in zip(m6,i6):
    a0,a1,b0,b1=ibox(m,i)
    for y in range(a0,a1+1):
        for x in range(b0,b1+1):
            if m[y,x]=='I': m[y,x]='B'
    for y in range(ST.shape[0]):
        for x in range(ST.shape[1]):
            Y,X=a0+y,b0+x
            if ST[y,x]=='I' and m[Y,X] in 'BI': m[Y,X]='I'
# --- pernas: perna de longe = escura (S), perna de perto = clara (B)
#  quadro v6: (corte x entre as pernas, lado que fica escuro)
LEG={0:(22,'dir'),1:(22,'dir'),2:(21,'esq'),3:(22,'esq')}
for k,(m,i) in enumerate(zip(m6,i6)):
    split,dark=LEG[k]
    for y in range(i['chin']+16,i['bot']+1):
        for x in range(m.shape[1]):
            c=m[y,x]
            if c in '.O': continue
            isdark=(x>split) if dark=='dir' else (x<=split)
            if isdark and c=='B': m[y,x]='S'
            if not isdark and c=='S': m[y,x]='B'
maps=list(m5[:4])+m6; info=list(i5[:4])+list(i6)
pickle.dump((maps,info),open('chaz6/junto.pkl','wb'))
