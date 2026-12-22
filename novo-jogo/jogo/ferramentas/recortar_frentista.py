#!/usr/bin/env python3
"""O retrato do frentista na caixa de fala sai do desenho do LM (assets/cutscene8b/fr.png, quadros de 64x70; o 9o e parado)."""
import os
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
folha = Image.open(os.path.join(AQUI, '..', 'assets', 'cutscene8b', 'fr.png')).convert('RGBA')
folha.crop((8 * 64, 5, 8 * 64 + 52, 69)).save(os.path.join(AQUI, '..', 'assets', 'sprites', 'npcs', 'guaxinim_parado.png'))
