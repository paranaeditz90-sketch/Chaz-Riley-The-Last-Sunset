# Chefes

LM topou em 22/12/2026. Primeiro chefe: o rato do esgoto. Montar na fase de teste, depois da Cena 9.

## Rato do esgoto (proposta que o LM topou)

- É um infectado, não um rato que só cresceu: trabalhava na companhia de água, ainda usa o colete e o crachá.
- Anda de quatro (comprido, cerca de 2x a altura de um personagem). Levanta nas patas de trás pra agarrar (cerca de 3x); a câmera abre um pouco.
- Levantar é o aviso: dá pra desviar, e é a hora de acertar a barriga.
- Se agarrar: o jogador se debate ou um amigo atira na pata (reaproveitar o socorro e a força do bote, `sistemas/bote.js`).
- Finalizador só pra quem falhou nisso com pouca vida: pega pela perna e bate de um lado pro outro (o sprite do personagem gira pela perna), 2 ou 3 batidas; ou morde a cabeça (o focinho cobre).
- Munição é contada no modo história: precisa morrer também por outro jeito (válvula, fio elétrico, fogo).
- Andy fica fora (nunca é alvo).

## Morte contra chefe, por dificuldade

| Dificuldade | Regra | Quem decidiu |
|---|---|---|
| Fácil e médio | tenta de novo à vontade | proposta, falta o sim |
| Difícil | tentativas máximas (número sugerido: 3); acabaram, volta pro começo do capítulo | LM; número é proposta |
| Hardcore | sem volta | LM |

**Feito em 22/12/2026:** a luta está na fase de teste (menu, Chefe: rato) e o jogo agora salva (`jogo/motor/salvar.js`): a tentativa é gravada quando a luta começa, a morte do hardcore quando o finalizador começa. Falta testar do jeito que o LM abre no celular. Números em `jogo/dados/chefe_rato.json`, capítulos em `jogo/dados/capitulos.json`.

## Hardcore (22/12/2026: o LM achou fácil, "logo de primeira o jogador entende")

Só no hardcore (`"esperto"` em `jogo/dados/chefe_rato.json`, código em `jogo/sistemas/chefe_esperto.js`). Aviso só no corpo e no cenário, nada escrito:

| O que ele faz | Como se percebe | Como se escapa |
|---|---|---|
| Finge que vai agarrar | de pé com o braço caído e a boca fechada (de verdade: braço no alto, boca aberta) | não correr à toa: logo depois vem o bote |
| Demora mais de pé | só inclina pra trás no fim | esperar o corpo inclinar |
| Bote de quatro | barriga no chão, balança, bate os dentes | pular por cima (correr não basta) |
| Segundo bote, abaixo da metade da vida | igual, mais curto | pular de novo |
| Mergulha no canal, abaixo da metade | sombra na água; bolhas e respingos onde vai sair | sair de cima ou pular na hora |
| Foge do vapor depois da primeira queimadura | chia e pula pra fora da faixa | abrir a válvula com ele de pé, agachado ou no meio do bote |
| Come quem morreu, se cura e fica mais rápido | olho vermelho | atirar ou bater nele comendo: larga |

## Arte

A referência que o LM trouxe da outra IA (22/12) está em `chefe_rato_referencia.jpg`: de quatro, de pé e a cabeça. Os recortes no tamanho do jogo estão em `jogo/assets/chefes/` (refazer com `python3 -I jogo/ferramentas/recortar_rato.py planos/chefe_rato_referencia.jpg`, rodando numa pasta de rascunho). Não desenhar outro bicho no lugar: animar estes.

## Prompt de referência (o LM manda pra outra IA, junto com `chefe_rato_estilo.png`)

```
Pixel art concept sheet of ONE boss enemy for a 2D side-scrolling game: a GIANT INFECTED RAT who used to be a person, a sewer maintenance worker.

Copy the art style of the attached image exactly: chunky low-resolution pixels, hard dark outline, flat shading with only 2-3 tones per color, no gradients, no anti-aliasing, no soft lighting. Cute chibi proportions (big head, short thick limbs) turned menacing.

Look: matted dark grey-brown fur with patches of sickly green infected skin (the same green as the creature on the right in the attached image), big pale eyes with tiny red pupils, one torn ear, cracked long front teeth, oversized claws, a long bare scarred pink tail. Still wearing a torn orange safety vest from a water company, with an ID badge hanging from a cord. It should feel frightening and a little sad.

Draw this same creature 3 times, side view, facing right, evenly spaced, nothing overlapping:
1. walking on all fours, long low body, about 2 times the height of the dog character in the attached image;
2. standing on its hind legs with one arm reaching forward to grab, about 3 times that height;
3. close-up of the head with the mouth wide open.

Wide landscape image. Plain flat pure magenta background (#FF00FF). No ground, no shadows, no scenery, no text, no labels, no blood or gore, and do not include the characters from the attached image.
```
