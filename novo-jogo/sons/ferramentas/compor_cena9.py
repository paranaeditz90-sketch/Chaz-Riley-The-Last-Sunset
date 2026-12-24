"""A musica da Cena 9 (cinema). Composta e sintetizada aqui, do zero, pra este jogo: nenhuma melodia, gravacao ou amostra de fora.
A ideia: duas notas que caem (Re, Si), o intervalo de quem chama "mae" de longe. Violao de aco na chegada (LM, 23/12: o Chaz tem um violao e uma banda com a Frankie; o motivo pode virar o
tema da banda, mas aqui ninguem toca em cena: o momento e do LM); a casa devolve a
chamada em pedacos, um pra cada coisa que o LM olha; na estrada o tema toca inteiro com a sanfona, e na ultima vez a segunda nota nao vem.
Silencio de proposito: do bilhete ate "Tem bolo.", a escada inteira, e o fim da estrada.
Uso: python3 compor_cena9.py  (numpy e ffmpeg; grava sons/roca/mus9_*.mp3). Tudo se ouve no alto-falante do celular: o corpo fica acima de 200 Hz."""
import os, subprocess
import numpy as np
SR = 32000; rng = np.random.default_rng(909)
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'roca')
N = {n + str(o): 440 * 2 ** ((i - 9) / 12 + o - 4) for o in range(2, 7) for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}

def corda(f, d=4.0, forca=1.0, brilho=0.5):
    """uma corda dedilhada: ruido curto rodando num atraso afinado (Karplus-Strong), dedo a 1/6 do cavalete"""
    n = int(SR * d); per = SR / f - 0.5; L = int(per); fr = per - L; ex = rng.uniform(-1, 1, L + 1); a = 0.18 + 0.5 * brilho * forca
    for _ in range(2):
        for i in range(1, len(ex)): ex[i] = a * ex[i] + (1 - a) * ex[i - 1]
    ex -= ex.mean(); k = max(1, L // 6); ex = ex - np.roll(ex, k) * 0.8; y = np.zeros(n + L + 2); y[:L + 1] = ex; g = 0.5 ** (1 / (f * (1.15 if f < 500 else 0.8)))
    for i in range(L + 1, n):   # atraso com fracao, pra afinar certo
        y[i] = g * (0.5 * ((1 - fr) * y[i - L] + fr * y[i - L - 1]) + 0.5 * ((1 - fr) * y[i - L - 1] + fr * y[i - L - 2 if i - L - 2 >= 0 else 0]))
    y = y[:n]; y /= np.max(np.abs(y)) + 1e-9; f_ = int(SR * 0.4); y[-f_:] *= np.linspace(1, 0, f_); return y * forca
def violao(nota, d=4.0, forca=1.0):
    """violao de aco: uma corda so, o estalo do dedo na frente e a vibracao em dois planos (o tom respira de leve no fim)"""
    f = N[nota]; y = corda(f, d, forca, 0.5); b = corda(f * 1.0008, d, forca * 0.35, 0.3); y = y + b[:len(y)]; k = int(SR * 0.006); y[:k] += rng.normal(0, 0.10 * forca, k) * np.linspace(1, 0, k); return y
def sanfona(notas, d, vol=1.0):
    """sanfona baixinha: duas palhetas quase juntas, o fole abrindo e fechando"""
    t = np.arange(int(SR * d)) / SR; y = np.zeros(len(t))
    for q in notas:
        for det in (0.9985, 1.0018):
            f = N[q] * det * (1 + 0.0012 * np.sin(2 * np.pi * 4.3 * t + rng.uniform(0, 6))); fase = 2 * np.pi * np.cumsum(f) / SR; y += sum(np.sin(k * fase + k) / k ** 1.5 for k in range(1, 7))
    fole = np.interp(t, [0, d * 0.45, d * 0.8, d], [0, 1, 0.75, 0]) ** 1.4; return y * fole * vol / (len(notas) * 4)
class Pauta:
    def __init__(s, d): s.y = np.zeros(int(SR * d))
    def poe(s, t, x, v=1.0): i = int(SR * t); n = min(len(x), len(s.y) - i); s.y[i:i + n] += x[:n] * v
    def v(s, t, nota, f=0.7, d=4.0): s.poe(t + rng.uniform(0, .024), violao(nota, d, f * rng.uniform(.93, 1.04)))
def sala(x, quanto=0.22, dura=1.5):
    n = int(SR * dura); r = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR * 4.2); F = np.fft.rfftfreq(n, 1 / SR); r = np.fft.irfft(np.fft.rfft(r) / (1 + (F / 2600) ** 2) * (F > 250), n); r /= np.sqrt(np.sum(r ** 2)); m = len(x) + n; w = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(r, m), m)[:len(x)]; return x + w * quanto
def salva(nome, x, pico):
    x = sala(x); F = np.fft.rfftfreq(len(x), 1 / SR); caixa = 1 / (1 + (150 / np.maximum(F, 1)) ** 4) * (1 + 0.5 * np.exp(-((F - 430) / 140) ** 2) + 0.35 * np.exp(-((F - 950) / 260) ** 2)) / (1 + (F / 8200) ** 6)   # o bojo do violao
    x = np.fft.irfft(np.fft.rfft(x) * caixa, len(x)); f = int(SR * 0.5); x[-f:] *= np.linspace(1, 0, f); x = np.tanh(x / np.max(np.abs(x)) * 1.25) / np.tanh(1.25) * pico
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', os.path.join(SAIDA, nome + '.mp3')], input=(x * 32767).astype('<i2').tobytes(), check=True)
    r = np.sqrt(np.mean(x ** 2)); print(nome, round(len(x) / SR, 1), 's, media', round(20 * np.log10(r), 1), 'dB')
# a chegada: arpejo solto, e a chamada duas vezes. Para antes dele gritar
p = Pauta(9)
for t, n, f in [(0, 'G3', .6), (.62, 'D4', .45), (1.24, 'G4', .5), (2.0, 'D5', .8), (2.7, 'B4', .7), (4.0, 'E3', .5), (4.5, 'B3', .4), (5.0, 'D5', .72), (5.75, 'B4', .55)]: p.v(t, n, f, 4.5)
salva('mus9_chegada', p.y, .6)
# os pedacos que a casa devolve
for i, notas in enumerate([[(0, 'D5', .7), (.8, 'B4', .55)], [(0, 'B4', .6), (.75, 'A4', .5), (1.5, 'G4', .5), (1.52, 'C4', .4)], [(0, 'E5', .6), (.7, 'D5', .55), (1.9, 'A4', .4)], [(0, 'G3', .55), (.16, 'D4', .5), (.32, 'G4', .55), (.5, 'B4', .6), (1.3, 'D5', .65)]], 1):
    p = Pauta(5.5)
    for t, n, f in notas: p.v(t, n, f, 4.5)
    salva('mus9_casa_%d' % i, p.y, .5)
# depois de "Tem bolo.": uma nota so
p = Pauta(5); p.v(0, 'B3', .6, 4.6); salva('mus9_bolo', p.y, .45)
# a estrada: 23 s. 0 a 7 a camera sobe; 7 o sol; 17,5 a musica para; 19 a chamada, so a primeira nota
p = Pauta(24); passo = .56
ACORDES = [(0, ['G3', 'D4', 'G4', 'B4']), (1, ['F#3', 'D4', 'A4', 'D4']), (2, ['E3', 'B3', 'G4', 'B4']), (3, ['C3', 'G3', 'E4', 'G4']), (4, ['G3', 'D4', 'B4', 'D4']), (5, ['D3', 'A3', 'F#4', 'A4']), (6, ['C3', 'G3', 'D4', 'E4'])]
for c, ns in ACORDES:
    for j, n in enumerate(ns): p.v(c * passo * 4 + j * passo + .02 * c, n, .5 - .07 * (j % 2), 3.6)
CANTO = [(2.24, 'D5', .8), (2.95, 'B4', .7), (4.5, 'A4', .55), (5.1, 'G4', .6), (6.72, 'D5', .85), (7.4, 'B4', .7), (8.0, 'E5', .75), (9.0, 'D5', .8), (10.1, 'B4', .7), (11.2, 'A4', .65), (12.0, 'F#4', .55), (13.44, 'G4', .7), (14.0, 'A4', .65), (14.6, 'B4', .7), (15.8, 'A4', .6), (19.2, 'D5', .8)]
for t, n, f in CANTO: p.v(t, n, f, 4.6)
for t, ns, d, v in [(6.6, ['G4', 'B4'], 3.2, .5), (9.0, ['B3', 'D4', 'G4'], 3, .62), (11.1, ['A3', 'D4', 'F#4'], 2.9, .66), (13.3, ['C4', 'E4', 'G4'], 4.4, .6)]: p.poe(t, sanfona(ns, d, v))
salva('mus9_estrada', p.y, .72)
# o motivo sozinho, pra ouvir (e pra virar o tema da banda um dia): Re Si, La Sol, e a pergunta no ar. Nao vai no jogo
p = Pauta(11)
for t, n, f in [(0, 'G3', .5), (.02, 'D5', .8), (.75, 'B4', .7), (2.2, 'E3', .45), (2.25, 'A4', .6), (2.85, 'G4', .6), (4.4, 'C4', .45), (4.42, 'D5', .8), (5.1, 'B4', .7), (5.7, 'E5', .7), (6.6, 'D5', .75), (8.0, 'D4', .4), (8.03, 'A4', .6)]: p.v(t, n, f, 4.5)
salva('previa_motivo_cena9', p.y, .7)
