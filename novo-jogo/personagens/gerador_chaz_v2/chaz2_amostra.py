from PIL import Image
import numpy as np
im=np.array(Image.open('chaz2/base.jpg').convert('RGB')).astype(float)
H,W,_=im.shape
px_,phx=9.28,0.6137; py_,phy=9.10,-0.1695
x0=((-phx/(2*np.pi))*px_)%px_+1; y0=((-phy/(2*np.pi))*py_)%py_+1
nx=int((W-x0)//px_); ny=int((H-y0)//py_)
out=np.zeros((ny,nx,3))
for j in range(ny):
    for i in range(nx):
        cx=x0+px_*(i+.5); cy=y0+py_*(j+.5)
        blk=im[int(cy-2):int(cy+3), int(cx-2):int(cx+3)].reshape(-1,3)
        out[j,i]=np.median(blk,0)
print(nx,ny,x0,y0)
Image.fromarray(out.astype(np.uint8)).save('chaz2/amostra.png')
Image.fromarray(out.astype(np.uint8)).resize((nx*6,ny*6),Image.NEAREST).save('chaz2/amostra_6x.png')
np.save('chaz2/amostra.npy',out)
