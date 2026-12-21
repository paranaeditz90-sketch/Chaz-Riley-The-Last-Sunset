# anim.py: pulo, pegar item e falar por codigo, em cima dos sprites oficiais
import sys, importlib
sys.path.insert(0, __file__.rsplit('/',1)[0])
from PIL import Image, ImageDraw
from corpo import quadro, agachar, esticar, tirar_braco, braco, inclinar
from falar import bocas
CONT={'chaz':(14,10,34),'rilley':(28,6,12),'frankie':(18,3,15)}
SAI='/mnt/project-files/novo-jogo/emocoes/animacoes/'
# pulo: agachar, subir, topo, cair, pousar; altura de exemplo so pra previa
PULO_ALTURA=[0,-10,-16,-8,0]
def pulo(n):
    p0=quadro(n,'parado',0)
    return [agachar(p0,49,3), esticar(quadro(n,'correr',3),46,1), quadro(n,'correr',2), quadro(n,'correr',0), agachar(p0,49,2)]
def pegar(n):
    c=CONT[n]; p0=quadro(n,'parado',0)
    semb,cor=tirar_braco(p0,c)
    a3=inclinar(agachar(semb,49,3),52,1); a5=inclinar(agachar(semb,49,5),54,1)
    return [braco(a3,(35,44),(38,50),cor,c,2.0), braco(a5,(35,46),(40,54),cor,c,2.0),
            braco(a5,(35,46),(40,53),cor,c,2.0), braco(a3,(35,44),(40,49),cor,c,2.0), braco(semb,(34,41),(40,42),cor,c,2.0)]
MAO_PEGAR=[(38,50),(40,54),(40,53),(40,49),(40,42)]   # onde o item fica em cada quadro
def tira(frs):
    im=Image.new('RGBA',(52*len(frs),64),(0,0,0,0))
    for i,f in enumerate(frs): im.alpha_composite(f,(i*52,0))
    return im
def item(fr,pos):
    fr=fr.copy(); x,y=pos
    for a,b in [(0,-1),(1,-1),(-1,0),(0,0),(1,0),(2,0),(0,1),(1,1)]:
        fr.putpixel((x+a,y+b-2),(250,200,60,255) if (a,b)!=(0,-1) else (255,240,160,255))
    for a,b in [(-1,-1),(2,-1),(-2,0),(3,0),(-1,1),(2,1),(0,2),(1,2),(0,-2),(1,-2)]:
        fr.putpixel((x+a,y+b-2),(60,30,10,255))
    return fr
def gif(n, esc=4):
    M=importlib.import_module(n); B=bocas(n)
    pu=pulo(n); pe=pegar(n); p0=quadro(n,'parado',0)
    # pegar: abaixa, pega (item no chao some na mao), levanta segurando
    seq_pe=[(p0,None,True),(pe[0],None,True),(pe[1],None,True),(pe[2],MAO_PEGAR[2],False),(pe[3],MAO_PEGAR[3],False),(pe[4],MAO_PEGAR[4],False),(pe[4],MAO_PEGAR[4],False),(p0,None,False)]
    ciclo=['fechada','meio','aberta','meio','aberta','fechada','meio','fechada']
    def fala(emo):
        base=M.EMOCOES[emo]().aplicar(p0) if emo!='neutro' else p0
        return [B[k].aplicar(base) for k in ciclo]
    falas={e:fala(e) for e in ('neutro','feliz','triste','bravo')}
    cols=['pular/cair','pegar item']+['falar '+e for e in falas]
    W,H,cab,top=52*esc,64*esc,18,18*esc
    quadros=[]
    for t in range(16):
        f=Image.new('RGBA',(len(cols)*W,H+cab+top),(58,58,66,255)); d=ImageDraw.Draw(f)
        k=(t//2)%len(pu) if t<10 else 0
        if t>=10: fr,dy=quadro(n,'parado',(t-10)%16),0
        else: fr,dy=pu[k],PULO_ALTURA[k]
        f.alpha_composite(fr.resize((W,H),Image.NEAREST),(0,cab+top+dy*esc))
        fr,pos,chao=seq_pe[t//2]
        if pos: fr=item(fr,pos)
        f.alpha_composite(fr.resize((W,H),Image.NEAREST),(W,cab+top))
        if chao:
            ch=item(Image.new('RGBA',(52,64),(0,0,0,0)),(41,63))
            f.alpha_composite(ch.resize((W,H),Image.NEAREST),(W,cab+top))
        for i,e in enumerate(falas):
            f.alpha_composite(falas[e][t%8].resize((W,H),Image.NEAREST),((2+i)*W,cab+top))
        for i,cn in enumerate(cols): d.text((i*W+6,3),cn,fill=(235,235,235))
        d.line((0,cab+top+H-1,len(cols)*W,cab+top+H-1),fill=(120,120,130))
        quadros.append(f.convert('P',palette=Image.ADAPTIVE,colors=255))
    quadros[0].save(SAI+f'{n}_animacoes_4x.gif',save_all=True,append_images=quadros[1:],duration=140,loop=0,disposal=2)
    tira(pu).save(SAI+f'{n}_pulo.png'); tira(pe).save(SAI+f'{n}_pegar.png')
if __name__=='__main__':
    for n in sys.argv[1:] or ['chaz','rilley','frankie']: gif(n)
