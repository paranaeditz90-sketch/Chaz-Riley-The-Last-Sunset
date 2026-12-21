# Chaz-Riley-The-Last-Sunset

Leia primeiro: [CONTEXTO.md](CONTEXTO.md)

Jogo de RP do LM em HTML: plataforma de lado (tipo Mario) com RP, pixel art chibi, Chaz, Rilley, LM e Frankie. Tudo fica em `novo-jogo/`.

## Como gerar e testar o jogo

```
cd novo-jogo/jogo
python3 construir.py      # gera saida/jogo.html (imagens e sons dentro do arquivo)
node testes/testar.js     # tem que terminar com TUDO OK
node testes/testar_cena2.js   # a Cena 2 inteira (idem)
node testes/testar_cena3.js   # a Parte 3 (apartamento, TV, Rilley saindo)
node testes/testar_cena4.js   # a Parte 4 (corredor, Frankie, aviso de amizade, jornal com zoom)
node testes/testar_armas.js   # as 7 armas (troca, munição, golpe, quebra)
node testes/testar_sentado.js # a pose sentada (sofá e ônibus)
```

Precisa de Python 3 com Pillow e de Node. O `jogo/README.md` diz qual arquivo mexer pra cada coisa (falas, física, arma, cenas, sprites, sons).

## O que tem em cada pasta de `novo-jogo/`

| Pasta | O que é |
|---|---|
| `jogo/` | O jogo de verdade: `motor/` (física, mapa, câmera, desenho, controles), `sistemas/` (diálogo, NPCs, arma, cenas, zumbis, som, estado pra IA), `dados/` (conteúdo em JSON), `assets/sprites/` (sprites usados no jogo), `saida/jogo.html` (gerado), `testes/` |
| `sons/` | Sons do jogo; `sons/licencas.md` tem a origem e a licença de cada um |
| `personagens/` | Histórico dos sprites dos jogáveis (Chaz v1 a v10, Rilley, LM, Frankie, Seu Moacir) e os geradores em Python |
| `emocoes/` | Emoções, pular, cair, pegar e falar dos personagens, com o gerador |
| `npcs/` | NPCs (urso, onça, panda, caramelo): referências, brutos e sprites finais |
| `zumbis/` | Gerador e prévias dos zumbis |
| `cena1_polida/` | Antes e depois do polimento da Cena 1 |
| `gemini_teste/`, `pixellab_teste/`, `hf_teste/` | Testes de sprites com Gemini, PixelLab e Flux.2 Klein |
| `blender_teste/` | Testes no Blender (Chaz misto, ônibus da Cena 1) e scripts |
| `planos/` | Planos aprovados ou em discussão (`sobrevivencia.md`, `zumbis.md`) |
| `prototipo/` | Primeira versão da fase de teste, antes do motor atual |
| `pesquisa_pixel_ia/` | Anotações da pesquisa de pixel art com IA |
| `backup/` | Cópia do jogo antes do polimento da Cena 1 |
| `cena2/` | Vazia por enquanto |

## Sprites oficiais (os que estão no jogo)

Os oficiais são os de `novo-jogo/jogo/assets/sprites/`. Em resumo:

- **Chaz:** andar v10 (com olho novo), parado por peças, corrida do PixelLab.
- **Rilley:** andar v2 e corrida.
- **LM:** base nova do Gemini, andar e corrida do PixelLab, parado e emoções.
- **Frankie:** cabeça #2 com corpo do Chaz; andar, parado e corrida.
- **Os quatro:** emoções (feliz, triste, bravo, assustado, surpreso) e pular, cair, pegar e falar.
- **NPCs:** urso, onça, panda e caramelo parados (`npcs/sprites/`).

O resto das pastas de personagens e testes é histórico e rascunho.

## Licenças conhecidas

- **Escopeta:** Freesound 145209 (lensflare8642), CC0.
- **Outros sons:** quase todos CC0 (Freesound e OpenGameArt). Alguns pedem crédito (por exemplo, `rosnado_monstro_jamius.mp3`, CC-BY 4.0, crédito a Jamius). A lista completa está em `novo-jogo/sons/licencas.md`.
- **Sprites:** feitos pelo LM com PixelLab e Gemini, e por código (geradores em Python neste repositório), seguindo os termos de cada ferramenta.

## Estado atual / pendências (21/12/2026)

O trabalho no canal foi parado no meio pra seguir aqui no Claude Code. Os detalhes de onde cada coisa parou estão em:

- `novo-jogo/planos/estado_zumbis.md`: zumbis (agarrão, ferimento, dor, gore) e a troca dos braços extras pela reação no próprio sprite. O LM ainda não viu nem aprovou essa última versão.
- `novo-jogo/planos/estado_cena2.md`: Cena 2, que já está no jogo (botão Cena 2 na tela de teste). Tem onde está cada arquivo, a encenação que falta o LM aprovar e o roteiro dele.

O jogo gera normal, e `node testes/testar.js` e `node testes/testar_cena2.js` dão TUDO OK. O teste dos zumbis (`node testes/testar_zumbis.js`) falha em boa parte das rodadas, por causa do trabalho pela metade:

- **"agarrado nao anda":** falha às vezes desde o cabo de guerra do agarrão. O teste exige que a vítima fique parada (menos de 0.5 px), mas agora ela balança ±1.5 px de propósito.
- **"zumbi ouve o tiro e vai ver":** falha mais ou menos 1 em cada 3 rodadas. Causa ainda não investigada.

Outras pendências:

- O LM (personagem) não tem folha de pegar, então no agarrão ele só balança, sem o braço empurrando.
- O golpe/arranhão do zumbi ainda não foi refeito (o LM disse que eles "atacam de um jeito estranho").
- Sons dos zumbis, celular, catraca e alguns da Cena 1 e 2 ainda são sintetizados (provisórios); ambiente, sirene, ônibus e voz (latido/miado) já são gravações reais. A ferida cura sozinha com o tempo.
