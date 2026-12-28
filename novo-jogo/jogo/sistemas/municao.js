// MUNICAO CONTADA: ligada na missao (e, depois, na historia). Na fase de teste fica desligada: reserva null = infinita.
// Quanto cada arma comeca e quanto vem na caixa: dados/armas.json (municao), vezes a municao da dificuldade (dados/zumbis.json).
let municaoContada = false;
const MUNICAO = DADOS.armas.municao || {};
const quantaMunicao = (id, qual) => Math.max(1, Math.round(((MUNICAO[id] || {})[qual] || 6) * DIF().municao));
function reservaInicial(id) { return municaoContada && ARMAS[id].tipo === 'fogo' ? quantaMunicao(id, 'reserva') : null; }
// liga ou desliga pra todas as armas de todo mundo; ligando, cada uma recebe a reserva do comeco
function contarMunicao(liga) {
  municaoContada = !!liga;
  for (const q in kits) {
    const k = kits[q];
    for (const id in k.guardadas) k.guardadas[id].reserva = reservaInicial(id);
    if (k.arma.id) k.arma.reserva = reservaInicial(k.arma.id);
  }
}
// a caixa serve pra arma da mao; se a da mao e de golpe, pra primeira de fogo que ele tem
function armaDaCaixa() { return ARMA.tipo === 'fogo' ? arma.id : maos.tem.find(id => ARMAS[id].tipo === 'fogo') || null; }
function pegarMunicao() {
  const id = armaDaCaixa(); if (!id) return false;
  const g = id === arma.id ? arma : guardadas[id], n = quantaMunicao(id, 'caixa');
  if (g.reserva !== null) g.reserva += n;
  avisar('+' + n + ' ' + nomeCurto(id)); evento('pegou_municao', { arma: id, n });
  return true;
}
// secou: passa sozinho pra uma arma de golpe (no celular nao da tempo de abrir a mochila)
function passoMunicao() {
  if (!municaoContada || ARMA.tipo !== 'fogo' || arma.cartuchos > 0 || arma.reserva > 0 || arma.espera > 0) return;
  const g = maos.tem.find(id => ARMAS[id].tipo === 'corpo');
  if (g && !presoPorZumbi(pers[atual])) { equipar(g); avisar('Acabou a munição'); }
}
