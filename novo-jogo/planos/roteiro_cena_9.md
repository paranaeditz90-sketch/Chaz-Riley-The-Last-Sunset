# Cena 9: a roça

Pedida pelo LM em 22/12/2026 ("Agora bora pra cena 9, na roça"). Toca depois da Cena 8B e antes do sítio ("3 anos depois").
Dados em `jogo/dados/cena9.json`, código em `jogo/sistemas/cena9.js`. Falas palavra por palavra.

## Roteiro
*Amanhecendo. Um sítio pequeno. A luz da varanda acesa.*

LM: *já descendo do carro* MÃE!

*Nada. Só galinha.*

LM: Mãe, trouxe os menino!

[JOGÁVEL: LM entra e procura, cômodo por cômodo.] *Ninguém ataca. Não tem sangue, não tem bagunça. Na mesa, um prato coberto com pano. Na geladeira, um bilhete.*

O bilhete: "Filho, tu esqueceu a blusa. Vi na TV. Fui te buscar. Não sai daí. Tem bolo."

Se o LM não atendeu a mãe na noite do AP (aprovado pelo LM em 26/12, "Põe essa"): "Filho, tu esqueceu a blusa. Vi na TV. Te liguei. Fui te buscar. Não sai daí. Tem bolo."

Rilley: *da porta* LM? Achou ela?

*LM dobra o bilhete. Dobra de novo. Dobra até não dar mais.*

LM: Tem bolo.

*Ele passa pelos três, pega a escada do galinheiro e sobe no telhado com a escopeta. Senta virado pra estrada.*

Frankie: O que ele tá fazendo?

Rilley: *com o bilhete na mão* Esperando.

## O que o roteiro não dizia (encenação)
- Abre de perto na lâmpada da varanda e afasta até o sítio inteiro; o LM desce com o carro ainda andando.
- A casa tem sala, quarto e cozinha. Dá pra olhar (ou não): a foto do LM na parede, a TV ligada fora do ar, a cama feita com o
  chinelo do lado, o armário com um cabide vazio (a blusa) e o prato, que é o bolo. Cada um tem uma reação sem fala. O bilhete encerra.
- As dobras são vistas de perto, com as patas do LM. Na sexta o papel não dobra mais.
- O LM deixa o bilhete na mesa, do lado do bolo; Rilley pega. É assim que chega na mão de Rilley no fim.
- Último plano por trás do LM, na altura do olho: a câmera se afasta devagar, o sol sai e ninguém vem pela estrada.
- A escopeta fica atravessada nas costas do LM a cena toda.

## O que vem da 8B (sem fala nova)
- `historia.machucado` 3 ou mais: o LM manca, anda devagar e escorrega um degrau na escada.
- Confiança do Chaz com o LM abaixo de 5: o Chaz fica do outro lado do carro, de costas pro LM, na chegada e no fim.

## Som
Passarinhos (gravação CC0) e vento; galo, galinha, papel, porta, armário, degrau, telha e chiado da TV sintetizados
(`sons/ferramentas/sintetizar_cena9.py`). Os passos tocam só nesta cena (`passoSom`): nas outras ainda esperam aprovação do LM.
A mãe não aparece nem em foto: não tem desenho dela.

## Versão cinema: é a Cena 9 da história (o LM: "Amei!!", 23/12/2026)
Vem depois da 8B e segue pros 3 anos depois; a antiga ficou só no botão dela, na fase de teste. As mesmas falas, palavra por palavra (o jogo lê de `dados/cena9.json`). Código: `sistemas/palco.js`,
`cena9_lugar.js` e `cena9_cinema.js`; poses em `ferramentas/desenhar_cena9.py`; música em `sons/ferramentas/compor_cena9.py`.
- Uma tomada só, sem corte: lâmpada da varanda, sítio, porta, sala, quarto, cozinha, quintal, telhado, estrada.
- Dos vídeos que o LM mandou (só o jeito de filmar): câmera por trás do ombro com profundidade, alguém passando na frente da câmera, a porta clara no fim do
  escuro, o aviso preso na coisa, as mãos em primeiro plano. Os cortes rápidos de perseguição ficaram de fora: aqui a casa é devagar.
- Sons gravados de verdade (CC0, `sons/licencas.md`): galo, galo do vizinho, galinha, grilo, vento no trigo, papel, porta, escada. Os grilos cantam no
  escuro, calam quando o LM grita e somem quando amanhece; aí entram os passarinhos.
- `_encenacao`, sem fala: um canteiro pequeno de trigo no quintal (a família planta e mói o próprio trigo), aqui e nos 3 anos depois.
- `_encenacao`: no telhado o LM põe a escopeta em pé do lado dele; embaixo os três ficam de costas pra câmera, olhando pra cima.
- O bilhete e as dobras são vistos pelos olhos do LM; Rilley espera na porta, fora de foco.
- Música: violão, um motivo de duas notas que caem (o jeito de chamar a mãe de longe). A casa devolve o motivo em pedaços, um por coisa olhada; a TV, o bilhete,
  as dobras e a escada ficam sem música. Na estrada ele toca inteiro, e na última vez a segunda nota não vem. Pode virar o tema da banda do Chaz com a Frankie.
  Para ouvir: `sons/roca/previa_motivo_cena9.mp3`.
