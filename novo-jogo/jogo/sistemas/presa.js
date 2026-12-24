// PRESA: em quem cada infectado vai. Antes so ia em quem voce controla; agora vale o grupo inteiro (LM, 2026-12-22).
//   - escolhe por nota (distancia, quem esta ferido, quem fez barulho, quantos ja estao em cima) e fica com ela um tempo
//   - um companheiro nunca tem mais de maxAmigo infectados atras dele; quem voce controla nao tem esse limite
//   - em cima de um companheiro os relogios que matam andam mais devagar (janela): da tempo de voce chegar
// Numeros em dados/zumbis.json (presa). Na luta com chefe, nas cenas e com os companheiros desligados so existe quem voce controla.

const PR = ZD.presa;
const TRAVADO_NA_PRESA = { agarrando: 1, preparando: 1, armando: 1, investindo: 1, vomitando: 1, atirando: 1, bote: 1 };   // no meio do ataque nao muda de ideia
const vivoE = e => !e.virou && !(saude[e.id] && saude[e.id].morto > 0);
const podeSerPresa = e => vivoE(e) && !(e.livreAte > tempo);
// todo mundo que um ataque pode acertar agora (fogo, vomito)
function atacaveis() { return companheiroAge() ? pers.filter(vivoE) : [pers[atual]].filter(vivoE); }
function cacadoresDe(e, menos) {
  let n = 0;
  for (const z of zumbis) if (z !== menos && z.presa === e.id && z.estado !== 'morto' && z.estado !== 'comendo' && (z.cacando > 0 || (z.estado !== 'vagando' && z.estado !== 'investigando'))) n++;
  return n;
}
const mesmaAltura = (a, b) => Math.abs((a.y + a.h) - (b.y + b.h)) < 34;
function enxerga(z, e) {
  const dx = centro(e) - centro(z);
  return mesmaAltura(z, e) && ((Math.sign(dx) === z.olha && Math.abs(dx) < z.v.visao) || Math.abs(dx) < ZB.visaoAtras + (e.w + z.w) / 2);
}
// quanto menor, mais ele quer essa pessoa. Infinity = ja tem gente demais em cima
function notaDaPresa(z, e) {
  const s = saude[e.id], eu = e === pers[atual], n = cacadoresDe(e, z);
  if (!eu && n >= PR.maxAmigo[dificuldade]) return Infinity;
  let v = Math.abs(centro(e) - centro(z)) + (mesmaAltura(z, e) ? 0 : PR.outroNivel) + n * (eu ? PR.lotadoVoce : PR.lotadoAmigo) - (eu ? PR.voce : 0);
  if (s && (s.vida < PR.vidaExposta || sangrando(e)) || e.semAr) v -= PR.exposto;
  for (const r of ruidos) if (r.quem === e.id && tempo - r.t < PR.barulhoDura) { v -= PR.barulho * Math.min(1, r.raio / BL.referencia); break; }
  if (z.presa === e.id) v -= PR.fica;
  if (!(z.cacando > 0) && z.estado !== 'perseguindo' && !enxerga(z, e)) v += 1000;   // quem ainda nao percebeu ninguem so escolhe entre os que ve
  return v;
}
function presaDe(z, dt) {
  const j = pers[atual];
  if (!companheiroAge()) { z.presa = j.id; return j; }
  const agora = pers.find(p => p.id === z.presa);
  if (agora && TRAVADO_NA_PRESA[z.estado]) return agora;
  z.tPresa = (z.tPresa || 0) - dt;
  if (agora && podeSerPresa(agora) && z.tPresa > 0) return agora;
  z.tPresa = PR.pensa * (0.7 + Math.random() * 0.6);
  let melhor = null, mn = Infinity;
  for (const p of pers) if (podeSerPresa(p)) { const n = notaDaPresa(z, p); if (n < mn) { mn = n; melhor = p; } }
  melhor = melhor || j; z.presa = melhor.id;
  return melhor;
}

// ---------- companheiro em apuros ----------
// o = o agarrao ou o bote. Uma vez de companheiro, continua devagar mesmo que voce troque pra ele
function ritmoFatal(o, e) {
  if (e !== pers[atual] && companheiroAge()) o.amigo = true;
  return o.amigo ? PR.janela : 1;
}
const presoNoChao = z => !!z.salta && (z.salta.fase === 'preso' || z.salta.fase === 'impacto');
// o infectado que esta em cima de um amigo e que da pra alcancar com um empurrao (de preferencia o das costas)
function emCimaDoAmigo(j) {
  if (!companheiroAge()) return null;
  let melhor = null, mn = Infinity;
  for (const z of zumbis) {
    const id = z.estado === 'agarrando' ? z.alvo : presoNoChao(z) ? z.salta.vit : null;
    if (!id || id === j.id || Math.abs((z.y + z.h) - (j.y + j.h)) >= 20) continue;
    const d = Math.abs(centro(z) - centro(j)) - (z.w + j.w) / 2 - (z.porTras ? 12 : 0);
    if (d < PR.empurraAte && d < mn) { mn = d; melhor = z; }
  }
  return melhor;
}
// solta de quem ele agarrava e cambaleia pra longe
function tirarDeCima(z, lado) {
  z.estado = 'atordoado'; z.atordoado = ZB.atordoaEmpurrao; z.vx = lado * AG.empurraLonge; z.tGolpe = ZB.esperaGolpe;
  z.recuo = 1; z.porTras = false; z.bote = 0; z.morde = 0;
}
// derrubado, mas sobrou gente de menos em cima: levanta e volta a lutar
function levantarDoChao(e, g, por) {
  g.devorando = null; g.t = Math.min(g.t, g.dur - 1.4); g.tDois = tempo;
  evento('salvo_do_chao', { quem: e.id, por });
}
// como esta cada companheiro, pra tela (motor/hud_grupo.js) e pros testes
function apuroDe(e) {
  const s = saude[e.id];
  if (e.virou || (s && s.morto > 0)) return 'morto';
  if ((s && s.agarrado) || e.pego) return 'agarrado';
  if (!s) return 'bem';
  if (e.curando) return 'curando';
  if (sangrando(e)) return 'sangrando';
  return s.vida < 40 ? 'fraco' : s.feridas.some(f => !f.curativo) ? 'ferido' : 'bem';
}
// fase de teste: quem morreu volta do seu lado, e por um instante ninguem o persegue
function voltarPerto(e) {
  const j = pers[atual]; if (e === j || missaoAtiva() || !companheiroAge() || !vivoE(j)) return;
  e.x = j.seguro.x; e.y = j.seguro.y; e.seguro = { x: e.x, y: e.y }; e.livreAte = tempo + PR.folgaVolta;
}
