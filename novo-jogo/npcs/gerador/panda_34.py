# Vira o rosto do panda (leva 1) pra 3/4 olhando pra direita: rosto anda 3px pra direita,
# olho de lá fica espremido na borda, e pálpebra meio fechada (igual ao resto do elenco).
from PIL import Image
D='/mnt/project-files/novo-jogo/npcs/sprites/'
im=Image.open(D+'panda_parado.png').convert('RGBA'); src=im.copy(); p=im.load(); s=src.load()
BR=(0xff,0xfe,0xf3,255); PAT=(0x1e,0x1e,0x22,255); LIN=(0x01,0x06,0x11,255)
X0,X1,Y0,Y1,DX=15,38,20,30,3
for y in range(Y0,Y1+1):
    for x in range(X0,X1+1): p[x,y]=BR
for y in range(Y0,Y1+1):
    for x in range(X0,X1+1):
        c=s[x,y]
        if c[:3]!=BR[:3] and x+DX<=X1: p[x+DX,y]=c
# pálpebra: a linha de cima do branco do olho vira mancha (olhar meio fechado)
topo=[(x,y) for y in range(Y0,Y1+1) for x in range(X0,X1+1) if p[x,y][:3]==(255,255,255) and p[x,y-1][:3]!=(255,255,255)]
for x,y in topo: p[x,y]=LIN
im.save(D+'panda34_parado.png')
