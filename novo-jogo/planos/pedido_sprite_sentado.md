# Pedido de sprite SENTADO (pra mandar pro Gemini)

Hoje o jogo "senta" o personagem por código (`jogo/sistemas/sentado.js`): ele recorta cabeça e tronco do quadro em pé e dobra as pernas por cima. Funciona, mas é **provisório**: a coxa é uma barra lisa e o resto é o sprite de pé empurrado. O sprite sentado de verdade, desenhado, vai ficar bem melhor. Este arquivo tem o texto pra pedir isso no Gemini (a regra do projeto: o LM gera no Gemini e avalia; a IA só copia e limpa).

## Como usar
1. **Um personagem por vez**, cada um com a referência dele. Não misturar: o Gemini copia a cara e o "3" do Chaz quando o Chaz entra de referência (lição do `CONTEXTO.md`).
2. Anexar como referência o **primeiro quadro** (52x64 px, o da esquerda) de `jogo/assets/sprites/<nome>_parado.png`, ampliado 8x sem suavizar (pixel seco).
3. Colar o **texto base** abaixo e, no lugar de `[PERSONAGEM]`, o bloco do personagem.
4. Começar pedindo **1 pose só**. Se ficar boa, pedir os 4 quadros (o Gemini repete quadros quando se pede muitos de uma vez).
5. O resultado chega em tamanho solto (não vem 52x64 exato). A IA limpa, reduz pra 52x64 e confere contra o parado antes de entrar no jogo.

## Texto base (copiar e colar)

> Pixel art chibi no mesmo estilo do desenho de referência (anexo), **o mesmo personagem**, mas **sentado**. Quero o personagem sentado na beirada de um sofá, **sem desenhar o sofá**: só o personagem, como se o assento fosse uma linha reta logo embaixo do bumbum.
>
> - Mesmo estilo, mesmas proporções e mesma paleta da referência: cabeça grande (mais ou menos metade da altura), corpo pequeno, contorno escuro grosso, 2 a 3 tons por cor, sem degradê, sem suavização, sem tracejado de IA. Pixel bem definido, como se fosse um sprite de 52x64 pixels ampliado.
> - **De 3/4, virado pra direita**, igual à referência. Mesmo rosto, mesmos olhos, mesma roupa/marca do peito.
> - Pose: costas retas, bumbum no assento, **coxas pra frente (pra direita)** e **canelas e pés pendurados** pra baixo (as pernas são curtas, o pé não precisa chegar ao chão). Braços soltos no colo ou ao lado do corpo. Rabo caído pra baixo/pra trás, sem levantar.
> - **Fundo liso de uma cor só** (verde #00FF00), sem sombra no chão, sem sofá, sem texto, sem moldura.
> - Um personagem só, um quadro só, inteiro e sem cortar nada, com espaço em volta.
> - Não mudar cores, não trocar de personagem, não inventar acessório novo.

## Blocos por personagem (o que dá pra afirmar)

As cores abaixo foram medidas nos próprios arquivos `jogo/assets/sprites/<nome>_parado.png`; o resto vem do `planos/CONTEXTO.md` e de olhar o sprite.

**Chaz** (`chaz_parado.png`)
- Cachorrinho **azul**: corpo azul vivo `#2830da`, sombra azul-escuro `#1a1c96`, contorno quase preto-azulado `#0e0a22`.
- Olhos grandes **roxos** (`#8350e8`) com brilho claro. Orelhas macias e caídas, um tufo no topo da cabeça.
- **Um "3" claro no peito** (amarelado/branco, `#eee8c8`). Rabinho azul pra trás.

**Rilley** (`rilley_parado.png`)
- **Gato vermelho-vinho**: corpo `#7c1424`, sombra `#560c1c`, contorno `#1c060c`.
- Duas orelhas de gato pontudas. Olhos grandes roxos (`#8350e8`). **Marquinhas claras na testa** (creme `#eee0c8`) e bigodes/tufos na bochecha.
- **"3" claro no peito**. **Rabo comprido e fino, enrolado em laço** atrás do corpo; sentado, deixar o rabo caído e enrolado perto do assento.

**LM** (`lm_parado.png`)
- Cachorro **marrom bem escuro**: corpo `#38272f`, contorno `#100a15`, sombra `#251a20`. NÃO engordar (ele não quer versão gorda).
- **Orelhas caídas**, um tufo no topo. Olhos roxos (`#926da2` / lavanda claro), **expressão emburrada**. **Marquinhas na testa** (claras, discretas).
- Uma **marquinha lilás no peito** (parece um "3" apagado ou espelhado: não tenho certeza do formato; seguir o do quadro de referência exatamente). Rabo escuro caído.

**Frankie** (`frankie_parado.png`)
- **Cachorra estilo Cavalier**: orelhas **ruivas** compridas e caídas (`#bd401f`, sombra `#86271c`), **listra branca/creme** da testa pro focinho (`#efe8d7`), corpo e pernas **creme**.
- **Olhos sonolentos** (meio fechados). **Asinha azul-clara pequena no peito**. Rabo ruivo fofo (volumoso).
- Sentada, as orelhas compridas ficam caídas na frente dos ombros.

## O que é certo e o que é suposição

Certo (conferido no repositório): quadro de **52x64 px**; as folhas "parado" têm **16 quadros** lado a lado (832x64); o sprite fica **virado pra direita** (pra esquerda o jogo espelha); as cores acima; a descrição de cada um bate com `planos/CONTEXTO.md` e com o sprite; o assento do sofá fica a **20 px** do chão e o do banco do ônibus a **15 px** (`dados/personagens.json`, bloco `sentado`); a base do pé de pé fica na linha 62 do quadro.

Suposição minha (a confirmar com você ou com um teste):
- Quantos quadros pedir: sugeri **1 pose** e depois **4** (parado, respira, pisca, rabo mexe), em vez dos 16 do parado, só pra caber no Gemini. Se quiser 16, o jogo aceita igual.
- A linha do **assento dentro do quadro** (onde o bumbum fica). Pedi "bumbum numa linha reta" sem número; depois da limpeza a IA alinha o bumbum de cada personagem na mesma linha e o jogo ajusta a altura com um número no `dados/personagens.json`.
- O formato exato da marquinha do peito do LM (ver acima) e o tom exato do "3" do Chaz: seguir sempre o quadro de referência, não o texto.
- Isso ainda **não está ligado no jogo**: hoje o jogo só monta o sentado por código. Quando os sprites chegarem, falta uma mudança pequena em `sistemas/sentado.js` pra usar `<nome>_sentado.png` quando existir e cair no código quando não.
