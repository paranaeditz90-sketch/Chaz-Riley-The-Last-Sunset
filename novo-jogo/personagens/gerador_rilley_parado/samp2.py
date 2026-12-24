import numpy as np
lab=np.load('in/lab.npy'); K='.OSdLB'
Hh,Ww=lab.shape
def sample2(s,px,py,td=0.3,tl=0.15):
    nx=int((Ww-px)//s); ny=int((Hh-py)//s)
    out=np.full((ny,nx),'.',dtype='<U1')
    for j in range(ny):
        for i in range(nx):
            x0=px+i*s; y0=py+j*s
            blk=lab[int(y0):int(y0+s),int(x0):int(x0+s)].ravel()
            f=np.bincount(blk,minlength=6)/blk.size
            if f[0]>0.5: c='.'
            elif f[5]>0.25: c='B'
            elif f[4]>tl: c='L'
            elif f[3]>td: c='d'
            else: c="S" if f[2]>f[1] else "O"
            out[j,i]=c
    return out
if __name__=='__main__':
    import sys
    s,px,py=[float(v) for v in sys.argv[1:4]]
    o=sample2(s,px,py)
    for j,r in enumerate(o): print('%2d '%j+''.join(r))
