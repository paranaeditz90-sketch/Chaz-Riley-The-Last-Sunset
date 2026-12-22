# Cena 8B: o frentista

Roteiro do Claude do chat (Doc "The Last Sunset: da garagem até a gasolina"), a partir da ideia do LM em cima da cena do
telhado de Detroit: Become Human. O LM pediu pra construir em 22/12/2026. Falas como estão no Doc; `{pron}` vira ELE, ELA ou o nome.

## Como ficou (22/12, depois)
O LM jogou a cutscene feita no chat do Claude e pediu pra ela entrar no lugar da minha ("Manda pra ele"), com os três desenhos
dele. No jogo: a chegada e a perseguição jogável são daqui; a cutscene é a dele (`sistemas/cutscene8b.js`,
`assets/cutscene8b`, artefato https://claude.ai/artifact/PdSGB2Xrhyfy6iNmt7EKwW).
Regra dele pra cutscene, repassada pelo outro Claude: manter consistência e comparar com o vídeo de referência.

## Falas da chegada
Frankie: Tinha mais um aqui.
LM: EI! LADRÃO!
Frentista: LADRÃO É TU! EU TRABALHO AQUI!

## Falas da cutscene
Chaz: PUTA MERDA!
Frentista: Desculpa! Desculpa, mano!
Chaz: Tu veio.
Frentista: É pro gerador. Meu pai respira por aparelho.
Frentista: Teu amigo. Vai. VAI!
Chaz: Achei que tu vinha.
Frankie: Cadê ele?
Frentista: AJUDA ELE, PORRA!

## Regras
- Cai o par do jogador (hoje sempre o Chaz, porque só o LM é escolhível).
- 6 segundos; "Chance de aguentar" começa em 89% e cai até 41%.
- Puxar salva. Ir atrás vale a chance. Tempo zerado perde o amigo e o galão.
- Morto fica morto: `historia.mortos`, e as cenas seguintes usam `mortosSomem` e `se_vivo`.
