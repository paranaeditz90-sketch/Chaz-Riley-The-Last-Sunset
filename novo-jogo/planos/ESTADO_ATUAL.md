# Estado atual (passagem de bastão, 25/12/2026)

Ler isto antes de qualquer coisa numa conversa nova. Os detalhes moram nos outros arquivos desta pasta.

## Primeiro da fila (24/12, vídeo do LM no Sítio 3D, 14:26)

- FEITO (24/12): companheiros fora da mira, da cara da câmera e sem se empilhar. Causa: a regra só olhava a distância no chão (até 4,3) e, entre as cercas da estrada, não cabia "abrir pro lado", então eles davam uns passos pra trás e ficavam na mira. Agora cada lugar tem uma nota pelo que o LM VÊ (`estorva3d` e `lugarBom3d`, `sistemas/proto3d_gente.js`): mira, tela, caminho de quem anda, linha até o infectado, um amigo na frente do outro. Medido em `testes/testar_companheiros.js [medir]`: parado encarando, na mira de 8,9% pra 0,3% do tempo; empilhados de 14,7% pra 0; na estrada, até 5,5 s empilhados virou até 0,5 s. Dentro de casa ainda vale a regra dos cantos.
- A luta do AP não usa essa nota: lá eles têm coreografia própria (correm pro fundo da cozinha na primeira pancada). Conferido no código e nas fotos, não precisou mexer.
- O contador no vídeo marca 97 a 120 fps, com "pior" passando de 100 ms: há engasgo, causa não investigada.
- **DECIDIDO pelo LM (24/12, "Congela"):** Sítio, Mundo e armas novas ficam parados até o capítulo 1 inteiro estar bom, do ônibus à garagem. O conserto dos companheiros continua, porque a luta do AP usa o mesmo código.
- Ordem nova: (1) estudo de Detroit e Zomboid, FEITO: `estudo_detroit_zomboid.md`; (2) companheiros, FEITO; (3) o curativo na escada, FEITO; (4) a GARAGEM JOGÁVEL, FEITA; (5) passada nas cutscenes e animações do capítulo 1, cena por cena, da que mais ganha pra que menos ganha, com antes e depois: dentro do carro, "Pra onde?", a escada e a porta da Frankie FEITAS (as do AP por último); (6) as outras compras: pilha, fita, água, chocolate, e o curativo na mão cortada.
- **A META, nas palavras do LM (24/12):** "Não quero realismo, quero um jogo tão completo quanto detroid (pra ficar com as escolhas e jeitos de câmera/cutscenes iguais)". Na prática: corte em cima de um gesto, escolha dentro do plano, a última imagem da cutscene já é a câmera do jogo, e a escolha aparece na árvore depois. A arte continua chibi em pixel.
- Curativo na escada (24/12): terceira opção embaixo no meio, só pra quem comprou; quem não comprou vê um cadeado mudo. O LM joga a caixinha, a câmera vai atrás, o urso tira o pano, o corte é reto, e ele sobe com a faixa nova. NENHUMA fala nova: usa as do caminho de abaixar a arma. Frankie e LM ganham 2 de amizade em vez de 1. Na árvore: "Jogou o curativo". Código: `sistemas/escada_decisao.js` (`com_curativo` nos dados), quadros 8 a 15 de `urso_escada.png` e 4 a 6 de `lmMira.png`, feitos pelos mesmos programas dos aprovados. Fotos: `ferramentas/ver_curativo.js`. A escolha agora cobre a tela toda, sem barras pretas, e os botões não ficam mais por baixo de História e Pular cena.
- **Garagem jogável (24/12; `sistemas/garagem3d.js` e `garagem3d_lugar.js`):** a Frankie, que pegou a chave, é quem se controla. Apertar a chave faz o carro do urso piscar e buzinar (na primeira vez corta pro carro, depois pra quem ouviu, e volta seco), e a buzina chama os infectados; dá pra achar sem barulho pela cadeirinha no vidro; bater na lata de outro carro desvia eles. O carro muda de vaga a cada vez (3 lugares). Se agarram ela: com o urso VIVO sobrou uma bala, e o LM salva uma vez; com o urso MORTO a escopeta está vazia e o trecho recomeça. Na árvore: "Achou sem buzinar" / "Chamou o carro". Quem buzinou ouve pancada na lataria durante o rádio. A saída também é na garagem 3D (`saida3d`), e o corte pra estrada cai na batida do portão. Sem placa de vídeo, tudo segue em 2D. Teste: `testar_garagem3d.js`; fotos: `ver_garagem3d.js` e `ver_garagem3d_fim.js` (relógio devagar). Código por quadro com o processador 4x mais lento: média 2,3 ms, pior 3,0.
- **A janela (24 e 25/12; `sistemas/janela3d.js`, fim da cena `apartamento4`):** construída com o sim do LM ("Constrói a janela"), com as 7 falas do Doc "Sete minutos" (https://claude.ai/artifact/1wFBV1aubzQyibpHeEwzuV). Entre o plantão e o alerta, o LM anda pela sala; Rilley espera na janela e pede as balas. `historia.janela` = 'deu', 'ficou', 'tempo' ou 'ninguem' (os três últimos custam 1 de amizade com Rilley). Se deu: a arma começa vazia na luta, Rilley fica do lado passando as balas e a recarga leva metade do tempo (`passoBalasAp`, números em `dados/apartamento3d.json`, `balas`); deixar a arma não custa mais amizade. O nó "Na janela" entrou na árvore. O leite condensado se pega na mochila e se entrega pro Chaz, sem fala. Sem placa de vídeo, a mesma conversa em 2D. Teste: `testar_janela3d.js`; fotos sem navegador: `ferramentas/ver_janela3d.js` (usa `foto_sem_navegador.js`, que serve pra qualquer cena do palco).
- Aberto da janela: o aceno do urso ficou FORA (depende da cena da Moça); a mão de perto de Rilley é provisória (`ferramentas/desenhar_mao_rilley.py`), falta o desenho do LM; mochila (Frankie) FEITA em 25/12; ligação (mãe) tem sim e está em construção. O revisor olhou quatro vezes: reprovou três, aprovou com ressalvas na quarta. Ninguém testou em celular.
- **A mochila (25/12; `sistemas/mochila3d.js`, dentro da noite de `janela3d.js`):** o LM mandou construir as duas ("Constrói as duas") e quis a mochila primeiro, como régua de atuação. A Frankie pergunta o que mais tem na mochila; contar ou mentir (ou deixar o tempo passar, ou nem abrir) muda: `historia.mochila` = contou/mentiu/tempo/ninguem. Contou: ela pula o "PORRA?? LM?" até o "Pelo menos pra isso." (`PULA_GRITO`, o LM disse "Ok") e na luta empurra a mochila pro LM; amizade -1 na hora. Mentiu: ela perde 2 quando vê a arma. Água do café (`historia.agua`): posta no fogo antes do alerta, vira "Jogar a água fervendo" uma vez na luta; quem não pôs vê cadeado. Sirene 5 vezes, mais perto a cada uma, com luz no vidro.
- Atuação da mochila: poses em `ferramentas/desenhar_mochila.py` (pixels dos sprites aprovados; Frankie em pé sai do próprio parado; Chaz de costas no banquinho, vira a cabeça por cima do ombro; meio da virada = quadros estreitos). Regra: gesto prepara, faz e assenta; quem ouve reage; objeto (lata, pão, cano) nunca muda de lugar sozinho; quem está no lugar não some de um corte pro outro. Revisor: reprovou duas vezes (5, depois 6,5 de atuação), aprovou com ressalvas na terceira (7,5; câmera 8). Provisório: arte de dentro da mochila, zíper, banquinho e chaleira. Não testada em celular.
- A fala aprovada "Eu falei que era vidro." está no caminho do curativo. A legenda do palco em tela cheia saía da tela no celular deitado; arrumado em `hud.css` pra todas as cenas.
- **REVISOR (pedido do LM, 24/12):** toda cena mexida passa por um agente novo que só lê, com os quadros, as folhas aprovadas e as regras de câmera do estudo, sem saber o que a gente acha; ele procura defeito e sugere em separado. Conserta, revisa de novo, e o LM fica sabendo em uma linha o que pegou e o que ficou aberto.
- **O LM liberou (24/12) mexer nas cutscenes e nas animações dos sprites**, com uma regra: tem que ser consistente com o personagem. Fala, história e sprite novo continuam passando por ele.
- **Dentro do carro (25/12; `sistemas/carro3d.js`, primeira cena da passada):** o rádio, "O portão não abre sem luz." e "Segura em alguma coisa." agora são filmados lá dentro, no mesmo palco da garagem, sem tela preta: os quatro e a cadeirinha, Frankie, Rilley, as costas dos dois com a garagem na frente, o LM olhando pro rádio, a pata dele no botão (a luz verde apaga em todo mundo), o Chaz e a cadeirinha, o Rilley, o LM escutando, a Frankie, e o tranco que joga todo mundo pra trás. Se buzinou, tem infectado nos vidros. Depois o portão é visto da rua: o farol cresce atrás da grade, arrebenta e o carro passa rente à câmera (`S.fora` em `garagem3d_lugar.js`). Falas e caras são as do `cena6.json`, sem mudar uma palavra. Sem placa de vídeo, segue o 2D antigo. O revisor olhou quatro vezes. Fotos: `ver_garagem3d_fim.js <pasta> <vaga> <buzina|silencio> <vivo|morto> dentro`.
- **"Pra onde?" (25/12; `sistemas/estrada3d.js` e `estrada3d_lugar.js`, passo `estrada3d` em `cena7.json`):** a cena toda filmada dentro do carro, com a avenida correndo nos vidros e os postes varrendo a cara de quem fala (um poste cai de propósito em "Minha mãe tá lá"). O Chaz fica com o braço na cadeirinha em todos os planos. No fim o vermelho da sirene chega na Frankie antes do corte, ela freia, e pelo para-brisa aparece a avenida travada com a ambulância atravessada, que é onde a cena seguinte (`avenida7`, 2D) começa. O carro por dentro é um só pras duas cenas: `interior3d` em `carro3d.js`. O lugar é montado aos poucos enquanto rola o dentro do carro. Fotos: `ver_estrada3d.js <pasta> [vivo|morto]`. As legendas em tela cheia ganharam uma faixa escura atrás.
- O interior serve também pra `carro8` (a reserva) e `fotoTurma8`, que ainda estão de lado.
- **A escada (25/12; `sistemas/escada3d.js`, passo `escada3d` com `parte` = chega, tiro ou abaixou em `cena6.json`):** da chegada do urso até a Frankie pegar a chave, nos três caminhos (atirar, abaixar, curativo), tudo em cortes no mesmo palco da decisão. No tiro: o susto dos dois lá em cima, o pano escorrega do braço em 5 quadros e o corte é reto, o LM baixa o cano aos poucos, a lata e o leite em pó param no degrau, a Rilley olha pra porta do terceiro andar e passa por ele, ele entende, o Chaz acha a chave. Falas e pontos de amizade lidos do `cena6.json`, nenhuma palavra mudada. Sem placa de vídeo, segue o 2D. O lugar é montado no escuro do começo da cena. Fotos: `ver_escada3d.js <pasta> [atirar|abaixar|curativo]`. Medido com o processador freado 4x: média 2,2 ms, pior 12,5. Revisor: reprovou a primeira, aprovou com consertos a segunda (atuação 6,5; câmera 6); os retoques depois dela só eu conferi. Não testada em celular.
- **`sistemas/marionete3d.js` (serve pra qualquer cutscene do palco):** `marionete3d(P, id, ator)` dá um boneco que atua com os desenhos aprovados: `m.faz({...})` vai com molas (prepara, passa do ponto, assenta), `m.ja({...})` põe na hora, `m.tranco`, e parâmetros de olho, boca, cabeça, tronco, respiração, tremor, arma e cano. `costasVivas3d` faz o mesmo com as folhas de costas. Usar daqui pra frente em vez de deslizar um desenho só.
- RÉGUA de atuação (LM, 25/12): o fraco são as cutscenes e as animações; a comparação do telhado (8B) com Hank e Connor (`/mnt/project-files/novo-jogo/telhado_x_detroit/`) é a base pra entender, e o telhado NÃO se refaz.
- Aberto da escada, depende de desenho do LM: o braço de perto com corte reto limpo, a pata da Frankie fechada na chave, o Chaz se agachando, o urso aliviado no "Valeu", a boca de grito do LM.
- **A porta da Frankie (25/12; `sistemas/porta3d.js`, passo `porta3d` no começo de `corredor4`, `cena4.json`):** o corredor do prédio em 3D (mesmas portas e cores do 2D, com a luz do AP dela vazando) e a cena em dez cortes: a batida, a cara da Rilley pelo olho mágico, a Frankie na ponta do pé e puxando a porta, plano e contraplano, as duas virando pra porta marrom, a porta com a TV por baixo, "Filha da puta." juntas, e as duas indo. A fala "Não... E quem falou que era amanhã?" sai em duas legendas, sem mudar palavra. A dobradiça ficou do lado direito (no 2D é do esquerdo), pra porta abrir sem passar por cima dela. Sem placa de vídeo, segue o 2D. Fotos: `ver_porta3d.js <pasta>`. Medido com o processador freado 4x: média 2,7 ms, pior 14,9. Revisor: duas rodadas, as duas "aprovado com consertos" (na segunda: consistência 7,5, atuação 6,5, câmera 7,5, história 8); os consertos da segunda só eu conferi. Não testada em celular.
- **O elevador, abertura do jogo (25/12; `sistemas/elevador3d.js`, passo `elevador3d` no começo de `elevador`, `cenas.json`):** o hall com o sol da tarde, a pata no botão, a porta, a cabine, o mostrador (T, 1, 2, 3), a chegada no terceiro andar apagado, o sensor acendendo e a parada na porta 35 (reusa o corredor de `porta3d.js` com `S.tarde`). Falas iguais; duas saem em duas legendas ("Sim mano, tá tudo aqui." / "Inclusive..." e "...brigadeiro né?" / "e também pão francês..."). O celular agora fica na pata, no viva-voz, pros dois ouvirem (no 2D ficava na orelha). Quem escuta aparece de costas na beira do quadro. Os números das portas foram pra folha, 35/36/37. Revisor: aprovado com consertos duas vezes (atuação 6, depois 6,5); os consertos da segunda só foram conferidos por mim. CPU 4x mais lenta: média 2,0 ms, pior 3,7. Falta em celular de verdade. Luz somada (`soma`) tem que ser a última coisa desenhada em `coisas()`: depois dela a placa não marca mais parede e o céu passa por cima. Fotos: `ferramentas/ver_elevador3d.js <pasta>`.
- Conserto que vale pra todas as cenas: a ponta do rabo da Rilley rasgava quando a cabeça ia pra frente (`caudaAlta` em `personagens.json` agora é em faixas).
- [proposta, sem sim] A luz da TV debaixo da porta marrom apagar quando as duas olham, como se o Chaz se escondesse.
- Aberto da porta, depende de desenho do LM: a pata da Rilley batendo na altura do peito, a virada de corpo com um desenho no meio.
- PRÓXIMA da passada: ônibus, elevador, frente do prédio, notícia.
- Ficou aberto da garagem: a Frankie dirige sem pata no volante (sprite novo); de fora não se vê ninguém pelo vidro; a cadeirinha parece um robozinho (precisa de desenho novo do LM); a chave aparece sem pata segurando (idem).
- Só ideia, o LM ainda não disse sim: o resto da noite no AP (a mochila e a ligação); alguém de fora testando; cada tiro no AP chamar mais gente pra garagem.

## Onde está tudo

- Ramo: `claude/project-thread-ifpxz6` desde 24/12 à tarde; a janela subiu em `claude/project-thread-i1seu8`, que já traz a garagem junto (saiu de `claude/affectionate-goodall-l4w6f0`, que parou em 1eb6fe0). PR só se o LM pedir.
- Jogo: `novo-jogo/jogo/`. Montar: `python3 construir.py` (gera `saida/jogo.html`). Testes: `NODE_PATH=/opt/node-tools/node_modules node testes/testar*.js`, em paralelo (`xargs -P 6`, uns 70 s); olhar também linhas "FALHA ". `testar_missao`, `testar_zumbis` e `testar_rato` às vezes falham por sorteio: rodar de novo.
- Artefato do jogo: https://claude.ai/artifact/6xGdspBSyvq2WWDicstzfz (slug `30353c8e-97f0-4b82-ac08-e814e2abcf11`, declara `db` e `user` pro save).
- Roteiro compartilhado (Claude Docs): https://claude.ai/artifact/4DhHP4qMNRHvpvwLszNVD8 . As cenas 10B a 14B estão escritas ali, mas o LM ainda NÃO aprovou.

## O rumo (pedidos do LM, 24/12)

- O jogo inteiro em "2D com 3D", em CAPÍTULOS como Detroit: Become Human: as cenas 2D ficam como cutscene, a parte jogável é 2D com 3D (`sistemas/palco.js`), com cortes entre elas e uma árvore de história (botão História). Ver `capitulos.md`.
- Todo capítulo tem antes, durante e depois: tem que dar pra dizer "ok, isso aconteceu de fato e combina".
- TRÊS ESTADOS, correção dele: (1) JOGO: câmera nas costas, sem corte, e correr, perseguir e lutar são do jogador; (2) AÇÃO/ESCOLHA: só em certos momentos, o mundo congela e o tempo é curto; (3) CUTSCENE: só cutscene de verdade.
- "Evite agentes desnecessários." Quem faz o jogo é compositor, criador, animador, editor, designer e roteirista, exigente: diferença pequena se arruma.
- Fala nova só entra depois que o LM vê e aprova (texto de interface não é fala). Sprite novo tem que ser consistente; personagem sem referência, não.
- 60 FPS sempre (até 16,7 ms por quadro), num celular em pé, tela de alta densidade.

## Plano mestre (24/12): `plano_mestre.md`

- LM aprovou: quem morre fica morto e a história segue com quem sobrou (quem está sendo controlado volta ao começo do trecho; no hardcore vale); começar pelo MERCADO, onde o que o Chaz leva volta como opção na fuga.
- LM respondeu às três perguntas: o curativo É a terceira opção na escada (o LM joga pro urso, ele tira o pano: corte reto, não é mordida); o urso da escada APARECE no mercado; cada capítulo tem um dono: 1 LM, 2 Rilley, 3 Chaz, por último Frankie.
- Próxima obra: etapa 2 do plano, a noite que responde ao que o Chaz comprou (`historia.compras`): curativo na escada e na mão cortada, pilha no duto e no posto, fita na barricada, água e chocolate. O curativo na escada muda uma cena aprovada: o LM já disse sim. Fala nova, mostrar antes.

## Pronto

- Rua em 3D entre a Cena 1 e a 2 (`sistemas/rua3d.js`), com a árvore da história.
- LM de costas novo, no desenho do Gemini (o Chaz de costas que o LM mandou), animado: `ferramentas/lm_costas.py` (peças) e `ferramentas/desenhar_lm_costas.py` (folhas). É a única fonte do LM de costas; os geradores antigos saíram.
  - `cutscene8b/lmBackRun.png` 64x72, 24 quadros: 0 a 7 correndo, 8 a 15 andando, 16 a 23 parado. Quem escolhe o quadro é `costasLm3d` (`sistemas/palco.js`).
  - `proto3d/lmCostasArma.png` 80x82, 24 quadros: 0 parado, 1 a 8 andando, 9 mirando, 10 tranco, 11 bombeando, 12 a 19 andando mirando, 20 a 23 parado respirando. `lmCostasArmaCorre.png`: 8 quadros correndo armado.
  - Também: `lmSobe`, `lmBorda`, `lmBack` (8B), `lmCostas`, `lmSentaCostas` (Cena 9), `escada6/lmMira`.
- O apartamento em 3D, só o lugar (`sistemas/apartamento3d_lugar.js`): sala, cozinha, corredor, banheiro e quarto da cena 2D, no mesmo lugar e tamanho.
- Ganchos `E.L` em `sistemas/proto3d.js` e `proto3d_gente.js`: a luta do Sítio 3D pode rodar em outro lugar. Sem `E.L`, o Sítio é igual a antes (testado).

## Pronto, esperando o LM jogar: o mercado em 3D (Chaz, 18:06)

- Entra no lugar da cena `mercado` quando há placa de vídeo (`em3d` em `dados/capitulos.json`); sem placa, ou se ela cair, roda a cena 2D. As falas são lidas da cena 2D, nenhuma é nova.
- Código: `sistemas/mercado3d.js` (o que acontece) e `sistemas/mercado3d_lugar.js` (o lugar, os móveis, os itens e preços em `ITENS_MERC`). R$ 28 na carteira, o refri leva 10, e cabem mais dois itens de cinco: pilha 8, chocolate 6, curativo 7, fita 9, água 4. Dá pra devolver e trocar.
- A loja anda sozinha: aos 50 s de loja a estudante leva a última pilha; aos 85 s o do escritório leva o último curativo. O panda vai embora depois do refri; o urso fica olhando a prateleira vazia do leite em pó, e some antes do caixa.
- O que ele leva fica em `historia.compras` (até 2, conferido em `motor/salvar.js`). Na fuga, por enquanto só o CURATIVO muda alguma coisa (escada); o resto é a etapa 2.
- `sistemas/jogo3d.js` agora anda com qualquer um que tenha folha (`CORPOS3D`: lm, chaz).
- Chaz de costas animado: `ferramentas/desenhar_chaz_costas.py` (24 quadros de 72x72). O rabo é o do desenho do Gemini, ponto por ponto; o LM recusou a versão redesenhada.
- Teste: `testes/testar_mercado3d.js`. Fotos e medida: `ferramentas/ver_mercado3d.js <pasta> [medir]`. Medido com o processador freado 4x: 2,5 a 3,5 ms de código por quadro, pior 7,4. No celular do LM, NÃO medido.

## Pronto, esperando o LM jogar: a luta no apartamento em 3D (noite do alerta)

Trecho JOGO no meio de `apartamento5` (`dados/cena5.json`), passo `ap3d`. Sem placa de vídeo, ou se der erro no 3D, a mesma parte segue em 2D, do começo dela.

- Abre no enquadramento da cena 2D (`ladoAp`), a câmera gira pra trás do LM sem corte, a porta apanha e cai, 5 infectados (no máximo 3 de cada vez). No fim a câmera volta pro lado e cai no rótulo `fimLuta1` ou `fimLuta2`, logo depois da luta 2D: o silêncio e a pata tremendo continuam valendo.
- Caminho `armado` e caminho `mochila` (guardou a arma: pega na mochila depois da primeira pancada; a porta não espera).
- Ninguém morre nem é mordido: eles agarram, o LM empurra. Os corpos ficam onde caíram e a munição que sobrou vale (`entregarAp`: `cena.luta`, `historia.balas`).
- Números (ritmo das pancadas, infectado, munição, por onde os amigos correm): `dados/apartamento3d.json`. Código: `sistemas/apartamento3d.js`. Teste: `testes/testar_apartamento3d.js`. Fotos e medida: `ferramentas/ver_apartamento3d.js <pasta> [mochila] [medir]`.
- Medido no navegador de teste, processador freado 4x: uns 3 ms de código por quadro, pior 11. Maior parada enquanto monta por baixo da cena 2D: 60 a 100 ms (era 242). A placa do celular do LM NÃO foi medida.
- O atlas de bonecos da placa fica quase cheio no caminho da mochila (0,99). Folha nova ali: tirar outra, senão ele zera e dá engasgo (`jogo.sitio3d.atlas()`).
- `P.falhou` (`sistemas/palco.js`): erro num quadro do palco encerra a cena com erro, em vez de congelar a tela.

## 60 quadros: o que se sabe (24/12)

- No celular do LM: a rua em 3D a 120 por segundo; a fila da padaria (2D) a 5, com só 80 desenhos e 0,3 ms de código por quadro. Suspeita forte, NÃO provada (aqui não tem placa de vídeo pra reproduzir): cópia de folhas entre a memória e a placa todo quadro.
- Mudança: todo o 2D é pintado na memória (`NA_MEMORIA`, `motor/desenho.js`; `novoCanvas` e `P.tela`). Folha nova nasce sempre dessas duas funções. Imagem idêntica à de antes em 5 cenas comparadas.
- `motor/ritmo.js`: os gráficos leves agora ligam também quando o quadro inteiro passa de 40 ms, e o mostrador de FPS mostra "código N ms". FPS baixo com código baixo = o atraso é da pintura.
- A abertura (`origem`) entrou em `ferramentas/medir_cenas2d.js`. O trigo faz uns 3.900 retângulos por quadro: é o próximo a guardar em folha.

## Depois

- Consertos já aprovados, sem fala nova: passagem de tempo de umas 3 h entre a chegada do LM e o Chaves; o pão do LM aparecer como sendo da farinha limpa da família; a janela do plantão mostra pôr do sol e a cena seguinte é noite; o LM está sem mochila no ônibus e na rua, mas com mochila na frente do prédio; no prólogo, o pão assado vem antes do cartão "Dois dias depois".
- Partes da fuga em 3D.

## Esperando o LM

- FPS no celular dele nas cenas 2D (padaria) depois da mudança e no apartamento em 3D, e o que achou da luta e do LM de costas novo.
- Leitura e sim nas falas das cenas 10B a 14B, e as perguntas do roteiro: a cena da mãe antes ou depois da gasolina; nome da Moça; o que acontece se atirar na frente do Andy; se Rilley viu a Moça na escada; se a tia tinha acabado de se mudar.

## Nunca conferido (não afirmar que funciona)

- O save no celular do LM, dentro do artefato.
- Os sons: ninguém ouviu, só foram medidos.
