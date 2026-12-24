# Como o Detroit monta jogo, cena e fluxograma (24/12/2026)

Pedido do LM: "Veja vídeos (ou curtas) de Detroid become human e entenda como funciona entre jogatina, cutscene e fluxograma e cortes entre cutscene e jogatina. Após saber, precisamos continuar a história. (Pra virar uma cidade com história fixa, assim como Detroid)."

## O que foi visto e lido
- Visto quadro a quadro: os 4 vídeos que o LM mandou em 22/12 (74743 a 74746, a perseguição de "The Nest"). Nenhum capítulo inteiro foi assistido; a passagem de abertura de capítulo (cena → controle) não foi vista.
- Lido: [passo a passo de "The Hostage"](https://www.powerpyx.com/detroit-become-human-the-hostage-opening-walkthrough-100/), [crítica de design](https://gamedeveloper.com/design/thoughts-on-detroit-become-human), [David Cage sobre o fluxograma](https://www.playstationlifestyle.net/2019/07/15/detroit-become-human-flowchart/amp/).

## Corte (medido nos vídeos)
Corrigido pelo LM em 24/12 (eu tinha lido a câmera passando pela porta como começo de cena; olhando de novo, ele está certo): "Essa parte que ele tá correndo ainda é jogabilidade. O que vira ação é só escolhas em certos momentos e cutscene é só cutscenes (como entre escolher salvar Hank e correr atrás)".

São três estados, e só três:
1. **JOGO.** A câmera fica atrás do personagem, até 25 s sem nenhum corte. Correr, perseguir, brigar e fugir continuam na mão do jogador; o obstáculo pede um botão no meio do movimento. A câmera pode passar por uma porta, girar, mostrar o lugar e voltar pra trás dele: isso ainda é jogo.
2. **AÇÃO (escolha).** Só em certos momentos. O mundo congela, as opções aparecem no lugar, com uns 5 s de relógio, na mesma câmera de trás.
3. **CUTSCENE.** Só o que é cena mesmo: sem controle, com um corte a cada 2 s em média (de 1 a 5 s). Ex.: o Hank empurrado, entre a perseguição e a escolha de salvar ele ou correr atrás.

- Consequência: o aviso (confiança) aparece cerca de 1 s depois da escolha.
- No nosso jogo: a porta arrombada, a luta no apartamento e a fuga são JOGO; só `arma1`, `arma2` e `fugirOuBarrar` congelam; as conversas são cutscene.

## Capítulo ("The Hostage")
- Lugar pequeno e fechado (um apartamento). Objetivo sempre claro. Descobertas opcionais em qualquer ordem.
- O relógio corre enquanto se explora: quem demora vê um policial levar tiro.
- O que se acha vira opção no final (a arma debaixo da mesa libera "usar a arma").
- Efeito em outro capítulo: o policial salvo volta depois e agradece.
- A cena de abertura dá o motivo; por isso procurar objeto parece história.
- O fluxograma mostra que existe caminho perdido sem contar qual é. Foi o que fez o povo rejogar.
- Defeito apontado: ícone demais faz caçar ícone em vez de olhar o lugar.

## Onde a gente está fraco
1. Rua e mercado são corredor: nada do que se faz ali muda o depois.
2. O corte 3D → 2D troca de mundo. Proposta: no fim do trecho 3D a câmera gira até o lado (o enquadramento das cenas 2D) na porta, e aí corta.

## Cidade com história fixa (proposta)
Poucos lugares, feitos uma vez, que voltam mudados: prédio, rua e padaria, mercado, avenida, posto, sítio. Cada um em até três tempos: o dia normal, a noite do alerta, anos depois.

## Mapa de capítulos (proposta)
1. O dia do alerta (no jogo) · 2. O posto (no jogo) · 3. A roça (no jogo) · 4. Doze degraus, a Moça, no mesmo prédio do cap. 1 (rascunho, Cena 10B) · 5. O prego (rascunho, Cenas 10 a 12) · 6. A blusa (rascunho, Cena 13)
Os caps. 4 a 6 têm falas que o LM ainda não aprovou.

## Decidido pelo LM em 24/12
- O pão que o LM leva é "da mesma farinha do pão do LM": da farinha da família, limpo.
- As 3 horas entre a chegada e o Chaves: letreiro "mais tarde" ("É o certo mano").
- "Evite agentes desnecessários."
