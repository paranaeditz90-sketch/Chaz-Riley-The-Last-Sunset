// MOCHILA: o que cada um carrega (pedido do LM): 3 espacos sem mochila, 10 com ela.
// Armas ocupam um espaco cada (maos.tem, sistemas/arma.js); cada tipo de coisa usavel ocupa um espaco e empilha.
// Cada personagem tem a sua (sistemas/grupo.js); mochila e maos sao sempre as de quem esta sendo controlado.

const MOCHILA_ITENS = {
  curativo: { nome: 'Curativo', max: 5 },
  alcool: { nome: 'Álcool', max: 3 },
  comida: { nome: 'Lata de comida', max: 4 },
  refri: { nome: 'Refri', max: 4 }
};

const mochilaEspacos = () => mochila.tem ? 10 : 3;
const mochilaUsados = () => maos.tem.length + Object.keys(mochila.itens).filter(k => mochila.itens[k] > 0).length;
function mochilaConta(e, id) { return kitDe(e).mochila.itens[id] || 0; }
function mochilaGasta(e, id, n) {
  n = n || 1;
  if (mochilaConta(e, id) < n) return false;
  kitDe(e).mochila.itens[id] -= n; return true;
}
// cabe? (id de coisa usavel, ou de arma com ehArma)
function mochilaCabe(id, ehArma) {
  if (id === 'mochila') return true;
  if (id === 'municao') return !!armaDaCaixa();   // nao ocupa espaco: vai direto pra arma (sistemas/municao.js)
  if (ehArma) return maos.tem.includes(id) || mochilaUsados() < mochilaEspacos();
  const def = MOCHILA_ITENS[id]; if (!def) return false;
  const n = mochila.itens[id] || 0;
  return n > 0 ? n < def.max : mochilaUsados() < mochilaEspacos();
}
function mochilaDa(id) {
  if (id === 'mochila') { mochila.tem = true; evento('mochila_pega', { espacos: mochilaEspacos() }); return true; }
  if (!mochilaCabe(id)) return false;
  if (id === 'municao') return pegarMunicao();
  mochila.itens[id] = (mochila.itens[id] || 0) + 1; return true;
}
const nomeCurto = id => ARMAS[id].nome.replace(/\s*\(.*\)/, '').replace(/^./, c => c.toUpperCase());
// a lista dos espacos, na ordem da tela: armas primeiro, depois as coisas; o resto vazio
function mochilaEspacosLista() {
  const l = maos.tem.map(id => ({ id, arma: true, nome: nomeCurto(id), qtd: 1, naMao: arma.id === id }));
  for (const id in MOCHILA_ITENS) if (mochila.itens[id] > 0) l.push({ id, arma: false, nome: MOCHILA_ITENS[id].nome, qtd: mochila.itens[id] });
  while (l.length < mochilaEspacos()) l.push(null);
  return l;
}

// ---------- icones em pixel (12x12), usados no chao, nos atalhos e nos botoes ----------
const ICONE_CORES = { k: '#1b120d', w: '#f3ead8', s: '#c9bfa8', r: '#d23a3a', d: '#8a1f24', b: '#7a4a2a', m: '#a06a3a', y: '#f0c040', a: '#6fb7e8', g: '#5aa06a', c: '#9aa2ae', e: '#5a626e' };
const ICONES = {
  curativo: ['............', '...kkkkkk...', '..kwwwwwwk..', '.kwwwrrwwwk.', '.kwwrrrrwwk.', '.kwwrrrrwwk.', '.kswwrrwwsk.', '..ksswwssk..', '...kkkkkkkk.', '.........kwk', '..........kk', '............'],
  alcool: ['....kkkk....', '....kcck....', '.....kk.....', '....kmmk....', '...kmmmmk...', '...kwwwwk...', '...kwrrwk...', '...kwwwwk...', '...kmmmmk...', '...kmbbmk...', '...kkkkkk...', '............'],
  comida: ['............', '..kkkkkkkk..', '.kcccccccck.', '.kkkkkkkkkk.', '.krrrrrrrrk.', '.krwwwwwwrk.', '.krwyyyywrk.', '.krrrrrrrrk.', '.kkkkkkkkkk.', '.kcccccccck.', '..kkkkkkkk..', '............'],
  municao: ['............', '..r..r..r...', '..r..r..r...', '..y..y..y...', '.kkkkkkkkkk.', '.kmmmmmmmmk.', '.kmwwwwwwmk.', '.kmwrwrrwmk.', '.kmwwwwwwmk.', '.kmmmmmmmmk.', '.kbbbbbbbbk.', '.kkkkkkkkkk.'],
  refri: ['............', '...kkkkk....', '..kccccck...', '..kyyyyyk...', '..kywyyyk...', '..kyrrryk...', '..kyrrryk...', '..kywyyyk...', '..kyyyyyk...', '..kccccck...', '...kkkkk....', '............'],
  mochila: ['....kkkk....', '...k....k...', '..kkkkkkkk..', '.kmmmmmmmmk.', '.kmkkkkkkmk.', '.kmbbbbbbmk.', 'kbkbbyybbkbk', 'kbkbbbbbbkbk', 'kbkkkkkkkkbk', '.kmmmmmmmmk.', '..kkkkkkkk..', '............'],
  pulo: ['.....kk.....', '....kwwk....', '...kwwwwk...', '..kwwwwwwk..', '.kkkwwwwkkk.', '...kwwwwk...', '...kwwwwk...', '...kkkkkk...', '............', '..kkkkkkkk..', '..kyyyyyyk..', '..kkkkkkkk..'],
  correr: ['............', '.kk...kk....', '.kwk..kwk...', '.kwwk.kwwk..', '..kwwk.kwwk.', '...kwwk.kwwk', '...kwwk.kwwk', '..kwwk.kwwk.', '.kwwk.kwwk..', '.kwk..kwk...', '.kk...kk....', '............'],
  esquerda: ['............', '.......kk...', '......kwk...', '.....kwwk...', '....kwwwk...', '...kwwwwk...', '...kwwwwk...', '....kwwwk...', '.....kwwk...', '......kwk...', '.......kk...', '............'],
  troca: ['............', '.....kk.....', '.....kwk....', '..kkkkwwk...', '.kwwwwwwwk..', '.kwkkkwwk...', '.kwk.kwk.kk.', '...kwkk.kwk.', '..kwwwwwwwk.', '...kwwkkkkk.', '....kwk.....', '.....kk.....'],
  mao: ['............', '....kk......', '...kwwkkk...', '...kwwkwwk..', '.kkkwwkwwkk.', 'kwwkwwwwwwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwk.', '..kwwwwwwwk.', '...kwwwwwk..', '...kkkkkkk..', '............'],
  menu: ['............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.']
};
function pintarIcone(c, nome, x, y, espelhar) {
  const m = ICONES[nome]; if (!m) return;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
    const ch = m[j][espelhar ? 11 - i : i]; if (ch === '.') continue;
    c.fillStyle = ICONE_CORES[ch]; c.fillRect(x + i, y + j, 1, 1);
  }
}
function desenharIconeNoChao(nome, x, chao) { pintarIcone(ctx, nome, Math.round(x) - 6, Math.round(chao) - 11); }

// ---------- usar e largar ----------
function usarDaMochila(id, ehArma) {
  if (proto3dAtivo()) return usarNoProto3d(id);   // sistemas/proto3d.js
  const e = pers[atual];
  if (cenaAtiva() || dialogo.ativo) return false;
  if (ehArma) { const r = equipar(id); if (r) arma.mostrar = Math.max(arma.mostrar, 2); return r; }   // a arma sai das costas pra pata (sistemas/arma.js)
  if (id === 'curativo') {
    if (!podeCurar(e)) { avisar('Nenhuma ferida pra tratar'); return false; }
    fecharPaineis(); return curarAtual();
  }
  if (id === 'alcool') { avisar('O álcool é usado junto com o curativo'); return false; }
  if (id === 'comida' || id === 'refri') {
    if (e.comendo || e.pegando || (e.acao && e.acao.trava) || !e.noChao) return false;
    if (!mochilaGasta(e, id)) return false;
    e.comendo = { t: 0, id }; e.vx = 0; som('mochila', { quem: e.id }); evento('comendo', { quem: e.id, item: id });
    return true;
  }
  return false;
}
function largarDaMochila(id, ehArma) {
  if (proto3dAtivo()) return largarNoProto3d(id, ehArma);
  const e = pers[atual];
  if (ehArma) {
    if (maos.tem.length < 2) { avisar('Não dá pra ficar sem arma nenhuma'); return false; }
    maos.tem.splice(maos.tem.indexOf(id), 1);
    if (arma.id === id) equipar(maos.tem[0]);
  } else if (!mochilaGasta(e, id)) return false;
  itens.push({ id: 'largado_' + id + '_' + Math.round(tempo * 100), nome: ehArma ? ARMAS[id].nome : MOCHILA_ITENS[id].nome, arma: ehArma ? id : null, tipo: ehArma ? null : id,
    x0: e.x + e.w / 2 + e.olha * 16, x: e.x + e.w / 2 + e.olha * 16, chao: Math.round(e.y + e.h), volta: 0, noChao: true, tVolta: 0, pegos: 0 });
  som('mochila', { quem: e.id }); evento('largou_item', { item: id });
  return true;
}

// dar pro companheiro que esta do lado. oQue: 'coisa', 'arma' ou 'municao' (a da arma id)
function darDaMochila(id, oQue) {
  const j = pers[atual], q = amigoPerto(); if (!q || cenaAtiva() || dialogo.ativo) return false;
  if (oQue === 'municao') {
    if (!comoSe(q, armaDaCaixa)) { avisar(q.nome + ' não tem arma de fogo'); return false; }
    const n = passarMunicao(j, q, id); avisar(n ? q.nome + ': +' + n + ' de munição' : 'Sem munição de reserva pra dar'); return n > 0;
  }
  if (oQue === 'arma' && maos.tem.length < 2) { avisar('Não dá pra ficar sem arma nenhuma'); return false; }
  if (oQue === 'arma' && kitDe(q).maos.tem.includes(id)) { avisar(q.nome + ' já tem'); return false; }
  const foi = oQue === 'arma' ? passarArma(j, q, id) : passarCoisa(j, q, id);
  avisar(foi ? q.nome + ': +1 ' + (oQue === 'arma' ? nomeCurto(id) : MOCHILA_ITENS[id].nome) : q.nome + ' não tem espaço');
  return foi;
}

// ---------- comendo e mexendo na mochila ----------
const COMER = 1.5;   // segundos
let mochilaAberta = false;
function passoInventario(dt) {
  for (const e of pers) {
    const c = e.comendo; if (!c) continue;
    c.t += dt; if (e === pers[atual] && querSair(c)) { e.comendo = null; if (c.t > COMER * 0.4) { darFolego(e, 35); evento('comeu', { quem: e.id, item: c.id }); } else if (!c.solta) mochilaDa(c.id); continue; }   // andou: larga (mal comecou, volta pra mochila)
    e.vx = 0;
    if (e.acao && e.acao.trava || presoPorZumbi(e)) { e.comendo = null; continue; }   // levou um golpe: a comida cai
    if (c.t >= COMER) { e.comendo = null; if (typeof darFolego === 'function') darFolego(e, 35); evento('comeu', { quem: e.id, item: c.id }); }
  }
}
// quadro do corpo enquanto come (lata na boca) ou mexe na mochila (agachado); null = o normal
function poseInventario(e) {
  const g = mundoGesto(e); if (g) return g;   // telefone, interfone, aceno... (sistemas/mundo.js)
  const d = DEF_PERS[e.id]; if (!d.pegar || e.pegando || presoPorZumbi(e) || (e.acao && e.acao.trava)) return null;
  if (e.comendo) return [d.pegar, 4, 1, 'pegar'];
  if (mochilaAberta && e === quemJoga() && e.noChao) return [d.pegar, 2, 1, 'pegar'];
  return null;
}
function desenharInventarioNoCorpo(e, dx, ddy, jogando) {
  if (e.comendo) {   // a lata na boca, subindo e descendo a cada gole
    const gole = Math.floor(e.comendo.t * 4) % 2, x = dx + (e.olha > 0 ? 34 : 6), y = ddy + 28 + gole * 2;
    pintarIcone(ctx, e.comendo.id, x, y);
  }
  if (!jogando) return;
  if (mochilaAberta && e === quemJoga() && e.noChao && !presoPorZumbi(e)) {   // a mochila aberta no chao, na frente
    const x = Math.round(dx + QL / 2 + e.olha * 18) - 6, y = Math.round(ddy + 63) - 12;
    pintarIcone(ctx, 'mochila', x, y); px(ctx, x + 3, y + 2, 6, 2, '#1b120d');
  } else if (mochila.tem && !presoPorZumbi(e)) desenharMochila(dx, ddy, e.olha);   // nas costas (sistemas/cenarios.js)
}
