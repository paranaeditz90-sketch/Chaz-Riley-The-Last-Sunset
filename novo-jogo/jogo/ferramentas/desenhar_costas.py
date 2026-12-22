#!/usr/bin/env python3
"""O LM de costas, pra camera por cima do ombro (Cena 8B). Derivado pixel a pixel do sprite parado dele: apaga o rosto, a marca
da testa e o numero do peito, e espelha. Nao inventa detalhe nenhum nas costas. Gera assets/sprites/lm_costas.png."""
import os
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.join(AQUI, '..', 'assets', 'sprites')


def main():
    im = Image.open(os.path.join(SPR, 'lm_parado.png')).convert('RGBA').crop((0, 0, 52, 64))
    px = im.load()
    pelo, sombra = (0x38, 0x27, 0x2f, 255), (0x36, 0x29, 0x2c, 255)
    claro = lambda p: p[3] > 40 and (p[0] > 90 or p[2] > 90)   # olhos, marca da testa e numero
    # o rosto: tudo que esta entre as orelhas, na altura dos olhos e da boca, vira pelo
    for y in range(23, 35):
        for x in range(25, 45):
            if px[x, y][3] > 40:
                px[x, y] = pelo if y < 31 else sombra
    # o que sobrar de claro em qualquer lugar (testa, peito, canto do olho)
    for y in range(64):
        for x in range(52):
            if claro(px[x, y]):
                px[x, y] = pelo
    im.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(SPR, 'lm_costas.png'))


if __name__ == '__main__':
    main()
