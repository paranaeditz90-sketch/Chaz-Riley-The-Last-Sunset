# Jogo (Chaz, Rilley e Frankie)

O jogo é uma página HTML só, mas o código fica separado em arquivos pequenos, cada um com uma função. O `construir.py` junta tudo em `saida/jogo.html`, com imagens e sons dentro do arquivo.

## Onde fica cada coisa

```
jogo/
  dados/        o conteúdo do jogo (texto, números, posições), sem código
  motor/        o que todo jogo de plataforma tem: física, mapa, câmera, desenho, controles
  sistemas/     as partes do nosso jogo: diálogo, NPCs, arma, alvos, som, estado pra IA
  pagina/       o esqueleto HTML e o visual (CSS) dos botões e da caixa de fala
  assets/       imagens (sprites) do jogo
  testes/       testes automáticos
  saida/        o HTML pronto (gerado, não editar à mão)
  construir.py  junta tudo
```

Os sons não ficam aqui. Eles ficam na pasta `sons/` do projeto (`novo-jogo/sons/`), e o `dados/sons.json` diz qual arquivo toca em cada momento.

| Quero mexer em... | Arquivo |
|---|---|
| Cenas (história com falas, sem controle do jogador) | `dados/cenas.json` (Cena 1), `dados/cena2.json` (Cena 2, que tem trechos jogáveis) `dados/cena3.json` (Parte 3: TV, café, o Chaves) e `dados/cena4.json` (Parte 4: corredor, aviso de amizade, jornal) |
| Falas e escolhas | `dados/dialogos.json` |
| Nome e cor de quem fala | `dados/falantes.json` |
| Pulo, velocidade, gravidade | `dados/fisica.json` |
| Armas (as 15: números, munição, som, durabilidade, onde fica guardada) | `dados/armas.json` + `sistemas/arma.js` |
| Desenho (pixel art) de cada arma | `sistemas/armas_arte.js` |
| Terreno, NPCs, alvos, onde cada um começa | `dados/fase_teste.json` |
| Sprites e animação dos jogáveis | `dados/personagens.json` + `assets/sprites/` |
| Qual som toca em cada evento | `dados/sons.json` |
| Como a conversa funciona | `sistemas/dialogo.js` (lógica) e `sistemas/caixa_fala.js` (a caixa na tela) |
| Como o tiro funciona | `sistemas/arma.js` |
| O que a IA enxerga (botão Estado) | `sistemas/estado_ia.js` |
| Física e colisão | `motor/fisica.js` |
| Botões e teclado | `motor/controles.js` |
| O que não se mexe numa cena 2D fica guardado pronto (fundo, camadas que andam com a câmera, quadro de perto). Cenário novo: ponha o que é parado dentro de `camada(...)`. Confira com `node ferramentas/medir_cenas2d.js` | `sistemas/camadas.js` |
| Mostrar FPS e os gráficos leves, que ligam e desligam sozinhos | `motor/ritmo.js` |
| A última conta de cada ponto da 8B e do palco (vinheta, cor, granulado), por tabela | `motor/revelar.js` |
| A 8B e o palco pela placa de vídeo (WebGL2). Sem placa, vale o desenho por código. Mudou o desenho de um, muda o do outro e roda `node ferramentas/comparar_placa.js c8b` e `c9` | `motor/placa3d.js` |
| Menu inicial (PC na mesa, teclas e páginas; a arte fica em `menu_arte.js`, a letra em `assets/fonte/`) | `motor/menu.js` |
| A luta que passa atrás das escolhas do menu (planos, câmera, cenários; usa as folhas do jogo) | `motor/menu_luta.js` |
| Como a cena roda (passos, pular, tela "continua") | `sistemas/cena.js` |
| Cenários desenhados por código (elevador, ônibus, apartamento) | `sistemas/cenarios.js` |
| Desenho dos veículos (ônibus por fora, por dentro e na rua, ambulância, carros): carroceria pronta em canvas, rodas, portas, faróis | `sistemas/veiculos.js` |
| Cena 2: rua, mercado, ambulância, trecho jogável, zoom, abraço, escopeta | `sistemas/cena2.js` (ações novas dos passos estão descritas no `_sobre` de `dados/cena2.json`) |
| Cena 9 antiga (2D), fora da história: só o botão "Cena 9" da fase de teste. As falas e o bilhete das duas versões moram no JSON dela | `sistemas/cena9.js` + `dados/cena9.json` |
| O palco: câmera, paredes, atores 2D, falas e trechos jogáveis no jeito da cutscene da 8B, pra qualquer cena | `sistemas/palco.js` (a 8B continua com o código dela) |
| Cena 9 da história (cinema): a roça, a casa vazia, o bilhete e o telhado numa tomada só | `sistemas/cena9_cinema.js` (roteiro), `cena9_lugar.js` (o sítio em 3D), poses em `ferramentas/desenhar_cena9.py`, música em `sons/ferramentas/compor_cena9.py`, sons gravados em `sons/ferramentas/processar_roca.py` |
| Sítio 3D (a BASE do "2D em 3D" que o LM quer pro jogo): o sítio da Cena 9 com andar livre, em primeira pessoa ou visto de cima inclinado. Botão próprio no menu principal. Só roda com placa de vídeo (sem ela, avisa) | `sistemas/proto3d.js` (visões, direcional, Correr, mira de cima, escopeta, mochila), `proto3d_gente.js` (por onde se passa, onde cada amigo fica e quando atira, viradas, infectado), `proto3d_folhas.js` (quadros montados com o que já existe), números em `dados/proto3d.json`. Desenho novo: `ferramentas/desenhar_patas_3d.py` (as patas do LM com a escopeta) e `desenhar_lm_costas.py` (ele de costas armado), em `assets/proto3d/`. Fotos e tempo por quadro: `node ferramentas/ver_proto3d.js <pasta> [medir]` |
| Parte 3: TV do apartamento (chuvisco, canal, abertura provisória), caneca de café, botão Cena 3 | `sistemas/cena3.js` (ações `tv` e `caneca`; `pular` e `mochilaInicial` estão no `cena.js`; descrição no `_como_funciona` de `dados/cena3.json`) |
| Parte 4: corredor do prédio, 3 batidas na porta, aviso de amizade (estilo Detroit), jornal na TV e zoom da câmera até a tela, botão Cena 4 | `sistemas/cena4.js` (ações `bater`, `relacao`, `zoomTV`, e a `tv` com `estado: jornal` no `cena3.js`; descrição no `_como_funciona` de `dados/cena4.json`) |
| Ator sentado (sofá do apartamento, banco do ônibus): pose montada por código em cima do quadro de pé (duas pernas dobradas desenhadas com joelho e pé, nas cores do sprite, rabo caído) | `sistemas/sentado.js` + números por personagem em `dados/personagens.json` (`sentado`). Provisório até haver sprite sentado de verdade: prompts em `novo-jogo/planos/pedido_sprite_sentado.md` |
| Quem fala olha pra quem ouve (`conversaAoFalar` na cena, `para` / `para: false` na fala) | `sistemas/cena.js` (`orientarConversa`) |
| Movimento natural em cima dos sprites (cabeça quica ao andar, tronco balança, rabo abana; NPC respira e gingado) | `sistemas/movimento.js` + `corpo` em `dados/personagens.json` (onde ficam cabeça, tronco e rabo de cada um). Correr e pulo de quem tem folha de pulo não são mexidos |
| Emoção na cara (feliz, triste, bravo, assustado, surpreso, pânico, chorando) e boca mexendo na fala | `sistemas/rostos.js` + `dados/rostos.json` (gerado por `novo-jogo/emocoes/gerador/exportar.py`; pânico, chorando e assustado em `novas.py`) |
| O corpo atuando nas cenas (susto, patas na boca, mão tremendo, agachado, sentada, o abraço), passos pra trás, olhar e a câmera no silêncio (`pose`, `recuar`, `olhos`, `foco`) | `sistemas/atuacao.js` + `dados/atuacao.json` e `assets/sprites/*_atuacao*.png` (gerados por `ferramentas/desenhar_atuacao.py`) |
| Dificuldade (tudo que ela muda), barulho, bandos e investida | `dados/zumbis.json` (`dificuldades`, `barulho`, `bandos`, `investida`) + `sistemas/bando.js` |
| Missão do carro: relógio, ondas, itens, onde fica cada coisa, telas de fim | `dados/missao.json` + `sistemas/missao.js` |
| Mundo: rua, moradores, rotinas, horas, os tempos ("5 anos depois" é só mais uma entrada em `tempos`) | `dados/mundo.json` + `sistemas/mundo.js` (relógio, clima, carros, coisas de tocar, o "depois"), `mundo_gente.js` (as cabeças), `mundo_lugar.js` (a pintura); folhas em `ferramentas/desenhar_moradores.py` e `desenhar_violao.py`. Ver `../planos/mundo.md` |
| Falas dos moradores (só as aprovadas), portas por onde se entra em prédio | `dados/mundo.json` (`falas`, `portas`) + o fim de `sistemas/mundo_gente.js` |
| Celular na tela com a hora, em qualquer cena | `sistemas/celular.js` (ação `celular` com `estado: olhando`; a hora vem de `rua.hora` ou do passo) |
| Abertura "Como aconteceu": ordem e duração dos planos | `sistemas/origem.js` (`OR_PLANOS`) + `dados/origem.json` |
| Chefe rato: vida, tempos, dano, vapor, tentativas por dificuldade | `dados/chefe_rato.json` + `sistemas/chefe_rato.js` (luta), `chefe_corpo.js` (animação), `chefe_esgoto.js` (lugar); peças da arte: `ferramentas/cortar_rato.py` |
| História em capítulos (planos/capitulos.md): a árvore de cada capítulo (nós de cena, jogo e escolha; antes, durante e depois; dia, hora e causa de cada um). A história passa de nó em nó por ela | `dados/capitulos.json` (tudo explicado no `_sobre`) + `sistemas/capitulo.js` (pra onde segue, por onde passou, save antigo) |
| A tela da árvore: no fim do capítulo e no botão "História" durante as cenas (pausa a história) | `motor/arvore.js` + o fim de `pagina/hud.css`. Fotos: `node ferramentas/ver_capitulos.js <pasta>` |
| Trecho jogável em 2D com 3D dentro da história: direcional, Correr, Visão, câmera e objetivo, sem arma (usa as peças do Sítio 3D). Pra fazer outro (o mercado é o próximo), entregue o lugar e o `bate(x, z, r)` | `sistemas/jogo3d.js` |
| A rua (LM) em 3D, no lugar da cena `rua` quando há placa de vídeo (`em3d` no nó; sem placa, ou se ela cair no meio, passa a 2D de sempre). As falas são lidas de `dados/cena2.json` | `sistemas/rua3d.js` (roteiro), `rua3d_lugar.js` (prédios, postes, veículos com volume feitos da arte de lado, céu e chão), `dados/rua3d.json`. Fotos e tempo por quadro: `node ferramentas/ver_rua3d.js <pasta> [medir]` |
| Save: pontos de gravação da história (`pontos` de cada capítulo), o que já foi visto, tentativas, Continuar | `dados/capitulos.json` + `motor/salvar.js` |
| Munição contada (`contarMunicao(true)` liga; a fase de teste é infinita) | `dados/armas.json` (`municao`) + `sistemas/municao.js` |
| Itens no chão que dá pra pegar | `sistemas/itens.js` + `itens` em `dados/fase_teste.json` |

Todo arquivo começa com um comentário dizendo o que ele faz. Nos JSON, campos que começam com `_` são só explicação; o jogo ignora.

## Como montar e testar

```
cd novo-jogo/jogo
python3 construir.py
node testes/testar.js
```

Precisa de Python 3 com Pillow e de Node. Nenhuma biblioteca a mais. O teste tem que terminar com `TUDO OK`.

Outros testes (todos terminam com `TUDO OK`): `testar_mundo.js` (modo Mundo e a abertura; aceita uma semente), `testar_capitulos.js` (a árvore dos capítulos, o save novo e o antigo, a história de nó em nó e a rua em 3D do ônibus até o mercado), `testar_ia.js` (joga sozinho com várias sementes e falha se alguém treme, para dentro de outro ou entra em parede; `node testes/testar_ia.js 10` roda mais), `testar_cena2.js` (Cena 2 inteira), `testar_cena3.js` (Parte 3: falas exatas, TV, LM no sofá, Rilley saindo), `testar_cena4.js` (Parte 4: falas exatas, batidas, aviso de amizade, jornal e zoom), `testar_armas.js` (as 15 armas), `testar_sobrevivencia.js` (sangrar, curativo, fôlego, infecção escondida, virar zumbi e as poses de machucado), `testar_hud.js` (a interface que se machuca: qual ferida estraga qual botão, curativo, cura, troca e infecção escondida), `testar_sentado.js` (pose sentada de todos), `testar_missao.js` (bandos, morte justa e um robô que joga a missão; `node testes/testar_missao.js robo 40` dá o placar por dificuldade), `testar_rato.js` (o chefe e o save; `robo 20` ou `robo 20 vapor` dá o placar), `testar_som.js`, `testar_conversa.js` (ninguém fala pra costas de quem escuta), `testar_movimento.js` (camada de movimento) e `testar_zumbis.js` (tem rodadas que falham por sorte: "agarrado não anda" e "zumbi ouve o tiro").

Se mudar só a organização do código (sem querer mudar o jogo), compare com a versão anterior:

```
node testes/comparar.js caminho/do/antigo.html saida/jogo.html
```

Tem que dar `IGUAL`.

## Como adicionar

### Uma fala

Em `dados/dialogos.json`, dentro da conversa (ex.: `moacir`), em `nos`, crie um nó:

```json
"cigarro": {"fala": "moacir", "texto": "Valeu, filho.", "prox": "tchau"}
```

- `fala`: quem fala (id de `falantes.json`), ou `jogador` (quem está sendo jogado), ou `outro` (o outro jogável).
- `prox`: o próximo nó. Sem `prox` e sem `escolhas`, a conversa acaba.
- Pra dar opções, use `escolhas`: `[{"texto": "...", "marca": "boa", "prox": "..."}]`. A `marca` (boa, media, ruim) fica registrada no estado.
- `marcar` liga marcadores (`{"deu_cigarro": true}`) que outras falas testam com `se: {"flag": "deu_cigarro"}`.

O formato inteiro está explicado no topo do arquivo.

### Uma emoção numa fala

Ponha `"emocao"` no nó da conversa ou no passo de fala da cena: `neutro`, `feliz`, `triste`, `bravo`, `assustado` ou `surpreso`. Muda a cara de quem fala, no corpo e no retrato. `"emocoes": {"rilley": "bravo"}` muda a de outro. Na cena tem também a ação `{"acao": "emocao", "quem": "chaz", "emocao": "feliz"}`. Na conversa da fase, todo mundo volta pra cara de antes quando ela fecha; na cena, a cara fica até outra fala mudar. Enquanto as letras aparecem, a boca de quem fala mexe sozinha.

Só Chaz, Rilley e Frankie têm caras. Elas são feitas por código em `novo-jogo/emocoes/gerador/` (um arquivo por personagem). Mudou uma cara, uma folha de sprite ou o pulo/pegar: rode `python3 exportar.py` lá dentro, depois o `construir.py` aqui.

Na fase de teste, o botão Emoção (ou a tecla M) troca a cara de quem está jogando, pra ver todas.

### Um personagem que fala

Em `dados/falantes.json`: `"dona_ana": {"nome": "Dona Ana", "cor": "#6a3d7a", "retrato": {"letra": "A"}}`. Quando tiver retrato de verdade, troque por `{"sprite": "nome_da_imagem"}`. Pra dois falando juntos: `{"duo": [{"id": "chaz", "sprite": "chazParado", "dx": -12}, {"id": "rilley", "sprite": "rilleyParado", "dx": 11}]}` (a primeira cabeça fica atrás).

### Um NPC na fase

Em `dados/fase_teste.json`, em `npcs`: id, nome, coluna, `conversa` (id em `dialogos.json`), largura e altura. Enquanto não tem sprite, ele aparece como forma simples (`tipo: placeholder`).

### Um personagem jogável

1. Coloque as tiras de sprite (quadros de 52x64, lado a lado) em `assets/sprites/`.
2. Em `dados/personagens.json`, registre as imagens em `sprites` e o personagem em `jogaveis` (folha de andar, folha de parado, quantos quadros).
3. Em `dados/fase_teste.json`, em `jogaveis`, diga onde ele começa.
4. Se ele conversa com outro jogável (conversa `companheiro`), ponha `dupla` nos dois em `personagens.json`. Sem `dupla`, ele não puxa conversa com os outros (é o caso da Frankie, que ainda não tem falas).

### Uma arma

Hoje são 15 armas: de fogo (escopeta, pistola, revólver, submetralhadora, fuzil, cano serrado e besta) e de golpe (taco, taco com pregos, pé de cabra, machado, facão, marreta, frigideira e faca), todas em `dados/armas.json`: ordem de troca (`ordem`), as de fogo (cartuchos, recarga, alcance, dano perto e longe, ruído que atrai zumbi, recuo, `automatica`), as de golpe (alcance, dano, `estilo` do golpe, empurrão, atordoar, durabilidade; quebram), onde fica guardada (`guardada`: costas, cintura ou bainha) e os sons (`som`). Pra criar uma nova: uma entrada no JSON, o desenho em `sistemas/armas_arte.js` e uma arma no chão em `dados/fase_teste.json`. Sem uso, a arma vai pras costas ou pra cintura; volta pra pata ao atirar, golpear, recarregar, trocar ou quando tem zumbi perto. Troca: Q (ou os números 1-9, ou o botão no celular). Cada arma tem som gravado próprio (ver `sons/licencas.md`; os de besta são CC-BY 3.0 e precisam de crédito).

### Uma cena

As cenas ficam em `dados/cenas.json`. Cada cena tem uma lista de `passos`, que rodam em ordem:

- `{"fala": "chaz", "texto": "..."}`: uma fala, igual está no roteiro. Texto entre `*asteriscos*` vira indicação de ação (aparece em itálico, não é falado). `"via": "telefone"` põe o ícone de celular no retrato. `"efeito": "grito"` treme a caixa. `"cortada": true` faz a fala seguir sozinha logo depois do texto (o "e-" cortado) e `"pulam": ["rilley", "chaz"]` dá o pulinho do grito em vários atores.
- `{"acao": "..."}`: o que acontece na tela (andar, olhar, porta, celular, catraca, vista, som, corte, fim). Os campos de cada ação estão no `_como_usar` do próprio arquivo.
- `"abrirAoIniciar"` diz qual cena abre quando o jogo carrega. O botão "Pular" (ou Esc) vai direto pra tela "continua", que leva à fase de teste.

Os cenários (elevador, ônibus, apartamento) e as pessoas sem sprite (fila, motorista) são provisórios, desenhados por código em `sistemas/cenarios.js`. O LM na cena usa o sprite do Chaz recolorido (gerado pelo `construir.py`, veja `_notas_provisorios` em `personagens.json`) até ter o sprite dele.

Sons sem arquivo podem usar `"sintese"` em `sons.json` (notas geradas pelo navegador). Quando tiver o arquivo de verdade, troque por `"arquivos"`.

### Um som

1. O arquivo fica em `novo-jogo/sons/` (ex.: `armas/escopeta_tiro.mp3`).
2. Em `dados/sons.json`, em `eventos`: `"tiro": {"arquivos": ["armas/escopeta_tiro.mp3"], "volume": 0.8}`. Com mais de um arquivo, ele sorteia.
3. `python3 construir.py`. Se o arquivo não existir, ele avisa e para.

Os nomes de evento estão listados no topo de `sons.json`.

### Ambiente, voz de quem fala e loops
- **Canais:** cada evento pode ter `"canal": "sfx"` (padrão), `"amb"` (ambiente) ou `"voz"` (latidos e miados), e `"variacao": 0.06` (o tom muda até 6% a cada vez, pra não soar igual). O botão `Som` no topo troca entre tudo / sem bichos (corta o canal voz) / mudo. O ambiente abaixa sozinho enquanto a caixa de fala está aberta.
- **Voz:** o campo `voz` de cada falante em `falantes.json` diz qual evento toca a cada fala nova (`"voz": "voz_chaz"`; uma lista toca vários, como a dupla Rilley + Chaz). Quem não tem `voz` fica mudo (humanos e NPCs). Fala com `"efeito": "grito"` sai mais alta e mais aguda.
- **Ambiente por cena:** o campo `somAmbiente` da cena é uma lista: `{"som": "amb_rua_transito", "vol": 0.9}` liga um loop (com fade ao entrar e sair), `{"pontual": "buzina_distante", "cada": [45, 90], "vol": 0.35}` toca um som a cada tantos segundos sorteados. A fase de teste usa o `somAmbiente` do `fase_teste.json`.
- **Loops sem emenda:** evento com `"loop": true` precisa de um arquivo gerado por `sons/ferramentas/processar_novos.py` (ele faz o crossfade, põe 0,1 s de margem circular e anota o tamanho do miolo em `sons/loops.json`). O `construir.py` lê esse json.
- **Teste:** `node testes/testar_som.js` (dados, uma voz por fala, ambiente por cena). Sem navegador não tem áudio de verdade: o áudio decodificando, os loops e o botão mudo foram conferidos num Chromium com Playwright (analisador de sinal ligado na saída), mas só um ouvido humano diz se soa bom.

## Versão antiga

`novo-jogo/prototipo/` é a versão de antes da organização (um arquivo só). Fica lá só pra comparação. O jogo agora é este aqui.

## A interface que se machuca

- `pagina/hud.css`: tamanhos, posições e tudo que se mexe (gotas, tremida, pulso, bafo). Só `transform` e `opacity`, pra não pesar.
- `motor/hud_arte.js`: o pixel art das placas, ícones e estragos (um desenho por tipo de ferida).
- `motor/hud_ferido.js`: a regra. `sinaisHud` lê o corpo, `danosDe` diz o estrago de cada botão, `uiHud` repinta só o que mudou. Pra ligar uma parte do corpo em outro botão, mexa em `PARTE_ALVOS`.
- O tamanho de cada botão está em dois lugares: `HUD_ALVOS` (pixels de arte) e `hud.css` (o dobro). Mude os dois juntos.
- Nas cenas da história (`body.emCena`) a interface aparece sempre limpa. A infecção nunca entra nessa conta: é segredo.


sistemas/corpo_mapa.js + sangue.js + sofrer.js: ferida, sangue e curativo presos no membro em cada quadro, e a dor em toda ação. Mudou uma folha de personagem? Rode ferramentas/mapear_corpo.py (e desenhar_caretas.py) antes do construir.py.

## O grupo

Cada personagem tem a própria mochila, armas e munição (`sistemas/grupo.js`). O que cada um carrega, como divide e o temperamento de cada companheiro ficam em `dados/companheiros.json`; a cabeça dos companheiros fica em `sistemas/companheiros.js`. Ninguém do grupo machuca o grupo; quando a sanidade existir, `mudarSanidade(id, valorNegativo)` deixa a pessoa louca e aí os ataques dela machucam os amigos. Teste: `node testes/testar_grupo.js`.

Os infectados atacam qualquer um do grupo (`sistemas/presa.js`, números em `dados/zumbis.json`, `presa`): cada um escolhe a presa por distância, exposição, barulho e quantos já estão em cima dela. Em cima de um companheiro os relógios que matam andam mais devagar (`janela`), pra dar tempo de socorrer com tiro, golpe ou Empurrar. As plaquinhas embaixo do botão Trocar (`motor/hud_grupo.js`) mostram retrato, vida e estado de cada um; tocar nelas troca pra ele. Na missão, morreu alguém, acabou; na fase de teste ele volta do seu lado. O placar do robô (`node testes/testar_missao.js robo 24`) diz se quem morreu foi o jogador ou um companheiro. Teste: `node testes/testar_presa.js`.
