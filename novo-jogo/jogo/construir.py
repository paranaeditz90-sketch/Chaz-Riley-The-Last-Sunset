#!/usr/bin/env python3
# Junta tudo num HTML so (saida/jogo.html), com imagens e sons embutidos.
# Uso: python3 construir.py        (precisa de Python 3 e Pillow; nada mais)
import base64, json, os, sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
def caminho(*p): return os.path.join(AQUI, *p)
def ler(*p): return open(caminho(*p), encoding='utf-8').read()

# ordem importa: cada arquivo pode usar o que veio antes
ARQUIVOS = [
    'motor/base.js',
    'motor/placa3d.js',      # os mesmos dois desenhistas pela placa de video (WebGL2); sem ela, vale o desenho por codigo
    'motor/revelar.js',      # a ultima conta de cada ponto dos dois desenhistas em 3D, por tabela
    'motor/fisica.js',
    'motor/mapa.js',
    'motor/personagens.js',
    'sistemas/som.js',
    'sistemas/dialogo.js',
    'sistemas/npcs.js',
    'sistemas/itens.js',
    'sistemas/grupo.js',        # a mochila, as armas e a municao de CADA um, e a regra do fogo amigo
    'sistemas/inventario.js',   # a mochila: 3 espacos sem ela, 10 com
    'sistemas/rostos.js',
    'sistemas/armas_arte.js',  # o pixel art de cada arma e o giro
    'sistemas/municao.js',     # municao contada (missao e historia); na fase de teste e infinita
    'sistemas/arma.js',
    'sistemas/alvos.js',
    'sistemas/estado_ia.js',
    'motor/particulas.js',
    'motor/giro.js',          # sempre deitado: gira a pagina num celular em pe
    'motor/camera.js',
    'motor/desenho.js',
    'motor/tela.js',
    'motor/controles.js',
    'motor/hud_arte.js',      # a arte da interface: placas, icones, rachadura, sangue, faixa
    'motor/hud_ferido.js',    # a interface se machuca junto com o personagem
    'motor/hud_grupo.js',     # os companheiros na tela: plaquinhas e o aviso de fora da tela
    'motor/interface.js',   # cartao do personagem, atalhos, menu, mochila aberta e o corpo
    'motor/aviso.js',          # aviso +18 antes do menu
    'motor/morte.js',          # cartao de morte: quem, do que e o que teria salvado
    'motor/menu_arte.js',     # menu inicial, a arte: sala, janela, PC, cafe, folhagem, fogo
    'motor/menu_luta.js',     # menu inicial: a luta que passa atras das escolhas
    'sistemas/capitulo.js',   # a historia de no em no: a arvore de cada capitulo (dados/capitulos.json)
    'sistemas/papeis.js',       # quem chega da roca: troca folhas, cores, vozes e nomes entre o LM e quem foi escolhido
    'motor/salvar.js',        # o save: capitulo da historia, tentativas contra chefe, aparelho e banco da pagina
    'motor/menu.js',          # menu inicial: as teclas do PC sao os botoes; paginas e o que se mexe
    'motor/arvore.js',        # a tela da arvore do capitulo, com a linha do tempo
    'motor/ritmo.js',         # mostrar FPS, e os graficos leves que ligam e desligam sozinhos
    'sistemas/caixa_fala.js',
    'sistemas/cena.js',
    'sistemas/luz.js',
    'sistemas/camadas.js',    # o que nao se mexe fica guardado pronto; por quadro so o pedaco que se mexe
    'sistemas/movimento.js',  # movimento natural em cima dos sprites (mola da cabeca, esticar, rabo, respirar)
    'sistemas/sentado.js',    # ator sentado montado por codigo a partir do quadro de pe (sofa, banco do onibus)
    'sistemas/veiculos.js',   # onibus, ambulancia e carros (carroceria pronta em canvas; so roda, porta e luz ao vivo)
    'sistemas/cenarios.js',
    'sistemas/vida.js',   # o que se mexe e faz barulho sozinho nos cenarios, e o toque nas coisas do AP
    'sistemas/apartamento.js',  # cozinha, corredor, banheiro e quarto do AP, e o zoom da camera la dentro
    'sistemas/cena2.js',      # Cena 2: trecho jogavel, ambulancia, mercado, rua (usa cena.js e cenarios.js)
    'sistemas/cena3.js',      # Cena 3: TV do apartamento, caneca de cafe (usa cena2.js)
    'sistemas/cena4.js',      # Cena 4: corredor, aviso de amizade, jornal e zoom na TV (usa cena2.js e cena3.js)
    'sistemas/cena5.js',      # Cena 5: escolhas, alerta no celular, porta arrombada e a luta (usa cena2 a cena4)
    'sistemas/cena6.js',      # Cena 6: barricada, duto, machado e a fogueira (usa cena2 e cena5)
    'sistemas/cena7.js',      # Cenas 7 e 8: a avenida, a ambulancia, o posto e a foto (usa cena2, cena5 e cena6)
    'sistemas/cutscene8b.js',   # a cutscene da 8B aprovada pelo LM, com a chegada e a corrida antes (renderizador proprio, desenhos dele)
    'sistemas/cena8b.js',     # Cena 8B: liga a cutscene na historia (quem cai, galoes, confianca)
    'sistemas/cena9.js',      # Cena 9: a roca, a casa vazia, o bilhete e o telhado (usa cena6, cena7 e as folhas da 8B)
    'sistemas/atuacao.js',    # o corpo dos personagens nas cenas: susto, patas na boca, mao tremendo, agachado, o abraco
    'sistemas/direcao.js',    # a camera das cenas de historia: enquadra quem fala, barras, fusao entre lugares
    'sistemas/palco.js',       # o palco: o jeito de filmar da 8B em pecas, pras cenas do capitulo
    'sistemas/cena9_lugar.js', # o sitio da mae do LM em 3D, por fora e por dentro (pro palco)
    'sistemas/marionete3d.js',   # o corpo e a cara de quem atua nas cutscenes do palco, montados dos desenhos aprovados
    'sistemas/elevador3d.js',  # Cena 1: o hall, a cabine e a chegada no terceiro andar (usa o corredor da porta3d)
    'sistemas/onibus3d.js',  # Cena 1: o ponto, o onibus amarelo por dentro e o reflexo do LM
    'sistemas/porta3d.js',     # Cena 4: a porta da Frankie, o corredor e um pedaco do AP dela
    'sistemas/escada3d.js',    # Cena 6: o que vem depois do tiro, filmado no mesmo lugar
    'sistemas/escolhas_cena.js',  # as escolhas dentro do elevador, do onibus e da porta da Frankie
    'sistemas/escada_decisao.js', # Cena 6: atirar ou nao no urso, filmado no palco por cima do ombro do LM
    'sistemas/cena9_cinema.js', # Cena 9 (cinema): a mesma cena filmada no palco, sem corte. So no botao dela
    'sistemas/proto3d_folhas.js', # o sitio em 3D jogavel: monta os quadros do LM armado e do infectado
    'sistemas/proto3d_gente.js',  # o sitio em 3D jogavel: por onde se passa, os amigos que seguem, o infectado
    'sistemas/proto3d.js',        # o sitio em 3D jogavel (prototipo do 2D em 3D): visoes, toque, escopeta, mochila
    'sistemas/jogo3d.js',         # andar em 2D com 3D dentro da historia: direcional, Correr, Visao, objetivo (usa as pecas do sitio 3D)
    'sistemas/rua3d_lugar.js',    # a rua das 18:00 em 3D: predios, postes, onibus, ambulancia, carros
    'sistemas/rua3d.js',          # a rua (LM) jogavel em 3D, no lugar da cena 'rua'
    'sistemas/garagem3d_lugar.js', # a garagem do predio em 3D: vagas, carros, portao, a luz do pisca-alerta
    'sistemas/garagem3d.js',      # a garagem (Frankie) jogavel em 3D, entre a escada e o carro (Cena 6, fugir)
    'sistemas/carro3d.js',        # dentro do carro, ainda na garagem: o radio, a cadeirinha, quem bate no vidro
    'sistemas/estrada3d_lugar.js', # a avenida de noite correndo pelos vidros do carro
    'sistemas/estrada3d.js',      # "Pra onde?" (carro7) filmado dentro do carro
    'sistemas/mercado3d_lugar.js', # o mercado Santo Antonio em 3D: gondolas, geladeira, caixa
    'sistemas/mercado3d.js',      # o mercado (Chaz) jogavel em 3D, no lugar da cena 'mercado'
    'sistemas/sunset.js',        # Project Sunset (Parte 2): o prologo
    'sistemas/sunset1.js',       # Project Sunset, capitulo 1: a rua ate o hospital
    'sistemas/apartamento3d_lugar.js', # o AP em 3D: a mesma sala da cena 2D, com fundo, moveis e o corredor do predio
    'sistemas/apartamento3d.js',  # a noite do alerta: a porta arrombada e a luta, na mao do jogador
    'sistemas/barricada3d.js',    # quem barrou a porta: a barricada cede e o LM volta pelo corredor (Cena 6, ficar)
    'sistemas/mochila3d.js',      # a conversa da mochila com a Frankie: contar da escopeta ou mentir (roda dentro da noite, janela3d.js)
    'sistemas/ligacao3d.js',      # a ligacao da mae: atender ou deixar tocar, o brigadeiro na pia e a chamada perdida no carro
    'sistemas/janela3d.js',       # os sete minutos antes do alerta: Rilley na janela, as balas (usa apartamento3d_lugar, apartamento3d e jogo3d)
    'sistemas/acoes.js',      # animacoes de corpo por cima do sprite (golpe, mordida...)
    'sistemas/ferimento.js',
    'sistemas/corpo_mapa.js', # onde fica o braco, a perna, o tronco e o pescoco em cada quadro
    'sistemas/sangue.js',     # sangue e curativo pintados no proprio corpo, braco arrancado
    'sistemas/sofrer.js',     # a dor que continua em toda acao: careta, corpo curvado, tremor, recarga sofrida
    'sistemas/zumbis.js',
    'sistemas/presa.js',      # em quem do grupo cada infectado vai, e o companheiro em apuros
    'sistemas/bando.js',      # dificuldade, barulho que chama bando, investida, escalar degrau e avisos de perigo
    'sistemas/bote.js',       # o bote do corredor (salta, derruba, fica por cima)
    'sistemas/efeitos.js',     # o que se ve nos inimigos: acerto, aviso, marca da variante
    'sistemas/variantes.js',  # corredor, vomitador, sapador, incendiario e os perigos deles (fogo, vomito)
    'sistemas/sobrevivencia.js',  # folego, curativo, infeccao escondida, virar zumbi e as poses de quem nao ta bem
    'sistemas/companheiros.js',  # a cabeca de quem voce nao esta controlando: segue, luta, se trata, divide
    'sistemas/andy.js',          # o primo do Chaz, atras dele na fase de teste
    'sistemas/dor.js',
    'sistemas/chefe_corpo.js',   # o corpo do rato do esgoto (pecas da arte do LM)
    'sistemas/chefe_esgoto.js',  # a galeria onde ele mora, as valvulas
    'sistemas/chefe_esperto.js', # o que so o rato do hardcore sabe fazer
    'sistemas/chefe_rato.js',    # a luta: aviso, agarrao, finalizadores, dificuldade
    'sistemas/missao.js',     # a missao do carro: relogio, ceu, ondas, objetivo e as telas de fim
    'sistemas/mundo_lugar.js',  # modo Mundo: a pintura do quarteirao, em qualquer idade (planos/mundo.md)
    'sistemas/mundo_gente.js',  # modo Mundo: a rotina, a memoria e o desenho de quem mora la
    'sistemas/mundo.js',        # modo Mundo: os dois tempos, relogio, luz, chuva, carros, o violao do Chaz
    'sistemas/origem.js',       # Como aconteceu: a abertura sem fala (usa a rua e a gente do modo Mundo)
    'sistemas/celular.js',      # o celular na tela, quando alguem olha a hora numa cena
    'motor/laco.js',
]

def sem_notas(o):
    # tira as chaves que comecam com _ (sao so explicacoes pra gente)
    if isinstance(o, dict): return {k: sem_notas(v) for k, v in o.items() if not k.startswith('_')}
    if isinstance(o, list): return [sem_notas(v) for v in o]
    return o

def dados(nome): return sem_notas(json.loads(ler('dados', nome)))

def data_uri(arq):
    ext = os.path.splitext(arq)[1].lower()
    tipo = {'.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav'}.get(ext)
    if not tipo: sys.exit('formato nao suportado: ' + arq)
    return 'data:' + tipo + ';base64,' + base64.b64encode(open(arq, 'rb').read()).decode()

def caixas_do_3(arq, ql, qa, de=32):
    # acha o "3" claro no peito de cada quadro (ou a nuvem rosa do LM), pra nao ficar espelhado quando o personagem vira
    im = Image.open(arq).convert('RGBA'); res = []
    for i in range(im.width // ql):
        pts = [(x, y) for x in range(ql) for y in range(de, 56 if de == 32 else qa)
               if (lambda p: p[3] and (p[:3] in ((238, 186, 214), (202, 163, 175)) or (abs(p[0] - 238) < 6 and abs(p[2] - 200) < 8 and p[1] > 215)))(im.getpixel((i * ql + x, y)))]
        res.append([min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)] if pts else None)
    return res

def cutscene8b():
    """As folhas da cutscene da 8B: {nome: [largura do quadro, png em base64]}."""
    pasta = caminho('assets/cutscene8b')
    with open(os.path.join(pasta, 'quadros.json'), encoding='utf-8') as f:
        quadros = json.load(f)
    return {n: [fw, data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]] for n, fw in quadros.items()}


def folhas_cena9():
    """As poses da Cena 9 (cinema), feitas em ferramentas/desenhar_cena9.py: {nome: [largura do quadro, png, png virado]}."""
    pasta = caminho('assets/cena9'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8'))
    b = lambda n: data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]
    return {n: [fw, b(n)] + ([b(n + '_v')] if os.path.exists(os.path.join(pasta, n + '_v.png')) else []) for n, fw in q.items()}

def folhas_proto3d():
    """O sitio em 3D jogavel: as patas do LM em primeira pessoa e ele de costas armado (ferramentas/desenhar_patas_3d.py e desenhar_lm_costas.py)"""
    pasta = caminho('assets/proto3d'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8'))
    return {n: [fw, data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]] for n, fw in q.items()}

def folhas_escada6():
    pasta = caminho('assets/escada6'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8'))   # ferramentas/desenhar_lm_costas.py
    return {n: [fw, data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]] for n, fw in q.items()}

def folhas_janela():
    pasta = caminho('assets/janela'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8'))   # ferramentas/desenhar_mao_rilley.py
    return {n: [fw, data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]] for n, fw in q.items()}

def folhas_ligacao():
    """O LM com o celular na orelha (ferramentas/desenhar_ligacao.py)"""
    pasta = caminho('assets/ligacao'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8'))
    return {'nomes': q['nomes'], 'folhas': {n: [fw] + [data_uri(os.path.join(pasta, n + v + '.png')).split(',', 1)[1] for v in (('', 'V') if n in q['virados'] else ('',))] for n, fw in q['larg'].items()}}
def folhas_mochila():
    """A atuacao da conversa da mochila (ferramentas/desenhar_mochila.py): folhas [largura, normal, do outro lado] e o nome de cada quadro"""
    pasta = caminho('assets/mochila'); q = json.load(open(os.path.join(pasta, 'quadros.json'), encoding='utf-8')); b = lambda n: data_uri(os.path.join(pasta, n + '.png')).split(',', 1)[1]
    return {'nomes': q['nomes'], 'folhas': {n: [fw, b(n)] + ([b(n + '_v')] if os.path.exists(os.path.join(pasta, n + '_v.png')) else []) for n, fw in q['larg'].items()}}

def folhas_costas():
    """Chaz, Rilley e Frankie de costas (ferramentas/desenhar_costas.py): quadros de 64, 0 parado, 1 a 4 andando, 5 olhando pra cima"""
    return {q + 'Costas': [64, data_uri(caminho('assets/sprites', q + '_costas.png')).split(',', 1)[1]] for q in ('chaz', 'rilley', 'frankie')}

def folhas_solto3d():
    """De costas, andando, correndo e parado, de quem se controla no 2D com 3D (ferramentas/desenhar_chaz_costas.py): 24 quadros de 72"""
    return {'chazAnda3d': [72, data_uri(caminho('assets/sprites', 'chaz_costas_anda.png')).split(',', 1)[1]]}

def folhas_sunset():
    """Project Sunset, capitulo 1: o susto e o odio (ferramentas/desenhar_sunset1.py), quadros de 52"""
    return {n: [52, data_uri(caminho('assets/sunset', n + '.png')).split(',', 1)[1]] for n in ('chazSusto', 'lmSusto')}

def folhas_mundo():
    """Modo Mundo: dados/mundo.json e as folhas de assets/mundo (ferramentas/desenhar_moradores.py e desenhar_violao.py). O jogo so abre as imagens ao entrar no modo."""
    pasta = caminho('assets/mundo'); m = json.load(open(os.path.join(pasta, 'moradores.json'), encoding='utf-8'))
    return {'dados': dados('mundo.json'), 'quadros': m, 'folhas': {f[:-4]: data_uri(os.path.join(pasta, f)) for f in sorted(os.listdir(pasta)) if f.endswith('.png')}}

def folhas_papeis():
    """Quem chega da roca (sistemas/papeis.js): as poses de cada um no papel do outro (ferramentas/papel_*.py)"""
    pasta = caminho('assets/papeis'); f, n3 = {}, {}
    for quem in ('chaz', 'rilley', 'frankie', 'lm'):
        d = os.path.join(pasta, quem); f[quem] = {a[:-4]: base64.b64encode(open(os.path.join(d, a), 'rb').read()).decode() for a in sorted(os.listdir(d)) if a.endswith('.png')}
    for x in ('chaz', 'rilley', 'frankie'):   # o "3" do peito das folhas que o jogo espelha
        n3[x] = {'lmAtuacao': caixas_do_3(os.path.join(pasta, x, 'lmAtuacao.png'), 52, 64), x + 'Atuacao': caixas_do_3(os.path.join(pasta, 'lm', x + 'Atuacao.png'), 52, 64), x + 'Pegar': caixas_do_3(os.path.join(pasta, 'lm', 'lm_pegar.png'), 52, 64)}
    return {'folhas': f, 'numero3': n3, 'atuacao': json.load(open(os.path.join(pasta, 'atuacao.json'), encoding='utf-8'))}

def partes_rato():
    pasta = caminho('assets/chefes/partes')   # ferramentas/cortar_rato.py
    return {f[:-4]: data_uri(os.path.join(pasta, f)) for f in sorted(os.listdir(pasta)) if f.endswith('.png')}


def main():
    pers = dados('personagens.json')
    ql, qa = pers['quadro']['largura'], pers['quadro']['altura']
    imagens, numero3 = {}, {}
    # folhas do LM feitas em ferramentas/ entram sozinhas: lm_andar_arma2.png vira lmAndarArma2, lm_duto.png vira lmDuto
    pasta_spr = os.path.dirname(caminho(pers['sprites']['lmParado']))
    for f in sorted(os.listdir(pasta_spr)):
        if f in ('lm_duto.png', 'lm_tombo.png', 'lm_agacha.png') or (f.startswith('lm_') and f.endswith(('_arma1.png', '_arma2.png'))):
            pers['sprites'].setdefault('lm' + ''.join(p.capitalize() for p in f[3:-4].split('_')), 'assets/sprites/' + f)
    # poses de "nao to bem" (sistemas/sobrevivencia.js): opcionais. chaz_manca.png vira chazManca; sem o arquivo o jogo usa as folhas normais
    pes_pose = {}   # quanto desce a folha pro pe encostar no chao
    for quem in ('chaz', 'rilley', 'frankie', 'lm'):
        for pose in ('manca', 'dor', 'cansado', 'curativo'):
            a = os.path.join(pasta_spr, quem + '_' + pose + '.png')
            if not os.path.exists(a): continue
            nome, im = quem + pose.capitalize(), Image.open(a).convert('RGBA')
            if im.height != qa or im.width % ql: sys.exit('tamanho errado (quadros de %dx%d): %s' % (ql, qa, a))
            pers['sprites'][nome] = 'assets/sprites/' + os.path.basename(a)
            caixa = im.getbbox(); pes_pose[nome] = max(0, 63 - caixa[3]) if caixa else 0
    for quem in ('chaz', 'rilley', 'frankie', 'lm'):   # olhos vivos (sistemas/rostos.js)
        if os.path.exists(os.path.join(pasta_spr, quem + '_olhar.png')): pers['sprites'][quem + 'Olhar'] = 'assets/sprites/' + quem + '_olhar.png'
        if os.path.exists(os.path.join(pasta_spr, quem + '_careta.png')): pers['sprites'][quem + 'Careta'] = 'assets/sprites/' + quem + '_careta.png'   # caretas de dor (sistemas/sofrer.js)
    for quem in ('chaz', 'rilley', 'frankie', 'lm'):   # o corpo atuando nas cenas (sistemas/atuacao.js)
        pers['sprites'][quem + 'Atuacao'] = 'assets/sprites/' + quem + '_atuacao.png'
        pers['sprites'][quem + 'AtuacaoFrente'] = 'assets/sprites/' + quem + '_atuacao_frente.png'
    pers['sprites']['abracoChazLm'] = 'assets/sprites/abraco_chaz_lm.png'
    # menu inicial (motor/menu.js): os quatro sentados olhando pro ceu, quadros de 80 px
    for quem in ('chaz', 'rilley', 'frankie', 'lm'):
        a = os.path.join(pasta_spr, quem + '_estrelas.png')
        if os.path.exists(a): pers['sprites'][quem + 'Estrelas'] = 'assets/sprites/' + quem + '_estrelas.png'
    for pose in ('parado', 'andar', 'correr', 'extra'):   # Andy (sistemas/andy.js)
        a = os.path.join(pasta_spr, 'andy_' + pose + '.png')
        if os.path.exists(a): pers['sprites']['andy' + pose.capitalize()] = 'assets/sprites/andy_' + pose + '.png'
    # Cena 2 (dados/cena2.json): cenas, falantes, NPC caramelo e sons novos entram junto dos da Cena 1
    cena2 = dados('cena2.json')
    cena3 = dados('cena3.json')   # Cena 3 (Parte 3 do roteiro): mesma estrutura da cena2.json
    cena4 = dados('cena4.json')   # Cena 4 (Parte 4 do roteiro): idem
    cena5 = dados('cena5.json')   # Cena 5 (Parte 5 do roteiro): idem, com escolhas e pontos de amizade
    cena6 = dados('cena6.json')   # Cena 6 (Parte 6 do roteiro): abertura e caminho de ficar
    cena7 = dados('cena7.json')   # Cenas 7 e 8 (caminho fugir): a avenida e o posto
    cena8b = dados('cena8b.json')   # Cena 8B: o frentista
    cena9 = dados('cena9.json')   # Cena 9: a roca
    pers.setdefault('soEmCena', {}).update(cena2.get('soEmCena', {}))
    pers['soEmCena'].update(cena8b.get('soEmCena', {}))
    for nome, arq in list(cena2.get('sprites', {}).items()) + list(cena6.get('sprites', {}).items()) + list(cena8b.get('sprites', {}).items()):
        a = caminho(arq)
        if not os.path.exists(a): sys.exit('falta a imagem ' + arq)
        imagens[nome] = data_uri(a); numero3[nome] = [None] * (Image.open(a).width // ql)
    for nome, arq in pers['sprites'].items():
        a = caminho(arq)
        if not os.path.exists(a): sys.exit('falta a imagem ' + arq)
        imagens[nome] = data_uri(a)
        if nome.startswith('andy'): numero3[nome] = [None] * (Image.open(a).width // ql); continue   # sem "3": o focinho creme enganava a busca
        if nome.endswith(('Olhar', 'Careta', 'AtuacaoFrente', 'ChazLm')): numero3[nome] = [None] * (Image.open(a).width // ql); continue
        if nome.endswith('Estrelas'): numero3[nome] = caixas_do_3(a, 80, qa); continue
        if nome.endswith('BoteFrente'): numero3[nome] = [None] * (Image.open(a).width // 80); continue   # so o braco
        if nome.endswith('BoteGolpe'): numero3[nome] = caixas_do_3(a, 80, qa, 24); continue
        if nome.endswith('Bote'): numero3[nome] = caixas_do_3(a, 80, qa, 24); continue   # deitado: o "3" fica mais baixo
        if nome in ('lmDuto', 'lmTombo', 'lmAgacha'): numero3[nome] = [None] * (Image.open(a).width // 80); continue   # quadros de 80 px
        # folhas de rostos (emocao e boca) so tem a cara: nada de "3" pra procurar
        if nome.endswith('Queda') or nome.endswith('Luta'):   # quadros de 80 px (os geradores em ferramentas/ ja dizem onde esta o "3")
            tres = json.load(open(os.path.join(os.path.dirname(a), 'luta_3.json' if nome.endswith('Luta') else 'queda_3.json'), encoding='utf-8'))
            numero3[nome] = tres.get(nome, [None] * (Image.open(a).width // 80)); continue
        numero3[nome] = [None] * (Image.open(a).width // ql) if nome.endswith('Rostos') else caixas_do_3(a, ql, qa)
    # folhas provisorias: outra folha com cores trocadas (so pras cenas, ate chegar a arte certa)
    import io
    for nome, p in pers.get('provisorios', {}).items():
        a = caminho(pers['sprites'][p['de']])
        im = Image.open(a).convert('RGBA')
        troca = {tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)): tuple(int(n[i:i + 2], 16) for i in (1, 3, 5)) for v, n in p['cores'].items()}
        px_ = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, al = px_[x, y]
                if al and (r, g, b) in troca: px_[x, y] = troca[(r, g, b)] + (al,)
        buf = io.BytesIO(); im.save(buf, 'PNG')
        imagens[nome] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
        numero3[nome] = [None] * (im.width // ql)

    sons_cfg = dados('sons.json')
    pasta_sons = caminho(sons_cfg['pasta'])
    # loops (sons/loops.json, feito por sons/ferramentas/processar_novos.py): tamanho do miolo e margem circular de cada arquivo
    loops_cfg = json.load(open(os.path.join(pasta_sons, 'loops.json'), encoding='utf-8'))
    sons, arquivos_som = {}, []
    for evento, s in sons_cfg['eventos'].items():
        if evento.startswith('_'): continue
        arqs = []
        for f in s.get('arquivos', []):
            a = os.path.join(pasta_sons, f)
            if not os.path.exists(a): sys.exit('falta o som ' + f + ' (evento ' + evento + ')')
            arqs.append(data_uri(a))
        # cada arquivo entra uma vez so, mesmo que varios sons usem (tiro na mao, tiro la fora, tiro no corredor)
        for u in arqs:
            if u not in arquivos_som: arquivos_som.append(u)
        arqs = [arquivos_som.index(u) for u in arqs]
        sons[evento] = {'arquivos': arqs, 'volume': s.get('volume', 1)}
        if 'sintese' in s: sons[evento]['sintese'] = s['sintese']
        # canal: 'sfx' (padrao), 'amb' (ambiente) ou 'voz' (latidos e miados); variacao: quanto o tom muda a cada vez (0.06 = 6%)
        for k in ('canal', 'variacao', 'taxa', 'filtro'):
            if k in s: sons[evento][k] = s[k]
        if s.get('loop'):
            per = loops_cfg['periodos'].get(s['arquivos'][0])
            if per is None: sys.exit('o loop ' + s['arquivos'][0] + ' nao esta em sons/loops.json (rode sons/ferramentas/processar_novos.py)')
            sons[evento]['loop'] = per; sons[evento]['loopIni'] = loops_cfg['margem']

    # zumbis: sprites e sons provisorios ficam em dados/zumbis.json
    zumbis = dados('zumbis.json')
    for nome, arq in zumbis['sprites'].items():
        a = caminho(arq)
        if not os.path.exists(a): sys.exit('falta a imagem ' + arq)
        imagens[nome] = data_uri(a); numero3[nome] = [None] * (Image.open(a).width // ql)
    for evento, sint in zumbis.get('sons', {}).items():
        sons.setdefault(evento, {'arquivos': [], 'volume': 1, 'sintese': sint})

    armas = dados('armas.json')   # sons sinteticos provisorios das armas (golpe, troca, quebra)
    for evento, sint in list(cena2.get('sons', {}).items()) + list(cena3.get('sons', {}).items()) + list(cena4.get('sons', {}).items()) + list(cena5.get('sons', {}).items()) + list(cena6.get('sons', {}).items()) + list(cena7.get('sons', {}).items()) + list(cena8b.get('sons', {}).items()) + list(armas.get('sons', {}).items()):
        if evento.startswith('_'): continue
        sons.setdefault(evento, {'arquivos': [], 'volume': 1, 'sintese': sint})
    falantes = dados('falantes.json'); falantes.update(cena2.get('falantes', {})); falantes.update(cena3.get('falantes', {})); falantes.update(cena4.get('falantes', {})); falantes.update(cena5.get('falantes', {})); falantes.update(cena6.get('falantes', {})); falantes.update(cena8b.get('falantes', {})); falantes.update(dados('sunset.json')['falantes'])
    cenas = dados('cenas.json'); cenas.update(cena2.get('cenas', {})); cenas.update(cena3.get('cenas', {})); cenas.update(cena4.get('cenas', {})); cenas.update(cena5.get('cenas', {})); cenas.update(cena6.get('cenas', {})); cenas.update(cena7.get('cenas', {})); cenas.update(cena8b.get('cenas', {})); cenas.update(cena9.get('cenas', {})); cenas.update(dados('cena9_cinema.json').get('cenas', {})); cenas.update(dados('origem.json').get('cenas', {})); cenas.update(dados('proto3d.json')['cenas']); cenas.update(dados('rua3d.json')['cenas']); cenas.update(dados('mercado3d.json')['cenas']); cenas.update(dados('sunset.json')['cenas'])

    D = {
        'imagens': imagens,
        'numero3': numero3,
        'pesPose': pes_pose,
        'personagens': pers,
        'fisica': dados('fisica.json'),
        'fase': dados('fase_teste.json'),
        'falantes': falantes,
        'dialogos': dados('dialogos.json'),
        'armas': armas,
        'cenas': cenas,
        'relacoes': cena5.get('relacoes', {}),
        'rostos': dados('rostos.json'),
        'atuacao': dados('atuacao.json'),   # as poses das cenas (ferramentas/desenhar_atuacao.py)
        'direcao': dados('direcao.json'),   # a camera das cenas
        'corpoMapa': dados('corpo_mapa.json'),   # onde fica cada parte do corpo em cada quadro (ferramentas/mapear_corpo.py)
        'sons': sons,
        'arquivosSom': arquivos_som,
        'zumbis': zumbis,
        'missao': dados('missao.json'),
        'companheiros': dados('companheiros.json'),
        'cut8b': cutscene8b(),
        'cena9': folhas_cena9(),
        'sunset': folhas_sunset(),
        'escada6': folhas_escada6(),
        'janela': folhas_janela(),
        'mochila': folhas_mochila(),
        'ligacao': folhas_ligacao(),
        'proto3d': dict(dados('proto3d.json'), folhas=folhas_proto3d()),
        'apartamento3d': dados('apartamento3d.json'),
        'costas': folhas_costas(),
        'solto3d': folhas_solto3d(),
        'chefes': {'partes': partes_rato(), 'rato': dados('chefe_rato.json')},
        'mundo': folhas_mundo(),
        'papeis': folhas_papeis(),
        'capitulos': dados('capitulos.json')['capitulos'],
    }
    js_dados = 'const DADOS = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';'
    partes = ["(() => {", "'use strict';", '', js_dados]
    for arq in ARQUIVOS:
        partes += ['', '// ===== ' + arq + ' =====', ler(arq).rstrip('\n')]
    partes += ['})();']
    codigo = '\n'.join(partes)
    if '</script' in codigo.lower(): sys.exit('o codigo tem </script> dentro, ia quebrar a pagina')

    pagina = ler('pagina', 'pagina.html')
    pagina = pagina.split('\n', 1)[1]   # tira o comentario da primeira linha
    estilo = ler('pagina', 'estilo.css').split('\n', 1)[1].rstrip('\n') + '\n' + ler('pagina', 'hud.css').split('\n', 1)[1].rstrip('\n')
    assert pagina.count('/*ESTILO*/') == 1 and pagina.count('/*CODIGO*/') == 1
    fonte = base64.b64encode(open(caminho('assets', 'fonte', 'jersey10.woff'), 'rb').read()).decode()   # letra do menu
    estilo = estilo.replace('/*FONTE_MENU*/', 'data:font/woff;base64,' + fonte)
    pagina = pagina.replace('/*ESTILO*/', estilo).replace('/*CODIGO*/', codigo)

    os.makedirs(caminho('saida'), exist_ok=True)
    open(caminho('saida', 'jogo.html'), 'w', encoding='utf-8').write(pagina)
    print('ok: saida/jogo.html (%d KB, %d sons ligados)' % (len(pagina.encode()) // 1024, len(sons)))

main()
