// MISSAO: "chegue no carro antes de escurecer". Atravessa o mapa da fase de teste com municao contada e tres ondas; no
// carro, segura as pontas ate o motor pegar. Numeros e posicoes: dados/missao.json; o que a dificuldade muda: dados/zumbis.json.
// Entrou: guarda tudo da fase de teste. Saiu: devolve igual. Perde quando alguem do grupo morre ou quando escurece.
const MS = DADOS.missao, CARRO = { x: MS.carro.col * T + T / 2, y: MS.carro.chao * T };
const missao = { ativa: false, fim: null, t: 0, limite: 1, dif: 'medio', ondas: [], motor: 0, embarcou: 0, guardado: null };
function missaoAtiva() { return missao.ativa; }
function missaoParada() { return missao.ativa && !!missao.fim; }
const grupoNoCarro = () => missao.ativa && missao.embarcou > 0;
const kMissao = () => Math.min(1, missao.t / missao.limite);

// ---------- entrar e sair ----------
function limparCampo() {
  zumbis.length = 0; zerarDiretor();
  for (const l of [corpos, pedacos, gotas, pocas, perigos.tiros, perigos.fogos, perigos.pocas, chumbos, capsulas, cravados, parts]) l.length = 0;
  mctx.clearRect(0, 0, LARG, ALT); manchaTopo = ALT;
  for (const e of pers) { e.pego = null; e.virou = null; e.pegando = null; e.comendo = null; renascer(e); e.pisca = 0; e.ajudaEm = 0; e.ajudando = 0; }
  andy.x = null; dor.pausa = 0; fecharMorte();
}
// guarda a fase de teste antes de uma missao ou de uma luta com chefe, e devolve igual
function guardarFase() {
  guardarArma();
  return { tem: maos.tem.slice(), arma: arma.id, guardadas: JSON.stringify(guardadas), mochila: JSON.stringify(mochila), itens: itens.slice(), npcs: npcs.slice(), alvos: alvos.slice(), moveis: moveis.slice(), ligados: zumbisLigados };
}
function devolverFase(g) {
  limparCampo();
  trocarLista(npcs, g.npcs); trocarLista(alvos, g.alvos); trocarLista(moveis, g.moveis); trocarLista(itens, g.itens);
  Object.assign(mochila, JSON.parse(g.mochila));
  for (const k in guardadas) delete guardadas[k]; Object.assign(guardadas, JSON.parse(g.guardadas));
  municaoContada = false; porArmamento(g.tem, g.arma);
  zumbisLigados = g.ligados; if (zumbisLigados) nascerZumbis();
  atual = 0; fimMissaoEl.classList.remove('on'); document.body.classList.remove('emMissao', 'fimDeMissao');
  somAmbiente(null); alvoCamera(pers[0], 0, true); atualizarHud();
}
function trocarLista(lista, novos) { lista.length = 0; for (const n of novos) lista.push(n); }
function porArmamento(tem, id) { trocarLista(maos.tem, tem); arma.id = null; equipar(id, true); }
function comecarMissao(d) {
  naHistoria = false; if (d) mudarDificuldade(d);
  fecharInicio(); if (cena.ativa) sairDaCena(false);
  sairChefe(); el('btDeNovo').textContent = 'Tentar de novo';
  if (!missao.ativa) missao.guardado = guardarFase();
  const n = DIFICULDADES.indexOf(dificuldade);
  Object.assign(missao, { ativa: true, fim: null, t: 0, limite: MS.tempo[dificuldade], dif: dificuldade, ondas: MS.ondas.map(o => ({ def: o, faltam: 0, t: 0, veio: false })), motor: 0, embarcou: 0, chegou: false, avisou: 0,
    mortos: 0, morreu: null, tPulso: 1, tensao: 0, tMotor: 0, tCheio: 0, faseSom: -1, longe: Math.abs(CARRO.x - MS.grupo.chaz[0] * T) });
  zumbisLigados = false; atual = 0;
  limparCampo();
  for (const e of pers) { const [col, chao] = MS.grupo[e.id]; e.x = col * T; e.y = chao * T - e.h; e.olha = 1; e.seguro = { x: e.x, y: e.y }; }
  trocarLista(npcs, []); trocarLista(alvos, []); trocarLista(moveis, []);
  trocarLista(itens, MS.itens.filter(i => i.ate === undefined || n <= i.ate).map(novoItem));
  mochila.tem = true; mochila.itens = { curativo: DIF().curativos };
  for (const k in guardadas) delete guardadas[k];
  municaoContada = true; porArmamento(['escopeta', 'taco'], 'escopeta');
  MS.soltos.forEach((s, i) => { if (n >= (s.de || 0)) zumbis.push(novoZumbi({ id: 'solto' + i, col: s.col, chao: topoChao(s.col), cabeca: i % 2, olha: s.olha, area: [s.col - 4, s.col + 4], tipo: s.tipo })); });
  fimMissaoEl.classList.remove('on'); document.body.classList.add('emMissao'); document.body.classList.remove('fimDeMissao');
  soltarTudo(); fecharPaineis(); alvoCamera(pers[0], 0, true); atualizarHud(); uiMissao(true);
  evento('missao_comecou', { dificuldade });
}
function sairMissao() {
  sairChefe();   // sistemas/chefe_rato.js
  if (!missao.ativa) return;
  const g = missao.guardado; missao.ativa = false; missao.fim = null; missao.guardado = null;
  devolverFase(g);
}

// ---------- cada passo ----------
function passoMissao(dt) {
  if (!missao.ativa || missao.fim) return;
  const M = missao, j = pers[atual];
  if (M.embarcou > 0) { M.embarcou += dt; if (M.embarcou > 1.8) acabarMissao(true, 'Vocês conseguiram', 'O motor pegou e a estrada tá livre.'); return; }
  // alguem morreu: deixa a cena e o cartao de morte (motor/morte.js) aparecerem, depois a tela de tentar de novo
  if (M.morreu) { if (!saude[M.morreu.id] || saude[M.morreu.id].morto < 0.2) acabarMissao(false, M.morreu.nome + ' morreu', M.morreu.texto); return; }
  const m = pers.find(p => p.virou || (saude[p.id] && saude[p.id].morto > 0));
  if (m) { M.morreu = { id: m.id, nome: m.nome, texto: m.virou ? 'A mordida infectou.' : contarMorte(m, saude[m.id].causa).join(' ') }; return; }
  M.t += dt;
  if (M.t >= M.limite) { acabarMissao(false, 'Escureceu', M.chegou ? 'O carro não pegou a tempo.' : 'Não deu tempo de chegar no carro.'); return; }
  const falta = M.limite - M.t;
  if ((M.avisou === 0 && falta < 60) || (M.avisou === 1 && falta < 20)) { M.avisou++; avisar(M.avisou === 1 ? 'Falta 1 minuto de luz' : 'Tá escurecendo!'); }
  passoSeguir(dt);
  // o carro
  const perto = Math.abs(centro(j) - CARRO.x) < MS.carro.perto && Math.abs(j.y + j.h - CARRO.y) < 60;
  if (perto && !M.chegou) { M.chegou = true; avisar('O carro não quer pegar. Segura!'); evento('chegou_no_carro'); }
  if (M.chegou) {
    if (perto && !presoPorZumbi(j) && !j.pego) M.motor = Math.min(1, M.motor + dt / MS.ligar[M.dif]);
    M.tMotor -= dt; if (perto && M.tMotor <= 0) { M.tMotor = 3.2; tocarSom('motor_falha'); }
    if (M.motor >= 1) { M.embarcou = 0.01; tocarSom('motor_pega'); evento('carro_pegou'); return; }
  }
  // ondas
  const soltos = cacando() + diretor.fila.length, folga = soltos <= DIF().folga;   // o proximo bando espera o de antes cair (ou passar muito tempo): da pra respirar
  M.tCheio = folga ? 0 : (M.tCheio || 0) + dt;
  const podeVir = folga || M.tCheio > 25;
  M.ondas.forEach((o, i) => {
    if (!o.veio && (!i || !M.ondas[i - 1].faltam && podeVir) && (o.def.carro ? M.chegou : centro(j) > o.def.col * T || M.t > o.def.tempo)) { o.veio = true; o.faltam = o.def.bandos[M.dif]; o.t = 0; tocarSom('onda_vem'); avisar(['Vem um bando aí', 'Mais deles, dos dois lados', 'Ouviram o motor. Vem tudo!'][i]); evento('onda', { n: i + 1 }); }
    if (o.faltam > 0 && (o.t -= dt) <= 0 && podeVir) { M.tCheio = 0; o.faltam--; o.t = o.def.cada; chamarBando({ porque: 'onda ' + (i + 1), tipos: (o.def.tipos || {})[M.dif] }); }
  });
  passoTensao(dt); uiMissao();
}
// os amigos vem atras: andam, correm, sobem degrau e pulam buraco. Se ficaram muito pra tras, aparecem onde o jogador pisou
function passoSeguir(dt) {
  const j = pers[atual], sj = saude[j.id], ajuda = sj && sj.agarrado && sj.agarrado.ajuda; let k = 0;
  for (const p of pers) {
    if (p === j || p.pego || (j.pego && j.pego.salta && j.pego.salta.ajuda && j.pego.salta.ajuda.quem === p)) continue;
    const folga = 24 + 24 * k++; if (ajuda && ajuda.quem === p) continue;
    const dx = centro(j) - centro(p), d = Math.abs(dx), lado = Math.sign(dx) || 1;
    p.tPerdido = d > 300 || (!caixaNaTela(p.x, p.y, p.w, p.h) && d > 60) ? (p.tPerdido || 0) + dt : 0;
    if (p.tPerdido > 2.5 && j.noChao) { p.x = j.seguro.x; p.y = j.seguro.y; p.vx = p.vy = 0; p.tPerdido = 0; p.pisca = 0.5; continue; }
    p.indo = d > folga + 16 || (p.indo && d > folga);
    if (!p.indo) continue;
    p.olha = lado; p.vx = lado * (d > 80 ? 178 : 108);   // o atrito da fisica come uns 11
    if (!p.noChao) continue;
    const pe = Math.floor((p.y + p.h - 1) / T), txP = Math.floor((lado > 0 ? p.x + p.w + 5 : p.x - 5) / T);
    let n = 0; while (n < 4 && solido(txP, pe - n)) n++;
    const pula = n > 0 && n < 4 ? n * T + 14 : topoChao(txP) === null ? 66 : 0;
    if (pula) p.vy = -Math.sqrt(2 * G * FIS.multCorte * pula);
  }
}
// o som aperta: pulso grave mais rapido e mais forte com o relogio, os que estao perto e o motor
function passoTensao(dt) {
  const M = missao, j = pers[atual], k = kMissao();
  M.tPulso -= dt; if (M.tPulso > 0) return;
  const perto = zumbis.reduce((s, z) => s + (z.estado !== 'vagando' && Math.abs(centro(z) - centro(j)) < 260 ? 1 : 0), 0);
  M.tensao = Math.min(1, k * 0.35 + Math.min(5, perto) * 0.12 + (M.chegou ? 0.2 : 0));
  M.tPulso = 2.3 - 1.75 * M.tensao;
  if (!(saude[j.id] && saude[j.id].agarrado)) tocarSom('tensao_' + (M.tensao < 0.3 ? 1 : M.tensao < 0.65 ? 2 : 3));   // agarrado: fica so o coracao
  const fase = k < 0.4 ? 0 : k < 0.75 ? 1 : 2; if (fase === M.faseSom) return;
  M.faseSom = fase;
  somAmbiente([{ som: 'amb_vento', vol: 0.5 + fase * 0.3 }, { pontual: 'latido_distante', cada: [22, 45], vol: 0.35 }].concat(fase ? [{ pontual: 'zumbi_gemido', cada: [16 / fase, 26 / fase], vol: 0.35 }, { pontual: 'vida_sirene_longe', cada: [30, 50], vol: 0.6 }] : []));
}

// ---------- na tela ----------
const fimMissaoEl = document.getElementById('fimMissao');
let chaveMissao = '';
function objetivoMissao() {
  const M = missao, j = pers[atual];
  if (!M.chegou) return 'Chegue no carro antes de escurecer: ' + Math.max(1, Math.round(Math.abs(CARRO.x - centro(j)) / 20)) + ' m';
  return Math.abs(centro(j) - CARRO.x) < MS.carro.perto ? 'Fique perto do carro: ' + Math.floor(M.motor * 100) + '%' : 'Volte pro carro: ' + Math.floor(M.motor * 100) + '%';
}
function uiMissao(forcar) {
  const falta = Math.ceil(missao.limite - missao.t), texto = objetivoMissao(), chave = falta + texto;
  if (chave === chaveMissao && !forcar) return; chaveMissao = chave;
  el('missaoObjetivo').textContent = texto;
  const t = el('missaoTempo'); t.textContent = Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0'); t.classList.toggle('pouco', falta <= 30);
  el('missaoSol').style.left = Math.round(kMissao() * 100) + '%';
}
function acabarMissao(ganhou, titulo, texto) {
  const M = missao; M.fim = { ganhou, titulo, texto };
  soltarTudo(); arma.segurando = false; fecharPaineis(); fecharMorte();
  el('fimMissaoTitulo').textContent = titulo; el('fimMissaoTexto').textContent = texto;
  const falta = Math.max(0, Math.round(M.limite - M.t)), n = M.mortos;
  el('fimMissaoConta').textContent = (ganhou ? 'Sobrou ' + falta + ' s de luz · ' : '') + n + (n === 1 ? ' infectado derrubado' : ' infectados derrubados');
  fimMissaoEl.classList.toggle('perdeu', !ganhou); fimMissaoEl.classList.add('on'); document.body.classList.add('fimDeMissao');
  evento('missao_acabou', { ganhou, titulo });
}
{
  const liga = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); som('botao'); fn(); }); };
  liga('btDeNovo', () => chefeAtivo() ? comecarChefe(chefe.dif) : comecarMissao(missao.dif));
  liga('btFimMenu', () => { sairMissao(); abrirInicio(); });
}
function estadoMissao() {
  if (!missao.ativa) return null;
  return { dificuldade: missao.dif, objetivo: objetivoMissao(), falta: Math.round(missao.limite - missao.t), motor: +missao.motor.toFixed(2), ondas: missao.ondas.map(o => o.veio), vindo: diretor.fila.length, fim: missao.fim };
}

// ---------- o dia acabando ----------
const CEUS = [['#8dbcdc', '#9ec7e2', '#b0d2e8', '#c3dcec', '#d4e6ef'], ['#6a6fa8', '#a97a9a', '#e0906e', '#f0ac70', '#f7c987'], ['#17132f', '#241c44', '#3a2a58', '#5a3a68', '#7a4a6c']];
let ceuGuardado = null, ceuPasso = -1;
function ceuDaMissao() {
  if (!missao.ativa) return null;
  const p = Math.round(kMissao() * 40);
  if (p !== ceuPasso) { ceuPasso = p; const k = p / 20, i = k < 1 ? 0 : 1; ceuGuardado = CEU_DIA.map(([y], n) => [y, misturar(CEUS[i][n], CEUS[i + 1][n], k - i)]); }
  return ceuGuardado;
}
function escuroDaMissao() { return missao.ativa ? Math.max(0, (kMissao() - 0.3) / 0.7) : 0; }
// um veu so, com um clarao em degraus em volta de quem joga. Pintado pequeno (1/4) e guardado: por quadro e um drawImage
let veu = null, veuChave = '';
function desenharEscuro(cx, cy) {
  const n = Math.round(escuroDaMissao() * 16); if (!n) return;
  const w = Math.ceil(vistaL / 2) + 2, h = Math.ceil(vistaA / 2) + 2, chave = n + '|' + w + '|' + h;
  if (chave !== veuChave) {
    veuChave = chave; if (!veu || veu.width !== w || veu.height !== h) veu = novoCanvas(w, h);
    const g = veu.getContext('2d'), a = 0.68 * n / 16; g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const d = Math.hypot(x - w / 2, (y - h / 2) * 1.25) * 4, k = Math.max(0.35, Math.min(1, Math.ceil((d - 40) / 32) / 5));
      g.fillStyle = 'rgba(20,12,44,' + (a * k).toFixed(3) + ')'; g.fillRect(x, y, 2, 2);
    }
  }
  const j = pers[atual], X = fino(centro(j) - cx) - w * 2, Y = fino(j.y + 20 - cy) - h * 2;
  ctx.drawImage(veu, X, Y, w * 4, h * 4);
}
function desenharCarroMissao(cx, cy) {
  if (!missao.ativa) return;
  const x = fino(CARRO.x - cx), y = fino(CARRO.y - cy); if (x < -90 || x > vistaL + 90) return;
  const cor = MS.carro.cor, modelo = modeloDoCarro(cor), C = CARROS[modelo], pegou = grupoNoCarro(), treme = (pegou || (missao.chegou && missao.tMotor > 2.6)) && Math.floor(tempo * 24) % 2 ? 1 : 0;
  porArte(arteCarro(modelo, cor), x, y - treme);
  for (const rx of C.rodas) desenharRodaV(x + rx, y - C.r, C.r, 0, 'carro');
  if (pegou) { haloV(x + C.farol, y - 21, 12, '#fff6c0', 0.7); fachoFarol(x + C.farol, y - 20, 1, 60, '#ffe9a8', 0.5); }
}
