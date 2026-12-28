# PROJECT SUNSET: a história depois do prólogo

27/12/2026. **O LM fechou em 28/12** ("Fecha, porém..."), com os acréscimos logo abaixo, que valem por cima do texto antigo. Pedido dele: fazer a história depois do prólogo, com cenas do tipo "o Chaz chega num hospital tomado por bandidos e zumbis, se esconde atrás de um carro velho enferrujado, um sniper acerta o zumbi que ele tava vendo, e tem uma gangue de dez embaixo" ("é só um exemplo, ok?"). Nenhuma fala daqui entra no jogo sem ele ver.

## Acréscimos do LM (28/12), palavra por palavra

"precisamos de inimigos também (sem precisar de história deles), em Tlous 2 não tem sempre uma história para cada um, normalmente é só para ter desafio mesmo."

"Andy arde em febre, Chaz e LM (rilley e frankie cuida de Andy) são os únicos que podem ir buscar o remédio em um velho hospital, que está tomado de pessoas e zumbis e armadilhas com os mesmos interesses ou diferentes.. Elee só descobrem após Chaz ser quase atingido por uma bala (que na verdade acertou um zumbi, o atirador não viu Chaz e nem LM)"

"O que precisa: Sprite do susto de Chaz e cara de ódio deles, cena 3D com 2D, transição do antes (jogo) com o Chaz sendo quase acertado pela bala (cutscene). Precisa fazer um percurso normal até chegar nessa parte, como se fosse algo espontâneo e inesperado"

## Capítulo 1: o que está no jogo (28/12)

`sistemas/sunset1.js`, botão "Capítulo 1" da aba. Sem fala nenhuma. (1) Rua jogada, o LM na frente. (2) Sem corte, o zumbi chega por trás do Chaz e a bala, em câmera lenta, raspa ele e acerta o zumbi. (3) Os dois agachados atrás do carro enferrujado, o hospital, o atirador, a gangue de dez com cara de ódio; o susto deles vira raiva. (4) Travessia jogada: holofote varrendo, de carro em carro até a porta de serviço; se a luz acha, volta pro último carro.

Regras que saíram das marcações do LM: arma é sempre a arte de `armas_arte.js` na pata (`folhaArmado`); quem se esconde fica abaixo da linha do atirador de verdade (`tapadoHospital`, conferido no teste); três anos depois a cidade não tem luz nenhuma (`velha` em `montarRua3d`). Provisório: a gangue são moradores do modo Mundo e o Bento é o urso do gorro; faltam os desenhos do LM. O carro vermelho ainda não aparece no começo da rua.

## O que vem dentro do hospital [proposta, sem o sim]

1. **O corredor (jogo).** Escuro, só a lanterna. Zumbi sem história: um parado de costas, um deitado que levanta. Armadilha da gangue: arame com latas (faz barulho, chama os dois) e garrafa pendurada em porta (abre rápido, estoura; abre devagar, não). O barulho é o inimigo.
2. **A farmácia (escolha).** Só dá pra levar uma coisa além do antibiótico, no mesmo esquema do mercado.
3. **O encontro (cena).** Bento já está lá dentro, sentado, com o remédio na mão. É aqui a pergunta do carro.
4. **A fuga (jogo).** Gangue sem história, pra ter desafio: um que corre com pau, um que atira parado, um que joga garrafa.

## A espinha: três mentiras

| Quem mente | O que diz | Quando cai |
|---|---|---|
| a mãe | "Os doente, filho." (no jogo) | capítulo 3 |
| o LM | não diz nada | capítulo 3, "Fui eu." |
| o Chaz | "Achei esse carro na estrada." | capítulo 5 |

Cada ato derruba uma. A do Chaz ninguém vê chegando, porque ele é quem parece limpo.

## Gente nova: Bento

O irmão do pai do Andy. Atirador. Há três anos procura o irmão, a cunhada e o sobrinho. Manda numa gangue que tomou o hospital. Não é vilão de risada: divide comida, não atira em criança, e quer saber o que aconteceu. O Chaz nunca conheceu o tio dele, então não tem como saber quem é esse urso.

**Precisa de desenho aprovado** (é um urso, mas não pode ser o mesmo urso).

## Capítulo 1: "Febre" (joga com o Chaz, mesma semana do prólogo)

Naquela madrugada o Andy arde em febre. Antibiótico só tem no hospital. O Chaz vai, e pela primeira vez alguém tira a lona: ele leva o carro vermelho. É isso que estraga tudo.

1. **[Jogo]** A estrada acaba antes do hospital. O Chaz desce e anda abaixado até um carro enferrujado.
2. **[Cena, sem corte]** Um zumbi arrasta o pé no estacionamento. O Chaz prende a respiração. Um estalo, a cabeça do zumbi vai pro lado. A câmera sobe: um brilho na janela do terceiro andar. Desce: dez deles em volta de um tambor com fogo, e um já tá olhando pra cá. O Chaz toma um susto.
3. **[Escolha, pouco tempo]** Ficar quieto, sair de patas pra cima, ou dar a volta por trás.
4. **[Jogo]** Entrar no hospital no escuro, entre os doentes e a gangue.
5. **[Escolha]** Bento pergunta: "Onde tu arrumou esse carro?" Contar a verdade, mentir ou calar.

O Chaz volta com o remédio de qualquer jeito. O que muda é o que o Bento sabe:

- **mentiu:** ele acredita por doze anos.
- **contou:** ele deixa o Chaz ir porque tem uma criança com febre, e espera. O Chaz vive sabendo disso.
- **calou:** ele segue o rastro e sabe onde fica o sítio.

O Chaz não conta pra ninguém. Ou conta só pro LM, e aí os dois carregam.

## Capítulo 2: "Dezoito" (Andy, doze anos depois)

Dia calmo no sítio. Patrulha com a Frankie. O Andy sabe atirar, dirigir e puxar gasolina, tudo ensinado pelo LM. De noite ganha o carro. O pagode toca. A foto aparece.

**Cena do capítulo:** no rádio velho, a música da mãe. O Andy canta junto antes de saber que sabia.

## Capítulo 3: "Quem" (Andy)

Pergunta um por um. A mãe repete a mentira até não conseguir. O LM não enrola: "Fui eu." O Chaz confirma o tiro e **esconde o resto**. O Andy levanta a arma, não consegue, e vai embora de noite com o carro.

## Capítulo 4: "Casa" (Andy, na cidade)

Ele quer o apartamento do terceiro andar. No caminho, o hospital.

**O espelho:** o mesmo carro enferrujado, o mesmo enquadramento do capítulo 1. O Andy se esconde onde o Chaz se escondeu. O zumbi, o estalo, o brilho na janela. O jogador já viu isso e sabe quem tá atirando.

Bento reconhece o carro, depois reconhece o menino. É a primeira pessoa que conta como o pai dele era. E quer o LM.

**[Escolha]** Ficar com o tio, usar o tio, ou fugir dele. Fugir não apaga: ele vem atrás.

## Capítulo 5: "Atrás" (LM)

Velho, mancando, sem carro. Anda pelo que o Andy deixou: quem ele ajudou abre porta, quem ele matou tem irmão. Chega no hospital e alguém da gangue pergunta: "Tu que é o amigo do cachorro azul?"

**Cena do capítulo:** o LM descobre que o Chaz sabia havia doze anos. Volta pro Chaz, se ele veio junto. É aqui que a amizade dos dois quebra, ou não.

## Capítulo 6: "Doze degraus"

A escada do condomínio. O Andy no alto com a escopeta, o LM subindo. E na janela do prédio da frente, a mira do Bento.

O Andy conta os degraus. O relógio são os pés do LM.

**[Escolha]** Atirar, abaixar, ou a terceira do que tu carrega.

Abaixar **não salva**: o Bento ainda tá com o dedo no gatilho. Aí vem a última, sem tela de pause: **entrar na frente, gritar, ou deixar.**

| Final | Como chega |
|---|---|
| O LM morre pelo Andy | atirou, ou não decidiu até o doze |
| O LM morre pelo tio | abaixou a arma e deixou |
| Alguém leva o tiro no lugar | entrou na frente; quem leva depende da amizade que sobrou |
| Os três saem vivos | gritou, e o Bento ouviu do sobrinho o que o pai ia querer. Ninguém perdoa ninguém. |

## Epílogo

O violão do Chaz. O Andy afina, do mesmo jeito que o jogador afinou no prólogo. Toca as duas notas. A segunda vem ou não vem.

## O que o jogador muda e o que não muda

Muda: o que o Bento sabe, quem conta a verdade, com quem o Andy fica, quem tá vivo na escada. Não muda: o LM tirou o pai dele, três pessoas que ele ama mentiram, e ele descobre.

Se o Chaz morreu na Parte 1, quem vai ao hospital é a Frankie, e a terceira mentira é dela.

## O que dá pra construir primeiro

O capítulo 1 usa o Chaz, o LM e o carro que já existem, sem ninguém envelhecido. Falta: o hospital por fora, o carro enferrujado (o próprio carro, pintado), a gangue e o atirador. A gangue pode começar em silhueta contra o fogo, sem precisar de desenho novo. O Bento precisa do teu desenho.
