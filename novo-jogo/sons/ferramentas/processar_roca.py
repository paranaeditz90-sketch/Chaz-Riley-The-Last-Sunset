#!/usr/bin/env python3
"""Os sons da Cena 9 (a roca) feitos de GRAVACOES de verdade: galo, galinha, grilo, vento no trigo, papel, porta...

Uso:  python3 processar_roca.py PASTA_DOS_ORIGINAIS [PASTA_DE_SAIDA]

O LM pediu (23/12/2026): "colocar sons reais, como cocorico de galinha, som de mato com grilo em algumas partes".
Antes quase tudo aqui era sintetizado (sintetizar_cena9.py). Os originais sao todos CC0 do Freesound e NAO ficam no
repositorio: baixe a previa HQ de cada um com o nome fs_<numero>.mp3, numa pasta so deles. O numero, o autor e a
licenca de cada um estao em sons/licencas.md. Usa as mesmas contas de processar_novos.py (loop com emenda e margem).
Escolhidos pela onda, pelo espectro e pela descricao da pagina: ninguem ouviu ainda.
"""
import json, os, sys
import numpy as np
from processar_novos import SR, MARGEM, ler_wav, db, gravar_mp3, corta, fazer_loop

# (saida, original, inicio, fim, tipo, extra, corte do grave em Hz, corte do agudo em Hz ou 0)
#   'loop' -> extra = (emenda s, RMS alvo dBFS);  'tiro' -> extra = (fade de saida s, pico alvo dBFS[, RMS alvo: segura os estalos pra o resto aparecer])
FEITOS = [
    ('galo_1.mp3',           '43382',   0.00,  2.80, 'tiro', (0.25, -3.5), 200, 0),
    ('galo_2.mp3',           '200339',  1.28,  3.45, 'tiro', (0.25, -3.5), 200, 0),
    ('galo_longe.mp3',       '435508',  0.14,  2.10, 'tiro', (0.35, -4),   300, 2600),   # o do vizinho: o ar come o agudo
    ('galinha_1.mp3',        '607245',  0.00,  1.55, 'tiro', (0.10, -3.5), 200, 0),
    ('galinha_2.mp3',        '456803',  6.30,  8.00, 'tiro', (0.12, -3.5), 300, 0),
    ('galinha_3.mp3',        '456803',  0.95,  1.85, 'tiro', (0.12, -3.5), 300, 0),
    ('amb_galinheiro.mp3',   '456803',  7.95, 14.25, 'loop', (0.6, -30),   300, 0),      # ciscando, bem baixinho
    ('amb_grilos.mp3',       '175020', 12.00, 28.00, 'loop', (2.0, -28),   600, 0),
    ('grilo.mp3',            '753272',  1.20,  4.30, 'tiro', (0.20, -5),   900, 0),      # um grilo perto: cinco cantadas
    ('amb_mato.mp3',         '447810', 22.00, 38.00, 'loop', (2.0, -27),    90, 0),      # o vento no trigo
    ('amb_chiado_tv.mp3',    '50500',   3.00,  9.80, 'loop', (0.8, -17),   120, 0),
    ('papel_abre.mp3',       '447931',  0.42,  1.36, 'tiro', (0.10, -2, -21),   120, 0),
    ('papel_dobra_1.mp3',    '371897',  0.12,  0.62, 'tiro', (0.10, -2, -21),   120, 0),
    ('papel_dobra_2.mp3',    '371897',  1.17,  1.70, 'tiro', (0.10, -2, -21),   120, 0),
    ('papel_dobra_3.mp3',    '360646',  2.55,  3.05, 'tiro', (0.10, -2, -21),   160, 0),
    ('papel_teima.mp3',      '360646',  1.10,  1.66, 'tiro', (0.12, -4, -22),   160, 0),
    ('porta_range.mp3',      '219492',  0.10,  1.38, 'tiro', (0.15, -3.5, -21),  90, 0),
    ('armario_range.mp3',    '844103',  0.08,  1.70, 'tiro', (0.50, -5.5), 120, 0),
    ('degrau_1.mp3',         '344196',  0.92,  1.26, 'tiro', (0.12, -3, -21),    70, 0),
    ('degrau_2.mp3',         '344196',  5.33,  5.68, 'tiro', (0.12, -3),    70, 0),
    ('degrau_3.mp3',         '344196',  7.95,  8.32, 'tiro', (0.12, -3),    70, 0),
    ('escada_encosta.mp3',   '344196',  4.37,  4.80, 'tiro', (0.15, -2.5),  60, 0),
    ('telha_1.mp3',          '353793',  0.075, 0.40, 'tiro', (0.12, -6),   150, 2600),
    ('telha_2.mp3',          '249547',  1.32,  1.74, 'tiro', (0.12, -5, -21),   150, 0),
    ('pano.mp3',             '19291',   0.62,  1.70, 'tiro', (0.15, -7.5, -23),  90, 0),
]


def filtra(x, grave, agudo):
    """corta o que esta fora da faixa no espectro inteiro, com rampa de meia oitava (sem mexer na fase)."""
    n = len(x) + SR // 2; X = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR) + 1e-6
    if grave: X *= np.clip(np.log2(f / (grave * 0.7)) * 2, 0, 1)
    if agudo: X *= np.clip(1 - np.log2(f / agudo), 0, 1)
    return np.fft.irfft(X, n)[:len(x)]


def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    origens, raiz = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    saida = sys.argv[2] if len(sys.argv) > 2 else raiz
    arq = os.path.join(raiz, 'loops.json'); loops = json.load(open(arq, encoding='utf-8')); total = 0
    for nome, origem, ini, fim, tipo, extra, grave, agudo in FEITOS:
        a = os.path.join(origens, 'fs_%s.mp3' % origem)
        if not os.path.exists(a): sys.exit('falta o original ' + a)
        x = corta(filtra(ler_wav(a), grave, agudo), ini, fim)
        if tipo == 'loop':
            x = fazer_loop(x, extra[0]); x = x * 10 ** ((extra[1] - db(np.sqrt((x ** 2).mean()))) / 20)
            pico = db(np.abs(x).max()); x = x * 10 ** (min(0, -2 - pico) / 20)
            loops['periodos']['roca/' + nome] = round(len(x) / SR, 4); m = int(MARGEM * SR); x = np.concatenate([x[-m:], x, x[:m]])
        else:
            n = min(len(x), int(extra[0] * SR)); x[-n:] *= np.linspace(1, 0, n) ** 1.5; x[:96] *= np.linspace(0, 1, 96)
            if len(extra) > 2:   # gravacao de foley e quase so estalo: aumenta e arredonda os picos
                for _ in range(12):
                    x = x / np.abs(x).max(); falta = (extra[2] - extra[1]) - db(np.sqrt((x ** 2).mean()))
                    if falta <= 0.3: break
                    x = np.tanh(x * 10 ** (min(falta, 4) / 20))
            x = x * 10 ** ((extra[1] - db(np.abs(x).max())) / 20)
        d = os.path.join(saida, 'roca', nome); os.makedirs(os.path.dirname(d), exist_ok=True)
        gravar_mp3(x, d, 48 if tipo == 'loop' else 56); k = os.path.getsize(d) / 1024; total += k
        print('%-22s %5.2f s %6.1f KB  rms %.1f dB  pico %.1f dB' % (nome, len(x) / SR, k, db(np.sqrt((x ** 2).mean())), db(np.abs(x).max())))
    json.dump(loops, open(arq, 'w', encoding='utf-8'), indent=1, sort_keys=True); print('total %.0f KB' % total)


if __name__ == '__main__':
    main()
