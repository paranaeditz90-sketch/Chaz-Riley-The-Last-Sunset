// MOVIMENTO: deixa os sprites que ja existem mais naturais, sem gerar quadro novo.
// Em cima do quadro que ja e desenhado (andar, correr, pular, parado...) cada personagem ganha:
//   - ANDAR (o que precisava de ajuste): a cabeca fica presa por uma mola e quica a cada passada (batida do pe no chao),
//     o tronco balanca de leve de lado a lado, o rabo abana no ritmo dos passos e o corpo se inclina um pouco pra frente.
//     Os NPCs que so tem um quadro (urso, onca, panda, caramelo) ganham um gingado quando andam (deslizavam duros);
//   - parado: a cabeca assenta com mola depois de parar ou virar; rabo abana (devagar; rapido se feliz; parado se triste);
//     respiracao no sprite de um quadro so;
//   - LM no pulo (ele nao tem folha de pulo): esticar na decolagem e achatar no pouso (so o TRONCO muda de altura;
//     cabeca e pes ficam inteiros, sem borrar pixel).
//   NAO mexe na corrida nem no pulo de quem ja tem folha de correr e de pulo: o LM aprovou como estao (2026-12-21).
// Tudo e so visual: nada daqui mexe em fisica, colisao ou roteiro. O estado fica em e.viv (de cada personagem ou ator).
// Aceita personagem da fase (pers) e ator da cena: quem chama passa so o que precisa (posicao, no chao, lado, ritmo).
// Como corta: o quadro (QL x QA) vira 3 fatias horizontais (cabeca | tronco | pes), por personagem em dados/personagens.json
// "corpo". A cara (sistemas/rostos.js) e a borda de luz (sistemas/luz.js) acompanham a cabeca: veja V.cab.

const CORPO_PADRAO = { cabeca: 36, tronco: 51 };   // linhas do quadro onde acaba a cabeca e onde acaba o tronco
function corpoDe(id) { return Object.assign({}, CORPO_PADRAO, ((DADOS.personagens || {}).corpo || {})[id] || {}); }
const PAD_VIVO = 6;   // folga em volta do quadro no canvas de montagem (cabeca que balanca, inclinacao)

function molaPx(v, k, alvo, rig, amort, dt) {   // mola amortecida: v[k] segue o alvo e passa um pouco do ponto
  const n = Math.max(1, Math.ceil(dt / (1 / 90)));
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    v[k + 'V'] += ((alvo - v[k]) * rig - v[k + 'V'] * amort) * h;
    v[k] += v[k + 'V'] * h;
  }
}
const limitarViv = (x, a, b) => Math.max(a, Math.min(b, x));

function novoViv(id) {
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return { t: -1, acum: 0, x: null, y: null, vx: 0, vy: 0, vyAr: 0, noChao: true, olha: 0, fase: h / 997 * 6.28,
    inc: 0, incV: 0, cabX: 0, cabXV: 0, cabY: 0, cabYV: 0, est: 0, estV: 0, rabo: 0, qAnt: -1, dist: 0, passo: 0, lurch: 0, cv: null, cvB: null };
}

// d = { x, y (px, onde pisa), noChao, olha, anim, tipo (da folha: 'andar'|'correr'|'pulo'|'parado'), quadro (quadro de andar), respira, gingado (NPC de 1 quadro),
//       emocao, vx, vy (opcionais), fator (0 = nao mexe nesse tipo de folha) }
// devolve null (desenha o quadro puro) ou { cabX, cabY (deslocamento da cabeca), tron, est, rabo: [ponta, resto], corpo, v }
function movimentoVivo(e, d) {
  const v = e.viv || (e.viv = novoViv(e.id));
  const agora = (typeof performance !== 'undefined' && performance.now ? performance.now() : 0) / 1000;
  const dt = v.t < 0 ? 0 : limitarViv(agora - v.t, 0, 0.1);
  v.t = agora; v.acum += dt;
  if (v.x === null) { v.x = d.x; v.y = d.y; }
  const vxCru = d.vx !== undefined ? d.vx : dt > 0 ? (d.x - v.x) / dt : 0, vyCru = d.vy !== undefined ? d.vy : dt > 0 ? (d.y - v.y) / dt : 0;
  const andou = Math.abs(d.x - v.x);
  v.x = d.x; v.y = d.y;
  if (dt > 0) {
    const k = Math.min(1, dt * 16);
    v.vx += (limitarViv(vxCru, -400, 400) - v.vx) * k; v.vy += (limitarViv(vyCru, -700, 700) - v.vy) * k;
    // decolar e pousar: um tranco na cabeca e no tronco, proporcional a velocidade da queda
    if (d.temPulo) { if (v.noChao !== !!d.noChao) v.cabY = v.cabYV = v.est = v.estV = 0; }   // a folha de pulo ja faz o agachar e o pouso
    else {
      if (v.noChao && !d.noChao && vyCru < -30) { v.cabYV -= 45; v.estV += 26; }
      if (!v.noChao && d.noChao) { const imp = limitarViv(v.vyAr / 260, 0, 1); v.cabYV += 30 + 80 * imp; v.estV -= 24 + 70 * imp; }
    }
    if (!d.noChao) v.vyAr = Math.max(v.vyAr, vyCru);
    if (d.noChao) v.vyAr = 0;
    // virar pro outro lado: a cabeca balanca pro lado novo
    if (v.olha && d.olha && v.olha !== d.olha) { v.cabXV += d.olha * 34; v.incV += d.olha * 10; }
    v.noChao = !!d.noChao; v.olha = d.olha || v.olha;
    // andar: fase do passo (uma volta = passo duplo). Folha com quadros: sai do quadro; sprite de um quadro so (gingado): da distancia andada
    const andando = d.tipo === 'andar' && Math.abs(v.vx) > 6 && d.noChao;
    if (andando && d.gingado) { v.dist += andou; v.passo = v.dist / 9 * Math.PI; }
    else if (andando && d.quadro !== undefined) {
      v.passo = d.quadro * Math.PI / 2;
      if (v.qAnt !== d.quadro) { if (d.quadro % 4 === 0) { v.cabYV += 30; v.estV -= 10; } v.qAnt = d.quadro; }   // pe bateu no chao: a cabeca quica na mola
    }
    v.lurch = andando ? Math.sin(v.passo + 0.6) * 0.9 : v.lurch * 0.8;   // o tronco balanca de lado a lado com os passos
    const incAlvo = limitarViv(v.vx / 90, -1.6, 1.6) * (andando ? 0.8 : 1.15);   // px no topo da cabeca: empurra pra onde anda
    molaPx(v, 'inc', incAlvo, 90, 12, dt);
    molaPx(v, 'cabX', incAlvo * 0.7, 140, 9, dt);
    molaPx(v, 'cabY', 0, 260, 15, dt);
    let estAlvo = 0;
    if (!d.noChao) estAlvo = v.vy < -40 ? 2 : v.vy > 60 ? 1.2 : 0.6;
    else if (d.respira && Math.abs(v.vx) < 4) estAlvo = 0.5 + 0.5 * Math.sin(agora * 2.3 + v.fase);   // peito sobe e desce, 0 a 1 px
    else if (andando && d.gingado) estAlvo = 1.1 * Math.abs(Math.sin(v.passo));   // sobe a cada passada (gingado do NPC sem folha de andar)
    molaPx(v, 'est', estAlvo, 300, 17, dt);
    v.cabX = limitarViv(v.cabX, -4, 4); v.cabY = limitarViv(v.cabY, -3, 4); v.est = limitarViv(v.est, -3, 3);
    // rabo: a fase anda mais rapido quanto mais rapido ele se mexe; triste/assustado nao abana
    const parado = Math.abs(v.vx) < 6 && d.noChao;
    const quieto = ['triste', 'assustado', 'panico', 'chorando'].includes(d.emocao);
    if (andando && !quieto) v.rabo = v.passo;   // andando o rabo abana no ritmo dos passos
    else v.rabo += dt * (quieto ? 0.4 : (parado ? 1.6 : 5.5) * (d.emocao === 'feliz' ? 1.5 : 1));
    v.quieto = quieto;
  } else { v.noChao = !!d.noChao; v.olha = d.olha || v.olha; }
  if (v.acum < 0.05) return null;   // nasceu agora (ou o relogio nao anda): desenha o quadro puro
  const corpo = corpoDe(e.id), ampRabo = v.quieto ? 0 : 1.3;
  const f = d.fator === undefined ? 1 : d.fator;   // 0 = quadro puro (correr e pulo com folha ja estao bons, o LM aprovou); 1 = efeito inteiro
  const cab = [Math.round(v.cabX * f), Math.round(v.cabY * f)], tron = Math.round((v.inc * 0.5 + v.lurch) * f), est = Math.round(v.est * f);
  const rabo = corpo.cauda && f ? [Math.round(ampRabo * Math.sin(v.rabo)), 0] : [0, 0];   // so a ponta abana (a emenda com o resto continua inteira)
  if (!cab[0] && !cab[1] && !tron && !est && !rabo[0] && !rabo[1]) return null;
  return { cabX: cab[0], cabY: cab[1] - est, tron, est, rabo, corpo, v };   // cabX/cabY: onde foi a cabeca (a cara vai junto)
}

// monta o quadro fatiado no canvas cv (QL+2*PAD x QA+2*PAD) a partir da folha "fonte" (sprite ou borda de luz), quadro q
function comporFatiado(cv, fonte, q, olha, V) {
  const g = cv.getContext('2d'), c = V.corpo, H1 = c.cabeca, H2 = c.tronco, hT = H2 - H1, P = PAD_VIVO, E = V.est;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cv.width, cv.height);
  g.drawImage(fonte, q * QL, H2, QL, QA - H2, P, P + H2, QL, QA - H2);                         // pes: ficam onde estao
  g.drawImage(fonte, q * QL, H1, QL, hT, P + V.tron, P + H2 - (hT + E), QL, hT + E);           // tronco: estica ou achata
  const alta = V.dor && c.caudaAlta, yCab = P + H2 - (hT + E) - H1 + (V.cabY + E);
  if (alta) {   // cabeca curvada de dor: a ponta do rabo que sobe ate o rosto (Rilley) fica com o corpo, nao com a cabeca
    g.drawImage(fonte, q * QL, 0, QL, alta[0][1], P + V.cabX, yCab, QL, alta[0][1]);
    alta.forEach(([x1, y0], i) => {   // em faixas: mais embaixo a ponta do rabo e mais larga
      const y1 = Math.min(H1, i + 1 < alta.length ? alta[i + 1][1] : H1), h = y1 - y0, l = QL - x1 - 1, de = olha < 0 ? 0 : x1 + 1, rb = olha < 0 ? QL - 1 - x1 : 0; if (h <= 0) return;
      g.drawImage(fonte, q * QL + rb, y0, x1 + 1, h, P + rb + V.tron, P + H2 - (hT + E) - H1 + y0, x1 + 1, h);
      g.drawImage(fonte, q * QL + de, y0, l, h, P + de + V.cabX, yCab + y0, l, h);
    });
  } else g.drawImage(fonte, q * QL, 0, QL, H1, P + V.cabX, yCab, QL, H1);   // cabeca: mola
  if (c.cauda && (V.rabo[0] || V.rabo[1])) {   // rabo: a ponta se mexe 1 px
    const [x0, x1, y0, y1, modo] = c.cauda, a = olha < 0 ? QL - 1 - x1 : x0, b = olha < 0 ? QL - 1 - x0 : x1, w = b - a + 1, h = y1 - y0 + 1;
    g.clearRect(P + a + V.tron, P + y0, w, h);   // o rabo ja foi desenhado junto com o tronco: apaga onde ele caiu
    if (modo === 'h') {   // rabo em pe (a Rilley): a ponta, que e a parte de cima, balanca pro lado
      const ponta = Math.max(1, Math.round(h * 0.5));
      g.drawImage(fonte, q * QL + a, y0 + ponta, w, h - ponta, P + a + V.tron, P + y0 + ponta, w, h - ponta);
      g.drawImage(fonte, q * QL + a, y0, w, ponta, P + a + V.tron + V.rabo[0], P + y0, w, ponta);
    } else {              // rabo deitado: a ponta, que e a parte de tras, sobe e desce
      const ponta = Math.max(1, Math.round(w * 0.55)), pa = olha < 0 ? b - ponta + 1 : a, ma = olha < 0 ? a : a + ponta, mw = w - ponta;
      g.drawImage(fonte, q * QL + ma, y0, mw, h, P + ma + V.tron, P + y0, mw, h);
      g.drawImage(fonte, q * QL + pa, y0, ponta, h, P + pa + V.tron, P + y0 + V.rabo[0], ponta, h);
    }
  }
}
// a pose que ja esta montada nessa folhinha e a mesma? So vale nas cenas: fora delas a folha do corpo muda por dentro (sangue, curativo)
function mesmaPose(cv, fonte, chave) {
  if (!cenaAtiva()) { cv.pose = null; return false; }
  if (cv.pose === chave && cv.fonte === fonte) return true; cv.pose = chave; cv.fonte = fonte; return false;
}
const chavePose = (q, olha, V) => q + '|' + olha + '|' + V.cabX + '|' + V.cabY + '|' + V.tron + '|' + V.est + '|' + V.rabo[0] + '|' + V.rabo[1] + '|' + (V.dor ? 1 : 0);
function canvasVivo(V, chave) {
  const e = V.v;
  if (!e[chave]) e[chave] = novoCanvas(QL + PAD_VIVO * 2, QA + PAD_VIVO * 2);
  return e[chave];
}
// desenha o quadro q da folha img em (dx, dy) como o desenho normal faria, mas com o movimento de V (V = null: quadro puro)
function desenharVivo(c, img, q, dx, dy, V, olha) {
  if (!V) { c.drawImage(img, q * QL, 0, QL, QA, dx, dy, QL, QA); return; }
  const cv = canvasVivo(V, 'cv');
  if (!mesmaPose(cv, img, chavePose(q, olha, V))) comporFatiado(cv, img, q, olha, V);
  c.drawImage(cv, dx - PAD_VIVO, dy - PAD_VIVO);
}
// a borda de luz (sistemas/luz.js) passa pela mesma fatia, pra nao ficar fora do corpo
function desenharVivoBorda(c, f, q, dx, dy, V, olha) {
  if (!V) { c.drawImage(f, q * QL, 0, QL, QA, dx, dy, QL, QA); return; }
  const cv = canvasVivo(V, 'cvB');
  if (!mesmaPose(cv, f, chavePose(q, olha, V))) comporFatiado(cv, f, q, olha, V);
  c.drawImage(cv, dx - PAD_VIVO, dy - PAD_VIVO);
}

// ---------- quem chama ----------
// panico: a cabeca inteira (olhos, orelhas, boca) vai 1 px pro lado e volta (tremorPanico, sistemas/rostos.js). O corpo e os pes ficam
function comArrepio(e, V) {
  const t = tremorPanico(e.id); if (!t) return V;
  if (V) return Object.assign({}, V, { cabX: V.cabX + t });
  return { cabX: t, cabY: 0, tron: 0, est: 0, rabo: [0, 0], corpo: corpoDe(e.id), v: e.viv || (e.viv = novoViv(e.id)) };
}
// personagem da fase (desenho.js). tipo = tipo da folha: no pulo a folha ja tem quadro de agachar/esticar, entao o tronco mexe menos.
function vivoPers(e, tipo) {
  const sd = typeof saude !== 'undefined' ? saude[e.id] : null;   // sistemas/dor.js
  if ((sd && sd.morto > 0) || e.pegando || tipo === 'pegar' || POSES_MAL[tipo] || (typeof poseAgarrao === 'function' && poseAgarrao(e))) return null;
  const V = movimentoVivo(e, { temPulo: !!DEF_PERS[e.id].pulo, x: e.x + e.w / 2, y: e.y + e.h, vx: e.vx, vy: e.vy, noChao: e.noChao, olha: e.olha, anim: e.anim, emocao: e.emocao, tipo, quadro: e.quadro, fator: tipo === 'pulo' || tipo === 'correr' ? 0 : 1 });
  return comArrepio(e, V);
}
// ator de cena (cenarios.js). pulo = quanto ele esta no ar agora (px, o pulinho do susto e do grito)
function vivoAtor(a, d, tipo, pulo) {
  if (a.silhueta || a.sentado || tipo === 'pegar' || a.oculto) return null;
  return movimentoVivo(a, { x: a.x, y: -pulo, noChao: !(pulo > 0), olha: a.olha, anim: a.anim, emocao: a.emocao, respira: d.quadrosParado === 1,
    tipo, quadro: a.quadro, gingado: !!d.desliza, fator: tipo === 'correr' ? 0 : 1 });
}
