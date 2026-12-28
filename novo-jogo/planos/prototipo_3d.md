# Protótipo 2D em 3D (pedido pelo LM em 23/12). Primeira fatia FEITA em 23/12, esperando o LM jogar

> CUIDADO COM O CANONE (visto em 23/12, depois de pronto): no `ato2.md`, aprovado pelo LM, quem vem mancando 3 anos depois e a mulher do urso com a crianca, e o LM olha primeiro e NAO atira (na Parte 6, se o urso vive, e ele). O infectado desta fatia NAO e essa cena: trate o Sitio 3D como treino, fora da historia, ate o LM decidir.

> ESTE MODO E A BASE DO JOGO QUE O LM QUER. Palavras dele (23/12): "Ser 2D com 3D estilo project zomboid, que conecte a história com as cutscenes". Ele jogou no celular, aprovou o FPS e o estilo, e mandou o retorno em `retorno_sitio3d.md`. O que se constroi daqui pra frente (cidade, sobreviventes, objetivo, ligar com as cenas) nasce em cima de `sistemas/proto3d*.js`.

LM: "outro opus já pode fazer o 2D com 3D do jogo? Daquele estilo que falei que conecta a nossa história também". Estilo em `ideia_pos_jogo.md`.

## O que tem (menu principal, "Sítio 3D")
- Abertura sem fala e sem corte: o LM no telhado, como a Cena 9 deixou ele; a câmera entra nos olhos dele, desce pela telha e pula no quintal. Um toque pula.
- Andar livre no quintal, na casa, no campo e na estrada. Metade esquerda da tela anda (só anda, analógico, com zona morta); metade direita olha (primeira pessoa) ou aponta (de cima).
- Botão "Correr": um toque liga, outro desliga, e desliga sozinho quando o LM para. No teclado, Shift.
- Botão "Visão": primeira pessoa ou de cima inclinada (50 graus). De cima, a casa abre o telhado quando ela fica entre a câmera e o LM, e a câmera não gira sozinha: um segundo dedo na direita gira (ou troca a visão duas vezes, ela volta virada pra onde o LM olha).
- Mira de cima (`miraDeCima3d`): arrastar a direita aponta, com cone e linha no chão; a ajuda puxa só quem está a até 12 graus da linha, e a mira fica onde o dedo deixou por 3 segundos. Sem apontar, ela escolhe o infectado mais perto à frente. Quem vai levar o tiro fica com aro e seta vermelhos ANTES do disparo, e o tiro sai exatamente por essa linha.
- Chaz, Rilley e Frankie têm cada um o seu lugar e ficam nele, virados pro mesmo lado, até ter motivo (o LM foi longe, chegou perto, eles estão na frente da câmera, tem infectado). Em primeira pessoa ficam a 4,6 / 5,4 / 6,2 unidades. Com o LM dentro de casa, um entra e fica num canto e os outros dois guardam a porta do lado de fora.
- Eles andam armados e atiram (o LM aprovou): só com infectado perto, parados, um de cada vez, fraco, nunca através do LM, de outro amigo ou de parede. Chaz com a escopeta e Rilley com a pistola, como na fase (`dados/companheiros.json`); a Frankie lá só tem o taco, aqui ganhou uma pistola pra poder atirar.
- Virar tem folga e um quadro no meio (o mesmo desenho mais fino). Em primeira pessoa o lado do desenho sai da linha câmera-boneco, então girar a cabeça não vira ninguém.
- Contra o sol, quem está na frente dele escurece e ganha um fio de luz na beirada (`contraluz3d`): o infectado sumia no clarão.
- O infectado vem da estrada mancando. O tiro chama outro depois (no máximo 2 ao mesmo tempo). Porta fechada segura, até ele arrombar. Três mordidas derrubam o LM e a fatia recomeça no quintal.
- Escopeta com tiro, bombeada, cápsula e recarga de cartucho em cartucho, munição contada (6 + 12).
- Mexer: as duas portas, o armário (cartuchos), a lata na mesa, o ninho. A mochila é a de sempre, com usar e largar.

## O que ficou de fora
- O carro no quintal: só existe desenhado de lado, e andando em volta dele parecia de papelão.
- Desenhos de FRENTE de Chaz, Rilley e Frankie (hoje, vindo pra câmera, vale o três quartos de sempre).
- O infectado não tem desenho de costas; ele está sempre de frente pra câmera, como no vídeo de referência.
- Salvar, objetivo e qualquer fala.

## Pra decidir com o LM
- Se gostou do estilo e do controle; qual das duas visões manda.
- Se esta fatia vira a continuação do "3 anos depois" (aí o infectado que vem mancando tem que combinar com o urso do roteiro).
