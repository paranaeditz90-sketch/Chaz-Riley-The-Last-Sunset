# Cena 8B: o frentista

Roteiro do Claude do chat (Doc "The Last Sunset: da garagem até a gasolina"), a partir da ideia do LM em cima da cena do
telhado de Detroit: Become Human. O LM pediu pra construir em 22/12/2026. Falas como estão no Doc; `{pron}` vira ELE, ELA ou o nome.

## Falas
Frankie: Tinha mais um aqui.
LM: EI! LADRÃO!
Frentista: LADRÃO É TU! EU TRABALHO AQUI!
Frentista: Desculpa! Desculpa, mano!
Frentista: É pro gerador. Meu pai respira por aparelho.
Frentista: AJUDA {pron}, PORRA!

## Quem cai (pendurado | se foi puxado | se subiu sem ajuda)
- Chaz: Não vou aguentar, mano, não vou aguentar! | Tu veio. | Achei que tu vinha.
- LM: ME LARGA! PEGA A GASOLINA! | E a gasolina? | De boa. Nem tava alto.
- Rilley: Não olha pra baixo. Não olha pra baixo. | Já pode soltar. *Mas não solta.* | Pegou, pelo menos?
- Frankie: Tá escorregando! | Se tu fosse atrás dele, eu te matava. | Eu contei. Seis segundos.

## Regras
- Quem cai é o par do jogador: LM com Chaz, Rilley com Frankie; se o par morreu, quem tiver mais amizade.
- Escolha com 6 segundos: ir atrás do cara ou puxar o amigo. "Chance de aguentar" começa em 89% e cai com o tempo.
- Puxar salva. Ir atrás vale a chance. Tempo zerado perde os dois.
- Morto fica morto: `historia.mortos`, e as cenas seguintes usam `mortosSomem` e `se_vivo`.

## Câmera (pedido do LM em 22/12)
- A escolha vista de cima ficou estranha. Ele mandou um vídeo da cena do Detroit e disse que aquele enquadramento é "sensacional":
  as mãos na beirada em primeiro plano com o outro correndo atrás, e a escolha por cima do ombro, na altura do olho.
- O LM de costas (`assets/sprites/lm_costas.png`) é derivado do sprite parado (ferramentas/desenhar_costas.py); falta o OK dele.
