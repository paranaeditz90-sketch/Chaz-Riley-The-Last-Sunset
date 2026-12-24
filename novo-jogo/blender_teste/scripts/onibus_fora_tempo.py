# Linha do tempo da chegada: anda reto, freia (nariz mergulha), para, balanca, abre a porta.
import json, math, sys
FPS, T, D, RR = 12, 2.6, 230, 10
v0 = 2*D/T; q = []
def add(x, merg, porta): q.append(dict(i=len(q), x=x, mergulho=merg, giro=0, porta=porta))
for k in range(6, 0, -1): add(D + v0*k/FPS, 0, 0)                          # chegando sem frear
for k in range(int(T*FPS)+1):
    t = k/FPS; u = min(t/T, 1); add(D*(1-u)**2, 1.8*min(1, t/0.25), 0)       # freada
for k in range(1, 14):
    tau = k/FPS; add(0, 1.8*math.exp(-3.2*tau)*math.cos(9*tau), 0)         # parou: corpo volta e balanca
for k in range(1, 6): add(0, 0, k/5)                                       # porta abre
x0 = q[0]['x']
for e in q: e['giro'] = (x0 - e['x'])/RR                                   # roda gira conforme andou
json.dump(dict(fps=FPS, quadros=q), open(sys.argv[1], 'w'))
print(len(q))
