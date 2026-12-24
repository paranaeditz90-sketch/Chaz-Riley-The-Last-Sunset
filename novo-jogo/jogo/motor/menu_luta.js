/* ---------- menu inicial: a luta de fundo ----------
   Depois de "Jogar", atras das escolhas, passa em laco uma luta dos quatro contra os zumbis, filmada como cinema:
   varios planos curtos, com camera, paralaxe, clarao de tiro, camera lenta e quadro de impacto.
   Nada aqui e redesenhado: corpo, arma na pata, cara e zumbi sao as folhas do jogo, montadas com as mesmas funcoes
   (montarSegurada, desenharBraco...). Nao mexe em pers, zumbis nem em nada da partida.
   A tela desta luta tem a resolucao da arte; zoom, tremida e o resto do movimento da camera sao transform do CSS (a placa faz).
   Mundo de cada plano: x livre, chao em y = 0. */
const MG = 12;   // folga em volta da vista, pra camera tremer sem mostrar a borda
const lutaTela = el('inicioLuta'), lutaCtx = lutaTela.getContext('2d', NA_MEMORIA);
let lu = null, lutaTempo = 0;

// ---------- cenarios (faixas de paralaxe que se repetem a cada 512 px) ----------
const FAIXA = 512;
function serraPx(g, h, base, ondas, cor, quina) {   // ondas com numero inteiro de voltas: a faixa emenda nela mesma
  for (let x = 0; x < FAIXA; x++) { let y = base; for (const [a, n, f] of ondas) y -= a * Math.sin(x / FAIXA * Math.PI * 2 * n + f); y = Math.round(y); ret(g, x, y, 1, h - y, cor); if (quina) ret(g, x, y, 1, 1, quina); }
}
function pinheiroPx(g, x, base, alt, cor, quina) {
  for (const ox of [x, x - FAIXA]) for (let r = 0; r < alt; r++) { const m = Math.round(r * 0.19 + (r % 8) * 0.8); ret(g, ox - m, base - alt + r, 2 * m + 1, 1, cor); if (quina && r % 8 > 5) ret(g, ox + m - 2, base - alt + r, 2, 1, quina); }
}
function sujarChao(g, h, cores, n, s) { for (let i = 0; i < n; i++) ret(g, Math.floor(hash(i, 3, s) * FAIXA), Math.floor(Math.pow(hash(i, 5, s), 1.5) * h), 2 + Math.floor(hash(i, 7, s) * 14), 1, cores[i % cores.length]); }
const AMBIENTES = {
  poente: {
    ceu(g, w, h) {
      degradePx(g, 0, 0, w, h, ['#2b1c4e', '#4a2860', '#7d3866', '#b54e63', '#e4735c', '#f9a265', '#ffd08a']);
      const cx = Math.round(w * 0.6), cy = h - 80;
      somarLuz(g, luzPx(w, h, cx, cy, 190, 120, '#ff9a50', 0.45, 8));
      for (let y = -38; y <= 38; y++) { const m = Math.floor(Math.sqrt(38 * 38 - y * y)); if (y > 2 && (y + 2) % 7 < 1 + y / 14) continue; ret(g, cx - m, cy + y, 2 * m, 1, y < -20 ? '#fff6cf' : y < 0 ? '#ffeaa6' : y < 18 ? '#ffd587' : '#ffbb6e'); }
      for (const [x, y, l, c] of [[0.08, 0.3, 120, '#6b3568'], [0.5, 0.2, 150, '#54306a'], [0.7, 0.44, 110, '#c55f66'], [0.02, 0.56, 90, '#d9745f'], [0.34, 0.64, 70, '#f39a66']]) for (let i = 0; i < 4; i++) ret(g, Math.round(x * w) + [10, 3, 0, 8][i], Math.round(y * h) + i * 2, l - [30, 9, 0, 18][i], 2, c);
    },
    faixas: [[0.08, 70, g => serraPx(g, 70, 34, [[12, 2, 1], [7, 5, 0.4], [3, 11, 2]], '#9a4560', '#c0605f')],
      [0.22, 66, g => { serraPx(g, 66, 46, [[8, 3, 2.2], [4, 7, 1]], '#6a2f58', '#8a3f5c'); for (let i = 0; i < 13; i++) pinheiroPx(g, Math.floor(hash(i, 1, 201) * FAIXA), 52, 16 + Math.floor(hash(i, 2, 201) * 14), '#5c2952'); }],
      [0.55, 60, g => {   // cerca, postes e capim contra o sol
        serraPx(g, 60, 54, [[3, 4, 0], [2, 9, 1]], '#3e1c42', '#6a2f4e');
        for (let x = 6; x < FAIXA; x += 32) { ret(g, x, 34, 3, 22, '#371940'); ret(g, x - 1, 33, 5, 2, '#371940'); } ret(g, 0, 39, FAIXA, 2, '#371940'); ret(g, 0, 46, FAIXA, 2, '#371940');
        for (let i = 0; i < 260; i++) ret(g, Math.floor(hash(i, 3, 207) * FAIXA), 48 + Math.floor(hash(i, 4, 207) * 4), 1, 9, i % 3 ? '#371940' : '#5a2748'); }]],
    chao(g, h) { degradePx(g, 0, 0, FAIXA, h, ['#5a2f4a', '#40213f', '#2c1735', '#1c0f29']); ret(g, 0, 0, FAIXA, 1, '#d9785c'); sujarChao(g, h, ['#7a3f50', '#4a2745', '#2a1533'], 150, 211); for (let i = 0; i < 180; i++) ret(g, Math.floor(hash(i, 1, 213) * FAIXA), -2, 1, 5, '#a5525a'); },
  },
  mata: {
    ceu(g, w, h) {
      degradePx(g, 0, 0, w, h, ['#0b1030', '#101a44', '#1a2a5a', '#28406e', '#3f5f82']);
      for (let i = 0; i < 90; i++) ret(g, Math.floor(hash(i, 1, 221) * w), Math.floor(hash(i, 2, 221) * h * 0.6), 1, 1, i % 4 ? '#6f86c0' : '#e6ecff');
      const cx = Math.round(w * 0.36), cy = Math.round(h * 0.33);
      somarLuz(g, luzPx(w, h, cx, cy, 130, 110, '#8fb4e8', 0.35, 7)); elipsePx(g, cx, cy, 24, 24, '#dfe9f5'); elipsePx(g, cx - 2, cy - 2, 21, 21, '#f4f8ff');
      for (const [x, y, r] of [[-8, -6, 5], [7, 5, 4], [-3, 10, 3], [9, -9, 2]]) elipsePx(g, cx + x, cy + y, r, r, '#cddaea');
    },
    faixas: [[0.1, 110, g => { for (let i = 0; i < 26; i++) pinheiroPx(g, Math.floor(hash(i, 1, 231) * FAIXA), 110, 26 + Math.floor(hash(i, 2, 231) * 26), '#27426a'); ret(g, 0, 98, FAIXA, 12, '#27426a'); }],
      [0.25, 130, g => { for (let i = 0; i < 13; i++) pinheiroPx(g, Math.floor(hash(i, 1, 233) * FAIXA), 130, 34 + Math.floor(hash(i, 2, 233) * 40), '#1a2f52', '#24406a'); ret(g, 0, 120, FAIXA, 10, '#1a2f52'); }],
      [0.6, 170, g => { for (let i = 0; i < 9; i++) { const x = Math.floor((i + hash(i, 1, 235) * 0.7) * FAIXA / 9), l = 7 + Math.floor(hash(i, 2, 235) * 6); ret(g, x, 0, l, 170, '#0f1c38'); ret(g, x, 0, 2, 170, '#223960'); ret(g, x - 2, 160, l + 4, 10, '#0f1c38'); for (let k = 0; k < 4; k++) { const y = 20 + Math.floor(hash(i, k, 237) * 90), s = k % 2 ? 1 : -1; for (let q = 0; q < 16; q++) ret(g, x + (s > 0 ? l + q : -q), y - (q >> 1), 1, q < 8 ? 3 : 2, '#0f1c38'); } }
        for (let i = 0; i < 200; i++) ret(g, Math.floor(hash(i, 3, 239) * FAIXA), 158 + Math.floor(hash(i, 4, 239) * 6), 1, 10, '#13243f'); }]],
    chao(g, h) { degradePx(g, 0, 0, FAIXA, h, ['#22405a', '#182e48', '#101f36', '#0a1426']); ret(g, 0, 0, FAIXA, 1, '#4f7f94'); sujarChao(g, h, ['#2c5068', '#1b3550', '#0e1b30'], 150, 241); for (let i = 0; i < 200; i++) ret(g, Math.floor(hash(i, 1, 243) * FAIXA), -3, 1, 6, i % 2 ? '#2f5a6c' : '#1c3a50'); },
  },
  cidade: {
    chuva: true,
    ceu(g, w, h) {
      degradePx(g, 0, 0, w, h, ['#140f2e', '#22184a', '#3a2464', '#5c3274', '#8a4478', '#b45c74']);
      for (let i = 0; i < 12; i++) { const x = Math.floor(hash(i, 1, 251) * w) - 40, y = Math.floor(hash(i, 2, 251) * h * 0.5); for (let k = 0; k < 5; k++) ret(g, x + [16, 5, 0, 4, 20][k], y + k * 2, 90 - [36, 12, 0, 10, 44][k], 2, i % 2 ? '#1d1440' : '#2c1c54'); }
    },
    faixas: [[0.08, 120, g => { for (let x = 0, i = 0; x < FAIXA; i++) { const l = 18 + Math.floor(hash(i, 1, 253) * 18), a = 44 + Math.floor(hash(i, 2, 253) * 66); ret(g, x, 120 - a, Math.min(l, FAIXA - x), a, i % 2 ? '#4b2c66' : '#42275e'); for (let y = 126 - a; y < 116; y += 6) for (let q = x + 3; q < x + l - 3; q += 5) if (hash(q, y, 255) > 0.8) ret(g, q, y, 2, 2, '#b07a86'); x += l; } }],
      [0.24, 130, g => { for (let x = 0, i = 0; x < FAIXA; i++) { const l = 30 + Math.floor(hash(i, 1, 257) * 26), a = 50 + Math.floor(hash(i, 2, 257) * 62), L = Math.min(l, FAIXA - x); ret(g, x, 130 - a, L, a, '#251843'); ret(g, x, 130 - a, L, 2, '#4a3068'); ret(g, x, 130 - a, 1, a, '#38245a'); if (i % 3 === 0) { ret(g, x + 8, 122 - a, 10, 8, '#251843'); ret(g, x + 12, 108 - a, 1, 14, '#251843'); }
        for (let y = 138 - a; y < 124; y += 8) for (let q = x + 5; q < x + L - 5; q += 8) if (hash(q, y, 259) > 0.62) { ret(g, q, y, 3, 4, hash(y, q, 259) > 0.35 ? '#ffc774' : '#f58f68'); } x += l; } }],
      [0.62, 108, g => {   // muro, lojas fechadas e postes
        ret(g, 0, 62, FAIXA, 46, '#1a1234'); ret(g, 0, 62, FAIXA, 2, '#4a3068');
        for (let x = 10, i = 0; x < FAIXA - 60; x += 84, i++) { ret(g, x, 72, 54, 36, '#2a1c4a'); for (let y = 74; y < 106; y += 4) ret(g, x + 2, y, 50, 1, '#3c2a60'); ret(g, x - 2, 66, 58, 6, ['#7a2f52', '#2f5a72', '#6a4a7a'][i % 3]); for (let q = 0; q < 58; q += 8) ret(g, x - 2 + q, 66, 4, 6, ['#a8465e', '#447d8e', '#8a629a'][i % 3]); }
        for (const x of [78, 246, 414]) { ret(g, x, 6, 3, 102, '#120c26'); ret(g, x, 6, 22, 3, '#120c26'); ret(g, x + 14, 9, 9, 3, '#ffe6b0'); for (let y = 12; y < 108; y += 1) { const m = Math.round((y - 12) * 0.32) + 4; ret(g, x + 18 - m, y, 2 * m, 1, 'rgba(255,205,130,' + (0.15 * (1 - y / 130)).toFixed(3) + ')'); } } }]],
    chao(g, h) { degradePx(g, 0, 0, FAIXA, h, ['#3d2c5c', '#2b1e47', '#1c1434', '#120c24']); ret(g, 0, 0, FAIXA, 1, '#8a6a9a'); sujarChao(g, h, ['#5a4078', '#241a40', '#7a5284'], 170, 261); for (const x of [96, 264, 432]) for (let y = 4; y < 34; y += 2) ret(g, x - 9 + (y * 7 % 5), y, 18 - (y % 6), 1, 'rgba(255,205,130,.22)'); },
  },
};
// depois dos cenarios, deixa prontas as armas giradas (cada angulo novo custa caro na primeira vez)
const aquecer = [];
for (const a of ['escopeta', 'submetralhadora', 'fuzil', 'pistola']) for (const f of [1, -1]) aquecer.push([a, 0, f]);
for (const a of ['facao', 'marreta']) for (let g = -180; g <= 180; g += 5) aquecer.push([a, g, 1]);
let vezAquecer = 0;
// pinta um pedaco por vez (chamado a cada quadro do menu), pra entrada na luta nao engasgar
function prepararFundo(w, h, tudo) {
  const chave = w + 'x' + h;
  if (!lu || lu.chave !== chave) {
    const W = w + 2 * MG, H = h + 2 * MG, foco = Math.round(h * 0.37), falta = [];
    lu = { chave, w, h, W, H, foco, amb: {}, atores: novoCanvas(W, H), sil: novoCanvas(W, H), falta, pronta: false };
    for (const n in AMBIENTES) {
      const A = AMBIENTES[n], R = lu.amb[n] = { chuva: A.chuva, faixas: [] }, hc = foco + MG + 44;
      falta.push(() => { R.ceu = novoCanvas(W, hc); A.ceu(R.ceu.getContext('2d'), W, hc); });
      for (const [f, alt, pinta] of A.faixas) falta.push(() => { const c = novoCanvas(FAIXA, alt); pinta(c.getContext('2d')); R.faixas.push([f, c]); });
      falta.push(() => { const hh = H - foco - MG + 40, c = novoCanvas(FAIXA, hh + 6), g = c.getContext('2d'); g.translate(0, 6); A.chao(g, hh); R.chao = c; });
    }
    falta.push(() => { lu.clarao = luzPx(150, 130, 75, 65, 75, 65, '#ffb45a', 0.5, 5); lu.brasa = luzPx(160, 90, 80, 60, 80, 56, '#ff7a30', 0.55, 6); });
    lutaTela.width = W; lutaTela.height = H;
  }
  if (lu.pronta) { if (aquecer.length && ++vezAquecer % 6 === 0) { const [a, g, f] = aquecer.shift(); imagemArma(ARMAS[a].visual, g, f, null); } return; }   // uma a cada 6 quadros: nao se nota
  do { const f = lu.falta.shift(); if (f) f(); } while (tudo && lu.falta.length);
  if (!lu.falta.length) lu.pronta = true;
}

// ---------- atores: as folhas do jogo ----------
let LX = 0, LY = 0;   // canto da vista no mundo (inteiro)
const Fo = (nome, olha) => (olha < 0 ? espelho : imgs)[nome];
function sombraL(g, x, l) { g.globalAlpha = 0.38; elipsePx(g, Math.round(x) - LX, -LY + 1, l, 2, '#0c0818'); g.globalAlpha = 1; }
function golpeEm(arma, t) {   // os mesmos tres momentos do golpe da partida (sistemas/arma.js, GOLPES)
  const D = ARMAS[arma], K = GOLPES[D.estilo] || GOLPES.golpe, p = D.pose, mix = (a, b, k) => [0, 1, 2].map(i => misturarArma(a[i], b[i], k));
  if (t < 0) { const u = Math.max(0, 1 + t / 0.25), m = mix([p.solta || 0, p.x, p.alt], [K.prepara[0] + (K.prepara[0] < -90 ? 360 : 0), K.prepara[1], K.prepara[2]], u); return { ang: m[0], x: m[1], alt: m[2] }; }
  if (t < 0.09) { const m = mix(K.prepara, K.bate, t / 0.09); return { ang: m[0], x: m[1], alt: m[2], rastro: { de: K.prepara[0], ate: m[0], a: 0.8 } }; }
  const m = mix(K.bate, K.fim, (t - 0.09) / 0.1), r = t < 0.17 ? { de: misturarArma(K.prepara[0], K.bate[0], (t - 0.09) / 0.08 * 0.8), ate: K.bate[0], a: 0.6 * (0.17 - t) / 0.08 } : null;
  return { ang: m[0], x: m[1], alt: m[2], rastro: r };
}
// um dos quatro. o: { arma, pose, clarao, coice, bomba, em (cara), boca }. Devolve a boca do cano no mundo
function heroi(g, id, tipo, q, x, y, olha, o) {
  o = o || {};
  const nome = id + tipo[0].toUpperCase() + tipo.slice(1), dy = tipo === 'parado' || tipo === 'pegar' ? 1 : 0, X = Math.round(x) - LX, Y = Math.round(y) - LY, dx = X - 26, ddy = Y - 63 + dy;
  let H = null, folha = nome;
  if (o.arma) {
    const D = ARMAS[o.arma], A = ARTE_ARMAS[D.visual], p = D.pose || {}, W = (OMBROS[tipo] || [])[q] || OMBRO_PARADO, col = v => dx + (olha > 0 ? v : QL - 1 - v), c = o.coice || 0;
    const P = o.pose || (D.tipo === 'fogo' ? { ang: (o.ang || 0) - c * (p.duas ? 2 : 7), x: (p.x || 6) - c, alt: D.boca[1] + (A.boca[1] - A.cabo[1]), clarao: !!o.clarao, partes: null } : { ang: p.solta || 0, x: p.x, alt: p.alt });
    if (o.bomba) P.partes = { bomba: [-4, 0] };
    H = montarSegurada(o.arma, id, X, Y, olha, P, { perto: [col(W[0]), ddy + W[1]], longe: [col(W[2]), ddy + W[3]] });
    folha = folhaComArma(nome, !!H.m2) || nome;
    desenharSeguradaTras(g, H);
  }
  g.drawImage(Fo(folha, olha), q * QL, 0, QL, QA, dx, ddy, QL, QA);
  const R = ROSTOS.personagens[id], off = R && (R.quadros[tipo] || [])[q];
  if (off && (o.em || o.boca)) {   // a cara (bravo...) e a boca sao as folhas de rosto do jogo
    const img = Fo(R.folha, olha), ie = ROSTOS.emocoes.indexOf(o.em), n = ROSTOS.emocoes.length * 2, ox = dx + (olha < 0 ? -off[0] : off[0]), oy = ddy + off[1];
    if (ie >= 0) g.drawImage(img, (!off[2] ? ie * 2 : off[2] === 2 ? n + ROSTOS.bocas.length + ie : ie * 2 + 1) * QL, 0, QL, QA, ox, oy, QL, QA);
    if (o.boca) g.drawImage(img, (n + ROSTOS.bocas.indexOf(o.boca)) * QL, 0, QL, QA, ox, oy, QL, QA);
  }
  if (!H) return null;
  desenharSeguradaFrente(g, H);
  const b = H.ponto(H.A.boca || [H.A.ponta, H.A.cabo[1]]); return [b[0] + LX, b[1] + LY];
}
function largo(g, folha, q, x, y, olha) { const img = Fo(folha, olha); if (img) g.drawImage(img, q * LQ, 0, LQ, QA, Math.round(x) - LX - LQ / 2, Math.round(y) - LY - 62, LQ, QA); }
function propL(g, q, x, y, olha, giro) {
  const p = PEGADA[q] || [16, 16]; g.save(); g.translate(Math.round(x) - LX, Math.round(y) - LY); if (olha < 0) g.scale(-1, 1); if (giro) g.rotate(Math.round(giro / (Math.PI / 4)) * (Math.PI / 4)); g.drawImage(imgs.zumbiProps, q * 32, 0, 32, 32, -p[0], -p[1], 32, 32); g.restore();
}
// zumbi em pe, montado nas mesmas camadas de sistemas/zumbis.js (camadasZumbi). P = pose
function novoZ(x, tipo, cabeca, o) { return Object.assign({ tipo: tipo || 'normal', cabeca: cabeca || 0, x, y: 0, olha: -1, v: 14, dist: x * 3 % 32, est: 'anda', t: 0, f: (x * 7 % 6) }, o); }
function zumbiL(g, z, parte) {
  if (z.est === 'chao') { largo(g, folhaChao(z), z.t < 0.22 ? 4 : z.semCabeca ? 6 : 5, z.x, z.y, z.olha); return; }
  if (z.est === 'voa') { const f = 'zumbiCorredorArremesso' + (z.cabeca % 2 ? 'B' : ''); largo(g, f, z.y < 0 || z.t < 0.1 ? 1 + Math.floor(z.t * 9) % 2 : z.tc < 0.18 ? 3 : 4, z.x, z.y, -z.olha); return; }
  const q = z.est === 'agarra' ? 0 : Math.floor(Math.abs(z.dist) / 4) % 8, b = BOB[q] || 0, o = z.olha, X = Math.round(z.x) - LX - 26, Y = Math.round(z.y) - LY - 63, t = lutaTempo * 2.1 + z.f;
  const P = z.pose || (z.est === 'tonto' ? { inc: -3, cabX: -3, cabY: 0, bracoX: 0, bracoY: 2, desce: 1, alterna: 0 } : { inc: 2, cabX: Math.sin(t) * 1.3 + 1, cabY: 0, bracoX: 0, bracoY: -2, desce: 0, alterna: Math.sin(q * Math.PI / 4) * 2 });
  const inc = Math.round(P.inc) * o, de = Math.round(P.desce), I = n => Fo(folhaZ(z, n), o);
  const braco = frente => { const x = X + inc + Math.round(P.bracoX) * o, y = Y + b + de + Math.round(P.bracoY + (frente ? P.alterna : -P.alterna));
    if (frente && MAO_VARIANTE[z.tipo]) { const M = MAO_VARIANTE[z.tipo], mx_ = x + (o < 0 ? QL - 1 - M[0] : M[0]) + LX, my_ = y + M[1] + LY; if (z.tipo === 'sapador') propL(g, z.arma || 0, mx_, my_, o); else if (z.temMolotov) propL(g, 3 + Math.floor(lutaTempo * 9) % 2, mx_, my_, o); }
    g.drawImage(I('zumbiBracos'), (frente ? 0 : 1) * QL, 0, QL, QA, x, y, QL, QA); };
  if (parte !== 'frente') {
    if (!z.semBraco) braco(false);
    const c = I('zumbiCorpo'); g.drawImage(c, q * QL, CINTURA - 2, QL, QA - CINTURA + 2, X, Y + CINTURA - 2, QL, QA - CINTURA + 2); g.drawImage(c, q * QL, 0, QL, CINTURA, X + inc, Y + de, QL, CINTURA);
    if (!z.semCabeca) g.drawImage(I('zumbiCabecas'), (z.cabeca * 2 + (z.boca ? 1 : 0)) * QL, 0, QL, QA, X + inc + Math.round(P.cabX) * o, Y + b + de + Math.round(P.cabY), QL, QA);
  }
  if (parte !== 'tras') braco(true);
}
// ---------- o que voa: sangue, faisca, capsula, poeira ----------
function voa(s, x, y, n, dir, forca, cores, op) { op = op || {}; for (let i = 0; i < n && s.pt.length < 220; i++) { const a = -0.25 - Math.random() * 1.1, v = (40 + Math.random() * 130) * forca; s.pt.push({ x: x + (Math.random() - 0.5) * 5, y: y + (Math.random() - 0.5) * 5, vx: Math.cos(a) * v * dir * (Math.random() < 0.85 ? 1 : -0.5), vy: Math.sin(a) * v, g: op.g === undefined ? 420 : op.g, s: Math.random() < (op.grosso || 0.35) ? 2 : 1, cor: cores[Math.floor(Math.random() * cores.length)], vida: (op.vida || 0.9) * (0.6 + Math.random() * 0.6), fica: op.fica }); } }
const FAISCA = ['#fff6cc', '#ffd45e', '#ff9d2e'], POEIRA = ['#b98a86', '#8a6478', '#6a4a68'];
function passoVoa(s, dt) {
  for (const p of s.pt) { if (p.parou) { p.vida -= dt * 0.3; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; if (p.y > 0 && p.g > 0) { p.y = p.fundo || (p.fundo = Math.random() * 5); if (p.fica) { p.parou = true; p.vida = 1.5; } else { p.vy *= -0.4; p.vx *= 0.5; } } }
  s.pt = s.pt.filter(p => p.vida > 0);
}
function matar(s, z, dir, cabeca) {   // cai no lugar (folha do chao) ou, no corredor, sai voando
  if (z.est === 'chao' || z.est === 'voa') return;
  voa(s, z.x, -38, cabeca ? 46 : 26, dir, 1.1, CORES_SANGUE, { fica: true }); if (cabeca) { z.semCabeca = true; voa(s, z.x, -44, 10, dir, 1.4, [SG.osso, SG.carne], { fica: true, grosso: 0.8 }); }
  z.t = 0; if (z.tipo === 'corredor') { z.est = 'voa'; z.vx = dir * 170; z.vy = -150; z.tc = 0; } else { z.est = 'chao'; z.vx = dir * (cabeca ? 34 : 60); }
}
function passoZ(s, dt) {
  for (const z of s.z) {
    z.t += dt;
    if (z.est === 'anda') { z.x += z.v * z.olha * dt; z.dist += z.v * dt; }
    else if (z.est === 'tonto') { z.x += (z.vx || 0) * dt; z.vx = (z.vx || 0) * Math.pow(0.02, dt); }
    else if (z.est === 'chao') { z.x += z.vx * dt; z.vx *= Math.pow(0.004, dt); }
    else if (z.est === 'voa') { z.x += z.vx * dt; if (z.y < 0 || z.vy < 0) { z.y += z.vy * dt; z.vy += 460 * dt; if (z.y >= 0) { z.y = 0; z.vx *= 0.35; z.vy = 0; voa(s, z.x, -2, 10, 1, 0.5, POEIRA, { g: 60, vida: 0.5 }); s.treme = Math.max(s.treme, 2); } } else { z.tc += dt; z.vx *= Math.pow(0.01, dt); } }
  }
}
function tiro(s, b, dir, alc, n) { s.clarao = { x: b[0], y: b[1], t: 0.075 }; for (let i = 0; i < (n || 1); i++) s.riscos.push({ x: b[0] + dir * 6, y: b[1], x2: b[0] + dir * alc, y2: b[1] + (n > 1 ? (i - (n - 1) / 2) * 5 : (Math.random() - 0.5) * 5), t: 0.06 }); }
function capsulaL(s, b, dir, cor) { s.pt.push({ x: b[0] - dir * 14, y: b[1] - 2, vx: -dir * (30 + Math.random() * 40), vy: -110 - Math.random() * 40, g: 420, s: 2, cor, vida: 1.2 }); }
function somL(ev, vol) { if (audioPronto()) tocarSom(ev, { volume: vol === undefined ? 0.3 : vol }); }   // baixo: e fundo de menu
function noTempo(s, t) { return s.tAntes < t && s.t >= t; }   // passou por este instante agora
const macio = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const ciclo8 = (x, passo) => ((Math.floor(x / passo) % 8) + 8) % 8, paradoQ = (t, a) => Math.floor(t / 0.15 + a) % 16;

// ---------- os planos ----------
// dura: segundos de verdade. vel(T): camera lenta. cam(s,T): [x, zoom, y]. T = tempo de tela, s.t = tempo da acao
const PLANOS = [
  { amb: 'poente', dura: 3.4,   // os quatro lado a lado contra o sol, indo pra cima deles
    ini(s) { s.quem = [['frankie', 72, 'submetralhadora', 3], ['chaz', 28, 'escopeta', 0], ['rilley', -16, 'facao', 5], ['lm', -62, 'marreta', 2]]; s.z = [novoZ(178, 'normal', 0), novoZ(214, 'sapador', 0, { arma: 1 }), novoZ(236, 'normal', 1), novoZ(262, 'vomitador', 0), novoZ(290, 'normal', 0)]; },
    cam: (s, T) => [-26 + T * 28, 1.52 - 0.3 * macio(T / 3.4), -34],
    passo(s) { if (noTempo(s, 0.3)) somL('zumbi_gemido', 0.25); if (noTempo(s, 2.5)) somL('bomba', 0.25); },
    des(g, s) { for (const z of s.z) { sombraL(g, z.x, 13); zumbiL(g, z); } for (const [id, x, arma, a] of s.quem) { const X = x + s.t * 24; sombraL(g, X, 13); heroi(g, id, 'andar', (ciclo8(s.t * 24, 3.4) + a) % 8, X, 0, 1, { arma, em: 'bravo' }); } } },

  { amb: 'poente', dura: 3.3,   // Chaz e a escopeta: tres tiros, o segundo em camera lenta
    ini(s) { s.z = [novoZ(26, 'normal', 1, { boca: 1 }), novoZ(74, 'normal', 0), novoZ(108, 'incendiario', 0), novoZ(150, 'sapador', 0, { arma: 0 }), novoZ(190, 'normal', 1)]; s.ult = -9; s.x = -52; },
    vel: T => T > 1.45 && T < 2.15 ? 0.22 : 1,
    cam: (s, T) => [-6 + macio(T / 3) * 18, 1.3 + macio((T - 1.2) / 0.5) * 0.5 - macio((T - 2.2) / 0.3) * 0.3, -34],
    passo(s) { for (const [t, i] of [[0.5, 0], [1.46, 1], [2.3, 2]]) if (noTempo(s, t)) { s.ult = t; s.x -= 3; tiro(s, s.b || [-20, -22], 1, 90, 5); voa(s, -18, -22, 10, 1, 1, FAISCA, { g: 80, vida: 0.25 }); matar(s, s.z[i], 1, i !== 2); s.treme = 5; s.soco = 0.1; if (i === 1) s.impacto = 0.075; somL('tiro', 0.3); }
      for (const t of [0.85, 1.81]) if (noTempo(s, t)) { somL('bomba', 0.28); capsulaL(s, s.b, 1, '#c0372e'); } },
    des(g, s) { for (const z of s.z) { if (z.est === 'anda') sombraL(g, z.x, 13); zumbiL(g, z); } const d = s.t - s.ult; sombraL(g, s.x, 13); s.b = heroi(g, 'chaz', 'parado', paradoQ(0, 0), s.x, 0, 1, { arma: 'escopeta', em: 'bravo', boca: d < 0.3 ? 'aberta' : null, clarao: d < 0.06, coice: d < 0.1 ? 3 : 0, bomba: d > 0.33 && d < 0.52 }); } },

  { amb: 'cidade', dura: 3.1,   // Rilley corre, salta por cima e corta dois no ar; eles so caem quando pousa
    ini(s) { s.z = [novoZ(12, 'normal', 0, { v: 6 }), novoZ(52, 'normal', 1, { v: 6, boca: 1 }), novoZ(150, 'normal', 0), novoZ(186, 'vomitador', 0)]; s.g1 = 9; },
    vel: T => T > 0.95 && T < 1.75 ? 0.3 : 1,
    cam: (s, T) => [(s.x || -120) * 0.75 + 16, 1.3 + macio((T - 0.8) / 0.3) * 0.2 - macio((T - 1.8) / 0.4) * 0.15, -36 - macio((T - 0.7) / 0.3) * 10 + macio((T - 1.7) / 0.3) * 10],
    passo(s) {
      s.x = Math.min(92, -150 + s.t * 150) + (s.t > 1.62 ? (1 - Math.exp(-(s.t - 1.62) * 5)) * 22 : 0); const k = (s.t - 0.68) / 0.72; s.y = k > 0 && k < 1 ? -Math.sin(k * Math.PI) * 27 : 0; s.k = k;
      if (noTempo(s, 0.68)) { voa(s, s.x, -2, 12, -1, 0.5, POEIRA, { g: 60, vida: 0.5 }); somL('esforco_gato', 0.3); }
      for (const [t, i] of [[1.0, 0], [1.24, 1]]) if (noTempo(s, t)) { s.g1 = t; somL('golpe_lamina', 0.35); s.z[i].est = 'tonto'; voa(s, s.z[i].x, -40, 26, 1, 0.9, CORES_SANGUE, { fica: true }); somL('acerta_lamina', 0.3); s.treme = 2; }
      if (noTempo(s, 1.4)) { voa(s, s.x, -2, 18, 1, 0.6, POEIRA, { g: 60, vida: 0.6 }); s.treme = 2; }
      if (noTempo(s, 1.95)) { matar(s, s.z[0], 1, true); } if (noTempo(s, 2.1)) { matar(s, s.z[1], 1, false); somL('gore', 0.5); } },
    des(g, s) { for (const z of s.z) { if (z.est === 'anda') sombraL(g, z.x, 13); zumbiL(g, z); } sombraL(g, s.x, s.y < -10 ? 9 : 13); const no = s.k > 0 && s.k < 1, d = s.t - s.g1;
      for (let i = no ? 3 : 0; i > 0; i--) { g.globalAlpha = 0.13; heroi(g, 'rilley', 'pulo', s.k < 0.4 ? 1 : 2, s.x - i * 8, -Math.sin(Math.max(0, s.k - i * 0.05) * Math.PI) * 27, 1); g.globalAlpha = 1; }
      const [tp, q] = no ? ['pulo', s.k < 0.4 ? 1 : s.k < 0.75 ? 2 : 3] : s.t < 0.68 ? ['correr', ciclo8(s.x, 9)] : s.t < 1.75 ? ['pulo', 4] : ['parado', 0];
      heroi(g, 'rilley', tp, q, s.x, s.y, 1, { arma: 'facao', em: 'bravo', pose: s.t < 0.75 ? null : golpeEm('facao', d < 0.2 ? d : d < 9 && s.t < 1.24 ? (s.t - 1.24) : d) }); } },

  { amb: 'mata', dura: 3.2,   // Frankie recua atirando sem parar contra a horda
    ini(s) { s.z = [novoZ(-22, 'normal', 0), novoZ(-46, 'normal', 1, { boca: 1 }), novoZ(-74, 'sapador', 0, { arma: 0 }), novoZ(-96, 'normal', 0), novoZ(-124, 'vomitador', 0), novoZ(-152, 'normal', 1), novoZ(-176, 'normal', 0), novoZ(-204, 'incendiario', 0)]; for (const z of s.z) { z.olha = 1; z.v = 22; } s.ult = -9; s.n = 0; },
    vel: T => T > 2.2 && T < 2.75 ? 0.35 : 1,
    cam: (s, T) => [-22 + T * 9, 1.2 + macio(T / 3) * 0.3, -34],
    passo(s) { s.x = 44 + s.t * 15; const at = (s.t > 0.35 && s.t < 1.05) || (s.t > 1.3 && s.t < 2.6);
      if (at && s.t - s.ult > 0.09) { s.ult = s.t; s.n++; tiro(s, s.b || [20, -26], -1, 60 + Math.random() * 60); capsulaL(s, s.b || [20, -26], -1, '#e2b045'); s.treme = Math.max(s.treme, 1.6); if (s.n % 2) somL('tiro_smg', 0.16); const viva = s.z.filter(z => z.est === 'anda')[0]; if (viva) { voa(s, viva.x, -34, 5, -1, 0.7, CORES_SANGUE, { fica: true }); viva.x -= 2; if (s.n % 4 === 0) matar(s, viva, -1, s.n % 8 === 0); } } },
    des(g, s) { for (const z of s.z.slice().reverse()) { if (z.est === 'anda') sombraL(g, z.x, 13); zumbiL(g, z); } const d = s.t - s.ult; sombraL(g, s.x, 13); s.b = heroi(g, 'frankie', 'andar', 7 - ciclo8(s.t * 15, 3.2), s.x, 0, -1, { arma: 'submetralhadora', em: 'bravo', clarao: d < 0.045, coice: d < 0.05 ? 1 : 0 }); } },

  { amb: 'poente', dura: 3.6,   // o corredor salta em cima do LM; marreta no meio do salto
    ini(s) { s.z = [novoZ(176, 'corredor', 0, { boca: 1, v: 0 })]; s.bateu = 9; },
    vel: T => T > 0.95 && T < 2.0 ? 0.24 : T > 2.0 && T < 2.3 ? 0.3 : 1,
    cam: (s, T) => [22 - macio(T / 1.6) * 12 + macio((T - 2) / 0.8) * 44, 1.3 + macio((T - 0.8) / 0.9) * 0.6 - macio((T - 2.05) / 0.4) * 0.55, -36],
    passo(s) { const z = s.z[0]; const TB = 1.2;
      if (s.t < 0.9) { z.x = 176 - s.t * 122; z.dist = s.t * 122; } else if (s.t < TB) { const k = (s.t - 0.9) / (TB - 0.9); z.x = 66 - k * 38; z.salto = k; }
      if (noTempo(s, 0.9)) { somL('zumbi_gemido', 0.4); voa(s, z.x, -2, 10, 1, 0.6, POEIRA, { g: 60, vida: 0.5 }); } if (noTempo(s, 1.08)) somL('golpe_pesado', 0.4);
      if (noTempo(s, TB)) { z.salto = null; z.y = -18; matar(s, z, 1, false); z.vx = 230; z.vy = -190; s.impacto = 0.09; s.treme = 9; s.soco = 0.16; voa(s, 26, -34, 30, 1, 1.5, FAISCA, { g: 200, vida: 0.4 }); somL('acerta_marreta', 0.5); somL('gore', 0.5); } },
    des(g, s) { const z = s.z[0]; if (z.est !== 'voa') sombraL(g, z.x, 15);
      const lm = () => { sombraL(g, -10, 14); heroi(g, 'lm', 'parado', 0, -10, 0, 1, { arma: 'marreta', em: 'bravo', boca: s.t > 1.05 && s.t < 1.5 ? 'aberta' : null, pose: golpeEm('marreta', s.t < 1.12 ? Math.max(-0.25, Math.min(-0.001, s.t - 1.12)) : s.t - 1.12) }); };
      if (z.salto != null) { lm(); largo(g, 'zumbiCorredorBote', z.salto < 0.25 ? 0 : 1, z.x, -Math.sin(z.salto * 1.9) * 7, 1); } else { zumbiL(g, z); lm(); } } },

  { amb: 'cidade', dura: 3.1,   // de perto: Rilley segura um no braco e empurra
    ini(s) { s.z = [novoZ(23, 'normal', 0, { est: 'agarra' }), novoZ(92, 'normal', 1, { v: 9 }), novoZ(128, 'normal', 0, { v: 9 })]; },
    vel: T => T > 1.75 && T < 2.1 ? 0.3 : 1,
    cam: (s, T) => [8 + Math.sin(T * 2) * 2 + macio((T - 1.8) / 0.5) * 16, 1.95 - macio((T - 1.8) / 0.4) * 0.45, -38],
    passo(s, dt) { const z = s.z[0]; if (z.est === 'agarra') { const q = Math.floor(s.t * 8) % 10, k = q >= 2 && q <= 6 ? 0.1 : 1; z.l = (z.l || 0) + (k - (z.l || 0)) * Math.min(1, dt * 9); z.boca = z.l > 0.5; z.pose = { inc: -2 + 4 * z.l, desce: 0, cabX: -2 + 7 * z.l, cabY: 4 * z.l, bracoY: 0, bracoX: 5 - Math.round(-2 + 4 * z.l), alterna: 0 }; }
      if (noTempo(s, 0.2)) somL('esforco_gato', 0.35); if (noTempo(s, 1.25)) somL('zumbi_gemido', 0.35);
      if (noTempo(s, 1.8)) { z.est = 'tonto'; z.pose = null; z.vx = 190; z.boca = 0; s.treme = 4; s.soco = 0.08; somL('esforco_gato', 0.4); voa(s, 20, -30, 12, 1, 0.8, ['#bfe8ff', '#ffffff'], { g: 200, vida: 0.4 }); }
      if (noTempo(s, 2.35)) { matar(s, z, 1, true); s.riscos.push({ x: -160, y: -40, x2: z.x, y2: -42, t: 0.07 }); s.treme = 4; somL('tiro_revolver', 0.28); } },
    des(g, s) { const z = s.z[0], emp = s.t > 1.8, of = emp ? 0 : -Math.cos(Math.PI * 2 * s.t * 0.8) * 1.5 + Math.sin(s.t * 34) * 0.6; for (const k of [2, 1]) { sombraL(g, s.z[k].x, 13); zumbiL(g, s.z[k]); }
      const zx = z.x; if (z.est === 'agarra') { z.x = zx + of; zumbiL(g, z, 'tras'); } else zumbiL(g, z); sombraL(g, -7, 13);
      if (emp && s.t > 2.25) heroi(g, 'rilley', 'parado', 0, -7, 0, 1, { em: 'bravo' }); else largo(g, 'rilleyLuta', emp ? 6 : 10 + Math.floor(s.t * 8) % 10, -7 + of, 1 - 1, 1);
      if (z.est === 'agarra') { zumbiL(g, z, 'frente'); z.x = zx; } } },

  { amb: 'mata', dura: 3.2,   // Chaz no chao com o corredor em cima; se livra no chute
    ini(s) { s.z = [novoZ(0, 'corredor', 1, { est: 'fora' })]; },
    vel: T => T > 1.95 && T < 2.4 ? 0.28 : 1,
    cam: (s, T) => [-6 + macio((T - 1.9) / 0.6) * 24, 1.85 - macio((T - 1.95) / 0.5) * 0.5, -30],
    passo(s) { const z = s.z[0]; if (noTempo(s, 0.15)) somL('esforco_cachorro', 0.35); if (noTempo(s, 0.9)) somL('zumbi_gemido', 0.4); if (s.t < 1.7 && noTempo(s, Math.ceil(s.tAntes / 0.32) * 0.32)) { s.treme = 1.8; }
      if (noTempo(s, 2.0)) { z.est = 'voa'; z.olha = -1; z.x = 14; z.y = -8; z.t = 0; z.tc = 0; z.vx = 210; z.vy = -170; s.impacto = 0.075; s.treme = 7; s.soco = 0.12; voa(s, 10, -26, 22, 1, 1.2, CORES_SANGUE, { fica: true }); voa(s, 10, -26, 14, 1, 1.3, FAISCA, { g: 200, vida: 0.3 }); somL('golpe_acerta', 0.45); } },
    des(g, s) { const z = s.z[0], t = s.t; sombraL(g, 0, 26); if (z.est === 'voa') zumbiL(g, z);
      if (t < 1.8) { const i = Math.floor(t * 10) % 4; largo(g, 'chazBote', 2 + i, 0, 0, 1); largo(g, 'zumbiCorredorBoteB', 3 + i, 0, 0, 1); largo(g, 'chazBoteFrente', 2 + i, 0, 0, 1); }
      else if (t < 2.0) { largo(g, 'chazBoteGolpe', 0, 0, 0, 1); largo(g, 'zumbiCorredorBoteB', 4, 0, 0, 1); }
      else if (t < 2.45) largo(g, 'chazBoteGolpe', t < 2.12 ? 1 : 2, 0, 0, 1); else largo(g, 'chazBote', 8, 0, 0, 1); } },

  { amb: 'cidade', dura: 4.4,   // cercados, costas com costas; a camera abre e mostra o tamanho da encrenca
    ini(s) { s.z = []; for (let i = 0; i < 11; i++) { s.z.push(novoZ(112 + i * 23, ['normal', 'normal', 'sapador', 'normal', 'vomitador', 'normal', 'normal', 'incendiario', 'normal', 'normal', 'sapador'][i], i % 2 && i !== 7 ? 1 : 0, { v: 16, arma: 0 })); s.z.push(novoZ(-116 - i * 23, ['normal', 'incendiario', 'normal', 'normal', 'vomitador', 'normal', 'sapador', 'normal', 'normal', 'normal', 'normal'][i], i % 2 && i !== 1 ? 1 : 0, { v: 16, olha: 1, arma: 0 })); }
      s.fogo = [-150, 140]; s.at = [['rilley', -21, -1, 'pistola', 0.4, 0.1], ['lm', 21, 1, 'fuzil', 0.55, 0.25], ['frankie', -62, -1, 'submetralhadora', 0.1, 0], ['chaz', 62, 1, 'escopeta', 0.95, 0.5]].map(([id, x, o, arma, cad, a]) => ({ id, x, o, arma, cad, prox: 0.55 + a, ult: -9 })); },
    cam: (s, T) => [0, 1.7 - macio(T / 3.6) * 0.66, -36 - macio(T / 3.6) * 4],
    passo(s) { for (const a of s.at) if (s.t >= a.prox && s.t < 4.2) { a.prox = s.t + a.cad; a.ult = s.t; tiro(s, a.b || [a.x, -26], a.o, 70 + Math.random() * 60, a.arma === 'escopeta' ? 5 : 1); s.treme = Math.max(s.treme, a.arma === 'submetralhadora' ? 1.2 : 2.6); const D = { pistola: ['tiro_pistola', 0.16], fuzil: ['tiro_fuzil', 0.16], submetralhadora: ['tiro_smg', 0.1], escopeta: ['tiro', 0.22] }[a.arma]; somL(D[0], D[1]);
        const alvo = s.z.filter(z => z.est === 'anda' && Math.sign(z.x) === a.o).sort((p, q) => Math.abs(p.x) - Math.abs(q.x))[0]; if (alvo) { voa(s, alvo.x, -34, 5, a.o, 0.7, CORES_SANGUE, { fica: true }); a.n = (a.n || 0) + 1; if (a.arma !== 'submetralhadora' || a.n % 9 === 0) if ((a.arma !== 'pistola' && a.arma !== 'fuzil') || a.n % 3 === 0) matar(s, alvo, a.o, a.arma === 'fuzil'); } }
      if (noTempo(s, 2.6)) s.raio = 0.5; },
    des(g, s) { for (const x of s.fogo) for (let k = -1; k <= 1; k++) g.drawImage(imgs.zumbiProps, (6 + (Math.floor(s.t * 10) + k + 4) % 4) * 32, 0, 32, 32, x - 16 + k * 13 - LX, -31 - LY, 32, 32);
      for (const z of s.z.slice().reverse()) { if (z.est === 'anda') sombraL(g, z.x, 13); zumbiL(g, z); }
      for (const a of s.at) { const d = s.t - a.ult; sombraL(g, a.x, 13); a.b = heroi(g, a.id, 'parado', 0, a.x, 0, a.o, { arma: a.arma, em: 'bravo', clarao: d < 0.05, coice: d < 0.07 ? (a.arma === 'submetralhadora' ? 1 : 2) : 0, bomba: a.arma === 'escopeta' && d > 0.35 && d < 0.55 }); } } },

  { amb: 'poente', dura: 3.6,   // correndo pro sol com a horda atras; um molotov estoura no caminho
    ini(s) { s.z = [novoZ(-128, 'corredor', 0, { v: 100, boca: 1 }), novoZ(-160, 'corredor', 1, { v: 104, boca: 1 }), novoZ(-206, 'corredor', 0, { v: 101 }), novoZ(-236, 'corredor', 1, { v: 103, boca: 1 })]; for (const z of s.z) z.olha = 1; s.mol = { x: -230, y: -40 }; s.boom = 9; },
    vel: T => T > 1.75 && T < 2.35 ? 0.3 : 1,
    cam: (s, T) => [s.t * 98 - 34 + macio(T / 3.6) * 34, 1.25 + macio((T - 1.4) / 0.4) * 0.25 - macio((T - 2.4) / 0.5) * 0.2, -36],
    passo(s, dt) { if (noTempo(s, 0.3)) somL('zumbi_gemido', 0.35); const k = (s.t - 0.9) / 0.85; s.mol.k = k; if (k > 0 && k < 1) { s.mol.x = 20 + k * 60; s.mol.y = -34 - Math.sin(k * Math.PI) * 52 + k * 32; }
      if (noTempo(s, 1.75)) { s.boom = 1.75; s.bx = s.mol.x; s.impacto = 0.07; s.treme = 8; s.soco = 0.1; voa(s, s.bx, -8, 60, 1, 1.5, FAISCA.concat('#e8642a'), { g: 160, vida: 0.8, grosso: 0.7 }); voa(s, s.bx, -8, 40, -1, 1.5, FAISCA.concat('#e8642a'), { g: 160, vida: 0.8, grosso: 0.7 }); s.z.forEach((z, i) => { if (i < 3) matar(s, z, i === 1 ? 1 : -1, false); }); somL('porta_arromba', 0.45); }
      if (s.t < 1.8 || s.t > 0) for (const p of [0, 1]) if (Math.random() < dt * 9) voa(s, s.t * 98 - 50 + p * 60, -1, 1, -1, 0.35, POEIRA, { g: 40, vida: 0.4 }); },
    des(g, s) { for (const z of s.z) { if (z.est === 'anda') sombraL(g, z.x, 13); zumbiL(g, z); }
      if (s.t > s.boom) { const a = Math.min(1, (s.t - s.boom) * 8); for (let k = -3; k <= 3; k++) { const alt = Math.abs(k) < 2 && s.t - s.boom < 0.5 ? 2 : 1; for (let j = 0; j < alt; j++) g.drawImage(imgs.zumbiProps, (6 + (Math.floor(s.t * 10) + k + j + 8) % 4) * 32, 0, 32, 32, Math.round(s.bx - 16 + k * 13 * a) - LX, -31 - j * 14 - LY, 32, 32); } }
      for (const [id, x, arma, a] of [['lm', -52, 'fuzil', 1], ['rilley', -14, 'facao', 5], ['frankie', 24, 'submetralhadora', 3], ['chaz', 62, 'escopeta', 7]]) { const X = x + s.t * 98; sombraL(g, X, 14); heroi(g, id, 'correr', (ciclo8(s.t * 98, 8.5) + a) % 8, X, 0, 1, { arma, em: id === 'frankie' ? 'assustado' : 'bravo', pose: { ang: ARMAS[arma].pose.correndo, x: ARMAS[arma].pose.x, alt: ARMAS[arma].tipo === 'corpo' ? 18 : 20 } }); }
      if (s.mol.k > 0 && s.mol.k < 1) propL(g, 5, s.mol.x, s.mol.y, -1, s.t * 11); } },
];

// ---------- a projecao ----------
let plano = null, planoN = -1;
function proximoPlano() {
  planoN = (planoN + 1) % PLANOS.length; const P = PLANOS[planoN];
  plano = { P, T: 0, t: 0, tAntes: -0.001, pt: [], z: [], riscos: [], treme: 0, soco: 0, impacto: 0, raio: 0, clarao: null, corte: 0.12 };
  P.ini(plano); P.passo(plano, 0);
}
function comecarFundo() { planoN = -1; proximoPlano(); }
function passoFundo(dt) {
  const s = plano; s.T += dt; if (s.T >= s.P.dura) { proximoPlano(); return; }
  const parado = s.impacto > 0; s.impacto = Math.max(0, s.impacto - dt); s.corte = Math.max(0, s.corte - dt);
  const d = parado ? 0 : dt * (s.P.vel ? s.P.vel(s.T) : 1);
  s.tAntes = s.t; s.t += d; lutaTempo += d;
  if (d) { s.P.passo(s, d); passoZ(s, d); passoVoa(s, d); }
  s.treme *= Math.pow(0.006, dt); s.soco *= Math.pow(0.002, dt); s.raio = Math.max(0, s.raio - dt);
  if (s.clarao && (s.clarao.t -= dt) <= 0) s.clarao = null;
  for (const r of s.riscos) r.t -= d || dt; s.riscos = s.riscos.filter(r => r.t > 0);
}
// desenha o plano e devolve a camera: { zoom, dx, dy } em pixels de arte (o menu.js aplica no CSS)
function desenharFundo(dt) {
  prepararFundo(lu.w, lu.h, true); if (!plano) comecarFundo(); passoFundo(Math.min(dt, 0.05));
  const s = plano, { W, H, foco } = lu, R = lu.amb[s.P.amb], [camX, zoom, camY] = s.P.cam(s, s.T), g = lutaCtx, a = lu.atores.getContext('2d');
  const fx = camX - W / 2, fy = camY - foco - MG; LX = Math.floor(fx); LY = Math.floor(fy);
  const chao = -LY; g.imageSmoothingEnabled = false; a.imageSmoothingEnabled = false;
  a.clearRect(0, 0, W, H); s.P.des(a, s);
  for (const r of s.riscos) { const n = Math.max(1, Math.round(Math.abs(r.x2 - r.x) / 3)); for (let i = 0; i < n; i++) ret(a, Math.round(r.x + (r.x2 - r.x) * i / n) - LX, Math.round(r.y + (r.y2 - r.y) * i / n) - LY, 3, 1, i > n * 0.6 ? '#fff6cc' : 'rgba(255,214,130,.55)'); }
  for (const p of s.pt) ret(a, Math.round(p.x) - LX, Math.round(p.y) - LY, p.s, p.s, p.cor);
  if (s.impacto > 0) {   // quadro de impacto: tudo vira silhueta contra um clarao
    const k = lu.sil.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(lu.atores, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#1b0f33'; k.fillRect(0, 0, W, H);
    ret(g, 0, 0, W, H, '#ffc98a'); ret(g, 0, chao, W, H - chao, '#d2586c'); const cx = W >> 1, cy = chao - 34;
    g.fillStyle = '#fff1cf'; for (let i = 0; i < 26; i++) { const an = i / 26 * Math.PI * 2 + hash(i, planoN, 7) * 0.2, l = 0.02 + hash(i, planoN, 9) * 0.04; g.beginPath(); g.moveTo(cx + Math.cos(an) * 46, cy + Math.sin(an) * 40); g.lineTo(cx + Math.cos(an - l) * 420, cy + Math.sin(an - l) * 420); g.lineTo(cx + Math.cos(an + l) * 420, cy + Math.sin(an + l) * 420); g.fill(); }
    g.drawImage(lu.sil, 0, 0);
  } else {
    const hc = R.ceu.height; g.drawImage(R.ceu, 0, chao - hc + 34); if (chao - hc + 34 > 0) g.drawImage(R.ceu, 0, 0, W, 1, 0, 0, W, chao - hc + 34);
    if (s.raio > 0) { g.fillStyle = 'rgba(200,190,255,' + (Math.ceil(s.raio * 6) / 6 * 0.4).toFixed(2) + ')'; g.fillRect(0, 0, W, chao); }
    for (const [f, c] of R.faixas) { let x = -(((Math.floor(camX * f) % FAIXA) + FAIXA) % FAIXA); for (; x < W; x += FAIXA) g.drawImage(c, x, chao - c.height + 4); }
    for (let x = -(((LX % FAIXA) + FAIXA) % FAIXA); x < W; x += FAIXA) g.drawImage(R.chao, x, chao - 6);
    if (s.P.amb === 'mata') for (let i = 0; i < 5; i++) { const y = chao - 6 - i * 9; g.fillStyle = 'rgba(150,190,220,.07)'; g.fillRect(0, y + Math.round(Math.sin(lutaTempo * 0.4 + i) * 2), W, 5); }
    if (s.fogo) for (const x of s.fogo) somarLuz(g, lu.brasa, Math.round(x) - 80 - LX, chao - 62);
    if (s.boom && s.t > s.boom) somarLuz(g, lu.brasa, Math.round(s.bx) - 80 - LX, chao - 66);
    g.drawImage(lu.atores, 0, 0);
    if (s.clarao) somarLuz(g, lu.clarao, Math.round(s.clarao.x) - 75 - LX, Math.round(s.clarao.y) - 65 - LY);
    if (R.chuva) { const t = lutaTempo; g.fillStyle = 'rgba(200,205,255,.34)'; for (let i = 0; i < 90; i++) { const y = (hash(i, 1, 271) * H + t * (330 + i % 5 * 40)) % (H + 20) - 10, x = ((hash(i, 2, 271) * W * 1.3 - y * 0.25 - LX * 0.9) % W + W) % W; g.fillRect(Math.floor(x), Math.floor(y), 1, 7); g.fillRect(Math.floor(x) - 1, Math.floor(y) + 7, 1, 5); }
      for (let i = 0; i < 16; i++) { const k = (t * 3 + hash(i, 3, 271) * 9) % 1; if (k < 0.4) ret(g, Math.floor((hash(i, Math.floor(t * 3 + hash(i, 3, 271) * 9), 273)) * W), chao + 2 + (i * 7 % 30), 3, 1, 'rgba(220,220,255,.4)'); } }
  }
  if (s.corte > 0) { g.fillStyle = 'rgba(20,12,36,' + (s.corte / 0.12 * 0.7).toFixed(2) + ')'; g.fillRect(0, 0, W, H); }
  const tr = s.treme > 0.3 ? s.treme : 0;
  return { zoom: Math.max(1.02, zoom + s.soco), dx: -(fx - LX) + (Math.random() - 0.5) * tr, dy: -(fy - LY) + (Math.random() - 0.5) * tr * 0.7 };
}
