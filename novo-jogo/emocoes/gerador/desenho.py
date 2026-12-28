# desenho.py: ferramentas pra editar a cara pixel a pixel (coordenadas do quadro 52x64, parado quadro 0)
class Cara:
    def __init__(s, cores):
        s.cores=cores      # letra -> (r,g,b,a)
        s.ops={}           # (x,y) -> letra
    def p(s, c, *pts):
        for x,y in pts: s.ops[(x,y)]=c
        return s
    def h(s, c, y, x0, x1=None):   # linha horizontal x0..x1
        for x in range(x0,(x1 if x1 is not None else x0)+1): s.ops[(x,y)]=c
        return s
    def r(s, c, x0, y0, x1, y1):    # retangulo cheio
        for y in range(y0,y1+1):
            for x in range(x0,x1+1): s.ops[(x,y)]=c
        return s
    def copia(s):
        n=Cara(s.cores); n.ops=dict(s.ops); return n
    def aplicar(s, im, ox=0, oy=0):
        im=im.copy()
        for (x,y),c in s.ops.items():
            X,Y=x+ox,y+oy
            if 0<=X<im.width and 0<=Y<im.height: im.putpixel((X,Y), s.cores[c])
        return im
