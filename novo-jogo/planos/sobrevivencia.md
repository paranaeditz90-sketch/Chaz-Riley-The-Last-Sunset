# Plano: sobrevivência estilo Project Zomboid (2D de lado)

Escrito em 2026-12-20. Só plano, nada construído. Regra do LM: "por enquanto fazemos o básico, depois escalonamos". Então a etapa 1 é o mínimo jogável, e o resto fica na fila, com os dados já pensados pra crescer sem refazer.

## O que eu vi no motor hoje

- Tem: física, 3 jogáveis (troca com T), NPC com pista (tosse do Seu Moacir), conversa com escolhas boa/média/ruim, marcadores (`flags`), escopeta, Cena 1 em 3 partes, e o estado pra IA (`sistemas/estado_ia.js`, versão 3) que já mostra tudo em JSON.
- Não tem: relógio do mundo (só `tempo` em segundos desde que abriu), dia e noite, itens, mochila, vida, e nenhum jeito de salvar. Fechou a página, perdeu tudo.
- Bom pra nós: o jeito "dados em JSON + um arquivo por sistema + estado legível" já é o que a sobrevivência precisa. Cada etapa abaixo vira 1 arquivo em `sistemas/` + 1 em `dados/` + 1 bloco novo no estado pra IA.

## Ideia que vale pra todas as etapas

Status é uma lista em `dados/sobrevivencia.json`, não código fixo. Cada status tem nome, quanto sobe por hora de jogo, o que acelera (correr, peso), o que faz quando passa de um limite (ex.: cansaço alto corta a corrida). Pôr sede ou sono depois é só uma entrada nova na lista.

Relógio: 1 dia de jogo = 24 minutos reais (1 hora de jogo por minuto real) como padrão, ajustável no JSON. Ele para durante as cenas, e uma cena pode dizer a hora (ex.: o ônibus é no pôr do sol, 18h).

Cada jogável tem os próprios status. Quem não está sendo jogado gasta mais devagar (está parado, descansando).

## Etapas

Tamanho: P = pequena, M = média, G = grande (relativo entre elas).

### Etapa 1: relógio + fome + cansaço + HUD mínimo (P) ⭐ recomendada

- **O jogador vê:** um relógio pequeno (dia e hora) e duas barrinhas no canto (fome e cansaço) de quem está sendo jogado. Correr cansa rápido; parado o cansaço volta. Cansaço alto: não corre mais e o pulo fica um pouco mais baixo. Fome alta: o cansaço volta mais devagar. Uma "marmita" de teste no chão da fase: chega perto, aperta Falar/E, come na hora (sem mochila ainda).
- **Muda nos dados:** novo `dados/sobrevivencia.json` (relógio, lista de status, limites). Novo bloco `sobrevivencia` no estado pra IA (hora, dia, valores de cada jogável e o que está afetando). Marmita entra em `fase_teste.json` como ponto.
- **Código:** `sistemas/sobrevivencia.js` novo; ganchos curtos em `motor/laco.js` (passo por quadro), `motor/fisica.js` (ler corte de corrida/pulo) e `motor/tela.js` (HUD).
- **Arte nova:** nenhuma. Ícones de 8x8 desenhados por código; a marmita é placeholder por código.
- **Teste:** testes automáticos (correr X segundos sobe o cansaço Y; comer baixa a fome; cena não gasta nada).

### Etapa 2: saque e mochila (M a G)

- **Vê:** móveis e caixas pra revirar (armário, geladeira, prateleira de mercado). Revirar leva uns segundos com barrinha. Acha itens aleatórios por tipo de lugar. Mochila com limite de peso: passou do limite, anda mais devagar e cansa mais rápido. Tela da mochila (botão novo) pra comer, usar, largar.
- **Dados:** `dados/itens.json` (nome, peso, efeito: "fome -30"), `dados/saque.json` (tabela do que sai em cada tipo de móvel). Estado pra IA ganha `mochila` e `moveisRevirados`.
- **Arte:** ícones dos itens (16x16) e os móveis. Dá pra começar por código e trocar depois. Animação de pegar item já está sendo feita na outra thread.
- **Encaixa na história:** o próximo pedaço da Cena 1 é o Chaz indo ao mercado Santo Antônio. O mercado pode ser a primeira fase de saque de verdade.

### Etapa 3: vida e ferimentos (P a M)

- **Vê:** queda alta machuca; corte sangra até pôr curativo. Ferimento com lugar e tipo (arranhão, corte, mordida), não só um número de vida.
- **Dados:** `ferimentos` na lista de status (cada um com tipo, lugar, sangrando, hora). Itens novos: curativo, bandagem.
- **Arte:** nenhuma obrigatória; mancar fica pra depois.

### Etapa 4: infecção (M)

- **Vê:** mordida começa uma infecção que piora em horas de jogo, por estágios (nada, febre e tosse, fraqueza, ...). Os sintomas aparecem no personagem (tosse, suor, cor mais apagada), não numa barra. Dá pra errar o diagnóstico, que é o teu ponto do Seu Moacir.
- **Seu Moacir:** no começo o jogo sorteia (ou a história decide) se ele é só fumante ou mordido. Pistas diferentes: fumante tosse e acende cigarro e não piora; mordido esconde o braço, sua, e piora com o passar dos dias. O jogador decide pelo que observou.
- **Dados:** `dados/infeccao.json` (estágios, horas, sintomas). A IA vê o estágio real; o jogador só vê os sintomas.
- **Arte:** sprite de verdade do Seu Moacir (prompt pro LM gerar), variações de sintoma por código.

### Etapa 5: dia, noite e sono (M)

- **Vê:** o céu escurece com a hora do relógio da etapa 1; status "sono" sobe; dormir num sofá ou cama avança as horas. Dormir com fome ou ferido tem custo.
- **Dados:** sono entra na lista de status; cores do céu por hora em JSON.
- **Arte:** céu e luz por código; animação de dormir/deitar depois.

### Etapa 6: salvar o jogo (P)

- **Vê:** o jogo lembra onde parou (status, mochila, relógio, escolhas, marcadores).
- **Dados:** foto do estado guardada no navegador.
- **Risco:** não sei se a página publicada no Claude deixa salvar no navegador. Testar logo no começo dessa etapa; se não deixar, alternativa é botão "copiar save" / "colar save".

### Etapa 7: consequências que voltam dias depois (M)

- **Vê:** uma escolha de hoje muda algo amanhã ou depois. Ex.: tratou mal o Seu Moacir, dois dias depois ele não te avisa de um perigo; dividiu comida com ele, ele aparece com um remédio.
- **Dados:** `dados/consequencias.json` com regras "se marcador X, no dia Y, acontece Z"; `sistemas/agenda.js` checa no relógio. O estado pra IA mostra a agenda (pra IA entender), escondida do jogador.
- **Depende de:** relógio (1) e, pra durar entre sessões, salvar (6).

### Fila de animações (contínua, junto de cada etapa)

Cada etapa pede as suas: comer (1), revirar e pegar (2), mancar e pôr curativo (3), tossir e cambalear (4), deitar e dormir (5). Faço pelo mesmo caminho que deu certo até agora (código em cima do Chaz v10 e, quando valer, PixelLab com o teu sim). Nenhuma é obrigatória pra etapa rodar: sem a animação, o sistema funciona com placeholder.

## Riscos e conflitos

- **Outra thread mexendo no motor agora:** a de emoções e animações (pular, cair, pegar, falar) mexe em sprites, `personagens.json` e provavelmente `desenho.js`. A etapa 1 fica em arquivos novos e só põe ganchos curtos em `laco.js`, `fisica.js` e `tela.js`. Mesmo assim, começo depois que ela entregar, ou combino com ela antes.
- **Tom do jogo:** o teu é chibi fofinho com história; o Zomboid é punitivo. Se fome e cansaço subirem rápido, vira chatice. Começo com taxas lentas e ajusto contigo jogando.
- **Celular:** o topo já tem 5 botões e embaixo ficam os controles. O HUD tem que ser pequeno e não tapar a caixa de fala.
- **Três jogáveis:** cada um com status e (depois) mochila própria. Trocar de personagem não pode virar truque pra fugir da fome.
- **Teste de comparação:** o `comparar.js` vai dar diferente a partir da etapa 1, porque o estado pra IA ganha um bloco novo (sobe pra versão 4). É esperado.
- **Fase de teste não é mapa de sobrevivência:** pra saque de verdade (etapa 2) vai precisar de um lugar com casas/mercado. Dá pra usar a fase de teste enquanto isso.
- **Save (etapa 6):** incerto na página publicada, ver acima.
