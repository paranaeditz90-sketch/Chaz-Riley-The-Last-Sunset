# Previa: paisagem de por do sol (copia simplificada da do jogo) + camada do fundo + personagens + camada da frente.
import sys, json, math
sys.path.insert(0, '/mnt/project-files/novo-jogo/blender_teste/scripts')
from PIL import Image, ImageDraw
d = sys.argv[1] if __name__ == '__main__' else ''; SP = '/mnt/project-files/novo-jogo/jogo/assets/sprites/'
meta = json.load(open(f'{d}/onibus_meta.json')) if d else {}; W, H = meta.get('W'), meta.get('H')
CEU = ['#2b2350', '#4a2d62', '#7a3a6e', '#b04c6c', '#e0684f', '#f59a4e', '#ffc46b']
def paisagem(Wd, Hd):
    im = Image.new('RGBA', (Wd, Hd)); g = ImageDraw.Draw(im)
    hz = round(Hd*0.62)
    for i, c in enumerate(CEU):
        g.rectangle([0, round(hz*i/len(CEU)), Wd, round(hz*(i+1)/len(CEU))], fill=c)
    cx, r = round(Wd*0.46), max(6, round(Hd*0.07)); sy = round(hz - Hd*0.17)
    for dy in range(-r, r+1):
        w = round(math.sqrt(r*r-dy*dy)); g.line([cx-w, sy+dy, cx+w, sy+dy], fill='#fff3c8' if abs(dy) < r*0.55 else '#ffe08a')
    picos = [(-0.1, .30), (.12, .36), (.30, .42), (.46, .10), (.62, .46), (.82, .34), (1.05, .40)]
    for x in range(Wd):
        f = x/Wd; h = 0
        for (a, ha), (b, hb) in zip(picos, picos[1:]):
            if a <= f <= b:
                u = (f-a)/(b-a); m = min(ha, hb)*0.45
                h = ha+(m-ha)*u*2 if u < .5 else m+(hb-m)*(u-.5)*2
        h = round(h*Hd*0.62); g.line([x, hz-h, x, hz], fill='#4a2f5e'); im.putpixel((x, hz-h), (0x6a, 0x3f, 0x6e, 255))
        h2 = round(Hd*(0.06+0.035*math.sin(x/23)+0.02*math.sin(x/9+1))); g.line([x, hz-h2, x, hz], fill='#3a2a48')
    g.rectangle([0, hz, Wd, Hd], fill='#8a7a3a'); g.line([0, hz, Wd, hz], fill='#c8a050')
    for x in range(0, Wd, 26): g.rectangle([x, hz+round(Hd*.12), x+1, hz+round(Hd*.24)], fill='#3a2a20')
    g.line([0, hz+round(Hd*.15), Wd, hz+round(Hd*.15)], fill='#4a3a2a')
    return im
MOT_X, MOT_DY = 22, 0
ESC1, ESC2, ESC3 = 6, 14, 22   # degraus da escada da porta, abaixo do corredor
def quadro(f, i=0): return Image.open(SP+f).convert('RGBA').crop((52*i, 0, 52*i+52, 64))
ESP = lambda f: Image.open(f).transpose(Image.FLIP_LEFT_RIGHT)   # espelhado: frente na direita, porta do lado do ponto
def tela_x(xb): return round(W - (meta['ox'] + xb))                  # x do onibus (0 = frente) -> x na imagem espelhada
def montar(pers=True):
    from sprite_meio import pessoa
    img = Image.new('RGBA', (W, H), (34, 30, 40, 255))
    img.alpha_composite(paisagem(meta['L'], 70), (round(W - meta['ox'] - meta['L']), 14))
    img.alpha_composite(ESP(f'{d}/onibus_fundo.png'))
    chao = round(meta['chao_corredor'])
    img.alpha_composite(ESP(f'{d}/onibus_assentos.png'))
    if pers:
        # LM acabou de passar a catraca, indo pro fundo (olha pra esquerda); fila de 3 subindo a escada atras dele
        mot = pessoa((0x3c, 0x3a, 0x36), 1, sentado=True)                # motorista sentado, olhando pra frente
        mx, mt = tela_x(MOT_X) - 16, chao + MOT_DY - mot.height
        g = ImageDraw.Draw(img); cx, ys = mx + 16, mt + 38                 # banco do motorista (o render nao tem)
        g.rectangle([cx - 10, ys - 22, cx - 6, ys + 3], fill='#1e1a1c'); g.rectangle([cx - 9, ys - 21, cx - 7, ys + 2], fill='#4a5870')
        g.rectangle([cx - 8, ys, cx + 9, ys + 4], fill='#1e1a1c'); g.rectangle([cx - 7, ys + 1, cx + 8, ys + 3], fill='#4a5870')
        g.rectangle([cx - 1, ys + 5, cx + 1, chao], fill='#2a2628')
        img.alpha_composite(mot, (mx, mt))
        img.alpha_composite(quadro('lm_andar.png', 2).transpose(Image.FLIP_LEFT_RIGHT), (tela_x(100) - 26, chao - 63))
        for xb, dy, c in ((70, ESC1, '#4a4038'), (58, ESC2, '#3e4450'), (47, ESC3, '#4c3a3e')):
            f = pessoa(tuple(int(c[i:i+2], 16) for i in (1, 3, 5)), -1)
            img.alpha_composite(f, (tela_x(xb) - 16, chao + dy - f.height))
    img.alpha_composite(ESP(f'{d}/onibus_frente.png'))
    return img
if __name__ == "__main__":
  a = montar(); a.save(f'{d}/onibus_previa_1x.png'); a.resize((W*4, H*4), Image.NEAREST).save(f'{d}/onibus_previa_4x.png')
  montar(False).resize((W*4, H*4), Image.NEAREST).save(f'{d}/onibus_vazio_4x.png')
  print("ok")
