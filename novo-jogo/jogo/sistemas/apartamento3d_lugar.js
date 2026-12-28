// O AP EM 3D, pro palco (sistemas/palco.js): a mesma sala, cozinha, corredor, banheiro e quarto da cena 2D (cenarios.js, apartamento.js). A parede do
// fundo, os moveis e a porta saem dos MESMOS desenhos, na mesma medida: 1 px do desenho = 1,75/64 (o ponto do personagem), entao x do palco = x da cena * U.
// E uma casa de boneca: cada parede so tem o lado de dentro, e some quando a camera passa por tras dela. So desenha pela placa de video.
// z cresce pra parede do fundo (a da porta e da janela). O corredor do predio fica atras dela, so ate antes da janela.
const KA = { U: 1.75 / 64, L: 500, H: 106, z0: -2.7, z1: 1.9, esp: 0.15, corr: { x0: -5.4, x1: 3.5, z0: 2.05, z1: 3.95 }, vao: [-0.95, 0.35], vaoAlto: 78, porta: [15, 45, 74], banho: [328, 354, 74, 1.25], sofa: 156, mochila: [236, 0.98] };
KA.lx = KA.L * KA.U; KA.alto = KA.H * KA.U; KA.p = v => v * KA.U; KA.portaX = KA.p(30);
// moveis: [x0, x1 em px, z de frente, z de tras, altura px]. Servem pro desenho e pra onde nao da pra passar
const MOVEIS_AP = { tv: [80, 112, 1.38, 1.9, 13], sofa: [115, 197, 0.98, 1.9, 33], cafe: [209, 236, 1.3, 1.9, 28], geladeira: [237, 257, 1.22, 1.9, 78], fogao: [259, 282, 1.3, 1.9, 29], pia: [283, 314, 1.3, 1.9, 28], beliche: [373, 432, 0.92, 1.9, 78], mesa: [436, 476, 1.24, 1.9, 28], roupa: [478, 500, 1.26, 1.9, 84], mesinha: [242, 282, -2.7, -2.06, 27] };

function* montarAp3d(P) {
  const { cl, mix, N1, N2, N3 } = P, U = KA.U, T = {}, S = { lamp: 1, corr: 0, clarao: 0, claraoX: 0, claraoZ: 0, porta: { cai: 0, trem: 0, racha: 0 }, mochila: true, quem: null }, faixas = [], h2 = (i, k) => hash(i, k, 57), cor3 = c => rgbDe(c).slice(0, 3).map(v => v / 255), X = KA.p;
  function* folga() { while (faixas.length) { const t = faixas.shift(); for (let y = 0; y < t.h; y += 16) { t.faixa(y, Math.min(t.h, y + 16)); yield; } } yield; }
  // ---------- a arte 2D limpa: sem gente, sem luz, sem TV ligada. Pintada na mesma escala, num canvas de 520 x 126 (a casa comeca em 10, o chao em 116) ----------
  const LW = 520, LH = 126, OX = 10, CH = 116, folha2d = pinta => { const c = P.tela(LW, LH), antes = ctx, vl = vistaL, g = [cena.atores, cena.tv, cena.tvRect, cena.vida, cena.gelX]; ctx = c.getContext('2d'); vistaL = LW; cena.atores = {}; cena.tv = null; cena.gelX = undefined; try { comLuzMuda(() => pinta(ctx)); } finally { ctx = antes; vistaL = vl; [cena.atores, cena.tv, cena.tvRect, cena.vida, cena.gelX] = g; } return c; };
  const moveis2d = folha2d(() => { apCozinha(OX, CH, KA.H, 1); apCorredor(OX, CH, KA.H, 1); apQuarto(OX, CH, KA.H, true); desenharTV(OX, CH, { x: 96 }); });
  const sofa2d = folha2d(() => desenharSofa(OX + KA.sofa, CH, OX)), parede2d = folha2d(() => pintarSala(OX, CH, KA.L, KA.H, true, true, 52, true)), planta2d = folha2d(() => pintarPlanta(OX + 7, CH)), porta2d = folha2d(() => pintarFolhaDaPorta(OX, CH - 74, 30, 74));
  const recorte = (g, de, x, y, w, h, dx, dy) => g.drawImage(de, OX + x, CH - y, w, h, dx, dy, w, h);   // y: de baixo pra cima, como o r() dos cenarios
  yield;
  // ---------- a luz: a lampada da sala, o lustre da cozinha, o abajur e a tela no quarto. O resto e penumbra azulada ----------
  const LAMP = [[X(112), 2.5, -0.4, 0.56, 0.5, 0.34, 0.12], [X(270), 2.6, -0.4, 0.42, 0.42, 0.36, 0.16], [X(341), 1.9, 2.5, 0.3, 0.36, 0.36, 0.5], [X(371), 1.1, 1.4, 0.4, 0.3, 0.17, 0.45], [X(456), 1.1, 1.2, 0.14, 0.24, 0.42, 0.8]], F3 = [0, 0, 0], teto = v => (v < 1 ? v : 1 + (v - 1) * 0.4);
  const luzFixa = (x, y, z, o) => { let r = 0.5, g = 0.45, b = 0.53; for (const l of LAMP) { const k = 1 / (1 + ((x - l[0]) ** 2 + (y - l[1]) ** 2 * 0.5 + (z - l[2]) ** 2) * l[6]); r += l[3] * k; g += l[4] * k; b += l[5] * k; } o[0] = teto(r); o[1] = teto(g); o[2] = teto(b); return o; };
  const doCorredor = (x, z) => { const dx = x - KA.portaX, dz = Math.max(0, KA.z1 - z); return S.corr / (1 + (dx * dx * 1.6 + dz * dz) * 0.42); }, doTiro = (x, z) => (S.clarao > 0 ? S.clarao / (1 + ((x - S.claraoX) ** 2 + (z - S.claraoZ) ** 2) * 0.3) : 0);
  S.luz = (x, y, z) => { if (z > KA.z1 + 0.1 && x < KA.corr.x1) { const k = 0.35 + 0.75 * S.corrF; F3[0] = 1.05 * k; F3[1] = 0.94 * k; F3[2] = 0.72 * k; return F3; } luzFixa(x, y, z, F3); const c = doCorredor(x, z) * 0.5, t = doTiro(x, z) * 0.8; F3[0] = F3[0] * S.lamp + c + t; F3[1] = F3[1] * S.lamp + c * 0.82 + t * 0.8; F3[2] = F3[2] * S.lamp + c * 0.5 + t * 0.45; return F3; }; S.corrF = 1;
  const O3 = [0, 0, 0], canto = (y, h) => 0.8 + 0.2 * cl(y / 0.5) - 0.1 * cl((y - h + 0.5) / 0.5);   // mais escuro no rodape e la em cima
  const naParede = (x0, dx, z0, dz, h) => (u, v) => { const y = (1 - v) * h, a = canto(y, h), l = luzFixa(x0 + dx * u, y, z0 + dz * u, O3); l[0] *= a; l[1] *= a; l[2] *= a; return l; };
  const lisa = k => () => { O3[0] = O3[1] = O3[2] = k; return O3; };
  // ---------- paredes. As de dentro: cor e lambri de cada comodo ----------
  const papel = { sala: (r, x, w, H) => { r(x, H, w, H, '#d8c7a6'); for (let i = 0; i < w; i += 8) r(x + i, H, Math.min(3, w - i), H - 24, '#cfbd9a'); for (let i = 0; i < w; i += 4) if (h2(i, 11) < 0.3) r(x + i, H - 4 - Math.floor(h2(i, 12) * 40), 1, 2, '#c4b090'); r(x, 24, w, 24, '#a88a64'); r(x, 25, w, 2, '#7a6040'); r(x, 4, w, 4, '#6a5034'); },
    cozinha: (r, x, w, H) => { r(x, H, w, H, '#cdd2c2'); r(x, 62, w, 62, '#dfe6e2'); for (let i = 0; i < w; i += 8) r(x + i, 62, 1, 62, '#c2ccc8'); for (let y = 62; y > 0; y -= 8) r(x, y, w, 1, '#c2ccc8'); r(x, 64, w, 2, '#8aa0a0'); },
    corredor: (r, x, w, H) => { r(x, H, w, H, '#c9b694'); r(x, 4, w, 4, '#6a5034'); }, quarto: (r, x, w, H) => { r(x, H, w, H, '#8f9ab4'); for (let i = 6; i < w; i += 12) r(x + i, H, 1, H - 4, '#8792ac'); r(x, 4, w, 4, '#5a5468'); } };
  T.fundo = P.textura(KA.L, KA.H, (r, g, w, h) => {   // a parede de sempre, com a janela, o quadro, a prateleira, o relogio, os posteres. Buracos: a porta da sala e o banheiro
    recorte(g, parede2d, 0, h, w, h, 0, 0); for (const [x, y, a, b] of [[243, 98, 9, 9], [380, 100, 33, 19], [436, 98, 40, 38], [320, 72, 4, 18], [325, 77, 32, 77], [358, 48, 4, 6], [366, 46, 8, 13]]) recorte(g, moveis2d, x, y, a, b, x, h - y);
    for (const x of [AP.parede1, AP.parede2]) r(x, h, 5, h, '#4a3a2e'); r(12, 77, 36, 77, '#5a3c24'); g.clearRect(KA.porta[0], h - KA.porta[2], KA.porta[1] - KA.porta[0], KA.porta[2]); g.clearRect(KA.banho[0], h - KA.banho[2], KA.banho[1] - KA.banho[0], KA.banho[2]);
  }, naParede(0, KA.lx, KA.z1, 0, KA.alto), faixas); yield* folga();
  T.frente = P.textura(KA.L, KA.H, (r, g, w, h) => {   // a parede de tras da camera (a quarta parede do 2D): os comodos ao contrario
    papel.quarto(r, 0, 132, h); r(132, h, 5, h, '#4a3a2e'); papel.corredor(r, 137, 44, h); r(181, h, 5, h, '#4a3a2e'); papel.cozinha(r, 186, 108, h); papel.sala(r, 294, 206, h);
    r(338, 76, 58, 32, '#4a3a2a'); r(340, 74, 54, 28, '#6a86a0'); r(340, 58, 54, 12, '#4a6a4a'); r(340, 61, 54, 3, '#6a8a54'); r(352, 70, 8, 8, '#ffe0a0'); r(372, 62, 12, 8, '#8a4a3a'); r(371, 64, 14, 2, '#6a3a2a');   // um quadro de roca
    r(418, 80, 20, 24, '#e8e2d0'); r(418, 80, 20, 6, '#b8402c'); for (let i = 0; i < 12; i++) r(420 + (i % 4) * 4, 71 - (i / 4 | 0) * 5, 2, 2, i === 9 ? '#b8402c' : '#8a8478');   // calendario
    r(212, 92, 20, 26, '#d8d2c2'); r(214, 90, 16, 22, '#e8a040'); r(217, 84, 10, 3, '#fff4d8'); r(217, 79, 7, 2, '#fff4d8'); r(20, 86, 24, 30, '#2a2440'); r(22, 84, 20, 26, '#c84a4a'); r(27, 78, 10, 12, '#ffd27a'); r(64, 80, 3, 1, '#d8d8e8');
  }, naParede(KA.lx, -KA.lx, KA.z0, 0, KA.alto), faixas); yield* folga();
  const D = Math.round((KA.z1 - KA.z0) / U), V0 = Math.round((KA.vao[0] - KA.z0) / U), V1 = Math.round((KA.vao[1] - KA.z0) / U), LD = KA.z1 - KA.z0;
  const furo = (r, g, h, a, b) => { r(a - 5, KA.vaoAlto + 3, b - a + 10, KA.vaoAlto + 3, '#7a5636'); r(a - 5, KA.vaoAlto + 3, b - a + 10, 1, '#9a7450'); r(a - 4, KA.vaoAlto, 1, KA.vaoAlto, '#9a7450'); g.clearRect(a, h - KA.vaoAlto, b - a, KA.vaoAlto); };
  T.esq = P.textura(D, KA.H, (r, g, w, h) => { papel.sala(r, 0, w, h); r(70, 74, 30, 24, '#4a3a2a'); r(72, 72, 26, 20, '#2a3a4a'); r(76, 68, 6, 8, '#8aa8c8'); r(84, 66, 8, 10, '#c8a080'); }, naParede(0, 0, KA.z0, LD, KA.alto), faixas);   // x 0, olhando pra -x: a esquerda e o lado da frente
  T.dir = P.textura(D, KA.H, (r, g, w, h) => { papel.quarto(r, 0, w, h); r(96, 78, 26, 20, '#3a2e4a'); r(98, 76, 22, 16, '#5a7ab0'); r(103, 71, 12, 6, '#e8e2f0'); }, naParede(KA.lx, 0, KA.z1, -LD, KA.alto), faixas);
  for (const [n, a, b, x] of [['p1', 'cozinha', 'corredor', AP.parede1], ['p2', 'corredor', 'quarto', AP.parede2]]) {
    T[n + 'e'] = P.textura(D, KA.H, (r, g, w, h) => { papel[a](r, 0, w, h); furo(r, g, h, D - V1, D - V0); }, naParede(X(x), 0, KA.z1, -LD, KA.alto), faixas);   // o lado de quem vem da esquerda
    T[n + 'd'] = P.textura(D, KA.H, (r, g, w, h) => { papel[b](r, 0, w, h); furo(r, g, h, V0, V1); }, naParede(X(x + 5), 0, KA.z0, LD, KA.alto), faixas); }
  yield* folga();
  T.teto = P.textura(250, 84, (r, g, w, h) => { r(0, h, w, h, '#8e8478'); for (let i = 0; i < 90; i++) r(h2(i, 21) * w, h2(i, 22) * h, 2, 1, i % 2 ? '#968c80' : '#867c70'); }, (u, v) => { const l = luzFixa(KA.lx * u, 2.8, mix(KA.z0, KA.z1, v), O3); l[0] *= 0.8; l[1] *= 0.78; l[2] *= 0.8; return l; }, faixas);
  // ---------- o corredor do predio (cena4.js): parede esverdeada, lambri, a porta do vizinho ----------
  { const C = KA.corr, w0 = Math.round((C.x1 - C.x0) / U), pp = r => (x, w, H) => { r(x, H, w, H, '#b9bfa6'); for (let i = 0; i < w; i += 10) r(x + i, H, 2, H - 30, '#aeb59a'); r(x, 30, w, 30, '#8a7a64'); r(x, 31, w, 2, '#a89878'); for (let i = 0; i < w; i += 15) r(x + i, 28, 1, 24, '#7a6a56'); r(x, 4, w, 4, '#5e4e3e'); };
    const luzC = (u, v) => { const x = C.x0 + (C.x1 - C.x0) * u, k = 0.62 + 0.42 / (1 + ((x - 0.4) ** 2) * 0.12 + (v * 2.4) ** 2 * 0.06), a = canto((1 - v) * KA.alto, KA.alto); O3[0] = 1.04 * k * a; O3[1] = 0.95 * k * a; O3[2] = 0.76 * k * a; return O3; };
    T.corr = P.textura(w0, KA.H, (r, g, w, h) => { pp(r)(0, w, h); for (const [x, c, m] of [[150, '#7a5232', '#6e4a2c'], [262, '#4a6a5a', '#3c5a4a']]) { r(x - 3, 77, 36, 77, '#4a3424'); r(x, 74, 30, 74, c); r(x + 4, 67, 22, 26, m); r(x + 4, 33, 22, 27, m); r(x + 25, 38, 2, 3, '#e0c27a'); r(x + 14, 58, 2, 2, '#1a1310'); } r(232, 44, 8, 14, '#b02a2a'); r(232, 44, 8, 2, '#2a2a2a'); r(234, 48, 4, 4, '#2a2a2a'); r(233, 40, 6, 4, '#e8e2d0'); }, luzC, faixas);
    T.corrFim = P.textura(Math.round((C.z1 - C.z0) / U), KA.H, (r, g, w, h) => pp(r)(0, w, h), () => { O3[0] = 0.6; O3[1] = 0.54; O3[2] = 0.44; return O3; }, faixas); }
  // ---------- a porta: inteira, rachando, e o buraco com a guarnicao lascada ----------
  T.folha = [0, 1, 2, 3].map(n => P.textura(30, 74, (r, g, w, h) => { recorte(g, porta2d, 0, 74, 30, 74, 0, 0); const R = (x, y, a, b) => { r(x, y, a, b, '#3a2414'); r(x, y, 1, 1, '#c89a68'); }; if (n > 0) for (const q of [[24, 46, 2, 1], [22, 45, 3, 1], [21, 44, 1, 3], [23, 34, 4, 1], [25, 33, 2, 2]]) R(...q); if (n > 1) for (const q of [[9, 52, 1, 5], [10, 48, 1, 4], [11, 45, 1, 6], [12, 40, 5, 1], [16, 41, 1, 3], [7, 26, 6, 1], [12, 25, 1, 5]]) R(...q); if (n > 2) for (const q of [[5, 60, 8, 1], [12, 62, 1, 6], [13, 57, 9, 1], [18, 22, 1, 8], [19, 15, 6, 1], [26, 40, 4, 9], [3, 15, 9, 1]]) R(...q); }, lisa(1)));
  // ---------- moveis: a frente e o recorte do 2D; em cima e do lado, cor chapada do mesmo movel ----------
  const frente = (x, y, w, h, de = moveis2d) => P.textura(w, h, (r, g) => recorte(g, de, x, y, w, h, 0, 0));
  Object.assign(T, { tvMovel: frente(80, 13, 32, 13), tv: frente(82, 34, 28, 21), enc: frente(122, 33, 68, 18, sofa2d), ass: frente(124, 13, 64, 13, sofa2d), br1: frente(115, 25, 9, 25, sofa2d), br2: frente(188, 25, 9, 25, sofa2d), almo: frente(175, 27, 11, 11, sofa2d),
    cafe: frente(209, 28, 27, 28), arm1: frente(209, 96, 26, 20), gel: frente(237, 78, 20, 78), fogao: frente(259, 29, 23, 29), panela: frente(261, 41, 14, 12), coifa: frente(259, 78, 23, 8), duto: frente(266, 106, 9, 28), pia: frente(283, 28, 31, 28), arm2: frente(284, 96, 29, 20), louca: frente(286, 40, 28, 12), beli: frente(373, 78, 59, 78), mesa: frente(436, 28, 40, 28), tela: frente(446, 45, 20, 16), cade: frente(449, 34, 12, 34), roupa: frente(478, 84, 22, 84), caixaR: frente(481, 91, 14, 7) });
  T.assTopo = P.textura(64, 34, (r, g, w, h) => { r(0, h, w, h, '#3e5068'); for (const x of [0, 33]) { r(x, h, 31, h, '#7488a6'); r(x, h, 31, 2, '#4e6280'); r(x, 2, 31, 2, '#8a9ebc'); r(x + 4, h - 8, 23, 14, '#6e829f'); } }); T.madeira = P.textura(32, 18, (r, g, w, h) => { r(0, h, w, h, '#a67c52'); for (let i = 0; i < 9; i++) r(h2(i, 31) * w, h2(i, 32) * h, 9, 1, i % 2 ? '#b88c60' : '#96704a'); r(0, 1, w, 1, '#c29a6a'); }); T.pedra = P.textura(31, 22, (r, g, w, h) => { r(0, h, w, h, '#cfc6b4'); for (let i = 0; i < 40; i++) r(h2(i, 33) * w, h2(i, 34) * h, 1, 1, i % 2 ? '#dcd4c4' : '#bab09c'); });
  T.cuba = P.textura(31, 22, (r, g, w, h) => { r(0, h, w, h, '#cfc6b4'); r(3, 18, 14, 13, '#7c858b'); r(4, 17, 12, 11, '#9aa4aa'); r(5, 15, 10, 8, '#848e95'); r(9, 11, 2, 2, '#3a4046'); r(19, 17, 10, 12, '#a8b0b4'); }); T.bocas = P.textura(23, 22, (r, g, w, h) => { r(0, h, w, h, '#3a3e44'); for (const [x, y] of [[2, 20], [13, 20], [2, 10], [13, 10]]) { r(x, y, 8, 8, '#1c1e22'); r(x + 2, y - 2, 4, 4, '#5a5e64'); } });
  T.cama = [['#2f4aa0', '#4a68c8', '#243a80'], ['#4a4650', '#66626e', '#38343e']].map(([c, l, s]) => P.textura(53, 36, (r, g, w, h) => { r(0, h, w, h, c); r(0, h, 13, h, '#e6e0d2'); r(2, h - 5, 10, 24, '#f6f2e8'); r(2, h - 27, 10, 2, '#cfc8b8'); r(13, h, 2, h, l); for (const x of [23, 37]) r(x, h, 1, h, s); r(18, 20, 14, 2, s); r(34, 11, 12, 2, l); }));
  T.mesinha = P.textura(40, 24, (r, g, w, h) => { r(0, h, w, h, '#8a6440'); for (let i = 0; i < 12; i++) r(h2(i, 35) * w, h2(i, 36) * h, 10, 1, i % 2 ? '#9a724a' : '#7a5636'); });
  T.banho = P.textura(26, 74, (r, g) => recorte(g, moveis2d, 328, 74, 26, 74, 0, 0)); T.banhoL = P.textura(46, 74, (r, g, w, h) => { r(0, h, w, h, '#a9cfd2'); for (let x = 0; x < w; x += 6) r(x, h, 1, h, '#93bcc0'); for (let y = h; y > 6; y -= 6) r(0, y, w, 1, '#93bcc0'); }); yield* folga();
  // coisas soltas que viram pra camera: planta, mochila, luminaria, filtro de barro, panela e louca
  const solta = (nome, w, h, pinta) => { const c = P.tela(w, h); pinta(c.getContext('2d'), (x, y, a, b, cor) => { const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(x, y, a, b); }); P.folha(nome, c, w); };
  solta('apPlanta', 18, 24, g => recorte(g, planta2d, -2, 24, 18, 24, 0, 0)); solta('apMochila', 16, 14, (g, r) => { const c = folha2d(() => { const m = cena.objetos; cena.objetos = { mochila: { cai: 0 } }; try { desenharMochilaLargada(OX + 20, CH); } finally { cena.objetos = m; } }); g.drawImage(c, OX + 12, CH - 14, 16, 14, 0, 0, 16, 14); });
  solta('apLustre', 13, 15, (g, r) => { r(6, 0, 1, 8, '#3a3530'); r(0, 8, 13, 5, '#fff0c0'); r(2, 13, 9, 1, '#ffffff'); r(0, 8, 13, 1, '#d8c898'); }); solta('apFiltro', 14, 24, (g, r) => { r(3, 0, 8, 2, '#8a4424'); r(1, 2, 12, 9, '#b8623a'); r(1, 2, 3, 9, '#cc7a4e'); r(0, 11, 14, 2, '#8a4424'); r(1, 13, 12, 10, '#b8623a'); r(1, 13, 3, 10, '#cc7a4e'); r(6, 18, 3, 2, '#3a2a20'); r(7, 20, 1, 2, '#3a2a20'); r(2, 23, 10, 1, '#7a3a1e'); });
  solta('apPanela', 14, 12, g => recorte(g, moveis2d, 261, 41, 14, 12, 0, 0)); solta('apLouca', 28, 12, g => recorte(g, moveis2d, 286, 40, 28, 12, 0, 0)); solta('apCadeira', 12, 34, g => recorte(g, moveis2d, 449, 34, 12, 34, 0, 0));
  // ---------- o chao num mapa so, com a luz ja pintada: 1 ponto do mapa = 1 px do desenho ----------
  const MX = 6, MZ = 3.1, MW = Math.round(20.2 / U), MH = Math.round(7.4 / U), mapa = new Float32Array(MW * MH * 3), C = {}; for (const [k, v] of Object.entries({ m0: '#8a5a36', m1: '#7e5230', m2: '#96653e', ml: '#5e3c22', az: '#98a3a1', az2: '#8f9a98', re: '#74807e', ca: '#54506a', ca2: '#5c5874', co: '#6b5f52', co2: '#5e5348', cr: '#4a4038', ta: '#8a3a4a', ta2: '#a85060', ta3: '#5a2634', tl: '#d8a878', corte: '#4a3a2e', ba: '#6f8f96', ba2: '#5f7d84', cap: '#6a3a3a', cap2: '#8a5050', tq: '#6a7a5a' })) C[k] = cor3(v);
  const VAZIO = [0.052, 0.042, 0.078], L3 = [0, 0, 0], tz0 = Math.round((-0.75 - KA.z0) / U), tz1 = Math.round((0.95 - KA.z0) / U);
  for (let j = 0; j < MH; j++) {
    if (j % 8 === 7) yield; const z = (j + 0.5) * U - MZ, dz = Math.round((z - KA.z0) / U - 0.5);
    for (let i = 0; i < MW; i++) {
      const x = (i + 0.5) * U - MX, q = Math.round(x / U - 0.5), a = (j * MW + i) * 3, n = N2[((j * 5) & 255) * 256 + ((i * 5) & 255)], n3 = N3[((j * 7) & 255) * 256 + ((i * 2) & 255)]; let c = VAZIO, k = 1, luz = 1;
      const dentro = q >= 0 && q < KA.L && dz >= 0 && dz < D, noCorr = z > KA.corr.z0 && z < KA.corr.z1 && x > KA.corr.x0 && x < KA.corr.x1, noVao = z >= KA.z1 - 0.01 && z <= KA.corr.z0 + 0.01 && q >= 15 && q < 45, noBanho = z >= KA.z1 - 0.01 && z < KA.z1 + KA.banho[3] && q >= KA.banho[0] && q < KA.banho[1];
      if (dentro) {
        const parede = (q >= AP.parede1 && q < AP.parede1 + 5) || (q >= AP.parede2 && q < AP.parede2 + 5);
        if (q >= AP.cozinha + 2 && q < AP.parede1) { c = (q - 208) % 12 === 0 || dz % 12 === 0 ? C.re : ((q - 208) / 12 + (dz / 12 | 0) | 0) % 2 ? C.az : C.az2; k = 0.96 + (n - 0.5) * 0.1; if (dz > 124 && dz < 142 && q > 262 && q < 306) { c = C.tq; k = (dz + q) % 4 ? 1 : 1.15; } }
        else if (q >= AP.quarto) { c = (q + dz) % 3 ? C.ca : C.ca2; k = 0.9 + n * 0.2; const tx = (q - 440) / 34, tz = (dz - 74) / 24, rr = tx * tx + tz * tz; if (rr < 1) { c = rr > 0.8 ? cor3('#c8a878') : cor3('#7a3a4a'); k = 0.9 + n3 * 0.2; } }
        else { const t = Math.floor(dz / 9), o = (t * 37) % 72, v = Math.floor((q + o) / 72); c = [C.m0, C.m1, C.m2][Math.floor(h2(t * 7 + v, 41) * 3)]; k = 0.95 + (n3 - 0.5) * 0.22; if (dz % 9 === 0 || (q + o) % 72 === 0) { c = C.ml; k = 1; } else if (dz % 9 === 8) k *= 1.1; }
        if (q === AP.cozinha || q === AP.cozinha + 1) { c = cor3('#b0a084'); k = 1; }
        if (q >= 104 && q < 208 && dz >= tz0 && dz < tz1) { const b = Math.min(q - 104, 207 - q, dz - tz0, tz1 - 1 - dz); c = b < 2 ? C.ta3 : b < 5 ? C.ta2 : b < 6 ? C.tl : C.ta; k = 0.92 + ((q + dz) % 2) * 0.07 + (n - 0.5) * 0.1; if (b > 6) { const u = Math.abs(((q - 104) % 22) - 11) + Math.abs(((dz - tz0) % 22) - 11); if (u === 6 || u === 7) c = C.ta2; else if (u < 2) c = C.tl; } }
        if (parede) { c = z > KA.vao[0] && z < KA.vao[1] ? C.ml : C.corte; k = 1; }
        const m = MOVEIS_AP; for (const id in m) { if (id === 'mesinha') continue; const f = m[id], x0 = f[0], x1 = f[1]; if (q >= x0 - 3 && q < x1 + 3 && z > f[2] - 0.12 && z < f[3] + 0.12) { const e = Math.max(x0 - q, q - x1 + 1, (f[2] - z) / U, (z - f[3]) / U, 0); luz *= 0.5 + 0.12 * Math.min(4, e); } }   // a sombra encostada nos moveis. A mesinha some quando a camera passa por tras dela, entao nao deixa sombra pintada
        const e = Math.min(q, KA.L - 1 - q, dz, D - 1 - dz); if (e < 7) luz *= 0.72 + e * 0.04;
      } else if (noBanho) { c = (q % 8 === 0 || dz % 8 === 0) ? C.ba2 : C.ba; } else if (noVao) { c = C.ml; k = 1; }
      else if (noCorr) { c = q % 26 === 0 || dz % 26 === 0 ? C.cr : ((q / 26 | 0) + (dz / 26 | 0)) % 2 ? C.co : C.co2; k = 0.95 + (n - 0.5) * 0.14; if (q > 14 && q < 46 && z < KA.corr.z0 + 0.5) { c = q < 16 || q > 44 ? C.cap2 : C.cap; k = 0.92 + ((q + dz) % 2) * 0.12; } }
      else if (q >= -6 && q < KA.L + 6 && z > KA.z0 - 0.16 && z < KA.z1 + 0.16) c = C.corte;
      if (c === VAZIO) { L3[0] = L3[1] = L3[2] = 1; k = 1 + (n - 0.5) * 0.3; } else if (noCorr) { const b = 0.62 + 0.4 / (1 + (x - 0.4) ** 2 * 0.12); L3[0] = 1.04 * b; L3[1] = 0.95 * b; L3[2] = 0.76 * b; } else if (c === C.corte) { L3[0] = L3[1] = L3[2] = 0.7; } else luzFixa(x, 0, z, L3);
      const s = c === VAZIO ? 1 : 0.94; mapa[a] = c[0] * k * L3[0] * luz * s; mapa[a + 1] = c[1] * k * L3[1] * luz * s; mapa[a + 2] = c[2] * k * L3[2] * luz * s;
    }
  }
  S.mapa = { d: mapa, w: MW, h: MH, x: MX, z: MZ };
  S.chao = (x, z, d, o) => { const i = (x + MX) / U | 0, j = (z + MZ) / U | 0; if (i < 0 || j < 0 || i >= MW || j >= MH) { o[0] = VAZIO[0]; o[1] = VAZIO[1]; o[2] = VAZIO[2]; return; } const a = (j * MW + i) * 3; o[0] = mapa[a]; o[1] = mapa[a + 1]; o[2] = mapa[a + 2]; }; S.ceu = (az, el, o) => { o[0] = VAZIO[0]; o[1] = VAZIO[1]; o[2] = VAZIO[2]; };
  S.placa = { texturas: () => ({ mapa: [MW, MH, 3, mapa] }), valores: () => ({ lampada: S.lamp, abre: [S.corr, S.corrF], tiro: [S.claraoX, S.claraoZ, S.clarao] }), glsl: `
uniform float lampada; uniform vec2 abre; uniform vec3 tiro;
vec3 ceu(float az, float el){ return vec3(${VAZIO.join(',')}); }
vec3 chao(float X, float Q, float d){ int x = int((X + ${MX.toFixed(4)}) / ${U}), y = int((Q + ${MZ.toFixed(4)}) / ${U}); if (X < -${MX.toFixed(4)} || Q < -${MZ.toFixed(4)} || x >= ${MW} || y >= ${MH}) return vec3(${VAZIO.join(',')});
  vec3 c = texelFetch(mapa, ivec2(x, y), 0).rgb; bool casa = X > 0. && X < ${KA.lx.toFixed(4)} && Q > ${KA.z0.toFixed(4)}; if (!casa && Q < ${KA.corr.z0.toFixed(4)}) return c;
  if (Q > ${KA.z1.toFixed(4)} && X < ${KA.corr.x1.toFixed(4)}) return c * (.35 + .7 * abre.y); vec3 b = c;
  c *= lampada; if (abre.x > 0. && Q < ${KA.z1.toFixed(4)}) { float dz = ${KA.z1.toFixed(4)} - Q, dx = abs(X - ${KA.portaX.toFixed(4)}), f = clamp((.42 + dz * .34 - dx) * 5., 0., 1.); c += b * vec3(1.25, 1.02, .62) * f * abre.x / (1. + dz * dz * .16); }
  if (tiro.z > 0.) { float a = X - tiro.x, e = Q - tiro.y; c += b * vec3(1.5, 1.15, .6) * tiro.z / (1. + (a * a + e * e) * .35); } return c; }` };
  // ---------- monta o quadro ----------
  const M1 = [1, 1, 1], cx = (a, b) => [cor3(a), cor3(b)], ESC = cor3('#4a3a2e'), mult = {}, luzM = id => { const f = MOVEIS_AP[id], m = mult[id] || (mult[id] = [0, 0, 0]), l = S.luz(X((f[0] + f[1]) / 2), 0.6, f[2] - 0.2); m[0] = l[0]; m[1] = l[1]; m[2] = l[2]; return m; };
  const COR = { lado: cor3('#5a4430'), pia: cor3('#7a5a3a'), gel: cor3('#c2c4c0'), aco: cor3('#9aa0a6'), sofa: cor3('#4a5e7a'), sofaT: cor3('#6a80a0'), sofaE: cor3('#33435a'), pe: cor3('#2a2018'), preto: cor3('#1d1d24'), roupa: cor3('#5e4430'), roupaT: cor3('#8a6a48'), jamba: cor3('#5a3c24'), jambaL: cor3('#c8a070'), batente: cor3('#a8906a'), verga: cor3('#7a5636'), cama: cor3('#6a4a2e'), caixa: cor3('#a08058'), branco: cor3('#e8e8e2') };
  const mW = [1, 1, 1], mC = [1, 1, 1], por = (m, x, z) => { const c = doCorredor(x, z) * 0.35, t = doTiro(x, z) * 0.7; m[0] = S.lamp + c + t; m[1] = S.lamp + c * 0.8 + t * 0.8; m[2] = S.lamp + c * 0.45 + t * 0.4; return [m[0], m[1], m[2]]; };
  function porta() {   // a folha: em pe tremendo, ou caindo pra dentro (cai 0 a 1) com o pe na soleira
    const Q = S.porta, [a, b, h] = KA.porta, x0 = X(a), w = X(b - a), H = X(h), z = KA.z1 - 0.02, t = T.folha[Math.min(3, Q.racha | 0)], m = por(mW, x0, z); const l = S.luz(x0 + w / 2, 1, z - 0.6), ml = [l[0], l[1], l[2]];
    if (Q.cai <= 0) { const d = Q.trem * 0.05; P.chapa([x0, H, z - Math.abs(d) * 1.4], [w, 0, d], [0, -H, Math.abs(d)], t, { m: ml }); return; }
    const g = Math.min(1, Q.cai) * Math.PI / 2, s = Math.sin(g), c = Math.cos(g), y = 0.03 + (1 - s) * 0, U_ = [w, 0, 0], top = [x0, H * c + y, z - H * s]; P.chapa(top, U_, [0, -H * c, H * s], t, { m: ml }); P.chapa([x0 + w, H * c + y - 0.045 * s, z - H * s], [-w, 0, 0], [0, -H * c, H * s], COR.lado, { m: ml });
    if (s > 0.98) P.chapa([x0, y + 0.012, z - H], [w, 0, 0], [0, -0.04, 0], COR.jamba, { m: ml });
  }
  function geladeiraSolta(q) {   // q: x e z do pe da frente (em metros), cai: 0 em pe, em radianos pra dentro da sala; ela gira em cima desse pe
    const W = X(20), H = X(78), D = 0.6, s = Math.sin(q.cai), c = Math.cos(q.cai), y = q.y || 0, u = [0, c * H, -s * H], d = [0, s * D, c * D], o = { um: 1, m: por(mW, q.x, q.z - 0.3) }, pt = (x, a, b) => [q.x + x, y + u[1] * a + d[1] * b, q.z + u[2] * a + d[2] * b], me = v => [-v[0], -v[1], -v[2]], k = (r, f) => r.map(v => v * f);
    P.chapa(pt(0, 1, 0), [W, 0, 0], me(u), T.gel, o); P.chapa(pt(W, 1, 1), [-W, 0, 0], me(u), k(COR.gel, 0.6), o); P.chapa(pt(W, 1, 0), d, me(u), k(COR.gel, 0.72), o); P.chapa(pt(0, 1, 1), me(d), me(u), k(COR.gel, 0.8), o); P.chapa(pt(0, 1, 1), [W, 0, 0], me(d), COR.branco, o); P.chapa(pt(0, 0, 0), [W, 0, 0], d, k(COR.gel, 0.35), o);
  }
  S.coisas = () => {
    const c = P.cam, C_ = P.chapa, B = P.bloco, z0 = KA.z0, z1 = KA.z1, A = KA.alto, LX = KA.lx, q = S.quem, dentroY = c.y < A - 0.02; P.nevoa[3] = 0; const mS = por(mW, 2.5, 0.4), mP = por(mC, 6, 0);
    const atras = c.z > z1, mk = 1.02;
    // as quatro paredes de fora, so por dentro
    C_([0, A, z1], [LX, 0, 0], [0, -A, 0], T.fundo, { um: 1, m: mS }); C_([LX, A, z0], [-LX, 0, 0], [0, -A, 0], T.frente, { um: 1, m: mP }); C_([0, A, z0], [0, 0, z1 - z0], [0, -A, 0], T.esq, { um: 1, m: por(mW, 0, 0.5) }); C_([LX, A, z1], [0, 0, z0 - z1], [0, -A, 0], T.dir, { um: 1, m: M1 });
    if (dentroY) C_([0, A, z0], [LX, 0, 0], [0, 0, z1 - z0], T.teto, { um: 1, m: mS });
    else { const e = 0.16, tampa = (x0, za, x1, zb) => C_([x0, A, zb], [x1 - x0, 0, 0], [0, 0, za - zb], ESC); if (!atras) tampa(-e, z1, LX + e, z1 + e); if (c.x > 0) tampa(-e, z0, 0, z1); if (c.x < LX) tampa(LX, z0, LX + e, z1); if (c.z > z0) tampa(-e, z0 - e, LX + e, z0); }
    // divisorias: somem quando estao entre a camera e quem joga; fica so o risco no chao
    for (const [n, x] of [['p1', AP.parede1], ['p2', AP.parede2]]) {
      const xa = X(x), xb = X(x + 5); if (q && (q.x - (xa + xb) / 2) * (c.x - (xa + xb) / 2) < 0 && !(dentroY && c.z > KA.vao[0] && c.z < KA.vao[1])) { B(xa, 0, z0, xb, 0.1, KA.vao[0], ESC); B(xa, 0, KA.vao[1], xb, 0.1, z1, ESC); continue; }
      const m = por(mC, xa, 0); C_([xa, A, z1], [0, 0, z0 - z1], [0, -A, 0], T[n + 'e'], { um: 1, m }); C_([xb, A, z0], [0, 0, z1 - z0], [0, -A, 0], T[n + 'd'], { um: 1, m }); const h = X(KA.vaoAlto);
      if (c.z > KA.vao[0]) C_([xb, h, KA.vao[0]], [xa - xb, 0, 0], [0, -h, 0], COR.batente, { um: 1, m }); if (c.z < KA.vao[1]) C_([xa, h, KA.vao[1]], [xb - xa, 0, 0], [0, -h, 0], COR.batente, { um: 1, m }); if (c.y < h) C_([xa, h, KA.vao[0]], [xb - xa, 0, 0], [0, 0, KA.vao[1] - KA.vao[0]], COR.verga, { um: 1, m }); if (!dentroY) C_([xa, A, z1], [xb - xa, 0, 0], [0, 0, z0 - z1], ESC);
    }
    // o corredor do predio, pela porta
    if (S.corr > 0 || S.verCorredor) { const K = KA.corr, m = [S.corrF, S.corrF, S.corrF], [a, b, hp] = KA.porta, xa = X(a), xb = X(b), H = X(hp); if (!atras) { C_([K.x0, A, K.z1], [K.x1 - K.x0, 0, 0], [0, -A, 0], T.corr, { um: 1, m }); C_([K.x1, A, K.z1], [0, 0, K.z0 - K.z1], [0, -A, 0], T.corrFim, { um: 1, m }); C_([K.x0, A, K.z0], [0, 0, K.z1 - K.z0], [0, -A, 0], T.corrFim, { um: 1, m }); }
      C_([xa, H, z1], [0, 0, K.z0 - z1], [0, -H, 0], COR.jambaL, { um: 1, m }); C_([xb, H, K.z0], [0, 0, z1 - K.z0], [0, -H, 0], COR.jambaL, { um: 1, m }); if (c.y < H) C_([xa, H, z1], [xb - xa, 0, 0], [0, 0, K.z0 - z1], COR.jamba, { um: 1, m }); }
    porta();
    { const [a, b, h, f] = KA.banho, xa = X(a), xb = X(b), H = X(h), zf = z1 + f; if (!atras) { const m = [0.98, 1.02, 1.02]; C_([xa, H, zf], [xb - xa, 0, 0], [0, -H, 0], T.banho, { um: 1, m }); C_([xa, H, z1], [0, 0, f], [0, -H, 0], T.banhoL, { um: 1, m: [0.8, 0.82, 0.84] }); C_([xb, H, zf], [0, 0, -f], [0, -H, 0], T.banhoL, { um: 1, m: [0.74, 0.76, 0.78] }); if (c.y < H) C_([xa, H, z1], [xb - xa, 0, 0], [0, 0, f], [0.7, 0.8, 0.82], { um: 1 }); } }
    // sala
    const E = 0.012; let f = MOVEIS_AP.tv, m = luzM('tv'); B(X(80), X(2), f[2], X(112), X(13), f[3], { f: T.tvMovel, c: T.madeira, x: COR.pia }, m); B(X(82), X(13), 1.6, X(110), X(34), 1.76, { f: T.tv, x: COR.preto }, m);
    f = MOVEIS_AP.sofa; m = S.barr ? por(mW, 1.2, 0.6) : luzM('sofa'); const [ox, oz, oy] = S.barr ? S.barr.sofa : [0, 0, 0], Bs = (x0, y0, a, x1, y1, b, t) => B(x0 + ox, y0 + oy, a + oz, x1 + ox, y1 + oy, b + oz, t, m);   // S.barr: a barricada (sistemas/barricada3d.js)
    Bs(X(122), 0.1, 1.52, X(190), X(33), f[3], { f: T.enc, c: COR.sofaT, x: COR.sofaE }); Bs(X(124), 0, f[2] + 0.04, X(188), X(16), 1.54, { f: T.ass, c: T.assTopo, x: COR.sofaE }); Bs(X(115), 0, f[2], X(124), X(25), f[3], { f: T.br1, c: COR.sofaT, x: COR.sofa }); Bs(X(188), 0, f[2], X(197), X(25), f[3], { f: T.br2, c: COR.sofaT, x: COR.sofa }); Bs(X(175), X(16), 1.4, X(186), X(27), 1.52, { f: T.almo, x: cor3('#a84e42') });
    // cozinha
    m = luzM('cafe'); f = MOVEIS_AP.cafe; B(X(209), 0, f[2], X(236), X(28), z1, { f: T.cafe, c: T.pedra, x: COR.pia }, m); if (!atras) B(X(209), X(76), 1.55, X(235), X(96), z1, { f: T.arm1, x: COR.pia }, m);
    m = luzM('geladeira'); f = MOVEIS_AP.geladeira; if (S.barr) geladeiraSolta(S.barr.gel); else if (!atras) B(X(237), 0, f[2], X(257), X(78), z1, { f: T.gel, c: COR.branco, x: COR.gel }, m); m = luzM('fogao'); f = MOVEIS_AP.fogao; B(X(259), 0, f[2], X(282), X(29), z1, { f: T.fogao, c: T.bocas, x: COR.aco }, m); if (!atras) { B(X(259), X(73), 1.42, X(282), X(78), z1, { f: T.coifa, x: COR.aco }, m); B(X(266), X(78), 1.66, X(275), A, z1, { f: T.duto, x: COR.aco }, m); }
    m = luzM('pia'); f = MOVEIS_AP.pia; B(X(283), 0, f[2], X(314), X(28), z1, { f: T.pia, c: T.cuba, x: COR.pia }, m); if (!atras) B(X(284), X(76), 1.55, X(313), X(96), z1, { f: T.arm2, x: COR.pia }, m);
    m = luzM('mesinha'); f = MOVEIS_AP.mesinha; if (c.z > z0) B(X(f[0]), X(24), f[2], X(f[1]), X(27), f[3], { c: T.mesinha, x: COR.cama }, m); if (c.z > z0) for (const [a, b] of [[f[0] + 1, f[2] + 0.05], [f[1] - 4, f[2] + 0.05], [f[0] + 1, f[3] - 0.12], [f[1] - 4, f[3] - 0.12]]) B(X(a), 0, b, X(a + 3), X(24), b + 0.08, COR.cama, m);
    // quarto
    if (!q || q.x > 6 || c.x > 8) { m = luzM('beliche'); f = MOVEIS_AP.beliche; const zf = f[2] + 0.03; for (const [i, ya, yb] of [[0, 14, 25], [1, 52, 63]]) B(X(376), X(ya), zf, X(429), X(yb), z1 - 0.04, { c: T.cama[i], x: COR.cama }, m); for (const x of [373, 429]) B(X(x), 0, z1 - 0.08, X(x + 3), X(78), z1, COR.cama, m); C_([X(373), X(78), f[2]], [X(59), 0, 0], [0, -X(78), 0], T.beli, { m });
      m = luzM('mesa'); f = MOVEIS_AP.mesa; B(X(436), X(25), f[2], X(476), X(28), z1, { c: T.madeira, x: COR.verga }, m); B(X(462), 0, f[2] + 0.02, X(474), X(25), z1, COR.cama, m); C_([X(436), X(28), f[2] - 0.002], [X(40), 0, 0], [0, -X(28), 0], T.mesa, { m }); B(X(446), X(31), 1.6, X(466), X(45), 1.68, { f: T.tela, x: COR.preto }, [1, 1, 1.05]);
      if (!atras) { m = luzM('roupa'); f = MOVEIS_AP.roupa; B(X(478), 0, f[2], LX, X(84), z1, { f: T.roupa, c: COR.roupaT, x: COR.roupa }, m); B(X(481), X(84), f[2] + 0.1, X(495), X(91), z1 - 0.1, { f: T.caixaR, x: COR.caixa }, m); } }
    if (S.extras) S.extras();
  };
  S.figuras = () => {
    const c = P.cam, Q = U; P.poe('apPlanta', 0, X(7), 0, 1.6, 24 * Q, { sombra: 0.2 }); if (S.mochila) { const m = S.mochilaEm; P.poe('apMochila', 0, m ? m[0] : X(KA.mochila[0]), 0, m ? m[1] : KA.mochila[1], 14 * Q, { sombra: 0.22 }); }
    if (c.y < KA.alto) { P.poe('apLustre', 0, X(112), KA.alto - 15 * Q, -0.4, 15 * Q, { sombra: 0, brilha: 1 }); P.brilho(X(112), 2.45, -0.4, 0.9, [0.8, 0.68, 0.44], 0.55 * S.lamp); P.brilho(X(270), 2.75, -0.4, 0.6, [0.7, 0.68, 0.56], 0.4 * S.lamp); }
    if (c.z > KA.z0) P.poe('apFiltro', 0, X(250), X(27), -2.4, 24 * Q, { sombra: 0 }); if (c.z < KA.z1) { P.poe('apPanela', 0, historia.brigadeiro ? X(292) : X(277), historia.brigadeiro ? X(28) : X(29), 1.4, 12 * Q, { sombra: 0 }); P.poe('apLouca', 0, X(300), X(28), 1.7, 12 * Q, { sombra: 0 }); } if (!S.quem || S.quem.x > 6 || c.x > 8) { P.poe('apCadeira', 0, X(455), 0, 1.02, 34 * Q, { sombra: 0.24 }); P.brilho(X(371), X(42), 1.76, 0.5, [0.85, 0.62, 0.34], 0.5); P.brilho(X(456), X(38), 1.55, 0.55, [0.3, 0.5, 0.85], 0.35); }
    if (S.corr > 0 && c.z < KA.z1) P.brilho(KA.portaX, 1.5, KA.z1 + 0.5, 1.5, [0.7, 0.55, 0.3], 0.3 * S.corr * S.corrF);
    if (S.gente) S.gente();
  };
  S.zera = () => { S.lamp = 1; S.corr = 0; S.corrF = 1; S.clarao = 0; S.porta = { cai: 0, trem: 0, racha: 0 }; S.mochila = true; S.quem = S.barr = null; S.gente = S.extras = null; S.passo = null; S.verCorredor = false; S.mochilaEm = null; }; S.passo = null;
  const G3 = placa3d(); if (G3) { do { G3.lugarPronto(S); yield; } while (S.placa.falta && S.placa.falta.length); const l = Object.values(T).flat().filter(t => t && t.d).sort((a, b) => b.h - a.h); for (const t of l) { G3.guardaParede(t); yield; } }
  S.T = T; return S;
}
// o AP aos poucos, durante a propria cena 2D do alerta (motor/laco.js). Trabalha ate o instante "ate"; true quando acabou
function adiantarAp3d(ate) {
  const P = pode3d() && palcoDoJogo(); if (!P || P.ap3d) return true; if (!cena.ativa || !cena.def || !cena.def.apartamento) return false; const obra = P.obraAp || (P.obraAp = montarAp3d(P));
  try { do { const r = obra.next(); if (r.done) { P.ap3d = r.value; P.obraAp = null; return true; } } while (performance.now() < ate); } catch (e) { P.obraAp = null; throw e; } return false;
}
