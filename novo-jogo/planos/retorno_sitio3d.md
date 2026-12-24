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
