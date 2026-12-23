# exportar.py: leva as emocoes, bocas de fala e animacoes (pulo, pegar) pro jogo.
# Gera em jogo/assets/sprites/: {n}_pulo.png, {n}_pegar.png, {n}_rostos.png
# e jogo/dados/rostos.json (onde a cara esta em cada quadro de cada folha).
# Uso: python3 exportar.py   (rodar de novo se mudar alguma cara ou folha)
import sys, os, json, shutil, importlib
sys.path.insert(0, __file__.rsplit('/',1)[0])
from PIL import Image
from offsets import achar, CAIXA, quadro, S, N
from compor import sem_olhos, PISCA_ERRO
from falar import bocas
from piscar import NOVA_PISCADA, meio, fechado
import novas
J=N+'jogo/'
A=N+'emocoes/animacoes/'
EMOCOES=['feliz','triste','bravo','assustado','surpreso','panico','chorando']
ATUACAO={'panico':novas.panico,'chorando':novas.chorando}   # a 2a coluna nao e piscada: e o queixo batendo (a iris fica parada) e o soluco de olho fechado
FOLHAS=['parado','andar','correr','pulo','pegar']
VAZIO=Image.new('RGBA',(52,64),(0,0,0,0))
out={'_sobre':'Gerado por novo-jogo/emocoes/gerador/exportar.py, nao editar a mao. Cada personagem tem uma folha de rostos: '
     'pra cada emocao, 2 colunas (cara normal, cara com o olho original pro quadro piscando), depois as bocas de fala meio e aberta. '
     'quadros[folha][i] = [dx, dy, pisca]: quanto a cara andou em relacao ao parado quadro 0, e se o quadro e de piscar. '
     'Rilley e Frankie: a 2a coluna e o olho da emocao meio fechado, e depois das bocas vem uma coluna por emocao com o olho fechado (pisca 2). '
     'panico e chorando (novas.py): a 2a coluna e o queixo batendo (os olhos iguais) e o soluco de olho fechado, que o jogo alterna sozinho. lagrimas = [x, de, ate] por onde cada lagrima desce; suor = o mesmo pra gota de suor frio do panico.',
     'emocoes':EMOCOES,'bocas':['meio','aberta'],'personagens':{}}
def cara_de(n,M,e): return novas.assustado(n) if e=='assustado' else M.EMOCOES[e]()
for n in CAIXA:
    for k in ['pulo','pegar']:   # o LM ainda nao tem pulo nem pegar: fica sem
        if os.path.exists(A+f'{n}_{k}.png'): shutil.copy(A+f'{n}_{k}.png', S+f'{n}_{k}.png')
    M=importlib.import_module(n); B=bocas(n)
    cols=[]
    for e in EMOCOES:
        if e in ATUACAO: cols+=[ATUACAO[e](n).aplicar(VAZIO), ATUACAO[e](n,True).aplicar(VAZIO)]; continue
        cara=cara_de(n,M,e); cols+=[cara.aplicar(VAZIO), (meio(cara,n) if n in NOVA_PISCADA else sem_olhos(cara,n)).aplicar(VAZIO)]
    cols+=[B['meio'].aplicar(VAZIO), B['aberta'].aplicar(VAZIO)]
    if n in NOVA_PISCADA: cols+=[ATUACAO[e](n,True).aplicar(VAZIO) if e in ATUACAO else fechado(cara_de(n,M,e),n).aplicar(VAZIO) for e in EMOCOES]
    tira=Image.new('RGBA',(52*len(cols),64),(0,0,0,0))
    for i,c in enumerate(cols): tira.alpha_composite(c,(i*52,0))
    tira.save(S+f'{n}_rostos.png')
    ref=quadro(Image.open(S+n+'_parado.png').convert('RGBA'),0)
    q={}
    for f in FOLHAS:
        if not os.path.exists(S+f'{n}_{f}.png'): continue
        im=Image.open(S+f'{n}_{f}.png').convert('RGBA'); q[f]=[]
        for i in range(im.width//52):
            erro,dx,dy=achar(ref,quadro(im,i),CAIXA[n],r=6)
            q[f].append([dx,dy,1 if erro>PISCA_ERRO else 0,erro])
        if n in NOVA_PISCADA and any(a[2] for a in q[f]):   # o quadro mais diferente da piscada e o de olho fechado
            m=max(a[3] for a in q[f] if a[2])
            for a in q[f]:
                if a[2] and a[3]>=0.75*m: a[2]=2
        q[f]=[a[:3] for a in q[f]]
        print(n,f,[(a,b,c) for a,b,c in q[f]])
    out['personagens'][n]={'folha':n+'Rostos','lagrimas':novas.LAGRIMAS[n],'suor':novas.SUOR[n],'quadros':q}
json.dump(out,open(J+'dados/rostos.json','w'),ensure_ascii=False,indent=1)
print('ok')
