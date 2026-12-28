# Plano: zumbis, agarrão, ferimento por parte e gore

Escrito em 2026-12-20. Só plano; constrói depois do ok do LM. Tudo na fase de teste, em arquivos novos (sistemas/zumbi.js, sistemas/ferimento.js, sistemas/gore.js, dados/zumbis.json). Nada na Cena 1.

## O que o Guts & Blackpowder faz (wiki gbp.fandom.com, lida em 2026-12-20)
- Shambler arranha (10 de dano, +3% infecção) ou agarra quem anda na direção dele ou fica parado.
- Agarrão de frente: ~5 s de luta; se nenhum outro zumbi agarra junto, o jogador empurra a cara do zumbi sozinho e sai sem dano. Não tem apertar botão.
- Mordida acontece se outro zumbi agarra junto ou se o mesmo zumbi agarra pela 3ª vez seguida: dano + infecção, status "Mordido", não sai sozinho (só aliado salva).
- 4+ zumbis agarrando = derrubado e devorado. Perna quebrada = morre no 1º agarrão.
- Golpe corpo a corpo dá 1 s em que o zumbi não agarra. "Bash" atordoa um zumbi por uns segundos. Faca de bolso tem "quick-struggle" (facada e empurrão, recarga 30 s).
- Gore é só visual: braço arranca, cabeça sai com tiro/golpe na cabeça; zumbi sem braço ainda agarra.
- Infecção é medidor escondido; cheia = vira zumbi.
Fontes: https://gbp.fandom.com/wiki/Shambler , https://gbp.fandom.com/wiki/Zombies , https://gbp.fandom.com/wiki/Pocket_Knife , https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/GutsNBlackpowder

## Nosso jogo
1. Zumbi básico: lento, vê ~6 blocos só pra frente (ouve tiro mais longe), arranha ou agarra.
2. Agarrão: barra de luta; apertar Empurrar rápido (botão grande na tela no celular; E/espaço no teclado). Encheu = empurra e o zumbi cai. Não encheu em ~4 s = mordida. Do GnB: 2º zumbi agarrando = mordida na hora; 3º agarrão seguido do mesmo = mordida; 3+ agarrando = derrubado (morte). Empurrar solto (fora do agarrão) atordoa ~1 s.
3. Ferimento por parte: arranhão (leve) e mordida (grave). Lugar pelo jeito do ataque: em pé = braço ou tronco; agarrão perdido = pescoço/ombro; zumbi no chão = perna. Braço: escopeta treme mais, pegar item mais lento. Perna: manca, sem correr, pulo baixo, barra de luta enche mais devagar. Tronco: mais vida e sangra. Pescoço/cabeça: sangra muito. Sangramento para sozinho por enquanto (curativo = etapa 3 do plano de sobrevivência). Mordida marca "infectado" no estado pra IA, sem efeito ainda (etapa 4).
4. Reação fixa: troca de cara por ~3 s + adrenalina 5 s (+25% velocidade, ignora o manco) e depois ~6 s mais lento (até existir o cansaço). Proposta: Chaz assustado, Frankie assustada, Rilley bravo, LM bravo.
5. Gore pesado: ferida pintada no ponto atingido, sangue que escorre do corpo, respingo que fica no chão; zumbis nascem com partes faltando sorteadas; tiro arranca o pedaço onde pega (cabeça estoura no tiro na cabeça); morte em pedaços que quicam e ficam + poça. Diferente do GnB: zumbi sem os dois braços não agarra, só morde de perto.
6. Sprite: por código a partir de um NPC pronto, apodrecido, com partes separáveis. PixelLab só com sim.
