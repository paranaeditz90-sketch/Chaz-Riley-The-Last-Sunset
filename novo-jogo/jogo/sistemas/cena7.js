// CENAS 7 e 8 (caminho FUGIR, roteiro em dados/cena7.json): dentro do carro, a avenida travada com a ambulancia batida,
// o posto apagado (mangueira e galoes) e a foto do Andy. Usa o carro aberto da Cena 6, o trecho jogavel da Cena 2 e os
// zumbis da luta da Cena 5 (so o desenho e o sangue: aqui ninguem atira, o LM empurra e segue).
// O que fica pro Ato 2: historia.foto ('guardar', 'mostrar' ou 'jogar') e historia.galoes (quantos sobraram).

for (const [id, c] of [['btCena7', 'carro7'], ['btCena8', 'carro8']]) {
  const b = document.getElementById(id);
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena(c); });
}
const c7 = () => cena.c7 || (cena.c7 = {});
const btAcaoCena = document.getElementById('acaoCena');
if (btAcaoCena) btAcaoCena.addEventListener('pointerdown', ev => { ev.preventDefault(); fazerAcaoCena(); });
const COR_CARRO = '#a8382e';   // o vermelho do urso
Object.assign(FONTE, { J: ['001', '001', '001', '101', '010'] });   // pra placa da LOJA
const EMP = { vel: 17, encosta: 39, porZumbi: 1.7, pesoCheio: [1, 0.72, 0.52, 0.38, 0.28, 0.22] };   // encosta = do meio do LM ate o zero da ambulancia

// ---------- botao de acao e dica (dentro do trecho jogavel) ----------
let acaoNaTela = '', dicaNaTela = '';
function porAcao7(a) {
  c7().acao = a;
  const t = a ? a.texto : ''; if (t === acaoNaTela) return; acaoNaTela = t;
  if (btAcaoCena) { if (t) btAcaoCena.textContent = t; btAcaoCena.classList.toggle('on', !!t); }
}
function dica7(t) {
  t = t || ''; if (t === dicaNaTela || !dicaLutaEl) return; dicaNaTela = t;
  if (t) dicaLutaEl.textContent = t;
  dicaLutaEl.classList.toggle('on', !!t);
}
function acaoCenaPronta() { return !!(cena.ativa && cena.c7 && cena.c7.acao && jogavelAtivo() && !dialogo.ativo); }
function fazerAcaoCena() { if (acaoCenaPronta()) cena.c7.acao.fazer(); }
let sirene7 = null;
function limparCena7() {
  acaoNaTela = 'x'; if (btAcaoCena) btAcaoCena.classList.remove('on');
  dicaNaTela = ''; if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  if (sirene7) { fecharLoop(sirene7, 0.15); sirene7 = null; }
}
function comecarJog7(at) {
  at.controlado = true; at.alvoX = null; at.aoChegar = null; at.vel = 0;
  c2().jog = { quem: at.id, ate: 1e9, de: -60, dica: true, x0: at.x, andou: false, t: 0 };
  ent.pedido = false; cena.esperando = { tipo: 'jogavel' };
}
function pararJog7() {
  c2().jog = null; porAcao7(null); dica7('');
  for (const k in cena.atores) { const q = cena.atores[k]; q.controlado = false; q.vel = 0; q.anim = 'parado'; q.tParado = 0; q.arma = false; }
}
function andar7(q, alvo, vel, dt) {   // anda ate o alvo na velocidade dada; devolve se chegou
  const d = alvo - q.x, v = Math.min(Math.abs(d), vel * dt);
  if (Math.abs(d) < 1.5) { if (q.anim !== 'parado') { q.anim = 'parado'; q.tParado = 0; } q.tParado += dt; return true; }
  q.x += Math.sign(d) * v; q.olha = Math.sign(d); q.anim = 'andar'; q.dist += v;
  while (q.dist >= FIS.pxPorQuadro) { q.dist -= FIS.pxPorQuadro; q.quadro = (q.quadro + 1) % 8; }
  return false;
}

// ---------- acoes do roteiro ----------
function acaoCena7(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem], C = c7(), cfg = cena.def[cena.def.cenario] || {};
  if (acaoEstrada3d(p)) return true;
  const dura = () => { cena.esperando = { tipo: 'tempo', seg: p.seg || 1 }; return true; };
  const segue = () => { proximoPasso(); return true; };
  if (a === 'montarCena7') {
    C.t = 0; C.desl = 0; C.vel = cfg.velocidade || 0; C.zn = 0;
    if (cena.def.cenario === 'avenida7') C.amb = { x: cfg.ambulancia, de: cfg.ambulancia, ate: cfg.livre, nivel: 0.25, desligada: false, empurra: false, tEmp: 0, ruido: 0, bote: 0, giro: 0 };
    if (cena.def.cenario === 'posto8') C.posto = { vazios: 0, cheios: 0, entregues: 0, mangueira: false, pegos: {}, busca: null, enche: null, encheu: 0, ruido: 0, pocas: [] };
    C.carro = { x: cfg.carro, giro: 0, vel: 0, luz: true };
    if (cena.def.cenario !== 'carro7') cena.luta = { ativa: false, quem: 'lm', total: 99, mortos: 0, nasceram: 0, t: 0, fimT: 0, prox: 9, z: [], corpos: [], gotas: [], manchas: [], pocas: [], cart: 0, clarao: 0, recuo: 0, preso: 0, tiros: 0 };
    return segue();
  }
  if (a === 'frear7') { C.freia = { t: 0, seg: p.seg || 2, de: C.vel }; if (p.som) som(p.som); return dura(); }
  if (a === 'panorama7') { C.pan7 = { t: 0, seg: p.seg || 4 }; return dura(); }
  if (a === 'descerDoCarro') {
    som('porta_abre'); C.desce = { t: 0 }; return dura();
  }
  if (a === 'empurrar7' && at) { C.emp = p; comecarJog7(at); return true; }
  if (a === 'verMotorista') { const A = C.amb; definirZoom(c2(), 2, A.x + 12, -42, 0.7); A.bote = 1.2; som('zumbi_gemido', { zumbi: 'motorista' }); return dura(); }
  if (a === 'embarcar7') { C.embarca = { t: 0, seg: p.seg, x0: C.carro.x, para: (cena.atores.lm || { x: 300 }).x - 78, fez: 0 }; return dura(); }
  if (a === 'galoes8' && at) { C.gal = p; comecarJog7(at); return true; }
  if (a === 'procurar8') { C.busca8 = { t: 0, n: 0 }; return dura(); }
  if (a === 'foto8') {
    C.foto = { estado: p.estado, t: 0 }; som('papel');
    if (p.estado === 'cai') { C.busca8 = null; const c = cena.atores.chaz; if (c) c.tParado = 0; }
    return dura();
  }
  if (a === 'lembrarFoto') { historia.foto = p.escolha; evento('historia_foto', { escolha: p.escolha }); return segue(); }
  if (a === 'passarFoto') { C.passa = { t: 0, por: p.por, seg: p.seg || 3, n: -1 }; return dura(); }
  if (a === 'fotoNoChao') { C.fotoChao = { t: 0 }; const x = cfg.foto; cena.camX = x - vistaL / 2; definirZoom(c2(), 1.7, x, -10, 0); definirZoom(c2(), 3, x, -10, 6); return dura(); }
  return false;
}

// ---------- infectados: chegam andando, agarram, o LM empurra ----------
function nascerInfectado7(x) {
  const L = cena.luta, C = c7(), n = ++C.zn;
  L.z.push({ id: 'noite' + n, x, vx: 0, olha: -1, cabeca: n % 2, bracos: { frente: 1, tras: n % 3 ? 1 : 0 }, vida: 3, vel: 44 + (n % 3) * 6, quadro: n % 8, dist: 0, tonto: 0, preparo: 0, boca: 0, agarrando: false, furos: [], surge: 1 });
  som('zumbi_gemido', { zumbi: 'noite' + n }); evento('cena_infectado', { n });
}
function infectadoPerto7(lm) { return (cena.luta ? cena.luta.z : []).find(z => Math.abs(z.x - lm.x) < 40 && z.tonto <= 0); }
function empurrarInfectado7(z) {
  z.agarrando = false; z.preparo = 0; z.tonto = 2.4; z.vx = Math.sign(z.x - cena.atores.lm.x || 1) * 210; z.boca = 0;
  z.foi = (z.foi || 0) + 1;
  if (z.foi > 1) {   // no segundo empurrao ele cai e bate a cabeca: quem joga nunca fica preso no mesmo infectado
    const L = cena.luta, dir = Math.sign(z.vx) || 1;
    sangrar(z.x, -8, 12, dir, 0.6); L.corpos.push({ folha: folhaChao(z), semCabeca: false, x: z.x + dir * 14, olha: z.olha, t: 0, vx: dir * 45, n: L.corpos.length }); L.pocas.push({ x: z.x + dir * 22, r: 1, max: 8 });
    L.z.splice(L.z.indexOf(z), 1); som('gore');
  }
  cena.luta.preso = 0; som('zumbi_empurra'); tremer(2); evento('cena_empurrou_zumbi', { zumbi: z.id });
}
function passoInfectados7(dt, lm, alvoX, podeAgarrar, aoAgarrar) {
  const L = cena.luta; L.preso = Math.max(0, L.preso - dt);
  let antes = null;
  for (const z of L.z.slice().sort((m, n) => Math.abs(m.x - alvoX) - Math.abs(n.x - alvoX))) {
    const d = alvoX - z.x; z.boca = Math.max(0, z.boca - dt);
    let quer = 0;
    if (z.tonto > 0) z.tonto -= dt;
    else {
      z.olha = d < 0 ? -1 : 1;
      if (z.agarrando) { z.boca = 0.2; if (L.preso <= 0) empurrarInfectado7(z); }   // demorou: o LM empurra sozinho
      else if (z.preparo > 0) { z.preparo -= dt; if (z.preparo <= 0 && podeAgarrar && Math.abs(d) < 34 && L.preso <= 0) { z.agarrando = true; L.preso = 1.1; som('zumbi_agarra'); tremer(2); aoAgarrar(z); evento('cena_agarrado', { zumbi: z.id }); } }
      else if (Math.abs(d) <= 27) { if (podeAgarrar && L.preso <= 0) { z.preparo = 0.6; z.boca = 0.6; } }
      else if (!antes || Math.abs(antes.x - z.x) > 22 || antes.tonto > 0) quer = z.olha;
    }
    z.vx += (quer * z.vel - z.vx) * Math.min(1, dt * (z.tonto > 0 ? 5 : 20)); z.x += z.vx * dt;
    if (podeAgarrar && z.tonto <= 0 && Math.abs(alvoX - z.x) < 24) z.x = alvoX - z.olha * 24;   // nao atravessa o LM
    if (Math.abs(z.vx) > 3 && z.tonto <= 0) { z.dist += Math.abs(z.vx) * dt; while (z.dist >= 5) { z.dist -= 5; z.quadro = (z.quadro + 1) % 8; } }
    antes = z;
  }
}

// ---------- passo ----------
function passoCena7(dt) {
  const C = cena.c7; if (!C) return;
  C.t += dt;
  const F = C.freia;
  if (F) { F.t += dt; C.vel = F.de * Math.max(0, 1 - F.t / (F.seg * 0.8)); }
  C.desl += (C.vel || 0) * dt;
  if (C.pan7) C.pan7.t += dt;
  if (C.foto) C.foto.t += dt;
  const B = C.busca8;
  if (B) { B.t += dt; if (Math.floor(B.t * 3) !== B.n) { B.n = Math.floor(B.t * 3); som(B.n % 2 ? 'papel' : 'mochila', {}); const c = cena.atores.chaz; if (c && B.n % 3 === 0) c.pulo = 0.15; } }
  const P = C.passa;
  if (P) { P.t += dt; const n = Math.min(P.por.length - 1, Math.floor(P.t / P.seg * P.por.length)); if (n !== P.n) { P.n = n; som('papel'); } }
  if (cena.def.cenario === 'avenida7') passoAvenida7(dt, C);
  if (cena.def.cenario === 'posto8') passoPosto8(dt, C);
}
function passoAvenida7(dt, C) {
  const A = C.amb; if (!A) return;
  const lm = cena.atores.lm, ch = cena.atores.chaz, ri = cena.atores.rilley, J = c2().jog, L = cena.luta;
  A.bote = Math.max(0, A.bote - dt);
  A.empurra = false;
  if (C.desce) {
    const antes = C.desce.t; C.desce.t += dt;
    [['lm', 0.1], ['chaz', 0.45], ['rilley', 0.8]].forEach(([k, t]) => { if (antes < t && C.desce.t >= t) { cena.atores[k].oculto = false; som('passo', { personagem: k }); } });
    if (C.desce.t > 1 && antes <= 1) { C.desce = null; som('porta_fecha'); }
  }
  if (J && C.emp && !dialogo.ativo) {
    if (C.cabine) passoCabine7(dt, C, lm);
    else {
      const lim = A.x - EMP.encosta; J.velMax = undefined;
      if (L.preso > 0) J.velMax = 0;
      const encostou = lm.x >= lim;
      if (encostou) {
        const anda = lm.olha > 0 && ent.dir > 0 && L.preso <= 0 ? Math.min(lm.x - lim, EMP.vel * dt) : 0;
        A.x = Math.min(A.ate, A.x + anda); lm.x = A.x - EMP.encosta;
        if (anda > 0) { A.empurra = true; A.tEmp += dt; A.giro += anda / AMB.r; J.velMax = EMP.vel; }
      }
      const perto = lm.x >= lim - 1.5;
      lm.arma = perto && ent.dir > 0 && L.preso <= 0 ? 'bracos' : false; lm.bracos = { perto: [22, 25], longe: [21, 29] };
      if (A.empurra && Math.floor(A.tEmp * 3) !== A.n) { A.n = Math.floor(A.tEmp * 3); som('arrasta'); tremer(0.7); }
      // os outros dois: o Chaz empurra junto, um passo atras; Rilley fica olhando a rua
      if (ch) { ch.controlado = true; const ok = andar7(ch, lm.x - 24, A.empurra ? EMP.vel + 3 : 80, dt); if (ok || A.empurra) ch.olha = 1; ch.arma = A.empurra ? 'bracos' : false; ch.bracos = { perto: [17, 24], longe: [15, 28] }; }
      if (ri) { ri.controlado = true; if (andar7(ri, lm.x - 62, 75, dt)) ri.olha = Math.sin(C.t * 0.7) > 0.4 ? -1 : 1; }
      // barulho: com a sirene berrando vem gente; desligada, so o metal arrastando
      if (A.empurra) A.ruido += dt * (A.desligada ? 0.22 : 1);
      if (A.ruido > EMP.porZumbi && L.z.length < 3) { A.ruido = 0; nascerInfectado7(Math.min((cena.camX || 0) + vistaL + 20, A.x + 230)); }
      passoInfectados7(dt, lm, lm.x, true, () => { mudarEmocao('lm', 'assustado', 'cena'); });
      // o que da pra fazer agora
      const z = infectadoPerto7(lm);
      if (z) porAcao7({ texto: 'Empurrar', fazer: () => empurrarInfectado7(z) });
      else if (!A.desligada && lm.x > lim - 26) porAcao7({ texto: 'Desligar sirene', fazer: () => { if (!C.viu) { C.viu = true; C.querCabine = true; pararJog7(); irPraRotulo(C.emp.motorista); } else C.cabine = { t: 0, de: lm.x }; } });
      else porAcao7(null);
      dica7(z ? 'Empurra! Botão Empurrar ou tecla E' : !perto && !A.tEmp ? 'Anda até a ambulância' : A.tEmp < 1.6 ? 'Segura pra direita pra empurrar' : !A.desligada && A.ruido > 1 ? 'A sirene tá chamando eles' : '');
      if (C.querCabine && C.viu && !z) { C.querCabine = false; C.cabine = { t: 0, de: lm.x }; }
      if (!C.viu && A.tEmp > 0.9) { C.viu = true; pararJog7(); irPraRotulo(C.emp.motorista); }
      else if (A.x >= A.ate) { C.passou = true; pararJog7(); irPraRotulo(C.emp.pronto); }
    }
  }
  const E = C.embarca, K = C.carro;
  if (E) {   // o carro encosta, eles entram, e passa
    const antes = E.t; E.t += dt;
    const x = E.t < 1.7 ? entre(E.x0, E.para, suave(E.t / 1.7)) : E.t < 3.4 ? E.para : E.para + 0.5 * 150 * (E.t - 3.4) ** 2;
    K.giro += (x - K.x) / 10; K.x = x;
    if (antes < 1.7 && E.t >= 1.7) som('porta_abre');
    ['rilley', 'chaz', 'lm'].forEach((k, i) => { const q = cena.atores[k]; if (E.t > 1.7 + i * 0.4 && !q.oculto) { q.oculto = true; som('passo', { personagem: k }); } else if (!q.oculto && E.t > 0.2) q.olha = -1; });
    if (antes < 3.2 && E.t >= 3.2) { som('porta_fecha'); som('pneu_cantando'); }
    passoInfectados7(dt, lm, A.x + 75, false);   // a sirene (ou o motorista gemendo) segura eles na ambulancia
  }
  // sirene: morrendo sozinha, berra a cada empurrao
  const quer = A.desligada ? 0 : A.empurra ? 1 : C.passou ? 0.5 : 0.16 + 0.12 * Math.sin(C.t * 1.7);
  A.nivel += (quer - A.nivel) * Math.min(1, dt * (quer > A.nivel ? 6 : 1.1));
  if (audioPronto()) {
    if (!sirene7 && !A.desligada) sirene7 = abrirLoop('sirene_loop', { vol: 0, filtro: true, entra: 0.05 });
    if (sirene7) try {
      const t = audioCtx.currentTime; sirene7.ganho.gain.setTargetAtTime(0.42 * A.nivel, t, 0.06);
      sirene7.fonte.playbackRate.setTargetAtTime(0.5 + 0.5 * A.nivel, t, 0.12);   // sem forca, ela afunda
      if (sirene7.filtro) sirene7.filtro.frequency.setTargetAtTime(500 + 4500 * A.nivel, t, 0.08);
    } catch (e) {}
  }
}
function passoCabine7(dt, C, lm) {   // vai ate a janela, passa a pata por cima do motorista e desliga. O cinto segura ele
  const K = C.cabine, A = C.amb, antes = K.t, J = c2().jog; J.velMax = 0; porAcao7(null); dica7('');
  const alvo = A.x + 52;
  if (K.fase === undefined) { K.fase = 0; som('passo', { personagem: 'lm' }); }
  if (K.fase === 0) { lm.dy = Math.min(5, (lm.dy || 0) + 14 * dt); if (andar7(lm, alvo, 85, dt)) { K.fase = 1; K.t = 0; lm.olha = -1; } return; }
  if (K.fase === 2) { lm.arma = false; lm.dy = Math.max(0, lm.dy - 5 * dt); if (andar7(lm, A.x - EMP.encosta - 6, 85, dt)) { lm.dy = 0; lm.olha = 1; C.cabine = null; } return; }
  K.t += dt; lm.anim = 'parado'; lm.olha = -1;
  if (K.t > 0.35 && K.t < 1.9) { lm.arma = 'bracos'; lm.bracos = { perto: [22, 29], longe: [9, 22] }; } else lm.arma = false;
  if (antes < 0.9 && K.t >= 0.9) { A.bote = 1.1; som('zumbi_agarra'); som('zumbi_gemido', { zumbi: 'motorista' }); tremer(3); lm.pulo = 0.2; mudarEmocao('lm', 'assustado', 'cena'); evento('cena_cinto', {}); }
  if (antes < 1.7 && K.t >= 1.7) { som('interruptor'); A.desligada = true; A.nivel = Math.min(A.nivel, 0.3); evento('sirene_desligada', {}); if (sirene7) { fecharLoop(sirene7, 0.25); sirene7 = null; } }
  if (K.t >= 2.3) K.fase = 2;
}
function passoPosto8(dt, C) {
  const G = C.posto, cfg = cena.def.posto8, lm = cena.atores.lm, J = c2().jog, L = cena.luta, K = C.carro;
  const X = C.fotoChao;
  if (X) {
    X.t += dt;
    if (X.t > 2.2) { if (!X.saiu) { X.saiu = true; som('onibus_parte'); } const v = 55 * (X.t - 2.2); K.x += v * dt; K.giro += v * dt / 10; }
    return;
  }
  if (!J || !C.gal || dialogo.ativo) return;
  const pesa = EMP.pesoCheio[Math.min(5, G.cheios)];
  J.velMax = L.preso > 0 || G.enche || G.busca ? 0 : G.cheios ? FIS.velMax * pesa : undefined;
  if (lm.x > cfg.caminhao + 8) lm.x = cfg.caminhao + 8;
  if (lm.x < cfg.carro + 40) lm.x = cfg.carro + 40;
  lm.arma = G.cheios || G.enche ? 'bracos' : false;
  lm.bracos = G.enche ? { perto: [16, 24], longe: [14, 20] } : { perto: [-5, 20], longe: [12, 21] };
  // barulho de lata e cheiro de gente: depois do primeiro galao aparece alguem na estrada, de vez em quando
  if (G.encheu) G.ruido += dt;
  if (G.ruido > 13 && L.z.length < 2 && C.zn < 5) { G.ruido = 0; nascerInfectado7(Math.min(cfg.fim, Math.max(lm.x + 230, (cena.camX || 0) + vistaL + 20))); }
  passoInfectados7(dt, lm, lm.x, true, () => {
    G.enche = null; G.busca = null;
    if (G.cheios) { G.cheios--; G.vazios++; G.pocas.push({ x: lm.x + 14, r: 3 }); som('galao'); evento('galao_derramou', {}); }   // no susto derrama um: volta a ser galao vazio
  });
  for (const p of G.pocas) p.r = Math.min(13, p.r + dt * 9);
  if (G.busca) {
    G.busca.t += dt; if (Math.floor(G.busca.t * 5) !== G.busca.n) { G.busca.n = Math.floor(G.busca.t * 5); if (G.busca.n % 2) som('metal'); }
    if (G.busca.t >= 1) {
      const p = G.busca.p; G.busca = null; G.pegos[p.id] = true; G.vazios += p.galoes || 0; if (p.mangueira) G.mangueira = true;
      G.achou = { t: 0, texto: (p.mangueira ? 'A mangueira' : '') + (p.mangueira && p.galoes ? ' e ' : '') + (p.galoes ? p.galoes + (p.galoes > 1 ? ' galões vazios' : ' galão vazio') : '') };
      som('mochila', {}); evento('cena_achou', { onde: p.id, galoes: p.galoes || 0, mangueira: !!p.mangueira });
    }
  }
  if (G.enche) {
    const antes = G.enche.t; G.enche.t += dt;
    if (Math.floor(antes / 0.5) !== Math.floor(G.enche.t / 0.5)) som('gole');
    if (G.enche.t >= 2.4) { G.enche = null; G.vazios--; G.cheios++; G.encheu++; som('galao'); evento('galao_cheio', { nasMaos: G.cheios }); }
  }
  const noCarro = lm.x <= cfg.carro + 74, noCaminhao = Math.abs(lm.x - cfg.caminhao) < 30;
  if (noCarro && G.cheios) { G.entregues += G.cheios; G.cheios = 0; som('galao'); evento('galoes_no_carro', { total: G.entregues }); }
  if (G.achou) { G.achou.t += dt; if (G.achou.t > 2.2) G.achou = null; }
  const falta = cfg.precisa - G.entregues, ponto = cfg.pontos.find(p => !G.pegos[p.id] && Math.abs(p.x - lm.x) < 24), z = infectadoPerto7(lm);
  const ir = () => { historia.galoes = Math.max(0, G.entregues - cfg.precisa); evento('historia_galoes', { sobraram: historia.galoes }); pararJog7(); irPraRotulo(C.gal.pronto); };
  if (z) porAcao7({ texto: 'Empurrar', fazer: () => empurrarInfectado7(z) });
  else if (G.enche || G.busca) porAcao7(null);
  else if (ponto) porAcao7({ texto: 'Procurar', fazer: () => { G.busca = { t: 0, p: ponto, n: 0 }; } });
  else if (noCaminhao && G.mangueira && G.vazios) porAcao7({ texto: 'Encher galão', fazer: () => { lm.olha = 1; G.enche = { t: 0 }; } });
  else if (noCarro && falta <= 0) porAcao7({ texto: falta ? 'Ir (sobra ' + -falta + ')' : 'Ir embora', fazer: ir });
  else porAcao7(null);
  dica7(z ? 'Empurra! Botão Empurrar ou tecla E' : G.achou ? G.achou.texto : G.enche ? 'Enchendo...' : !G.mangueira ? (noCaminhao ? 'O tanque dele tá cheio. Falta a mangueira' : 'Acha uma mangueira e galões') :
    G.cheios ? (G.cheios > 1 ? G.cheios + ' cheios. Pesa' : '1 cheio. Leva pro carro') : G.vazios && noCaminhao ? '' : falta > 0 ? 'O carro precisa de ' + falta : 'Já dá pra ir. O que passar é sobra');
}

// ---------- os bracos do proprio sprite, soltos do corpo (empurrando, carregando) ----------
function ombros7(a, dx, dy) {
  const f = a.olha < 0 ? -1 : 1, cx = dx + QL / 2, pes = pesAndando(a, dy), W = OMBRO_DE[a.sprite] || OMBRO_PARADO, B = a.bracos || { perto: [8, 18], longe: [8, 18] };
  const mao = ([x, alt]) => [cx + f * x, pes - alt];
  return { f, perto: [cx + f * (W[0] - 26), pes - 63 + W[1]], longe: [cx + f * (W[2] - 26), pes - 63 + W[3]], mP: mao(B.perto), mL: mao(B.longe) };
}
function galoesNaMao7(a) { const G = cena.c7 && cena.c7.posto; return a.id === 'lm' && G ? (G.enche ? 1 : G.cheios) : 0; }
function bracosAtras(a, dx, dy) {
  const O = ombros7(a, dx, dy), n = galoesNaMao7(a), G = cena.c7 && cena.c7.posto;
  if (n > 1 && !G.enche) { if (n > 3) desenharGalao(O.mL[0] + O.f * 7, O.mL[1] + 15, true); desenharGalao(O.mL[0], O.mL[1] + 15, true); }
  desenharBraco(ctx, a.sprite, coresPata(a.sprite), true, O.longe, O.mL, O.f);
}
function bracosFrente(a, dx, dy) {
  const O = ombros7(a, dx, dy), n = galoesNaMao7(a), G = cena.c7 && cena.c7.posto;
  if (n && G.enche) { desenharGalao(O.mP[0] + O.f * 4, dy + 64, false); const k = Math.min(1, G.enche.t / 2.4), x = Math.round(O.mP[0] + O.f * 4) - 8; px(ctx, x, dy + 40, 17, 4, '#1b1310'); px(ctx, x + 1, dy + 41, Math.round(15 * k), 2, '#f0c040'); }
  else if (n) { if (n > 2) desenharGalao(O.mP[0] - O.f * 7, O.mP[1] + 15, true); if (n > 4) desenharGalao(O.mP[0] - O.f * 13, O.mP[1] + 15, true); desenharGalao(O.mP[0], O.mP[1] + 15, true); }
  desenharBraco(ctx, a.sprite, coresPata(a.sprite), false, O.perto, O.mP, O.f);
}

// ---------- coisas ----------
function desenharGalao(x, base, cheio, c = ctx) {   // galao vermelho de gasolina: x = meio, base = onde encosta no chao
  x = Math.round(x) - 6; base = Math.round(base);
  px(c, x, base - 13, 13, 13, '#1b1014'); px(c, x + 2, base - 16, 8, 4, '#1b1014'); px(c, x + 4, base - 15, 4, 2, '#5a4030');
  px(c, x + 1, base - 12, 11, 11, '#c03428'); px(c, x + 1, base - 12, 11, 2, '#ea6a52'); px(c, x + 1, base - 4, 11, 3, '#8a2018');
  for (let i = 0; i < 6; i++) { px(c, x + 3 + i, base - 9 + i, 1, 1, '#8a2018'); px(c, x + 8 - i, base - 9 + i, 1, 1, '#8a2018'); }
  px(c, x + 10, base - 15, 3, 3, cheio ? '#f0c040' : '#3a2a24');
}
// a foto: moldura branca com o urso, a cachorra caramelo e o Andy no meio, de mao dada (os sprites do proprio jogo)
function desenharFotoGrande(cx, cy, verso, larg) {
  const W = 132, H = 118, k = larg === undefined ? 1 : larg, w = Math.max(2, Math.round(W * k)), x = Math.round(cx - w / 2), y = Math.round(cy - H / 2);
  px(ctx, x + 3, y + 4, w, H, 'rgba(0,0,0,.45)'); px(ctx, x - 1, y - 1, w + 2, H + 2, '#1b1310'); px(ctx, x, y, w, H, verso ? '#ddd0b0' : '#efe8d6');
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, H); ctx.clip(); ctx.translate(cx, y); ctx.scale(k, 1); ctx.translate(-W / 2, 0);
  const r = (a, b, c, d, cor) => px(ctx, a, b, c, d, cor);
  if (verso) {
    for (let i = 0; i < 46; i++) r(Math.floor(hash(i, 1, 71) * W), Math.floor(hash(i, 2, 71) * H), 1 + i % 3, 1, i % 2 ? '#cdbd98' : '#e8dcc0');
    r(0, 0, W, 2, '#efe4c8'); r(0, H - 3, W, 3, '#b8a884'); r(94, 0, 1, H, '#cbbb96'); r(95, 0, 1, H, '#ece0c4');
    escreverCaneta(W / 2 - 41, 48, '#28407e');
  } else {
    r(8, 8, W - 16, 86, '#6e8a5e');
    r(8, 8, W - 16, 44, '#e8c890'); r(8, 20, W - 16, 32, '#dcb47c'); r(18, 14, 26, 24, '#8a6a4a'); r(20, 16, 22, 20, '#bfe0e8'); r(30, 16, 2, 20, '#8a6a4a'); r(20, 25, 22, 2, '#8a6a4a');   // sala, janela
    r(88, 12, 30, 18, '#8a6a4a'); r(90, 14, 26, 14, '#f0dca8'); r(98, 18, 10, 6, '#d88a5a');
    r(8, 66, W - 16, 28, '#9a5a42'); r(8, 66, W - 16, 3, '#ba7454'); for (let i = 0; i < 6; i++) r(12 + i * 19, 72, 12, 1, '#844a36');   // sofa
    ctx.save(); ctx.beginPath(); ctx.rect(8, 8, W - 16, 86); ctx.clip();
    const urso = imgs.ursoParado, cad = espelho.carameloParado, andy = imgs.andyParado;
    // o Andy em pe no meio dos dois, de mao dada (ele e crianca, nao recem-nascido: LM, 22/12)
    if (urso) ctx.drawImage(urso, 0, 0, QL, QA, 3, 24, QL, QA);
    if (cad) ctx.drawImage(cad, 0, 0, QL, QA, 77, 25, QL, QA);
    if (andy) ctx.drawImage(andy, 0, 0, QL, QA, 40, 24, QL, QA);
    const maos = (x0, y0, x1, y1, cor) => { for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + (x1 - x0) * i / 8), y = Math.round(y0 + (y1 - y0) * i / 8 + Math.sin(i / 8 * Math.PI) * 2); r(x - 2, y - 2, 5, 5, '#1b1310'); }
      for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + (x1 - x0) * i / 8), y = Math.round(y0 + (y1 - y0) * i / 8 + Math.sin(i / 8 * Math.PI) * 2); r(x - 1, y - 1, 3, 3, cor); } r(Math.round(x1) - 2, Math.round(y1) - 2, 5, 5, '#f4c060'); r(Math.round(x1) - 2, Math.round(y1) - 2, 5, 1, '#1b1310'); };
    maos(41, 68, 53, 74, '#8a572d'); maos(90, 69, 76, 74, '#c87830');
    ctx.restore();
    ctx.globalAlpha = 0.13; r(8, 8, W - 16, 86, '#ffb050'); ctx.globalAlpha = 0.16; for (let i = 0; i < 34; i++) r(92 - i, 8 + i * 2, 14, 2, '#ffffff'); ctx.globalAlpha = 1;
    r(8, 8, W - 16, 1, '#c8bca0'); r(8, 8, 1, 86, '#c8bca0');
  }
  ctx.restore();
}
// "Andy, 3 anos" de caneta: cada letra e um risco (pontos numa grade), um pouco deitado
const CANETA = {
  A: [7, [[0, 12], [3, 0], [6, 12]], [[1, 8], [6, 7]]], n: [6, [[0, 5], [0, 12]], [[0, 7], [2, 5], [4, 6], [4, 12]]], d: [6, [[4, 6], [1, 6], [0, 9], [1, 12], [4, 11]], [[4, 0], [4, 12]]],
  y: [6, [[0, 5], [1, 10], [4, 10]], [[4, 5], [4, 14], [1, 16]]], ',': [4, [[1, 11], [0, 14]]], 3: [7, [[0, 1], [3, 0], [5, 2], [2, 5], [5, 8], [3, 12], [0, 11]]],
  m: [8, [[0, 5], [0, 12]], [[0, 7], [2, 5], [3, 6], [3, 12]], [[3, 7], [5, 5], [6, 6], [6, 12]]], e: [6, [[0, 9], [4, 8], [3, 5], [1, 5], [0, 9], [1, 12], [4, 11]]], s: [6, [[4, 5], [1, 5], [0, 7], [4, 10], [3, 12], [0, 12]]], ' ': [5],
  a: [6, [[4, 6], [1, 6], [0, 9], [1, 12], [4, 11]], [[4, 5], [4, 12]]], o: [6, [[1, 5], [3, 5], [4, 8], [3, 12], [1, 12], [0, 9], [1, 5]]]
};
function riscoPx(x0, y0, x1, y1, cor) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) px(ctx, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 2, 1, cor); }
function escreverCaneta(x, y, cor) {
  let i = 0;
  for (const ch of 'Andy, 3 anos') {
    const [w, ...ris] = CANETA[ch], b = y + Math.round(Math.sin(i * 1.9)) - Math.round(i * 0.25);
    for (const l of ris) for (let k = 1; k < l.length; k++) riscoPx(x + l[k - 1][0] * 1.1 - l[k - 1][1] * 0.15, b + l[k - 1][1], x + l[k][0] * 1.1 - l[k][1] * 0.15, b + l[k][1], cor);
    x += w * 1.1 + 1; i++;
  }
}
function fotoPequena7(x, y) {   // na pata de alguem, ou no chao
  x = Math.round(x); y = Math.round(y);
  px(ctx, x - 7, y - 6, 14, 12, '#1b1310'); px(ctx, x - 6, y - 5, 12, 10, '#efe8d6'); px(ctx, x - 5, y - 4, 10, 7, '#dcb47c');
  px(ctx, x - 4, y - 3, 3, 4, '#8a552b'); px(ctx, x + 1, y - 3, 3, 4, '#b8702a'); px(ctx, x - 1, y - 1, 3, 2, '#ffc85a'); px(ctx, x - 2, y + 1, 5, 2, '#a4c8e2');
}

// ---------- dentro do carro, andando na rua ou parado no posto ----------
const NOITE7 = ['#060811', '#0a0e1c', '#0f1428', '#151b36', '#1f2344', '#2f2a4c'];
function ceuNoite7(hz, brasa) {
  camadaDaTela('noite', () => {
    for (let i = 0; i < NOITE7.length; i++) { const y0 = Math.floor(hz * i / 6), y1 = Math.floor(hz * (i + 1) / 6); px(ctx, 0, y0, vistaL, y1 - y0 + 1, NOITE7[i]); if (i < 5) pontilhado(0, y1, vistaL, y1 & 1, NOITE7[i + 1]); }
  });
  for (let i = 0; i < 60; i++) { const y = Math.floor(hash(i, 2, 81) * hz * 0.7); if (Math.sin(cena.t * (1 + hash(i, 3, 81)) + i) > -0.6) px(ctx, Math.floor(hash(i, 1, 81) * vistaL), y, 1, 1, i % 5 ? '#5a6490' : '#c8d0ee'); }
  if (brasa !== undefined) { const f = 0.85 + Math.sin(cena.t * 5) * 0.06 + Math.sin(cena.t * 13) * 0.04; ctx.globalAlpha = 0.5 * f; for (let i = 0; i < 5; i++) discoPx(ctx, brasa, hz + 4, 90 - i * 16, 34 - i * 6, ['#3a2238', '#58283a', '#7e3234', '#a8482c', '#d06a30'][i]); ctx.globalAlpha = 1; }
}
function desenharCarro7() {
  const C = c7(), cfg = cena.def.carro7, meio = Math.round(vistaL / 2) - 4, tr = C.vel > 4 ? Math.round(Math.sin(C.t * 21) * 0.5 + Math.sin(C.t * 8.3) * 0.5) : 0, chaoY = topoDoLugar(146) + 114, D = C.desl;
  luzComecar('#62688c');
  ceuNoite7(chaoY - 40);
  px(ctx, 0, chaoY - 40, vistaL, 26, NOITE7[5]);   // o ceu desce ate o chao de longe: entre as arvores nao tinha nada pintado, e aparecia o resto do quadro anterior
  const passa = (par, larg) => { const ini = Math.floor(D * par / larg) - 1, l = []; for (let k = ini; k * larg - D * par < vistaL + larg; k++) l.push([k, Math.round(k * larg - D * par)]); return l; };
  if (cfg.fora === 'avenida') {
    for (const [k, x] of passa(0.25, 40)) { const h = 40 + Math.floor(hash(k, 1, 82) * 46); px(ctx, x, chaoY - 30 - h, 34, h, k % 2 ? '#0e1222' : '#12172a'); for (let i = 0; i < 10; i++) if (hash(k, i, 83) < 0.14) px(ctx, x + 4 + (i % 4) * 8, chaoY - 26 - h + Math.floor(i / 4) * 12, 3, 4, '#c89a50'); }
    for (const [k, x] of passa(0.6, 84)) { const h = 44 + Math.floor(hash(k, 2, 82) * 14); px(ctx, x, chaoY - 14 - h, 78, h, '#1a1c2c'); px(ctx, x, chaoY - 14 - h, 78, 2, '#262a40'); px(ctx, x + 6, chaoY - 42, 40, 28, '#101220'); for (let i = 0; i < 7; i++) px(ctx, x + 6, chaoY - 40 + i * 4, 40, 1, '#23263a'); px(ctx, x + 54, chaoY - 40, 14, 26, '#0e101a'); }
  } else {
    for (const [k, x] of passa(0.25, 30)) { const h = 18 + Math.floor(hash(k, 1, 84) * 18); for (let y = 0; y < h; y += 3) px(ctx, x + 14 - Math.round(y / h * 12), chaoY - 14 - h + y, Math.round(y / h * 24) + 2, 3, '#0a0f18'); }
    const px0 = Math.round(vistaL * 0.66 + (C.freia ? (1 - Math.min(1, C.freia.t / C.freia.seg)) * 90 : 0));   // o posto apagado la fora
    px(ctx, px0 - 80, chaoY - 88, 170, 12, '#1a1e30'); px(ctx, px0 - 80, chaoY - 80, 170, 3, '#5a2a30'); for (const x of [-66, 70]) px(ctx, px0 + x, chaoY - 76, 6, 62, '#171a2a'); for (const x of [-30, 20]) { px(ctx, px0 + x, chaoY - 50, 16, 36, '#1e2234'); px(ctx, px0 + x + 3, chaoY - 46, 10, 7, '#0c0e18'); }
  }
  px(ctx, 0, chaoY - 14, vistaL, 14, '#191a26'); px(ctx, 0, chaoY - 14, vistaL, 1, '#2c2e40');
  px(ctx, 0, chaoY, vistaL, vistaA - chaoY, '#15151e'); for (const [, x] of passa(1, 60)) px(ctx, x, chaoY + 18, 30, 2, '#4a4636');
  let clarao = 0;
  if (cfg.fora === 'avenida') for (const [k, x] of passa(1, 230)) {   // postes: quase todos apagados; os acesos varrem o carro
    px(ctx, x, chaoY - 130, 4, 130, '#0c0d16'); if (k % 3 === 0) continue;
    const d = Math.abs(x - meio) / 90; clarao = Math.max(clarao, 1 - d); luzPonto(x, chaoY - 70, 92, '#d8a870', 4, 1); brilhoPonto(x + 2, chaoY - 128, 16, '#ffd890', 0.4, 3);
  }
  const ch = cena.atores.chaz, F = C.foto, P = C.passa, PN = ABERTO.painel, patas = 58;   // patas: a altura em que se segura uma foto pra ela aparecer na janela
  ctx.save(); ctx.translate(0, tr);
  carroAberto6(meio, chaoY, C, { giro: D / 19, vel: C.vel, freia: !!C.freia, farol: cfg.fora === 'posto' && C.vel < 4 ? 0.35 : 1,
    atras: () => {
      if (!ch || ch.x > -40) return;   // o braco do Chaz por cima da cadeirinha
      desenharBraco(ctx, 'chaz', coresPata('chaz'), false, [meio + ch.x - 10, chaoY - 58], [meio + ch.x - 32, chaoY - 70], -1);
    },
    dentro: () => {
      // o painel: luz da reserva piscando (a bombinha laranja)
      if (cfg.reserva && Math.floor(cena.t * 1.7) % 2 === 0) { px(ctx, meio + PN[0] - 1, chaoY - 59, 4, 4, '#ff9a30'); px(ctx, meio + PN[0] + 3, chaoY - 58, 1, 3, '#ff9a30'); }
      if (C.busca8 && ch) {   // papel voando do porta-luvas
        px(ctx, meio + 48, chaoY - 57, 14, 3, '#4a4456'); px(ctx, meio + 50, chaoY - 54, 12, 7, '#08080c');
        for (let i = 0; i < 5; i++) { const t = (C.busca8.t * 1.1 + i * 0.37) % 1.6, x = meio + 54 - t * (14 + i * 7), y = chaoY - 54 - t * 40 + t * t * 34; px(ctx, Math.round(x), Math.round(y), 5, 4, i % 2 ? '#e8e2d0' : '#c8d4e0'); }
      }
      if (F && ch) {   // o que desce abaixo do vidro some atras da porta
        if (F.estado === 'cai') { const t = Math.min(1, F.t / 1.1), x = meio + 52 - t * 8 + Math.sin(t * 9) * 4, y = chaoY - 78 + t * 20; fotoPequena7(x, y); }
        if (F.estado === 'mao') fotoPequena7(meio + ch.x + 23, chaoY - patas);
        if (F.estado === 'guarda' && F.t < 1.1) { const t = suave(F.t / 1.1); fotoPequena7(meio + ch.x + 23 - t * 21, chaoY - patas + t * 16); }
      }
      if (P && P.n >= 0) {
        const pos = k => { const q = cena.atores[P.por[k]]; return meio + q.x + q.olha * 15; }, fr = P.t / P.seg * P.por.length - P.n, x = P.n > 0 ? entre(pos(P.n - 1), pos(P.n), suave(Math.min(1, fr / 0.4))) : pos(0);
        fotoPequena7(x, chaoY - patas + 2 - Math.round(Math.sin(Math.min(1, fr / 0.4) * Math.PI) * (P.n > 0 ? 8 : 0)));
      }
    }
  });
  if (cfg.reserva && Math.floor(cena.t * 1.7) % 2 === 0) { luzPonto(meio + PN[0] - 6, chaoY - 60, 40, '#e0904a', 4, 1); brilhoPonto(meio + PN[0] + 1, chaoY - 57, 7, '#ffa040', 0.45, 3); }
  ctx.restore();
  luzPonto(meio - 10, chaoY - 66, 120, misturar('#5c6484', '#e8c8a0', Math.round(Math.max(0, clarao) * 24) / 24), 5, 0.7);
  if (cfg.fora === 'posto') luzPonto(meio + 30, chaoY - 64, 100, '#8088b0', 4, 0.8);
  luzAplicar(0.45);
  if (F && (F.estado === 'frente' || F.estado === 'verso')) {   // a foto na cara da camera
    const t = F.t, entra = F.estado === 'frente' ? suave(Math.min(1, t / 0.4)) : 1;
    ctx.globalAlpha = 0.72 * entra; px(ctx, 0, 0, vistaL, vistaA, '#05060c'); ctx.globalAlpha = 1;
    const cy = vistaA / 2 + Math.round((1 - entra) * 60) + Math.round(Math.sin(C.t * 1.1)), gira = F.estado === 'verso' ? Math.min(1, t / 0.5) : 1;
    ctx.globalAlpha = entra; desenharFotoGrande(vistaL / 2, cy, F.estado === 'verso' && gira > 0.5, F.estado === 'verso' ? Math.abs(Math.cos(gira * Math.PI)) : 1); ctx.globalAlpha = 1;
  }
  cena.luzDoLugar = cfg.fora === 'posto' ? 'dentro do carro parado no posto apagado, so a luz da reserva' : 'dentro do carro, de noite, os postes varrendo o vidro';
}

// ---------- a avenida ----------
const CORES_PARADAS = ['#4a5a78', '#6a6e78', '#3e5a4c', '#7a6a4a', '#5a4664', '#8a8e96', '#2e3a5a'];
function carroParado7(x, y, lado, cor, sem) {   // carro largado: porta escancarada, tudo apagado
  const modelo = modeloDoCarro(cor), M = CARROS[modelo], A = arteCarro(modelo, cor);
  if (x < -90 || x > vistaL + 90) return;
  taparLuz(A, x, y, lado);
  ctx.save(); ctx.translate(x, y); if (lado < 0) ctx.scale(-1, 1);
  porArte(A, 0, 0);
  const c = M.coluna, meio = misturar(cor, '#1a1030', 0.3), esc = misturar(cor, '#120a1c', 0.6), claro = misturar(cor, '#ffffff', 0.25), r = (a, b, w, h, k) => px(ctx, a, y0 + b, w, h, k), y0 = 0;
  r(c + 1, -42, 13, 11, '#0b0910'); r(c + 1, -31, 20, 22, '#0b0910'); r(c + 14, -39, 3, 8, '#0b0910'); r(c + 17, -35, 3, 4, '#0b0910');   // o vao
  r(c + 3, -24, 9, 12, '#26202e'); r(c + 2, -35, 5, 12, '#2c2636'); r(c + 1, -10, 20, 1, '#5a5460');                                     // banco
  if (sem % 3 === 0) { r(c + 5, -40, 3, 1, '#ffe0a0'); }
  // a porta aberta vem pra perto da camera
  const dx = 21 + 1; r(dx - 1, -43, 12, 39, '#17111c'); r(dx, -30, 10, 25, meio); r(dx, -30, 10, 1, claro); r(dx, -14, 10, 9, esc); r(dx + 1, -42, 8, 11, '#3a4668'); r(dx + 1, -42, 8, 3, '#5d6c9c'); r(dx + 6, -25, 3, 2, claro);
  ctx.restore();
  for (const rx of M.rodas) desenharRodaV(lado > 0 ? x + rx : x - rx - 1, y - M.r, M.r, sem, 'carro');
  if (sem % 3 === 0) { luzPonto(x + lado * (c + 6), y - 34, 30, '#c8a060', 3, 0.9); }   // a luzinha de dentro ficou acesa
  if (sem % 4 === 3 && Math.floor(cena.t * 1.5) % 2) for (const [fx, fy] of [[M.farol - 6, -23], [M.lanterna[0] + 3, -28]]) { px(ctx, x + lado * fx - 1, y + fy, 3, 2, '#ffb040'); luzPonto(x + lado * fx, y + fy, 26, '#ff9a30', 3, 0.8); }   // pisca-alerta
}
function desenharAmbBatida7(bx, by, C) {
  const A = C.amb, F = arteAmbulancia(), v = A.nivel, fase = Math.floor(cena.t * (4 + v * 6)) % 2, y = by + (A.empurra ? fino(Math.sin(cena.t * 27) * 0.4) : 0), x0 = AMB.x0, r = (x, yy, w, h, cor) => px(ctx, bx + x, y + yy, w, h, cor);
  taparLuz(F, bx, y); porArte(F, bx, y);
  for (const rx of AMB.rodas) desenharRodaV(bx + rx, by - AMB.r, AMB.r, A.giro, 'van');
  // frente amassada: capo dobrado, farol apagado e trincado, para-choque caido, para-brisa estilhacado
  r(x0 - 2, -33, 10, 5, '#3a3844'); r(x0 + 1, -36, 11, 3, '#8f8da2'); r(x0 + 4, -38, 9, 2, '#e9e8ee'); r(x0 + 8, -35, 8, 1, '#1b1622'); r(x0 + 2, -31, 14, 1, '#5e5b69');
  r(x0, -27, 11, 6, '#17151d'); r(x0 + 3, -25, 3, 2, '#5a5648'); r(x0 + 7, -26, 2, 1, '#8a8470');
  r(x0 - 3, -20, 9, 3, '#6a6878'); r(x0 - 4, -13, 5, 8, '#1b1622'); r(x0 - 6, -7, 12, 3, '#34323c'); r(x0 - 6, -7, 12, 1, '#5e5b69');
  for (const [x, yy] of [[21, -41], [23, -44], [25, -46], [27, -49], [24, -48], [28, -45], [30, -52], [26, -42]]) r(x0 + x, yy, 1, 2, '#dfe8ff');
  for (const [x, yy, w] of [[44, -24, 9], [58, -17, 14], [96, -31, 7], [112, -18, 9]]) r(x, yy, w, 1, '#77758a');
  // o motorista: infectado, de cinto. Mexe devagar; se alguem chega perto, avanca ate onde o cinto deixa
  const viu = C.viu || A.bote > 0, bote = A.bote > 0 ? Math.sin(Math.min(1, (1.2 - Math.min(1.2, A.bote)) * 5) * Math.PI / 2) : 0;
  ctx.save(); ctx.beginPath();
  for (let i = 0; i < 18; i++) { const xe = x0 + 41 - Math.round(i * 12 / 17); ctx.rect(bx + xe, y - 55 + i, x0 + 60 - xe, 1); }
  ctx.clip();
  r(x0 + 26, -56, 40, 20, '#141a2c'); r(x0 + 50, -52, 10, 18, '#262b40');
  const cab = espelho.zumbiCabecas, mx = Math.round((viu ? Math.sin(cena.t * 2.3) * 1.5 : 0) - bote * 6), my = Math.round((viu ? Math.sin(cena.t * 3.1) : 3) - bote);
  if (cab) ctx.drawImage(cab, (2 + (bote > 0.3 || (viu && Math.sin(cena.t * 1.9) > 0.75) ? 1 : 0)) * QL, 0, QL, QA, fino(bx + 28 - QL / 2 + mx), fino(y - 74 + my), QL, QA);
  for (let i = 0; i < 22; i++) r(x0 + 58 - i, -56 + i, 3, 1, i % 4 ? '#5a5c6a' : '#7a7c8a');   // o cinto
  ctx.globalAlpha = 0.16; r(x0 + 44, -56, 4, 20, '#c4d2f4'); ctx.globalAlpha = 1;
  ctx.restore();
  if (viu) {   // a pata dele na beirada da janela, com a alianca
    const b = espelho.zumbiBracos, hx = bx + 27 - Math.round(bote * 9) + Math.round(Math.sin(cena.t * 1.3)), hy = y - 37;
    if (b) ctx.drawImage(b, 0, 0, QL, QA, hx - 7, hy - 39, QL, QA);
    px(ctx, hx + 4, hy + 1, 2, 5, '#f0c040'); px(ctx, hx + 4, hy + 2, 1, 2, '#fff2b0'); if (Math.sin(cena.t * 2.6) > 0.8) brilhoPonto(hx + 5, hy + 3, 4, '#ffe080', 0.5, 2);
  }
  // giroflex: um lado quebrado, o outro ainda tenta
  const gy = y + AMB.topo - 7, on = !A.desligada && (v > 0.6 || Math.sin(cena.t * 9) + Math.sin(cena.t * 5.3) > 0.3);
  px(ctx, bx + 12, gy, 25, 6, '#1b1622'); px(ctx, bx + 13, gy, 10, 5, on && fase ? '#ff4a3a' : '#5a1814'); px(ctx, bx + 26, gy, 10, 5, on && !fase ? '#5a8aff' : '#161e4a'); px(ctx, bx + 28, gy - 1, 3, 2, '#1b1622'); px(ctx, bx + 23, gy, 3, 5, '#b8b6c2');
  if (on) { const cor = fase ? '#ff4a3a' : '#4a7aff', cx = bx + (fase ? 18 : 31); luzPonto(cx, gy + 2, 70 + 70 * v, cor, 5, 0.75); luzPonto(cx, by + 8, 40 + 40 * v, cor, 3, 0.35); luzPintar(bx + (fase ? 13 : 26), gy, 10, 5, '#ffffff'); brilhoPonto(cx, gy + 2, 12 + 10 * v, cor, 0.5, 3); }
  if (viu) luzPonto(bx + 22, y - 46, 26, '#a0b0c0', 3, 0.8);
  for (let k = 0; k < 6; k++) { const t = (cena.t * 0.35 + k / 6) % 1, s = 2 + Math.round(t * 6); ctx.globalAlpha = (1 - t) * 0.34; discoPx(ctx, bx + x0 + 6 + Math.round(Math.sin(t * 5 + k) * 4 + t * 10), y - 36 - Math.round(t * 46), s, s, '#8a88a0'); ctx.globalAlpha = 1; }   // fumaca do radiador
}
function carroVermelho7(x, y, C) { if (x > -90 && x < vistaL + 120) desenharCarroV(Math.round(x), y, 1, COR_CARRO, C.carro.giro, { vazio: cena.def.cenario === 'posto8' && !C.carro.vel }); }   // no posto a Frankie esta do lado de fora
function camera7(esq, dir, foco) {
  if (cena.camT === cena.t && cena.camX !== null) return fino(cena.camX);
  const dtCam = cena.camT == null ? 0 : Math.max(0, Math.min(1, cena.t - cena.camT)); cena.camT = cena.t;
  const alvo = dir - esq <= vistaL ? (esq + dir - vistaL) / 2 : limitar(foco - vistaL / 2, esq, dir - vistaL);
  if (cena.camX === null) cena.camX = alvo; else cena.camX += (alvo - cena.camX) * (1 - Math.exp(-2.6 * dtCam));
  return fino(cena.camX);
}
function desenharAvenida7() {
  const C = c7(), cfg = cena.def.avenida7, A = C.amb || { x: cfg.ambulancia, de: 0, ate: 1, nivel: 0 }, lm = cena.atores.lm, P = C.pan7;
  const noPan = P && P.t < P.seg * 0.72;
  const foco = noPan ? (P.t < 0.6 ? cfg.carro + 60 : A.x + 60) : C.embarca ? (lm ? lm.x + 40 : 300) : c2().jog || C.viu ? (lm.x + A.x) / 2 + 30 : 200;
  const camX = camera7(cfg.inicio, cfg.fim, foco), X = wx => fino(wx - camX), oy = topoDoLugar(130), hz = oy + 46, fundo = oy + 84, via = oy + 104, pes = oy + 110;
  luzComecar('#8c92c0'); LUZ.borda = { lado: -1, cor: '#7a86c0', forca: 0.4 };
  ceuNoite7(hz, X(470) * 0.4 + vistaL * 0.45);
  // cidade apagada: poucas janelas, uma coluna de fumaca longe
  for (let k = 0; k < 9; k++) { const t = (cena.t * 0.05 + k / 9) % 1; ctx.globalAlpha = 0.5 * (1 - t); discoPx(ctx, Math.round(vistaL * 0.62 - camX * 0.1 + t * 50), Math.round(hz - 14 - t * 70), 7 + Math.round(t * 13), 6 + Math.round(t * 9), '#1a1626'); ctx.globalAlpha = 1; }
  const O = X(0), larga = (nome, faz) => camada(nome, cfg.inicio, cfg.fim, O, faz);   // sistemas/camadas.js
  camada('predios', cfg.inicio * 0.4, cfg.fim * 0.4, fino(-camX * 0.4), (o, X) => {
  for (let b = Math.floor(-o / 30) - 1, f = b + Math.ceil(vistaL / 30) + 3; b <= f; b++) {
    const x = X(b * 30), h = 26 + Math.floor(hash(b, 1, 85) * 44); px(ctx, x, hz - h, 27, h + 24, b % 2 ? '#10142a' : '#151a32'); px(ctx, x, hz - h, 27, 1, '#2a3054');
    for (let i = 0; i < 12; i++) if (hash(b, i, 86) < 0.1) px(ctx, x + 4 + (i % 3) * 8, hz - h + 6 + Math.floor(i / 3) * 9, 3, 4, i % 2 ? '#e0a850' : '#7a90c8');
  }
  });
  larga('lojas', (o, X, camX) => {
  // lojas fechadas da calcada de la, com porta de aco; uma arrombada
  for (let k = Math.floor((camX - 80) / 78); k * 78 < camX + vistaL + 10; k++) {
    const x = X(k * 78), h = 40 + Math.floor(hash(k, 3, 85) * 14), y = oy + 66; px(ctx, x, y - h, 76, h, k % 2 ? '#262a40' : '#2c2a3e'); px(ctx, x, y - h, 76, 2, '#3e4262'); px(ctx, x + 6, y - 36, 64, 6, ['#4a2a34', '#2a4440', '#4a4028', '#2e3658'][((k % 4) + 4) % 4]);
    px(ctx, x + 6, y - 28, 44, 28, '#141624'); if (((k % 5) + 5) % 5 !== 2) for (let i = 0; i < 9; i++) px(ctx, x + 6, y - 28 + i * 3, 44, 1, '#2c3048'); else { px(ctx, x + 10, y - 26, 20, 3, '#3a3e58'); for (let i = 0; i < 8; i++) px(ctx, x + 8 + i * 5, y - 2 - i % 2, 2, 1, '#9ab0d8'); }
    px(ctx, x + 55, y - 26, 13, 26, '#10121c');
  }
  px(ctx, 0, oy + 66, vistaL, 6, '#3a3c52'); px(ctx, 0, oy + 66, vistaL, 1, '#54587a'); px(ctx, 0, oy + 72, vistaL, vistaA, '#20222e');
  for (let i = 0; i < 150; i++) { const wx = Math.floor(hash(i, 1, 87) * 780 - 100), y = oy + 74 + Math.floor(hash(i, 2, 87) * 110); px(ctx, X(wx), y, 2 + i % 3, 1, i % 3 ? '#282b38' : '#191b25'); }
  for (let k = -3; k < 20; k++) { px(ctx, X(k * 44), oy + 90, 20, 1, '#7a765a'); px(ctx, X(k * 44 + 16), oy + 128, 26, 2, '#7a765a'); }
  });
  // poste piscando
  for (const wx of [40, 330, 610]) { const x = X(wx), on = wx === 330 && Math.sin(cena.t * 17) + Math.sin(cena.t * 3.1) > -0.6; px(ctx, x, oy - 26, 3, 92, '#12131e'); px(ctx, x, oy - 26, 16, 2, '#12131e'); px(ctx, x + 10, oy - 24, 8, 3, on ? '#ffe9b0' : '#3a3a48'); if (on) { luzPonto(x + 14, oy + 6, 100, '#d8b070', 5, 0.9); luzPonto(x + 14, oy + 88, 60, '#c89a60', 3, 0.3); brilhoPonto(x + 14, oy - 22, 10, '#ffe0a0', 0.4, 3); } }
  // a fila de tras: o vao entre 398 e 566 e onde a ambulancia encaixa
  [[-70, 1], [62, -1], [196, 1], [334, 1], [632, -1], [760, 1]].forEach(([wx, lado], i) => carroParado7(X(wx), fundo + (i % 2) * 2, lado, CORES_PARADAS[(i * 3) % 7], i + 3));
  larga('batida', (o, X) => {
  // rastro de freada, vidro e oleo onde ela bateu
  for (let i = 0; i < 60; i++) px(ctx, X(A.de + 100 + i * 2), via - 3 + Math.round(Math.sin(i * 0.06) * 3), 2, 1, '#101118');
  for (let i = 0; i < 34; i++) px(ctx, X(Math.floor(A.de - 60 + hash(i, 5, 87) * 70)), via - 2 + Math.floor(hash(i, 6, 87) * 14), 1 + i % 2, 1, i % 3 ? '#a8bce0' : '#e8f0ff');
  discoPx(ctx, X(A.de - 14), via + 3, 19, 3, '#0c0c14');
  });
  const k = suave(((A.x - A.de) / (A.ate - A.de) - 0.45) / 0.55), by = Math.round(via - 14 * k);
  if (C.amb) desenharAmbBatida7(X(A.x), by, C);
  cena.vidaOrigem = { ox: X(0), chaoY: pes };
  lutaNoFundo(X(0), pes); lutaNoChao(X(0), pes); lutaNaFrente(X(0), pes);
  const passa = C.embarca && C.embarca.t > 1.2;   // encostando: o carro para na frente de quem vai entrar
  if (!passa) carroVermelho7(X(C.carro ? C.carro.x : cfg.carro), via, C);
  for (const a of atoresEmOrdem()) desenharAtor(a, X(a.x), pes);
  if (passa) carroVermelho7(X(C.carro.x), via + 12, C);
  if (lm && !lm.oculto) luzPonto(X(lm.x), pes - 28, 54, '#a8a8cc', 4, 0.8);
  if (!C.embarca) luzPonto(X(cfg.carro + 130), via - 16, 90, '#e8d4a0', 5, 0.42);
  // a fila de ca, escura, bem na frente da camera
  for (const [wx, lado, i] of [[-10, 1, 1], [560, -1, 2]]) carroParado7(X(wx), oy + 172, lado, CORES_PARADAS[i * 2], 2);
  luzAplicar(0.5);
  aplicarZoom(X, pes);
  cena.luzDoLugar = 'avenida de noite, sem luz, com carros largados' + (A.desligada ? '' : ' e o giroflex falhando');
}

// ---------- o posto ----------
function arteCaminhao7() {   // caminhao bau parado, de frente pra esquerda. zero = meio do tanque, no chao
  return arteV('caminhao7', () => {
    const F = folhaV(210, 108, 88, 96);
    F.p([[-78, -8], [-80, -40], [-76, -46], [-70, -74], [-64, -78], [-28, -78], [-28, -8]], '#3e5a78');
    F.modo('source-atop'); F.r(-82, -78, 60, 3, '#7a98b8'); F.r(-82, -42, 60, 2, '#6484a4'); F.trama(-82, -26, 60, '#2c4058'); F.r(-82, -25, 60, 20, '#2c4058'); F.r(-82, -14, 60, 8, '#1a2436');
    F.p([[-74, -47], [-68, -71], [-60, -71], [-60, -47]], '#141620'); F.p([[-71, -49], [-66, -69], [-62, -69], [-62, -49]], '#4a5a84'); F.r(-57, -71, 20, 24, '#141620'); F.r(-55, -69, 16, 20, '#38466c'); F.r(-55, -69, 16, 5, '#5d6c9c');
    F.r(-59, -71, 1, 58, '#1c2a3e'); F.r(-34, -71, 1, 58, '#1c2a3e'); F.r(-41, -40, 5, 2, '#a8b8c8'); F.r(-80, -30, 6, 7, '#141620'); F.r(-79, -29, 4, 5, '#8a8870');
    F.modo('source-over');
    F.r(-82, -14, 14, 7, '#22222c'); F.r(-28, -18, 142, 6, '#1c1c26'); F.r(-28, -18, 142, 1, '#3a3c4a');
    F.r(-24, -88, 138, 70, '#8a8c98'); F.r(-24, -88, 138, 3, '#b8bcc8'); F.r(-24, -26, 138, 8, '#6a6c7a'); for (let x = -18; x < 112; x += 9) { F.r(x, -84, 1, 58, '#74768a'); F.r(x + 1, -84, 1, 58, '#9a9cac'); }
    F.r(6, -70, 76, 24, '#a84a34'); F.r(6, -70, 76, 2, '#cc6a4c'); F.r(14, -62, 60, 3, '#e8d8b8'); F.r(14, -55, 44, 3, '#e8d8b8');   // a faixa da transportadora, sem nome
    for (const [x, y] of [[-14, -40], [30, -34], [92, -44], [100, -30], [60, -30]]) F.r(x, y, 5, 3, '#74564a');
    F.d(0, -14, 0, '#1b1622'); F.r(-16, -22, 34, 16, '#50545f'); F.r(-16, -22, 34, 3, '#a8aebb'); F.r(-16, -10, 34, 4, '#30333c'); for (const x of [-10, 10]) F.r(x, -22, 2, 16, '#24262e'); F.r(-2, -25, 6, 4, '#c8a040');   // o tanque
    for (const x of [-52, 52, 82]) { F.d(x, -10, 13, '#12121a'); }
    F.contorno('#14101a'); F.guardarForma(); F.sombra(-80, 114, 0, 0.8);
    return F;
  });
}
function desenharPosto8() {
  const C = c7(), cfg = cena.def.posto8, G = C.posto || { pegos: {}, pocas: [] }, lm = cena.atores.lm, chao8 = !!cfg.foto;
  const foco = chao8 ? cfg.foto : lm.x + lm.olha * 30;
  const camX = camera7(cfg.inicio, cfg.fim, foco), X = wx => fino(wx - camX), oy = topoDoLugar(130), base = oy + 88, via = oy + 104, pes = oy + 112, hz = base - 14, r = (wx, y, w, h, cor) => px(ctx, X(wx), y, w, h, cor);
  luzComecar('#848cba'); LUZ.borda = { lado: 1, cor: '#8a98d0', forca: 0.45 };
  ceuNoite7(hz);
  { const lx = Math.round(vistaL * 0.8 - camX * 0.04), ly = oy - 2; discoPx(ctx, lx, ly, 9, 9, '#d8dcf0'); discoPx(ctx, lx - 3, ly - 2, 2, 2, '#b8bedc'); discoPx(ctx, lx + 3, ly + 3, 1, 1, '#b8bedc'); luzPintar(lx - 9, ly - 9, 19, 19, '#ffffff'); brilhoPonto(lx, ly, 30, '#a0b0f0', 0.22, 5); }
  const O = X(0), faixa = [cfg.inicio, cfg.fim];
  camada('morros', faixa[0] * 0.2, faixa[1] * 0.2, fino(-camX * 0.2), o => {   // sistemas/camadas.js
  for (let x = 0; x < vistaL; x++) { const w = x - o; px(ctx, x, hz - Math.round(14 + Math.sin(w * 0.021) * 9 + Math.sin(w * 0.07) * 3), 1, 34, '#0c1120'); }
  });
  camada('pinheiros', faixa[0] * 0.5, faixa[1] * 0.5, fino(-camX * 0.5), (o, X) => {
  for (let k = Math.floor((-o - 40) / 26); k * 26 < -o + vistaL + 30; k++) { if (hash(k, 1, 88) < 0.3) continue; const x = X(k * 26), h = 18 + Math.floor(hash(k, 2, 88) * 22); for (let y = 0; y < h; y += 3) px(ctx, x - Math.round(y / h * 8), hz + 2 - h + y, Math.round(y / h * 16) + 2, 3, '#080c16'); }
  });
  camada('posto', cfg.inicio, cfg.fim, O, (o, X) => {
    const r = (wx, y, w, h, cor) => px(ctx, X(wx), y, w, h, cor);
  px(ctx, 0, hz, vistaL, vistaA, '#262834'); px(ctx, 0, hz, vistaL, 1, '#3c4054');
  for (let i = 0; i < 130; i++) px(ctx, X(Math.floor(hash(i, 1, 89) * 860 - 80)), hz + 3 + Math.floor(hash(i, 2, 89) * 120), 2 + i % 3, 1, i % 3 ? '#2e313f' : '#1d1f2a');
  px(ctx, 0, oy + 136, vistaL, 3, '#15161e'); px(ctx, 0, oy + 139, vistaL, vistaA, '#1b1c26'); for (let k = -3; k < 18; k++) px(ctx, X(k * 52), oy + 158, 28, 2, '#6a6650');   // a estrada
  // totem de preco apagado
  r(118, oy - 22, 4, 110, '#1a1c28'); r(104, oy - 30, 32, 46, '#14151f'); r(106, oy - 28, 28, 42, '#2a2e44'); r(106, oy - 28, 28, 10, '#6a2c30'); for (let i = 0; i < 3; i++) { r(110, oy - 14 + i * 9, 20, 6, '#12131c'); r(112, oy - 12 + i * 9, 12, 2, '#3a3e50'); }
  // cobertura, colunas e as duas bombas
  for (const x of [168, 296]) { r(x, oy + 2, 9, base - oy - 2, '#2c3044'); r(x, oy + 2, 2, base - oy - 2, '#4a5070'); r(x, base - 18, 9, 4, '#7a6a30'); r(x, base - 10, 9, 4, '#7a6a30'); }
  r(150, oy - 12, 174, 16, '#2a2e42'); r(150, oy - 12, 174, 2, '#50587a'); r(150, oy - 2, 174, 4, '#6a2c30'); r(150, oy + 4, 174, 2, '#12131c'); escreverPx(ctx, 'POSTO', X(228), oy - 8, '#586080'); for (const x of [190, 236, 282]) r(x, oy + 5, 18, 2, '#3a3e50');
  r(206, base - 5, 72, 6, '#3c4054'); r(206, base - 5, 72, 1, '#5a6080');
  for (const x of [212, 254]) { r(x - 1, base - 45, 20, 41, '#12121a'); r(x, base - 44, 18, 39, '#46506e'); r(x, base - 44, 18, 9, '#7a3436'); r(x + 3, base - 32, 12, 8, '#0e1018'); r(x + 4, base - 31, 3, 1, '#2c3a4a'); r(x + 3, base - 21, 12, 1, '#343c56'); r(x + 18, base - 36, 3, 9, '#1a1c26'); for (let i = 0; i < 18; i++) r(x + 20 + Math.round(Math.sin(i / 17 * Math.PI) * 4), base - 28 + i, 1, 1, '#0c0d14'); }
  // loja: vidro quebrado, freezer de gelo, lixeira
  r(330, oy + 22, 122, base - oy - 22, '#343a54'); r(326, oy + 18, 130, 6, '#50587a'); r(330, oy + 30, 122, 8, '#6a2c30'); escreverPx(ctx, 'LOJA', X(382), oy + 32, '#a8a0a8');
  r(338, oy + 44, 40, 34, '#0c0e18'); r(339, oy + 45, 38, 32, '#141a2e'); for (let i = 0; i < 4; i++) { r(341, oy + 52 + i * 8, 34, 1, '#2a3048'); r(343 + i * 7, oy + 48 + i * 8, 4, 4, ['#5a3a3a', '#3a4a5a', '#5a5238', '#3a5a4a'][i]); }
  for (const [x, y, h] of [[339, 45, 12], [343, 45, 7], [348, 45, 10], [370, 45, 14], [374, 45, 8], [339, 68, 9], [345, 72, 5], [366, 70, 7]]) r(x, oy + y, 3, h, '#3e4c74');
  for (let i = 0; i < 14; i++) r(336 + Math.floor(hash(i, 1, 90) * 46), base + 1 + Math.floor(hash(i, 2, 90) * 6), 2, 1, '#8ea4d0');
  r(394, oy + 42, 24, base - oy - 42, '#0c0e18'); r(396, oy + 44, 20, base - oy - 44, '#090a12'); r(418, oy + 44, 5, base - oy - 44, '#46506e');   // porta aberta no escuro
  // tambores e caixa (galoes)
  r(358, base - 20, 17, 22, '#12121a'); r(359, base - 19, 15, 20, '#3e5a4c'); r(359, base - 13, 15, 1, '#2a4034'); r(359, base - 6, 15, 1, '#2a4034'); r(359, base - 19, 15, 2, '#5e7e6c'); r(378, base - 13, 20, 15, '#12121a'); r(379, base - 12, 18, 13, '#6a5236'); r(379, base - 6, 18, 1, '#4a3824');
  // borracharia: pneus empilhados e a mangueira no gancho
  r(462, oy + 30, 92, base - oy - 30, '#2e3044'); r(458, oy + 26, 100, 5, '#484e6c'); escreverPx(ctx, 'BORRACHARIA', X(488), oy + 34, '#6a7090'); r(510, oy + 44, 38, base - oy - 44, '#10111a'); for (let i = 0; i < 11; i++) r(510, oy + 46 + i * 4, 38, 1, '#262a3c');
  for (const [x, n] of [[474, 3], [560, 2]]) for (let i = 0; i < n; i++) { r(x - 10, base - 8 - i * 8, 22, 9, '#0c0c12'); r(x - 9, base - 7 - i * 8, 20, 6, '#24252f'); r(x - 9, base - 7 - i * 8, 20, 1, '#3e404e'); }
  r(498, oy + 46, 2, 4, '#8a90a8'); if (!G.pegos.borracharia) for (const [rx, ry, cor] of [[8, 11, '#0a0a10'], [7, 10, '#3a6a4a'], [5, 8, '#0a0a10'], [4, 7, '#4a8258'], [2, 5, '#2e3044']]) discoPx(ctx, X(499), oy + 60, rx, ry, cor);
  // galoes ainda nao achados
  for (const p of cfg.pontos || []) if (!G.pegos[p.id]) for (let i = 0; i < p.galoes; i++) desenharGalao(X(p.x + (p.id === 'lixeira' ? 14 : p.id === 'borracharia' ? 24 : -3) + i * 14), base + 3, false);
  });
  // caminhao parado
  { const F = arteCaminhao7(), x = X(cfg.caminhao), y = base + 6; if (x > -130 && x < vistaL + 100) { taparLuz(F, x, y); porArte(F, x, y); for (const w of [-52, 52, 82]) desenharRodaV(x + w, y - 11, 11, 2, 'van'); } }
  for (const p of G.pocas) { discoPx(ctx, X(p.x), pes + 1, Math.round(p.r), 2, '#12121c'); px(ctx, X(p.x) - Math.round(p.r / 2), pes, Math.round(p.r / 2), 1, '#6a5a9a'); }
  // mangueira do tanque ate o galao
  if (G.enche) { const x0 = X(cfg.caminhao) + 1, x1 = X(lm.x) + 20, y0 = base - 18, y1 = pes - 15; for (let i = 0; i <= 30; i++) { const t = i / 30; px(ctx, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 9), 2, 2, i % 5 === Math.floor(cena.t * 8) % 5 ? '#d8b050' : '#4a8258'); } }
  cena.vidaOrigem = { ox: X(0), chaoY: pes };
  lutaNoFundo(X(0), pes); lutaNoChao(X(0), pes); lutaNaFrente(X(0), pes);
  const Q = C.fotoChao, cx = C.carro ? C.carro.x : cfg.carro;
  if (!Q) carroVermelho7(X(cx), via, C);
  for (let i = 0; i < Math.min(5, G.entregues || 0); i++) desenharGalao(X(cx - 34 + i * 14), via + 12, true);
  if (Q) desenharCarroV(Math.round(X(cx)), via - 4, 1, COR_CARRO, C.carro.giro);
  else { luzPonto(X(cx + 120), via - 14, 80, '#c8b484', 5, 0.4); }
  for (const a of atoresEmOrdem()) desenharAtor(a, X(a.x), pes);
  if (lm) {
    luzPonto(X(lm.x), pes - 26, 62, '#b0b4d8', 5, 0.8);
    if (!G.mangueira) luzPonto(X(499), oy + 60, 26, '#8a94bc', 3, 1);
    luzPonto(X(cfg.caminhao), base - 14, 44, '#9aa0c4', 4, 0.8);
  }
  if (Q) {   // cai rodando da janela e para virada pra cima
    const t = Math.min(1, Q.t / 1.3), x = X(cfg.foto - 30 + t * 30 + Math.sin(t * 8) * 5 * (1 - t)), y = pes + 4 - Math.round((1 - t * t) * 34);
    if (t < 1 && Math.floor(Q.t * 9) % 3 === 0) px(ctx, x - 7, y - 1, 14, 2, '#efe8d6'); else fotoPequena7(x, y - 4);
    luzPonto(x, y - 4, 36, '#e8ecff', 4, 0.8);
    const s = Q.t - 2.2; if (s > 0 && s < 2.5) for (let k = 0; k < 6; k++) { ctx.globalAlpha = 0.25 * (1 - s / 2.5); discoPx(ctx, X(cfg.foto + 10 + k * 13 + s * 30), pes - 4 - Math.round(s * 5) - k % 3 * 3, 6, 4, '#8a8894'); ctx.globalAlpha = 1; }
  }
  luzAplicar(0.5);
  aplicarZoom(X, pes);
  cena.luzDoLugar = 'posto de estrada apagado, so a lua e o farol fraco do carro';
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena7(est) {
  const C = cena.c7; if (!C) return;
  if (C.acao) est.botaoDeAcao = C.acao.texto;
  if (C.amb) est.ambulancia = { faltaEmpurrar: Math.round(C.amb.ate - C.amb.x), sirene: C.amb.desligada ? 'desligada' : C.amb.nivel > 0.6 ? 'berrando' : 'morrendo', motorista: 'infectado, preso no cinto' };
  if (C.posto) est.posto = { mangueira: C.posto.mangueira, vazios: C.posto.vazios, cheiosNaMao: C.posto.cheios, noCarro: C.posto.entregues };
  if (cena.luta && cena.luta.z.length) est.infectados = cena.luta.z.map(z => ({ id: z.id, x: Math.round(z.x), estado: z.agarrando ? 'agarrando' : z.tonto > 0 ? 'tonto' : 'vindo' }));
  est.historia = Object.assign({}, historia);
}
