# Mundo: o mesmo quarteirão, antes e 3 anos depois

Pedido do LM (23/12/2026): "Fazer o mundo agindo normalmente, o pre apocalipse e pós apocalipse (depois de 5 ou 3 anos).
Regras: Personagens CONSISTENTES E COERENTES. Sem história engessada."

Modo separado da história: botão **Mundo** no menu principal. Nenhuma cena da história muda.

## A ideia

Um quarteirão só, o do prédio dos meninos. A mesma rua em dois tempos, com cada coisa no mesmo lugar. O jogador anda por ela e
troca de tempo quando quiser, parado no mesmo ponto: o que ele vê é o que aconteceu com aquele pedaço de calçada.

Nada é roteiro. Cada pessoa tem hora, vontade e memória, e cada vez que se entra sai uma rodada diferente.

## O que tem nesta fatia

Da esquerda pra direita, nos dois tempos:

| Lugar | Antes | 3 anos depois |
|---|---|---|
| Ponto de ônibus | gente esperando; o 17 encosta, sobe e desce gente | o 17 ficou ali mesmo, sem vidro |
| Padaria | balcão, mesa na calçada, dois jogando dominó | fechada com tábua; a mesa continua, e a partida também |
| O prédio | portão, interfone, mureta, gente na janela, o papagaio | portão da garagem arrancado pra fora (foi assim que os quatro saíram na Cena 6) |
| Mercado Santo Antônio | frutas na porta, caixa, gente com sacola | onde os sobreviventes moram; galinha, horta, água da chuva |
| Pracinha | árvore, banco, orelhão, pombo, uma muda recém-plantada | mato, urubu, e a muda (depende do que o jogador fez) |
| Obra da prefeitura | buraco, cone, operário na pausa | a obra nunca acabou: virou açude, e é de lá que vem a água |

### O que anda sozinho
- **Relógio** (um dia em 16 minutos), luz da hora, poste e janela que acendem, chuva que chega e passa.
- **Moradores com rotina**: trabalham, compram, esperam o ônibus, jogam, sentam, vão pra casa. Encontram outro e param pra conversar com
  gesto e balão de desenho (sem palavra). Correm da chuva ou abrem o guarda-chuva.
- **Memória**: esbarrou em alguém, subiu no carro de alguém, sentou no lugar de alguém: a pessoa lembra, muda o jeito, e conta pra outra
  (o balão mostra a sua cara). Acenar conserta.
- **Depois**: os sobreviventes buscam água fora do cercado, cuidam da horta, consertam a barricada, vigiam. Infectado perto: largam tudo e
  entram. Barulho chama infectado, como no resto do jogo. Quem é pego lá fora e ninguém ajuda, morre naquela rodada.
- **Quem sobrou**: a cada rodada o jogo sorteia quem do "antes" continua vivo. Quem não teve sorte aparece do lado de fora, com o mesmo
  avental, o mesmo boné. Voltou pro "antes", a pessoa está lá, viva, comprando pão. O jogo não comenta.

### Os quatro
- **Chaz, Rilley e Frankie** moram ali: no "antes" cada um tem o dia dele, e o jogador controla um de cada vez (Trocar).
- **Chaz com o violão** na mureta, treinando a mesma frase, que é o motivo da Cena 9. Ele erra sempre no mesmo lugar, para e volta. Dá pra sentar do lado.
- **O eco**: o papagaio do prédio ouve o Chaz todo dia. Três anos depois ele ainda assobia a frase, e para onde o Chaz parava. Quanto mais
  tempo o jogador ficou do lado do Chaz, mais nota o papagaio sabe. E o assobio chama infectado. Não tem fogueira nem discurso.
- **LM** não aparece no "antes": ele mora na roça e só chega na noite do surto. No "depois" ele está em cima da marquise com a escopeta, olhando
  a rua, do jeito que ele fica no telhado do sítio. Só atira se alguém estiver sendo pego: tiro chama mais.
- **Andy** e o urso da escada ficam de fora (ver perguntas).

### O que o jogador faz
Sentar (mureta, banco, mesa), jogar uma peça no dominó, tocar o interfone, usar o orelhão, regar a muda, acenar, comprar um refri. No "depois":
as mesmas coisas, com outra resposta, e a luta de sempre (munição contada).

## Como está montado

- `jogo/dados/mundo.json`: lugares, vagas, moradores, rotinas, horas, assuntos e os **tempos**. Um tempo é só dado: idade (0, 3...), o que tem em cada
  lugar, quem vive ali, som, infectados. A pintura da rua lê a idade (rachadura, mato, ferrugem, tábua). "5 anos depois" é mais uma
  entrada nessa lista; o teste cria uma de mentira e entra nela.
- `jogo/sistemas/mundo.js` (entrar, sair, trocar de tempo, relógio, clima, coisas de tocar), `mundo_lugar.js` (a pintura), `mundo_gente.js` (as cabeças).
- Folhas dos moradores: `jogo/ferramentas/desenhar_moradores.py`, em cima dos quatro NPCs aprovados (urso, onça, panda, caramelo): a cabeça é o pixel
  original, mudam a pelagem e a roupa. Chaz com o violão: `jogo/ferramentas/desenhar_violao.py`, com a cabeça e o rabo da folha dele.
- Sons novos: `sons/mundo/` e `sons/licencas.md`.
- Teste: `jogo/testes/testar_mundo.js`.

## O que vem depois (nesta ordem)

1. **5 anos depois**, que é o caminho de quem barrou a porta: o prédio é deles, com luz de gerador e escada.
2. Entrar no prédio e no mercado de verdade (escada, apartamento, estoque).
3. Troca com os sobreviventes: comida por munição, e a confiança deles valendo alguma coisa.
4. Mais um quarteirão, ligado neste.
5. Ligar com a história: o que se fez aqui aparecer lá (só com o teu sim).

## O que eu preciso do LM

1. **LM na marquise no "depois"**: pode os quatro voltarem pro prédio de vez em quando pra trocar coisa com quem ficou? Se não combinar com a história, ele sai.
2. **LM no "antes"**: ele já visitou o Chaz alguma vez? Se sim, ele pode aparecer um dia de mochila.
3. **O urso da escada**: quer que ele passe no "antes", com o carro vermelho e a sacola? O jogador sabe quem é, ninguém ali sabe.
4. **O violão do Chaz**: um print dele tocando (o vídeo do TikTok não abre aqui). Desenhei um violão de madeira clara e a pose por minha conta.
5. **A banda**: a frase que o Chaz treina é o motivo da Cena 9. Fica sendo a música da banda, ou é outra?
6. Falas: nenhuma entrou. Se quiser que os moradores falem, me dá o jeito de um ou dois e eu mostro antes.
