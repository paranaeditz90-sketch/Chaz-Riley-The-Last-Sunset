// CHEFE: o rato do esgoto (planos/chefes.md; numeros em dados/chefe_rato.json; o corpo em chefe_corpo.js; o lugar em chefe_esgoto.js).
// Anda de quatro. Antes de agarrar ele SEMPRE avisa: para, fareja e fica de pe; e a hora de sair de perto ou de acertar a barriga.
// Agarrou: a pessoa se debate (o mesmo jeito do bote) ou um amigo atira na pata. So quem falhou nisso com pouca vida leva o
// finalizador. Sem bala: as valvulas soltam vapor em cima da faixa amarela. O Andy nao entra aqui.
// So onde "esperto" tem numeros (hardcore): finge que vai agarrar, da o bote de quatro (pule por cima), mergulha no canal, desvia do
// vapor depois da primeira queimadura e come quem matou pra se curar. Todo aviso e no corpo dele ou na agua, nunca escrito.
const chefe = { ativa: false, fim: null, dif: 'medio', rato: null, valvulas: [], vapor: [], corpos: [], morte: null, t: 0, guardado: null, ultimoFinal: '' };
function chefeAtivo() { return chefe.ativa; }
function chefeParado() { return chefe.ativa && !!chefe.fim; }
const doChefe = v => v !== null && typeof v === 'object' && !Array.isArray(v) ? v[chefe.dif] : v;
const esperto = () => (chefe.ativa && doChefe(CR.esperto)) || null;
const mortoNoChefe = e => chefe.ativa && (!!e.virou || !!(saude[e.id] && saude[e.id].morto > 0));
const vivosNoChefe = () => pers.filter(p => !mortoNoChefe(p));

// ---------- entrar e sair ----------
function novoRato() {
  const vida = doChefe(CR.vida);
  return { chefe: true, id: 'rato', x: AR.rato * T, olha: -1, vida, vidaMax: vida, estado: 'entra', t: 0, fase: 0, anda: 0, mordeEm: 2, agarraEm: 5, vit: null, barriga: 0, brilho: 0, passo: 0, tRabo: 0, alvoOlha: -1, mao: { x: 80, y: -60 }, saltaEm: 3.5, mergulhaEm: 0, queimado: 0, raiva: 0, fintas: 0, finta: false, fintou: false, avisoAte: doChefe(CR.agarrao.aviso), preparo: 0.56, dy: 0 };
}
function comecarChefe(d) {
  if (dialogo.ativo) fecharConversa(); naHistoria = false; if (d) mudarDificuldade(d);
  sairMissao(); fecharInicio(); if (cena.ativa) sairDaCena(false);
  chefe.dif = dificuldade;
  const plano = registrarTentativa('rato', dificuldade);   // grava ANTES da luta: fechar o jogo nao devolve a tentativa (motor/salvar.js)
  chefe.guardado = Object.assign(guardarFase(), { mapa: mapa.map(l => l.slice()) });   // sairMissao ja saiu da luta anterior
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) mapa[y][x] = y >= AR.chao || x < AR.de || x > AR.ate ? 2 : 0;
  Object.assign(chefe, { ativa: true, fim: null, morte: null, t: 0, vapor: [], corpos: [], jato: null, plano, valvulas: VALVULAS.map(() => ({ espera: 0, giro: 0, abrindo: 0 })) });
  zumbisLigados = false; limparCampo(); andy.x = null;
  for (const l of [npcs, alvos, moveis, itens]) trocarLista(l, []);
  for (const e of pers) { e.x = AR.grupo[e.id] * T; e.y = ARENA.chao - e.h; e.olha = 1; e.seguro = { x: e.x, y: e.y }; e.semCorpo = false; e.salvando = null; e.pisca = 0; }
  mochila.tem = true; mochila.itens = { curativo: CR.suprimentos[dificuldade] };
  for (const k in guardadas) delete guardadas[k];
  municaoContada = true; porArmamento(['escopeta', 'taco'], 'escopeta');
  chefe.rato = novoRato(); chefe.rato.raiva = plano.mortos.length; chefe.gotas = []; chefe.ondas = [];
  for (const id of plano.mortos) { const e = pers.find(p => p.id === id); if (!e) continue; const s = saudeDe(e); s.vida = 0; s.morto = 0.3; s.causa = 'antes'; e.pego = chefe.rato; }   // no hardcore quem morreu continua morto
  atual = Math.max(0, pers.findIndex(p => !mortoNoChefe(p)));
  fimMissaoEl.classList.remove('on', 'perdeu'); document.body.classList.remove('fimDeMissao'); document.body.classList.add('emChefe');
  soltarTudo(); fecharPaineis(); calcularVista(); alvoCamera(pers[atual], 0, true); atualizarHud(); uiChefe(true);
  somAmbiente([{ som: 'amb_vento', vol: 0.35 }, { pontual: 'vida_pingo', cada: [1.5, 4], vol: 1 }]);
  if (plano.aviso || !esperto()) avisar(plano.aviso || 'Atraia o rato pra faixa amarela e abra a válvula');   // no hardcore ninguem ensina
  evento('chefe_comecou', { chefe: 'rato', dificuldade, tentativa: plano.tentativa });
}
function sairChefe() {
  if (!chefe.ativa) return;
  const g = chefe.guardado; chefe.ativa = false; chefe.fim = null; chefe.guardado = null; chefe.rato = null;
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) mapa[y][x] = g.mapa[y][x];
  for (const e of pers) { e.semCorpo = false; e.salvando = null; }
  document.body.classList.remove('emChefe'); devolverFase(g); calcularVista(); alvoCamera(pers[0], 0, true);
}
function acabarChefe(ganhou, titulo, texto, conta, botao) {
  chefe.fim = { ganhou, titulo, texto, conta, botao };
  soltarTudo(); arma.segurando = false; fecharPaineis(); fecharMorte(); if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  el('fimMissaoTitulo').textContent = titulo; el('fimMissaoTexto').textContent = texto; el('fimMissaoConta').textContent = conta || '';
  el('btDeNovo').textContent = botao;
  fimMissaoEl.classList.toggle('perdeu', !ganhou); fimMissaoEl.classList.add('on'); document.body.classList.add('fimDeMissao');
  evento('chefe_acabou', { ganhou, titulo });
}

// ---------- a cabeca dele ----------
const ratoVai = (r, estado) => { r.veioDePe = !!DE_PE[r.estado]; r.estado = estado; r.t = 0; r.fez = 0; };
const mirado = () => pers[atual];
const longeDoRato = (r, e) => (centro(e) - r.x) * r.olha;   // positivo = na frente dele
function andarRato(r, vel, dt) {
  const x = Math.max(ARENA.x0 + 92, Math.min(ARENA.x1 - 92, r.x + vel * dt)), d = Math.abs(x - r.x); r.x = x;
  const antes = Math.floor(r.fase * 4); r.fase += d / PX_POR_CICLO; r.anda += ((d > 0 ? 1 : 0) - r.anda) * Math.min(1, dt * 9);
  if (Math.floor(r.fase * 4) !== antes && d > 0) { som('rato_passo'); if (antes % 2) tremor = Math.max(tremor, 0.04); poeira(r.x + (antes % 2 ? 1 : -1) * 34, ARENA.chao, 2, 12); }
}
function passoRato(r, dt) {
  const j = mirado(), vivo = !mortoNoChefe(j), rel = longeDoRato(r, j), A = CR.agarrao, M = CR.mordida, furia = r.vida < r.vidaMax * CR.furia;
  r.t += dt; r.tRabo += dt * (r.estado === 'ameaca' || r.estado === 'prepara' ? 2.4 : 1); r.brilho = Math.max(0, r.brilho - dt * 5);
  if (r.estado !== 'anda') r.anda = Math.max(0, r.anda - dt * 7);
  if (r.estado === 'morrendo') { if (r.t > 0.75 && !r.fez) { r.fez = 1; som('rato_batida'); tremor = 0.3; poeira(r.x, ARENA.chao, 9, 60); } if (r.t > 3.2 && !chefe.fim) venceuChefe(); return; }
  const fraquinho = vivo && saudeDe(j).vida <= CR.final.vidaAte;   // com pouca vida ele quer agarrar, nao morder
  r.mordeEm -= dt * (fraquinho ? 0.4 : 1); r.agarraEm -= dt * (fraquinho ? 2 : 1);
  const X = esperto(), pressa = (furia ? 0.75 : 1) * (X ? Math.pow(X.raivaPressa, r.raiva) : 1);
  if (X) { r.saltaEm -= dt; r.mergulhaEm -= dt; if (passoEsperto(r, X, j, vivo, rel, pressa, dt)) return; }
  const passar = (dur, prox) => { if (r.t >= dur) ratoVai(r, prox); };
  if (r.estado === 'entra') { if (!r.fez && r.t > 0.5) { r.fez = 1; som('rato_guincho'); tremor = 0.25; } passar(1.7, 'anda'); return; }
  if (r.estado === 'anda') {
    if (!vivo) { andarRato(r, 0, dt); return; }
    if (rel < -18 && r.t > 0.25) { r.alvoOlha = -r.olha; ratoVai(r, 'vira'); return; }
    if (X && comecaEsperto(r, X, j, rel)) return;
    if (r.agarraEm <= 0 && rel > 20 && rel < A.perto && !j.pego && j.pisca <= 0) { ratoVai(r, 'fareja'); som('rato_fareja'); evento('rato_farejou'); return; }
    if (r.mordeEm <= 0 && rel > 10 && rel < M.perto && j.pisca <= 0) { ratoVai(r, 'prepara'); som('rato_chiado'); return; }
    const vel = doChefe(CR.vel) * (furia ? CR.furiaVel : 1) * (X ? 1 + X.raivaVel * r.raiva : 1), quer = r.agarraEm <= 1.5 ? 100 : 88;
    andarRato(r, rel > quer && !(X && vaporNaFrente(r)) ? r.olha * vel : 0, dt); return;
  }
  if (r.estado === 'vira') { if (!r.fez && r.t > 0.15) { r.fez = 1; r.olha = r.alvoOlha; som('rato_passo'); poeira(r.x, ARENA.chao, 4, 30); } passar(0.32, 'anda'); return; }
  if (r.estado === 'prepara') { passar(doChefe(M.prepara), 'morde'); return; }
  if (r.estado === 'morde') {
    if (!r.fez && r.t > M.bote * 0.5) {
      r.fez = 1; som('rato_mordida');
      if (vivo && rel > 15 && rel < M.alcance && j.y + j.h > ARENA.chao - 62) {
        machucar(j, 'arranhao', r.olha, { mult: M.mult, naoMata: true }); j.vx = r.olha * M.empurra; j.vy = -90; j.pisca = 0.9; evento('rato_mordeu', { quem: j.id });
      }
    }
    if (r.t > M.bote + 0.35) { r.mordeEm = sortearEntre(M.espera[0], M.espera[1]) * (furia ? 0.7 : 1) * (X ? pressa : 1); ratoVai(r, 'anda'); } return;
  }
  // o aviso: para, fareja, levanta
  if (r.estado === 'fareja') { if (r.fez < 1 && r.t > A.fareja * 0.5) { r.fez = 1; som('rato_fareja'); } passar(A.fareja, 'levanta'); if (r.estado === 'levanta') { som('rato_guincho'); r.barriga = 0; sortearFinta(r, X); evento('rato_levantou'); } return; }
  if (r.estado === 'levanta') { if (!r.fez && r.t > A.levanta * 0.8) { r.fez = 1; tremor = Math.max(tremor, 0.12); poeira(r.x - r.olha * 30, ARENA.chao, 5, 40); } passar(A.levanta, r.finta ? 'finta' : 'ameaca'); return; }
  if (r.estado === 'ameaca') { passar(r.avisoAte * (furia ? 0.88 : 1), 'agarra'); if (r.estado === 'agarra') som('rato_bote'); return; }
  if (r.estado === 'agarra') {
    if (!r.fez && r.t > A.bote * 0.65) {
      r.fez = 1;
      if (vivo && !j.pego && rel > 8 && rel < A.alcance && j.y + j.h > ARENA.chao - A.altura) { pegarCom(r, j); return; }
      evento('rato_errou');
    }
    passar(A.bote + A.erra, 'volta'); return;
  }
  if (r.estado === 'volta') { if (!r.fez && r.t > 0.22) { r.fez = 1; som('rato_batida', { fraco: true }); tremor = Math.max(tremor, 0.16); poeira(r.x + r.olha * 40, ARENA.chao, 7, 50); r.agarraEm = r.fintou ? sortearEntre(...X.finta.depois) : sortearEntre(...doChefe(A.cada)) * pressa; if (r.fintou) r.saltaEm = Math.min(r.saltaEm, 0.2); r.fintou = false; r.mordeEm = Math.max(r.mordeEm, 0.9); } passar(0.4, 'anda'); return; }
  if (r.estado === 'tonto') { passar(r.tontoAte, 'anda'); return; }
  if (r.estado === 'segura') passoSegura(r, dt);
  else if (r.estado === 'arremessa') {
    if (!r.fez && r.t > 0.3) {
      r.fez = 1; const e = r.vit.e, W = CR.arremesso; largar(r);
      machucar(e, 'atropelo', r.olha, { mult: W.dano, naoMata: true, semAcao: true }); e.vx = r.olha * W.vx; e.vy = -W.vy; e.noChao = false; e.pisca = 1.6; e.voando = true; gritar(e);
      som('golpe_pesado'); evento('rato_arremessou', { quem: e.id });
    }
    passar(0.75, 'volta');
  } else if (r.estado === 'perna') passoPerna(r, dt);
  else if (r.estado === 'cabeca') passoCabeca(r, dt);
  else if (r.estado === 'come') { if (r.t > 1.3) { r.agarraEm = 5; r.mordeEm = 1.6; ratoVai(r, 'volta'); } }
}

// ---------- o agarrao ----------
function pegarCom(r, e) {
  ratoVai(r, 'segura');
  r.vit = { e, modo: 'tronco', ang: 0, toques: 0 }; e.pego = r; e.vx = e.vy = 0; e.pegando = null; e.comendo = null; e.olha = -r.olha; pararCurativo(e, 'agarrado');
  iniciarAcao(e, 'preso', { dir: -r.olha }); som('rato_agarra'); gritar(e); for (const p of pers) if (p !== e && !mortoNoChefe(p)) mudarEmocao(p.id, 'assustado', 'rato'); if (e === pers[atual]) dorGolpe(r.olha, true, 0.7);
  evento('rato_agarrou', { quem: e.id });
}
function largar(r) {
  const V = r.vit; if (!V) return; r.vit = null;
  const e = V.e; e.pego = null; for (const p of pers) if (p !== e && !mortoNoChefe(p)) mudarEmocao(p.id, 'bravo', 'rato'); if (e.acao && e.acao.tipo === 'preso') e.acao = null; for (const p of pers) p.salvando = null;
  e.x = Math.max(ARENA.x0 + 2, Math.min(ARENA.x1 - e.w - 2, e.x)); e.y = Math.min(ARENA.chao - e.h, e.y); e.yTopo = e.y;
  if (dicaLutaEl) dicaLutaEl.classList.remove('on');
}
const toquesPraSoltar = e => doChefe(CR.solta.toques) + (fraco(e) ? CR.solta.fraco : 0);
function apertarChefe() { const e = pers[atual], r = e.pego; if (!r || !r.chefe) return false; if (r.estado === 'segura' && r.vit && r.vit.e === e) { r.vit.toques++; tremer1(e); } return true; }
function passoSegura(r, dt) {
  const V = r.vit, e = V.e, S = CR.solta, eu = e === pers[atual];
  if (eu) { if (ent.pedido) { ent.pedido = false; apertarChefe(); } if (dicaLutaEl) { dicaLutaEl.textContent = 'Aperte Pular ou Atirar sem parar!'; dicaLutaEl.classList.add('on'); } V.toques = Math.max(0, V.toques - S.perdePorSegundo * dt); }
  if (V.toques >= toquesPraSoltar(e)) { soltouSe(r, 'propria forca'); return; }
  passoSocorroChefe(r, dt); if (r.estado !== 'segura') return;
  if (r.t < doChefe(S.tempo)) return;
  if (dicaLutaEl) dicaLutaEl.classList.remove('on');
  for (const p of pers) p.salvando = null;
  if (saudeDe(e).vida > (esperto() ? esperto().finalAte : CR.final.vidaAte)) { ratoVai(r, 'arremessa'); return; }
  const qual = r.forcar || (chefe.ultimoFinal === 'perna' ? 'cabeca' : chefe.ultimoFinal === 'cabeca' ? 'perna' : Math.random() < 0.5 ? 'perna' : 'cabeca');
  chefe.ultimoFinal = qual; V.batida = 0; ratoVai(r, qual); som('rato_guincho'); registrarMorte('rato', e.id, dificuldade); evento('rato_finalizou', { quem: e.id, como: qual });   // a morte ja fica gravada
}
function soltouSe(r, por) {
  const e = r.vit.e; largar(r); e.pisca = 1.4; e.vx = r.olha * 130; e.vy = -120; som('rato_dor'); som('golpe_leve');
  evento('rato_soltou', { quem: e.id, por }); r.tontoAte = 1.3; r.agarraEm = sortearEntre(...doChefe(CR.agarrao.cada)); r.mordeEm = Math.max(r.mordeEm, 1); ratoVai(r, 'tonto');
}
// um amigo atira na pata que segura
function passoSocorroChefe(r, dt) {
  const S = CR.socorro, e = r.vit.e; let f = pers.find(p => p.salvando);
  if (!f) {
    if (r.t < S.reage) return;
    f = pers.find(p => p !== e && podeAjudar(p) && !mortoNoChefe(p) && !(p.ajudaEm > tempo) && Math.abs(centro(p) - centro(e)) < S.alcance); if (!f) return;
    f.salvando = { t: 0, tiro: 0 }; f.ajudaEm = tempo + DIF().ajudaDescanso; som('esforco_' + vozBicho(f), { quem: f.id });
  }
  f.vx = 0; f.olha = Math.sign(centro(e) - centro(f)) || f.olha; f.salvando.t += dt;
  if (f.salvando.t < S.mira) return;
  som('tiro'); f.salvouT = tempo + 0.35; f.salvando = null;
  const m = maoNoMundo(r); jorrarSangue(m.x, m.y, 16, f.olha, 1); feriRato(r, S.dano, 'corpo'); evento('amigo_ajudou', { quem: f.id, salvou: e.id });
  if (r.vit) soltouSe(r, f.id);
}

// ---------- os finalizadores ----------
const maoNoMundo = r => ({ x: r.x + r.olha * r.mao.x, y: ARENA.chao + r.mao.y });
const suaveR = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const GIRA = { pega: 0.42, espera: 0.3, vai: 0.3, para: 0.17 };
// pela perna, de um lado pro outro. ang em graus: 0 = em pe, 180 = pendurado de cabeca pra baixo, +125 = batido na frente dele
function passoPerna(r, dt) {
  const V = r.vit, e = V.e, G = GIRA, bate = Math.max(100, Math.min(150, Math.acos(Math.max(-1, Math.min(0, (r.mao.y + 11) / 48))) / grau));   // o angulo em que a cabeca encosta no chao
  if (r.t < G.pega) { V.modo = r.t > G.pega * 0.35 ? 'perna' : 'tronco'; V.ang = -180 * suaveR(r.t / G.pega); return; }
  if (r.t < G.pega + G.espera) { V.ang = -180 + Math.sin(r.t * 22) * 7; return; }
  const t = r.t - G.pega - G.espera, ciclo = G.vai + G.para, n = Math.floor(t / ciclo), u = Math.min(1, (t - n * ciclo) / G.vai), lado = n % 2 ? -1 : 1;
  V.n = n; V.u = u; V.ang = (n === 0 ? -180 : -lado * bate) + ((lado * bate) - (n === 0 ? -180 : -lado * bate)) * (u * u);
  if (u >= 1 && V.batida <= n) {
    V.batida = n + 1; const p = cabecaDaVitima(r), ultima = V.batida >= CR.final.batidas;
    som('rato_batida'); som(ultima ? 'gore' : 'golpe_pesado'); tremor = Math.max(tremor, ultima ? 0.45 : 0.25); poeira(p.x, ARENA.chao, 6, 50);
    for (const d of [-1, 0, 1]) jorrarSangue(p.x, ARENA.chao - 8, ultima ? 70 : 13, d, ultima ? 1.7 : 1.1); poca(p.x, ARENA.chao, ultima ? 34 : 12); if (e === pers[atual]) { dorGolpe(lado * r.olha, true, 1.2); dor.clarao = 0.12; } if (!ultima) gritar(e);
    if (ultima) { carne(p.x, ARENA.chao - 10, 34, 0); partirCorpo(e, (p.x + maoNoMundo(r).x) / 2); e.semCorpo = true; matarNoChefe(r, 'rato_batido'); }
  }
}
// a cabeca: ele traz a pessoa pra perto e o focinho cobre
function passoCabeca(r, dt) {
  const V = r.vit, e = V.e; V.modo = 'tronco'; V.ang = Math.sin(r.t * 30) * (r.t < 0.75 ? 5 : 2);
  if (r.t > 0.75 && !r.fez) {
    r.fez = 1; const p = cabecaDaVitima(r); som('rato_morde_final'); som('gore'); tremor = 0.4; jorrarSangue(p.x, p.y, 90, 0, 1.6); if (e === pers[atual]) { dorGolpe(r.olha, true, 1.4); dor.clarao = 0.12; } gritar(e);
  }
  if (r.fez && r.t > 0.95 && r.t < 1.5 && Math.random() < dt * 14) { const p = cabecaDaVitima(r); jorrarSangue(p.x, p.y + 6, 6, 0, 0.9); }
  if (r.t > 0.95) V.semCabeca = true;
  if (r.t > 1.85) { const m = maoNoMundo(r); chefe.corpos.push({ e, x: m.x, y: m.y, vy: 0, ang: 0, olha: e.olha, t: 0 }); poca(m.x, ARENA.chao, 30); e.semCorpo = true; matarNoChefe(r, 'rato_cabeca'); }
}
function matarNoChefe(r, causa) {
  const e = r.vit.e; r.vit = null; e.y = ARENA.chao - e.h; e.vx = e.vy = 0; morrerPers(e, causa); e.pego = r;   // continua "pego": o corpo e desenhado aqui
  ratoVai(r, esperto() ? 'devora' : 'come'); r.barriga = 0; r.curou = 0; if (esperto()) r.raiva++;
}
// estourou: a cabeca, o tronco e as pernas do proprio sprite voam
function partirCorpo(e, x) {
  const [img, q] = folhaDoCorpo(e, DEF_PERS[e.id].parado, 0, 1);
  [[0, 37, 24], [37, 13, 43], [50, 14, 56]].forEach(([y, h, cy], i) => {
    const cv = novoCanvas(QL, QA), g = cv.getContext('2d'); g.drawImage(img, q * QL, y, QL, h, 0, y, QL, h);
    const lado = [-1, 0.25, 1][i];   // ja nascem separados e tortos, rente ao chao: ninguem fica de pe de novo
    pedacos.push({ cv, x: x - 26 + lado * 16, y: ARENA.chao - 12 - cy, cx: 26, cy, vx: lado * (95 + Math.random() * 50), vy: -90 - Math.random() * 90, giro: (i + 1) * Math.PI / 2, vg: lado * 11, olha: e.olha, parado: false });
  });
}
function cabecaDaVitima(r) { const V = r.vit, m = maoNoMundo(r), a = V.ang * grau * r.olha, L = V.modo === 'perna' ? 40 : 22; return { x: m.x + Math.sin(a) * L, y: m.y - Math.cos(a) * L }; }

// ---------- levar tiro, golpe e vapor ----------
function feriRato(r, dano, parte) {
  if (r.estado === 'morrendo' || r.estado === 'perna' || r.estado === 'cabeca') return;   // o finalizador nao para no meio
  r.vida = Math.max(0, r.vida - dano); r.brilho = 1;
  if (r.vida <= 0) { if (r.vit) { const e = r.vit.e; largar(r); e.pisca = 1; } r.caiuDePe = dePe(r); ratoVai(r, 'morrendo'); som('rato_morte'); chefe.jato = null; for (const p of pers) p.salvando = null; evento('chefe_morreu', { chefe: 'rato' }); guardarVitoria('rato', dificuldade); return; }
  if (parte === 'barriga' && r.estado === 'ameaca') { r.barriga += dano; if (r.barriga >= CR.agarrao.tonteia) { r.tontoAte = CR.agarrao.tonto; ratoVai(r, 'tonto'); r.agarraEm = sortearEntre(...doChefe(CR.agarrao.cada)); som('rato_dor'); if (!esperto()) avisar('Isso, na barriga!'); evento('rato_tonto', { por: 'barriga' }); } }
  if (r.estado === 'devora' && r.t > 0.4) { r.barriga += dano; if (r.barriga >= esperto().come.larga) { som('rato_dor'); evento('rato_largou_a_comida', { curou: Math.round(r.curou) }); fimDoBanquete(r); } }
}
const DE_PE = { levanta: 1, ameaca: 1, agarra: 1, segura: 1, arremessa: 1, perna: 1, cabeca: 1, come: 1, finta: 1 };
const naAgua = r => r.estado === 'submerso' || (r.estado === 'mergulha' && r.t > 0.32);
const dePe = r => !!DE_PE[r.estado] && !(r.estado === 'levanta' && r.t < 0.2);
function ondePegou(r, x, y, dir) {   // que parte do rato esta em (x, y); null = passou
  if (naAgua(r)) return null;
  const rel = (x - r.x) * r.olha, alt = ARENA.chao - y, frente = dir === -r.olha;
  if (dePe(r)) {
    if (rel < -46 || rel > 62 || alt < 0 || alt > 158) return null;
    return alt > 98 && rel > 8 ? 'cabeca' : frente && alt > 14 && alt < 98 ? (rel > 34 ? null : 'barriga') : 'costas';
  }
  if (rel < -66 || rel > 92 || alt < 4 || alt > 98) return null;
  return rel > 42 ? 'cabeca' : 'corpo';
}
function acertarRato(r, c, parte, dano) {
  const reg = c.tiro, dir = Math.sign(c.vx) || 1; reg.acertos++; reg.alvos.rato = (reg.alvos.rato || 0) + 1; if (!reg.corpo) totalTiros.chumbosAcertaram++;
  jorrarSangue(c.x, c.y, parte === 'barriga' ? 7 : 3, dir, parte === 'barriga' ? 1.1 : 0.7);
  if (!(r.gemeu > tempo)) { r.gemeu = tempo + 0.7; som('rato_dor', { parte }); }
  const seguro = r.vit && r.estado === 'segura' && r.vit.e;
  feriRato(r, dano * CR.acerto[parte], parte);
  if (seguro && r.vit) soltouSe(r, pers[atual].id);   // trocou de personagem e atirou nele: solta
}
function chumboNoChefe(c) {
  const r = chefe.rato; if (!chefe.ativa || !r || r.estado === 'morrendo') return false;
  const parte = ondePegou(r, c.x, c.y, Math.sign(c.vx)); if (!parte) return false;
  acertarRato(r, c, parte, danoDoChumbo(c)); return true;
}
function golpeNoChefe(caixa, dir, A, reg) {
  const r = chefe.rato; if (!chefe.ativa || !r || r.estado === 'morrendo') return 0;
  for (let x = 0; x <= caixa.w; x += 4) { const px_ = dir > 0 ? caixa.x + x : caixa.x + caixa.w - x, parte = ondePegou(r, px_, ARENA.chao - 30, dir); if (parte) { acertarRato(r, { tiro: reg, vx: dir * 100, x: px_, y: ARENA.chao - 30 }, parte, A.dano); return 1; } }
  return 0;
}
// ---------- as valvulas ----------
function valvulaPerto() {
  if (!chefe.ativa || chefe.fim) return -1; const j = pers[atual]; if (mortoNoChefe(j) || j.pego || !j.noChao) return -1;
  return VALVULAS.findIndex((v, i) => Math.abs(centro(j) - v.x) < 26 && chefe.valvulas[i].espera <= 0 && !chefe.valvulas[i].abrindo);
}
function abrirValvula() {
  const i = valvulaPerto(); if (i < 0) return false; const j = pers[atual], v = chefe.valvulas[i];
  v.abrindo = 0.3; j.vx = 0; j.olha = Math.sign(VALVULAS[i].x - centro(j)) || j.olha; pararCurativo(j, 'valvula'); som('valvula'); evento('abriu_valvula', { qual: i }); return true;
}
function passoValvulas(dt) {
  const C = CR.vapor, r = chefe.rato;
  chefe.valvulas.forEach((v, i) => {
    v.espera = Math.max(0, v.espera - dt);
    if (v.abrindo > 0) { v.abrindo -= dt; v.giro += dt * 12; if (v.abrindo <= 0) { v.abrindo = 0; v.espera = doChefe(C.espera); chefe.jato = { x: VALVULAS[i].bico, t: C.dura, pegou: false, queimou: false }; som('vapor'); } }
  });
  const J = chefe.jato;
  if (J) {
    J.t -= dt;
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 75) chefe.vapor.push({ x: J.x + (Math.random() - 0.5) * 8, y: CANO_Y + 22, vx: (Math.random() - 0.5) * 34, vy: 190 + Math.random() * 90, r: 4 + Math.random() * 3, vida: 0.95, v0: 0.95 });
    if (!J.pegou && r.estado !== 'morrendo' && !naAgua(r) && Math.abs(r.x - J.x) < C.largo) {
      J.pegou = true; for (let i = 0; i < 44; i++) chefe.vapor.push({ x: J.x + (r.x - J.x) * Math.random() + (Math.random() - 0.5) * 120, y: ARENA.chao - 14 - Math.random() * 80, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 40, r: 7 + Math.random() * 7, vida: 1, v0: 1 });
      if (r.vit) { if (r.estado === 'segura') { const e = r.vit.e; soltouSe(r, 'vapor'); e.pisca = 1.6; } }
      r.queimado++; som('rato_guincho'); tremor = Math.max(tremor, 0.2); feriRato(r, doChefe(C.dano), 'vapor'); evento('vapor_pegou', { vida: Math.round(r.vida) });
      if (r.estado !== 'morrendo' && !r.vit) { r.tontoAte = C.tonto; ratoVai(r, 'tonto'); }
    }
    const j = pers[atual];
    if (!J.queimou && !mortoNoChefe(j) && !j.pego && Math.abs(centro(j) - J.x) < C.queimaVoce) { J.queimou = true; machucar(j, 'queimadura', Math.sign(centro(j) - J.x) || 1, { naoMata: true }); }
    if (J.t <= 0) chefe.jato = null;
  }
  for (let i = chefe.vapor.length - 1; i >= 0; i--) {
    const q = chefe.vapor[i]; q.vida -= dt; if (q.vida <= 0) { chefe.vapor.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 15; q.vx *= 1 - dt; if (q.y > ARENA.chao - 6 && q.vy > 0) { q.y = ARENA.chao - 6; q.vx = (Math.random() - 0.5) * 210; q.vy = -14 - Math.random() * 24; }
  }
}
// ---------- cada passo ----------
function passoAmigosNoChefe(dt) {   // ficam do lado de quem joga, longe do rato
  const j = pers[atual], r = chefe.rato; let k = 0;
  for (const p of pers) {
    if (p === j || p.pego || p.salvando || mortoNoChefe(p)) continue; k++;
    const lado = Math.sign(centro(j) - r.x) || 1; let quer = centro(j) + lado * (26 + 26 * k);
    if (quer < ARENA.x0 + 16 || quer > ARENA.x1 - 16) quer = r.x - lado * (150 + 26 * k);   // sem espaco atras: vao pro outro lado do rato
    if (r.vit) quer = r.x + (Math.sign(centro(p) - r.x) || 1) * (165 + 28 * k);   // ele pegou alguem: abrem espaco
    quer = Math.max(ARENA.x0 + 14 + k * 8, Math.min(ARENA.x1 - 14 - k * 8, quer));
    const d = quer - centro(p), dx = Math.abs(d); p.indo = dx > 34 || (p.indo && dx > 8);
    if (p.indo) { p.olha = Math.sign(d); p.vx = p.olha * (dx > 70 ? 165 : 100); } else p.olha = Math.sign(r.x - centro(p)) || p.olha;
  }
}
function passoChefe(dt) {
  if (!chefe.ativa || chefe.fim) return;
  const r = chefe.rato, C = chefe; C.t += dt; diretor.fila.length = 0; diretor.atencao = 0;
  passoRato(r, dt); passoValvulas(dt); passoAgua(dt); passoAmigosNoChefe(dt);
  if (r.vit) { const e = r.vit.e, m = maoNoMundo(r); e.x = m.x - e.w / 2; e.y = m.y - e.h / 2; e.vx = e.vy = 0; e.yTopo = e.y; e.noChao = true; if (!e.acao) iniciarAcao(e, 'preso', { dir: -r.olha }); }
  for (const e of pers) if (e.voando && e.noChao) { e.voando = false; som('rato_batida', { fraco: true }); poeira(centro(e), ARENA.chao, 6, 40); }
  for (const c of C.corpos) { c.t += dt; c.vy += 700 * dt; c.y = Math.min(ARENA.chao - 9, c.y + c.vy * dt); c.ang = Math.min(90, c.ang + dt * 240); }
  // alguem morreu
  const novo = pers.find(p => mortoNoChefe(p) && !C.plano.mortos.includes(p.id));
  if (novo && !C.morte) { C.morte = { e: novo, t: 0 }; registrarMorte('rato', novo.id, dificuldade); if (esperto() && r.estado !== 'devora' && r.estado !== 'morrendo') { r.raiva++; r.comida = centro(novo); } }
  if (C.morte) { C.morte.t += dt; if (C.morte.t > 2.9) { const m = C.morte; C.morte = null; C.plano.mortos.push(m.e.id); morreuNoChefe(m.e); } }
  uiChefe();
}
// o que acontece depois da morte muda com a dificuldade (planos/chefes.md)
function morreuNoChefe(e) {
  const vivos = vivosNoChefe();
  if (chefe.dif === 'hardcore') {
    if (vivos.length) { if (mortoNoChefe(pers[atual])) { atual = pers.indexOf(vivos[0]); atualizarHud(); } fecharMorte(); avisar(e.nome + ' não volta. Agora é ' + pers[atual].nome + '.'); evento('passou_pro_vivo', { quem: pers[atual].id }); return; }
    acabarCorrida('rato'); acabarChefe(false, 'Fim', 'Ninguém sobrou. No hardcore não tem volta.', '', 'Começar outra corrida'); return;
  }
  const T_ = tentativasDe('rato', chefe.dif), causa = contarMorte(e, saude[e.id].causa).join(' ');
  if (T_.max && T_.usadas >= T_.max) { voltarAoComecoDoCapitulo('rato'); acabarChefe(false, 'Acabaram as tentativas', causa, 'De volta ao começo do capítulo.', 'Recomeçar o capítulo'); return; }
  acabarChefe(false, e.nome + ' morreu', causa, T_.max ? 'Tentativas: sobram ' + (T_.max - T_.usadas) + ' de ' + T_.max : '', 'Tentar de novo');
}
function venceuChefe() { const v = vivosNoChefe().length; acabarChefe(true, 'O rato caiu', v === pers.length ? 'Todo mundo saiu vivo do esgoto.' : 'Quem sobrou saiu do esgoto.', '', 'Lutar de novo'); }

// ---------- na tela ----------
let chaveChefe = '';
function uiChefe(forcar) {
  const r = chefe.rato, T_ = tentativasDe('rato', chefe.dif), k = Math.ceil(100 * r.vida / r.vidaMax) + '|' + T_.usadas + chefe.dif; if (k === chaveChefe && !forcar) return; chaveChefe = k;
  el('chefeNome').textContent = CR.nome; el('chefeTenta').textContent = T_.max ? 'Tentativa ' + T_.usadas + ' de ' + T_.max : chefe.dif === 'hardcore' ? 'Sem volta' : '';
  el('chefeVida').style.width = Math.ceil(100 * r.vida / r.vidaMax) + '%';
}
function avisoDoChefe() {
  const r = chefe.rato, j = pers[atual]; if (!r || chefe.fim || mortoNoChefe(j) || j.pego) return '';
  if (r.vit) return r.estado === 'segura' && !esperto() ? 'Atire no rato pra ele soltar!' : '';
  return '';
}
function cameraDoChefe(e, util) {   // o rato e quem joga cabem na tela
  const r = chefe.rato, preso = r && r.vit, x = preso || mortoNoChefe(e) ? r.x + r.olha * 40 : r.estado === 'entra' ? (centro(e) + r.x) / 2 : (centro(e) * 0.62 + r.x * 0.38);
  const larg = ARENA.x1 - ARENA.x0 + 40; cam.alvoX = vistaL >= larg ? (ARENA.x0 + ARENA.x1 - vistaL) / 2 : Math.max(ARENA.x0 - 20, Math.min(ARENA.x1 + 20 - vistaL, x - vistaL / 2));
  cam.alvoY = ARENA.chao - util * Math.max(0.7, Math.min(0.83, 200 / util));   // o chao fica acima do direcional sempre que o rato de pe couber
}
// a pose de agora (sistemas/chefe_corpo.js)
function poseDoRato(r) {
  const p = POSE_RATO(), t = r.t, c = p.cab, resp = Math.sin(chefe.t * 2.6), A = CR.agarrao; p.tRabo = r.tRabo; p.fase = r.fase % 1; p.anda = r.anda;
  p.bob = Math.round(-1.4 * r.anda * Math.abs(Math.sin(r.fase * Math.PI * 2)) + (r.anda < 0.2 ? resp * 0.7 : 0)); c.dy = Math.round(r.anda * 1.6 * Math.sin(r.fase * Math.PI * 4 + 0.8) - (r.anda < 0.2 ? resp * 0.6 : 0)); c.ang = r.anda * 2 * Math.sin(r.fase * Math.PI * 4);
  const E = r.estado, pe = () => { p.forma = 'pe'; p.anda = 0; c.dx = 0; c.dy = 0; c.ang = 0; }, chacoalha = Math.sin(chefe.t * 26);
  if (E === 'entra') { const k = t > 0.5 && t < 1.4; c.boca = k; c.ang = k ? -14 + chacoalha : 0; c.dy = k ? -3 : 0; }
  else if (E === 'vira') { const k = Math.sin(Math.min(1, t / 0.32) * Math.PI); p.giro = 12 * k; p.solta = k * 0.7; }
  else if (E === 'prepara') { c.boca = true; c.ang = -9 + chacoalha * 0.8; c.dx = -5; c.dy = -2; p.bob = 2; }
  else if (E === 'morde') { const k = t < 0.1 ? suaveR(t / 0.1) : 1 - suaveR((t - 0.2) / 0.3); c.dx = Math.round(10 * k); c.dy = Math.round(9 * k); c.ang = 13 * k; c.boca = t < 0.1; p.bob = Math.round(2 * k); }
  else if (E === 'fareja') { const f = Math.sin(t * 34); c.dy = Math.round(4 + f); c.dx = Math.round(2 + Math.cos(t * 17)); c.ang = 7 - 12 * suaveR(t / A.fareja) + f; }
  else if (E === 'levanta') {
    const k = t / A.levanta; if (k < 0.48) { p.giro = 34 * suaveR(k / 0.48); p.solta = Math.min(1, k * 3); c.ang = -8 * k; } else { pe(); const u = (k - 0.48) / 0.52; p.lean = 0.3 * (1 - suaveR(u)) - 0.05; p.braco = 25 - (r.finta ? 5 : 65) * suaveR(u); c.boca = u > 0.3 && !r.finta; c.ang = r.finta ? 4 : -8; }
  } else if (E === 'ameaca') { pe(); const D = doChefe(A.aviso), k = Math.max(0, Math.min(1, 1 - (r.avisoAte - t) / D)); p.lean = -0.05 - 0.07 * suaveR((k - 0.55) / 0.45) + resp * 0.01; p.braco = -40 - 14 * suaveR((k - 0.55) / 0.45) + chacoalha * 1.5; p.perto = -6; c.boca = k < 0.5; c.ang = c.boca ? -9 + chacoalha * 0.7 : -2; }
  else if (E === 'agarra') { pe(); const k = t < A.bote ? suaveR(t / A.bote) : Math.max(0, 1 - (t - A.bote) / A.erra * 0.6); p.lean = -0.12 + 0.44 * k; p.braco = -54 + 66 * k; c.boca = t < A.bote + 0.1; c.ang = 6 * k; }
  else if (E === 'volta') { const k = t / 0.4; if (k < 0.3) { pe(); p.lean = 0.3; p.braco = 20; } else { p.giro = 30 * (1 - suaveR((k - 0.3) / 0.35)); p.solta = p.giro / 34; p.bob = k > 0.65 ? 2 : 0; } }
  else if (E === 'tonto') { const k = Math.min(1, t / 0.18); p.bob = Math.round(5 * k); c.dy = Math.round(7 * k + Math.sin(t * 7) * 1.5); c.ang = 9 * k + Math.sin(t * 5) * 4; p.anda = 0; c.boca = t < 0.45;
    if (r.veioDePe && t < 0.13) { pe(); p.lean = 0.1 + 0.25 * t / 0.13; p.braco = 10; c.boca = true; } else if (r.veioDePe && t < 0.3) { p.giro = 28 * (1 - suaveR((t - 0.13) / 0.17)); p.solta = p.giro / 28; } }   // cai de quatro
  else if (E === 'segura') { pe(); const s = Math.min(1, t / 0.2); p.lean = 0.32 - 0.24 * s + Math.sin(t * 13) * 0.025; p.braco = 12 - 24 * s + Math.sin(t * 13) * 5; c.boca = Math.sin(t * 4) > 0.2; c.ang = Math.sin(t * 6) * 3; }
  else if (E === 'arremessa') { pe(); const k = t < 0.18 ? -suaveR(t / 0.18) : t < 0.32 ? -1 + 2 * suaveR((t - 0.18) / 0.14) : 1; p.lean = 0.08 + 0.2 * k; p.braco = -20 + 35 * k; c.boca = t > 0.18; }
  else if (E === 'perna') {
    pe(); const V = r.vit, G = GIRA; if (t < G.pega + G.espera) { p.lean = 0.06; p.braco = -30 + Math.sin(t * 22) * 2; c.boca = t > G.pega; c.ang = -5; }
    else { const u = V && V.u !== undefined ? V.u : 1, lado = V && V.n % 2 ? -1 : 1, alto = Math.sin(Math.min(1, u) * Math.PI); const fim = lado > 0 ? [0.36, 40] : [0.26, 62], de = !V || !V.n ? [0.06, -30] : lado > 0 ? [0.26, 62] : [0.36, 40], m = i => de[i] + (fim[i] - de[i]) * u; p.lean = m(0) - 0.24 * alto; p.braco = m(1) - (V && V.n ? 98 : 40) * alto; c.boca = u < 1; c.ang = 5 - 10 * alto; }
  } else if (E === 'cabeca') {
    pe(); const k = suaveR((t - 0.5) / 0.25); p.braco = -14 - 5 * suaveR(t / 0.4); p.lean = 0.1 + 0.08 * k; c.boca = t < 0.77; c.ang = t < 0.5 ? -8 * suaveR(t / 0.4) : -8 + 24 * k; c.dx = Math.round(17 * k); c.dy = Math.round(13 * k); p.cabNaFrente = t > 0.4;
    if (t > 0.77 && t < 1.15) { c.dx += Math.round(Math.sin(t * 45) * 2); c.dy += Math.round(Math.sin(t * 38)); }
    if (t >= 1.15) { const u = suaveR((t - 1.15) / 0.3); c.dx = Math.round(17 - 19 * u); c.dy = Math.round(13 - 16 * u); c.ang = 16 - 24 * u + Math.sin(t * 24) * 2; p.sangueNaBoca = true; }
  } else if (E === 'come') { pe(); p.lean = 0.05; p.braco = 10; c.ang = -6 + Math.sin(t * 20) * 2; p.sangueNaBoca = chefe.ultimoFinal === 'cabeca'; }
  else if (E === 'morrendo') {
    const k = suaveR((t - 0.25) / 0.5); if (r.caiuDePe && t < 0.35) { pe(); p.lean = -0.1 + 0.4 * suaveR(t / 0.35); p.braco = -30 + 60 * t / 0.35; c.boca = true; c.ang = -10; }
    else { p.anda = 0; p.caido = k; c.boca = t < 1.1; c.ang = 12 * k; c.dy = Math.round(-4 * k); p.rabo = Math.max(0.05, 1 - t / 1.6); if (t < 0.25) p.bob = Math.round(chacoalha); }
  }
  else poseEsperta(r, p, chacoalha);
  p.olhoVermelho = r.raiva > 0 && E !== 'morrendo';
  if (r.brilho > 0.35) p.tinta = ['#fff2e0', 0.4 * r.brilho]; else if (r.estado === 'tonto' && r.t < 0.8) p.tinta = ['#ff9a80', 0.22];
  return p;
}
function porRato(cv, r, cx, cy) {
  const x = fino(r.x - cx) + (r.estado === 'agacha' ? Math.round(Math.sin(r.t * 30) * 2) : 0), y = fino(ARENA.chao - cy) + Math.round(r.dy || 0);
  ctx.save(); if (r.estado === 'mergulha' || r.estado === 'emerge') { ctx.beginPath(); ctx.rect(0, 0, vistaL, fino(ARENA.chao - cy) + AGUA_Y); ctx.clip(); }   // da linha da agua pra baixo ele some
  ctx.translate(x, y); if (r.olha < 0) ctx.scale(-1, 1); ctx.drawImage(cv, -RC.x, -RC.chao); ctx.restore();
}
function desenharChefeAtras(cx, cy) {
  if (!chefe.ativa) return; const r = chefe.rato;
  desenharValvulas(cx, cy, chefe.valvulas, doChefe(CR.vapor.espera));
  for (const c of chefe.corpos) desenharVitima(c.e, fino(c.x - cx), fino(c.y - cy), c.ang * -c.olha, 'tronco', true);
  if (r.estado === 'submerso') return;
  if (!naAgua(r) && !(r.estado === 'emerge' && r.t < 0.25)) sombraPe(fino(r.x - cx), fino(ARENA.chao - cy), dePe(r) ? 86 : 150, 0.32);
  r.mao = montarRato(poseDoRato(r)); porRato(rcCorpo, r, cx, cy);
}
// a pessoa na mao dele: o proprio sprite girado em volta do tronco ou da perna
function desenharVitima(e, x, y, ang, modo, semCabeca) {
  const d = DEF_PERS[e.id], q = Math.floor(chefe.t * 9) % 2 && !semCabeca ? 2 : 3, py = modo === 'perna' ? 59 : 47;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang * grau);
  if (semCabeca) { ctx.beginPath(); ctx.rect(-QL, 38 - py, QL * 2, 40); ctx.clip(); }
  desenharCorpo(e, d.pulo || d.parado, d.pulo ? q : 0, -QL / 2, -py, null, 'pulo');
  if (semCabeca) { px(ctx, -6, 38 - py, 12, 2, '#5c0a0f'); px(ctx, -4, 38 - py, 8, 3, '#b0141c'); px(ctx, -1, 38 - py, 3, 2, '#efe6d0'); px(ctx, -5, 41 - py, 2, 5, '#8a1015'); px(ctx, 3, 41 - py, 2, 7, '#a8161c'); }
  ctx.restore();
}
function desenharChefeFrente(cx, cy) {
  if (!chefe.ativa) return; const r = chefe.rato, V = r.vit;
  desenharAgitoNaAgua(cx, cy, r);
  if (V) {
    const m = maoNoMundo(r); desenharVitima(V.e, fino(m.x - cx), fino(m.y - cy), V.ang * r.olha, V.modo, V.semCabeca); porRato(rcFrente, r, cx, cy);
    if (r.estado === 'segura' && V.e === pers[atual]) { const x = fino(r.x + r.olha * 40 - cx) - 24, y = fino(ARENA.chao - cy) - 178, n = toquesPraSoltar(V.e); px(ctx, x, y, 48, 6, '#1b1310'); px(ctx, x + 1, y + 1, Math.round(46 * Math.min(1, V.toques / n)), 4, '#f0c040'); px(ctx, x, y + 7, 48, 2, '#1b1310'); px(ctx, x, y + 7, Math.round(48 * Math.max(0, 1 - r.t / doChefe(CR.solta.tempo))), 2, '#e5484d'); }
  }
  for (const q of chefe.vapor) { ctx.globalAlpha = Math.min(0.42, 0.6 * q.vida / q.v0); discoPx(ctx, fino(q.x - cx), fino(q.y - cy), q.r, q.r * 0.8, q.r > 9 ? '#c4d2d0' : '#eef6f4'); } ctx.globalAlpha = 1;
  if (r.estado === 'tonto') for (let i = 0; i < 3; i++) { const a = chefe.t * 5 + i * 2.1, x = fino(r.x + r.olha * 62 - cx + Math.cos(a) * 22), y = fino(ARENA.chao - 92 - cy + Math.sin(a) * 6); px(ctx, x - 1, y, 3, 1, '#ffe27a'); px(ctx, x, y - 1, 1, 3, '#ffe27a'); }
}
// o amigo mirando (e o clarao do tiro). true = ja desenhou
function desenharAmigoSalvando(e, cx, cy) {
  const S = e.salvando, tiro = e.salvouT > tempo; if (!chefe.ativa || (!S && !tiro)) return false;
  const d = DEF_PERS[e.id], x = fino(centro(e) - cx), pes = fino(e.y + e.h - cy), k = tiro ? (e.salvouT - tempo) / 0.35 : 0;
  desenharCorpo(e, folhaComArma(d.parado, true) || d.parado, 0, x - QL / 2, pes - 62, null, 'parado');
  desenharArmaNoAtor(ctx, 'escopeta', e.id, x, pes, e.olha, { clarao: k > 0.75, coice: Math.round(3 * k), ang: S ? -22 * Math.min(1, S.t / 0.3) : -22 });
  return true;
}
{
  const linha = document.getElementById('ratoDif'), liga = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); som('botao'); fn(); }); };
  liga('btRato', () => linha.classList.toggle('on'));
  for (const d of ['facil', 'medio', 'dificil', 'hardcore']) liga('rato_' + d, () => comecarChefe(d));
}
function estadoChefe() {
  if (!chefe.ativa) return null; const r = chefe.rato;
  return { nome: CR.nome, vida: Math.round(r.vida), vidaMax: r.vidaMax, estado: r.estado, x: Math.round(r.x), olha: r.olha, segurando: r.vit ? r.vit.e.id : null, valvulas: chefe.valvulas.map(v => +v.espera.toFixed(1)), dificuldade: chefe.dif, tentativas: tentativasDe('rato', chefe.dif), fim: chefe.fim };
}
