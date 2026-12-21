#!/usr/bin/env python3
# Gera o zumbi basico por codigo (2026-12-20), sem desenhar do zero:
#   corpo = andar do Chaz v10 (8 quadros) recolorido podre, sem cabeca e sem o "3" (vira ferida)
#   cabeca = cabeca do NPC caramelo ou do urso (npcs/sprites), recolorida, olho leitoso, boca aberta na mordida
#   bracos = o braco do proprio Chaz no pegar (quadro 4), esticado pra frente, em camada separada pra poder arrancar
#   (2026-12-20: antes eram bracos desenhados por cima e ficavam bracos a mais; o LM reclamou)
# Saida: jogo/assets/sprites/zumbi_corpo.png, zumbi_cabecas.png, zumbi_bracos.png (quadros 52x64)
#        e zumbis/previa.png (ampliada, pra olhar)
import os, json, random
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(os.path.join(AQUI, '..', '..'))
SPR = os.path.join(RAIZ, 'jogo', 'assets', 'sprites')
QL, QA = 52, 64
random.seed(7)

# paleta podre
PELE, PELE_CLARA, SOMBRA, ESCURA, CONTORNO = (126, 140, 102), (158, 166, 124), (92, 104, 76), (68, 78, 58), (22, 20, 18)
SANGUE, SANGUE_ESC, CARNE, OSSO, LEITE = (150, 22, 26), (92, 12, 16), (196, 86, 84), (226, 220, 196), (196, 198, 164)

CHAZ = {(40, 48, 218): PELE, (26, 28, 150): SOMBRA, (14, 10, 34): CONTORNO, (242, 226, 232): LEITE, (131, 80, 232): LEITE, (238, 232, 200): SANGUE}
def perto(c, ref, tol=40): return sum(abs(a - b) for a, b in zip(c, ref)) <= tol

def recolor_cabeca(c):
    # tons do caramelo e do urso viram tons de pele podre pela claridade
    l = sum(c) / 3
    if l < 45: return CONTORNO
    if l < 85: return ESCURA
    if l < 125: return SOMBRA
    if l < 185: return PELE
    if l < 235: return PELE_CLARA
    return LEITE

def topo(im, x0):
    return min(y for y in range(QA) for x in range(x0, x0 + QL) if im.getpixel((x, y))[3])

chaz = Image.open(os.path.join(SPR, 'chaz_andar.png')).convert('RGBA')
NQ = chaz.width // QL
top0 = topo(chaz, 0)
bob = [topo(chaz, i * QL) - top0 for i in range(NQ)]
PESCOCO = 37   # no quadro 0, a cabeca do Chaz vai ate a linha 36

# ---------- corpo ----------
# LM (2026-12-20): "os personagens tem bracos, so que tu criou outros bracos". Agora o zumbi usa o braco do proprio sprite:
# tronco = quadro 4 do pegar do Chaz (braco esticado pra frente), sem o braco (que vira camada separada pra poder arrancar);
# pernas = andar do Chaz (o braco que balanca no andar fica so acima da linha das pernas, e sai).
pegar = Image.open(os.path.join(SPR, 'chaz_pegar.png')).convert('RGBA')
PQ = 4 * QL
QUADRIL = 50   # daqui pra baixo vem do andar
def eh_braco(x, y):
    return 39 <= y <= 45 and (x >= 34 or (x == 33 and 40 <= y <= 42))
def cor_z(p):
    return CHAZ.get(p[:3]) or next((v for k, v in CHAZ.items() if perto(p[:3], k)), PELE)
corpo = Image.new('RGBA', (QL * NQ, QA))
for i in range(NQ):
    b = bob[i]
    for y in range(36, QUADRIL):
        for x in range(QL):
            p = pegar.getpixel((PQ + x, y))
            if not p[3] or eh_braco(x, y): continue
            corpo.putpixel((i * QL + x, y + b), cor_z(p) + (255,))
    for y in range(39, 45):
        if corpo.getpixel((i * QL + 32, y + b))[3]: corpo.putpixel((i * QL + 33, y + b), CONTORNO + (255,))
    for y in range(QUADRIL + b, QA):
        for x in range(15, 44):   # so as pernas (o rabo do andar fica de fora; o rabo vem do pegar)
            p = chaz.getpixel((i * QL + x, y))
            if not p[3]: continue
            corpo.putpixel((i * QL + x, y), cor_z(p) + (255,))
    # limpa a emenda do quadril: tira pixel solto (com 1 vizinho ou menos)
    for _ in range(2):
        for y in range(44, QA):
            for x in range(1, QL - 1):
                if not corpo.getpixel((i * QL + x, y))[3]: continue
                viz = sum(1 for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + ay < QA and corpo.getpixel((i * QL + x + ax, y + ay))[3])
                if viz <= 1: corpo.putpixel((i * QL + x, y), (0, 0, 0, 0))
    # podridao: manchas escuras fixas no corpo (mesmo lugar em todo quadro, presas ao bob)
    rnd = random.Random(3)
    for _ in range(9):
        x, y = rnd.randint(18, 31), rnd.randint(40, 52) + b
        q = corpo.getpixel((i * QL + x, y))
        if q[3] and q[:3] in (PELE, SOMBRA): corpo.putpixel((i * QL + x, y), ESCURA + (255,))
    # ferida aberta no lugar do "3" (costelas)
    for y in range(36 + b, 52 + b):
        for x in range(QL):
            q = corpo.getpixel((i * QL + x, y))
            if q[3] and q[:3] == SANGUE:
                corpo.putpixel((i * QL + x, y), (SANGUE_ESC if (x + y) % 3 == 0 else SANGUE) + (255,))
                if (x * 7 + y) % 5 == 0: corpo.putpixel((i * QL + x, y), OSSO + (255,))
corpo.save(os.path.join(SPR, 'zumbi_corpo.png'))

# ---------- cabecas: 0 caramelo, 1 caramelo mordendo, 2 urso, 3 urso mordendo ----------
def cabeca(arq, olhos, boca):
    src = Image.open(os.path.join(RAIZ, 'npcs', 'sprites', arq)).convert('RGBA')
    out = Image.new('RGBA', (QL, QA))
    for y in range(0, 36):
        for x in range(QL):
            p = src.getpixel((x, y))
            if p[3]: out.putpixel((x + 1, y + 1), recolor_cabeca(p[:3]) + (255,))
    # olho leitoso: o miolo escuro do olho vira branco-amarelado, com um pontinho
    for (x0, y0, x1, y1) in olhos:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                q = out.getpixel((x, y))
                if q[3] and q[:3] in (CONTORNO, ESCURA, PELE_CLARA, LEITE): out.putpixel((x, y), LEITE + (255,))
        out.putpixel(((x0 + x1) // 2, (y0 + y1) // 2 + 1), (120, 30, 30, 255))
    return out, boca

def boca_aberta(im, x0, y0, x1, y1):
    m = im.copy()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if not m.getpixel((x, y))[3]: continue
            borda = y in (y0, y1) or x in (x0, x1)
            m.putpixel((x, y), (CONTORNO if borda else (60, 8, 12)) + (255,))
    for x in range(x0 + 1, x1, 2): m.putpixel((x, y0 + 1), OSSO + (255,))      # dentes de cima
    for x in range(x0 + 2, x1, 2): m.putpixel((x, y1 - 1), OSSO + (255,))      # dentes de baixo
    for y in range(y1 + 1, y1 + 4): m.putpixel((x0 + 2, y), SANGUE + (255,))   # baba de sangue
    return m

def sangue_na_boca(im, x0, x1, y):
    for x in range(x0, x1 + 1, 2):
        if im.getpixel((x, y))[3]: im.putpixel((x, y), SANGUE + (255,))
    for d in range(1, 3):
        if im.getpixel((x0 + 1, y + d))[3]: im.putpixel((x0 + 1, y + d), SANGUE + (255,))

car, _ = cabeca('caramelo_parado.png', [(23, 22, 32, 28), (38, 22, 45, 28)], None)
sangue_na_boca(car, 30, 40, 31)
urs, _ = cabeca('urso_parado.png', [(22, 24, 31, 29), (37, 24, 43, 28)], None)
sangue_na_boca(urs, 31, 39, 33)
cabecas = Image.new('RGBA', (QL * 4, QA))
cabecas.alpha_composite(car, (0, 0)); cabecas.alpha_composite(boca_aberta(car, 30, 30, 39, 35), (QL, 0))
cabecas.alpha_composite(urs, (QL * 2, 0)); cabecas.alpha_composite(boca_aberta(urs, 31, 31, 39, 36), (QL * 3, 0))
cabecas.save(os.path.join(SPR, 'zumbi_cabecas.png'))

# ---------- bracos: 0 braco da frente esticado, 1 braco de tras esticado, 2 toco da frente, 3 toco de tras ----------
# o braco e o do proprio Chaz no pegar (quadro 4), recolorido; o de tras e o mesmo, mais escuro e um pouco acima.
pix_braco = [(x, y, pegar.getpixel((PQ + x, y))) for y in range(39, 46) for x in range(33, QL) if eh_braco(x, y) and pegar.getpixel((PQ + x, y))[3]]
ponta = max(x for x, y, p in pix_braco)
def braco(dx, dy, tras=False, toco=False):
    b = Image.new('RGBA', (QL, QA))
    for x, y, p in pix_braco:
        if toco and x > 37: continue
        if p[:3] == (14, 10, 34): c = CONTORNO
        else: c = (ESCURA if y >= 44 else SOMBRA) if tras else (SOMBRA if y >= 44 else PELE)
        b.putpixel((x + dx, y + dy), c + (255,))
    if toco:
        for y in range(40, 45):
            if b.getpixel((37 + dx, y + dy))[3]: b.putpixel((38 + dx, y + dy), CONTORNO + (255,)); b.putpixel((37 + dx, y + dy), SANGUE + (255,))
        b.putpixel((36 + dx, 42 + dy), OSSO + (255,)); b.putpixel((37 + dx, 42 + dy), OSSO + (255,))
        return b
    # garras sujas na ponta da mao e sangue seco no antebraco
    for k, yy in enumerate((40, 42, 44)):
        b.putpixel((ponta + 1 + dx, yy + dy), (OSSO if k != 1 else CONTORNO) + (255,))
    for (x, y) in ((ponta - 2, 41), (ponta - 1, 42), (ponta - 5, 43)):
        if b.getpixel((x + dx, y + dy))[3]: b.putpixel((x + dx, y + dy), (SANGUE if not tras else SANGUE_ESC) + (255,))
    for x in range(36, ponta - 3, 4):
        if b.getpixel((x + dx, 42 + dy))[3]: b.putpixel((x + dx, 42 + dy), ESCURA + (255,))
    return b
bracos = Image.new('RGBA', (QL * 4, QA))
bracos.alpha_composite(braco(0, 0), (0, 0))
bracos.alpha_composite(braco(1, -3, tras=True), (QL, 0))
bracos.alpha_composite(braco(0, 0, toco=True), (QL * 2, 0))
bracos.alpha_composite(braco(1, -3, tras=True, toco=True), (QL * 3, 0))
bracos.save(os.path.join(SPR, 'zumbi_bracos.png'))

json.dump({'bob': bob}, open(os.path.join(AQUI, 'bob.json'), 'w'))
print('bob por quadro:', bob)

# ---------- previa ampliada ----------
fundo = (150, 190, 214, 255)
prev = Image.new('RGBA', (QL * 8, QA * 2), fundo)
for i in range(8):
    for linha, cab in ((0, 0), (1, 2)):
        q = Image.new('RGBA', (QL, QA))
        q.alpha_composite(bracos.crop((QL, 0, QL * 2, QA)), (0, bob[i]))
        q.alpha_composite(corpo.crop((i * QL, 0, i * QL + QL, QA)))
        q.alpha_composite(cabecas.crop((cab * QL + (QL if i in (3, 7) else 0), 0, cab * QL + QL + (QL if i in (3, 7) else 0), QA)), (0, bob[i]))
        q.alpha_composite(bracos.crop((0, 0, QL, QA)) if not (linha and i > 3) else bracos.crop((QL * 2, 0, QL * 3, QA)), (0, bob[i]))
        prev.alpha_composite(q, (i * QL, linha * QA))
prev.resize((prev.width * 4, prev.height * 4), Image.NEAREST).save(os.path.join(RAIZ, 'zumbis', 'previa.png'))
