# Estudo: Detroit e Project Zomboid contra o nosso capítulo 1 (24/12/2026)

Pedido do LM: ver como os dois funcionam jogando, as cutscenes do Detroit e, principalmente, a passagem suave entre jogo e cena, antes de construir. Completa `detroit.md` e `mistura_detroit_zomboid.md`; o que já estava lá não se repete.

## O que foi visto e o que só foi lido

- **Visto, quadro a quadro, sem som:** Detroit, gravação completa de Spazbo4 no archive.org (parte 1): "The Hostage" de 2:50 a 4:45 e as primeiras pistas; "Shades of Color" (Markus) de 19:44 a 22:00.
- **Visto, poucos trechos, sem som:** Project Zomboid, "Taking the Prison #1" (The Librarian, build 41, archive.org), por volta de 4:14 e 17:00.
- **Só lido:** o que está marcado [texto]. Fontes no fim.
- **Não deu pra ver:** YouTube não toca no navegador daqui, e o vidIQ ficou de fora. Uma perseguição do Detroit (Kara na estrada) não foi vista.

## Detroit: como a cena vira jogo

1. **O último plano da cena já é a câmera do jogo.** Visto em 4:24: depois do close do capitão, corta pra um plano aberto com o Connor parado de lado. Esse plano desliza um pouco e para. O objetivo aparece escrito na parede, dos dois lados dele. Aí o controle já é do jogador: quem se vira e anda é o Connor, a câmera não se mexe. Não existe voo de câmera pra trás dele.
2. **Do jogo pra cena, o corte cai em cima de um gesto.** Visto: alguém agarra o Markus e corta pro close; a mão encosta no balcão e corta pra mão. Mesmo lugar, mesma luz, todo mundo onde estava.
3. **Na volta, corte seco pra trás dele e tudo no lugar.** Visto na cena do pastor: plano aberto parado, e só quando ele anda a câmera entra no passo (2 a 4 s).
4. **Quase nunca tela preta** dentro do mesmo lugar (nenhuma nos trechos vistos). O preto fica pra troca de capítulo [inferido].
5. **A escolha de conversa mora dentro do plano.** Visto em 3:52: as opções flutuam do lado da cabeça do Connor, sem corte e sem tela nova; o foco sai do capitão e vai pra ele; a escolhida acende, as outras somem e a fala sai no mesmo plano. (Na escolha de ação, a do The Nest, o mundo congela: ver `detroit.md`.)
6. **O que se descobre abre opção, e dá pra ver o cadeado.** Visto: "0/2, 1/2, 2/2 pistas", com um cadeado que abre no 2/2. As pistas também mudam a chance e as falas [texto].
7. **Ninguém fica entre a câmera e quem se controla.** Visto: os policiais ficam no fundo ou nas beiradas enquanto o Connor anda.
8. As cutscenes rodam no próprio jogo, não são vídeo; a câmera de jogo é "agradável e fluida, mas também narrativa" [texto, blog da Quantic Dream]. O diretor diz contar "pelas interações, nunca pelas cutscenes" [texto].

## Project Zomboid: o que faz ser Zomboid

1. **O perigo é barulho, não roteiro.** Cada coisa tem um alcance: escopeta uns 200 quadrados, pistola 60 a 120, martelo 15 a 20; o zumbi anda até onde ouviu [texto, valores de comunidade, aproximados].
2. **O mundo não espera a mochila.** Visto: ele troca de arma no inventário com sete zumbis andando pra cima. Mexer em item custa tempo de verdade.
3. **O corpo é a interface.** Visto: meia dúzia de ícones na beirada (fome, cansaço, pânico, ferida), que só aparecem quando importam. Sem barra de vida grande.
4. **Só se vê o que o personagem vê.** Visto: corredor escuro, a lanterna abre um cone, o resto é breu.
5. **O chão guarda o que aconteceu.** Visto: os corpos e o sangue ficam onde caíram.
6. "Criar sistemas, não momentos" [texto, entrevista]. É o contrário do Detroit. Por isso a mistura certa pra uma noite só é: **a história dá o momento, e o que tu trouxe e o barulho que tu fez decidem como ele acontece.**

## Cada passagem do nosso capítulo 1

| Passagem | O que o Detroit faria | O que o nosso faz hoje | Tá igual? |
|---|---|---|---|
| Ônibus, celular → andar na rua | último plano já é a câmera do jogo; quem vira é o personagem | a câmera voa pra trás do LM em 0,85 s, sem corte; objetivo num quadro no canto | Quase. Bom de ver; o voo denuncia a troca |
| Andar → ambulância | corta ou desliza no acontecimento, mesmo lugar | desliza do ponto em que estava, sem corte, e a ambulância passa | Sim |
| Rua (LM) → mercado (Chaz) | preto, troca de pessoa e de lugar | preto (0,55 s pra ir, 0,55 s pra voltar) | Sim |
| Mercado: andar → conversa, refri, caixa | corte no gesto, mesmo lugar, todo mundo no lugar | corta quando ele chega no fundo, no refri e no caixa; volta deslizando | Sim |
| Sala 2D → luta no AP | mesmo enquadramento, sem corte | abre igual à cena 2D e a câmera gira 1,55 s pra trás do LM; volta em 2,1 s | Sim. É a melhor que temos |
| Escada 2D → escolha → escada 2D | mesma luz, mesmo tamanho de quadro, opções dentro do plano | corte seco; o quadro encolhe (faixas pretas dos lados), o urso muda de luz, e o botão História tapa a palavra ATIRAR | Não |
| Escada → garagem → carro | a mão pega a chave, corta pra mão no carro; ou se anda até o carro | dois pretos seguidos, garagem quase breu, e mais de 1 s de garagem vazia depois que o carro sai; ninguém joga desde a escolha | **Não. É a mais fraca** |

Medido com `ferramentas/ver_costuras.js` (fotos em sequência da escada e da garagem), `ver_rua3d.js` e `ver_apartamento3d.js`. O mercado foi conferido no código e no teste, não em foto nova.

## O que muda nas duas obras

**Companheiros:** a regra 7 vira regra do código: ninguém fica entre a câmera e quem se controla, nem na linha da mira, nem empilhado com outro na tela. Vale também quando é o jogador que se vira pra eles.

**Compras na fuga (curativo na escada):**
- a opção aparece no mesmo plano, com o mesmo relógio, e o corte pro gesto cai na mão que joga o curativo;
- quem não comprou vê a opção com cadeado (regra 6): a noite mostra o que o mercado custou;
- junto, arrumar a passagem da escada: quadro do mesmo tamanho da cena 2D e o botão História longe de ATIRAR.

## Proposta pra passagem mais fraca (espera o sim do LM)

- **A, barata:** a chave na mão da Frankie corta direto pra chave no carro, o pagode já entrando por baixo do corte, e o carro saindo corta direto pra avenida. Sem preto e sem garagem vazia.
- **B, a boa:** a garagem vira trecho de JOGO, curto. Câmera nas costas, escuro, a chave na mão. Tu aperta a chave e o carro responde com luz e buzina: é assim que se acha qual carro é, e é o barulho que chama o que está lá embaixo. Detroit no motivo, Zomboid no preço.

## Falta ver

Um clipe curto do LM resolveria: a perseguição da Kara na estrada (jogo → escolha com o mundo andando) e uma volta de menu de escolha pra corrida.

## Fontes

- Vídeos: archive.org/details/PS4_Longplay_108_Detroit_Become_Human ; archive.org/details/youtube-mr--gna1LOM
- Textos: blog.quanticdream.com (câmera, Clémence Morisseau; luz e tempo real, Montouchet); wccftech.com (Cage); techradar.com (demo); blog.playstation.com (primeiros 30 minutos); rogueliker.com (entrevista do Zomboid); pzfans.com (barulho).
