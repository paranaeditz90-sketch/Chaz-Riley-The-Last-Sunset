// VEICULOS: o desenho (pixel art por codigo) do onibus da linha 17, da ambulancia e dos carros que passam na rua.
// Como funciona: a carroceria inteira (lata, vidros, para-lamas, sombra no chao) e pintada UMA vez num canvas guardado
// (arteOnibus, arteAmbulancia, arteCarro); a cada quadro so se desenha esse canvas e o que se mexe: rodas girando
// (24 quadros prontos por tamanho), folhas da porta, luz de freio, giroflex e farol.
// So desenha: quem mexe no x dos veiculos e cena.js (onibus da Cena 1), cena2.js (rua) e vida.js (carros).
// Medida das coisas: x cresce pra direita, y cresce pra baixo. Cada arte tem um ponto zero (ax, ay) dentro do canvas.

// ---------- ferramentas de pintar ----------
// poligono em linhas de pixel, sem antialias. Ponto [x, y] = reta ate ali; [cx, cy, x, y] = curva (cx, cy puxa) ate x, y
function poliPx(g, pts, cor) {
  const p = [];
  for (const q of pts) {
    if (q.length === 2) { p.push(q); continue; }
    const [x0, y0] = p[p.length - 1], [cx, cy, x1, y1] = q;
    for (let i = 1; i <= 12; i++) { const u = i / 12, v = 1 - u; p.push([v * v * x0 + 2 * u * v * cx + u * u * x1, v * v * y0 + 2 * u * v * cy + u * u * y1]); }
  }
  let y0 = Infinity, y1 = -Infinity;
  for (const [, y] of p) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  g.fillStyle = cor;
  for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
    const cruza = [], m = y + 0.5;
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
      if ((ay <= m && by > m) || (by <= m && ay > m)) cruza.push(ax + (m - ay) / (by - ay) * (bx - ax));
    }
    cruza.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cruza.length; i += 2) { const a = Math.round(cruza[i]), b = Math.round(cruza[i + 1]); if (b > a) g.fillRect(a, y, b - a, 1); }
  }
}
// folha de desenho com o zero em (ax, ay). r = retangulo, p = poligono, d = disco, trama = linha de pontinhos (passagem entre dois tons)
function folhaV(w, h, ax, ay) {
  const cv = novoCanvas(w, h), g = cv.getContext('2d');
  g.translate(ax, ay);
  const F = {
    cv, g, w, h, ax, ay,
    r(x, y, l, a, cor) { g.fillStyle = cor; g.fillRect(x, y, l, a); },
    p(pts, cor) { poliPx(g, pts, cor); },
    d(x, y, r, cor) { g.fillStyle = cor; for (let dy = -r; dy <= r; dy++) { const l = Math.round(Math.sqrt((r + 0.3) * (r + 0.3) - dy * dy)); g.fillRect(x - l, y + dy, l * 2 + 1, 1); } },
    trama(x, y, l, cor) { g.fillStyle = cor; for (let i = (x + y) & 1; i < l; i += 2) g.fillRect(x + i, y, 1, 1); },
    modo(m) { g.globalCompositeOperation = m; },
    alfa(a) { g.globalAlpha = a; },
    // contorno escuro de 1 px em volta de tudo que ja foi pintado
    contorno(cor) {
      const m = novoCanvas(w, h), mg = m.getContext('2d');
      mg.drawImage(cv, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = cor; mg.fillRect(0, 0, w, h);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over';
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(m, dx, dy);
      g.restore();
    },
    // guarda a silhueta: na rua o veiculo tapa a luz das lojas que ficam atras dele (taparLuz)
    guardarForma() { F.forma = novoCanvas(w, h); F.forma.getContext('2d').drawImage(cv, 0, 0); },
    // sombra no chao, por baixo de tudo: escura no meio, some em degraus nas pontas
    sombra(x0, x1, y, forca) {
      g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#0a0610';
      for (let i = 0; i < 4; i++) { g.globalAlpha = forca * 0.4; g.fillRect(x0 - 4 + i * 4, y - 2 + (i > 1 ? 1 : 0), x1 - x0 + 8 - i * 8, 4 - i); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  };
  return F;
}
const artesV = {};
function arteV(chave, fazer) { return artesV[chave] || (artesV[chave] = fazer()); }
function porArte(A, x, y) { ctx.drawImage(A.cv, x - A.ax, y - A.ay); }
// apaga o que ja tinha de luz e de brilho atras da carroceria (vitrine acesa nao pode clarear a lata do onibus que passa na frente)
function taparLuz(A, x, y, lado) {
  const cor = LUZ.ambiente;
  if (A.corForma !== cor) {
    A.corForma = cor; A.tampa = A.tampa || novoCanvas(A.w, A.h); const g = A.tampa.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.drawImage(A.forma, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, A.w, A.h);
  }
  x = Math.round(x); y = Math.round(y); if (x + A.w * 2 < 0 || x - A.w * 2 > vistaL) return;
  encomenda(FILAL, pintaTampa, 'source-over', A, x, y, lado, cor); encomenda(FILAB, pintaTampa, 'destination-out', A, x, y, lado, cor);   // sistemas/luz.js
}
function pintaTampa(g, modo, A, x, y, lado) { g.save(); g.globalCompositeOperation = modo; g.translate(x, y); if (lado < 0) g.scale(-1, 1); g.drawImage(A.tampa, -A.ax, -A.ay); g.restore(); }
function pintaForma(g, x, y, pts, cor) { g.globalCompositeOperation = 'source-over'; poliPx(g, pts.map(q => [x + q[0], y + q[1]]), cor); g.globalCompositeOperation = 'lighten'; }
const TRAS_ABERTO = [[-131, -35], [-131, -56], [-123, -56], [-121, -48], [-122, -35]];
function arteHalo(raio, cor) {   // os tres discos do halo numa figura so
  return arteV('halo' + raio + cor, () => { const r = Math.max(1, Math.round(raio)), cv = novoCanvas(r * 2 + 3, r * 2 + 3), g = cv.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 / 3; for (let i = 0; i < 3; i++) discoPx(g, r + 1, r + 1, raio * (1 - i / 3), raio * (1 - i / 3), cor); return { cv, r }; });
}

// ---------- rodas ----------
// pneu parado (luz de cima fixa) + aro com 24 quadros de giro. tipo: 'onibus' (aco com furos), 'van' (aco menor), 'carro' (liga de 5 raios)
const QUADROS_RODA = 24;
function arteRoda(r, tipo) {
  return arteV('roda' + r + tipo, () => {
    const D = r * 2 + 1, aro = Math.round(r * (tipo === 'carro' ? 0.68 : 0.62)), da = aro * 2 + 1;
    const pneu = folhaV(D, D, r, r);
    pneu.d(0, 0, r, '#0f0c0c'); pneu.d(0, 0, r - 1, '#26211f'); pneu.d(0, 0, aro + 1, '#0f0c0c');
    for (let a = 3.5; a < 5.6; a += 0.06) pneu.r(Math.round(Math.cos(a) * (r - 2)), Math.round(Math.sin(a) * (r - 2)), 1, 1, '#4d4641');   // luz em cima do pneu
    const tira = novoCanvas(da * QUADROS_RODA, da), g = tira.getContext('2d');
    for (let q = 0; q < QUADROS_RODA; q++) for (let y = -aro; y <= aro; y++) for (let x = -aro; x <= aro; x++) {
      const d = Math.hypot(x, y); if (d > aro + 0.3) continue;
      const a = Math.atan2(y, x) - q / QUADROS_RODA * Math.PI * 2, luz = -(x + y) / (aro * 1.42);   // luz parada, vem de cima e da esquerda
      let cor;
      if (d > aro - 0.8) cor = luz > 0.25 ? '#eef0f2' : luz > -0.35 ? '#a9aeb8' : '#6b707b';
      else if (tipo === 'carro') {
        const v = Math.PI * 2 / 5, m = ((a % v) + v) % v, lado = Math.min(m, v - m) * d;
        cor = d < aro * 0.28 ? (d < 1 ? '#5b606b' : '#c6cad2') : lado < Math.max(1.15, aro * 0.16) ? (luz > 0 ? '#dfe2e8' : '#a2a7b2') : '#1d1b20';
      } else {
        const n = tipo === 'onibus' ? 6 : 4, v = Math.PI * 2 / n, m = ((a % v) + v) % v, rf = aro * 0.66;
        const furo = Math.hypot(d - rf, Math.min(m, v - m) * rf) < (tipo === 'onibus' ? 1.5 : 1.3);
        cor = luz > 0.3 ? '#c3c8d0' : luz > -0.3 ? '#9ba1ab' : '#7a808b';
        if (furo) cor = '#201d20';
        if (d < aro * 0.36) cor = tipo === 'van' ? '#d5d9df' : d < 1.1 ? '#e4e7ea' : '#565b66';
      }
      px(g, q * da + aro + x, aro + y, 1, 1, cor);
    }
    return { pneu, tira, da, aro, r };
  });
}
// giro em radianos (cresce no sentido do relogio): pra roda nao patinar, giro = x do veiculo / raio
function desenharRodaV(cx, cy, r, giro, tipo) {
  const R = arteRoda(r, tipo), v = Math.PI * 2;
  const q = Math.floor((((giro % v) + v) % v) / v * QUADROS_RODA) % QUADROS_RODA;
  ctx.drawImage(R.pneu.cv, cx - r, cy - r);
  ctx.drawImage(R.tira, q * R.da, 0, R.da, R.da, cx - R.aro, cy - R.aro, R.da, R.da);
}
// brilho de farol e lanterna. Vai direto na tela, na hora do veiculo: quem esta na calcada, na frente, tapa o brilho (nao lava a cara de ninguem)
function haloV(x, y, raio, cor, forca) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const A = arteHalo(raio, cor); ctx.globalAlpha = Math.max(0, Math.min(1, forca)); ctx.drawImage(A.cv, Math.round(x) - A.r - 1, Math.round(y) - A.r - 1);
  ctx.restore();
}
// facho do farol no ar: abre em leque e some aos poucos
function fachoFarol(x, y, lado, comp, cor, forca) {
  const m = Math.ceil(comp * 0.24) + 6, fy = y - Math.floor(y), A = arteV('facho' + [lado, comp, cor, fy], () => {
    const cv = novoCanvas(comp + 6, m * 2), g = cv.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.fillStyle = cor;
    for (let k = 0; k < comp; k += 3) {
      const a = Math.round(3 + k * 0.24), v = 1 - k / comp, x0 = lado > 0 ? k : comp + 3 - k, y0 = m + Math.round(fy - a * 0.4);
      g.globalAlpha = v * v; g.fillRect(x0, y0, 3, a); if (a > 5) g.fillRect(x0, y0 + 2, 3, a - 4);
    }
    return { cv };
  });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, Math.min(1, forca)); ctx.drawImage(A.cv, fino(lado > 0 ? x : x - comp - 6), Math.floor(y) - m); ctx.restore();
}

// ---------- ONIBUS ----------
// Um pintor so pros dois tamanhos: grande (Cena 1, na calcada e por dentro) e o da rua (Cena 2).
// y = 0 e o piso de dentro. frente fica na esquerda. corte: true = casca sem a lateral (vista de dentro).
const ONIBUS_GRANDE = {
  id: 'g', frente: -12, tras: 341, topo: -96, saia: 27, chao: 34, porta: [42, 74], ptTopo: -74, jan: [-78, -42],
  vidros: [[84, 30], [120, 30], [156, 30], [192, 30], [228, 30], [264, 30], [300, 24]], mot: [6, 32], rodas: [22, 270], r: 15, dentro: [0, 330], altura: 84
};
const ONIBUS_RUA = {
  id: 'r', frente: -6, tras: 230, topo: -64, saia: 18, chao: 23, porta: [44, 72], ptTopo: -50, jan: [-53, -28],
  vidros: [[80, 22], [105, 22], [130, 22], [155, 22], [180, 22], [205, 14]], mot: [8, 30], rodas: [24, 184], r: 11, noite: true
};
const LATA = { brilho: '#ffe79a', claro: '#f7cc55', base: '#e5ac35', meio: '#cc9029', sombra: '#a56d20', fundo: '#754a18', traco: '#1d1311', plast: '#37302d', plastC: '#5f554d', verm: '#c5402d', vermC: '#e76d53', vermE: '#8b2a20', creme: '#fbe9b8', borr: '#1b1618' };

// passageiro ou motorista visto pelo vidro: vulto de bicho olhando pra esquerda. y = base do pescoco; os ombros descem ate yf
// orelha: 'urso' redonda, 'gato' em pe, 'cao' caida
function vultoV(F, x, y, orelha, cor, corE, yf) {
  const meio = (yy, l, c) => F.r(x - (l >> 1), yy, l, 1, c);
  for (let i = 0; y + i < (yf || y + 7); i++) meio(y + i, i < 1 ? 7 : i < 2 ? 11 : 13, corE);
  if (orelha === 'urso') { F.r(x - 5, y - 13, 3, 4, cor); F.r(x + 3, y - 13, 3, 4, cor); }
  else if (orelha === 'gato') for (const d of [-5, 3]) { F.r(x + d, y - 12, 3, 3, cor); F.r(x + d + 1, y - 14, 1, 2, cor); }
  [5, 9, 11, 13, 13, 13, 13, 13, 11, 9, 5].forEach((l, i) => meio(y - 11 + i, l, cor));
  F.r(x - 8, y - 5, 2, 3, cor);                                               // focinho
  if (orelha === 'cao') { F.r(x + 2, y - 9, 4, 9, corE); F.r(x + 3, y, 2, 1, corE); }
}
// vidro lateral: de tarde devolve o por do sol; de noite mostra o salao aceso
function vidroOnibus(F, o, x, w, k) {
  const y = o.jan[0], h = o.jan[1] - y, s = o.noite ? 0.7 : 1;
  const tons = o.noite ? ['#ffeec0', '#f8d794', '#ecc27a', '#d9a763'] : ['#8d6080', '#6a4c74', '#443f62', '#2b3049'];
  for (let i = 0; i < 4; i++) { const a = Math.round(h * i / 4); F.r(x, y + a, w, Math.round(h * (i + 1) / 4) - a, tons[i]); if (i) F.trama(x, y + a - 1, w, tons[i]); }
  if (o.noite) {
    F.r(x, y + 1, w, 1, '#fffbe8');                                          // luminaria do teto la dentro
    F.r(x + 3 + (k * 7) % 9, y, 1, h, '#b8862f');                              // cano de segurar
    const quem = [['urso', 9], null, ['gato', 10], ['cao', 9], null, null][k];
    F.r(x + w - 9, y + h - 6, 7, 6, '#5a5a70'); F.r(x + w - 9, y + h - 6, 7, 1, '#8888a0');   // encosto do banco
    if (quem) { F.g.save(); F.g.beginPath(); F.g.rect(x, y, w, h); F.g.clip(); vultoV(F, x + quem[1], y + h - 2, quem[0], '#5d3f3a', '#3c2828', y + h); F.g.restore(); }
  } else {
    F.r(x, y + Math.round(h * 0.5), w, 1, '#b56a66');                          // linha do horizonte refletida
    for (const bx of [4, 17]) if (bx + 9 <= w) { F.r(x + bx, y + h - 9, 9, 9, '#1b1e30'); F.r(x + bx + 1, y + h - 10, 7, 1, '#1b1e30'); F.r(x + bx + 1, y + h - 9, 7, 1, '#343a56'); }   // encostos
    F.g.save(); F.g.beginPath(); F.g.rect(x, y, w, h); F.g.clip(); F.alfa(0.2);
    const d = (k * 13) % 11;
    F.p([[x + 14 + d, y], [x + 21 + d, y], [x + 3 + d, y + h], [x - 4 + d, y + h]], '#ffd9d0'); F.p([[x + 24 + d, y], [x + 26 + d, y], [x + 8 + d, y + h], [x + 6 + d, y + h]], '#ffd9d0');
    F.g.restore(); F.alfa(1);
  }
  // janela de correr: travessa em cima e a divisao das duas folhas
  const tv = y + Math.round(10 * s);
  F.r(x, tv, w, 1, LATA.borr); F.r(x + (w >> 1), y, 1, tv - y, LATA.borr); F.r(x, tv + 1, w, 1, o.noite ? '#fff0c8' : '#6f5878');
  // cantos arredondados
  for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) F.r(cx, cy, 1, 1, LATA.borr);
}
function arteOnibus(o, corte) {
  return arteV('onibus' + o.id + (corte ? 'c' : ''), () => {
    const { frente: X0, tras: X1, topo: T, saia: S, chao, porta: [pa, pb], ptTopo, jan: [j0, j1], rodas, r } = o;
    const L = LATA, e = (S - T) / 123, u = v => Math.max(1, Math.round(v * e)), M = 30;
    const F = folhaV(X1 - X0 + M * 2, chao - T + 30, M - X0, 20 - T);
    const rk = u(8), rc = u(9), bp = j1 + u(4);   // inclinacao do para-brisa, raio do teto, base do para-brisa
    // --- silhueta: teto curvo, para-brisa inclinado, frente bojuda, para-choques salientes
    F.p([[X0 + rk + rc + 4, T], [X0 + rk, T, X0 + rk - 1, T + rc], [X0 + 1, bp], [X0 - 1, bp + u(4), X0 - 1, bp + u(14)], [X0, S - u(14)], [X0 - 3, S - u(13)], [X0 - 3, S - 4], [X0 - 3, S, X0 + 3, S],
      [X1 - 3, S], [X1 + 2, S, X1 + 2, S - 4], [X1 + 2, S - u(12)], [X1, S - u(13)], [X1 + 1, T + rc * 2], [X1, T, X1 - rc - 3, T]], L.base);
    // ar-condicionado e claraboia em cima do teto
    const ac = X0 + Math.round((X1 - X0) * 0.52);
    F.p([[ac, T], [ac + u(4), T - u(6)], [ac + u(70), T - u(6)], [ac + u(76), T]], '#cfc6b4'); F.r(ac + u(4), T - u(6), u(66), 1, '#f3ecdc'); F.r(ac + 2, T - 1, u(72), 1, '#8e8474');
    for (let k = 0; k < 8; k++) F.r(ac + u(10) + k * u(7), T - u(4), u(4), 1, '#9a907f');
    F.r(X0 + u(66), T - u(2), u(20), u(2), '#cfc6b4');
    // --- pintura (so dentro da silhueta)
    F.modo('source-atop');
    const W = X1 - X0 + 8, x0 = X0 - 4;
    F.r(x0, T, W, 1, L.brilho); F.r(x0, T + 1, W, u(4), L.claro); F.trama(x0, T + 1 + u(4), W, L.claro);
    F.r(x0, T + u(9), W, 1, L.sombra); F.r(x0, T + u(9) + 1, W, 1, L.brilho);          // calha de chuva
    F.r(x0, j1 + 4, W, 1, L.claro);
    const m0 = S - u(24), m1 = S - u(12);
    F.trama(x0, m0 - 1, W, L.meio); F.r(x0, m0, W, m1 - m0, L.meio); F.trama(x0, m1 - 1, W, L.sombra); F.r(x0, m1, W, S - m1, L.sombra);
    // faixa vermelha que sobe em curva na traseira, com filete creme
    const f0 = j1 + u(21), f1 = f0 + u(10);
    F.p([[X1 - u(74), f0], [X1 - u(50), f0, X1 - u(38), T], [X1 - u(16), T], [X1 - u(28), f1, X1 - u(62), f1]], L.verm);
    F.p([[X1 - u(78), f0 - u(3)], [X1 - u(54), f0 - u(3), X1 - u(43), T], [X1 - u(40), T], [X1 - u(52), f0 - 1, X1 - u(78), f0 - 1]], L.creme);
    F.r(x0, f0, X1 - u(62) - x0, f1 - f0, L.verm); F.r(x0, f0, X1 - u(66) - x0, 1, L.vermC); F.r(x0, f1 - u(2), X1 - u(60) - x0, u(2), L.vermE);
    F.r(x0, f0 - u(3), X1 - u(76) - x0, u(2), L.creme);
    // emendas da lata e tampas do bagageiro/motor
    for (let x = pb + u(34); x < X1 - 10; x += u(56)) { F.r(x, j1 + 5, 1, m1 - j1 - 5, L.sombra); F.r(x + 1, j1 + 5, 1, m1 - j1 - 5, L.claro); }
    F.r(pb + 4, m1, X1 - pb, 1, L.fundo); F.r(pb + 4, m1 + 1, X1 - pb, 1, L.meio);
    for (let x = pb + u(12); x + u(38) < rodas[1] - r - 6; x += u(44)) {
      F.r(x, m1 + u(1) + 1, 1, S - m1 - u(4), L.fundo); F.r(x + 1, m1 + u(1) + 1, 1, S - m1 - u(4), L.meio);
      F.r(x + u(18), m1 + u(4), u(5), 1, L.fundo);                                       // puxador
    }
    // volume: a frente fica na sombra, a traseira pega o sol
    F.r(X0 - 4, bp, 6, S - bp, L.meio); F.r(X0 - 4, f0, 5, f1 - f0, L.vermE); F.trama(X0 + 2, bp + 3, 2, L.meio);
    F.r(X1 - 1, T + rc * 2, 3, S - T, o.noite ? L.claro : L.brilho);
    // grade do motor na traseira
    const gx = X1 - u(34), gy = f1 + u(5);
    F.r(gx, gy, u(22), u(12), L.fundo); for (let y = gy + 1; y < gy + u(12) - 1; y += 2) F.r(gx + 1, y, u(22) - 2, 1, L.meio);
    // para-choques de plastico e barra debaixo da saia
    F.r(x0, S - u(3), W, u(3), L.plast);
    for (const [a, b] of [[X0 - 4, X0 + u(13)], [X1 - u(13), X1 + 4]]) { F.r(a, S - u(13), b - a, u(13), L.plast); F.r(a, S - u(13), b - a, 1, L.plastC); F.r(a, S - u(6), b - a, 1, L.borr); }
    // caixa de roda: labio claro, sombra e o vao escuro. O vao fica mais baixo que a roda: o para-lama cobre o topo do pneu
    for (const rx of rodas) { const cy = chao - r; F.d(rx, cy + 1, r + 4, L.claro); F.d(rx, cy + 2, r + 4, L.fundo); F.d(rx, cy + 2, r + 2, '#0d0a0c'); }
    // farol com pisca, luz de neblina; lanternas
    const fy = S - u(24);
    F.r(X0 - 2, fy - 1, u(11) + 1, u(9), L.borr); F.r(X0 - 1, fy, u(6), u(9) - 2, '#fff6d6'); F.r(X0 - 1, fy, u(6), 1, '#ffffff'); F.r(X0 + u(6), fy, u(4), u(9) - 2, '#f08a2c'); F.r(X0 + u(6), fy, u(4), 1, '#ffbe6a');
    F.r(X0 - 1, S - u(10), u(3), u(2), '#d8cfae');
    const ly = S - u(34);
    F.r(X1 - u(4), ly - 1, u(7), u(19), L.borr); F.r(X1 - u(3), ly, u(5), u(8), '#a3231d'); F.r(X1 - u(3), ly, u(5), 1, '#e0604e'); F.r(X1 - u(3), ly + u(9), u(5), u(4), '#e08a2c'); F.r(X1 - u(3), ly + u(14), u(5), u(3), '#e8e2d8');
    for (let x = pb + u(30); x < X1 - u(20); x += u(62)) F.r(x, m1 - u(4), u(3), u(2), '#ff9d3a');   // luzinhas laterais
    F.modo('source-over');
    const vidroFrente = [[X0 + rk, T + rc + 2], [X0 + rk + u(7), T + rc + 2], [X0 + u(11), bp - 1], [X0 + 2, bp - 1]];
    if (!corte) {
      // para-brisa (a lateral dele, que dobra a quina)
      F.p([[X0 + rk - 1, T + rc], [X0 + rk + u(9), T + rc], [X0 + u(13), bp + 1], [X0, bp + 1]], L.borr);
      F.p(vidroFrente, o.noite ? '#5b5678' : '#5d4a72');
      F.p([[X0 + rk, T + rc + 2], [X0 + rk + u(7), T + rc + 2], [X0 + rk + u(5), T + rc + u(16)], [X0 + rk - u(2), T + rc + u(16)]], o.noite ? '#8d86ae' : '#a8708a');
      // letreiro da linha
      F.r(X0 + u(20), T + u(1) + 1, u(48), o.noite ? 7 : 9, L.borr);
      // janelas: uma fita preta so, com os vidros dentro
      const ult = o.vidros[o.vidros.length - 1];
      F.r(o.vidros[0][0] - 3, j0 - 2, ult[0] + ult[1] - o.vidros[0][0] + 6, j1 - j0 + 4, L.borr); F.r(o.vidros[0][0] - 2, j0 - 3, ult[0] + ult[1] - o.vidros[0][0] + 4, j1 - j0 + 6, L.borr);
      o.vidros.forEach(([x, w], k) => vidroOnibus(F, o, x, w, k));
      // janela do motorista (o vulto dele entra depois, ao vivo, na Cena 1)
      const [mx, mw] = o.mot;
      F.p([[mx, j0 - 2], [mx + mw + 1, j0 - 2], [mx + mw + 1, j1 + 2], [mx - 4, j1 + 2]], L.borr);
      const tons = o.noite ? ['#d9b27c', '#c1965f', '#a17a50'] : ['#7f5878', '#4d4467', '#2c3049'];
      for (let i = 0; i < 3; i++) { const a = j0 + Math.round((j1 - j0) * i / 3), b = j0 + Math.round((j1 - j0) * (i + 1) / 3); F.p([[mx + 1 - i, a], [mx + mw - 1, a], [mx + mw - 1, b], [mx - i, b]], tons[i]); }
      if (o.noite) { vultoV(F, mx + 17, j1 - 6, 'cao', '#5d3f3a', '#3c2828', j1); F.r(mx + 12, j1 - 18, 10, 2, '#2c3a58'); F.r(mx + 11, j1 - 16, 13, 2, '#2c3a58'); F.r(mx + 7, j1 - 14, 7, 1, '#1d2740'); F.p([[mx + 4, j1 - 9], [mx + 6, j1 - 9], [mx + 3, j1], [mx + 1, j1]], '#241a1c'); }   // bone e volante
      // batente da porta e o que se ve la dentro quando ela abre: parede, degraus com borda amarela, corrimao
      F.r(pa - 2, ptTopo - 2, pb - pa + 4, S - ptTopo + 1, L.borr); F.r(pa - 1, ptTopo - 3, pb - pa + 2, 1, L.borr);
      const cl = o.noite ? ['#ffeabb', '#ecc98a', '#b98f5c'] : ['#d9cdb0', '#b9a988', '#8f8068'];
      F.r(pa, ptTopo, pb - pa, -ptTopo, cl[1]); F.r(pa, ptTopo, pb - pa, u(18), cl[0]); F.trama(pa, ptTopo + u(18), pb - pa, cl[0]); F.r(pa, -u(22), pb - pa, u(22), cl[2]); F.r(pa, -u(23), pb - pa, 1, L.borr);
      { const wx = pa + u(13), wy = ptTopo + u(12), ww = pb - wx, wh = u(24); F.r(wx - 1, wy - 1, ww + 1, wh + 2, L.borr); (o.noite ? ['#3a3560', '#4a4272', '#6a4a74'] : ['#8a3a56', '#e07a4a', '#8a7a3a']).forEach((c, i) => F.r(wx, wy + Math.round(wh * i / 3), ww, Math.ceil(wh / 3), c)); F.r(wx, wy + u(7), ww, 1, L.borr); }
      for (let k = 0; k < 3; k++) { const y = Math.round(S * k / 3); F.r(pa, y, pb - pa, Math.round(S / 3) + 1, ['#3e3733', '#322c2a', '#272223'][k]); F.r(pa, y, pb - pa, 1, '#f0c93e'); F.r(pa, y + 1, pb - pa, u(2), '#6d655d'); }
      F.r(pa + u(6), ptTopo + u(8), 2, S - ptTopo - u(16), '#e0b53a'); F.r(pa + u(6), ptTopo + u(8), 1, S - ptTopo - u(16), '#ffe07a');
      F.r(pa, S - 1, pb - pa, 2, L.borr);
    } else {
      // corte: tira a lateral. Fica o teto, o piso, a saia, a frente e a traseira em volta do salao
      const [d0, d1] = o.dentro, H = o.altura;
      F.r(d0 - 2, -H - 3, d1 - d0 + 4, H + 5, L.fundo); F.r(d0 - 1, -H - 2, d1 - d0 + 2, H + 3, '#efe4c6');
      F.r(d0 - 2, 0, d1 - d0 + 4, 8, '#4b4643'); F.r(d0 - 2, 0, d1 - d0 + 4, 1, '#8b847c'); F.r(d0 - 2, 7, d1 - d0 + 4, 1, '#2a2524');
      for (let x = d0; x < d1; x += 6) F.r(x, 3, 3, 1, '#37322f');
      F.r(pa - 2, 0, pb - pa + 4, S, L.borr);
      F.modo('destination-out'); F.r(d0, -H, d1 - d0, H, '#000'); F.r(pa, 0, pb - pa, S - 1, '#000'); F.p(vidroFrente.slice(0, 1).concat([[0, T + rc + 2], [0, bp - 1], [X0 + 2, bp - 1]]), '#000');
      F.modo('source-over');
      F.alfa(0.28); F.p(vidroFrente.slice(0, 1).concat([[0, T + rc + 2], [0, bp - 1], [X0 + 2, bp - 1]]), '#b9d4e8'); F.alfa(1);
    }
    // retrovisor pendurado na frente do teto (orelha de onibus)
    F.r(X0 + rk - u(9), T + rc - u(2), u(10), 2, L.plast); F.r(X0 + rk - u(10), T + rc - u(1), 2, u(5), L.plast);
    F.r(X0 + rk - u(13), T + rc + u(4), u(7), u(17), L.plast); F.r(X0 + rk - u(13), T + rc + u(4), 1, u(17), L.plastC); F.r(X0 + rk - u(12) + 1, T + rc + u(6), u(4), u(9), '#8f87a8');
    F.contorno(L.traco); F.guardarForma();
    // chassi escuro debaixo da saia e sombra no chao
    F.modo('destination-over'); F.r(X0 + u(16), S, X1 - X0 - u(30), Math.max(2, chao - S - 3), '#120d10');
    F.sombra(X0, X1, chao, 0.75);
    if (!corte) escreverPx(F.g, '1745', X1 - (o.noite ? 18 : 24), j1 + u(9), L.fundo);   // numero do carro
    return Object.assign(F, { u, f0, ly });
  });
}
// folhas da porta (dobram pros lados quando abre). v: 1 fechada, 0 aberta. y0..y1 = altura da folha
function portaOnibusV(x, y0, larg, y1, v, noite) {
  const meia = Math.floor(larg / 2), fw = Math.max(noite ? 2 : 3, Math.round(meia * v)), h = y1 - y0;
  for (const [lx, dir] of [[x, 1], [x + larg - fw, -1]]) {
    px(ctx, lx, y0, fw, h, '#2b2629'); px(ctx, dir > 0 ? lx : lx + fw - 1, y0, 1, h, '#57504f');
    if (fw < 5) continue;
    const gw = fw - 4, hv = Math.round(h * 0.55), yb = y0 + hv + 5, hb = h - hv - 9;
    px(ctx, lx + 2, y0 + 3, gw, hv, '#39405a'); px(ctx, lx + 2, y0 + 3, gw, Math.round(hv * 0.3), '#7d5878'); px(ctx, lx + 2, y0 + 3 + Math.round(hv * 0.3), gw, Math.round(hv * 0.2), '#544a6b');
    if (hb > 3) { px(ctx, lx + 2, yb, gw, hb, '#343a52'); px(ctx, lx + 2, yb, gw, 2, '#5b506c'); }
    if (fw > 9) { ctx.globalAlpha = 0.25; for (let k = 0; k < gw - 3; k++) px(ctx, lx + 2 + k, y0 + 3 + hv - 6 - k * 2, 2, 5, '#ffdcd2'); ctx.globalAlpha = 1; }
    px(ctx, dir > 0 ? lx + fw - 2 : lx + 1, y0 + Math.round(h * 0.38), 1, Math.round(h * 0.24), '#e0b53a');   // puxador
  }
}
function letreiroOnibus(o, x, y) {   // "17 T" em led
  const A = arteOnibus(o), lx = x + o.frente + A.u(20), ly = y + o.topo + A.u(1) + 1, h = o.noite ? 7 : 9, w = A.u(48), t = Math.round((w - 15) / 2);
  escreverPx(ctx, '17', lx + t, ly + (h - 5) / 2, '#ffb84a'); escreverPx(ctx, 'T', lx + t + 11, ly + (h - 5) / 2, '#ffb84a');
  luzPintar(lx, ly, w, h, '#ffffff');
}

// ---------- ONIBUS POR DENTRO ----------
// parede do fundo com os vidros vazados (a paisagem passa por tras). 0,0 = canto de cima da esquerda do salao
function arteSalao(L, Hc, bancos, janelas, pa, pb) {
  return arteV('salao' + L + '|' + bancos.join(), () => {
    const F = folhaV(L, Hc, 0, 0), wy = 8, wh = 30;
    F.r(0, 0, L, Hc, '#d8cdb3');
    F.r(0, 0, L, 3, '#f1e9d6'); F.r(0, 3, L, 1, '#a89c82'); F.r(0, 4, L, 1, '#e6dcc4');
    F.r(0, wy + wh + 6, L, 1, '#b7aa8e'); F.r(0, wy + wh + 7, L, 1, '#eee5cf');
    F.r(0, Hc - 32, L, 32, '#a59a88'); F.r(0, Hc - 32, L, 1, '#ece3cd'); F.r(0, Hc - 31, L, 1, '#7d7262'); F.trama(0, Hc - 30, L, '#948976');
    F.r(0, Hc - 6, L, 6, '#6d6459'); F.r(0, Hc - 6, L, 1, '#8b8172');
    for (let x = pb + 4; x < L; x += 36) { F.r(x + 3, wy + wh + 8, 1, Hc - wy - wh - 14, '#8f8370'); F.r(x + 4, wy + wh + 8, 1, Hc - wy - wh - 14, '#bdb29c'); }
    // luminarias compridas do teto
    for (let x = 88; x + 40 < L; x += 60) { F.r(x, 0, 40, 3, '#8e8474'); F.r(x + 1, 0, 38, 2, '#fffaf0'); }
    // vidros: borracha com canto redondo, vao, travessa da janela de correr
    for (const [x, w] of janelas) {
      F.r(x - 2, wy - 3, w + 4, wh + 6, '#26211f'); F.r(x - 3, wy - 2, w + 6, wh + 4, '#26211f'); F.r(x - 1, wy + wh, w + 2, 1, '#6d645a');
      F.modo('destination-out'); F.r(x + 1, wy, w - 2, wh, '#000'); F.r(x, wy + 1, w, wh - 2, '#000'); F.modo('source-over');
      F.r(x, wy + 9, w, 1, '#26211f'); F.r(x + (w >> 1), wy, 1, 9, '#26211f'); F.r(x, wy + 10, w, 1, '#8a8074');
      F.alfa(0.22); for (let k = 0; k < 9; k++) F.r(x + 13 - k, wy + 12 + k, 4, 1, '#ffffff'); F.alfa(1);
    }
    // canos amarelos: um deitado em cima, os de pe entre os bancos
    const cano = (x, y0, y1) => { F.r(x, y0, 2, y1 - y0, '#d9a92f'); F.r(x, y0, 1, y1 - y0, '#ffe07a'); F.r(x - 1, y1 - 2, 4, 2, '#8a6a1e'); };
    for (let i = 0; i + 1 < bancos.length; i += 2) cano(bancos[i] + 15, 5, Hc);
    cano(pb + 3, 5, Hc);
    F.r(pb + 2, 4, L - pb - 6, 2, '#d9a92f'); F.r(pb + 2, 4, L - pb - 6, 1, '#ffe07a');
    // encostos (atras de quem passa): concha com estofado e alca em cima
    for (const b of bancos) {
      F.r(b + 5, Hc - 37, 6, 28, '#1c2a3f'); F.r(b + 6, Hc - 38, 4, 1, '#1c2a3f');
      F.r(b + 6, Hc - 37, 4, 26, '#33557f'); F.r(b + 6, Hc - 37, 1, 26, '#5f8fc4'); F.r(b + 9, Hc - 36, 1, 25, '#24405f'); F.r(b + 6, Hc - 37, 4, 2, '#e0b53a');
    }
    // cabine: painel, volante, banco alto e a divisoria atras do motorista
    F.p([[0, Hc - 33], [8, Hc - 34], [15, Hc - 28], [17, Hc], [0, Hc]], '#1d191b'); F.p([[0, Hc - 32], [8, Hc - 32], [14, Hc - 27], [15, Hc - 1], [0, Hc - 1]], '#3c3738'); F.r(0, Hc - 32, 8, 1, '#6a6262');
    F.r(3, Hc - 28, 3, 2, '#7cf07c'); F.r(8, Hc - 28, 2, 2, '#ffb347'); F.r(3, Hc - 24, 8, 1, '#231f21'); F.r(3, Hc - 21, 8, 1, '#231f21');
    F.p([[11, Hc - 30], [13, Hc - 31], [16, Hc - 25], [14, Hc - 24]], '#1d191b');
    F.p([[9, Hc - 39], [12, Hc - 40], [19, Hc - 26], [17, Hc - 25]], '#151214'); F.p([[10, Hc - 38], [11, Hc - 39], [13, Hc - 35], [12, Hc - 34]], '#5a5254');
    F.r(29, Hc - 42, 7, 36, '#1c2a3f'); F.r(30, Hc - 41, 5, 34, '#33557f'); F.r(30, Hc - 41, 1, 34, '#5f8fc4'); F.r(30, Hc - 34, 5, 1, '#1c2a3f');
    F.r(14, Hc - 17, 21, 6, '#1c2a3f'); F.r(15, Hc - 16, 19, 4, '#33557f'); F.r(15, Hc - 16, 19, 1, '#5f8fc4');
    F.r(21, Hc - 11, 7, 11, '#1d191b'); F.r(23, Hc - 11, 2, 11, '#4b4546'); F.r(17, Hc - 2, 14, 2, '#1d191b');
    cano(38, 3, Hc);
    return F;
  });
}
function arteBancoFrente() {   // assento e pe do banco, na frente de quem passa. zero = (x do banco, chao)
  return arteV('banco', () => {
    const F = folhaV(24, 18, 13, 17);
    F.r(-12, -15, 21, 5, '#33557f'); F.r(-12, -15, 21, 1, '#6d9dd2'); F.r(-12, -11, 21, 1, '#24405f');
    F.r(-8, -10, 14, 3, '#24344b'); F.r(-4, -7, 3, 6, '#3b4048'); F.r(-4, -7, 1, 6, '#6d737c'); F.r(-7, -1, 9, 1, '#3b4048');
    F.contorno('#141b28'); return F;
  });
}
function arteCatraca() {   // zero = (x da catraca, chao)
  return arteV('catraca', () => {
    const F = folhaV(18, 44, 8, 42);
    F.r(-2, -34, 5, 34, '#8a919b'); F.r(-2, -34, 1, 34, '#d0d5db'); F.r(2, -34, 1, 34, '#5f6670'); F.r(-4, -2, 9, 2, '#5f6670');
    F.r(-4, -40, 9, 8, '#3a3e47'); F.r(-4, -40, 9, 1, '#6b717c'); F.r(-2, -38, 5, 3, '#14301a'); F.r(-1, -37, 3, 1, '#7cf07c');
    F.contorno('#17181c'); return F;
  });
}

// letras que a fonte 3x5 do jogo nao tem (so pra escrever AMBULANCIA)
const LETRAS_V = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], I: ['1', '1', '1', '1', '1'], L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], U: ['101', '101', '101', '101', '111'] };
function escreverV(F, s, x, y, cor) { for (const ch of s) { const L = LETRAS_V[ch]; L.forEach((l, i) => { for (let k = 0; k < l.length; k++) if (l[k] === '1') F.r(x + k, y + i, 1, 1, cor); }); x += L[0].length + 1; } }

// ---------- AMBULANCIA ----------
// furgao de teto alto, frente na esquerda. zero = (x do roteiro, chao). O giroflex fica em cima da cabine (x 12 a 36)
const AMB = { x0: -24, x1: 128, topo: -66, rodas: [6, 99], r: 10 };
function arteAmbulancia() {
  return arteV('ambulancia', () => {
    const { x0, x1, topo: T, rodas, r } = AMB, F = folhaV(180, 96, 38, 84);
    // silhueta: capo curto, para-brisa bem deitado que emenda no teto alto
    F.p([[x0 - 1, -7], [x0 - 2, -17], [x0 - 2, -19, x0, -20], [x0 + 1, -30, x0 + 5, -33], [x0 + 12, -36, x0 + 18, -38], [x0 + 30, -57], [x0 + 33, T, x0 + 42, T], [x1 - 8, T], [x1, T, x1, T + 9], [x1 + 1, -16], [x1 + 3, -15], [x1 + 3, -7]], '#e9e8ee');
    F.modo('source-atop');
    F.r(x0, T, 160, 2, '#ffffff'); F.r(x0, T + 2, 160, 4, '#f6f6fa'); F.trama(x0, T + 6, 160, '#f6f6fa');
    F.r(14, T + 9, 120, 1, '#b9b8c8');                                                     // emenda do teto alto
    F.trama(x0 - 3, -19, 160, '#c4c3d2'); F.r(x0 - 3, -18, 160, 12, '#c4c3d2'); F.r(x0 - 3, -10, 160, 5, '#8f8da2');
    F.r(x1 - 1, T + 8, 3, 60, '#c4c3d2'); F.p([[x0 - 3, -32], [x0 + 3, -32], [x0 + 2, -18], [x0 - 3, -18]], '#c4c3d2');
    // faixa vermelha com filete e quadriculado refletivo
    F.r(x0 - 3, -29, 160, 8, '#d2322b'); F.r(x0 - 3, -29, 160, 1, '#f0695a'); F.r(x0 - 3, -22, 160, 1, '#952019'); F.r(x0 - 3, -19, 160, 1, '#d2322b');
    for (let x = 48; x < x1 - 8; x += 8) { F.r(x, -28, 4, 3, '#ffe6d8'); F.r(x + 4, -25, 4, 3, '#ffe6d8'); }
    F.r(x0 - 3, -33, 14, 4, '#e9e8ee'); F.r(x0 - 3, -29, 8, 11, '#c4c3d2');
    // para-choque e saia de plastico
    F.r(x0 - 3, -15, 17, 9, '#34323c'); F.r(x0 - 3, -15, 17, 1, '#5e5b69'); F.r(x1 - 9, -14, 13, 8, '#34323c'); F.r(x1 - 9, -14, 13, 1, '#5e5b69'); F.r(x0, -8, 160, 3, '#2a2831');
    // grade e farol grande que sobe pelo capo
    F.r(x0 - 1, -20, 3, 4, '#23212a');
    F.p([[x0, -27], [x0 + 5, -30], [x0 + 12, -29], [x0 + 10, -22], [x0, -21]], '#23212a'); F.p([[x0 + 1, -26], [x0 + 5, -29], [x0 + 10, -28], [x0 + 8, -23], [x0 + 1, -22]], '#fff3cf'); F.p([[x0 + 5, -29], [x0 + 10, -28], [x0 + 9, -26], [x0 + 6, -26]], '#ffffff');
    F.r(x0 + 9, -26, 2, 3, '#f08a2c');
    // vidros da cabine: para-brisa deitado (de lado aparece fino), janela da porta
    F.p([[x0 + 18, -39], [x0 + 32, -58], [x0 + 38, -58], [x0 + 24, -38]], '#17151d'); F.p([[x0 + 21, -40], [x0 + 33, -57], [x0 + 36, -57], [x0 + 24, -40]], '#54618a'); F.p([[x0 + 27, -48], [x0 + 33, -57], [x0 + 36, -57], [x0 + 30, -48]], '#93a4cf');
    F.p([[x0 + 26, -37], [x0 + 40, -57], [x0 + 62, -57], [x0 + 62, -37]], '#17151d'); F.p([[x0 + 29, -38], [x0 + 41, -55], [x0 + 60, -55], [x0 + 60, -38]], '#35406a');
    F.p([[x0 + 35, -47], [x0 + 41, -55], [x0 + 60, -55], [x0 + 60, -47]], '#5a699a'); F.r(x0 + 36, -38, 1, 1, '#17151d');
    vultoV(F, x0 + 49, -42, 'urso', '#1e1a2a', '#171421', -38); F.p([[x0 + 34, -44], [x0 + 36, -44], [x0 + 33, -38], [x0 + 31, -38]], '#171421');   // quem dirige e o volante
    F.alfa(0.22); F.p([[x0 + 55, -55], [x0 + 59, -55], [x0 + 53, -45], [x0 + 49, -45]], '#c4d2f4'); F.alfa(1);
    // portas: dianteira, de correr (com trilho) e a divisao da traseira
    const fresta = (x, y0, y1) => { F.r(x, y0, 1, y1 - y0, '#8583a0'); F.r(x + 1, y0, 1, y1 - y0, '#ffffff'); };
    fresta(x0 + 64, T + 10, -8); fresta(84, T + 10, -21); F.r(x0 + 27, -36, 1, 14, '#a9a7bd');
    F.r(x0 + 55, -33, 6, 2, '#4a4858'); F.r(46, -33, 6, 2, '#4a4858'); F.r(86, -36, x1 - 88, 1, '#a9a7bd'); F.r(86, -35, x1 - 88, 1, '#ffffff');
    // janela fosca do salao
    F.r(48, -54, 32, 15, '#17151d'); F.r(49, -53, 30, 13, '#8f9cc4'); F.r(49, -53, 30, 4, '#c3cdea'); F.trama(49, -49, 30, '#c3cdea'); for (let x = 50; x < 78; x += 1) if (x % 3 === 0) F.r(x, -46, 1, 6, '#7c89b4');
    escreverV(F, 'AMBULANCIA', 38, T + 3, '#c02a24');
    // cruz branca no quadrado vermelho
    F.r(94, -56, 17, 17, '#952019'); F.r(94, -56, 17, 16, '#d2322b'); F.r(94, -56, 17, 1, '#f0695a'); F.r(101, -54, 3, 13, '#ffffff'); F.r(96, -49, 13, 3, '#ffffff');
    // lanternas
    F.r(x1 - 3, -40, 5, 15, '#23212a'); F.r(x1 - 2, -39, 4, 6, '#e0362c'); F.r(x1 - 2, -39, 4, 1, '#ff8a78'); F.r(x1 - 2, -32, 4, 3, '#f08a2c'); F.r(x1 - 2, -28, 4, 2, '#eceaf0');
    F.r(40, -11, 3, 2, '#ff9d3a'); F.r(74, -11, 3, 2, '#ff9d3a');
    for (const rx of rodas) { F.d(rx, -r + 1, r + 4, '#ffffff'); F.d(rx, -r + 2, r + 4, '#7b7990'); F.d(rx, -r + 2, r + 2, '#0d0a10'); }
    F.modo('source-over');
    // base do giroflex e luz de tras
    F.r(12, T - 2, 25, 2, '#34323c'); F.r(x1 - 14, T - 3, 7, 3, '#d2322b'); F.r(x1 - 14, T - 3, 7, 1, '#f0695a');
    // retrovisor
    F.r(x0 + 27, -47, 5, 9, '#34323c'); F.r(x0 + 27, -47, 5, 1, '#6a6778'); F.r(x0 + 32, -41, 3, 2, '#34323c');
    F.contorno('#1b1622'); F.guardarForma();
    F.modo('destination-over'); F.r(x0 + 12, -6, x1 - x0 - 20, 3, '#120d14'); F.sombra(x0, x1, 0, 0.8);
    return F;
  });
}

// ---------- CARROS ----------
// dois modelos (hatch e seda) em qualquer cor, virados pra direita. zero = (meio do carro, chao)
const CARROS = {
  hatch: {
    x0: -58, x1: 58, rodas: [-37, 37], r: 10, farol: 57,
    corpo: [[-56, -7], [-58, -13], [-58, -21], [-57, -30, -53, -33], [-47, -43], [-45, -46, -38, -46], [-10, -48, 4, -45], [10, -44, 14, -41], [27, -30], [44, -29, 52, -24], [58, -21, 58, -14], [57, -7]],
    vidros: [[[-46, -32], [-41, -42], [-13, -43], [-13, -32]], [[-9, -32], [-9, -43], [3, -42], [8, -41, 11, -38], [18, -32]]], traseiro: [[-55, -33], [-49, -42], [-46, -42], [-51, -33]],
    frente: [[16, -40], [19, -39], [28, -31], [25, -31]], coluna: -11, porta: [-43, 21], cinto: -31, lanterna: [-58, -31, 6, 9]
  },
  seda: {
    x0: -65, x1: 64, rodas: [-41, 41], r: 10, farol: 63,
    corpo: [[-63, -7], [-65, -13], [-65, -23], [-65, -30, -60, -31], [-42, -33], [-29, -42], [-25, -45, -17, -45], [-4, -46, 4, -44], [10, -43, 14, -40], [27, -30], [48, -28, 57, -23], [64, -20, 64, -13], [63, -7]],
    vidros: [[[-38, -32], [-27, -41], [-9, -42], [-9, -32]], [[-5, -32], [-5, -42], [4, -41], [8, -40, 11, -38], [18, -32]]], traseiro: null,
    frente: [[15, -39], [18, -38], [28, -31], [25, -31]], coluna: -7, porta: [-34, 21], cinto: -31, lanterna: [-65, -29, 7, 7]
  }
};
function modeloDoCarro(cor) { return corRGB(cor)[1] % 2 ? 'seda' : 'hatch'; }
// vazio: sem ninguem no volante (parado, com todo mundo do lado de fora). O carro da historia (COR_CARRO) leva a cadeirinha no banco de tras em toda cena
function arteCarro(modelo, cor, vazio) {
  return arteV('carro' + modelo + cor + (vazio ? 'vazio' : ''), () => {
    const C = CARROS[modelo], { x0, x1, rodas, r } = C, F = folhaV(x1 - x0 + 24, 68, 12 - x0, 58);
    const claro = misturar(cor, '#ffffff', 0.32), brilho = misturar(cor, '#ffffff', 0.62), meio = misturar(cor, '#1a1030', 0.22), esc = misturar(cor, '#1a1030', 0.45), fundo = misturar(cor, '#120a1c', 0.68), W = x1 - x0 + 8, X = x0 - 4;
    F.p(C.corpo, cor);
    F.modo('source-atop');
    F.r(X, -48, W, 4, claro); F.r(X, -48, W, 2, brilho);
    F.r(X, -30, W, 1, brilho); F.r(X, -29, W, 2, claro); F.trama(X, -27, W, claro);          // ombro da lataria pega a luz
    F.trama(X, -21, W, meio); F.r(X, -20, W, 6, meio); F.trama(X, -14, W, esc); F.r(X, -13, W, 8, esc);
    F.r(X, -22, W, 1, esc);                                                                   // vinco
    F.p([[x1 - 9, -24], [x1 + 2, -22], [x1 + 2, -5], [x1 - 5, -5]], esc); F.p([[x0 - 2, -28], [x0 + 3, -28], [x0 + 4, -5], [x0 - 2, -5]], esc);
    // vidros: moldura preta, reflexo do ceu e quem dirige
    for (const v of C.vidros) F.p(v, '#15131b');
    if (C.traseiro) { F.p(C.traseiro, '#15131b'); F.p(C.traseiro.map(([x, y]) => [x * 0.98 - 0.2, y + 0.8]), '#4a5680'); }
    F.p(C.frente, '#4a5680');
    const [vt, vd] = C.vidros;
    F.g.save(); F.g.beginPath(); F.g.rect(X, -41, W, 8); F.g.clip();
    const dentro = (v, d) => { const cx = v.reduce((s, q) => s + q[q.length - 2], 0) / v.length; return v.map(q => q.map((n, i) => i % 2 ? n : n + (n > cx ? -d : d))); };
    F.p(dentro(vt, 1.5), '#2d3658'); F.p(dentro(vd, 1.5), '#2d3658');
    F.g.restore();
    F.g.save(); F.g.beginPath(); F.g.rect(X, -41, W, 3); F.g.clip(); F.p(dentro(vt, 1.5), '#5d6c9c'); F.p(dentro(vd, 1.5), '#5d6c9c'); F.g.restore();
    if (cor === COR_CARRO) { F.r(-40, -39, 8, 7, '#15121c'); F.r(-39, -40, 6, 1, '#15121c'); F.r(-39, -39, 6, 7, '#77839a'); F.r(-38, -38, 4, 3, '#3f4c66'); F.r(-39, -39, 6, 1, '#a3aec2'); F.r(-37, -34, 2, 2, '#c0372e'); }   // a cadeirinha
    if (vazio) F.r(C.coluna + 5, -38, 5, 6, '#1b1826');   // so o encosto do banco da frente
    else { const hx = C.coluna + 6; F.r(hx + 1, -40, 6, 1, '#15121c'); F.r(hx, -39, 8, 5, '#15121c'); F.r(hx + 8, -37, 1, 2, '#15121c'); F.r(hx, -41, 2, 2, '#15121c'); F.r(hx + 5, -41, 2, 2, '#15121c'); F.r(hx + 1, -34, 7, 1, '#15121c'); }   // quem dirige
    F.r(C.coluna - 8, -37, 5, 5, '#1b1826');                                                   // encosto de cabeca do banco
    F.alfa(0.3); for (const bx of [vt[1][0] + 8, C.coluna + 15]) F.p([[bx, -41], [bx + 4, -41], [bx - 3, -33], [bx - 7, -33]], '#d5def7'); F.alfa(1);
    // portas, macanetas, friso, tampa do tanque
    const fresta = (x, y0, y1) => { F.r(x, y0, 1, y1 - y0, fundo); F.r(x + 1, y0, 1, y1 - y0, claro); };
    fresta(C.coluna, -31, -9); fresta(C.porta[1], -30, -9); fresta(C.porta[0] + 3, -31, -22);
    F.r(C.coluna - 8, -26, 6, 2, fundo); F.r(C.coluna - 8, -26, 6, 1, brilho); F.r(C.porta[1] - 27 + 2, -26, 6, 2, fundo); F.r(C.porta[1] - 25, -26, 6, 1, brilho);
    F.r(C.rodas[0] + 14, -15, C.rodas[1] - C.rodas[0] - 28, 2, '#26222c');
    F.r(C.rodas[0] - 4, -27, 4, 4, esc); F.r(X, -8, W, 4, '#26222c'); F.r(X, -8, W, 1, fundo);
    // para-choques, farol que dobra a quina, lanterna
    F.r(x1 - 9, -12, 12, 5, '#26222c'); F.r(x0 - 2, -12, 10, 5, '#26222c'); F.r(x1 - 5, -11, 4, 2, '#e8dcae');
    F.p([[x1 - 13, -26], [x1 - 6, -25], [x1 + 2, -20], [x1 + 2, -17], [x1 - 9, -20]], '#15131b'); F.p([[x1 - 10, -25], [x1 - 6, -24], [x1 + 1, -20], [x1 + 1, -18], [x1 - 7, -21]], '#fff8dc'); F.r(x1 - 11, -24, 2, 2, '#f08a2c');
    const [lx, ly, lw, lh] = C.lanterna; F.r(lx - 1, ly - 1, lw + 1, lh + 2, '#15131b'); F.r(lx, ly, lw - 1, lh, '#d8342c'); F.r(lx, ly, lw - 1, 1, '#ff8a78'); F.r(lx, ly + lh - 3, lw - 1, 2, '#f0b8a0');
    for (const rx of rodas) { F.d(rx, -r + 1, r + 3, claro); F.d(rx, -r + 2, r + 3, fundo); F.d(rx, -r + 2, r + 1, '#0c0910'); }
    F.modo('source-over');
    F.r(C.porta[1] - 5, -34, 6, 4, fundo); F.r(C.porta[1] - 5, -34, 6, 1, claro);               // retrovisor
    if (modelo === 'hatch') { F.r(-49, -46, 7, 1, esc); }   // aerofolio
    F.contorno('#17111c'); F.guardarForma(); F.p([[C.vidros[0][1][0] - 3, -53], [C.vidros[0][1][0] - 2, -53], [C.vidros[0][1][0] + 5, -46], [C.vidros[0][1][0] + 4, -46]], '#17111c');   // antena
    F.modo('destination-over'); F.r(x0 + 12, -6, x1 - x0 - 24, 3, '#100c14'); F.sombra(x0, x1, 0, 0.8);
    return F;
  });
}
function desenharCarroV(x, y, lado, cor, giro, op) {   // x = meio do carro na tela, y = chao, lado 1 vai pra direita. op: vazio (ninguem no volante), apagado (sem farol nem lanterna)
  const o = op || {}, modelo = modeloDoCarro(cor), C = CARROS[modelo], A = arteCarro(modelo, cor, o.vazio);
  taparLuz(A, x, y, lado);
  const quica = Math.floor(giro * 1.3) % 3 === 0 ? 1 / escala : 0;   // a suspensao mexe um pixel de tela
  ctx.save(); ctx.translate(x, y); if (lado < 0) ctx.scale(-1, 1);
  porArte(A, 0, -quica);
  ctx.restore();
  for (const rx of C.rodas) desenharRodaV(lado > 0 ? x + rx : x - rx - 1, y - C.r, C.r, giro, 'carro');
  if (o.apagado) return;
  const fx = x + lado * (C.farol - 4), tx = x - lado * (C.farol - 2);
  luzPintar(lado > 0 ? fx - 4 : fx - 3, y - 24, 7, 5, '#ffffff'); luzPintar(tx - 3, y + C.lanterna[1], 6, C.lanterna[3], '#ffd8d0');
  haloV(fx + lado * 2, y - 21, 9, '#fff6c0', 0.6); haloV(tx, y - 25, 7, '#ff3020', 0.45);
  fachoFarol(x + lado * C.farol, y - 20, lado, 40, '#ffe9a8', 0.4); luzPonto(x + lado * (C.farol + 24), y - 1, 30, '#f0dca0', 3, 0.22);
}

// ---------- O CARRO ABERTO ----------
// O MESMO hatch da rua, do posto e da roca (CARROS.hatch), visto de perto, pra quando a cena se passa dentro dele (garagem, Cenas 7 e 8).
// Tudo que faz o carro ser aquele carro vem na mesma ordem e com os mesmos tons do arteCarro: ombro claro, vinco, faixa preta, lanterna em pe
// com o re claro, farol que dobra a quina, roda de 5 raios, aerofolio, retrovisor, macanetas e antena. Mudou la, muda aqui.
// Sao duas folhas: "fundo" (o lado de la da cabine, com os vidros vazados: a rua passa atras das pessoas) e "frente" (a lataria de ca, com
// as janelas vazadas). Quem esta dentro e desenhado entre as duas. zero = (meio do carro, chao); y pra cima e negativo.
const ABERTO = {
  x0: -131, x1: 138, rodas: [-85, 90], r: 19, farol: 137, coluna: -11, cinto: -48,
  corpo: [[-125, -13], [-131, -24], [-131, -42], [-130, -53, -122, -56], [-108, -86], [-104, -95, -88, -95], [-20, -100, 24, -95], [39, -93, 49, -85], [77, -53], [112, -51, 127, -41], [138, -36, 138, -24], [136, -13]],
  vidros: [[[-111, -50], [-97, -85], [-94, -87], [-15, -89], [-15, -50]], [[-7, -50], [-7, -89], [23, -88], [35, -87, 42, -80], [67, -50]]],
  traseiro: [[-124, -56], [-112, -84], [-105, -86], [-117, -56]], frente: [[48, -81], [53, -80], [76, -53], [71, -52]],
  lampada: [[114, -44], [124, -42], [139, -34], [139, -30], [122, -35]],
  painel: [62, -56], volante: [57, -58], cadeirinha: [-113, -87]
};
function arteCarroAberto(cor) {
  return arteV('aberto' + cor, () => {
    const C = ABERTO, { x0, x1, rodas, r } = C, W = x1 - x0 + 12, X = x0 - 6, nova = () => folhaV(W + 12, 124, 12 - x0, 112);
    const claro = misturar(cor, '#ffffff', 0.32), brilho = misturar(cor, '#ffffff', 0.62), meio = misturar(cor, '#1a1030', 0.22), esc = misturar(cor, '#1a1030', 0.45), fundo = misturar(cor, '#120a1c', 0.68), borr = '#15131b';
    const menor = (v, d) => { const cx = v.reduce((s, q) => s + q[q.length - 2], 0) / v.length, cy = v.reduce((s, q) => s + q[q.length - 1], 0) / v.length; return v.map(q => q.map((n, i) => n + (i % 2 ? (n > cy ? -d : d) : (n > cx ? -d : d)))); };
    const desce = (v, d) => v.map(q => q.map((n, i) => i % 2 ? n + d : n));

    // ---- o lado de la: forro, portas de longe, vidros vazados, bancos ----
    const B = nova();
    B.p([[-125, -20], [-127, -52], [-109, -86], [-104, -92, -88, -92], [-20, -97, 24, -92], [37, -90, 47, -83], [76, -52], [76, -20]], '#221f2b');
    B.modo('source-atop');
    B.r(X, -98, W, 9, '#322e3c'); B.r(X, -89, W, 1, '#15121c');                                  // forro do teto
    B.r(X, -56, W, 40, '#1b1822'); B.r(X, -56, W, 1, '#3a3546'); B.r(X, -55, W, 1, '#2b2735');    // porta de la
    B.modo('destination-out');
    for (const v of [[[-118, -58], [-107, -82], [-101, -84], [-101, -58]], [[-96, -58], [-96, -85], [-22, -86], [-22, -58]], [[-14, -58], [-14, -86], [24, -85], [33, -84, 40, -78], [57, -58]]]) B.p(v, '#000');
    B.p([[46, -80], [51, -80], [74, -53], [63, -58]], '#000');                                     // o para-brisa
    B.modo('source-over');
    B.alfa(0.34); B.p([[-118, -58], [-107, -82], [-97, -86], [-22, -87], [24, -86], [35, -84, 42, -78], [74, -53], [58, -57]], '#0b0d1a'); B.alfa(1);   // o vidro de la escurece a rua
    for (const x of [-80, 6]) { B.r(x, -88, 13, 1, '#5a5466'); B.r(x, -87, 1, 2, '#5a5466'); B.r(x + 12, -87, 1, 2, '#5a5466'); }   // alcas do teto
    B.r(31, -91, 12, 3, '#3d3848'); B.r(31, -91, 12, 1, '#565064');                                // quebra-sol
    // bancos: encosto reclinado com costura; o encosto de cabeca vem logo em cima, preso em duas hastes curtas
    const banco = (x, tom) => {
      const [k, l, s] = tom ? ['#38323f', '#4b4453', '#28232f'] : ['#443d4c', '#5d5567', '#302a37'];
      for (const h of [-6, 0]) B.r(x + h, -73, 1, 4, '#8d8794');
      B.p([[x - 9, -20], [x - 15, -64], [x - 13, -70, x - 5, -70], [x + 6, -70, x + 8, -64], [x + 15, -20]], borr); B.p([[x - 8, -20], [x - 14, -64], [x - 12, -69, x - 5, -69], [x + 5, -69, x + 7, -64], [x + 14, -20]], k);
      B.p([[x - 13, -64], [x - 11, -68, x - 5, -68], [x - 2, -68], [x - 7, -66, x - 8, -62], [x - 3, -20], [x - 7, -20]], l); B.p([[x + 2, -66], [x + 6, -64], [x + 13, -20], [x + 8, -20]], s); B.r(x - 4, -66, 1, 40, s);
      B.p([[x - 11, -72], [x - 12, -80], [x - 11, -84, x - 6, -84], [x + 2, -84, x + 4, -81], [x + 5, -72]], borr);
      B.p([[x - 10, -73], [x - 11, -80], [x - 10, -83, x - 6, -83], [x + 1, -83, x + 3, -80], [x + 4, -73]], k); B.r(x - 9, -82, 9, 1, l); B.r(x - 10, -80, 1, 7, l); B.r(x + 1, -80, 2, 7, s);
    };
    banco(-90, 1); banco(-56, 1); banco(16, 1); banco(-17, 0);
    B.r(-19, -84, 2, 30, '#17141d'); B.r(-19, -66, 3, 3, '#8d8794');                               // cinto pendurado na coluna
    B.p([[53, -48], [56, -55], [62, -59], [73, -55], [77, -48]], borr); B.p([[55, -48], [57, -54], [62, -58], [72, -54], [75, -48]], '#2d2936'); B.p([[57, -54], [62, -58], [72, -54], [70, -54], [62, -57]], '#4a4456');   // painel

    // ---- o lado de ca ----
    const F = nova();
    F.p(C.corpo, cor);
    F.modo('source-atop');
    F.p(C.corpo, brilho); F.p(desce(C.corpo, 2), claro); F.p(desce(C.corpo, 5), cor);              // a luz acompanha a curva do teto e do capo
    F.r(X, -47, 76 - X, 1, brilho); F.r(X, -46, 90 - X, 3, claro); F.trama(X, -43, W, claro); F.trama(X, -42, W, claro);   // ombro da lataria
    F.trama(X, -36, W, meio); F.r(X, -35, W, 1, esc); F.r(X, -34, W, 1, misturar(cor, '#ffffff', 0.14)); F.r(X, -33, W, 9, meio);   // vinco
    F.trama(X, -25, W, esc); F.trama(X, -24, W, esc); F.r(X, -23, W, 14, esc);
    F.p([[x1 - 19, -40], [x1 + 3, -38], [x1 + 3, -8], [x1 - 11, -8]], esc); F.p([[x0 - 3, -51], [x0 + 4, -51], [x0 + 6, -8], [x0 - 3, -8]], esc);
    F.p([[-106, -87], [-103, -88], [-115, -57], [-118, -56]], claro); F.r(C.coluna - 2, -89, 1, 40, claro); F.r(C.coluna + 3, -89, 1, 40, esc);   // luz na quina das colunas
    // janelas: moldura de borracha, friso e o vidro vazado
    for (const v of C.vidros) F.p(menor(v, -2), borr);
    const ceu = (v, y, h) => { F.p(v, '#4a5680'); F.g.save(); F.g.beginPath(); F.g.rect(X, y, W, h); F.g.clip(); F.p(v, '#5d6c9c'); F.g.restore(); };
    F.p(C.traseiro, borr); ceu(menor(C.traseiro, 1.2), -84, 9); F.p(menor(C.frente, -1), borr); ceu(C.frente, -82, 10);
    F.r(-110, -48, 94, 1, '#6d6a74'); F.r(-8, -48, 74, 1, '#6d6a74');
    // portas, macanetas, tampa do tanque, friso preto
    const fresta = (x, a, b) => { F.r(x, a, 2, b - a, fundo); F.r(x + 2, a, 1, b - a, claro); };
    fresta(C.coluna, -47, -14); fresta(62, -47, -14); fresta(-104, -47, -33);
    for (const hx of [C.coluna - 18, 39]) { F.r(hx - 1, -42, 14, 6, meio); F.r(hx, -41, 12, 4, fundo); F.r(hx, -41, 12, 1, borr); F.r(hx + 1, -40, 11, 2, claro); F.r(hx + 1, -40, 11, 1, brilho); F.r(hx + 14, -40, 2, 2, fundo); }
    F.r(-119, -44, 9, 9, fundo); F.r(-118, -43, 7, 7, cor); F.r(-118, -43, 7, 1, claro); F.r(-112, -40, 1, 2, fundo);
    F.r(rodas[0] + 26, -24, rodas[1] - rodas[0] - 52, 4, '#26222c'); F.r(rodas[0] + 26, -24, rodas[1] - rodas[0] - 52, 1, '#4c4754'); F.r(X, -15, W, 8, '#26222c'); F.r(X, -15, W, 1, fundo);
    // para-choques, milha, farol que dobra a quina com o pisca laranja, lanterna
    F.p([[x1 - 19, -22], [x1 + 3, -22], [x1 + 3, -8], [x1 - 19, -8]], '#26222c'); F.r(x1 - 19, -22, 24, 1, '#4c4754'); F.r(x0 - 3, -22, 20, 14, '#26222c'); F.r(x0 - 3, -22, 20, 1, '#4c4754'); F.r(x1 - 11, -18, 8, 4, borr); F.r(x1 - 10, -17, 6, 2, '#e8dcae');
    F.p([[x1 - 30, -46], [x1 - 14, -44], [x1 + 3, -35], [x1 + 3, -28], [x1 - 21, -34]], borr); F.p(C.lampada, '#fff8dc'); F.p([[x1 - 28, -45], [x1 - 24, -45], [x1 - 16, -36], [x1 - 20, -36]], '#f08a2c');
    F.p([[x1 - 12, -40], [x1 - 6, -38], [x1 - 5, -35], [x1 - 11, -36]], '#d8d2c0'); F.r(x1 - 10, -39, 3, 2, '#ffffff');
    F.r(x0 - 2, -57, 13, 23, borr); F.p([[x0 - 1, -35], [x0 - 1, -56], [x0 + 8, -56], [x0 + 10, -48], [x0 + 9, -35]], '#d8342c'); F.r(x0, -56, 8, 2, '#ff8a78'); F.trama(x0, -53, 9, '#ff8a78'); F.r(x0 - 1, -43, 11, 4, '#f0b8a0'); F.r(x0 - 1, -39, 11, 1, borr); F.r(x0 - 1, -47, 11, 1, '#8e1e1a');
    for (const rx of rodas) { F.d(rx, -r + 1, r + 5, claro); F.d(rx, -r + 2, r + 5, fundo); F.d(rx, -r + 3, r + 3, '#0c0910'); }
    F.modo('source-over');
    F.r(-111, -96, 17, 3, esc); F.r(-111, -96, 17, 1, claro); F.r(-106, -93, 6, 2, fundo);   // aerofolio
    F.modo('destination-out'); for (const v of C.vidros) F.p(v, '#000'); F.modo('source-over');
    for (const [i, bx] of [[0, -82], [0, -46], [1, 18]]) {   // reflexo fino por cima de quem esta dentro
      F.g.save(); F.g.beginPath(); F.g.rect(C.vidros[i][0][0], -87, 90, 36); F.g.clip(); F.alfa(0.07); F.p([[bx, -88], [bx + 9, -88], [bx - 7, -50], [bx - 16, -50]], '#d5def7'); F.p([[bx + 12, -88], [bx + 14, -88], [bx - 2, -50], [bx - 4, -50]], '#d5def7'); F.alfa(1); F.g.restore();
    }
    F.p([[64, -58], [73, -59], [76, -56], [75, -49], [65, -49]], borr); F.p([[65, -57], [72, -58], [75, -55], [74, -51], [66, -51]], meio); F.r(66, -57, 7, 1, claro); F.r(65, -49, 5, 2, borr);   // retrovisor
    F.contorno('#17111c');
    F.p([[-96, -108], [-94, -108], [-86, -95], [-88, -95]], '#17111c');                              // antena
    F.modo('destination-over'); F.r(x0 + 22, -12, x1 - x0 - 44, 6, '#100c14'); F.sombra(x0, x1, 0, 0.8);
    return { fundo: B, frente: F };
  });
}
// x = meio do carro na tela, y = chao. dentro(): desenha as pessoas e o que mais estiver na cabine (some atras da porta e nunca sai pelo vidro)
function desenharCarroAberto(x, y, cor, giro, dentro, op) {
  const C = ABERTO, A = arteCarroAberto(cor), o = op || {};
  porArte(A.fundo, x, y);
  ctx.save(); ctx.beginPath(); [[-122, -40], [-122, -54], [-106, -92], [-20, -96], [30, -94], [50, -82], [74, -52], [74, -40]].forEach(([a, b], i) => i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b)); ctx.closePath(); ctx.clip();
  dentro(); ctx.restore();
  porArte(A.frente, x, y);
  for (const rx of C.rodas) desenharRodaV(x + rx, y - C.r, C.r, giro || 0, 'carro');
  // as mesmas luzes do carro visto de fora (desenharCarroV). A luz do farol tem a forma do farol
  const f = o.farol === undefined ? 1 : o.farol, fx = x + C.farol, forma = (pts, k) => encomenda(FILAL, pintaForma, Math.round(x), Math.round(y), pts, k);
  if (f > 0) { forma(C.lampada, misturar(LUZ.ambiente, '#ffffff', f)); haloV(fx - 4, y - 36, 17, '#fff6c0', 0.5 * f); fachoFarol(fx + 1, y - 34, 1, 90, '#ffe9a8', 0.42 * f); luzPonto(fx + 46, y - 2, 58, misturar(LUZ.ambiente, '#f0dca0', f), 3, 0.22); }
  const re = o.freia ? 1 : 0.35 + 0.4 * f;
  forma(TRAS_ABERTO, misturar(LUZ.ambiente, '#ffd8d0', re)); haloV(x + C.x0 + 2, y - 46, o.freia ? 18 : 13, '#ff3020', 0.55 * re);
}
