// A INTERFACE SE MACHUCA JUNTO (pedido do LM): cada parte do corpo manda numa parte da tela, e o tipo da ferida diz o estrago.
//   perna -> Pular e Correr | braco -> Atirar (treme, a arma cai) | ombro -> mochila e Atirar | pescoco e tronco -> cartao
//   sangrando -> a seta da direita pinga | pouca vida -> retrato triste, vidro trincado, cor sumindo | sem folego -> bafo e suor
//   curativo -> faixa por cima do estrago, que vai sumindo; sarou de vez -> a trinca vira remendo dourado e some
// A placa so e repintada quando o estado muda (chave por botao). O que se mexe e CSS (transform e opacity), em pagina/hud.css.
// Infeccao: NUNCA entra aqui. Nada na tela pode entregar o que o corpo ainda nao mostrou.

const HUD_ALVOS = {   // w e h em pixels de arte: metade do tamanho em pagina/hud.css
  setaE: { w: 41, h: 42, tema: 'ameixa', pata: [5, 6] }, setaD: { w: 41, h: 42, tema: 'ameixa', pata: [27, 6] },
  pulo: { w: 47, h: 43, tema: 'ameixa' }, correr: { w: 47, h: 31, tema: 'ameixa' }, atirar: { w: 54, h: 43, tema: 'ataque' },
  btMochila: { w: 29, h: 24, tema: 'ameixa' }, btMenu: { w: 24, h: 24, tema: 'ameixa' }, btCorpo: { w: 122, h: 38, tema: 'cartao' }
};
for (const k in HUD_ALVOS) HUD_ALVOS[k].id = k;
const PARTE_ALVOS = { perna: ['pulo', 'correr'], braco: ['atirar'], ombro: ['btMochila', 'atirar'], pescoco: ['btCorpo'], tronco: ['btCorpo'] };
const CICATRIZ_DURA = 20, FASES_CURA = 3;

// cada ferida ganha um canto e fica nele ate sarar (senao o estrago pularia de lugar)
const lugarFerida = new WeakMap(), cicatrizesHud = {};
function lugarDa(f, irmas) {
  if (!lugarFerida.has(f)) { const usados = irmas.map(g => lugarFerida.get(g)); let n = 0; while (usados.includes(n) && n < 3) n++; lugarFerida.set(f, n); }
  return lugarFerida.get(f);
}
// o que o corpo mostra agora, em degraus (so muda de vez em quando)
function sinaisHud(e) {
  const s = saude[e.id], vida = s ? s.vida : 100, fs = s ? s.feridas : [];
  const feridas = fs.map(f => ({ parte: f.parte, tipo: f.eterna ? 'machado' : f.tipo, est: sangrandoF(f) ? 'sangra' : f.curativo ? 'tratada' : 'aberta',
    fase: f.curativo ? Math.min(FASES_CURA - 1, Math.floor(FASES_CURA * (f.tCura || 0) / f.cura)) : 0, lugar: lugarDa(f, fs.filter(g => g !== f && g.parte === f.parte)) }));
  const ar = folegoDe(e) / Math.max(1, folegoMax(e));
  return { id: e.id, feridas, morto: !!(s && s.morto > 0), semBraco: !!(s && s.semBraco), nivel: s && s.morto > 0 ? 4 : vida < 20 ? 3 : vida < 40 ? 2 : vida < 70 ? 1 : 0,
    sangue: feridas.filter(f => f.est === 'sangra').length, semAr: !!e.semAr, suando: !!e.semAr || ar < 0.3,
    curando: e.curando ? { parte: e.curando.parte, passo: 1 + Math.min(2, Math.floor(3 * e.curando.t / SV.curativo.dura)) } : null,
    cicatrizes: (cicatrizesHud[e.id] || []).filter(c => c.ate > tempo).map(c => ({ parte: c.parte, lugar: c.lugar })) };
}
// o estrago de um botao. Funcao pura: os testes usam direto
function danosDe(alvo, S) {
  const daqui = l => l.filter(f => (PARTE_ALVOS[f.parte] || []).includes(alvo)), n = S.nivel, cartao = alvo === 'btCorpo';
  const D = { marcas: daqui(S.feridas).slice(0, cartao ? 3 : 4), cicatrizes: daqui(S.cicatrizes), rachas: n >= 3 ? 1 : 0, lascas: 0, palido: n >= 4 ? 3 : Math.max(0, n - 1), seta: 0, pata: false, pingos: 0, treme: false, curando: null };
  if (S.curando && (PARTE_ALVOS[S.curando.parte] || []).includes(alvo)) D.curando = S.curando;
  const perna = S.feridas.filter(f => f.parte === 'perna' && f.est !== 'tratada').length;
  if (alvo === 'setaD') { D.seta = S.sangue ? (S.sangue > 1 || n >= 2 ? 2 : 1) : 0; D.pata = !!S.sangue; D.pingos = D.seta ? D.seta + 1 : 0; if (perna) D.rachas++; }
  else if (alvo === 'setaE') { if (S.sangue > 1 || (S.sangue && n >= 3)) { D.seta = 1; D.pingos = 1; } D.pata = D.seta > 0; if (perna > 1) D.rachas++; }
  else if (cartao) { D.rachas = [0, 1, 2, 4, 4][n]; D.lascas = [0, 0, 1, 3, 3][n]; D.pingos = D.marcas.some(f => f.est === 'sangra') ? 2 : 0; }
  else {
    if (D.marcas.some(f => f.est === 'tratada' && f.fase === 0)) D.rachas++;   // acabou de enfaixar: ainda trincado em volta
    const abertas = D.marcas.filter(f => f.est !== 'tratada').length;
    if (alvo !== 'btMochila') { D.rachas += Math.min(2, abertas); D.lascas = Math.min(3, abertas + (n >= 3 ? 1 : 0)); }
    D.pingos = D.marcas.some(f => f.est === 'sangra') ? (alvo === 'btMochila' ? 1 : 2) : 0;
    D.treme = alvo === 'atirar' && (S.semBraco || S.feridas.some(f => f.parte === 'braco' && f.est !== 'tratada'));
  }
  if (S.morto) D.pingos = 0;
  D.mal = alvo === 'pulo' || alvo === 'correr' ? perna > 0 : alvo === 'atirar' ? D.treme : D.seta > 0;   // o icone tambem se machuca
  D.limpo = !(D.marcas.length || D.cicatrizes.length || D.rachas || D.lascas || D.palido || D.seta || D.curando);
  return D;
}

// ---------- na tela ----------
const hudNaTela = !!document.querySelectorAll && typeof WeakMap !== 'undefined';   // os testes usam um DOM de mentira
const pecaHud = {}, chavePeca = {};
let visualAtaque = '', antesHud = { id: '', lista: [], est: new Map() }, contaHud = 0;
function prepararHud() {
  if (!hudNaTela) return;
  prepararMoldes();
  for (const id in HUD_ALVOS) {
    const b = document.getElementById(id), d = HUD_ALVOS[id], q = s => b.querySelector(s);
    pecaHud[id] = { b, dano: q('.dano'), mal: q('.ic-mal'), pingos: q('.pingos') };
    const P = novaPlaca(d.w, d.h, d.tema, { semBrilho: !!d.pata }); if (d.pata) patinha(P, d.pata[0], d.pata[1], P.T.n);
    if (id === 'btCorpo') enfeitarCartao(P);
    pintarNoCanvas(q('.placa'), P);
    const v = q('.bafo'); if (v) pintarBafo(v, d.w, d.h, id);
  }
  pintarNoCanvas(document.querySelector('#curativo .placa'), novaPlaca(35, 31, 'cura'));
  for (const cv of document.querySelectorAll('canvas[data-hud]')) pintarIconeHud(cv, cv.dataset.hud, cv.dataset.esp === '1');
  pintarIconeHud(pecaHud.pulo.mal, 'pulo_mal'); pintarIconeHud(pecaHud.correr.mal, 'correr_mal');
  pintarIconeHud(pecaHud.setaE.mal, 'esquerda', false, { sangue: true }); pintarIconeHud(pecaHud.setaD.mal, 'esquerda', true, { sangue: true });
}
function enfeitarCartao(P) {   // estrelinhas do fundo, como na referencia
  for (const [x, y, n] of [[113, 7, 2], [101, 30, 1], [109, 28, 0], [106, 9, 0]]) for (let i = -n; i <= n; i++) { por(P, x + i, y, P.T.n); por(P, x, y + i, P.T.n); }
}
// a arma da mao no botao de ataque (chamada tambem na luta da Cena 5)
function iconeAtaque(visual) {
  if (!hudNaTela || visual === visualAtaque || !ARTE_ARMAS[visual]) return; visualAtaque = visual;
  pintarArmaHud(document.getElementById('icAtaque'), visual, false, 74, 48); pintarArmaHud(document.getElementById('icAtaqueMal'), visual, true, 74, 48);
}
function pingosHtml(id, n, fins, alt) {
  const r = sorteioFixo('pingo' + id); let h = '';
  for (let i = 0; i < n; i++) { const x = fins.length ? fins[i % fins.length] : 8 + r() * 20, dur = 1.5 + r() * 1.3; h += '<i style="left:' + (x * 2 - 4) + 'px;top:' + alt + 'px;animation-duration:' + dur.toFixed(2) + 's;animation-delay:-' + (r() * dur).toFixed(2) + 's"></i>'; }
  return h;
}
// chamada a cada passo por uiInterface: confere o estado e so mexe no que mudou
function uiHud(e) {
  if (e.id === antesHud.id && ++contaHud % 6) return;   // 10 a 20 vezes por segundo bastam
  const s = saude[e.id], fs = s ? s.feridas : [], sarou = [], mesma = antesHud.id === e.id;
  if (!s) delete cicatrizesHud[e.id];   // renasceu: tudo novo
  if (mesma) for (const f of antesHud.lista) if (s && s.morto <= 0 && f.curativo && !fs.includes(f) && f.tCura > f.cura) { (cicatrizesHud[e.id] = (cicatrizesHud[e.id] || []).filter(c => c.ate > tempo)).push({ parte: f.parte, lugar: lugarFerida.get(f) || 0, ate: tempo + CICATRIZ_DURA }); sarou.push(f.parte); }
  if (mesma) for (const f of fs) if (f.curativo && antesHud.est.get(f) === false) sarou.push(f.parte);
  antesHud = { id: e.id, lista: fs.slice(), est: new Map(fs.map(f => [f, !!f.curativo])) };
  if (!hudNaTela) return;
  const S = sinaisHud(e);
  for (const id in HUD_ALVOS) {
    const p = pecaHud[id], D = danosDe(id, S), chave = D.limpo ? 'limpo' : e.id + JSON.stringify(D);
    if (chave !== chavePeca[id]) {
      chavePeca[id] = chave;
      p.b.classList.toggle('ferido', !D.limpo); p.b.classList.toggle('mal', !!D.mal); p.b.classList.toggle('treme', D.treme);
      if (D.limpo) { if (p.pingos) p.pingos.innerHTML = ''; }
      else {
        const F = pintarEstrago(HUD_ALVOS[id], D, e.id); pintarNoCanvas(p.dano, F.P);
        if (p.pingos) p.pingos.innerHTML = pingosHtml(id, D.pingos, F.fins, HUD_ALVOS[id].h * 2 - 10);
      }
    }
    if (sarou.some(q => (PARTE_ALVOS[q] || []).includes(id))) { p.b.classList.remove('sarou'); void p.b.offsetWidth; p.b.classList.add('sarou'); }   // clarao de alivio, uma vez
  }
  const corpo = [S.semAr, S.suando, S.nivel, S.sangue > 0, RENDER === 1].join();
  if (corpo !== chavePeca.corpo) {
    chavePeca.corpo = corpo; const c = document.body.classList;
    c.toggle('hudSemAr', S.semAr && !S.morto); c.toggle('hudSuando', S.suando && !S.morto); c.toggle('hudLeve', RENDER === 1);
    for (let n = 1; n <= 4; n++) pecaHud.btCorpo.b.classList.toggle('nv' + n, S.nivel === n);
    pecaHud.btCorpo.b.classList.toggle('sangra', S.sangue > 0 && !S.morto);
  }
  pintarRosto(e, S);
}

// ---------- o retrato: a cara do proprio sprite, cada vez pior ----------
let chaveRosto = '';
function humorHud(e, S) {   // qual cara mostrar
  if (S.morto) return 'morto';
  const em = e.emocao || 'neutro', s = saude[e.id];
  if (s && s.reacaoT > 0 && em !== 'neutro') return em;   // o susto da hora passa na frente
  if (S.semAr) return 'cansado';
  if (S.nivel >= 2 || S.sangue > 1) return 'dor';
  if (S.sangue || S.nivel >= 1 || S.feridas.some(f => f.est !== 'tratada')) return 'triste';
  return em;
}
function pintarRosto(e, S) {
  const h = humorHud(e, S), pesc = S.feridas.find(f => f.parte === 'pescoco'), chave = [e.id, h, S.nivel, S.sangue > 0, pesc ? pesc.est : ''].join();
  if (chave === chaveRosto) return; chaveRosto = chave;
  retratoEm(document.getElementById('hudFace'), e, S, h);
}
function retratoEm(cv, e, S, h) {   // tambem nas plaquinhas dos companheiros (motor/hud_grupo.js)
  const pesc = S.feridas.find(f => f.parte === 'pescoco'), g = cv.getContext('2d'), L = 48, A = 40, r = sorteioFixo('vidro' + e.id);
  cv.width = L; cv.height = A; g.imageSmoothingEnabled = false;
  const pior = h === 'morto' ? 3 : S.nivel, [a, b] = [['#7f8fc4', '#a9a3d6'], ['#5f6a94', '#77749c'], ['#48465f', '#5a4a62'], ['#2b2433', '#4a2535']][Math.min(3, h === 'triste' ? Math.max(1, pior) : pior)];
  g.fillStyle = b; g.fillRect(0, 0, L, A); g.fillStyle = a; g.fillRect(0, 0, L, A * 0.55); for (let x = 0; x < L; x += 2) g.fillRect(x, Math.floor(A * 0.55), 1, 1);
  if (pior >= 1 || h === 'triste') { g.fillStyle = '#c6d4f04d'; for (let i = 0; i < 16; i++) g.fillRect(r() * L | 0, r() * A | 0, 1, 3); }   // chove no retrato de quem ta mal
  const pose = h === 'dor' || h === 'cansado' || h === 'morto', nome = pose && imgs[e.id + (h === 'cansado' ? 'Cansado' : 'Dor')], topo = Math.max(0, ((DADOS.personagens.corpo[e.id] || {}).cabeca || 36) - 38);
  if (nome) g.drawImage(nome, (h === 'morto' ? 2 : 0) * QL + (h === 'cansado' ? 4 : 3), topo + (h === 'cansado' ? 9 : 5), L, A, 0, 1, L, A);
  else {
    const img = imgs[DEF_PERS[e.id].parado], R = ROSTOS.personagens[e.id], em = pose ? 'triste' : h;
    if (img) g.drawImage(img, 2, topo, L, A, 0, 1, L, A);
    if (em !== 'neutro' && R && imgs[R.folha]) g.drawImage(imgs[R.folha], ROSTOS.emocoes.indexOf(em) * 2 * QL + 2, topo, L, A, 0, 1, L, A);
  }
  if (h === 'morto') { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, L, A); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1a0e2a66'; g.fillRect(0, 0, L, A); }
  else if (pior >= 2) { g.fillStyle = pior > 2 ? '#7c0b2033' : '#3a305033'; g.fillRect(0, 0, L, A); }
  // vidro trincado, saindo dos cantos (longe dos olhos)
  const risco = (x, y, ang, n) => { for (let i = 0; i < n; i++) { if (i % 3 === 0) ang += (r() - 0.5) * 0.9; x += Math.cos(ang); y += Math.sin(ang); g.fillStyle = '#f4f0ffcc'; g.fillRect(x | 0, y | 0, 1, 1); g.fillStyle = '#1a0e2a88'; g.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1); if (i === 5) risco(x, y, ang + 0.9, n * 0.45 | 0); } };
  if (pior >= 2) { risco(0, 2, 0.5, 15); risco(0, 2, 1.25, 12); }
  if (pior >= 3) { risco(L - 1, A - 1, -2.6, 16); risco(L - 1, A - 1, -1.9, 11); risco(L - 1, 0, 2.7, 10); }
  if (S.sangue && !S.morto) { g.fillStyle = '#b3152c'; for (const [x, y, w, t] of [[0, A - 4, 9, 4], [0, A - 7, 4, 3], [9, A - 2, 5, 2], [L - 3, 0, 3, 6], [L - 6, 0, 3, 3], [6, A - 6, 1, 1], [L - 8, 6, 1, 2]]) g.fillRect(x, y, w, t); g.fillStyle = '#ff6470'; g.fillRect(1, A - 6, 1, 2); g.fillRect(L - 2, 1, 1, 2); }
  if (pesc && pesc.est === 'tratada') { g.fillStyle = '#4a3b52'; g.fillRect(0, A - 7, L, 7); g.fillStyle = '#f2e7d8'; g.fillRect(0, A - 6, L, 6); g.fillStyle = '#dccdbf'; for (let x = 1; x < L; x += 4) g.fillRect(x, A - 4, 1, 1); g.fillRect(0, A - 1, L, 1); }   // a faixa do pescoco
}
// 'Sangrando: braço, perna, ombro' nao cabe no cartao: vira 'Sangrando: braço +2' (a lista toda ta no painel do corpo)
function fraseCurta(t) { const [a, b] = t.replace('Com curativo', 'Curativo').split(': '), l = b ? b.split(', ') : []; return b ? (l.length > 1 ? a.replace('Sangrando', 'Sangra') : a) + ': ' + l[0] + (l.length > 1 ? ' +' + (l.length - 1) : '') : a; }
function iconeEstado(C) {   // o desenho do lado da frase de como ele esta
  return C.resumo === 'Morto' ? 'caveira' : C.curando !== null && C.curando !== undefined ? 'faixa' : C.feridas.some(f => f.sangrando) ? 'gota' : C.feridas.some(f => !f.curativo) ? 'ferida'
    : C.semAr ? 'bafo' : C.feridas.length ? 'faixa' : C.resumo === 'Bem' ? 'bem' : 'fraco';
}
prepararHud();
