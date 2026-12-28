// CAPITULO: a historia passa de no em no por uma arvore (dados/capitulos.json; planos/capitulos.md). Cada no e uma cena, um trecho de jogo ou
// uma escolha, com dia e hora. Aqui ficam: qual e o no de cada cena, pra onde a historia segue, por onde esta historia ja passou (caminho) e o que
// ja foi visto alguma vez (salvo.arvore, motor/salvar.js). Quem desenha a arvore e motor/arvore.js.
const CAPITULOS = DADOS.capitulos || [], NOS = {}, NO_DA_CENA = {};   // no por id; cena -> id do no dela
CAPITULOS.forEach((c, i) => c.nos.forEach(n => { n.cap = i; NOS[n.id] = n; for (const k of [n.cena, n.em3d]) if (k) NO_DA_CENA[k] = n.id; }));
const NO_INICIO = CAPITULOS.length ? CAPITULOS[0].nos[0].id : null;
const caminho = { nos: [], escolhas: {}, pontos: {} };   // desta historia: nos na ordem, {escolha: marca}, {no: {'chaz+lm': quanto mudou}}
const noDaCena = id => NOS[NO_DA_CENA[id]] || null;
const capDaCena = id => { const n = noDaCena(id); return n ? n.cap : -1; };

// ---------- pra onde a historia vai ----------
function nosSeguintes(n) {   // os proximos nos que abrem uma cena (pula os que acontecem dentro dela)
  const sai = [], anda = (id, k) => { const q = NOS[id]; if (!q || k > 20) return; if (q.cena) { if (!sai.includes(id)) sai.push(id); } else (q.prox || []).forEach(p => anda(p, k + 1)); };
  (n.prox || []).forEach(p => anda(p, 0)); return sai;
}
const pode3d = () => !!forca3d.sim || (!semWebgl2() && !!palcoDoJogo());
const forca3d = { sim: false };   // so pros testes: abre o trecho em 3D mesmo sem placa de video
const cenaDoNo = n => (n.em3d && CENAS[n.em3d] && !n.sem3d && pode3d() ? n.em3d : n.cena);   // sem3d: a placa caiu no meio desse trecho; ele passa a ser o 2D de sempre
// o roteiro pediu pra cortar de uma cena pra outra: a arvore diz qual cena e essa neste aparelho (a rua em 3D ou a 2D), ou o no que entrou no meio
function seguirHistoria(de, para) {
  const a = noDaCena(de); if (!naHistoria || !para) return para; if (!a) { const q = noDaCena(para); return q ? cenaDoNo(q) : para; }
  const l = nosSeguintes(a), id = NO_DA_CENA[para], n = NOS[l.includes(id) ? id : l.length === 1 ? l[0] : id]; return n ? cenaDoNo(n) : para;
}
const viraCapitulo = (de, para) => naHistoria && capDaCena(de) >= 0 && capDaCena(para) >= 0 && capDaCena(de) !== capDaCena(para);
const cortaNoPreto = (de, para) => viraCapitulo(de, para) || [de, para].some(k => CENAS[k] && CENAS[k].palco3d);   // entre cena 2D e trecho em 3D: escurece rapido, sem fusao

// ---------- por onde passou ----------
function marcarNo(id) {
  if (!naHistoria || !NOS[id]) return; if (!caminho.nos.includes(id)) caminho.nos.push(id);
  if (!salvo.arvore) salvo.arvore = { quando: 0, vistos: [] }; if (!salvo.arvore.vistos.includes(id)) { salvo.arvore.vistos.push(id); gravar('arvore'); }
}
const noAgora = () => NOS[caminho.nos[caminho.nos.length - 1]] || null;
function arvoreOuve(tipo, d) {   // sistemas/estado_ia.js avisa cada coisa que acontece
  if (!naHistoria || !cena.ativa) return; const aqui = NO_DA_CENA[cena.id], onde = n => n.dentro === cena.id || n.id === aqui;
  if (tipo === 'relacao_mudou') { const n = noAgora(), k = d.entre.slice().sort().join('+'), v = d.para - d.de; if (n && v) { const P = caminho.pontos[n.id] || (caminho.pontos[n.id] = {}); P[k] = (P[k] || 0) + v; if (!P[k]) delete P[k]; } return; }
  const esc = tipo === 'escolheu' ? [d.no, d.marca] : tipo === 'cena_escolheu' ? [d.id, d.escolha] : null;
  for (const n of (CAPITULOS[capDaCena(cena.id)] || { nos: [] }).nos) {
    if (!onde(n)) continue;
    if (esc && n.escolha === esc[0]) { marcarNo(n.id); if (n.opcoes.some(o => o.marca === esc[1])) caminho.escolhas[n.escolha] = esc[1]; }
    else if (n.ouve && n.ouve.tipo === tipo && Object.keys(n.ouve).every(k => k === 'tipo' || n.ouve[k] === d[k])) marcarNo(n.id);
  }
}
// pulou a cena: o que acontece dentro dela aconteceu do mesmo jeito (a escolha que nao foi feita fica sem marca)
function pulouNos(id) { const n = noDaCena(id); if (!n || !naHistoria) return; let q = n; for (let i = 0; i < 20 && q; i++) { const p = (q.prox || []).map(k => NOS[k]).find(k => k && k.dentro === id); if (!p) return; marcarNo(p.id); q = p; } }
function zerarCaminho(c) { caminho.nos = c ? c.nos.slice() : []; caminho.escolhas = Object.assign({}, c && c.escolhas); caminho.pontos = c ? JSON.parse(JSON.stringify(c.pontos)) : {}; }

// ---------- o que vem guardado: confere campo por campo ----------
const eObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v), DO_NO = Object.prototype.hasOwnProperty;
const limparNos = l => (Array.isArray(l) ? l : []).filter((id, i, t) => typeof id === 'string' && DO_NO.call(NOS, id) && t.indexOf(id) === i);
function limparCaminho(c) {
  if (!eObjeto(c) || !Array.isArray(c.nos)) return null; const r = { nos: limparNos(c.nos), escolhas: {}, pontos: {} }; if (!r.nos.length) return null;
  for (const id in NOS) { const n = NOS[id], m = n.escolha && eObjeto(c.escolhas) ? c.escolhas[n.escolha] : null; if (m && n.opcoes.some(o => o.marca === m)) r.escolhas[n.escolha] = m; }
  for (const id of r.nos) { const P = eObjeto(c.pontos) && DO_NO.call(c.pontos, id) ? c.pontos[id] : null; if (!eObjeto(P)) continue; for (const k of Object.keys(P).slice(0, 12)) if (/^(chaz|frankie|lm|rilley)\+(chaz|frankie|lm|rilley)$/.test(k) && Number.isInteger(P[k]) && P[k] && Math.abs(P[k]) <= 10) (r.pontos[id] || (r.pontos[id] = {}))[k] = P[k]; }
  return r;
}
// save de antes da arvore (ate 24/12/2026): so diz a cena. Por onde a historia tem que ter passado pra chegar nela; a escolha que nao da pra saber fica sem marca
function caminhoAte(cena_, H) {
  const fim = NO_DA_CENA[cena_], r = { nos: [], escolhas: {}, pontos: {} }; if (!fim) return r;
  const chega = {}, da = id => { if (id === fim) return true; if (chega[id] !== undefined) return chega[id]; chega[id] = false; return (chega[id] = (NOS[id].prox || []).some(da)); };
  const passou = { fotoTurma: H.foto === 'mostrar', fotoChao: H.foto === 'jogar' }, sabe = { fotoDoAndy: H.foto, escada: { vivo: 'abaixar', morto: 'atirar' }[H.urso], telhado: { puxou: 'puxar', tomou: 'atras', deixou: 'atras', travou: 'tempo' }[H.frentista] };
  for (let id = NO_INICIO, i = 0; id && i < 99; i++) {
    r.nos.push(id); if (id === fim) break; const n = NOS[id], l = (n.prox || []).filter(da), p = l.find(k => passou[k]) || l.find(k => !NOS[k].opcional) || l[0];
    if (n.escolha) { const o = n.opcoes.filter(q => q.prox && q.prox.includes(p)), m = sabe[n.escolha] || (o.length === 1 && o[0].marca); if (m) r.escolhas[n.escolha] = m; } id = p;
  }
  return r;
}
