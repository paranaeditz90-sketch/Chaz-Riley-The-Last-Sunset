#!/usr/bin/env python3
"""Refaz os sons novos do jogo (ambientes em loop, sirene, pneu, buzina, onibus, miados) a partir dos originais.

Uso:  python3 processar_novos.py PASTA_DOS_ORIGINAIS [PASTA_DE_SAIDA]

Os originais NAO ficam no repositorio (sao grandes). Baixe cada um da fonte da tabela, com o nome indicado,
numa pasta so deles. De onde veio cada um e a licenca de cada um estao em sons/licencas.md.

O que o script faz:
  - corta o trecho, tira pra mono 22,05 kHz (basta pra celular e deixa o HTML leve);
  - loops: emenda o fim no comeco com crossfade de potencia igual (qsin), pra repetir sem "pulo". O arquivo
    leva 0,1 s de "margem circular" de cada lado (cobre o silencio que o decodificador de MP3 pode deixar no
    comeco e no fim); o motor toca so o miolo (loopStart/loopEnd) e o tamanho do miolo fica em sons/loops.json;
  - normaliza por RMS (ambientes) ou por pico (efeitos e vozes), medindo com numpy;
  - grava MP3 mono pequeno (libmp3lame).
Precisa de ffmpeg (com libmp3lame) e numpy.
"""
import json, os, subprocess, sys, tempfile
import numpy as np

SR = 22050
MARGEM = 0.1   # segundos de margem circular de cada lado dos loops

# (arquivo de saida, original, inicio, fim, tipo, extra)
#   tipo 'loop'  -> extra = (crossfade s, RMS alvo dBFS)
#   tipo 'tiro'  -> extra = (fade de saida s, pico alvo dBFS)
FEITOS = [
    # ambientes (loops)
    ('ambiente/amb_rua_transito.mp3',   'oga_trafego_snabisch.ogg', 32.0, 51.0, 'loop', (2.0, -24)),
    ('ambiente/amb_vento.mp3',          'oga_vento_bashar3a.wav',   30.0, 44.0, 'loop', (2.0, -26)),
    ('ambiente/amb_mercado.mp3',        'fs_328732.mp3',            22.0, 40.0, 'loop', (2.0, -24)),
    ('ambiente/amb_apartamento.mp3',    'fs_329533.mp3',             0.0, 17.2, 'loop', (1.5, -28)),
    ('ambiente/amb_elevador.mp3',       'fs_389534.mp3',             0.0, 10.0, 'loop', (1.0, -26)),
    ('ambiente/amb_onibus_motor.mp3',   'fs_870856.mp3',             6.0, 24.0, 'loop', (2.0, -26)),
    # sirene da ambulancia: um ciclo inteiro do "uiii" (pico a pico), repetido pelo jogo com efeito doppler
    ('ambulancia/sirene_loop.mp3',      'fs_802759.mp3',             0.6,  5.7, 'loop', (0.12, -22)),
    # carros
    ('carro/pneu_cantando_1.mp3',       'fs_233558.mp3',             0.0,  1.5, 'tiro', (0.4, -3)),
    ('carro/pneu_cantando_2.mp3',       'fs_271337.mp3',             0.0,  2.6, 'tiro', (0.7, -3)),
    ('carro/buzina.mp3',                'oga_buzina_ggbotnet.ogg',   0.0,  0.48, 'tiro', (0.05, -4)),
    # onibus: chegando e freando (o mesmo audio dividido em dois), e partindo
    ('onibus/chega.mp3',                'fs_769568.mp3',             0.0,  3.9, 'tiro', (0.3, -4)),
    ('onibus/freio.mp3',                'fs_769568.mp3',             3.7,  5.8, 'tiro', (0.3, -4)),
    ('onibus/parte.mp3',                'fs_393763.mp3',             0.0,  6.9, 'tiro', (1.2, -4)),
    # elevador: o "ding" da chegada
    ('elevador/ding.mp3',               'oga_elevador_ding_fvcalderan.ogg', 0.0, 3.0, 'tiro', (0.4, -4)),
    # voz da Rilley (miados curtos, um por fala)
    ('voz_gato/rilley_miau_1.mp3',      'fs_110011.mp3',             0.0,  1.2, 'tiro', (0.3, -3)),
    ('voz_gato/rilley_miau_2.mp3',      'fs_479272.mp3',             0.0,  0.9, 'tiro', (0.1, -3)),
    ('voz_gato/rilley_miau_3.mp3',      'fs_732521.mp3',             0.0,  1.1, 'tiro', (0.3, -3)),
]


def ffmpeg(*args):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit('ffmpeg falhou: ' + r.stderr)


def ler_wav(caminho):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', caminho, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def db(x):
    return 20 * np.log10(max(float(x), 1e-9))


def gravar_mp3(x, destino, kbps):
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.raw')
        x.astype(np.float32).tofile(w)
        ffmpeg('-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', destino)


def corta(x, ini, fim):
    return x[int(ini * SR):int(fim * SR)]


def fazer_loop(x, c):
    """emenda o fim no comeco: o ultimo pedaco entra em fade-out por baixo do primeiro em fade-in (potencia igual)."""
    n = int(c * SR)
    t = np.linspace(0, 1, n, endpoint=False)
    sobe, desce = np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)
    cabeca = x[:n] * sobe + x[-n:] * desce
    return np.concatenate([cabeca, x[n:-n]])


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    origens = sys.argv[1]
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    periodos = {}
    for destino, origem, ini, fim, tipo, extra in FEITOS:
        a = os.path.join(origens, origem)
        if not os.path.exists(a):
            sys.exit('falta o original ' + origem)
        x = corta(ler_wav(a), ini, fim)
        if tipo == 'loop':
            c, alvo = extra
            x = fazer_loop(x, c)
            g = alvo - db(np.sqrt((x ** 2).mean()))
            x = x * 10 ** (g / 20)
            pico = db(np.abs(x).max())
            if pico > -2:                        # sem estourar: se o pico passar, baixa tudo
                x = x * 10 ** ((-2 - pico) / 20)
            periodos[destino] = round(len(x) / SR, 4)
            m = int(MARGEM * SR)
            x = np.concatenate([x[-m:], x, x[:m]])   # margem circular: continua o proprio loop dos dois lados
            kbps = 40
        else:
            fade, alvo = extra
            n = min(len(x), int(fade * SR))
            x[-n:] *= np.linspace(1, 0, n) ** 1.5
            x[:64] *= np.linspace(0, 1, 64)       # entrada sem estalo
            x = x * 10 ** ((alvo - db(np.abs(x).max())) / 20)
            kbps = 56
        d = os.path.join(saida, destino)
        os.makedirs(os.path.dirname(d), exist_ok=True)
        gravar_mp3(x, d, kbps)
        print('%-36s %5.1f s  %6.1f KB  (rms %.1f dB, pico %.1f dB)' % (
            destino, len(x) / SR, os.path.getsize(d) / 1024, db(np.sqrt((x ** 2).mean())), db(np.abs(x).max())))


    with open(os.path.join(saida, 'loops.json'), 'w') as f:
        json.dump({'margem': MARGEM, 'periodos': periodos}, f, indent=1, sort_keys=True)
        f.write('\n')


if __name__ == '__main__':
    main()
