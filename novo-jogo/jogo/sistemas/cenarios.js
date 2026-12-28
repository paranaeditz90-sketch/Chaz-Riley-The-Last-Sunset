// CENARIOS: desenha os lugares das cenas (elevador, onibus, apartamento), os atores, a mochila
// do Chaz, o celular e a transicao dos cortes. So desenha; quem mexe e sistemas/cena.js.
// Luz e sombra vem de sistemas/luz.js (mapa de luz em degraus); as cores de luz de cada lugar
// ficam em dados/cenas.json, campo "luz". Cenario ainda e desenhado por codigo (sem arte final).

// letrinhas 3x5 (e o M 5x5) pro mostrador de andar e pro "LM" no celular
const FONTE = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '011', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'], 'T': ['111', '010', '010', '010', '010'], 'L': ['100', '100', '100', '100', '111'],
  'M': ['10001', '11011', '10101', '10001', '10001'], '^': ['010', '111', '000', '000', '000']
};
function larguraTexto(s) { let w = 0; for (const ch of s) w += (FONTE[ch] ? FONTE[ch][0].length : 3) + 1; return Math.max(0, w - 1); }
function escreverPx(c, s, x, y, cor) {
  for (const ch of s) {
    const g = FONTE[ch];
    if (g) for (let r = 0; r < 5; r++) for (let k = 0; k < g[r].length; k++) if (g[r][k] === '1') px(c, x + k, y + r, 1, 1, cor);
    x += (g ? g[0].length : 3) + 1;
  }
}

// ---------- coisas comuns ----------
// onde o lugar fica na vertical: no meio da area livre (sem a barra de cima e sem a caixa de fala)
function topoDoLugar(alturaTotal) {
  const dpr = porCss();
  if (!cena.reserva) cena.reserva = Math.ceil(130 * dpr / escala);
  cena.reserva = Math.max(cena.reserva, padFala, padBaixo);
  const L = direcaoLigada && ((DC.lugares || {})[cena.def.cenario] || {}).reserva;   // a camera de cinema ja tira os pes de tras da fala: sobra ceu em cima
  if (L) cena.reserva = Math.round(vistaA * L);
  const topoLivre = Math.ceil(46 * dpr / escala);
  if (alturaTotal > vistaA - cena.reserva - topoLivre) return Math.max(-6, vistaA - cena.reserva - alturaTotal);   // nao cabe folgado: o teto passa por tras dos botoes, mas o pe nunca some atras da fala
  const livre = Math.max(alturaTotal, vistaA - cena.reserva - topoLivre);
  return Math.round(topoLivre + (livre - alturaTotal) / 2);
}
// camera de lado: mostra o lugar inteiro se couber; se nao, segue quem esta em cena
function atualizarCamX(esq, dir) {
  if (cena.camT === cena.t && cena.camX !== null) return fino(cena.camX);   // ja andou neste quadro
  const dtCam = cena.camT === undefined || cena.camT === null ? 0 : Math.max(0, Math.min(1, cena.t - cena.camT));
  cena.camT = cena.t;
  const xs = [];
  for (const k in cena.atores) { const a = cena.atores[k]; if (!a.oculto && !a.silhueta) xs.push(a.x); }
  let lo = esq, hi = dir;
  if (xs.length) { lo = Math.min(lo, Math.min(...xs) - 30); hi = Math.max(hi, Math.max(...xs) + 30); }
  let centro = (lo + hi) / 2;
  const foco = typeof focoDaLuta === 'function' ? focoDaLuta() : [];   // na luta a camera olha pra porta, pros zumbis e pro atirador
  if (hi - lo > vistaL) {
    const alvos = foco.length ? foco : xs;   // tela em pe nao cabe tudo: na luta os amigos la atras ficam de fora
    if (alvos.length) centro = (Math.min(...alvos) + Math.max(...alvos)) / 2;
    const quem = foco.length > 1 ? foco[foco.length - 1] : null;   // o atirador nunca sai da tela
    const fala = cena.falando && cena.atores[cena.falando.quem];   // a turma nao cabe inteira: quem esta falando fica dentro
    const preso = quem !== null ? quem : (!foco.length && fala && !fala.oculto && Math.max(...xs) - Math.min(...xs) > vistaL - 56 ? fala.x : null);
    if (preso !== null) centro = Math.max(preso - vistaL / 2 + 34, Math.min(preso + vistaL / 2 - 34, centro));
    const meia = vistaL / 2 - 4;
    centro = Math.max(lo + meia, Math.min(hi - meia, centro));
  }
  const alvo = centro - vistaL / 2;
  if (cena.camX === null || Math.abs(alvo - cena.camX) > 400) cena.camX = alvo;
  else cena.camX += (alvo - cena.camX) * (1 - Math.exp(-3.7 * dtCam));   // mesma velocidade em qualquer fps
  return fino(cena.camX);
}

// mochila provisoria (marcador, nao e arte final): retangulo nas costas + alca no peito
function desenharMochila(dx, dy, olha) {
  const X = (x, w) => olha > 0 ? dx + x : dx + (QL - x - w);
  px(ctx, X(12, 8), dy + 37, 8, 11, '#3a2416');
  px(ctx, X(13, 6), dy + 38, 6, 9, '#7a4a2a');
  px(ctx, X(13, 6), dy + 38, 6, 3, '#93603a');
  px(ctx, X(13, 6), dy + 41, 6, 1, '#3a2416');
  px(ctx, X(15, 2), dy + 42, 2, 1, '#c9a26a');
  for (let i = 0; i < 9; i++) px(ctx, X(20 + i, 1), dy + 37 + i, 1, 1, '#3a2416');
}
function desenharCelularTocando(cxTela, topo, t, quemLiga) {
  const tremeX = Math.floor(t * 30) % 2 ? 1 : -1;
  const x = cxTela - 3 + tremeX, y = topo - 16;
  px(ctx, x - 1, y - 1, 8, 13, '#1b1310');
  px(ctx, x, y, 6, 11, '#2c3038');
  px(ctx, x + 1, y + 1, 4, 7, Math.floor(t * 4) % 2 ? '#9fd6ff' : '#c9ecff');
  px(ctx, x + 2, y + 9, 2, 1, '#6c727c');
  if (Math.floor(t * 6) % 2) {
    px(ctx, x - 4, y + 2, 1, 2, '#f3ead8'); px(ctx, x - 5, y + 5, 1, 3, '#f3ead8');
    px(ctx, x + 9, y + 2, 1, 2, '#f3ead8'); px(ctx, x + 10, y + 5, 1, 3, '#f3ead8');
  }
  if (quemLiga) {
    const w = larguraTexto(quemLiga) + 6, ex = cxTela - Math.floor(w / 2), ey = y - 11;
    px(ctx, ex - 1, ey - 1, w + 2, 10, '#1b1310');
    px(ctx, ex, ey, w, 8, (FALANTES.lm || {}).cor || '#474b52');
    escreverPx(ctx, quemLiga, ex + 3, ey + 2, '#f3ead8');
  }
}
function desenharCelularNaOrelha(dx, dy, olha, tremer) {
  const tx = tremer ? (Math.random() < 0.5 ? -1 : 1) : 0;
  const x = (olha > 0 ? dx + 43 : dx + QL - 43 - 4) + tx;
  px(ctx, x, dy + 17, 4, 8, '#1b1310');
  px(ctx, x + 1, dy + 18, 2, 6, '#2c3038');
  px(ctx, x + 1, dy + 19, 2, 3, '#9fd6ff');
}
// gente sem sprite ainda: silhueta simples (provisoria, ate chegar a arte)
function desenharSilhueta(a, sx, pes) {
  const cor = a.cor, esc = '#17110e';
  const yb = Math.round(pes + a.dy) - (a.sentado ? 9 : 0);
  const lado = a.olha > 0 ? 1 : -1;
  const passo = a.anim === 'andar' ? (a.quadro % 4 < 2 ? 2 : -2) : 0;
  sx = fino(sx);
  const linhas = (y0, larguras, x0) => larguras.forEach((w, i) => { px(ctx, x0 - Math.floor(w / 2) - 1, y0 + i, w + 2, 1, esc); });
  const cheio = (y0, larguras, x0, c) => larguras.forEach((w, i) => { px(ctx, x0 - Math.floor(w / 2), y0 + i, w, 1, c); });
  // pernas (sentado: coxas pra frente)
  if (a.sentado) { px(ctx, sx + (lado > 0 ? -3 : -10), yb - 15, 13, 6, esc); px(ctx, sx + (lado > 0 ? -2 : -9), yb - 14, 11, 4, cor); }
  else {
    px(ctx, sx - 5 + passo, yb - 15, 5, 15, esc); px(ctx, sx - 4 + passo, yb - 15, 3, 14, cor);
    px(ctx, sx + 1 - passo, yb - 15, 5, 15, esc); px(ctx, sx + 2 - passo, yb - 15, 3, 14, cor);
    px(ctx, sx - 5 + passo + (lado > 0 ? 1 : -1), yb - 2, 6, 2, esc); px(ctx, sx + 1 - passo + (lado > 0 ? 1 : -1), yb - 2, 6, 2, esc);
  }
  // tronco: ombros arredondados
  const tronco = [10, 13, 15, 16, 16, 16, 16, 16, 16, 15, 15, 15, 15, 15, 15, 14, 14, 14, 14, 14, 14, 14, 13];
  linhas(yb - 15 - tronco.length, tronco, sx); px(ctx, sx - 8, yb - 16, 16, 2, esc);
  cheio(yb - 15 - tronco.length, tronco, sx, cor);
  // braco do lado de ca
  px(ctx, sx - lado * 6 - 2, yb - 34 + (a.anim === 'andar' ? -passo : 0), 4, 17, esc); px(ctx, sx - lado * 6 - 1, yb - 33 + (a.anim === 'andar' ? -passo : 0), 2, 15, cor);
  // cabeca redonda
  const cab = [6, 10, 12, 12, 12, 12, 12, 12, 12, 10, 8];
  const yc = yb - 15 - tronco.length - cab.length - 1, xc = sx + lado;
  linhas(yc, cab, xc); px(ctx, xc - 4, yc - 1, 8, 1, esc); px(ctx, xc - 3, yc + cab.length, 6, 1, esc);
  cheio(yc, cab, xc, cor);
  px(ctx, xc - 5, yc, 10, 3, '#2a1f1a');                  // cabelo
  px(ctx, xc + lado * 3 - (lado < 0 ? 1 : 0), yc + 5, 2, 2, esc);   // olho, pra onde olha
  px(ctx, xc + lado * 6 - (lado < 0 ? 1 : 0), yc + 6, 1, 2, cor);   // nariz
}

// um ator (sprite ou silhueta) com o x de tela do meio e o y dos pes. Ganha sombra no pe e luz na borda.
function desenharAtor(a, sx, pes) {
  if (a.oculto) return null;
  const yPe = Math.round(pes + a.dy);
  a.telaX = sx; a.telaY = yPe;   // pra camera achar quem fala (sistemas/direcao.js)
  if (a.fixo) {   // quadro desenhado (80 px): sentado no chao, agachado... (sistemas/cena6.js)
    const f = (a.olha < 0 ? espelho : imgs)[a.fixo[0]]; sombraPe(fino(sx), yPe, 24, 0.3);
    if (f) ctx.drawImage(f, a.fixo[1] * LQ, 0, LQ, QA, fino(sx) - LQ / 2, yPe - 62, LQ, QA);
    return null;
  }
  if (abracando(a)) { desenharAbraco(a, sx, yPe); return null; }   // Cena 2: os dois num desenho so (sistemas/atuacao.js)
  if (a.silhueta) { if (!a.sentado) sombraPe(fino(sx), yPe, 18, 0.28); desenharSilhueta(a, sx, pes); return null; }
  const d = DEF_ATOR[a.sprite || a.id]; if (!d) return null;
  let nome, q, dyAnim, tipo;
  const emPose = temPose(a);   // susto, patas na boca, agachado... (sistemas/atuacao.js)
  if (emPose) { nome = a.id + 'Atuacao'; q = quadroPose(a); dyAnim = 1; tipo = 'pose'; }
  else if (a.anim === 'pegando' && d.pegar) { nome = d.pegar; q = Math.min(4, Math.floor((a.tPegar || 0) / 0.1)); dyAnim = 1; tipo = 'pegar'; }
  else if (a.anim === 'correr' && d.correr) { nome = d.correr; q = a.quadro % (d.quadrosCorrer || 8); dyAnim = 0; tipo = 'correr'; }
  else if ((a.anim === 'andar' || a.anim === 'correr') && !d.desliza) { nome = d.andar; q = a.quadro % (d.quadrosAndar || 8); dyAnim = 0; tipo = 'andar'; if (a.manca && !a.arma && imgs[a.id + 'Manca']) { nome = a.id + 'Manca'; dyAnim = (DADOS.pesPose || {})[nome] || 0; tipo = 'manca'; } }   // manca: chegou machucado da 8B (Cena 9)
  else { nome = d.parado; q = (Math.floor(a.tParado / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado; dyAnim = 1; tipo = 'parado'; }
  if (a.arma && !a.sentado && !emPose) nome = folhaComArma(nome, true) || nome;   // segurando a arma: corpo sem os bracos, eles vao ate ela (sistemas/arma.js)
  const gritando = cena.falando && cena.falando.quem === a.id && cena.falando.efeito === 'grito' && dialogo.ativo && !textoCompleto();
  const pulo = a.pulo > 0 ? Math.round(Math.sin((1 - a.pulo / (a.puloSeg || 0.22)) * Math.PI) * (a.puloAlt || 3)) : 0;   // pulinho do grito (3 px) ou pulo de brincadeira (puloAlt)
  const dx = fino(sx) - QL / 2 + (poseSentada(a) || (emPose && a.pose.nome === 'agachado') ? tremorPanico(a.id) : 0) + (gritando && Math.random() < 0.5 ? (Math.random() < 0.5 ? -1 : 1) : 0);
  const dy = yPe - 63 + dyAnim - pulo + ajusteSentado(a, d, dyAnim);   // sentado: o quadril cai em cima do assento (sistemas/sentado.js)
  const img = a.olha < 0 ? espelho[nome] : imgs[nome];
  if (!a.sentado) sombraPe(fino(sx), yPe, 22, 0.3);
  if (img && d.desliza && a.anim === 'andar') {   // sem andar ainda: desliza deixando rastro (copias em pixel, sem borrao)
    const dir = a.olha < 0 ? -1 : 1;
    [0.34, 0.18, 0.08].forEach((al, k) => { ctx.globalAlpha = al; ctx.drawImage(img, q * QL, 0, QL, QA, dx - dir * (k + 1) * 3, dy, QL, QA); });
    ctx.globalAlpha = 1;
  }
  const V = a.vivo && img ? a.vivo : img && !emPose && !poseSentada(a) ? comArrepio(a, vivoAtor(a, d, tipo, pulo)) : null;   // movimento natural em cima do quadro (sistemas/movimento.js)
  if (a.arma === 'machado') machadoAtras(a, dx, dy); else if (a.arma === 'bracos') bracosAtras(a, dx, dy);   // o braco de longe e o machado levantado ficam atras do corpo (sistemas/cena6.js)
  if (img && !desenharSentado(ctx, a, d, nome, q, dx, dy, yPe, dyAnim, sx)) desenharVivo(ctx, img, q, dx, dy, V, a.olha);   // sentado: pernas dobradas, rabo caido (sistemas/sentado.js)
  if (img) desenharRosto(ctx, a.id, tipo, q, dx + (V ? V.cabX : 0), dy + (V ? V.cabY : 0), a.olha);   // emocao e boca falando
  if (emPose) frenteDaPose(a, dx + (a.vivo ? V.tron + (a.pata || 0) : 0), dy - (a.vivo ? V.est : 0), q);
  if (a.mochila) desenharMochila(dx, dy, a.olha);
  if (img && poseSentada(a)) desenharBordaSentado(a, img, nome, q, dx, dy, fino(sx), yPe - 30, dyAnim, d);
  else if (img) desenharBorda(img, nome, a.olha, q, dx, dy, fino(sx), yPe - 30, V);
  if (cena.cel.quem === a.id) {
    if (cena.cel.estado === 'tocando') desenharCelularTocando(dx + QL / 2, dy + 2, cena.cel.t, cena.cel.quemLiga);
    else if (cena.cel.estado === 'atendido') {
      const lmGritando = cena.falando && cena.falando.via === 'telefone' && cena.falando.efeito === 'grito' && dialogo.ativo && !textoCompleto();
      desenharCelularNaOrelha(dx, dy, a.olha, lmGritando);
    }
  }
  for (const e of cena.efeitos) if (e.tipo === 'suspiro' && e.quem === a.id) desenharSuspiro(dx, dy, a.olha, e.t);
  if (typeof desenharExtraAtor === 'function') desenharExtraAtor(a, dx, dy, q);   // sistemas/cena2.js
  return { dx, dy };
}
function atoresEmOrdem() {   // silhuetas atras, depois quem tem sprite
  return Object.keys(cena.atores).map(k => cena.atores[k]).sort((a, b) => (b.silhueta ? 1 : 0) - (a.silhueta ? 1 : 0));
}
// suspiro: tres nuvenzinhas saindo da boca, subindo e sumindo
function desenharSuspiro(dx, dy, olha, t) {
  if (t > 1.6) return;
  const bx = olha > 0 ? dx + 40 : dx + QL - 40, by = dy + 24;
  for (let i = 0; i < 3; i++) {
    const tt = t - i * 0.18; if (tt < 0) continue;
    const k = tt / 1.4; if (k > 1) continue;
    const x = Math.round(bx + olha * (3 + tt * 10 + i * 2)), y = Math.round(by - tt * 9 - i);
    ctx.globalAlpha = (1 - k) * 0.75;
    const r = 1 + Math.round(k * 2);
    px(ctx, x - r, y, r * 2 + 1, 1, '#eef0f8'); px(ctx, x - r + 1, y - 1, r * 2 - 1, 1, '#eef0f8'); px(ctx, x - r + 1, y + 1, r * 2 - 1, 1, '#d6d9e8');
  }
  ctx.globalAlpha = 1;
}
// SOFA: feito na medida de quem senta. O assento fica a SOFA_ASSENTO px do chao (o mesmo numero de dados/personagens.json, sentado.assento.apartamento):
// e a altura em que a perna dobrada alcanca o chao. Mais alto que isso o pe fica no ar e o personagem parece voando.
const SOFA_ASSENTO = 15;
function desenharSofa(sx, chaoY, ox) {
  const r = (x, y, w, h, cor) => px(ctx, sx + x, chaoY - y, w, h, cor);
  // tapete e sombra do movel
  r(-52, 2, 104, 2, '#8a3a4a'); r(-50, 2, 100, 1, '#a85060'); r(-38, 2, 76, 1, '#5a2634');
  // encosto: duas almofadas altas
  r(-34, 32, 68, 18, '#33435a'); r(-32, 33, 64, 1, '#33435a');
  for (const x of [-32, 1]) { r(x, 32, 31, 16, '#5a6e8a'); r(x + 1, 32, 29, 1, '#7a90aa'); r(x, 31, 1, 14, '#6a80a0'); r(x + 30, 31, 1, 14, '#475a75'); r(x + 15, 25, 1, 1, '#3e5068'); }
  r(-32, 18, 64, 2, '#3e5068');   // a sombra onde o encosto encontra o assento
  // assento: o tampo visto de cima (claro) e a frente das almofadas
  for (const x of [-32, 1]) { r(x, 16, 31, 4, '#7488a6'); r(x, 16, 31, 1, '#8a9ebc'); r(x, 12, 31, 5, '#526782'); r(x, 12, 31, 1, '#64799a'); r(x, 8, 31, 1, '#3e5068'); }
  r(0, 16, 1, 9, '#33435a');
  r(-32, 7, 64, 4, '#3e5068'); r(-32, 4, 64, 1, '#2c3a4e');
  // almofada solta no canto
  r(19, 27, 11, 11, '#a84e42'); r(20, 27, 10, 10, '#c86a5a'); r(20, 27, 10, 1, '#e08a7a'); r(24, 22, 2, 1, '#a84e42');
  // o assento afunda onde tem gente sentada
  for (const id in cena.atores) {
    const a = cena.atores[id]; if (!a.sentado || a.oculto) continue;
    const x = fino(ox + a.x - sx); if (Math.abs(x) > 30) continue;
    r(x - 10, 16, 20, 1, '#526782'); r(x - 8, 15, 16, 1, '#64799a'); r(x - 9, 12, 18, 1, '#475a75');
  }
  // bracos e pes
  for (const x of [-41, 32]) { r(x + 1, 25, 7, 1, '#7a90aa'); r(x, 24, 9, 21, '#4a5e7a'); r(x, 24, 9, 1, '#6a80a0'); r(x, 23, 1, 19, '#5a6e8a'); r(x + 8, 23, 1, 20, '#33435a'); r(x + 2, 21, 5, 14, '#526782'); r(x, 4, 9, 1, '#2c3a4e'); r(x + 2, 3, 4, 3, '#2a2018'); }
}
// mochila largada (no sofa): cai e quica um pouco quando chega
function desenharMochilaLargada(x, ySeat) {
  const mo = cena.objetos.mochila; if (!mo) return;
  const cai = mo.cai || 0;
  const alt = Math.round(cai * cai * 10), esm = cai > 0 && cai < 0.25 ? 1 : 0;
  const y = ySeat - 10 - alt + esm;
  px(ctx, x - 6, y - 1, 12, 11 - esm, '#3a2416');
  px(ctx, x - 5, y, 10, 9 - esm, '#7a4a2a');
  px(ctx, x - 5, y, 10, 3, '#93603a');
  px(ctx, x - 3, y + 4, 6, 4 - esm, '#6a3e22'); px(ctx, x - 3, y + 4, 6, 1, '#3a2416');
  px(ctx, x - 1, y + 5, 2, 1, '#c9a26a');
  px(ctx, x - 7, y + 2, 1, 6, '#3a2416'); px(ctx, x + 6, y + 3, 1, 5, '#3a2416');   // alcas largadas
  px(ctx, x - 2, y - 3, 4, 2, '#3a2416');
}

// ---------- fotografia da tela (pra misturar duas vistas e pra aproximar a camera) ----------
let fotoCv = [null, null];
function fotografar(i) {
  const c = ctx.canvas;
  if (!fotoCv[i] || fotoCv[i].width !== c.width || fotoCv[i].height !== c.height) fotoCv[i] = novoCanvas(c.width, c.height);
  const g = fotoCv[i].getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0);
  return fotoCv[i];
}
const padroesMistura = {};
// mistura em pontinhos (Bayer): fica com "resta" (0..1) da foto por cima do que esta na tela
function misturarFoto(foto, resta) {
  const tira = Math.min(16, Math.max(0, Math.round((1 - resta) * 16)));
  if (tira >= 16) return;
  const g = foto.getContext('2d');
  if (tira > 0) {
    const t = Math.max(2, Math.round(escala * 2)), chave = tira + '|' + t;
    if (!padroesMistura[chave]) {
      const pc = novoCanvas(4 * t, 4 * t), pg = pc.getContext('2d'); pg.fillStyle = '#000';
      for (let i = 0; i < 16; i++) if (BAYER4[i] < tira) pg.fillRect((i % 4) * t, Math.floor(i / 4) * t, t, t);
      padroesMistura[chave] = g.createPattern(pc, 'repeat');
    }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = padroesMistura[chave];
    g.fillRect(0, 0, foto.width, foto.height); g.globalCompositeOperation = 'source-over';
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(foto, 0, 0); ctx.restore();
}
// camera chegando perto: aumenta a tela em volta de (cx, cy) (em px do mundo), sem suavizar
function aproximar(z, cx, cy) {
  if (z <= 1.001) return;
  const foto = fotografar(1), W = ctx.canvas.width, H = ctx.canvas.height;
  const fx = cx * escala, fy = cy * escala, sw = W / z, sh = H / z;
  const sx = Math.max(0, Math.min(W - sw, fx - sw / 2)), sy = Math.max(0, Math.min(H - sh, fy - sh / 2));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(foto, sx, sy, sw, sh, 0, 0, W, H); ctx.restore();
}

// ---------- ELEVADOR (corte do predio: escada a esquerda, poco no meio, corredores e a rua a direita) ----------
// uma linha de pontinhos, um sim um nao (a passagem de uma faixa do ceu pra outra): e um pedaco de uma tira pronta
function pontilhado(x, y, w, fase, cor) {
  const A = arteV('pontos' + cor, () => { const cv = novoCanvas(2050, 1), g = cv.getContext('2d'); g.fillStyle = cor; for (let i = 0; i < 2050; i += 2) g.fillRect(i, 0, 1, 1); return { cv }; });
  for (let d = 0; d < w; d += 2048) ctx.drawImage(A.cv, fase & 1, 0, Math.min(2048, w - d), 1, x + d, y, Math.min(2048, w - d), 1);
}
const CEU_TARDE = ['#2b2350', '#4a2d62', '#7a3a6e', '#b04c6c', '#e0684f', '#f59a4e', '#ffc46b'];
// ceu do por do sol em faixas, terminando em "hz" (linha do horizonte, na altura do olho)
function ceuFaixas(x, w, hz, altura, pal) {
  pal = pal || CEU_TARDE;
  const nb = pal.length, topo = hz - altura;
  if (topo > 0) px(ctx, x, 0, w, topo, pal[0]);
  for (let i = 0; i < nb; i++) {
    const y0 = Math.round(topo + altura * i / nb), y1 = Math.round(topo + altura * (i + 1) / nb);
    px(ctx, x, y0, w, y1 - y0, pal[i]);
    if (i + 1 < nb) pontilhado(x, y1 - 1, w, y1 & 1, pal[i + 1]);
  }
}
// a rua vista do terreo: ceu, sol baixo, predios longe, calcada, poste aceso
// xm/ym: canto da marquise (os andares de cima cobrem a calcada ate xm; a rua so aparece abaixo de ym ali)
function recorteRua(x0, xm, ym) {
  if (xm > x0) { luzRecorte(x0, ym, vistaL - x0, vistaA - ym); return; }
  luzRecorte(x0, 0, vistaL - x0, vistaA);
}
function desenharRuaElevador(x0, gy, hz, X, LC, t, xm, ym) {
  const w = vistaL - x0; if (w <= 0) return;
  if (xm > x0) { luzPintar(x0, ym, Math.min(w, xm - x0), vistaA - ym, LC.rua || '#fff0dc'); if (xm < vistaL) luzPintar(xm, 0, vistaL - xm, vistaA, LC.rua || '#fff0dc'); }
  else luzPintar(x0, 0, w, vistaA, LC.rua || '#fff0dc');
  const frio = !!(cena.def.elevador || {}).ceuFrio;   // Cena 2: passou das 18h, o sol ja baixou (ceu frio, sem sol)
  ceuFaixas(x0, w, hz, 150, frio ? CEU_FRIO : CEU_TARDE);
  // sol baixo atras dos predios
  const sx = X(470), sy = hz - 14;
  if (!frio) {
    discoPx(ctx, sx, sy, 10, 10, '#ffe08a'); discoPx(ctx, sx, sy, 6, 6, '#fff3c8');
    recorteRua(x0, xm, ym);
    brilhoPonto(sx, sy, 26, '#ff9a50', 0.22, 4);
    luzSemRecorte();
  }
  // predios longe (na linha do horizonte, com janelas acesas)
  let bx = 404;
  for (let b = 0; X(bx) < vistaL; b++) {
    const bw = 10 + Math.floor(hash(b, 1, 31) * 16), bh = 14 + Math.floor(hash(b, 2, 31) * 40), xx = X(bx);
    px(ctx, xx, hz - bh, bw, bh, b % 2 ? '#3a2a48' : '#33253f');
    px(ctx, xx, hz - bh, bw, 1, '#5a3f62');
    for (let jy = hz - bh + 3; jy < hz - 3; jy += 4) for (let jx = 2; jx < bw - 2; jx += 3) if (hash(b * 31 + jx, jy - hz, 32) < 0.22) px(ctx, xx + jx, jy, 1, 2, '#ffcf7a');
    bx += bw + 1 + Math.floor(hash(b, 3, 31) * 3);
  }
  // chao entre o horizonte e a calcada (rua longe)
  if (gy > hz) { px(ctx, x0, hz, w, gy - hz, '#3c2f3c'); for (let k = 1; k < 4; k++) px(ctx, x0, hz + Math.round((gy - hz) * k / 4), w, 1, k % 2 ? '#463744' : '#352a36'); }
  // calcada, meio-fio e rua
  px(ctx, x0, gy, w, 6, '#9a9088'); px(ctx, x0, gy, w, 1, '#c2b8ac');
  for (let k = 404; X(k) < vistaL; k += 16) px(ctx, X(k), gy + 1, 1, 5, '#857b72');
  const calcadaFim = (cena.def.elevador || {}).calcadaFim || 560;   // onde a calcada acaba e comeca a rua
  const mf = Math.max(x0, X(calcadaFim));
  if (mf < vistaL) { px(ctx, mf, gy, vistaL - mf, 6, '#2e2a30'); px(ctx, mf, gy, 2, 6, '#c2b8ac'); for (let k = 580; X(k) < vistaL; k += 22) px(ctx, X(k), gy + 2, 9, 1, '#d8c27a'); }
  px(ctx, x0, gy + 6, w, vistaA, '#141012');
  // postes acesos (um a cada 220 px de calcada)
  for (let pw = 536; pw < calcadaFim; pw += 220) {
  const pxp = X(pw);
  if (pxp > x0 - 10 && pxp < vistaL + 10) {
    px(ctx, pxp, gy - 84, 3, 84, '#2a2628'); px(ctx, pxp, gy - 84, 12, 2, '#2a2628');
    px(ctx, pxp + 8, gy - 82, 7, 3, '#ffe9b0');
    recorteRua(x0, xm, ym);
    brilhoCone(pxp + 11, gy - 80, gy, 2, 16, '#ffd890', 0.10, 3);
    luzSemRecorte();
  }
  }
}

function desenharElevador() {
  const E = cena.elev, cfg = cena.def.elevador || {}, hall = cfg.hall || {}, LC = cena.def.luz || {};
  const W = cfg.largura || 160, Hc = cfg.altura || 84, PT = cfg.porta || 62, AND = cfg.andarAltura || 150;
  const parede = 4, teto = 6, piso = 6, vao = 10, altCorr = Hc + 4;
  const totalW = W + parede * 2;
  const camX = atualizarCamX(-parede - 4, W + parede + 4);
  const tr = E.solavanco > 0 ? Math.round(E.solavanco * 8) : 0;
  const ox = -camX - parede + E.tremX;
  const oy = topoDoLugar(Hc + teto + piso) + E.tremY + tr;
  const chaoY = oy + teto + Hc;
  const dentroX = ox + parede;
  const parado = !E.subindo;
  const andarAqui = Math.round(E.y / AND);
  const X = wx => fino(-camX + wx);
  const corrX = X(W + parede + vao), esqFim = X(-parede - vao), xr = X(hall.portaRua || 400), xb = X(hall.botao || 182);
  const fimCorr = cfg.corredorFim || 700, xcF = X(fimCorr);   // andares de cima vao mais longe que o terreo (marquise sobre a calcada)
  const amb = LC.ambiente || '#3f3850';
  const gy = Math.round(chaoY - tr - E.tremY + E.y);   // chao do terreo na tela
  const hz = chaoY - 42;                              // horizonte fica na altura do olho
  const t = cena.t;
  luzComecar(amb);

  px(ctx, 0, 0, vistaL, vistaA, '#1a1513');   // estrutura do predio
  const daRua = (nome, faz) => camada(nome, -60, 960, fino(-camX), (o, X) => faz(X, X(hall.portaRua || 400), X(fimCorr)));   // sistemas/camadas.js
  daRua('rua', (X, xr, xcF) => {
    desenharRuaElevador(xr + 6, gy, hz, X, LC, t, xcF + 6, gy - AND + 10);
  });
  // poco: concreto com as marcas da forma, correndo junto com a subida
  px(ctx, esqFim, 0, corrX - esqFim, vistaA, '#221c19');
  for (let n = Math.floor((gy - vistaA) / 25) - 1, fim = Math.ceil(gy / 25) + 1; n <= fim; n++) {
    const yy = gy - n * 25 - 8;
    if (yy < -2 || yy > vistaA) continue;
    px(ctx, esqFim, yy, corrX - esqFim, 1, '#2a231f');
    for (let k = 6; k < corrX - esqFim; k += 22) if (hash(k, n, 40) < 0.7) px(ctx, esqFim + k, yy + 10, 2, 2, '#16110f');
  }

  const primeiro = Math.floor((E.y - (vistaA - chaoY) - 40) / AND), ultimo = Math.ceil((E.y + chaoY + 40) / AND);
  const luzCorr = cena.luzes.corredor ? cena.luzes.corredor.v : 1;
  camada('andares', -60, 960, fino(-camX), (o, X, camX) => {   // com o elevador parado, os andares sao uma folha so
    const corrX = X(W + parede + vao), esqFim = X(-parede - vao), xr = X(hall.portaRua || 400), xb = X(hall.botao || 182), xcF = X(fimCorr);
  for (let i = Math.max(0, primeiro); i <= ultimo; i++) {
    const y = gy - i * AND, topoC = y - altCorr;
    const paradoAqui = parado && i === andarAqui;
    const xf = i === 0 ? xr : xcF;
    // forro (entre o teto do corredor e a laje de cima): tubulacao
    const fy = y - AND + 10;
    px(ctx, 0, fy, esqFim, topoC - fy, '#241e1b'); px(ctx, corrX, fy, xf - corrX, topoC - fy, '#241e1b');
    px(ctx, corrX, topoC - 16, xf - corrX, 7, '#3a332e'); px(ctx, corrX, topoC - 16, xf - corrX, 1, '#4c443d');
    for (let k = corrX + 20; k < xf; k += 60) px(ctx, k, topoC - 18, 3, 11, '#2c2622');

    // ESQUERDA: escada de incendio (escura, so a placa de saida acesa)
    if (esqFim > 0) {
      px(ctx, 0, topoC, esqFim, altCorr, '#3a322d');
      px(ctx, 0, y - 22, esqFim, 22, '#332b27');
      for (let s = 0; s < 8; s++) { const sxx = esqFim - 12 - s * 9; if (sxx < -9) break; px(ctx, sxx, y - 4 - s * 5, 9, 5 + s * 5, '#2a231f'); px(ctx, sxx, y - 4 - s * 5, 9, 1, '#4a403a'); }
      px(ctx, 0, y - 46, esqFim - 8, 1, '#5a504a');   // corrimao
      const ps = esqFim - 30;
      px(ctx, ps - 1, topoC + 7, 14, 7, '#0d2416'); px(ctx, ps, topoC + 8, 12, 5, '#3ce07a');
      px(ctx, ps + 3, topoC + 9, 2, 1, '#eafff0'); px(ctx, ps + 2, topoC + 10, 3, 1, '#eafff0'); px(ctx, ps + 2, topoC + 11, 1, 1, '#eafff0'); px(ctx, ps + 4, topoC + 11, 1, 1, '#eafff0');
      px(ctx, ps + 7, topoC + 10, 3, 1, '#eafff0'); px(ctx, ps + 9, topoC + 9, 1, 3, '#eafff0');
      luzRecorte(0, topoC, esqFim, altCorr);
      luzPonto(ps + 6, topoC + 10, 26, LC.saida || '#4dff86', 4, 1);
      brilhoPonto(ps + 6, topoC + 10, 6, '#3ce07a', 0.25, 2);
      luzSemRecorte();
    }

    // DIREITA: corredor (terreo = hall com a porta da rua)
    luzRecorte(corrX - 4, topoC, xf - corrX + 4, altCorr);
    if (i === 0) {
      px(ctx, corrX, topoC, xf - corrX, altCorr, '#c9a07a');
      for (let k = corrX; k < xf; k += 6) px(ctx, k, topoC + 3, 1, altCorr - 30, '#bf9672');
      px(ctx, corrX, y - 26, xf - corrX, 26, '#6e4a30'); px(ctx, corrX, y - 26, xf - corrX, 2, '#8a6040'); px(ctx, corrX, y - 3, xf - corrX, 3, '#4a3020');
      for (let k = corrX; k < xf; k += 14) px(ctx, k, y - 23, 1, 20, '#5e3e28');
      px(ctx, corrX, topoC, xf - corrX, 3, '#e8d6b4');
      // caixas de correio
      const cx0 = X(292);
      px(ctx, cx0 - 1, y - 58, 34, 22, '#3a2a1e');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { px(ctx, cx0 + c * 8, y - 57 + r * 7, 7, 6, '#9a8a6a'); px(ctx, cx0 + c * 8 + 2, y - 55 + r * 7, 3, 1, '#2a2018'); }
      // planta no vaso
      const pv = X(384);
      px(ctx, pv - 5, y - 12, 10, 12, '#8a4a2a'); px(ctx, pv - 6, y - 13, 12, 2, '#a85a32');
      for (let f = 0; f < 7; f++) { const fx = pv - 8 + f * 3 + (f % 2), fh = 10 + Math.floor(hash(f, 1, 50) * 12); px(ctx, fx, y - 13 - fh, 2, fh, f % 2 ? '#3a6a3a' : '#4a8a44'); }
      // botao de chamar o elevador
      const aceso = cena.botao && cena.botao.aceso;
      px(ctx, xb - 4, y - 44, 8, 13, '#8a8f96'); px(ctx, xb - 3, y - 43, 6, 11, '#5c6168');
      px(ctx, xb - 1, y - 41, 3, 3, aceso ? '#ffd060' : '#2a2c31'); px(ctx, xb - 1, y - 36, 3, 3, '#2a2c31');
      if (aceso) { luzPonto(xb, y - 40, 14, '#ffc860', 2, 1); brilhoPonto(xb, y - 40, 3, '#ffb040', 0.5, 2); }
      // lampadas do hall
      luzPintar(corrX, topoC, xf - corrX, altCorr, misturar(amb, LC.hall || '#ffdcae', 0.38));
      for (const lx of [X(236), X(336)]) {
        px(ctx, lx - 7, topoC, 14, 2, '#5a4a3a'); px(ctx, lx - 5, topoC + 2, 10, 2, '#fff2d0');
        luzPonto(lx, topoC + 6, 84, LC.hall || '#ffdcae', 6, 0.95);
        luzPonto(lx, y - 3, 34, LC.hall || '#ffdcae', 3, 0.3);
        brilhoCone(lx, topoC + 4, y, 4, 24, '#ffe2b8', 0.06, 3);
      }
    } else {
      const lc = paradoAqui ? luzCorr : 0;
      px(ctx, corrX, topoC, xf - corrX, altCorr, '#b89068');
      px(ctx, corrX, y - 20, xf - corrX, 20, '#8a6a4a'); px(ctx, corrX, y - 21, xf - corrX, 1, '#6a4e34'); px(ctx, corrX, y - 3, xf - corrX, 3, '#4a3424');
      px(ctx, corrX, topoC, xf - corrX, 3, '#d8c09c');
      // portas dos apartamentos (o corredor vai ate fimCorr; a de Chaz e Rilley e a ultima)
      const nPortas = Math.max(2, Math.floor((fimCorr - 214 - 40) / 96) + 1);
      for (let k = 0; k < nPortas; k++) {
        const dxp = X(214 + k * 96);
        if (dxp > vistaL + 40 || dxp < -40) continue;
        px(ctx, dxp, y - 60, 28, 60, '#4a301c'); px(ctx, dxp + 2, y - 58, 24, 58, k % 2 ? '#6e4a30' : '#7a5232');
        px(ctx, dxp + 4, y - 54, 20, 22, k % 2 ? '#62422a' : '#6e4a2c'); px(ctx, dxp + 4, y - 28, 20, 24, k % 2 ? '#62422a' : '#6e4a2c');
        px(ctx, dxp + 21, y - 31, 2, 2, '#e0c27a');
        px(ctx, dxp + 9, y - 68, 11, 6, '#2a1d16'); escreverPx(ctx, String(i) + (k + 1), dxp + 10, y - 68, '#e0c27a');
        if (hash(k, i, 61) < 0.6) { px(ctx, dxp + 1, y - 3, 26, 3, hash(k, i, 62) < 0.5 ? '#5a3a3a' : '#3a4a3a'); px(ctx, dxp + 1, y - 3, 26, 1, '#7a5a50'); }   // capacho
        if (k < nPortas - 1 && hash(k, i, 63) < 0.45) {   // vaso ou sapato do vizinho
          const vx = dxp + 46;
          px(ctx, vx, y - 9, 8, 9, '#8a4a2a'); px(ctx, vx - 1, y - 10, 10, 2, '#a85a32');
          for (let f = 0; f < 4; f++) px(ctx, vx + f * 2, y - 16 - (f % 2) * 4, 2, 6 + (f % 2) * 4, '#3a6a3a');
        }
      }
      // extintor e quadro de luz entre as portas
      const ex = X(262);
      px(ctx, ex, y - 44, 7, 16, '#a82a22'); px(ctx, ex + 1, y - 44, 2, 16, '#d84a3a'); px(ctx, ex + 2, y - 47, 3, 3, '#2a2a2a'); px(ctx, ex - 2, y - 50, 11, 3, '#3a3a3a');
      const qx = X(454);
      px(ctx, qx, y - 66, 18, 22, '#8a8478'); px(ctx, qx + 1, y - 65, 16, 20, '#a8a294'); px(ctx, qx + 7, y - 58, 4, 4, '#e0c040');
      // lampadas tubulares por trecho: cada uma acende pelo sensor quando alguem passa embaixo
      const sens = cena.sensores || (cena.sensores = {});
      for (let k = 0, wx = 222; wx < fimCorr - 20; k++, wx += 96) {
        const lx = X(wx);
        let v = 0;
        if (paradoAqui) {
          if (k < 2) v = lc;   // as duas perto do elevador acendem com a saida (passo "luz corredor")
          else {
            const chave = i + '_' + k;
            if (sens[chave] === undefined && lc > 0.5) for (const n in cena.atores) { const at = cena.atores[n]; if (!at.oculto && Math.abs(at.x - wx) < 64) sens[chave] = t; }
            if (sens[chave] !== undefined) { const d = t - sens[chave]; v = d < 0.08 ? 0.5 : d < 0.16 ? 0 : d < 0.26 ? 0.7 : d < 0.32 ? 0.2 : 1; }
          }
        }
        if (lx < -60 || lx > vistaL + 60) continue;
        px(ctx, lx - 11, topoC, 22, 2, '#3e4148');
        px(ctx, lx - 10, topoC + 2, 20, 2, v > 0.5 ? '#f4fbff' : v > 0 ? '#a8b0b8' : '#5a5e66');
        if (v > 0) {
          luzPintar(lx - 50, topoC, 100, altCorr, misturar(amb, LC.corredor || '#ffe7c2', 0.34 * v));
          luzPonto(lx, topoC + 8, 84 * (0.6 + 0.4 * v), misturar(amb, LC.corredor || '#ffe7c2', v), 6, 0.9);
          brilhoCone(lx, topoC + 4, y, 10, 30, '#eaf4ff', 0.06 * v, 3);
        }
      }
    }
    luzSemRecorte();
    // parede de fora do predio: porta de vidro no terreo, janela nos andares
    if (i === 0 && xcF > xr + 12) {   // pilar da marquise (os andares de cima avancam sobre a calcada)
      px(ctx, xcF, y - AND + 10, 6, AND - 10, '#4e423c'); px(ctx, xcF, y - AND + 10, 1, AND - 10, '#6a5c54'); px(ctx, xcF + 5, y - AND + 10, 1, AND - 10, '#3a302c');
    }
    px(ctx, xf, fy, 6, y - fy + 10, '#5a4c44'); px(ctx, xf, fy, 1, y - fy + 10, '#6e5e54');
    if (i === 0) {
      const pr = cena.portas.rua ? cena.portas.rua.v : 1;
      px(ctx, xf - 1, y - PT - 4, 8, 4, '#2a2420');
      px(ctx, xf, y - PT, 6, PT, '#3a3436');   // vao da porta
      luzPintar(xf, y - PT, 6, PT, LC.rua || '#fff0dc');
      // a folha de vidro abre pra fora, girando: de lado ela aparece cada vez mais larga
      const fw = Math.max(2, Math.round(24 * Math.sin((1 - pr) * Math.PI / 2)));
      px(ctx, xf + 3, y - PT, fw, PT, '#2a2a30');
      if (fw > 4) { px(ctx, xf + 4, y - PT + 1, fw - 2, PT - 2, '#7a8aa8'); for (let k = 0; k < 3; k++) px(ctx, xf + 5 + k * 3, y - PT + 6 + k * 9, Math.max(1, fw - 8), 1, '#c8d4e8'); px(ctx, xf + 3 + fw - 4, y - 32, 2, 6, '#c8b070'); }
      else px(ctx, xf + 3, y - PT, 2, PT, '#8aa0c0');
      // sol entrando pela porta (mais forte com ela aberta), com poeira no ar
      const fs = 0.55 + 0.45 * (1 - pr);
      luzRecorte(corrX, topoC, xf - corrX + 6, altCorr);
      luzFeixe(xf - 12, y - PT, 14, PT, -64, misturar(amb, LC.sol || '#ffb46a', fs), 3);
      brilhoFeixe(xf - 12, y - PT, 14, PT, -64, '#ffb46a', 0.10 * fs, 3);
      poeiraLuz(xf - 70, y - PT, 76, PT, 14, '#ffe0b0', t, 3);
      luzSemRecorte();
    } else {
      const wy = y - 66, wh = 34;
      px(ctx, xf, wy - 2, 6, wh + 4, '#2a2420');
      px(ctx, xf + 1, wy, 4, wh, '#e0684f'); px(ctx, xf + 1, wy, 4, 10, '#b04c6c'); px(ctx, xf + 1, wy + wh - 8, 4, 8, '#ffc46b');
      luzPintar(xf, wy, 6, wh, LC.rua || '#fff0dc');
      luzRecorte(corrX, topoC, xf - corrX + 6, altCorr);
      luzFeixe(xf - 12, wy, 12, y - wy, -48, misturar(amb, LC.sol || '#ffb46a', 0.85), 3);
      brilhoFeixe(xf - 12, wy, 12, y - wy, -48, '#ffa860', 0.07, 3);
      luzSemRecorte();
    }
    // porta do andar (do lado do corredor): abre junto com a da cabine quando para ali
    const pAndar = paradoAqui ? cena.porta.v : 1;
    const hp = Math.round(PT * pAndar);
    px(ctx, corrX - 4, y - PT - 4, 4, 4, '#4f545c');
    if (hp > 0) { px(ctx, corrX - 4, y - PT, 4, hp, '#6d737c'); px(ctx, corrX - 4, y - PT + hp - 1, 4, 1, '#3e4148'); }
    px(ctx, Math.max(0, esqFim), y - PT - 2, 4, PT + 2, '#5a5f67');
    if (paradoAqui && cena.porta.v < 1) {   // luz da cabine derramando no corredor
      const ab = 1 - cena.porta.v;
      luzRecorte(corrX - 4, y - PT, xf - corrX, PT);
      luzPonto(corrX + 6, y - 26, 44 * ab, LC.cabine || '#fff3dc', 4, 0.9);
      luzPonto(corrX + 10, y - 2, 30 * ab, LC.cabine || '#fff3dc', 3, 0.25);
      luzSemRecorte();
    }
    // laje (nao atravessa o poco)
    const laje = (x, w) => { if (w <= 0) return; px(ctx, x, y, w, 10, '#6b625b'); px(ctx, x, y, w, 1, '#8d847c'); px(ctx, x, y + 9, w, 1, '#4a433e'); for (let k = 0; k < w; k += 7) if (hash(k + x + camX, i, 5) < 0.3) px(ctx, x + k, y + 3 + Math.floor(hash(k + camX, i, 6) * 5), 2, 1, '#5d554f'); };
    laje(0, esqFim); laje(corrX - 4, xf + 6 - (corrX - 4));
    // numero do andar pintado
    const nome = andarTexto(i), nx = corrX + 8, ny = topoC + 8;
    px(ctx, nx - 2, ny - 2, larguraTexto(nome) * 2 + 4, 14, '#2a1d16');
    ctx.save(); ctx.translate(nx, ny); ctx.scale(2, 2); escreverPx(ctx, nome, 0, 0, '#f3ead8'); ctx.restore();
  }
  });
  // trilhos e cabos (passam rapido pra dar sensacao de subida)
  for (const rx of [ox - 8, ox + totalW + 4]) {
    px(ctx, rx, 0, 4, vistaA, '#4d5056'); px(ctx, rx + 1, 0, 1, vistaA, '#6b6f76');
    const desl = Math.round(E.y) % 18;
    for (let yy = -18 + desl; yy < vistaA; yy += 18) px(ctx, rx, yy, 4, 2, '#2e3035');
  }
  px(ctx, ox + 30, 0, 1, oy, '#55585e'); px(ctx, ox + totalW - 31, 0, 1, oy, '#55585e');

  // cabine: parede do fundo (aco escovado) e a luz dela
  const luz = E.luz;
  const corCab = luz < 1 ? misturar(amb, LC.cabine || '#fff3dc', 0.55) : (LC.cabine || '#fff3dc');
  const lampX = dentroX + Math.round(W / 2);
  luzRecorte(dentroX, oy + teto, W, Hc);
  luzPintar(dentroX, oy + teto, W, Hc, misturar(amb, corCab, 0.62));
  luzPonto(lampX, oy + teto + 2, 90, corCab, 6, 0.75);
  luzSemRecorte();
  camada('cabine', 0, W, dentroX, dentroX => {
  px(ctx, dentroX, oy + teto, W, Hc, '#767a80');
  for (let k = 0; k < W; k += 32) { px(ctx, dentroX + k, oy + teto, 1, Hc, '#5a5e64'); px(ctx, dentroX + k + 1, oy + teto, 1, Hc, '#8c9198'); }
  for (let k = 0; k < W; k += 3) if (hash(k, 3, 1) < 0.5) px(ctx, dentroX + k, oy + teto + 2 + Math.floor(hash(k, 4, 1) * (Hc - 30)), 1, 3, '#80858c');
  px(ctx, dentroX, oy + teto, W, 10, '#8c9096');
  px(ctx, dentroX, chaoY - 30, W, 2, '#a9a49a'); px(ctx, dentroX, chaoY - 28, W, 1, '#4c5056');
  px(ctx, dentroX, chaoY - 30 + 2, W, 22, '#6a6e74');
  px(ctx, dentroX, chaoY - 8, W, 8, '#4f535a');
  // espelho no fundo da cabine (pega um reflexo claro da luz)
  px(ctx, dentroX + 50, oy + teto + 16, 60, 30, '#4a525c'); px(ctx, dentroX + 51, oy + teto + 17, 58, 28, '#7c8896');
  px(ctx, dentroX + 51, oy + teto + 17, 58, 6, '#8e9aa8');
  for (let k = 0; k < 4; k++) px(ctx, dentroX + 56 + k * 4, oy + teto + 20 + k * 5, 10, 1, '#b4c0cc');
  }, 0);
  // mostrador de andar
  const andar = andarTexto(E.andar);
  const mw = Math.max(18, larguraTexto(andar) + 12), mx = dentroX + Math.round((W - mw) / 2), my = oy + teto + 3;
  px(ctx, mx - 1, my - 1, mw + 2, 9, '#2a2622'); px(ctx, mx, my, mw, 7, '#140f0c');
  if (E.subindo && Math.floor(cena.t * 2.5) % 2 === 0) escreverPx(ctx, '^', mx + 2, my + 1, '#ffb347');
  else if (!E.subindo) px(ctx, mx + 3, my + 3, 1, 1, '#6b4a22');
  escreverPx(ctx, andar, mx + mw - 3 - larguraTexto(andar), my + 1, '#ffb347');
  brilhoPonto(mx + mw / 2, my + 3, 8, '#ff9a30', 0.18, 2);
  // atores (dentro, no hall e na calcada)
  for (const a of atoresEmOrdem()) desenharAtor(a, dentroX + a.x, chaoY);
  // corte da cabine: teto, piso e paredes
  px(ctx, ox, oy, totalW, teto, '#3e4148'); px(ctx, ox, oy + teto - 1, totalW, 1, '#2a2c31');
  px(ctx, lampX - 22, oy + teto - 2, 44, 2, luz < 1 ? '#a99f7e' : '#fff3c4');
  luzRecorte(dentroX, oy + teto, W, Hc);
  brilhoCone(lampX, oy + teto, chaoY, 22, 58, '#fff6e0', luz < 1 ? 0.02 : 0.05, 3);
  luzSemRecorte();
  px(ctx, ox, chaoY, totalW, piso, '#3b3632'); px(ctx, ox, chaoY, totalW, 1, '#5a534d');
  for (let k = 0; k < totalW; k += 8) px(ctx, ox + k, chaoY + 2, 4, 1, '#2f2b28');
  if (parado && cena.porta.v < 1) px(ctx, ox + totalW, chaoY, vao, 3, '#5a534d');
  px(ctx, ox, oy, parede, teto + Hc + piso, '#3e4148'); px(ctx, ox + parede - 1, oy + teto, 1, Hc, '#2a2c31');
  const pdX = ox + parede + W;
  px(ctx, pdX, oy, parede, teto + Hc - PT, '#3e4148');
  px(ctx, pdX, oy + teto + Hc - PT - 1, parede, 1, '#2a2c31');
  const altPorta = Math.round(PT * cena.porta.v);
  if (altPorta > 0) {
    px(ctx, pdX, oy + teto + Hc - PT, parede, altPorta, '#9aa0a8');
    px(ctx, pdX, oy + teto + Hc - PT + altPorta - 1, parede, 1, '#5c6168');
    px(ctx, pdX + 1, oy + teto + Hc - PT, 1, altPorta, '#c3c8ce');
  }
  px(ctx, pdX, chaoY, parede, piso, '#3b3632');
  luzAplicar(0.55);
  // texto pra IA saber como esta a luz
  const noTerreo = andarAqui === 0 && parado;
  cena.luzDoLugar = 'cabine acesa' + (luz < 1 ? ' (piscando)' : '') + (noTerreo ? '; hall do terreo aceso, sol de fim de tarde entrando pela porta de vidro da rua' : E.subindo ? '; andares do meio escuros, so a placa verde de saida' : '; corredor do andar ' + (luzCorr >= 1 ? 'aceso' : luzCorr > 0 ? 'acendendo' : 'apagado (sensor ainda nao acendeu)'));
}

// ---------- paisagem do por do sol (janela do onibus) ----------
// desenha a paisagem num retangulo; t = tempo do sol (desce); desl = quanto o mundo andou (positivo: paisagem vai pra esquerda)
let comBrilhoSol = false, paisagemLonge = false;   // paisagemLonge: sem cerca nem poste (no palco eles sao pecas que passam de verdade)
function paisagem(X, Y, Wd, Hd, t, desl) {
  desl = -desl;   // o onibus anda pra esquerda (frente do lado esquerdo): la fora tudo corre pra direita
  const horiz = Y + Math.round(Hd * 0.62);
  const nb = CEU_TARDE.length, alt = horiz - Y;
  for (let i = 0; i < nb; i++) {
    const y0 = Y + Math.round(alt * i / nb), y1 = Y + Math.round(alt * (i + 1) / nb);
    px(ctx, X, y0, Wd, y1 - y0, CEU_TARDE[i]);
    if (i + 1 < nb) pontilhado(X, y1 - 1, Wd + 1, (y1 >> 0) & 1, CEU_TARDE[i + 1]);
  }
  // nuvens compridas (andam devagarinho)
  for (let k = 0; k < 4; k++) {
    const cw = Math.round(Wd * (0.18 + hash(k, 1, 60) * 0.2)), cy = Y + Math.round(alt * (0.18 + k * 0.16));
    const cx = X + ((Math.round(hash(k, 2, 60) * Wd * 1.4 - desl * 0.03 - t * 0.6) % (Wd + cw)) + Wd + cw) % (Wd + cw) - cw;
    px(ctx, cx, cy, cw, 2, k < 2 ? '#8a4a78' : '#ff9a6a'); px(ctx, cx + 4, cy - 1, cw - 10, 1, k < 2 ? '#a55a82' : '#ffc08a');
  }
  // sol: desce devagar entre as duas montanhas do meio, com halo em degraus
  const cx = X + Math.round(Wd * 0.46), r = Math.max(6, Math.round(Hd * 0.07));
  const sy = Math.round(horiz - Hd * 0.17 + Math.min(t, 10) * Hd * 0.015);
  discoPx(ctx, cx, sy, r + 5, r + 5, '#ff9a5a'); discoPx(ctx, cx, sy, r + 2, r + 2, '#ffc070');
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    px(ctx, cx - w, sy + dy, w * 2 + 1, 1, Math.abs(dy) < r * 0.55 ? '#fff3c8' : '#ffe08a');
  }
  if (comBrilhoSol) brilhoPonto(cx, sy, r * 4, '#ff8a40', 0.24, 4);   // o halo do sol so na janela (no resto o onibus tampa)
  // passarinhos longe
  for (let k = 0; k < 3; k++) {
    const bx = X + ((Math.round(Wd * (0.2 + k * 0.17) + t * (5 + k) - desl * 0.02) % Wd) + Wd) % Wd, by = Y + Math.round(alt * (0.3 + k * 0.08) + Math.sin(t * 1.3 + k) * 2);
    const asa = Math.floor(t * 4 + k) % 2;
    px(ctx, bx - 2, by - asa, 2, 1, '#2a1f3a'); px(ctx, bx + 1, by - asa, 2, 1, '#2a1f3a'); px(ctx, bx, by, 1, 1, '#2a1f3a');
  }
  // montanhas longe (paradas), com o vale onde o sol se esconde
  const picos = [[-0.1, 0.30], [0.12, 0.36], [0.30, 0.42], [0.46, 0.10], [0.62, 0.46], [0.82, 0.34], [1.05, 0.40]];
  const hMont = xx => { const f = xx / Wd; let h = 0; for (let k = 0; k + 1 < picos.length; k++) { const [a, ha] = picos[k], [b, hb] = picos[k + 1]; if (f >= a && f <= b) { const u = (f - a) / (b - a); const m = Math.min(ha, hb) * 0.45; h = u < 0.5 ? ha + (m - ha) * (u * 2) : m + (hb - m) * ((u - 0.5) * 2); } } return h * Hd * 0.62; };
  const M = arteV('montes' + Wd + '|' + Hd, () => {
    const alto = Math.ceil(Hd * 0.62) + 4, cv = novoCanvas(Math.max(1, Math.ceil(Wd)), alto), g = cv.getContext('2d');
    for (let xx = 0; xx < Wd; xx++) { const h = Math.round(hMont(xx) + hash(xx, 7, 2) * 2); px(g, xx, alto - h, 1, h, '#4a2f5e'); px(g, xx, alto - h, 1, 1, '#7a4a72'); }
    return { cv, alto };
  });
  ctx.drawImage(M.cv, X, horiz - M.alto);
  // morros perto (correm devagar): colunas vizinhas da mesma altura saem juntas
  for (let xx = 0, de = 0, antes = null; xx <= Wd; xx++) {
    const wx = xx + desl * 0.25, h = xx < Wd ? Math.round(Hd * (0.06 + 0.035 * Math.sin(wx / 23) + 0.02 * Math.sin(wx / 9 + 1))) : NaN;
    if (h === antes) continue;
    if (antes !== null) { px(ctx, X + de, horiz - antes, xx - de, antes, '#3a2a48'); px(ctx, X + de, horiz - antes, xx - de, 1, '#5a3a58'); }
    de = xx; antes = h;
  }
  // campo (corre rapido) com cerca e postes com fio
  px(ctx, X, horiz, Wd, Y + Hd - horiz, '#8a7a3a');
  for (let k = 0; k < 4; k++) { const yy = horiz + Math.round((Y + Hd - horiz) * (k + 1) / 5); px(ctx, X, yy, Wd, 1, k % 2 ? '#7a6a32' : '#9c8a44'); }
  px(ctx, X, horiz, Wd, 1, '#e0b060');
  if (paisagemLonge) return;
  const vao = 26, base = Math.round(desl * 1.4);
  for (let xx = -((base % vao) + vao) % vao; xx < Wd; xx += vao) px(ctx, X + xx, horiz + Math.round(Hd * 0.12), 2, Math.round(Hd * 0.12), '#3a2a20');
  px(ctx, X, horiz + Math.round(Hd * 0.15), Wd, 1, '#4a3a2a');
  const vaoP = Math.max(120, Math.round(Wd * 0.5)), baseP = Math.round(desl * 2.2), topoP = horiz - Math.round(Hd * 0.3), peP = horiz + Math.round(Hd * 0.22);
  const postes = [];
  for (let xx = -((baseP % vaoP) + vaoP) % vaoP - vaoP; xx < Wd + vaoP; xx += vaoP) postes.push(xx);
  for (let k = 0; k + 1 < postes.length; k++) {   // fio caido entre um poste e o outro
    const a = postes[k], b = postes[k + 1];
    const yF = xx => { const u = (xx - a) / (b - a); return Math.round(u * (1 - u) * 4 * Hd * 0.05); }, f = Math.min(Wd, b);
    for (let xx = Math.max(0, a), de = xx, y = yF(xx); xx < f; xx++) { const p = xx + 1 < f ? yF(xx + 1) : NaN; if (p !== y) { px(ctx, X + de, topoP + 3 + y, xx + 1 - de, 1, '#2a1f24'); de = xx + 1; y = p; } }
  }
  for (const xx of postes) if (xx > -4 && xx < Wd) { px(ctx, X + xx, topoP, 3, peP - topoP, '#2a1f1a'); px(ctx, X + xx - 4, topoP + 2, 11, 2, '#2a1f1a'); }
}

// ---------- ONIBUS ----------
// tempo do sol: comeca a descer quando o LM olha pela janela (antes fica parado, ainda alto)
function tSol() {
  if ((cena.vista === 'janela' || cena.vista === 'reflexo') && cena.tJanela == null) cena.tJanela = cena.t;
  return cena.tJanela == null ? 0 : cena.t - cena.tJanela;
}
function geomOnibus() {
  const cfg = cena.def.onibus || {};
  const L = cfg.largura || 330, Hc = cfg.altura || 84;
  const [pa, pb] = cfg.porta || [42, 74];
  const teto = 8, piso = 8, saia = 26;
  const camX = atualizarCamX(-12, L + 12);
  const oy = topoDoLugar(Hc + teto + piso + saia + 12);
  return { cfg, L, Hc, pa, pb, teto, piso, saia, camX, oy, ox: -camX, chaoY: oy + teto + Hc };
}
// alca de segurar: pendura no cano e balanca (angulo em radianos)
function alca(x, y, ang) {
  for (let j = 0; j < 6; j++) px(ctx, x + Math.round(Math.sin(ang) * j), y + j, 1, 1, '#8a8f96');
  const ex = x + Math.round(Math.sin(ang) * 6), ey = y + 6;
  px(ctx, ex - 2, ey, 5, 4, '#e0e0d6'); px(ctx, ex - 1, ey + 1, 3, 2, '#9a8e78');
}
const janelasDoSalao = L => { const j = []; for (let x0 = 84; x0 + 30 <= L - 4; x0 += 36) j.push([x0, 30]); return j; };
function arteDoSalao(cfg) { const L = cfg.largura || 330, [pa, pb] = cfg.porta || [42, 74]; return arteSalao(L, cfg.altura || 84, cfg.bancos || [], [[7, 28]].concat(janelasDoSalao(L)), pa, pb); }
// no comeco da cena, com a tela ainda preta: a arte de dentro e de fora, pra troca de vista nao engasgar
function prepararOnibus(def) {
  if (def.cenario !== 'onibus') return;
  for (const A of [arteDoSalao(def.onibus || {}), arteCatraca(), arteBancoFrente(), arteOnibus(ONIBUS_GRANDE, true), arteOnibus(ONIBUS_GRANDE)]) if (A && A.cv && A.cv.width) ctx.drawImage(A.cv, 0, 0, 1, 1, 0, 0, 1, 1);
}
function desenharOnibusDentro() {
  const G = geomOnibus(), { cfg, L, Hc, pa, pb, teto, piso, saia, ox, oy, chaoY } = G;
  const LC = cena.def.luz || {}, amb = LC.ambiente || '#8a6c78', B = cena.bus;
  const desl = B.desl, t = tSol(), andando = B.vel > 1;
  luzComecar(LC.fora || '#fff1dc');
  luzPintar(ox - 10, oy, L + 20, Hc + teto + piso + saia, misturar(amb, LC.teto || '#fff0d8', 0.4));
  // fora: a estrada no fim de tarde
  const pista = chaoY + 20;
  paisagem(0, 0, vistaL, chaoY + piso + saia + 4, t, desl);
  px(ctx, 0, pista, vistaL, vistaA, '#2a2420');
  px(ctx, 0, pista, vistaL, 2, '#4a4038'); px(ctx, 0, pista + 2, vistaL, 1, '#1e1917');
  for (let k = fino(((desl * 2) % 40 + 40) % 40) - 40; k < vistaL; k += 40) px(ctx, k, chaoY + piso + saia + 8, 16, 2, '#cdb860');
  // janelas do salao (a primeira e a do motorista). A paisagem passa por tras e a parede, com os vidros vazados, vem por cima
  const bancos = cfg.bancos || [], wy = oy + teto + 8, janelas = janelasDoSalao(L);
  ctx.save(); ctx.beginPath(); ctx.rect(ox, wy - 2, L, 34); ctx.clip();
  paisagem(ox + 80, wy - 8, L - 84, 46, t, desl); paisagem(ox - 8, wy - 8, 88, 46, t, desl);
  ctx.restore();
  porArte(arteDoSalao(cfg), ox, oy + teto);
  luzPintar(ox + 7, wy, 28, 30, '#ffffff');
  janelas.forEach(([x0], k) => {
    const wx = ox + x0, ww = 30, wh = 30;
    luzPintar(wx, wy, ww, wh, '#ffffff');
    // poste e arvore la fora passam na frente do sol: o feixe pisca quando anda
    const pisca = andando ? (hash(Math.floor((desl * 1.6 + x0 * 2) / 30), k, 7) < 0.25 ? 0.35 : 1) : 1;
    luzFeixe(wx + 2, wy + wh, ww - 4, chaoY - wy - wh, -14, misturar(amb, LC.janela || '#ffd9a0', 0.9 * pisca), 3);
    brilhoFeixe(wx + 2, wy, ww - 4, chaoY - wy, -20, '#ffcf8a', 0.11 * pisca, 3);
  });
  poeiraLuz(ox + 180, oy + teto + 20, 90, Hc - 24, 12, '#ffe6b8', cena.t, 8);
  luzPintar(ox - 9, oy + teto + 2, 9, 48, '#ffffff');   // para-brisa
  // alcas (balancam com a freada, a arrancada e os buracos)
  let ia = 0;
  for (let x = 90; x < L - 6; x += 22, ia++) alca(ox + x, oy + teto + 5, B.alca * 0.5 + Math.sin(cena.t * 3 + ia) * 0.05 * (andando ? 1 : 0));
  // porta: vao com a rua la fora (so quando abre), folhas, degraus
  const pdTop = chaoY - Hc + 10, degrau = 9;
  px(ctx, ox + pa - 2, pdTop - 2, pb - pa + 4, chaoY - pdTop + 2, '#1b1618');
  if (cena.porta.v < 1) {
    ctx.save(); ctx.beginPath(); ctx.rect(ox + pa, pdTop, pb - pa, Hc - 10 + piso + saia); ctx.clip();
    paisagem(ox + pa - 30, chaoY - Hc + 6, 100, Hc + 24, t, desl); ctx.restore();
  }
  luzPintar(ox + pa, pdTop, pb - pa, Hc - 10 + piso + saia, LC.fora || '#fff1dc');
  portaOnibusV(ox + pa, pdTop, pb - pa, chaoY, cena.porta.v);
  for (let k = 0; k < 3; k++) {
    const y = chaoY + degrau * k;
    px(ctx, ox + pa, y, pb - pa, degrau, ['#4b4643', '#3b3634', '#2c2827'][k]); px(ctx, ox + pa, y, pb - pa, 1, '#f0c93e'); px(ctx, ox + pa, y + 1, pb - pa, 2, '#6d655d');
  }
  // catraca (parte de tras)
  const cxC = ox + (cfg.catraca || 88);
  porArte(arteCatraca(), cxC, chaoY);
  brilhoPonto(cxC, chaoY - 37, 4, '#60ff70', 0.25, 2);
  for (const a of atoresEmOrdem()) if (!poseSentada(a)) desenharAtor(a, ox + a.x, chaoY);
  // frente dos bancos (por cima de quem passa; quem senta e desenhado depois, com as pernas penduradas na frente do banco)
  for (const b of bancos) porArte(arteBancoFrente(), ox + b, chaoY);
  for (const a of atoresEmOrdem()) if (poseSentada(a)) desenharAtor(a, ox + a.x, chaoY);   // sistemas/sentado.js
  // braco da catraca (gira quando alguem passa)
  const ang = cena.catraca * Math.PI * 0.66;
  const comp = Math.round(Math.cos(ang) * 13), alt2 = Math.round(Math.sin(ang) * 3);
  px(ctx, cxC - comp - 1, chaoY - 26 - alt2, comp * 2 + 3, 3, '#5f6670'); px(ctx, cxC - comp - 1, chaoY - 26 - alt2, comp * 2 + 3, 1, '#e4e8ec');
  // casca do onibus cortada: teto, piso, saia, frente e traseira
  porArte(arteOnibus(ONIBUS_GRANDE, true), ox, chaoY);
  for (const rx of ONIBUS_GRANDE.rodas) desenharRodaV(ox + rx, chaoY + ONIBUS_GRANDE.chao - ONIBUS_GRANDE.r, ONIBUS_GRANDE.r, -desl / ONIBUS_GRANDE.r, 'onibus');
  luzAplicar(0.5);
  cena.luzDoLugar = 'dentro do onibus: luz quente do por do sol entrando pelas janelas' + (andando ? ' (pisca quando passa poste)' : '');
}
// de fora: o onibus chega no ponto, para, abre a porta. Calcada na frente, com a fila esperando.
function desenharOnibusFora() {
  const G = geomOnibus(), { cfg, L, Hc, pa, pb, teto, piso, saia, ox, oy, chaoY } = G;
  const LC = cena.def.luz || {}, B = cena.bus, t = tSol(), O = ONIBUS_GRANDE, A = arteOnibus(O);
  const bx = ox + fino(B.off);                  // onibus chegando da direita
  const fundo = chaoY + piso + saia, meioFio = chaoY + 36, pista = chaoY + 14;
  const quica = B.vel > 8 ? fino(Math.sin(cena.t * 23) * 0.3 + Math.sin(cena.t * 9) * 0.3) : 0, by = chaoY + quica;   // a lata treme em cima das rodas
  luzComecar(LC.fora || '#fff1dc');
  LUZ.borda = { lado: 1, cor: '#ffc27a', forca: 0.55 };   // sol baixo do lado direito
  paisagem(0, 0, vistaL, fundo - 4, t, 0);
  px(ctx, 0, pista, vistaL, meioFio - pista, '#3a3436');   // rua
  px(ctx, 0, pista - 2, vistaL, 2, '#8a7d70'); px(ctx, 0, pista, vistaL, 1, '#231e20');
  for (let k = -((G.camX % 40) + 40) % 40; k < vistaL; k += 40) px(ctx, k, pista + 9, 18, 1, '#cdb860');
  porArte(A, bx, by);
  letreiroOnibus(O, bx, by);
  // o motorista aparece atras do vidro
  const mot = cena.atores.motorista;
  if (mot) {
    const vy = by + O.jan[0], vh = O.jan[1] - O.jan[0];
    ctx.save(); ctx.beginPath(); ctx.rect(bx + 6, vy, 31, vh); ctx.clip(); ctx.globalAlpha = 0.85; desenharSilhueta(mot, bx + mot.x, chaoY); ctx.globalAlpha = 1;
    ctx.globalAlpha = 0.22; for (let k = 0; k < vh; k++) px(ctx, bx + 30 - Math.round(k * 0.45), vy + k, 6, 1, '#ffd9d0'); ctx.globalAlpha = 1; ctx.restore();
  }
  portaOnibusV(bx + pa, by + O.ptTopo, pb - pa, by + O.saia - 1, cena.porta.v);
  haloV(bx - 10, by + 7, 14, '#fff0b0', 0.35);   // farol
  const freando = B.estado === 'chegando' || (B.estado === 'parado' && cena.tPasso < 0.6 && cena.porta.v >= 1);
  if (freando) { px(ctx, bx + L + 8, by + A.ly, 5, 8, '#ff4a3a'); px(ctx, bx + L + 8, by + A.ly, 5, 2, '#ffb0a0'); haloV(bx + L + 10, by + A.ly + 4, 14, '#ff3020', 0.45); }
  for (const rx of O.rodas) desenharRodaV(bx + rx, chaoY + O.chao - O.r, O.r, B.off / O.r, 'onibus');
  // calcada (mais perto da gente que o onibus)
  px(ctx, 0, meioFio, vistaL, 3, '#b0a698'); px(ctx, 0, meioFio + 3, vistaL, vistaA, '#8e8478');
  for (let k = -((G.camX % 14) + 14) % 14; k < vistaL; k += 14) px(ctx, k, meioFio + 3, 1, vistaA, '#7e7468');
  px(ctx, 0, meioFio + 12, vistaL, 1, '#7e7468');
  // placa do ponto (fica onde o ponto esta, nao anda com o onibus)
  const pp = ox + (cfg.ponto || 16) - 14;
  px(ctx, pp, chaoY - 34, 2, meioFio + 8 - (chaoY - 34), '#4a4e54');
  px(ctx, pp - 7, chaoY - 46, 16, 12, '#1e3a8a'); px(ctx, pp - 6, chaoY - 45, 14, 10, '#2e5ac0');
  px(ctx, pp - 3, chaoY - 43, 8, 4, '#f3ead8'); px(ctx, pp - 3, chaoY - 39, 2, 2, '#f3ead8'); px(ctx, pp + 3, chaoY - 39, 2, 2, '#f3ead8');
  // quem esta na calcada (e quem esta subindo na porta)
  for (const a of atoresEmOrdem()) if (a.id !== 'motorista') desenharAtor(a, ox + a.x, chaoY);
  luzAplicar(0.45);
  cena.luzDoLugar = 'na calcada, fim de tarde: sol baixo do lado direito';
}

// ---------- janela (tela inteira) e o reflexo do LM no vidro ----------
// o vidro so devolve a luz de dentro: o LM (iluminado pelo teto do onibus) aparece somado
// a paisagem ('screen'). Onde la fora e escuro (campo, morro) ele fica nitido; contra o ceu
// claro quase some, igual vidro de verdade. Mesmo tamanho de pixel do resto do jogo (1:1).
// O reflexo usa as cores do proprio LM, lavadas e com pouco contraste: o vidro devolve pouca luz.
// Quanto aparece em cada pixel depende do que esta la fora atras dele: some no ceu claro,
// fica bem visivel sobre morro, poste e sombra (igual reflexo de verdade num vidro de onibus).
const REFLEXO = { zoom: 2, forca: 0.95, base: 0.62, degraus: 8, lumMin: 0.30, lumFaixa: 0.48, cor: 0.92 };   // base = quanto aparece mesmo contra o ceu claro
// quem se ve no vidro: quem a cena disser, senao o protagonista escolhido, senao o LM
const quemNoVidro = () => (cena.def && cena.def.reflexoDe) || cena.protagonista || 'lm';
const cacheReflexo = {};
let cvReflexo = null;
function folhaReflexo(img, nome, q) {
  const k = nome + '|' + q;
  if (cacheReflexo[k]) return cacheReflexo[k];
  const c = novoCanvas(QL, QA), g = c.getContext('2d');
  g.drawImage(img, q * QL, 0, QL, QA, 0, 0, QL, QA);
  const d = g.getImageData(0, 0, QL, QA);
  if (!d) return (cacheReflexo[k] = { c, px: null });   // sem leitura de pixel (testes): fica o quadro cru
  const p = d.data, o = new Uint8ClampedArray(p.length), L = i => (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
  let lo = 1, hi = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] >= 128) { lo = Math.min(lo, L(i)); hi = Math.max(hi, L(i)); }
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 128) continue;
    const l0 = L(i), alvo = REFLEXO.lumMin + REFLEXO.lumFaixa * (l0 - lo) / Math.max(0.05, hi - lo);
    // tira cor (fica so um pouco do tom do LM), puxa pro claro/escuro de alvo e esfria de leve
    const cinza = l0 * 255, rr = cinza + (p[i] - cinza) * REFLEXO.cor, gg = cinza + (p[i + 1] - cinza) * REFLEXO.cor, bb = cinza + (p[i + 2] - cinza) * REFLEXO.cor;
    const f = alvo / Math.max(0.03, l0);
    o[i] = rr * f * 0.96; o[i + 1] = gg * f; o[i + 2] = bb * f * 1.06; o[i + 3] = 255;
    if (p[i + 2] - p[i + 1] > 30 && l0 > 0.42) { o[i] = 96; o[i + 1] = 64; o[i + 2] = 172; }   // iris: sem isso o olho vira um branco vazio
  }
  return (cacheReflexo[k] = { c, px: o });
}
function geomJanela() {
  const yMax = Math.max(vistaA - (cena.reserva || 0) - 6, 120), ghMax = yMax - 44 - 2;
  // a janela tem o tamanho de uma janela de onibus perto de um passageiro sentado; em tela em pe sobra
  // altura: o conjunto desce pro meio e aparece o teto do onibus em cima
  const gh = Math.min(ghMax, Math.round(QA * 1.55)), m = 10 + Math.round((ghMax - gh) * 0.4);
  const gx = 10, gy = m + 34, gw = vistaL - 20, yb = gy + gh + 2;
  // quem olha pela janela esta colado no vidro: o reflexo e grande (cabeca, ombros e peito), o resto fica abaixo do peitoril
  const Z = REFLEXO.zoom, rx = Math.round(Math.min(gx + gw * 0.66, gx + gw - QL * Z * 0.5 - 4) - QL * Z / 2);
  const ry = Math.round(gy + gh - 50 * Z);
  return { m, yb, gx, gy, gw, gh, rx, ry, rcx: rx + QL * Z / 2, rcy: ry + 27 * Z };
}
function reflexoNoVidro(J, alfa) {
  const { gx, gy, gw, gh, rx, ry } = J, Z = REFLEXO.zoom;
  // fim do dia: a paisagem perde forca e o vidro passa a devolver o que tem dentro
  ctx.globalAlpha = 0.34 * alfa; px(ctx, gx, gy, gw, gh, '#141a2e');
  // o vidro escurece em volta do rosto (senao ele some contra o ceu): aneis cada vez mais fortes
  ctx.globalAlpha = 0.1 * alfa;
  for (let i = 0; i < 4; i++) discoPx(ctx, J.rcx, J.rcy + 4, (34 - i * 6) * Z * 0.6, (32 - i * 6) * Z * 0.6, '#0b0a1c');
  ctx.globalAlpha = 1;
  // a faixa de luz do teto refletida
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.14 * alfa;
  px(ctx, gx, gy + 6, gw, 2, '#fff0d8'); ctx.restore(); ctx.globalAlpha = 1;
  const quem = quemNoVidro(), ator = cena.atores[quem], d = DEF_ATOR[quem];
  if (!ator || !d) return;
  const q = (Math.floor(ator.tParado / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado;
  const R = folhaReflexo(espelho[d.parado], d.parado, q);
  const resp = Math.round(Math.sin(cena.t * 1.6) * 0.6);   // respirando
  let fundo = null;
  if (!R.px) { ctx.globalAlpha = 0.7 * alfa; ctx.drawImage(R.c, rx, ry, QL * Z, QA * Z); ctx.globalAlpha = 1; return; }
  if (!cvReflexo) cvReflexo = novoCanvas(QL, QA);
  const g = cvReflexo.getContext('2d'), out = g.createImageData(QL, QA), o = out.data;
  const opaco = (x, y) => x >= 0 && x < QL && y >= 0 && y < QA && R.px[(y * QL + x) * 4 + 3] > 0;
  for (let y = 0; y < QA; y++) {
    const off = Math.round(Math.sin(cena.t * 1.3 + y * 0.35) * 0.5);   // o vidro ondula um pouquinho
    for (let x = 0; x < QL; x++) {
      const sx = x - off; if (!opaco(sx, y)) continue;
      const i = (y * QL + sx) * 4, k = (y * QL + x) * 4;
      let a = alfa * (y < 24 ? REFLEXO.base + 0.1 : REFLEXO.forca);   // em cima e ceu claro: aparece menos
      let r = R.px[i], gg = R.px[i + 1], b = R.px[i + 2];
      // o sol (a esquerda) risca um contorno quente na borda do rosto
      if (!opaco(sx - 1, y) || !opaco(sx - 2, y)) { const forte = !opaco(sx - 1, y) ? 0.85 : 0.4; r += (255 - r) * forte; gg += (176 - gg) * forte; b += (108 - b) * forte; a = Math.min(1, a + 0.2 * alfa); }
      if (y > 44) a *= Math.max(0, 1 - (y - 44) / 8);   // some suave no peito
      a = Math.round(a * REFLEXO.degraus) / REFLEXO.degraus;
      if (a <= 0) continue;
      o[k] = r; o[k + 1] = gg; o[k + 2] = b; o[k + 3] = a * 255;
    }
  }
  g.putImageData(out, 0, 0);
  ctx.drawImage(cvReflexo, rx, ry + resp, QL * Z, QA * Z);
  // respiracao embacando o vidro, de tempos em tempos, na altura do focinho
  const ciclo = (cena.t % 3.2) / 3.2;
  if (ciclo < 0.6) {
    const forca = Math.sin(ciclo / 0.6 * Math.PI) * alfa;
    ctx.globalAlpha = 0.13 * forca; discoPx(ctx, rx + 15 * Z, ry + 34 * Z, 7 + ciclo * 9, 5 + ciclo * 5, '#e8eaf6');
    ctx.globalAlpha = 0.1 * forca; discoPx(ctx, rx + 14 * Z, ry + 34 * Z, 4 + ciclo * 5, 3 + ciclo * 3, '#ffffff'); ctx.globalAlpha = 1;
  }
  // um poste passa la fora: a sombra varre o vidro
  const passa = (cena.t % 2.3) / 0.35;
  if (passa < 1) { ctx.globalAlpha = 0.22 * alfa * Math.sin(passa * Math.PI); px(ctx, gx + gw - passa * (gw + 24), gy, 14, gh, '#07060f'); ctx.globalAlpha = 1; }
}
function suave(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function desenharJanela(alfaRef) {
  const LC = cena.def.luz || {}, amb = LC.ambiente || '#8a6c78';
  const t = tSol(), desl = cena.bus.desl, J = geomJanela(), { m, yb, gx, gy, gw, gh } = J;
  luzComecar(amb);
  // parede do onibus em volta da janela
  px(ctx, 0, 0, vistaL, vistaA, '#cbbfa6');
  if (m > 16) {   // tela em pe: aparece o teto do onibus em cima da janela, com a luminaria comprida
    px(ctx, 0, 0, vistaL, m - 4, '#a99c82'); px(ctx, 0, m - 5, vistaL, 1, '#8e826a');
    px(ctx, 0, m - 18, vistaL, 5, '#efe6d2'); px(ctx, 0, m - 18, vistaL, 1, '#fffaf0'); px(ctx, 0, m - 13, vistaL, 1, '#8e826a');
  }
  px(ctx, 0, m + 12, vistaL, 2, '#b8aa8e'); px(ctx, 0, m + 14, vistaL, 1, '#ddd2bc');
  px(ctx, 0, yb + 8, vistaL, vistaA, '#a8987a'); px(ctx, 0, yb + 8, vistaL, 1, '#8a7a5e');
  for (let x = 0; x < vistaL; x += 4) if (hash(x, 9, 70) < 0.25) px(ctx, x, yb + 12 + Math.floor(hash(x, 8, 70) * 20), 1, 1, '#9a8a6e');
  px(ctx, gx - 4, gy - 4, gw + 8, gh + 8, '#2a2622');
  ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
  luzRecorte(gx, gy, gw, gh); comBrilhoSol = true;
  paisagem(gx, gy, gw, gh, t, desl);
  comBrilhoSol = false; luzSemRecorte();
  if (alfaRef > 0) reflexoNoVidro(J, alfaRef);
  // brilho riscado no vidro
  ctx.globalAlpha = 0.1;
  for (let k = 0; k < 6; k++) px(ctx, Math.round(vistaL * 0.15) + k * 2 + Math.round((gy + 6 + k * 10) * 0.3), gy + 6 + k * 10, 30, 2, '#ffffff');
  ctx.globalAlpha = 1;
  ctx.restore();
  // cantos arredondados da borracha, divisao e trinco
  for (const [cx, cy, sx, sy] of [[gx, gy, 1, 1], [gx + gw - 1, gy, -1, 1], [gx, gy + gh - 1, 1, -1], [gx + gw - 1, gy + gh - 1, -1, -1]]) { px(ctx, cx, cy, 1, 1, '#2a2622'); px(ctx, cx + sx, cy, 1, 1, '#2a2622'); px(ctx, cx, cy + sy, 1, 1, '#2a2622'); }
  const div = Math.round(vistaL * 0.74);
  px(ctx, div - 1, gy, 3, gh, '#2a2622'); px(ctx, div, gy, 1, gh, '#4a4440');
  px(ctx, div - 4, gy + Math.round(gh / 2), 9, 4, '#8a8f96'); px(ctx, div - 4, gy + Math.round(gh / 2), 9, 1, '#c3c8ce');
  // parede: rebites na moldura, peitoril, adesivo de aviso e a barra de segurar em cima
  for (let x = gx + 6; x < gx + gw; x += 18) { px(ctx, x, gy - 3, 1, 1, '#8a8070'); px(ctx, x, gy + gh + 2, 1, 1, '#8a8070'); }
  px(ctx, gx - 6, gy + gh + 4, gw + 12, 3, '#b3a68a'); px(ctx, gx - 6, gy + gh + 4, gw + 12, 1, '#e4dac4'); px(ctx, gx - 6, gy + gh + 7, gw + 12, 1, '#8e8068');
  px(ctx, gx, m + 3, gw, 2, '#9aa0a8'); px(ctx, gx, m + 3, gw, 1, '#d2d6dc');
  for (let x = gx + 20; x < gx + gw; x += 70) px(ctx, x, m, 2, 5, '#6d737c');
  const ax = Math.round(vistaL * 0.82), ay = gy + gh + 14;
  if (ay + 12 < vistaA) {
    px(ctx, ax, ay, 26, 12, '#e8e0cc'); px(ctx, ax, ay, 26, 1, '#fff8e8'); px(ctx, ax + 1, ay + 1, 24, 3, '#c83a2a');
    discoPx(ctx, ax + 6, ay + 8, 2, 2, '#c83a2a'); px(ctx, ax + 4, ay + 8, 5, 1, '#e8e0cc'); px(ctx, ax + 11, ay + 6, 12, 1, '#6a6458'); px(ctx, ax + 11, ay + 9, 9, 1, '#6a6458');
  }
  // encosto do banco da frente, no canto (primeiro plano), mais escuro (fora da luz)
  const ex = -10, ey = yb - 16;
  px(ctx, ex, ey + 3, 58, vistaA - ey, '#24303f');
  px(ctx, ex + 3, ey, 52, 3, '#24303f'); px(ctx, ex + 4, ey + 1, 50, vistaA - ey, '#34485f');
  px(ctx, ex + 4, ey + 1, 50, 1, '#58749a'); px(ctx, ex + 54, ey + 3, 1, vistaA - ey, '#4a6488');
  px(ctx, ex + 14, ey + 8, 30, 3, '#9aa0a8'); px(ctx, ex + 14, ey + 8, 30, 1, '#d2d6dc');   // pegador cromado
  for (let x = ex + 8; x < ex + 50; x += 4) px(ctx, x, ey + 16 + (x % 8 ? 0 : 1), 2, 1, '#2c3a4c');
  // luz: o vidro e claro, a parede de dentro fica na sombra, o sol bate embaixo da janela
  luzPintar(gx, gy, gw, gh, '#ffffff');
  if (m > 16) luzRet(0, m - 22, vistaL, 14, '#fff0d8', 2);
  luzRet(0, yb + 4, vistaL, vistaA - yb - 4, LC.janela || '#ffd9a0', 2);
  luzPonto(Math.round(gx + gw * 0.46), gy + gh, 60, LC.sol || '#ffc27a', 3, 0.5);
  luzAplicar(false);
  // camera chega devagar perto do vidro (e, no reflexo, perto do rosto)
  let z = 1, cx = vistaL / 2, cy = vistaA / 2;
  if (cena.vista === 'janela') z = 1 + 0.05 * suave(cena.tVista / 6);
  else if (cena.vista === 'reflexo') {
    // chega perto ate um zoom que deixa cada pixel do jogo inteiro na tela (sem pixel torto); na tela em pe chega mais perto
    const u = suave(cena.tVista / 4.5), zAlvo = (escala + (vistaA > vistaL ? 2 : 1)) / escala;
    z = 1.05 + (zAlvo - 1.05) * u; cx += (J.rcx - cx) * u * 0.7; cy += (J.rcy - cy) * u * 0.7;
  }
  aproximar(z, cx, cy);
  desenharVinheta(0.6);
  cena.luzDoLugar = alfaRef > 0 ? 'vidro escurecendo com o fim do dia: o reflexo do LM aparece por cima da paisagem' : 'por do sol entrando pela janela';
}
function desenharOnibus() {
  const de = cena.vistaAntes, para = cena.vista, k = cena.misturaVista;
  const alfaRef = para === 'reflexo' ? suave(cena.tVista / 1.6) : 0;
  const um = modo => { if (modo === 'fora') desenharOnibusFora(); else if (modo === 'dentro') desenharOnibusDentro(); else desenharJanela(modo === 'reflexo' ? alfaRef : 0); };
  if (para === 'reflexo' && de === 'janela') { desenharJanela(alfaRef); return; }   // mesmo vidro: o reflexo vai aparecendo
  if (k < 1 && de !== para) { um(de); const foto = fotografar(0); um(para); misturarFoto(foto, 1 - k); }
  else um(para);
}

// ---------- APARTAMENTO ----------
// a parede da sala do AP: papel, janela, quadro, prateleira. Separada pra a sala em 3D (sistemas/apartamento3d_lugar.js) usar o mesmo desenho
function pintarSala(ox, chaoY, L, Hc, noite, acesa, interruptor, semPlanta) {
  const jx = ox + 150, jy = chaoY - 90, jw = 48, jh = 40;
  // parede do fundo (papel listrado), rodape
  px(ctx, ox, chaoY - Hc, L, Hc, '#d8c7a6');
  for (let x = 0; x < L; x += 8) px(ctx, ox + x, chaoY - Hc, 3, Hc - 24, '#cfbd9a');
  for (let x = 0; x < L; x += 4) if (hash(x, 11, 3) < 0.3) px(ctx, ox + x, chaoY - Hc + 4 + Math.floor(hash(x, 12, 3) * 40), 1, 2, '#c4b090');
  px(ctx, ox, chaoY - 24, L, 24, '#a88a64'); px(ctx, ox, chaoY - 25, L, 2, '#7a6040'); px(ctx, ox, chaoY - 4, L, 4, '#6a5034');
  apParedeFundo(ox, chaoY, Hc);   // cozinha, corredor e quarto (sistemas/apartamento.js)
  // janela com o ceu do fim de tarde (o sol acabou de baixar)
  px(ctx, jx - 3, jy - 3, jw + 6, jh + 6, '#6a4a2e');
  ctx.save(); ctx.beginPath(); ctx.rect(jx, jy, jw, jh); ctx.clip();
  const ceu = noite ? ['#0c1026', '#10142e', '#151a38', '#1b2144', '#232a50', '#2e3460'] : ['#2a2c52', '#3a2d5e', '#6a3a6e', '#a84c6c', '#e0684f', '#ff9a5a'];
  for (let i = 0; i < ceu.length; i++) px(ctx, jx, jy + Math.round(jh * i / ceu.length), jw, Math.ceil(jh / ceu.length), ceu[i]);
  if (hash(1, 1, 1) >= 0) { px(ctx, jx + 30, jy + 5, 1, 1, '#fff3c8'); px(ctx, jx + 9, jy + 3, 1, 1, '#c8c8f0'); }
  for (let k = 0; k < 7; k++) { const bw = 6 + Math.floor(hash(k, 3, 9) * 6), bh = 8 + Math.floor(hash(k, 4, 9) * 14); px(ctx, jx + k * 7 - 2, jy + jh - bh, bw, bh, '#221a2a'); for (let w = 0; w < 3; w++) if (hash(k, 5 + w, 9) < 0.5) px(ctx, jx + k * 7 + w * 2, jy + jh - bh + 3 + w * 3, 1, 1, '#ffd88a'); }
  ctx.restore();
  px(ctx, jx + jw / 2 - 1, jy, 2, jh, '#6a4a2e'); px(ctx, jx - 6, jy - 5, jw + 12, 3, '#4a3a2a');
  px(ctx, jx - 6, jy - 2, 6, jh + 8, '#8a3a3a'); px(ctx, jx + jw, jy - 2, 6, jh + 8, '#8a3a3a');
  for (let y = 0; y < jh + 8; y += 4) { px(ctx, jx - 4, jy - 2 + y, 1, 3, '#6a2a2a'); px(ctx, jx + jw + 3, jy - 2 + y, 1, 3, '#6a2a2a'); }
  px(ctx, jx - 2, jy + jh + 3, jw + 4, 2, '#cfc6b4');
  if (!semPlanta) pintarPlanta(ox + 7, chaoY);
  // quadro e prateleira
  px(ctx, ox + 70, chaoY - 88 + 16, 24, 18, '#4a3a2a'); px(ctx, ox + 72, chaoY - 88 + 18, 20, 14, '#6a8a9a'); px(ctx, ox + 72, chaoY - 88 + 26, 20, 6, '#5a7a4a'); px(ctx, ox + 80, chaoY - 88 + 21, 4, 3, '#ffe08a');
  px(ctx, ox + 104, chaoY - 88 + 30, 34, 3, '#6a4a2e');
  for (let k = 0; k < 6; k++) px(ctx, ox + 106 + k * 4, chaoY - 88 + 30 - (6 + (k % 3) * 2), 3, 6 + (k % 3) * 2, ['#8a3a3a', '#3a5a8a', '#c8a050', '#4a7a4a', '#7a4a8a', '#c86a3a'][k]);
  // interruptor do lado da porta
  const ix = ox + interruptor;
  px(ctx, ix - 2, chaoY - 46, 5, 7, '#e8e2d0'); px(ctx, ix - 1, chaoY - 45, 3, 5, '#c8c0aa'); px(ctx, ix, chaoY - (acesa ? 45 : 42), 1, 2, '#6a6458');
}
function pintarPlanta(pv, chaoY) {
  px(ctx, pv - 4, chaoY - 10, 9, 10, '#8a4a2a'); px(ctx, pv - 5, chaoY - 11, 11, 2, '#a85a32');
  for (let f = 0; f < 5; f++) px(ctx, pv - 5 + f * 2 + (f % 2), chaoY - 11 - (6 + f * 2 % 7), 2, 6 + f * 2 % 7, f % 2 ? '#3a6a3a' : '#4a8a44');
}
function pintarFolhaDaPorta(x, y, w, h) {   // w: quanto dela aparece (aberta, fica de lado)
  px(ctx, x, y, w, h, '#7a5232'); px(ctx, x + w - 1, y, 1, h, '#5a3c24');
  if (w > 10) { px(ctx, x + 4, y + 7, w - 8, 26, '#6e4a2c'); px(ctx, x + 4, y + 41, w - 8, 27, '#6e4a2c'); px(ctx, x + 4, y + 33, w - 8, 1, '#8c6240'); px(ctx, x + w - 5, y + 38, 2, 3, '#e0c27a'); px(ctx, x + AP.larguraPorta / 2 - 1, y + 16, 2, 2, '#1a1310'); }   // almofadas, macaneta e olho magico
}
function desenharApartamento() {
  const cfg = cena.def.apartamento || {}, LC = cena.def.luz || {};
  const L = cfg.largura || 500, Hc = cfg.altura || 106, pxPorta = cfg.porta || 30;
  const parede = 6, teto = 6, piso = 8;
  const camX = atualizarCamX(-parede - 4, L + parede + 4);
  const oy = topoDoLugar(Hc + teto + piso);
  const ox = -camX, chaoY = cena.chaoTela = oy + teto + Hc;   // chaoTela: o AP em 3D comeca com o chao na mesma linha (sistemas/apartamento3d.js)
  const amb = LC.ambiente || '#3a3660';
  const lt = cena.luzes.teto ? cena.luzes.teto.v : 1;
  const aberta = 1 - cena.porta.v;
  luzComecar(amb);
  // fora: o predio cortado, no lusco-fusco (tijolo, lajes dos andares, janelas dos vizinhos)
  const andarH = teto + Hc + piso;
  const vizinhos = (ox, a, faz) => {   // as janelas do predio no andar a
    const wy = oy + a * andarH + teto + 26;
    for (let c = -4; c <= 10; c++) {
      const wx = ox + c * 70 + 16;
      if (a === 0 && wx + 46 > ox - parede && wx - 3 < ox + L + parede) continue;   // ali e o apartamento deles
      if (wx > vistaL || wx + 34 < 0) continue;
      faz(wx, wy, c, hash(c, a, 82) < 0.4);
    }
  };
  camada('fachada', -parede - 4, L + parede + 4, ox, (ox, X, camX) => {   // sistemas/camadas.js
  px(ctx, 0, 0, vistaL, vistaA, '#4a3640');
  for (let y = -12; y < vistaA; y += 6) {
    const lin = Math.floor((y - oy + 600) / 6);
    for (let x = (lin % 2) * 6 - ((camX % 12) + 12) % 12 - 12; x < vistaL; x += 12) px(ctx, x, y, 11, 5, hash(Math.round(x + camX), lin, 81) < 0.15 ? '#523a44' : '#553e48');
  }
  luzPintar(0, 0, vistaL, vistaA, LC.fachada || '#8c86b0');
  for (let a = -2; a <= 2; a++) {
    const ya = oy + a * andarH;
    if (ya + andarH < -4 || ya > vistaA) continue;
    px(ctx, 0, ya + andarH - piso, vistaL, piso, '#5e4a52'); px(ctx, 0, ya + andarH - piso, vistaL, 1, '#7a6470');   // laje
    vizinhos(ox, a, (wx, wy, c, acesa) => {
      px(ctx, wx - 2, wy - 2, 34, 28, '#2e2228'); px(ctx, wx, wy, 30, 24, acesa ? '#ffcf7a' : '#33304a');
      if (!acesa) px(ctx, wx, wy, 30, 6, '#4a4466');   // vidro pegando o ceu
      px(ctx, wx + 14, wy, 2, 24, '#2e2228'); px(ctx, wx - 3, wy + 24, 36, 2, '#7a6470');
      if (acesa) { px(ctx, wx, wy, 6, 24, '#c8506a'); luzPintar(wx, wy, 30, 24, '#ffffff'); luzPonto(wx + 15, wy + 30, 26, '#ffd890', 4, 0.5); }
      if (hash(c, a, 83) < 0.3) { px(ctx, wx + 34, wy + 10, 10, 8, '#8a8a8a'); px(ctx, wx + 35, wy + 11, 8, 1, '#b0b0b0'); }   // ar-condicionado
    });
  }
  });
  if (typeof vidaFachada === 'function') for (let a = -2; a <= 2; a++) if (oy + (a + 1) * andarH >= -4 && oy + a * andarH <= vistaA) vizinhos(ox, a, (wx, wy, c, acesa) => vidaFachada(wx, wy, c, a, acesa));   // quem passa na janela (sistemas/vida.js)
  luzPintar(ox, oy + teto, L, Hc, amb);
  luzRecorte(ox, oy + teto, L, Hc);   // daqui pra baixo a luz e so do comodo
  const jx = ox + 150, jy = chaoY - 90, jw = 48, jh = 40, noite = cfg.ceu === 'noite';
  camada('comodos', -parede - 4, L + parede + 4, ox, ox => {
  pintarSala(ox, chaoY, L, Hc, noite, lt > 0.5, cfg.interruptor || 46);
  apCozinha(ox, chaoY, Hc, lt); apCorredor(ox, chaoY, Hc, lt); apQuarto(ox, chaoY, Hc, noite); apParedes(ox, chaoY, Hc);
  });
  // porta de entrada (parede do fundo): corredor aceso la fora
  const pw = AP.larguraPorta, ph = AP.porta, pdx = ox + pxPorta - pw / 2, pdy = chaoY - ph;
  px(ctx, pdx - 3, pdy - 3, pw + 6, ph + 3, '#5a3c24');
  px(ctx, pdx, pdy, pw, ph, '#c8a070'); px(ctx, pdx, pdy + ph - 6, pw, 6, '#8a6a4a');
  px(ctx, pdx, pdy, pw, 8, '#e8d0a0');
  const pwv = Math.max(3, Math.round(pw * (1 - aberta * 0.85)));
  const tp = typeof tremPorta === 'function' ? tremPorta() : 0;   // porta levando pancada (sistemas/cena5.js)
  pintarFolhaDaPorta(pdx + tp, pdy, pwv, ph);
  if (aberta > 0) {
    luzPintar(pdx + pwv, pdy, pw - pwv, ph, LC.corredor || '#ffe2a8');
    luzPonto(pdx + pw / 2 + 6, chaoY - 4, 40 * aberta, LC.corredor || '#ffe2a8', 3, 0.3);
    luzPonto(pdx + pw / 2 + 4, pdy + 24, 34 * aberta, LC.corredor || '#ffe2a8', 3, 1.1);
    brilhoFeixe(pdx + pwv, pdy, pw - pwv, ph, 14, '#ffe2a8', 0.08 * aberta, 3);
  }
  // tapete e sofa
  const sx = ox + (cena.sofaX !== undefined ? cena.sofaX : cfg.sofa || 156);
  if (cena.gelX !== undefined) { lutaNoFundo(ox, chaoY); apGeladeira(ox, chaoY, cena.gelX); }   // barricada (Cena 6): os restos ficam por baixo dos moveis
  desenharSofa(sx, chaoY, ox);
  const mo = cena.objetos.mochila;
  if (mo && mo.onde === 'sofa') desenharMochilaLargada(ox + mo.x, chaoY - SOFA_ASSENTO);
  // TV no movel baixo (desligada nas cenas que nao usam; sistemas/cena3.js)
  if (cfg.tv !== false && typeof desenharTV === 'function') desenharTV(ox, chaoY, cfg.tv);
  // luminaria do teto
  const lx = ox + 112;
  px(ctx, lx, oy + teto, 1, 8, '#3a3530');
  px(ctx, lx - 6, oy + teto + 8, 13, 5, lt > 0.5 ? '#fff0c0' : '#8a7a58'); px(ctx, lx - 4, oy + teto + 13, 9, 1, lt > 0.5 ? '#ffffff' : '#6a5e48');
  // a luz do lugar: janela (sol que sobrou) e, depois que a Rilley acende, a lampada
  luzPintar(jx, jy, jw, jh, '#ffffff');
  luzFeixe(jx - 2, jy + jh, jw + 4, chaoY - jy - jh, -46, misturar(amb, LC.sol || '#ff9e5c', 0.8), 3);
  brilhoFeixe(jx, jy, jw, chaoY - jy, -46, noite ? '#5a6ab0' : '#ff9e5c', 0.09 * (1 - lt * 0.6), 3);
  poeiraLuz(jx - 46, jy, jw + 30, chaoY - jy, 10, noite ? '#8a94c8' : '#ffd0a0', cena.t, 11);
  LUZ.fontes.push({ x: jx + jw / 2, y: jy + jh / 2, raio: 110, cor: LC.sol || '#ff9e5c' });
  if (lt > 0) {
    luzPintar(ox, oy + teto, AP.parede1, Hc, misturar(amb, LC.acesa || '#c9b8b0', lt)); luzPintar(ox + AP.parede1, oy + teto, AP.quarto - AP.parede1, Hc, misturar(amb, LC.acesa || '#c9b8b0', lt * 0.6));   // o quarto fica no escuro, so com o abajur e a tela
    luzPonto(lx, oy + teto + 14, 130, misturar(amb, LC.lampada || '#fff0cf', lt), 5, 0.75);
    brilhoCone(lx, oy + teto + 13, chaoY, 6, 46, '#fff2d6', 0.05 * lt, 3);
    brilhoPonto(lx, oy + teto + 11, 10, '#fff0c0', 0.35 * lt, 3);
    luzFeixe(jx - 2, jy + jh, jw + 4, chaoY - jy - jh, -46, misturar(misturar(amb, LC.acesa || '#c9b8b0', lt), LC.sol || '#ff9e5c', 0.5), 2);
  }
  cena.vidaOrigem = { ox, chaoY };
  if (typeof vidaApartamento === 'function') vidaApartamento(ox, chaoY, oy, teto);   // sistemas/vida.js
  luzSemRecorte();
  if (typeof extrasCenario === 'function') extrasCenario('apartamento', ox, oy, chaoY);   // sistemas/cena2.js
  // atores (cortados nas paredes e no chao do comodo). Quem senta no sofa tem o encosto atras (desenhado antes) e as pernas penduradas na frente (sistemas/sentado.js)
  ctx.save(); ctx.beginPath(); ctx.rect(ox - parede, oy, L + parede * 2, teto + Hc + piso); ctx.clip();
  if (typeof lutaNoFundo === 'function' && cena.gelX === undefined) lutaNoFundo(ox, chaoY);     // porta quebrada, corpos (sistemas/cena5.js)
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, chaoY);
  if (typeof lutaNaFrente === 'function') lutaNaFrente(ox, chaoY);   // zumbis, sangue e clarao (sistemas/cena5.js)
  if (typeof cena6NoApartamento === 'function') cena6NoApartamento(ox, chaoY);   // comida e contagem (sistemas/cena6.js)
  if (typeof vidaApartamentoFrente === 'function') vidaApartamentoFrente(ox, chaoY, oy, teto);
  ctx.restore();
  // corte: teto, chao (madeira) e paredes do lado
  px(ctx, ox - parede, oy, L + parede * 2, teto, '#4a3a2e');
  camada('corte', -parede - 4, L + parede + 4, ox, ox => {
  px(ctx, ox - parede, chaoY, L + parede * 2, piso, '#8a5a36'); px(ctx, ox - parede, chaoY, L + parede * 2, 1, '#a8744a');
  for (let x = 0; x < L; x += 18) px(ctx, ox + x, chaoY + 1, 1, piso - 1, '#6a4428');
  });
  if (typeof lutaNoChao === 'function') lutaNoChao(ox, chaoY);
  camada('piso', -parede - 4, L + parede + 4, ox, ox => {
  apPiso(ox, chaoY, piso);
  });
  px(ctx, ox - parede, oy, parede, teto + Hc + piso, '#4a3a2e'); px(ctx, ox + L, oy, parede, teto + Hc + piso, '#4a3a2e');
  luzAplicar(0.6);
  cena.luzDoLugar = lt >= 1 ? 'luz do teto acesa (a Rilley acendeu)' : lt > 0 ? 'luz do teto acendendo' : 'apartamento escuro: so o resto do por do sol pela janela' + (aberta > 0 ? ' e a luz do corredor pela porta' : '');
}

// ---------- ponto de entrada ----------
function desenharLugar() {
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const c = cena.def.cenario;
  if (c === 'elevador') desenharElevador();
  else if (c === 'onibus') desenharOnibus();
  else if (c === 'apartamento') desenharApartamento();
  else if (c === 'rua') desenharRua();
  else if (c === 'mercado') desenharMercado();
  else if (c === 'corredor') desenharCorredor();   // sistemas/cena4.js
  else if (c === 'duto') desenharDuto();   // sistemas/cena6.js
  else if (c === 'corredor6') desenharCorredor6();
  else if (c === 'fogueira') desenharFogueira();
  else if (c === 'escada6') desenharEscada6();
  else if (c === 'garagem6') desenharGaragem6();
  else if (c === 'sitio6') desenharSitio6();
  else if (c === 'carro7') desenharCarro7();   // sistemas/cena7.js
  else if (c === 'avenida7') desenharAvenida7();
  else if (c === 'posto8') desenharPosto8();
  else if (c === 'telhado8b') desenharTelhado8b();   // sistemas/cena8b.js
  else if (c === 'cinema9') { px(ctx, 0, 0, vistaL, vistaA, '#000'); cena.luzDoLugar = 'madrugada na roca'; }   // sistemas/cena9_cinema.js cobre a tela
  else if (c === 'origem') desenharOrigem();   // sistemas/origem.js
  else if (c === 'sitio9') desenharSitio9();   // sistemas/cena9.js
  else if (c === 'casa9') desenharCasa9();
  else px(ctx, 0, 0, vistaL, vistaA, '#1b1310');
}
function desenharCena() {
  comecarQuadroPerto();   // com a camera perto, o lugar vai direto pra folha dela (sistemas/camadas.js)
  desenharLugar();
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  if (typeof aplicarZoomTV === 'function') aplicarZoomTV();   // zoom ate a tela da TV (sistemas/cena4.js)
  enquadrarCena();   // a camera de cinema e as barras (sistemas/direcao.js)
  if (typeof tremerCena === 'function') tremerCena();   // tranco da camera (sistemas/cena5.js)
  desenharCelularNaTela();   // sistemas/celular.js
  desenharFusao();
  transicaoPixel(cena.fade);
}
