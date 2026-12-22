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
Frentista: AJUDA ELE, PORRA!
Chaz: Tava todo mundo olhando.

## Regras
- Fica pendurado o par do jogador (hoje sempre o Chaz, porque só o LM é escolhível).
- Escolha com 6 segundos; aparece só o tempo (LM, 22/12: "Troca por apenas tempo de decisão").
- Ninguém morre aqui (LM, 22/12: "Deixa como fixo ele subir sozinho, só que perde muita confiança").
- Puxar: confiança +1. Ir atrás ou deixar o tempo acabar: ele sobe sozinho, confiança -3 (o 3 é sugestão do Claude do chat;
  o tempo zerado valer igual é leitura dele, e o LM viu a mensagem que dizia isso).
