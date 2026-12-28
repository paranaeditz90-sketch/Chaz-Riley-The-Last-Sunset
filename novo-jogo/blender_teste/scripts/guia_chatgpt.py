# Folha-guia pro ChatGPT: os 8 quadros do misto em fundo magenta liso, sem rotulo
import sys, numpy as np
from PIL import Image
q = np.load(sys.argv[1]); S, G = 6, 24
W, H = 52*S, 64*S
im = Image.new('RGB', (8*W + 9*G, H + 2*G), (255, 0, 255))
for k in range(8):
    f = Image.fromarray(q[k]).resize((W, H), Image.NEAREST)
    im.paste(f, (G + k*(W+G), G), f)
im.save(sys.argv[2]); print(im.size)
