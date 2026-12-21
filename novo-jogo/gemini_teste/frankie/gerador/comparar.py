from PIL import Image, ImageDraw
D='/mnt/project-files/novo-jogo/gemini_teste/frankie/'
orig=Image.open(D+'frankie_gemini_andar_v3_4q.png').convert('RGBA')
cod=Image.open(D+'frankie_codigo_andar_8q.png').convert('RGBA')
pl=Image.open(D+'frankie_pixellab_andar_8q.png').convert('RGBA')
S=5; BG=(60,64,72,255)
frames=[]
for i in range(8):
    c=Image.new('RGBA',(64*3+8,64+10),BG)
    o=orig.crop(((i//2)*46,0,(i//2)*46+46,52)); c.alpha_composite(o,(8,8+2))
    k=cod.crop((i*48,0,i*48+48,56)); c.alpha_composite(k,(64+4+7,6+2))
    p=pl.crop((i*64,0,i*64+64,64)); c.alpha_composite(p,(128+8,2))
    big=c.resize((c.width*S,c.height*S),Image.NEAREST)
    d=ImageDraw.Draw(big)
    for j,t in enumerate(['antes (Gemini)','por codigo','PixelLab']):
        d.text((j*(68*S)+12,(64+2)*S),t,fill=(230,230,230,255))
    frames.append(big.convert('P',palette=Image.ADAPTIVE,colors=96))
frames[0].save(D+'frankie_comparacao_antes_codigo_pixellab_5x.gif',save_all=True,append_images=frames[1:],duration=95,loop=0,disposal=2)
# folha estatica
sh=Image.new('RGBA',(64*8,64*3),BG)
for i in range(8):
    o=orig.crop(((i//2)*46,0,(i//2)*46+46,52)); sh.alpha_composite(o,(i*64+8,8))
    sh.alpha_composite(cod.crop((i*48,0,i*48+48,56)),(i*64+7,64+6))
    sh.alpha_composite(pl.crop((i*64,0,i*64+64,64)),(i*64,128))
sh.resize((sh.width*4,sh.height*4),Image.NEAREST).save(D+'frankie_comparacao_folha_4x.png')
print('ok')
