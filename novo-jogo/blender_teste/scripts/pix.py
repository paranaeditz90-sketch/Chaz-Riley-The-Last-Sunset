# Pixelizacao vetorizada: render 4x (cor + id) -> 1x, voto por bloco, contorno onde muda de peca.
import numpy as np
from PIL import Image
ESC = np.array([42, 36, 32], float)
def pixelar(cor_path, id_path, W, H, S=4, contorno=0.45):
    cor = np.array(Image.open(cor_path).convert('RGBA'))[:H*S, :W*S]
    idi = np.array(Image.open(id_path).convert('RGBA'))[:H*S, :W*S]
    ids = idi[..., 0].astype(np.int64) + 256*idi[..., 1].astype(np.int64); ids[idi[..., 3] < 128] = 0
    ib = ids.reshape(H, S, W, S).transpose(0, 2, 1, 3).reshape(H, W, S*S)
    cb = cor.reshape(H, S, W, S, 4).transpose(0, 2, 1, 3, 4).reshape(H, W, S*S, 4)
    cnt = (ib[..., :, None] == ib[..., None, :]).sum(-1)              # quantas vezes cada amostra aparece no bloco
    vazio = (ib == 0).sum(-1) > S*S//2                                  # maioria vazia = transparente
    cnt_nz = np.where(ib == 0, -1, cnt)
    k = cnt_nz.argmax(-1); oid = np.take_along_axis(ib, k[..., None], -1)[..., 0]; oid[vazio] = 0
    chave = cb[..., 0].astype(np.int64)*65536 + cb[..., 1].astype(np.int64)*256 + cb[..., 2]
    da_peca = ib == oid[..., None]
    cc = ((chave[..., :, None] == chave[..., None, :]) & da_peca[..., None, :]).sum(-1)
    cc = np.where(da_peca, cc, -1); kc = cc.argmax(-1)
    rgb = np.take_along_axis(cb[..., :3], kc[..., None, None].repeat(3, -1), 2)[:, :, 0].astype(float)
    alpha = (oid > 0)
    pad = np.pad(oid, 1)
    borda = np.zeros_like(alpha)
    for dy, dx in ((-1, 0), (0, -1), (1, 0), (0, 1)):
        viz = pad[1+dy:1+dy+H, 1+dx:1+dx+W]
        borda |= alpha & (viz == 0)                                     # silhueta
        if dy + dx < 0: borda |= alpha & (viz > 0) & (viz != oid) & (viz < oid)
    rgb[borda] = rgb[borda]*(1-contorno) + ESC*contorno
    out = np.zeros((H, W, 4), np.uint8); out[..., :3] = rgb.astype(np.uint8); out[..., 3] = alpha*255
    return Image.fromarray(out), oid
