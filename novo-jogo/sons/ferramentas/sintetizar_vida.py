"""Gera os sons de "vida" do cenario (pasta sons/vida/). Sao sintetizados aqui, do zero: nao vem de gravacao de ninguem.
Uso: python3 sintetizar_vida.py   (precisa de numpy e ffmpeg)"""
import os, subprocess
import numpy as np

SR = 22050
rng = np.random.default_rng(7)
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vida')

def t(d): return np.arange(int(SR * d)) / SR
def ruido(d): return rng.uniform(-1, 1, int(SR * d))
def passa_baixa(x, f):
    a = 1 - np.exp(-2 * np.pi * f / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x):
        s += a * (v - s); y[i] = s
    return y
def passa_alta(x, f): return x - passa_baixa(x, f)
def env(x, ataque=0.005, solta=0.05):
    n = len(x); e = np.ones(n); a = max(1, int(SR * ataque)); r = max(1, int(SR * solta))
    e[:a] = np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return x * e
def bip(f, d, queda=20.0): tt = t(d); return np.sin(2 * np.pi * f * tt) * np.exp(-tt * queda)
def junta(*partes):   # (inicio em segundos, sinal)
    n = max(int(SR * i) + len(s) for i, s in partes); y = np.zeros(n)
    for i, s in partes:
        k = int(SR * i); y[k:k + len(s)] += s
    return y

def salva(nome, x, pico=0.8):
    x = x / (np.max(np.abs(x)) or 1) * pico
    pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '48k', os.path.join(SAIDA, nome + '.mp3')], input=pcm, check=True)

# pingo da torneira: uma gota com o tom subindo
tt = t(0.11); salva('pingo', env(np.sin(2 * np.pi * (650 * tt + 4200 * tt * tt)) * np.exp(-tt * 38), 0.002, 0.02))
# geladeira: a borracha descolando, o baque e o motor por um instante
tt = t(1.3); motor = (np.sin(2 * np.pi * 60 * tt) + 0.5 * np.sin(2 * np.pi * 120 * tt) + 0.25 * passa_baixa(ruido(1.3), 500)) * 0.25
salva('geladeira', junta((0, env(passa_baixa(ruido(0.09), 900), 0.02, 0.04) * 0.9), (0.06, bip(95, 0.18, 25)), (0.05, env(motor, 0.2, 0.4))))
# agua da pia
x = passa_alta(passa_baixa(ruido(1.8), 3800), 700); tt = t(1.8); salva('agua', env(x * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * tt)), 0.08, 0.35), 0.55)
# descarga: agua caindo, gorgolejo e a caixa enchendo
d = 3.2; tt = t(d); base = passa_baixa(ruido(d), 1400) * np.clip(1.6 - tt * 0.55, 0.15, 1)
glu = junta(*[(1.2 + i * 0.13 + rng.uniform(0, 0.05), env(np.sin(2 * np.pi * (180 + rng.uniform(0, 140)) * t(0.08)), 0.01, 0.04) * 0.35) for i in range(9)])
salva('descarga', junta((0, env(base, 0.06, 0.6)), (0, glu)), 0.7)
# panela: tampa batendo
salva('panela', junta(*[(i * 0.11 + rng.uniform(0, 0.02), (bip(2300 + rng.uniform(-200, 200), 0.07, 60) + 0.6 * bip(3400, 0.07, 80)) * rng.uniform(0.5, 1)) for i in range(6)]), 0.5)
# computador
salva('bip', junta((0, env(bip(880, 0.07, 8), 0.003, 0.02)), (0.09, env(bip(1320, 0.1, 12), 0.003, 0.03))), 0.4)
# carro passando na rua
d = 2.6; tt = t(d); g = np.exp(-((tt - 1.2) / 0.55) ** 2); f = 85 - 22 / (1 + np.exp(-(tt - 1.2) * 9))
salva('carro', env((passa_baixa(ruido(d), 900) * 1.6 + 0.35 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4) * g, 0.1, 0.3), 0.7)
# helicoptero passando: batida das pas + ronco, chega e vai embora
d = 7.0; tt = t(d); pas = np.clip(np.sin(2 * np.pi * 12.5 * tt), 0, 1) ** 3; g = np.exp(-((tt - 3.5) / 1.9) ** 2)
salva('helicoptero', env((passa_baixa(ruido(d), 420) * (0.25 + pas * 1.6) + 0.12 * np.sin(2 * np.pi * 47 * tt) * pas + 0.04 * np.sin(2 * np.pi * 640 * tt)) * g, 0.3, 0.6))
# alarme de carro, longe
partes = []
for i in range(8):
    tt = t(0.18); f = 1250 if i % 2 == 0 else 930
    partes.append((i * 0.2, env(np.sign(np.sin(2 * np.pi * f * tt)) * 0.5, 0.005, 0.03)))
salva('alarme', passa_baixa(junta(*partes), 1500), 0.5)
# batida de asa (o morcego na janela)
salva('asa', junta(*[(i * 0.09, env(passa_alta(passa_baixa(ruido(0.05), 2500), 500), 0.005, 0.03)) for i in range(5)]), 0.5)
print('ok:', sorted(os.listdir(SAIDA)))
