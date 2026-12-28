// APARTAMENTO: os comodos a direita da sala (cozinha, corredor com banheiro, quarto) e o zoom da camera dentro do AP.
// A sala continua em sistemas/cenarios.js (desenharApartamento), com as mesmas posicoes de sempre: o roteiro das cenas usa x de 0 a 240.
//   sala 0 a 206 | cozinha 206 a 314 | parede | corredor 319 a 363 (porta do banheiro) | parede | quarto 368 a 500
// Os personagens tem 63 px de altura: porta de 74, pe-direito de 106. (Antes a porta tinha 60, eles nao cabiam nela.)
const AP = { cozinha: 206, parede1: 314, corredor: 319, parede2: 363, quarto: 368, porta: 74, larguraPorta: 30 };

// quanto da tela o AP ocupa: a escala e a maior que ainda mostra o comodo inteiro na altura (tela deitada) ou uns 176 px de largura (em pe)
function escalaDaCena(padrao) {
  if (cena.ativa && cena.def && ['sitio9', 'sitio6', 'escada6', 'garagem6', 'carro7'].includes(cena.def.cenario)) return Math.max(1, Math.round(Math.min(telaW / 240, telaH / 255)));   // a casa inteira com o LM em cima do telhado
  if (!cena.ativa || !cena.def || !['apartamento', 'fogueira', 'corredor6', 'duto', 'casa9'].includes(cena.def.cenario)) return padrao;
  return Math.max(padrao, Math.floor(Math.min(telaW / 176, telaH / 176)));
}

function apParedeFundo(ox, chaoY, Hc) {   // cozinha, corredor e quarto por cima do papel de parede da sala
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor), fim = (cena.def.apartamento || {}).largura || 500;
  // cozinha: parede clara, azulejo ate meia altura
  r(AP.cozinha, Hc, AP.parede1 - AP.cozinha, Hc, '#cdd2c2'); r(AP.cozinha, 62, AP.parede1 - AP.cozinha, 62, '#dfe6e2');
  for (let x = AP.cozinha; x < AP.parede1; x += 8) r(x, 62, 1, 62, '#c2ccc8');
  for (let y = 62; y > 0; y -= 8) r(AP.cozinha, y, AP.parede1 - AP.cozinha, 1, '#c2ccc8');
  r(AP.cozinha, 64, AP.parede1 - AP.cozinha, 2, '#8aa0a0'); r(AP.cozinha, Hc, 2, Hc, '#8a7a5e');
  // corredor
  r(AP.corredor, Hc, AP.parede2 - AP.corredor, Hc, '#c9b694'); r(AP.corredor, 4, AP.parede2 - AP.corredor, 4, '#6a5034');
  // quarto: azul acinzentado
  r(AP.quarto, Hc, fim - AP.quarto, Hc, '#8f9ab4'); for (let x = AP.quarto + 6; x < fim; x += 12) r(x, Hc, 1, Hc - 4, '#8792ac'); r(AP.quarto, 4, fim - AP.quarto, 4, '#5a5468');
}
function apGeladeira(ox, chaoY, x) {   // solta da cozinha pra poder ser arrastada ate a porta (Cena 6)
  const r = (x0, y, w, h, cor) => px(ctx, ox + x0, chaoY - y, w, h, cor);
  // geladeira, com imas e um bilhete
  r(x, 78, 20, 78, '#c2c4c0'); r(x + 1, 78, 18, 76, '#e8e8e2'); r(x + 1, 78, 18, 1, '#ffffff'); r(x + 1, 52, 18, 1, '#a8a8a0'); r(x + 3, 70, 1, 12, '#8a8a84'); r(x + 3, 47, 1, 16, '#8a8a84'); r(x + 1, 2, 18, 2, '#4a4a48');
  r(x + 9, 70, 6, 7, '#fff3a8'); r(x + 10, 68, 4, 1, '#b0a060'); r(x + 10, 66, 3, 1, '#b0a060'); r(x + 11, 71, 2, 1, '#e5484d'); r(x + 7, 60, 2, 2, '#3a7ad0'); r(x + 14, 58, 2, 2, '#4aa05a');
}
function apCozinha(ox, chaoY, Hc, lt) {
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor);
  // armario de cima (o do cafe e o da pia)
  for (const [x, w] of [[209, 26], [284, 29]]) { r(x, 96, w, 20, '#7a5a3a'); r(x, 96, w, 1, '#a07a52'); for (let k = 0; k < 2; k++) { const lw = Math.floor(w / 2) - 2; r(x + 1 + k * (lw + 2), 94, lw, 16, '#8f6c48'); r(x + (k ? lw + 4 : lw - 1), 84, 1, 3, '#e0c27a'); } }
  // balcao do cafe
  r(210, 26, 25, 26, '#8a6a4a'); r(209, 28, 27, 3, '#cfc6b4'); r(212, 22, 9, 16, '#7a5a3a'); r(224, 22, 9, 16, '#7a5a3a'); r(219, 14, 1, 2, '#e0c27a'); r(225, 14, 1, 2, '#e0c27a'); r(210, 3, 25, 3, '#3a2a1e');
  if (cena.gelX === undefined) apGeladeira(ox, chaoY, 237);
  // fogao: forno com visor, panela no fogo, coifa
  r(259, 28, 23, 28, '#b8bcc0'); r(259, 29, 23, 2, '#3a3e44'); r(261, 19, 19, 13, '#2a2d33'); r(262, 18, 17, 6, '#464b54'); r(260, 21, 21, 1, '#e8ecf0'); for (let k = 0; k < 4; k++) r(262 + k * 5, 25, 2, 2, '#2a2d33'); r(259, 2, 23, 2, '#4a4a48');
  r(263, 37, 10, 7, '#8a3030'); r(263, 37, 10, 1, '#c05a50'); r(261, 35, 2, 1, '#2a2d33'); r(273, 35, 2, 1, '#2a2d33'); r(264, 38, 8, 1, '#6a2020'); r(267, 40, 2, 2, '#2a2d33');
  r(262, 78, 17, 5, '#9aa0a6'); r(259, 73, 23, 3, '#b8bec4'); r(266, Hc, 9, Hc - 78, '#aab0b6');
  // pia, torneira, escorredor com prato
  r(284, 26, 29, 26, '#8a6a4a'); r(283, 28, 31, 3, '#cfc6b4'); r(286, 22, 12, 16, '#7a5a3a'); r(300, 22, 12, 16, '#7a5a3a'); r(296, 14, 1, 2, '#e0c27a'); r(301, 14, 1, 2, '#e0c27a'); r(284, 3, 29, 3, '#3a2a1e');
  r(286, 28, 13, 1, '#8a9298'); r(292, 38, 1, 10, '#aeb6bc'); r(289, 38, 4, 1, '#aeb6bc'); r(289, 37, 1, 2, '#aeb6bc');
  r(301, 30, 11, 1, '#8a9298'); for (let k = 0; k < 3; k++) { r(302 + k * 3, 36, 2, 6, ['#ffffff', '#cfe0f0', '#ffffff'][k]); }
  r(311, 40, 2, 11, '#5aa070');   // detergente
  // pano de prato e relogio de parede
  r(276, 18, 4, 9, '#c86a5a'); r(276, 14, 4, 1, '#f0e0d0');
  r(243, 98, 9, 9, '#4a3a2e'); r(244, 97, 7, 7, '#f0ead8'); r(247, 96, 1, 3, '#2a2018'); r(248, 94, 2, 1, '#2a2018');
  // lustre da cozinha: acende junto com o da sala
  r(270, Hc, 1, 5, '#3a3530'); r(264, Hc - 5, 13, 3, lt > 0.5 ? '#fff6dc' : '#8a7a58');
  if (lt > 0) { luzPonto(ox + 270, chaoY - Hc + 10, 74, misturar(LUZ.ambiente, '#f4f2e4', lt * 0.9), 4, 1.1); brilhoPonto(ox + 270, chaoY - Hc + 7, 9, '#fff6dc', 0.3 * lt, 3); }
}
function apCorredor(ox, chaoY, Hc, lt) {
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor);
  // banheiro com a porta aberta: azulejo, espelho, pia, vaso
  r(325, 77, 32, 77, '#5a3c24'); r(328, 74, 26, 74, '#a9cfd2');
  for (let x = 328; x < 354; x += 6) r(x, 74, 1, 74, '#93bcc0'); for (let y = 74; y > 6; y -= 6) r(328, y, 26, 1, '#93bcc0');
  r(328, 6, 26, 6, '#6f8f96'); r(328, 6, 26, 1, '#86a8ae');
  r(331, 62, 10, 15, '#e8ecee'); r(332, 61, 8, 13, '#cfe6f2'); r(333, 60, 2, 9, '#eef8ff');
  r(330, 32, 12, 4, '#ffffff'); r(330, 28, 12, 1, '#c8d0d4'); r(335, 28, 3, 22, '#dfe5e8'); r(335, 36, 1, 4, '#aeb6bc'); r(339, 35, 1, 3, '#e5484d'); r(340, 35, 1, 3, '#3a7ad0');
  r(345, 32, 8, 12, '#f4f6f6'); r(344, 20, 9, 4, '#ffffff'); r(345, 16, 7, 10, '#e2e8ea'); r(344, 21, 9, 1, '#c8d0d4');
  r(345, 56, 7, 2, '#8a9298'); r(346, 54, 5, 12, '#d0705e'); r(346, 45, 5, 1, '#f0d8d0');
  r(351, 74, 4, 74, '#7a5232'); r(351, 74, 1, 74, '#94683f'); r(352, 36, 1, 2, '#e0c27a');   // folha da porta, aberta pra dentro
  luzPintar(ox + 328, chaoY - 74, 24, 74, '#eef6f4'); luzPonto(ox + 340, chaoY - 2, 34, '#e4eeee', 3, 0.35); brilhoFeixe(ox + 328, chaoY - 74, 24, 74, 8, '#e8f6ff', 0.06, 2);
  // cabideiro e tapetinho
  r(320, 72, 4, 1, '#5a3c24'); r(320, 71, 4, 18, '#4a5a7a'); r(321, 54, 3, 3, '#3e4c68');
  r(326, 2, 30, 2, '#6a7a5a'); r(328, 2, 26, 1, '#86986e');
  r(358, 48, 4, 6, '#e8e2d0'); r(359, 47, 2, 4, '#c8c0aa');
}
function apQuarto(ox, chaoY, Hc, noite) {
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor), t = cena.t;
  // janela em cima da mesa
  r(439, 96, 34, 32, '#5a4636'); const ceu = noite ? ['#0c1026', '#141a38', '#1e2650', '#2a3260'] : ['#2a2c52', '#5a3468', '#b0506a', '#f08a58'];
  for (let i = 0; i < 4; i++) r(441, 94 - i * 7, 30, 7, ceu[i]);
  r(446, 91, 1, 1, '#fff3c8'); r(464, 88, 1, 1, '#c8c8f0'); if (noite) { r(457, 92, 5, 5, '#f4eccc'); r(456, 91, 2, 3, ceu[0]); }
  r(441, 72, 7, 6, '#1a1626'); r(449, 75, 6, 9, '#1a1626'); r(456, 70, 8, 4, '#1a1626'); r(465, 74, 6, 8, '#1a1626'); r(451, 73, 1, 1, '#ffd88a'); r(467, 71, 1, 1, '#ffd88a');
  r(455, 94, 2, 28, '#5a4636'); r(436, 98, 40, 2, '#4a3a2a'); r(436, 96, 4, 36, '#4a5a8a'); r(472, 96, 4, 36, '#4a5a8a');
  // beliche: colchao de baixo azul, o de cima cinza
  r(373, 78, 3, 78, '#6a4a2e'); r(429, 78, 3, 78, '#6a4a2e'); r(373, 78, 1, 78, '#8a6440'); r(429, 78, 1, 78, '#8a6440');
  for (const [y, c, cl, s] of [[60, '#4a4650', '#66626e', '#38343e'], [22, '#2f4aa0', '#4a68c8', '#243a80']]) {
    r(376, y - 7, 53, 4, '#7a5636'); r(376, y, 53, 7, '#e6e0d2'); r(389, y + 2, 40, 9, c); r(389, y + 2, 40, 1, cl); r(389, y - 5, 40, 2, s); r(396, y + 1, 1, 6, s); r(410, y + 1, 1, 6, s);
    r(377, y + 5, 11, 6, '#f6f2e8'); r(377, y + 5, 11, 1, '#ffffff'); r(377, y, 11, 1, '#cfc8b8');
  }
  r(376, 70, 53, 2, '#6a4a2e'); for (let y = 52; y > 26; y -= 8) r(420, y, 9, 2, '#8a6440'); r(420, 54, 2, 32, '#6a4a2e');
  r(380, 9, 14, 8, '#8a6a42'); r(380, 9, 14, 1, '#a88858'); r(400, 5, 8, 4, '#d8d8d8'); r(400, 5, 3, 2, '#c03a3a'); r(410, 5, 8, 4, '#d8d8d8'); r(410, 5, 3, 2, '#c03a3a');   // caixa e tenis embaixo da cama
  // posteres (genericos): um por do sol e uma pata
  r(380, 100, 15, 19, '#2a1e3a'); r(381, 99, 13, 17, '#6a3a6e'); r(381, 91, 13, 9, '#e0684f'); r(385, 94, 5, 5, '#ffd27a'); r(381, 86, 13, 4, '#2a1e3a');
  r(400, 98, 13, 16, '#e8e2d0'); r(404, 90, 5, 4, '#c0392b'); r(403, 94, 2, 2, '#c0392b'); r(406, 95, 2, 2, '#c0392b'); r(409, 94, 2, 2, '#c0392b');
  // mesa com computador, cadeira e luminaria
  r(436, 28, 40, 3, '#8a6440'); r(436, 28, 40, 1, '#a87e54'); r(438, 25, 3, 25, '#6a4a2e'); r(462, 25, 12, 25, '#7a5636'); for (let k = 0; k < 3; k++) { r(463, 23 - k * 8, 10, 6, '#8a6440'); r(467, 20 - k * 8, 2, 1, '#e0c27a'); }
  r(446, 45, 20, 14, '#1a1c22'); r(447, 44, 18, 11, '#16263e'); r(455, 31, 3, 2, '#1a1c22'); r(451, 29, 11, 1, '#2a2d33'); r(449, 42, 6, 1, '#4a8ad0'); r(449, 40, 9, 1, '#3a6aa8'); r(449, 38, 5, 1, '#3a6aa8'); r(459, 38, 4, 3, '#c86a5a');
  r(449, 20, 11, 2, '#2f3340'); r(459, 34, 2, 14, '#2f3340'); r(454, 18, 2, 12, '#4a4e5a'); r(449, 5, 12, 2, '#2f3340'); r(449, 3, 2, 3, '#1a1c22'); r(459, 3, 2, 3, '#1a1c22');
  brilhoPonto(ox + 456, chaoY - 38, 15, '#6aa8ff', 0.22 + 0.03 * Math.sin(t * 7), 3); luzPonto(ox + 456, chaoY - 36, 40, misturar(LUZ.ambiente, '#8fb8ff', 0.6), 4, 0.9);
  // guarda-roupa com uma porta entreaberta
  r(478, 84, 22, 84, '#5e4430'); r(479, 83, 10, 78, '#7a5a3e'); r(490, 83, 10, 78, '#7a5a3e'); r(487, 46, 1, 5, '#e0c27a'); r(491, 46, 1, 5, '#e0c27a'); r(488, 83, 2, 78, '#2a1e16'); r(488, 40, 2, 9, '#a83a3a'); r(478, 85, 22, 1, '#8a6a48'); r(481, 91, 14, 6, '#a08058'); r(481, 91, 14, 1, '#c0a078');
  // abajur na cabeceira: aceso, a menos que alguem apague (sistemas/vida.js)
  r(369, 34, 4, 2, '#8a6440'); r(370, 39, 2, 5, '#c0a078'); r(368, 45, 6, 6, '#ffd9a0');
  if (!(cena.vida && cena.vida.abajurApagado)) { luzPonto(ox + 372, chaoY - 40, 62, misturar(LUZ.ambiente, '#ffd6a0', 0.75), 4, 1); brilhoPonto(ox + 371, chaoY - 42, 9, '#ffd9a0', 0.35, 3); }
}
// paredes cortadas entre os comodos: a verga em cima da passagem (eles andam por baixo)
function apParedes(ox, chaoY, Hc) {
  for (const x of [AP.parede1, AP.parede2]) {
    px(ctx, ox + x, chaoY - Hc, 5, Hc - 78, '#4a3a2e'); px(ctx, ox + x - 1, chaoY - 79, 7, 3, '#7a5636'); px(ctx, ox + x - 1, chaoY - 79, 7, 1, '#9a7450');
    px(ctx, ox + x, chaoY - 76, 5, 76, '#a8906a'); px(ctx, ox + x, chaoY - 76, 1, 76, '#8a7452'); px(ctx, ox + x + 4, chaoY - 76, 1, 76, '#c0a882');   // o batente la do fundo
  }
}
function apPiso(ox, chaoY, piso) {   // o corte do chao muda de comodo pra comodo
  const f = (x, y, w, h, cor) => px(ctx, ox + x, chaoY + y, w, h, cor), fim = (cena.def.apartamento || {}).largura || 500;
  f(AP.cozinha, 0, AP.parede1 - AP.cozinha, piso, '#8f9a98'); f(AP.cozinha, 0, AP.parede1 - AP.cozinha, 1, '#c8d2d0'); for (let x = AP.cozinha; x < AP.parede1; x += 12) f(x, 1, 1, piso - 1, '#74807e');
  f(AP.quarto, 0, fim - AP.quarto, piso, '#54506a'); f(AP.quarto, 0, fim - AP.quarto, 2, '#6e6a88');
}
