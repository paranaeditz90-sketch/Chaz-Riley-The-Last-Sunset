// O SITIO DA MAE DO LM EM 3D, pro palco (sistemas/palco.js): a casa por fora e por dentro no mesmo mundo (a camera entra pela porta
// de verdade), o galinheiro, a estrada, o ceu que amanhece. As cores e as coisas sao as da Cena 9 normal (sistemas/cena9.js).
// Casa: x -9..9, z 0 (frente) a 6,6 (fundo). Sala, quarto e cozinha em fila, com vao largo entre uma e outra. Varanda na frente.
const K9 = { zF: 6.6, H: 2.9, vao: [1.9, 5.3, 2.25], div: [-3, 3], porta: -6.9, portaC: 7.3, anda: 4.3, lampada: [-5.75, 1.98, -0.16], mesa: [4.6, 3, 6, 3.9, 0.82], lampC: [5.3, 2.12, 3.45], telhado: 4.6, sol: Math.PI + 0.1,
  furos: [[-7.6, 0, -6.2, 2.2], [-5, 1, -3.7, 1.95], [-0.7, 1, 0.7, 1.95], [4, 1, 5.2, 1.95], [6.6, 0, 8, 2.2]], carro: [-1.4, -8.5], galinheiro: [12, -2.2, 15, -0.2, 1.75] };
const POSTES9 = [-8.8, -4.75, -2.2, 2.2, 5.95, 8.8];
const telha9c = z => 4.5 - Math.abs(z - 3.3) * 0.35;
const estrada9c = z => 3.2 + 0.1 * z + 14.8 * Math.exp((z + 10) / 11) + 4.5 * Math.sin((z + 10) * 0.085) * (1 - Math.exp((z + 10) / 12)) * Math.exp((z + 10) / 160);   // sai do quintal, faz a curva e vai serpenteando pro lado onde o sol nasce
const dentro9c = (x, y, z) => z > 0.1 && z < 6.5 && x > -8.95 && x < 8.95 && y < 2.95;

// Gerador: cada "yield" e um pedacinho (perto de 1 ms). Tudo de uma vez travava o celular 1 a 2 s na entrada da cena; agora quem
// chama (adiantarSitio9, em cena9_cinema.js) faz aos poucos durante o fim da 8B, e o que faltar no preto antes da cena.
function* montarLugar9c(P) {
  const { TX, cl, mix, sm, N1, N2, N3 } = P, INICIO = () => ({ dia: 0, portaA: 0, portaC: 0, tv: 1, armario: 0, cabide: 0, pano: 0, bilhete: true, naMesa: false, escada: null, galinhas: [], carroX: 24, faisca: 0, clarao: 0, farol: 0, carroVel: 0, carroVazio: 0, semCarro: false, semTeto: null, semPrato: false }), S = INICIO(); S.zera = () => Object.assign(S, INICIO());   // zera: o sitio fica pronto na memoria, so volta ao comeco da cena
  const faixas = [], textura = (w, h, f, luz) => P.textura(w, h, f, luz, faixas);
  function* folga() { while (faixas.length) { const t = faixas.shift(); for (let y = 0; y < t.h; y += 8) { t.faixa(y, Math.min(t.h, y + 8)); yield; } } yield; }
  // ---------- luz de dentro: o azul da madrugada pelas janelas e portas, a lampada quente da cozinha ----------
  const L3 = [0, 0, 0], F3 = [0, 0, 0];
  const luzCasa = (x, y, z) => {
    let r = 0.3, g = 0.3, b = 0.4;
    for (const [x0, y0, x1, y1] of K9.furos) {
      const dx = x - (x0 + x1) / 2, dy = y - 1.45, k = (y0 ? 0.42 : 0.5) / (1 + (dx * dx + z * z * 0.3 + dy * dy) * 0.45); r += k * 0.86; g += k * 0.84; b += k * 1.05;
      const X = x + z * 0.12, Y = y + z * 0.3; if (z > 0.3 && X > x0 && X < x1 && Y > y0 && Y < y1 && (!y0 || Math.abs(X - (x0 + x1) / 2) > 0.05)) { r += 0.2; g += 0.17; b += 0.22; }   // o desenho da janela no chao
    }
    const lx = x - K9.lampC[0], ly = y - K9.lampC[1], lz = z - K9.lampC[2], k = (x > 3 ? 1.25 : 0.42) / (1 + (lx * lx + ly * ly + lz * lz) * 0.24); r += k; g += k * 0.76; b += k * 0.42;
    const teto = v => (v < 0.8 ? v : 0.8 + (v - 0.8) * 0.3); r = teto(r); g = teto(g); b = teto(b);   // perto da lampada nao estoura
    const ao = 0.72 + 0.28 * cl(Math.min(y, 2.9 - y) / 0.45); L3[0] = r * ao; L3[1] = g * ao; L3[2] = b * ao; return L3;
  };
  // ---------- luz de fora: assada = so a lampada da varanda e a luz que sai da cozinha; o resto muda com o dia ----------
  const amb = [0.4, 0.42, 0.62];
  const lampadas = (x, y, z) => { const [a, b, c] = K9.lampada, d = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2, e = (x - K9.portaC) ** 2 + (y - 0.6) ** 2 + z * z; return 2.1 / (1 + d * 0.75) + 0.8 / (1 + e * 0.6); };
  const luzFora = (x, y, z) => { const k = lampadas(x, y, z); F3[0] = 1 + k; F3[1] = 1 + k * 0.72; F3[2] = 1 + k * 0.3; return F3; };
  S.luz = (x, y, z) => {
    if (dentro9c(x, y, z)) {
      const l = luzCasa(x, y, z); let r = l[0] * 1.05 + 0.1, g = l[1] * 1.05 + 0.1, b = l[2] * 1.05 + 0.12;
      if (S.tv && x < -3) { const k = S.faisca * 0.55 / (1 + ((x + 4.3) ** 2 + (z - 5.8) ** 2) * 0.35); r += k * 0.7; g += k * 0.8; b += k * 1.1; } F3[0] = r; F3[1] = g; F3[2] = b; return F3;
    }
    const k = lampadas(x, y, z) * 0.75; F3[0] = (amb[0] + 0.14) * 1.12 + k * 0.62; F3[1] = (amb[1] + 0.12) * 1.12 + k * 0.44; F3[2] = (amb[2] + 0.1) * 1.1 + k * 0.2; return F3;
  };
  // ---------- texturas: r(x, y, w, h, cor), y de baixo pra cima, 36 px por unidade ----------
  const h2 = (i, k) => hash(i, k, 67), T = {}, casa = (w, h, f, pos) => textura(w * TX, h * TX, f, (u, v) => luzCasa(...pos(u, v)));
  const X9 = x => (x + 9) * TX, furar = (g, h) => { for (const [x0, y0, x1, y1] of K9.furos) g.clearRect(Math.round(X9(x0)), Math.round(h - y1 * TX), Math.round((x1 - x0) * TX), Math.round((y1 - y0) * TX)); };
  T.frente = textura(18 * TX, 3.3 * TX, (r, g, w, h) => {
    r(0, h, w, h, '#c8a882'); r(0, h, w, 8, '#a8865e'); r(0, 18, w, 18, '#a8744e'); r(0, 19, w, 1, '#8a5a3c');
    for (let i = 0; i < 170; i++) r(h2(i, 4) * w, 24 + h2(i, 5) * 84, 5, 2, '#b89470'); for (let i = 0; i < 12; i++) r(h2(i, 8) * w, 18 + h2(i, 9) * 9, 12, 3, '#b0926c');
    for (const [x0, y0, x1, y1] of K9.furos) { const a = X9(x0), b = (x1 - x0) * TX; r(a - 4, y1 * TX + 5, b + 8, (y1 - y0) * TX + (y0 ? 10 : 5), '#5a3c24'); r(a - 4, y1 * TX + 5, b + 8, 1, '#7a5634'); if (y0) r(a - 7, y0 * TX - 3, b + 14, 4, '#8a6a4a'); }
    furar(g, h); for (const [x0, y0, x1, y1] of K9.furos) if (y0) { r(X9((x0 + x1) / 2) - 1, y1 * TX, 2, (y1 - y0) * TX, '#5a3c24'); for (let i = 0; i < 6; i++) { r(X9(x0) + 1 + i * 8, y0 * TX + 4, 6, 7, '#a05a3c'); r(X9(x0) + 2 + i * 8, y0 * TX + 9, 4, 5, i % 2 ? '#c85a6a' : '#5a8a4a'); } }   // latas com flor
    r(X9(K9.lampada[0]) - 2, 78, 4, 4, '#3a2a20');
  }, (u, v) => luzFora(u * 18 - 9, (1 - v) * 3.3, 0));
  yield* folga();
  const parede = (r, x0, w, sala) => {
    if (sala === 0) { r(x0, 104, w, 104, '#d2b48c'); r(x0, 38, w, 38, '#7c9a88'); r(x0, 39, w, 2, '#5a7466'); } else if (sala === 1) { r(x0, 104, w, 104, '#a8b8c4'); r(x0, 38, w, 38, '#8898a8'); r(x0, 39, w, 2, '#6a7888'); }
    else { r(x0, 104, w, 104, '#e0d2b0'); r(x0, 60, w, 60, '#dfe6e2'); for (let x = 0; x < w; x += 9) r(x0 + x, 60, 1, 60, '#c2ccc8'); for (let y = 60; y > 0; y -= 9) r(x0, y, w, 1, '#c2ccc8'); r(x0, 62, w, 2, '#a05a3c'); } r(x0, 4, w, 4, '#4a3226');
  };
  const cortina = (r, a, b, y0, y1, cor) => { r(a - 9, y1 + 7, b - a + 18, 2, '#3a2a20'); for (const x of [a - 8, b - 6]) { r(x, y1 + 5, 14, y1 - y0 + 12, cor); for (let i = 0; i < 4; i++) r(x + 1 + i * 4, y1 + 5, 1, y1 - y0 + 11, 'rgba(50,25,30,.28)'); } };
  T.dentroFrente = casa(18, 2.9, (r, g, w, h) => {   // a parede da frente vista de dentro: espelhada
    parede(r, 432, 216, 0); parede(r, 216, 216, 1); parede(r, 0, 216, 2);
    g.save(); g.translate(w, 0); g.scale(-1, 1); for (const [x0, y0, x1, y1] of K9.furos) r(X9(x0) - 4, y1 * TX + 4, (x1 - x0) * TX + 8, (y1 - y0) * TX + (y0 ? 8 : 4), '#5a3c24'); furar(g, h);
    [[1, '#c86a5a'], [2, '#e0d0a8'], [3, '#8ab0a0']].forEach(([i, c]) => { const [x0, y0, x1, y1] = K9.furos[i]; cortina(r, X9(x0), X9(x1), y0 * TX, y1 * TX, c); r(X9((x0 + x1) / 2) - 1, y1 * TX, 2, (y1 - y0) * TX, '#5a3c24'); }); g.restore();
  }, (u, v) => [9 - u * 18, (1 - v) * 2.9, 0.2]);
  yield* folga();
  const retrato = imgs.lmParado;
  T.fundo = casa(18, 2.9, (r, g, w, h) => {
    parede(r, 0, 216, 0); parede(r, 216, 216, 1); parede(r, 432, 216, 2); for (let i = 0; i < 40; i++) r(h2(i, 1) * w, 66 + h2(i, 2) * 34, 4, 1, 'rgba(70,40,30,.16)');
    const f = X9(-5.75); r(f - 13, 82, 27, 32, '#5a3a22'); r(f - 12, 81, 25, 1, '#8a6238'); r(f - 10, 79, 21, 26, '#e8dcc0'); r(f - 9, 78, 19, 24, '#9ab8b0'); if (retrato) g.drawImage(retrato, 12, 2, 32, 40, f - 9, h - 78, 19, 24);   // a foto do LM; do lado, so a marca de outra na parede
    r(f + 22, 76, 17, 21, '#c0a27c'); r(f + 30, 78, 1, 2, '#4a3a2a');
    const q = X9(-0.1); r(q, 80, 17, 22, '#f0e8d8'); r(q, 80, 17, 6, '#a8382e'); for (let i = 0; i < 12; i++) r(q + 2 + i % 4 * 4, 71 - (i / 4 | 0) * 4, 2, 2, '#8a8a92'); const c = X9(-1.5); r(c - 12, 74, 25, 4, '#d8b468'); r(c - 6, 82, 13, 9, '#c8a050'); r(c - 6, 76, 13, 2, '#8a3a2a');   // calendario e chapeu de palha
    const k = X9(3.5); r(k, 84, 52, 3, '#7a5232'); for (let i = 0; i < 7; i++) { const a = 9 - i % 3; r(k + 2 + i * 7, 84 + a, 6, a, ['#c85a4a', '#d8a850', '#5a8a7a', '#c8c0b0'][i % 4]); r(k + 2 + i * 7, 85 + a, 6, 1, '#f0e8d8'); } for (let i = 0; i < 3; i++) { r(X9(6.15) + i * 11, 84, 1, 6, '#3a2a20'); r(X9(6.15) + i * 11 - 4, 78, 9, 8 - i, ['#4a4a52', '#8a4a32', '#5a5a62'][i]); }
  }, (u, v) => [u * 18 - 9, (1 - v) * 2.9, 6.6]);
  yield* folga();
  T.chaoC = casa(18, 6.6, (r, g, w, h) => {   // v = 0 no fundo
    r(0, h, w, h, '#7e553a'); for (let y = 0; y < h; y += 8) { r(0, y, w, 1, '#5c3a28'); for (let x = (y % 24) * 5; x < w; x += 64) r(x, y + 8, 1, 8, '#5c3a28'); if (y % 24 === 8) r(0, y + 7, w, 6, '#84593c'); }
    r(432, h, 216, h, '#a8968a'); for (let x = 432; x < 648; x += 14) for (let y = 0; y < h; y += 14) r(x, y + 14, 13, 13, ((x - 432) / 14 + y / 14) % 2 ? '#b8a898' : '#8a5a48');
    r(X9(-6.3), 175, 96, 80, '#8a3a4a'); r(X9(-6.3) + 3, 172, 90, 74, '#a85060'); r(X9(-6.3) + 8, 167, 80, 64, '#8a3a4a'); r(X9(-6.3) + 12, 163, 72, 56, '#c87a6a');   // tapete da sala
    const p = X9(-0.42), z = 4.72 * TX; for (const d of [0, 8]) { r(p + d, z + 10, 5, 9, '#c86a8a'); r(p + d + 1, z + 9, 3, 4, '#e8a0b8'); }   // o chinelo dela
  }, (u, v) => [u * 18 - 9, 0.02, 6.6 - v * 6.6]);
  yield* folga();
  T.forro = textura(18 * TX, 6.6 * TX, (r, g, w, h) => { r(0, h, w, h, '#7a5638'); for (let y = 0; y < h; y += 9) r(0, y, w, 1, '#54381f'); for (let x = 0; x < w; x += 72) r(x, h, 5, h, '#5a3c24'); }, (u, v) => { const l = luzCasa(u * 18 - 9, 2.45, v * 6.6); l[0] *= 0.8; l[1] *= 0.8; l[2] *= 0.8; return l; });
  yield* folga();
  const divisoria = (x, sala, vira) => casa(6.6, 2.9, (r, g, w, h) => { parede(r, 0, w, sala); const a = (vira ? 6.6 - K9.vao[1] : K9.vao[0]) * TX, b = (K9.vao[1] - K9.vao[0]) * TX; r(a - 4, K9.vao[2] * TX + 4, b + 8, K9.vao[2] * TX + 4, '#5a3c24'); g.clearRect(Math.round(a), Math.round(h - K9.vao[2] * TX), Math.round(b), Math.round(K9.vao[2] * TX)); }, (u, v) => [x, (1 - v) * 2.9, vira ? 6.6 * (1 - u) : 6.6 * u]);
  T.div = K9.div.map((x, i) => [divisoria(x - 0.12, i, true), divisoria(x + 0.12, i + 1, false)]);
  yield* folga();
  T.lados = [casa(6.6, 2.9, (r, g, w) => parede(r, 0, w, 0), (u, v) => [-8.9, (1 - v) * 2.9, u * 6.6]), casa(6.6, 2.9, (r, g, w) => parede(r, 0, w, 2), (u, v) => [8.9, (1 - v) * 2.9, 6.6 - u * 6.6])];
  yield* folga();
  T.oitao = textura(6.6 * TX, 4.5 * TX, (r, g, w, h) => { r(0, h, w, h, '#b89874'); r(0, 18, w, 18, '#9a6a48'); for (let i = 0; i < 80; i++) r(h2(i, 14) * w, 20 + h2(i, 15) * 130, 5, 2, '#a88a68'); });
  yield* folga();
  T.telha = textura(18.8 * TX, 5.4 * TX, (r, g, w, h) => { r(0, h, w, h, '#8a4a32'); for (let y = 0; y < h; y += 10) for (let x = -(y % 20) / 2; x < w; x += 10) { const c = h2(x * 7 + y, 3); r(x, y + 9, 7, 9, c > 0.8 ? '#a05c40' : c > 0.4 ? '#94523a' : '#884832'); r(x, y + 9, 2, 9, '#b06a4a'); r(x + 7, y + 10, 3, 10, '#5a2c22'); r(x, y + 1, 7, 1, '#5a2c22'); } });
  yield* folga();
  T.cimento = textura(18 * 18, 1.7 * 18, (r, g, w, h) => { r(0, h, w, h, '#8a7a6a'); for (let i = 0; i < 90; i++) r(h2(i, 21) * w, h2(i, 22) * h, 4, 1, i % 2 ? '#9a8a78' : '#75675a'); }, (u, v) => luzFora(u * 18 - 9, 0, -v * 1.7));
  yield* folga();
  T.porta = textura(1.4 * TX, 2.2 * TX, (r, g, w, h) => { r(0, h, w, h, '#6e4a2c'); for (const [x, y] of [[5, 72], [28, 72], [5, 36], [28, 36]]) { r(x, y, 17, 30, '#5f3f26'); r(x, y, 17, 1, '#4a301c'); } r(44, 40, 3, 5, '#e0c27a'); });
  yield* folga();
  // ---------- moveis ----------
  const mov = (n, w, h, pos, f) => { T[n] = casa(w, h, f, pos); }, RET = ['#e0b060', '#6a94a4', '#c86a5a', '#e8dcc0', '#7a9a6a'];
  mov('sofa', 1.9, 0.95, (u, v) => [-8.7 + u * 1.9, 0.95 * (1 - v), 5.4], (r, g, w, h) => { r(0, h, w, h, '#6a3a34'); r(3, h - 2, w - 6, 18, '#8a4e44'); r(0, 25, 9, 25, '#7a443c'); r(w - 9, 25, 9, 25, '#7a443c'); r(9, 17, w - 18, 9, '#9a5a4e'); r(w / 2, 17, 1, 9, '#6a3a34'); r(3, 3, 5, 3, '#2a1a16'); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) r(18 + i * 5, h - j * 5, 5, 5, ['#e8c878', '#c86a5a', '#7aa0a8', '#f0e4cc'][(i + j) % 4]); });
  yield* folga();
  mov('mesinha', 0.95, 0.5, (u, v) => [-4.3, 0.5 * (1 - v), 5.7], (r, g, w, h) => { r(0, h, w, 4, '#8a6238'); r(2, h - 4, 3, h, '#5a3c24'); r(w - 5, h - 4, 3, h, '#5a3c24'); r(5, 6, w - 10, 2, '#5a3c24'); r(5, h - 4, w - 10, h - 8, '#3a261a'); });
  yield* folga();
  mov('tvCaixa', 0.86, 0.78, () => [-4.3, 0.9, 5.7], (r, g, w, h) => { r(0, h, w, h, '#3a3034'); r(1, h - 1, w - 2, h - 2, '#2a2428'); r(26, 22, 2, 2, '#c8a060'); r(26, 15, 2, 2, '#8a8a8a'); });
  yield* folga();
  T.chiado = [0, 1, 2, 3].map(f => textura(23, 22, (r, g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = hash(x + f * 13, y + f * 7, 5); r(x, h - y, 1, 1, q > 0.62 ? '#dfe6f6' : q > 0.3 ? '#8a94b0' : '#343a50'); } })); T.tvMorta = textura(23, 22, (r, g, w, h) => { r(0, h, w, h, '#0e1018'); r(3, h - 3, 7, 1, '#3a4258'); r(3, h - 4, 1, 4, '#262c3c'); });
  yield* folga();
  mov('camaF', 2.1, 0.66, (u, v) => [-2.6 + u * 2.1, 0.66 * (1 - v), 4.9], (r, g, w, h) => { r(0, h, w, h, '#e8e0d0'); r(20, h, w - 20, h - 6, '#b85a5a'); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) r(21 + i * 6, h - 1 - j * 6, 5, 5, RET[(i * 2 + j) % 5]); r(0, 7, w, 7, '#5a3c24'); });
  yield* folga();
  mov('camaC', 2.1, 1.5, (u, v) => [-2.6 + u * 2.1, 0.7, 6.4 - v * 1.5], (r, g, w, h) => { r(0, h, w, h, '#e8e0d0'); r(3, h - 4, 15, h - 9, '#ffffff'); r(3, 7, 15, 2, '#c8ccd4'); for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) r(21 + i * 6, h - 1 - j * 6, 5, 5, RET[(i * 2 + j) % 5]); });
  yield* folga();
  T.armario = [0, 1, 2, 3, 4, 5].map(q => casa(1.2, 2.3, (r, g, w, h) => {
    const ab = Math.min(1, q / 3), b = q === 4 ? 2 : q === 5 ? -2 : 0; r(0, h, w, h, '#5a3820'); r(2, h - 2, w - 4, h - 5, '#7a5232');
    if (q) {   // roupa dela de um lado; do outro, um cabide vazio que balanca
      r(3, h - 4, w - 6, h - 9, '#241814'); r(3, h - 11, w - 6, 1, '#a8a8a8'); for (let i = 0; i < 5; i++) { r(5 + i * 4, h - 12, 4, 40 - i % 2 * 6, ['#8a5a7a', '#c8a878', '#5a7a8a', '#b86a5a', '#7a8a5a'][i]); r(5 + i * 4, h - 12, 1, 36, 'rgba(0,0,0,.25)'); }
      r(33, h - 9, 1, 4, '#d8d8d8'); for (let i = 0; i < 7; i++) { const y = h - 13 - (i / 2 | 0), d = i > 2 ? b : 0; r(33 - i + d, y, 1, 1, '#e0c890'); r(33 + i + d, y, 1, 1, '#e0c890'); } r(27 + b, h - 17, 13, 1, '#e0c890');
    }
    const l = Math.round((w / 2 - 2) * (1 - ab * 0.82)); r(2, h - 2, l, h - 6, '#8a6040'); r(2 + l - 1, h - 2, 1, h - 6, '#5a3820'); r(w - 2 - l, h - 2, l, h - 6, '#8a6040'); r(w - 2 - l, h - 2, 1, h - 6, '#5a3820'); if (!q) { r(w / 2 - 4, 44, 2, 6, '#e0c27a'); r(w / 2 + 2, 44, 2, 6, '#e0c27a'); }
  }, (u, v) => [1.1 + u * 1.2, 2.3 * (1 - v), 5.7]));
  yield* folga();
  mov('fogao', 1.1, 0.95, (u, v) => [6 + u * 1.1, 0.95 * (1 - v), 5.7], (r, g, w, h) => { r(0, h, w, h, '#a05a3c'); for (let y = 5; y < h; y += 6) r(0, y, w, 1, '#7e4430'); r(0, h, w, 4, '#c8c0b0'); r(9, 24, 18, 16, '#1c1210'); r(12, 12, 13, 4, '#5a2418'); r(14, 13, 4, 1, '#c86030'); });
  yield* folga();
  T.geladeira = [0, 1].map(q => casa(0.85, 2.15, (r, g, w, h) => { r(0, h, w, h, '#6a8a8a'); r(1, h - 1, w - 2, h - 1, '#9ac0ba'); r(1, h - 1, w - 2, 2, '#d0ece4'); r(1, 50, w - 2, 1, '#5a7a7a'); r(3, 70, 2, 14, '#e8ecec'); r(3, 44, 2, 14, '#e8ecec'); if (q) { r(12, 69, 15, 14, '#3a4a48'); r(13, 68, 13, 12, '#f8f0d4'); for (let i = 0; i < 4; i++) r(15, 65 - i * 2, 9 - i % 2 * 3, 1, '#6a78b0'); r(18, 70, 3, 3, '#e04a3a'); } }, (u, v) => [7.55 + u * 0.85, 2.15 * (1 - v), 5.7]));
  yield* folga();
  T.toalha = casa(1.4, 0.24, (r, g, w, h) => { for (let i = 0; i < 9; i++) { r(i * 6, h, 6, 5 + i % 2, '#f0e4d0'); r(i * 6, h, 3, 5, '#d86a5a'); } }, (u, v) => [4.6 + u * 1.4, 0.8, 3]);
  yield* folga();
  T.tampo = casa(1.4, 0.9, (r, g, w, h) => { r(0, h, w, h, '#f0e4d0'); for (let i = 0; i < 9; i++) r(i * 6, h, 3, h, '#e08a7a'); for (let j = 0; j < 6; j++) r(0, j * 6 + 3, w, 3, 'rgba(216,106,90,.45)'); }, (u, v) => [4.6 + u * 1.4, 0.82, 3.9 - v * 0.9]);
  yield* folga();
  // ---------- coisas pequenas viram figura ----------
  const fig = (n, w, h, f) => { const t = P.tela(w, h), g = t.getContext('2d'); f((x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(h - y), Math.round(a), Math.round(b)); }, g, w, h); return P.folha(n, t, w); };
  for (let q = 0; q < 4; q++) fig('prato' + q, 40, 34, r => { const k = q / 3, s = Math.round(k * 14), d = Math.round(k * 5); r(4, 5, 32, 3, '#e8ecf0'); r(8, 2, 24, 2, '#a8b0b8'); if (q) { r(10, 14, 21, 10, '#c88a4a'); r(10, 14, 21, 3, '#8a4a2a'); r(10, 9, 21, 1, '#f0d8a8'); r(24, 14, 7, 10, '#1a1412'); r(24, 5, 7, 1, '#e8c078'); } r(6 + d, 17 + s, 28, 5, '#f4f0e8'); r(3 + d, 12 + s, 34, 8 - d / 2, '#e4e0dc'); for (let i = 0; i < 6; i++) r(5 + i * 6 + d, 11 + s, 3, 1, '#7a9ad0'); });   // o bolo, com uma fatia ja cortada
  yield* folga();
  fig('chaleira', 18, 16, r => { r(3, 11, 12, 11, '#3a4a6a'); r(6, 14, 6, 3, '#3a4a6a'); r(15, 9, 3, 2, '#3a4a6a'); r(4, 10, 4, 1, '#7a90b8'); });
  yield* folga();
  fig('bilhetinho', 8, 6, r => { r(0, 6, 8, 6, '#1b1310'); r(1, 5, 6, 4, '#f2ead2'); r(3, 5, 1, 4, '#c9bd9c'); });
  yield* folga();
  fig('lampadinha', 12, 14, r => { r(5, 14, 2, 5, '#3a2a20'); r(2, 10, 8, 3, '#8a9a78'); r(4, 7, 4, 4, '#fff6d8'); });
  yield* folga();
  fig('mariposa', 3, 2, r => { r(0, 2, 1, 1, '#f8e8c0'); r(1, 1, 1, 1, '#c8a878'); r(2, 2, 1, 1, '#f8e8c0'); });
  yield* folga();
  fig('balde', 16, 18, r => { r(1, 14, 14, 14, '#7a828c'); r(0, 15, 16, 2, '#a8b0ba'); r(3, 18, 10, 1, '#5a626c'); });
  yield* folga();
  for (let v = 0; v < 3; v++) fig('arvore' + v, 110, 130, (r, g) => {
    const c = [['#26382a', '#30482e', '#3e5a34'], ['#2a3c30', '#34503a', '#46643e'], ['#2c3826', '#3c4c2c', '#525e34']][v]; r(50, 56, 9, 56, '#4a3424'); r(56, 56, 3, 56, '#36261c'); for (let i = 0; i < 5; i++) r(59 + i * 3, 50 + i * 4, 4, 4, '#4a3424');
    for (let q = 0; q < 3; q++) for (let i = 0; i < 26 - q * 5; i++) { const a = h2(i + v * 40, 30 + q) * 6.28, d = Math.sqrt(h2(i + v * 40, 33 + q)), x = 55 + Math.cos(a) * d * (38 - q * 7) - q * 4, y = 86 + q * 9 - Math.sin(a) * d * (26 - q * 6), s = Math.round(9 - q * 1.5 + h2(i, 36) * 7); for (let j = -Math.round(s * 0.7); j <= s * 0.7; j++) { const l = Math.round(Math.sqrt(1 - (j / (s * 0.72)) ** 2 || 0) * s); if (l > 0) r(x - l, y + j, l * 2, 1, c[q]); } }
  });
  yield* folga();
  // o trigo da familia: eles plantam e moem ali mesmo (LM, 23/12/2026). Um canteiro pequeno entre o quintal e a estrada
  for (let v = 0; v < 2; v++) fig('trigo' + v, 24, 38, r => { for (let i = 0; i < 9; i++) { const x = 1 + i * 2.6 + h2(i, 60 + v), a = 22 + h2(i, 62 + v) * 9, t = h2(i, 64 + v) > 0.5 ? 1 : -1; r(x, a, 1, a, i % 3 ? '#b08a40' : '#8f7a3a'); if (i % 3 === 1) r(x + t, a - 8, 1, 6, '#97803a'); r(x - 0.4 + t * 0.6, a + 6, 2, 7, i % 2 ? '#e3bf66' : '#d2a94e'); r(x + t, a + 7, 1, 4, '#f3dc94'); r(x - 0.4, a + 1, 1, 2, '#8a6428'); } });
  yield* folga();
  for (let v = 0; v < 2; v++) fig('mato' + v, 20, 14, r => { for (let i = 0; i < 9; i++) r(1 + i * 2, 4 + h2(i, 40 + v) * 10, 1, 14, ['#4a5a30', '#5e6e3a', '#788248', '#8a7a48'][(i + v) % 4]); });
  yield* folga();
  T.coop = textura(108, 63, r => { r(0, 63, 108, 63, '#6a4a30'); for (let i = 0; i < 14; i++) r(i * 8, 63, 1, 63, '#54391f'); r(10, 52, 56, 34, '#1c1514'); for (let i = 0; i <= 14; i++) r(10 + i * 4, 52, 1, 34, '#8a8e88'); for (let i = 0; i <= 8; i++) r(10, 52 - i * 4, 56, 1, '#8a8e88'); r(8, 54, 60, 2, '#a87a48'); r(8, 18, 60, 2, '#a87a48'); r(80, 30, 18, 30, '#1c1412'); r(79, 31, 20, 1, '#a87a48'); });
  yield* folga();
  T.escada = textura(15, 120, (r, g, w, h) => { r(0, h, 3, h, '#8a6238'); r(12, h, 3, h, '#8a6238'); r(0, h, 1, h, '#a87a48'); r(12, h, 1, h, '#a87a48'); for (let y = 6; y < h; y += 10) r(2, y + 3, 11, 3, '#b88a54'); });
  yield* folga();
  // a escopeta: nas costas (de lado e de tras) e no colo. Folha de 100x100 com o pe em (50, 96)
  const arma = (n, x, y, d, ang) => { const t = P.tela(100, 100); desenharArmaPeca(t.getContext('2d'), 'escopeta', 50 + x, 96 + y, d, { ang }); P.folha(n, t, 100); }; arma('escLado', -17, -50, -1, -52); yield; arma('escTras', 14, -42, 1, -43); yield; arma('escColo', 32, -12, 1, -4); yield;
  arma('escPe', 21, -39, 1, -79); yield; arma('escPeTras', 19, -36, 1, -98);   // em pe do lado dele, a coronha na telha: assim, de costas, se ve a escopeta inteira (no colo so a ponta passava do joelho e parecia uma peca solta)
  { // o carro de sempre (sistemas/veiculos.js): 0 a 5 com alguem no volante e as rodas girando, 6 parado e vazio, com a cadeirinha la atras
    const m = modeloDoCarro(COR_CARRO), M = CARROS[m], A0 = arteCarro(m, COR_CARRO), o = arteRoda(M.r, 'carro'), c = P.tela(A0.w * 7, A0.ay + 1), q = c.getContext('2d');
    for (let i = 0; i < 7; i++) { yield; const a = arteCarro(m, COR_CARRO, i === 6), f = (24 - i * 4) % 24 * (i < 6 ? 1 : 0); q.drawImage(a.cv, i * a.w, 0); for (const rx of M.rodas) { const x = i * a.w + a.ax + rx, y = a.ay - M.r; q.drawImage(o.pneu.cv, x - M.r, y - M.r); q.drawImage(o.tira, f * o.da, 0, o.da, o.da, x - o.aro, y - o.aro, o.da, o.da); } }
    yield; P.folha('carro', c, A0.w); yield; }
  P.folha('galinha', imgs.galinha, 32);
  yield* folga();
  yield* folga();
  // ---------- ceu: duas chapas prontas (madrugada e sol nascendo) que se misturam com o dia ----------
  const SW = 2048, SH = 170, ceus = [0, 1].map(() => new Float32Array(SW * SH * 3)), morro = new Uint8Array(SW * SH), CE = [[[0.05, 0.065, 0.17], [0.13, 0.12, 0.27], [0.24, 0.19, 0.33], [0.78, 0.4, 0.3]], [[0.26, 0.4, 0.62], [0.55, 0.56, 0.7], [0.74, 0.6, 0.62], [1.02, 0.72, 0.4]]];
  for (let x = 0; x < SW; x++) {
    if (x % 12 === 11) yield;
    const az = x / SW * Math.PI * 2, s = 0.5 + 0.5 * Math.cos(az - K9.sol), m1 = 0.055 + 0.03 * Math.sin(az * 5 + 1) + 0.013 * Math.sin(az * 14) + 0.004 * Math.sin(az * 47), m2 = 0.022 + 0.014 * Math.sin(az * 8 + 4) + 0.006 * Math.sin(az * 31);
    for (let y = 0; y < SH; y++) {
      const el = y / 250, i = (y * SW + x) * 3, t = Math.sqrt(el / 0.68), nv = N1[((y * 3) & 255) * 256 + ((x >> 2) & 255)] * 0.7 + N2[((y * 5) & 255) * 256 + ((x >> 1) & 255)] * 0.3, nuvem = cl((nv - 0.52) * 5) * cl(el * 9) * cl(1.5 - el * 2);
      for (let q = 0; q < 2; q++) for (let k = 0; k < 3; k++) {
        const [a, b, c, d] = CE[q], hz = mix(c[k], d[k], s ** 3); let v = t < 0.5 ? mix(hz, b[k], sm(t * 2)) : mix(b[k], a[k], sm(t * 2 - 1));
        v = mix(v, q ? [1, 0.74, 0.62][k] : [0.36, 0.22, 0.32][k], nuvem * 0.5 * (0.35 + 0.65 * s)); if (!q && y > 30 && hash(x, y, 12) > 0.9985) v += 0.45 * hash(x, y, 13);
        if (el < m1) v = mix(q ? [0.5, 0.42, 0.5][k] : [0.13, 0.115, 0.21][k], hz, 0.22); if (el < m2) v = q ? [0.36, 0.35, 0.3][k] : [0.075, 0.08, 0.13][k];
        ceus[q][i + k] = v;
      }
      if (el < Math.max(m1, m2)) morro[y * SW + x] = 1;
    }
  }
  let solEl = -0.06;
  S.ceu = (az, el, o) => {
    let x = az / (Math.PI * 2) * SW | 0; x = ((x % SW) + SW) % SW; const y = cl(el * 250 | 0, 0, SH - 1), j = y * SW + x, i = j * 3, a = ceus[0], b = ceus[1], k = S.dia; o[0] = a[i] + (b[i] - a[i]) * k; o[1] = a[i + 1] + (b[i + 1] - a[i + 1]) * k; o[2] = a[i + 2] + (b[i + 2] - a[i + 2]) * k;
    const h = (el - solEl) ** 2; if (h < 0.0016 && solEl > -0.05 && !morro[j]) { let d = az - K9.sol; d -= Math.round(d / 6.28319) * 6.28319; if (d * d + h < 0.0016) { o[0] = 1.25; o[1] = 1.05; o[2] = 0.66; } }
  };
  // ---------- chao de fora: mapa perto da casa e conta pra longe ----------
  const MX = 44, MZ0 = -58, MW = 704, MH = 640, mapa9 = new Float32Array(MW * MH * 3);   // 8 px por unidade
  const chaoCor = (X, Q, a, o) => {
    const n = N2[((Q * 9 | 0) & 255) * 256 + ((X * 9 | 0) & 255)], n1 = N1[((Q * 2.2 | 0) & 255) * 256 + ((X * 2.2 | 0) & 255)], n3 = N3[((Q * 8 | 0) & 255) * 256 + ((X * 8 | 0) & 255)];
    let r = 0.36 + 0.16 * (n1 - 0.5) + 0.12 * (n - 0.5) + 0.1 * (n3 - 0.5), g = r * 1.05, b = r * 0.55;   // capim seco
    const quintal = sm((11 - Math.abs(X - 2)) / 3) * sm((Q + 11.5) / 3), ch = Math.abs(Q + 8.5) < 1.7 && X > -4 && X < 17 ? 1 : 0, e = Q < -9 ? Math.abs(X - estrada9c(Q)) : 9, longe = cl((-11 - Q) / 8), l = 1.25 + n * 0.3 + longe * 0.55;
    const terra = cl(Math.max(cl((n1 - 0.62) * 5) * 0.5, quintal * (0.55 + n1 * 0.6), ch, e < l ? 1 : e < l + 0.4 ? 0.5 : 0)), t = 0.62 + 0.12 * (n - 0.5) + 0.12 * (n3 - 0.5); const claro = 1 + longe * 0.42; r = mix(r, t * claro, terra); g = mix(g, t * 0.77 * claro, terra); b = mix(b, t * 0.54 * claro, terra);   // longe, a terra seca clareia: a estrada tem que se ver do telhado
    if (Q < -9 ? Math.abs(e - 0.7) < 0.2 : ch && Math.abs(Math.abs(Q + 8.5) - 0.7) < 0.2) { r *= 0.8; g *= 0.78; b *= 0.78; } if (Q < -9 && e < 0.28) { r = mix(r, 0.4, 0.5); g = mix(g, 0.4, 0.5); b *= 0.8; }
    o[a] = r; o[a + 1] = g; o[a + 2] = b;
  };
  for (let y = 0; y < MH; y++) { if (y % 4 === 3) yield; for (let x = 0; x < MW; x++) chaoCor(x / 8 - MX, y / 8 + MZ0, (y * MW + x) * 3, mapa9); }
  const oc = new Float32Array(3);
  S.chao = (X, Q, d, o) => {
    const x = (X + MX) * 8 | 0, y = (Q - MZ0) * 8 | 0; let r, g, b; if (x >= 0 && x < MW && y >= 0 && y < MH) { const i = (y * MW + x) * 3; r = mapa9[i]; g = mapa9[i + 1]; b = mapa9[i + 2]; } else { chaoCor(X, Q, 0, oc); r = oc[0]; g = oc[1]; b = oc[2]; }
    let lr = amb[0] * 1.02, lg = amb[1] * 1.02, lb = amb[2]; if (d < 26 && Q > -9) { const a = (X - K9.lampada[0]) ** 2 + (Q + 0.3) ** 2, e = (X - K9.portaC) ** 2 + (Q + 0.2) ** 2, t = 0.95 / (1 + a * 0.22) + 0.55 / (1 + e * 0.4); lr += t; lg += t * 0.7; lb += t * 0.3; }
    o[0] = r * lr; o[1] = g * lg; o[2] = b * lb;
  };
  // o mesmo ceu e o mesmo chao de S.ceu e S.chao, na linguagem da placa de video (motor/placa3d.js). Mudou um, muda o outro
  S.placa = {
    texturas() {
      const r = new Float32Array(65536 * 3); for (let i = 0; i < 65536; i++) { r[i * 3] = N1[i]; r[i * 3 + 1] = N2[i]; r[i * 3 + 2] = N3[i]; }
      return { ceu0: [SW, SH, 3, ceus[0]], ceu1: [SW, SH, 3, ceus[1]], morros: [SW, SH, 1, morro], mapa: [MW, MH, 3, mapa9], rui: [256, 256, 3, r] };
    },
    valores: () => ({ dia: S.dia, solEl, amb: [amb[0], amb[1], amb[2]] }),
    glsl: `
uniform float dia, solEl; uniform vec3 amb;
float sm(float k){ k = clamp(k, 0., 1.); return k * k * (3. - 2. * k); }
float estrada(float z){ return 3.2 + .1 * z + 14.8 * exp((z + 10.) / 11.) + 4.5 * sin((z + 10.) * .085) * (1. - exp((z + 10.) / 12.)) * exp((z + 10.) / 160.); }
vec3 ceu(float az, float el){
  int x = int(az / 6.283185307179586 * ${SW}.) % ${SW}; if (x < 0) x += ${SW}; ivec2 p = ivec2(x, clamp(int(el * 250.), 0, ${SH - 1})); vec3 a = texelFetch(ceu0, p, 0).rgb, c = a + (texelFetch(ceu1, p, 0).rgb - a) * dia;
  float h = (el - solEl) * (el - solEl), d = az - ${K9.sol}; d -= floor(d / 6.28319 + .5) * 6.28319; if (solEl > -.05 && d * d + h < .0016 && texelFetch(morros, p, 0).r == 0.) c = vec3(1.25, 1.05, .66); return c;
}
vec3 chaoLonge(float X, float Q){
  float n = texelFetch(rui, ivec2(int(X * 9.) & 255, int(Q * 9.) & 255), 0).y, n1 = texelFetch(rui, ivec2(int(X * 2.2) & 255, int(Q * 2.2) & 255), 0).x, n3 = texelFetch(rui, ivec2(int(X * 8.) & 255, int(Q * 8.) & 255), 0).z;
  float r = .36 + .16 * (n1 - .5) + .12 * (n - .5) + .1 * (n3 - .5); vec3 c = vec3(r, r * 1.05, r * .55);
  float quintal = sm((11. - abs(X - 2.)) / 3.) * sm((Q + 11.5) / 3.), ch = abs(Q + 8.5) < 1.7 && X > -4. && X < 17. ? 1. : 0., e = Q < -9. ? abs(X - estrada(Q)) : 9., longe = clamp((-11. - Q) / 8., 0., 1.), l = 1.25 + n * .3 + longe * .55;
  float terra = clamp(max(max(clamp((n1 - .62) * 5., 0., 1.) * .5, quintal * (.55 + n1 * .6)), max(ch, e < l ? 1. : e < l + .4 ? .5 : 0.)), 0., 1.), t = .62 + .12 * (n - .5) + .12 * (n3 - .5), claro = 1. + longe * .42; c = mix(c, vec3(t, t * .77, t * .54) * claro, terra);
  if (Q < -9. ? abs(e - .7) < .2 : ch > 0. && abs(abs(Q + 8.5) - .7) < .2) c *= vec3(.8, .78, .78); if (Q < -9. && e < .28) c = vec3(mix(c.rg, vec2(.4), .5), c.b * .8); return c;
}
vec3 chao(float X, float Q, float d){
  int x = int((X + ${MX}.) * 8.), y = int((Q + ${-MZ0}.) * 8.); vec3 c = x >= 0 && x < ${MW} && y >= 0 && y < ${MH} ? texelFetch(mapa, ivec2(x, y), 0).rgb : chaoLonge(X, Q), l = amb * vec3(1.02, 1.02, 1.);
  if (d < 26. && Q > -9.) { float a = (X + ${-K9.lampada[0]}) * (X + ${-K9.lampada[0]}) + (Q + .3) * (Q + .3), e = (X - ${K9.portaC}) * (X - ${K9.portaC}) + (Q + .2) * (Q + .2), t = .95 / (1. + a * .22) + .55 / (1. + e * .4); l += t * vec3(1., .7, .3); } return c * l;
}`,
  };
  // ---------- tudo que e parede, telhado e movel ----------
  const mFora = [1, 1, 1], mTelha = [1, 1, 1], UM = { um: 1 }, PORTE = [0.42, 0.29, 0.18];
  const postes = () => { for (const x of POSTES9) P.bloco(x - 0.06, 0, -1.66, x + 0.06, 2.72, -1.54, PORTE, mFora); };
  const folhaPorta = (x, lado, a) => { const m = P.cam.z > 0.1 ? [0.62, 0.6, 0.66] : [amb[0] * 1.6, amb[1] * 1.35, amb[2] * 1.05]; P.chapa([x, 2.2, 0.12], [Math.cos(a) * 1.4 * lado, 0, Math.sin(a) * 1.4], [0, -2.2, 0], T.porta, { m }); };
  // S.semTeto = [x, z] de quem se joga: visto de cima (sistemas/proto3d.js), a casa abre. Sem telhado nem forro, e a parede que ficaria na frente dele vira um toco
  const TOCO = { um: 1, pts: [[0, 0.88], [1, 0.88], [1, 1], [0, 1]] }, corte = (x, z) => { const q = S.semTeto; return !q || (x === null ? (z - q[1]) * P.C.c : (x - q[0]) * P.C.s) > 0 ? UM : TOCO; };
  function interior() {
    const c = P.chapa, z = K9.zF, H = K9.H;
    c([-9, H, z], [18, 0, 0], [0, -H, 0], T.fundo, corte(null, z)); c([9, H, 0.2], [-18, 0, 0], [0, -H, 0], T.dentroFrente, corte(null, 0.2)); c([-8.9, H, 0], [0, 0, z], [0, -H, 0], T.lados[0], corte(-8.9)); c([8.9, H, z], [0, 0, -z], [0, -H, 0], T.lados[1], corte(8.9));
    c([-9, 0.005, z], [18, 0, 0], [0, 0, -z], T.chaoC); if (!S.semTeto) c([-9, H, 0], [18, 0, 0], [0, 0, z], T.forro);
    const [a, b, t] = K9.vao;
    K9.div.forEach((x, i) => { const k = corte(x); c([x - 0.12, H, z], [0, 0, -z], [0, -H, 0], T.div[i][0], k); c([x + 0.12, H, 0], [0, 0, z], [0, -H, 0], T.div[i][1], k); if (k !== UM) return; c([x - 0.12, t, a], [0.24, 0, 0], [0, -t, 0], [0.4, 0.29, 0.2]); c([x - 0.12, t, b], [0.24, 0, 0], [0, -t, 0], [0.3, 0.21, 0.15]); c([x - 0.12, t, a], [0.24, 0, 0], [0, 0, b - a], [0.22, 0.15, 0.1]); });
    P.bloco(-8.7, 0, 5.4, -6.8, 0.95, 6.6, { f: T.sofa, x: [0.3, 0.17, 0.16] });
    P.bloco(-4.78, 0, 5.72, -3.83, 0.5, 6.4, { f: T.mesinha, c: [0.4, 0.29, 0.2], x: [0.3, 0.21, 0.14] }); P.bloco(-4.74, 0.5, 5.78, -3.88, 1.28, 6.35, { f: T.tvCaixa, x: [0.14, 0.12, 0.14] }); c([-4.68, 1.22, 5.77], [0.62, 0, 0], [0, -0.6, 0], S.tv ? T.chiado[P.T * 15 & 3] : T.tvMorta, { um: 1, e: 1, m: S.tv ? [1, 1.05, 1.2] : undefined });
    for (const [x, h] of [[-4.5, 0.36], [-4.2, 0.42]]) P.bloco(x, 1.28, 6, x + 0.03, 1.28 + h, 6.03, [0.35, 0.35, 0.4]);
    P.bloco(-2.6, 0, 4.9, -0.5, 0.66, 6.4, { f: T.camaF, c: T.camaC, d: [0.3, 0.2, 0.18] }); P.bloco(-2.76, 0, 4.86, -2.62, 1.25, 6.45, [0.26, 0.18, 0.12]);
    P.bloco(1.1, 0, 5.72, 2.3, 2.3, 6.5, { f: T.armario[S.armario <= 0 ? 0 : S.armario < 0.4 ? 1 : S.armario < 0.8 ? 2 : S.cabide > 0.35 ? 4 : S.cabide < -0.35 ? 5 : 3], x: [0.2, 0.14, 0.09] });
    P.bloco(6, 0, 5.72, 7.1, 0.95, 6.5, { f: T.fogao, c: [0.42, 0.38, 0.33], x: [0.34, 0.2, 0.14] }); P.bloco(7.55, 0, 5.72, 8.4, 2.15, 6.5, { f: T.geladeira[S.bilhete ? 1 : 0], x: [0.3, 0.38, 0.38] });
    const [x0, z0, x1, z1, y] = K9.mesa; c([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], T.tampo); c([x0, y, z0], [x1 - x0, 0, 0], [0, -0.24, 0], T.toalha); c([x0, y, z1], [0, 0, z0 - z1], [0, -0.18, 0], [0.7, 0.55, 0.44]); c([x1, y, z1], [0, 0, z0 - z1], [0, -0.18, 0], [0.62, 0.48, 0.38]); c([x0, y, z1], [x1 - x0, 0, 0], [0, -0.18, 0], [0.55, 0.43, 0.35]);
    for (const mx of [x0 + 0.06, x1 - 0.14]) for (const mz of [z0 + 0.06, z1 - 0.14]) P.bloco(mx, 0, mz, mx + 0.08, y - 0.02, mz + 0.08, [0.36, 0.25, 0.17]);
    P.bloco(K9.lampC[0] - 0.012, 2.3, 3.44, K9.lampC[0] + 0.012, 2.9, 3.46, [0.12, 0.1, 0.09]);
  }
  function exterior() {
    const c = P.chapa, a = amb; mFora[0] = a[0]; mFora[1] = a[1]; mFora[2] = a[2]; const td = S.dia * S.dia; mTelha[0] = a[0] * (1 + td * 0.25); mTelha[1] = a[1] * (1 + td * 0.1); mTelha[2] = a[2];
    if (P.cam.z < 0.1) c([-9, 3.3, 0], [18, 0, 0], [0, -3.3, 0], T.frente, S.semTeto ? { um: 1, m: mFora, pts: TOCO.pts } : { um: 1, m: mFora });
    if (!S.semTeto) for (const [x0, y0, x1, y1] of K9.furos) { c([x0, y1, 0], [0, 0, 0.2], [0, y0 - y1, 0], [0.36, 0.26, 0.19]); c([x1, y1, 0], [0, 0, 0.2], [0, y0 - y1, 0], [0.28, 0.2, 0.15]); c([x0, y1, 0], [x1 - x0, 0, 0], [0, 0, 0.2], [0.2, 0.14, 0.1]); if (y0) c([x0, y0, 0], [x1 - x0, 0, 0], [0, 0, 0.2], [0.44, 0.33, 0.24]); }
    folhaPorta(-7.6, 1, S.portaA * 1.72); folhaPorta(8, -1, S.portaC * 1.72); c([-9, 0.012, 0], [18, 0, 0], [0, 0, -1.7], T.cimento, { m: mFora });
    if (S.semTeto) { galinheiro(); cercas(); return; }
    if (P.cam.y < 2.9) c([-9.4, telha9c(-1.7) - 0.03, -1.7], [18.8, 0, 0], [0, 0.6, 1.7], [0.34 * a[0], 0.24 * a[1], 0.2 * a[2]]);   // o forro da varanda
    postes(); if (dentro9c(P.cam.x, P.cam.y, P.cam.z)) { cercas(); if (S.escada) escada(S.escada); return; }
    for (const d of [1, -1]) c([-9 * d, 4.5, d > 0 ? 6.6 : 0], [0, 0, -6.6 * d], [0, -4.5, 0], T.oitao, { um: 1, m: mFora, pts: [[0.5, 0], [1, 0.256], [1, 1], [0, 1], [0, 0.256]] });
    c([-9.4, 4.5, 3.3], [18.8, 0, 0], [0, -1.75, -5], T.telha, { m: mTelha }); c([9.4, 4.5, 3.3], [-18.8, 0, 0], [0, -1.365, 3.9], T.telha, { m: [mTelha[0] * 0.8, mTelha[1] * 0.8, mTelha[2] * 0.9] });
    P.bloco(-9.4, 4.44, 3.2, 9.4, 4.56, 3.4, [0.66, 0.38, 0.27], mTelha); P.bloco(-9.4, 2.62, -1.72, 9.4, 2.74, -1.68, [0.44, 0.24, 0.17], mFora); if (P.cam.z > 6.6) c([9, 3.2, 6.68], [-18, 0, 0], [0, -3.2, 0], [0.6, 0.48, 0.36], { m: mFora });
    galinheiro();
    cercas(); if (S.escada) escada(S.escada);
  }
  function galinheiro() { const [x0, z0, x1, z1, h] = K9.galinheiro; P.bloco(x0, 0, z0, x1, h, z1, { f: T.coop, x: [0.38, 0.27, 0.18] }, mFora); P.bloco(x0 - 0.2, h, z0 - 0.3, x1 + 0.2, h + 0.12, z1 + 0.2, [0.52, 0.28, 0.2], mFora); }
  const CS = [0.4, 0.29, 0.19];
  function cercas() {
    for (let i = 0; i < 26; i++) { const z = -13 - i * 2.4, e = estrada9c(z), e2 = estrada9c(z - 2.4); for (const l of [-2.3, 2.3]) { P.bloco(e + l - 0.05, 0, z - 0.05, e + l + 0.05, 1.05, z + 0.05, CS, mFora); for (const y of [0.88, 0.5]) P.chapa([e + l, y, z], [e2 - e, 0, -2.4], [0, -0.06, 0], CS, { m: mFora }); } }
    if (P.cam.z > 8) return; for (let i = 0; i < 15; i++) { const x = -16 + i * 2.6; P.bloco(x - 0.05, 0, 9.5, x + 0.05, 1.05, 9.6, CS, mFora); } for (const y of [0.9, 0.5]) P.chapa([-16, y, 9.54], [38, 0, 0], [0, -0.07, 0], CS, { m: mFora });
  }
  const escada = E => { const u = E.u || [0.42, 0, 0], k = [E.b[0] - E.t[0], E.b[1] - E.t[1], E.b[2] - E.t[2]]; P.chapa([E.t[0] - u[0] / 2, E.t[1] - u[1] / 2, E.t[2] - u[2] / 2], u, k, T.escada, { m: [mFora[0] * 1.25, mFora[1] * 1.2, mFora[2]] }); };
  const ARV = [[-15, -4, 0, 5.2], [-13, 9, 1, 6], [18.5, 6, 2, 5.5], [21, -4, 0, 5], [-19, -16, 1, 5.6], [-4, 13, 2, 6.4], [8, 14, 0, 6], [-15, -34, 1, 5], [26, -30, 2, 6], [-22, -48, 0, 6], [14, -52, 1, 5], [-20, -70, 2, 6], [30, -66, 0, 6], [-34, -80, 1, 7], [18, -95, 2, 6], [-14, -110, 0, 7], [40, -120, 1, 8]];
  const MATO = [...Array(110)].map((_, i) => [h2(i, 50) * 60 - 28, h2(i, 51) * 66 - 54, 0.3 + h2(i, 52) * 0.35]).filter(([x, z]) => !(x > -10 && x < 16 && z > -11.5) && !(x > -9 && x < 3 && z < -12.5 && z > -19.5) && !(z < -9 && Math.abs(x - estrada9c(z)) < 1.8));
  const TRIGO = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) TRIGO.push([-6.4 + i * 0.54 + (j % 2) * 0.27 + h2(i + j * 17, 66) * 0.16, -13.6 - j * 0.6, 0.92 + h2(i + j * 17, 67) * 0.2, (i + j * 5) % 2]);
  S.coisas = () => {
    const c = P.cam, casaDentro = dentro9c(c.x, c.y, c.z), k = S.dia, d = sm(k);
    amb[0] = mix(0.4, 1.02, d); amb[1] = mix(0.41, 0.84, d); amb[2] = mix(0.62, 0.72, d); P.nevoa[0] = mix(0.24, 0.86, d); P.nevoa[1] = mix(0.2, 0.64, d); P.nevoa[2] = mix(0.34, 0.5, d); P.nevoa[3] = mix(0.0005, 0.00016, d); solEl = mix(-0.075, 0.115, cl((k - 0.45) / 0.55));
    S.faisca = 0.55 + 0.45 * Math.abs(Math.sin(P.T * 23) * Math.sin(P.T * 7)); if (casaDentro || S.semTeto || (c.y < 2.9 && c.z < 0.2 && c.z > -15.5)) interior(); exterior();
  };
  S.figuras = () => {
    const c = P.cam, casaDentro = dentro9c(c.x, c.y, c.z), T_ = P.T, [lx, ly, lz] = K9.lampada, Q = P.PXU;
    if (casaDentro || S.semTeto || (c.z > -8 && c.y < 2.9)) {
      if (!S.semPrato) P.poe('prato' + Math.round(S.pano * 3), 0, 5.3, K9.mesa[4] - 0.06, 3.42, 34 * Q * 0.62, { sombra: 0, luz: 0.8 }); P.poe('chaleira', 0, 6.75, 0.95, 6, 16 * Q, { sombra: 0 }); if (S.naMesa) P.poe('bilhetinho', 0, 5.83, K9.mesa[4] - 0.02, 3.6, 6 * Q, { sombra: 0 });
      P.poe('lampadinha', 0, K9.lampC[0], 2.02, K9.lampC[2], 14 * Q, { sombra: 0, brilha: 1 }); if (!S.semBrilhoCozinha && (c.x > 1.5 || casaDentro)) P.brilho(K9.lampC[0], K9.lampC[1] - 0.04, K9.lampC[2], 0.95, [0.5, 0.36, 0.17], 0.55);
      if (S.tv) P.brilho(-4.37, 0.92, 5.7, 1.5, [0.2, 0.25, 0.42], 0.6 * S.faisca);
      if (casaDentro) for (let i = 0; i < 26; i++) { const f = K9.furos[i % 5], a = i * 1.7, z = 0.5 + (i * 0.71 + T_ * 0.03) % 3.4; P.ponto((f[0] + f[2]) / 2 + Math.sin(T_ * 0.21 + a) * 0.6, 1.75 - z * 0.25 + Math.sin(T_ * 0.3 + a * 2) * 0.35, z, [0.13, 0.12, 0.13], 0.008); }   // poeira na luz das janelas
    }
    if (casaDentro && Math.cos(P.C.a) > 0.35) return;   // olhando pro fundo da casa: la fora nao aparece
    P.poe('lampadinha', 0, lx, ly - 0.12, lz, 14 * Q, { sombra: 0, brilha: 1 }); P.brilho(lx, ly, lz - 0.05, 0.75, [0.62, 0.44, 0.2], 0.75 * (1 - 0.1 * Math.abs(Math.sin(T_ * 9) * Math.sin(T_ * 2.3))));
    for (let i = 0; i < 2; i++) { const a = T_ * (3.1 + i) + i * 2; P.poe('mariposa', 0, lx + Math.sin(a) * 0.17, ly + Math.cos(a * 1.7) * 0.12, lz - 0.12 - Math.cos(a) * 0.1, 2 * Q, { sombra: 0, meio: 1, brilha: 1, luz: 0.8 }); }
    for (const [x, z, n, a] of ARV) P.poe('arvore' + n, 0, x, 0, z, a, { sombra: a * 0.36, vento: 0.35 }); MATO.forEach(([x, z, a], i) => { if (Math.abs(z - c.z) < 34) P.poe('mato' + i % 2, 0, x, 0, z, a, { sombra: 0, vento: 0.5 }); });
    if (P.emPe || Math.cos(P.C.a) < 0.7) for (const [x, z, a, v] of TRIGO) P.poe('trigo' + v, 0, x, 0, z, a, { sombra: 0, vento: 0.9, luz: 0.66 + 0.1 * S.dia });
    P.poe('balde', 0, 5.75, 0, -1.2, 18 * Q); if (!S.semCarro) P.poe('carro', S.carroVel ? (S.carroX * 2.6 | 0) % 6 : S.carroVazio ? 6 : 0, S.carroX, S.carroVel ? Math.abs(Math.sin(S.carroX * 3)) * 0.03 : 0, K9.carro[1], P.A.carro.h * Q * 1.12, { flip: 1, sombra: 2 });
    if (S.carroVel) for (let i = 0; i < 9; i++) { const v = (T_ * 0.8 + i / 9) % 1, x = S.carroX + 2 + v * 2.6, z = -8.4 + (i % 3) * 0.2; P.depois(P.proj(x, 0.3, z)[2], () => { const p = P.proj(x, 0.15 + v * 0.7, z); if (p[2] > 0.3) P.clarao(p[0], p[1], P.F * (0.25 + v * 0.6) / p[2], [0.3, 0.23, 0.17], (1 - v) * 0.55); }); }   // poeira da estrada
    if (S.farol > 0) P.brilho(S.carroX - 2.05, 0.62, -8.6, 1.5, [0.95, 0.8, 0.5], 0.8 * S.farol);
    S.galinhas.forEach((q, i) => { const t = T_ + i * 1.7; P.poe('galinha', q.v ? 4 + (T_ * 7 | 0) % 2 : (t * 0.45) % 2 < 1 ? (t * 2 | 0) % 2 : 2 + (t * 5 | 0) % 2, q.x, -P.A.galinha.pe * Q, q.z, 32 * Q, { flip: q.v < 0 || (!q.v && i % 2), sombra: 0.22, piso: 0 }); });
  };
  S.luzes = () => {
    const c = P.cam, p = P.proj(c.x + Math.sin(K9.sol) * 90, c.y + solEl * 90, c.z + Math.cos(K9.sol) * 90); if (solEl > -0.03 && p[2] > 1 && !dentro9c(c.x, c.y, c.z)) { const f = cl((solEl + 0.02) * 12); P.clarao(p[0], p[1], 170, [0.42, 0.24, 0.1], f * 0.62); P.clarao(p[0], p[1], 46, [0.5, 0.36, 0.16], f * 0.6); }
    if (S.clarao > 0) P.clarao(P.W * 0.62, P.H * 0.42, 420, [1.3, 0.95, 0.6], S.clarao);
  };
  // ja manda pra placa de video as paredes e o ceu, um por vez, pra nao pesar no primeiro quadro
  const todas = x => (Array.isArray(x) ? x.flatMap(todas) : x && x.d ? [x] : []), G3 = placa3d(); if (G3) { do { G3.lugarPronto(S); yield; } while (S.placa.falta && S.placa.falta.length); for (const t of Object.values(T).flatMap(todas)) { G3.guardaParede(t); yield; } }
  S.passo = dt => { for (const q of S.galinhas) if (q.v) { q.x += q.v * dt; if (q.ate !== undefined && (q.v > 0 ? q.x > q.ate : q.x < q.ate)) q.v = 0; } };
  return S;
}
// onde a camera nao pode estar: o teste usa pra garantir que ela nunca atravessa parede, telhado ou movel
function batida9c(c) {
  const F = K9, d = 0.1;
  if (c.y < 0.15) return 'chao'; if (c.y < 2.8 && Math.abs(c.z + 1.6) < 0.2 && POSTES9.some(x => Math.abs(c.x - x) < 0.22)) return 'poste'; if (c.x > -9.4 && c.x < 9.4 && c.z > -1.75 && c.z < 7.2 && Math.abs(c.y - telha9c(c.z)) < 0.16) return 'telhado';
  const naCasa = c.x > -9 && c.x < 9; if (naCasa && c.z > -0.1 && c.z < 0.3 && c.y < 3.3 && !F.furos.some(f => c.x > f[0] + d && c.x < f[2] - d && c.y > f[1] + (f[1] ? d : 0) && c.y < f[3] - d)) return 'parede da frente';
  if (naCasa && Math.abs(c.z - 6.6) < 0.15 && c.y < 3.3) return 'parede do fundo'; if (naCasa && c.z > 0.2 && c.z < 6.6 && Math.abs(c.y - 2.9) < 0.1) return 'forro'; if (Math.abs(Math.abs(c.x) - 9) < 0.12 && c.z > 0 && c.z < 6.6 && c.y < 3.3) return 'parede do lado';
  if (c.z > 0 && c.z < 6.6 && c.y < 2.9) for (const x of F.div) if (Math.abs(c.x - x) < 0.12 + d && (c.z < F.vao[0] + d || c.z > F.vao[1] - d || c.y > F.vao[2] - d)) return 'divisoria';
  for (const [n, x0, y0, z0, x1, y1, z1] of [['sofa', -8.7, 0, 5.4, -6.8, 0.95, 6.6], ['tv', -4.78, 0, 5.72, -3.83, 1.28, 6.4], ['cama', -2.76, 0, 4.86, -0.5, 0.7, 6.4], ['armario', 1.1, 0, 5.72, 2.3, 2.3, 6.5], ['fogao', 6, 0, 5.72, 7.1, 0.95, 6.5], ['geladeira', 7.55, 0, 5.72, 8.4, 2.15, 6.5], ['mesa', 4.6, 0.6, 3, 6, 0.82, 3.9], ['galinheiro', 12, 0, -2.2, 15, 1.75, -0.2]]) if (c.x > x0 - d && c.x < x1 + d && c.y > y0 - d && c.y < y1 + d && c.z > z0 - d && c.z < z1 + d) return n;
  return '';
}
