// SANGUE NO CORPO: o ferimento e pintado DENTRO do contorno do proprio sprite (nunca um desenho solto por cima).
// Muda com a situacao: arranhao = tres cortes; mordida = carne aberta que vai encharcando e escorrendo; tiro = furo;
// pancada = roxo; vida baixa = manchas no corpo e sangue no nariz; perto de zumbi estourado = respingos;
// devorado = o braco e arrancado (voa) e fica o toco.
// Posicoes por parte do corpo: POS_PARTE (sistemas/ferimento.js), no quadro de 52x64 olhando pra direita.

const SG = { vivo: '#f0242c', meio: '#b0141c', escuro: '#5c0a0f', borda: '#2e0306', carne: '#d8655c', osso: '#efe6d0' };
const PARTE_DE_CIMA = { braco: 1, ombro: 1, pescoco: 1, tronco: 1 };   // acompanha o balanco do tronco
// onde fica o braco da frente no quadro de pe (pra arrancar): colunas, linhas e ate onde e so braco (fora do tronco)
const BRACO_FRENTE = { x0: 15, x1: 22, y0: 38, y1: 44, ombro: [22, 40] };   // x1 = coluna onde o tronco continua (o rabo fica abaixo/atras)
const semente = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// sangue que espirra perto suja quem esta do lado (zumbi.js chama junto com o jorro)
function respingarPerto(x, y, n) {
  if (n < 20) return;
  for (const p of pers) if (Math.abs(p.x + p.w / 2 - x) < 34 && Math.abs(p.y + p.h / 2 - y) < 40) p.respingo = Math.min(1, (p.respingo || 0) + n / 160);
}
function temSangue(e) {
  const s = saude[e.id];
  return !!(e.respingo > 0 || (s && (s.feridas.length || s.semBraco || s.vida < 45 || s.morto > 0)));
}

function pintarFerida(b, e, f, x, y, lado) {
  const nova = sangrandoF(f), cresce = Math.min(1, f.t / 4);
  const P = (dx, dy, w, h, cor) => b(x + (lado < 0 ? -dx - w + 1 : dx), y + dy, w, h, cor);   // dx "pra frente"
  if (f.curativo) { pintarFaixa(P, f); return; }   // sistemas/sobrevivencia.js
  if (f.tipo === 'queimadura') { P(-2, -1, 5, 3, '#1c0f0a'); P(-1, -1, 2, 1, '#8a3a14'); P(1, 0, 1, 1, '#e07a22'); return; }
  if (f.tipo === 'atropelo') { P(-2, -1, 4, 3, '#4a1d5c'); return; }
  if (f.tipo === 'machado') { for (let i = -3; i <= 3; i++) { P(i, Math.round(i * 0.7) - 1, 2, 3, SG.borda); P(i, Math.round(i * 0.7), 1, 1, SG.vivo); } P(0, 2, 2, Math.min(9, 2 + Math.floor(f.t * 3)), SG.meio); return; }
  if (f.tipo === 'pancada') { P(-2, -1, 5, 3, '#4a1d5c'); P(-1, -1, 2, 1, '#7a3a8a'); P(1, 1, 1, 1, '#2e1038'); return; }
  const escorre = Math.floor(Math.min(10, 2 + f.t * 2.2));
  if (f.tipo === 'arranhao') {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { P(k * 2 - 3 + i, i - 2 - k % 2, 1, 1, nova ? SG.vivo : SG.meio); P(k * 2 - 3 + i, i - 1 - k % 2, 1, 1, SG.borda); }
    P(-1, 2, 1, Math.ceil(escorre / 3), SG.meio); P(2, 1, 1, Math.ceil(escorre / 4), SG.meio);
    return;
  }
  if (f.tipo === 'chumbo_amigo') {
    P(-1, -2, 3, 1, SG.meio); P(-2, -1, 5, 3, SG.meio); P(-1, 2, 2, 1, SG.meio); P(0, -1, 1, 3, SG.borda); P(-1, 0, 3, 1, SG.borda); P(0, 0, 1, 1, '#000');
    P(3, -3, 1, 1, SG.vivo); P(-4, 2, 1, 1, SG.vivo); P(4, 1, 1, 1, SG.meio);
    P(0, 3, 1, escorre, nova ? SG.vivo : SG.meio);
    return;
  }
  // mordida: mancha encharcando em volta, carne aberta com marca de dente, sangue descendo
  const r = 2 + Math.round(cresce * 3);
  for (let dy = -r; dy <= r; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
    const d = (dx * dx) / ((r + 1) * (r + 1)) + (dy * dy) / (r * r);
    if (d < 1 && semente(dx + f.ox * 7, dy + f.oy * 3) > d * 0.55) P(dx, dy, 1, 1, d < 0.45 ? SG.meio : SG.escuro);
  }
  P(-2, -1, 5, 3, SG.borda); P(-1, -1, 3, 2, nova ? SG.vivo : SG.meio); P(0, 0, 2, 1, SG.carne);
  for (const [dx, dy] of [[-3, -2], [-1, -3], [1, -3], [3, -2], [-2, 2], [0, 3], [2, 2]]) P(dx, dy, 1, 1, SG.borda);
  P(-1, 2, 2, escorre, SG.meio); P(-1, 2, 1, escorre, SG.vivo); P(2, 2, 1, Math.max(1, escorre - 4), SG.meio); P(-1, 2 + escorre, 1, 2, SG.vivo);
}

function pintarSangue(g, e, V, lado, recuo) {
  const s = saude[e.id], est = V ? V.est : 0, tron = V ? V.tron : 0, cabX = V ? V.cabX : 0, cabY = V ? V.cabY : 0;
  const X = fx => PAD_VIVO + (recuo || 0) + (lado < 0 ? QL - 1 - fx : fx);
  const b = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  if (s) {
    const usadas = {};
    for (const f of s.feridas) {
      const pp = POS_PARTE[f.parte] || POS_PARTE.tronco, n = usadas[f.parte] = (usadas[f.parte] || 0) + 1;
      const cima = PARTE_DE_CIMA[f.parte];
      pintarFerida(b, e, f, X(pp[0] + f.ox - (n - 1) * 3) + (cima ? tron : 0), PAD_VIVO + pp[1] + f.oy + ((n - 1) % 2) * 3 - (cima ? est : 0), lado);
    }
    // muito machucado: manchas pelo corpo; quase morrendo: sangue saindo do nariz
    const mal = s.morto > 0 ? 1 : Math.max(0, (45 - s.vida) / 45);
    for (let i = 0; i < Math.round(mal * 16); i++) {
      const fx = 17 + Math.floor(semente(i, 1) * 15), fy = 37 + Math.floor(semente(i, 2) * 22);
      b(X(fx), PAD_VIVO + fy, 1 + Math.floor(semente(i, 3) * 2), 1 + Math.floor(semente(i, 4) * 2), semente(i, 5) < 0.5 ? SG.escuro : SG.meio);
    }
    if (s.vida < 30 && s.morto <= 0) { const n = 2 + Math.floor(tempo * 1.5 % 4); b(X(36) + cabX, PAD_VIVO + 30 + cabY, 1, n, SG.vivo); b(X(35) + cabX, PAD_VIVO + 30 + cabY, 1, 2, SG.meio); }
  }
  for (let i = 0; i < Math.round((e.respingo || 0) * 34); i++) {   // respingos: cara e peito
    const fx = 18 + Math.floor(semente(i, 11) * 26), fy = 16 + Math.floor(semente(i, 12) * 36);
    b(X(fx), PAD_VIVO + fy, semente(i, 13) < 0.25 ? 2 : 1, 1, semente(i, 14) < 0.5 ? '#8a1015' : '#c01a22');
  }
}
// no chao o corpo esta em outra pose: manchas espalhadas (o contorno recorta, entao so pegam em cima dele)
function mancharDeitado(g, e) {
  const s = saude[e.id], n = Math.round((s ? s.feridas.length * 6 + (s.morto > 0 ? 14 : 0) + (s.semBraco ? 8 : 0) : 0) + (e.respingo || 0) * 20);
  for (let i = 0; i < n; i++) {
    g.fillStyle = [SG.escuro, SG.meio, SG.meio, SG.vivo][i % 4];
    g.fillRect(PAD_VIVO + 16 + Math.floor(semente(i, 21) * 46), PAD_VIVO + 36 + Math.floor(semente(i, 22) * 25), 1 + Math.floor(semente(i, 23) * 3), 1 + Math.floor(semente(i, 24) * 2));
  }
}
// braco arrancado: apaga o braco da frente, fecha o contorno do tronco e poe o toco com o osso
function arrancarBracoDoQuadro(g, e, lado) {
  const A = BRACO_FRENTE, X = (fx, w) => PAD_VIVO + (lado < 0 ? QL - fx - (w || 1) : fx);
  if (!e.corPelo) {   // le uma vez so por personagem
    const cor = g.getImageData ? g.getImageData(X(26), PAD_VIVO + 46, 1, 1) : null, d = cor && cor.data;
    if (d && d[3] > 200) e.corPelo = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
  }
  const pelo = e.corPelo || SG.escuro;
  g.clearRect(X(A.x0, A.x1 - A.x0), PAD_VIVO + A.y0, A.x1 - A.x0, A.y1 - A.y0 + 1);
  g.fillStyle = pelo; g.fillRect(X(19, A.x1 - 19 + 1), PAD_VIVO + A.y0, A.x1 - 19 + 1, A.y1 - A.y0 + 1);   // o tronco que o braco escondia
  g.fillStyle = '#12050a'; g.fillRect(X(18), PAD_VIVO + A.y0, 1, A.y1 - A.y0 + 2); g.fillRect(X(A.x0, 19 - A.x0), PAD_VIVO + A.y1 + 1, 19 - A.x0, 1);
  const ox = 20, oy = A.ombro[1], B = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(X(ox + dx, w), PAD_VIVO + oy + dy, w, h); };
  B(-3, -1, 4, 6, SG.borda); B(-2, 0, 3, 4, SG.meio); B(-3, 1, 2, 2, SG.osso); B(-1, 0, 1, 4, SG.vivo); B(-2, 4, 1, 3 + Math.floor(tempo * 3 % 3), SG.vivo); B(0, 4, 1, 3, SG.meio);
}

// desenha o personagem com o sangue dele. Sem sangue nenhum, e o desenho normal (sem custo extra).
function desenharCorpo(e, img, q, dx, ddy, V, tipo) {
  const deitado = tipo === 'queda', luta = tipo === 'luta', largo = deitado || luta;   // quadros de 80 px
  if (largo) dx -= (LQ - QL) / 2;
  if (!temSangue(e)) {
    if (largo) { e.ferPos = null; ctx.drawImage(img, q * LQ, 0, LQ, QA, dx, ddy, LQ, QA); return; }
    e.ferPos = null;
    desenharVivo(ctx, img, q, dx, ddy, V, e.olha);
    desenharRosto(ctx, e.id, tipo, q, dx + (V ? V.cabX : 0), ddy + (V ? V.cabY : 0), e.olha);
    return;
  }
  const W = LQ + PAD_VIVO * 2, H = QA + PAD_VIVO * 2;
  if (!e.corpoCv) { e.corpoCv = novoCanvas(W, H); e.sangueCv = novoCanvas(W, H); }
  const g = e.corpoCv.getContext('2d'), b = e.sangueCv.getContext('2d'), s = saude[e.id];
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); b.clearRect(0, 0, W, H);
  if (largo) {
    g.drawImage(img, q * LQ, 0, LQ, QA, PAD_VIVO, PAD_VIVO, LQ, QA);
    if (deitado) mancharDeitado(b, e); else pintarSangue(b, e, null, e.olha, (LQ - QL) / 2);   // de pe: as feridas no lugar de sempre
  } else {
    desenharVivo(g, img, q, PAD_VIVO, PAD_VIVO, V, e.olha);
    desenharRosto(g, e.id, tipo, q, PAD_VIVO + (V ? V.cabX : 0), PAD_VIVO + (V ? V.cabY : 0), e.olha);
    if (s && s.semBraco) arrancarBracoDoQuadro(g, e, e.olha);
    pintarSangue(b, e, V, e.olha);
  }
  b.globalCompositeOperation = 'destination-in'; b.drawImage(e.corpoCv, 0, 0); b.globalCompositeOperation = 'source-over';   // so onde tem corpo
  ctx.drawImage(e.corpoCv, dx - PAD_VIVO, ddy - PAD_VIVO);
  ctx.drawImage(e.sangueCv, dx - PAD_VIVO, ddy - PAD_VIVO);
  e.ferPos = [dx, ddy];   // a dor redesenha o sangue por cima da tela lavada (sistemas/dor.js)
}

// o braco arrancado voa e fica no chao (usa o mesmo sistema de pedacos dos zumbis)
function arrancarBraco_pers(e, dir) {
  const s = saudeDe(e); if (s.semBraco) return;
  s.semBraco = true;
  const d = DEF_PERS[e.id], cv = novoCanvas(QL, QA), g = cv.getContext('2d'), A = BRACO_FRENTE;
  g.drawImage(imgs[d.parado], A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0 + 3, A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0 + 3);
  g.fillStyle = SG.meio; g.fillRect(A.x1 - 3, A.y0, 3, 3); g.fillStyle = SG.osso; g.fillRect(A.x1 - 2, A.y0 + 1, 2, 1);
  const cx = 17, cy = 44;
  pedacos.push({ cv, x: e.x + e.w / 2 - QL / 2, y: e.y + e.h - 63, cx, cy, vx: dir * (70 + Math.random() * 50), vy: -190, giro: 0, vg: dir * 8, olha: e.olha, parado: false });
  const ox = e.x + e.w / 2 + e.olha * (A.ombro[0] - QL / 2), oy = e.y + e.h - 63 + A.ombro[1];
  jorrarSangue(ox, oy, 60, dir, 1.3);
  som('gore');
  evento('braco_arrancado', { quem: e.id });
}
