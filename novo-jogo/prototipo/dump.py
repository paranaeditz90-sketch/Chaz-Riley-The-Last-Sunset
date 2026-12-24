import json,sys
from PIL import Image
P='/mnt/project-files/novo-jogo/personagens/'
out={}
for k,f in [('chazAndar','chaz_v10_andar_52x64.png'),('chazParado','chaz_parado_52x64.png'),('rilleyAndar','rilley_v2_andar_52x64.png'),('rilleyParado','rilley_parado_52x64.png')]:
    im=Image.open(P+f).convert('RGBA'); out[k]={'w':im.width,'h':im.height,'d':list(im.tobytes())}
json.dump(out,open('/home/user/fase/sprites.json','w'))
