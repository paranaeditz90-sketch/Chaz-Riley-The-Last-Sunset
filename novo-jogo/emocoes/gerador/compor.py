# compor.py: aplica a cara de cada emocao em todos os quadros (parado/andar/correr), seguindo o deslocamento da cara
import sys, importlib
sys.path.insert(0, __file__.rsplit('/',1)[0])
from PIL import Image
from offsets import achar, CAIXA, quadro, S
OLHOS={'chaz':[(23,21,34,30),(37,21,43,29)],'rilley':[(21,23,34,29),(37,23,42,28)],
       'frankie':[(21,21,30,28),(37,21,43,28)],
       'lm':[(24,21,35,31),(38,21,45,31)]}
PISCA_ERRO=10   # quadro onde a cara nao bate (olho piscando): usa os olhos originais
def sem_olhos(cara, nome):
    n=cara.copia()
    for (x,y) in list(n.ops):
        if any(a<=x<=c and b<=y<=d for a,b,c,d in OLHOS[nome]): del n.ops[(x,y)]
    return n
def folha(nome, tipo, emocao):
    m=importlib.import_module(nome)
    ref=quadro(Image.open(S+nome+'_parado.png').convert('RGBA'),0)
    im=Image.open(S+f'{nome}_{tipo}.png').convert('RGBA')
    cara=m.EMOCOES[emocao](); piscando=sem_olhos(cara,nome)
    out=Image.new('RGBA',im.size,(0,0,0,0)); info=[]
    for i in range(im.width//52):
        fr=quadro(im,i); erro,dx,dy=achar(ref,fr,CAIXA[nome])
        pisca = erro>PISCA_ERRO and emocao!='feliz'
        out.paste((piscando if pisca else cara).aplicar(fr,dx,dy),(i*52,0))
        info.append({'dx':dx,'dy':dy,'pisca':pisca})
    return out, info
