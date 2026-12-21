# previa.py: folha ampliada com neutro + as 5 emocoes de um personagem
import sys, importlib
from PIL import Image, ImageDraw
sys.path.insert(0, __file__.rsplit('/',1)[0])
S='/mnt/project-files/novo-jogo/jogo/assets/sprites/'
def folha(nome, modulo, saida, esc=6, recorte=None):
    m=importlib.import_module(modulo)
    base=Image.open(S+nome+'_parado.png').convert('RGBA').crop((0,0,52,64))
    lista=[('neutro',base)]+[(k,f().aplicar(base)) for k,f in m.EMOCOES.items()]
    x0,y0,x1,y1=recorte or (0,0,52,64)
    w,h=(x1-x0)*esc,(y1-y0)*esc
    out=Image.new('RGBA',(len(lista)*(w+8)+8,h+30),(58,58,66,255))
    d=ImageDraw.Draw(out)
    for i,(k,im) in enumerate(lista):
        out.alpha_composite(im.crop((x0,y0,x1,y1)).resize((w,h),Image.NEAREST),(8+i*(w+8),24))
        d.text((8+i*(w+8),6),k,fill=(240,240,240))
    out.save(saida)
if __name__=='__main__':
    folha(sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]) if len(sys.argv)>4 else 6,
          tuple(map(int,sys.argv[5:9])) if len(sys.argv)>8 else None)
