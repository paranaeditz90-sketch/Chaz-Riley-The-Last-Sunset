// MUNDO, O LUGAR: a pintura do quarteirao (planos/mundo.md). O mesmo desenho serve pra qualquer tempo: cada parte le a idade (I.idade, em
// anos depois do surto) e o que os dados mandam (I.coisas), e com isso desbota, racha, cria limo, mato e tabua. "5 anos depois" e so outro numero.
// O fundo (fachadas e chao) e pintado uma vez num canvas; o que fica na frente ou no meio das pessoas sao pecas soltas (muPecas), ordenadas pela
// profundidade (prof) junto com quem anda. Medidas: u = px a partir do comeco do quarteirao, y do mundo; as fachadas pisam em MU.pe.
const DM = DADOS.mundo.dados;
const MU = { x0: DM.rua.x0, larg: DM.rua.largura, sobra: 340, topo: -70, pe: 246, chao: 256, meioFio: 267, fundo: 352 };
const LT = {   // letras de placa, 5x7
  A: '01110 10001 10001 11111 10001 10001 10001', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111',
  B: '11110 10001 10001 11110 10001 10001 11110', G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111', U: '10001 10001 10001 10001 10001 10001 01110', X: '10001 10001 01010 00100 01010 10001 10001', Z: '11111 00001 00010 00100 01000 10000 11111',
  I: '111 010 010 010 010 010 111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', '1': '010 110 010 010 010 010 111', '7': '11111 00001 00010 00100 00100 01000 01000', ' ': '000 000 000 000 000 000 000' };
function letreiro(g, txt, x, y, k, cor, sem) {   // sem: quais letras ja cairam
  [...txt].forEach((ch, i) => { const L = LT[ch].split(' '); if (!(sem || []).includes(i)) L.forEach((lin, j) => [...lin].forEach((c, n) => { if (c === '1') ret(g, x + n * k, y + j * k, k, k, cor); })); x += (L[0].length + 1) * k; });
  return x;
}
const larguraLt = (txt, k) => [...txt].reduce((s, ch) => s + (LT[ch].split(' ')[0].length + 1) * k, -k);
const VERDES = ['#22402c', '#335c36', '#4c7e40', '#74a24c'];

// pincel com o tempo dentro: r, p, d ja saem desbotados; os de nome "v" saem na cor pura (planta, luz)
function muPincel(F, I) {
  const n = I.idade, cache = {}, C = c => n && c[0] === '#' ? cache[c] || (cache[c] = misturar(misturar(c, '#77705f', Math.min(.42, .16 + n * .045)), '#1b1826', .1 + n * .012)) : c, g = F.g;
  const P = {
    F, g, I, n, C, h: (a, b, s) => hash(Math.round(a), Math.round(b), s),
    r: (x, y, l, a, c) => F.r(x, y, l, a, C(c)), p: (pts, c) => F.p(pts, C(c)), d: (x, y, r, c) => F.d(x, y, r, C(c)), t: (x, y, l, c) => F.trama(x, y, l, C(c)),
    rv: (x, y, l, a, c) => F.r(x, y, l, a, c), pv: (pts, c) => F.p(pts, c), dv: (x, y, r, c) => F.d(x, y, r, c),
    deg: (x, y, l, a, cores) => { g.save(); degradePx(g, x, y, l, a, cores.map(C)); g.restore(); },
    // parede rebocada: claro em cima, sujeira subindo do chao, grao, quina escura
    parede(x, y, l, a, c, s) {
      const cl = misturar(c, '#fff4dc', .16), es = misturar(c, '#2a1c3a', .2), fu = misturar(c, '#2a1c3a', .38); P.r(x, y, l, a, c); P.r(x, y, l, 1, cl);
      for (let i = 0; i < l * a / 95; i++) P.r(x + Math.floor(P.h(i, s, 1) * (l - 3)), y + Math.floor(P.h(i, s, 2) * a), 1 + Math.floor(P.h(i, s, 3) * 3), 1, P.h(i, s, 4) < .5 ? cl : es);
      const alto = 12 + n * 5; for (let j = 0; j < alto; j += 1) { const f = 1 - j / alto; for (let i = (j & 1); i < l; i += 2) if (P.h(x + i, y + a - j, s) < f * (.5 + n * .1)) P.r(x + i, y + a - 1 - j, 1, 1, f > .7 ? fu : es); }
      P.r(x + l - 3, y, 3, a, es); P.t(x + l - 4, y, 0, es);
      if (n) {   // agua escorrida, reboco caido com tijolo a mostra, rachadura
        for (let i = 0; i < l / 46; i++) { const xx = x + 4 + Math.floor(P.h(i, s, 11) * (l - 10)), h = Math.floor(a * (.25 + P.h(i, s, 12) * .5)); for (let j = 0; j < h; j++) if (P.h(xx, j, s) > j / h * .8) P.r(xx + (j > h * .6 ? 1 : 0), y + j, 2, 1, es); }
        for (let i = 0; i < Math.floor(l / 100 * (.7 + n * .16)); i++) P.buraco(x + 8 + P.h(i, s, 21) * (l - 34), y + a * .3 + P.h(i, s, 22) * a * .45, 9 + P.h(i, s, 23) * 9, 5 + P.h(i, s, 24) * 5, s + i);
        for (let i = 0; i < Math.floor(l / 80 * (.6 + n * .15)); i++) P.racha(x + 6 + P.h(i, s, 31) * (l - 12), y + P.h(i, s, 32) * a * .4, 18 + P.h(i, s, 33) * a * .4, s + i * 7);
      }
    },
    racha(x, y, l, s) { let xx = x; for (let j = 0; j < l; j++) { xx += Math.round((P.h(j, s, 5) - .5) * 2.2); P.r(Math.round(xx), Math.round(y + j), 1, 1, '#2c2436'); if (P.h(j, s, 6) > .9) for (let i = 1; i < 6; i++) P.r(Math.round(xx + i * (P.h(j, s, 7) > .5 ? 1 : -1)), Math.round(y + j + i * .6), 1, 1, '#3c3244'); } },
    buraco(x, y, rx, ry, s) { x = Math.round(x); y = Math.round(y); for (let j = -Math.round(ry); j <= ry; j++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry))) + (P.h(j, s, 9) - .5) * 5); if (m < 1) continue; P.r(x - m, y + j, m * 2, 1, '#8c4a38'); if ((j + 90) % 4 === 0) P.r(x - m, y + j, m * 2, 1, '#54303a'); else for (let i = ((j + 90) >> 2) % 2 * 5 - m; i < m; i += 10) P.r(x + i, y + j, 1, 1, '#54303a'); P.r(x - m, y + j, 1, 1, '#4a3040'); } },
    // janela: moldura, vidro com o ceu refletido (ou quebrado), peitoril
    janela(x, y, l, a, o) {
      o = o || {}; const q = n && P.h(x, y, 41) < .3 + n * .1, tab = n && !q && P.h(x, y, 42) < .25; P.r(x - 2, y - 2, l + 4, a + 4, o.moldura || '#e8dfcc'); P.r(x - 2, y - 2, l + 4, 1, '#fff8e8'); P.rv(x, y, l, a, '#1d1b2c');
      if (!q) { P.deg(x, y, l, a, o.tons || ['#7fa3c4', '#56749c', '#3a4c74']); g.globalAlpha = .35; P.pv([[x + l * .3, y], [x + l * .5, y], [x + l * .2, y + a], [x, y + a]], '#dff0ff'); g.globalAlpha = 1; }
      else { for (let i = 0; i < l; i++) { const h = Math.floor(P.h(i >> 1, x, 43) * 5), b = Math.floor(P.h(i >> 1, x, 44) * 6); P.rv(x + i, y, 1, h, '#5d7894'); P.rv(x + i, y + a - b, 1, b, '#5d7894'); } }
      if (o.cortina && !q) { P.r(x, y, Math.round(l * .3), a, o.cortina); P.r(x + l - Math.round(l * .22), y, Math.round(l * .22), a, o.cortina); for (let i = 1; i < l * .3; i += 3) P.r(x + i, y, 1, a, misturar(o.cortina, '#1a1030', .25)); }
      P.r(x + (l >> 1), y, 1, a, o.moldura || '#e8dfcc'); if (a > 20) P.r(x, y + Math.round(a * .36), l, 1, o.moldura || '#e8dfcc'); P.r(x - 4, y + a + 2, l + 8, 3, '#cfc4ae'); P.r(x - 4, y + a + 2, l + 8, 1, '#f2ead6'); P.r(x - 3, y + a + 5, l + 6, 1, '#6a5a66');
      if (tab) P.tabuas(x - 3, y, l + 6, a, x);
    },
    tabuas(x, y, l, a, s) { const m = Math.max(2, Math.floor(a / 14)); for (let i = 0; i < m; i++) { const yy = y + 2 + i * (a / m) + P.h(i, s, 51) * 3, t = (P.h(i, s, 52) - .5) * 7; P.pv([[x - 2, yy - t / 2], [x + l + 2, yy + t / 2], [x + l + 2, yy + 7 + t / 2], [x - 2, yy + 7 - t / 2]], ['#7d5c3e', '#6b4d34', '#8b6a48'][i % 3]); P.pv([[x - 2, yy - t / 2], [x + l + 2, yy + t / 2], [x + l + 2, yy + 1.4 + t / 2], [x - 2, yy + 1.4 - t / 2]], '#a5835c'); P.pv([[x - 2, yy + 6 - t / 2], [x + l + 2, yy + 6 + t / 2], [x + l + 2, yy + 7.4 + t / 2], [x - 2, yy + 7.4 - t / 2]], '#3a2836'); for (const xx of [x + 1, x + l - 2]) P.rv(xx, Math.round(yy + 3), 1, 1, '#2a1e2a'); } },
    // folhagem: tufos em quatro verdes, sombra embaixo e luz em cima
    tufo(x, y, r, s) { const v = VERDES; for (let k = 0; k < 4; k++) { const m = Math.round(r * (5 - k) * 1.3); for (let i = 0; i < m; i++) { const a = P.h(i, s, 60 + k) * 6.28, d = Math.sqrt(P.h(i, s, 70 + k)) * r * (1 - k * .13), xx = Math.round(x + Math.cos(a) * d - k * .3), yy = Math.round(y + Math.sin(a) * d * .72 - k * r * .16); P.rv(xx, yy, k < 2 ? 3 : 2, k < 2 ? 2 : 1, v[k]); } } },
    hera(x, y, l, a, s, forca) { const m = Math.round(l * a / 210 * forca); for (let i = 0; i < m; i++) { const xx = x + P.h(i, s, 81) * l, k = P.h(i, s, 82); P.tufo(xx, y + k * k * a * (0.5 + .5 * P.h(Math.floor(xx / 14), s, 83)), 4 + P.h(i, s, 84) * 4, s * 31 + i); } for (let i = 0; i < l / 9; i++) { const xx = Math.round(x + P.h(i, s, 85) * l), h = Math.round(a * (.3 + P.h(i, s, 86) * .7)); for (let j = 0; j < h; j++) { P.rv(xx + Math.round(Math.sin(j * .24 + i)), y + j, 1, 1, VERDES[1]); if (j % 3 === 0) P.rv(xx + Math.round(Math.sin(j * .24 + i)) + (j % 2 ? 1 : -2), y + j, 2, 1, VERDES[2 + (j + i) % 2]); } } },
    capim(x, y, l, alto, s, dens) { for (let i = 0; i < l * (dens || .5); i++) { const xx = x + P.h(i, s, 91) * l, h = alto * (.35 + P.h(i, s, 92) * .65), t = (P.h(i, s, 93) - .5) * 5, c = VERDES[1 + Math.floor(P.h(i, s, 94) * 3)]; for (let j = 0; j < h; j++) P.rv(Math.round(xx + t * (j / h) * (j / h)), Math.round(y - j), 1, 1, j > h * .7 && P.h(i, s, 95) > .5 ? '#a9ad5c' : c); } },
    entulho(x, y, l, s) { for (let i = 0; i < l / 5; i++) { const xx = Math.round(x + P.h(i, s, 101) * l), w = 2 + Math.floor(P.h(i, s, 102) * 5), c = ['#8d8478', '#6c645e', '#9a5644', '#54505a'][Math.floor(P.h(i, s, 103) * 4)], yy = Math.round(y + (P.h(i, s, 104) - .5) * 6); P.rv(xx, yy - (w >> 1), w, (w >> 1) + 1, c); P.rv(xx, yy - (w >> 1), w, 1, misturar(c, '#ffffff', .25)); P.rv(xx, yy + 1, w, 1, '#2c2834'); } },
    sombra(x, y, l, a, f) { g.fillStyle = 'rgba(28,18,48,' + f + ')'; g.fillRect(x, y, l, a); }
  };
  return P;
}

// ---------- o chao ----------
function muChao(P) {
  const A = -MU.sobra, L = MU.larg + MU.sobra * 2, y0 = MU.pe, mf = MU.meioFio, n = P.n;
  P.r(A, y0, L, mf - y0, '#a59c9c'); P.r(A, y0, L, 1, '#6e6470'); P.t(A, y0 + 1, L, '#8a8088'); P.t(A, y0 + 2, L, '#968c90');
  for (let x = A; x < A + L; x += 26) { P.r(x, y0 + 2, 1, 8, '#8b8288'); P.r(x + 13 - 3, y0 + 10, 1, mf - y0 - 10, '#8b8288'); P.r(x + 1, y0 + 2, 1, 8, '#b9b0ac'); }
  P.r(A, y0 + 9, L, 1, '#8b8288'); P.r(A, y0 + 10, L, 1, '#b9b0ac');
  for (let i = 0; i < L / 5; i++) P.r(A + P.h(i, 1, 200) * L, y0 + 2 + P.h(i, 2, 200) * (mf - y0 - 3), 1 + P.h(i, 3, 200) * 3, 1, P.h(i, 4, 200) < .5 ? '#978e92' : '#b2a9a6');
  { const [a, b] = [DM.rua.praca[0], DM.rua.praca[1]];   // a pracinha e de pedra portuguesa, em onda
    for (let x = a; x < b; x++) for (let y = y0 + 1; y < mf; y++) { const o = Math.sin(x * .16 + (y - y0) * .22) * 3 + (y - y0) * .9, e = ((o % 9) + 9) % 9 < 4.4; P.r(x, y, 1, 1, e ? (P.h(x, y, 5) < .18 ? '#6a606c' : '#5e5462') : (P.h(x, y, 5) < .2 ? '#b4aaa6' : '#c6bcb2')); } }
  P.r(A, mf, L, 1, '#cfc6be'); P.r(A, mf + 1, L, 4, '#8a8086'); P.r(A, mf + 4, L, 1, '#4c434e'); for (let x = A; x < A + L; x += 40) P.r(x, mf + 1, 1, 3, '#6a606a');
  P.deg(A, mf + 5, L, MU.fundo - mf - 5, ['#3c3743', '#48424d', '#514a55', '#575059']); P.r(A, mf + 5, L, 2, '#2f2a37');
  for (let i = 0; i < L / 2; i++) { const y = mf + 7 + P.h(i, 6, 200) * 78; P.r(A + P.h(i, 5, 200) * L, y, 1 + P.h(i, 7, 200) * 2, 1, P.h(i, 8, 200) < .5 ? '#3a3440' : '#645c66'); }
  for (let x = A; x < A + L; x += 62) if (!n || P.h(x, 1, 201) > .3) { P.r(x, 312, 34, 3, '#c9b46a'); P.r(x, 312, 34, 1, '#e2d08a'); if (n) for (let i = 0; i < 9; i++) P.r(x + P.h(i, x, 202) * 32, 312 + P.h(i, x, 203) * 3, 3, 1, '#4e4752'); }
  for (const c of [[-26, 8], [MU.larg - 36, 8]]) for (let k = 0; k < 5; k++) { P.r(c[0] + k * 13, mf + 6, 7, 70, '#c9c2bc'); for (let i = 0; i < 16 + n * 8; i++) P.r(c[0] + k * 13 + P.h(i, k, 204) * 6, mf + 6 + P.h(i, k + 9, 204) * 68, 2, 1, '#5a525c'); }   // faixa de pedestre nas duas esquinas
  for (const [x, l] of [[250, 60], [905, 46], [1500, 80]]) { P.p([[x, 292], [x + l * .3, 288], [x + l, 290], [x + l + 8, 298], [x + l * .6, 303], [x + 4, 300]], '#3d3743'); P.p([[x + 3, 292], [x + l * .3, 289.4], [x + l, 291], [x + l, 292.4], [x + 5, 293.4]], '#635b66'); }   // remendo no asfalto
  for (const x of [700, 1700]) { P.d(x, 284, 0, '#2a2632'); for (let j = -3; j <= 3; j++) { const m = Math.round(9 * Math.sqrt(1 - j * j / 12.6)); P.r(x - m, 284 + j, m * 2, 1, j < 0 ? '#6c6470' : '#5a525e'); if (j % 2) P.t(x - m + 2, 284 + j, m * 2 - 4, '#3a3440'); } }   // bueiro
  if (n) {   // mato na junta, no meio-fio e nas rachas do asfalto; folha seca; mancha
    for (let i = 0; i < L / 60; i++) P.racha(A + P.h(i, 1, 210) * L, mf + 8 + P.h(i, 2, 210) * 30, 16 + P.h(i, 3, 210) * 26, i + 300);
    for (let x = A; x < A + L; x += 13) if (P.h(x, 1, 211) < .3 + n * .08) P.capim(x, y0 + 10 + (P.h(x, 2, 211) > .5 ? 0 : mf - y0 - 8), 7, 3 + n * 1.1 * P.h(x, 3, 211), x, .9);
    for (let x = A; x < A + L; x += 34) if (P.h(x, 4, 211) < .2 + n * .07) P.capim(x, mf + 6, 24, 5 + n * 1.5, x + 5, .8);
    for (let i = 0; i < L / 90 * (n / 3); i++) { const x = A + P.h(i, 5, 212) * L, y = 284 + P.h(i, 6, 212) * 44; P.capim(x, y, 14, 4 + n, i + 700, .9); }
    for (let i = 0; i < L / 7; i++) P.rv(A + P.h(i, 7, 213) * L, y0 + 3 + P.h(i, 8, 213) * 70, 2, 1, ['#8a6a3a', '#a07a3e', '#6a4a34'][i % 3]);
  }
}

// ---------- as casas de fora do quarteirao e as esquinas ----------
function muCasa(P, x, l, alto, cor, porta, s) {
  const y = MU.pe - alto; P.parede(x, y, l, alto, cor, s); P.r(x, MU.pe - 14, l, 14, misturar(cor, '#3a2c44', .35)); P.p([[x - 5, y + 2], [x + 6, y - 14], [x + l - 6, y - 14], [x + l + 5, y + 2]], '#a8583e'); for (let i = 0; i < l; i += 5) { P.r(x + i, y - 12, 1, 13, '#7c3d32'); P.r(x + i + 1, y - 12, 1, 13, '#c27654'); } P.r(x - 5, y + 1, l + 10, 2, '#6a3430');
  P.janela(x + 14, y + 26, 26, 28, { cortina: '#d8a0a0' }); P.janela(x + l - 42, y + 26, 26, 28, { cortina: '#c0c8a0' }); const px_ = x + (l >> 1) - 11; P.r(px_ - 2, MU.pe - 62, 26, 62, '#e8dfcc'); P.r(px_, MU.pe - 60, 22, 60, porta); P.r(px_, MU.pe - 60, 22, 1, misturar(porta, '#ffffff', .3)); for (const yy of [54, 28]) { P.r(px_ + 3, MU.pe - yy, 16, 20, misturar(porta, '#1a1030', .25)); P.r(px_ + 4, MU.pe - yy + 1, 14, 1, misturar(porta, '#1a1030', .45)); } P.rv(px_ + 18, MU.pe - 32, 2, 2, '#e2c060');
  if (P.n) P.hera(x, y - 8, l, alto * .7, s, .5 + P.n * .08);
}
function muEsquina(P, x, l) {   // a rua que sai pro fundo: some num ponto, com casa e poste diminuindo
  const y = MU.pe, m = x + l / 2, hz = 216; P.r(x - 6, 200, l + 12, y - 198, '#9aa4ac'); P.r(m - 8, 208, 16, 8, '#b8c4cc');
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const a = .4 + k * .2, w = 6 + k * 4, d = 9 + k * 8, xx = m + s * d - (s < 0 ? w : 0), h = 20 + k * 11, c = ['#b07a6a', '#7f93a0', '#c0a878', '#a88494'][(k + (s > 0 ? 1 : 0)) % 4]; P.r(xx, y - 26 - h * .75 + k * 3, w, h * .75 + 26, misturar(c, '#9aa8bc', .5 - k * .13)); P.r(xx, y - 26 - h * .75 + k * 3, w, 2, misturar(c, '#5a3a4a', .45)); P.r(xx + w * .3, y - 20 - h * .5 + k * 3, Math.max(2, w * .3), 5 + k * 2, '#4a5474'); }
  P.p([[x, y + 21], [m - 7, hz], [m - 10, hz], [x - 14, y], [x - 14, y + 21]], '#968c90'); P.p([[x + l, y + 21], [m + 7, hz], [m + 10, hz], [x + l + 14, y], [x + l + 14, y + 21]], '#8a8088'); P.p([[x, y + 21], [m - 7, hz], [m + 7, hz], [x + l, y + 21]], '#524b56');
  for (let k = 0; k < 4; k++) { const t = k / 4, yy = hz + (y + 14 - hz) * t * t; P.r(m - 1, yy, 1 + t * 2, 2 + t * 5, '#c9b46a'); }
  if (P.n) { P.capim(x + 4, y + 18, l - 8, 9 + P.n * 2, x + 41, .5); }
}

// ---------- padaria ----------
function muPadaria(P) {
  const [x, x1] = DM.rua.padaria, l = x1 - x, y = 138, pe = MU.pe, n = P.n; P.parede(x, y, l, pe - y, '#d99a4c', 7);
  P.r(x - 3, y - 6, l + 6, 7, '#f0dcb0'); P.r(x - 3, y - 6, l + 6, 1, '#fff6dc'); P.r(x - 3, y, l + 6, 1, '#8a5a3c'); P.sombra(x, y + 1, l, 3, .2);
  // azulejo azul e branco embaixo
  for (let yy = 214; yy < pe; yy += 8) for (let xx = x; xx < x1; xx += 8) { const f = n && P.h(xx, yy, 301) < .06 + n * .04; if (f) { P.r(xx, yy, 8, 8, '#a89078'); continue; } P.r(xx, yy, 8, 8, '#d2dce2'); P.r(xx, yy, 7, 7, '#ecf0ee'); P.r(xx + 3, yy + 1, 1, 5, '#6d8fc0'); P.r(xx + 1, yy + 3, 5, 1, '#6d8fc0'); P.r(xx + 3, yy + 3, 1, 1, '#e8b84a'); } P.r(x, 212, l, 2, '#5a78ac'); P.r(x, 212, l, 1, '#8fb0dc');
  // caixa d'agua azul, antena, telhado
  P.r(x + 186, y - 8, 34, 3, '#6a5a5a'); P.p([[x + 189, y - 8], [x + 186, y - 26], [x + 220, y - 26], [x + 217, y - 8]], '#2f6fb0'); P.r(x + 185, y - 29, 36, 4, '#3f86cc'); P.r(x + 185, y - 29, 36, 1, '#8cc0ee'); P.r(x + 191, y - 24, 3, 15, '#5a9ad8'); P.r(x + 211, y - 24, 5, 16, '#23558c'); for (const [a, b, c] of [[40, 30, 1], [36, 24, 9], [38, 18, 5]]) P.r(x + a, y - b, c, c === 1 ? 24 : 1, '#8a8690');
  // letreiro
  P.r(x + 18, y + 6, 128, 22, '#7a2c22'); P.r(x + 19, y + 7, 126, 20, '#b8402c'); P.r(x + 19, y + 7, 126, 1, '#e07a58'); P.r(x + 19, y + 25, 126, 2, '#8c2c22'); letreiro(P.g, 'PADARIA', x + 41, y + 11, 2, P.C('#5a1a18'), n ? [2, 5] : []); letreiro(P.g, 'PADARIA', x + 40, y + 10, 2, P.C('#fff0c4'), n ? [2, 5] : []); P.p([[x + 24, y + 19], [x + 28, y + 11, x + 36, y + 17], [x + 34, y + 22, x + 24, y + 19]], '#f0b860');
  // vitrine
  const vx = x + 18, vl = 112, vy = 176, va = 46; P.r(vx - 3, vy - 3, vl + 6, va + 8, '#5a3a30'); P.r(vx - 3, vy - 3, vl + 6, 1, '#94684e');
  if (n) { P.deg(vx, vy, vl, va, ['#1c1a26', '#262230', '#2c2630']); for (let i = 0; i < 5; i++) P.r(vx + 8 + i * 22, vy + 26, 14, 1, '#4a3e40'); P.tabuas(vx - 2, vy - 1, vl + 4, va, 333); }
  else {
    P.deg(vx, vy, vl, va, ['#ffe0a0', '#f8c878', '#e0a058', '#b87840']); P.r(vx, vy, vl, 2, '#fff8dc');
    for (const [yy, k] of [[vy + 15, 0], [vy + 28, 1], [vy + 41, 2]]) { P.r(vx, yy, vl, 2, '#8a5a34'); P.r(vx, yy, vl, 1, '#c08a54'); for (let i = 0; i < 9 - k; i++) { const xx = vx + 5 + i * (12 + k * 1.4), t = Math.floor(P.h(i, k, 311) * 4), c = ['#d98f3c', '#e8a850', '#c47a30', '#f2c878'][t]; if (t === 3) { P.dv(xx + 4, yy - 4, 3, '#8a4a20'); P.dv(xx + 4, yy - 5, 3, c); P.rv(xx + 3, yy - 7, 2, 1, '#fff0c0'); } else { P.pv([[xx, yy - 1], [xx, yy - 6, xx + 4, yy - 7], [xx + 9, yy - 7, xx + 9, yy - 1]], c); P.rv(xx + 2, yy - 6, 4, 1, '#ffe0a0'); P.rv(xx + 3, yy - 4, 1, 2, '#8a4a20'); P.rv(xx + 6, yy - 4, 1, 2, '#8a4a20'); } } }
    P.g.globalAlpha = .18; for (const d of [0, 14, 60]) P.pv([[vx + 24 + d, vy], [vx + 32 + d, vy], [vx + 10 + d, vy + va], [vx + 2 + d, vy + va]], '#ffffff'); P.g.globalAlpha = 1;
  }
  P.r(vx - 5, vy + va + 4, vl + 10, 4, '#e8dcc4'); P.r(vx - 5, vy + va + 4, vl + 10, 1, '#fffaf0');
  // porta
  const px_ = x + 148; P.r(px_ - 3, 174, 46, pe - 174, '#5a3a30'); if (n) { P.rv(px_, 177, 40, pe - 177, '#1a1722'); P.tabuas(px_ - 1, 180, 42, 58, 77); P.rv(px_ + 6, 214, 28, 2, '#6a6c78'); for (let i = 0; i < 28; i += 3) P.rv(px_ + 6 + i, 213, 1, 4, '#9a9ca8'); P.rv(px_ + 17, 215, 7, 7, '#8a7038'); }
  else { P.deg(px_, 177, 40, pe - 177, ['#e8b06a', '#c88848', '#8a5636', '#5c3a30']); for (const yy of [190, 202, 214]) { P.r(px_ + 4, yy, 32, 1, '#6a4028'); for (let i = 0; i < 5; i++) P.rv(px_ + 5 + i * 6, yy - 5, 4, 5, ['#e8c088', '#c8502f', '#f0e4c8', '#6a8a4a', '#d99a3c'][(i + yy) % 5]); } P.r(px_, 228, 40, 18, '#7a4a30'); P.r(px_, 228, 40, 2, '#d8a870'); }
  P.r(px_ - 3, pe - 2, 46, 2, '#8a8088');
  // medidor, ar-condicionado, quadro com o preco (desenho, sem palavra)
  P.r(x + 206, 160, 30, 16, '#d8d4cc'); P.r(x + 206, 160, 30, 1, '#ffffff'); for (let i = 0; i < 5; i++) P.r(x + 209, 163 + i * 2, 16, 1, '#8a8690'); P.d(x + 230, 168, 3, '#5a5662'); P.r(x + 206, 176, 30, 1, '#5a5058'); P.r(x + 214, 177, 1, 34, '#8a8690');
  P.r(x + 208, 188, 30, 40, '#4a3028'); P.r(x + 210, 190, 26, 36, n ? '#3a3436' : '#28342e'); if (!n) for (let i = 0; i < 4; i++) { P.rv(x + 213, 194 + i * 8, 6, 3, ['#e8b050', '#c88848', '#f0e0c0', '#a85a3a'][i]); P.rv(x + 223, 195 + i * 8, 10 - i % 2 * 3, 1, '#d8e0d0'); }
  // toldo listrado
  const ty = 166, tx = x + 10, tl = 184; if (!n) for (let i = 0; i < tl; i++) { const c = Math.floor(i / 9) % 2 ? '#f6ecd4' : '#e8a628', b = 13 + ((i % 9) > 1 && (i % 9) < 7 ? 3 : 1); P.r(tx + i, ty, 1, b, c); P.r(tx + i, ty, 1, 1, '#fff4c8'); P.r(tx + i, ty + b - 1, 1, 1, misturar(c, '#4a2c3a', .4)); }
  else for (let i = 0; i < tl; i++) { const rasga = P.h(i >> 3, 5, 321) < .4 || i > 118, c = Math.floor(i / 9) % 2 ? '#d8ceb8' : '#c08a34'; P.r(tx + i, ty, 1, 2, '#6a5a5a'); if (!rasga) P.r(tx + i, ty + 2, 1, 6 + P.h(i, 6, 321) * 9, c); }
  P.sombra(tx, ty + 15, tl, 8, n ? .12 : .24);
  if (n) { P.hera(x + 150, y - 6, l - 150, 74, 61, .75 + n * .09); P.hera(x, y - 6, 50, 40, 62, .7 + n * .08); P.capim(x + 6, y - 5, l - 12, 6 + n, 63, .35); P.entulho(x + 20, pe + 1, 90, 64); }
}

// ---------- o predio ----------
function muPredio(P) {
  const [x, x1] = DM.rua.predio, l = x1 - x, pe = MU.pe, n = P.n, I = P.I; P.parede(x, MU.topo, l, 176 - MU.topo, '#6f9c9a', 9);
  for (const yy of [104, 40, -24]) { P.r(x, yy, l, 5, '#e6dcc2'); P.r(x, yy, l, 1, '#fff8e4'); P.r(x, yy + 5, l, 1, '#4a6a70'); }
  for (let k = 0; k < 2; k++) { P.r(x + 118 + k * 214, MU.topo, 10, 176 - MU.topo, '#82aeaa'); P.r(x + 118 + k * 214, MU.topo, 1, 176 - MU.topo, '#b0d4cc'); P.r(x + 127 + k * 214, MU.topo, 1, 176 - MU.topo, '#4c7478'); }
  P.r(x, 176, l, pe - 176, '#8c7f86'); for (let yy = 176; yy < pe; yy += 10) for (let xx = x - ((yy / 10) & 1 ? 12 : 0); xx < x1; xx += 24) { const a = Math.max(x, xx), b = Math.min(x1, xx + 23); if (b <= a) continue; const c = ['#8c7f86', '#94878c', '#83767f'][Math.floor(P.h(xx, yy, 401) * 3)]; P.r(a, yy, b - a, 9, c); P.r(a, yy, b - a, 1, '#aa9da0'); } for (let j = 0; j < 16; j++) for (let i = j & 1; i < l; i += 2) if (P.h(i, j, 402) < (1 - j / 16) * .5) P.r(x + i, pe - 1 - j, 1, 1, '#5c505e');
  P.r(x, 172, l, 5, '#e6dcc2'); P.r(x, 172, l, 1, '#fff8e4'); P.sombra(x, 177, l, 3, .22);
  // janelas do 1o ao 3o andar
  const cort = ['#e0b0a0', '#c8d0a8', '#a8b8d8', '#e8d8a0', '#d0a8c8']; let k = 0;
  for (const yy of [124, 60, -4]) for (const [i, xx] of DM.rua.janelas.entries()) { k++; P.janela(x + xx, yy, 34, 34, { cortina: P.h(k, 1, 411) < .75 ? cort[k % 5] : null }); if (P.h(k, 2, 411) < .3 && !n) { P.r(x + xx - 2, yy + 32, 38, 6, '#a85a3c'); for (let j = 0; j < 7; j++) { P.tufo(x + xx + 2 + j * 5, yy + 31, 3, k * 9 + j); P.rv(x + xx + 2 + j * 5, yy + 28 - j % 2 * 2, 2, 2, ['#e85a6a', '#f2c84a', '#e88ab0'][k % 3]); } }
    if (P.h(k, 3, 411) < .3 && (DM.rua.janelas[i + 1] || 448) - xx > 64) { P.r(x + xx + 40, yy + 16, 22, 14, '#d8d4cc'); P.r(x + xx + 40, yy + 16, 22, 1, '#fff'); for (let j = 0; j < 4; j++) P.r(x + xx + 42, yy + 19 + j * 2, 12, 1, '#8a8690'); P.r(x + xx + 43, yy + 30, 2, 4, '#5a5058'); } }
  // varal na janela do meio do 1o andar
  if (!n) { const vx = x + DM.rua.janelas[3] - 6; P.r(vx, 160, 48, 1, '#5a5662'); [['#e8e4dc', 9, 11], ['#d86a5a', 8, 9], ['#6a9ac8', 10, 12], ['#f0d070', 7, 8]].forEach(([c, a, b], i) => { P.rv(vx + 2 + i * 12, 161, a, b, c); P.rv(vx + 2 + i * 12, 161, 1, b, misturar(c, '#ffffff', .4)); P.rv(vx + 1 + a + i * 12, 162, 1, b - 1, misturar(c, '#2a1c3a', .3)); }); }
  // portaria: marquise, grade, vidro, interfone
  const px_ = x + DM.rua.portao; P.r(px_ - 5, 178, 58, pe - 178, '#5c5262'); P.r(px_ - 1, 182, 50, pe - 182, '#352f3e');
  if (n) P.deg(px_, 183, 48, pe - 183, ['#14121c', '#1c1926', '#242030']); else { P.deg(px_, 183, 48, pe - 183, ['#f0d49a', '#dcb478', '#b8885a', '#8a6248']); P.r(px_ + 4, 196, 14, 18, '#6a4632'); P.r(px_ + 5, 197, 12, 16, '#a8c8c0'); P.r(px_ + 28, 192, 16, 54, '#8a5a3c'); P.r(px_ + 30, 194, 12, 24, '#6a4430'); P.r(px_, 240, 48, 6, '#7a6a70'); }
  for (let i = 0; i < 48; i += 6) if (!(n && i > 22 && i < 44)) { P.r(px_ + i, 184, 2, 62, '#2c2836'); P.r(px_ + i, 184, 1, 62, '#6e687c'); } for (const yy of [184, 212, 243]) P.r(px_, yy, n ? 24 : 48, 2, '#2c2836'); if (n) { P.pv([[px_ + 50, 184], [px_ + 62, 188], [px_ + 62, 252], [px_ + 50, 246]], '#1d1a26'); for (let i = 0; i < 12; i += 4) P.pv([[px_ + 50 + i, 184 + i / 3], [px_ + 52 + i, 184.6 + i / 3], [px_ + 52 + i, 247 + i / 2], [px_ + 50 + i, 246 + i / 2]], '#5a5468'); }
  P.r(px_ - 12, 173, 74, 6, '#cfc4ae'); P.r(px_ - 12, 173, 74, 1, '#fff8e8'); P.r(px_ - 12, 179, 74, 1, '#4a3e4e'); P.sombra(px_ - 5, 180, 58, 6, .3);
  const ix = px_ + 57; if (!n) { P.r(ix, 206, 9, 15, '#3a3644'); P.r(ix + 1, 207, 7, 13, '#b8bcc4'); P.r(ix + 2, 208, 5, 3, '#5a5e6c'); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) P.r(ix + 2 + i * 3, 213 + j * 2, 2, 1, '#e8b84a'); } else { P.r(ix, 206, 9, 15, '#3a3644'); P.rv(ix + 3, 214, 1, 12, '#a84a3a'); P.rv(ix + 5, 212, 1, 9, '#4a7ab0'); }
  // garagem
  const gx = x + DM.rua.garagem, gl = 122; P.r(gx - 5, 178, gl + 10, pe - 178, '#5c5262'); P.r(gx - 5, 178, gl + 10, 1, '#8a8094');
  if (I.coisas.garagem === 'arrancada') {   // o portao saiu pra fora na noite em que os quatro foram embora (Cena 6)
    P.deg(gx, 182, gl, pe - 182, ['#0e0c14', '#15121c', '#1e1a26', '#2a2530']); P.r(gx + 26, 184, 9, 54, '#26222e'); for (let j = 0; j < 4; j++) P.pv([[gx + 26, 216 + j * 6], [gx + 35, 213 + j * 6], [gx + 35, 216 + j * 6], [gx + 26, 219 + j * 6]], '#6a5a2c'); P.r(gx + 88, 190, 7, 46, '#211d29'); P.pv([[gx + 8, 246], [gx + 34, 226], [gx + 84, 226], [gx + 112, 246]], '#312b37');
    P.pv([[gx, 182], [gx + 10, 182], [gx + 5, 196], [gx + 1, 204]], '#7a8894'); P.pv([[gx + gl, 182], [gx + gl - 16, 182], [gx + gl - 8, 190], [gx + gl - 3, 212]], '#6a7884'); P.rv(gx - 1, 182, 2, 64, '#8a96a0'); P.rv(gx + gl - 1, 182, 2, 64, '#4a5460');
    P.g.globalAlpha = .5; for (const d of [30, 78]) P.pv([[gx + d, 247], [gx + d + 8, 247], [gx + d + 34, 288], [gx + d + 22, 288]], '#1c1822'); P.g.globalAlpha = 1;   // borracha de pneu saindo
  } else { P.r(gx, 182, gl, pe - 182, '#8896a4'); for (let yy = 182; yy < pe; yy += 8) { P.r(gx, yy, gl, 1, '#b4c0cc'); P.r(gx, yy + 6, gl, 2, '#65727f'); } for (let i = 1; i < 4; i++) { P.r(gx + i * gl / 4, 182, 1, pe - 182, '#65727f'); P.r(gx + i * gl / 4 + 1, 182, 1, pe - 182, '#a4b0bc'); } P.r(gx + 52, 212, 18, 3, '#4a5460'); for (let i = 0; i < gl; i += 12) P.pv([[gx + i, pe], [gx + i + 6, pe - 5], [gx + i + 12, pe - 5], [gx + i + 6, pe]], '#e2b83a'); P.r(gx + gl / 2 - 3, 175, 6, 4, '#c8402f'); }
  // canteiro atras da mureta
  const [m0, m1] = DM.rua.mureta; for (let i = 0; i < 17; i++) P.tufo(x + m0 + 6 + i * ((m1 - m0 - 10) / 16), 230 - (i % 3) * 5 - n * (i % 4) * 1.6, 8 + n * .8, 500 + i); for (let i = 0; i < 6; i++) { const a = x + m0 + 10 + i * 18; P.pv([[a, 232], [a - 5, 218 - n * 2, a - 11, 214 - n * 3], [a - 3, 216, a + 1, 230]], VERDES[2]); P.pv([[a, 232], [a + 6, 216 - n * 2, a + 13, 213 - n * 3], [a + 5, 218, a + 2, 231]], VERDES[3]); }
  if (n) { P.hera(x + 4, 90, 60, 150, 71, .75 + n * .08); P.hera(x + l - 60, 60, 60, 120, 72, .7 + n * .08); P.hera(x + 150, 168, 110, 26, 73, .7); }
}

// ---------- mercado ----------
function muMercado(P) {
  const [x, x1] = DM.rua.mercado, l = x1 - x, pe = MU.pe, n = P.n, I = P.I, y = 126, [a0, a1] = DM.rua.vao; P.parede(x, y, l, pe - y, '#e4d8c0', 13); P.r(x, 226, l, pe - 226, '#b8402f'); P.r(x, 226, l, 1, '#e07a5c'); P.r(x, pe - 3, l, 3, '#7a2c2c');
  P.r(x - 4, y - 6, l + 8, 8, '#b8402f'); P.r(x - 4, y - 6, l + 8, 1, '#ea8a68'); P.r(x - 4, y + 1, l + 8, 1, '#6a2428');
  // placa
  P.r(x + 20, y + 6, l - 40, 30, '#7a2424'); P.r(x + 21, y + 7, l - 42, 28, '#c23c2c'); P.r(x + 21, y + 7, l - 42, 1, '#f08a68'); P.r(x + 21, y + 32, l - 42, 3, '#e8b83a'); const s1 = n ? [2, 5] : [], s2 = n ? [4, 9] : []; letreiro(P.g, 'MERCADO', x + 45, y + 13, 2, P.C('#5a1418'), s1); letreiro(P.g, 'MERCADO', x + 44, y + 12, 2, P.C('#fff4d8'), s1); letreiro(P.g, 'SANTO ANTONIO', x + 143, y + 13, 2, P.C('#5a1418'), s2); letreiro(P.g, 'SANTO ANTONIO', x + 142, y + 12, 2, P.C('#ffe08a'), s2);
  // por dentro
  const A = x + a0, L = a1 - a0; P.r(A - 6, 174, L + 12, pe - 174, '#5a4a52'); if (n) P.deg(A, 178, L, 58, ['#1e1a28', '#2a2432', '#362e38']); else P.deg(A, 178, L, 58, ['#f2ecdc', '#dcd2c4', '#bcb0a8']);
  P.deg(A, 234, L, 12, n ? ['#2c2632', '#3a323a'] : ['#9a8e90', '#b4a8a4']); if (!n) for (let i = 0; i < L; i += 60) { P.rv(A + 14 + i, 180, 34, 2, '#ffffff'); P.r(A + 14 + i, 182, 34, 1, '#a8a0a4'); }
  const prod = ['#c8402f', '#e8b83a', '#4a8a4a', '#4a6ab0', '#e87a3a', '#8a5aa0', '#f0ead8'];
  for (let g = 0; g < 4; g++) { const gx = A + 10 + g * 70, gl = 58; if (gx + gl > A + L) break; P.r(gx - 2, 186, gl + 4, 50, n ? '#3a323a' : '#8a8088'); for (let j = 0; j < 4; j++) { const yy = 197 + j * 12; P.r(gx, yy - 10, gl, 10, n ? '#1c1824' : '#5c5460'); for (let i = 0; i < gl - 4;) { const w = 4 + Math.floor(P.h(i, g * 9 + j, 421) * 4), h = 6 + Math.floor(P.h(i, g * 9 + j, 422) * 4), tem = n ? P.h(i, g * 7 + j, 423) < .1 : P.h(i, g * 7 + j, 423) < .93, c = prod[Math.floor(P.h(Math.floor(i / 14), g * 5 + j, 424) * 7)]; if (tem) { P.r(gx + 1 + i, yy - h, w - 1, h, c); P.r(gx + 1 + i, yy - h, w - 1, 1, misturar(c, '#ffffff', .45)); P.r(gx + 1 + i, yy - h + 3, w - 1, 1, '#f4ecdc'); } i += w; } P.r(gx - 1, yy, gl + 2, 2, n ? '#5a4e50' : '#e8dcc4'); if (!n) for (let i = 2; i < gl; i += 9) P.r(gx + i, yy, 5, 1, '#e8b83a'); } }
  if (n && I.coisas.abrigo) {   // onde eles moram: varal de lona, colchao, lampiao, a conta dos dias na parede
    P.pv([[A + 150, 178], [A + 214, 178], [A + 212, 234], [A + 152, 234]], '#5a4a58'); for (let i = 0; i < 6; i++) P.rv(A + 154 + i * 10, 180, 2, 52, i % 2 ? '#6a5868' : '#4a3c4a'); for (let g = 0; g < 8; g++) for (let i = 0; i < 5; i++) { const xx = A + 222 + g % 4 * 13 + i * 2, yy = 190 + (g >> 2) * 14; if (i < 4) P.rv(xx, yy, 1, 8, '#cfc4ae'); else for (let j = 0; j < 9; j++) P.rv(xx - j, yy + 7 - Math.floor(j * .7), 1, 1, '#cfc4ae'); }
    P.pv([[A + 218, 230], [A + 270, 230], [A + 274, 240], [A + 214, 240]], '#8a7a68'); P.rv(A + 216, 236, 58, 5, '#5a4a48'); P.pv([[A + 232, 229], [A + 270, 229], [A + 274, 238], [A + 230, 238]], '#7a4a4a'); P.rv(A + 218, 226, 12, 5, '#cfc4b4'); }
  // porta de aco enrolada (ou descida, com chapa)
  P.r(A - 4, 172, L + 8, 7, '#6a7480'); P.r(A - 4, 172, L + 8, 1, '#a8b4c0'); P.r(A - 4, 176, L + 8, 1, '#454e5a');
  if (n) for (const [d, c, ate] of I.coisas.portas || []) { P.r(A + d, 179, c, ate - 179, '#7d868e'); for (let yy = 179; yy < ate; yy += 4) { P.r(A + d, yy, c, 1, '#a8b0b4'); P.r(A + d, yy + 3, c, 1, '#525a64'); } P.r(A + d, ate - 3, c, 3, '#4a525c'); for (let i = 0; i < 20; i++) P.rv(A + d + P.h(i, d, 431) * (c - 4), 182 + P.h(i, d, 432) * (ate - 188), 3, 1, '#8a5238'); if (c > 60) { P.pv([[A + d + 12, 196], [A + d + 54, 199], [A + d + 52, 226], [A + d + 10, 222]], '#8a6a4a'); P.pv([[A + d + 12, 196], [A + d + 54, 199], [A + d + 54, 201], [A + d + 12, 198]], '#b08a62'); } }
  // parede da direita: cartaz de oferta (desenho), porta de servico
  const cx = A + L + 12; for (let i = 0; i < 3; i++) if (!n || i === 1) { const xx = cx + 2 + i * 26, c = ['#f2d04a', '#f4ecdc', '#f2d04a'][i]; P.r(xx, 184, 22, 30, '#8a7a6a'); P.r(xx, 183, 22, 30, c); P.r(xx + 2, 185, 18, 10, '#c8402f'); P.rv(xx + 7, 187, 8, 6, ['#f0c060', '#e8e4dc', '#e87a3a'][i]); for (let j = 0; j < 3; j++) P.r(xx + 3 + j * 6, 200, 4, 8, '#b83a2c'); }
  if (n) { P.hera(x + l - 74, y - 6, 74, 90, 75, .75 + n * .08); P.hera(x - 2, y - 6, 60, 40, 76, .7 + n * .08); P.capim(x + 20, y - 5, l - 60, 5 + n, 77, .3); }
}
// marquise do mercado: fica na frente de quem esta la dentro, e e onde da pra subir
function muMarquise(P, l) { P.r(0, 0, l, 7, '#cfc4b4'); P.r(0, 0, l, 1, '#fffaf0'); P.r(0, 5, l, 2, '#8a7c80'); P.r(0, 7, l, 1, '#3c3040'); if (P.n) { for (let i = 0; i < l; i += 3) if (P.h(i, 1, 441) < .3) P.rv(i, 2 + P.h(i, 2, 441) * 4, 3, 1, '#7a6a68'); P.capim(4, 1, l * .3, 6, 442, .5); P.capim(l * .75, 1, l * .22, 7, 443, .6); } }

// ---------- pracinha ----------
function muPraca(P) {
  const [x, x1] = DM.rua.praca, n = P.n, pe = MU.pe, l = x1 - x;
  for (let i = 0; i < l / 7; i++) P.tufo(x + 4 + i * 7, pe - 12 - P.h(i, 1, 451) * (4 + n * 3), 8 + n * .7, 900 + i); P.r(x, pe - 8, l, 8, '#b0a49c'); P.r(x, pe - 8, l, 1, '#dcd2c6'); P.r(x, pe - 1, l, 1, '#6a606a'); for (let i = 0; i < l; i += 30) P.r(x + i, pe - 7, 1, 6, '#8a7e84');
  if (n) P.capim(x, pe - 2, l, 14 + n * 3, 452, .6);
}
function muArvore(P, k) {   // a mangueira velha da praca. k: tamanho. Origem no pe do tronco
  const n = P.n; P.p([[-10, 0], [-6, -16, -7, -44], [-20, -74], [-14, -78], [-2, -56], [2, -84], [9, -84], [7, -52], [26, -72], [30, -68], [9, -36], [9, -14, 14, 0]], '#5c4038'); P.p([[-6, 0], [-3, -16, -4, -44], [-14, -70], [-12, -74], [-1, -52], [3, -80], [4, -80], [1, -44], [1, 0]], '#7c5a48'); for (let i = 0; i < 24; i++) P.r(-6 + P.h(i, 1, 461) * 13, -4 - P.h(i, 2, 461) * 44, 1, 3 + P.h(i, 3, 461) * 5, '#46302e');
  for (const [a, b, c] of [[-16, 3, 0], [13, 2, 1]]) P.p([[a < 0 ? -8 : 8, -5], [a, b], [a + (a < 0 ? 6 : 4), b], [a < 0 ? -3 : 4, 0]], '#5c4038');
  const copa = [[-34, -84, 25], [-8, -100, 30], [24, -92, 28], [44, -78, 20], [-48, -72, 17], [8, -74, 22], [-20, -118, 22], [18, -120, 24]]; copa.forEach(([a, b, r], i) => P.tufo(a * k, b * k, r * k * (n ? 1.12 : 1), 470 + i)); if (!n) for (let i = 0; i < 15; i++) { const c = copa[i % 8], a = P.h(i, 1, 480) * 6.28; P.dv(Math.round((c[0] + Math.cos(a) * c[2] * .6) * k), Math.round((c[1] + 6 + Math.sin(a) * c[2] * .4) * k), 2, i % 2 ? '#e8a83c' : '#d8743a'); }
  if (n) { for (let i = 0; i < 9; i++) { const xx = -46 + i * 11.6, h = 20 + P.h(i, 1, 481) * 34; for (let j = 0; j < h; j++) { P.rv(Math.round(xx + Math.sin(j * .2 + i)), -76 + j, 1, 1, VERDES[1]); if (j % 4 === 0) P.rv(Math.round(xx + Math.sin(j * .2 + i)) - 1, -76 + j, 3, 1, VERDES[2]); } } P.capim(-20, 1, 40, 12, 482, .8); }
}

// ---------- a obra que nunca acaba ----------
function muObra(P) {
  const [x, x1] = DM.rua.obra, l = x1 - x, pe = MU.pe, n = P.n; for (const yy of [196, 140, 84]) { P.r(x, yy, l, 8, '#9a928e'); P.r(x, yy, l, 1, '#c4bcb4'); P.r(x, yy + 7, l, 1, '#5a525c'); } for (const d of [2, 50, 98, l - 12]) { P.r(x + d, 60, 10, pe - 60, '#8a827f'); P.r(x + d, 60, 2, pe - 60, '#b4aca6'); P.r(x + d + 8, 60, 2, pe - 60, '#5e5660'); for (let i = 0; i < 3; i++) P.r(x + d + 1 + i * 4, 44, 1, 18, '#a8583e'); }
  P.r(x, 171, l, 25, '#c0ac98'); for (let i = 0; i < l; i += 8) for (const yy of [172, 184]) P.r(x + i, yy, 7, 11, (i / 8 + yy) % 3 ? '#a85a42' : '#94503c');   // meia parede de tijolo que parou no meio
  P.pv([[x + 60, 200], [x + 62, 200], [x + 84, 246], [x + 82, 246]], '#8a7a4a'); P.pv([[x + 84, 200], [x + 86, 200], [x + 62, 246], [x + 60, 246]], '#8a7a4a');
  for (let i = 0; i < l; i += 24) if (!n || P.h(i, 3, 492) > .3) { const c = ['#c8b08a', '#b89c74', '#d0ba96'][(i / 24) % 3], t = n ? (P.h(i, 4, 492) - .5) * 8 : 0; P.p([[x + i + t, 212], [x + i + 23 + t, 212], [x + i + 23, pe], [x + i, pe]], c); P.r(x + i + 2, 214, 19, 1, misturar(c, '#ffffff', .3)); P.r(x + i + 22, 213, 1, pe - 213, '#7a6248'); for (const yy of [220, 240]) P.r(x + i, yy, 23, 3, '#8a6c4c'); }
  P.p([[x + 34, 206], [x + 78, 206], [x + 78, 232], [x + 34, 232]], '#3a4a8a'); P.p([[x + 36, 208], [x + 76, 208], [x + 76, 230], [x + 36, 230]], '#f0ead8'); P.pv([[x + 56, 211], [x + 66, 226], [x + 46, 226]], '#e2b83a'); P.rv(x + 55, 216, 2, 5, '#1c1826'); P.rv(x + 55, 223, 2, 2, '#1c1826');   // placa de obra: so o triangulo
  if (n) { P.hera(x, 84, l, 60, 78, .5 + n * .07); P.hera(x, 140, l, 50, 79, .45 + n * .07); for (const d of [24, 76, 112]) { P.rv(x + d, 160 - n * 6, 2, 50 + n * 6, '#5c4038'); P.tufo(x + d, 156 - n * 6, 12 + n, 497 + d); } P.capim(x, pe - 1, l, 13 + n * 2, 498, .5); }
}
function muBuraco(P, l) {   // na frente, no asfalto. Antes: terra e cano; depois: agua, junco, vitoria-regia
  const n = P.n, e = (rx, ry, cy, c) => { for (let j = -ry; j <= ry; j++) { const m = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + .5)) + (P.h(j, rx, 511) - .5) * 3); P.r(l / 2 - m, cy + j, m * 2, 1, c); } }; e(l / 2 - 1, 11, 13, '#8a7a70'); e(l / 2 - 4, 9, 13, '#5c4a44');
  if (!n) { e(l / 2 - 7, 7, 14, '#3a2c30'); e(l / 2 - 12, 5, 15, '#241a24'); P.r(l * .28, 15, l * .4, 4, '#7a8088'); P.r(l * .28, 15, l * .4, 1, '#b4bac0'); P.r(l * .28, 18, l * .4, 1, '#4a4e58'); return; }
  e(l / 2 - 7, 7, 14, '#2c4a52'); e(l / 2 - 10, 5, 14, '#3a626a'); for (let i = 0; i < 9; i++) P.rv(l * .2 + P.h(i, 1, 512) * l * .6, 10 + P.h(i, 2, 512) * 8, 6 + P.h(i, 3, 512) * 10, 1, i % 2 ? '#7fa8a8' : '#547e84'); for (const [a, b] of [[.3, 13], [.42, 17], [.63, 12], [.72, 16]]) { P.rv(l * a - 5, b, 10, 3, VERDES[2]); P.rv(l * a - 4, b, 8, 1, VERDES[3]); P.rv(l * a + 2, b + 1, 3, 1, '#2c4a52'); } P.dv(l * .42, 15, 1, '#e88ab0');
}

// ---------- pecas soltas (cada uma no seu canvas, com o pe em 0,0) ----------
const muPintores = {
  mureta: (P, o) => { const l = o.l; P.r(0, -15, l, 15, '#c4b8a8'); P.r(0, -15, l, 3, '#e8dcc8'); P.r(0, -15, l, 1, '#fffaec'); P.r(0, -12, l, 1, '#8a7c7c'); P.r(0, -1, l, 1, '#5c505c'); for (let i = 14; i < l; i += 28) P.r(i, -11, 1, 10, '#a89a90'); P.r(l - 2, -15, 2, 15, '#9a8c88'); if (P.n) { P.racha(l * .7, -15, 14, 601); P.rv(l * .3, -4, 20, 2, '#5c7a44'); P.rv(l * .3 + 4, -6, 9, 2, '#6c8c4c'); P.capim(0, 0, l, 6, 602, .3); for (let i = 0; i < 5; i++) P.tufo(l * .55 + i * 8, -13 + i % 2 * 3, 4, 603 + i); } },
  mesa: P => { P.r(-2, -18, 4, 18, '#8a8e98'); P.r(-2, -18, 1, 18, '#c4c8d0'); P.r(-9, -2, 18, 2, '#5a5e6a'); P.r(-18, -21, 36, 3, '#e8e4dc'); P.r(-18, -21, 36, 1, '#ffffff'); P.r(-18, -19, 36, 1, '#a89c9c'); P.r(-17, -18, 34, 1, '#4c434e'); if (P.n) { P.capim(-12, 0, 24, 9, 611, .5); P.rv(8, -20, 7, 1, '#6a4a34'); } },
  cadeira: (P, o) => { const c = '#d8c23c', s = o.olha < 0 ? -1 : 1, X = (x, l) => s > 0 ? x : -x - l; P.r(X(-9, 3), -27, 3, 27, c); P.r(X(-9, 1), -27, 1, 27, '#f4e48a'); for (const y of [-26, -21, -16]) P.r(X(-9, 4), y, 4, 3, c); P.r(X(-8, 17), -12, 17, 3, c); P.r(X(-8, 17), -12, 17, 1, '#f4e48a'); P.r(X(-8, 17), -9, 17, 1, '#8a7420'); P.r(X(6, 2), -9, 2, 9, '#b09a28'); if (P.n) P.rv(X(-4, 6), -11, 6, 1, '#6a5a34'); },
  abrigo: P => { P.r(-48, -76, 3, 76, '#4a5a78'); P.r(-48, -76, 1, 76, '#8a9ab8'); P.r(46, -76, 3, 76, '#4a5a78'); P.r(46, -76, 1, 76, '#8a9ab8'); P.g.globalAlpha = P.n ? .16 : .22; P.rv(-45, -68, 91, 50, '#a8d0e0'); P.g.globalAlpha = P.n ? .35 : .4; P.pv([[-20, -68], [-8, -68], [-30, -18], [-42, -18]], '#e8f8ff'); P.g.globalAlpha = 1; if (P.n) { for (let i = 0; i < 16; i++) P.rv(-45 + P.h(i, 1, 621) * 88, -20 - P.h(i, 2, 621) * 6, 2, 3, '#a8d0e0'); P.pv([[-6, -68], [22, -68], [34, -40], [12, -26], [-4, -44]], 'rgba(20,16,30,.35)'); } P.p([[-56, -80], [54, -80], [57, -75], [-59, -75]], '#3a6ab0'); P.r(-56, -80, 110, 1, '#8ab4ec'); P.r(-59, -75, 116, 2, '#28487c'); if (P.n) { P.capim(-50, -79, 90, 6, 622, .4); P.capim(-46, 0, 92, 10, 623, .4); } },
  bancoPonto: P => { P.r(-30, -12, 60, 3, '#c0643c'); P.r(-30, -12, 60, 1, '#ec9a68'); P.r(-30, -9, 60, 1, '#6a3428'); for (const x of [-26, 23]) { P.r(x, -9, 3, 9, '#5a5e6a'); P.r(x, -9, 1, 9, '#9a9eaa'); } },
  placaPonto: P => { P.r(-1, -84, 3, 84, '#8a8e98'); P.r(-1, -84, 1, 84, '#c8ccd4'); P.r(-9, -92, 19, 19, '#1c3a78'); P.r(-8, -91, 17, 17, '#3a6ac0'); P.r(-8, -91, 17, 1, '#8ab4ec'); letreiro(P.g, '17', -5, -86, 1, P.C('#ffffff')); P.r(-5, -77, 11, 1, P.C('#ffffff')); if (P.n) P.rv(-6, -90, 5, 3, '#8a5238'); },
  banco: P => { for (const x of [-22, 19]) { P.r(x, -12, 3, 12, '#4a4654'); P.r(x, -28, 3, 17, '#4a4654'); P.r(x - 1, -1, 6, 1, '#2c2836'); } for (const [y, c] of [[-27, '#a8683c'], [-21, '#9a5c34'], [-13, '#b87444']]) { if (P.n && y === -21) { P.r(-25, y, 26, 4, c); continue; } P.r(-25, y, 50, 4, c); P.r(-25, y, 50, 1, '#dca070'); P.r(-25, y + 3, 50, 1, '#5c3428'); } if (P.n) P.capim(-24, 0, 48, 11, 631, .6); },
  orelhao: P => { P.r(-2, -58, 4, 58, '#5a5e6a'); P.r(-2, -58, 1, 58, '#a0a4b0'); P.p([[-15, -36], [-17, -62, -3, -68], [12, -70, 16, -50], [16, -40], [12, -36]], '#1f5fa8'); P.p([[-13, -38], [-14, -60, -2, -65], [6, -66, 9, -60], [-4, -58, -6, -38]], '#3f8ae0'); P.p([[-3, -38], [-3, -54, 6, -56], [14, -54, 14, -38]], '#1a2a48'); P.r(1, -54, 9, 13, '#c8ccd4'); P.r(2, -53, 7, 4, '#5a6a88'); for (let i = 0; i < 6; i++) P.r(3 + i % 3 * 2, -47 + (i > 2 ? 2 : 0), 1, 1, '#3a3644'); P.r(-1, -53, 3, 11, '#22202c'); P.r(-1, -53, 3, 3, '#4a4654'); if (!P.n) { P.r(0, -42, 1, 5, '#22202c'); P.r(1, -38, 4, 1, '#22202c'); } else { P.rv(0, -42, 1, 13, '#22202c'); P.rv(-2, -30, 4, 6, '#22202c'); P.hera(-16, -68, 26, 40, 641, .7); P.capim(-10, 0, 20, 10, 642, .8); } },
  banca: P => { P.r(-34, -62, 68, 62, '#2f6a4c'); P.r(-34, -62, 68, 1, '#6ab488'); P.r(31, -62, 3, 62, '#1f4a38'); P.p([[-39, -62], [-32, -72], [32, -72], [39, -62]], '#3c8460'); P.r(-39, -63, 78, 2, '#1f4a38'); P.r(-29, -56, 58, 32, '#1c1a26'); if (!P.n) { P.deg(-29, -56, 58, 32, ['#e8d8a8', '#c8a878']); const cs = ['#c8402f', '#3a6ab0', '#e8b83a', '#f0ead8', '#8a5aa0', '#4a8a4a']; for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const c = cs[Math.floor(P.h(i, j, 651) * 6)]; P.rv(-27 + i * 8, -54 + j * 10, 7, 9, c); P.rv(-27 + i * 8, -54 + j * 10, 7, 2, '#fff4dc'); P.rv(-25 + i * 8, -50 + j * 10, 3, 3, misturar(c, '#1a1030', .4)); } } else { P.tabuas(-30, -56, 60, 32, 652); } P.r(-31, -24, 62, 4, '#d8ccb4'); P.r(-31, -24, 62, 1, '#fffaec'); for (let i = -28; i < 30; i += 12) P.r(i, -18, 9, 14, '#27583f'); if (P.n) { P.hera(-36, -72, 40, 50, 653, .7); P.capim(-34, 0, 68, 12, 654, .5); for (let i = 0; i < 14; i++) P.rv(-32 + P.h(i, 1, 655) * 62, -18 + P.h(i, 2, 655) * 14, 4, 1, '#8a5238'); } },
  poste: (P, o) => { const t = P.n && o.torto ? .1 : 0, X = y => Math.round(-y * t); for (let y = -190; y < 0; y++) { P.r(X(y) - 3, y, 6, 1, '#9a928e'); P.r(X(y) - 3, y, 1, 1, '#c8c0b8'); P.r(X(y) + 2, y, 1, 1, '#645c64'); } P.r(-4, -2, 8, 2, '#5a525a'); const yb = -150; P.r(X(yb) - 3, yb, 30, 2, '#6a6470'); P.r(X(yb) + 20, yb - 1, 14, 4, '#4a4654'); if (!P.n) P.rv(X(yb) + 22, yb + 3, 10, 1, '#fff0c0'); P.r(X(-168) - 16, -168, 32, 3, '#6a5648'); for (const d of [-14, -5, 5, 13]) P.r(X(-168) + d, -171, 2, 3, '#d8d4cc'); if (o.trafo) { P.r(X(-140) - 13, -146, 10, 20, '#7a8088'); P.r(X(-140) - 13, -146, 2, 20, '#b0b6bc'); P.r(X(-140) - 14, -147, 12, 2, '#5a5e68'); } if (P.n) P.hera(-8, -96, 14, 96, 661, .8); },
  frutas: (P, o) => { const cs = o.horta ? null : ['#f2c23c', '#e8782c', '#c8342c', '#5a9a3c']; for (let k = 0; k < 4; k++) { const x = k * 22 - 44; P.r(x, -20, 21, 6, '#8a6038'); P.r(x, -20, 21, 1, '#c4925c'); P.r(x, -17, 21, 1, '#5a3c28'); P.r(x + 2, -14, 2, 14, '#6a4830'); P.r(x + 17, -14, 2, 14, '#6a4830'); P.r(x, -8, 21, 5, '#7a5432'); P.r(x, -8, 21, 1, '#b0824e'); if (cs) for (let j = 0; j < 11; j++) { const xx = x + 3 + (j % 6) * 3, yy = -22 - (j > 5 ? 3 : 0); P.dv(xx, yy, 1, misturar(cs[k], '#2a1420', .3)); P.dv(xx, yy - 1, 1, cs[k]); P.rv(xx - 1, yy - 2, 1, 1, '#fff4c8'); } else { P.rv(x + 1, -21, 19, 2, '#4a3028'); for (let j = 0; j < 6; j++) P.tufo(x + 3 + j * 3, -23, 2 + k % 2, 670 + k * 7 + j); } } },
  caixotes: P => { const cx = (x, y, c) => { P.r(x, y - 13, 20, 13, '#3a2418'); P.r(x + 1, y - 12, 18, 11, '#a87446'); P.r(x + 1, y - 12, 18, 1, '#dca872'); P.r(x + 1, y - 7, 18, 1, '#6a4428'); P.r(x + 1, y - 2, 18, 1, '#6a4428'); for (let i = 0; i < 5; i++) P.rv(x + 2 + i * 3.4, y - 15 + (i % 2), 3, 3, c); }; cx(-10, 0, '#e8782c'); cx(-9, -13, '#c8342c'); },   // o estoque de fruta, na calcada
  caixa: P => { P.r(-26, -24, 52, 24, '#b8402f'); P.r(-26, -24, 52, 1, '#ec8a68'); P.r(-28, -27, 56, 4, '#e8e4dc'); P.r(-28, -27, 56, 1, '#ffffff'); P.r(-28, -24, 56, 1, '#7a6c70'); if (!P.n) { P.r(8, -40, 14, 13, '#4a4654'); P.r(9, -39, 12, 7, '#8ad0b0'); P.r(10, -30, 10, 2, '#c8ccd4'); } P.r(-26, -6, 52, 6, '#8a2c28'); },
  geladeira: P => { P.r(-17, -64, 34, 64, P.n ? '#8a8c8c' : '#c8342c'); P.r(-17, -64, 34, 1, '#ffffff'); P.r(-17, -64, 2, 64, P.n ? '#b0b2b0' : '#f07a60'); P.r(14, -64, 3, 64, '#6a2028'); if (P.n) { P.rv(-13, -53, 26, 46, '#1c1824'); for (const y of [-40, -24]) { P.rv(-13, y, 26, 2, '#6a6c74'); P.capim(-12, y, 24, 4, 680 - y, 1.2); } P.rv(-12, -10, 24, 3, '#b8964c'); for (let i = 0; i < 20; i++) P.rv(-13 + P.h(i, 1, 681) * 24, -12 + P.h(i, 2, 681) * 4, 4, 1, i % 2 ? '#d8b86a' : '#94743a'); return; } P.r(-13, -62, 26, 7, '#fff0d8'); P.r(-9, -60, 18, 3, '#c8342c'); P.deg(-13, -53, 26, 46, ['#f4fcff', '#c8e8f4', '#9cc8dc']); for (let j = 0; j < 4; j++) { P.r(-13, -42 + j * 11, 26, 1, '#8aa4b4'); for (let i = 0; i < 6; i++) { const c = ['#c8342c', '#e8782c', '#4a8a3c', '#f2c23c'][(j + (i >> 1)) % 4]; P.rv(-12 + i * 4, -50 + j * 11, 3, 8, c); P.rv(-12 + i * 4, -50 + j * 11, 3, 1, '#ffffff'); } } P.r(11, -40, 2, 18, '#e8ecf0'); },
  cone: P => { P.r(-6, -2, 12, 2, '#a8441c'); P.p([[-4, -2], [-1, -15], [1, -15], [4, -2]], '#ee6a24'); P.r(-3, -8, 6, 3, '#fff4e4'); P.r(-1, -15, 1, 12, '#ffa468'); },
  cavalete: P => { for (const x of [-22, 18]) { P.r(x, -22, 3, 22, '#c8b08a'); P.r(x, -22, 1, 22, '#ecd8b0'); } for (let i = -26; i < 26; i++) P.r(i, -21, 1, 7, Math.floor((i + 40) / 7) % 2 ? '#f4ecdc' : '#ee6a24'); P.r(-26, -21, 52, 1, '#ffd0a0'); P.r(-26, -14, 52, 1, '#7a3a20'); },
  terra: P => { P.p([[-34, 0], [-22, -10], [-6, -18, 4, -17], [18, -12, 34, 0]], '#8a5a3e'); P.p([[-24, -4], [-14, -11], [-2, -16], [6, -15], [0, -8], [-10, -2]], '#a8744e'); for (let i = 0; i < 26; i++) P.r(-26 + P.h(i, 1, 691) * 50, -1 - P.h(i, 2, 691) * 10, 2, 1, '#5c3a30'); if (P.n) P.capim(-30, 0, 60, 14, 692, 1); },
  portaoCaido: P => { P.pv([[-64, -4], [-46, -16], [30, -13], [58, 0], [40, 5], [-30, 4]], '#2c2836'); P.p([[-62, -6], [-45, -17], [30, -14], [56, -2], [38, 3], [-30, 2]], '#8a96a0'); for (let k = 0; k < 6; k++) { const a = k / 6; P.p([[-62 + 17 * a, -6 - 11 * a], [-30 + a * 60, 2 - 16 * a], [-29 + a * 60, 3.4 - 16 * a], [-61 + 17 * a, -4.6 - 11 * a]], k % 2 ? '#5a6672' : '#b4c0c8'); } P.p([[2, -16], [14, -24], [30, -14], [16, -8]], '#a4b0b8'); P.p([[2, -16], [14, -24], [15, -23], [4, -14]], '#d8e0e4'); for (let i = 0; i < 30; i++) P.rv(-54 + P.h(i, 1, 701) * 96, -12 + P.h(i, 2, 701) * 12, 4, 1, '#8a5238'); P.capim(-50, 3, 90, 8, 702, .5); },
  barricada: (P, o) => {   // carrinho, porta, chapa, pneu e placa, amarrados. 64 px de altura: gente pula, infectado nao
    const h = 64; P.pv([[-20, 0], [-18, -h + 6], [-8, -h - 2], [9, -h + 2], [19, -h + 12], [22, 0]], '#2a2430'); P.p([[-19, 0], [-15, -h + 4], [-1, -h], [-3, 0]], '#8a5a3c'); P.p([[-17, -4], [-14, -h + 8], [-4, -h + 5], [-6, -4]], '#a87450'); P.r(-13, -h + 30, 6, 2, '#e2c060'); P.p([[-2, 0], [1, -h + 8], [17, -h + 13], [20, 0]], '#7a8890'); for (let i = 0; i < 6; i++) P.p([[0 + i * 3, 0], [2 + i * 2.6, -h + 9 + i], [3 + i * 2.6, -h + 9 + i], [1.4 + i * 3, 0]], i % 2 ? '#a8b4b8' : '#566470');
    for (const [x, y] of [[-14, -7], [13, -7], [0, -6]]) { P.dv(x, y, 7, '#17151d'); P.dv(x, y, 5, '#2c2933'); P.dv(x, y, 3, '#121018'); P.rv(x - 4, y - 5, 5, 1, '#54505e'); } P.pv([[-22, -30], [22, -38], [22, -34], [-22, -26]], '#8b6a48'); P.pv([[-22, -30], [22, -38], [22, -37], [-22, -29]], '#b8926a'); P.pv([[-20, -50], [20, -46], [20, -42], [-20, -46]], '#75573c'); for (let i = -18; i < 20; i += 6) { P.rv(i, -57 + Math.abs(i) / 5, 1, 5, '#9a9ca8'); P.rv(i - 1, -55 + Math.abs(i) / 5, 3, 1, '#c4c6d0'); } if (o.placa) { P.r(-9, -h - 8, 19, 15, '#1c3a78'); P.r(-8, -h - 7, 17, 13, '#3a6ac0'); letreiro(P.g, '17', -5, -h - 5, 1, P.C('#ffffff')); } },
  barril: P => { P.r(-11, -30, 22, 30, '#2f6fb0'); P.r(-11, -30, 5, 30, '#5a9ad8'); P.r(6, -30, 5, 30, '#23558c'); for (const y of [-30, -21, -11, -1]) P.r(-12, y, 24, 1, '#1a3c64'); P.rv(-9, -30, 18, 2, '#7fb0c0'); P.r(0, -62, 1, 32, '#4a4654'); P.p([[-22, -62], [0, -44, 22, -62], [20, -58], [0, -40], [-20, -58]], '#c8503f'); P.p([[-22, -62], [0, -46, 22, -62], [0, -52, -22, -62]], '#8a2c30'); for (const x of [-11, 0, 11]) P.r(x, -56 + Math.abs(x) * .3, 1, 8, '#5a1c24'); },   // guarda-chuva virado: junta a chuva
  horta: P => { P.r(-44, -10, 88, 10, '#e4e0d8'); P.r(-44, -10, 88, 1, '#ffffff'); P.r(-44, -3, 88, 3, '#a8a09c'); P.p([[-46, -10], [46, -10], [42, -2], [-42, -2]], '#dcd8d0'); P.r(-46, -11, 92, 2, '#fffcf4'); P.rv(-42, -12, 84, 2, '#4a3028'); for (const x of [-34, -18]) { P.rv(x, -44, 1, 34, '#a8845c'); for (let j = 0; j < 4; j++) { P.tufo(x + (j % 2 ? 3 : -3), -18 - j * 6, 5, 710 + x + j); P.dv(x + (j % 2 ? 5 : -4), -16 - j * 6, 1, j % 3 ? '#d8402c' : '#e8a83c'); } } for (let i = 0; i < 5; i++) P.tufo(2 + i * 9, -14, 5, 720 + i); },
  carrinhoGalinha: P => { P.pv([[-24, -30], [20, -30], [15, -9], [-19, -9]], 'rgba(40,34,48,.55)'); for (let i = -22; i < 20; i += 4) P.rv(i, -30, 1, 20, '#b4b8c4'); for (const y of [-30, -23, -16, -10]) P.rv(-23, y, 42, 1, '#d0d4dc'); P.rv(18, -38, 2, 14, '#8a8e9a'); P.rv(15, -39, 9, 2, '#c8402f'); P.rv(-18, -8, 34, 1, '#8a8e9a'); for (const x of [-16, 13]) P.dv(x, -2, 2, '#22202c'); for (let i = 0; i < 16; i++) P.rv(-18 + P.h(i, 1, 731) * 34, -12 + P.h(i, 2, 731) * 3, 4, 1, i % 2 ? '#d8b86a' : '#94743a'); },
  tambor: P => { P.r(-10, -24, 20, 24, '#7a4a38'); P.r(-10, -24, 4, 24, '#a86a4c'); P.r(6, -24, 4, 24, '#4c2c2c'); for (const y of [-24, -16, -8]) P.r(-11, y, 22, 1, '#3c2228'); for (let i = 0; i < 7; i++) P.dv(-6 + i % 4 * 4, -13 + (i >> 2) * 6, 0, '#1a1018'); P.rv(-7, -25, 14, 2, '#1c1218'); },
  panela: P => { P.rv(-9, -10, 18, 9, '#5a5e6a'); P.rv(-9, -10, 3, 9, '#9a9eaa'); P.rv(-11, -11, 22, 2, '#7a7e8a'); P.rv(-13, -9, 2, 3, '#3a3644'); P.rv(11, -9, 2, 3, '#3a3644'); P.rv(-7, -11, 14, 1, '#b87844'); },
  marquise: (P, o) => muMarquise(P, o.l),
  pilar: P => { P.r(-5, -72, 10, 72, '#d8ccb4'); P.r(-5, -72, 2, 72, '#fff4dc'); P.r(3, -72, 2, 72, '#94868a'); P.r(-6, -18, 12, 18, '#b8402f'); P.r(-6, -18, 12, 1, '#ec8a68'); P.r(-6, -2, 12, 2, '#6a2428'); if (P.n) P.racha(-2, -66, 34, 741); },
  buraco: (P, o) => muBuraco(P, o.l), arvore: (P, o) => muArvore(P, o.k),
  junco: P => { for (let i = 0; i < 9; i++) { const x = -12 + i * 3, h = 18 + P.h(i, 1, 751) * 14, t = (P.h(i, 2, 751) - .5) * 8; for (let j = 0; j < h; j++) P.rv(Math.round(x + t * (j / h) * (j / h)), -j, 1, 1, VERDES[1 + i % 3]); if (i % 3 === 1) P.rv(Math.round(x + t), -Math.round(h) - 5, 2, 6, '#6a4430'); } },
  moita: (P, o) => P.capim(-18, 0, 36, 13 + o.s % 3 * 5, 790 + o.s, .9),
  // a muda: o que o jogador fez no "antes" decide o que ela vira
  muda: (P, o) => { if (!P.n || o.seca) { P.rv(5, -26, 2, 26, '#a8845c'); P.rv(2, -17, 4, 1, '#c8402f'); P.rv(-6, -4, 14, 4, '#6a4430'); P.rv(-5, -5, 12, 1, '#8a5c40'); P.rv(1, -20, 1, 16, o.seca && P.n ? '#6a5a4c' : '#5c4038'); if (o.seca && P.n) { P.rv(2, -16, 3, 1, '#6a5a4c'); P.rv(-2, -12, 3, 1, '#6a5a4c'); P.capim(-10, 0, 20, 8, 761, .6); return; } const v = o.regada ? [3, 3] : [2, 2]; for (const [x, y] of [[-3, -20], [2, -23], [4, -17], [-4, -14], [1, -19]]) { P.rv(x, y, 4, 2, VERDES[v[0]]); P.rv(x, y + 2, 3, 1, VERDES[v[1] - 1]); } return; }
    const k = Math.min(1.1, .5 + P.n * .08); P.pv([[-5, 0], [-3, -40 * k], [-12, -62 * k], [-9, -64 * k], [1, -44 * k], [12, -62 * k], [14, -59 * k], [4, -34 * k], [5, 0]], '#5c4038'); P.pv([[-3, 0], [-1, -40 * k], [1, -40 * k], [0, 0]], '#7c5a48'); [[-16, -66, 18], [6, -78, 20], [18, -60, 16], [-2, -58, 16]].forEach(([a, b, r], i) => P.tufo(a * k, b * k, r * k * 1.25, 770 + i)); for (let i = 0; i < 8; i++) P.dv(Math.round((-22 + P.h(i, 1, 780) * 46) * k), Math.round((-50 - P.h(i, 2, 780) * 34) * k), 2, i % 2 ? '#f2b83c' : '#e8803a'); P.rv(9, -20, 2, 20, '#8a7050'); P.capim(-16, 1, 32, 9, 781, .7); },
};
// uma peca pronta: { cv, ax, ay }. A chave junta tudo que muda o desenho
const muFolhas = new Map();
function muPeca(tipo, I, o) {
  o = o || {}; const k = tipo + '|' + I.idade + '|' + JSON.stringify(o); let A = muFolhas.get(k); if (A) return A;
  const l = o.l || 0, F = l ? folhaV(l + 12, tipo === 'marquise' || tipo === 'buraco' ? 44 : 50, 6, tipo === 'marquise' ? 14 : tipo === 'buraco' ? 8 : 40) : tipo === 'arvore' ? folhaV(200, 200, 100, 180) : tipo === 'poste' ? folhaV(80, 210, 34, 206) : folhaV(150, 124, 75, 106);
  muPintores[tipo](muPincel(F, I), o);
  if (!['buraco', 'arvore', 'marquise', 'junco', 'moita'].includes(tipo)) F.contorno('#1e1826');
  A = { cv: F.cv, ax: F.ax, ay: F.ay }; muFolhas.set(k, A); return A;
}

// ---------- o fundo inteiro ----------
function muPintarFundo(I) { const g = muFundoAos(I); let r; do r = g.next(); while (!r.done); return r.value; }
function* muFundoAos(I) {   // em pedacos, pra quem pode esperar (sistemas/origem.js)
  const F = folhaV(MU.larg + MU.sobra * 2, MU.fundo - MU.topo, MU.sobra, -MU.topo), P = muPincel(F, I), R = DM.rua;
  muChao(P); yield; muCasa(P, -372, 116, 100, '#a8b89a', '#6a4a5a', 25); muCasa(P, -250, 118, 108, '#c88a9a', '#5a7a6a', 21); yield; muCasa(P, -128, 100, 96, '#e0c07a', '#8a4a3c', 22); muEsquina(P, -26, 78);
  P.r(296, 180, 12, 66, '#6e6270'); P.r(552, 136, 12, 110, '#5c5262'); for (const x of [-258, -134, MU.larg + 144, MU.larg + 260]) P.r(x, 170, 10, 76, '#54505e');   // o vao escuro entre uma parede e a outra
  yield; muMuro(P); muObra(P); yield; muPraca(P); muPadaria(P); yield; muPredio(P); yield; muMercado(P); yield;
  muEsquina(P, MU.larg - 52, 78); muCasa(P, MU.larg + 30, 116, 100, '#8ab0b8', '#a85a3c', 23); yield; muCasa(P, MU.larg + 150, 112, 112, '#d8a088', '#4a5a88', 24); muCasa(P, MU.larg + 268, 116, 98, '#c8b47a', '#5a7a6a', 26);
  return F.cv;
}
// o muro do ponto: alguem pintou um sol se pondo
function muMuro(P) {
  const [x, x1] = DM.rua.muro, l = x1 - x, y = 178, pe = MU.pe; P.parede(x, y, l, pe - y, '#cfc4b4', 27); const g = P.g; g.save(); g.beginPath(); g.rect(x + 8, y + 5, l - 16, pe - y - 13); g.clip(); P.deg(x + 8, y + 5, l - 16, 50, ['#5a3a7a', '#9a4a80', '#d8605c', '#f09a4c', '#f8cc6a']);
  const m = x + l * .84; for (let j = 0; j < 27; j++) { const w = Math.round(Math.sqrt(27 * 27 - (26 - j) * (26 - j))); if (j > 9 && (j - 10) % 6 < 2) continue; P.r(m - w, y + 22 + j, w * 2, 1, j < 12 ? '#fff0b0' : j < 20 ? '#ffd070' : '#ffb050'); }
  P.p([[x, pe], [x, 228], [x + 40, 220], [x + 80, 230], [x + l * .5, 226], [x + l * .7, 232], [x + l - 30, 222], [x + l, 226], [x + l, pe]], '#3a2a5a'); for (let i = 0; i < 9; i++) { const xx = x + 14 + i * (l - 30) / 8; P.r(xx, 222 - (i % 3) * 4, 9, 26, '#2c2048'); P.r(xx + 2, 226 - (i % 3) * 4, 2, 2, '#ffd070'); } g.restore();
  P.r(x, y - 3, l, 5, '#a89c94'); P.r(x, y - 3, l, 1, '#dcd2c6'); if (P.n) { for (let i = 0; i < 22; i++) P.r(x + 8 + P.h(i, 1, 801) * (l - 24), y + 6 + P.h(i, 2, 801) * 48, 3 + P.h(i, 3, 801) * 9, 2 + P.h(i, 4, 801) * 4, '#b4a99a'); P.hera(x, y - 4, l * .32, 60, 80, .8); P.hera(x + l * .8, y - 4, l * .2, 56, 81, .8); }
}

// ---------- ao longe (parallax): predios e o morro com as casinhas ----------
function muLonge(I) {
  const w = 720, h = 130, a = novoCanvas(w, h), b = novoCanvas(w, h), F = { g: a.getContext('2d') }, g = F.g, q = b.getContext('2d'), n = I.idade;
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i, 1, 901) * w), l = 18 + Math.floor(hash(i, 2, 901) * 26), alt = 26 + Math.floor(hash(i, 3, 901) * 74), c = i % 2 ? '#8f9cc0' : '#a2adcc', cai = n && hash(i, 4, 901) < .3; for (const d of [0, -w]) { if (cai) { for (let j = 0; j < l; j++) { const c2 = Math.round(alt * (.55 + .3 * hash(j >> 2, i, 902))); ret(g, x + d + j, h - c2, 1, c2, c); } } else { ret(g, x + d, h - alt, l, alt, c); ret(g, x + d, h - alt, l, 1, '#c4cce2'); ret(g, x + d + l - 3, h - alt, 3, alt, '#7c88ae'); if (hash(i, 5, 901) < .3) ret(g, x + d + (l >> 1), h - alt - 9, 1, 9, '#8f9cc0'); } for (let yy = h - alt + 5; yy < h - 4; yy += 6) for (let xx = x + d + 3; xx < x + d + l - 5; xx += 5) if (hash(xx - d, yy, 903) < .5 && !(cai && yy < h - alt * .5)) ret(g, xx, yy, 2, 3, n ? '#6f7a9e' : '#c0cae2'); } }
  for (let x = 0; x < w; x++) { const t = 2 * Math.PI * x / w, alt = Math.round(46 + 22 * Math.sin(t * 2 + .6) + 7 * Math.sin(t * 5 + 2)); ret(q, x, h - alt, 1, alt, n ? '#54755c' : '#6c8c74'); ret(q, x, h - alt, 1, 1, n ? '#7c9c70' : '#94ae8c'); if (hash(x, 1, 904) < .4) ret(q, x, h - alt + 3 + Math.floor(hash(x, 2, 904) * 30), 2, 1, n ? '#466650' : '#5c7c66'); }
  const topo = x => 46 + 22 * Math.sin(2 * Math.PI * x / w * 2 + .6) + 7 * Math.sin(2 * Math.PI * x / w * 5 + 2), casas = ['#d89a7c', '#e4c890', '#b8c4c8', '#c88a84', '#a8bc9c', '#dcd0bc'];
  for (let i = 0; i < 170; i++) { const x = Math.floor(hash(i, 1, 905) * w), k = hash(i, 2, 905); if (topo(x) < 42) continue; const y = Math.round(h - topo(x) + 7 + k * (topo(x) - 18)), l = 7 + Math.floor(hash(i, 3, 905) * 6), c = casas[i % 6]; if (n && hash(i, 5, 905) < .35) continue; ret(q, x, y, l, 8, n ? misturar(c, '#5c7460', .5) : c); ret(q, x, y, l, 1, n ? '#8a8a78' : '#f4ead8'); ret(q, x + l - 2, y, 2, 8, misturar(c, '#4a4468', .4)); ret(q, x + 2, y + 3, 2, 2, '#4a4a68'); if (l > 9) ret(q, x + 6, y + 3, 2, 2, '#4a4a68'); ret(q, x, y + 8, l, 1, '#4c5a5a'); }
  return { predios: a, morro: b, w, h };
}
