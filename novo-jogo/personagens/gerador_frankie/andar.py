# Frankie andando: 8 quadros do andar oficial do Chaz v10 + cabeça/orelhas/rabo da #2.
import sys, math, numpy as np
from load import frames
from tail_cut import cut_tail, head_off
from base import *
F=frames()
def quadros(afinar=1):
    R=[]
    for k in range(8):
        off=head_off(F[k])
        c=cut_tail(F[k],off)
        b,asa=corpo(c,off,afinar)
        R.append(montar(b,off,math.sin(2*math.pi*k/8),tail=rabo_chaz(F[k],c,off)))
    return R
if __name__=='__main__':
    D=sys.argv[1]
    R=quadros(int(sys.argv[2]) if len(sys.argv)>2 else 1)
    sh=Image.new('RGBA',(W*8,H),(0,0,0,0))
    for i,m in enumerate(R): sh.paste(img(m),(i*W,0))
    sh.save(D+'frankie_andar_52x64.png'); print('ok',PAL)
