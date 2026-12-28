// CHEFE, O LUGAR: a galeria do esgoto onde o rato mora. O fundo e pintado uma vez num canvas; agua, vapor, luz da valvula e
// goteira sao ao vivo. As valvulas soltam vapor no bico do cano, em cima da faixa amarela (sistemas/chefe_rato.js).
const CR = DADOS.chefes.rato, AR = CR.arena;
const ARENA = { x0: AR.de * T, x1: (AR.ate + 1) * T, chao: AR.chao * T, topo: -170, beira: 48 };
let esgotoCv = null;
const VALVULAS = CR.vapor.valvulas.map(v => ({ x: v.col * T + 8, bico: v.bico * T + 8 }));
const CANO_Y = 92;   // a altura do cano de vapor (y do mundo)

function pintarEsgoto() {
  const X0 = ARENA.x0 - ARENA.beira, w = ARENA.x1 - ARENA.x0 + ARENA.beira * 2, h = ALT - ARENA.topo, c = novoCanvas(w, h), g = c.getContext('2d');
  const r = (x, y, l, a, cor) => px(g, Math.round(x - X0), Math.round(y - ARENA.topo), l, a, cor), chao = ARENA.chao;
  const luz = VALVULAS.map(v => v.bico).concat([(ARENA.x0 + ARENA.x1) / 2]);
  const claro = (x, y) => { let k = 0; for (const l of luz) k = Math.max(k, 1 - Math.hypot((x - l) / 150, (y - 120) / 170)); return Math.max(0, k); };
  // parede de tijolo: a luz das lampadas cai em degraus
  for (let y = ARENA.topo; y < chao; y += 8) for (let x = X0 - ((y / 8) & 1 ? 8 : 0); x < X0 + w; x += 16) {
    const n = hash(x, y, 5), k = Math.floor((claro(x + 8, y) + n * 0.16) * 5), musgo = y > chao - 70 && hash(x, y, 6) < (y - chao + 78) / 150;
    const cor = musgo ? ['#1c2c22', '#23382a', '#2c4632', '#38573a', '#456642', '#4d7048'][Math.min(5, k)] : ['#171d24', '#1e272e', '#283339', '#354145', '#445050', '#53605b'][Math.min(5, k)];
    r(x, y, 16, 8, misturar(cor, '#0c1014', 0.45)); r(x, y, 15, 7, cor); r(x, y, 15, 1, misturar(cor, '#c8d0b0', 0.1)); if (n < 0.12) r(x + 3 + n * 60, y + 3, 3, 1, misturar(cor, '#0c1014', 0.5));
  }
  // boca da galeria no meio, sumindo no escuro
  const mx = (ARENA.x0 + ARENA.x1) / 2;
  [['#5a6660', 74, 104], ['#3c4644', 69, 99], ['#1a2126', 62, 92], ['#12181d', 48, 72], ['#0c1014', 34, 52], ['#07090c', 20, 32]].forEach(([cor, rx, ry]) => {
    for (let y = -ry; y <= 0; y++) { const l = Math.round(rx * Math.sqrt(1 - y * y / (ry * ry))); r(mx - l, chao - 40 + y, l * 2, 1, cor); } r(mx - rx, chao - 40, rx * 2, 40, cor); });
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; r(mx - Math.cos(a) * 71 - 1, chao - 40 - Math.sin(a) * 101 - 1, 3, 3, '#2a3334'); }
  // pilares
  for (const x of [ARENA.x0 + 4, mx - 128, mx + 104, ARENA.x1 - 28]) { r(x, ARENA.topo, 24, chao - ARENA.topo, '#28302f'); r(x, ARENA.topo, 3, chao - ARENA.topo, '#465250'); r(x + 20, ARENA.topo, 4, chao - ARENA.topo, '#161c1e');
    for (let y = ARENA.topo; y < chao; y += 22) r(x, y, 24, 1, '#161c1e'); r(x - 4, chao - 12, 32, 12, '#323c3a'); r(x - 4, chao - 12, 32, 2, '#55625c'); }
  // os canos: o grande de esgoto em cima, o de vapor (vermelho, da valvula ate o bico) mais embaixo
  const cano = (x, y, l, a, cor) => { r(x, y, l, a, cor); r(x, y + 1, l, Math.max(1, Math.floor(a / 5)), misturar(cor, '#ffffff', 0.3)); r(x, y + a - 2, l, 2, misturar(cor, '#000000', 0.5)); r(x, y - 1, l, 1, '#0c1014'); r(x, y + a, l, 1, '#0c1014'); };
  cano(X0, 26, w, 18, '#4a5a4c'); for (let x = X0 + 40; x < X0 + w; x += 96) cano(x, 23, 7, 24, '#5c6c5a');
  for (const v of VALVULAS) {
    const e = Math.min(v.x, v.bico), l = Math.abs(v.x - v.bico);
    r(v.x - 4, CANO_Y, 8, chao - CANO_Y - 26, '#8a3c30'); r(v.x - 3, CANO_Y, 2, chao - CANO_Y - 26, '#c8685a'); r(v.x + 3, CANO_Y, 1, chao - CANO_Y - 26, '#4a1c1c'); r(v.x - 5, CANO_Y, 1, chao - CANO_Y - 26, '#0c1014'); r(v.x + 4, CANO_Y, 1, chao - CANO_Y - 26, '#0c1014');
    cano(e - 4, CANO_Y - 4, l + 8, 9, '#8a3c30'); for (const x of [v.x - 6, v.bico - 6]) cano(x, CANO_Y - 6, 12, 13, '#a04c3c');
    r(v.bico - 5, CANO_Y + 7, 10, 9, '#6a6f74'); r(v.bico - 4, CANO_Y + 7, 3, 9, '#a8aeb0'); r(v.bico - 8, CANO_Y + 16, 16, 4, '#8a9094'); r(v.bico - 8, CANO_Y + 19, 16, 2, '#2a2e32');
    // placa: vapor caindo, em cima da faixa
    const p = v.bico - 13, y = CANO_Y + 34; r(p - 1, y - 1, 28, 24, '#0c1014'); r(p, y, 26, 22, '#e8b83a'); r(p + 1, y + 1, 24, 1, '#fbe08a');
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) r(p + 6 + i * 6 + [0, 1, 1, 0, 0, 1, 1, 0, 0][k], y + 4 + k, 2, 1, '#241a10');
    r(p + 11, y + 14, 4, 2, '#241a10'); r(p + 9, y + 16, 8, 1, '#241a10'); r(p + 10, y + 17, 6, 1, '#241a10'); r(p + 12, y + 18, 2, 1, '#241a10');
  }
  // lampadas de grade
  for (const x of luz) { r(x - 1, 44, 2, 8, '#20272a'); r(x - 8, 52, 16, 3, '#454f50'); r(x - 6, 55, 12, 8, '#ffe9a0'); r(x - 4, 56, 8, 5, '#fffbe0'); for (let i = -6; i <= 6; i += 4) r(x + i, 55, 1, 9, '#2a3234'); r(x - 6, 63, 12, 1, '#2a3234'); }
  // chao: lajes com a frente chanfrada, a faixa do vapor, e o canal
  for (let x = X0; x < X0 + w; x++) { const j = (x % 40 + 40) % 40 === 0, k = claro(x, 200), cor = k > 0.42 ? '#66706a' : k > 0.25 ? '#566059' : '#454e4a'; r(x, chao - 3, 1, 24, j ? '#2b3331' : cor); r(x, chao - 3, 1, 1, j ? '#39423f' : '#8a948a'); r(x, chao + 21, 1, 3, '#8d978c'); r(x, chao + 24, 1, 10, j ? '#1d2423' : '#38413e'); }
  for (let i = 0; i < 240; i++) { const x = X0 + hash(i, 1, 40) * w, y = chao - 1 + hash(i, 2, 40) * 20; r(x, y, 1 + Math.floor(hash(i, 3, 40) * 4), 1, hash(i, 4, 40) < 0.5 ? '#3a4340' : hash(i, 5, 40) < 0.3 ? '#4a6040' : '#76807a'); }
  for (const v of VALVULAS) for (let x = v.bico - 48; x < v.bico + 48; x++) for (let y = 0; y < 5; y++) if (hash(x, y, 8) > 0.1) r(x, chao - 2 + y, 1, 1, ((x + y + 1000) % 12) < 6 ? '#d8a832' : '#26241f');
  r(X0, chao + 34, w, h, '#16302a'); r(X0, chao + 34, w, 3, '#0c1a18');
  // paredes dos lados (o fim da galeria)
  for (const x of [X0, ARENA.x1]) { r(x, ARENA.topo, ARENA.beira, chao + 24 - ARENA.topo, '#12171b'); for (let y = ARENA.topo; y < chao + 20; y += 10) r(x, y, ARENA.beira, 1, '#0a0d10'); }
  r(ARENA.x0 - 3, ARENA.topo, 3, chao - ARENA.topo, '#3a4442'); r(ARENA.x1, ARENA.topo, 3, chao - ARENA.topo, '#0a0d10');
  return c;
}
function desenharEsgoto(cx, cy) {
  if (!esgotoCv) esgotoCv = pintarEsgoto();
  const X0 = ARENA.x0 - ARENA.beira, chao = ARENA.chao; px(ctx, 0, 0, vistaL, vistaA, '#0a0d10');
  const sx = Math.max(0, Math.floor(cx - X0)), sy = Math.max(0, Math.floor(cy - ARENA.topo)), w = Math.min(esgotoCv.width - sx, vistaL + 2), h = Math.min(esgotoCv.height - sy, vistaA + 2);
  if (w > 0 && h > 0) ctx.drawImage(esgotoCv, sx, sy, w, h, X0 + sx - cx, ARENA.topo + sy - cy, w, h);
  // a agua do canal
  const ya = chao + 38;
  for (let i = 0; i < 46; i++) { const y = ya + (i * 7) % 56, v = 9 + (i % 4) * 5, x = X0 + ((hash(i, 1, 60) * 900 + tempo * v) % (esgotoCv.width + 40)) - 30, l = 8 + (i % 5) * 5; if (y - cy < vistaA) px(ctx, fino(x - cx), fino(y - cy), l, 1, i % 3 ? '#2c5a48' : '#4a8060'); }
  // goteiras
  for (let i = 0; i < 5; i++) { const x = ARENA.x0 + 60 + i * 137, k = (tempo * 0.5 + i * 0.37) % 1.4, y = 46 + k * k * 420; if (y < chao) px(ctx, fino(x - cx), fino(y - cy), 1, 3, '#8ab0a8'); else if (y < chao + 26) { px(ctx, fino(x - cx) - 2, fino(chao - cy) - 2, 2, 1, '#8ab0a8'); px(ctx, fino(x - cx) + 2, fino(chao - cy) - 2, 2, 1, '#8ab0a8'); } }
}
// a roda da valvula, o relogio de pressao e a luz: verde = da pra abrir
function desenharValvulas(cx, cy, lista, espera) {
  VALVULAS.forEach((v, i) => {
    const e = lista[i], pronta = e.espera <= 0, x = fino(v.x - cx), y = fino(ARENA.chao - cy) - 34, giro = e.giro;
    px(ctx, x - 3, y + 8, 6, 24, '#4a5054'); px(ctx, x - 3, y + 8, 2, 24, '#7a8286'); px(ctx, x - 7, y + 30, 14, 3, '#3a4044');
    discoPx(ctx, x, y, 11, 11, '#1b1310'); discoPx(ctx, x, y, 10, 10, pronta ? '#d8483a' : '#8a3830'); discoPx(ctx, x, y, 7, 7, '#1b1310');
    for (let k = 0; k < 3; k++) { const a = giro + k * Math.PI / 3; for (let d = -8; d <= 8; d++) px(ctx, Math.round(x + Math.cos(a) * d) - 1, Math.round(y + Math.sin(a) * d) - 1, 2, 2, pronta ? '#e8685a' : '#9a4a40'); }
    discoPx(ctx, x, y, 2, 2, '#f0c8a0');
    // relogio
    const ry = y - 24, cheio = pronta ? 1 : 1 - e.espera / espera, a = Math.PI * (1 + cheio); discoPx(ctx, x, ry, 8, 8, '#1b1310'); discoPx(ctx, x, ry, 7, 7, '#e8e0cc');
    for (let d = 0; d < 6; d++) px(ctx, Math.round(x + Math.cos(a) * d), Math.round(ry + Math.sin(a) * d), 1, 1, '#c03028'); px(ctx, x + 4, ry - 3, 2, 2, '#4aa050');
    const pisca = pronta && Math.floor(tempo * 3) % 2; px(ctx, x - 3, ry - 15, 6, 5, '#1b1310'); px(ctx, x - 2, ry - 14, 4, 3, pronta ? (pisca ? '#c8ffb0' : '#5ad060') : '#a02820');
    if (pisca) { ctx.globalAlpha = 0.22; discoPx(ctx, x, ry - 13, 9, 9, '#8aff80'); ctx.globalAlpha = 1; }
  });
}
