/* ---------- quem morreu, do que, e o que teria salvado ----------
   Cartao grande no meio pra quem se esta jogando; faixa no alto pra um companheiro. Fica tempo de ler mesmo depois
   que a pessoa volta. Toque fecha. */
const morteCard = el('morteCard');
let tMorte = 0;
const PARTE_MORTE = { pescoco: 'no pescoço', ombro: 'no ombro', braco: 'no braço', tronco: 'no tronco', perna: 'na perna' };
// o que teria salvado um companheiro: quem le e quem estava perto dele
function dicaDoAmigo(causa, s) {
  if (causa === 'devorado') return 'Tirar um de cima logo no começo salva: tiro, golpe ou empurrão.';
  if (causa === 'mordido ate morrer') return 'Dois em cima de alguém do grupo: chegue perto e tire um.';
  if (causa === 'sangrou' && s && s.semBraco) return 'Se alguém agarrar pelas costas, tire esse de cima primeiro.';
  if (causa === 'queimou') return 'O grupo anda atrás de você: não pare perto do fogo.';
  if (causa === 'caiu de muito alto') return 'Desça por onde der pra descer.';
  return 'Chegue perto e dê um curativo pela mochila.';
}
function contarMorte(e, causa, amigo) {
  const l = contarMorteDe(e, causa); if (amigo && !chefeAtivo()) l[1] = dicaDoAmigo(causa, saude[e.id]);
  return l;
}
function contarMorteDe(e, causa) {
  const s = saude[e.id], u = (s && s.ultimo) || {}, onde = PARTE_MORTE[u.parte] || '';
  const faca = 'Curativo estanca o sangue: aperte o botão do curativo assim que parar.';
  if (causa === 'rato_batido') return ['O rato pegou pela perna e bateu no chão até acabar.', 'Quando ele levantar, saia de perto. Pego, aperte sem parar.'];
  if (causa === 'rato_cabeca') return ['O rato arrancou a cabeça numa mordida.', 'Com pouca vida, não deixe ele te agarrar.'];
  if (causa === 'devorado') return ['Três zumbis derrubaram e devoraram.', 'Caído, só um amigo bem perto te tira. Recue antes de ficar cercado.'];
  if (causa === 'sangrou') {
    if (s && s.semBraco) return ['Perdeu o braço e sangrou até morrer.', 'Mordida pelas costas pode levar o braço. Não deixe dois chegarem juntos.'];
    const de = u.tipo === 'machado' ? 'do machado do Sapador' : u.tipo === 'mordida' ? 'da mordida' : u.tipo === 'arranhao' ? 'do arranhão' : 'da ferida';
    return ['Sangrou até morrer, ' + de + (onde ? ' ' + onde : '') + '.', faca];
  }
  if (causa === 'mordido ate morrer') return ['Morreu das mordidas' + (onde ? ', a última ' + onde : '') + '.', 'Um zumbi sozinho dá pra afastar. Dois juntos, não.'];
  if (causa === 'queimou') return ['Queimou.', 'Saia do fogo na hora.'];
  if (causa === 'caiu de muito alto') return ['Caiu de muito alto.', 'Desça por onde der pra descer.'];
  return ['Morreu dos ferimentos' + (onde ? ' (' + (u.tipo === 'machado' ? 'machado ' : '') + onde + ')' : '') + '.', faca];
}
function mostrarMorte(e, causa) {
  if (!morteCard || !morteCard.classList) return;
  const meu = e === pers[atual], [frase, dica] = contarMorte(e, causa);
  el('morteNome').textContent = e.nome + ' morreu';
  el('morteCausa').textContent = frase;
  el('morteDica').textContent = meu && !(chefeAtivo() && esperto()) ? dica : '';   // hardcore contra chefe: sem conselho
  const c = el('morteFace'), g = c.getContext('2d'), img = imgs[e.id + 'Dor'] || imgs[DEF_PERS[e.id].parado];
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, 52, 64);
  if (img) g.drawImage(img, 0, 0, 52, 64, 0, 0, 52, 64);
  morteCard.classList.toggle('lado', !meu);
  morteCard.classList.add('on');
  tMorte = meu ? 7 : 4.5;
}
function fecharMorte() { tMorte = 0; if (morteCard) morteCard.classList.remove('on'); }
function passoMorte(dt) { if (tMorte > 0) { tMorte -= dt; if (tMorte <= 0) fecharMorte(); } }
if (morteCard) morteCard.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); fecharMorte(); });
