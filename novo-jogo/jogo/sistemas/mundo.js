// MUNDO: o mesmo quarteirao em dois tempos (planos/mundo.md, dados/mundo.json). Botao "Mundo" no menu; nao encosta na historia.
// Roda em cima do jogo de sempre: troca o mapa por uma rua reta (como a luta com o rato faz) e devolve tudo igual na saida. No "antes" ninguem tem
// arma e quem desenha todo mundo e este arquivo; no "depois" valem a luta, a municao contada, os companheiros e os infectados de sempre.
// Aqui: entrar, sair, trocar de tempo, relogio, luz, chuva, carros, onibus, aves, a musica do Chaz, as coisas de tocar e o perigo la fora.
const MUNDO_HORAS = [   // hora, ceu de cima pra baixo, cor da luz, quanto as lampadas aparecem
  [0, ['#0d0f2e', '#141840', '#1d2352', '#272f64', '#323c74'], '#5a62a4', 1], [4.6, ['#141438', '#22204e', '#3c2e62', '#5c3e70', '#7c5078'], '#6a68a8', 1], [5.8, ['#4a5a9c', '#8a84b4', '#d49aa4', '#f0b088', '#f8cc8c'], '#d8b4b4', .45],
  [7.2, ['#5a94d4', '#84b4e0', '#b0d0e6', '#e0dcc8', '#f6e0b0'], '#fff0d8', 0], [10, ['#3f8bd8', '#62a8e6', '#8cc6f0', '#b4def4', '#d4eef4'], '#ffffff', 0], [15, ['#4a8ed4', '#72aee2', '#a0cce8', '#d0e0dc', '#f0e2bc'], '#fff6e4', 0],
  [16.8, ['#5c78b8', '#9a94b8', '#e0a48c', '#f6b868', '#fcd486'], '#ffdcb0', .1], [17.9, ['#3c3a7a', '#7a4a88', '#cc6070', '#f08a58', '#f8b868'], '#eaa294', .55], [19, ['#1c1c4c', '#34285e', '#5c3a70', '#8a5078', '#b86c78'], '#8a78a8', .95], [20.4, ['#0d0f2e', '#141840', '#1d2352', '#272f64', '#323c74'], '#5a62a4', 1], [24, ['#0d0f2e', '#141840', '#1d2352', '#272f64', '#323c74'], '#5a62a4', 1]];
const mundo = { ativo: false, tempo: 'antes', gente: [], fatos: [], caidas: [], carros: [], pombos: [], sentado: null, acao: null, silencio: 0, chuva: 0, hora: 9 };
function mundoAtivo() { return mundo.ativo; }
const muDado = () => DM.tempos[mundo.tempo], muIdade = () => muDado().idade;
function mundoAntes() { return mundo.ativo && muIdade() === 0; }
const muCoberto = u => DM.coberto.some(([a, b]) => u >= a && u <= b);
const muInfo = t => ({ idade: DM.tempos[t].idade, coisas: DM.tempos[t].coisas || {} });
const muFundos = {}; let muAoLonge = {};
function* muPrepararAos(t) { const I = muInfo(t); if (!muFundos[t]) muFundos[t] = yield* muFundoAos(I); if (!muAoLonge[t]) { yield; muAoLonge[t] = muLonge(I); yield; } }   // o mesmo, em pedacos
function muPreparar(t) { const I = muInfo(t); if (!muFundos[t]) muFundos[t] = muPintarFundo(I); if (!muAoLonge[t]) muAoLonge[t] = muLonge(I); }

// ---------- entrar e sair ----------
function comecarMundo(t) {
  if (dialogo.ativo) fecharConversa(); naHistoria = false; sairMissao(); fecharInicio(); if (cena.ativa) sairDaCena(false);
  muAbrirFolhas(() => muEntrar(t));
}
function muEntrar(t) {
  for (const k in DM.tempos) muPreparar(k);   // pinta os dois tempos agora, com a tela ainda preta: a troca depois e na hora
  const quem = Math.max(0, pers.findIndex(p => p.id === DM.comeca));   // quem o jogador controla primeiro
  mundo.guardado = Object.assign(guardarFase(), { mapa: mapa.map(l => l.slice()), contada: municaoContada, amigos: companheirosLigados });
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) mapa[y][x] = y >= 16 ? 2 : 0;
  Object.assign(mundo, { ativo: true, tempo: t || 'antes', hora: muEscolhe(DM.relogio.comecos), dia: 1, chuva: 0, chove: 0, tClima: muSorteio(30, 90), fatos: [], caidas: [], carros: [], tCarro: 1, onibus: null, tOnibus: muSorteio(8, 24), sentado: null, acao: null, silencio: 0, aceno: 0, quieto: 0, passagem: null, tProcura: 1,
    mesa: { pecas: [] }, muda: { regada: false, colhida: 0 }, papagaio: { u: 733, y: 160, base: [733, 160], t: 6, canta: null, voa: 0, olha: 1 }, musica: { estado: 'pausa', t: -1.2, i: 0, bate: 2, acorde: 0, cabeca: 2, tentativas: 0, inteiras: 0, juntos: 0 }, vizinha: 0, vizinhaRaiva: 0, vizinhaDe: 3.4, sombraDe: null, mortos: {}, comeu: {}, falou: {}, fala: null, tFala: 5, gesto: null });
  if (Math.random() < .85) mundo.comeu.padeiro = true;   // ele come do que faz
  if (Math.random() < .2) { mundo.chove = 1; mundo.chuva = .6; }
  for (let i = 0; i < 4; i++) muPorPeca(null);
  mundo.ordem = mundo.quantos = null; muSortearDestino(); zumbisLigados = false; atual = quem; muMontar(true);
  document.body.classList.add('noMundo'); atualizarHud(); evento('mundo_comecou', { tempo: mundo.tempo, hora: +mundo.hora.toFixed(1) });
}
// quem do "antes" continua vivo. A ordem e sorteada uma vez por rodada; quem comeu o pao da padaria virou (e daquele trigo: sistemas/origem.js).
// O jogo nao conta isso pra ninguem. Refeito a cada ida pro "depois": o que mudou no "antes" muda quem esta la
const muNuncaCompra = id => DM.moradores.find(m => m.id === id).rotina.some(r => DM.atividades[r.faz].passos.some(p => p[0] === 'come')) ? 0 : 1;
function muSortearDestino() {
  if (!mundo.ordem) mundo.ordem = DM.moradores.map(m => m.id).sort(() => Math.random() - .5).sort((a, b) => muNuncaCompra(b) - muNuncaCompra(a));   // quem nunca compra pao vem primeiro na lista dos vivos
  const comeu = mundo.ordem.filter(id => mundo.comeu[id]), l = mundo.ordem.filter(id => !mundo.comeu[id]), D = Object.values(DM.tempos).find(t => t.vivos) || { vivos: [5, 5], virados: [2, 2] }, [v, z] = mundo.quantos = mundo.quantos || [Math.round(muSorteio(...D.vivos)), Math.round(muSorteio(...D.virados))];
  mundo.destino = {}; for (const id of comeu) mundo.destino[id] = 'virou'; l.forEach((id, i) => { mundo.destino[id] = i < v ? 'vivo' : i < v + z - comeu.length ? 'virou' : 'sumiu'; });
}
// monta as pessoas, as aves e os infectados do tempo atual. primeira: acabou de entrar no modo
function muMontar(primeira) {
  if (muIdade()) muSortearDestino(); const D = muDado(), onde = primeira ? 690 : muJogador().u, olha = pers[atual].olha; soltarTudo(); fecharPaineis(); limparCampo(); mundo.sentado = null; mundo.caidas = []; mundo.carros = []; mundo.onibus = null; mundo.gente = []; mundo.agito = 0; mundo.sangue = []; mundo.fala = null; mundo.tFala = 6; mundo.gesto = null;
  for (const l of [npcs, alvos, moveis, itens]) trocarLista(l, []);
  if (!D.idade) {
    companheirosLigados = false; municaoContada = false; mundo.barr = [];
    for (const m of DM.moradores) if (!m.janela) mundo.gente.push(novaPessoa(m, muSorteio(80, MU.larg - 80)));
    for (const m of DM.quatro) { const q = novaPessoa(m, 700, true); mundo.gente.push(q); if (primeira || Math.random() < .6) muComecar(q, m.comeca); }
    for (const q of mundo.gente) { if (!q.plano) muPlanejar(q); const v = q.vaga; if (v && Math.random() < .75) { q.u = v.u; q.prof = v.prof; } else if (Math.random() < .3 && q.plano && q.plano.passo && q.plano.passo[0] === 'casa') q.u = 662; }
    mundo.pombos = Array.from({ length: D.pombos || 0 }, () => ({ u: muSorteio(1570, 1720), prof: muSorteio(-6, 6), alt: 0, vx: 0, va: 0, olha: Math.random() < .5 ? 1 : -1, t: Math.random() * 3, voa: 0 }));
  } else {
    companheirosLigados = true; municaoContada = true; porKits('missao'); mundo.pombos = []; mundo.barr = (D.barricadas || []).map(u => ({ u, vida: 100, caida: false, treme: 0, tBate: 0 }));
    for (const m of DM.moradores) if (mundo.destino[m.id] === 'vivo' && !mundo.mortos[m.id]) { const q = novaPessoa(m, muSorteio(330, 1410)); q.guarda = false; mundo.gente.push(q); }
    for (const q of mundo.gente) { muPlanejar(q); const v = q.vaga; if (v && q.plano.nome !== 'agua') { q.u = v.u; q.prof = v.prof; } }
    for (const [a, b, n] of D.infectados || []) for (let i = 0; i < n; i++) muInfectado(muSorteio(a, b));
    for (const m of muVirados().slice(0, 4)) muInfectado(Math.random() < .3 ? muSorteio(70, 270) : muSorteio(1480, 2060), m);
    mundo.lm = D.lm ? { u: D.lm, olha: 1, estado: 'senta', t: 3, balas: 5, alvo: null, tRespira: 0, espera: 0 } : null;
  }
  const u = D.idade && (onde < 316 || onde > 1430) ? Math.max(340, Math.min(1400, onde)) : onde; muParedes();
  pers.forEach((e, i) => { const q = muPessoa(e.id), x = i === atual ? u : D.idade ? u - 34 * (i > atual ? i - atual : i + 1) : q ? q.u : u; e.x = MU.x0 + x - e.w / 2; e.y = MU.chao - e.h; e.vy = 0; e.olha = olha; e.seguro = { x: e.x, y: e.y }; e.pisca = 0; e.semCorpo = !D.idade; });
  if (!D.idade && primeira) { const q = muPessoa(pers[atual].id); if (q) muLargar(q); }
  document.body.classList.toggle('mundoAntes', !D.idade); document.body.classList.toggle('mundoDepois', !!D.idade); muSons(); conferirKit(); alvoCamera(pers[atual], 0, true); uiMundo(true);
}
function sairMundo() {
  if (!mundo.ativo) return; const g = mundo.guardado; mundo.ativo = false; mundo.guardado = null; mundo.gente = []; for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) mapa[y][x] = g.mapa[y][x];
  for (const e of pers) e.semCorpo = false; companheirosLigados = g.amigos; document.body.classList.remove('noMundo', 'mundoAntes', 'mundoDepois', 'mundoQuieto'); devolverFase(g); municaoContada = g.contada;
}
const muVirados = () => DM.moradores.map(m => m.id).filter(id => mundo.destino[id] === 'virou' && !mundo.mortos[id] && !zumbis.some(z => z.morador === id));   // vizinho que virou e ainda anda por ai
function muParedes() {   // o que segura gente e infectado: as barricadas; a marquise do mercado e o fim da rua no "depois"
  const n = muIdade(), tijolo = (u, y0, y1, v) => { const x = Math.floor((MU.x0 + u) / T); for (let y = y0; y <= y1; y++) mapa[y][x] = v; }; for (let y = 0; y < 16; y++) for (let x = 0; x < COLS; x++) mapa[y][x] = 0;
  if (!n) return; for (const b of mundo.barr) if (!b.caida) tijolo(b.u, 12, 15, 2); for (let u = 1030; u < 1330; u += 16) tijolo(u, 10, 10, 2); for (const u of [-70, MU.larg + 70]) tijolo(u, 0, 15, 2);
}
function muInfectado(u, id) {
  const col = Math.max(1, Math.min(COLS - 2, Math.floor((MU.x0 + u) / T))), D = id && DM.moradores.find(m => m.id === id), z = novoZumbi({ id: id ? 'morador_' + id : 'rua', col, chao: 16, cabeca: Math.random() < .5 ? 0 : 1, olha: Math.random() < .5 ? 1 : -1, area: [col - 5, col + 5] }); if (D) { z.morador = id; z.bracos = { frente: ZB.vidaBraco, tras: ZB.vidaBraco }; } zumbis.push(z); return z;
}

// ---------- trocar de tempo: a rua inteira se desmancha na outra, no mesmo lugar ----------
function mundoTrocarTempo(para) {
  if (!mundo.ativo || mundo.passagem || presoPorZumbi(pers[atual]) || pers[atual].pego || (saude[pers[atual].id] && saude[pers[atual].id].morto > 0)) return false;
  const ks = Object.keys(DM.tempos), prox = para || ks[(ks.indexOf(mundo.tempo) + 1) % ks.length]; if (!DM.tempos[prox] || prox === mundo.tempo) return false; muPreparar(prox);
  const foto = novoCanvas(tela.width, tela.height); foto.getContext('2d').drawImage(tela, 0, 0); mundo.passagem = { t: 0, foto, dura: 2 }; tocarSom('mu_tempo'); mundo.tempo = prox; mundo.hora = (mundo.hora + muSorteio(-1.5, 1.5) + 24) % 24; if (mundo.hora > 19.5 || mundo.hora < 6) mundo.hora = 16.4; muMontar(false); evento('mundo_trocou_tempo', { tempo: prox }); return true;
}
function muSons() { const D = muDado(), noite = mundo.hora < 5.8 || mundo.hora > 18.6; somAmbiente((noite ? D.somNoite : D.som).concat(mundo.chuva > .25 ? [{ som: 'amb_chuva_janela', vol: .9 }] : [])); mundo.somDe = noite + '|' + (mundo.chuva > .25); }

// ---------- cada passo ----------
function passoMundo(dt) {
  if (!mundo.ativo) return; const e = pers[atual];
  if (mundo.passagem) { mundo.passagem.t += dt; if (mundo.passagem.t >= mundo.passagem.dura) mundo.passagem = null; }
  mundo.hora += dt * 24 / (DM.relogio.minutosPorDia * 60); if (mundo.hora >= 24) { mundo.hora -= 24; mundo.dia++; } mundo.silencio = Math.max(0, mundo.silencio - dt);
  mundo.tClima -= dt; if (mundo.tClima <= 0) { mundo.tClima = muSorteio(45, 110); const antes = mundo.chove; mundo.chove = Math.random() < (antes ? .35 : .24) ? muSorteio(.5, 1) : 0; if (mundo.chove && !antes) muFato('chuva', 'gota', 0, null, muJogador().u); }
  mundo.chuva += Math.sign(mundo.chove - mundo.chuva) * Math.min(Math.abs(mundo.chove - mundo.chuva), dt * .12); if (mundo.somDe !== (mundo.hora < 5.8 || mundo.hora > 18.6) + '|' + (mundo.chuva > .25)) muSons();
  muPassoSentado(dt); muPassoGente(dt); muEsbarrar(dt); muPassoCaidas(dt); muPassoAves(dt); muPassoMusica(dt); muPassoVizinha(dt); muPassoFala(dt); muPassoGesto(dt);
  { const J = muJogador(), B = mundo.onibus, tapa = B && J.u > B.u - 10 && J.u < B.u + 240 ? 1 : 0; mundo.tapa = (mundo.tapa || 0) + (tapa - (mundo.tapa || 0)) * Math.min(1, dt * 7.5); }   // o 17 fica meio transparente na frente de quem joga
  if (muIdade()) muPassoFora(dt); else { muPassoRua(dt); muDarAVolta(e); }
  mundo.acao = muAcharAcao(); uiMundo(false);
}
// "antes": saiu por uma esquina, deu a volta no quarteirao e entra pela outra
function muDarAVolta(e) { const u = centro(e) - MU.x0; if (u > -46 && u < MU.larg + 46) return; const v = document.getElementById('inicioVeu'); if (v && v.classList) { v.classList.add('fecha'); setTimeout(() => v.classList.remove('fecha'), 260); } e.x += (u < 0 ? 1 : -1) * (MU.larg + 84); e.seguro = { x: e.x, y: e.y }; alvoCamera(e, 0, true); }
function muPassoCaidas(dt) { for (const f of mundo.caidas) { f.t += dt; if (f.alt > 0 || f.va > 0) { f.va -= 420 * dt; f.alt += f.va * dt; if (f.alt <= 0) { f.alt = 0; f.va = f.va < -60 ? -f.va * .35 : 0; } } f.u += f.vx * dt; f.vx *= Math.pow(f.alt > 0 ? .8 : .12, dt); } mundo.caidas = mundo.caidas.filter(f => f.t < 40); }

// ---------- carros e o 17 ----------
const MU_FAIXA = [[299, -1], [336, 1]], MU_CARROS = ['#3a6ab0', '#c8402f', '#d8d4cc', '#5a8a5c', '#e2b83a', '#6a5a8a', '#4a4e5a', '#b87a4a'];
function muPassoRua(dt) {
  const [a, b] = muDado().carros, calmo = mundo.hora < 6 || mundo.hora > 21 ? 2.6 : 1; mundo.tCarro -= dt; const B = mundo.onibus;
  if (mundo.tCarro <= 0) { mundo.tCarro = muSorteio(a, b) * calmo; const [y, l] = MU_FAIXA[Math.random() < .5 ? 0 : 1], cor = muEscolhe(MU_CARROS); if (!(l < 0 && (B || mundo.tOnibus <= 6))) mundo.carros.push({ u: l > 0 ? -330 : MU.larg + 330, y, l, v: muSorteio(110, 165) * (mundo.chuva > .4 ? .8 : 1), cor, modelo: modeloDoCarro(cor) }); }
  for (const c of mundo.carros) { const antes = c.u; c.u += c.l * c.v * dt; const J = muJogador().u; if ((antes - J) * (c.u - J) <= 0 && Math.random() < .8) muSomPerto('vida_carro', J, 1); }
  mundo.carros = mundo.carros.filter(c => c.u > -360 && c.u < MU.larg + 360); mundo.tOnibus -= dt;
  if (!B) { if (mundo.tOnibus <= 0 && !mundo.carros.some(c => c.l < 0)) { mundo.onibus = { u: MU.larg + 60, estado: 'vem', t: 0 }; if (Math.abs(muJogador().u - 150) > 900) mundo.onibus.u = 1300; } return; }
  const alvo = 36; B.t += dt;
  if (B.estado === 'vem') { const d = B.u - alvo; B.v = Math.min(150, Math.max(14, Math.sqrt(Math.max(0, d)) * 11)); if (d < 420 && !B.chegou) { B.chegou = true; muSomPerto('onibus_chega', 150, 1); } B.u -= B.v * dt; if (B.u <= alvo) { B.u = alvo; B.estado = 'para'; B.t = 0; muSomPerto('onibus_freio', 150, 1); } }
  else if (B.estado === 'para') { if (B.t > 1.2 && !B.desceu) { B.desceu = true; for (const q of mundo.gente) if (q.noOnibus && q.some > 0 && Math.random() < .6) { q.some = 0; q.noOnibus = false; q.u = 150 + muSorteio(-20, 20); q.prof = 8; muLargar(q); } } if (B.t > 5.4 && !mundo.gente.some(q => q.subindo)) { B.estado = 'vai'; B.t = 0; muSomPerto('onibus_parte', 150, 1); } }
  else { B.u -= Math.min(170, 12 + B.t * 60) * dt; if (B.u < -620) { mundo.onibus = null; mundo.tOnibus = muSorteio(...muDado().onibus); } }
}
function muEsperarOnibus(q, dt) {
  const P = q.plano, B = mundo.onibus;
  if (P.foi) { q.subindo = false; q.noOnibus = false; q.u = Math.random() < .5 ? -200 : MU.larg + 200; muLargar(q); return; }   // voltou a pe
  if (!q.vaga) { q.vaga = muReserva(q, 'ponto'); if (!q.vaga) { muLargar(q); return; } P.espera = 0; P.chegou = false; }
  if (B && B.estado === 'para' && P.chegou) { q.assento = 0; q.subindo = true; if (muAndar(q, 150 + (q.vaga.i - 2) * 9, 9, dt, B.t > 3.6)) { q.subindo = false; q.noOnibus = true; P.foi = true; q.vaga = null; q.some = muSorteio(45, 100); } return; }
  if (!P.chegou) { if (muAndar(q, q.vaga.u, q.vaga.prof, dt)) { P.chegou = true; q.assento = q.vaga.assento; q.olha = q.vaga.olha; } return; }
  q.vx = 0; q.pose = q.vaga.pose; P.espera += dt; if (!q.papo) q.olha = Math.floor(P.espera / 5) % 3 === 1 ? 1 : q.vaga.olha; if (q.pose === 'segura') q.item = 'celular';
  if (P.espera > 48 && !P.reclamou) { P.reclamou = true; muBalao(q, 'onibus', 2, -1); muCara(q, 'brava', 2); muVoz(q); muFato('atraso', 'onibus', -1, null, q.u); }
  if (P.espera > 95 && !q.papo && !(B && B.estado !== 'vai')) { muCara(q, 'brava', 2); muLargar(q); }   // cansou de esperar o 17: vai cuidar de outra coisa
}

// ---------- aves ----------
function muPassoAves(dt) {
  const J = muJogador();
  for (const p of mundo.pombos) {
    p.t -= dt; const perto = Math.abs(p.u - J.u), foge = perto < 20 || (perto < 52 && Math.abs(J.e.vx) > 70) || mundo.gente.some(q => q.correndo && muVisivel(q) && Math.abs(q.u - p.u) < 30);
    if (!p.voa && foge) { p.voa = 1; p.vx = (Math.sign(p.u - J.u) || 1) * muSorteio(60, 120); p.va = muSorteio(70, 120); p.olha = Math.sign(p.vx); muSomPerto('vida_asa', p.u, .8); }
    if (p.voa === 1) { p.u += p.vx * dt; p.alt += p.va * dt; if (p.alt > 190) { p.voa = 2; p.t = muSorteio(7, 16); } }
    else if (p.voa === 2) { if (p.t <= 0) { p.voa = 3; p.alt = 150; p.u = muSorteio(1540, 1740); p.vx = muSorteio(-30, 30); } }
    else if (p.voa === 3) { p.alt = Math.max(0, p.alt - 70 * dt); p.u += p.vx * dt; if (!p.alt) { p.voa = 0; p.t = 1; } }
    else if (p.t <= 0) { p.t = muSorteio(.5, 2.4); p.passo = Math.random() < .5 ? muSorteio(4, 14) : 0; if (Math.random() < .5) p.olha = -p.olha; if (Math.random() < .12) muSomPerto('mu_pombo', p.u, .7); }
    else if (p.passo > 0) { const a = Math.min(p.passo, 14 * dt); p.u += p.olha * a; p.passo -= a; }
  }
  // o papagaio da janela
  const G = mundo.papagaio; G.t -= dt; if (G.voa > 0) { G.voa -= dt; }
  if (G.canta) { const c = G.canta; c.t += dt; while (c.i < c.n && c.t >= MU_MELODIA[c.i][0] * .82) { muSomPerto('mu_assobio', G.u, 1, MU_MELODIA[c.i][1] * 2 / 1066); c.i++; G.bico = .3; if (muIdade()) fazerRuido(MU.x0 + G.u, 170, 'papagaio'); } if (c.i >= c.n && c.t > MU_MELODIA[c.n - 1][0] * .82 + 1.2) { G.canta = null; G.cantou = tempo; G.t = muIdade() ? muSorteio(24, 46) : muSorteio(30, 60); } }
  G.bico = Math.max(0, (G.bico || 0) - dt); if (G.t <= 0 && !G.canta && !(mundo.hora < 5.6 || mundo.hora > 19.4)) { G.olha = -G.olha; if (muIdade()) muPapagaioCanta(); else { G.t = muSorteio(9, 20); if (Math.random() < .4) { muSomPerto('mu_papagaio', G.u, .8); G.bico = .4; } } }
}
// a frase que o Chaz treina: o papagaio sabe ate onde ouviu. Por padrao, ate a nota em que o Chaz sempre para; o resto so se ele conseguiu com alguem do lado
const MU_MELODIA = [[0, 587.3], [.75, 493.9], [2.2, 440], [2.8, 392], [4.4, 587.3], [5.1, 493.9], [5.7, 659.3], [6.6, 587.3], [8, 440]];
const muSabe = () => mundo.musica.comVoce > 0 ? 9 : 7;
function muPapagaioCanta(n) { mundo.papagaio.canta = { i: 0, t: 0, n: n || muSabe() }; }

// ---------- Chaz e o violao ----------
// base (qual gravacao), vezes o tom, forca, acorde. A ultima linha antes do fim e onde ele erra
const MU_FRASE = [[0, 'sol', 1, .5, 0], [.02, 'si', 1.189, .8, 0], [.75, 'si', 1, .7, 0], [2.2, 'sol', .841, .45, 1], [2.24, 'si', .891, .6, 1], [2.85, 'si', .794, .6, 1], [4.4, 're', .891, .45, 0], [4.42, 'si', 1.189, .8, 0], [5.1, 'si', 1, .7, 0], [5.7, 'si', 1.335, .7, 1], [6.6, 'si', 1.189, .75, 1], [8, 're', 1, .4, 0], [8.03, 'si', .891, .6, 0]], MU_ERRO = 10;
const muTocador = () => { if (muIdade()) return null; if (mundo.sentado && mundo.sentado.nome === 'violao') return { eu: true }; const q = muPessoa('chaz'); return q && muVisivel(q) && !muControlado(q) && q.pose === 'violao' && !q.papo ? { q } : null; };
function muPassoMusica(dt) {
  const M = mundo.musica, quem = muTocador(); M.ativo = !!quem; if (!quem) { M.estado = 'pausa'; M.t = -1; M.i = 0; return; }
  const J = muJogador(), ouvinte = quem.eu ? mundo.gente.some(q => muVisivel(q) && q.vaga && q.vaga.nome === 'mureta' && q.assento) : !!(mundo.sentado && mundo.sentado.nome === 'mureta'); if (ouvinte) M.juntos += dt; M.t += dt; M.desde = (M.desde || 0) + dt; M.bate = M.desde < .09 ? 1 : 2; if (M.estado === 'toca' && M.t > 0 && M.i < MU_FRASE.length && MU_FRASE[M.i][0] - M.t < .12) M.bate = 0;
  if (M.estado === 'pausa') { M.cabeca = !quem.eu && Math.abs(J.u - 748) < 70 && Math.abs(J.u - 748) > 8 ? (J.u < 748 ? 4 : 2) : M.t > -.5 ? 0 : 2; if (M.t >= 0) { M.estado = 'toca'; M.t = 0; M.i = 0; M.tentativas++; M.acerta = Math.random() < (ouvinte ? Math.min(.6, .2 + M.juntos * .006) : .04); /* sozinho quase nunca sai; com alguem do lado, uma hora sai */ } return; }
  if (M.estado === 'toca') {
    M.cabeca = M.i === 3 || M.i > MU_ERRO ? 1 : 0;
    while (M.i < MU_FRASE.length && M.t >= MU_FRASE[M.i][0]) {
      const n = MU_FRASE[M.i], erra = M.i === MU_ERRO && !M.acerta; muSomPerto('mu_violao_' + n[1], 748, n[3] * (erra ? .55 : 1.15), n[2] * (erra ? .944 : 1)); M.acorde = n[4]; M.desde = 0; M.bate = 1; mundo.notas = mundo.notas || []; mundo.notas.push({ u: 772, y: 206, t: 0, x: Math.random() * 6 }); M.i++;
      if (erra) { M.estado = 'erra'; M.t = -2.6; const q = quem.q; if (q && Math.random() < .3) muSomPerto('voz_chaz', 748, .35, .8); return; }
    }
    if (M.t > 10.2) { M.estado = 'fim'; M.t = -3.4; M.inteiras++; if (ouvinte) M.comVoce = (M.comVoce || 0) + 1; M.cabeca = 3; muFato('musica', 'nota', 1, null, 748); for (const q of mundo.gente) if (muVisivel(q) && !muControlado(q) && Math.abs(q.u - 748) < 150 && q.id !== 'chaz') { muCara(q, 'feliz', 2.4); if (q.assento || !q.vx) muBalao(q, 'nota', 2, 1); } mundo.papagaio.t = 99; setTimeout(() => { if (mundo.ativo && mundoAntes()) muPapagaioCanta(9); }, 1500); }
    return;
  }
  M.cabeca = M.estado === 'fim' ? 3 : M.t < -1.7 ? 5 : 0; if (M.t >= 0) { M.estado = 'pausa'; M.t = -.8; if (Math.random() < .25 && !mundo.papagaio.canta && !muIdade()) muPapagaioCanta(2 + Math.floor(Math.random() * 3)); }
}
function muPassoVizinha(dt) {   // tocaram o interfone: ela abre a janela pra ver quem e
  if (mundo.vizinha > 0) { mundo.vizinha -= dt; } mundo.vizinhaRaiva = Math.max(0, mundo.vizinhaRaiva - dt * .04); for (const n of mundo.notas || []) n.t += dt; if (mundo.notas) mundo.notas = mundo.notas.filter(n => n.t < 1.8);
}

// ---------- o gesto de quem joga: so existe enquanto a pessoa fica parada. Andar, pular ou ser agarrado acaba com ele na hora ----------
// Antes o gesto era so um tempo contando: apertou o orelhao, andou, e o corpo ia deslizando parado por 2 segundos (video do LM, 23/12/2026).
function muGesto(tipo, dura, vaiU) { const e = pers[atual]; e.vx = 0; mundo.gesto = { tipo, t: 0, dura, vaiU, solto: !ent.dir }; }
function muPassoGesto(dt) {
  const g = mundo.gesto, e = pers[atual]; if (!g) return; g.t += dt; const fim = p => { if (g.tipo === 'telefone') { calarSom(g.som); if (p) tocarSom('botao'); } mundo.gesto = null; };
  if (querSair(g) || !e.noChao || presoPorZumbi(e) || e.pego || (e.acao && e.acao.trava)) { fim(g.tipo === 'telefone'); return; }
  if (g.vaiU !== undefined) { const x = MU.x0 + g.vaiU - e.w / 2; e.x += Math.max(-90 * dt, Math.min(90 * dt, x - e.x)); e.olha = g.vaiU < 1690 ? 1 : -1; } if (g.t >= g.dura) fim(true);
}
function mundoGesto(e) {   // o quadro do corpo no gesto (sistemas/inventario.js chama); null = o normal
  const g = mundo.gesto; if (!mundo.ativo || !g || e !== pers[atual]) return null; const d = DEF_PERS[e.id];
  if (g.tipo === 'telefone') return [folhaComArma(d.parado, false) || d.parado, Math.floor(tempo / d.tempoQuadroParado) % d.quadrosParado, 1, 'parado'];
  const n = g.tipo === 'agacha' ? 2 : 3; return [d.pegar, Math.min(n, Math.floor(Math.min(g.t, g.dura - g.t) * 18)), 1, 'pegar'];
}
function muDesenharGesto(e, x, y) {   // o que vai por cima do corpo: o balde da rega, o fone no ouvido com o fio
  const g = mundo.gesto; if (!g || !mundo.ativo) return; const o = e.olha;
  if (g.tipo === 'rega') { muItem('baldeCheio', x + o * 14, y - 26, 0, 0, { olha: o }); for (let i = 0; i < 5; i++) px(ctx, x + o * (22 + i), y - 14 + (Math.floor(tempo * 40) + i * 5) % 13, 1, 3, '#8fd0ea'); return; }
  if (g.tipo !== 'telefone') return; const k = macio(Math.min(1, g.t * 5, (g.dura - g.t) * 5)), S = [x + o * -5, y - 25], M = [Math.round(S[0] + o * (8 - 9 * k)), Math.round(y - 18 - 10 * k)], ap = fino(MU.x0 + 1690 - cam.x), ay = fino(MU.chao - 10 - 47 - cam.y);
  for (let i = 0; i <= 30; i++) { const u = i / 30, v = 1 - u, cx2 = ap + o * 3, cy2 = y - 6; px(ctx, Math.round(v * v * (ap + o * 2) + 2 * u * v * cx2 + u * u * M[0]) + i % 2, Math.round(v * v * (ay + 16) + 2 * u * v * cy2 + u * u * (M[1] + 6)), 1, 1, '#22202c'); }   // o fio desce do lado do rosto e passa pelo peito
  desenharBraco(ctx, e.id, coresPata(e.id), false, S, M, o); const X = M[0] + o * 2, Y = M[1] - 3; px(ctx, X - 2, Y - 8, 5, 13, '#14121c'); px(ctx, X - 1, Y - 7, 3, 11, '#3a3848'); px(ctx, o > 0 ? X + 1 : X - 3, Y - 8, 3, 4, '#14121c'); px(ctx, o > 0 ? X + 1 : X - 3, Y + 1, 3, 4, '#14121c'); px(ctx, X - 1, Y - 7, 1, 10, '#6a687c');
}

// ---------- sentar ----------
function muSentar(nome, i) { const v = muVagas(nome)[i], e = pers[atual]; mundo.sentado = { nome, i, u: v[0], prof: v[1], olha: v[2], assento: v[4] || 11, t: 0, solto: false }; e.vx = e.vy = 0; som('sentar', { quem: e.id }); const a = mundo.gente.find(q => q.vaga && q.vaga.nome === nome && q.assento && muVisivel(q)); if (a && !muControlado(a)) { a.atende = 1; muCara(a, muGosta(a, e.id) < -.8 ? 'brava' : 'feliz', 1.2); } }
function muLevantar() { const e = pers[atual], s = mundo.sentado; if (!s) return; mundo.sentado = null; mundo.quieto = 0; document.body.classList.remove('mundoQuieto'); e.y = MU.chao - e.h; e.vy = 0; }
function muPassoSentado(dt) {
  const s = mundo.sentado, e = pers[atual]; if (!s) return; s.t += dt; if (!ent.dir && !ent.pulo) s.solto = true;
  if ((s.solto && (ent.dir || ent.pulo)) || presoPorZumbi(e) || e.pego || zumbiColado()) { muLevantar(); return; }
  e.x = MU.x0 + s.u - e.w / 2; e.y = MU.chao - e.h; e.vx = e.vy = 0; e.olha = s.olha; ent.pedido = false; const quieto = mundo.musica.ativo && Math.abs(s.u - 748) < 90 && s.t > 1.4; mundo.quieto += ((quieto ? 1 : 0) - mundo.quieto) * Math.min(1, dt * 1.6); document.body.classList.toggle('mundoQuieto', quieto);
}

// ---------- as coisas de tocar ----------
function muAcharAcao() {
  const J = muJogador(), e = J.e, u = J.u, antes = !muIdade(); if (mundo.passagem || !J.chao && !(e.y + e.h < MU.chao - 60) || e.pegando || e.comendo) return null; const s = mundo.sentado; if (s) return s.nome === 'domino' ? { rotulo: 'Jogar', faz: () => muPorPeca(muPessoa(e.id)) } : null;
  if (!J.chao) return null; const fruta = mundo.caidas.find(f => !f.pao && f.alt <= 0 && Math.abs(f.u - u) < 18 && muPessoa(f.dono)); if (fruta) return { rotulo: 'Ajudar', faz: () => { mundo.caidas.splice(mundo.caidas.indexOf(fruta), 1); const q = muPessoa(fruta.dono); muGesto('agacha', .5); som('pegar', { quem: e.id }); q.ajudado = true; q.simpatia[e.id] = (q.simpatia[e.id] || 0) + 1.2; if (!mundo.caidas.some(f => f.dono === q.id)) muFato('ajuda', 'coracao', 1, e.id, q.u); } };
  const l = [], poe = (d, max, rotulo, faz) => { d = Math.abs(d); if (d < max) l.push({ d, rotulo, faz }); };
  for (const q of mundo.gente) if (muVisivel(q) && !muControlado(q) && !q.pego && q.medo <= 0 && q.prof > -14 && !(q.atende > 0) && q.alt < 4) poe(q.u - u, 30, 'Acenar', () => muAcenar(q));
  if (antes) {
    if (!mundo.muda.regada) poe(1832 - u, 20, 'Regar', () => { mundo.muda.regada = true; muGesto('rega', 1.2); tocarSom('mu_agua'); muFato('regou', 'ajuda', 1, e.id, 1832); evento('regou_muda', { quem: e.id }); });
    poe(697 - u, 13, 'Interfone', () => { tocarSom('mu_interfone'); muGesto('estende', .5); mundo.vizinhaRaiva++; mundo.vizinha = mundo.vizinhaDe = 3.4; const q = DM.moradores.find(m => m.janela); setTimeout(() => { if (mundo.ativo) tocarSom(q.voz[0], { taxa: q.voz[1] * (mundo.vizinhaRaiva > 1.6 ? .85 : 1), volume: .7 }); }, 700); });
    poe(1346 - u, 17, 'Pegar refri', () => { e.comendo = { t: 0, id: 'refri', solta: true }; som('mochila', { quem: e.id }); });
  } else { const m = mundo.muda; if (m.regada && tempo > m.colhida) poe(1832 - u, 24, 'Pegar manga', () => { m.colhida = tempo + 60; mochila.itens.comida = (mochila.itens.comida || 0) + 1; muGesto('estende', .6); som('pegar', { quem: e.id }); avisar('Manga: +1 comida'); }); }
  if (!mundo.gesto) poe(1690 - u, 20, 'Telefone', () => { muGesto('telefone', antes ? 3.4 : 1.8, u < 1690 ? 1674 : 1706); mundo.gesto.som = tocarSom(antes ? 'mu_linha' : 'botao'); });
  for (const nome of ['mureta', 'banco', 'domino', 'ponto', 'violao']) muVagas(nome).forEach((v, i) => { if (v[3] !== 'senta' && !(v[3] === 'violao' && e.id === 'chaz' && antes)) return; if (muLivre(nome, i, muPessoa(e.id))) poe(v[0] - u, nome === 'mureta' ? 22 : 14, v[3] === 'violao' ? 'Tocar' : 'Sentar', () => muSentar(nome, i)); });
  return l.sort((a, b) => a.d - b.d)[0] || null;
}
const mundoRotulo = () => mundo.ativo && mundo.acao ? mundo.acao.rotulo : '';
function mundoInteragir() { if (!mundo.ativo) return false; const a = mundo.acao; if (a) { a.faz(); mundo.acao = null; } return true; }
const btTempo = document.getElementById('btTempo'); let muChaveUi = '';
if (btTempo && btTempo.addEventListener) btTempo.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); mundoTrocarTempo(); });
function uiMundo(forcar) {
  const h = Math.floor(mundo.hora), m = Math.floor((mundo.hora - h) * 6) * 10, ks = Object.keys(DM.tempos), prox = DM.tempos[ks[(ks.indexOf(mundo.tempo) + 1) % ks.length]], k = h + ':' + m + prox.nome; if (k === muChaveUi && !forcar) return; muChaveUi = k; const a = document.getElementById('tempoPara'), b = document.getElementById('tempoHora'); if (a) a.textContent = '\u21c4 ' + prox.nome; if (b) b.textContent = DM.tempos[mundo.tempo].nome + ' \u00b7 ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// ---------- "depois": o que acontece do lado de fora do cercado ----------
const muDentro = u => { const b = mundo.barr; return !b.length || (u > b[0].u && u < b[b.length - 1].u); }, muUz = z => centro(z) - MU.x0;
function muPassoFora(dt) {
  const D = muDado(), J = muJogador(); mundo.agito = Math.max(0, mundo.agito - dt);
  // barulho chama: tiro, golpe forte, e o papagaio
  for (const r of ruidos) if (r.id > (mundo.ruido || 0)) { mundo.ruido = r.id; if (r.raio < 160) continue; const u = r.x - MU.x0; for (const z of zumbis) if (z.estado === 'vagando' && Math.abs(muUz(z) - u) < r.raio * 1.3) { z.estado = 'investigando'; z.alvoX = r.x; } if (r.raio > 300) { mundo.agito = 14; mundo.assusta = 4; muFato('tiro', 'tiro', -1, null, u); mundo.chegando = (mundo.chegando || 0) + r.raio / 900; } }
  mundo.tChega = (mundo.tChega === undefined ? 30 : mundo.tChega) - dt * (1 + (mundo.chegando || 0)); if (mundo.tChega <= 0) { mundo.tChega = muSorteio(34, 60); mundo.chegando = 0; if (zumbis.length < (D.teto || 6)) { const u = J.u > MU.larg / 2 && Math.random() < .6 ? (J.u > MU.larg - 300 ? 1500 : MU.larg + 30) : J.u < 300 ? MU.larg + 30 : -30; if (Math.abs(u - J.u) > 300) { const z = muInfectado(u, muVirados()[0]); z.alvoX = MU.x0 + (u < 300 ? 200 : 1700); z.estado = 'investigando'; } } }
  // os que andam a toa mudam de pedaco de vez em quando: a saida ora esta livre, ora nao
  for (const z of zumbis) if (z.estado === 'vagando') { z.tMuda = (z.tMuda === undefined ? muSorteio(6, 40) : z.tMuda) - dt; if (z.tMuda > 0) continue; z.tMuda = muSorteio(20, 55); const u = muUz(z), b = mundo.barr, [a, c] = !b.length ? [0, MU.larg] : muDentro(u) ? [b[0].u + 40, b[b.length - 1].u - 40] : u < b[0].u ? [-30, b[0].u - 40] : [b[b.length - 1].u + 40, MU.larg + 30], m = muSorteio(a, c); z.area = [MU.x0 + m - 80, MU.x0 + m + 80]; z.alvoX = null; }
  // quem morreu la fora se levanta depois de um tempo
  for (let i = mundo.sangue.length - 1; i >= 0; i--) { const s = mundo.sangue[i]; if (!(s.t > 0)) continue; s.t -= dt; if (s.t <= 0) { mundo.sangue.splice(i, 1); mundo.mortos[s.id] = false; muInfectado(s.u, s.id).atordoado = 1.2; } }
  // quem ja foi vizinho e caiu de vez
  for (const v of mundo.virados = (mundo.virados || []).filter(z => zumbis.includes(z) || !muCaiu(z)).concat(zumbis.filter(z => z.morador && !(mundo.virados || []).includes(z)))) v.ultimo = [muUz(v), v.olha, !!v.semCabeca];
  // infectado cheira quem saiu
  for (const q of mundo.gente) { if (!muVisivel(q) || q.pego || q.alt > 6 || (!q.fora && !mundo.barr.some(b => b.caida))) continue; for (const z of zumbis) { const d = q.u - muUz(z); if ((z.estado !== 'vagando' && z.estado !== 'investigando') || Math.abs(d) > 150 || muDentro(muUz(z)) !== muDentro(q.u)) continue; if (Math.abs(d) < 15) { z.estado = 'bote'; z.vx = 0; z.olha = Math.sign(d) || z.olha; z.alerta = .4; q.pego = { z, t: 0 }; q.papo = null; q.item = null; som('zumbi_agarra'); muVoz(q, true); evento('mundo_pegou', { quem: q.id }); break; } z.estado = 'investigando'; z.alvoX = MU.x0 + q.u; } }
  // eles batem na barricada enquanto ouvem alguem do outro lado
  for (const b of mundo.barr) {
    b.treme = Math.max(0, b.treme - dt); if (b.caida) continue; const alguem = Math.abs(J.u - b.u) < 90 || mundo.gente.some(q => muVisivel(q) && Math.abs(q.u - b.u) < 60), n = zumbis.filter(z => Math.abs(muUz(z) - b.u) < 34 && z.estado !== 'morto' && z.atordoado <= 0).length; if (!n || !(alguem || mundo.agito > 0)) continue;
    b.vida -= n * dt * 2.4; b.tBate -= dt; if (b.tBate <= 0) { b.tBate = muSorteio(.7, 1.5) / Math.min(3, n); b.treme = .16; muSomPerto('porta_pancada', b.u, .55); } if (b.vida <= 0) { b.caida = true; muSomPerto('porta_arromba', b.u, 1); tremor = .3; muParedes(); mundo.agito = 10; evento('mundo_barricada_caiu', {}); for (const z of zumbis) if (Math.abs(muUz(z) - b.u) < 200) { z.estado = 'investigando'; z.alvoX = MU.x0 + 900; } }
  }
  mundo.assusta = Math.max(0, (mundo.assusta || 0) - dt); muPassoLM(dt);
  // morreu aqui: acorda do lado de dentro, e a rodada continua
  for (const e of pers) { const s = saude[e.id], m = !!(s && s.morto > 0); if (e.muMorto && !m) { e.x = MU.x0 + 700 - e.w / 2; e.y = MU.chao - e.h; e.seguro = { x: e.x, y: e.y }; if (e === pers[atual]) alvoCamera(e, 0, true); } e.muMorto = m; }
}
function muCaiu(z) {   // o corpo fica com a roupa de quem era
  const [u, olha, sem] = z.ultimo || [0, 1, false]; mundo.mortos[z.morador] = true; const i = corpos.findIndex(c => Math.abs(c.x - MU.x0 - u) < 30 && c.t < .4); if (i >= 0) corpos.splice(i, 1); mundo.sangue.push({ id: z.morador, u, olha, sem, verde: true }); return true;
}
function muConserta(q) { const b = mundo.barr.slice().sort((a, c) => Math.abs(a.u - q.u) - Math.abs(c.u - q.u))[0]; if (!b || Math.abs(b.u - q.u) > 60) return; b.vida = Math.min(100, b.vida + 7); if (b.caida && b.vida > 45 && !zumbis.some(z => muDentro(muUz(z)) || Math.abs(muUz(z) - b.u) < 60)) { b.caida = false; muParedes(); } }
// medo, fuga e o agarrao. true = a pessoa esta ocupada com isso
function muPerigo(q, dt) {
  if (!muIdade()) return false; const J = muJogador();
  if (q.pego) {
    const g = q.pego, z = g.z; q.vx = 0; q.assento = 0; if (!zumbis.includes(z) || z.estado !== 'bote') { q.pego = null; q.medo = 2.5; muLargar(q); const perto = Math.abs(J.u - q.u) < 130 || (g.lm = !!(mundo.lm && mundo.lm.t < 1)); if (perto && !g.lm) { q.simpatia[pers[atual].id] = 3; muFato('salvou', 'coracao', 1, pers[atual].id, q.u); q.agradece = true; } return true; }
    g.t += dt; q.olha = Math.sign(muUz(z) - q.u) || q.olha; z.olha = -q.olha; z.alerta = .4; if (Math.random() < dt * 5) pingarSangue(MU.x0 + q.u, MU.chao - 26); if (g.t > 1 && Math.floor(g.t * .8) !== g.n) { g.n = Math.floor(g.t * .8); muVoz(q, true); }
    if (g.t > 6.5) { q.morto = true; mundo.mortos[q.id] = true; q.pego = null; z.estado = 'vagando'; jorrarSangue(MU.x0 + q.u, MU.chao - 24, 40, z.olha, 1); poca(MU.x0 + q.u, MU.chao, 16); som('gore'); mundo.sangue.push({ id: q.id, u: q.u, olha: q.olha, sem: false, t: 9 }); muFato('morreu', 'zumbi', -1, null, q.u); evento('mundo_morreu', { quem: q.id }); } return true;
  }
  let perto = 1e9, zp = null; for (const z of zumbis) { if (z.estado === 'morto' || muDentro(muUz(z)) !== muDentro(q.u)) continue; const d = Math.abs(muUz(z) - q.u); if (d < perto) { perto = d; zp = z; } }
  const visto = zp && Math.sign(muUz(zp) - q.u) === q.olha;   // la fora, quem vem pelas costas so e notado de perto
  if (perto < (q.fora ? (visto ? 120 : 44) : 190) || (mundo.assusta > 0 && !q.fora)) { if (q.medo <= 0) { muBalao(q, zp && perto < 200 ? 'zumbi' : 'tiro', 1, -1); q.papo = null; } q.medo = 2.2; }
  if (q.medo <= 0) { if (q.agradece && Math.abs(J.u - q.u) < 120) { q.agradece = false; q.olha = Math.sign(J.u - q.u) || 1; q.gesto = 1.4; q.gestoPose = 'acena'; q.atende = 1.5; muCara(q, 'feliz', 1.6); muBalao(q, 'coracao', 1.6, 1); return true; } return false; }
  q.medo -= dt; if (!q.fugindo) { q.fugindo = true; const era = q.plano && q.plano.nome; if (q.item === 'balde' || q.item === 'baldeCheio') muSomPerto('metal', q.u, .5); q.item = null; if (era) { q.plano = null; q.vaga = null; q.assento = 0; q.pose = null; } }
  if (q.alt > 0 || q.pulo) { muPular(q, q.pulo || 'dentro', dt, true); return true; }
  if (q.fora) { const b = mundo.barr[mundo.barr.length - 1], du = b.u + 38 - q.u; if (zp && perto < 40 && Math.sign(muUz(zp) - q.u) === Math.sign(du)) { muAndar(q, q.u - Math.sign(du) * 60, 6, dt, true); q.medo = 2; return true; } if (muAndar(q, b.u + 38, 0, dt, true)) { q.pulo = 'dentro'; q.pT = 0; } q.medo = Math.max(q.medo, .5); return true; }
  if (zp && perto < (q.corria ? 270 : 190)) {   // entrou alguem: todo mundo pro mercado. Com o infectado no caminho da porta, vai pro outro lado e fica
    q.corria = true; const porta = 1156, z = muUz(zp), noCaminho = q.prof >= MU_LINHA && Math.sign(z - q.u) === Math.sign(porta - q.u) && Math.abs(z - q.u) < Math.abs(porta - q.u) + 34;
    if (!noCaminho) { if (muAndar(q, porta, -13, dt, true)) { q.some = muSorteio(5, 9); q.medo = 0; q.fugindo = q.corria = false; } return true; }
    const b = mundo.barr, l = -Math.sign(z - q.u) || 1, fila = mundo.gente.filter(o => muVisivel(o)).indexOf(q) * 26, canto = l > 0 ? b[b.length - 1].u - 46 - fila : b[0].u + 46 + fila;
    if ((canto - q.u) * l > 3) { muAndar(q, canto, 0, dt, true); return true; } q.vx = 0; q.pose = 'susto'; q.olha = -l; return true;
  }
  q.corria = false; if (muParadoEm(q.u, q)) { muAndar(q, q.u + (mundo.gente.indexOf(q) % 2 ? 6 : -6), -3, dt, true); if (q.medo <= 0) { q.fugindo = false; q.pose = null; } return true; }   // parou assustado em cima de outro: abre espaco
  q.vx = 0; q.pose = 'susto'; q.olha = zp ? Math.sign(muUz(zp) - q.u) || q.olha : q.olha; if (q.medo <= 0) { q.fugindo = false; q.pose = null; } return true;
}
function muPular(q, para, dt, fuga) {   // por cima da barricada da direita: sobe agarrado, passa a perna e desce
  const b = mundo.barr[mundo.barr.length - 1], de = para === 'fora' ? b.u - 38 : b.u + 38, ate = para === 'fora' ? b.u + 38 : b.u - 38;
  if (!q.pulo) {
    if (!fuga && muEspera(q, de, dt)) { if (!q.plano) q.item = null; return; }
    if (!muAndar(q, de, 1, dt, fuga)) return;
    if (para === 'fora') {   // antes de sair olha por cima: infectado colado, ou virado pra ca, faz esperar; de costas e longe, arrisca
      const perto = zumbis.some(z => { const d = ate - muUz(z); return z.estado !== 'morto' && (Math.abs(d) < 85 || (Math.abs(d) < 180 && Math.sign(d) === z.olha)); }); q.espia = perto ? (q.espia || 0) + dt : 0; if (perto) { q.vx = 0; q.olha = 1; q.pose = 'parado'; if (q.espia > 9) { q.espia = 0; q.item = null; muBalao(q, 'zumbi', 1.6, -1); muLargar(q); } return; }
    }
    q.pulo = para; q.pT = 0;
  }
  q.pT += dt * (fuga ? 1.7 : 1); q.vx = 1; q.tRespira += dt; q.olha = Math.sign(ate - de); const k = q.pT; if (k < .7) { q.u = de + (b.u - de) * .5 * (k / .7); q.alt = (b.caida ? 8 : 66) * Math.sin(k / .7 * Math.PI / 2); q.quadro = Math.floor(k * 14) % 8; } else if (k < 1) { q.u = de + (ate - de) * (.25 + (k - .7) / .3 * .5); q.alt = b.caida ? 8 : 66; q.quadro = 3; } else if (k < 1.35) { q.u = ate - (ate - de) * .25 * (1 - (k - 1) / .35); q.alt = (b.caida ? 8 : 66) * (1 - Math.pow((k - 1) / .35, 2)); q.quadro = 5; } else { q.u = ate; q.alt = 0; q.pulo = null; q.fora = para === 'fora'; poeira(MU.x0 + q.u, MU.chao, 4, 24); q.vx = 0; if (!fuga && q.plano) muProximo(q); }
}

// ---------- LM em cima da marquise: olha a rua, como no telhado do sitio. So atira se alguem estiver sendo pego ----------
function muPassoLM(dt) {
  const L = mundo.lm; if (!L) return; L.t += dt; L.tRespira += dt; L.espera -= dt;
  const risco = z => z.estado === 'agarrando' || z.salta || (z.estado === 'bote' && mundo.gente.some(q => q.pego && q.pego.z === z)), alvo = L.alvo && zumbis.includes(L.alvo) ? L.alvo : zumbis.filter(z => Math.abs(muUz(z) - L.u) < 420 && (risco(z) || (muDentro(muUz(z)) && z.estado === 'perseguindo'))).sort((a, b) => Math.abs(muUz(a) - L.u) - Math.abs(muUz(b) - L.u))[0];
  if (L.estado === 'senta') { const perto = zumbis.slice().sort((a, b) => Math.abs(muUz(a) - L.u) - Math.abs(muUz(b) - L.u))[0]; if (L.t > 4) { L.t = 0; L.olha = perto && Math.abs(muUz(perto) - L.u) < 480 ? Math.sign(muUz(perto) - L.u) || 1 : -L.olha; } if (alvo && L.balas > 0 && L.espera <= 0) { L.estado = 'mira'; L.alvo = alvo; L.t = 0; L.olha = Math.sign(muUz(alvo) - L.u) || 1; } return; }
  if (L.estado === 'mira') { if (!alvo) { L.estado = 'senta'; L.t = 0; L.alvo = null; return; } L.olha = Math.sign(muUz(alvo) - L.u) || L.olha; if (L.t > 1.1) { const z = alvo; L.balas--; L.estado = 'atirou'; L.t = 0; L.alvo = null; som('tiro'); fazerRuido(MU.x0 + L.u, 620, 'lm'); const dir = Math.sign(muUz(z) - L.u) || 1; z.estado = 'atordoado'; z.atordoado = 1; estourarCabeca(z, dir); matarZumbi(z, { vx: dir * 200, dist: 300 }); evento('lm_cobriu', {}); } return; }
  if (L.t > 1.6) { L.estado = 'senta'; L.t = 0; L.espera = 5; tocarSom('bomba', { volume: .5 }); }
}

// ---------- desenho ----------
let muCeuK = '', muCeuP = null, muTom = '#ffffff', muLampada = 0;
function muHora() {   // mistura as duas horas mais perto; nuvem e chuva puxam pro cinza
  const h = mundo.passagem ? (mundo.hora + mundo.passagem.t / mundo.passagem.dura * 24 * 3) % 24 : mundo.hora; let i = 0; while (i < MUNDO_HORAS.length - 2 && MUNDO_HORAS[i + 1][0] <= h) i++; const [a, ca, ta, la] = MUNDO_HORAS[i], [b, cb, tb, lb] = MUNDO_HORAS[i + 1], k = Math.max(0, Math.min(1, (h - a) / (b - a))), c = Math.round(mundo.chuva * 10) / 10, dia = 1 - (la + (lb - la) * k);
  const K = i + '|' + Math.round(k * 40) + '|' + c + '|' + mundo.tempo + vistaL; if (K === muCeuK) return; muCeuK = K; const n = muIdade(), kk = Math.round(k * 40) / 40; muTom = misturar(misturar(ta, tb, kk), dia > .5 ? '#a8b0c4' : '#4a5288', c * .55); if (n) muTom = misturar(muTom, '#c8cca0', .1); muLampada = la + (lb - la) * kk; if (c > .3) muLampada = Math.max(muLampada, c * .35);
  const t = corRGB(muTom), cor = ca.map((x, j) => { let r = misturar(misturar(x, cb[j], kk), dia > .5 ? '#8c98ac' : '#20244a', c * .75); if (n) r = misturar(r, '#b8b48c', .12 * dia); return '#' + corRGB(r).map((v, z) => Math.max(0, Math.min(255, Math.round(v * 255 / Math.max(40, t[z])))).toString(16).padStart(2, '0')).join(''); });   // o ceu tambem leva a cor da luz por cima: aqui ele sai compensado
  const cv = novoCanvas(4, 200), g = cv.getContext('2d'); degradePx(g, 0, 0, 4, 200, cor); const q = novoCanvas(vistaL + 1, 200), w = q.getContext('2d'); w.fillStyle = w.createPattern(cv, 'repeat'); w.fillRect(0, 0, vistaL + 1, 200); muCeuP = { cv: q, fundo: cor[4], topo: cor[0] };
}
const muNuvens = [];
function muNuvem(i) { if (muNuvens[i]) return muNuvens[i]; const c = novoCanvas(110, 34), g = c.getContext('2d'); for (let k = 0; k < 9; k++) { const x = 16 + k * 9.6, r = 6 + hash(k, i, 981) * 9 * Math.sin((k + 1) / 10 * Math.PI) + 3; elipsePx(g, Math.round(x), 24, Math.round(r * 1.3), Math.round(r), '#e6ecf6'); elipsePx(g, Math.round(x - 1), 22, Math.round(r * 1.2), Math.round(r * .85), '#ffffff'); } g.clearRect(0, 27, 110, 10); for (let x = 8; x < 102; x += 2) { ret(g, x, 26, 1, 1, '#c8d2e4'); } return muNuvens[i] = c; }
// ate que altura (y do mundo) o ceu aparece em cada pedaco da rua: atras de predio ninguem ve, entao nao se pinta
const MU_VE_CEU = [[-600, -10, 156], [-10, 58, 224], [56, 308, 186], [306, 562, 144], [562, 1012, -999], [1010, 1446, 132], [1444, 1868, 246], [1864, 2028, 220], [2024, 2106, 224], [2100, 2700, 156]];
function muDesenharCeu(cx, cy) {
  muHora(); const base = fino(200 - cy * .25 + 30), h = mundo.hora, u0 = cx - MU.x0; let fim = -999; for (const [a, b, y] of MU_VE_CEU) if (u0 < b && u0 + vistaL > a) fim = Math.max(fim, y); fim = Math.min(vistaA, Math.ceil(fim - cy)); if (fim <= 0) return;
  const y0 = Math.max(0, base - 200), ate = Math.min(base, fim); if (y0 > 0) px(ctx, 0, 0, vistaL, y0, muCeuP.topo); if (ate > y0) ctx.drawImage(muCeuP.cv, 0, y0 - base + 200, vistaL, ate - y0, 0, y0, vistaL, ate - y0); if (fim > base) px(ctx, 0, base, vistaL, fim - base, muCeuP.fundo);
  if (muLampada > .5 && mundo.chuva < .5) for (let i = 0; i < 40; i++) { const a = Math.sin(tempo * (.6 + hash(i, 1, 991)) + i); if (a > -.3) px(ctx, Math.floor(hash(i, 2, 991) * vistaL), Math.floor(hash(i, 3, 991) * 74), 1, 1, a > .6 ? '#ffffff' : '#c8c8ff'); }
  const s = (h - 5.6) / 13; if (s > 0 && s < 1 && mundo.chuva < .5) { const x = fino(vistaL * (.08 + s * .84)), y = fino(96 - Math.sin(s * Math.PI) * 84 - (cy - 112) * .2); elipsePx(ctx, x, y, 11, 11, '#fff4c4'); elipsePx(ctx, x, y, 9, 9, '#ffffff'); }
  else if (s >= 1 || s <= 0) { const m = ((h + 24 - 19) % 24) / 10.6, x = fino(vistaL * (.12 + m * .76)), y = fino(60 - Math.sin(Math.min(1, m) * Math.PI) * 44); if (mundo.chuva < .5) { elipsePx(ctx, x, y, 8, 8, '#fffbe8'); elipsePx(ctx, x + 3, y - 2, 6, 6, muCeuP.fundo); elipsePx(ctx, x + 4, y - 2, 6, 6, '#20244e'); } }
  for (let i = 0; i < 5; i++) { const l = vistaL + 160, x = ((i * 173 + tempo * (2 + i % 3) - cx * .05) % l + l) % l - 120; ctx.globalAlpha = .55 + mundo.chuva * .3; ctx.drawImage(muNuvem(i % 3), fino(x), 4 + (i * 29) % 58); } ctx.globalAlpha = 1;
  if (muIdade()) for (let i = 0; i < (muDado().urubus || 0); i++) { const a = tempo * .22 + i * 2.1, x = fino(vistaL * .6 + Math.cos(a) * (70 + i * 22) - cx * .04 % 60), y = fino(44 + Math.sin(a) * 13 + i * 7), b = Math.sin(tempo * 1.3 + i) > .7 ? 1 : 0; px(ctx, x - 5, y - b, 4, 1, '#2a2434'); px(ctx, x - 1, y, 3, 2, '#2a2434'); px(ctx, x + 2, y - b, 4, 1, '#2a2434'); }
  const L = muAoLonge[mundo.tempo], camada = (im, f, y) => { const o = ((fino(cx * f) % L.w) + L.w) % L.w, a = Math.min(L.h, Math.ceil(fim - y)); if (a > 0) for (let x = -o; x < vistaL; x += L.w) { const s = Math.max(0, -x), l = Math.min(L.w - s, vistaL - x - s); ctx.drawImage(im, s, 0, l, a, x + s, y, l, a); } }; camada(L.predios, .12, fino(240 - cy * .92 - L.h)); camada(L.morro, .3, fino(248 - cy * .95 - L.h));
}
// tudo que tem lugar na calcada, na ordem de quem esta mais perto da rua
function muLista(frente) {
  const I = muInfo(mundo.tempo), l = []; for (const [tipo, u, prof, o] of muDado().pecas) if ((prof >= 0) === frente) l.push({ prof, f: 'peca', tipo, u, o, I });
  for (const q of mundo.gente) if (!q.morto && muVisivel(q) && !muControlado(q) && (q.prof >= 0) === frente) l.push({ prof: q.prof + .01, f: 'gente', q }); for (const p of mundo.pombos) if (p.voa !== 2 && (p.prof >= 0) === frente) l.push({ prof: p.prof, f: 'pombo', p }); for (const c of mundo.caidas) if (frente) l.push({ prof: c.prof, f: 'fruta', c });
  if (!muIdade() && frente === ((mundo.sentado ? mundo.sentado.prof : 0) >= 0)) l.push({ prof: mundo.sentado ? mundo.sentado.prof + .02 : .02, f: 'jogador' }); if (muIdade() && mundo.sentado && frente === (mundo.sentado.prof >= 0)) l.push({ prof: mundo.sentado.prof + .02, f: 'jogador' }); if (!frente && mundo.lm) l.push({ prof: -8.5, f: 'lm' });
  if (!muIdade() && !frente && !mundo.musica.ativo) { const c = muPessoa('chaz'); if (c && !c.emCasa) l.push({ prof: -6.5, f: 'violao' }); } return l.sort((a, b) => a.prof - b.prof);
}
function muDesenharLista(frente, cx, cy) {
  for (const o of muLista(frente)) {
    if (o.f === 'gente') { muDesenharPessoa(o.q, cx, cy); continue; } if (o.f === 'jogador') { muDesenharJogador(cx, cy); continue; } if (o.f === 'lm') { muDesenharLM(cx, cy); continue; } if (o.f === 'violao') { muViolaoEncostado(fino(MU.x0 + 777 - cx), fino(MU.chao - 6 - 15 - cy)); continue; }
    if (o.f === 'pombo') { muPombo(o.p, cx, cy); continue; } if (o.f === 'fruta') { const f = o.c, x = fino(MU.x0 + f.u - cx), y = fino(MU.chao + f.prof - f.alt - cy); px(ctx, x - 2, y - 4, 5, 5, '#1e1826'); px(ctx, x - 1, y - 3, 3, 3, f.cor); px(ctx, x - 1, y - 3, 1, 1, '#fff4dc'); continue; }
    const p = o.o || {}, x = fino(MU.x0 + o.u - cx); if (x < -160 || x > vistaL + 160) continue; const b = o.tipo === 'barricada' ? mundo.barr.find(z => z.u === o.u) : null, op = o.tipo === 'muda' ? (muIdade() ? { seca: !mundo.muda.regada } : { regada: mundo.muda.regada }) : p.y ? { l: p.l } : p, A = muPeca(o.tipo, o.I, op), y = fino((p.y || MU.chao + o.prof) - cy);
    if (b && b.caida) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); ctx.drawImage(A.cv, -A.ax, -A.ay + 6); ctx.restore(); continue; } ctx.drawImage(A.cv, x - A.ax + (b && b.treme > 0 ? (Math.floor(tempo * 30) % 2 ? 1 : -1) : 0), y - A.ay); if (o.tipo === 'mesa') muDominoNaMesa(x, y - 21); if (o.tipo === 'tambor') muFogo(x, y - 24); if (o.tipo === 'geladeira' && muIdade()) muGalinha(x + 1, y - 9, 0); if (o.tipo === 'carrinhoGalinha') { muGalinha(x - 7, y - 10, 1); muGalinha(x + 8, y - 10, 2); }
  }
}
function muDominoNaMesa(x, y) { mundo.mesa.pecas.forEach(([a, b, velha], i) => { const X = x - 15 + (i % 9) * 3 + (i > 4 ? 1 : 0), Y = y - 2 - (i % 2); px(ctx, X, Y, 3, 2, velha ? '#d8d0bc' : '#fffaf0'); px(ctx, X + 1, Y, 1, 1, '#3a3044'); }); }
function muFogo(x, y) { for (let i = 0; i < 9; i++) { const k = (tempo * 1.6 + i * .37) % 1, a = Math.round((1 - k) * 6); px(ctx, x - 6 + (i * 5) % 12 + Math.round(Math.sin(tempo * 7 + i) * 1.4), y - Math.round(k * 11), 2 + (a > 3 ? 1 : 0), 3, k < .35 ? '#fff0a8' : k < .65 ? '#ffb040' : '#e8602c'); } }
function muGalinha(x, y, i) { const im = imgs.galinha; if (!im) return; const q = Math.floor(tempo * 1.4 + i * 1.7) % 7 < 5 ? Math.floor(tempo * 2 + i) % 2 : 2 + Math.floor(tempo * 5) % 2; ctx.drawImage(im, q * 32, 0, 32, 32, Math.round(x) - 16, Math.round(y) - 29, 32, 32); }
function muPombo(p, cx, cy) { const x = fino(MU.x0 + p.u - cx), y = fino(MU.chao + p.prof - p.alt - cy), o = p.olha, r = (a, b, l, h, c) => px(ctx, o > 0 ? x + a : x - a - l, y + b, l, h, c), voa = p.voa; if (x < -20 || x > vistaL + 20) return; const bica = !voa && p.passo <= 0 && Math.floor(p.t * 4) % 3 === 0 ? 3 : 0; r(-5, -6, 9, 4, '#7c86a0'); r(-6, -5, 11, 2, '#7c86a0'); r(-8, -5, 3, 1, '#4a5068'); r(-4, -6, 5, 1, '#a4aec4'); r(3, -9 + bica, 3, 4, '#5a6a80'); r(3, -6 + bica, 3, 1, '#6aa08a'); r(6, -8 + bica, 2, 1, '#e8b060'); r(5, -8 + bica, 1, 1, '#d8402f'); if (voa) { const b = Math.floor(tempo * 16) % 2; r(-3, b ? -13 : -4, 6, b ? 8 : 4, '#939db6'); r(-3, b ? -13 : 0, 6, 1, '#4a5068'); } else { r(-1, -2, 1, 2, '#d87a6a'); r(2, -2, 1, 2, '#d87a6a'); } }
function muPapagaio(cx, cy) { const G = mundo.papagaio, x = fino(MU.x0 + G.u - cx), y = fino(G.y - cy), o = G.olha, r = (a, b, l, h, c) => px(ctx, o > 0 ? x + a : x - a - l, y + b, l, h, c), b = G.canta ? Math.floor(tempo * 5) % 2 : Math.sin(tempo * 1.3) > .85 ? 1 : 0, k = '#16301c'; r(-5, -12 - b, 9, 11 + b, k); r(-6, -4, 5, 9, k); r(-1, -18 - b, 9, 8, k); r(-4, -11 - b, 7, 9 + b, '#3c9a4a'); r(-4, -9, 3, 7, '#2c7a3c'); r(-5, -3, 3, 7, '#3a6ab0'); r(0, -17 - b, 6, 6, '#4ab45a'); r(3, -15 - b, 4, 3, '#f2d04a'); r(0, -17 - b, 4, 1, '#8ad89a'); r(6, -14 - b, 2, G.bico > 0 ? 2 : 3, '#3a3440'); if (G.bico > 0) r(6, -11 - b, 2, 1, '#3a3440'); r(3, -16 - b, 1, 1, '#16101c'); r(-1, -3, 2, 2, '#f0b060'); }
function muViolaoEncostado(x, y) { const r = (a, b, l, h, c) => px(ctx, x + a, y + b, l, h, c); for (let i = 0; i < 20; i++) r(-1 + Math.floor(i / 6), -14 - i, 3, 1, i % 4 ? '#54301e' : '#f4dca8'); r(2, -39, 5, 6, '#2a1410'); r(3, -38, 3, 4, '#54301e'); elipsePx(ctx, x, y - 6, 9, 7, '#2a1410'); elipsePx(ctx, x + 1, y - 13, 7, 5, '#2a1410'); elipsePx(ctx, x, y - 6, 8, 6, '#e0a862'); elipsePx(ctx, x + 1, y - 13, 6, 4, '#e0a862'); elipsePx(ctx, x, y - 4, 7, 4, '#c88e4c'); elipsePx(ctx, x + 1, y - 11, 2, 2, '#2a1410'); r(-3, -3, 7, 1, '#54301e'); r(0, -20, 1, 18, '#f8f0dc'); }
function muDesenharJogador(cx, cy) {
  const e = pers[atual], s = mundo.sentado, x = fino(centro(e) - cx), y = fino(e.y + e.h - cy); if (s) { const chao = fino(MU.chao + s.prof - cy), X = fino(MU.x0 + s.u - cx); if (s.nome === 'violao') muDesenharViolao({ id: e.id }, X, chao - 15); else muSentado(e.id, X, chao - s.assento, s.olha, tempo); return; }
  if (e.noChao) muSombra(x, y, 12); const p = poseInventario(e) || spritePers(e), [nome, q, dy, tipo] = p, dx = x - 26, ddy = y - 63 + dy; desenharCorpo(e, nome, q, dx, ddy, vivoPers(e, tipo), tipo); if (e.comendo) desenharInventarioNoCorpo(e, dx, ddy, false); muDesenharGesto(e, x, y);
}
function muDesenharLM(cx, cy) {
  const L = mundo.lm, d = DADOS.personagens.soEmCena.lm, x = fino(MU.x0 + L.u - cx), y = fino(160 - cy), v = L.olha < 0; if (x < -60 || x > vistaL + 60) return; if (L.estado === 'senta') { muSentado('lm', x, y, L.olha, L.tRespira); desenharArmaPeca(ctx, 'escopeta', x + L.olha * 5, y - 6, L.olha, { ang: 0 }); return; }
  const im = (v ? espelho : imgs)[d.parado]; ctx.drawImage(im, (Math.floor(L.tRespira / d.tempoQuadroParado) % d.quadrosParado) * QL, 0, QL, QA, x - 26, y - 62, QL, QA); desenharArmaPeca(ctx, 'escopeta', x + L.olha * 15, y - 22, L.olha, { ang: L.estado === 'mira' ? 14 : -8 }); if (L.estado === 'atirou' && L.t < .08) { haloV(x + L.olha * 36, y - 18, 12, '#fff0a0', 1); }
}
DEF_PERS.lm || Object.defineProperty(DEF_PERS, 'lm', { value: DADOS.personagens.soEmCena.lm, enumerable: false });   // so pra achar a folha dele; nao vira jogavel

// ---------- veiculos: a arte e a de sistemas/veiculos.js ----------
function muCarro(c, cx, cy) {
  const C = CARROS[c.modelo], A = arteCarro(c.modelo, c.cor), x = fino(MU.x0 + c.u - cx), y = fino(c.y - cy); if (x < -90 || x > vistaL + 90) return; ctx.save(); if (c.l < 0) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); } porArte(A, x, y); for (const rx of C.rodas) desenharRodaV(x + rx, y - C.r, C.r, c.u * c.l / C.r, 'carro'); ctx.restore(); if (muLampada > .3) mundo.farois.push([x + c.l * C.farol, y - 21, c.l]);
}
let muBus = null, muBusV = null;
function muArteOnibus(velho) {   // este lado do 17 e o do motorista: no lugar da porta, a lataria com janela
  if (velho ? muBusV : muBus) return velho ? muBusV : muBus; const A = arteOnibus(ONIBUS_RUA), o = ONIBUS_RUA, c = novoCanvas(A.w, A.h), g = c.getContext('2d'); g.drawImage(A.cv, 0, 0); const [pa, pb] = o.porta, l = pb - pa + 6, y0 = A.ay + o.ptTopo - 6, h = o.saia - o.ptTopo + 6; g.clearRect(A.ax + pa - 3, y0, l, h); g.drawImage(A.cv, A.ax + 102, y0, l, h, A.ax + pa - 3, y0, l, h);
  if (velho) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(96,82,66,.42)'; g.fillRect(0, 0, A.w, A.h); for (let i = 0; i < 150; i++) { g.fillStyle = ['#7a4a30', '#5c3626', '#94603c'][i % 3]; g.fillRect(A.ax - 6 + hash(i, 1, 995) * 240, A.ay - 60 + hash(i, 2, 995) * 78, 2 + hash(i, 3, 995) * 8, 1 + hash(i, 4, 995) * 3); } g.globalCompositeOperation = 'destination-out'; for (const [x, w] of o.vidros.concat([[44, 22]])) for (let i = 0; i < w - 2; i++) { const a = 2 + hash(i >> 1, x, 996) * 6, b = 2 + hash(i >> 1, x, 997) * 5; g.fillRect(A.ax + x + 1 + i, A.ay + o.jan[0] + a, 1, o.jan[1] - o.jan[0] - a - b); } g.globalCompositeOperation = 'source-over'; const P = muPincel({ g, r: (x, y, l2, a, k) => { g.fillStyle = k; g.fillRect(x + A.ax, y + A.ay, l2, a); }, p: () => {}, d: () => {}, trama: () => {} }, { idade: muIdade() || 3, coisas: {} }); P.hera(150, -66, 84, 60, 997, .9); P.hera(-4, -62, 34, 44, 998, .7); P.capim(0, -64, 210, 7, 999, .3); }
  const R = { cv: c, ax: A.ax, ay: A.ay, o }; if (velho) muBusV = R; else muBus = R; return R;
}
function muOnibus(u, y, velho, cx, cy) { const A = muArteOnibus(velho), x = fino(MU.x0 + u - cx), Y = fino(y - A.o.chao - cy); if (x < -260 || x > vistaL + 40) return; if (!velho) ctx.globalAlpha = 1 - (mundo.tapa || 0) * .55; ctx.drawImage(A.cv, x - A.ax, Y - A.ay); for (const rx of A.o.rodas) { if (velho) { px(ctx, x + rx - 10, Y + A.o.chao - 9, 20, 9, '#1c181e'); px(ctx, x + rx - 5, Y + A.o.chao - 13, 10, 9, '#4a4450'); } else desenharRodaV(x + rx, Y + A.o.chao - A.o.r, A.o.r, u / A.o.r, 'onibus'); } ctx.globalAlpha = 1; if (velho) { [4, 74, 128, 214].forEach((d, i) => { const P = muPeca('moita', muInfo(mundo.tempo), { s: i + 3 }); ctx.drawImage(P.cv, x + d - P.ax, Y + A.o.chao + 2 - P.ay); }); } else if (muLampada > .3) mundo.farois.push([x - 6, Y + 2, -1]); }
const muSucatas = {};
function muSucata([u, modelo, cor], cx, cy) { const x = fino(MU.x0 + u - cx), y = fino(303 - cy); if (x < -90 || x > vistaL + 90) return; const k = modelo + cor; if (!muSucatas[k]) { const A = arteCarro(modelo, cor), c = novoCanvas(A.w, A.h), g = c.getContext('2d'); g.drawImage(A.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(92,72,56,.4)'; g.fillRect(0, 0, A.w, A.h); for (let i = 0; i < 90; i++) { g.fillStyle = ['#8a5238', '#5c3626', '#a06a44'][i % 3]; g.fillRect(hash(i, u, 971) * A.w, hash(i, u, 972) * A.h, 2 + hash(i, u, 973) * 7, 1 + hash(i, u, 974) * 3); } g.globalCompositeOperation = 'source-over'; muSucatas[k] = { cv: c, ax: A.ax, ay: A.ay }; } const S = muSucatas[k], C = CARROS[modelo]; ctx.drawImage(S.cv, x - S.ax, y + 6 - S.ay); for (const rx of C.rodas) px(ctx, x + rx - 8, y - 2, 16, 8, '#1c181e'); [-50, 12, 50].forEach((d, i) => { const P = muPeca('moita', muInfo(mundo.tempo), { s: i }); ctx.drawImage(P.cv, x + d - P.ax, y + 9 - P.ay); }); }

// ---------- quem era vizinho e virou: a folha dele, com a pele de infectado e a mesma roupa ----------
const muVerdes = {};
function muFolhaVerde(id, vira) {
  const k = id + (vira ? '<' : ''); if (muVerdes[k]) return muVerdes[k]; const im = muFolha(id + '_d', vira, QL, QA); if (!im) return null; const c = novoCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data, pele = new Set(MQ.pelos[id]), R = [[46, 58, 42], [72, 86, 60], [96, 112, 78], [122, 140, 98], [146, 162, 116]];
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255, p = i / 4, x = p % c.width, y = Math.floor(p / c.width); if (l < .1) continue; if (pele.has(n)) { const v = R[Math.min(4, Math.floor(l * 5.4))]; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; } else for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * .72 + [30, 34, 24][j]; if (y < QA * 2 && y % QA > 36 && hash((x % QL) >> 1, (y % QA) >> 1, 977) < .05 * (y % QA < 46 ? 2 : .6)) { d[i] = 120; d[i + 1] = 18; d[i + 2] = 24; } }
  g.putImageData(D, 0, 0); return muVerdes[k] = c;
}
function desenharVizinhoVirado(z, cx, cy) {   // chamado por desenharZumbis (sistemas/zumbis.js) quando z.morador
  const v = z.olha < 0, f = muFolhaVerde(z.morador, v); if (!f) return; const treme = z.atordoado > 0 ? (Math.floor(tempo * 18) % 2 ? 1 : -1) : 0, X = fino(centro(z) - cx) - 26 + treme, Y = fino(z.y + z.h - cy) - 62, caca = z.estado !== 'vagando', p = z.rasteja ? 19 : caca ? (z.estado === 'agarrando' || z.estado === 'bote' ? 18 : 11) : z.quadro, tr = Math.round(Math.sin(tempo * 2.1 + z.fase) * 1.4), inc = (caca ? 3 : 1) * z.olha, cai = z.rasteja ? 14 : 0;
  if (cai) { ctx.save(); ctx.beginPath(); ctx.rect(X - 20, Y - 20, QL + 40, 82); ctx.clip(); } ctx.drawImage(f, z.quadro * QL, 50, QL, 14, X, Y + 50 + cai, QL, 14); ctx.drawImage(f, p * QL, 0, QL, 51, X + inc, Y + cai, QL, 51); if (!z.semCabeca) { const [dx, dy] = MQ.cabeca[z.quadro], cara = z.boca > 0 || z.bote > 0 ? CARA.susto : z.estado === 'vagando' ? CARA.neutra : CARA.fala, hx = X + inc + (dx + tr + 1) * z.olha, hy = Y + dy + 2 + cai; ctx.drawImage(f, cara * QL, QA * 2, QL, QA, hx, hy, QL, QA); const o = MQ.olhos[z.morador]; for (const [a, b] of o) { const ex = hx + (v ? QL - 1 - a : a); px(ctx, ex, hy + b, 2, 1, '#f0e8c0'); px(ctx, ex, hy + b, 1, 1, '#c8202c'); } const bo = MQ.boca[z.morador]; px(ctx, hx + (v ? QL - 1 - bo[0] : bo[0]), hy + bo[1] + 2, 1, 4, '#8a1015'); px(ctx, hx + (v ? QL + 1 - bo[0] : bo[0] - 2), hy + bo[1] + 2, 1, 2, '#a8161c'); } ctx.drawImage(f, p * QL, QA, QL, 51, X + inc, Y + cai, QL, 51); if (cai) ctx.restore();
}
function muCorpos(cx, cy) { for (const s of mundo.sangue || []) { const f = s.verde ? muFolhaVerde(s.id, s.olha < 0) : muFolha(s.id + '_d', s.olha < 0, QL, QA), x = fino(MU.x0 + s.u - cx), y = fino(MU.chao - cy); if (!f || x < -60 || x > vistaL + 60) continue; ctx.save(); ctx.translate(x, y - 8); ctx.rotate(-s.olha * Math.PI / 2); ctx.drawImage(f, 8 * QL, 0, QL, QA, -26, -36, QL, QA); if (!s.sem) ctx.drawImage(f, CARA.pisca * QL, QA * 2, QL, QA, -26, -36, QL, QA); ctx.restore(); } }

// ---------- o quadro inteiro, em duas metades: atras e na frente de quem joga (motor/desenho.js) ----------
function desenharMundoAtras(cx, cy) {
  mundo.farois = []; muDesenharCeu(cx, cy); const F = muFundos[mundo.tempo], x0 = MU.x0 - MU.sobra, sx = Math.max(0, Math.floor(cx - x0)), sy = Math.max(0, Math.floor(cy - MU.topo)), w = Math.min(F.width - sx, vistaL + 2), h = Math.min(F.height - sy, vistaA + 2); if (w > 0 && h > 0) ctx.drawImage(F, sx, sy, w, h, x0 + sx - cx, MU.topo + sy - cy, w, h); if (MU.fundo - cy < vistaA) px(ctx, 0, MU.fundo - cy, vistaL, vistaA - (MU.fundo - cy), '#575059');
  muVizinha(cx, cy); muPapagaio(cx, cy); muDesenharLista(false, cx, cy); if (muIdade()) muCorpos(cx, cy);
}
function muVizinha(cx, cy) { if (mundo.vizinha <= 0 || muIdade()) return; const m = DM.moradores.find(q => q.janela), f = muFolha(m.id, true, QL, QA), wx = DM.rua.predio[0] + DM.rua.janelas[1], x = fino(MU.x0 + wx - cx), y = fino(124 - cy), k = Math.min(1, (mundo.vizinhaDe - mundo.vizinha) * 3, mundo.vizinha * 3); px(ctx, x, y, 34, 34, '#4a3440'); ctx.save(); ctx.beginPath(); ctx.rect(x, y - 14, 34, 48); ctx.clip(); const Y = y + 34 - Math.round(38 * k), c = mundo.vizinhaRaiva > 1.6 ? CARA.brava : Math.floor(tempo * 5) % 2 && (mundo.fala ? mundo.fala.t < mundo.fala.fala : mundo.vizinha > 1.6) ? CARA.fala : CARA.neutra; ctx.drawImage(f, 8 * QL, 0, QL, 52, x - 9, Y, QL, 52); ctx.drawImage(f, c * QL, QA * 2, QL, QA, x - 9, Y, QL, QA); ctx.restore(); px(ctx, x - 4, y + 36, 42, 3, '#f2ead6'); if (mundo.vizinhaRaiva > 1.6 && k === 1) { px(ctx, x + 36, y - 8, 15, 15, '#2a2036'); px(ctx, x + 37, y - 7, 13, 13, '#fffaf0'); muIcone('raiva', x + 39, y - 5); } }
function desenharMundoFrente(cx, cy) {
  muDesenharLista(true, cx, cy); const D = muDado(); if (D.onibusParado !== undefined) muOnibus(D.onibusParado, 319, true, cx, cy); for (const s of D.sucata || []) muSucata(s, cx, cy); for (const c of mundo.carros) if (c.l < 0) muCarro(c, cx, cy); if (mundo.onibus) muOnibus(mundo.onibus.u, 300, false, cx, cy); for (const c of mundo.carros) if (c.l > 0) muCarro(c, cx, cy);
  muChuva(cx, cy, false); muLuz(cx, cy); for (const n of mundo.notas || []) { const x = fino(MU.x0 + n.u + n.x + Math.sin(n.t * 4 + n.x) * 4 - cx), y = fino(n.y - n.t * 18 - cy); ctx.globalAlpha = Math.min(1, (1.8 - n.t) * 1.4) * .9; px(ctx, x, y, 1, 6, '#fff4dc'); px(ctx, x - 2, y + 5, 3, 2, '#fff4dc'); px(ctx, x + 1, y, 2, 1, '#fff4dc'); ctx.globalAlpha = 1; }
  for (const q of mundo.gente) if (!mundo.fala || Math.abs(q.u - mundo.fala.q.u) > 95) muDesenharBalao(q, cx, cy); muDesenharFala(cx, cy); if (mundo.quieto > .02) { const a = Math.round(20 * mundo.quieto); px(ctx, 0, 0, vistaL, a, '#0a0710'); px(ctx, 0, vistaA - a, vistaL, a + 1, '#0a0710'); }
  const p = mundo.passagem; if (p) { const k = Math.min(1, p.t / (p.dura * .8)); misturarFoto(p.foto, 1 - k); }   // sistemas/cenarios.js: a foto da rua velha se desmancha em pontinhos
}
function muChuva(cx, cy) {
  const c = mundo.chuva; if (c < .03) return; const n = Math.round(vistaL * vistaA / 900 * c); ctx.fillStyle = 'rgba(206,222,244,.5)'; for (let i = 0; i < n; i++) { const v = 250 + hash(i, 1, 961) * 120, y = (hash(i, 2, 961) * (vistaA + 30) + tempo * v) % (vistaA + 30) - 15, x = ((hash(i, 3, 961) * (vistaL + 60) - y * .16 - cx * .9) % (vistaL + 40) + vistaL + 40) % (vistaL + 40) - 20; ctx.fillRect(Math.round(x), Math.round(y), 1, 7); }
  ctx.fillStyle = 'rgba(224,236,250,.55)'; for (let i = 0; i < n * .6; i++) { const f = Math.floor(tempo * 9 + i * .7), x = ((hash(i, f, 962) * 900 - cx) % (vistaL + 20) + vistaL + 20) % (vistaL + 20), y = Math.round(248 + hash(i, f, 963) * 64 - cy), u = x + cx - MU.x0; if (y < 262 - cy && muCoberto(u)) continue; ctx.fillRect(Math.round(x) - 1, y, 3, 1); ctx.fillRect(Math.round(x), y - 2, 1, 1); }
}
// LUZ: um mapa pequeno (1 px por px do mundo) comeca na cor da hora e cada lampada clareia o pedaco dela; no fim ele multiplica a tela. Assim quem
// passa na frente de uma vitrine acesa aparece iluminado, em vez de lavado de branco. So o miolo da lampada e do farol brilha por cima.
const muLuzes = {}; const muHalo = (l, a, cor, f) => muLuzes[l + '|' + a + cor + f] || (muLuzes[l + '|' + a + cor + f] = luzPx(l, a, l / 2, a / 2, l / 2, a / 2, cor, f, 6));
let muMapa = null, muMapaG = null;
function muLuz(cx, cy) {
  const k = muLampada, X = u => fino(MU.x0 + u - cx), Y = y => fino(y - cy), n = muIdade(); if (muTom === '#ffffff' && k < .06) return;
  if (!muMapa || muMapa.width !== vistaL + 1 || muMapa.height !== vistaA + 1) { muMapa = novoCanvas(vistaL + 1, vistaA + 1); muMapaG = muMapa.getContext('2d', { alpha: false }); }
  const g = muMapaG; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = muTom; g.fillRect(0, 0, vistaL + 1, vistaA + 1); g.globalCompositeOperation = 'lighter'; const brilhos = [];
  const soma = (im, x, y, a) => { x = Math.round(x); if (x > vistaL || x + im.width < 0 || a < .02) return; g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(im, x, Math.round(y)); }, caixa = (x, y, l, a, cor, f) => { x = Math.round(x); if (x > vistaL || x + l < 0 || f < .02) return; g.globalAlpha = f; g.fillStyle = cor; g.fillRect(x, Math.round(y), l, a); };
  for (const [tipo, u, cor] of muDado().luzes) {
    if (tipo === 'poste') { const p = hash(Math.floor(tempo * 9), u, 951) < .012 ? .3 : 1; soma(muHalo(210, 56, '#ffd090', .95), X(u) - 105, Y(232), k * p); soma(muCone(), X(u) - 60, Y(107), k * p); brilhos.push([muHalo(44, 44, '#ffd890', .7), X(u) - 22, Y(84), k * p]); }
    else if (tipo === 'loja' || tipo === 'portaria') { const [x, y, l, a] = u; caixa(X(x), Y(y), l, a, cor, k * .85); soma(muHalo(l + 90, 74, cor, .8), X(x) - 45, Y(222), k); }
    else if (tipo === 'fogo') { const t = .85 + Math.sin(tempo * 9) * .08 + Math.sin(tempo * 5.3) * .08; soma(muHalo(240, 170, '#ff9a48', .95), X(u) - 120, Y(140), (.15 + k * .85) * t); brilhos.push([muHalo(40, 40, '#ff9a48', .6), X(u) - 20, Y(206), (.3 + k * .5) * t]); } else if (tipo === 'lampiao') soma(muHalo(180, 130, '#ffc060', .9), X(u[0]) - 90, Y(u[1] - 40), k);
  }
  if (!n) { const casa = mundo.gente.filter(q => q.emCasa).length; let i = 0; for (const yy of [124, 60, -4]) for (const w of DM.rua.janelas) { i++; if (hash(i, 5, 952) > .22 + casa * .05) continue; caixa(X(DM.rua.predio[0] + w), Y(yy), 34, 34, i % 3 ? '#ffb860' : '#6a9ae0', k * .95); } }
  for (const [x, y, l] of mundo.farois) { soma(muHalo(190, 44, '#ffe8a8', .9), x - 95 + l * 90, y - 10, k); brilhos.push([muHalo(30, 30, '#fff0c0', .8), x - 15, y - 15, k]); }
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(muMapa, 0, 0); ctx.globalCompositeOperation = 'lighter'; for (const [im, x, y, a] of brilhos) { if (x > vistaL || x + im.width < 0) continue; ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(im, x, y); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (!n || k < .4) return;   // no escuro de verdade: os olhos deles e os vagalumes do acude
  for (const z of zumbis) if (!z.semCabeca && !z.rasteja && !z.salta) { const x = fino(centro(z) - cx), y = fino(z.y + z.h - cy); px(ctx, x + z.olha * 12, y - 37, 2, 1, '#ff8a5a'); px(ctx, x + z.olha * 2, y - 37, 2, 1, '#ff8a5a'); }
  for (let i = 0; i < 9; i++) { const a = Math.sin(tempo * (.7 + i * .13) + i * 4); if (a > .2) px(ctx, X(1880 + hash(i, 1, 953) * 150 + Math.sin(tempo * .4 + i) * 14), Y(236 + hash(i, 2, 953) * 40 + Math.cos(tempo * .6 + i) * 6), 1, 1, a > .7 ? '#e6ff9e' : '#8fae6a'); }
}
let muConeCv = null; function muCone() { if (muConeCv) return muConeCv; const c = novoCanvas(120, 150), g = c.getContext('2d'), im = g.createImageData(120, 150), v = rgbDe('#ffd890'); for (let y = 0; y < 150; y++) for (let x = 0; x < 120; x++) { const m = 5 + y * .34, d = Math.abs(x - 60) / m; if (d >= 1) continue; const s = Math.floor((1 - d * d) * (1 - y / 190) * 6 + bayer(x, y)) / 6, o = (y * 120 + x) * 4; im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 170 * s; } g.putImageData(im, 0, 0); return muConeCv = c; }
const muParados = () => { const l = mundo.parados || (mundo.parados = []); if (mundo.paradosEm === tempo) return l; mundo.paradosEm = tempo; l.length = 0; for (const q of mundo.gente) if (muVisivel(q) && !muControlado(q) && !q.vx && q.prof > MU_LINHA && q.alt < 4) l.push(MU.x0 + q.u); return l; };   // onde tem morador parado: companheiro nao para em cima
function estadoMundo() { return mundo.ativo ? { tempo: mundo.tempo, hora: +mundo.hora.toFixed(2), chuva: +mundo.chuva.toFixed(2), jogador: { quem: pers[atual].id, u: Math.round(muJogador().u), sentado: mundo.sentado ? mundo.sentado.nome : null }, gente: mundo.gente.map(q => ({ id: q.id, u: Math.round(q.u), faz: q.plano ? q.plano.nome : null, visivel: muVisivel(q), papo: !!q.papo, fora: !!q.fora, pego: !!q.pego })), destino: mundo.destino, infectados: zumbis.length } : null; }
