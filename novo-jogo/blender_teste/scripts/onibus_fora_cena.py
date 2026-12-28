# Monta a cena de fora: rua no por do sol, ponto de onibus, onibus pequeno chegando e freando, porta abre, corta pro interior.
# Rodar: python3 onibus_fora_cena.py PASTA_RENDER PASTA_PIXEL PASTA_SAIDA
import sys, json, math
from PIL import Image, ImageDraw
sys.path.insert(0, '/mnt/project-files/novo-jogo/blender_teste/scripts')
from onibus_previa import paisagem
R, P, D = sys.argv[1:4]
m = json.load(open(f'{R}/meta_fora.json')); tl = json.load(open(f'{R}/linha_tempo.json'))
CW, CH = 360, 180
RUA = 161                 # onde o pneu encosta: faixa de perto, colado no meio-fio do ponto
PARADA = 250              # x da frente do onibus quando para (onibus vem da esquerda, de frente pra direita)
PONTO = 268               # placa do ponto, na calcada da frente (lado da porta)
def fundo():
    im = Image.new('RGBA', (CW, CH)); im.alpha_composite(paisagem(CW, 126), (0, 0)); g = ImageDraw.Draw(im)
    # cidade: uma fileira de predios la atras (mais escura) e outra na frente, com janelas acesas
    import random; rnd = random.Random(7)
    x = -4
    while x < CW:
        w = rnd.randint(18, 34); h = rnd.randint(42, 52); g.rectangle([x, 118-h, x+w, 118], fill='#2e2240'); x += w
    x = -6
    while x < CW:
        w = rnd.randint(20, 40); h = rnd.randint(16, 40); g.rectangle([x, 118-h, x+w, 118], fill='#3a2a48')
        g.line([x, 118-h, x+w, 118-h], fill='#5a3a60')
        for yy in range(118-h+5, 113, 7):
            for xx in range(x+4, x+w-3, 7):
                if rnd.random() < 0.35: g.rectangle([xx, yy, xx+2, yy+2], fill='#f5a04e')
        x += w + rnd.randint(0, 3)
    g.rectangle([0, 118, CW, 127], fill='#9a8c78'); g.line([0, 118, CW, 118], fill='#b8a888')   # calcada do fundo
    for x in range(0, CW, 12): g.line([x, 119, x-3, 126], fill='#8a7c68')
    g.rectangle([0, 127, CW, 129], fill='#6a6258')                                           # meio-fio
    g.rectangle([0, 130, CW, 163], fill='#4a4642')                                           # asfalto
    for x in range(-8, CW, 30): g.rectangle([x, 145, x+14, 146], fill='#d9c070')            # faixa
    g.rectangle([0, 163, CW, 165], fill='#7a7064'); g.rectangle([0, 166, CW, CH], fill='#9a8c78')  # calcada da frente
    for x in range(6, CW, 14): g.line([x, 167, x-4, CH], fill='#8a7c68')
    # ponto na calcada da frente, do lado da porta: so a placa, pra nao tapar o onibus
    g.rectangle([PONTO, 132, PONTO+1, 176], fill='#8a8f96'); g.rectangle([PONTO-1, 176, PONTO+2, 177], fill='#5a5f66')
    g.rectangle([PONTO-6, 132, PONTO+7, 142], fill='#2f5fa0'); g.rectangle([PONTO-3, 135, PONTO+4, 139], fill='#e8eef4')
    return im
BG = fundo()
from sprite_meio import meio, pessoa
SP = '/mnt/project-files/novo-jogo/jogo/assets/sprites/'
LM = meio(Image.open(SP+'lm_parado.png').convert('RGBA').crop((0, 0, 52, 64)))
LM = LM.crop(LM.getbbox())
FILA = [meio(pessoa(tuple(int(c[i:i+2], 16) for i in (1, 3, 5)), 1), contorno=(23, 17, 14)) for c in ('#4a4038', '#3e4450', '#4c3a3e')]
FILA = [f.crop(f.getbbox()) for f in FILA]
LARG = m['W']; FRENTE = LARG - m['frente_x']        # depois de espelhar, a frente fica a direita
PORTA = 46                                       # meio da porta, medido na tela: 46 px atras da frente
PES = 177
def gente(im):
    # LM na porta, fila de 3 atras dele (a esquerda), todo mundo olhando pro onibus/frente
    xs = [PARADA - 46, PARADA - 62, PARADA - 74, PARADA - 86]
    for f, x in zip(FILA[::-1], xs[:0:-1]): im.alpha_composite(f, (x - f.width//2, PES - f.height + 1))
    im.alpha_composite(LM, (xs[0] - LM.width//2, PES - LM.height + 1))
def quadro(q):
    im = BG.copy()
    bus = Image.open(f'{P}/q{q["i"]:03d}.png').transpose(Image.FLIP_LEFT_RIGHT)
    fx = PARADA - q['x']                             # onde esta a frente
    X = round(fx - FRENTE); Y = round(RUA - m['chao_frente'])
    sombra = Image.new('RGBA', (CW, CH)); ImageDraw.Draw(sombra).rectangle([round(fx)-124, RUA-2, round(fx)-2, RUA+1], fill=(20, 14, 24, 110))
    im.alpha_composite(sombra); im.alpha_composite(bus, (X, Y)); gente(im)
    return im
quadros = [quadro(q) for q in tl['quadros']]
dur = [round(1000/tl['fps'])]*len(quadros)
# respiro antes do onibus aparecer e depois da porta abrir
vazio = BG.copy(); gente(vazio)
quadros = [vazio] + quadros; dur = [500] + dur; dur[-1] = 700
# corte pro interior
inter = Image.new('RGBA', (CW, CH), (34, 30, 40, 255)); inter.alpha_composite(Image.open(f'{D}/onibus_previa_1x.png'), (1, 4))
quadros.append(inter); dur.append(1800)
Z = 3
big = [q.convert('RGB').resize((CW*Z, CH*Z), Image.NEAREST) for q in quadros]
big[0].save(f'{D}/onibus_chegando_3x.gif', save_all=True, append_images=big[1:], duration=dur, loop=0, optimize=False)
quadros[-3].resize((CW*Z, CH*Z), Image.NEAREST).save(f'{D}/onibus_parado_fora_3x.png')
quadros[len(quadros)//3].resize((CW*Z, CH*Z), Image.NEAREST).save(f'{D}/onibus_freando_fora_3x.png')
print('ok', len(quadros))
