// FERIMENTO: vida, feridas por parte do corpo, sangramento, reacao na cara (com variacao) e adrenalina.
// Numeros em dados/zumbis.json (dano, efeitos, reacao). Quem machuca: sistemas/zumbis.js. A dor na camera: sistemas/dor.js.
// Braco machucado: mira treme e pegar item fica lento. Perna: manca, sem correr, pulo menor. Tronco, ombro e pescoco: vida e sangue.

const ZD = DADOS.zumbis;
const saude = {};   // id do personagem -> { vida, feridas, infectado, ... }
// onde fica cada parte no quadro de pe de 52x64 olhando pra direita (reserva: o lugar certo de cada quadro vem de sistemas/corpo_mapa.js)
const POS_PARTE = { braco: [32, 42], ombro: [31, 39], pescoco: [28, 37], tronco: [25, 45], perna: [23, 53] };

function saudeDe(e) {
  return saude[e.id] || (saude[e.id] = { vida: ZD.dano.vida, feridas: [], infectado: false, infeccao: null, tSemDano: 99,
    adrenalina: 0, cansado: 0, reacaoT: 0, reacao: null, emocaoAntes: 'neutro', morto: 0, causa: '', agarrado: null, gotejo: 0 });
}
function temFerida(e, parte) { const s = saude[e.id]; return !!s && s.feridas.some(f => f.parte === parte); }
function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }

// tipo: arranhao | mordida | mordidaSemBraco. dir: de que lado veio (-1 esquerda, 1 direita)
function machucar(e, tipo, dir, opts) {
  opts = opts || {};
  const s = saudeDe(e), d = ZD.dano[tipo];
  if (!d || s.morto > 0) return null;
  const parte = opts.parte || sorteia(d.partes);
  const doJogo = tipo === 'pancada' || tipo === 'chumbo_amigo';   // queda e parceiro nao mudam com a dificuldade
  let dano = Math.round(d.dano * (opts.mult || 1) * (doJogo ? 1 : DIF().dano) * (ZD.dano.multParte[parte] || 1));
  if (!doJogo && s.vida >= ZD.dano.golpeFatal) dano = Math.min(dano, Math.floor(s.vida - ZD.dano.sobraVida));   // ninguem cai de uma vez, sem aviso
  s.vida = Math.max(opts.naoMata ? 1 : 0, s.vida - dano); s.tSemDano = 0;
  const f = { parte, tipo, t: 0, cura: d.cura, curativo: false, dps: d.sangra[0], ate: d.sangra[1] === null ? 1e9 : d.sangra[1], ox: Math.round(Math.random() * 3 - 1), oy: Math.round(Math.random() * 3 - 1) };
  s.feridas.push(f); s.ultimo = { tipo, parte };   // pro cartao de morte (motor/morte.js)
  if (s.feridas.length > 8) {   // sai a menos grave: com curativo, depois a que nao sangra, depois a mais velha (a do braco arrancado nunca)
    const i = [q => q.curativo, q => !sangrandoF(q), q => !q.eterna].map(t => s.feridas.findIndex(t)).find(n => n >= 0);
    s.feridas.splice(i, 1);
  }
  pararCurativo(e, 'machucado');
  const mordida = tipo === 'mordida' || tipo === 'mordidaSemBraco', pancada = tipo === 'pancada' || tipo === 'atropelo' || tipo === 'queimadura';
  sortearInfeccao(e, tipo, f);   // escondida: nada no estado nem nos eventos (sistemas/sobrevivencia.js)
  if (s.adrenalina <= 0) { s.adrenalina = ZD.reacao.adrenalina.dura; s.cansado = 0; }
  reagir(e, { mordida, parte });
  const p = posFerida(e, f);
  if (!pancada) jorrarSangue(p.x, p.y, mordida ? 26 : 12, dir || -e.olha, mordida ? 1.4 : 1);
  evento('ferido', { quem: e.id, tipo, parte, dano, vida: s.vida });
  if (!pancada) som(mordida ? 'mordida' : 'arranhao', { parte });
  if (tipo !== 'arranhao' && tipo !== 'queimadura' && s.vida > 0) gritar(e);
  if (!pancada && !opts.semAcao) iniciarAcao(e, mordida ? 'mordida' : tipo === 'chumbo_amigo' ? 'tiro' : 'golpe', { dir: dir || -e.olha });
  if (e === pers[atual]) dorGolpe(dir || -e.olha, mordida);
  if (s.vida <= 0) morrerPers(e, mordida ? 'mordido ate morrer' : tipo === 'pancada' ? 'caiu de muito alto' : tipo === 'queimadura' ? 'queimou' : 'ferimentos');
  return f;
}

// grito de dor (ou de morte) com a voz do bicho de cada um: ganido de cachorro, berro de gato; femea mais aguda (dados/personagens.json vozDor)
function gritar(e, morte) {
  const voz = (DADOS.personagens.vozDor || {})[e.id] || 'cachorro';
  som((morte ? 'grito_morte_' : 'grito_dor_') + voz, { quem: e.id });
}

// cara de dor com variacao: cada um tem uma tendencia, a situacao puxa pra um lado
function reagir(e, sit) {
  const R = ZD.reacao, s = saudeDe(e);
  let p = R.assustado[e.id] == null ? 0.5 : R.assustado[e.id];
  if (sit.mordida) p += R.situacao.mordida;
  if (sit.parte === 'pescoco') p += R.situacao.pescoco;
  if (s.vida < 40) p += R.situacao.vidaBaixa;
  if (sit.agarrado) p += R.situacao.agarrado;
  if (sit.escapou) p += R.situacao.escapou;
  const em = Math.random() < Math.max(0.05, Math.min(0.95, p)) ? 'assustado' : 'bravo';
  if (s.reacaoT <= 0) s.emocaoAntes = e.emocao || 'neutro';
  s.reacao = em; s.reacaoT = R.duracao;
  mudarEmocao(e.id, em, 'ferimento');
  return em;
}

function posFerida(e, f) {
  const [folha, q, dy, V] = e.quadroAgora || [], C = folha && campoDe(folha, q), a = C && ancoraFerida(C, f);   // no quadro de agora (sistemas/corpo_mapa.js)
  if (a) {
    const fx = (e.olha > 0 ? a[0] : C.w - 1 - a[0]) - (C.w - QL) / 2 + (V ? V.tron : 0), fy = a[1] + dy;
    return { x: e.x + e.w / 2 - QL / 2 + fx, y: e.y + e.h - 63 + fy, fx, fy };
  }
  const pp = POS_PARTE[f.parte] || POS_PARTE.tronco;
  const fx = e.olha > 0 ? pp[0] + f.ox : QL - 1 - pp[0] - f.ox;
  return { x: e.x + e.w / 2 - QL / 2 + fx, y: e.y + e.h - 63 + pp[1] + f.oy, fx, fy: pp[1] + f.oy };
}

function morrerPers(e, causa) {
  const s = saudeDe(e);
  if (s.morto > 0) return;
  s.morto = ZD.dano.renasceEm; s.causa = causa; s.vida = 0;
  e.vx = 0; e.acao = null;
  // quem estava agarrando fica em cima do corpo comendo (sistemas/zumbis.js)
  if (s.agarrado) { for (const z of s.agarrado.zumbis) if (z.estado === 'agarrando') { z.estado = 'comendo'; z.alvo = e.id; z.bote = 0; } s.agarrado = null; }
  jorrarSangue(e.x + e.w / 2, e.y + e.h - 20, 40, 0, 1.6);
  poca(e.x + e.w / 2, e.y + e.h, 22);
  evento('morreu', { quem: e.id, causa });
  mostrarMorte(e, causa);
  som('morreu');
  if (causa !== 'devorado') gritar(e, true);   // devorado ja gritou quando foi derrubado
}
function renascer(e) {
  const j = DADOS.fase.jogaveis.find(q => q.id === e.id) || DADOS.fase.jogaveis[0];
  e.x = j.col * T + T / 2 - e.w / 2; e.y = j.chao * T - e.h; e.vx = e.vy = 0; e.pisca = 1; e.acao = null; e.respingo = 0;
  soltarAgarrao(e, false); zerarCorpo(e);
  delete saude[e.id];
  mudarEmocao(e.id, 'neutro', 'renasceu');
  evento('renasceu', { quem: e.id });
}

function passoFerimento(dt) {
  passoMoveis(dt);
  const R = ZD.reacao.adrenalina, RG = ZD.dano.regenera;
  const dtF = dialogo.ativo ? 0 : dt;   // na conversa os zumbis param e o sangue tambem
  for (const e of pers) {
    if (e.virou) continue;   // agora e zumbi (sistemas/sobrevivencia.js)
    passoAcao(e, dt, e === pers[atual]);
    if (e.respingo > 0) e.respingo = Math.max(0, e.respingo - dt / 45);   // o sangue dos outros vai secando
    const s = saude[e.id]; if (!s) continue;
    if (s.morto > 0 && s.morto < 0.35 && chefeAtivo()) continue;   // na luta com chefe quem decide o que vem depois da morte e ele
    if (s.morto > 0) { s.morto -= dt; if (s.morto <= 0) { renascer(e); voltarPerto(e); } continue; }
    s.tSemDano += dt;
    if (s.enjoado > 0) s.enjoado -= dt;
    let aberta = false, pinga = null;
    for (let i = s.feridas.length - 1; i >= 0; i--) {
      const f = s.feridas[i]; f.t += dtF;
      if (!f.curativo) aberta = true; else f.tCura = (f.tCura || 0) + dtF;
      if (sangrandoF(f)) { s.vida -= f.dps * dtF; pinga = pinga || f; }
      if (f.curativo && f.tCura > f.cura) {   // sem curativo nada sara
        s.feridas.splice(i, 1); evento('ferida_curou', { quem: e.id, parte: f.parte }); }
    }
    if (pinga) {
      s.gotejo -= dt;
      if (s.gotejo <= 0) { s.gotejo = 0.18 + Math.random() * 0.25; const p = posFerida(e, pinga); pingarSangue(p.x, p.y); }
    }
    // a vida so volta descansando: parado, sem ferida aberta
    s.descanso = e.anim === 'parado' && !aberta && !s.agarrado && !e.pego ? (s.descanso || 0) + dtF : 0;
    if (s.descanso > RG.depoisDe && s.vida < ZD.dano.vida) s.vida = Math.min(ZD.dano.vida, s.vida + RG.porSegundo * dtF);
    if (s.agarrado && s.agarrado.devorando) s.vida = Math.max(1, s.vida);   // a morte vem no fim da cena de ser derrubado
    if (s.vida <= 0) { morrerPers(e, 'sangrou'); continue; }
    if (s.adrenalina > 0) { s.adrenalina -= dt; if (s.adrenalina <= 0) { s.cansado = R.cansadoDura; evento('adrenalina_acabou', { quem: e.id }); } }
    else if (s.cansado > 0) s.cansado -= dt;
    if (s.reacaoT > 0) {
      s.reacaoT -= dt;
      if (s.reacaoT <= 0 && !s.agarrado && (e.emocao || 'neutro') === s.reacao) mudarEmocao(e.id, s.emocaoAntes || 'neutro', 'passou_a_dor');
    }
  }
}

// ---- o que a ferida muda no movimento (a fisica pergunta aqui) ----
function presoPorZumbi(e) { const s = saude[e.id]; return !!(s && (s.agarrado || s.morto > 0)); }
function multVel(e) {
  const s = saude[e.id]; if (!s) return 1;
  const A = ZD.reacao.adrenalina;
  if (s.adrenalina > 0) return A.vel;
  let m = 1;
  if (temFerida(e, 'perna')) m *= semCuidado(e, 'perna') ? ZD.efeitos.perna.vel : ZD.efeitos.perna.velCurativo;
  if (s.cansado > 0) m *= A.cansadoVel;
  if (s.enjoado > 0) m *= 0.6;   // vomito na cara
  return m;
}
function podeCorrer(e) { const s = saude[e.id]; return !e.semAr && !(s && s.adrenalina <= 0 && temFerida(e, 'perna')); }
function multPulo(e) { const s = saude[e.id]; return s && s.adrenalina <= 0 && temFerida(e, 'perna') ? ZD.efeitos.perna.pulo : 1; }
function tremidaMira(e) { return tremidaInfeccao(e) + (!temFerida(e, 'braco') ? 0 : semCuidado(e, 'braco') ? ZD.efeitos.braco.tremidaMira : ZD.efeitos.braco.tremidaCurativo); }
function multPegar(e) { return saude[e.id] && temFerida(e, 'braco') ? ZD.efeitos.braco.pegarMaisLento : 1; }

function estadoSaude() {
  const out = {};
  for (const e of pers) {
    const s = saude[e.id];
    if (!s) { out[e.nome] = { vida: ZD.dano.vida, feridas: [], virou: !!e.virou, corpo: estadoCorpo(e) }; continue; }
    out[e.nome] = {
      vida: Math.round(s.vida), morto: s.morto > 0, causaMorte: s.morto > 0 ? s.causa : undefined,
      feridas: s.feridas.map(f => ({ parte: f.parte, tipo: f.tipo, sangrando: sangrandoF(f), curativo: !!f.curativo, ha: Math.round(f.t) })), semBraco: !!s.semBraco,
      corpo: estadoCorpo(e), agarrado: !!s.agarrado,
      adrenalina: s.adrenalina > 0 ? +s.adrenalina.toFixed(1) : 0, cansado: s.cansado > 0,
      reacao: s.reacaoT > 0 ? s.reacao : null,
      efeitos: { manca: temFerida(e, 'perna') && s.adrenalina <= 0, miraTreme: temFerida(e, 'braco'), podeCorrer: podeCorrer(e) }
    };
  }
  return out;
}
