// MOCHILA: o que o grupo carrega (pedido do LM): 3 espacos sem mochila, 10 com ela.
// Armas ocupam um espaco cada (maos.tem, sistemas/arma.js); cada tipo de coisa usavel ocupa um espaco e empilha.
// Por enquanto e uma mochila so pro grupo, como as armas ja eram.

const MOCHILA_ITENS = {
  curativo: { nome: 'Curativo', max: 5 },
  alcool: { nome: 'Álcool', max: 3 },
  comida: { nome: 'Lata de comida', max: 4 },
  refri: { nome: 'Refri', max: 4 }
};
const mochila = { tem: false, itens: { curativo: 2, alcool: 1 } };

const mochilaEspacos = () => mochila.tem ? 10 : 3;
const mochilaUsados = () => maos.tem.length + Object.keys(mochila.itens).filter(k => mochila.itens[k] > 0).length;
function mochilaConta(e, id) { return mochila.itens[id] || 0; }
function mochilaGasta(e, id, n) {
  n = n || 1;
  if (mochilaConta(e, id) < n) return false;
  mochila.itens[id] -= n; return true;
}
// cabe? (id de coisa usavel, ou de arma com ehArma)
function mochilaCabe(id, ehArma) {
  if (id === 'mochila') return true;
  if (ehArma) return maos.tem.includes(id) || mochilaUsados() < mochilaEspacos();
  const def = MOCHILA_ITENS[id]; if (!def) return false;
  const n = mochila.itens[id] || 0;
  return n > 0 ? n < def.max : mochilaUsados() < mochilaEspacos();
}
function mochilaDa(id) {
  if (id === 'mochila') { mochila.tem = true; evento('mochila_pega', { espacos: mochilaEspacos() }); return true; }
  if (!mochilaCabe(id)) return false;
  mochila.itens[id] = (mochila.itens[id] || 0) + 1; return true;
}
// a lista dos espacos, na ordem da tela: armas primeiro, depois as coisas; o resto vazio
function mochilaEspacosLista() {
  const l = maos.tem.map(id => ({ id, arma: true, nome: ARMAS[id].nome, qtd: 1, naMao: arma.id === id }));
  for (const id in MOCHILA_ITENS) if (mochila.itens[id] > 0) l.push({ id, arma: false, nome: MOCHILA_ITENS[id].nome, qtd: mochila.itens[id] });
  while (l.length < mochilaEspacos()) l.push(null);
  return l;
}
