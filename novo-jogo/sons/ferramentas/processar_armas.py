#!/usr/bin/env python3
"""Refaz os sons das armas (sons/armas/) a partir dos originais (todos de opengameart.org).

Uso:  python3 processar_armas.py PASTA_DOS_ORIGINAIS [PASTA_DE_SAIDA]

PASTA_DOS_ORIGINAIS tem uma subpasta por pacote baixado (ja extraido), com os nomes de PACOTES abaixo.
Os originais NAO ficam no repositorio. De onde veio cada um e a licenca estao em sons/licencas.md.

Cada saida e uma mistura de camadas (arquivo, inicio, fim, volume em dB, velocidade, atraso). Velocidade < 1
deixa mais grave e comprido. Tiros passam por uma saturacao leve pra ficarem encorpados sem estourar.
Precisa de ffmpeg (com libmp3lame) e numpy.
"""
import glob, os, subprocess, sys, tempfile
import numpy as np

SR = 32000

# apelido -> caminho (aceita *) dentro da pasta dos originais
PACOTES = {
    'armas': 'Prepared_SFX_Library/*/',            # The Free Firearm Sound Library
    'tiro_sg': 'shotgunsounds/*/',                 # Shotgun reload sound effects
    'recarga_mao': '',                             # reload.wav (Handgun reload)
    'cock': '',                                    # shotguncock_0.wav (Gun reload sounds)
    'cliques': '',                                 # equipmentclicks.wav
    'besta': '',                                   # crossbow_*.flac
    'swish': 'swishes/swishes/',
    'melee': 'melee_sounds/*/',
    'madeira': '100-CC0-wood-metal-SFX/',
    'sfx100': '100-CC0-SFX_0/',
    'quebra': 'sfx_breaking_and_falling/',
    'soco': 'independent_nu_ljudbank-hits_and_punches/*/',
    'gosma': 'independent_nu_ljudbank-extreme_splatter/*/',
    'espada': 'sword_-_starninjas_1/*/',
    'rpg': '80-CC0-RPG-SFX_0/',
}

def c(pacote, arq, ini=0.0, fim=None, db=0.0, vel=1.0, em=0.0):
    return dict(pacote=pacote, arq=arq, ini=ini, fim=fim, db=db, vel=vel, em=em)

# saida -> (camadas, pico alvo dBFS, saturacao (0 = nenhuma), fade de saida s, duracao maxima s)
FEITOS = {
    # ---------- tiros ----------
    'pistola_tiro_ppq_cheio':  ([c('armas', 'Walther PPQ/X_31P.wav', 1.07, 1.75), c('armas', 'Walther PPQ/X_39P.wav', 1.40, 1.55, -5)], -1.2, 2.2, 0.25, 0.75),
    'fuzil_tiro_ar15_cheio':   ([c('armas', 'AR-15/D_24P.wav', 0.54, 1.60), c('armas', 'AR-15/D_32P.wav', 0.69, 0.92, -4)], -1.0, 2.0, 0.35, 1.1),
    'revolver_tiro':           ([c('armas', 'Smith & Wesson 642/V_22P.wav', 0.66, 2.0), c('armas', 'Smith & Wesson 642/V_22P.wav', 0.66, 1.2, -6, 0.72)], -1.0, 1.8, 0.45, 1.2),
    'smg_tiro':                ([c('armas', 'Carl Gustav M45/G_31P.wav', 0.30, 0.75)], -2.0, 2.0, 0.18, 0.45),
    'serrada_tiro':            ([c('armas', 'Mossberg/N_30P.wav', 1.69, 2.9), c('armas', 'Mossberg/N_30P.wav', 1.69, 2.4, -4, 0.62), c('armas', 'Nova/O_21P.wav', 0.42, 0.9, -5)], -0.8, 2.8, 0.55, 1.5),
    'besta_tiro':              ([c('besta', 'crossbow_dryshot.flac', 0.0, 0.3), c('swish', 'swish-12.wav', 0, None, -10, 1.2, 0.03)], -4.0, 0, 0.08, 0.4),
    'virote_bate':             ([c('madeira', 'wood_hit_01.ogg', 0, 0.2, 0, 1.25), c('besta', 'crossbow_shot_and_hit.flac', 0.2, 0.45, -6)], -5.0, 0, 0.08, 0.3),
    # ---------- recargas ----------
    'revolver_bala':           ([c('cliques', 'equipmentclicks.wav', 1.06, 1.20, -3, 0.8), c('recarga_mao', 'reload.wav', 0.09, 0.2, -2, 0.85, 0.07)], -6.0, 0, 0.05, 0.3),
    'smg_pente':               ([c('recarga_mao', 'reload.wav', 0.08, 0.24, -2, 0.85), c('recarga_mao', 'reload.wav', 0.55, 0.82, 0, 0.82, 1.05), c('cock', 'shotguncock_0.wav', 0.03, 0.45, -3, 1.2, 1.55)], -3.0, 0, 0.08, 2.2),
    'serrada_recarga':         ([c('recarga_mao', 'reload.wav', 0.09, 0.22, 0, 0.6), c('madeira', 'metal_hit_03.ogg', 0, 0.2, -14, 0.8, 0.05),
                                 c('tiro_sg', 'Shell in Chamber.mp3', 0.50, 0.90, -1, 1.0, 0.55), c('tiro_sg', 'Shell in Chamber.mp3', 1.03, 1.36, -1, 1.0, 0.95),
                                 c('cock', 'shotguncock_0.wav', 0.2, 0.45, 0, 0.8, 1.45)], -3.0, 0, 0.08, 1.85),
    'besta_recarga':           ([c('madeira', 'wood_squeak_01.ogg', 0, 0.55, -8, 1.1), c('recarga_mao', 'reload.wav', 0.09, 0.2, -2, 0.7, 0.55),
                                 c('madeira', 'wood_hit_01.ogg', 0, 0.14, -10, 1.4, 1.05), c('cliques', 'equipmentclicks.wav', 2.29, 2.45, -8, 0.8, 1.15)], -5.0, 0, 0.08, 1.5),
    'sem_municao':             ([c('recarga_mao', 'reload.wav', 0.09, 0.19, 0, 1.15)], -8.0, 0, 0.02, 0.12),
    # ---------- sacar (trocar de arma) ----------
    'sacar_curta':             ([c('cliques', 'equipmentclicks.wav', 2.29, 2.6), c('recarga_mao', 'reload.wav', 1.05, 1.3, -6, 1.0, 0.12)], -8.0, 0, 0.08, 0.4),
    'sacar_longa':             ([c('cock', 'shotguncock_0.wav', 0.03, 0.45)], -7.0, 0, 0.08, 0.5),
    'sacar_corpo':             ([c('swish', 'swish-2.wav', 0, None, -4, 0.7), c('madeira', 'wood_hit_05.ogg', 0.05, 0.14, -6, 1.3, 0.09)], -11.0, 0, 0.04, 0.3),
    'sacar_lamina':            ([c('espada', 'sword.4.ogg', 0.04, 0.4, 0, 0.9)], -12.0, 0, 0.15, 0.4),
    # ---------- golpe no ar ----------
    'golpe_1':                 ([c('swish', 'swish-7.wav', 0, None, 0, 0.9)], -7.0, 0, 0.03, 0.3),
    'golpe_2':                 ([c('swish', 'swish-9.wav', 0, None, 0, 0.92)], -7.0, 0, 0.03, 0.3),
    'golpe_leve':              ([c('swish', 'swish-10.wav', 0, None, 0, 1.3)], -10.0, 0, 0.02, 0.15),
    'golpe_lamina':            ([c('swish', 'swish-3.wav', 0, None, 0, 1.05), c('espada', 'sword.4.ogg', 0.05, 0.25, -16, 1.1, 0.02)], -8.0, 0, 0.08, 0.3),
    'golpe_pesado':            ([c('melee', 'melee sound.wav', 0.0, 0.42, 0, 0.82)], -5.0, 0, 0.08, 0.55),
    # ---------- golpe que acerta ----------
    'acerta_madeira_1':        ([c('madeira', 'wood_hit_07.ogg', 0, 0.2), c('soco', 'hit09.mp3.flac', 0.12, 0.45, -3)], -2.5, 1.2, 0.08, 0.35),
    'acerta_madeira_2':        ([c('madeira', 'wood_hit_05.ogg', 0.05, 0.2), c('soco', 'hit12.mp3.flac', 0.12, 0.45, -3)], -2.5, 1.2, 0.08, 0.35),
    'acerta_panela_1':         ([c('sfx100', 'pot_01.ogg', 0.02, 0.41), c('soco', 'hit09.mp3.flac', 0.12, 0.3, -10)], -3.0, 0, 0.12, 0.45),
    'acerta_panela_2':         ([c('sfx100', 'pot_02.ogg', 0.04, 0.55)], -3.0, 0, 0.15, 0.55),
    'acerta_ferro':            ([c('sfx100', 'metal_07.ogg', 0.03, 0.5), c('soco', 'hit31.mp3.flac', 0.14, 0.45, -5)], -2.5, 1.0, 0.15, 0.5),
    'acerta_lamina':           ([c('soco', 'hit17.mp3.flac', 0.12, 0.4, -3), c('gosma', 'crack12.mp3.flac', 0.15, 0.55), c('rpg', 'blade_01.ogg', 0, 0.2, -12)], -3.0, 1.0, 0.1, 0.45),
    'acerta_machado':          ([c('madeira', 'wood_hit_03.ogg', 0, 0.22, -2, 0.85), c('gosma', 'crack12.mp3.flac', 0.15, 0.65, -2, 0.85), c('soco', 'hit21.mp3.flac', 0.13, 0.5, -3, 0.85)], -1.8, 1.4, 0.12, 0.6),
    'acerta_marreta':          ([c('madeira', 'wood_hit_09.ogg', 0, 0.2, 0, 0.72), c('madeira', 'metal_slam_01.ogg', 0.02, 0.45, -9, 0.8), c('soco', 'hit05.mp3.flac', 0.2, 0.7, -1, 0.75), c('quebra', 'bfh1_wood_breaking_02.ogg', 0, 0.2, -8, 0.8, 0.02)], -1.2, 1.8, 0.15, 0.65),
    'acerta_pregos':           ([c('madeira', 'wood_hit_07.ogg', 0, 0.2), c('rpg', 'blade_02.ogg', 0, 0.22, -11), c('soco', 'hit25.mp3.flac', 0.26, 0.6, -3), c('gosma', 'crack12.mp3.flac', 0.2, 0.4, -10)], -2.2, 1.3, 0.1, 0.4),
    'arma_quebra':             ([c('madeira', 'wood_breaking_01.ogg', 0.03, 0.45), c('quebra', 'bfh1_metal_falling_05.ogg', 0, None, -9, 1.0, 0.18)], -4.0, 0, 0.12, 0.6),
    # ---------- onde o chumbo bate ----------
    'chumbo_parede':           ([c('quebra', 'bfh1_rock_hit_01.ogg', 0, None, 0, 1.2)], -10.0, 0, 0.02, 0.12),
    'acerto_alvo':             ([c('madeira', 'wood_hit_06.ogg', 0, 0.14, 0, 1.1)], -9.0, 0, 0.04, 0.16),
    'capsula':                 ([c('quebra', 'bfh1_metal_hit_01.ogg', 0, 0.1, 0, 1.7)], -16.0, 0, 0.03, 0.08),
}


# tiros que ganham eco: (duracao s, volume do eco dB, corte dos agudos Hz)
ECO = {
    'pistola_tiro_ppq_cheio': (0.45, -9, 2600),
    'fuzil_tiro_ar15_cheio':  (0.6, -10, 2200),
    'revolver_tiro':          (0.6, -10, 1900),
    'smg_tiro':               (0.28, -11, 2600),
    'serrada_tiro':           (0.8, -5, 1100),
}


def ler(caminho):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', caminho, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    if not raw:
        sys.exit('nao li ' + caminho)
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def achar(origens, pacote, arq):
    padrao = os.path.join(glob.escape(origens), PACOTES[pacote], glob.escape(arq))
    r = sorted(glob.glob(padrao))
    if not r:
        sys.exit('falta o original ' + pacote + ': ' + arq)
    return r[0]


def camada(origens, k):
    x = ler(achar(origens, k['pacote'], k['arq']))
    x = x[int(k['ini'] * SR):int(k['fim'] * SR) if k['fim'] else len(x)].copy()
    if k['vel'] != 1.0:   # muda o tom e a duracao juntos
        n = int(len(x) / k['vel'])
        x = np.interp(np.arange(n) * k['vel'], np.arange(len(x)), x)
    x /= max(np.abs(x).max(), 1e-9)   # cada camada entra com pico 1, depois o volume dela
    x[:32] *= np.linspace(0, 1, 32)
    f = min(len(x), int(0.02 * SR))
    x[-f:] *= np.linspace(1, 0, f)
    return np.concatenate([np.zeros(int(k['em'] * SR)), x * 10 ** (k['db'] / 20)])


def gravar(x, destino):
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.raw')
        x.astype(np.float32).tofile(w)
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', w, '-c:a', 'libmp3lame', '-b:a', '56k', destino])
        if r.returncode:
            sys.exit('ffmpeg falhou em ' + destino)


def cauda(x, seg, volume_db, grave_hz):
    """eco curto e grave (ruido que some aos poucos, convolvido com o tiro): da o 'estrondo' que a gravacao seca nao tem.
    Semente fixa: rodar de novo da o mesmo arquivo."""
    n = int(seg * SR)
    ruido = np.random.default_rng(7).standard_normal(n) * np.exp(-np.linspace(0, 6, n))
    k = max(1, int(SR / grave_hz))
    ruido = np.convolve(ruido, np.ones(k) / k, 'same')   # passa-baixa simples
    ruido[:int(0.012 * SR)] = 0
    m = len(x) + n
    e = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ruido, m), m)
    e *= 10 ** (volume_db / 20) * np.abs(x).max() / max(np.abs(e).max(), 1e-9)
    e[:len(x)] += x
    return e


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    origens = sys.argv[1]
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'armas')
    os.makedirs(saida, exist_ok=True)
    for nome, (camadas, pico, sat, fade, dur) in FEITOS.items():
        partes = [camada(origens, k) for k in camadas]
        x = np.zeros(max(len(p) for p in partes))
        for p in partes:
            x[:len(p)] += p
        x /= max(np.abs(x).max(), 1e-9)
        if nome in ECO:
            x = cauda(x, *ECO[nome])
        x = x[:int(dur * SR)]
        x /= max(np.abs(x).max(), 1e-9)
        if sat:   # saturacao leve: levanta o corpo do som sem passar do pico
            x = np.tanh(x * sat) / np.tanh(sat)
        n = min(len(x), int(fade * SR))
        x[-n:] *= np.linspace(1, 0, n) ** 1.5
        x *= 10 ** (pico / 20) / max(np.abs(x).max(), 1e-9)
        d = os.path.join(saida, nome + '.mp3')
        gravar(x, d)
        print('%-26s %4.2f s %5.1f KB  rms %.1f dB' % (nome, len(x) / SR, os.path.getsize(d) / 1024, 20 * np.log10(max(np.sqrt((x ** 2).mean()), 1e-9))))


if __name__ == '__main__':
    main()
