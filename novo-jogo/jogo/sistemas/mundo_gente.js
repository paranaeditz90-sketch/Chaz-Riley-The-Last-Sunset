// MUNDO, AS PESSOAS: a cabeca e o corpo de quem mora no quarteirao (planos/mundo.md). O que cada um pode fazer, onde e a que horas esta em
// dados/mundo.json (moradores, atividades, vagas); aqui so se executa. Cada pessoa tem um plano (uma atividade com passos), uma memoria (o que
// viu, de quem gosta) e reage ao que acontece: chuva, esbarrao, conversa, infectado. Nada disso e roteiro: a ordem sai do sorteio e do que o jogador faz.
// u e prof: onde a pessoa esta no quarteirao (px a partir do comeco, e profundidade na calcada). alt: quanto esta acima do chao.
const MQ = DADOS.mundo.quadros, MN = MQ.quadros, CARA = Object.fromEntries(MQ.caras.map((c, i) => [c, i]));
const muSorteio = (a, b) => a + Math.random() * (b - a), muEscolhe = l => l[Math.floor(Math.random() * l.length)];
const muNaHora = ([a, b], h) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b);
const VEL_GENTE = 46, VEL_CORRE = 118;

// ---------- quem ----------
function novaPessoa(def, u, quatro) {
  return { id: def.id, def, quatro: !!quatro, u, prof: Math.round(muSorteio(-6, 1)), alt: 0, olha: Math.random() < .5 ? 1 : -1, vx: 0, dist: 0, quadro: 0, tRespira: Math.random() * 5, pisca: 0, tPisca: 1 + Math.random() * 4,
    pose: null, cara: null, caraT: 0, item: null, plano: null, vaga: null, papo: null, tPapo: 4 + Math.random() * 10, balao: null, some: 0, guarda: Math.random() < .55, simpatia: {}, sabe: {}, ultimas: [], pego: null, medo: 0, tomba: 0, gesto: 0 };
}
const muVisivel = q => q.some <= 0 && !q.morto;
const muControlado = q => q.quatro && pers[atual].id === q.id;
function muPessoa(id) { return mundo.gente.find(q => q.id === id); }
function muJogador() { const e = pers[atual]; return { e, u: centro(e) - MU.x0, chao: Math.abs(e.y + e.h - MU.chao) < 3 }; }

// ---------- vagas: um lugar por pessoa ----------
function muVagas(nome) { return DM.vagas[nome + ':' + mundo.tempo] || DM.vagas[nome] || []; }
// duas vagas diferentes podem ser quase no mesmo ponto (vigiar e consertar): quem chegou primeiro segura o pedaco inteiro. Porta onde se some nao conta
const MU_PERTO = 24;
function muTomado(u, menos, prof) { return mundo.gente.some(q => q !== menos && muVisivel(q) && !muControlado(q) && Math.abs((q.vaga ? q.vaga.prof : q.prof) - (prof || 0)) < 5 && (q.vaga ? !muEscura(q.vaga.u, q.vaga.prof) && Math.abs(q.vaga.u - u) < MU_PERTO : !q.vx && Math.abs(q.u - u) < MU_PERTO && !(q.prof < MU_LINHA))) || (mundo.sentado ? Math.abs(mundo.sentado.u - u) < MU_PERTO : Math.abs(muJogador().u - u) < 16 && Math.abs(pers[atual].vx) < 5); }
function muLivre(nome, i, menos) { const v = muVagas(nome)[i]; return !!v && (muEscura(v[0], v[1]) || !muTomado(v[0], menos, v[1])); }
function muReserva(q, nome) {
  const l = muVagas(nome), livres = l.map((v, i) => i).filter(i => muLivre(nome, i, q)); if (!livres.length) return null;
  const i = nome === 'ponto' || nome === 'filaCaixa' ? livres[0] : nome === 'padaria' ? Math.max(0, ...l.map((v, k) => livres.includes(k) ? 0 : k + 1)) : livres.sort((a, b) => Math.abs(l[a][0] - q.u) - Math.abs(l[b][0] - q.u))[Math.random() < .7 ? 0 : livres.length - 1], v = l[i]; if (!v) return null;   // o fim da fila esta cheio: ninguem fura
  return { nome, i, u: v[0], prof: v[1], olha: v[2], pose: v[3], assento: v[4] || 0 };
}

// ---------- o que fazer agora ----------
function muRotina(q) { return muIdade() && !q.quatro ? DM.tempos[mundo.tempo].rotinas : q.def.rotina; }
function muCabe(a) { const D = DM.atividades[a]; return !D.cap || mundo.gente.filter(q => q.plano && q.plano.nome === a && muVisivel(q)).length < D.cap; }
function muPlanejar(q) {
  const h = mundo.hora; let l = muRotina(q).filter(r => muNaHora(r.h, h) && muCabe(r.faz)); if (!l.length) l = [{ faz: muIdade() ? 'abrigo' : 'casa', peso: 1 }];
  const cobre = mundo.chuva > .3 && !q.guarda;
  const peso = r => { const p = DM.atividades[r.faz].passos[0]; let v = r.peso * (q.ultimas[0] === r.faz && !DM.atividades[r.faz].repete ? .25 : 1); if (p[0] === 'ir' || p[0] === 'fila') { const n = muVagas(p[1]); if (!n.some((x, i) => muLivre(p[1], i, q))) return 0; if (cobre && !muCoberto(n[0][0])) v *= .12; } const b = r.faz === 'consertoE' ? mundo.barr[0] : r.faz === 'consertoD' ? mundo.barr[mundo.barr.length - 1] : null; if (b) v *= 1 + (100 - b.vida) / 10; return v; };   // cerca gasta vira urgencia
  let soma = 0; const ps = l.map(r => { const v = peso(r); soma += v; return v; }); let x = Math.random() * soma, k = ps.findIndex(v => (x -= v) < 0); if (k < 0) k = 0;
  muComecar(q, l[k].faz);
}
function muComecar(q, nome) { q.plano = { nome, i: -1, t: 0, passo: null }; q.ultimas.unshift(nome); q.ultimas.length = Math.min(3, q.ultimas.length); muProximo(q); }
function muLargar(q) { q.plano = null; q.vaga = null; q.pose = null; q.assento = 0; }
function muProximo(q) {
  const P = q.plano, D = DM.atividades[P.nome]; P.i++; P.t = 0; q.pose = null;
  if (P.i >= D.passos.length) { if (D.repete && Math.random() < D.repete && muRotina(q).some(r => r.faz === P.nome && muNaHora(r.h, mundo.hora))) { P.i = 1; P.t = 0; } else { muLargar(q); return; } }
  const p = P.passo = D.passos[P.i];
  if (p[0] === 'ir') { const v = muReserva(q, p[1]); if (!v) { if (q.item === 'caixote' || q.item === 'vassoura') q.item = null; muLargar(q); return; } q.vaga = v; q.assento = 0; }
  else if (p[0] === 'fila') { const v = muReserva(q, p[1]); if (!v) { muLargar(q); return; } q.vaga = v; q.assento = 0; P.t = 0; }
  else if (p[0] === 'fica') P.t = muSorteio(p[2], p[3]);
  else if (p[0] === 'come') { P.t = muSorteio(p[1], p[2]); q.assento = 0; }
  else if (p[0] === 'item') { q.item = p[1]; if (p[1]) muSomPerto('mochila', q.u, .5); muProximo(q); }
  else if (p[0] === 'som') { muSomPerto(p[1], q.u, .8); muProximo(q); }
  else if (p[0] === 'peca') { muPorPeca(q); P.t = .9; }
  else if (p[0] === 'rega' || p[0] === 'enche') { muSomPerto('mu_agua', q.u, .8); if (p[0] === 'enche') q.item = 'baldeCheio'; muProximo(q); }
  else if (p[0] === 'dentro' || p[0] === 'casa' || p[0] === 'sai') P.t = muSorteio(p[1], p[2]);
}
// A parede dos predios fica em MU_LINHA. Ninguem passa dela a nao ser por uma porta (dados/mundo.json, portas): anda pela calcada ate a porta, entra
// de frente, e la dentro anda so ate onde a porta deixa. Antes se ia em linha reta, e a pessoa atravessava parede, pilar e banca de fruta.
const MU_LINHA = -9.6;
function muPorta(u, id) { const t = muIdade() ? 'depois' : 'antes'; return (DM.portas || []).find(p => (!p.quando || p.quando === t) && u >= p.de - .5 && u <= p.ate + .5 && (!id || !p.quem || p.quem.includes(id))) || null; }
const muEscura = (u, prof) => { if (prof >= MU_LINHA) return false; const p = muPorta(u); return !!(p && p.escuro); };
function muAndar(q, u, prof, dt, corre) {
  const la = prof < MU_LINHA, aqui = q.prof < MU_LINHA; if (!la && !aqui) return muPasso(q, u, prof, dt, corre);
  const P = muPorta(la ? u : q.u), Q = la && aqui ? muPorta(q.u) : P; if (P && Q !== P) { muAndar(q, q.u, -6, dt, corre); return false; }   // de uma porta pra outra: sai na calcada primeiro
  if (!P) { if (aqui) q.prof = -8; return muPasso(q, u, Math.max(-8, prof), dt, corre); } const e = P.entra === undefined ? (P.de + P.ate) / 2 : P.entra;
  if (la && !aqui) { if (Math.abs(q.u - e) > 1.2) muPasso(q, e, Math.max(-8, Math.min(2, q.prof)), dt, corre); else muPasso(q, e, prof, dt, corre); return Math.abs(q.u - u) < 1.2 && Math.abs(q.prof - prof) < .6; }
  if (la) return Math.abs(q.prof - prof) > .6 ? (muPasso(q, q.u, prof, dt, corre), false) : muPasso(q, u, prof, dt, corre);
  if (Math.abs(q.u - e) > 1.2) muPasso(q, e, q.prof, dt, corre); else muPasso(q, e, -6, dt, corre); return false;
}
// um passo reto ate (u, prof); devolve true quando chegou
function muPasso(q, u, prof, dt, corre) {
  const du = u - q.u, dp = prof - q.prof, v = (corre ? VEL_CORRE : VEL_GENTE * (q.def.vel || 1) * (mundo.chuva > .4 && !q.guarda ? 1.6 : 1));
  if (Math.abs(du) < 1.2 && Math.abs(dp) < .6) { q.u = u; q.prof = prof; q.vx = 0; return true; }
  const a = Math.min(Math.abs(du), v * dt); if (Math.abs(du) > .6) q.olha = Math.sign(du) || q.olha; q.u += Math.sign(du) * a; q.prof += Math.sign(dp) * Math.min(Math.abs(dp), (Math.abs(du) < 30 ? 26 : 9) * dt); q.vx = Math.sign(du) * v;
  const andou = Math.max(a, 18 * dt); q.dist += andou; const passo = corre ? 7.4 : 4.6; while (q.dist >= passo) { q.dist -= passo; q.quadro = (q.quadro + 1) % 8; } return false;
}
// tem alguem parado bem onde ele vai parar: espera a um passo dali; se nao sair, vai fazer outra coisa
const muParadoEm = (u, q, x) => mundo.gente.some(o => o !== q && o !== x && muVisivel(o) && !muControlado(o) && !o.vx && o.prof > MU_LINHA && Math.abs(o.u - u) < 20);
function muEspera(q, u, dt) {
  const d = Math.abs(q.u - u); if (d > 36 || d < 3 || !muParadoEm(u, q)) { q.esp = 0; return false; }
  if (d < 22 || muParadoEm(q.u, q)) { q.esp = 0; muLargar(q); q.descanso = 0; return true; } q.vx = 0; q.esp = (q.esp || 0) + dt; if (q.esp > 4) { q.esp = 0; muLargar(q); } return true;
}
function muPassoPlano(q, dt) {
  if (!q.plano) { q.descanso = (q.descanso === undefined ? (muParadoEm(q.u, q) ? 0 : Math.random() * 1.5) : q.descanso) - dt; q.vx = 0; if (q.descanso <= 0) { q.descanso = undefined; muPlanejar(q); } if (!q.plano && q.prof > MU_LINHA && muParadoEm(q.u, q)) { if (q.descanso === undefined) q.descanso = .5; muPasso(q, q.u + (mundo.gente.indexOf(q) % 2 ? 6 : -6), q.prof, dt); } return; }   // sem nada pra fazer e em cima de alguem: sai andando
  const P = q.plano, p = P.passo; if (!p) return;
  if ((p[0] === 'ir' || p[0] === 'fila') && !q.vaga) { muLargar(q); return; }
  if (p[0] === 'ir') { if (q.vaga.prof >= MU_LINHA && muEspera(q, q.vaga.u, dt)) return; if (muAndar(q, q.vaga.u, q.vaga.prof, dt)) { q.olha = q.vaga.olha; q.assento = q.vaga.assento; muProximo(q); } return; }
  if (p[0] === 'fila') {   // anda conforme a fila anda; na frente, quem atende entrega
    const V = muVagas(p[1]); if (q.vaga.i > 0 && muLivre(p[1], q.vaga.i - 1, q)) { const i = q.vaga.i - 1; Object.assign(q.vaga, { i, u: V[i][0], prof: V[i][1] }); } if (muEspera(q, q.vaga.u, dt) || !muAndar(q, q.vaga.u, q.vaga.prof, dt)) return; q.olha = q.vaga.olha; q.pose = 'parado'; if (q.vaga.i > 0) { P.t = 0; return; }
    const quem = mundo.gente.find(x => x.vaga && x.vaga.nome === 'atrasBalcao' && muVisivel(x) && !x.vx); P.t += dt * (quem ? 1 : .3); if (P.t > .4 && !P.pediu) { P.pediu = true; muCara(q, 'fala', .8); q.gesto = .8; q.gestoPose = 'fala'; muVoz(q); } if (P.t > 1.6 && !P.deu) { P.deu = true; if (quem) { quem.gesto = .8; quem.gestoPose = 'segura'; muCara(quem, 'feliz', 1.2); quem.olha = 1; } }
    if (P.t > 2.4) { q.item = p[2]; muSomPerto('mochila', q.u, .4); muCara(q, 'feliz', 1); P.pediu = P.deu = false; muProximo(q); } return;
  }
  q.vx = 0;
  if (p[0] === 'come') {   // sai de lado, comendo. Quem termina o pao entra na conta de quem vira
    if (!P.onde) for (let k = 0; k < 8; k++) { P.onde = q.u + (Math.random() < .5 ? 1 : -1) * muSorteio(50, 130); if (!muTomado(P.onde, q)) break; } if (!P.chegou && muParadoEm(P.onde, q) && Math.abs(P.onde - q.u) < 36) P.onde += Math.sign(P.onde - q.u) * 40; if (P.chegou || muAndar(q, P.onde, 3, dt)) { P.chegou = true; q.pose = 'segura'; q.vx = 0; } if (q.item !== 'pao') { muLargar(q); return; } P.t -= dt; if (Math.floor(P.t * 1.4) % 2 === 0 && !q.cara) muCara(q, 'fala', .5); if (P.t <= 0) { q.item = null; q.comeu = true; mundo.comeu[q.id] = true; muCara(q, 'feliz', 1.2); muProximo(q); } return;
  }
  if (p[0] === 'fica' && q.vaga && !q.assento && Math.abs(q.u - q.vaga.u) > 2) { if (!muEspera(q, q.vaga.u, dt) && q.vaga && muAndar(q, q.vaga.u, q.vaga.prof, dt)) q.olha = q.vaga.olha; return; }   // a conversa tirou do lugar: volta
  if (p[0] === 'fica') { q.pose = p[1] || (q.vaga ? q.vaga.pose : 'parado'); if (q.vaga && !q.papo) q.olha = q.vaga.olha; P.t -= dt; muBarulhinho(q, dt); if (P.t <= 0) muProximo(q); return; }
  if (p[0] === 'peca') { q.pose = 'mesa'; if (q.vaga) q.olha = q.vaga.olha; P.t -= dt; if (P.t <= 0) muProximo(q); return; }
  if (p[0] === 'casa') { if (!P.foi) { q.vaga = null; q.assento = 0; if (muAndar(q, 662, -13, dt)) { P.foi = true; q.some = P.t; q.emCasa = true; } } else { q.emCasa = false; q.item = null; muProximo(q); } return; }
  if (p[0] === 'dentro') { if (!P.foi) { P.foi = true; q.some = P.t; q.emCasa = true; } else { q.emCasa = false; muProximo(q); } return; }
  if (p[0] === 'sai') { q.vaga = null; q.assento = 0; if (!P.foi) { if (P.lado === undefined) P.lado = q.u < MU.larg / 2 ? -1 : 1; if (muAndar(q, P.lado < 0 ? -200 : MU.larg + 200, Math.min(2, q.prof), dt, q.correndo)) { P.foi = true; q.some = P.t; } } else { q.item = null; q.correndo = false; q.u = Math.random() < .5 ? -200 : MU.larg + 200; muProximo(q); } return; }
  if (p[0] === 'corre') { q.vaga = null; q.correndo = true; if (P.lado === undefined) P.lado = q.u < MU.larg / 2 ? 1 : -1; if (muAndar(q, P.lado > 0 ? MU.larg + 60 : -60, 1, dt, true)) muProximo(q); return; }
  if (p[0] === 'onibus') { muEsperarOnibus(q, dt); return; }
  if (p[0] === 'pula') { muPular(q, p[1], dt); return; }
}
// os que trabalham fazem o barulho do que fazem
function muBarulhinho(q, dt) {
  if (q.pose !== 'trabalha') return; const s = q.item === 'vassoura' ? ['mu_vassoura', .62] : q.item === 'martelo' ? ['mu_martelo', .7] : q.item === 'balde' || q.item === 'baldeCheio' ? null : null;
  const antes = Math.floor(q.tRespira / (s ? s[1] : 1)); if (s && antes !== q.batida) { q.batida = antes; muSomPerto(s[0], q.u, .7); if (q.item === 'martelo' && muIdade()) muConserta(q); }
}

// ---------- som que vem de um lugar: mais baixo quanto mais longe ----------
function muSomPerto(nome, u, vol, taxa) { const d = Math.abs(u - muJogador().u), v = (vol || 1) * Math.pow(Math.max(0, 1 - d / 460), 1.4); return v > .02 && mundo.silencio <= 0 ? tocarSom(nome, { volume: v, taxa: taxa || 1 }) : null; }
function muVoz(q, bravo) { const [s, t] = q.def.voz; muSomPerto(s, q.u, bravo ? 1 : .55, t * (bravo ? .88 : 1)); }
function muCara(q, cara, t) { q.cara = cara; q.caraT = t; }
function muBalao(q, icone, t, tom) { q.balao = { icone, t, ini: t, tom: tom || 0 }; }

// ---------- memoria: o que aconteceu, quem fez, e quem ja sabe ----------
let muFatoN = 0;
function muFato(tipo, icone, tom, quem, u) {   // quem esta perto viu; o resto so fica sabendo se alguem contar
  const f = { n: ++muFatoN, tipo, icone, tom, quem: quem || null, t: tempo }; mundo.fatos.push(f); if (mundo.fatos.length > 12) mundo.fatos.shift();
  for (const q of mundo.gente) if (muVisivel(q) && !muControlado(q) && Math.abs(q.u - u) < 170) { q.sabe[f.n] = true; if (quem && !q.quatro) q.simpatia[quem] = (q.simpatia[quem] || 0) + tom * .5; }
  return f;
}
const muGosta = (q, id) => q.simpatia[id] || 0;

// ---------- conversa: desenho no balao, cara e gesto. Nenhuma palavra ----------
const MU_OCUPADO = { atrasCaixa: 1, atrasBalcao: 1, violao: 1, abrigo: 1, portao: 1 };
function muPodePapo(q) { return muVisivel(q) && !muControlado(q) && !q.papo && !q.pego && q.medo <= 0 && !q.correndo && q.tPapo <= 0 && q.prof > MU_LINHA && !(q.vaga && MU_OCUPADO[q.vaga.nome]) && !(q.plano && q.plano.passo && ['casa', 'dentro', 'pula'].includes(q.plano.passo[0])) && (mundo.chuva < .4 || q.guarda || muCoberto(q.u)); }
function muProcurarPapo() {
  const l = mundo.gente.filter(muPodePapo);
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], d = Math.abs(a.u - b.u); if (d > 74 || d < 28 || Math.abs(a.prof - b.prof) > 12) continue;
    if (muParadoEm(a.u, a, b) || muParadoEm(b.u, b, a) || (d > 44 && muParadoEm(b.u - Math.sign(b.u - a.u) * 38, a, b))) continue;   // no meio de outra pessoa nao se para pra conversar
    if (Math.random() > (a.def.social + b.def.social) * .3) { a.tPapo = Math.max(a.tPapo, 2.5); continue; }
    const p = { a, b, vez: Math.random() < .5 ? 0 : 1, t: .35, falas: 3 + Math.floor(Math.random() * 4), fim: false }; a.papo = b.papo = p; return;
  }
}
function muAssunto(de, para) {
  const novo = mundo.fatos.filter(f => de.sabe[f.n] && !para.sabe[f.n]).pop();
  if (novo && Math.random() < .8) { para.sabe[novo.n] = true; if (novo.quem && !para.quatro) para.simpatia[novo.quem] = (para.simpatia[novo.quem] || 0) + novo.tom * .4; return [novo.icone, novo.tom, novo.quem]; }
  if (mundo.chuva > .3 && Math.random() < .5) return ['gota', -1]; const visto = mundo.fatos.filter(f => de.sabe[f.n]).pop(); if (visto && Math.random() < .3) return [visto.icone, visto.tom, visto.quem];
  return muEscolhe(DM.assuntos[muIdade() ? 'depois' : 'antes']);
}
function muPassoPapo(q, dt) {
  const p = q.papo; if (q !== p.a) return;   // um so dos dois toca a conversa
  const { a, b } = p, para = () => { a.papo = b.papo = null; a.tPapo = muSorteio(14, 34); b.tPapo = muSorteio(14, 34); a.gesto = b.gesto = 0; };
  if (!muVisivel(a) || !muVisivel(b) || a.medo > 0 || b.medo > 0 || a.pego || b.pego || muControlado(a) || muControlado(b)) { para(); return; }
  const s = Math.sign(b.u - a.u) || 1; a.olha = s; b.olha = -s; a.vx = b.vx = 0; const longe = Math.abs(b.u - a.u);
  if (longe > 44 && !a.assento) { muAndar(a, b.u - s * 38, a.prof, dt); a.olha = s; return; }
  if (longe > 44 && !b.assento) { muAndar(b, a.u + s * 38, b.prof, dt); b.olha = -s; return; }
  p.t -= dt; if (p.t > 0) return;
  if (p.falas <= 0) { if (!p.fim) { p.fim = true; p.t = 1; for (const x of [a, b]) if (Math.random() < .7) { x.gesto = 1; x.gestoPose = 'acena'; muCara(x, 'feliz', 1); } return; } para(); return; }
  const de = p.vez ? b : a, ouve = p.vez ? a : b, [ic, tom, quem] = muAssunto(de, ouve); p.vez = 1 - p.vez; p.falas--; p.t = muSorteio(1.3, 2.2);
  muBalao(de, quem ? [quem, ic] : ic, p.t + .2, tom); muCara(de, 'fala', p.t * .7); de.fala = p.t * .8; de.gesto = p.t * .8; de.gestoPose = 'fala'; muVoz(de);
  muCara(ouve, tom > 0 ? 'feliz' : tom < 0 ? (quem ? 'brava' : 'triste') : null, p.t); ouve.balao = null;
}

// ---------- domino: a partida continua de quem sentar ----------
function muPorPeca(q) {   // uma peca nova na ponta da fila. Cheia, embaralha e comeca outra
  const m = mundo.mesa; if (m.pecas.length >= 9) { m.pecas.length = 0; if (q && !muControlado(q)) { muCara(q, 'feliz', 1.4); muBalao(q, 'domino', 1.4, 1); } const outro = mundo.gente.find(x => x !== q && x.vaga && x.vaga.nome === 'domino' && x.assento); if (outro) muCara(outro, 'brava', 1.4); }
  const ponta = m.pecas.length ? m.pecas[m.pecas.length - 1][1] : Math.floor(Math.random() * 7); m.pecas.push([ponta, Math.floor(Math.random() * 7), muIdade()]); muSomPerto('mu_domino', 372, 1);
}

// ---------- o que o jogador faz com elas ----------
function muEsbarrar(dt) {
  const J = muJogador(), e = J.e; if (!J.chao || mundo.sentado) return;
  for (const q of mundo.gente) {
    q.tEsbarra = Math.max(0, (q.tEsbarra || 0) - dt); if (!muVisivel(q) || muControlado(q) || q.pego || q.prof < -8 || q.assento || q.tEsbarra > 0) continue;
    const d = q.u - J.u; if (Math.abs(d) > 15 || Math.sign(e.vx) !== Math.sign(d) || Math.abs(e.vx) < 120) continue;
    q.tEsbarra = 3; q.tomba = .5; q.tombaDir = Math.sign(e.vx); q.olha = -Math.sign(e.vx) || q.olha; e.vx *= .3; muSomPerto('empurrao', q.u, .5); muCara(q, 'susto', .6); q.irritada = .6; muFato('esbarrao', 'raiva', -1, e.id, q.u); q.simpatia[e.id] = (q.simpatia[e.id] || 0) - 1.5;
    if (q.papo) q.papo.falas = 0;
    if (q.item === 'pao') { q.item = null; mundo.caidas.push({ u: q.u, prof: 4, alt: 18, vx: Math.sign(e.vx) * 60, va: 70, cor: '#d89848', pao: true, t: 0 }); }   // o pao foi pro chao: esse ninguem come
    if (q.item === 'sacola') { q.item = null; q.catando = 1; for (let i = 0; i < 4; i++) mundo.caidas.push({ u: q.u, prof: q.prof + 2 + Math.random() * 6, alt: 18, vx: Math.sign(e.vx) * muSorteio(20, 90), va: muSorteio(40, 110), cor: muEscolhe(['#e8782c', '#c8342c', '#f2c23c']), dono: q.id, t: 0 }); }
    return;
  }
}
function muAcenar(q) {
  const e = pers[atual], g = muGosta(q, e.id); e.olha = Math.sign(q.u + MU.x0 - centro(e)) || e.olha; muGesto('estende', .7); som('voz_' + (e.id === 'lm' ? 'lm' : e.id)); q.olha = Math.sign(centro(e) - MU.x0 - q.u) || 1; q.atende = 1.6;
  if (g < -.8) { muCara(q, 'brava', 1.6); q.gesto = 1.6; q.gestoPose = 'cruza'; muBalao(q, 'raiva', 1.4, -1); muVoz(q, true); q.simpatia[e.id] = g + 1; }
  else { muCara(q, 'feliz', 1.6); q.gesto = 1.1; q.gestoPose = 'acena'; muVoz(q); if (g > 1.2) muBalao(q, 'coracao', 1.4, 1); q.simpatia[e.id] = Math.min(3, g + .4); }
}

// ---------- cada passo ----------
function muPassoGente(dt) {
  mundo.tProcura -= dt; if (mundo.tProcura <= 0) { mundo.tProcura = .5; muProcurarPapo(); }
  const J = muJogador();
  for (const q of mundo.gente) {
    if (q.morto) continue; if (muControlado(q)) { q.u = J.u; q.prof = 0; q.olha = J.e.olha; q.vaga = q.plano = q.papo = q.balao = q.item = null; q.some = 0; q.emCasa = false; continue; }
    q.tRespira += dt; q.tPapo -= dt; q.tPisca -= dt; if (q.tPisca <= 0) { q.pisca = .13; q.tPisca = 2 + Math.random() * 4; } q.pisca -= dt; if (q.caraT > 0) { q.caraT -= dt; if (q.caraT <= 0) q.cara = null; } if (q.gesto > 0) q.gesto -= dt; if (q.fala > 0) q.fala -= dt; if (q.balao && (q.balao.t -= dt) <= 0) q.balao = null;
    if (q.some > 0) { q.some -= dt; if (q.some > 0) continue; q.vx = 0; }
    if (q.tomba > 0) { q.tomba -= dt; q.u += q.tombaDir * 46 * dt * Math.max(0, q.tomba); if (q.tomba <= 0 && q.irritada) { muCara(q, 'brava', 2); muBalao(q, 'raiva', 1.8, -1); muVoz(q, true); q.olha = Math.sign(J.u - q.u) || q.olha; q.atende = q.catando ? 0 : 1.6; q.irritada = 0; } q.vx = 0; continue; }
    if (muPerigo(q, dt)) continue;           // infectado por perto (sistemas/mundo.js)
    if (q.atende > 0) { q.atende -= dt; q.vx = 0; continue; }
    if (q.catando && muCatar(q, dt)) continue;
    if (q.papo) { muPassoPapo(q, dt); continue; }
    // da passagem e olha pra quem para na frente dela
    if (!q.assento && Math.abs(J.u - q.u) < 26 && Math.abs(J.e.vx) < 20 && q.plano && q.plano.passo && q.plano.passo[0] === 'fica' && !(q.vaga && q.vaga.pose !== 'parado')) { q.olha = Math.sign(J.u - q.u) || q.olha; q.pose = 'parado'; q.plano.t -= dt; if (q.plano.t <= 0) muProximo(q); continue; }
    muPassoPlano(q, dt);
  }
}
function muCatar(q, dt) {   // as frutas que voaram no esbarrao
  const l = mundo.caidas.filter(f => f.dono === q.id && f.alt <= 0); if (!l.length) { if (!mundo.caidas.some(f => f.dono === q.id)) { q.catando = 0; q.item = 'sacola'; muCara(q, q.ajudado ? 'feliz' : 'triste', 2); if (q.ajudado) muBalao(q, 'coracao', 2, 1); q.ajudado = false; } q.vx = 0; return !!q.catando; }
  const f = l.sort((a, b) => Math.abs(a.u - q.u) - Math.abs(b.u - q.u))[0], lado = Math.sign(f.u - q.u) || 1; if (q.pegaT > 0) { q.pegaT -= dt; q.gesto = .1; q.gestoPose = 'trabalha'; if (q.pegaT <= 0) { mundo.caidas.splice(mundo.caidas.indexOf(f), 1); } return true; }
  if (Math.abs(f.u - q.u) < 16 || muAndar(q, f.u - lado * 13, Math.max(-6, Math.min(4, f.prof - 2)), dt)) { q.olha = lado; q.vx = 0; q.pegaT = .55; } return true;
}

// ---------- desenho ----------
const muImgs = {}, muEsp = {};
function muAbrirFolhas(fn) {   // as folhas so viram imagem quando se entra no modo
  const F = DADOS.mundo.folhas, ks = Object.keys(F).filter(k => !muImgs[k]); let f = ks.length; if (!f) { fn(); return; }
  for (const k of ks) { const im = new Image(); im.onload = () => { muImgs[k] = im; if (!--f) fn(); }; im.onerror = () => { console.warn('mundo: folha', k); if (!--f) fn(); }; im.src = F[k]; }
}
function muFolha(nome, vira, l, a) {   // virada: quadro por quadro, em todas as linhas
  const im = muImgs[nome]; if (!vira || !im) return im; if (muEsp[nome]) return muEsp[nome];
  const c = novoCanvas(im.width, im.height), g = c.getContext('2d'); for (let y = 0; y < im.height; y += a) for (let x = 0; x < im.width; x += l) { g.save(); g.translate(x + l, y); g.scale(-1, 1); g.drawImage(im, x, y, l, a, 0, 0, l, a); g.restore(); } return muEsp[nome] = c;
}
function muPoseDe(q) {   // qual quadro do corpo
  const t = q.tRespira, p = q.pego ? 'susto' : q.gesto > 0 && !(q.assento && q.gestoPose === 'fala') ? q.gestoPose : q.vx ? 'andar' : q.pose || (q.assento ? 'senta' : 'parado');
  if (p === 'andar') return [q.item === 'caixote' ? MN.caixa[0] : q.quadro, p]; const [i, n] = MN[p] || MN.parado, v = p === 'fala' ? 4 : p === 'acena' ? 6 : p === 'trabalha' ? 1 / .31 : p === 'senta' && q.fala > 0 ? 3 : .8;
  return [i + (n > 1 ? Math.floor(t * v) % n : 0), p];
}
function muCaraDe(q) { if (q.pego || q.medo > 0) return CARA.susto; if (q.cara === 'fala') return Math.floor(q.tRespira * 7) % 2 ? CARA.fala : CARA.neutra; if (q.cara) return CARA[q.cara]; return q.pisca > 0 ? CARA.pisca : CARA.neutra; }
function muSombra(x, y, l) { ctx.globalAlpha = .26; px(ctx, x - l, y - 1, l * 2, 2, '#140c28'); px(ctx, x - l + 3, y - 2, l * 2 - 6, 4, '#140c28'); ctx.globalAlpha = 1; }
function muDesenharPessoa(q, cx, cy) {
  const x = fino(MU.x0 + q.u - cx); if (x < -50 || x > vistaL + 50) return; const chao = fino(MU.chao + q.prof - cy), y = fino(MU.chao + q.prof - q.alt - (q.assento ? q.assento - 11 : 0) - cy), v = q.olha < 0; if (!q.assento) muSombra(x, chao, 12);
  if (q.quatro) { muDesenharQuatro(q, x, y, chao, cx, cy); return; }
  const nome = q.id + (muIdade() ? '_d' : ''), f = muFolha(nome, v, QL, QA); if (!f) return; const [i, pose] = muPoseDe(q), [dx, dy] = MQ.cabeca[i], X = x - 26 + (q.tomba > 0 ? Math.round(Math.sin(q.tomba * 12) * 2) : q.pego ? Math.floor(tempo * 22) % 2 * 2 - 1 : 0), Y = y - 62;
  if (q.prof < MU_LINHA && muEscura(q.u, q.prof)) ctx.globalAlpha = Math.max(.25, Math.round((1 - (MU_LINHA - q.prof) / 3.4) * 4) / 4);
  const esp = q.def.especie, [mx, my] = MQ.perto[esp][i], [lx, ly] = MQ.longe[esp][i], hx = X + (v ? QL - 1 - mx : mx), hy = Y + my, bx = X + (v ? QL - 1 - lx : lx), by = Y + ly;
  if (q.item && MU_ATRAS[q.item]) muItem(q.item, hx, hy, bx, by, q);
  ctx.drawImage(f, i * QL, 0, QL, QA, X, Y, QL, QA); const c = muCaraDe(q); ctx.drawImage(f, c * QL, QA * 2, QL, QA, X + dx * q.olha, Y + dy, QL, QA);
  if (q.item && !MU_ATRAS[q.item]) muItem(q.item, hx, hy, bx, by, q);
  ctx.drawImage(f, i * QL, QA, QL, QA, X, Y, QL, QA); ctx.globalAlpha = 1; if (muDeGuarda(q)) muGuardaChuva(x + q.olha * 3, Y - 4, q);
}
const muDeGuarda = q => q.guarda && mundo.chuva > .25 && !q.assento && !muIdade() && !(q.prof < -12) && !q.correndo && !muCoberto(q.u) && !q.pego;
function muGuardaChuva(x, y, q) { const c = ['#c8503f', '#3a6ab0', '#4a8a5a', '#e8b83a', '#7a5aa8'][q.id.length % 5], s = misturar(c, '#1a1030', .35); px(ctx, x, y + 2, 1, 40, '#3a3644'); for (let j = 0; j < 9; j++) { const m = Math.round(24 * Math.sqrt(1 - (9 - j) * (9 - j) / 90)); px(ctx, x - m, y - 9 + j, m * 2, 1, j > 6 ? s : c); } px(ctx, x - 24, y, 48, 1, '#1e1826'); for (const d of [-23, -12, 0, 12, 22]) px(ctx, x + d, y - 1, 1, 3, s); px(ctx, x - 14, y - 7, 12, 1, misturar(c, '#ffffff', .4)); px(ctx, x, y - 12, 1, 3, '#1e1826'); }

// ---------- o que levam na pata ----------
const MU_ATRAS = {};
function muItem(n, x, y, bx, by, q) {
  const o = q.olha, k = '#1e1826', r = (a, b, l, h, c) => px(ctx, a, b, l, h, c);
  if (n === 'sacola') { const X = x - 6, Y = y + 1; r(X + 1, Y, 1, 4, '#e6ebe8'); r(X + 9, Y, 1, 4, '#e6ebe8'); r(X, Y + 3, 12, 13, k); r(X + 1, Y + 4, 10, 11, '#e6ebe8'); r(X + 1, Y + 8, 10, 3, '#3f8f5c'); r(X + 9, Y + 4, 2, 11, '#b3bebd'); r(X + 2, Y + 1, 3, 3, '#e8782c'); r(X + 6, Y + 1, 2, 3, '#5a9a3c'); }
  else if (n === 'pao') { r(x - 4, y - 6, 9, 13, k); r(x - 3, y - 5, 7, 11, '#d9b48a'); r(x - 3, y - 5, 2, 11, '#f0d4ac'); r(x - 2, y - 10, 3, 6, '#d98f3c'); r(x + 1, y - 9, 3, 5, '#e8a850'); r(x - 2, y - 10, 1, 3, '#ffe0a0'); }
  else if (n === 'xicara') { r(x - 1, y - 6, 7, 6, k); r(x, y - 5, 5, 4, '#fffaf0'); r(x + (o > 0 ? 5 : -2), y - 5, 2, 3, '#fffaf0'); r(x, y - 5, 5, 1, '#5a3424'); const s = Math.floor(tempo * 3) % 3; r(x + 1 + s % 2, y - 9 - s, 1, 2, 'rgba(255,250,240,.6)'); }
  else if (n === 'jornal') { const X = (x + bx >> 1) - 8; r(X, y - 10, 17, 14, k); r(X + 1, y - 9, 15, 12, '#ece6d6'); r(X + 8, y - 9, 1, 12, '#b8b0a4'); for (let i = 0; i < 4; i++) { r(X + 2, y - 7 + i * 3, 5, 1, '#8a8490'); r(X + 10, y - 7 + i * 3, 5, 1, '#8a8490'); } r(X + 2, y - 8, 5, 3, '#5a5664'); }
  else if (n === 'celular') { r(x + o * 2 - 2, y - 8, 5, 8, k); r(x + o * 2 - 1, y - 7, 3, 6, '#8fd0ff'); }
  else if (n === 'marmita') { r(x - 2, y - 5, 12, 6, k); r(x - 1, y - 4, 10, 4, '#c8ccd4'); r(x, y - 5, 8, 2, '#f0ead8'); r(x + 5, y - 5, 3, 1, '#7a4a30'); }
  else if (n === 'vassoura') { const b = Math.floor(q.tRespira / .31) % 2 ? 4 : -2, X = x + o * 2; for (let j = 0; j < 30; j++) r(X + Math.round(o * (j - 8) * .28 + (j > 8 ? o * b * (j - 8) / 22 : 0)), y - 14 + j, 1, 1, j % 9 === 0 ? '#e8c890' : '#b88850'); const fx = X + Math.round(o * 6.2) + o * b; r(fx - 5, y + 14, 10, 2, '#c8402f'); for (let i = -5; i < 5; i += 2) r(fx + i, y + 16, 1, 5, i % 4 ? '#e2c060' : '#b8963c'); }
  else if (n === 'martelo') { const sobe = Math.floor(q.tRespira / .31) % 2; if (sobe) { r(x, y - 12, 1, 12, '#b88850'); r(x - 3, y - 14, 8, 4, k); r(x - 2, y - 13, 6, 2, '#a4aab4'); } else { r(o > 0 ? x : x - 10, y - 1, 10, 1, '#b88850'); r(x + o * 9 - 2, y - 4, 4, 8, k); r(x + o * 9 - 1, y - 3, 2, 6, '#a4aab4'); } }
  else if (n === 'balde' || n === 'baldeCheio') { const X = x - 6, Y = y + 3; r(X + 1, Y - 3, 1, 4, '#c8ccd4'); r(X + 11, Y - 3, 1, 4, '#c8ccd4'); r(X, Y, 13, 12, k); r(X + 1, Y + 1, 11, 10, '#6f7f8f'); r(X + 1, Y + 1, 3, 10, '#a8b8c8'); r(X + 1, Y + 1, 11, 2, n === 'baldeCheio' ? '#7fc0d8' : '#3a4450'); }
  else if (n === 'caixote') { const X = Math.round((x + bx) / 2) - 9; r(X, y - 11, 19, 14, k); r(X + 1, y - 10, 17, 12, '#b07a48'); r(X + 1, y - 10, 17, 1, '#e0ac74'); r(X + 1, y - 5, 17, 1, '#6a4428'); for (let i = 0; i < 4; i++) r(X + 2 + i * 4, y - 13, 4, 3, i % 2 ? '#c8342c' : '#5a9a3c'); }
}

// ---------- Chaz, Rilley e Frankie quando ninguem controla ----------
function muDesenharQuatro(q, x, y, chao, cx, cy) {
  const d = DEF_PERS[q.id], v = q.olha < 0;
  if (q.pose === 'violao') { muDesenharViolao(q, x, chao - 15); return; }
  if (q.assento) { muSentado(q.id, x, chao - q.assento, q.olha, q.tRespira); return; }
  const anda = !!q.vx, nome = anda ? d.andar : d.parado, i = anda ? q.quadro % d.quadrosAndar : (Math.floor(q.tRespira / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado, im = (v ? espelho : imgs)[nome]; if (!im) return; if (q.prof < MU_LINHA && muEscura(q.u, q.prof)) ctx.globalAlpha = Math.max(.25, Math.round((1 - (MU_LINHA - q.prof) / 3.4) * 4) / 4);
  ctx.drawImage(im, i * QL, 0, QL, QA, x - 26, y - 63 + (anda ? 0 : 1), QL, QA); ctx.globalAlpha = 1; if (q.item) { const hx = x + q.olha * 12, hy = y - 17; muItem(q.item, hx, hy, hx + q.olha * 4, hy, q); } if (muDeGuarda(q)) muGuardaChuva(x + q.olha * 3, y - 66, q);
}
// sentado com o proprio sprite, pelas pecas de sistemas/sentado.js. yAss: a altura do assento na tela
const muCvs = {};
function muSentado(id, x, yAss, olha, t) {
  const d = DEF_PERS[id], nome = d.parado, im = (olha < 0 ? espelho : imgs)[nome]; if (!im) return; const P = sentParams(id), A = sentAnalisar(nome, imgs[nome], P), q = (Math.floor(t / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado, cv = muCvs[id] || (muCvs[id] = novoCanvas(QL + SENT_PAD * 2, QA + SENT_PAD * 2));
  sentMontar(cv, im, q, olha, P, A, { ext: 1, sobe: 0, resp: 0 }); ctx.drawImage(cv, x - 26 - SENT_PAD, yAss - P.quadril - SENT_PAD + P.afunda);
}
// Chaz com o violao: assets/mundo/chaz_violao.png (80x72; a mureta fica na linha 55). O quadro acompanha a nota (sistemas/mundo.js, muMusica)
function muDesenharViolao(q, x, yAss) {
  const f = muImgs.chaz_violao; if (!f) return; const M = mundo.musica, i = M.estado === 'toca' ? M.bate + M.acorde * 3 : 6, desce = i % 3 === 2 && i < 6 ? 1 : 0; ctx.drawImage(f, i * 80, 0, 80, 72, x - 31, yAss - 55, 80, 72);
  ctx.drawImage(f, M.cabeca * 80, 72, 80, 72, x - 31, yAss - 55 + desce, 80, 72);
}

// ---------- baloes: desenho, nunca palavra ----------
const MU_ICONES = {
  sol: ['...y.y...', '.y.yyy.y.', '..yYYYy..', 'yyYYYYYyy', '..YYYYY..', 'yyYYYYYyy', '..yYYYy..', '.y.yyy.y.', '...y.y...'], pao: ['.........', '..oooo...', '.oOOOOoo.', 'oOoOOoOOo', 'oOOoOOoOo', 'oOOOOOOOo', '.ooooooo.', '.........', '.........'],
  bola: ['..wwwww..', '.wwkkkww.', 'wwwkkkwww', 'wkwwkwwkw', 'kkwwwwwkk', 'wkwwwwwkw', 'wwwkwkwww', '.wwkwkww.', '..wwwww..'], onibus: ['.........', 'YYYYYYYYY', 'YbbYbbYbb', 'YbbYbbYbb', 'YYYYYYYYY', 'rrrrrrrrr', 'YYYYYYYYY', '.kk...kk.', '.........'],
  dinheiro: ['.........', 'ggggggggg', 'gGGgggGGg', 'gGgGGGgGg', 'ggGGgGGgg', 'gGgGGGgGg', 'gGGgggGGg', 'ggggggggg', '.........'], domino: ['.wwwwww..', '.wkwwww..', '.wwwwkw..', '.kkkkkk..', '.wkwwkw..', '.wwkkww..', '.wkwwkw..', '.wwwwww..', '.........'],
  coracao: ['.........', '.rr...rr.', 'rRRr.rrrr', 'rRrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'], raiva: ['.r.....r.', '.rr...rr.', '..rr.rr..', '.........', '.........', '..rr.rr..', '.rr...rr.', '.r.....r.', '.........'],
  obra: ['....Y....', '...YYY...', '...YkY...', '..YYkYY..', '..YYkYY..', '.YYYYYYY.', '.YYYkYYY.', 'YYYYYYYYY', '.........'], gota: ['....b....', '....b....', '...bbb...', '..bBbbb..', '..Bbbbb..', '.bBbbbbb.', '.bBbbbbb.', '..bbbbb..', '...bbb...'],
  galinha: ['.....rr..', '.....ooY.', 'o...ooo..', 'oo.oooo..', 'ooooooo..', '.ooOOoo..', '..oooo...', '...Y.Y...', '..YY.YY..'], tomate: ['...ggg...', '..g.g.g..', '..rrrrr..', '.rRrrrrr.', '.rRrrrrr.', '.rrrrrrr.', '.rrrrrrr.', '..rrrrr..', '.........'],
  zumbi: ['.ZZZZZZZ.', 'ZZZZZZZZZ', 'ZwwZZZwwZ', 'ZwkZZZkwZ', 'ZZZZZZZZZ', 'ZZkkkkkZZ', 'ZZkwkwkZZ', '.ZZrZZZZ.', '...r.....'], prego: ['kkkkkk...', 'kaaaak...', 'kaaaak...', 'kkoOkk...', '..oO.....', '..oO..a..', '..oO..a..', '..oO.aaa.', '..oO..a..'],
  dorme: ['kkkkk....', '...kk....', '..kk.....', 'kkkkk....', '.....kkkk', '.......k.', '......k..', '.....kkkk', '.........'], nota: ['...kkkkkk', '...k....k', '...k....k', '...k....k', '...k....k', '.kkk..kkk', 'kkkk.kkkk', '.kk...kk.', '.........'],
  tiro: ['..Y...Y..', '...Y.Y..Y', 'Y..YYY.Y.', '.YYwwwYY.', '..YwwwY..', '.YYwwwYYY', 'Y..YYY...', '..Y..Y...', '.Y....Y..'], papagaio: ['..ggg....', '.gwkgY...', '.ggggYY..', '..gggY...', '..gGgg...', '..gGGgg..', '...gGGg..', '....gb...', '.....bb..'], ajuda: ['....g....', '...ggg...', '..g.g.g..', '....g....', '....g....', '.oooooo..', '.oOOOOo..', '..oOOo...', '..oooo...'],
  chaz: ['...aa.a..', '.aaaaaa..', 'aaaaaaaa.', 'aawvaawv.', 'aaaaaaaa.', '.aaakaa..', '..aaaa...', '.........', '.........'], rilley: ['v......v.', 'vv....vv.', 'vvvvvvvv.', 'vvvvvvvv.', 'vwpvvwpv.', 'vvvvvvvv.', '.vvvkvv..', '..vvvv...', '.........'], frankie: ['..oowoo..', '.ooowooo.', 'ooowwwoo.', 'oowkwkwoo', 'oowwwwwoo', 'oo.wkw.oo', '.o.....o.', '.........', '.........'],
};
const MU_COR = { y: '#f2b83c', Y: '#ffd860', o: '#c8742c', O: '#f0b060', w: '#ffffff', k: '#2a2036', b: '#4a90d8', B: '#a8d8ff', r: '#d8402f', R: '#ff9a80', g: '#4a9a4c', G: '#8ad07c', Z: '#7a9a6c', a: '#8a90a0', v: '#7c1424', p: '#8350e8' };
const MU_COR_DE = { chaz: { a: '#2830da', v: '#8350e8' }, frankie: { o: '#bd401f' } };
function muIcone(n, x, y) { const m = MU_ICONES[n] || MU_ICONES.sol, c = MU_COR_DE[n] ? Object.assign({}, MU_COR, MU_COR_DE[n]) : MU_COR; m.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (c[l[i]]) px(ctx, x + i, y + j, 1, 1, c[l[i]]); }); }
function muDesenharBalao(q, cx, cy) {
  const b = q.balao; if (!b || !muVisivel(q)) return; const ics = Array.isArray(b.icone) ? b.icone : [b.icone], w = 6 + ics.length * 11, x = fino(MU.x0 + q.u - cx) - (w >> 1) + q.olha * 8, nasce = Math.min(1, (b.ini - b.t) * 7), y = fino(MU.chao + q.prof - q.alt - (q.assento ? q.assento - 11 : 0) - cy) - 78 + Math.round((1 - nasce) * 5); if (x < -40 || x > vistaL + 40) return;
  px(ctx, x + 1, y - 1, w - 2, 17, '#2a2036'); px(ctx, x, y, w, 15, '#2a2036'); px(ctx, x + 1, y, w - 2, 15, '#fffaf0'); px(ctx, x + 1, y + 13, w - 2, 1, '#d8cfc4'); const r = q.olha > 0 ? x + 5 : x + w - 9; px(ctx, r - 1, y + 15, 6, 1, '#2a2036'); px(ctx, r, y + 15, 4, 2, '#fffaf0'); px(ctx, r, y + 17, 3, 1, '#2a2036'); px(ctx, r + (q.olha > 0 ? 0 : 2), y + 17, 1, 2, '#2a2036');
  if (nasce >= 1) ics.forEach((n, i) => muIcone(n, x + 4 + i * 11, y + 3));
}

// ---------- as falas (dados/mundo.json, falas): aprovadas pelo LM, palavra por palavra. Uma de cada vez, e nada prende quem joga ----------
function muOnde(id) {   // onde esta um dos quatro, ou null
  if (id === pers[atual].id) return muJogador().u; const e = pers.find(p => p.id === id); if (muIdade()) return e && !e.virou && !(saude[id] && saude[id].morto > 0) ? centro(e) - MU.x0 : null;
  const q = muPessoa(id); return q && muVisivel(q) ? q.u : null;
}
const MU_QUANDO = {
  tocando: () => mundo.musica.ativo && mundo.musica.estado === 'erra' && !(mundo.vizinha > 0),
  papagaio: () => !mundo.musica.comVoce && tempo - (mundo.papagaio.cantou || -99) < 25,   // se ele aprendeu inteira, "so ate a metade" nao vale
  obra: q => Math.abs(q.u - 1948) < 90, marquise: q => !!mundo.lm && Math.abs(mundo.lm.u - q.u) < 330 };
function muPodeFalar(F, J) {
  if ((F.tempo === 'antes') !== !muIdade() || tempo - (mundo.falou[F.id] === undefined ? -1e9 : mundo.falou[F.id]) < DM.falas.espera) return null;
  const m = DM.moradores.find(x => x.id === F.quem), janela = m.janela && !muIdade(), q = janela ? { u: DM.rua.predio[0] + DM.rua.janelas[1] + 17, janela: true, def: m } : muPessoa(F.quem); if (!q) return null;
  if (!janela && (!muVisivel(q) || q.papo || q.pego || q.medo > 0 || q.vx || q.tomba > 0 || q.catando || q.atende > 0 || q.alt > 0)) return null;
  const alvo = F.sobre ? muOnde(F.sobre) : J.u; if (alvo === null || Math.abs(alvo - q.u) > F.perto || Math.abs(J.u - q.u) > 190) return null;
  return !F.quando || MU_QUANDO[F.quando](q) ? { q, alvo } : null;
}
function muPassoFala(dt) {
  const f = mundo.fala; if (f) {
    f.t += dt; const q = f.q; if (!f.q.janela && (!mundo.gente.includes(q) || !muVisivel(q) || q.pego || q.medo > 0 || q.tomba > 0)) { mundo.fala = null; return; }
    if (f.t < f.fala) { f.voz -= dt; if (f.voz <= 0) { f.voz = muSorteio(.42, .7); const [s, t] = q.def.voz; muSomPerto(s, q.u, .5, t * (.94 + Math.random() * .12)); } if (!q.janela) { muCara(q, 'fala', .2); if (!q.assento) { q.gesto = .2; q.gestoPose = 'fala'; } } } if (!q.janela) { q.atende = Math.max(q.atende || 0, .3); q.balao = null; }
    if (f.t > f.dura) mundo.fala = null; return;
  }
  mundo.tFala -= dt; if (mundo.tFala > 0 || mundo.passagem) return; mundo.tFala = .4; const J = muJogador();
  for (const F of DM.falas.lista.slice().sort(() => Math.random() - .5)) { const r = muPodeFalar(F, J); if (r) { muDizer(F, r.q, r.alvo); return; } }
}
function muDizer(F, q, alvo) {
  const fala = F.texto.length / 26, dura = Math.max(3, fala + 2.2); mundo.falou[F.id] = tempo; mundo.fala = { F, q, t: 0, fala, dura, voz: 0 }; mundo.tFala = dura + DM.falas.entre;
  if (q.janela) { mundo.vizinha = mundo.vizinhaDe = dura; mundo.vizinhaRaiva = 0; } else { const pra = F.quando === 'marquise' ? mundo.lm.u : alvo; q.olha = Math.sign(pra - q.u) || q.olha; q.atende = dura; q.balao = null; }
  const s = F.sobre && !muIdade() && F.sobre !== pers[atual].id && muPessoa(F.sobre); if (s && !s.assento && !s.vx) { s.olha = Math.sign(q.u - s.u) || s.olha; s.atende = 1.4; }   // de quem falaram: olha
  evento('mundo_fala', { fala: F.id, quem: F.quem });
}
// o balao com texto: letra do jogo, em ate 3 linhas, sempre inteiro na tela e abaixo dos botoes de cima
const muLinhasDe = {};
function muQuebrar(t) {
  if (muLinhasDe[t]) return muLinhasDe[t]; const larg = s => { const m = ctx.measureText(s); return m && m.width || s.length * 4.8; }, total = larg(t), max = total < 120 ? 124 : Math.max(112, Math.min(168, total / Math.ceil(total / 160) + 16)), l = ['']; for (const w of t.split(' ')) { const k = l[l.length - 1], n = k ? k + ' ' + w : w; if (larg(n) > max && k) l.push(w); else l[l.length - 1] = n; }
  return muLinhasDe[t] = { l, w: Math.ceil(Math.max(...l.map(larg))) };
}
function muDesenharFala(cx, cy) {
  const f = mundo.fala; if (!f) return; const q = f.q; ctx.save(); ctx.font = '12px Jersey10, ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const { l, w } = muQuebrar(f.F.texto), W = w + 14, H = l.length * 12 + 9, px0 = fino(MU.x0 + q.u - cx), nasce = Math.min(1, f.t * 6), some = Math.min(1, (f.dura - f.t) * 5);
  const cabeca = q.janela ? fino(160 - cy) : fino(MU.chao + q.prof - (q.alt || 0) - (q.assento ? q.assento - 11 : 0) - cy) - 65, baixo = !!q.janela, x = Math.max(4, Math.min(vistaL - W - 4, Math.round(px0 - W / 2 + (q.olha || 1) * 14))), y = Math.round((baixo ? cabeca + 8 : Math.max(36, cabeca - 5 - H)) + (1 - nasce) * 4), r = Math.max(x + 8, Math.min(x + W - 14, Math.round(px0) - 2)), k = '#2a2036';
  ctx.globalAlpha = Math.min(nasce, some); px(ctx, x + 2, y - 1, W - 4, H + 2, k); px(ctx, x, y + 1, W, H - 2, k); px(ctx, x + 1, y, W - 2, H, k); px(ctx, x + 2, y + 1, W - 4, H - 2, '#fffaf0'); px(ctx, x + 1, y + 2, W - 2, H - 4, '#fffaf0'); px(ctx, x + 2, y + H - 3, W - 4, 2, '#d8cfc4');
  if (baixo) { px(ctx, r - 1, y - 3, 8, 3, k); px(ctx, r, y - 2, 6, 4, '#fffaf0'); px(ctx, r + 1, y - 5, 4, 3, k); px(ctx, r + 2, y - 4, 2, 3, '#fffaf0'); } else { px(ctx, r - 1, y + H, 8, 3, k); px(ctx, r, y + H - 2, 6, 4, '#fffaf0'); px(ctx, r + 1, y + H + 2, 4, 3, k); px(ctx, r + 2, y + H + 1, 2, 3, '#fffaf0'); }
  let n = Math.floor(f.t * 34); ctx.fillStyle = k; l.forEach((t, i) => { if (n > 0) ctx.fillText(t.slice(0, n), x + 7, y + 13 + i * 12); n -= t.length + 1; }); ctx.restore();
}
