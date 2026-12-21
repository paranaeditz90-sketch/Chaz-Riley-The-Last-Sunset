import numpy as np, sys, os
from PIL import Image
import rilley as R1
from rilley import F, H, W, keep_main, cut_tail, head_off, tail_mask, to_img
from head2 import head_frame
HEAD=head_frame()
def compose(k):
    off=head_off(F[k]); y0=37+off
    body=keep_main(cut_tail(F[k],off),y0); body[:y0]='.'
    out=tail_mask(k,off)
    for y in range(H):
        for x in range(W):
            if body[y,x]!='.': out[y,x]=body[y,x]
    for (y,x) in [(y0,21),(y0,23),(y0,24),(y0,26),(y0+1,22),(y0+1,25)]:
        if out[y,x]!='.': out[y,x]='d'
    hd=np.full((H,W),'.',dtype='<U1')
    for y in range(H):
        sy=y-off
        if 0<=sy<H: hd[y]=HEAD[sy]
    # pescoço: preenche o vão entre o queixo e o corpo
    for x in range(W):
        if body[y0,x]=='.': continue
        y=y0-1
        while y>=0 and hd[y,x]=='.' :
            out[y,x]='d' if body[y0,x]=='d' else 'S'; y-=1
    for y in range(H):
        for x in range(W):
            if hd[y,x]!='.': out[y,x]=hd[y,x]
    return out
if __name__=='__main__':
    D=sys.argv[1] if len(sys.argv)>1 else '/home/user/rl/out/'
    ims=[to_img(compose(k)) for k in range(8)]
    CW,CH=W,H; BG=(58,62,66); S=6
    sh=Image.new('RGBA',(CW*8,CH),(0,0,0,0))
    for i,im in enumerate(ims): sh.paste(im,(i*CW,0))
    sh.save(f'{D}rilley_v2_andar_{CW}x{CH}.png')
    pv=Image.new('RGB',(CW*S*4+8*5,(CH*S+8)*2+8),BG)
    for k,im in enumerate(ims):
        big=im.resize((CW*S,CH*S),Image.NEAREST); pv.paste(big,(8+(k%4)*(CW*S+8),8+(k//4)*(CH*S+8)),big)
    pv.save(f'{D}rilley_v2_andar_previa_6x.png')
    fr=[]
    for im in ims:
        f=Image.new('RGB',(CW*S,CH*S),BG); big=im.resize((CW*S,CH*S),Image.NEAREST); f.paste(big,(0,0),big)
        for x in range(CW*S):
            for y in range((CH-1)*S,(CH-1)*S+2): f.putpixel((x,y),(90,96,100))
        fr.append(f)
    fr[0].save(f'{D}rilley_v2_andar_6x.gif',save_all=True,append_images=fr[1:],duration=110,loop=0)
    big=ims[0].resize((CW*10,CH*10),Image.NEAREST); z=Image.new('RGB',big.size,BG); z.paste(big,(0,0),big); z.save(f'/home/user/rl/out/z2.png')
    print('ok')
