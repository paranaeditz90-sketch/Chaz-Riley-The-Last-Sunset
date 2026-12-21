# Zumbis: onde parou (2026-12-21 00:20 UTC)

Trabalho parado a pedido do LM ("Manda e para aqui"). Segue no Claude Code, repo Chaz-Riley-The-Last-Sunset.
Plano original dos zumbis: planos/zumbis.md. Tarefa antiga: "Zumbis com agarrão, ferimento por parte do corpo e gore".

## O que já funciona (no jogo, fase de teste, depois da praça, cols ~62-99)
- Zumbis andam, veem (frente 96 px, atrás 20 px), ouvem tiro (260 px) e vão ver, arranham.
- Agarrão estilo Guts and Blackpowder, sem barra de luta: personagem solta sozinho em ~5 s.
  Mordida quando um 2º zumbi agarra junto ou no 3º agarrão seguido; 4+ agarrando = devorado.
  Botão Falar vira Empurrar com zumbi colado.
- Ferimento por parte do corpo: perna = manca e não corre; braço = mira treme.
- Reação variada (tendência do personagem + sorteio + situação) e adrenalina.
- Dor pela câmera: tranco, tremida, vinheta pulsando, coração, cor lavada.
- Gore pesado: tiro na cabeça estoura, tiro no braço arranca (voa), sangue gruda no chão/paredes, poças, pedaços.
- Números todos em jogo/dados/zumbis.json (com _notas_ explicando cada campo).

## Troca dos braços extras pela reação no próprio sprite (feito hoje, 19:46 UTC pedido do LM)
LM reclamou: "tu criou outros braços" e a animação de sofrer no agarrão estava ruim.
- Zumbi (zumbis/gerador/gerar_zumbi.py, reescrito; versão velha só em /tmp, perdida):
  tronco vem de chaz_pegar.png quadro 4 (sem o braço), pernas de chaz_andar (cols 15-43, sem rabo solto),
  braço da frente/de trás = o próprio braço do pegar do Chaz recolorido, com garra de osso e sangue;
  cotos sem braço nos quadros 2 e 3. Gera zumbi_corpo.png, zumbi_bracos.png, zumbi_cabecas.png.
- Vítima (jogo/sistemas/zumbis.js):
  - zumbi fica a um braço de distância (AG.distancia 6, AG.recuoEmpurrao 3 no json);
  - cabo de guerra em passoAgarrao: g.empurrando alterna (empurra 0.25-0.45 s, puxado 0.3-0.65 s),
    vítima balança ±AG.balancoLuta (1.5 px), cada empurrão dá dorGolpe leve;
  - poseAgarrao(e): usa a folha pegar do próprio personagem (quadro 4 = braço pra frente empurrando,
    quadro 3 = puxado); depois de se soltar, empurrouT 0.45 s com o empurrão final;
  - bocaAgarrao(id): boca aberta empurrando, meio puxado (rosto assustado/bravo continua vindo da reação);
  - desenharMaosZumbis(cx,cy): mão do zumbi desenhada POR CIMA da vítima (no ombro).
- Ganchos de 1 linha em arquivos compartilhados:
  - sistemas/rostos.js ~linha 45: `boca = bocaDe(id) || bocaAgarrao(id)`
  - motor/desenho.js spritePers: `const ag = poseAgarrao(e); if (ag) return ag;`
  - motor/desenho.js: `desenharMaosZumbis(cx, cy);` antes de `desenharChumbos(cx, cy);`
- GIF antes/depois: zumbis/agarrao_antes_depois.gif (filmado com zumbis/gerador/filmar_agarrao.js).
- Artifact 6xGdspBSyvq2WWDicstzfz atualizado com isso (versão 1797812122-d1a0).
- O LM ainda NÃO viu nem aprovou essa versão (a resposta não chegou a ser mandada).

## Pela metade / problemas conhecidos
- LM (personagem) não tem folha pegar: poseAgarrao devolve null pra ele, então ele só faz o cabo de guerra
  (balança), sem braço empurrando. Precisa de uma folha pegar do LM.
- Teste "agarrado nao anda" (testes/testar_zumbis.js linha 59) FALHA às vezes desde o cabo de guerra:
  o teste exige |c.x - xa| < 0.5, mas agora a vítima balança ±1.5 px de propósito (g.off).
  Correção provável: no teste, descontar saude.chaz.agarrado.off ou aceitar até AG.balancoLuta.
  Não corrigido (ordem de não mexer mais no código aqui).
- Teste "zumbi ouve o tiro e vai ver" (linha 128) falha ~1 em 3 rodadas. Não investigado a fundo.
  O teste cria zumbi em col 63 'vagando', atira (c.olha=-1) e dá step(3); o ouvir está em passoZumbis
  (~linha 80: só muda quem está 'vagando' e a menos de ZB.ouveTiro do x do tiro).
  Hipóteses a checar: a escopeta tem espalhamento aleatório e às vezes acerta/mata ou muda o estado
  antes; ou o zumbi novo já sai do 'vagando' por outra regra no mesmo passo; ou ult.x do tiro cai longe.
  Rodar o teste em laço imprimindo z.estado e ult.x quando falhar.
- Provisório: sons sintetizados; ferida cura sozinha com o tempo.
- O LM disse que os zumbis "atacam de um jeito estranho" (19:44 UTC); a troca de braços/distância
  melhorou o agarrão, mas o golpe/arranhão em si não foi refeito.

## Pesquisa de pacotes de zumbi pixel art 2D (nada comprado, nada de PixelLab gasto)
Nenhum tem animação de agarrar. Imagem lado a lado com o Chaz: zumbis/comparar_pacotes.png (escala aproximada).
| Pacote | Link | Preço | Tem | Licença |
|---|---|---|---|---|
| Pixelcave Survival Character Pack | https://pixelcave.itch.io/survival-character-pack | US$ 2 (1,50 em promoção) | zumbi bônus 24x32: parado 4, andar 8, ataque 4, dano 6, morte 6; humano punk verde, metade do tamanho do Chaz | CC BY 4.0, comercial e modificar ok, não revender; sem cláusula de IA |
| GandalfHardcore Pixel Art Zombie | https://gandalfhardcore.itch.io/pixel-art-zombie-enemy | US$ 7,99 (4,79) | 64x64, 11 animações (79 quadros): andar, ataque, comendo presa, dano, morte, rastejando etc.; humano realista | comercial ok; proíbe revender, "AI training or NFT" (só treino, como MtPixls) |
| Papoy Core BearZ | https://papoycore.itch.io/zombie-bear | US$ 2 (1) | 64x64, 5 variações: parado, andar, correr, ataque, morte; urso preto quadrúpede realista | comercial ok, não redistribuir; sem menção a IA |
Também olhados e descartados: elthen, pixelthewise, pixel-poem, segel2d, evgeniy-luch, gamedevcat2, anomalyentertainment. Pop Shop proíbe IA.
Leitura: os pacotes são humanos/realistas e destoam dos bichinhos chibi. O zumbi atual JÁ é um NPC zumbificado
(cabeça caramelo/urso em corpo do Chaz), que é a outra saída. Recomendação que ia ser feita: manter os NPCs zumbificados
(agora com braço próprio) e não comprar; se quiser pacote mesmo, Pixelcave é o mais barato com licença limpa.
Pergunta ainda não feita ao LM.

## Testes
python3 construir.py; NODE_PATH=/opt/node-tools/node_modules node testes/testar.js e testes/testar_zumbis.js.
