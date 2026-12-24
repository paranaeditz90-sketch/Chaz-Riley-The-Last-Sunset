// ACOES: animacao de corpo por cima do sprite que ja existe (nao desenha quadro novo).
// Cada acao dura um tempo e devolve uma POSE: cabeca (cabX, cabY), tronco (tron) e altura do tronco (est: negativo encolhe).
// A pose usa as mesmas 3 fatias do movimento natural (sistemas/movimento.js), entao a cara acompanha a cabeca.
// cabX/tron sao em px "pra frente" (+) ou "pra tras" (-) em relacao a onde a acao veio (dir: -1 ou 1).
// Pra criar uma acao nova: uma linha em ACOES (dur em s e pose(k, t) com k de 0 a 1) e iniciarAcao(quem, 'nome', {dir}).

const sobeDesce = k => Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);   // 0 -> 1 -> 0
const ACOES = {
  // levou arranhao ou pancada: cabeca joga pro lado de la, tronco encolhe um pouco e volta
  golpe: { dur: 0.35, pose: k => ({ cabX: 3 * sobeDesce(k), cabY: 1 * sobeDesce(k), tron: 1 * sobeDesce(k), est: -2 * sobeDesce(k) }) },
  // mordida: a cabeca e jogada de lado e o corpo treme
  mordida: { dur: 0.7, pose: (k, t) => ({ cabX: 4 * sobeDesce(k * 0.8 + 0.1) + (Math.floor(t * 30) % 2 ? 1 : 0) * (1 - k), cabY: 2 * sobeDesce(k), tron: 2 * sobeDesce(k), est: -3 * sobeDesce(k) }) },
  // tiro do parceiro: jogado pra tras
  tiro: { dur: 0.55, boca: true, pose: k => ({ cabX: 5 * sobeDesce(k * 0.85 + 0.15), cabY: 1, tron: 3 * sobeDesce(k), est: -3 * sobeDesce(k) }) },
  // pousos (altura decidida em pousou); trava = nao anda enquanto dura.
  // quadros = [ate quando (s), folha, quadro]: 'q' = folha de queda (desenhada), 'pulo' = agachar/pousar da folha de pulo
  pouso_forte: { dur: 0.5, trava: true, quadros: [[0.18, 'q', 0], [0.34, 'pulo', 0], [0.5, 'pulo', 4]] },
  queda_feia: { dur: 1.8, trava: true, boca: true, quadros: [[0.16, 'q', 0], [0.3, 'q', 1], [0.65, 'q', 8], [0.85, 'q', 9], [1.05, 'q', 8], [1.25, 'q', 9], [1.55, 'q', 10], [1.8, 'pulo', 4]] },
  estatelado: { dur: 2.8, trava: true, boca: true, quadros: [[0.12, 'q', 0], [0.22, 'q', 1], [0.7, 'q', 2], [0.8, 'q', 3], [0.95, 'q', 2], [1.15, 'q', 4], [1.35, 'q', 5], [1.7, 'q', 6], [2.0, 'q', 7], [2.3, 'q', 8], [2.55, 'q', 10], [2.8, 'pulo', 4]] },
  // atropelado por um corredor: cai sentado, fica tonto e levanta
  derrubado: { dur: 1.3, trava: true, boca: true, quadros: [[0.1, 'q', 0], [0.3, 'q', 1], [0.65, 'q', 6], [0.85, 'q', 7], [1.05, 'q', 8], [1.2, 'q', 10], [1.3, 'pulo', 4]] },
  // abrir armario: alcanca, abre, remexe
  preso: { dur: 999, trava: true, quadros: [[999, 'q', 0]] },   // no chao com o corredor em cima (sistemas/bote.js desenha)
  abrir: { dur: 1.5, trava: true, pose: (k, t) => (k < 0.4 ? { cabX: 2 * sobeDesce(k / 0.4) } : { cabX: 3, cabY: 2 + (Math.floor(t * 7) % 2), tron: 1 }) },
  // parado ha um tempo: cada um se distrai
  olhar: { dur: 2.2, ocio: true, pose: k => ({ cabX: k < 0.45 ? -3 : k < 0.9 ? 3 : 0, cabY: k < 0.9 ? 1 : 0 }) },
  bocejo: { dur: 1.8, ocio: true, boca: true, pose: k => ({ cabY: -2 * sobeDesce(k), cabX: -2 * sobeDesce(k), est: 2 * sobeDesce(k) }) },
  espreguicar: { dur: 1.6, ocio: true, pose: k => ({ est: k < 0.7 ? 4 * sobeDesce(k / 0.7) : -2 * sobeDesce((k - 0.7) / 0.3) }) },
  cocar: { dur: 1.3, ocio: true, pose: (k, t) => ({ cabX: 2, cabY: 1 + (Math.floor(t * 14) % 2) }) },
};
const OCIOSAS = ['olhar', 'bocejo', 'espreguicar', 'cocar'];
const QUEDA = { forte: 104, feia: 165, estatelado: 215, grito: 150, beira: 96 };   // alturas em px (1 bloco = 16)

function iniciarAcao(e, tipo, opts) {
  if (!ACOES[tipo]) return;
  e.acao = Object.assign({ tipo, t: 0, dir: -e.olha, trava: !!ACOES[tipo].trava }, opts);   // dir = pra onde o corpo e jogado
}
function ocupado(e) { const s = saude[e.id]; return !!(e.pegando || dialogo.ativo || (s && (s.agarrado || s.morto > 0))); }
function passoAcao(e, dt, controlado) {
  const a = e.acao;
  if (a) {
    a.t += dt;
    if (ACOES[a.tipo].ocio && (e.anim !== 'parado' || ocupado(e) || estadoPose(e))) e.acao = null;   // mexeu: para o cacoete
    else if (a.t >= ACOES[a.tipo].dur) { e.acao = null; if (a.tipo === 'abrir') terminouDeAbrir(a.movel); }
    else if (a.tipo === 'abrir') passoAbrir(a);
  }
  // caindo de alto: grita uma vez
  if (!e.noChao && e.vy > 0 && !e.gritouQueda && e.y - e.yTopo > QUEDA.grito) { e.gritouQueda = true; gritar(e); }
  // na beirada de um lugar alto: olha pra baixo
  e.tBeira = e.noChao && e.anim === 'parado' && !e.acao && !ocupado(e) && alturaAbaixo(e) >= QUEDA.beira ? (e.tBeira || 0) + dt : 0;
  // parado ha muito tempo
  if (e.anim === 'parado' && !e.acao && !e.tBeira && !ocupado(e) && !estadoPose(e) && !cenaAtiva()) {
    if (e.ocioAlvo === undefined) e.ocioAlvo = 7 + Math.random() * 6;
    e.tOcio = (e.tOcio || 0) + dt;
    if (e.tOcio > e.ocioAlvo) { iniciarAcao(e, sorteia(OCIOSAS), { dir: e.olha, ocio: true }); e.tOcio = 0; e.ocioAlvo = undefined; }
  } else if (!e.acao) e.tOcio = 0;
  const g = kitDe(e).arma.golpe;
  if (g && g.hit && !g.viuAmigo && (controlado || !chefeAtivo())) { g.viuAmigo = true; golpeNoAmigo(e, g.dir); }
  chumboNoAmigo(e);
}

// quantos px de vazio tem logo a frente dos pes
function alturaAbaixo(e) {
  const tx = Math.floor((e.x + e.w / 2 + e.olha * (e.w / 2 + 6)) / T);
  let ty = Math.floor((e.y + e.h + 1) / T), n = 0;
  while (ty < LINS && !solido(tx, ty)) { ty++; n++; }
  return n * T;
}
// chamado pela fisica quando encosta no chao. h = quanto caiu do ponto mais alto
function pousou(e, h) {
  if (h < QUEDA.forte) return;
  e.vx = 0; e.vy = 0; tremor = Math.max(tremor, h >= QUEDA.feia ? 0.3 : 0.14);
  poeira(e.x + e.w / 2, e.y + e.h, h >= QUEDA.feia ? 14 : 8, 45);
  som('queda_forte', { altura: Math.round(h) });
  const tipo = h >= QUEDA.estatelado ? 'estatelado' : h >= QUEDA.feia ? 'queda_feia' : 'pouso_forte';
  if (tipo !== 'pouso_forte') machucar(e, 'pancada', e.olha, { parte: 'perna', mult: tipo === 'estatelado' ? 2.5 : 1, naoMata: h < 320 });
  evento('caiu_de_alto', { quem: e.id, altura: Math.round(h), como: tipo });
  if (!(saude[e.id] && saude[e.id].morto > 0)) iniciarAcao(e, tipo, { dir: e.olha });
}
// tiro e pancada no parceiro: so de quem ficou louco (ficouLouco, sistemas/grupo.js); de resto passa direto. Nunca mata: ele se encolhe e fica bravo ou assustado
function atingirAmigo(p, tipo, dir) {
  machucar(p, tipo, dir, { naoMata: true });
  p.vx += dir * 90;
  evento('acertou_parceiro', { quem: p.id, como: tipo });
}
function chumboNoAmigo(p) {
  const s = saude[p.id]; if (s && s.morto > 0) return;
  for (let i = chumbos.length - 1; i >= 0; i--) {
    const c = chumbos[i];
    if (c.tiro.quem === p.id || !ficouLouco(c.tiro.quem)) continue;
    if (Math.max(c.x, c.px) < p.x || Math.min(c.x, c.px) > p.x + p.w || c.y < p.y - 6 || c.y > p.y + p.h) continue;
    chumbos.splice(i, 1);
    const feitos = c.tiro.amigos || (c.tiro.amigos = {});
    if (feitos[p.id]) continue;   // varios chumbos do mesmo tiro: um susto so
    feitos[p.id] = true;
    atingirAmigo(p, 'chumbo_amigo', Math.sign(c.vx) || 1);
  }
}
function golpeNoAmigo(e, dir) {
  if (!ficouLouco(e.id)) return;
  const borda = e.x + e.w / 2 + dir * (e.w / 2 - 4), ponta = e.x + e.w / 2 + dir * (e.w / 2 + kitDe(e).ARMA.alcance);
  for (const p of pers) {
    if (p === e || (saude[p.id] && saude[p.id].morto > 0)) continue;
    if (p.x + p.w < Math.min(borda, ponta) || p.x > Math.max(borda, ponta) || Math.abs(p.y - e.y) > 30) continue;
    atingirAmigo(p, 'chumbo_amigo', dir);
  }
}
// monta a pose no formato que o desenho fatiado entende (null = nada pra fazer)
// afunda: o corpo inteiro desce esse tanto e o que passa do chao e cortado (ajoelhando, sendo derrubado)
function montarPose(e, p) {
  const cab = Math.round(p.cabX || 0), cabY = Math.round(p.cabY || 0), tron = Math.round(p.tron || 0), est = Math.round(p.est || 0);
  const afunda = Math.round(p.afunda || 0);
  if (!cab && !cabY && !tron && !est && !afunda) return null;
  return { afunda, cabX: cab, cabY: Math.max(0, cabY) - est, tron, est,   // cabeca so sobe junto com o tronco (est), senao descola do pescoco
     rabo: [0, 0], corpo: corpoDe(e.id), v: e.acaoCv || (e.acaoCv = {}) };
}
function poseAcao(e) {
  const a = e.acao;
  if (a) {
    const d = ACOES[a.tipo]; if (!d.pose) return null;   // acao com quadros desenhados (quadroAcao)
    const p = d.pose(a.t / d.dur, a.t);
    const lado = a.tipo === 'golpe' || a.tipo === 'mordida' || a.tipo === 'tiro' ? a.dir : e.olha;   // golpe: pro lado de onde nao veio
    return montarPose(e, { cabX: (p.cabX || 0) * lado, cabY: p.cabY, tron: (p.tron || 0) * lado, est: p.est, afunda: p.afunda });
  }
  if (poseCorpo(e)) return null;   // folha propria de quem nao ta bem: quadro puro
  if (caindoFeio(e)) { const t = Math.floor(tempo * 16) % 2; return montarPose(e, { cabX: t ? 1 : -1, cabY: -1, est: 2 + t }); }
  if (e.tBeira > 0.4) return montarPose(e, { cabX: e.olha * 3, cabY: 3, tron: e.olha * (Math.sin(tempo * 3) > 0.3 ? 2 : 1) });
  // recarregando parado: abaixa a cabeca pra arma e da um tranco a cada cartucho
  if (pers[atual] === e && arma.recarregando && e.noChao && Math.abs(e.vx) < 5 && !ocupado(e) && !cenaAtiva()) {
    const tranco = Math.floor(tempo * 5) % 2;
    return montarPose(e, { cabX: e.olha * 2, cabY: 2 + tranco, est: tranco ? -1 : 0 });
  }
  return poseSemFolha(e);   // sistemas/sobrevivencia.js
}
function caindoFeio(e) { return !e.noChao && e.vy > 0 && e.y - e.yTopo > QUEDA.forte; }
// quadro do sprite que a acao pede (null = o normal)
function quadroAcao(e) {
  const d = DEF_PERS[e.id], Q = d.folhaQueda, sv = saude[e.id];
  const quadro = (folha, q) => (folha === 'q' ? [Q, q, 1, 'queda'] : [d[folha], q, 1, folha]);
  if (sv && sv.morto > 0) return Q ? quadro('q', sv.semBraco && temQuadroSemBraco(Q) ? 11 : 2) : null;   // corpo caido de brucos
  if (sv && sv.agarrado && sv.agarrado.devorando && Q) {   // derrubado: ajoelha, tenta levantar, cai de brucos
    const t = sv.agarrado.devorando.t / DADOS.zumbis.agarrao.devorarDura, alt = Math.floor(tempo * 8) % 2;
    if (t < 0.08) return quadro('pulo', 0);
    if (t < 0.28) return quadro('q', alt);
    if (t < 0.48) return quadro('q', 8 + alt);
    if (t < 0.6) return quadro('q', 10);
    if (t < 0.76) return quadro('q', 4);
    return quadro('q', sv.semBraco && temQuadroSemBraco(Q) ? 11 : 2 + alt);
  }
  const L = d.folhaLuta;
  if (L && sv && sv.agarrado) return [L, quadroLuta(sv.agarrado), 1, 'luta'];
  if (L && sv && sv.empurrouT > 0) return [L, 6, 1, 'luta'];   // o empurrao final
  if (caindoFeio(e) && d.pulo) return [d.pulo, Math.floor(tempo * 14) % 2 ? 3 : 1, 0, 'pulo'];   // debatendo no ar
  const a = e.acao; if (!a) return null;
  const A = ACOES[a.tipo];
  if (A.quadros && Q) { const f = A.quadros.find(q => a.t < q[0]) || A.quadros[A.quadros.length - 1]; return quadro(f[1], f[2]); }
  if (a.tipo === 'abrir' && d.pegar) return [d.pegar, a.t < 0.2 ? 0 : a.t < 0.45 ? 1 : 2, 1, 'pegar'];
  return null;
}
// qual quadro da luta. De frente: o ciclo continuo (10 a 19). Por tras: 7-8. Acabou de ser mordido: 9. (0 a 6: poses soltas)
function quadroLuta(g) {
  if (g.zumbis.some(z => z.morde > 0)) return 9;
  if (g.zumbis.some(z => z.porTras)) return g.t % 0.8 < 0.5 ? 7 : 8;   // debate pra tras e solta a cotovelada
  return 10 + (g.quadro || 0);
}
const temQuadroSemBraco = folha => imgs[folha] && imgs[folha].width >= LQ * 12;
// vento na queda, estrelinhas de tonto, gota de suor na beirada
function desenharEfeitosAcao(e, dx, ddy) {
  if (caindoFeio(e)) for (let i = 0; i < 5; i++) {
    const x = dx + 12 + i * 7 + (i % 2) * 2, y = ddy + 14 + ((i * 23 - Math.floor(tempo * 90)) % 40 + 40) % 40;
    px(ctx, x, y - 8, 1, 9, 'rgba(255,255,255,0.7)');
  }
  const a = e.acao;
  if (a && ((a.tipo === 'estatelado' && a.t > 1.2) || (a.tipo === 'queda_feia' && a.t > 0.5))) for (let i = 0; i < 3; i++) {
    const g = tempo * 6 + i * 2.1, x = dx + QL / 2 + Math.round(Math.cos(g) * 12), y = ddy + 14 + Math.round(Math.sin(g) * 3);
    px(ctx, x - 1, y, 3, 1, '#ffe66a'); px(ctx, x, y - 1, 1, 3, '#ffe66a');
  }
  if (e.tBeira > 0.8) { const x = dx + (e.olha > 0 ? 10 : 41), y = ddy + 16 + Math.floor(tempo * 6 % 5); px(ctx, x, y, 2, 3, '#bfe8ff'); px(ctx, x, y - 1, 1, 1, '#bfe8ff'); }
}
function bocaAcao(id) {
  const e = pers.find(p => p.id === id); if (!e) return null;
  if (caindoFeio(e) || (e.acao && ACOES[e.acao.tipo].boca)) return 'aberta';
  return null;
}

// ---------- moveis que abrem (dados/fase_teste.json, moveis) ----------
const moveis = (DADOS.fase.moveis || []).map(m => ({ id: m.id, nome: m.nome, x: m.col * T + T / 2, chao: m.chao * T, guarda: m.guarda, aberto: false, ocupadoT: 0 }));
let movelPerto = null;
function abrirMovel(m) {
  const j = pers[atual];
  if (!m || m.aberto || j.acao && j.acao.trava || !j.noChao || ocupado(j)) return false;
  j.olha = m.x >= j.x + j.w / 2 ? 1 : -1; j.vx = 0;
  iniciarAcao(j, 'abrir', { dir: j.olha, movel: m });
  evento('abrindo', { movel: m.id });
  return true;
}
function passoAbrir(a) {
  if (a.t > 0.3 && querSair(a)) a.t = Math.max(a.t, ACOES.abrir.dur);   // ja abriu e quer andar: solta
  if (a.t > 0.25 && !a.movel.aberto) { a.movel.aberto = true; a.movel.t = 0; som('porta_abre'); }
  if (a.t > 0.7 && !a.remexeu) { a.remexeu = true; som('mochila'); }
}
function terminouDeAbrir(m) {
  const g = m.guarda; if (!g || itens.some(i => i.id === g.id)) return;
  itens.push({ id: g.id, nome: g.nome, arma: null, x0: m.x, x: m.x, chao: m.chao, volta: 0, noChao: true, tVolta: 0, pegos: 0 });
  evento('achou', { movel: m.id, item: g.id });
}
// acha o movel do lado e fecha de novo um tempo depois de esvaziado (fase de teste: da pra abrir outra vez)
function passoMoveis(dt) {
  const j = pers[atual];
  movelPerto = null;
  for (const m of moveis) {
    if (m.aberto) {
      const i = m.guarda ? itens.findIndex(q => q.id === m.guarda.id) : -1;
      if (i < 0 || !itens[i].noChao) m.t = (m.t || 0) + dt;
      if (m.t > 8 && !pers.some(p => p.pegando)) { m.aberto = false; if (i >= 0) itens.splice(i, 1); som('porta_fecha'); }
    } else if (j.noChao && !(j.acao && j.acao.trava) && !ocupado(j) && Math.abs(m.x - (j.x + j.w / 2)) <= 22 && Math.abs(m.chao - (j.y + j.h)) < 4) movelPerto = m;
  }
}
function desenharMoveis(cx, cy) {
  for (const m of moveis) {
    const x = fino(m.x - cx) - 13, y = fino(m.chao - cy) - 40;
    px(ctx, x, y, 26, 40, '#3a2316'); px(ctx, x + 1, y + 1, 24, 36, '#8a5a36'); px(ctx, x, y - 2, 26, 3, '#a4713f');
    px(ctx, x + 2, y + 38, 3, 2, '#22140c'); px(ctx, x + 21, y + 38, 3, 2, '#22140c');
    if (m.aberto) {
      px(ctx, x + 3, y + 3, 20, 33, '#1d100a'); px(ctx, x + 3, y + 14, 20, 2, '#6a4328'); px(ctx, x + 3, y + 26, 20, 2, '#6a4328');
      px(ctx, x + 6, y + 8, 5, 6, '#5a6a8a'); px(ctx, x + 13, y + 10, 7, 4, '#8a3a3a'); px(ctx, x + 8, y + 21, 4, 5, '#c9b890');
      px(ctx, x - 6, y + 1, 7, 36, '#6e4527'); px(ctx, x - 6, y + 1, 1, 36, '#3a2316'); px(ctx, x + 25, y + 1, 7, 36, '#6e4527'); px(ctx, x + 31, y + 1, 1, 36, '#3a2316');
    } else {
      px(ctx, x + 12, y + 2, 2, 35, '#4a2e1b'); px(ctx, x + 3, y + 4, 8, 30, '#7a4e2e'); px(ctx, x + 15, y + 4, 8, 30, '#7a4e2e');
      px(ctx, x + 10, y + 18, 2, 3, '#e3c46a'); px(ctx, x + 14, y + 18, 2, 3, '#e3c46a');
    }
  }
}
