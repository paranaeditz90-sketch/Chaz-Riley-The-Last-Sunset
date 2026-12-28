# Frankie parada: corpo do parado oficial do Chaz (16 quadros, respira) + cabeça/orelhas/rabo da #2.
# orelhas compridas balançam 1 quadro atrasadas, rabo balança, pisca nos quadros 12-14 (igual Chaz/Rilley).
import sys, numpy as np
from PIL import Image
from tail_cut import cut_tail, head_off
from base import *
COL={(40,48,218):'O',(14,10,34):'d',(26,28,150):'S',(131,80,232):'B',(242,226,232):'L',(238,232,200):'Y'}
a=np.array(Image.open(P+'jogo/assets/sprites/chaz_parado.png').convert('RGBA'))
N=a.shape[1]//W
def chaz(k):
    f=a[:,k*W:(k+1)*W]; m=np.full((H,W),'.',dtype='<U1')
    for y,x in zip(*np.where(f[:,:,3]>0)): m[y,x]=COL[tuple(int(v) for v in f[y,x,:3])]
    return m
T  =[0,.5,1,1.5,2,2,2,1.5, 1,.5,0,-.5,-1,-1,-1,-.5]
OLH=['aberto']*16; OLH[12]='meio'; OLH[13]='fechado'; OLH[14]='meio'
def quadros(afinar=1):
    C=[chaz(k) for k in range(N)]
    offs=[head_off(c) for c in C]
    R=[]
    for k in range(N):
        off=offs[k]; prev=offs[k-1]          # orelha segue a cabeça com 1 quadro de atraso
        ct=cut_tail(C[k],off)
        b,_=corpo(ct,off,afinar)
        R.append(montar(b,off,T[k]/2,OLH[k],ear_dy=prev-off,tail=rabo_chaz(C[k],ct,off)))
    return R,offs
if __name__=='__main__':
    R,offs=quadros(); print('sobe-desce:',offs)
    sh=Image.new('RGBA',(W*len(R),H),(0,0,0,0))
    for i,m in enumerate(R): sh.paste(img(m),(i*W,0))
    sh.save(sys.argv[1]+'frankie_parado_52x64.png'); print('ok')
