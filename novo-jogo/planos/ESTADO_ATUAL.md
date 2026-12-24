# Estado atual (passagem de bastão, 23/12/2026 ~02:00 UTC)

Ler isto antes de qualquer coisa numa conversa nova. Os detalhes moram nos outros arquivos desta pasta.

## Onde está tudo

- Ramo: `claude/affectionate-goodall-l4w6f0` (só se empurra nele; PR só se o LM pedir).
- Jogo: `novo-jogo/jogo/`. Montar: `python3 construir.py` (gera `saida/jogo.html`). Testes: `NODE_PATH=/opt/node-tools/node_modules node testes/testar*.js` (rodar em paralelo, `xargs -P 4`; olhar também linhas "FALHA ").
- Artefato do jogo: https://claude.ai/artifact/6xGdspBSyvq2WWDicstzfz (slug `30353c8e-97f0-4b82-ac08-e814e2abcf11`, declara `db` e `user` pro save). Última versão enviada: `1797990241-bbad`.
- Roteiro compartilhado (Claude Docs): https://claude.ai/artifact/4DhHP4qMNRHvpvwLszNVD8 . Quem escreve falas: a outra sessão do Claude (`session_01RXb6fzq4GaE9XwR84N9AD5`).

## Quem faz o quê (regra do LM)

- Sessão principal (Sonnet): direção, juntar, testar, coisas leves.
- Código e sprites: subagente Opus, effort xhigh. Vídeos de referência: subagente Sonnet acha; o Opus assiste (ou quadros com ffmpeg dos vídeos que o LM mandar).
- Quem faz o jogo é compositor, criador, animador, editor, designer e roteirista, exigente: diferença pequena se arruma.
- Fala nova só entra depois que o LM vê e aprova. Sprite novo tem que ser consistente; personagem sem referência, não.
- Se o limite de uso apertar (`get_session` > rate_limit_info), parar os agentes e não abrir outros. Teto pedido: 80%.

## Decisões recentes

- Andy é primo do Chaz; o Chaz nunca conheceu o tio (`especificacao_narrativa.md`). Cenas 8 a 13 precisam ser reescritas em cima disso (pedido já feito à sessão escritora).
- Jogador não machuca amigos, só se o personagem ficar louco (sanidade ainda não existe).
- Rato: hardcore é o mais difícil; no difícil, 3 tentativas e volta ao começo do capítulo (`chefes.md`).
- Nada de "!" nem texto em cima de inimigo: o corpo avisa.
- Versão 2 = jogo cinema, régua é a cutscene da 8B; primeiro o capítulo da estrada, começando pela Cena 9 (`versao2_cinema.md`, `referencias_cinema.md`).
- Nota do LM em 23/12: jogo 6 ("não tem alma"), história 8 ("o gore é essencial"; partes escritas por nós "engessadas" e "quebradas").

## Feito nesta madrugada

- A história roda do "Jogar" ao fim sem parar na Cena 5 (testada em `testar_historia.js`).
- Câmera de cinema nas cenas (`sistemas/direcao.js`, `dados/direcao.json`), opções de câmera e legenda.
- IA dos companheiros, mochila por personagem, sem fogo amigo, zumbis atacando o grupo (médio: metade das derrotas é amigo morrendo).

## Em andamento (agentes desta sessão; numa conversa nova eles não avisam)

- `ad4111106f49a42e7`: TERMINOU e foi juntado. "Cena 9 (cinema)" abre de dentro do jogo: Fase de teste > Menu > Cena 9 (cinema). Nenhum agente rodando.
- `a26d343a214b7e674`: TERMINOU e foi juntado (rostos de pânico e choro, poses nas cenas 2, 5 a 8). Escolhas de atuação pro LM aprovar: Frankie chorando no volante e Chaz chorando com a foto.

## Esperando o LM

- Falas novas (rascunhos no roteiro, cenas 8 a 13; falas de hostilidade).
- Referências de como cada personagem fala.
- Se os passos sonoros da Cena 9 ficam.
- Se os zumbis que atacam amigos ficaram justos no médio.
- Nomes dos capítulos do save (A noite normal, O alerta, A estrada, A roça): provisórios (`jogo/dados/capitulos.json`).
- No roteiro, "Falta tu decidir": a cena da mãe antes ou depois da gasolina; nome da Moça; o que acontece se atirar na frente do Andy; se Rilley viu a Moça na escada.
- Ideia em aberto: tiroteio com uma gangue (estilo TLOU2), com cobertura e andar de cima; precisa de arte (prompt como o do rato).

## Nunca conferido (não afirmar que funciona)

- O save no celular do LM, dentro do artefato.
- Os sons: ninguém ouviu (rato, galo, galinha, passos, papel).
- O artefato está sem imagem de capa (usa banco; o LM pode pôr pelo menu Compartilhar).

## Outros

- Check-in da madrugada cancelado (os dois agentes terminaram; nada agendado).
- vidIQ com 0 créditos até 01/01/2027.

## Violao (LM, 23/12)

- "Chaz tem uma banda com Frankie. E Chaz tem um violao. Combina bastante."
- Proposta (ainda sem resposta): a musica da banda vira o tema do jogo; tocada no AP antes do surto, interrompida pelo alerta; volta depois faltando pedaco. Sem minigame de ritmo, sem fala nova.
- Falta saber o que a Frankie faz na banda.

## O que o TikTok @brucebronze mostra (visto em 23/12 por análise automática do vidIQ, pode errar)

- "ARE YOU A ROCK STAR?!": quase sem fala, o texto aparece na tela. A cachorra vermelha e branca (bate com a Frankie) cobra do Chaz a guitarra emprestada há uma semana, sai com guitarra e amplificador e chama pro ensaio da banda. Ela é seca, impaciente, chama ele de "dweeb" e derrete com filhote. Ele é sem graça e desculpado.
- Legenda do criador: o instrumento favorito do Chaz é a kalimba.
- Enquadramento: porta, pata da visita em primeiro plano, altura do olho (o mesmo que o LM gosta).
- Proposta sem resposta: Chaz leva uma kalimba (cabe na mochila, não copia o TLOU2) e a guitarra é da Frankie. O LM tinha dito que o Chaz tem um violão.

## Cena 9 (cinema): o que falta

- Já é a Cena 9 da história, com sons gravados (CC0), as costas do Gemini e a escopeta inteira no último quadro.
- Arte que ajudaria (pedir ao LM): LM virando a cabeça de costas, sentando, andando devagar e mancando de costas.
- Ninguém ouviu a trilha (violão dedilhado sintetizado; prévia em `sons/roca/`) nem os sons novos.
- Não testada em celular de verdade.

## Consertos de 23/12 juntados

Olho do pânico parado; um carro só; perseguição da 8B em tempo real (câmera lenta só na escolha); aviso de amizade na hora; Cena 9 cinema na história com sons CC0; escolha na escada (6 s, sem clique atira); Rilley, Chaz e Frankie de costas; trigal no sítio.
- ERRO pendente de sim do LM: "Minha menina tá lá em cima" contradiz a foto (Andy, menino). Proposto: "Meu menino tá lá em cima."
- Ninguém ouviu os sons; nada testado em celular real. `testar_rato.js` falha às vezes (sorteio).
- Mundo + prólogo "Como aconteceu": JUNTADOS (`planos/mundo.md` tem as perguntas pro LM). Nenhum agente rodando.

- 23/12 tarde: consertos do Mundo juntados (paredes, IA, orelhao, violao, telhado, celular, dez falas). Falta o relatorio dos engasgos (Sonnet). Ideia futura em `ideia_pos_jogo.md`.
- FEITO (23/12): o desenho 3D (8B, Cena 9, decisao da escada) roda em WebGL2 (`motor/placa3d.js`), desenho antigo de reserva. Depois de mudar a cena, rodar `node ferramentas/comparar_placa.js c8b` e `c9`. Falta o numero do celular do LM. Onibus e apartamento seguem pesados (zoom da camera).
- BUG (video do LM `e1e18945-75438.mp4`, fase de teste, nos buracos): Rilley pula sem parar e some pra cima; Frankie cai no buraco e fica; o filhote amarelo (Andy) fica desenhado dentro do Chaz. LM: "Não precisa arrumar, a fase teste é pra isso mesmo". NÃO mexer.
- 23/12 17:17 (dele): limite SEMANAL em 77%, teto pedido 80%. Nenhum agente novo nem trabalho grande ate domingo 27/12 11:00. FPS da cena do sitio (2D) pendente de juntar e testar; video do violao remarcado pro dia 27.
- 23/12 depois: o LM liberou continuar ("nao vai ter outro pagamento"; ele avisa quando a sessao estiver perto do limite). Um agente por vez: FPS 2D (`a530aea0f0abd755c`), depois o prototipo (`prototipo_3d.md`).
- 23/12 18:12 (dele): FPS 2D JUNTADO, testado (29/29) e no artefato (`1798060365-d76e`). Sitio: 2029 -> 182 operacoes por quadro (conferido com `ferramentas/medir_cenas2d.js`). Falta o numero do celular dele. Pendencia pequena minha: Rilley sobe a escada com o quadro de andar de costas (parece andar pra cima, nao escalar).
- Prototipo 2D em 3D: agente Opus rodando em worktree (juntar quando terminar).
- 23/12 18:53 (dele): PROTOTIPO "Sitio 3D" JUNTADO, testado (30/30) e no artefato (`1798062814-14c0`): botao no menu, primeira pessoa + cima inclinada, amigos, infectado, escopeta, mochila. Nenhum agente rodando. Falta: numero de FPS do celular; respostas dele (estilo/controle/qual visao; amigos atiram?; vira continuacao do "3 anos depois"? (no roteiro quem vem mancando pode ser o urso); referencia do carro e dos tres de frente). Fracos: contra o sol o infectado fica lavado e os olhos quase somem; sem salvar nem objetivo; sons nao ouvidos; Rilley sobe a escada andando.
- 23/12 noite: ajustes do Sitio 3D pelo retorno (`retorno_sitio3d.md`) JUNTADOS, 30/30, no artefato. Nenhum agente rodando. Falta ele testar. Para ele saber: de cima, arrastar a direita MIRA (girar camera = segundo dedo ou trocar visao 2x); Frankie ganhou pistola so neste modo; rabo do LM armado ficou do lado esquerdo (o direito fica atras da arma).
- 24/12: CAPITULOS + RUA EM 3D juntados, 31/31, no artefato. Arvore no fim do capitulo e no botao "Historia". So a rua virou 3D; o resto do cap. 1 segue 2D. Nenhum agente rodando.
  Perguntas abertas pro LM: (1) o pao frances que o LM leva ("pao frances com mortandela") e de padaria? os quatro nao podem comer daquele pao; (2) horas do cap. 1 (so 18:00 e 21:47 sao do roteiro; faltam ~3h entre a chegada e o Chaves); (3) opcionais sem conteudo ficam como ??? ou somem; (4) pistola da Frankie no Sitio 3D.
  Outras contradicoes vistas (nao consertadas): janela do ap mostra por do sol no plantao "Boa noite"; LM sem mochila na rua e com ela na frente do predio; no prologo o pao assa antes do letreiro "Dois dias depois".
  Proximo: mercado em 3D (usar `sistemas/jogo3d.js`).
