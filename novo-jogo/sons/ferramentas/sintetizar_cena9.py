"""Sons da Cena 9, a roca (pasta sons/roca/). Tudo sintetizado aqui, do zero, menos os passarinhos: esses sao a gravacao CC0
'Ambient Bird Sounds', de isaiah658 (opengameart.org/content/ambient-bird-sounds), cortada em loop.
Uso: python3 sintetizar_cena9.py [birds-isaiah658.ogg]   (precisa de numpy e ffmpeg; sem o .ogg, os passarinhos ficam como estao)
DESDE 23/12/2026 nada daqui toca mais no jogo: o LM pediu sons reais, e processar_roca.py cortou gravacoes no lugar (rodar este aqui
poe os sinteticos por cima delas).
Nada fica abaixo de ~150 Hz: tem que dar pra ouvir no alto-falante do celular."""
import json, os, subprocess, sys
import numpy as np

SR = 22050
rng = np.random.default_rng(9)
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'roca')
os.makedirs(SAIDA, exist_ok=True)

def t(d): return np.arange(int(SR * d)) / SR
def ruido(d): return rng.uniform(-1, 1, int(SR * d))
def faixa(x, lo, hi):   # passa-faixa pela transformada (bordas suaves)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def env(x, a=0.005, s=0.05):
    n = len(x); e = np.ones(n); a = max(1, int(SR * a)); s = max(1, int(SR * s))
    e[:a] = np.linspace(0, 1, a); e[-s:] *= np.linspace(1, 0, s); return x * e
def bip(f, d, q): tt = t(d); return np.sin(2 * np.pi * f * tt) * np.exp(-tt * q)
def junta(*partes):
    n = max(int(SR * i) + len(s) for i, s in partes); y = np.zeros(n)
    for i, s in partes: k = int(SR * i); y[k:k + len(s)] += s
    return y
def soma(*xs): return junta(*[(0, x) for x in xs])
def garganta(freq, forma, aspero=0.0):   # corda (serra) passando por um bico: freq em Hz ponto a ponto
    fase = np.cumsum(freq) / SR; n = len(freq)
    y = sum(np.sin(2 * np.pi * k * fase) / k ** 0.8 for k in range(1, 9))
    if aspero: y *= 1 - aspero * (0.5 + 0.5 * np.sin(2 * np.pi * 47 * np.arange(n) / SR))
    return sum(faixa(y, c * 0.75, c * 1.3) * g for c, g in forma) + 0.25 * y
def salva(nome, x, pico=0.8, taxa='56k'):
    x = faixa(x, 150, 9500); x = x / (np.max(np.abs(x)) or 1) * pico
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', taxa, os.path.join(SAIDA, nome + '.mp3')],
                   input=(x * 32767).astype('<i2').tobytes(), check=True)
def curva(d, pts): return np.interp(t(d), [p[0] for p in pts], [p[1] for p in pts])

BICO = [(1150, 1.0), (2300, 0.6), (3400, 0.25)]
# galo: co, co-ri, cooo que cai no fim; com um eco fraco de quintal
def silaba(d, pts, asp=0.25): return env(garganta(curva(d, pts), BICO, asp), 0.02, 0.06)
galo = junta((0, silaba(0.2, [(0, 470), (0.08, 620), (0.2, 560)])), (0.26, silaba(0.17, [(0, 620), (0.17, 760)])),
             (0.46, silaba(0.36, [(0, 780), (0.12, 930), (0.36, 860)])), (0.84, silaba(1.0, [(0, 860), (0.15, 900), (0.6, 780), (1.0, 470)], 0.4)))
salva('galo', junta((0, galo), (0.19, faixa(galo, 300, 2200) * 0.22), (0.41, faixa(galo, 300, 1600) * 0.1)), 0.7)
# galinha: "poc, poc", e o "poc poc poooc" mais comprido
def poc(f=430, d=0.09): return env(garganta(curva(d, [(0, f), (d * 0.3, f * 1.35), (d, f * 0.8)]), BICO, 0.3), 0.006, 0.05)
for n in range(3):
    partes, k = [], 0
    for i in range(3 + n): partes.append((k, poc(rng.uniform(380, 480)) * rng.uniform(0.6, 1))); k += rng.uniform(0.17, 0.34)
    if n == 2: partes.append((k, env(garganta(curva(0.42, [(0, 420), (0.12, 760), (0.42, 520)]), BICO, 0.4), 0.02, 0.15)))
    salva('galinha_%d' % (n + 1), junta(*partes), 0.7)
# papel: estalinhos curtos por cima do roçar. Dobra = roçar e o vinco sendo passado
def papel(d, n, forca=1.0):
    y = faixa(ruido(d), 1800, 7000) * 0.12 * np.sin(np.pi * np.linspace(0, 1, int(SR * d)))
    for _ in range(n):
        dd = rng.uniform(0.004, 0.018); k = int(rng.beta(2, 2.4) * (len(y) - SR * 0.03)); s = env(faixa(ruido(0.03), rng.uniform(900, 2500), rng.uniform(3500, 8000))[:int(SR * dd)], 0.001, dd * 0.7)
        y[k:k + len(s)] += s * rng.uniform(0.2, 1) * forca
    return y
salva('papel_abre', papel(0.7, 46), 0.75)
for n in range(3):
    tt = t(0.24); vinco = faixa(ruido(0.24), 1500, 5200) * np.sin(np.pi * tt / 0.24) ** 2 * 0.5
    salva('papel_dobra_%d' % (n + 1), junta((0, papel(0.32, 22)), (0.3, vinco), (0.52, bip(620, 0.05, 90) * 0.3)), 0.75)
salva('papel_teima', papel(0.5, 60, 0.7), 0.6)
# porta velha: a dobradica prende e solta (pulsos cada vez mais juntos), e o trinco
def range_(d, a, b):
    y = np.zeros(int(SR * d)); k = 0.0
    while k < d - 0.03:
        s = sum(bip(f * rng.uniform(0.97, 1.03), 0.028, 130) * g for f, g in [(410, 1), (930, 0.7), (1700, 0.4), (2600, 0.2)]); i = int(k * SR)
        y[i:i + len(s)] += s[:len(y) - i] * rng.uniform(0.6, 1); k += 1 / (a + (b - a) * np.sin(np.pi * k / d)) * rng.uniform(0.85, 1.15)
    return env(y, 0.05, 0.15)
trinco = junta((0, soma(bip(1900, 0.04, 110), bip(760, 0.05, 80), env(faixa(ruido(0.03), 700, 4000), 0.001, 0.02))), (0.09, bip(1500, 0.05, 100) * 0.7))
salva('porta_range', junta((0, trinco), (0.2, range_(1.1, 26, 88) * 0.8)), 0.7)
salva('armario_range', range_(0.7, 40, 120), 0.55)
# degrau de madeira: batida oca com um rangidinho; e a escada encostando na casa
def madeira(f): return junta((0, env(faixa(ruido(0.05), 300, 2600), 0.001, 0.04) * 0.6 + bip(f, 0.05, 40)), (0.004, bip(f * 2.3, 0.08, 45) * 0.6))
for n, f in enumerate((280, 330, 305)): salva('degrau_%d' % (n + 1), junta((0, madeira(f)), (0.07, range_(0.16, 40, 70) * 0.18)), 0.75)
salva('escada_encosta', junta((0, madeira(250)), (0.1, madeira(320) * 0.7), (0.19, madeira(290) * 0.35)), 0.8)
# telha de barro no peso do pe
for n, f in enumerate((880, 990)): salva('telha_%d' % (n + 1), junta((0, soma(bip(f, 0.09, 50), bip(f * 2.41, 0.07, 70) * 0.5, env(faixa(ruido(0.05), 900, 5000), 0.001, 0.04) * 0.5)), (0.06, bip(f * 1.13, 0.06, 70) * 0.35)), 0.6)
# pano
salva('pano', env(faixa(ruido(0.45), 500, 3200), 0.12, 0.25) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t(0.45))), 0.45)

# loops: 0,1 s de margem de cada lado (igual ao processar_novos.py) e o tamanho do miolo em loops.json
def loop(nome, x, pico, per):
    m = int(SR * 0.1); salva(nome, np.concatenate([x[-m:], x, x[:m]]), pico, '64k'); per['roca/%s.mp3' % nome] = round(len(x) / SR, 3)
arq = os.path.join(AQUI, '..', 'loops.json'); L = json.load(open(arq))
loop('amb_chiado_tv', faixa(ruido(3), 900, 6500) + 0.12 * np.sin(2 * np.pi * 1000 * t(3)), 0.5, L['periodos'])
if len(sys.argv) > 1:
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ss', '0.3', '-t', '14', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout
    x = faixa(np.frombuffer(pcm, '<i2').astype(float) / 32768, 900, 9000); f = SR   # 1 s de emenda: o fim some por cima do comeco
    r = np.sqrt(np.linspace(0, 1, f)); y = x[:-f].copy(); y[:f] = x[:f] * r + x[-f:] * r[::-1]
    loop('amb_passaros', y, 0.7, L['periodos'])
json.dump(L, open(arq, 'w', encoding='utf-8'), indent=1, sort_keys=True)
