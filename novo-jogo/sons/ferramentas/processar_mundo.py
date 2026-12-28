"""Sons do modo Mundo (planos/mundo.md). Gravacoes CC0 do Freesound (lista em licencas.md) cortadas e niveladas aqui, mais as notas do violao do Chaz e o som do tempo
passando, sintetizados (a mesma corda de compor_cena9.py: a frase que ele treina e o motivo da Cena 9; quem toca nota por nota e sistemas/mundo_musica.js).
Uso: python3 -I processar_mundo.py PASTA_COM_AS_PREVIAS   (numpy e ffmpeg; as previas se chamam <numero do freesound>.mp3). Grava sons/mundo/*.mp3 e anota os loops em sons/loops.json."""
import json, os, subprocess, sys
import numpy as np
SR = 32000; AQUI = os.path.dirname(os.path.abspath(__file__)); SAIDA = os.path.join(AQUI, '..', 'mundo'); rng = np.random.default_rng(23); MARGEM = 0.1
def le(pasta, n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(pasta, str(n) + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def corta(x, a, b, entra=.008, sai=.06):
    y = x[int(a * SR):int(b * SR)].copy(); e, s = int(entra * SR), int(sai * SR); y[:e] *= np.linspace(0, 1, e); y[-s:] *= np.linspace(1, 0, s) ** 1.5; return y
def passa_alta(x, f): F = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * (1 / (1 + (f / np.maximum(F, 1)) ** 6)), len(x))
def salva(nome, x, pico=.6, kb=56):   # nome com barra: outra pasta de sons
    x = x / (np.max(np.abs(x)) + 1e-9) * pico; arq = os.path.join(SAIDA, '..', nome + '.mp3') if '/' in nome else os.path.join(SAIDA, nome + '.mp3'); os.makedirs(os.path.dirname(arq), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '%dk' % kb, arq], input=(x * 32767).astype('<i2').tobytes(), check=True); print(nome, round(len(x) / SR, 2), 's', os.path.getsize(arq) // 1024, 'KB')
def loop(nome, x, a, dura, pico, corte=200, mistura=1.0):
    """o fim entra por baixo do comeco (crossfade de potencia igual) e sobra 0,1 s de margem de cada lado, como sistemas/som.js espera"""
    x = passa_alta(x, corte); m, n = int(mistura * SR), int(dura * SR); s = x[int(a * SR):int(a * SR) + n + m].copy(); k = np.linspace(0, np.pi / 2, m); y = s[:n].copy(); y[:m] = y[:m] * np.sin(k) + s[n:] * np.cos(k)
    g = int(MARGEM * SR); salva(nome, np.concatenate([y[-g:], y, y[:g]]), pico, 40); L['periodos'][(nome if '/' in nome else 'mundo/' + nome) + '.mp3'] = dura
def corda(f, d, forca=1.0, brilho=0.5):
    n = int(SR * d); per = SR / f - 0.5; q = int(per); fr = per - q; ex = rng.uniform(-1, 1, q + 1); a = 0.18 + 0.5 * brilho * forca
    for _ in range(2):
        for i in range(1, len(ex)): ex[i] = a * ex[i] + (1 - a) * ex[i - 1]
    ex -= ex.mean(); k = max(1, q // 6); ex = ex - np.roll(ex, k) * 0.8; y = np.zeros(n + q + 2); y[:q + 1] = ex; g = 0.5 ** (1 / (f * (1.15 if f < 500 else 0.8)))
    for i in range(q + 1, n): y[i] = g * (0.5 * ((1 - fr) * y[i - q] + fr * y[i - q - 1]) + 0.5 * ((1 - fr) * y[i - q - 1] + fr * y[i - q - 2 if i - q - 2 >= 0 else 0]))
    y = y[:n]; y /= np.max(np.abs(y)) + 1e-9; s = int(SR * .5); y[-s:] *= np.linspace(1, 0, s); return y * forca
def violao(f, d):
    y = corda(f, d); b = corda(f * 1.0008, d, .35, .3); y = y + b[:len(y)]; k = int(SR * .006); y[:k] += rng.normal(0, .1, k) * np.linspace(1, 0, k); n = int(SR * .9); r = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR * 6); m = len(y) + n
    y = y + np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(r / np.sqrt((r ** 2).sum()), m), m)[:len(y)] * .12; F = np.fft.rfftfreq(len(y), 1 / SR); caixa = 1 / (1 + (150 / np.maximum(F, 1)) ** 4) * (1 + .5 * np.exp(-((F - 430) / 140) ** 2) + .35 * np.exp(-((F - 950) / 260) ** 2)) / (1 + (F / 8200) ** 6)
    y = np.fft.irfft(np.fft.rfft(y) * caixa, len(y)); return np.tanh(y / np.max(np.abs(y)) * 1.2)
if __name__ == '__main__':
    P = sys.argv[1]; os.makedirs(SAIDA, exist_ok=True); arq = os.path.join(AQUI, '..', 'loops.json'); L = json.load(open(arq, encoding='utf-8'))
    x = le(P, 795558); salva('pombo_1', passa_alta(corta(x, 2.35, 3.5, .1, .3), 180), .5); salva('pombo_2', passa_alta(corta(x, 6.95, 8.1, .1, .3), 180), .5)
    salva('papagaio_assobio', passa_alta(corta(le(P, 777593), .07, .62, .01, .09), 500), .7); salva('papagaio_grito', passa_alta(corta(le(P, 879960), .02, .62), 400), .6)
    x = le(P, 705348); salva('domino_1', passa_alta(corta(x, .88, 1.1, .003), 200), .6); salva('domino_2', passa_alta(corta(x, 1.18, 1.44, .003), 200), .6); salva('domino_3', passa_alta(corta(x, .28, .48, .003), 200), .5)
    salva('vassoura', passa_alta(corta(le(P, 541702), .08, .62, .03, .1), 250), .45); x = le(P, 707525); salva('martelo_1', corta(x, .98, 1.5, .002, .15), .6); salva('martelo_2', corta(x, 1.68, 2.2, .002, .15), .6)
    salva('interfone', corta(le(P, 150441), .5, 1.25, .004, .02), .4); salva('agua', passa_alta(corta(le(P, 427392), 1.5, 3.4, .1, .5), 150), .5); salva('urubu', corta(le(P, 188041), 0, .5), .5)
    loop('amb_grilos', le(P, 746365), 4, 7, .4, 900); loop('amb_sapos', le(P, 323628), 5, 7, .5, 250)
    for n, f in (('sol', 196.0), ('re', 293.66), ('si', 493.88)): salva('violao_' + n, violao(f, 2.8), .62, 56)
    # o tempo passando: as tres cordas de tras pra frente, uma por cima da outra, e o vento subindo
    y = np.zeros(int(SR * 2.4))
    for f, t in ((196.0, 0), (293.66, .25), (493.88, .5)): c = violao(f, 2.4 - t)[::-1]; y[:len(c)] += c * .5
    r = rng.normal(0, 1, len(y)); F = np.fft.rfftfreq(len(r), 1 / SR); r = np.fft.irfft(np.fft.rfft(r) * np.exp(-((np.log(np.maximum(F, 1)) - np.log(700)) / .5) ** 2), len(r)); y += r / np.max(np.abs(r)) * .35 * np.linspace(0, 1, len(r)) ** 2; s = int(SR * .12); y[-s:] *= np.linspace(1, 0, s); salva('tempo_passa', y, .6)
    # Como aconteceu (sistemas/origem.js): a mosca, o ovo, o sino da padaria e o moinho (este, sintetizado: pedra rodando, com o tranco de cada volta)
    loop('origem/mosca', le(P, 721120), 6.4, 4, .5, 120, .5); salva('origem/mosca_vai', passa_alta(corta(le(P, 711426), .12, .7, .02, .2), 120), .55); salva('origem/ovo', passa_alta(corta(le(P, 495118), 0, .3, .002, .12), 200), .4); salva('origem/sino', passa_alta(corta(le(P, 192761), 0, .8, .003, .3), 400), .4)
    n = int(SR * 5); r = rng.normal(0, 1, n); F = np.fft.rfftfreq(n, 1 / SR); r = np.fft.irfft(np.fft.rfft(r) * np.exp(-((np.log(np.maximum(F, 1)) - np.log(330)) / .55) ** 2), n); r /= np.max(np.abs(r)); t = np.arange(n) / SR; volta = (t % 1.5) / 1.5
    loop('origem/moinho', r * (.45 + .55 * np.exp(-((volta - .3) / .16) ** 2)) + rng.normal(0, 1, n) * .02, 0, 3, .5, 150, .5)
    json.dump(L, open(arq, 'w', encoding='utf-8'), indent=1, ensure_ascii=False, sort_keys=True)
