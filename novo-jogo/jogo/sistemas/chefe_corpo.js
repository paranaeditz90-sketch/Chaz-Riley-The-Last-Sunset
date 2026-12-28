// CHEFE, O CORPO: o rato do esgoto montado com as pecas cortadas da arte do LM (assets/chefes/partes, ferramentas/cortar_rato.py).
// Aqui so tem desenho: a pose entra, sai um canvas pequeno (1 pixel = 1 pixel do mundo) virado pra direita e o lugar da mao.
// Quem decide o que ele faz: sistemas/chefe_rato.js.
const ARTE_RATO = {};
for (const k in (DADOS.chefes || {}).partes || {}) { const im = new Image(); im.src = DADOS.chefes.partes[k]; ARTE_RATO[k] = im; }
const RC = { w: 330, h: 262, x: 150, chao: 232 };   // canvas da pose: x = meio do rato, chao = onde pisa
const rcCorpo = novoCanvas(RC.w, RC.h), rcFrente = novoCanvas(RC.w, RC.h), rcTmp = novoCanvas(RC.w, RC.h), rcRabo = novoCanvas(200, 200), rcRabo2 = novoCanvas(200, 200);
const gCorpo = rcCorpo.getContext('2d'), gFrente = rcFrente.getContext('2d'), gTmp = rcTmp.getContext('2d'), gRabo = rcRabo.getContext('2d'), gRabo2 = rcRabo2.getContext('2d');
const grau = Math.PI / 180;

const bolinha = (x, y) => [[x - 3, y - 2, 7, 5, '#c8201c'], [x - 2, y - 3, 5, 7, '#c8201c'], [x - 1, y - 1, 3, 3, '#ff8a5a']], babou = (x, y) => [[x, y, 6, 2, '#a8161c'], [x + 3, y + 2, 7, 3, '#8a1015'], [x - 4, y + 3, 5, 2, '#a8161c'], [x + 8, y - 1, 3, 4, '#6e0b10']];
let olhoVermelho = false, bocaSuja = false;   // ja comeu alguem: o olho fica vermelho; comendo de quatro: a boca suja
const OLHO_RATO = { q_cabeca: bolinha(163, 38), p_cabeca: bolinha(125, 29), p_boca: bolinha(58, 25) }, BOCA_RATO = { q_cabeca: babou(172, 60), p_boca: babou(66, 47) };
// peca girada em volta de (px, py), nas coordenadas do recorte original
function pecaRato(g, nome, ox, oy, px_, py_, ang, dx, dy) {
  const im = ARTE_RATO[nome]; if (!im) return;
  g.save(); g.translate(Math.round(ox + px_ + (dx || 0)), Math.round(oy + py_ + (dy || 0))); if (ang) g.rotate(ang * grau); g.drawImage(im, -px_, -py_);
  if (olhoVermelho && OLHO_RATO[nome]) for (const [x, y, l, a, cor] of OLHO_RATO[nome]) { g.fillStyle = cor; g.fillRect(x - px_, y - py_, l, a); }
  if (bocaSuja && BOCA_RATO[nome]) for (const [x, y, l, a, cor] of BOCA_RATO[nome]) { g.fillStyle = cor; g.fillRect(x - px_, y - py_, l, a); }
  g.restore();
}
// o rabo ondula por colunas (a ponta) e por linhas (a curva): so escorrega pixel, nao abre buraco
function raboRato(g, nome, ox, oy, t, forca, corte, base) {
  const im = ARTE_RATO[nome]; if (!im) return;
  gRabo.clearRect(0, 0, 200, 200); gRabo2.clearRect(0, 0, 200, 200);
  for (let x = 0; x < 100; x++) {
    const k = Math.max(0, (x - 10) / 88), dy = Math.round(forca * 7 * k * Math.sin(t * 3.1 - x * 0.055));
    gRabo.drawImage(im, x, 0, 1, corte, x, 0, 1, corte); gRabo.drawImage(im, x, corte, 1, im.height - corte, x, corte + dy, 1, im.height - corte);
  }
  let y = 0;
  const desloca = y_ => y_ < base ? 0 : Math.round(forca * 3.4 * Math.sin(t * 2.3 + 1) * Math.sin(Math.PI * Math.min(1, (y_ - base) / (corte + 14 - base))));
  while (y < 200) { const d = desloca(y); let n = 1; while (y + n < 200 && desloca(y + n) === d) n++; gRabo2.drawImage(rcRabo, 0, y, 200, n, 10 + d, y, 200, n); y += n; }
  g.drawImage(rcRabo2, ox - 10, oy);
}
// ---------- de quatro ----------
const PASSADA = { s: 17, chao: 0.6, sobe: 7 };   // s = meia passada em px, chao = quanto do ciclo o pe fica no chao
const PX_POR_CICLO = 2 * PASSADA.s / PASSADA.chao;   // o quanto ele anda num ciclo: o pe nao patina
const PERNAS_Q = [   // peca, pe, quadril, tornozelo, fase, quanto desce pra pisar, angulo deitado
  { n: 'q_perna_longe', q: [76, 76], L: 27, f: 0.5, desce: 4, deita: -66 },
  { n: 'q_braco_longe', q: [151, 76], L: 27, f: 0.75, desce: 5, deita: -62 },
  { n: 'q_perna', pe: 'q_pe', q: [52, 62], t: [40, 95], L: 40, f: 0, desce: 0, deita: -60 },
  { n: 'q_braco', pe: 'q_mao', q: [108, 54], t: [114, 99], L: 48, f: 0.25, desce: 0, deita: -56 }
];
function pernaQ(g, P, ox, oy, p, dyCorpo) {
  const u = (p.fase + P.f) % 1, s = PASSADA.s * p.anda * (P.L < 30 ? 0.8 : 1); let fx, sobe = 0;
  if (u < PASSADA.chao) fx = s * (1 - 2 * u / PASSADA.chao);
  else { const k = (u - PASSADA.chao) / (1 - PASSADA.chao); fx = s * (2 * k - 1); sobe = Math.sin(k * Math.PI) * PASSADA.sobe * p.anda; }
  let ang = -Math.asin(Math.max(-0.95, Math.min(0.95, fx / P.L))) / grau + (P.L > 30 ? sobe * 1.2 : 0), dy = P.desce + P.L * (1 - Math.cos(ang * grau)) - sobe;
  if (p.caido > 0) { ang = ang * (1 - p.caido) + P.deita * p.caido; dy = dy * (1 - p.caido) + dyCorpo; }
  if (p.solta) { ang += p.solta * (P.L > 40 || P.n === 'q_braco_longe' ? 26 : 0); }
  pecaRato(g, P.n, ox, oy, P.q[0], P.q[1], ang, 0, dy);
  if (P.pe) {   // o pe acompanha o tornozelo mas fica quase reto no chao
    const a = ang * grau, vx = P.t[0] - P.q[0], vy = P.t[1] - P.q[1], tx = P.q[0] + vx * Math.cos(a) - vy * Math.sin(a), ty = P.q[1] + vx * Math.sin(a) + vy * Math.cos(a);
    pecaRato(g, P.pe, ox, oy, P.t[0], P.t[1], sobe > 0 ? ang * 0.4 + sobe * 3 : ang * 0.12, tx - P.t[0], ty - P.t[1] + dy);
  }
}
function montarQuatro(p) {
  const g = p.giro ? gTmp : gCorpo, ox = RC.x - 100, oy = RC.chao - 107, bob = Math.round(p.bob + 21 * p.caido);
  if (p.giro) gTmp.clearRect(0, 0, RC.w, RC.h);
  raboRato(g, 'q_rabo', ox, oy + (p.caido ? Math.round(bob * 0.55) : 0), p.tRabo, p.rabo, 100, 64);
  pernaQ(g, PERNAS_Q[0], ox, oy, p, bob); pernaQ(g, PERNAS_Q[1], ox, oy, p, bob);
  g.drawImage(ARTE_RATO.q_corpo, ox, oy + bob);
  pernaQ(g, PERNAS_Q[2], ox, oy, p, bob); pernaQ(g, PERNAS_Q[3], ox, oy, p, bob);
  const c = p.cab;
  if (c.boca) pecaRato(g, 'p_boca', ox + 105, oy + 14, 37, 32, c.ang, c.dx, c.dy + bob);
  else pecaRato(g, 'q_cabeca', ox, oy, 142, 46, c.ang, c.dx, c.dy + bob);
  if (p.giro) { gCorpo.save(); gCorpo.translate(RC.x - 52, RC.chao - 26); gCorpo.rotate(-p.giro * grau); gCorpo.drawImage(rcTmp, -(RC.x - 52), -(RC.chao - 26)); gCorpo.restore(); }
  return { x: 50, y: -50 };
}
// ---------- de pe ----------
const QUADRIL = 132;   // linha do recorte: daqui pra cima o corpo inclina escorregando linha por linha
const OMBRO_L = [126, 77], PALMA = [158, 98];
function inclinar(de, para, lean, oy, desce) {   // desce: abaixa o tronco (agacha) sem mexer nos pes
  para.drawImage(de, 0, oy + QUADRIL, RC.w, RC.h - oy - QUADRIL, 0, oy + QUADRIL, RC.w, RC.h - oy - QUADRIL);
  let y = oy + QUADRIL;   // de baixo pra cima, em faixas do mesmo tanto
  while (y > 0) { const d = Math.round(lean * (oy + QUADRIL - y)); let n = 1; while (y - n > 0 && Math.round(lean * (oy + QUADRIL - y + n)) === d) n++; para.drawImage(de, 0, y - n, RC.w, n, d, y - n + desce, RC.w, n); y -= n; }
}
function montarPe(p) {
  const ox = RC.x - 78, oy = RC.chao - 158, c = p.cab, desce = Math.round(p.desce || 0);
  gTmp.clearRect(0, 0, RC.w, RC.h);
  raboRato(gCorpo, 'p_rabo', ox, oy, p.tRabo, p.rabo, 156, 130);
  pecaRato(gTmp, 'p_longe', ox, oy, OMBRO_L[0], OMBRO_L[1], p.braco);
  gTmp.drawImage(ARTE_RATO.p_corpo, ox, oy);
  pecaRato(gTmp, 'p_perto', ox, oy, 64, 50, p.perto || 0);
  if (c.boca) pecaRato(gTmp, 'p_boca', ox + 67, oy + 5, 37, 32, c.ang, c.dx, c.dy);
  else pecaRato(gTmp, 'p_cabeca', ox, oy, 104, 42, c.ang, c.dx, c.dy);
  inclinar(rcTmp, gCorpo, p.lean, oy, desce);
  if (p.sangueNaBoca) { gCorpo.save(); gCorpo.globalCompositeOperation = 'source-atop'; const bx = ox + 140 + c.dx + Math.round(p.lean * 80), by = oy + 50 + c.dy; for (let i = 0; i < 26; i++) { gCorpo.fillStyle = i % 3 ? '#a8161c' : '#6e0b10'; gCorpo.fillRect(bx - 16 + (i * 37) % 30, by - 9 + (i * 23) % 20, 2 + i % 3, 2); } gCorpo.restore(); }
  // a mao de novo, sozinha, pra ficar por cima de quem ele segura
  gTmp.clearRect(0, 0, RC.w, RC.h); pecaRato(gTmp, 'p_mao', ox, oy, OMBRO_L[0], OMBRO_L[1], p.braco);
  if (p.cabNaFrente) { if (c.boca) pecaRato(gTmp, 'p_boca', ox + 67, oy + 5, 37, 32, c.ang, c.dx, c.dy); else pecaRato(gTmp, 'p_cabeca', ox, oy, 104, 42, c.ang, c.dx, c.dy); }   // mordendo: o focinho cobre
  inclinar(rcTmp, gFrente, p.lean, oy, desce);
  const a = p.braco * grau, vx = PALMA[0] - OMBRO_L[0], vy = PALMA[1] - OMBRO_L[1], y = OMBRO_L[1] + vx * Math.sin(a) + vy * Math.cos(a), x = OMBRO_L[0] + vx * Math.cos(a) - vy * Math.sin(a) + p.lean * (QUADRIL - y);
  return { x: x - 78, y: y - 158 + desce };
}
// p: { forma, fase, anda, bob, caido, giro, tRabo, rabo, cab: { dx, dy, ang, boca }, lean, braco, perto, desce, tinta: [cor, alfa] }. Devolve a palma da mao em relacao ao meio dos pes.
function montarRato(p) {
  gCorpo.imageSmoothingEnabled = gFrente.imageSmoothingEnabled = gTmp.imageSmoothingEnabled = gRabo.imageSmoothingEnabled = gRabo2.imageSmoothingEnabled = false;
  gCorpo.clearRect(0, 0, RC.w, RC.h); gFrente.clearRect(0, 0, RC.w, RC.h);
  olhoVermelho = !!p.olhoVermelho; bocaSuja = !!p.sangueNaBoca && p.forma === 'quatro';
  const mao = p.forma === 'pe' ? montarPe(p) : montarQuatro(p);
  if (p.tinta) { gCorpo.save(); gCorpo.globalCompositeOperation = 'source-atop'; gCorpo.globalAlpha = p.tinta[1]; gCorpo.fillStyle = p.tinta[0]; gCorpo.fillRect(0, 0, RC.w, RC.h); gCorpo.restore(); }
  return mao;
}
const POSE_RATO = () => ({ forma: 'quatro', fase: 0, anda: 0, bob: 0, caido: 0, giro: 0, solta: 0, tRabo: 0, rabo: 1, cab: { dx: 0, dy: 0, ang: 0, boca: false }, lean: 0, braco: 0, perto: 0, desce: 0, tinta: null });
