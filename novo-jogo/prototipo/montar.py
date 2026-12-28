import base64,sys
P='/mnt/project-files/novo-jogo/personagens/'
s=open('/mnt/project-files/novo-jogo/prototipo/fase_teste_modelo.html').read()
for tag,f in [('__CHAZ_ANDAR__','chaz_v10_andar_52x64.png'),('__CHAZ_PARADO__','chaz_parado_52x64.png'),('__RILLEY_ANDAR__','rilley_v2_andar_52x64.png'),('__RILLEY_PARADO__','rilley_parado_52x64.png')]:
    s=s.replace(tag,'data:image/png;base64,'+base64.b64encode(open(P+f,'rb').read()).decode())
import json
from PIL import Image
res={}
for k,f in [('chazAndar','chaz_v10_andar_52x64.png'),('chazParado','chaz_parado_52x64.png'),('rilleyAndar','rilley_v2_andar_52x64.png'),('rilleyParado','rilley_parado_52x64.png')]:
  im=Image.open(P+f).convert('RGBA'); L=[]
  for i in range(im.width//52):
    pts=[(x,y) for x in range(52) for y in range(32,56) if (lambda p: p[3] and abs(p[0]-238)<6 and abs(p[2]-200)<8 and p[1]>215)(im.getpixel((i*52+x,y)))]
    L.append([min(p[0] for p in pts),min(p[1] for p in pts),max(p[0] for p in pts),max(p[1] for p in pts)] if pts else None)
  res[k]=L
s=s.replace('__NUM3__',json.dumps(res,separators=(',',':')))
open('/mnt/project-files/novo-jogo/prototipo/fase_teste.html','w').write(s)
print(len(s))
