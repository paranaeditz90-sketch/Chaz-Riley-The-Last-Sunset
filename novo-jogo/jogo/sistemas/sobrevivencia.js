// SOBREVIVENCIA: o que faz o jogador se preocupar (pedido do LM: machucar nao pode ser so um vermelho na tela).
//   - nada sara sozinho: ferida funda sangra ate por curativo; a vida so volta descansando (as feridas em si: sistemas/ferimento.js)
//   - curativo: uns 3 s parado e vulneravel; so gasta da mochila (sistemas/inventario.js) quando termina
//   - folego: correr, pular, golpear, empurrar e ser agarrado cansam; zerou = sem ar ate recuperar
//   - infeccao escondida: mordida e arranhao podem infectar; NUNCA contar pro jogador (nem no botao Estado), so o corpo da sinais
//   - quem chega no fim da infeccao vira zumbi (com o proprio desenho, esverdeado) e ataca o grupo ate ser morto
//   - o corpo mostra "nao to bem": manca, dor, exausto, fazendo curativo (folhas <id>_manca.png etc., opcionais)
// Numeros em dados/zumbis.json (sobrevivencia). So roda na fase: cena com roteiro nao passa por aqui.
// Pra tela (motor/interface.js): podeCurar, comecarCurativo, curarAtual, estadoCorpo, darFolego, proximoJogavel.

const SV = ZD.sobrevivencia, FL = SV.folego;
let dificuldade = SV.dificuldade;
function mudarDificuldade(d) { if (!(d in SV.infeccao.chance)) return false; dificuldade = d; return true; }
const limitar01 = v => Math.max(0, Math.min(1, v));

// ---------- feridas: o que ainda precisa de cuidado ----------
// f.eterna = braco arrancado: curativo nao segura (a pessoa sangra ate morrer)
function sangrandoF(f) { return !f.curativo && f.dps > 0 && f.t < f.ate; }
function semCuidado(e, parte) { const s = saude[e.id]; return !!s && s.feridas.some(f => !f.curativo && (!parte || f.parte === parte)); }
function sangrando(e) { const s = saude[e.id]; return !!s && s.feridas.some(sangrandoF); }
function feridaEterna(s, tipo) { s.feridas.push({ parte: 'ombro', tipo, t: 0, cura: 1e9, dps: AG.sangriaSemBraco, ate: 1e9, ox: -4, oy: 0, eterna: true }); }
// sem folego ou com o braco machucado sem cuidado: o primeiro empurrao falha e o zumbi morde (sistemas/zumbis.js e bote.js)
function fraco(e) { const s = saude[e.id]; return !!e.semAr || !!(s && s.semBraco) || semCuidado(e, 'braco'); }

// ---------- texto curto em cima da cabeca ----------
function avisarEm(e, texto) { e.aviso = { texto, t: 0 }; }

// ---------- folego ----------
function folegoDe(e) { return e.folego === undefined ? folegoMax(e) : e.folego; }
function faseInfeccao(e) {   // 0 nada, 1 calafrio, 2 febre, 3 agressivo
  const s = saude[e.id], i = s && s.infeccao; if (!i) return 0;
  let n = 0; for (const lim of SV.infeccao.fases) if (i.k >= lim) n++;
  return n;
}
function folegoMax(e) { return FL.max * FL.multInfeccao[faseInfeccao(e)]; }
function gastarFolego(e, n) {
  e.folego = Math.max(0, folegoDe(e) - n); e.tFolego = 0;
  if (e.folego <= 0 && !e.semAr) { e.semAr = true; e.tOfega = 0; evento('sem_folego', { quem: e.id }); }
}
function darFolego(e, n) {   // descansar, comer e beber (sistemas/inventario.js)
  e.folego = Math.max(0, Math.min(folegoMax(e), folegoDe(e) + n));
  if (e.semAr && e.folego >= FL.voltaEm) e.semAr = false;
  return e.folego;
}
function passoFolego(e, dt, controlado) {
  const s = saude[e.id];
  e.tFolego = (e.tFolego || 0) + dt;
  if ((s && s.agarrado) || e.pego) gastarFolego(e, FL.agarrado * dt);
  else if (controlado && e.noChao && ent.correr && ent.dir && Math.abs(e.vx) > FIS.velMax && podeCorrer(e)) gastarFolego(e, FL.correr * dt);
  else if (e.noChao && e.tFolego > FL.espera) darFolego(e, (Math.abs(e.vx) > 5 ? FL.recuperaAndando : FL.recuperaParado) * dt);
  if (e.folego > folegoMax(e)) e.folego = folegoMax(e);
  // quis correr e nao deu: diz por que (antes parecia defeito do jogo)
  const barrado = controlado && ent.correr && ent.dir !== 0 && !podeCorrer(e) && !presoPorZumbi(e) && !e.pego;
  e.tBarrado = barrado ? (e.tBarrado === undefined ? FL.avisoCada : e.tBarrado + dt) : undefined;
  if (barrado && e.tBarrado >= FL.avisoCada) { e.tBarrado = 0; avisarEm(e, e.semAr ? 'sem fôlego' : 'a perna não deixa'); }
}

// ---------- curativo ----------
// a parte do corpo que mais precisa: primeiro a que mais sangra, depois perna e braco. Um curativo cobre a parte toda
function feridasDaVez(e) {
  const s = saude[e.id]; if (!s || s.morto > 0 || e.virou) return [];
  let melhor = null, mp = 0;
  for (const p in POS_PARTE) {
    let n = p === 'perna' ? 0.5 : p === 'braco' ? 0.4 : 0, tem = false;
    for (const f of s.feridas) if (f.parte === p && !f.curativo && !f.eterna) { tem = true; n += sangrandoF(f) ? 10 + f.dps * 10 : 1; }
    if (tem && n > mp) { mp = n; melhor = p; }
  }
  return melhor ? abertasEm(s, melhor) : [];
}
function abertasEm(s, parte) { return s.feridas.filter(f => f.parte === parte && !f.curativo && !f.eterna); }
function podeCurar(e) { return feridasDaVez(e).length > 0; }
function comecarCurativo(e) {
  const s = saude[e.id];
  if (cenaAtiva() || dialogo.ativo || e.curando || !podeCurar(e) || mochilaConta(e, 'curativo') < 1) return false;
  if (!e.noChao || e.pego || s.agarrado || e.pegando || e.comendo || (e.acao && e.acao.trava) || (e === pers[atual] && ent.dir !== 0)) return false;
  e.vx = 0; e.acao = null;
  e.curando = { t: 0, parte: feridasDaVez(e)[0].parte };
  som('mochila'); evento('curativo_comecou', { quem: e.id, parte: e.curando.parte });
  return true;
}
function pararCurativo(e, porque) {
  if (!e.curando) return;
  e.curando = null; evento('curativo_interrompido', { quem: e.id, porque });
}
// quem esta jogando faz um curativo; se nao der, diz por que em cima da cabeca
function curarAtual() {
  const e = pers[atual];
  if (cenaAtiva() || dialogo.ativo || e.curando) return false;
  if (comecarCurativo(e)) return true;
  if (!podeCurar(e) || presoPorZumbi(e) || e.pego) return false;
  avisarEm(e, mochilaConta(e, 'curativo') < 1 ? 'sem curativo' : 'preciso parar primeiro');
  return false;
}
function passoCurativo(e, dt, controlado) {
  const c = e.curando; if (!c) return;
  const s = saude[e.id];
  if (!s || s.morto > 0 || s.agarrado || e.pego) { pararCurativo(e, 'atacado'); return; }
  if (!e.noChao || Math.abs(e.vx) > 8 || e.pegando || e.comendo || dialogo.ativo || (e.acao && e.acao.trava) || (controlado && ent.dir !== 0)) { pararCurativo(e, 'se mexeu'); return; }
  c.t += dt;
  if (c.t < SV.curativo.dura) return;
  e.curando = null;
  const l = abertasEm(s, c.parte);
  if (!l.length || !mochilaGasta(e, 'curativo')) return;
  // mordida fresca e alcool na mochila: limpa tambem (e talvez corte a infeccao; o jogador nao fica sabendo se cortou)
  const fresca = l.some(f => ZD.dano[f.tipo] && ZD.dano[f.tipo].infecta && f.t < SV.curativo.alcoolAte), limpou = fresca && mochilaGasta(e, 'alcool');
  if (limpou && s.infeccao && l.includes(s.infeccao.ferida) && s.infeccao.ferida.t < SV.curativo.alcoolAte && Math.random() < SV.curativo.chanceAlcool) { s.infeccao = null; s.infectado = false; }
  for (const f of l) { f.curativo = true; f.tCura = 0; }
  som('pegar'); evento('curativo_pronto', { quem: e.id, parte: c.parte, alcool: limpou });
}

// ---------- infeccao (escondida) ----------
// chamada quando a mordida, o arranhao ou o vomito pega. f = a ferida (pra saber se o alcool chegou a tempo)
function sortearInfeccao(e, tipo, f) {
  const s = saudeDe(e), peso = SV.infeccao.peso[tipo] || 0;
  if (!peso || s.infeccao || Math.random() >= SV.infeccao.chance[dificuldade] * peso) return false;
  s.infeccao = { k: 0, ferida: f || null, tSinal: 3 }; s.infectado = true;
  return true;
}
function tremidaInfeccao(e) { return faseInfeccao(e) >= 2 ? SV.infeccao.tremidaMira : 0; }
const vozBicho = e => (DADOS.personagens.vozDor || {})[e.id] || 'cachorro';
function passoInfeccao(e, dt) {
  const s = saude[e.id], i = s && s.infeccao; if (!i) return;
  i.k += dt * SV.infeccao.aceleraTeste / SV.infeccao.dura;
  const fase = faseInfeccao(e);
  e.calafrio = Math.max(0, (e.calafrio || 0) - dt);
  if (fase >= 1) {
    i.tSinal -= dt;
    if (i.tSinal <= 0) {
      i.tSinal = SV.infeccao.sinalCada[fase - 1] * (0.7 + Math.random() * 0.6);
      e.calafrio = 0.9; suar(e, 4);
      if (fase >= 3 && !s.agarrado) { mudarEmocao(e.id, 'bravo'); som('esforco_' + vozBicho(e), { quem: e.id }); }
    }
  }
  if (i.k >= 1) virarZumbi(e);
}
// a folha do proprio personagem esverdeada: nome + 'Verde' em imgs e espelho (feita uma vez, na hora que precisa)
function folhaVerde(nome) {
  if (!nome || !imgs[nome]) return null;
  const novo = nome + 'Verde';
  if (!imgs[novo]) for (const l of [imgs, espelho]) {
    const o = l[nome], cv = novoCanvas(o.width, o.height), g = cv.getContext('2d');
    g.drawImage(o, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a9d47c'; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(96,140,62,0.4)'; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(o, 0, 0);
    g.globalCompositeOperation = 'source-over';
    l[novo] = cv;
  }
  return novo;
}
// o proximo que da pra jogar (indice em pers); -1 se todos os outros viraram
function proximoJogavel(de) {
  de = de === undefined ? atual : de;
  for (let k = 1; k < pers.length; k++) { const i = (de + k) % pers.length; if (!pers[i].virou) return i; }
  return -1;
}
function virarZumbi(e) {
  if (e.virou) return;
  soltarAgarrao(e, false); if (e.pego) fimBote(e.pego);
  const col = Math.floor(centro(e) / T), z = novoZumbi({ id: 'virou_' + e.id, col, chao: Math.round((e.y + e.h) / T), olha: e.olha, area: [Math.max(0, col - 6), col + 6] });
  z.x = centro(e) - z.w / 2; z.y = e.y + e.h - z.h; z.virou = e.id;
  z.bracos.frente = z.bracos.tras = 1e9;   // usa o desenho dele inteiro: nao perde braco nem cabeca
  z.v.velPerseguir = SV.infeccao.velVirou; z.estado = 'atordoado'; z.atordoado = 1.6;   // da um instante pro grupo entender
  for (const n of ['parado', 'andar', 'pegar', 'folhaQueda']) folhaVerde(DEF_PERS[e.id][n]);
  folhaVerde((ROSTOS.personagens[e.id] || {}).folha);
  zumbis.push(z);
  gritar(e, true); som('zumbi_gemido', { zumbi: z.id });
  mudarEmocao(e.id, 'neutro'); delete saude[e.id];
  // o corpo dele agora e o zumbi: o personagem espera fora do mapa ate o zumbi morrer
  Object.assign(e, { virou: z, x: -9999, y: -9999, vx: 0, vy: 0, acao: null, pegando: null, comendo: null, curando: null, aviso: null });
  evento('virou_zumbi', { quem: e.id });
  if (pers.every(p => p.virou)) { todosViraram(); return; }
  if (e === pers[atual]) {
    atual = proximoJogavel(); ent.pedido = false; arma.golpe = null; arma.segurando = false; fecharPaineis();
    avisarEm(pers[atual], e.nome + ' virou!');
    evento('trocou_personagem', { agora: pers[atual].nome }); delete naTelaAntes[pers[atual].id];
  }
  atualizarHud();
}
function todosViraram() {
  evento('todos_viraram');
  for (const e of pers) { const i = zumbis.indexOf(e.virou); if (i >= 0) zumbis.splice(i, 1); renascer(e); }
  atualizarHud();
}
// tudo novo (renascer, sistemas/ferimento.js)
function zerarCorpo(e) { Object.assign(e, { virou: null, folego: FL.max, semAr: false, curando: null, aviso: null, calafrio: 0, tBarrado: undefined }); }

// ---------- sinais no corpo: suor, bafo, ofegar ----------
function suar(e, n) {
  for (let i = 0; i < n; i++) parts.push({ x: centro(e) + e.olha * 4 + (Math.random() - 0.5) * 18, y: e.y + e.h - 44 + Math.random() * 10, vx: (Math.random() - 0.5) * 26, vy: -14 - Math.random() * 16, vida: 0.4 + Math.random() * 0.2, cor: '#bfe8ff', s: 1 });
}
function passoSinais(e, dt) {
  if ((e.semAr || folegoDe(e) < FL.voltaEm) && Math.random() < dt * (e.semAr ? 5 : 2)) suar(e, 1);
  if (!e.semAr || presoPorZumbi(e)) return;
  e.tOfega = (e.tOfega || 0) - dt;
  if (e.tOfega <= 0) {   // puxa o ar: som do bicho e bafo saindo da boca
    e.tOfega = 0.9; if (vozBicho(e) !== 'gato') som('ofegar_' + vozBicho(e), { quem: e.id });
    for (let i = 0; i < 3; i++) parts.push({ x: centro(e) + e.olha * (17 + i * 2), y: e.y + e.h - 28 + i % 2, vx: e.olha * (10 + Math.random() * 12), vy: -6 - Math.random() * 5, vida: 0.35 + Math.random() * 0.2, cor: '#eef5f8', s: 2 });
  }
}

function passoSobrevivencia(dt) {
  for (const e of pers) {
    if (e.virou) {   // mataram o zumbi: ele volta a ser jogavel (fase de teste)
      if (!zumbis.includes(e.virou)) { evento('zumbi_do_grupo_morreu', { quem: e.id }); renascer(e); atualizarHud(); }
      continue;
    }
    const eu = e === pers[atual], s = saude[e.id];
    if (e.aviso && (e.aviso.t += dt) > SV.avisoDura) e.aviso = null;
    passoCurativo(e, dt, eu);
    if (s && s.morto > 0) { e.semAr = false; continue; }
    if (dialogo.ativo) continue;   // conversando o tempo do corpo para (os zumbis tambem param)
    e.distManca = (e.distManca || 0) + Math.abs(e.vx) * dt;
    passoFolego(e, dt, eu);
    passoSinais(e, dt);
    passoInfeccao(e, dt);
  }
}

// ---------- a pose do corpo ----------
const POSES_MAL = { manca: 1, dor: 1, cansado: 1, curativo: 1 };   // tipos de folha que ja vem com a cara desenhada: sem fatiar e sem cara por cima
const PASSO_MANCO = 2;   // px por quadro: o pe bom nao patina (ferramentas/desenhar_ferido.py)
const usandoArma = e => e === pers[atual] && !!(arma.golpe || arma.golpeFim > 0 || arma.mira > 0 || arma.recarregando || (arma.segurando && ARMA.automatica));
function muitoFerido(e) { const s = saude[e.id]; return !!s && s.morto <= 0 && (s.vida < SV.vidaDor || s.feridas.some(f => sangrandoF(f) && f.ate > 1000)); }
// qual pose de "nao to bem" vale agora (null = normal); nao olha se a folha existe
function estadoPose(e) {
  const s = saude[e.id];
  if (e.curando) return 'curativo';
  if ((s && (s.morto > 0 || s.agarrado || s.semBraco || s.empurrouT > 0)) || e.pego || e.pegando || e.comendo || !e.noChao || dialogo.ativo || usandoArma(e)) return null;
  if (e.acao && !ACOES[e.acao.tipo].ocio) return null;   // levando golpe, caindo, abrindo armario
  if (e.anim === 'andar') return s && s.adrenalina <= 0 && temFerida(e, 'perna') ? 'manca' : null;
  if (e.anim !== 'parado') return null;
  return e.semAr ? 'cansado' : muitoFerido(e) ? 'dor' : null;
}
// [folha, quadro, desce, tipo] pro spritePers (motor/desenho.js), ou null se nao e hora ou se a folha nao existe
function poseCorpo(e) {
  const p = estadoPose(e); if (!p) return null;
  const nome = e.id + p[0].toUpperCase() + p.slice(1), img = imgs[nome]; if (!img) return null;
  const n = Math.max(1, Math.round(img.width / QL)), dy = (DADOS.pesPose || {})[nome] || 0;
  let q;
  if (p === 'manca') q = Math.floor((e.distManca || 0) / PASSO_MANCO);
  else if (p === 'curativo') q = e.curando.t > SV.curativo.dura - 0.45 ? n - 1 : Math.floor(e.curando.t / SV.quadroPose.curativo) % (n - 1);   // da a volta com a faixa e no fim aperta
  else q = Math.floor(tempo / SV.quadroPose[p]);
  return [nome, q % n, dy, p];
}
// sem a folha desenhada: o corpo de sempre se curva e respira fundo (sistemas/acoes.js, poseAcao)
function poseSemFolha(e) {
  const p = estadoPose(e); if (!p || p === 'manca') return null;
  if (p === 'curativo') { const m = Math.floor(e.curando.t * 6) % 2; return montarPose(e, { cabX: e.olha * 3, cabY: 3 + m, tron: e.olha, est: -1 }); }
  const r = Math.sin(tempo * (p === 'cansado' ? 9 : 4)) > 0 ? 1 : 0;
  return montarPose(e, { cabX: e.olha * 2, cabY: 2 + r, tron: e.olha, est: -1 - r });
}
const guardaPraCuidar = e => !!e.curando || !!poseCorpo(e);   // patas ocupadas: a arma fica guardada (sistemas/arma.js)
function tremelique(e) { return e.calafrio > 0 && Math.floor(tempo * 24) % 2 ? 1 : 0; }

// faixa branca onde tem curativo (P = pintor de sistemas/sangue.js; ja recortado no contorno do corpo)
const FAIXAS = { braco: [7, 4], perna: [9, 4], tronco: [15, 4], ombro: [8, 4], pescoco: [11, 3] };
function pintarFaixa(P, f) {
  const [w, h] = FAIXAS[f.parte] || FAIXAS.tronco, x = -Math.floor(w / 2), y = -Math.floor(h / 2);
  P(x, y - 1, w, h + 2, '#6f6a62');   // contorno, pra aparecer ate em pelo claro
  P(x, y, w, h, '#f4f1e8'); P(x, y + h - 1, w, 1, '#cfc8b8');
  for (let i = 1; i < w - 1; i += 3) P(x + i, y + 1, 1, 1, '#cfc8b8');
  if ((f.tCura || 0) < f.cura * 0.6 && f.dps > 0) P(0, 0, 2, 1, '#c0545a');   // ainda mancha um pouco
}

// texto flutuando em cima da cabeca e a barrinha do curativo
function desenharAvisos(cx, cy) {
  for (const e of pers) {
    if (e.virou) continue;
    const x = fino(centro(e) - cx), topo = fino(e.y + e.h - cy) - 68;
    if (e.curando) {
      px(ctx, x - 13, topo, 26, 4, '#1b1310');
      px(ctx, x - 12, topo + 1, Math.round(24 * limitar01(e.curando.t / SV.curativo.dura)), 2, '#f4f1e8');
    }
    if (!e.aviso) continue;
    const k = e.aviso.t / SV.avisoDura, y = topo - 5 - Math.round(6 * Math.min(1, k * 2));
    ctx.globalAlpha = k > 0.75 ? Math.max(0, (1 - k) * 4) : 1;
    ctx.font = '700 8px ui-monospace,Menlo,Consolas,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1b1310'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(e.aviso.texto, x + dx, y + dy);
    ctx.fillStyle = '#f4f1e8'; ctx.fillText(e.aviso.texto, x, y);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
}
// quem virou zumbi: as folhas dele esverdeadas, com a cara de bravo e os bracos esticados pra agarrar
function desenharVirado(z, cx, cy) {
  const d = DEF_PERS[z.virou], ag = z.estado === 'agarrando' || z.estado === 'comendo' || z.estado === 'preparando', andando = Math.abs(z.vx) > 2;
  const [tipo, folha, q, desce] = ag && d.pegar ? ['pegar', d.pegar, z.boca > 0 || z.morde > 0 ? 4 : 3, 1] : andando ? ['andar', d.andar, z.quadro % d.quadrosAndar, 0]
    : ['parado', d.parado, Math.floor(tempo / 0.25) % d.quadrosParado, 1];
  const lista = z.olha < 0 ? espelho : imgs, img = lista[folhaVerde(folha)]; if (!img) return;
  const treme = z.atordoado > 0 ? (Math.floor(tempo * 18) % 2 ? 1 : -1) : z.tique > 0 ? z.olha : 0;
  const x = fino(centro(z) - cx) - QL / 2 + treme, y = fino(z.y + z.h - cy) - 63 + desce;
  ctx.drawImage(img, q * QL, 0, QL, QA, x, y, QL, QA);
  const R = ROSTOS.personagens[z.virou], off = R && (R.quadros[tipo] || [])[q], cara = R && lista[folhaVerde(R.folha)];
  if (!off || !cara) return;
  const poe = col => ctx.drawImage(cara, col * QL, 0, QL, QA, x + (z.olha < 0 ? -off[0] : off[0]), y + off[1], QL, QA);
  poe(ROSTOS.emocoes.indexOf('bravo') * 2);
  if (z.boca > 0) poe(ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf('aberta'));
}

// ---------- pra tela (motor/interface.js) ----------
const PARTE_ESCRITA = { braco: 'braço', perna: 'perna', tronco: 'tronco', ombro: 'ombro', pescoco: 'pescoço' };
function estadoCorpo(e) {
  const s = saude[e.id], fs = s ? s.feridas : [];
  const partes = teste => [...new Set(fs.filter(teste).map(f => PARTE_ESCRITA[f.parte] || f.parte))].join(', ');
  const sangra = partes(sangrandoF), aberta = partes(f => !f.curativo), tratada = partes(f => f.curativo);
  const resumo = e.virou ? 'Virou zumbi' : s && s.morto > 0 ? 'Morto' : e.curando ? 'Fazendo curativo' : sangra ? 'Sangrando: ' + sangra : aberta ? 'Ferido: ' + aberta
    : s && s.vida < 30 ? 'Muito fraco' : e.semAr ? 'Sem fôlego' : tratada ? 'Com curativo: ' + tratada : s && s.vida < 70 ? 'Fraco' : 'Bem';
  return { folego: Math.round(folegoDe(e)), folegoMax: Math.round(folegoMax(e)), semAr: !!e.semAr, curando: e.curando ? limitar01(e.curando.t / SV.curativo.dura) : null, resumo,
    feridas: fs.map(f => ({ parte: f.parte, tipo: f.tipo, sangrando: sangrandoF(f), curativo: !!f.curativo })) };
}

function apiSobrevivencia() {
  return { podeCurar, comecarCurativo, curarAtual, estadoCorpo, darFolego, gastarFolego, folegoMax, proximoJogavel, mudarDificuldade, fraco, sangrando, sortearInfeccao, faseInfeccao,
    virarZumbi, pararCurativo, poseCorpo, estadoPose, podeCorrer, tremidaMira, mochilaConta, desenharAvisos, get dificuldade() { return dificuldade; } };
}
