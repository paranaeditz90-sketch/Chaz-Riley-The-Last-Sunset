# Cena 2: onde parou (21/12/2026 00:18 UTC)

Trabalho parado a pedido do LM (vai seguir no Claude Code, repo Chaz-Riley-The-Last-Sunset).

## O que da Cena 2 já está no jogo
Nada. Nenhum arquivo do motor (novo-jogo/jogo/) foi mexido por esta tarefa. A Cena 1 continua terminando em "continua..." no apartamento.
Só existe a pasta vazia novo-jogo/cena2/ (pra prévias) e as notas de trabalho em
/mnt/project-files/.task-notes/cmsg_01F3NXGKQ8pVAtPN1iYcXXyY29wLqoZeo49CEYvQJkddgx/working-notes.md.

## O que ficou pela metade (só planejado, nada escrito)
Plano, mexendo o mínimo nos arquivos compartilhados:
- dados/cena2.json (NOVO): cenas `rua`, `mercado`, `bloco` (reusa cenario "elevador") e `apartamento2` (reusa cenario "apartamento", luz do teto acesa); falantes extras (NPCs com retrato do sprite: ursoParado, pandaParado); sprite do caramelo; sons sintetizados (sirene etc.).
- sistemas/cena2.js (NOVO, entra no ARQUIVOS do construir.py depois de sistemas/cenarios.js e antes de motor/laco.js):
  - `Object.assign(CENAS, DADOS.cena2.cenas)`, `Object.assign(FALANTES, DADOS.cena2.falantes)`, `DEF_ATOR.caramelo = {... desliza: true}`; letras novas na FONTE (':', 'R', '$', ',') pro "18:00" e "R$ 10,00".
  - `acaoExtra(p)`: passos novos `jogavel` ({quem, ate}: jogador anda com ent.dir, Shift/botão Correr usa a folha de correr, termina quando x >= ate), `ambulancia`, `onibus2` (busão da rua chegando/indo), `escopeta`, `cafe`, `abraco`, `pegar`, celular estado `olhando` (tela com 18:00), fala com `cortada: true` (avança sozinha, pro "e-").
  - `passoExtra(dt)`: ator `controlado`, NPCs de carrinho em vai-e-vem (`patrulha`), ambulância (~400 px/s), fôlego de frio do LM de tempos em tempos.
  - `jogavelAtivo()`, `estadoCenaExtra(est)` (estado legível pra IA).
  - Desenho: `desenharRua()` (lusco-fusco 18:00 sem sol, prédios/lojas do outro lado, rua atrás da calçada, postes de luz amarela, esquina no fim do quarteirão), `desenharMercado()` (tubos fluorescentes, um piscando, gôndolas coloridas, sacos de arroz com etiqueta de preço, geladeira de refri iluminada), `desenharExtraAtor(a,dx,dy)` (lata na mão, escopeta na mão igual ao desenharArma), `extrasCenario(nome,ox,oy,chaoY)` (coador de café com vapor na cozinha do apê).
  - `tocarSirene()`: sirene WebAudio (sobe e desce, efeito doppler quando passa) + `som('sirene')` pro registro.
- Ganchos pequenos nos arquivos compartilhados (reler antes, outras tarefas mexem neles):
  - construir.py: `'cena2': dados('cena2.json')` no D; carregar `sprites` e `sons` do cena2.json igual faz com zumbis.json; copiar npcs/sprites/caramelo_parado.png pra jogo/assets/sprites/npcs/.
  - sistemas/cena.js: antes do `proximoPasso(); // acao desconhecida` chamar `if (typeof acaoExtra === 'function' && acaoExtra(p)) return;`; em passoCena pular moverAtor de quem tem `controlado` e chamar `passoExtra(dt)`; estadoCena chamar `estadoCenaExtra(est)`.
  - sistemas/cenarios.js: no desenharCena `else if (c === 'rua') desenharRua(); else if (c === 'mercado') desenharMercado();`; desenharAtor aceitar anim `correr` (d.correr) e `pegar` (d.pegar) e chamar `desenharExtraAtor` no fim; desenharApartamento chamar `extrasCenario` antes dos atores.
  - motor/controles.js: no keydown, antes do bloqueio da cena: se `jogavelAtivo()`, deixar as setas/A-D/Shift passarem pro `teclas`; botão Correr liberado no jogável.
  - pagina/estilo.css: `body.emCena.cenaJogavel #controles{visibility:visible}` e esconder #falar, #atirar, #pulo nesse modo.
  - dados/cenas.json: último passo do apartamento (`fim` "continua...") vira `{"acao":"corte","para":"rua"}`.
  - testes/testar.js: o laço da Cena 1 para quando a cena vira uma da Cena 2 e o teste "termina na tela de continua" vira "corta pra Cena 2"; teste novo testes/testar_cena2.js dirigindo o jogável por E.dirT.

## Encenação planejada (precisa do OK do LM, nada disso é fala nova)
- Rua: busão para no ponto, porta abre, LM desce, busão vai embora; LM olha o celular (18:00 na tela); fôlego de frio saindo da boca; seta piscando mostrando que dá pra andar; esquina no fim do quarteirão; ambulância branca com faixa vermelha, luzes vermelha/azul piscando em tudo, rastros de velocidade, passando atrás do LM; LM vira pra olhar.
- Mercado: zoom na etiqueta do arroz (preço inventado, ex. R$ 29,90, precisa do OK); onça e caramelo empurrando carrinho com compras; grupo = urso ("Algum personagem") e panda ("Amigo"), um de cada lado do corredor, Chaz passa no meio; geladeira abre, Chaz usa a animação de pegar, lata vermelha GENÉRICA sem logo (perguntar ao LM se pode), etiqueta "R$ 10,00".
- Bloco: Chaz chega pela calçada com a lata, LM vem atravessando a rua; "abraço" provisório (chegam colados, pulinho, felizes) porque não tem sprite de abraço; a fala do "e-" é cortada sozinha; depois o mesmo caminho da Cena 1 (porta da rua, botão, elevador, sobe, falas dentro do elevador, para, corredor).
- Apê: Rilley na cozinha com coador e vapor, café escorrendo; LM larga a mochila no chão e aparece com a escopeta na mão; Rilley e Chaz assustados com pulinho; "Rilley e Chaz juntos" como um falante só, com grito.
- Sons novos sintetizados provisórios: sirene, porta da geladeira, lata.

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

## Regras do LM que valem pra Cena 2
- Falas e fatos exatamente como escritos, inclusive palavrão e "trusse" (piada de propósito).
- Pode pôr encenação (gesto, câmera, pausa, efeito), mas mostrar pro LM aprovar.
- Partes jogáveis: LM anda 1 quarteirão até a ambulância passar; Chaz anda pelo mercado com NPCs de carrinho e ouve o grupo ao passar. O resto é cena.
- NPCs: usar os aprovados em npcs/sprites/ (urso, onça, panda, caramelo). Não gastar geração do PixelLab sem perguntar.
- Ambulância, mercado, carrinhos e lata por código no estilo do jogo. Sons sintetizados são provisórios. Usar a escopeta que já existe. 18:00, entardecer frio.
