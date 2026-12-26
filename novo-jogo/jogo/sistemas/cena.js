// CENA: cenas com roteiro (falas e acoes em sequencia), como a abertura no elevador.
// O roteiro fica em dados/cenas.json; o desenho dos lugares fica em sistemas/cenarios.js.
// Enquanto a cena roda, a fase de teste fica parada e os controles somem.

const CENAS = DADOS.cenas || {};
const DEF_ATOR = Object.assign({}, DADOS.personagens.soEmCena || {}, DEF_PERS);   // quem tem sprite nas cenas
const cenasVistas = {};   // id -> { vezes, terminou, pulou, falasVistas: [...] }  (fica depois que a cena acaba)
let cena = { ativa: false };
let sequencia = [];       // partes vistas desde que a cena comecou (elevador -> onibus -> ...)

function cenaAtiva() { return !!cena.ativa; }

// "texto *rubrica* texto" -> { falado, rubricas: [{pos, texto}] }  (pos = em que letra do falado a rubrica aparece)
function separarRubricas(texto) {
  const partes = String(texto).split(/\*([^*]+)\*/);
  let falado = ''; const rubricas = [];
  partes.forEach((p, i) => {
    if (i % 2) { rubricas.push({ pos: falado.length, texto: p.trim() }); return; }
    let s = p;
    if (!falado || /\s$/.test(falado)) s = s.replace(/^\s+/, '');
    falado += s;
  });
  falado = falado.replace(/\s+$/, '');
  for (const r of rubricas) r.pos = Math.min(r.pos, falado.length);   // rubrica no fim da fala ("... *dando risada*"): sem isso ela ficava 1 letra alem do fim e nunca aparecia
  return { falado, rubricas };
}

function novoAtor(id, def) {
  return { id, x: def.x, olha: def.olha || 1, alvoX: null, anim: 'parado', quadro: 0, dist: 0, tParado: 0,
    mochila: !!def.mochila, pulo: 0, dy: def.dy || 0, dyAlvo: null, x0: def.x, dy0: def.dy || 0,
    oculto: !!def.oculto, sentado: !!def.sentado, silhueta: !!def.silhueta, cor: def.cor || '#3c3a36', aoChegar: null,
    sprite: def.sprite || id,   // sprite: de quem e o desenho (a fila do onibus usa os NPCs urso, onca e panda)
    // Cena 2 (sistemas/cena2.js): carrinho de compras, vai-e-vem sozinho, lata de refri na mao, escopeta na mao
    carrinho: !!def.carrinho, patrulha: def.patrulha ? Object.assign({}, def.patrulha) : null, lata: !!def.lata, arma: !!def.arma,
    controlado: false, vel: 0 };
}

// comeca uma cena. continuar = true quando veio de um corte (a sequencia segue)
function comecarCena(id, continuar, modo) {   // modo: 'emenda' (mesmo lugar, sem corte), 'funde' (fusao) ou nada (sai do preto); 'seco' (corta em cima do gesto, sem preto)
  const emenda = modo === 'emenda', funde = modo === 'funde' ? guardarFusao(0.9) : null;
  const def = CENAS[id]; if (!def || !def.passos) return false;
  prepararCelular(def);   // sistemas/celular.js
  prepararOnibus(def);   // sistemas/cenarios.js
  placa3d();   // os programas da placa de video compilam sozinhos desde a primeira cena: quando a 8B chegar, ja estao prontos (motor/placa3d.js)
  const deixada = continuar && cena.ativa ? cena : null;   // a cena de onde veio o corte
  if (dialogo.ativo && !dialogo.cena) fecharConversa();
  if (dialogo.ativo && dialogo.cena) { dialogo = { ativo: false }; uiFala(false); }
  const atores = {};
  for (const k in def.atores || {}) atores[k] = novoAtor(k, def.atores[k]);
  if (def.mortosSomem) for (const k of historia.mortos) if (atores[k]) atores[k].oculto = true;
  const portaIni = def.portaInicial !== undefined ? def.portaInicial : 0;
  // portas: "principal" (a do elevador ou do apartamento) e outras com nome (ex.: rua), 1 fechada, 0 aberta
  const portas = { principal: { v: portaIni, alvo: portaIni, vel: 1 } };
  for (const k in def.portas || {}) portas[k] = { v: def.portas[k], alvo: def.portas[k], vel: 1 };
  // luzes que acendem no roteiro (corredor por sensor, luz do teto): v vai de 0 (apagada) a 1 (acesa)
  const luzes = {};
  for (const k in def.luzes || {}) { const l = def.luzes[k]; luzes[k] = { tipo: l.tipo || 'lampada', acesa: !!l.acesa, v: l.acesa ? 1 : 0, t: 9 }; }
  cena = {
    ativa: true, id, def, i: -1, tPasso: 0, t: 0, esperando: null, fim: false, fimTexto: '',
    atores,
    elev: { y: 0, vel: 0, subindo: false, parando: false, alvoY: 0, andar: 0, tremX: 0, tremY: 0, tTrem: 0, luz: 1, tLuz: 0, solavanco: 0 },
    porta: portas.principal, portas, luzes,
    botao: { aceso: false, t: 0 },
    // onibus: off = quanto falta pra parar no ponto (px), vel = velocidade (px/s), desl = quanto ja andou
    bus: { estado: 'parado', off: 0, vel: 0, velAlvo: 0, desl: 0, acel: 0, alca: 0, alcaV: 0, tFreio: 0 },
    objetos: {}, efeitos: [],
    cel: { quem: null, estado: 'guardado', t: 0, quemLiga: '' },
    catraca: 0, vista: def.vistaInicial || 'dentro', vistaAntes: def.vistaInicial || 'dentro', tVista: 0, misturaVista: 1,
    fade: continuar && !emenda && !funde && modo !== 'seco' ? 1 : 0, fadeAlvo: 0, cortePara: null, funde,
    camX: emenda && deixada ? deixada.camX : null, reserva: emenda && deixada ? deixada.reserva : 0,
    falasVistas: [], rubricasVistas: [],
    falando: null
  };
  if (emenda && deixada) emendar(deixada);
  if (def.mochilaInicial) cena.objetos.mochila = Object.assign({ de: 'lm', onde: 'chao', x: 0, cai: 0 }, def.mochilaInicial);   // a mochila ja esta no lugar (passou um tempo entre as cenas)
  if (typeof limparCena5 === 'function') limparCena5();
  if (typeof relacoesAoComecar === 'function') relacoesAoComecar(id, continuar);   // rever uma cena nao soma ponto de amizade de novo
  if (!continuar) sequencia = [];
  sequencia.push(id);
  marcarCapitulo(id);   // grava o capitulo (motor/salvar.js)
  const reg = cenasVistas[id] || (cenasVistas[id] = { vezes: 0, terminou: false, pulou: false, falasVistas: [] });
  reg.vezes++; reg.falasVistas = cena.falasVistas;
  document.body.classList.add('emCena'); document.body.classList.toggle('naHistoria', naHistoria);
  redimensionar();   // cada lugar tem a sua distancia de camera
  document.getElementById('fimCena').classList.remove('on');
  ent.pedido = false; soltarTudo();
  evento('cena_inicio', { cena: id });
  somAmbiente(def.somAmbiente || []);   // o que toca de fundo nessa cena (loops com fade)
  proximoPasso();
  return true;
}

// emenda: a cena nova e o mesmo lugar no mesmo instante. Cada um fica onde estava e anda ate a marca dele
function emendar(antes) {
  for (const k in cena.atores) {
    const a = cena.atores[k], v = antes.atores[k]; if (!v || v.oculto || a.oculto) continue;
    const marca = a.x, olha = a.olha;
    Object.assign(a, { x: v.x, x0: v.x, olha: v.olha, dy: v.dy, dy0: v.dy, sentado: v.sentado && a.sentado, emocao: v.emocao });
    if (Math.abs(marca - a.x) > 3) { a.alvoX = marca; a.aoChegar = [{ acao: 'olhar', quem: k, para: olha }]; }
  }
  if (antes.luta && antes.luta.corpos && antes.luta.corpos.length) cena.lutaAntes = antes.luta;   // os corpos ficam onde cairam
}

function fecharCaixaCena() {
  if (dialogo.ativo && dialogo.cena) { dialogo = { ativo: false }; uiFala(false); som('fala_fecha'); }
}

function proximoPasso() {
  const passos = cena.def.passos;
  cena.i++; cena.tPasso = 0; cena.esperando = null;
  const p = passos[cena.i] && passoDoCaminho(passos[cena.i]);   // o que muda conforme a escolha da escada (sistemas/escada_decisao.js)
  if (!passos[cena.i]) { mostrarFim(''); return; }
  if (!p) { proximoPasso(); return; }
  if (p.se_vivo && historia.mortos.indexOf(p.se_vivo) >= 0) { proximoPasso(); return; }   // quem morreu nao fala, e ninguem responde a ele
  if (p.fala) { abrirFalaCena(p); return; }
  // passo de acao: fecha a caixa se estava aberta
  fecharCaixaCena();
  cena.falando = null;
  if (p.rubrica) { cena.rubricasVistas.push({ passo: cena.i + 1, t: +tempo.toFixed(2), texto: p.rubrica }); evento('cena_rubrica', { cena: cena.id, texto: p.rubrica }); }
  const a = p.acao, at = p.quem && cena.atores[p.quem];
  const E = cena.elev, cfg = cena.def.elevador || {};
  if (a === 'esperar') { cena.esperando = { tipo: 'tempo', seg: p.seg || 0 }; return; }
  if (a === 'andar' && at) {
    at.alvoX = p.ate; at.olha = p.ate < at.x ? -1 : 1; at.x0 = at.x; at.dy0 = at.dy;
    at.dyAlvo = p.dy !== undefined ? p.dy : null;
    at.aoChegar = p.aoChegar ? [].concat(p.aoChegar) : null;
    if (p.esperar === false) { proximoPasso(); return; }
    cena.esperando = { tipo: 'andar', quem: p.quem }; return;
  }
  if (acaoRapida(p)) { proximoPasso(); return; }
  if (a === 'porta') {
    const qual = p.qual || 'principal', P = cena.portas[qual]; if (!P) { proximoPasso(); return; }
    P.alvo = p.estado === 'abrir' ? 0 : 1; P.vel = 1 / Math.max(0.05, p.seg || 0.8);
    som(p.estado === 'abrir' ? 'porta_abre' : 'porta_fecha', { cenario: cena.def.cenario, porta: qual });
    if (qual === 'principal' && p.estado === 'abrir') cena.botao.aceso = false;
    if (p.esperar === false) { proximoPasso(); return; }
    cena.esperando = { tipo: 'porta', qual }; return;
  }
  if (a === 'botao') { cena.botao.aceso = true; cena.botao.t = 0; som('botao', { quem: p.quem }); evento('cena_botao', { quem: p.quem }); if (at) at.pulo = 0.12; cena.esperando = { tipo: 'tempo', seg: p.seg || 0.3 }; return; }
  if (a === 'luz') {
    const L = cena.luzes[p.qual] || (cena.luzes[p.qual] = { tipo: 'lampada', acesa: false, v: 0, t: 9 });
    L.acesa = p.estado !== 'apagar'; L.t = 0;
    if (p.som) som(p.som, { qual: p.qual });
    evento('cena_luz', { qual: p.qual, acesa: L.acesa });
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return; }
    proximoPasso(); return;
  }
  if (a === 'onibus') {
    const B = cena.bus;
    if (p.estado === 'chegar') {
      // chega de longe freando e para certinho no ponto em seg segundos
      const dist = p.distancia || 360, seg = Math.max(0.5, p.seg || 3);
      B.acel = 2 * dist / (seg * seg); B.off = dist; B.vel = B.acel * seg; B.estado = 'chegando'; B.tFreio = 0;
      som('onibus_chega'); evento('onibus', { estado: 'chegando' });
      cena.esperando = { tipo: 'onibus' }; return;
    }
    if (p.estado === 'partir') {
      B.estado = 'partindo'; B.velAlvo = p.velocidade || 40; B.acel = B.velAlvo / Math.max(0.5, p.seg || 2.5); B.alcaV += 1.2;
      som('onibus_parte'); evento('onibus', { estado: 'partindo' });
      proximoPasso(); return;
    }
    proximoPasso(); return;
  }
  if (a === 'suspirar' && at) {
    cena.efeitos.push({ tipo: 'suspiro', quem: p.quem, t: 0 });
    som('suspiro', { quem: p.quem }); evento('cena_suspiro', { quem: p.quem });
    cena.esperando = { tipo: 'tempo', seg: p.seg || 1 }; return;
  }
  if (a === 'subir') { E.subindo = true; E.parando = false; E.solavanco = 0.25; som('elevador_parte'); proximoPasso(); return; }
  if (a === 'parar') {
    const A = cfg.andarAltura || 150, ac = cfg.aceleracao || 20;
    const freio = E.vel * E.vel / (2 * ac);
    E.alvoY = Math.ceil((E.y + freio + 2) / A) * A;
    E.parando = true;
    if (!E.subindo) { E.y = E.alvoY; }
    cena.esperando = { tipo: 'elevador' }; return;
  }
  if (a === 'celular') {
    const antes = cena.cel.estado;
    cena.cel.quem = p.quem || cena.cel.quem; cena.cel.estado = p.estado; cena.cel.t = 0; cena.cel.olhou = antes === 'olhando'; cena.cel.hora = p.hora || null; cena.cel.tela = p.tela || null; if (p.tela && antes === 'olhando') cena.cel.t = 1; if (p.estado === 'olhando') som('mochila'); cena.cel.quemLiga = p.quemLiga || cena.cel.quemLiga;
    if (p.estado === 'tocando') { som('celular_toque'); cena.cel.proxToque = 1.5; evento('celular_tocou', { de: cena.cel.quemLiga, quem: p.quem }); }
    if (p.estado === 'atendido') { som('celular_atende'); evento('celular_atendido', { quem: p.quem }); }
    if (p.estado === 'guardado' && antes === 'atendido') { som('celular_desliga'); evento('celular_desligou', { quem: cena.cel.quem }); }
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return; }
    proximoPasso(); return;
  }
  if (a === 'catraca') { cena.catraca = 1; som('catraca'); cena.esperando = { tipo: 'tempo', seg: 0.45 }; return; }
  if (a === 'vista') {
    cena.vistaAntes = cena.vista; cena.vista = p.modo || 'dentro'; cena.tVista = 0; cena.misturaVista = 0;
    evento('cena_vista', { cena: cena.id, modo: cena.vista });
    cena.esperando = { tipo: 'tempo', seg: p.seg || 0 }; return;
  }
  if (a === 'som') { som(p.evento); proximoPasso(); return; }
  if (a === 'corte') {
    const para = seguirHistoria(cena.id, p.para);   // na historia quem manda e a arvore (sistemas/capitulo.js)
    if (!CENAS[para]) { mostrarFim(''); return; }
    const reg = cenasVistas[cena.id]; if (reg) reg.terminou = true;
    evento('cena_corte', { de: cena.id, para });
    if (p.modo === 'emenda') { comecarCena(para, true, 'emenda'); return; }   // mesmo lugar, mesma hora: segue sem escurecer
    if (p.modo === 'seco') { comecarCena(para, true, 'seco'); return; }   // corte de cinema: um gesto daqui emenda num gesto de la
    if (p.modo !== 'preto' && direcaoLigada && !cortaNoPreto(cena.id, para)) { comecarCena(para, true, 'funde'); return; }
    cena.cortePara = para; cena.fadeAlvo = 1;
    cena.esperando = { tipo: 'corte' }; return;
  }
  if (a === 'fim') { mostrarFim(p.texto || ''); return; }
  if (acaoOrigem(p)) return;   // sistemas/origem.js
  if (typeof acaoExtra === 'function' && acaoExtra(p)) return;   // acoes da Cena 2 (sistemas/cena2.js)
  proximoPasso();   // acao desconhecida: pula
}

// acoes que acontecem na hora (tambem usadas no aoChegar de quem anda)
function acaoRapida(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem];
  if (a === 'emocao' && at) { mudarEmocao(p.quem, p.emocao || 'neutro', 'cena'); return true; }
  if (a === 'olhar' && at) { at.olha = p.para < 0 ? -1 : 1; return true; }
  if (a === 'mostrar' && at) { at.oculto = false; return true; }
  if (a === 'ocultar' && at) { at.oculto = true; return true; }
  if (a === 'sentar' && at) { at.sentado = true; at.tParado = 0; if (!at.silhueta) som('sentar', { quem: p.quem }); return true; }
  if (a === 'pular' && at) {
    // pulo de brincadeira no lugar (ex.: LM pulando no sofa). altura em px, seg de duracao; sentar: true termina sentado
    at.pulo = p.seg || 0.5; at.puloSeg = at.pulo; at.puloAlt = p.altura || 8; at.puloSentar = !!p.sentar;
    return true;   // o som e o do 'sentar' quando ele cai no sofa
  }
  if (a === 'mochila' && at) {
    // larga a mochila num lugar do cenario (onde: nome do lugar; x: onde fica)
    at.mochila = false;
    cena.objetos.mochila = { de: p.quem, onde: p.onde || 'chao', x: p.x !== undefined ? p.x : at.x, cai: 1 };
    som('mochila', { quem: p.quem }); evento('cena_mochila', { quem: p.quem, onde: p.onde || 'chao' });
    return true;
  }
  return false;
}

// Quem fala olha pra quem ouve, e quem ouve olha pra quem fala. So nas cenas com "conversaAoFalar": true
// (gente parada conversando: elevador, apartamento, bloco). Antes cada ator ficava virado pro lado que o roteiro
// mandou por ultimo e a fala saia pra costas do outro. Regras:
//  - so mexe em quem esta de pe e parado (quem anda olha pra onde anda; quem esta sentado fica como esta; quem o jogador controla nao);
//  - fala no telefone nao conta (olha pra onde o roteiro mandou);
//  - com quem se fala: a fala pode dizer "para": "id" (ou "para": false pra nao mexer em ninguem); sem isso e quem falou antes
//    na cena, e na primeira fala quem esta mais perto (ate 220 px);
//  - quem fala so vira se ainda nao estiver de frente pra alguem da conversa (nao desfaz uma direcao que ja esta certa);
//  - quem esta sendo ouvido e esta de costas pra quem fala vira pra ele (na fala em dupla, basta estar de frente pra um dos dois).
const ALCANCE_CONVERSA = 220;
function orientarConversa(p) {
  if (!cena.def.conversaAoFalar || p.via === 'telefone' || p.para === false) return;
  const A = cena.atores, duo = ((FALANTES[p.fala] || {}).retrato || {}).duo;
  const falantes = (duo ? duo.map(m => m.id) : [p.fala]).filter(id => A[id]);
  const presente = a => !!a && !a.oculto && !a.silhueta;
  const livre = a => presente(a) && !a.sentado && !a.controlado && !a.patrulha && a.alvoX === null && a.anim !== 'andar' && a.anim !== 'correr' && a.anim !== 'pegando';
  const outros = Object.keys(A).filter(id => !falantes.includes(id) && presente(A[id]));
  let cand = p.para ? outros.filter(id => id === p.para) : (cena.ultimosFalantes || []).filter(id => outros.includes(id));
  if (!cand.length && !p.para) cand = outros;   // primeira fala (ou o outro nao esta em cena): quem esta mais perto
  const ouvidos = {};   // quem ouve -> o falante mais perto
  for (const id of falantes) {
    const a = A[id];
    const perto = cand.filter(o => Math.abs(A[o].x - a.x) > 6 && Math.abs(A[o].x - a.x) <= ALCANCE_CONVERSA).sort((m, n) => Math.abs(A[m].x - a.x) - Math.abs(A[n].x - a.x));
    if (!perto.length) continue;
    let alvo = perto.find(o => Math.sign(A[o].x - a.x) === a.olha);   // ja tem alguem da conversa na frente
    if (!alvo) { alvo = perto[0]; if (livre(a)) a.olha = Math.sign(A[alvo].x - a.x); }
    if (Math.sign(A[alvo].x - a.x) !== a.olha) continue;   // nao deu pra virar (esta andando, sentado...): ninguem na frente
    (ouvidos[alvo] = ouvidos[alvo] || []).push(a);
  }
  for (const id in ouvidos) {   // quem ouve vira pro falante mais perto, se ainda nao esta de frente pra algum deles
    const o = A[id], fs = ouvidos[id].sort((m, n) => Math.abs(m.x - o.x) - Math.abs(n.x - o.x));
    if (livre(o) && !fs.some(f => Math.sign(f.x - o.x) === o.olha)) o.olha = Math.sign(fs[0].x - o.x);
  }
  if (falantes.length) cena.ultimosFalantes = falantes;
}
function abrirFalaCena(p) {
  const { falado, rubricas } = separarRubricas(typeof textoDaHistoria === 'function' ? textoDaHistoria(p.texto) : p.texto);
  const abrindo = !dialogo.ativo;
  dialogo = { ativo: true, cena: true, conversa: 'cena:' + cena.id, com: null, no: 'passo' + (cena.i + 1),
    falante: p.fala, texto: falado, rubricas, efeito: p.efeito || null, via: p.via || null,
    mostrado: 0, acum: 0, opcoes: [], sel: 0, historico: [], rubricasVistas: 0 };
  cena.falando = { quem: p.fala, efeito: p.efeito || null, via: p.via || null };
  orientarConversa(p);   // quem fala olha pra quem ouve (cenas com conversaAoFalar)
  if (p.cortada) { cena.falando.cortada = true; cena.cortadaT = 0; }   // avanca sozinha logo depois do texto (o "e-" cortado)
  for (const id of p.pulam || []) if (cena.atores[id]) cena.atores[id].pulo = 0.22;   // varios atores dao o pulinho do grito
  // emocao: a de quem fala (fica ate outra fala ou acao mudar); emocoes: {id: emocao} de outros atores
  if (p.emocao) mudarEmocao(p.fala, p.emocao, 'cena');
  for (const k in p.emocoes || {}) mudarEmocao(k, p.emocoes[k], 'cena');
  posesDaFala(p);   // o corpo de quem fala e de quem ouve (sistemas/atuacao.js)
  const reg = { n: cena.falasVistas.length + 1, t: +tempo.toFixed(2), falante: (FALANTES[p.fala] || {}).nome || p.fala, falanteId: p.fala,
    texto: p.texto, falado, rubricas: rubricas.map(r => r.texto) };
  if (p.via) reg.via = p.via;
  if (p.efeito) reg.efeito = p.efeito;
  cena.falasVistas.push(reg);
  evento('cena_fala', { cena: cena.id, falante: p.fala, texto: p.texto });
  if (abrindo) { uiFala(true); som('fala_abre', { cena: cena.id }); }
  uiFalaNo();
  som('fala_nova', { falante: p.fala, efeito: p.efeito || null });   // latido do Chaz/LM, miado da Rilley
  if (p.efeito === 'grito') { som('grito', { falante: p.fala }); falaEl.classList.remove('treme'); void falaEl.offsetWidth; falaEl.classList.add('treme'); }
  const at = cena.atores[p.fala];
  if (at && p.efeito === 'grito') at.pulo = 0.22;
}

// chamado por avancarFala quando a fala da cena ja terminou de aparecer
function cenaAvancouFala() {
  if (!cena.ativa || cena.fim) return;
  proximoPasso();
}

// tela preta: a proxima cena. Acabou o capitulo: antes, a arvore dele (motor/arvore.js)
function cortarPara(para) {
  if (!viraCapitulo(cena.id, para)) { comecarCena(para, true); return; }
  cena.esperando = { tipo: 'arvore' }; const c = capDaCena(cena.id); abrirArvore({ cap: c, fim: true, aoFechar: () => { if (cena.ativa) comecarCena(para, true); } });
}

function mostrarFim(texto) {
  if (dialogo.ativo && dialogo.cena) { dialogo = { ativo: false }; uiFala(false); }
  cena.fim = true; cena.fimTexto = texto; cena.falando = null;
  const reg = cenasVistas[cena.id]; if (reg) reg.terminou = true;
  document.getElementById('fimTexto').textContent = texto;
  document.getElementById('fimCena').classList.add('on');
  document.getElementById('btIrFase').textContent = naHistoria ? 'Menu principal' : 'Jogar a fase de teste';
  document.getElementById('btRever').textContent = naHistoria ? 'Voltar ao começo do capítulo' : 'Ver a cena de novo';
  evento('cena_fim', { cena: cena.id, pulou: false }); arvoreNoFim();
}

// sai da cena e volta pra fase de teste (pulando ou depois do fim)
function sairDaCena(pulou) {
  if (!cena.ativa) return;
  if (pulou && !cena.fim) {
    const reg = cenasVistas[cena.id]; if (reg) reg.pulou = true;
    evento('cena_fim', { cena: cena.id, pulou: true, noPasso: cena.i + 1 });
  }
  if (dialogo.ativo && dialogo.cena) { dialogo = { ativo: false }; uiFala(false); }
  orCalar();   // sistemas/origem.js
  if (typeof aoSairDaCena === 'function') aoSairDaCena();   // desliga sirene e modo jogavel (sistemas/cena2.js)
  somAmbiente(null);                                        // volta o som de fundo da fase de teste
  cena = { ativa: false, ultima: cena.id };
  document.body.classList.remove('emCena');
  redimensionar();
  document.getElementById('fimCena').classList.remove('on');
  soltarTudo();
  if (pronto) { alvoCamera(pers[atual], 0, true); atualizarHud(); }
}

function moverAtor(at, dt) {
  const vel = 58;
  if (at.alvoX !== null) {
    const d = at.alvoX - at.x;
    if (Math.abs(d) <= vel * dt) {
      at.x = at.alvoX; at.alvoX = null;
      if (at.aoChegar) { const lista = at.aoChegar; at.aoChegar = null; if (at.dyAlvo !== null) { at.dy = at.dyAlvo; at.dyAlvo = null; } lista.forEach(acaoRapida); }
    }
    else { at.x += Math.sign(d) * vel * dt; at.olha = Math.sign(d); }
    if (at.dyAlvo !== null) {   // subindo/descendo degrau junto com o passo
      if (at.alvoX === null) { at.dy = at.dyAlvo; at.dyAlvo = null; }
      else {
        const tot = Math.abs(at.alvoX - at.x0) || 1;
        at.dy = at.dy0 + (at.dyAlvo - at.dy0) * Math.min(1, Math.abs(at.x - at.x0) / tot);
      }
    }
  }
  const antes = at.anim;
  at.anim = at.alvoX !== null ? 'andar' : 'parado';
  if (at.anim === 'andar') {
    at.sentado = false;
    if (antes !== 'andar') { at.quadro = 1; at.dist = FIS.pxPorQuadro * 0.5; }
    at.dist += vel * dt;
    while (at.dist >= FIS.pxPorQuadro) {
      at.dist -= FIS.pxPorQuadro; at.quadro = (at.quadro + 1) % ((DEF_ATOR[at.sprite] || {}).quadrosAndar || 8);
      if (!at.silhueta && !(DEF_ATOR[at.sprite] || {}).desliza && (at.quadro === 1 || at.quadro === 5)) som('passo', { personagem: at.id });
    }
  } else { if (antes !== 'parado') at.tParado = 0; at.tParado += dt; }
  if (at.pulo > 0) {
    at.pulo = Math.max(0, at.pulo - dt);
    if (!at.pulo) { at.puloSeg = 0; at.puloAlt = 0; if (at.puloSentar) { at.puloSentar = false; at.sentado = true; at.tParado = 0; if (!at.silhueta) som('sentar', { quem: at.id }); } }
  }
}

function passoElevador(dt) {
  const E = cena.elev, cfg = cena.def.elevador || {};
  const vmax = cfg.velocidade || 24, ac = cfg.aceleracao || 20, A = cfg.andarAltura || 150;
  if (E.subindo) {
    if (E.parando) {
      const falta = E.alvoY - E.y;
      E.vel = Math.min(E.vel, Math.sqrt(Math.max(0, 2 * ac * falta)) + 1.5);
      if (falta <= E.vel * dt || falta <= 0.05) {
        E.y = E.alvoY; E.vel = 0; E.subindo = false; E.parando = false; E.tremX = 0; E.tremY = 0; E.solavanco = 0.18;
        som('elevador_chega'); evento('elevador_parou', { andar: Math.round(E.y / A) });
      }
    } else E.vel = Math.min(vmax, E.vel + ac * dt);
    if (E.subindo) E.y += E.vel * dt;
    // tremidinha: muda de vez em quando, 1 px
    E.tTrem -= dt;
    if (E.subindo && E.tTrem <= 0) {
      E.tTrem = 0.06 + Math.random() * 0.12;
      const forte = E.vel < vmax * 0.95;
      E.tremX = Math.random() < (forte ? 0.5 : 0.18) ? (Math.random() < 0.5 ? -1 : 1) : 0;
      E.tremY = Math.random() < (forte ? 0.4 : 0.12) ? (Math.random() < 0.5 ? -1 : 1) : 0;
    }
  }
  const n = Math.floor(E.y / A + 0.3);
  if (n !== E.andar) { E.andar = n; evento('elevador_andar', { andar: n }); }
  E.solavanco = Math.max(0, E.solavanco - dt);
  // luz do teto: pisca de vez em quando
  E.tLuz -= dt;
  if (E.tLuz <= 0) { E.luz = E.luz < 1 ? 1 : (Math.random() < 0.08 ? 0.55 : 1); E.tLuz = E.luz < 1 ? 0.05 + Math.random() * 0.07 : 0.4 + Math.random() * 1.6; }
}

// luz acendendo: lampada acende de uma vez; tubo (fluorescente) pisca antes de firmar
const PISCA_TUBO = [[0.06, 1], [0.13, 0], [0.22, 0.7], [0.27, 0], [0.42, 1]];
function passoLuzes(dt) {
  for (const k in cena.luzes) {
    const L = cena.luzes[k]; L.t += dt;
    if (!L.acesa) { L.v = Math.max(0, L.v - dt / 0.15); continue; }
    if (L.tipo === 'tubo') { let v = 0; for (const [tt, vv] of PISCA_TUBO) if (L.t >= tt) v = vv; L.v = v; }
    else L.v = Math.min(1, L.v + dt / 0.08);
  }
}
function passoOnibus(dt) {
  const B = cena.bus, antes = B.vel;
  if (B.estado === 'chegando') {
    B.vel = Math.max(0, B.vel - B.acel * dt); B.off = Math.max(0, B.off - (B.vel + antes) / 2 * dt);
    B.tFreio += dt;
    if (B.vel <= 0.01 || B.off <= 0.05) { B.vel = 0; B.off = 0; B.estado = 'parado'; B.alcaV -= 1.6; som('onibus_freio'); evento('onibus', { estado: 'parou no ponto' }); }
  } else if (B.estado === 'partindo' || B.estado === 'andando') {
    B.vel = Math.min(B.velAlvo, B.vel + B.acel * dt); B.desl += B.vel * dt;
    if (B.vel >= B.velAlvo) B.estado = 'andando';
  }
  // alcas balancam: mola que puxa de volta pro meio; aceleracao do onibus empurra
  const ac = (B.vel - antes) / Math.max(dt, 1e-4);
  const sacode = B.estado === 'andando' ? Math.sin(cena.t * 7.3) * 0.25 + Math.sin(cena.t * 2.1) * 0.35 : 0;
  B.alcaV += (-B.alca * 26 - B.alcaV * 2.2 + (B.estado === 'chegando' ? -ac : ac) * 0.012 + sacode) * dt;
  B.alca += B.alcaV * dt;
  B.alca = Math.max(-1.2, Math.min(1.2, B.alca));
}

function passoCena(dt) {
  if (!cena.ativa) return;
  cena.t += dt; cena.tPasso += dt; cena.tVista += dt;
  cena.misturaVista = Math.min(1, cena.misturaVista + dt / 0.6);
  for (const k in cena.atores) if (!cena.atores[k].controlado && !cena.atores[k].patrulha) moverAtor(cena.atores[k], dt);   // quem o jogador controla ou patrulha anda no cena2.js
  if (cena.or) { passoOrigem(dt); if (!cena.ativa) return; }
  if (typeof passoExtra === 'function') passoExtra(dt);
  if (typeof passoVida === 'function') passoVida(dt);
  if (cena.def.cenario === 'elevador') passoElevador(dt);
  // portas (do elevador, do apartamento, da rua): 1 fechada, 0 aberta
  for (const k in cena.portas) {
    const P = cena.portas[k];
    if (P.v !== P.alvo) { const d = P.alvo - P.v, s = P.vel * dt; P.v = Math.abs(d) <= s ? P.alvo : P.v + Math.sign(d) * s; }
  }
  passoLuzes(dt);
  if (cena.def.cenario === 'onibus') passoOnibus(dt);
  cena.botao.t += dt;
  for (const e of cena.efeitos) e.t += dt;
  cena.efeitos = cena.efeitos.filter(e => e.t < 3);
  const mo = cena.objetos.mochila; if (mo && mo.cai > 0) mo.cai = Math.max(0, mo.cai - dt / 0.28);
  cena.catraca = Math.max(0, cena.catraca - dt / 0.4);
  // celular tocando: toca de novo a cada 1,5 s
  cena.cel.t += dt;
  if (cena.cel.estado === 'tocando') {
    cena.cel.proxToque -= dt;
    if (cena.cel.proxToque <= 0) { cena.cel.proxToque = 1.5; som('celular_toque'); }
  }
  // escurecer pro corte
  if (cena.fade !== cena.fadeAlvo) {
    const d = cena.fadeAlvo - cena.fade, s = dt / 0.55;
    cena.fade = Math.abs(d) <= s ? cena.fadeAlvo : cena.fade + Math.sign(d) * s;
  }
  // espera do passo atual
  const w = cena.esperando;
  if (w && !cena.fim) {
    if (w.tipo === 'tempo' && cena.tPasso >= w.seg) proximoPasso();
    else if (w.tipo === 'andar' && cena.atores[w.quem].alvoX === null) proximoPasso();
    else if (w.tipo === 'porta' && cena.portas[w.qual || 'principal'].v === cena.portas[w.qual || 'principal'].alvo) proximoPasso();
    else if (w.tipo === 'onibus' && cena.bus.estado !== 'chegando') proximoPasso();
    else if (w.tipo === 'elevador' && !cena.elev.subindo) proximoPasso();
    else if (w.tipo === 'corte' && cena.fade >= 1) cortarPara(cena.cortePara);
  }
}

function andarTexto(n) { return n <= 0 ? 'T' : String(n); }

function estadoCena() {
  const reg = {};
  for (const k in cenasVistas) {
    const c = cenasVistas[k];
    reg[k] = { vezes: c.vezes, terminou: c.terminou, pulou: c.pulou, falasVistas: c.falasVistas.length };
  }
  if (!cena.ativa) return { ativa: false, ultima: cena.ultima || null, cenasVistas: reg };
  const p = cena.def.passos[cena.i] || {};
  const atores = {};
  for (const k in cena.atores) {
    const a = cena.atores[k];
    const o = { x: Math.round(a.x), olhandoPara: a.olha > 0 ? 'direita' : 'esquerda', animacao: a.sentado ? 'sentado' : a.anim, emocao: a.emocao || 'neutro' };
    if (a.pose) o.pose = a.pose.nome;
    if (a.oculto) o.naTela = false;
    if (a.silhueta) o.provisorio = 'silhueta sem sprite';
    if (a.sprite !== a.id) o.e = (DEF_ATOR[a.sprite] || {}).nome || a.sprite;
    if ((DEF_ATOR[a.sprite] || {}).desliza) o.provisorio = 'sem animacao de andar: desliza com rastro';
    if (cena.def.cenario === 'elevador') o.dentroDoElevador = a.x >= 0 && a.x <= (cena.def.elevador || {}).largura;
    atores[k] = o;
  }
  const est = {
    ativa: true, id: cena.id, titulo: cena.def.titulo, sequencia: sequencia.slice(),
    passo: cena.i + 1, totalPassos: cena.def.passos.length,
    agora: cena.fim ? 'fim (tela de continua)' : p.fala ? 'fala' : (p.acao || ''),
    lugar: cena.def.cenario,
    atores,
    falandoAgora: cena.falando ? Object.assign({ nome: (FALANTES[cena.falando.quem] || {}).nome || cena.falando.quem }, cena.falando) : null,
    falasVistas: cena.falasVistas,
    rubricasVistas: cena.rubricasVistas,
    terminou: cena.fim,
    cenasVistas: reg
  };
  if (cena.def.cenario === 'elevador') {
    const E = cena.elev;
    est.elevador = { estado: E.subindo ? (E.parando ? 'parando' : 'subindo') : 'parado', andar: andarTexto(E.andar), porta: cena.porta.v >= 1 ? 'fechada' : cena.porta.v <= 0 ? 'aberta' : 'mexendo', velocidade: r1(E.vel) };
    est.celular = { de: cena.cel.quem, estado: cena.cel.estado, quemLiga: cena.cel.quemLiga || null };
  }
  const pt = P => P.v >= 1 ? 'fechada' : P.v <= 0 ? 'aberta' : 'mexendo';
  if (cena.def.cenario === 'elevador') {
    est.portaDaRua = cena.portas.rua ? pt(cena.portas.rua) : null;
    est.botaoDoElevador = cena.botao.aceso ? 'aceso (chamado)' : 'apagado';
  }
  if (cena.def.cenario === 'onibus') {
    est.vista = cena.vista === 'fora' ? 'de fora: o onibus no ponto, com a calcada' : cena.vista === 'dentro' ? 'dentro do onibus' : cena.vista === 'janela' ? 'pela janela: por do sol no campo com montanhas' : 'reflexo do LM no vidro da janela';
    const B = cena.bus;
    est.onibus = { estado: B.estado === 'chegando' ? 'chegando no ponto, freando' : B.estado === 'parado' ? 'parado no ponto' : B.estado === 'partindo' ? 'arrancando' : 'andando', velocidade: r1(B.vel), porta: pt(cena.porta) };
  }
  if (cena.def.cenario === 'apartamento') est.porta = pt(cena.porta);
  const luzes = {};
  for (const k in cena.luzes) luzes[k] = cena.luzes[k].acesa ? (cena.luzes[k].v >= 1 ? 'acesa' : 'acendendo') : 'apagada';
  if (Object.keys(luzes).length) est.luzes = luzes;
  if (cena.objetos.mochila) est.mochila = 'largada: ' + cena.objetos.mochila.onde + ' (de ' + cena.objetos.mochila.de + ')';
  if (cena.luzDoLugar) est.iluminacao = cena.luzDoLugar;
  if (cena.fade > 0) est.tela = cena.fade >= 1 ? 'preta (corte)' : 'escurecendo/clareando';
  if (typeof estadoCena6 === 'function') estadoCena6(est);
  if (typeof estadoCenaExtra === 'function') estadoCenaExtra(est);   // rua, mercado, jogavel (sistemas/cena2.js)
  return est;
}

// ---------- botoes da cena ----------
document.getElementById('btPularCena').addEventListener('click', ev => { ev.preventDefault(); pularCena(); });
document.getElementById('btIrFase').addEventListener('click', ev => { ev.preventDefault(); sairDaCena(false); if (naHistoria) abrirInicio(); });
const CENA_INICIO = CENAS.abrirAoIniciar && CENAS[CENAS.abrirAoIniciar] ? CENAS.abrirAoIniciar : Object.keys(CENAS).find(k => CENAS[k] && CENAS[k].passos);
document.getElementById('btRever').addEventListener('click', ev => { ev.preventDefault(); const id = cena.id; if (naHistoria && continuarHistoria()) return; sairDaCena(false); comecarCena(naHistoria ? CENA_INICIO : id); });
const btCena = document.getElementById('btCena');
if (CENA_INICIO) { btCena.textContent = CENAS.botao || 'Ver cena'; btCena.addEventListener('click', ev => { ev.preventDefault(); comecarCena(CENA_INICIO); }); }
else btCena.style.display = 'none';
// tocar em qualquer lugar da tela tambem passa a fala da cena
tela.addEventListener('pointerdown', ev => {
  if (typeof tocarNoCenario === 'function' && tocarNoCenario(ev)) { ev.preventDefault(); return; }   // tocou numa coisa do cenario: ela reage e a fala espera
  if (cena.ativa && dialogo.ativo && dialogo.cena) { ev.preventDefault(); avancarFala(); }
});
