# Estado atual (passagem de bastão, 24/12/2026)

Ler isto antes de qualquer coisa numa conversa nova. Os detalhes moram nos outros arquivos desta pasta.

## Onde está tudo

- Ramo: `claude/affectionate-goodall-l4w6f0` (só se empurra nele; PR só se o LM pedir).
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

## Pronto

- Rua em 3D entre a Cena 1 e a 2 (`sistemas/rua3d.js`), com a árvore da história.
- LM de costas novo, no desenho do Gemini (o Chaz de costas que o LM mandou), animado: `ferramentas/lm_costas.py` (peças) e `ferramentas/desenhar_lm_costas.py` (folhas). É a única fonte do LM de costas; os geradores antigos saíram.
  - `cutscene8b/lmBackRun.png` 64x72, 24 quadros: 0 a 7 correndo, 8 a 15 andando, 16 a 23 parado. Quem escolhe o quadro é `costasLm3d` (`sistemas/palco.js`).
  - `proto3d/lmCostasArma.png` 80x82, 24 quadros: 0 parado, 1 a 8 andando, 9 mirando, 10 tranco, 11 bombeando, 12 a 19 andando mirando, 20 a 23 parado respirando. `lmCostasArmaCorre.png`: 8 quadros correndo armado.
  - Também: `lmSobe`, `lmBorda`, `lmBack` (8B), `lmCostas`, `lmSentaCostas` (Cena 9), `escada6/lmMira`.
- O apartamento em 3D, só o lugar (`sistemas/apartamento3d_lugar.js`): sala, cozinha, corredor, banheiro e quarto da cena 2D, no mesmo lugar e tamanho.
- Ganchos `E.L` em `sistemas/proto3d.js` e `proto3d_gente.js`: a luta do Sítio 3D pode rodar em outro lugar. Sem `E.L`, o Sítio é igual a antes (testado).

## Em andamento: a luta no apartamento em 3D (noite do alerta)

Trecho JOGO no meio de `apartamento5` (`dados/cena5.json`), passo novo `ap3d`; sem placa de vídeo, seguem os passos 2D de hoje.

- Abre no mesmo enquadramento de lado da cena 2D, a câmera gira pra trás do LM sem corte, a porta apanha e cede, 5 infectados, o jogador mira e atira, os amigos recuam pra cozinha. No fim a câmera volta pro lado e emenda na `apartamento6` com os corpos onde caíram e a munição que sobrou (`cena.luta`, `historia.balas`).
- Dois caminhos: já armado, ou correr até a mochila (a escolha `arma2` de hoje).
- Nenhuma fala nova. O LM não morre nessa luta: é agarrado e empurra.
- Arquivos: `sistemas/apartamento3d.js`, `dados/apartamento3d.json`, `testes/testar_apartamento3d.js`, `ferramentas/ver_apartamento3d.js`.

## Depois

- Consertos já aprovados, sem fala nova: passagem de tempo de umas 3 h entre a chegada do LM e o Chaves; o pão do LM aparecer como sendo da farinha limpa da família; a janela do plantão mostra pôr do sol e a cena seguinte é noite; o LM está sem mochila no ônibus e na rua, mas com mochila na frente do prédio; no prólogo, o pão assado vem antes do cartão "Dois dias depois".
- Mercado em 3D (`sistemas/jogo3d.js`), partes da fuga.

## Esperando o LM

- FPS no celular dele na rua em 3D.
- Leitura e sim nas falas das cenas 10B a 14B, e as perguntas do roteiro: a cena da mãe antes ou depois da gasolina; nome da Moça; o que acontece se atirar na frente do Andy; se Rilley viu a Moça na escada; se a tia tinha acabado de se mudar.

## Nunca conferido (não afirmar que funciona)

- O save no celular do LM, dentro do artefato.
- Os sons: ninguém ouviu, só foram medidos.
