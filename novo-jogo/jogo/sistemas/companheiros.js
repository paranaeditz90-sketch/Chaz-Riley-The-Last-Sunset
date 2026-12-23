// COMPANHEIROS: a cabeca de quem voce nao esta controlando. Numeros e temperamentos em dados/companheiros.json.
// A cada "pensa" segundos cada um escolhe UMA coisa, nesta ordem:
//   1. tratar    ferido demais: se afasta e usa o proprio curativo
//   2. lutar     primeiro quem esta em cima de um amigo, depois o infectado mais perto; so se eles ja perceberam o grupo
//   3. entregar  alguem ferido sem curativo, ou voce sem bala nenhuma: quem tem sobra leva
//   4. seguir    atras de voce, cada um no seu lugar
// Puxar o infectado de cima de um amigo e o socorro de sempre (passoAjuda, sistemas/zumbis.js; socorroNoBote, bote.js).
// Luta com chefe: quem manda nos amigos e o chefe (sistemas/chefe_rato.js); aqui fica tudo parado.

const IA = CP.ia, TEMPER = CP.temperamentos;
let companheirosLigados = true;
function ligarCompanheiros(v) { companheirosLigados = !!v; if (!v) for (const p of pers) p.ia = null; }
const companheiroAge = () => companheirosLigados && !chefeAtivo() && !cenaAtiva();
const amizadeCom = (a, b) => relacaoDe(a.id, b.id).amizade;
// 1 = amigo de sempre; quanto menos amizade, mais demora pra ajudar
function demoraAmigo(p, q) { return 1 + Math.max(0, CP.amizade.normal - amizadeCom(p, q)) * CP.amizade.atraso; }

// ---------- o que ele percebe ----------
const CALMO = { vagando: 1, investigando: 1, morto: 1, comendo: 1 };
const percebeu = z => z.estado !== 'morto' && (z.cacando > 0 || !CALMO[z.estado]);
const emCimaDeAlguem = (z, p) => z.salta ? z.salta.vit !== p.id && (z.salta.fase === 'impacto' || z.salta.fase === 'preso') : z.estado === 'agarrando' && z.alvo !== p.id;
const distancia = (a, b) => Math.abs(centro(a) - centro(b));
const mesmoChao = (a, b) => Math.abs(a.y + a.h - b.y - b.h) < 26;
function ameacasDe(p) { return zumbis.filter(z => percebeu(z) && distancia(z, p) < IA.ve && Math.abs(z.y + z.h - p.y - p.h) < 60).sort((a, b) => distancia(a, p) - distancia(b, p)); }
function escolherAlvo(p, lista) { return lista.find(z => emCimaDeAlguem(z, p)) || lista[0] || null; }
function linhaLivre(p, z, altura) {   // nenhuma parede entre os dois na altura do tiro
  if (!mesmoChao(p, z)) return false;
  const y = Math.floor((p.y + p.h - altura) / T), a = Math.floor(centro(p) / T), b = Math.floor(centro(z) / T);
  for (let x = Math.min(a, b); x <= Math.max(a, b); x++) if (solido(x, y)) return false;
  return true;
}
const vidaDe = p => saude[p.id] ? saude[p.id].vida : ZD.dano.vida;
const querSeTratar = p => vidaDe(p) < TEMPER[p.id].recua || sangrando(p);
const ocupadoIA = p => p.pego || p.pegando || p.comendo || presoPorZumbi(p) || (p.acao && p.acao.trava) || p.ajudando > tempo;
// ja esta indo socorrer (zumbis.js e bote.js andam com ele)
const socorrendo = p => pers.some(q => { const s = saude[q.id], a = s && s.agarrado && s.agarrado.ajuda, b = q.pego && q.pego.salta && q.pego.salta.ajuda; return (a && a.quem === p) || (b && b.quem === p); });

// ---------- andar ----------
function terreno(p, lado) {   // o que tem no proximo passo: 0 livre, n blocos de degrau, 'parede' ou 'buraco'
  const pe = Math.floor((p.y + p.h - 1) / T), tx = Math.floor((lado > 0 ? p.x + p.w + 5 : p.x - 5) / T);
  let n = 0; while (n < 4 && solido(tx, pe - n)) n++;
  return n >= 4 ? 'parede' : n > 0 ? n : topoChao(tx) === null ? 'buraco' : 0;
}
function andarPara(p, lado, corre) {   // o atrito da fisica come uns 11; pula degrau e buraco
  p.olha = lado; p.vx = lado * (corre && podeCorrer(p) ? IA.correr : IA.andar) * Math.min(1, multVel(p));
  if (!p.noChao) return;
  const c = terreno(p, lado), pula = typeof c === 'number' && c > 0 ? c * T + 14 : c === 'buraco' ? 66 : 0;
  if (pula) p.vy = -Math.sqrt(2 * G * FIS.multCorte * pula);
}
function recuarDe(p, z, olhando) {   // anda pra longe sem cair em buraco; false = encurralado
  const lado = Math.sign(centro(p) - centro(z)) || -p.olha; if (p.noChao && terreno(p, lado) !== 0) return false;
  p.vx = lado * (olhando || !podeCorrer(p) ? IA.andar : IA.correr) * Math.min(1, multVel(p)); p.olha = olhando ? -lado : lado;
  return true;
}
function seguirJogador(p, lugar, dt) {
  const j = pers[atual], d = distancia(j, p), folga = IA.folga + IA.fila * lugar, lado = Math.sign(centro(j) - centro(p)) || 1;
  // ficou muito pra tras: aparece onde o jogador pisou
  p.tPerdido = d > 300 || (!caixaNaTela(p.x, p.y, p.w, p.h) && d > 60) ? (p.tPerdido || 0) + dt : 0;
  if (p.tPerdido > 2.5 && j.noChao) { p.x = j.seguro.x; p.y = j.seguro.y; p.vx = p.vy = 0; p.tPerdido = 0; p.pisca = 0.5; return; }
  p.indo = d > folga + 16 || (p.indo && d > folga);
  if (p.indo) { p.ia.passo = 0; andarPara(p, lado, d > 80); return; }
  // em cima de alguem: da um passo pra longe de quem joga
  if (p.ia.passo > 0) p.ia.passo -= dt;
  else if (p.noChao && pers.some((q, i) => q !== p && !q.virou && mesmoChao(p, q) && (q === j ? d < IA.espaco * 0.7 : i < pers.indexOf(p) && distancia(p, q) < IA.espaco))) { p.ia.passo = 0.2; p.ia.ladoPasso = d < 2 ? -j.olha : -lado; }
  if (p.ia.passo > 0) { if (terreno(p, p.ia.ladoPasso) !== 0) p.ia.ladoPasso = -p.ia.ladoPasso; if (terreno(p, p.ia.ladoPasso) === 0) { p.olha = p.ia.ladoPasso; p.vx = p.olha * 70; } }
}

// ---------- lutar ----------
// a arma da vez: bala so quando vale a pena (tiroCom) ou quando um amigo esta preso; sem bala, golpe
function escolherArma(p, z, quantos) {
  const k = kitDe(p), fogo = deFogo(k).filter(id => balasEm(k, id) > 0), corpo = k.maos.tem.find(id => ARMAS[id].tipo === 'corpo'), ia = p.ia;
  const valeBala = !corpo || quantos >= TEMPER[p.id].tiroCom || emCimaDeAlguem(z, p) || p.semAr;
  const quer = fogo.length && valeBala ? (fogo.includes(k.arma.id) ? k.arma.id : fogo[0]) : corpo || k.arma.id;
  const secou = k.ARMA.tipo === 'fogo' && balasEm(k, k.arma.id) <= 0;
  if (quer !== k.arma.id && !k.arma.golpe && (secou || ia.trocaEm <= tempo)) { comoSe(p, () => equipar(quer)); ia.trocaEm = tempo + 1.5; }
  return k;
}
function lutar(p, z, quantos, dt) {
  const ia = p.ia, TP = TEMPER[p.id], j = pers[atual], k = escolherArma(p, z, quantos), A = k.ARMA, d = distancia(p, z), lado = Math.sign(centro(z) - centro(p)) || p.olha;
  const demora = demoraAmigo(p, j), borda = d - (p.w + z.w) / 2, longeDemais = !emCimaDeAlguem(z, p) && Math.abs(centro(p) + lado * 10 - centro(j)) > IA.coleira;
  if (ia.alvo !== z) { ia.alvo = z; ia.reagiu = TP.reage * demora; }
  p.olha = lado; ia.reagiu -= dt; if (ia.reagiu > 0) return;
  const ataca = () => { ia.pausa = TP.pausa * demora * CP.ritmo[dificuldade] * (0.8 + Math.random() * 0.5); comoSe(p, atirar); };
  if (A.tipo === 'fogo') {
    const linha = linhaLivre(p, z, A.alturaTiro || A.boca[1]), alcance = Math.min(IA.tiroAte, A.alcance * 0.85);
    if (d < TP.perto && !emCimaDeAlguem(z, p)) recuarDe(p, z, true);
    else if ((d > alcance || !linha) && !longeDemais) { andarPara(p, lado, d > alcance + 40); return; }
    if (linha && d <= alcance && ia.pausa <= 0 && k.arma.espera <= 0 && k.arma.cartuchos > 0) ataca();
    return;
  }
  if (p.semAr || folegoDe(p) < IA.folegoMin) { if (borda < 40) recuarDe(p, z, true); return; }   // recupera o folego antes de bater de novo
  if (borda > A.alcance - 6) { if (!longeDemais && !k.arma.golpe) andarPara(p, lado, borda > 60); return; }
  if (ia.pausa <= 0 && k.arma.espera <= 0) ataca();
}

// ---------- dividir ----------
const semBala = q => { const k = kitDe(q), f = deFogo(k); return municaoContada && f.length > 0 && f.every(id => balasEm(k, id) <= 0); };
const sobraCurativo = p => mochilaConta(p, 'curativo') - (podeCurar(p) ? 1 : 0) > 0;
const armaComSobra = p => { const k = kitDe(p); return municaoContada ? deFogo(k).find(id => estadoDaArma(k, id).reserva >= parteDaCaixa(id) * (1 + CP.entrega.guarda)) : null; };
function pedidoPara(p) {   // { quem, coisa } que este pode levar agora, ou null
  if (p.ia.deuEm > tempo) return null;
  const j = pers[atual], ordem = [j].concat(pers.filter(q => q !== j && q !== p));
  for (const q of ordem) {
    if (!podeReceber(q) || distancia(p, q) > IA.ve || !mesmoChao(p, q)) continue;
    if (podeCurar(q) && !q.curando && mochilaConta(q, 'curativo') < 1 && sobraCurativo(p) && amizadeCom(p, q) >= CP.amizade.curativo && comoSe(q, () => mochilaCabe('curativo'))) return { quem: q, coisa: 'curativo' };
    if (q === j && semBala(q) && armaComSobra(p) && amizadeCom(p, q) >= CP.amizade.municao) return { quem: q, coisa: 'municao' };
  }
  return null;
}
const levando = (p, q) => pers.some(o => o !== p && o.ia && o.ia.pedido && o.ia.pedido.quem === q);
function entregar(p, pedido) {
  const q = pedido.quem, d = distancia(p, q);
  if (d > 30) { andarPara(p, Math.sign(centro(q) - centro(p)) || 1, d > 80); return; }
  const n = pedido.coisa === 'curativo' ? passarCoisa(p, q, 'curativo') : passarMunicao(p, q, armaComSobra(p));
  p.ia.deuEm = tempo + (n ? CP.entrega.descanso * demoraAmigo(p, q) : 3); p.ia.pedido = null; p.vx = 0;
  if (n && q === pers[atual]) avisar(p.nome + (pedido.coisa === 'curativo' ? ' te deu um curativo' : ' te deu munição: +' + n));
}

// ---------- cada passo ----------
// o que da pra evitar: fogo no chao, poca de vomito e o machado que ja subiu. true = esta saindo
function desviar(p) {
  const f = p.noChao && (perigos.fogos.find(q => Math.abs(centro(p) - q.x) < 32 && Math.abs(p.y + p.h - q.y) < 12) || perigos.pocas.find(q => Math.abs(centro(p) - q.x) < 18 && Math.abs(p.y + p.h - q.y) < 6));
  if (f) { const lado = Math.sign(centro(p) - f.x) || 1; andarPara(p, terreno(p, lado) === 0 ? lado : -lado, true); return true; }
  const m = zumbis.find(z => z.v.machado && z.estado === 'preparando' && z.presa === p.id && distancia(z, p) < 60 && mesmoChao(z, p));
  return !!m && recuarDe(p, m, true);
}
function pensar(p) {
  const ia = p.ia, lista = ameacasDe(p), perto = lista[0], preso = lista.find(z => emCimaDeAlguem(z, p));
  ia.quantos = lista.length; ia.pedido = null; ia.foge = null;
  if (querSeTratar(p) && !preso) {
    if (perto && distancia(perto, p) < IA.seguro) { ia.foge = perto; return 'tratar'; }
    if (podeCurar(p) && mochilaConta(p, 'curativo') > 0) return 'tratar';
  }
  const z = escolherAlvo(p, lista);
  if (z && (preso || distancia(z, pers[atual]) < IA.ve)) { ia.zumbi = z; return 'lutar'; }
  if (podeCurar(p) && mochilaConta(p, 'curativo') > 0 && !perto) return 'tratar';   // ferida leve: cuida quando acalma
  const pedido = !perto && pedidoPara(p); if (pedido && !levando(p, pedido.quem)) { ia.pedido = pedido; return 'entregar'; }
  return 'seguir';
}
function passoCompanheiro(p, lugar, dt) {
  const ia = p.ia || (p.ia = { faz: 'seguir', t: Math.random() * IA.pensa, pausa: 0, reagiu: 0, trocaEm: 0, deuEm: 0, passo: 0, alvo: null, zumbi: null, pedido: null, foge: null, quantos: 0 });
  ia.pausa -= dt; ia.t -= dt;
  if (ocupadoIA(p) || socorrendo(p)) { ia.alvo = null; return; }
  if (desviar(p)) return;
  if (p.curando) { if (zumbis.some(z => percebeu(z) && distancia(z, p) < IA.largaCurativo && mesmoChao(z, p))) pararCurativo(p, 'perigo'); return; }
  if (ia.t <= 0) { ia.t = IA.pensa; ia.faz = pensar(p); if (ia.faz !== 'lutar') ia.alvo = ia.zumbi = null; }
  if (ia.faz === 'lutar' && ia.zumbi && ia.zumbi.estado !== 'morto' && zumbis.includes(ia.zumbi)) { lutar(p, ia.zumbi, ia.quantos, dt); return; }
  if (ia.faz === 'tratar') {
    if (ia.foge) { if (!recuarDe(p, ia.foge, false)) lutar(p, ia.foge, ia.quantos, dt); }   // encurralado: luta
    else comecarCurativo(p);
    return;
  }
  if (ia.faz === 'entregar' && ia.pedido) { entregar(p, ia.pedido); return; }
  if (!ia.quantos && kitDe(p).ARMA.tipo === 'fogo') comoSe(p, () => { if (arma.ocioso > 1) comecarRecarga(); });   // calmo: enche a arma
  if (p !== pers[atual]) seguirJogador(p, lugar, dt);
}
function passoCompanheiros(dt) {
  if (!companheiroAge()) { for (const p of pers) p.ia = null; return; }
  if (dialogo.ativo) return;
  const j = pers[atual]; j.ia = null;
  const outros = pers.filter(p => p !== j && !p.virou && !(saude[p.id] && saude[p.id].morto > 0)).sort((a, b) => distancia(a, j) - distancia(b, j));
  outros.forEach((p, lugar) => { comoSe(p, () => passoArmaDe(dt)); passoCompanheiro(p, lugar, dt); });
}
const olhandoAlvo = p => !!(p.ia && p.ia.alvo);   // mirando: nao vira pra olhar o jogador (motor/laco.js)
function estadoCompanheiros() {
  return pers.filter(p => p !== pers[atual]).map(p => { const k = kitDe(p); return { nome: p.nome, vida: vidaDe(p), estado: apuroDe(p), faz: p.ia ? p.ia.faz : 'parado', alvo: p.ia && p.ia.zumbi ? p.ia.zumbi.id : null, arma: k.arma.id, armas: k.maos.tem.slice(), itens: Object.assign({}, k.mochila.itens) }; });
}
