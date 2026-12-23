// FISICA: gravidade, pulo, colisao com os blocos e animacao de andar e correr.
// Os numeros ficam em dados/fisica.json.

// ---------- fisica (px e segundos) ----------
const FIS = DADOS.fisica;

const G = 2 * FIS.alturaPulo / (FIS.tempoSubida * FIS.tempoSubida);
const V0 = 2 * FIS.alturaPulo / FIS.tempoSubida;

// ---------- fisica ----------
function moverX(e, dx) {
  if (!dx) return;
  e.x += dx;
  const y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 0.001) / T);
  if (dx > 0) {
    const tx = Math.floor((e.x + e.w - 0.001) / T);
    for (let ty = y0; ty <= y1; ty++) if (solido(tx, ty)) { e.x = tx * T - e.w; e.vx = 0; break; }
  } else {
    const tx = Math.floor(e.x / T);
    for (let ty = y0; ty <= y1; ty++) if (solido(tx, ty)) { e.x = (tx + 1) * T; e.vx = 0; break; }
  }
}
function moverY(e, dy) {
  e.noChao = false;
  if (!dy) return;
  e.y += dy;
  const x0 = Math.floor(e.x / T), x1 = Math.floor((e.x + e.w - 0.001) / T);
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.001) / T);
    for (let tx = x0; tx <= x1; tx++) if (solido(tx, ty)) { e.y = ty * T - e.h; e.vy = 0; e.noChao = true; break; }
  } else {
    const ty = Math.floor(e.y / T);
    for (let tx = x0; tx <= x1; tx++) if (solido(tx, ty)) { e.y = (ty + 1) * T; e.vy = 0; break; }
  }
}

// quem joga quer sair do que esta fazendo? Andar ou pular acaba com qualquer coisa que nao seja luta: o controle nunca fica preso. A direcao que ja
// vinha apertada quando a coisa comecou so conta depois de solta (ou de um instante), senao nada comecaria andando
function querSair(o) { if (!ent.dir && !ent.pulo) { o.solto = true; return false; } return !!o.solto || o.t > 0.35; }
function passoPers(e, dt, controlado) {
  const livre = controlado && !dialogo.ativo && !e.pegando && !presoPorZumbi(e) && !(e.acao && e.acao.trava);   // pegando item ou agarrado por zumbi: fica parado
  const dir = livre ? ent.dir : 0;
  const segura = livre ? ent.pulo : false;
  const estavaNoChao = e.noChao;
  // correr: Shift ou botao Correr. So muda o limite de velocidade; a animacao segue a velocidade.
  // ferida na perna tira o correr e deixa mais lento; adrenalina deixa mais rapido (sistemas/ferimento.js)
  const lim = (livre && ent.correr && podeCorrer(e) ? FIS.velCorrer : FIS.velMax) * multVel(e);

  // andar / correr
  if (dir !== 0) {
    e.olha = dir;
    const virando = e.vx !== 0 && Math.sign(e.vx) !== dir;
    const a = estavaNoChao ? (virando ? FIS.virada : FIS.acelChao) : (virando ? FIS.acelAr * 1.4 : FIS.acelAr);
    const vel = Math.abs(e.vx);
    e.vx += dir * a * dt;
    // passou do limite: no chao freia ate o limite (soltou o correr), no ar guarda o embalo do pulo
    if (Math.abs(e.vx) > lim) e.vx = Math.sign(e.vx) * (estavaNoChao ? Math.max(lim, vel - FIS.freioChao * dt) : Math.max(lim, vel));
  } else {
    const d = (estavaNoChao ? FIS.freioChao : FIS.freioAr) * dt;
    e.vx = Math.abs(e.vx) <= d ? 0 : e.vx - Math.sign(e.vx) * d;
  }

  // pulo: coyote + buffer
  e.coyote = estavaNoChao ? FIS.coyote : Math.max(0, e.coyote - dt);
  e.buffer = Math.max(0, e.buffer - dt);
  if (controlado && ent.pedido) { if (livre) e.buffer = FIS.buffer; ent.pedido = false; }
  if (e.buffer > 0 && (estavaNoChao || e.coyote > 0)) {
    e.vy = -V0 * Math.sqrt(multPulo(e)); e.coyote = 0; e.buffer = 0; e.tPulo = 0;
    evento('pulou', { x: Math.round(e.x + e.w / 2), blocoX: Math.floor((e.x + e.w / 2) / T) });
    poeira(e.x + e.w / 2, e.y + e.h, 4, 20);
    if (controlado) { som('pulo'); gastarFolego(e, FL.pulo); }   // sistemas/sobrevivencia.js
  }

  // gravidade
  let g = G;
  if (e.vy < 0) { if (!segura) g *= FIS.multCorte; }
  else g *= FIS.multQueda;
  if (segura && !estavaNoChao && Math.abs(e.vy) < FIS.faixaTopo) g *= FIS.multTopo;
  e.vy = Math.min(FIS.quedaMax, e.vy + g * dt);

  // altura da queda: guarda o ponto mais alto desde que saiu do chao (teleporte nao conta)
  if (e.yTopo === undefined || Math.abs(e.y - e.yAnt) > 24) e.yTopo = e.y;
  const vyAntes = e.vy;
  moverX(e, e.vx * dt);
  moverY(e, e.vy * dt);

  e.tPulo += dt; e.tPouso = Math.max(0, e.tPouso - dt);
  e.yTopo = Math.min(e.yTopo, e.y);
  if (e.noChao) { if (!estavaNoChao) pousou(e, e.y - e.yTopo); e.yTopo = e.y; e.gritouQueda = false; }   // sistemas/acoes.js
  if (e.noChao && !estavaNoChao) {
    if (vyAntes > 60) e.tPouso = TEMPO_POUSO;   // quadro de pousar (agachadinho)
    if (vyAntes > 180) poeira(e.x + e.w / 2, e.y + e.h, vyAntes > 320 ? 6 : 4, 30);
    if (controlado && vyAntes > 60) som('aterrissar', { forca: Math.round(vyAntes) });
    if (controlado && vyAntes > 60) evento('aterrissou', { blocoX: Math.floor((e.x + e.w / 2) / T), blocoY: Math.floor((e.y + e.h) / T) });
  }
  if (e.noChao) {
    const ty = Math.floor((e.y + e.h + 1) / T);
    if (solido(Math.floor(e.x / T), ty) && solido(Math.floor((e.x + e.w - 0.001) / T), ty)) e.seguro = { x: e.x, y: e.y };
  }

  // caiu no buraco: volta pro ultimo lugar seguro
  if (e.y > ALT + 80) {
    if (controlado) evento('caiu_no_buraco', { blocoX: Math.floor((e.x + e.w / 2) / T) });
    e.x = e.seguro.x; e.y = e.seguro.y; e.vx = 0; e.vy = 0; e.pisca = 1.0; e.noChao = false; e.yTopo = e.y;
  }
  e.yAnt = e.y;
  e.pisca = Math.max(0, e.pisca - dt);

  // animacao
  const antes = e.anim;
  if (!e.noChao) e.anim = e.vy < 0 ? 'pulo' : 'queda';
  else if (Math.abs(e.vx) > FIS.velMax + 5) e.anim = 'correr';   // mais rapido que andar = correndo
  else if (Math.abs(e.vx) > 4) e.anim = 'andar';
  else e.anim = 'parado';
  if (e.anim === 'andar' || e.anim === 'correr') {
    const d = DEF_PERS[e.id], correndo = e.anim === 'correr';
    const passo = correndo ? FIS.pxPorQuadroCorrer : FIS.pxPorQuadro;
    const nQ = correndo && d.correr ? d.quadrosCorrer : d.quadrosAndar;
    if (antes !== e.anim) { e.quadro = antes === 'parado' ? 1 : e.quadro % nQ; e.dist = passo * 0.5; }
    e.dist += Math.abs(e.vx) * dt;
    while (e.dist >= passo) { e.dist -= passo; e.quadro = (e.quadro + 1) % nQ; if (controlado && (e.quadro === 1 || e.quadro === 5)) som('passo', { personagem: e.id }); }
  }
  if (e.anim === 'parado') { if (antes !== 'parado') e.tParado = 0; e.tParado += dt; }
}
