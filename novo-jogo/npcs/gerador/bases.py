# Monta as bases recoloridas (sem o 3 do peito, sem marca na testa, olho escuro) pra editar no PixelLab.
from PIL import Image
import sys
REF='/mnt/project-files/novo-jogo/npcs/referencia/'
OUT='/mnt/project-files/novo-jogo/npcs/base/'
H=lambda s: tuple(int(s[i:i+2],16) for i in (1,3,5))
def base(nome, mapa, corpo, apagar3):
    im=Image.open(REF+nome+'_parado_q0.png').convert('RGBA'); px=im.load()
    W,Hh=im.size
    for y in range(Hh):
        for x in range(W):
            r,g,b,a=px[x,y]
            if not a: continue
            c='#%02x%02x%02x'%(r,g,b)
            if c in apagar3 and apagar3[c](x,y): c=corpo
            px[x,y]=H(mapa.get(c,c))+(255,)
    return im
nos={}
# urso a partir do Chaz
nos['urso']=base('chaz',{'#2830da':'#8a5a34','#1a1c96':'#5e3b22','#0e0a22':'#1c1008','#8350e8':'#2a1810','#eee8c8':'#8a5a34','#f2e2e8':'#f4ece0'},'#2830da',
  {'#eee8c8':lambda x,y:y>30})
nos['panda']=base('chaz',{'#2830da':'#ece8e0','#1a1c96':'#bdb6ac','#0e0a22':'#16141a','#8350e8':'#1e1a20','#eee8c8':'#ece8e0','#f2e2e8':'#ffffff'},'#2830da',
  {'#eee8c8':lambda x,y:y>30})
nos['onca']=base('rilley',{'#7c1424':'#d89a3a','#560c1c':'#a8702a','#1c060c':'#2a1608','#8350e8':'#3a2412','#eee0c8':'#d89a3a','#f2e4d6':'#fff4e0','#d4768a':'#c8706a'},'#7c1424',
  {'#eee0c8':lambda x,y:True})
G=Image.new('RGBA',(192,64),(0,0,0,0))
for i,n in enumerate(['urso','panda','onca']):
    nos[n].save(OUT+n+'_base.png'); G.paste(nos[n],(64*i+6,0))
G.save(OUT+'grade_3_base.png')
B=Image.new('RGBA',G.size,(235,235,240,255)); B.alpha_composite(G); B.resize((960,320),Image.NEAREST).save('/tmp/w/grade5x.png')

# leva 2: urso (ancora) + panda pra virar 3/4 + base do caramelo (Chaz recolorido)
if len(sys.argv)>1 and sys.argv[1]=='leva2':
    car=base('chaz',{'#2830da':'#c98a4a','#1a1c96':'#9a6030','#0e0a22':'#24140a','#8350e8':'#2a1810','#eee8c8':'#c98a4a','#f2e2e8':'#fff4e8'},'#2830da',{'#eee8c8':lambda x,y:y>30})
    car.save(OUT+'caramelo_base.png')
    L=Image.open('/mnt/project-files/novo-jogo/npcs/bruto/leva1_urso_panda_onca.png').convert('RGBA')
    G=Image.new('RGBA',(192,64),(0,0,0,0))
    G.paste(L.crop((0,0,128,64)),(0,0)); G.paste(car,(128+6,0))
    G.save(OUT+'grade_leva2.png')
    B=Image.new('RGBA',G.size,(235,235,240,255)); B.alpha_composite(G); B.resize((960,320),Image.NEAREST).save('/tmp/w/g2.png')
