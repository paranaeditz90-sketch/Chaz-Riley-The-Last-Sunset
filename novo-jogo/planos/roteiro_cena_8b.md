# Cena 8B: o frentista

Roteiro do Claude do chat (Doc "The Last Sunset: da garagem até a gasolina"), a partir da ideia do LM em cima da cena do
telhado de Detroit: Become Human. O LM pediu pra construir em 22/12/2026. Falas como estão no Doc; `{pron}` vira ELE, ELA ou o nome.

## Como ficou (22/12, depois)
O LM jogou a cutscene feita no chat do Claude e pediu pra ela entrar no lugar da minha ("Manda pra ele"), com os três desenhos
dele. A cutscene é a dele (`sistemas/cutscene8b.js`,
`assets/cutscene8b`, artefato https://claude.ai/artifact/PdSGB2Xrhyfy6iNmt7EKwW).
Regra dele pra cutscene, repassada pelo outro Claude: manter consistência e comparar com o vídeo de referência.

## Chegada e corrida (22/12, depois do teste do LM)
O LM achou a parte antes da cutscene "bem paia" e pediu a corrida BEM mais cinematográfica, com as cenas de Detroit de base. Agora
é tudo no mesmo renderizador da cutscene, sem corte: pátio (os galões em fila, falta um), o frentista correndo na cobertura, a
escada, a corrida, e o pulo final cai no primeiro quadro da abertura aprovada.
- O LM corre sozinho; quem joga só responde ao anel que fecha em cima do obstáculo (toque em qualquer lugar, espaço ou setas).
- O frentista nunca é alcançado; ninguém morre e nada recomeça.
- Não tocar (ideia do LM, 22/12: "O LM até pula, mas começa a se machucar muito e se atrasa demais"): ele bate no obstáculo ou
  na beirada, a tela pisca vermelho, fica com arranhões, ofega, manca do 2º erro em diante, e o frentista abre distância. Soma e
  não passa. Com 3 erros ou mais (`MUITO`) a escolha final tem 4 segundos em vez de 6 (`LIM_TARDE`). Fica em `historia.machucado`.
- Desenhos novos do LM (pedido dele): escada, beirada e deslize, montados das folhas dele por `ferramentas/desenhar_lm_corrida.py`.
- Duas escolhas de caminho com relógio: DIRETO, MAS ARRISCADO / CONTORNAR, MAIS LENTO e PULAR, MAIS ARRISCADO / PELA TÁBUA, MAIS
  LENTO. As duas servem; sem escolher, vai pela primeira.
- Cada telhado tem uma cara: máquinas de ar, varal, outdoor, horta com milho, e o letreiro do POSTO no fim.
- O Chaz corre pelo prédio do lado e chega no frentista primeiro. Ele só aparece de lado, porque não tem desenho dele de costas.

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

## Depois de cada final: Rilley chega (pedido do LM, 22/12)
"Era o após dessa cutscene em específico. Ex: Rilley aparecendo ofegante em seguida após Chaz falar a frase dele".
Rilley entra correndo pelo telhado, para sem fôlego, e o LM e o Chaz viram. Hoje roda sem fala: o texto é do roteirista e precisa
do ok do LM. As falas entram em `FALAS_RILLEY` (`sistemas/cutscene8b.js`), uma lista pra cada final: puxar, atras e tempo.

## Regras
- Fica pendurado o par do jogador (hoje sempre o Chaz, porque só o LM é escolhível).
- Escolha com 6 segundos (4 se o LM chegou machucado demais); aparece só o tempo (LM, 22/12: "Troca por apenas tempo de decisão").
- Ninguém morre aqui (LM, 22/12: "Deixa como fixo ele subir sozinho, só que perde muita confiança").
- Puxar: confiança +1. Ir atrás ou deixar o tempo acabar: ele sobe sozinho, confiança -3 (o 3 é sugestão do Claude do chat;
  o tempo zerado valer igual é leitura dele, e o LM viu a mensagem que dizia isso).
