# Cena 2: no jogo (21/12/2026)

A Cena 2 está feita e roda do começo ao fim: rua > mercado > bloco > apartamento2 (depois da Cena 1, que agora corta direto pra ela em vez de parar em "continua..."). Na tela de teste tem o botão **Cena 2** (e **Cena 1**). A tela de "continua..." agora aparece no fim do apartamento2.
Falta o LM ver e aprovar a encenação (lista no fim de "Encenação").

## Onde está cada coisa
- `dados/cena2.json`: as 4 cenas, falantes novos (`alguem` = urso, `amigo` = panda, `rilley_chaz` = retrato em dupla), sprite do caramelo, sons sintetizados (geladeira, lata, abraço). O `construir.py` junta isso nas cenas e nos falantes.
- `sistemas/cena2.js`: ações novas dos passos (`jogavel`, `onibus2`, `ambulancia`, `zoom`, `pegar`, `abraco`, `escopeta`, `cafe`), trecho jogável (o jogador anda com setas/A-D, Shift ou botão Correr corre), carrinhos de vai-e-vem, ambulância com sirene WebAudio e doppler, desenho da rua (18:00, céu frio, sem sol), do mercado, da lata, da escopeta na mão, do celular com a hora, e o café do apê.
- Ganchos nos arquivos compartilhados: `cena.js` (`acaoExtra`, `passoExtra`, `estadoCenaExtra`, `aoSairDaCena`; fala `cortada` e `pulam`), `cenarios.js` (anims `pegando` e `correr`, `calcadaFim` e `ceuFrio` no cenário elevador), `controles.js` (setas liberadas no trecho jogável), `estilo.css` (controles só direcional + Correr no jogável).
- Testes: `testes/testar_cena2.js` (cena inteira, falas exatas, ações novas, retratos) e o `testar.js` (a Cena 1 agora para quando corta pra rua).

## Encenação (já no jogo; precisa do OK do LM, nada disso é fala nova)
- Rua: busão para no ponto, porta abre, LM desce, busão vai embora; LM olha o celular (18:00 na tela); fôlego de frio saindo da boca; seta piscando mostrando que dá pra andar; esquina no fim do quarteirão; ambulância branca com faixa vermelha, luzes vermelha/azul piscando em tudo, rastros de velocidade, passando atrás do LM; LM vira pra olhar.
- Mercado: zoom na etiqueta do arroz (preço inventado, ex. R$ 29,90, precisa do OK); onça e caramelo empurrando carrinho com compras; grupo = urso ("Algum personagem") e panda ("Amigo"), um de cada lado do corredor, Chaz passa no meio; geladeira abre, Chaz usa a animação de pegar, lata vermelha GENÉRICA sem logo (perguntar ao LM se pode), etiqueta "R$ 10,00".
- Bloco: Chaz chega pela calçada com a lata, LM vem atravessando a rua; "abraço" provisório (chegam colados, pulinho, felizes) porque não tem sprite de abraço; a fala do "e-" é cortada sozinha; depois o mesmo caminho da Cena 1 (porta da rua, botão, elevador, sobe, falas dentro do elevador, para, corredor).
- Apê: Rilley na cozinha com coador e vapor, café escorrendo; LM larga a mochila no chão e aparece com a escopeta na mão; Rilley e Chaz assustados com pulinho; "Rilley e Chaz juntos" como um falante só, com grito.
- Sons: a sirene agora é a gravação real em loop (`sons/ambulancia/sirene_loop.mp3`, doppler feito pelo jogo); porta da geladeira e lata ainda são sintetizados. Cada cena tem `somAmbiente` (loops e sons de vez em quando).

Provisório / inventado, esperando o LM:
- Preço do arroz R$ 29,90 (o roteiro só diz "o preço do arroz"). A lata é vermelha genérica, sem logo (o roteiro diz Coca de R$ 10).
- Abraço: não existe sprite de abraço; os dois chegam colados, dão pulinho e ficam felizes, com corações. O LM (personagem) também não tem folha de pegar/pulo (só parado, andar, correr).
- Sons de geladeira, lata e abraço sintetizados, ambulância desenhada em código, dedos da lata e da escopeta na mão do LM por posição chutada.
- O céu do bloco usa o mesmo lusco-fusco frio da rua (na Cena 1 o mesmo cenário tem sol laranja).

## Roteiro do LM (copiado da mensagem dele de 20/12 19:44 UTC, sem mudar nada)

*Cena seguinte, LM saindo do ônibus. São 18:00 da tarde. Ele confere o próprio celular*

LM: Puta que pariu...
LM: Tomara que dê tempo de chegar antes das 18:30. Não quero ficar aqui fora no frio, nem trusse jaqueta.

(LM jogável, Após 1 quarteirão do jogador andando com LM, uma ambulância passa muito rápido. Sirene alta)

LM: Ué... Que merda foi essa?
LM: Tão com pressa de cagar eu acho *dando risada*

(Cena seguinte, Chaz no mercado)

*Chaz olhando o preço do arroz, apenas por olhar* 
Chaz: Cacete... Dia 20 preciso fazer as compras do mês. 
(Chaz jogavel, alguns personagens andando com carrinho de compras com coisas dentro. Derrepente, após o jogador passar por um grupo de personagens, Chaz escuta algo)

Algum personagem: Cara.. o bagulho da ficando sério..
Amigo do outro personagem (talvez): Para de ser idiota, isso é ficção. Tu tá jogando demais aquele jogo "Project zomboid"

Chaz: *apenas passando entre eles, pega um refrigerante de coca cola. 10 reais*
Chaz: Acho que era desse que ele pediu... Sei la.

(Cena corta, LM e Chaz chegando juntos na frente do bloco do apartamento, LM um pouco longe)

LM: CHAZ?!! É TU??
Chaz: *assustado* CARACA! EAE IRMÃO!! *Eles se aproximam, se abraçam*
LM: Como tá cara? Tá tudo certo? Ninguém mexeu contigo?
Chaz: Nah, tá tudo de boa. O rilley tá levemente puto comigo e-
*LM corta o Chaz*
LM: Como assim?
Chaz: Calma mano, o rilley é gente boa. É que eu tinha esquecido um refri hehe..
LM: Ahh... 
LM: Então tu que é cabeção mesmo né?
Chaz: Ehh... Tipo isso.
*Eles entram dentro do apartamento, mesma parte do elevador*
Chaz: Enfim, bem vindo cara. Tava com mó saudade de tu.
LM: valeu irmão. Aliás, não trusse blusa, tu tem na teu AP?
Chaz: Trusse?
LM: Trouxer... Trusse... Trouxar...
Chaz: Tu não quis dizer "Esqueci de trazer a minha"? 
LM: Vai toma no cu. Tu entendeu.
Chaz: *rindo*
(Elevador para e eles entram no apartamento, rilley fazendo café na cozinha)
LM: DAE RILLEY!! COMO TA?
Rilley: Eae... *Escoando o café* To bão e tu?
LM: tô loco de bão. Se liga no que eu trusse! *LM tira a mochila das costas, tirando a arma escopeta*
*Rilley e Chaz olham assustados*

Rilley e Chaz juntos: PUTA QUE PARIU LM!?

LM: Ué, o que deu?

Rilley: se a polícia te pega com isso, tu se fode mano!
LM: Relaxa, é autorizada
Chaz: por quem?
LM: pela minha mãe
Chaz: ... Irmão..
LM: tô zoando, quero dizer, é meu e da minha mãe. Mas temos autorização pela polícia de andar armado com isso. So não posso atirar sem ser por "legítima defesa".

Chaz: Eles tão certos mano.

LM: claro...

## Depois da Cena 2: Parte 3
A Parte 2 termina cortando pra `apartamento3` (`dados/cena3.json`, `sistemas/cena3.js`, teste `testes/testar_cena3.js`). A Parte 3 corta pra Parte 4 (abaixo).

## Depois da Parte 3: Parte 4
`corredor4` (Rilley bate na porta da Frankie, ponto de amizade) corta pra `apartamento4` (Rilley e Frankie entram no AP, a TV corta do Chaves pro jornal, a câmera dá zoom até a tela da TV, a repórter fala, o zoom volta). Dados em `dados/cena4.json`, código em `sistemas/cena4.js`, teste `testes/testar_cena4.js`. A tela "continua..." fica no fim da Parte 4 (depois de "que foi?", com a Rilley encarando o LM).
O corredor é comprido (800 px, a câmera acompanha), sem parede nas pontas: elevador à esquerda (placa "← ELEVADOR"), porta dos meninos, porta da Frankie e, à direita, vizinhos e a saída de emergência (pedido do LM: o corredor leva até o elevador).

## Regras do LM que valem pra Cena 2
- Falas e fatos exatamente como escritos, inclusive palavrão e "trusse" (piada de propósito).
- Pode pôr encenação (gesto, câmera, pausa, efeito), mas mostrar pro LM aprovar.
- Partes jogáveis: LM anda 1 quarteirão até a ambulância passar; Chaz anda pelo mercado com NPCs de carrinho e ouve o grupo ao passar. O resto é cena.
- NPCs: usar os aprovados em npcs/sprites/ (urso, onça, panda, caramelo). Não gastar geração do PixelLab sem perguntar.
- Ambulância, mercado, carrinhos e lata por código no estilo do jogo. Sons sintetizados são provisórios. Usar a escopeta que já existe. 18:00, entardecer frio.
