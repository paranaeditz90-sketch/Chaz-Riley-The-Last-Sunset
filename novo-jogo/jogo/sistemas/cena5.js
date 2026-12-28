// CENA 5 (Parte 5 do roteiro do LM): o que ela precisa alem do que ja existe em cena.js e cena2.js a cena4.js.
//   - escolha do jogador no meio do roteiro, com desvio (escolha, rotulo, vai, vaiSe, marcar) e com "demora"
//   - alerta da Defesa Civil: os celulares tocam e a tela do celular do Chaz abre (o jogador pode apertar o OK)
//   - tiros la fora / no corredor (tiros), susto, todo mundo olhando pra alguem (olharPara)
//   - a porta: pancadas, arrombar, e a luta contra os zumbis dentro do apartamento (luta)
// O roteiro fica em dados/cena5.json. Tudo aqui e da cena: nasce com ela e some com ela.
// Na luta o LM nao morre: zumbi que chega perto agarra e ele empurra sozinho. A historia nao tem final ruim aqui.

const btCena5 = document.getElementById('btCena5');
if (btCena5) btCena5.addEventListener('click', ev => { ev.preventDefault(); comecarCena('apartamento5'); });
const alertaEl = document.getElementById('alertaCel'), btAlertaOk = document.getElementById('btAlertaOk'), dicaLutaEl = document.getElementById('dicaLuta');
if (btAlertaOk) btAlertaOk.addEventListener('click', ev => { ev.preventDefault(); apertarOkAlerta(); });

// ---------- escolha e desvio ----------
function indiceRotulo(id) { return cena.def.passos.findIndex(p => p.acao === 'rotulo' && p.id === id); }
function irPraRotulo(id) {
  const i = indiceRotulo(id);
  if (i >= 0) cena.i = i;   // proximoPasso anda pro passo depois do rotulo; rotulo que nao existe: segue reto
  proximoPasso();
}
const ESCOLHA_TRAVA = 0.35;   // segundos sem aceitar toque: quem estava pulando fala rapido nao escolhe sem querer
function abrirEscolha(p) {
  const opcoes = p.opcoes.map(o => Object.assign({}, o, { texto: o.textoSe && flags[o.textoSe.flag] ? o.textoSe.texto : o.texto }));
  dialogo = { ativo: true, cena: true, escolha: p.id, quem: p.quem, conversa: 'cena:' + cena.id, com: null, no: p.id, falante: 'narrador', texto: p.pergunta || '',
    rubricas: [], efeito: null, via: null, mostrado: (p.pergunta || '').length, acum: 0, opcoes, sel: 0, historico: [], rubricasVistas: 0,
    t: 0, demora: p.demora || null, proxDemora: p.demora ? p.demora.apos : 0, demorou: 0 };
  cena.esperando = { tipo: 'escolha' };
  evento('cena_escolha', { cena: cena.id, id: p.id, opcoes: opcoes.map(o => o.texto) });
  uiFala(true); som('fala_abre', { cena: cena.id }); uiFalaNo();
}
function escolherNaCena(i) {
  const op = dialogo.opcoes[i]; if (!op || !dialogo.escolha || dialogo.t < ESCOLHA_TRAVA) return;
  if (op.marcar) Object.assign(flags, op.marcar);
  if (ESCOLHAS_CENA[dialogo.escolha]) historia[dialogo.escolha] = op.marca;   // sacola, onibus, porta (sistemas/escolhas_cena.js)
  escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: dialogo.quem, conversa: dialogo.conversa, com: null, no: dialogo.escolha, pergunta: dialogo.texto,
    escolha: op.texto, marca: op.marca, demorou: dialogo.demorou, opcoes: dialogo.opcoes.map(o => ({ texto: o.texto, marca: o.marca })) });
  evento('escolheu', { conversa: dialogo.conversa, no: dialogo.escolha, marca: op.marca, escolha: op.texto });
  som('escolha', { marca: op.marca });
  cena.tiros = null;   // os tiros da demora param quando ele decide
  dialogo = { ativo: false }; uiFala(false);
  if (op.ir) irPraRotulo(op.ir); else proximoPasso();
}
function passoEscolha(dt) {
  if (!dialogo.ativo || !dialogo.escolha) return;
  dialogo.t += dt;
  const D = dialogo.demora;
  if (D && dialogo.t >= dialogo.proxDemora) {   // o jogador esta demorando: o mundo nao espera
    dialogo.proxDemora = dialogo.t + (D.repete || 9); dialogo.demorou++;
    evento('escolha_demora', { id: dialogo.escolha, vez: dialogo.demorou });
    comecarTiros(D); assustar('todos');
  }
}

// ---------- acoes do roteiro ----------
function esperarOuSeguir(seg) { if (seg) cena.esperando = { tipo: 'tempo', seg }; else proximoPasso(); }
function presentes() { return Object.keys(cena.atores).map(k => cena.atores[k]).filter(a => !a.oculto && !a.silhueta); }
function comecarTiros(p) { cena.tiros = { som: p.som, n: p.vezes || 1, feitos: 0, cada: p.cada || 0.4, t: 0, prox: 0 }; evento('cena_tiros', { som: p.som, vezes: p.vezes || 1 }); }
function assustar(quem) {
  for (const a of quem === 'todos' ? presentes() : [cena.atores[quem]]) {
    if (!a || a.anim === 'andar') continue;
    if (!a.sentado) a.pulo = 0.2;
    if (!a.arma) porPose(a.id, 'susto', 1.1);   // encolhe com os bracos na cara (sistemas/atuacao.js)
    if (emocaoDe(a.id) !== 'bravo') mudarEmocao(a.id, 'assustado', 'cena');
  }
}
function acaoCena5(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem];
  if (a === 'marcar') { Object.assign(flags, p.flags || {}); proximoPasso(); return true; }
  if (a === 'rotulo') { proximoPasso(); return true; }
  if (a === 'vai') { irPraRotulo(p.para); return true; }
  if (a === 'vaiSe') { const r = flags[p.flag] ? p.para : p.senao; if (r) irPraRotulo(r); else proximoPasso(); return true; }
  if (a === 'escolha') { abrirEscolha(p); return true; }
  if (a === 'alertaCel') { alertaCel(p); return true; }
  if (a === 'tiros') {
    comecarTiros(p);
    for (const k in p.emocoes || {}) mudarEmocao(k, p.emocoes[k], 'cena');
    esperarOuSeguir(p.seg); return true;
  }
  if (a === 'susto') { assustar(p.quem || 'todos'); esperarOuSeguir(p.seg); return true; }
  if (a === 'olharPara') {
    const alvo = cena.atores[p.alvo], x = alvo ? alvo.x : ((cena.def.apartamento || {})[p.alvo] || 0);
    for (const q of p.quem === 'todos' ? presentes() : [at]) if (q && q !== alvo && Math.abs(x - q.x) > 2) q.olha = x < q.x ? -1 : 1;
    evento('cena_olhar_para', { alvo: p.alvo }); esperarOuSeguir(p.seg); return true;
  }
  if (a === 'pegarArma' || a === 'guardarArma') {   // anda ate a mochila e tira (ou guarda) a escopeta; se ja esta como devia, so segue
    const quer = a === 'pegarArma';
    if (!at || !!at.arma === quer) { proximoPasso(); return true; }
    at.alvoX = p.em; at.aoChegar = null; at.dyAlvo = null;
    cena.esperando = { tipo: 'arma5', at, quer, t: -1 }; return true;
  }
  if (a === 'pancada') { pancadaPorta(p.forca || 1); esperarOuSeguir(p.seg); return true; }
  if (a === 'arrombar') {
    const seg = p.seg || 2.6;
    cena.arromba = { t: 0, seg, bate: [0, 0.3, 0.54, 0.7, 0.82, 0.92].map(k => k * seg), n: 0 };
    evento('cena_arrombando', {}); cena.esperando = { tipo: 'arromba' }; return true;
  }
  if (a === 'luta') { if (!at) { proximoPasso(); return true; } comecarLuta(p, at); return true; }
  return false;
}

// ---------- alerta no celular ----------
function alertaCel(p) {
  if (p.estado === 'tocar') {
    cena.alerta = { estado: 'tocando', t: 0, dono: null };
    som('alerta_celular'); evento('alerta_celular', { quem: 'todos' });
    for (const a of presentes()) { if (!a.sentado) a.pulo = 0.18; mudarEmocao(a.id, 'surpreso', 'cena'); }
    esperarOuSeguir(p.seg); return;
  }
  const A = cena.alerta || (cena.alerta = { t: 0 });
  if (p.estado === 'abrir') {
    A.estado = 'aberto'; A.dono = p.dono; A.t = 0;
    if (alertaEl) { alertaEl.classList.remove('sai'); alertaEl.classList.remove('pede'); alertaEl.classList.add('on'); }
    evento('alerta_na_tela', { celularDe: p.dono }); esperarOuSeguir(p.seg); return;
  }
  A.estado = 'esperandoOk'; A.t = 0; A.max = p.seg || 5;   // ok: espera o jogador apertar; se demorar, o LM aperta sozinho
  if (alertaEl) alertaEl.classList.add('pede');
  cena.esperando = { tipo: 'alertaOk' };
}
function alertaEsperaOk() { return !!(cena.ativa && cena.alerta && cena.alerta.estado === 'esperandoOk'); }
function apertarOkAlerta(sozinho) {
  if (!alertaEsperaOk() || cena.alerta.t < 0.25) return;
  cena.alerta.estado = 'fechando'; cena.alerta.t = 0;
  if (btAlertaOk) btAlertaOk.classList.add('on');
  if (alertaEl) { alertaEl.classList.remove('pede'); alertaEl.classList.add('sai'); }
  som('alerta_ok'); evento('alerta_ok', { quem: sozinho ? 'lm sozinho' : 'jogador' });
}
function fecharAlerta() {
  if (alertaEl) for (const c of ['on', 'pede', 'sai']) alertaEl.classList.remove(c);
  if (btAlertaOk) btAlertaOk.classList.remove('on');
}
// o celular na mao de quem esta com o alerta: aceso e piscando enquanto toca, parado depois que o Chaz abre
function desenharAlertaNaMao(a, dx, dy, f) {
  const A = cena.alerta; if (!A || a.oculto || !(A.estado === 'tocando' || (A.dono === a.id && A.estado !== 'fechado'))) return;
  const toca = A.estado === 'tocando', treme = toca && Math.floor(A.t * 30) % 2 ? 1 : 0;
  const x = (f > 0 ? dx + 36 : dx + QL - 42) + treme, y = dy + 37;
  px(ctx, x, y, 6, 10, '#14161c'); px(ctx, x + 1, y + 1, 4, 7, toca && Math.floor(A.t * 5) % 2 ? '#ff8a7a' : '#dfe8ff'); px(ctx, x + 2, y + 3, 2, 2, '#e5484d');
  brilhoPonto(x + 3, y + 4, toca ? 13 : 10, toca ? '#ff9a8a' : '#bcd0ff', 0.4, 3);
}

// ---------- porta, tranco da camera ----------
function pancadaPorta(forca) {
  cena.pancada = { t: 0, f: forca };
  som('porta_pancada', { forca }); tremer(1 + forca);
  const x = (cena.def.apartamento || {}).porta || 30;
  for (let i = 0; i < 5; i++) soltarLasca(x - 10 + Math.random() * 20, -20 - Math.random() * 38, 12 + forca * 8);   // poeira e lasca
}
function tremPorta() { const P = cena.pancada; return P && P.t < 0.28 ? Math.round(Math.sin(P.t * 70) * (1 - P.t / 0.28) * (0.8 + P.f)) : 0; }
function tremer(n) { cena.tremor = Math.max(cena.tremor || 0, n); }
function tremerCena() {   // desloca o quadro ja pronto (1 ou 2 px do jogo): barato e nao mexe em mais nada
  const n = Math.min(3, cena.tremor || 0); if (n < 0.4) return;
  const x = Math.round((Math.random() - 0.5) * 2 * n) * escala, y = Math.round((Math.random() - 0.5) * n) * escala;
  if (!ctx.canvas || (!x && !y)) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ctx.canvas, x, y); ctx.restore();
}
function soltarLasca(x, y, v) { (cena.lascas || (cena.lascas = [])).push({ x, y, vx: Math.random() * v * 2, vy: -Math.random() * v * 2, t: 0, cor: ['#7a5232', '#a07048', '#5a3c24', '#cbb08a'][Math.floor(Math.random() * 4)], w: 1 + Math.floor(Math.random() * 3) }); }
function passoArromba(dt) {
  const A = cena.arromba; if (!A) return;
  A.t += dt;
  while (A.n < A.bate.length && A.t >= A.bate[A.n]) { A.n++; pancadaPorta(1 + A.n * 0.35); if (A.n % 2) som('zumbi_gemido'); }
  if (!A.quebrou && A.t >= A.seg) {
    A.quebrou = true; cena.portaQuebrada = 0.001;
    cena.porta.v = cena.porta.alvo = 0;
    som('porta_arromba'); evento('cena_porta_arrombada', {}); tremer(6); assustar('todos');
    for (let i = 0; i < 34; i++) soltarLasca(24 + Math.random() * 14, -4 - Math.random() * 52, 75);
  }
  if (A.quebrou && A.t >= A.seg + 0.55) { cena.arromba = null; if (cena.esperando && cena.esperando.tipo === 'arromba') proximoPasso(); }
}

// ---------- a luta ----------
const LUTA = { vidaZ: 3, cartuchos: 6, cadencia: 0.75, recarga: 0.4, vel: 64, velZ: [25, 38], alcance: 27, preparo: 0.5, agarra: 0.9, maxVivos: 3 };   // a escopeta tem os mesmos numeros da fase (dados/armas.json)
function lutaAtiva() { return !!(cena.ativa && cena.luta && cena.luta.ativa); }
function comecarLuta(p, at) {
  at.controlado = true; at.arma = p.arma === 'machado' ? 'machado' : true; at.sentado = false; at.alvoX = null; at.aoChegar = null; at.vel = 0; at.anim = 'parado'; at.olha = -1;
  const antes = p.manter ? cena.luta : null, machado = p.arma === 'machado';
  cena.luta = { ativa: true, quem: p.quem, total: p.zumbis || 5, de: p.de, ate: p.ate, nasceram: antes ? antes.z.length : 0, mortos: 0, t: 0, fimT: 0, prox: 0.1, z: antes ? antes.z : [], corpos: [], gotas: antes ? antes.gotas : [], manchas: antes ? antes.manchas : [], pocas: [], arma: p.arma || 'escopeta', lado: p.lado || 1, golpe: undefined,
    cart: LUTA.cartuchos, espera: 0, bombeou: true, recarregando: false, tRec: 0, clarao: 0, recuo: 0, preso: 0, tiros: 0 };
  if (!machado && !antes && historia.janela === 'deu') Object.assign(cena.luta, { cart: 0, ajuda: 2 });   // as balas estao com Rilley: comeca vazia, e com ajuda recarrega na metade do tempo
  ent.pedido = false; soltarTudo();
  document.body.classList.add('cenaLuta');
  if (dicaLutaEl) { dicaLutaEl.textContent = machado ? 'Machadada! Botão Machado ou tecla J' : 'Atira! Botão Atirar ou tecla J'; dicaLutaEl.classList.add('on'); }
  evento('cena_luta', { quem: p.quem, zumbis: cena.luta.total }); cena.esperando = { tipo: 'luta' };
}
function terminarLuta() {
  const L = cena.luta, at = L && cena.atores[L.quem];
  if (L) L.ativa = false;
  if (at) { at.controlado = false; at.vel = 0; at.anim = 'parado'; }
  document.body.classList.remove('cenaLuta'); if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  ultimaMunicao = ultimoBotoes = '';
}
let ultimaMunicao = '';
function uiLuta() {
  const L = cena.luta, s = L.arma === 'machado' ? ' ' : L.recarregando ? 'recarregando ' + L.cart : L.cart + '/' + LUTA.cartuchos;
  if (s === ultimaMunicao) return; ultimaMunicao = s;
  rotuloAtirarEl.textContent = L.arma === 'machado' ? 'Machado' : 'Atirar'; municaoEl.textContent = s; iconeAtaque(ARMAS[L.arma].visual); btAtirar.classList.toggle('vazio', L.arma !== 'machado' && L.cart === 0);
}
function atirarNaLuta() {
  if (!lutaAtiva()) return false;
  const L = cena.luta, at = cena.atores[L.quem];
  if (L.preso > 0 || L.espera > 0) return false;
  if (L.arma === 'machado') {   // o golpe acerta um instante depois (passoLuta)
    if (dicaLutaEl) dicaLutaEl.classList.remove('on');
    L.espera = 0.55; L.golpe = 0; L.acertou = false; L.tiros++; som('golpe_pesado'); return true;
  }
  if (L.cart <= 0) { L.recarregando = true; return false; }
  if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  L.recarregando = false; L.cart--; L.espera = LUTA.cadencia; L.bombeou = false; L.clarao = 0.08; L.recuo = 0.16; L.tiros++;
  som('tiro', { tiro: 'cena5_' + L.tiros }); tremer(3);
  // chumbo espalhado: o da frente leva a maior parte, quem esta logo atras leva a sobra
  const alvo = L.z.filter(z => (z.x - at.x) * at.olha > 0).sort((m, n) => Math.abs(m.x - at.x) - Math.abs(n.x - at.x));
  if (alvo[0]) { const d = Math.abs(alvo[0].x - at.x); acertarNaLuta(alvo[0], d < 55 ? 3 : d < 95 ? 2 : 1, at.olha); }   // de longe o chumbo abre: compensa deixar chegar
  if (alvo[1] && Math.abs(alvo[1].x - alvo[0].x) < 30) acertarNaLuta(alvo[1], 1, at.olha);
  evento('cena_tiro', { acertou: alvo[0] ? alvo[0].id : null, cartuchos: L.cart });
  return true;
}
function sangrar(x, y, n, dir, v) {
  const L = cena.luta;
  for (let i = 0; i < n; i++) L.gotas.push({ x, y, vx: dir * (20 + Math.random() * 90) * v + (Math.random() - 0.5) * 40, vy: (-20 - Math.random() * 110) * v, s: Math.random() < 0.35 ? 2 : 1, cor: CORES_SANGUE[i % 4], t: 0, para: 0.15 + Math.random() * 0.3 });
  if (L.gotas.length > 420) L.gotas.splice(0, L.gotas.length - 420);
}
function acertarNaLuta(z, dano, dir) {
  const L = cena.luta;
  z.vida -= dano; z.tonto = 0.55; z.preparo = 0; z.vx = dir * 62;
  z.furos.push([Math.round(-3 + Math.random() * 8), -14 - Math.round(Math.random() * 14)], [Math.round(-3 + Math.random() * 8), -12 - Math.round(Math.random() * 12)]);
  sangrar(z.x, -24, 16, dir, 0.9);
  if (z.vida > 0) {
    if (z.bracos.frente > 0 && Math.random() < 0.3) { z.bracos.frente = 0; sangrar(z.x - dir * 8, -24, 18, dir, 1); som('gore'); }
    return;
  }
  const semCabeca = Math.random() < 0.45;
  if (semCabeca) { sangrar(z.x, -44, 60, dir, 1.4); sangrar(z.x, -44, 14, -dir, 0.6); } else sangrar(z.x, -26, 34, dir, 1.2);
  L.corpos.push({ folha: folhaChao(z), semCabeca, x: z.x, olha: z.olha, t: 0, vx: dir * 45, n: L.corpos.length });
  L.pocas.push({ x: Math.max(20, z.x + dir * 12), r: 1, max: 9 + Math.random() * 7 });
  L.z.splice(L.z.indexOf(z), 1); L.mortos++;
  som('gore'); evento('cena_zumbi_morreu', { zumbi: z.id, faltam: L.total - L.mortos });
}
function nascerNaLuta() {
  const L = cena.luta, n = ++L.nasceram;
  L.z.push({ id: 'ap' + n, x: 26, vx: 0, olha: 1, cabeca: n % 2, bracos: { frente: 1, tras: n === 3 ? 0 : 1 }, vida: LUTA.vidaZ, vel: LUTA.velZ[0] + Math.random() * (LUTA.velZ[1] - LUTA.velZ[0]),
    quadro: n % 8, dist: 0, tonto: 0, preparo: 0, boca: 0, agarrando: false, furos: [], surge: 0 });
  som('zumbi_gemido', { zumbi: 'ap' + n });
}
function passoLuta(dt) {
  const L = cena.luta; if (!L) return;
  const larg = (cena.def.apartamento || {}).largura || 500;
  // o sangue e os corpos continuam caindo mesmo depois que acaba
  for (let i = L.gotas.length - 1; i >= 0; i--) {
    const g = L.gotas[i]; g.t += dt; g.vy += 420 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
    const chao = g.y >= 0, parede = g.t > g.para && g.s === 1 && g.y < -6 && Math.random() < 0.05;   // umas poucas grudam na parede do fundo
    if (chao || parede) { if (L.manchas.length < 260 && g.x > 1 && g.x < larg - 2) L.manchas.push({ x: Math.round(g.x), y: chao ? Math.floor(Math.random() * 3) : Math.round(g.y), w: chao ? g.s + 1 : 1, cor: g.cor, chao }); L.gotas.splice(i, 1); }
  }
  for (const p of L.pocas) p.r = Math.min(p.max, p.r + dt * 6);
  for (const c of L.corpos) { c.t += dt; if (c.t < 0.3) c.x = Math.max(30 + (c.n % 3) * 9, c.x + c.vx * dt); }
  L.clarao = Math.max(0, L.clarao - dt); L.recuo = Math.max(0, L.recuo - dt);
  if (!L.ativa) return;
  L.t += dt;
  const at = cena.atores[L.quem];
  if (L.t > 6 && dicaLutaEl && L.tiros) dicaLutaEl.classList.remove('on');
  // entram pela porta, no maximo 3 de cada vez
  L.prox -= dt;
  if (L.nasceram < L.total && L.prox <= 0 && L.z.length < LUTA.maxVivos) { nascerNaLuta(); L.prox = 1 + Math.random() * 0.8; }
  // o LM: anda, sempre virado pro zumbi mais perto
  const perto = L.z.slice().sort((m, n) => Math.abs(m.x - at.x) - Math.abs(n.x - at.x))[0];
  at.olha = perto ? (perto.x < at.x ? -1 : 1) : -1;
  L.preso = Math.max(0, L.preso - dt);
  const dir = L.preso > 0 ? 0 : ent.dir;
  at.vel = (at.vel || 0) + (dir * LUTA.vel - (at.vel || 0)) * Math.min(1, dt * 12); if (!dir && Math.abs(at.vel) < 2) at.vel = 0;
  at.x = limitar(at.x + at.vel * dt, L.de, L.ate);
  const mexe = Math.abs(at.vel) > 8 && dir !== 0, antes = at.anim, nq = (DEF_ATOR[at.sprite] || {}).quadrosAndar || 8;
  at.anim = mexe ? 'andar' : 'parado';
  if (mexe) { at.dist += Math.abs(at.vel) * dt; while (at.dist >= FIS.pxPorQuadro) { at.dist -= FIS.pxPorQuadro; at.quadro = (at.quadro + (Math.sign(at.vel) === at.olha ? 1 : nq - 1)) % nq; if (at.quadro === 1 || at.quadro === 5) som('passo', { personagem: at.id }); } }   // de costas: o passo roda ao contrario
  else { if (antes !== 'parado') at.tParado = 0; at.tParado += dt; }
  // a escopeta
  L.espera = Math.max(0, L.espera - dt);
  if (L.golpe !== undefined) {
    L.golpe += dt;
    if (!L.acertou && L.golpe >= 0.21) {
      L.acertou = true;
      const ao = L.z.filter(z => { const d = (z.x - at.x) * at.olha; return d > -4 && d < 38; });
      if (ao.length) { som('acerta_machado'); tremer(2.5); }
      for (const z of ao) acertarNaLuta(z, 2, at.olha);
    }
    if (L.golpe >= 0.48) L.golpe = undefined;
  }
  if (L.arma !== 'machado' && !L.bombeou && L.espera < LUTA.cadencia * 0.45) { L.bombeou = true; som('bomba'); }
  if (L.arma !== 'machado' && L.cart === 0 && L.espera <= 0) L.recarregando = true;
  if (L.recarregando) { L.tRec += dt * (L.ajuda || 1); if (L.tRec >= LUTA.recarga) { L.tRec = 0; L.cart++; som('recarga', { cartuchos: L.cart }); if (L.cart >= LUTA.cartuchos) L.recarregando = false; } }
  // os zumbis
  let frente = null;
  const lado = L.lado || 1;
  for (const z of L.z.slice().sort((m, n) => (n.x - m.x) * lado)) {   // do mais perto dos meninos pro mais longe: um nao atravessa o outro
    z.surge = Math.min(1, z.surge + dt / 0.35); z.boca = Math.max(0, z.boca - dt);
    const d = at.x - z.x; z.olha = d < 0 ? -1 : 1;
    let quer = 0;
    if (z.tonto > 0) { z.tonto -= dt; z.agarrando = false; }
    else if (z.agarrando) {
      z.boca = 0.2;
      if (L.preso <= 0) { z.agarrando = false; z.tonto = 1; z.vx = -z.olha * 150; som('zumbi_empurra'); tremer(2); evento('cena_empurrou_zumbi', { zumbi: z.id }); }   // o LM empurra sozinho
    } else if (z.preparo > 0) {
      z.preparo -= dt;
      if (z.preparo <= 0 && Math.abs(d) < LUTA.alcance + 6 && L.preso <= 0) { z.agarrando = true; L.preso = LUTA.agarra; som('zumbi_agarra'); tremer(2); evento('cena_agarrado', { zumbi: z.id }); }
    } else if (Math.abs(d) <= LUTA.alcance) { if (L.preso <= 0) { z.preparo = LUTA.preparo; z.boca = LUTA.preparo; } }
    else if (!(frente && (frente.x - z.x) * lado < (lado < 0 ? 26 : 17))) quer = z.olha;
    z.vx += (quer * z.vel - z.vx) * Math.min(1, dt * (z.tonto > 0 ? 4 : 7));
    z.x = Math.max(20, z.x + z.vx * dt);
    if (Math.abs(z.vx) > 3 && z.tonto <= 0) { z.dist += Math.abs(z.vx) * dt; while (z.dist >= 5) { z.dist -= 5; z.quadro = (z.quadro + 1) % 8; } }
    frente = z;
  }
  uiLuta();
  if (L.mortos >= L.total) { if (!L.fimT && L.arma !== 'machado') historia.balas = L.cart; L.fimT += dt; if (L.fimT >= 0.9) { terminarLuta(); evento('cena_luta_fim', { tiros: L.tiros }); proximoPasso(); } }
}
// camera: na hora da porta e da luta ela tambem enquadra a porta e os zumbis
function focoDaLuta() {
  if (cena.c6 && cena.c6.urso && cena.atores.lm) return [cena.atores.lm.x - 20, cena.c6.urso.x + 10];   // na escada: a turma e o urso
  if (cena.c6 && cena.c6.verPorta) return [56, 204];   // Cena 6: a porta arrombada e os corpos ficam no quadro
  if (cena.c6 && (cena.c6.tombo || cena.c6.ceder) && cena.atores.lm) return [cena.atores.lm.x + 30, cena.atores.lm.x + 30];   // caindo (o ator fica oculto): a camera fica nele
  if (!cena.arromba && !lutaAtiva()) return [];
  const porta = (cena.def.apartamento || {}).porta || 30;
  if (cena.arromba) return [porta];
  if (cena.luta.lado < 0) { const at = cena.atores[cena.luta.quem], z = cena.luta.z.slice().sort((m, n) => m.x - n.x)[0]; return [z ? Math.min(at.x + 130, z.x + 20) : at.x, at.x, at.x]; }
  const at = cena.atores[cena.luta.quem], z = cena.luta.z.slice().sort((m, n) => n.x - m.x)[0];   // tela em pe nao cabe tudo: o LM e o zumbi mais perto dele mandam
  return [z ? Math.max(porta, z.x - 20) : porta, at.x, at.x];
}

// ---------- passo ----------
function passoCena5(dt) {
  passoEscolha(dt);
  const A = cena.alerta;
  if (A) {
    A.t += dt;
    if (A.estado === 'esperandoOk' && A.t >= A.max) apertarOkAlerta(true);
    if (A.estado === 'fechando' && A.t >= 0.4) { A.estado = 'fechado'; fecharAlerta(); if (cena.esperando && cena.esperando.tipo === 'alertaOk') proximoPasso(); }
  }
  const T = cena.tiros;
  if (T) {
    T.t += dt;
    if (T.t >= T.prox) {
      som(T.som, { n: ++T.feitos }); T.prox = T.t + T.cada * (0.7 + Math.random() * 0.7);
      if (T.som === 'tiro_corredor') { tremer(1.4); cena.frestaT = 0.09; }   // clarao na fresta da porta
      if (T.feitos >= T.n) cena.tiros = null;
    }
  }
  cena.frestaT = Math.max(0, (cena.frestaT || 0) - dt);
  if (cena.pancada) cena.pancada.t += dt;
  cena.tremor = Math.max(0, (cena.tremor || 0) - dt * 14);
  if (cena.portaQuebrada) cena.portaQuebrada = Math.min(1, cena.portaQuebrada + dt / 0.4);
  for (const l of cena.lascas || []) if (l.y < 0) { l.t += dt; l.vy += 300 * dt; l.x += l.vx * dt; l.y = Math.min(0, l.y + l.vy * dt); }
  if (cena.lascas && cena.lascas.length > 90) cena.lascas.splice(0, cena.lascas.length - 90);
  passoArromba(dt); passoLuta(dt);
  const w = cena.esperando;
  if (w && w.tipo === 'arma5' && w.at.alvoX === null) {
    if (w.t < 0) { w.t = 0; w.at.olha = 1; w.at.arma = w.quer; som(w.quer ? 'recarga' : 'mochila', { quem: w.at.id }); evento(w.quer ? 'cena_escopeta' : 'cena_guardou_arma', { quem: w.at.id }); }
    w.t += dt; if (w.t >= 0.7) proximoPasso();
  }
}
function limparCena5() {
  if (typeof limparCena7 === 'function') limparCena7();
  if (typeof limparCena8b === 'function') limparCena8b();
  if (typeof limparPalco === 'function') limparPalco();
  fecharAlerta(); document.body.classList.remove('cenaLuta'); if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  ultimaMunicao = ultimoBotoes = '';
}
function aoSairDaCena5() { limparCena5(); }

// ---------- desenho ----------
// atras dos atores: porta quebrada, sangue na parede, corpos
function lutaNoFundo(ox, chaoY) {
  const porta = ox + ((cena.def.apartamento || {}).porta || 30);
  if (cena.frestaT > 0) { px(ctx, porta - 15, chaoY - 1, 30, 1, '#fff0b0'); px(ctx, porta - 16, chaoY - 73, 1, 72, '#ffdf90'); brilhoPonto(porta, chaoY - 3, 26, '#ffe0a0', 0.6, 3); }
  const q = cena.portaQuebrada;
  if (q) {   // a folha caiu pra dentro, rachada no meio; no batente sobram as dobradicas e a madeira lascada
    px(ctx, porta - 15, chaoY - AP.porta, 5, AP.porta, '#c8a070'); for (const [y, w] of [[-72, 4], [-65, 3], [-58, 4], [-50, 2], [-41, 3], [-30, 2], [-22, 4], [-9, 3]]) px(ctx, porta - 15, chaoY + y, w, 5, '#6e4a2c');
    const c = Math.round(44 * q), h = Math.round(4 + 40 * (1 - q));
    px(ctx, porta - 6, chaoY - h, c, h > 6 ? h : 4, '#5a3c24'); px(ctx, porta - 5, chaoY - h, c - 2, Math.max(2, h - 2), '#7a5232');
    if (q > 0.9) { px(ctx, porta + 4, chaoY - 4, 12, 1, '#94683f'); px(ctx, porta + 18, chaoY - 4, 2, 4, '#3a2416'); px(ctx, porta + 20, chaoY - 5, 2, 2, '#a07048'); px(ctx, porta + 24, chaoY - 4, 10, 1, '#94683f'); px(ctx, porta + 33, chaoY - 3, 2, 2, '#e0c27a'); }
  }
  const L = cena.luta; if (!L) return;
  for (const m of L.manchas) if (!m.chao) px(ctx, ox + m.x, chaoY + m.y, m.w, 1, m.cor);
  for (const c of L.corpos) desenharChao(c.folha, c.t < 0.22 ? 4 : c.semCabeca ? 6 : 5, ox + c.x, chaoY, c.olha, 0, 0);
}
// na frente dos atores: zumbis, gotas, lascas e o clarao do tiro
function lutaNaFrente(ox, chaoY) {
  for (const l of cena.lascas || []) px(ctx, ox + Math.round(l.x), chaoY + Math.round(l.y) - 1, l.w, 1, l.cor);
  const L = cena.luta; if (!L) return;
  for (const z of L.z) {
    const tr = z.tonto > 0.2 ? (Math.floor(cena.t * 18) % 2 ? 1 : -1) : 0;
    const dx = ox + Math.round(z.x) - QL / 2 + tr, dy = chaoY - 63, q = z.agarrando ? 0 : z.quadro, b = BOB[q] || 0, ergue = z.agarrando ? -4 : z.preparo > 0 ? -2 : 0;
    const I = n => (z.olha < 0 ? espelho[n] : imgs[n]);
    if (!I('zumbiCorpo')) continue;
    sombraPe(dx + QL / 2, chaoY, 22, 0.3);
    ctx.drawImage(I('zumbiBracos'), (z.bracos.tras > 0 ? 1 : 3) * QL, 0, QL, QA, dx, dy + b + ergue, QL, QA);
    ctx.drawImage(I('zumbiCorpo'), q * QL, 0, QL, QA, dx, dy, QL, QA);
    ctx.drawImage(I('zumbiCabecas'), (z.cabeca * 2 + (z.boca > 0 ? 1 : 0)) * QL, 0, QL, QA, dx, dy + b, QL, QA);
    ctx.drawImage(I('zumbiBracos'), (z.bracos.frente > 0 ? 0 : 2) * QL, 0, QL, QA, dx, dy + b + ergue, QL, QA);
    for (const [fx, fy] of z.furos) px(ctx, dx + QL / 2 + fx * z.olha, chaoY + fy, 1, 1, '#5c0a0f');
  }
  for (const g of L.gotas) px(ctx, ox + Math.round(g.x), chaoY + Math.round(g.y), g.s, g.s, g.cor);
  if (L.clarao > 0) { const at = cena.atores[L.quem], x = ox + Math.round(at.x) + at.olha * 31; const cfg = cena.def.apartamento || {}; luzRecorte(ox, chaoY - (cfg.altura || 106), cfg.largura || 500, (cfg.altura || 106) + 4); luzPonto(x, chaoY - 22, 84, '#ffe6b0', 4, 0.8); luzSemRecorte(); brilhoPonto(x, chaoY - 22, 16, '#fff0c0', 0.8, 3); }
}
function lutaNoChao(ox, chaoY) {   // por cima do piso
  const L = cena.luta; if (!L) return;
  for (const p of L.pocas) { const w = Math.round(p.r * 2), x = ox + Math.round(p.x - p.r); px(ctx, x, chaoY, w, 3, '#5a070c'); if (w > 4) px(ctx, x + 1, chaoY, w - 2, 2, '#8a1015'); if (w > 10) px(ctx, x + 3, chaoY, w - 7, 1, '#a8161c'); }
  for (const m of L.manchas) if (m.chao) px(ctx, ox + m.x, chaoY + m.y, m.w, 1, m.cor);
}
// na hora do aperto a escopeta sai do descanso e aponta. Devolve false quando e pra desenhar no descanso
function desenharMira(a, dx, dy, f) {
  const L = cena.luta, mira = (cena.arromba && a.arma) || (L && L.arma !== 'machado' && L.quem === a.id && (L.ativa || L.fimT > 0));
  if (!mira) return false;
  const rec = L && L.recuo > 0 ? 2 : 0;
  desenharArmaNoAtor(ctx, 'escopeta', a.id, dx + QL / 2, dy + 63, f, { coice: rec, bombeou: !L || L.bombeou, clarao: !!L && L.clarao > 0 });
  return true;
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena5(est) {
  if (dialogo.ativo && dialogo.escolha) est.escolha = { id: dialogo.escolha, pergunta: dialogo.texto, opcoes: dialogo.opcoes.map((o, i) => ({ n: i + 1, texto: o.texto, marca: o.marca })), haQuantoTempo: +dialogo.t.toFixed(1), tirosPelaDemora: dialogo.demorou };
  if (cena.alerta && cena.alerta.estado !== 'fechado') est.alerta = { estado: cena.alerta.estado, celularDe: cena.alerta.dono || 'todos', texto: 'Alerta extremo da Defesa Civil: surto biologico grave, trancar portas e janelas' };
  if (cena.arromba) est.portaDoAp = 'sendo arrombada'; else if (cena.portaQuebrada) est.portaDoAp = 'arrombada, caida no chao';
  const L = cena.luta;
  if (L) est.luta = { ativa: L.ativa, quem: L.quem, mortos: L.mortos, total: L.total, cartuchos: L.cart, recarregando: L.recarregando, agarrado: L.preso > 0, zumbis: L.z.map(z => ({ id: z.id, x: Math.round(z.x), vida: z.vida, estado: z.agarrando ? 'agarrando' : z.tonto > 0 ? 'tonto' : z.preparo > 0 ? 'vai agarrar' : 'andando' })) };
}
