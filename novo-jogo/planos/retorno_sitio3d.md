# Retorno do LM sobre o Sítio 3D (23/12/2026, testado no celular)

Palavra por palavra:

"1. Só o joystick que é paia, e acho que dava pra adicionar um botão de correr ao invés do próprio joystick ser andar e correr
2. Como base, porque no pedido era: \"Ser 2D com 3D estilo project zomboid, que conecte a história com as cutscenes\" ou algo assim
3. Eles podem
4. Ficou incrível o FPS, bem estavel
5. Ficou bom, só que eles ficam muito próximos sem motivo do meu personagem (ficam gigantes)

Sobre a 3 pessoa: Pegou a proposta, só precisamos achar um jeito de colocar sistema de mira (ele mira para um lugar aleatório praticamente)

Bugs: as vezes, eles se viram do nada (mostrei no print)

Vou ignorar outros bugs pq é só base"

## O que isso decide
- O Sítio 3D é a BASE do 2D com 3D. O objetivo é um jogo estilo Project Zomboid em 2D+3D que conecte a história com as cutscenes.
- Os amigos podem atirar.
- FPS aprovado no celular dele: 58 a 60, pior quadro 33 ms (uma vez 67), "placa de vídeo". Não mexer no que estragaria isso.

## Causas vistas no código (antes de consertar)
- "Se viram do nada": `sistemas/proto3d_gente.js`, amigo parado olha 5 s pro LM e 4 s pra estrada (`a.t3 % 9 < 5`), e o `palco.js` troca de frente pra costas sem animação de virar.
- Gigantes: seguem a 2,5 / 3,4 / 4,3 unidades no rastro e só "dão licença" abaixo de 1,9; quando o LM olha pra trás ou está dentro de casa, ficam na cara da câmera.
- Mira de cima: `atirarProto3d` atira pra onde o LM andou por último, com mira automática num cone enorme (±66°) no mais perto. Não dá pra escolher o alvo.

Prints: o 5º marca Rilley gigante dentro de casa; o 6º marca o infectado longe, lavado contra o sol.

## Depois (mesmo dia)
- Munição que acaba (0/0): "não precisa, é uma base para o opus 5.6 trabalhar melhor". Fica como está.
- LM de costas armado estava sem rabo (print dele): consertado.
- Desenhos de frente dos amigos: opcionais (o três quartos funciona nos prints dele).

## Mudança de foco (24/12, de manhã). Palavra por palavra:
"Ficou bem paia o rabo

Aliás, achei um bug: Se tu virar a câmera em determinado ponto enquanto eles vão para outro lado, eles teleportam de volta para trás (um zumbi me atrapalhou no meio da amostragem)

Enfim, foque agora em fazer o jogo 2D com 3D (não arrume o sítio em si, mas o jogo mesmo, como se fosse mundo livre. Só que com missões e cutscenes costurados pra ficar como se fosse the last of us, que implementa o jogo com as cutscenes pra combinar perfeitamente), tendeu?"

- Rabo: de costas, é o que está mais perto da câmera; tem que passar por cima do braço e da arma, do lado direito (como em `cena9/lmCostas.png`).
- Teleporte: provável a regra de `proto3d_gente.js` que traz o amigo de volta ao rastro quando ninguém está vendo.
- Os dois entram quando esses sistemas forem pro jogo; o Sítio 3D em si fica como está.
- Proposta em conversa (sem resposta ainda): primeiro capítulo = o posto (Cena 8 + 8B) em 3D.
