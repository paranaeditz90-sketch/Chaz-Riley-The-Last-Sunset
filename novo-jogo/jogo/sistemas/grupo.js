// GRUPO: cada personagem tem a propria mochila, as proprias armas e a propria municao (dados/companheiros.json, kits).
// mochila, maos, guardadas, arma e ARMA continuam sendo "os de quem esta sendo controlado": trocou de personagem, eles
// passam a apontar pro kit do outro (conferirKit). Pra usar o kit de um companheiro com as mesmas funcoes de sempre
// (atirar, equipar, mochilaCabe...), comoSe(e, funcao) poe ele no lugar por um instante.
// Aqui tambem fica a regra do fogo amigo: ninguem do grupo machuca o grupo, so quem ficou louco.

const CP = DADOS.companheiros;
const armaParada = () => ({ id: null, cartuchos: 0, reserva: null, durabilidade: null, espera: 0, bombeou: true, recarregando: false, tRecarga: 0, mostrar: 0, clarao: 0, ocioso: 0, golpe: null, golpeFim: 0,
  mira: 0, angulo: 0, segurando: false, fora: 0 });   // o que e cada um: sistemas/arma.js
const kits = {};   // id -> { mochila: { tem, itens }, maos: { tem: [ids] }, guardadas: { id: estado }, arma, ARMA }
for (const p of pers) kits[p.id] = { mochila: { tem: false, itens: {} }, maos: { tem: [] }, guardadas: {}, arma: armaParada(), ARMA: {} };

let kitAgora = null, mochila, maos, guardadas, arma, ARMA;
function usarKit(k) { kitAgora = k; ({ mochila, maos, guardadas, arma, ARMA } = k); }
usarKit(kits[pers[0].id]);
// na luta com chefe o grupo divide uma mochila so: a municao de la e contada pro grupo inteiro (sistemas/chefe_rato.js)
function kitDe(e) { return proto3dAtivo() ? proto3d.kit : chefeAtivo() ? kits[pers[0].id] : kits[e.id]; }

let lugarReal = -1;   // durante o comoSe: quem o jogador controla de verdade
const quemJoga = () => pers[lugarReal >= 0 ? lugarReal : atual];
function conferirKit() {
  if (lugarReal >= 0) return;
  const k = kitDe(pers[atual]); if (k === kitAgora) return;
  arma.segurando = false; usarKit(k);
}
// entra no lugar do companheiro e devolve a funcao que sai
function entrarComo(e) {
  const i = pers.indexOf(e); if (i === atual || lugarReal >= 0) return () => {};
  lugarReal = atual; atual = i; usarKit(kitDe(e));
  return () => { atual = lugarReal; lugarReal = -1; usarKit(kitDe(pers[atual])); };
}
function comoSe(e, fn) { const sai = entrarComo(e); try { return fn(); } finally { sai(); } }

// qual: 'fase' ou 'missao'. Chamar depois de ligar ou desligar municaoContada (a reserva sai dela)
function porKits(qual) {
  for (const p of pers) {
    const k = kits[p.id], D = CP.kits[qual][p.id];
    k.mochila.tem = D.mochila; k.mochila.itens = { curativo: D.curativos === null ? DIF().curativos : D.curativos };
    for (const id in k.guardadas) delete k.guardadas[id];
    for (const id of D.armas) { const g = k.guardadas[id] = estadoNovo(id); if (g.reserva !== null) g.reserva = Math.round(g.reserva * (D.reserva || 1)); }
    comoSe(p, () => porArmamento(D.armas, D.armas[0]));
  }
}
function guardarKits() { return JSON.stringify(kits); }
function devolverKits(texto) {
  const g = JSON.parse(texto);
  for (const id in kits) {
    const k = kits[id], a = g[id].arma;
    k.mochila.tem = g[id].mochila.tem; k.mochila.itens = g[id].mochila.itens;
    trocarLista(k.maos.tem, g[id].maos.tem);
    for (const w in k.guardadas) delete k.guardadas[w]; Object.assign(k.guardadas, g[id].guardadas);
    k.ARMA = ARMAS[a.id] || {};
    Object.assign(k.arma, armaParada(), { id: a.id, cartuchos: a.cartuchos, reserva: a.reserva, durabilidade: a.durabilidade, angulo: (k.ARMA.pose || {}).solta || 0 });
  }
  usarKit(kitAgora);   // ARMA pode ter mudado
}

// ---------- fogo amigo ----------
// O sistema de sanidade (ainda nao existe) so precisa chamar mudarSanidade(id, valor): negativa = louco, e ai os ataques
// dessa pessoa machucam o grupo. Sem isso, tiro e golpe passam direto pelos amigos.
const sanidade = {};   // id -> numero; quem nao esta aqui esta bem
function mudarSanidade(id, valor) { sanidade[id] = valor; }
function ficouLouco(id) { return (sanidade[id] || 0) < 0; }

// ---------- passar coisas de um pro outro ----------
const estadoDaArma = (k, id) => k.arma.id === id ? k.arma : k.guardadas[id];
const deFogo = k => k.maos.tem.filter(id => ARMAS[id].tipo === 'fogo');
const balasEm = (k, id) => { const g = estadoDaArma(k, id); return !g ? 0 : g.reserva === null ? Infinity : g.cartuchos + g.reserva; };
const podeReceber = e => !e.virou && !e.pego && !presoPorZumbi(e);
function amigoPerto() {   // o companheiro mais perto de quem joga, se der pra entregar algo
  const j = quemJoga(); if (chefeAtivo()) return null;
  return pers.filter(p => p !== j && podeReceber(p) && Math.abs(centro(p) - centro(j)) <= CP.dar.alcance && Math.abs(p.y + p.h - j.y - j.h) < 20)
    .sort((a, b) => Math.abs(centro(a) - centro(j)) - Math.abs(centro(b) - centro(j)))[0] || null;
}
function passarCoisa(de, para, id) {
  if (!comoSe(para, () => mochilaCabe(id)) || !mochilaGasta(de, id)) return false;
  const it = kitDe(para).mochila.itens; it[id] = (it[id] || 0) + 1;
  entregou(de, para, id); return true;
}
function passarArma(de, para, id) {   // vai com os cartuchos e a reserva dela
  const a = kitDe(de), b = kitDe(para);
  if (a.maos.tem.length < 2 || b.maos.tem.includes(id) || !comoSe(para, () => mochilaCabe(id, true))) return false;
  const g = estadoDaArma(a, id), estado = { cartuchos: g.cartuchos, reserva: g.reserva, durabilidade: g.durabilidade };
  a.maos.tem.splice(a.maos.tem.indexOf(id), 1);
  if (a.arma.id === id) comoSe(de, () => equipar(maos.tem[0]));
  delete a.guardadas[id];
  b.maos.tem.push(id); b.maos.tem.sort((x, y) => ARMAS_ORDEM.indexOf(x) - ARMAS_ORDEM.indexOf(y)); b.guardadas[id] = estado;
  entregou(de, para, id); return true;
}
// meia caixa da arma idDe vira meia caixa pra arma de quem recebe. Devolve quantas balas chegaram (0 = nao deu)
const parteDaCaixa = id => Math.max(1, Math.round(quantaMunicao(id, 'caixa') * CP.dar.parteDaCaixa));
function passarMunicao(de, para, idDe) {
  const g = estadoDaArma(kitDe(de), idDe), idPara = comoSe(para, armaDaCaixa); if (!g || !g.reserva || !idPara) return 0;
  const r = estadoDaArma(kitDe(para), idPara); if (r.reserva === null) return 0;
  const cheia = parteDaCaixa(idDe), sai = Math.min(cheia, g.reserva), chega = Math.max(1, Math.floor(parteDaCaixa(idPara) * sai / cheia));
  g.reserva -= sai; r.reserva += chega;
  entregou(de, para, 'municao'); return chega;
}
function entregou(de, para, id) {
  de.olha = Math.sign(centro(para) - centro(de)) || de.olha; para.olha = -de.olha;
  de.ajudando = tempo + 0.45;   // estica o braco (poseAgarrao, sistemas/zumbis.js)
  som('mochila', { quem: de.id }); evento('entregou', { de: de.id, para: para.id, item: id });
}
