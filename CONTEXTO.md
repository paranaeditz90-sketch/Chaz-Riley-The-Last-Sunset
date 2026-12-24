# Contexto do jogo (passado do canal "novo-jogo", 21/12/2026)

Tudo o que foi decidido até agora, pra quem continuar o jogo saber onde paramos. Detalhes técnicos no README.md; notas de onde parou em `novo-jogo/planos/estado_cena2.md` e `novo-jogo/planos/estado_zumbis.md`.

## Onde está o código
- Trabalho atual no branch `claude/affectionate-goodall-l4w6f0` (veio do `claude/project-thread-dapwfb`). O `main` ainda tem só o README antigo; o LM não decidiu se passa pro main.
- Motor em `novo-jogo/jogo/`: `cd novo-jogo/jogo && python3 construir.py` gera `saida/jogo.html`.
- Plano de sobrevivência: `novo-jogo/planos/sobrevivencia.md`.
- Branch antigo `ccr-1cd22bca-uvkcdu` (23/11) tem outro "Capítulo 1" (game/, docs/, pixel-art/), nunca mexido.

## Premissa e tom
RP de plataforma lateral (tipo Mario) em HTML, pixel art chibi fofinho, animações fluidas, qualidade que não pareça feita por IA. Bichos antropomórficos num cenário urbano brasileiro, às vésperas de um apocalipse zumbi. Tom: humor de amigos (palavrão, zoeira, piadas tipo "trusse") com o drama/terror chegando aos poucos. Meta do LM: ficar tão bom quanto Project Zomboid.

Ideias de design: o jogador entende quem é quem pela observação (ex.: Seu Moacir fumante vs mordido); escolhas boas/médias/ruins/só ruins; o jogo marca todo progresso. Motor "pra IA entender": estado em dados legíveis (`sistemas/estado_ia.js`).

## Personagens
- **Chaz:** cachorrinho azul, "3" no peito, olhos roxos. Mora no apê (4º andar, porta 45) com o Rilley.
- **Rilley:** gato vermelho-vinho.
- **LM:** cachorro marrom-escuro, olhos roxos emburrados, marquinhas na testa. Irmão/amigo do Chaz; chega de ônibus com uma escopeta (dele e da mãe, com autorização).
- **Frankie:** cachorra estilo Cavalier, orelhas ruivas, listra branca, olhos sonolentos, asinha no peito. Só aparece mais pra frente na história; hoje só na fase de teste. Não pôr nas Cenas 1 e 2.
- **NPCs aprovados** (PixelLab, parados): urso, onça, panda, caramelo em `novo-jogo/npcs/sprites/`. Na fila do ponto da Cena 1 eles deslizam com rastro.

## Decisões já tomadas (arte e controles)
- Chaz: v10 andar (+ olho novo), parado por peças, corrida do PixelLab. O "3" sumindo nos quadros 2-5 da corrida fica como está.
- Rilley: v2 andar + corrida. Frankie: cabeça #2 + corpo do Chaz (andar/parado/corrida).
- LM: base do Gemini aprovada (`gemini_teste/lm/parado/lm_gemini_parado_final_bruto.jpg`), andar do PixelLab aprovado; completo no jogo (andar, corrida, parado, emoções). O LM NÃO quer versão gorda do LM.
- Emoções (feliz/triste/bravo/assustado/surpreso) e pular/cair/pegar/falar no jogo. Ponto fraco: mão do "pegar" fica 8px acima do item.
- Controles: T ou botão troca de personagem; Shift corre.
- Sons: escopeta = Freesound 145209 (CC0); um rosnado é CC-BY (crédito ao Jamius, ver `sons/licencas.md`). Sons reais ligados no jogo (CC0, gravações achadas no OpenGameArt e no Freesound): ambiente em loop por cena (rua, vento, mercado, apartamento, elevador, ônibus), sirene da ambulância (loop com doppler), ônibus, ding do elevador, e a voz de quem fala (Chaz e LM latem, Rilley mia, um som por fala nova; a dupla Rilley+Chaz toca os dois). Pneu cantando, buzina e latido ao longe tocam de vez em quando na rua. Botão `Som` no topo: tudo / sem bichos / mudo. O que ainda é sintetizado provisório: celular, catraca, chave, botão, interruptor, mochila, suspiro, geladeira, lata, abraço, sons dos zumbis. Passos e pulo reais existem na pasta mas as cenas não os usam. O LM precisa ouvir os sons novos (`sons/previa.html`): não consegui ouvir, só olhar o espectrograma.
- Regra de sprite do LM: precisando de sprite novo, mandar a ele um prompt pra ele gerar (hoje no Gemini, pelo celular); ele avalia; a IA só copia e limpa. Não desenhar personagem do zero sem ele pedir. Blender serve pra pose-guia, cenário e efeito, não pra personagem.
- Lições: gerador com texto sozinho inventa cachorro real; identidade só vem com desenho de referência. Gemini repete quadros e copia a cara/o "3" do Chaz se ele entra de referência.
- Pacotes de arte: Pixelcave ok (sem cláusula de IA); MtPixls proíbe treino de IA; Pop Shop proíbe IA (fora).

## História feita: Cena 1 (no jogo)
Elevador, ônibus, apartamento; Chaz é mandado ao mercado Santo Antônio comprar refri. Polida: luz por lugar (poente na janela, sensor no corredor, lâmpada do apê), fila do ponto com urso/onça/panda, corredor do 4º com portas 41-44 e luz de sensor até a 45, Rilley vira pro Chaz no apê, reflexo do LM no vidro do ônibus (só cabeça/ombros, espelhado, cores dele apagadas, some no céu claro e aparece sobre morro/poste).
Falta: reflexo nítido quando passa prédio/sombra escura. Provisórios: mochila marcador, motorista silhueta, alguns sons (ver Sons acima).

## História feita: Cena 2 (no jogo, falta o OK do LM na encenação)
Roteiro dele, palavra por palavra, em `novo-jogo/planos/estado_cena2.md`, que também diz onde está cada arquivo. A Cena 1 agora corta direto pra ela; na tela de teste tem os botões Cena 1 e Cena 2.
Resumo: 18:00, LM sai do ônibus no frio sem jaqueta; trecho jogável de 1 quarteirão até uma ambulância passar com sirene. Chaz no mercado vendo preço do arroz; trecho jogável entre NPCs com carrinho, ouve um grupo ("o bagulho tá ficando sério" / "tu tá jogando demais Project Zomboid"), pega a lata de R$10. LM e Chaz se encontram na frente do bloco, abraço, piada do "trusse", sobem no elevador. No apê o Rilley faz café, LM mostra a escopeta: "PUTA QUE PARIU LM!?", "é autorizada... pela minha mãe". Termina em "continua...".
Regras: falas exatamente como ele escreveu (palavrão e "trusse" são de propósito); encenação pode ser proposta, mas mostrar pro LM aprovar; usar NPCs já aprovados; não gastar geração do PixelLab sem perguntar; Frankie fora das Cenas 1 e 2.
Inventado/provisório (pedir OK): preço do arroz R$ 29,90, lata vermelha sem logo, abraço sem sprite (pulinho e corações), LM sem folha de pegar/pulo, e os sons novos (ouvir e aprovar).

## História feita: Parte 3 / Cena 3 (no jogo, falta o OK do LM na encenação)
Roteiro do LM de 21/12, palavra por palavra, em `novo-jogo/jogo/dados/cena3.json` (a Parte 2 corta pra ela; botão Cena 3 na tela de teste). Apartamento, Rilley passando café, preço do refri, "Project Zomboid", Chaz liga a TV, LM pula no sofá, abertura do Chaves, Rilley sai pela porta atrás da Frankie (Frankie só citada, fora da tela).
Encenação minha (pedir OK): corte entre a Parte 2 e a 3 (a escopeta já está guardada e a mochila já está perto da geladeira); Rilley com caneca vai à janela; Chaz vai à TV (à esquerda do sofá); LM pula e senta; a cara de preocupado do LM é a emoção "assustado" (não existe "preocupado"); a TV existe, desligada, nos três apartamentos.
PROVISÓRIO: a abertura do Chaves é só um céu com nuvem e uma bola pulando, e o som é um jingle genérico nosso (sintetizado). O áudio e a imagem originais são protegidos por direito autoral e NÃO entram no jogo.
Pra conferir com o LM: na Parte 2 o refri custa 10 reais (rubrica do mercado) e o Chaz diz "uns 20 reais" na Parte 3: foi escrito assim; pode ser de propósito (ele mentindo) ou engano.

## História feita: Parte 4 / Cena 4 (no jogo, falta o OK do LM na encenação)
Roteiro do LM de 21/12, palavra por palavra, em `novo-jogo/jogo/dados/cena4.json` (a Parte 3 corta pra ela; botão Cena 4 na tela de teste). Duas cenas: `corredor4` (Rilley bate na porta da Frankie, ela abre, "Filha da puta." em dupla, "Já nasci pronta!") e `apartamento4` (Rilley e Frankie entram no AP, gritaria, o jornal corta o Chaves, câmera dá zoom até a tela, repórter, "..." dos quatro, "Odeio ficar sem café.", Rilley encarando o LM, "continua...").
Ponto de amizade estilo Detroit: aviso no canto ("Rilley & Frankie · Amizade ▲", 10 pontinhos) e a conta fica guardada (`estado.cena.relacoes`).
Encenação minha (pedir OK): corredor comprido com elevador à esquerda (o LM mandou: sem parede, o corredor leva ao elevador); 3 batidas; a Frankie aparece na porta; Rilley e Frankie ficam à esquerda da TV pro zoom pegar a tela limpa; falas em MAIÚSCULAS ganharam o efeito de grito (treme e pulinho); as emoções foram deduzidas do texto (o roteiro não marca); a fala da repórter foi dividida em 4 caixas nas quebras de frase (texto idêntico); o "..." de "Chaz, Frankie, LM e Rilley" aparece com as 4 caras em grade 2x2.
PROVISÓRIO / pra conferir com o LM: a repórter NÃO tem sprite (silhueta sem rosto no jornal; precisa de um prompt do Gemini se ele quiser uma de verdade); a voz da Frankie é o latido do Chaz em tom mais agudo (CC0), provisória; sons de batida, aviso de amizade e corte da TV são sintetizados; o Chaves continua só placeholder (sem áudio nem imagem originais).

## Sentados (21/12/2026)
O LM reclamou que sentado no sofá só aparecia a cabeça. `sistemas/sentado.js` monta a pose sentada por código (cabeça e tronco do quadro de pé, duas pernas dobradas desenhadas (anca, joelho, pé), refeitas em 21/12 porque a versão anterior parecia um bloco, canela e pé pendurados, rabo caído) pra todo mundo, no sofá e no banco do ônibus. É provisório: sprite sentado de verdade precisa do Gemini (prompts em `novo-jogo/planos/pedido_sprite_sentado.md`).

## Armas (21/12/2026)
7 armas em `novo-jogo/jogo/dados/armas.json` (escopeta, pistola, fuzil, taco, pé de cabra, frigideira, faca): troca com Q ou 1-9, munição por arma, golpe corpo a corpo com arco e empurrão, arma quebra, ruído atrai zumbi. Todo o grupo divide o mesmo armamento. Falta o LM testar e dizer se quer outras armas/balanceamento; sons das armas de corpo são sintetizados (provisórios).

## Movimento dos sprites e conversa (21/12/2026)
- `sistemas/movimento.js`: só no ANDAR (o LM disse que correr e pulo já estão bons): cabeça quica a cada passada, tronco balança, rabo abana no ritmo; NPCs de um quadro só respiram e gingam ao deslizar. Fatia cabeça / tronco / pés / rabo do mesmo quadro, sem desenhar sprite novo.
- Bug da conversa: nas cenas com `conversaAoFalar` quem fala vira pra quem ouve e o ouvinte vira pra quem fala (`para` escolhe com quem, `para: false` desliga).

## Caixa de fala (refeita em 21/12/2026)
Retrato com moldura na cor de quem fala, etiqueta do nome pendurada na borda de cima, texto centralizado e a caixa já nasce do tamanho final (o texto que ainda não apareceu entra escondido, então a palavra não pula de linha). O LM agora tem retrato de sprite (antes era só a letra). `retrato.duo` em `falantes.json` mostra duas cabeças (usado em "Rilley e Chaz"); os dois mexem a boca juntos. A setinha ▼ virou só o triângulo piscando (■ na última fala de conversa normal); o texto "toque pra seguir" saiu da tela. Rubrica no fim da fala ("... *dando risada*") não aparecia por causa de um bug de posição; corrigido.

## Zumbis (fase de teste, depois da praça)
Inspirado no Guts and Blackpowder (Roblox):
- Agarrão sem barra de luta, solta sozinho em ~5 s; mordida com 2º zumbi ou no 3º agarrão seguido; 4+ zumbis = devorado.
- Ferimento por parte: perna manca e não corre; braço treme a mira.
- Reação VARIADA: tendência do personagem + sorteio + situação (o Chaz às vezes fica bravo, o Rilley às vezes se assusta), mais adrenalina.
- Dor pela câmera: tranco, tremida, vinheta vermelha pulsando no ritmo do coração, cor lavada. O LM quer que o jogador sinta a dor só pela câmera.
- Gore pesado: cabeça estoura, braço voa, sangue fica no chão.
- Com zumbi colado, o botão Falar vira Empurrar. Mordida só marca "infectado" (infecção é a etapa 4 da sobrevivência).

Pendências: o LM achou o ataque estranho (os braços extras desenhados por cima do sprite foram erro; refazer a reação com o próprio sprite). Ele quer zumbis pixel art 2D: houve comparação de pacotes prontos vs zumbificar urso/onça/panda (ver `estado_zumbis.md`). Testes dos zumbis falham com frequência ("agarrado não anda" e "zumbi ouve o tiro", ~1 em 3). A ferida cura sozinha por enquanto.

## Sobrevivência estilo Project Zomboid
Plano APROVADO em 7 etapas (`sobrevivencia.md`); etapa 1 = relógio (1 dia = 24 min) + fome e cansaço + marmita. O LM quer o básico primeiro e escalonar depois. Não construir até ele pedir.

## Perguntas em aberto (sem resposta do LM)
- Como o jogador tira a dúvida de quem é quem (examinar/perguntar/observar).
- Escopeta: quer janela de vidro pra quebrar?
- O ônibus feito no Blender (`blender_teste/onibus/`) vai pro jogo?
- Frankie do Gemini: vira oficial, fica só teste, ou só troca o andar?
- Aprovar vozes LM/Chaz e passos.
- Passar este branch pro main.

## Skills instaladas (pedido do LM, feito)
As 31 skills ficam em `.claude/skills/` (codixel, pixel-anims, pixelfx, as 4 do pixel-plugin e 24 de gamedev), com `.claude/skills/README.md`. As 4 do pixel-plugin precisam do Aseprite e do servidor `pixel-mcp`, que não roda em sessão na nuvem; os binários ficaram de fora.

## Jeito do LM
Português casual, direto, sem enrolação. Prefere aprender construindo. Testa no celular.
