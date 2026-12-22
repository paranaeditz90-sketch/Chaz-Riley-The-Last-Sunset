"""Sons do rato do esgoto (pasta sons/rato/), sintetizados do zero. Voz de roedor: guincho agudo que treme e racha, chiado de ar e
farejada. Uso: python3 sintetizar_rato.py   (precisa de numpy e ffmpeg)
Nada fica abaixo de ~150 Hz e o forte fica entre 300 Hz e 5 kHz: tem que dar pra ouvir no alto-falante do celular."""
import os, subprocess
import numpy as np
SR = 22050
rng = np.random.default_rng(31)
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'rato'); os.makedirs(SAIDA, exist_ok=True)
def t(d): return np.arange(int(SR * d)) / SR
def ruido(d): return rng.uniform(-1, 1, int(SR * d))
def faixa(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6); return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def env(x, a=0.005, s=0.05):
    n = len(x); e = np.ones(n); a = max(1, int(SR * a)); s = max(1, int(SR * s)); e[:a] = np.linspace(0, 1, a); e[-s:] *= np.linspace(1, 0, s); return x * e
def junta(*p):
    y = np.zeros(max(int(SR * i) + len(s) for i, s in p))
    for i, s in p: k = int(SR * i); y[k:k + len(s)] += s
    return y
def curva(d, pts): return np.interp(t(d), [p[0] * d for p in pts], [p[1] for p in pts])
def salva(n, x, pico=0.85):
    x = faixa(x, 170, 9000); x = np.tanh(x / np.max(np.abs(x)) * 2.0); x = x / np.max(np.abs(x)) * pico
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '56k', os.path.join(SAIDA, n + '.mp3')], input=(x * 32767).astype('<i2').tobytes(), check=True)
# guincho de roedor grande: assobio rouco com harmonicos, tremor rapido, rachadas (meia frequencia) e ar por cima
def guincho(d, pts, rouco=0.5, treme=0.05, ar=0.35):
    tt = t(d); lento = np.interp(tt, np.arange(0, d + 0.03, 0.03), rng.uniform(-1, 1, len(np.arange(0, d + 0.03, 0.03))))
    f = curva(d, pts) * (1 + treme * np.sin(2 * np.pi * 31 * tt) + 0.035 * lento); fase = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * fase) / k ** 0.9 for k in range(1, 6)); racha = np.sin(fase / 2) + 0.7 * np.sin(1.5 * fase)
    y = y + rouco * racha * (0.5 + 0.5 * np.sin(2 * np.pi * 47 * tt + 3 * lento)); y *= 1 - 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * 63 * tt))
    return y + ar * faixa(ruido(d), 1500, 7000) * 3
def pancada(d, f0, q, ar=(300, 1800), k=0.6): tt = t(d); return np.sin(2 * np.pi * (f0 * tt + f0 * 0.05 * (1 - np.exp(-tt * 30)))) * np.exp(-tt * q) + faixa(ruido(d), *ar) * np.exp(-tt * q * 1.5) * k * 3
def estalo(d=0.03, lo=1200, hi=6000): return faixa(ruido(d), lo, hi) * np.exp(-t(d) * 140) * 3

def funga(d, sobe): return env(faixa(ruido(d), 700 if sobe else 500, 4200 if sobe else 2600), 0.02, d * 0.5) * (0.7 + 0.3 * np.sin(2 * np.pi * 38 * t(d)))
for n, tempos in ((1, (0, 0.13, 0.25, 0.42)), (2, (0, 0.1, 0.2, 0.3))): salva('fareja_%d' % n, junta(*[(x, funga(0.1 + 0.03 * (i % 2), i % 2 == 0)) for i, x in enumerate(tempos)]))
salva('guincho_1', env(guincho(1.05, [(0, 620), (0.12, 1500), (0.3, 1950), (0.6, 1700), (0.8, 1850), (1, 900)]), 0.03, 0.2))
salva('guincho_2', junta((0, env(guincho(0.3, [(0, 800), (0.4, 1700), (1, 1300)]), 0.02, 0.06)), (0.3, env(guincho(0.85, [(0, 900), (0.2, 2100), (0.7, 1750), (1, 750)], 0.7), 0.02, 0.2))))
c = faixa(ruido(0.75), 1600, 7500); salva('chiado', env(c * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 34 * t(0.75)))) + 0.5 * faixa(ruido(0.75), 350, 900) * np.sin(2 * np.pi * 52 * t(0.75)), 0.05, 0.22), 0.75)
salva('bote', junta((0, env(guincho(0.42, [(0, 700), (0.25, 1500), (1, 520)], 1.1, 0.08, 0.6), 0.01, 0.12)), (0.12, env(faixa(ruido(0.22), 400, 2400), 0.08, 0.1) * 1.4)))
for n, (a, b) in enumerate(((1500, 800), (1800, 950), (1250, 1600)), 1): salva('dor_%d' % n, env(guincho(0.3 + 0.05 * n, [(0, a), (0.3, a * 1.25), (1, b)], 0.8, 0.07), 0.008, 0.1), 0.8)
salva('morte', junta((0, env(guincho(0.9, [(0, 1200), (0.15, 2100), (0.6, 1500), (1, 1000)], 0.9, 0.09), 0.02, 0.1)), (0.92, env(guincho(0.75, [(0, 1100), (0.4, 800), (1, 420)], 1.2, 0.05, 0.6), 0.03, 0.4)), (1.75, funga(0.3, False) * 0.5)))
for n, f in enumerate((210, 235, 190), 1): salva('passo_%d' % n, junta((0, pancada(0.16, f, 32)), (0.02, estalo() * 0.5), (0.045, estalo() * 0.4)), 0.75)
salva('agarra', junta((0, faixa(ruido(0.12), 500, 3500) * np.linspace(0, 1.5, int(SR * 0.12))), (0.1, pancada(0.25, 260, 18)), (0.12, estalo(0.05, 800, 4000)), (0.2, faixa(ruido(0.18), 700, 2600) * np.exp(-t(0.18) * 18))))
for n, f in ((1, 220), (2, 190)): salva('batida_%d' % n, junta((0, pancada(0.45, f, 11, (250, 2600), 1.1)), (0, estalo(0.06, 500, 5000) * 1.4), (0.07, faixa(ruido(0.3), 350, 1500) * np.exp(-t(0.3) * 14) * 1.2)), 0.95)
salva('mordida', junta((0, estalo(0.05, 1500, 7000) * 1.6), (0.015, pancada(0.14, 420, 34)), (0.05, estalo(0.04) * 0.8)))
osso = [(0.03 + i * 0.045 + rng.uniform(0, 0.02), estalo(0.05, 700, 5500) * rng.uniform(0.7, 1.6)) for i in range(9)]
salva('morde_final', junta((0, pancada(0.3, 300, 16)), *osso, (0.16, env(faixa(ruido(0.55), 300, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t(0.55))), 0.03, 0.25) * 1.6)), 0.95)
rang = lambda d, f: env(sum(np.sin(2 * np.pi * np.cumsum(curva(d, [(0, f * k), (1, f * k * 1.18)])) / SR) / k for k in (1, 2.3, 3.7)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * t(d)))), 0.01, 0.05)
salva('valvula', junta((0, rang(0.16, 640)), (0.2, rang(0.15, 720)), (0.36, estalo(0.05, 900, 6000) * 1.5), (0.36, pancada(0.12, 520, 40))), 0.8)
salva('vapor', env(faixa(ruido(1.7), 900, 8000) * curva(1.7, [(0, 1.3), (0.15, 1), (0.7, 0.8), (1, 0.2)]) + 0.5 * faixa(ruido(1.7), 300, 900), 0.03, 0.5), 0.8)
# hardcore: dentes batendo (aviso do bote de quatro), comendo, mergulho e bolhas
salva('dentes', junta((0, env(guincho(0.5, [(0, 420), (0.6, 620), (1, 980)], 1.2, 0.09, 0.5), 0.02, 0.06) * 0.5), *[(i * 0.045, estalo(0.03, 1400, 6500) * (0.9 + 0.08 * i)) for i in range(11)]), 0.9)
for n in (1, 2): salva('come_%d' % n, junta(*[(i * 0.11 + rng.uniform(0, 0.03), estalo(0.06, 500, 4500) * rng.uniform(0.6, 1.2)) for i in range(4)], (0.03, env(faixa(ruido(0.4), 350, 1700) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t(0.4) + n)), 0.03, 0.15) * 1.2)), 0.85)
def bolha(d, f): tt = t(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * tt / d)) / SR) * np.exp(-tt * 5 / d)
salva('agua', junta((0, env(faixa(ruido(0.9), 350, 6000) * np.exp(-t(0.9) * 5), 0.01, 0.3) * 3), (0, pancada(0.25, 260, 16)), *[(0.2 + rng.uniform(0, 0.6), bolha(0.07, rng.uniform(500, 1200)) * 0.5) for _ in range(9)]), 0.95)
salva('bolhas', junta(*[(i * 0.035 + rng.uniform(0, 0.02), bolha(rng.uniform(0.05, 0.1), rng.uniform(380, 900) * (1 + i * 0.03)) * rng.uniform(0.6, 1)) for i in range(22)], (0, env(faixa(ruido(0.85), 400, 2200), 0.1, 0.2) * 0.35)), 0.9)
print('ok', len(os.listdir(SAIDA)), sum(os.path.getsize(os.path.join(SAIDA, f)) for f in os.listdir(SAIDA)) // 1024, 'KB')
