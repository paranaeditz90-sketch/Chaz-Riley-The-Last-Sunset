// ESTADO PRA IA: o que o jogador ja viu, eventos recentes e o retrato completo do jogo em JSON
// (o botao Estado mostra isso; window.jogo.montarEstado() devolve o mesmo).

// ---------- estado pra IA ----------
let tempo = 0, quadroN = 0;
const iniciadoEm = new Date().toISOString();
const jaViu = {};        // id -> registro
const naTelaAntes = {};
const eventos = [];
function evento(tipo, extra) {
  eventos.push(Object.assign({ t: +tempo.toFixed(2), tipo, personagem: pers[atual].nome }, extra || {}));
  if (eventos.length > 40) eventos.shift();
  if (tempo > 0) arvoreOuve(tipo, extra || {});   // a arvore da historia (sistemas/capitulo.js)
}

function verificarVistos() {
  const lista = PONTOS.map(p => ({ id: p.id, nome: p.nome, tipo: p.tipo, x: p.x, y: p.y, w: p.w, h: p.h }));
  pers.forEach((p, i) => { if (i !== atual) lista.push({ id: p.id, nome: p.nome, tipo: 'personagem', x: p.x, y: p.y, w: p.w, h: p.h }); });
  for (const n of npcs) if (n.id !== 'radio') lista.push({ id: n.id, nome: n.nome, tipo: 'npc', x: n.x, y: n.y, w: n.w, h: n.h });
  for (const it of itens) if (it.noChao) lista.push({ id: it.id, nome: it.nome, tipo: 'item', x: it.x - 3, y: it.chao - 6, w: 6, h: 6 });
  for (const a of alvos) lista.push({ id: a.id, nome: a.nome, tipo: 'alvo', x: a.x, y: a.y, w: a.w, h: a.h });
  for (const o of lista) {
    const vis = caixaNaTela(o.x, o.y, o.w, o.h);
    if (vis && !naTelaAntes[o.id]) {
      const r = jaViu[o.id];
      if (!r) {
        jaViu[o.id] = { id: o.id, nome: o.nome, tipo: o.tipo, primeiraVez: +tempo.toFixed(2), ultimaVez: +tempo.toFixed(2), vezes: 1, vistoPor: pers[atual].nome };
        evento('viu', { alvo: o.id });
      } else { r.ultimaVez = +tempo.toFixed(2); r.vezes++; }
    } else if (vis) jaViu[o.id].ultimaVez = +tempo.toFixed(2);
    naTelaAntes[o.id] = vis;
  }
  return lista;
}

let listaVisiveis = [];

const r1 = n => Math.round(n * 10) / 10;
function montarEstado() {
  const j = pers[atual];
  const jcx = j.x + j.w / 2, jpes = j.y + j.h;
  const perto = [];
  for (const o of listaVisiveis) {
    const ocx = o.x + o.w / 2;
    const dx = ocx - jcx;
    const dxBorda = dx > 0 ? Math.max(0, o.x - (j.x + j.w)) : Math.max(0, j.x - (o.x + o.w));
    const dy = (o.y + o.h) - jpes;
    const dist = Math.hypot(dxBorda, dy);
    if (dist <= 200) perto.push({ id: o.id, nome: o.nome, tipo: o.tipo, distanciaPx: Math.round(dist), distanciaBlocos: r1(dist / T), lado: dx >= 0 ? 'direita' : 'esquerda', naTela: !!naTelaAntes[o.id] });
  }
  perto.sort((a, b) => a.distanciaPx - b.distanciaPx);
  const pj = {
    personagem: j.nome, x: r1(jcx), pes: r1(jpes), blocoX: Math.floor(jcx / T), blocoY: Math.floor(jpes / T),
    vx: r1(j.vx), vy: r1(j.vy), noChao: j.noChao, olhandoPara: j.olha > 0 ? 'direita' : 'esquerda', animacao: j.pegando ? 'pegar' : j.anim, correndo: ent.correr,
    emocao: j.emocao || 'neutro', pegando: j.pegando ? j.pegando.item : null, inventario: (inventario[j.id] || []).map(i => i.nome)
  };
  const outros = pers.filter((p, i) => i !== atual).map(p => ({ personagem: p.nome, x: r1(p.x + p.w / 2), pes: r1(p.y + p.h), noChao: p.noChao, olhandoPara: p.olha > 0 ? 'direita' : 'esquerda', animacao: p.anim, emocao: p.emocao || 'neutro', controle: 'parado (npc)' }));
  const resumo = { boa: 0, media: 0, ruim: 0 };
  for (const e of escolhasFeitas) if (e.marca in resumo) resumo[e.marca]++;
  const dlg = dialogo.ativo ? {
    ativo: true, conversa: dialogo.conversa, com: dialogo.com, no: dialogo.no,
    falante: (FALANTES[dialogo.falante] || {}).nome || dialogo.falante, falanteId: dialogo.falante,
    texto: dialogo.texto, textoMostrado: dialogo.texto.slice(0, dialogo.mostrado), digitando: !textoCompleto(),
    opcoes: dialogo.opcoes.map((o, i) => ({ n: i + 1, texto: o.texto, marca: o.marca })),
    esperando: !textoCompleto() ? 'digitacao' : dialogo.opcoes.length ? 'escolha' : 'avancar'
  } : { ativo: false };
  const est = {
    versao: 4,
    modo: cenaAtiva() ? 'cena (a fase de teste esta parada)' : missaoAtiva() ? 'missao' : 'fase de teste',
    cena: estadoCena(),
    missao: estadoMissao(),   // sistemas/missao.js
    iniciadoEm,
    tempo: r1(tempo),
    quadro: quadroN,
    unidades: 'px; 1 bloco = 16 px; y cresce pra baixo',
    jogador: pj,
    entrada: { direcao: ent.dir, segurandoPulo: ent.pulo },
    npcs: outros,
    perto,
    naTela: listaVisiveis.filter(o => naTelaAntes[o.id]).map(o => o.id),
    jaViu: Object.values(jaViu).sort((a, b) => a.primeiraVez - b.primeiraVez),
    dialogo: dlg,
    podeConversarCom: pertoDe ? { id: pertoDe.id, nome: pertoDe.nome } : null,
    podePegar: itemPerto ? { id: itemPerto.id, nome: itemPerto.nome } : null,
    itens: itens.map(it => ({ id: it.id, nome: it.nome, x: r1(it.x), noChao: it.noChao, vezesPego: it.pegos })),
    inventario,
    escolhas: { resumo, todas: escolhasFeitas.slice(-20) },
    conversas: JSON.parse(JSON.stringify(conversas)),
    marcadores: Object.assign({}, flags),
    pistasVistas: Object.values(pistasVistas),
    arma: { id: arma.id, nome: ARMA.nome, tipo: ARMA.tipo, cartuchos: ARMA.tipo === 'corpo' ? null : arma.cartuchos + '/' + ARMA.cartuchos, reserva: arma.reserva, durabilidade: arma.durabilidade,
      pronta: arma.espera <= 0 && (ARMA.tipo === 'corpo' || arma.cartuchos > 0) && !dialogo.ativo, recarregando: arma.recarregando, golpeando: !!arma.golpe, chumbosNoAr: chumbos.length },
    armas: maos.tem.slice(),
    companheiros: estadoCompanheiros(),   // o que cada um esta fazendo e carregando (sistemas/companheiros.js)
    ruidos: ruidos.slice(-3),
    tiros: { total: Object.assign({}, totalTiros), ultimos: tiros.map(r => ({ id: r.id, t: r.t, personagem: r.personagem, direcao: r.direcao, acertos: r.acertos + '/' + r.chumbos, alvos: r.alvos, naDirecaoDe: r.naDirecaoDe, emAndamento: r.vivos > 0 })) },
    alvos: alvos.map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo, vida: a.tipo === 'lata' ? undefined : a.vida, caido: a.caido, chumbosRecebidos: a.acertos, derrubado: a.derrubado })),
    zumbis: estadoZumbis(),   // sistemas/zumbis.js
    saude: estadoSaude(),     // vida, feridas por parte, adrenalina, reacao (sistemas/ferimento.js)
    dor: estadoDor(),
    sons: ultimosSons.slice(-6),
    eventos: eventos.slice(-20),
    camera: { x: Math.round(cam.x), y: Math.round(cam.y), largura: vistaL, altura: vistaA - padBaixo },
    fase: { largura: LARG, altura: ALT, blocos: COLS + 'x' + LINS }
  };
  window.estadoJogo = est;
  return est;
}
