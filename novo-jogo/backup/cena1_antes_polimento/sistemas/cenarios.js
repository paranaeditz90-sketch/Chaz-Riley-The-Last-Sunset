// CENARIOS: desenha os lugares das cenas (elevador, onibus, apartamento), os atores, a mochila
// provisoria do Chaz, o celular e o escurecer dos cortes. So desenha; quem mexe e sistemas/cena.js.
// Tudo aqui e forma provisoria assumida (sem arte final de cenario ainda).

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
  const dpr = window.devicePixelRatio || 1;
  if (!cena.reserva) cena.reserva = Math.ceil(130 * dpr / escala);
  cena.reserva = Math.max(cena.reserva, padFala, padBaixo);
  const topoLivre = Math.ceil(46 * dpr / escala);
  const livre = Math.max(alturaTotal, vistaA - cena.reserva - topoLivre);
  return Math.round(topoLivre + (livre - alturaTotal) / 2);
}
// camera de lado: mostra o lugar inteiro se couber; se nao, segue quem esta em cena
function atualizarCamX(esq, dir) {
  const xs = [];
  for (const k in cena.atores) { const a = cena.atores[k]; if (!a.oculto && !a.silhueta) xs.push(a.x); }
  let lo = esq, hi = dir;
  if (xs.length) { lo = Math.min(lo, Math.min(...xs) - 30); hi = Math.max(hi, Math.max(...xs) + 30); }
  let centro = (lo + hi) / 2;
  if (hi - lo > vistaL) {
    if (xs.length) centro = (Math.min(...xs) + Math.max(...xs)) / 2;
    const meia = vistaL / 2 - 4;
    centro = Math.max(lo + meia, Math.min(hi - meia, centro));
  }
  const alvo = centro - vistaL / 2;
  if (cena.camX === null || Math.abs(alvo - cena.camX) > 400) cena.camX = alvo;
  else cena.camX += (alvo - cena.camX) * 0.06;
  return Math.round(cena.camX);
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
  sx = Math.round(sx);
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
// um ator (sprite ou silhueta) com o x de tela do meio e o y dos pes
function desenharAtor(a, sx, pes) {
  if (a.oculto) return null;
  if (a.silhueta) { desenharSilhueta(a, sx, pes); return null; }
  const d = DEF_ATOR[a.id]; if (!d) return null;
  let nome, q, dyAnim, tipo;
  if (a.anim === 'andar') { nome = d.andar; q = a.quadro; dyAnim = 0; tipo = 'andar'; }
  else { nome = d.parado; q = (Math.floor(a.tParado / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado; dyAnim = 1; tipo = 'parado'; }
  const gritando = cena.falando && cena.falando.quem === a.id && cena.falando.efeito === 'grito' && dialogo.ativo && !textoCompleto();
  const pulo = a.pulo > 0 ? Math.round(Math.sin((1 - a.pulo / 0.22) * Math.PI) * 3) : 0;
  const dx = Math.round(sx) - QL / 2 + (gritando && Math.random() < 0.5 ? (Math.random() < 0.5 ? -1 : 1) : 0);
  const dy = Math.round(pes + a.dy) - 63 + dyAnim - pulo + (a.sentado ? 9 : 0);
  const img = a.olha < 0 ? espelho[nome] : imgs[nome];
  if (img) ctx.drawImage(img, q * QL, 0, QL, QA, dx, dy, QL, QA);
  if (img) desenharRosto(ctx, a.id, tipo, q, dx, dy, a.olha);   // emocao e boca falando
  if (a.mochila) desenharMochila(dx, dy, a.olha);
  if (cena.cel.quem === a.id) {
    if (cena.cel.estado === 'tocando') desenharCelularTocando(dx + QL / 2, dy + 2, cena.cel.t, cena.cel.quemLiga);
    else if (cena.cel.estado === 'atendido') {
      const lmGritando = cena.falando && cena.falando.via === 'telefone' && cena.falando.efeito === 'grito' && dialogo.ativo && !textoCompleto();
      desenharCelularNaOrelha(dx, dy, a.olha, lmGritando);
    }
  }
  return { dx, dy };
}
function atoresEmOrdem() {   // silhuetas atras, depois quem tem sprite
  return Object.keys(cena.atores).map(k => cena.atores[k]).sort((a, b) => (b.silhueta ? 1 : 0) - (a.silhueta ? 1 : 0));
}

// ---------- ELEVADOR ----------
function desenharElevador() {
  const E = cena.elev, cfg = cena.def.elevador || {};
  const W = cfg.largura || 160, Hc = cfg.altura || 84, PT = cfg.porta || 62, AND = cfg.andarAltura || 150;
  const parede = 4, teto = 6, piso = 6, vao = 10;
  const totalW = W + parede * 2;
  const camX = atualizarCamX(-parede - 4, W + parede + 4);
  const tr = E.solavanco > 0 ? Math.round(E.solavanco * 8) : 0;
  const ox = -camX - parede + E.tremX;        // x de tela da parede de fora esquerda (cabine)
  const oy = topoDoLugar(Hc + teto + piso) + E.tremY + tr;
  const chaoY = oy + teto + Hc;
  const dentroX = ox + parede;
  const parado = !E.subindo;
  const andarAqui = Math.round(E.y / AND);
  const corrX = -camX + W + parede + vao;     // onde comeca o corredor (lado de fora da porta)

  px(ctx, 0, 0, vistaL, vistaA, '#221c19');   // poco
  const primeiro = Math.floor((E.y - (vistaA - chaoY) - 40) / AND), ultimo = Math.ceil((E.y + chaoY + 40) / AND);
  for (let i = Math.max(0, primeiro); i <= ultimo; i++) {
    const y = Math.round(chaoY - tr - E.tremY + E.y - i * AND);
    const aceso = i === 0 || (parado && i === andarAqui);
    const altCorr = Hc + 4;
    const esqFim = -camX - parede - vao;
    // corredor do andar dos dois lados do poco
    px(ctx, 0, y - altCorr, Math.max(0, esqFim), altCorr, aceso ? '#b98d63' : '#3b322c');
    px(ctx, corrX, y - altCorr, vistaL, altCorr, aceso ? '#d2a774' : '#463b33');
    if (aceso) {
      px(ctx, 0, y - 6, Math.max(0, esqFim), 6, '#8a6440'); px(ctx, corrX, y - 6, vistaL, 6, '#8a6440');
      px(ctx, 0, y - altCorr, Math.max(0, esqFim), 3, '#f0dcb0'); px(ctx, corrX, y - altCorr, vistaL, 3, '#f0dcb0');
      px(ctx, corrX, y - 40, vistaL, 1, '#a67d55');
      if (i !== 0) {   // andar dos apartamentos: portas no corredor
        for (let k = 0; k < 3; k++) {
          const dxp = corrX + 70 + k * 90;
          px(ctx, dxp, y - 58, 26, 58, '#5a3c24'); px(ctx, dxp + 2, y - 56, 22, 56, '#7a5232');
          px(ctx, dxp + 19, y - 30, 2, 2, '#e0c27a');
          px(ctx, dxp + 9, y - 66, 8, 5, '#2a1d16'); escreverPx(ctx, String(i) + (k + 1), dxp + 9 + (k === 0 ? 0 : 0), y - 66, '#e0c27a');
        }
      }
    }
    // porta do andar (do lado do corredor): abre junto com a da cabine quando para ali
    const pAndar = parado && i === andarAqui ? cena.porta.v : 1;
    const hp = Math.round(PT * pAndar);
    px(ctx, corrX - 4, y - PT - 4, 4, 4, '#4f545c');   // batente de cima
    if (hp > 0) { px(ctx, corrX - 4, y - PT, 4, hp, '#6d737c'); px(ctx, corrX - 4, y - PT + hp - 1, 4, 1, '#3e4148'); }
    px(ctx, Math.max(0, esqFim), y - PT - 2, 4, PT + 2, '#5a5f67');
    // laje
    px(ctx, 0, y, vistaL, 10, '#6b625b'); px(ctx, 0, y, vistaL, 1, '#8d847c'); px(ctx, 0, y + 9, vistaL, 1, '#4a433e');
    for (let k = 0; k < vistaL; k += 7) if (hash(k + camX, i, 5) < 0.3) px(ctx, k, y + 3 + Math.floor(hash(k + camX, i, 6) * 5), 2, 1, '#5d554f');
    // numero do andar pintado
    const nome = andarTexto(i);
    const nx = corrX + 8, ny = y - altCorr + 8;
    px(ctx, nx - 2, ny - 2, larguraTexto(nome) * 2 + 4, 14, aceso ? '#2a1d16' : '#2f2925');
    ctx.save(); ctx.translate(nx, ny); ctx.scale(2, 2); escreverPx(ctx, nome, 0, 0, aceso ? '#f3ead8' : '#b9ae9f'); ctx.restore();
  }
  // trilhos (passam rapido pra dar sensacao de subida)
  for (const rx of [ox - 8, ox + totalW + 4]) {
    px(ctx, rx, 0, 4, vistaA, '#4d5056'); px(ctx, rx + 1, 0, 1, vistaA, '#6b6f76');
    const desl = Math.round(E.y) % 18;
    for (let y = -18 + desl; y < vistaA; y += 18) px(ctx, rx, y, 4, 2, '#2e3035');
  }
  px(ctx, ox + 30, 0, 1, oy, '#55585e'); px(ctx, ox + totalW - 31, 0, 1, oy, '#55585e');   // cabos

  // cabine: parede do fundo (aco escovado)
  const luz = E.luz;
  px(ctx, dentroX, oy + teto, W, Hc, luz < 1 ? '#6f757d' : '#8d949c');
  for (let k = 0; k < W; k += 32) { px(ctx, dentroX + k, oy + teto, 1, Hc, '#6c727a'); px(ctx, dentroX + k + 1, oy + teto, 1, Hc, '#a3aab2'); }
  for (let k = 0; k < W; k += 3) if (hash(k, 3, 1) < 0.5) px(ctx, dentroX + k, oy + teto + 2 + Math.floor(hash(k, 4, 1) * (Hc - 30)), 1, 3, luz < 1 ? '#686e76' : '#979ea6');
  px(ctx, dentroX, oy + teto, W, 10, luz < 1 ? '#7a8088' : '#a6adb4');
  px(ctx, dentroX, chaoY - 30, W, 2, '#c3c8ce'); px(ctx, dentroX, chaoY - 28, W, 1, '#5c6168');
  px(ctx, dentroX, chaoY - 8, W, 8, '#5f656d');
  // mostrador de andar
  const andar = andarTexto(E.andar);
  const mw = Math.max(18, larguraTexto(andar) + 12), mx = dentroX + Math.round((W - mw) / 2), my = oy + teto + 3;
  px(ctx, mx - 1, my - 1, mw + 2, 9, '#2a2622'); px(ctx, mx, my, mw, 7, '#140f0c');
  if (E.subindo && Math.floor(cena.t * 2.5) % 2 === 0) escreverPx(ctx, '^', mx + 2, my + 1, '#ffb347');
  else if (!E.subindo) px(ctx, mx + 3, my + 3, 1, 1, '#6b4a22');
  escreverPx(ctx, andar, mx + mw - 3 - larguraTexto(andar), my + 1, '#ffb347');
  // atores (dentro e no corredor). O chao do corredor fica na mesma altura quando o elevador para.
  for (const a of atoresEmOrdem()) desenharAtor(a, dentroX + a.x, chaoY);
  // teto, piso e paredes (o corte da cabine)
  px(ctx, ox, oy, totalW, teto, '#3e4148'); px(ctx, ox, oy + teto - 1, totalW, 1, '#2a2c31');
  const lx = dentroX + Math.round(W / 2) - 22;
  px(ctx, lx, oy + teto - 2, 44, 2, luz < 1 ? '#a99f7e' : '#fff3c4');
  px(ctx, ox, chaoY, totalW, piso, '#3b3632'); px(ctx, ox, chaoY, totalW, 1, '#5a534d');
  for (let k = 0; k < totalW; k += 8) px(ctx, ox + k, chaoY + 2, 4, 1, '#2f2b28');
  if (parado && cena.porta.v < 1) px(ctx, ox + totalW, chaoY, vao, 3, '#5a534d');   // soleira entre cabine e andar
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
}

// ---------- paisagem do por do sol (janela do onibus) ----------
const CEU_TARDE = ['#2b2350', '#4a2d62', '#7a3a6e', '#b04c6c', '#e0684f', '#f59a4e', '#ffc46b'];
// desenha a paisagem num retangulo; t = tempo (o sol desce e o campo corre); x0 = onde o mundo comeca
function paisagem(X, Y, Wd, Hd, t, desl) {
  const horiz = Y + Math.round(Hd * 0.62);
  // ceu em faixas com degradezinho de pixel
  const nb = CEU_TARDE.length, alt = horiz - Y;
  for (let i = 0; i < nb; i++) {
    const y0 = Y + Math.round(alt * i / nb), y1 = Y + Math.round(alt * (i + 1) / nb);
    px(ctx, X, y0, Wd, y1 - y0, CEU_TARDE[i]);
    if (i + 1 < nb) for (let xx = 0; xx < Wd; xx += 2) { px(ctx, X + xx + ((y1 >> 0) & 1), y1 - 1, 1, 1, CEU_TARDE[i + 1]); px(ctx, X + xx + 1, y1, 1, 1, CEU_TARDE[i]); }
  }
  // sol: desce devagar entre as duas montanhas do meio
  const cx = X + Math.round(Wd * 0.46), r = Math.max(6, Math.round(Hd * 0.07));
  const sy = Math.round(horiz - Hd * 0.17 + Math.min(t, 10) * Hd * 0.015);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    px(ctx, cx - w, sy + dy, w * 2 + 1, 1, Math.abs(dy) < r * 0.55 ? '#fff3c8' : '#ffe08a');
  }
  // montanhas longe (paradas), com o vale onde o sol se esconde
  const picos = [[-0.1, 0.30], [0.12, 0.36], [0.30, 0.42], [0.46, 0.10], [0.62, 0.46], [0.82, 0.34], [1.05, 0.40]];
  const hMont = xx => { const f = xx / Wd; let h = 0; for (let k = 0; k + 1 < picos.length; k++) { const [a, ha] = picos[k], [b, hb] = picos[k + 1]; if (f >= a && f <= b) { const u = (f - a) / (b - a); const m = Math.min(ha, hb) * 0.45; h = u < 0.5 ? ha + (m - ha) * (u * 2) : m + (hb - m) * ((u - 0.5) * 2); } } return h * Hd * 0.62; };
  for (let xx = 0; xx < Wd; xx++) {
    const h = Math.round(hMont(xx) + hash(xx, 7, 2) * 2);
    px(ctx, X + xx, horiz - h, 1, h, '#4a2f5e'); px(ctx, X + xx, horiz - h, 1, 1, '#6a3f6e');
  }
  // morros perto (correm devagar)
  for (let xx = 0; xx < Wd; xx++) {
    const wx = xx + desl * 0.25;
    const h = Math.round(Hd * (0.06 + 0.035 * Math.sin(wx / 23) + 0.02 * Math.sin(wx / 9 + 1)));
    px(ctx, X + xx, horiz - h, 1, h, '#3a2a48');
  }
  // campo (corre rapido) com cerca
  px(ctx, X, horiz, Wd, Y + Hd - horiz, '#8a7a3a');
  for (let k = 0; k < 4; k++) { const yy = horiz + Math.round((Y + Hd - horiz) * (k + 1) / 5); px(ctx, X, yy, Wd, 1, k % 2 ? '#7a6a32' : '#9c8a44'); }
  px(ctx, X, horiz, Wd, 1, '#c8a050');
  const vao = 26, base = Math.round(desl * 1.4);
  for (let xx = -((base % vao) + vao) % vao; xx < Wd; xx += vao) {
    px(ctx, X + xx, horiz + Math.round(Hd * 0.12), 2, Math.round(Hd * 0.12), '#3a2a20');
  }
  px(ctx, X, horiz + Math.round(Hd * 0.15), Wd, 1, '#4a3a2a');
}

// ---------- ONIBUS ----------
// tempo do sol: comeca a descer quando o LM olha pela janela (antes fica parado, ainda alto)
function tSol() {
  if (cena.vista !== 'dentro' && cena.tJanela == null) cena.tJanela = cena.t;
  return cena.tJanela == null ? 0 : cena.t - cena.tJanela;
}
function desenharOnibusDentro() {
  const cfg = cena.def.onibus || {};
  const L = cfg.largura || 330, Hc = cfg.altura || 84;
  const [pa, pb] = cfg.porta || [42, 74];
  const teto = 8, piso = 8, saia = 26;
  const camX = atualizarCamX(-12, L + 12);
  const oy = topoDoLugar(Hc + teto + piso + saia);
  const ox = -camX, chaoY = oy + teto + Hc;
  const desl = cena.t * 40;
  // fora: a estrada no fim de tarde
  paisagem(0, 0, vistaL, chaoY + piso + saia + 4, tSol(), desl);
  px(ctx, 0, chaoY + piso + saia, vistaL, vistaA, '#2a2420');
  px(ctx, 0, chaoY + piso + saia, vistaL, 2, '#4a4038');
  // carroceria
  px(ctx, ox - 10, oy - 4, L + 20, Hc + teto + piso + saia + 4, '#d9a830');   // amarela (banheira amarela)
  px(ctx, ox - 10, oy - 4, L + 20, 2, '#f0c84a');
  // parede do fundo por dentro
  px(ctx, ox, oy + teto, L, Hc, '#cbbfa6');
  px(ctx, ox, chaoY - 30, L, 30, '#a8987a');
  px(ctx, ox, chaoY - 31, L, 1, '#8a7a5e');
  // janelas com a paisagem passando
  for (let x0 = 84; x0 + 30 <= L - 4; x0 += 36) {
    const wx = ox + x0, wy = oy + teto + 8, ww = 30, wh = 30;
    px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, '#3a3530');
    ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    paisagem(ox + 80, wy - 8, L - 84, 46, tSol(), desl);   // uma paisagem so, vista pelas janelas
    ctx.restore();
    px(ctx, wx, wy, ww, 1, 'rgba(255,255,255,0.25)');
  }
  // para-brisa e painel
  px(ctx, ox, oy + teto + 4, 12, 40, '#3a3530');
  ctx.save(); ctx.beginPath(); ctx.rect(ox + 2, oy + teto + 6, 8, 36); ctx.clip(); paisagem(ox - 40, oy + teto, 90, 50, tSol(), desl); ctx.restore();
  px(ctx, ox, chaoY - 30, 16, 30, '#2e2a27'); px(ctx, ox, chaoY - 30, 16, 2, '#4a4440');
  // cano de segurar e alcas
  px(ctx, ox + 76, oy + teto + 3, L - 80, 2, '#c3c8ce');
  for (let x = 90; x < L - 6; x += 22) { px(ctx, ox + x, oy + teto + 5, 1, 5, '#8a8f96'); px(ctx, ox + x - 2, oy + teto + 10, 5, 4, '#e0e0d6'); px(ctx, ox + x - 1, oy + teto + 11, 3, 2, '#cbbfa6'); }
  // banco do motorista e volante
  px(ctx, ox + 30, chaoY - 34, 5, 34, '#2f3f55'); px(ctx, ox + 14, chaoY - 16, 20, 5, '#3f5a7a');
  px(ctx, ox + 18, chaoY - 11, 3, 11, '#2a2420');
  // vao da porta e degraus (sem chao)
  const degrau = 9;
  px(ctx, ox + pa, chaoY, pb - pa, piso + saia, '#2a2420');
  ctx.save(); ctx.beginPath(); ctx.rect(ox + pa, chaoY - Hc + 10, pb - pa, Hc - 10 + piso + saia); ctx.clip();
  paisagem(ox + pa - 30, chaoY - Hc + 6, 100, Hc + 24, tSol(), desl);   // rua vista pela porta
  ctx.restore();
  px(ctx, ox + pa, chaoY + degrau, pb - pa, 3, '#5a5550'); px(ctx, ox + pa, chaoY + degrau, pb - pa, 1, '#e0c040');
  px(ctx, ox + pa, chaoY + degrau * 2, pb - pa, 3, '#5a5550'); px(ctx, ox + pa, chaoY + degrau * 2, pb - pa, 1, '#e0c040');
  px(ctx, ox + pa - 3, chaoY - Hc + 10, 3, Hc - 10 + piso + saia, '#3a3530'); px(ctx, ox + pb, chaoY - Hc + 10, 3, Hc - 10 + piso, '#3a3530');
  // catraca (parte de tras)
  const cxC = ox + (cfg.catraca || 88);
  px(ctx, cxC - 2, chaoY - 34, 5, 34, '#6d737c'); px(ctx, cxC - 4, chaoY - 40, 9, 7, '#3e4148'); px(ctx, cxC - 2, chaoY - 38, 3, 2, '#7cf07c');
  // bancos (encosto atras)
  const bancos = cfg.bancos || [];
  for (const b of bancos) { px(ctx, ox + b + 6, chaoY - 36, 5, 26, '#2f3f55'); px(ctx, ox + b + 7, chaoY - 35, 3, 24, '#3f5a7a'); }
  // atores (o LM sentado fica com as pernas atras do banco)
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, a.sentado ? chaoY : chaoY);
  // frente dos bancos (por cima de quem senta)
  for (const b of bancos) {
    px(ctx, ox + b - 12, chaoY - 15, 20, 5, '#3f5a7a'); px(ctx, ox + b - 12, chaoY - 15, 20, 1, '#5a7aa0');
    px(ctx, ox + b - 10, chaoY - 10, 16, 10, '#2f3f55'); px(ctx, ox + b - 3, chaoY - 10, 2, 10, '#1f2b3a');
  }
  // braco da catraca (gira quando o LM passa)
  const ang = cena.catraca * Math.PI * 0.66;
  const comp = Math.round(Math.cos(ang) * 13), alt2 = Math.round(Math.sin(ang) * 3);
  px(ctx, cxC - comp - 1, chaoY - 26 - alt2, comp * 2 + 3, 2, '#c3c8ce');
  // teto, chao, saia
  px(ctx, ox - 10, oy, L + 20, teto, '#c9962a'); px(ctx, ox, oy + teto - 1, L, 1, '#8a6a1e');
  px(ctx, ox, oy + teto, L, 2, '#e8e2d0');
  px(ctx, ox, chaoY, pa, piso, '#4a4642'); px(ctx, ox + pb, chaoY, L - pb, piso, '#4a4642');
  for (let x = 0; x < L; x += 6) if (x < pa || x > pb) px(ctx, ox + x, chaoY + 3, 3, 1, '#3a3632');
  px(ctx, ox - 10, chaoY + piso, pa + 10, saia, '#d9a830'); px(ctx, ox + pb, chaoY + piso, L - pb + 10, saia, '#d9a830');
  px(ctx, ox - 10, chaoY + piso + 10, pa + 10, 3, '#5a4a3a'); px(ctx, ox + pb, chaoY + piso + 10, L - pb + 10, 3, '#5a4a3a');
  for (const rx of [22, L - 60]) {   // rodas
    const wx = ox + rx, wy = chaoY + piso + saia - 3, r = 12;
    for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(ctx, wx - w, wy + dy, w * 2 + 1, 1, '#1b1714'); }
    for (let dy = -5; dy <= 5; dy++) { const w = Math.round(Math.sqrt(25 - dy * dy)); px(ctx, wx - w, wy + dy, w * 2 + 1, 1, '#6d737c'); }
    px(ctx, wx - 1, wy - 1, 3, 3, '#3a3d42');
    px(ctx, wx - r - 3, chaoY + piso + saia - 17, r * 2 + 7, 3, '#8a6a1e');   // para-lama
  }
  px(ctx, ox - 10, oy, 10, Hc + teto + piso + saia, '#d9a830');
  px(ctx, ox + L, oy, 10, Hc + teto + piso + saia, '#d9a830');
}
// vista pela janela (tela inteira) e o reflexo do LM no vidro
function desenharJanela(reflexo, alfaReflexo) {
  const t = tSol(), desl = cena.t * 40;
  const m = 10;
  px(ctx, 0, 0, vistaL, vistaA, '#cbbfa6');
  const yb = Math.max(vistaA - (cena.reserva || 0) - 6, 120);
  px(ctx, m - 4, m + 30, vistaL - 2 * m + 8, yb - m - 30 + 4, '#2a2622');
  ctx.save(); ctx.beginPath(); ctx.rect(m, m + 34, vistaL - 2 * m, yb - m - 34 - 2); ctx.clip();
  paisagem(m, m + 34, vistaL - 2 * m, yb - m - 34, t, desl);
  if (reflexo) {
    ctx.globalAlpha = 0.45 * alfaReflexo; px(ctx, 0, 0, vistaL, vistaA, '#141a2e'); ctx.globalAlpha = 1;
    const lm = cena.atores.lm;
    const d = DEF_ATOR.lm;
    if (lm && d) {
      const q = (Math.floor(lm.tParado / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado;
      const z = Math.max(2, Math.floor(Math.min(vistaL, yb) / 70));
      const cx = Math.round(vistaL * 0.58 - QL * z / 2), cy = Math.round((m + 34 + yb) / 2 - QA * z * 0.42);
      ctx.globalAlpha = 0.42 * alfaReflexo;
      ctx.drawImage(espelho[d.parado], q * QL, 0, QL, QA, cx, cy, QL * z, QA * z);
      ctx.globalAlpha = 1;
    }
  }
  // brilho no vidro
  ctx.globalAlpha = 0.12;
  for (let k = 0; k < 6; k++) px(ctx, Math.round(vistaL * 0.15) + k * 2 + Math.round((m + 40 + k * 10) * 0.3), m + 40 + k * 10, 30, 2, '#ffffff');
  ctx.globalAlpha = 1;
  ctx.restore();
  // borracha da janela e trinco
  const div = Math.round(vistaL * 0.74);   // divisao da janela fora do caminho do sol
  px(ctx, div - 1, m + 34, 3, yb - m - 34, '#2a2622');
  px(ctx, div - 4, m + 34 + Math.round((yb - m - 34) / 2), 9, 4, '#8a8f96');
}
function desenharOnibus() {
  const de = cena.vistaAntes, para = cena.vista, k = cena.misturaVista;
  const um = modo => { if (modo === 'dentro') desenharOnibusDentro(); else desenharJanela(modo === 'reflexo', modo === 'reflexo' ? (de === 'reflexo' ? 1 : k) : 0); };
  if (para === 'reflexo' && de === 'janela') { desenharJanela(true, k); return; }
  if (k < 1 && de !== para) { um(de); ctx.globalAlpha = k; um(para); ctx.globalAlpha = 1; }
  else um(para);
}

// ---------- APARTAMENTO ----------
function desenharApartamento() {
  const cfg = cena.def.apartamento || {};
  const L = cfg.largura || 250, Hc = cfg.altura || 88, pxPorta = cfg.porta || 30;
  const parede = 6, teto = 6, piso = 8;
  const camX = atualizarCamX(-parede - 4, L + parede + 4);
  const oy = topoDoLugar(Hc + teto + piso);
  const ox = -camX, chaoY = oy + teto + Hc;
  // fora: parede do predio
  px(ctx, 0, 0, vistaL, vistaA, '#2e2420');
  for (let y = 0; y < vistaA; y += 6) for (let x = ((y / 6) % 2) * 6; x < vistaL; x += 12) px(ctx, x, y, 11, 5, '#352a25');
  // parede do fundo
  px(ctx, ox, oy + teto, L, Hc, '#d8c7a6');
  for (let x = 0; x < L; x += 4) if (hash(x, 11, 3) < 0.3) px(ctx, ox + x, oy + teto + 4 + Math.floor(hash(x, 12, 3) * 40), 1, 2, '#cdbb98');
  px(ctx, ox, chaoY - 24, L, 24, '#a88a64'); px(ctx, ox, chaoY - 25, L, 2, '#7a6040');
  // janela com o ceu do fim de tarde
  const jx = ox + 168, jy = oy + teto + 12, jw = 44, jh = 32;
  px(ctx, jx - 3, jy - 3, jw + 6, jh + 6, '#6a4a2e');
  ctx.save(); ctx.beginPath(); ctx.rect(jx, jy, jw, jh); ctx.clip();
  for (let i = 0; i < CEU_TARDE.length; i++) px(ctx, jx, jy + Math.round(jh * i / CEU_TARDE.length), jw, Math.ceil(jh / CEU_TARDE.length), CEU_TARDE[Math.min(CEU_TARDE.length - 1, i + 1)]);
  for (let k = 0; k < 6; k++) { const bw = 6 + Math.floor(hash(k, 3, 9) * 6), bh = 8 + Math.floor(hash(k, 4, 9) * 16); px(ctx, jx + k * 8 - 2, jy + jh - bh, bw, bh, '#2a2030'); if (hash(k, 5, 9) < 0.6) px(ctx, jx + k * 8, jy + jh - bh + 3, 1, 1, '#ffd88a'); }
  ctx.restore();
  px(ctx, jx + jw / 2 - 1, jy, 2, jh, '#6a4a2e'); px(ctx, jx - 6, jy - 5, jw + 12, 3, '#4a3a2a');
  px(ctx, jx - 6, jy - 2, 6, jh + 8, '#8a3a3a'); px(ctx, jx + jw, jy - 2, 6, jh + 8, '#8a3a3a');
  // quadro na parede
  px(ctx, ox + 70, oy + teto + 16, 24, 18, '#4a3a2a'); px(ctx, ox + 72, oy + teto + 18, 20, 14, '#6a8a9a'); px(ctx, ox + 72, oy + teto + 26, 20, 6, '#5a7a4a');
  // porta de entrada (parede do fundo)
  const pw = 26, ph = 60, pdx = ox + pxPorta - pw / 2, pdy = chaoY - ph;
  px(ctx, pdx - 3, pdy - 3, pw + 6, ph + 3, '#5a3c24');
  px(ctx, pdx, pdy, pw, ph, '#1f1916');   // corredor escuro atras da porta
  px(ctx, pdx, pdy + ph - 4, pw, 4, '#3a2f28');
  const aberta = 1 - cena.porta.v;
  const pwv = Math.max(3, Math.round(pw * (1 - aberta * 0.85)));
  px(ctx, pdx, pdy, pwv, ph, '#7a5232'); px(ctx, pdx + pwv - 1, pdy, 1, ph, '#5a3c24');
  if (pwv > 10) { px(ctx, pdx + 3, pdy + 6, pwv - 6, 20, '#6e4a2c'); px(ctx, pdx + 3, pdy + 32, pwv - 6, 22, '#6e4a2c'); px(ctx, pdx + pwv - 5, pdy + 32, 2, 2, '#e0c27a'); }
  // sofa
  px(ctx, ox + 128, chaoY - 26, 56, 14, '#5a6e8a'); px(ctx, ox + 124, chaoY - 20, 64, 14, '#4a5e7a');
  px(ctx, ox + 124, chaoY - 24, 6, 18, '#3e5068'); px(ctx, ox + 182, chaoY - 24, 6, 18, '#3e5068');
  px(ctx, ox + 128, chaoY - 6, 3, 6, '#2a2018'); px(ctx, ox + 180, chaoY - 6, 3, 6, '#2a2018');
  // cozinha: balcao e geladeira
  px(ctx, ox + 212, chaoY - 26, 22, 26, '#8a6a4a'); px(ctx, ox + 210, chaoY - 28, 26, 3, '#cfc6b4');
  px(ctx, ox + 214, chaoY - 20, 8, 14, '#7a5a3a'); px(ctx, ox + 224, chaoY - 20, 8, 14, '#7a5a3a');
  px(ctx, ox + 236, chaoY - 62, 14, 62, '#e8e8e2'); px(ctx, ox + 236, chaoY - 40, 14, 1, '#a8a8a0'); px(ctx, ox + 238, chaoY - 54, 1, 8, '#8a8a84');
  // luminaria
  px(ctx, ox + L / 2, oy + teto, 1, 8, '#3a3530'); px(ctx, ox + L / 2 - 6, oy + teto + 8, 13, 5, '#f0d890'); px(ctx, ox + L / 2 - 4, oy + teto + 13, 9, 1, '#fff3c4');
  // atores
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, chaoY);
  // corte: teto, chao (madeira) e paredes do lado
  px(ctx, ox - parede, oy, L + parede * 2, teto, '#4a3a2e');
  px(ctx, ox - parede, chaoY, L + parede * 2, piso, '#8a5a36'); px(ctx, ox - parede, chaoY, L + parede * 2, 1, '#a8744a');
  for (let x = 0; x < L; x += 18) px(ctx, ox + x, chaoY + 1, 1, piso - 1, '#6a4428');
  px(ctx, ox - parede, oy, parede, teto + Hc + piso, '#4a3a2e'); px(ctx, ox + L, oy, parede, teto + Hc + piso, '#4a3a2e');
}

// ---------- ponto de entrada ----------
function desenharCena() {
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const c = cena.def.cenario;
  if (c === 'elevador') desenharElevador();
  else if (c === 'onibus') desenharOnibus();
  else if (c === 'apartamento') desenharApartamento();
  else px(ctx, 0, 0, vistaL, vistaA, '#1b1310');
  if (cena.fade > 0) { ctx.globalAlpha = Math.min(1, cena.fade); px(ctx, 0, 0, vistaL, vistaA, '#000000'); ctx.globalAlpha = 1; }
}
