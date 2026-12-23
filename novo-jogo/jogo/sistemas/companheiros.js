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
function terreno(p, lado, max) {   // o que tem no proximo passo: 0 livre, n blocos de degrau, 'parede' (max blocos ou mais) ou 'buraco'
  const pe = Math.floor((p.y + p.h - 1) / T), tx = Math.floor((lado > 0 ? p.x + p.w + 5 : p.x - 5) / T);
  max = max || 4; let n = 0; while (n < max && solido(tx, pe - n)) n++;
  return n >= max ? 'parede' : n > 0 ? n : topoChao(tx) === null ? 'buraco' : 0;
}
function andarPara(p, lado, corre, max) {   // o atrito da fisica come uns 11; pula degrau e buraco
  p.olha = lado; p.vx = lado * (corre && podeCorrer(p) ? IA.correr : IA.andar) * Math.min(1, multVel(p));
  if (!p.noChao) return;
  const c = terreno(p, lado, max), pula = typeof c === 'number' && c > 0 ? c * T + 14 : c === 'buraco' ? 66 : 0;
  if (pula) p.vy = -Math.sqrt(2 * G * FIS.multCorte * pula);
}
function recuarDe(p, z, olhando, pra) {   // anda pra longe sem cair em buraco; false = encurralado. pra: o lado ja escolhido
  const lado = pra || Math.sign(centro(p) - centro(z)) || -p.olha; if (p.noChao && (terreno(p, lado) !== 0 || perigoNaFrente(p, lado))) return false;
  p.vx = lado * (olhando || !podeCorrer(p) ? IA.andar : IA.correr) * Math.min(1, multVel(p)); p.olha = olhando ? -lado : lado;
  return true;
}
// da pra ir andando desse ponto ate o x: sobe degrau de ate 3 blocos, desce o que for. Parede ou buraco no caminho = nao
function vaiAPe(de, pes, ate) {
  let y = Math.floor((pes + 1) / T); const fim = Math.floor(ate / T), s = Math.sign(fim - Math.floor(de / T));
  for (let c = Math.floor(de / T); c !== fim;) {
    c += s; let n = 0; while (n < 4 && solido(c, y - 1)) { y--; n++; } if (n >= 4) return false;
    n = 0; while (n < 8 && !solido(c, y)) { y++; n++; } if (n >= 8) return false;
  }
  return true;
}
const alcancaAPe = (p, z) => vaiAPe(centro(p), p.y + p.h, centro(z));

// Cada um tem um lugar do lado de quem joga (ia.vaga: px, com o lado no sinal) e fica nele. So sai de novo por um motivo: quem joga se afastou de
// verdade (IA.volta de sobra), ou alguem parou em cima por um tempo (IA.aperto). Sem isso eles corrigiam a posicao a cada passo e ficavam tremendo
// um em cima do outro (video do LM, 23/12/2026; testes/testar_ia.js).
const vivoAqui = q => !q.virou && !(saude[q.id] && saude[q.id].morto > 0);
function lugaresTomados(p) {   // onde os outros estao, ou pra onde estao indo: [x, distancia que pede]
  const j = pers[atual], l = [];
  for (const q of pers) if (q !== p && q !== j && vivoAqui(q) && mesmoChao(p, q)) l.push([q.ia && q.ia.indo ? centro(j) + q.ia.vaga : centro(q), IA.espaco]);
  return mundoAtivo() ? l.concat(muParados().map(x => [x, 26])) : l;   // os moradores (sistemas/mundo.js)
}
function escolherLugar(p) {   // o lugar livre mais perto, de preferencia do lado em que ja esta: ninguem atravessa quem joga a toa
  const j = pers[atual], lado = Math.sign(centro(p) - centro(j)) || -j.olha || 1, tomados = lugaresTomados(p), D = k => IA.folga + IA.fila * k;
  for (const aperta of [1, 0.55]) for (const v of [D(0), D(1), -D(0), D(2), -D(1), D(3), -D(2), D(4), -D(3)].concat(aperta < 1 ? [30, -30] : [])) { const x = centro(j) + lado * v; if (tomados.every(([o, e]) => Math.abs(o - x) >= e * aperta) && vaiAPe(centro(j), j.y + j.h, x)) return lado * v; }   // rua cheia: aceita ficar mais junto
  return 0;
}
function sair(p, sobra) {   // sobra: tem alguem em cima, entao anda de qualquer jeito
  const ia = p.ia, v = escolherLugar(p); ia.aperto = 0; if (!v) { ia.espera = 1; return false; } const dx = centro(p) - centro(pers[atual]); ia.vaga = v; if (!sobra && Math.sign(dx) === Math.sign(v) && Math.abs(dx) <= Math.abs(v)) return false; ia.indo = true;   // ja esta perto o bastante: o lugar dele passa a ser esse, sem andar pra longe
  ia.preso = 0; ia.trocou = 0; return true; }
function chegar(p) { p.ia.indo = false; p.ia.calma = 0; p.ia.aperto = 0; }
function seguirJogador(p, dt) {
  const j = pers[atual], ia = p.ia, dx = centro(p) - centro(j), d = Math.abs(dx), anda = Math.abs(j.vx) > 20;
  // ficou muito pra tras, ou preso atras de uma parede: aparece onde o jogador pisou
  p.tPerdido = d > 300 || ia.presas > 1 || (!caixaNaTela(p.x, p.y, p.w, p.h) && d > 60) ? (p.tPerdido || 0) + dt : 0;
  if (p.tPerdido > 2.5 && j.noChao) { p.x = j.seguro.x; p.y = j.seguro.y; p.vx = p.vy = 0; p.tPerdido = 0; p.pisca = 0.5; ia.presas = 0; chegar(p); return; }
  ia.calma += dt; ia.espera -= dt;
  if (!ia.indo) {
    if (ia.espera > 0) return;
    if (d > Math.abs(ia.vaga) + IA.volta) { if (ia.calma > 0.2) sair(p); }
    else {
      const emCima = (d < 22 && !anda && mesmoChao(p, j)) || pers.some((q, i) => q !== p && q !== j && vivoAqui(q) && mesmoChao(p, q) && distancia(p, q) < 26 && !(q.ia && q.ia.indo) && ((q.ia && q.ia.faz !== 'seguir') || i < pers.indexOf(p))) || (mundoAtivo() && muParados().some(x => Math.abs(x - centro(p)) < 18));
      ia.aperto = emCima ? ia.aperto + dt : 0; if (ia.aperto > IA.aperto && ia.calma > 0.5) sair(p, true);
    }
    if (!ia.indo) return;
  }
  // quem joga virou e passou por ele: o lugar agora e do outro lado
  ia.trocou += dt; if (ia.trocou > 0.6 && Math.sign(dx) !== Math.sign(ia.vaga) && d > 30 && anda) { if (!sair(p)) { chegar(p); return; } }
  const lado = Math.sign(ia.vaga), falta = centro(j) + ia.vaga - centro(p), vai = Math.sign(falta) || 1;
  if (anda && Math.sign(dx) === lado && d < Math.abs(ia.vaga)) { chegar(p); return; }   // ja esta perto e quem joga esta andando: espera parado, a distancia se acerta sozinha
  if (Math.abs(falta) < 14 && anda && Math.sign(j.vx) === -lado) { p.olha = -lado; p.vx = j.vx - lado * 11 + falta * 2; if (terreno(p, -lado) === 0) return; }   // junto: no mesmo passo de quem joga
  if (Math.abs(falta) < 4) { chegar(p); return; }
  ia.preso = p.noChao && Math.abs(centro(p) - ia.x) < 0.1 ? ia.preso + dt : 0; ia.x = centro(p); if (ia.preso > 0.4) { ia.presas++; ia.espera = 1.5; chegar(p); return; } if (!ia.preso && Math.abs(falta) < 30) ia.presas = 0;
  if (perigoNaFrente(p, vai)) { ia.espera = 0.6; chegar(p); return; }
  andarPara(p, vai, Math.abs(falta) > 60 || (anda && Math.abs(j.vx) > FIS.velMax + 5), 5);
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
// parado na luta (ou pra se tratar) em cima de outro: da um passo pra tras, sem tirar o olho do alvo
const encostado = p => pers.find((q, i) => q !== p && vivoAqui(q) && mesmoChao(p, q) && distancia(p, q) < 20 && Math.abs(q.vx) < 10 && (q === pers[atual] || q.curando || i < pers.indexOf(p)));
function abrirEspaco(p, lado, dt) {
  const ia = p.ia; if (ia.passo > 0) { ia.passo -= dt; if (terreno(p, ia.ladoPasso) === 0) p.vx = ia.ladoPasso * IA.andar; return; }
  ia.aperto = encostado(p) ? ia.aperto + dt : 0; if (ia.aperto > IA.aperto) { ia.aperto = 0; ia.passo = 0.28; ia.ladoPasso = terreno(p, -lado) === 0 ? -lado : lado; }
}
function lutar(p, z, quantos, dt) {
  const ia = p.ia, TP = TEMPER[p.id], j = pers[atual], k = escolherArma(p, z, quantos), A = k.ARMA, d = distancia(p, z), lado = Math.sign(centro(z) - centro(p)) || p.olha;
  const demora = demoraAmigo(p, j), borda = d - (p.w + z.w) / 2, longeDemais = !emCimaDeAlguem(z, p) && Math.abs(centro(p) + lado * 10 - centro(j)) > IA.coleira;
  if (ia.alvo !== z) { ia.alvo = z; ia.reagiu = TP.reage * demora; }
  if (lado !== p.olha) { if (tempo < ia.viraEm) { ia.reagiu -= dt; return; } ia.viraEm = tempo + 0.9; }
  p.olha = lado; ia.reagiu -= dt; if (ia.reagiu > 0) return;
  const ferido = querSeTratar(p) && !emCimaDeAlguem(z, p);   // machucado nao vai pra cima: segura onde esta
  const ataca = () => { ia.pausa = TP.pausa * demora * CP.ritmo[dificuldade] * (0.8 + Math.random() * 0.5); comoSe(p, atirar); };
  if (A.tipo === 'fogo') {
    const linha = linhaLivre(p, z, A.alturaTiro || A.boca[1]), alcance = Math.min(IA.tiroAte, A.alcance * 0.85);
    if (d < TP.perto && !emCimaDeAlguem(z, p)) recuarDe(p, z, true);
    else if ((d > alcance || !linha) && !longeDemais && !ferido && !perigoNaFrente(p, lado) && alcancaAPe(p, z)) { andarPara(p, lado, d > alcance + 40); return; }
    else abrirEspaco(p, lado, dt);
    if (linha && d <= alcance && ia.pausa <= 0 && k.arma.espera <= 0 && k.arma.cartuchos > 0) ataca();
    return;
  }
  if (p.semAr || folegoDe(p) < IA.folegoMin) { if (borda < 40) recuarDe(p, z, true); return; }   // recupera o folego antes de bater de novo
  if (borda > A.alcance - 6) { if (!longeDemais && !ferido && !k.arma.golpe && !perigoNaFrente(p, lado) && alcancaAPe(p, z)) andarPara(p, lado, borda > 60); else abrirEspaco(p, lado, dt); return; }
  abrirEspaco(p, lado, dt);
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
const perigoEm = (p, x, sobra) => perigos.fogos.find(q => Math.abs(x - q.x) < 32 + sobra && Math.abs(p.y + p.h - q.y) < 12) || perigos.pocas.find(q => Math.abs(x - q.x) < 18 + sobra && Math.abs(p.y + p.h - q.y) < 6);
const perigoNaFrente = (p, lado) => p.noChao && !!perigoEm(p, centro(p) + lado * 12, 4);   // nao pisa no fogo pra chegar no alvo: espera do lado de ca
function desviar(p) {
  const f = p.noChao && perigoEm(p, centro(p), 0);
  if (f) { const lado = Math.sign(centro(p) - f.x) || 1; andarPara(p, terreno(p, lado) === 0 ? lado : -lado, true); return true; }
  const m = zumbis.find(z => z.v.machado && z.estado === 'preparando' && z.presa === p.id && distancia(z, p) < 60 && mesmoChao(z, p));
  return !!m && recuarDe(p, m, true);
}
function pensar(p) {
  const ia = p.ia, lista = ameacasDe(p), perto = lista[0], preso = lista.find(z => emCimaDeAlguem(z, p));
  ia.quantos = lista.length; ia.pedido = null; ia.foge = null;
  const lados = new Set(lista.filter(z => distancia(z, p) < 110).map(z => Math.sign(centro(z) - centro(p)))), cercado = lados.size > 1;   // um de cada lado: fugir de um e correr pro outro. Fica e luta
  if (querSeTratar(p) && !preso && !cercado) {
    if (perto && distancia(perto, p) < IA.seguro + (ia.fugia ? 60 : 0)) { if (!ia.fugia || tempo > ia.fugaAte) { ia.ladoFuga = Math.sign(centro(p) - centro(perto)) || -p.olha; ia.fugaAte = tempo + 1.2; } ia.fugia = true; ia.foge = perto; return 'tratar'; }
    ia.fugia = false; if (podeCurar(p) && mochilaConta(p, 'curativo') > 0) return 'tratar';
  }
  let z = escolherAlvo(p, lista); const antes = ia.ultimo;   // nao troca de alvo por causa de meio passo
  if (antes && lista.includes(antes) && (preso ? emCimaDeAlguem(antes, p) : distancia(antes, p) < distancia(z, p) + 36)) z = antes;
  if (z && (preso || distancia(z, pers[atual]) < IA.ve + (ia.faz === 'lutar' ? 20 : -20))) { ia.zumbi = ia.ultimo = z; return 'lutar'; }
  if (podeCurar(p) && mochilaConta(p, 'curativo') > 0 && !perto) return 'tratar';   // ferida leve: cuida quando acalma
  const pedido = !perto && pedidoPara(p); if (pedido && !levando(p, pedido.quem)) { ia.pedido = pedido; return 'entregar'; }
  return 'seguir';
}
function passoCompanheiro(p, dt) {
  const ia = p.ia || (p.ia = { faz: 'seguir', t: Math.random() * IA.pensa, pausa: 0, reagiu: 0, trocaEm: 0, deuEm: 0, passo: 0, ladoPasso: 1, fugia: false, ladoFuga: 0, fugaAte: 0, semSaida: 0, viraEm: 0, ultimo: null, vaga: IA.folga * (Math.sign(centro(p) - centro(pers[atual])) || 1), indo: false, calma: 1, aperto: 0, espera: 0, trocou: 0, preso: 0, presas: 0, x: 0, alvo: null, zumbi: null, pedido: null, foge: null, quantos: 0 });
  ia.pausa -= dt; ia.t -= dt;
  if (ocupadoIA(p) || socorrendo(p)) { ia.alvo = null; return; }
  if (desviar(p)) return;
  if (p.curando) { if (zumbis.some(z => percebeu(z) && distancia(z, p) < IA.largaCurativo && mesmoChao(z, p))) pararCurativo(p, 'perigo'); return; }
  if (ia.t <= 0) { ia.t = IA.pensa; const fazia = ia.faz; ia.faz = pensar(p); if (ia.faz !== 'lutar') ia.alvo = ia.zumbi = null; if (ia.faz !== fazia) { ia.indo = false; ia.calma = -0.3; ia.aperto = 0; } }
  if (ia.faz === 'lutar' && ia.zumbi && ia.zumbi.estado !== 'morto' && zumbis.includes(ia.zumbi)) { lutar(p, ia.zumbi, ia.quantos, dt); return; }
  if (ia.faz === 'tratar') {
    if (ia.foge) { if (tempo < ia.semSaida || !recuarDe(p, ia.foge, false, ia.ladoFuga)) { if (tempo >= ia.semSaida) ia.semSaida = tempo + 1; lutar(p, ia.foge, ia.quantos, dt); } }   // encurralado: luta (por um segundo inteiro, sem ficar na duvida)
    else if (ia.passo > 0 || encostado(p)) abrirEspaco(p, p.olha, dt);   // antes de abrir a faixa, sai de cima de quem esta ali
    else comecarCurativo(p);
    return;
  }
  if (ia.faz === 'entregar' && ia.pedido) { entregar(p, ia.pedido); return; }
  if (!ia.quantos && kitDe(p).ARMA.tipo === 'fogo') comoSe(p, () => { if (arma.ocioso > 1) comecarRecarga(); });   // calmo: enche a arma
  if (p !== pers[atual]) seguirJogador(p, dt);
}
function passoCompanheiros(dt) {
  if (!companheiroAge()) { for (const p of pers) p.ia = null; return; }
  if (dialogo.ativo) return;
  const j = pers[atual]; j.ia = null;
  const outros = pers.filter(p => p !== j && !p.virou && !(saude[p.id] && saude[p.id].morto > 0)).sort((a, b) => distancia(a, j) - distancia(b, j));
  for (const p of outros) { comoSe(p, () => passoArmaDe(dt)); passoCompanheiro(p, dt); }
}
const olhandoAlvo = p => !!(p.ia && p.ia.alvo);   // mirando: nao vira pra olhar o jogador (motor/laco.js)
function estadoCompanheiros() {
  return pers.filter(p => p !== pers[atual]).map(p => { const k = kitDe(p); return { nome: p.nome, vida: vidaDe(p), estado: apuroDe(p), faz: p.ia ? p.ia.faz : 'parado', alvo: p.ia && p.ia.zumbi ? p.ia.zumbi.id : null, arma: k.arma.id, armas: k.maos.tem.slice(), itens: Object.assign({}, k.mochila.itens) }; });
}
