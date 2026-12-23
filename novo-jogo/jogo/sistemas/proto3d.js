// SITIO 3D: o prototipo jogavel do "2D em 3D" (pedido do LM; planos/prototipo_3d.md). O sitio da Cena 9 com andar livre, 3 anos depois: o LM
// esperando a estrada no telhado, desce, e um infectado vem mancando. Primeira pessoa ou visto de cima inclinado, no mesmo mundo.
// Quem desenha e o palco (sistemas/palco.js) pela placa de video (motor/placa3d.js); sem placa o modo nao abre, avisa. Os numeros estao em
// dados/proto3d.json, quem anda em proto3d_gente.js, as folhas em proto3d_folhas.js. Nenhuma fala: texto na tela so de botao.
const P3 = DADOS.proto3d;
var proto3d = null;   // o que esta rolando (null fora do modo). var: outros arquivos perguntam antes desta linha rodar
function proto3dAtivo() { return !!proto3d; }
const el3 = n => el('p3' + n);

// ---------- entrar e sair ----------
function comecarProto3d(op) {
  sairMissao(); naHistoria = false; fecharInicio(); if (cena.ativa) sairDaCena(false);
  opProto3d = op || {}; comecarCena('proto3d');
}
let opProto3d = {};   // {semPlaca: true}: so pros testes, roda as contas sem desenhar pela placa
function semWebgl2() { placa3d(); return !placaUnica; }   // placa3d() tambem devolve null enquanto os programas compilam; isso aqui e so "este navegador nao tem"
function avisoProto3d(sim) { el3('nao').hidden = !sim; }
clique('btSitio3d', () => { if (semWebgl2()) avisoProto3d(true); else sairCom(comecarProto3d); });
clique('p3naoVoltar', () => { avisoProto3d(false); if (proto3d) sairProto3d(); });
function sairProto3d() { if (cena.ativa && cena.id === 'proto3d') sairDaCena(false); else limparPalco(); abrirInicio(); }
function acaoProto3d(p) {
  if (p.acao !== 'proto3d') return false;
  cena.esperando = { tipo: 'jogavel' }; const P = palcoDoJogo(); if (!P) return true;
  P.rodar(roteiroProto3d).catch(e => { console.error(e); sairProto3d(); }); return true;
}
// a mochila do LM neste modo: ele nao esta no elenco da fase de teste, entao tem a dele aqui (sistemas/grupo.js pergunta em kitDe)
function kitProto3d() {
  const k = { mochila: { tem: true, itens: Object.assign({}, P3.mochila) }, maos: { tem: [] }, guardadas: {}, arma: armaParada(), ARMA: {} };
  return k;
}
function novoProto3d(P, S) {
  const c = P3.comeco, E = { P, S, lm: null, amigos: [], infectados: [], gotas: [], rastro: [], nasceram: 0, abatidos: 0, tProximo: 1e9, vida: P3.vida, dorT: 0, curva: 0, caiu: 0, kit: kitProto3d(), portas: { portaA: 1, portaC: 1, armario: 0 }, pegou: {}, soltos: [], carro: null,
    yaw: c.olha, pit: -0.02, yawA: c.olha, pitA: -0.02, k: 0, vista: 0, de: null, stick: [0, 0], tecla: {}, armaK: 0, tTiro: 9, espera: 0, coice: 0, recarga: null, alcanca: 0, depois: null, balanco: 0, intro: 0, lugar: null, sway: 0,
    toca: (s, volume = 1, taxa = 1, atraso = 0) => { tocarSom(s, { volume, taxa, atraso }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); } };
  return E;
}
async function roteiroProto3d(P, liga) {
  const E = proto3d = novoProto3d(P, null), semPlaca = !!opProto3d.semPlaca; P.aoParar = limpaProto3d; P.vigia = null; P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe();
  conferirKit(); porArmamento(['escopeta'], 'escopeta'); arma.cartuchos = P3.arma.cartuchos; arma.reserva = P3.arma.reserva;
  document.body.classList.add('noProto'); el3('').hidden = false; el3('carrega').hidden = false; el3('jogo').hidden = true; prepararHud3d();
  await P.traz(P3.folhas); await P.traz(DADOS.costas); await P.traz(DADOS.cena9, ['lmSentaCostas']);
  for (const q of ['chaz', 'rilley', 'frankie']) P.doJogo(q + 'Parado', q + 'Andar', q + 'Correr'); P.doJogo('lmAgacha', 'lmTombo');
  await P.fatias(() => adiantarSitio9(performance.now() + 24)); folhasDoLm3d(P); await P.fatias(() => true); folhasDoInfectado3d(P); folhasPequenas3d(P);
  const S = E.S = P.sitio9; S.zera(); Object.assign(S, { dia: P3.dia, tv: 0, bilhete: false, semPrato: true, portaA: 1, portaC: 1, semCarro: true });
  if (!semPlaca) { const t0 = performance.now(); await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 25000) { avisoProto3d(true); throw 'fim'; } return false; }); }
  P.lugar = lugarProto3d(E); recomeca3d(E, true); P.aoPisar = pisa3d; ligaEntrada3d(true); el3('carrega').hidden = true; P.escuro = 1; liga();
  await P.ate(dt => { passoProto3d(E, dt); return false; });
}
function limpaProto3d() {
  const E = proto3d; if (!E) return; proto3d = null; ligaEntrada3d(false); fecharPaineis(); conferirKit(); if (toastEl) toastEl.classList.remove('on');
  document.body.classList.remove('noProto'); el3('').hidden = true; E.P.aoPisar = null; if (E.S) E.S.zera();
}
// poe todo mundo no lugar. abertura: o LM no telhado, como a Cena 9 deixou ele
function recomeca3d(E, abertura) {
  const P = E.P, c = P3.comeco, x = c.x, z = c.z; Object.assign(E, { infectados: [], gotas: [], rastro: [], vida: P3.vida, dorT: 0, curva: 0, caiu: 0, recarga: null, alcanca: 0, depois: null, tTiro: 9, espera: 0, yaw: c.olha, yawA: c.olha, pit: -0.02, pitA: -0.02, armaK: 0, tProximo: P3.infectado.primeiro, nasceram: 0, intro: abertura ? 0.001 : 0 });
  P.trem = 0; P.escuroAlvo = 0; P.dor = [0, 0]; for (let i = 6; i >= 0; i--) E.rastro.push({ x: x + 0.2 * i, z: z + 0.45 * i });
  const lm = E.lm = P.ator('lm', { x, z, rumo: c.olha, corre: false }); lm.gesto = () => poseLm3d(E); lm.extra = a => { if (E.intro && E.intro < 4.6) P.poe('escPeTras', 0, a.x, a.y - 4 * P.PXU, a.z, 100 * P.PXU, { sombra: 0, alfa: a.alfa, frente: -0.05 }); };
  E.amigos = P3.amigos.map(([id, ax, az]) => P.ator(id, { x: ax, z: az, rumo: c.olha, costas: id + 'Costas' })); E.esperam = true;
  E.S.galinhas = [{ x: -3.2, z: -4.4, v: 0 }, { x: 0.4, z: -9.6, v: 0 }, { x: 10.6, z: -4.2, v: 0 }, { x: 13.4, z: -3.4, v: 0 }]; el3('jogo').hidden = abertura; pintaHud3d(E, true);
}
function pisa3d(a) { const E = proto3d; if (!E || E.intro) return; const dentro = naCasa3d(a.x, a.z) || (a.z > -1.7 && a.z < 0.2 && Math.abs(a.x) < 9); E.toca(dentro ? 'passo_madeira' : 'passo_terra', (a.id === 'lm' ? 1.2 : 0.7) / (1 + longe3d(a, E.lm) * 0.18)); }

// ---------- o lugar: o sitio de sempre, mais o que e deste modo ----------
function lugarProto3d(E) {
  const { P, S } = E, L = Object.create(S), VERM = P.textura(40, 40, r => { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const a = Math.atan2(y - 20, x - 20), d = Math.hypot(x - 20, y - 20) / (15 + 3 * Math.sin(a * 3 + 1) + 2 * Math.sin(a * 7)); if (d < 1) r(x, 40 - y, 1, 1, d > 0.86 ? '#5c0a0e' : hash(x >> 1, y >> 1, 4) > 0.8 ? '#a8161c' : '#8a1015'); } });
  L.coisas = () => { S.coisas(); for (const z of E.infectados) if (z.poca) { const r = 0.95 * Math.sqrt(z.poca), l = S.luz(z.x, 0.1, z.z), y = 0.02 + z.n % 5 * 0.002; P.chapa([z.x - r, y, z.z + r * 0.8], [r * 2, 0, 0], [0, 0, -r * 1.6], VERM, { m: [l[0], l[1], l[2]] }); } };
  L.figuras = () => { S.figuras(); figuras3d(E); };
  L.passo = dt => S.passo(dt); return L;
}
// manda todas as folhas pra placa de uma vez, com a tela ainda preta: senao cada desenho novo (o primeiro tiro, o primeiro infectado) daria um engasgo
function aquece3d(E) { E.quente3 = true; const G = placaUnica, A = E.P.A; if (!G || opProto3d.semPlaca) return; for (const n in A) if (/^(p3|lmFp|lmCostasArma|lmSentaCostas|lmAgacha|lmTombo|esc(Pe)?Tras|(chaz|rilley|frankie)(Costas|Parado|Andar|Correr))/.test(n)) for (const d of [A[n].d, A[n].v]) if (d) G.boneco(d, A[n].w, A[n].h, 0, 1, -99, -99, 1, 1, 0, ZERO3D, ZERO3D, 1, 0, ZERO3D, 0, 0, 0, 0); }
function figuras3d(E) {
  const P = E.P, U = P.PXU; if (!E.quente3) aquece3d(E);
  for (const z of E.infectados) {
    const l = Math.sin(Math.atan2(E.lm.x - z.x, E.lm.z - z.z) - P.C.a); if (!z.morto && Math.abs(l) > 0.12) z.vira = l < 0; const o = { flip: z.vira, sombra: 0.5 };
    if (z.morto && z.tEst > 0.12) { const A = P.A['p3Chao' + z.cab]; P.poe('p3Chao' + z.cab, z.tEst < 0.3 ? 4 : 5, z.x, -A.pe * U, z.z, 64 * U, Object.assign(o, { sombra: 0.8, piso: 0 })); continue; }
    const q = z.morto || z.estado === 'tonto' ? 19 : z.estado === 'arma' ? 16 + (P.T * 22 | 0) % 2 : z.estado === 'bote' ? 18 : (z.segue ? 8 : 0) + (z.anda ? z.ciclo | 0 : 3) % 8;
    P.poe('p3Zumbi' + z.cab, q, z.x, -2 * U - (z.anda && z.ciclo % 4 < 2 ? U : 0), z.z, 72 * U, Object.assign(o, { piso: 0 }));
  }
  for (const g of E.gotas) if (E.k > 0.5 || Math.hypot(g.x - P.cam.x, g.z - P.cam.z) > 1.4) P.poe(g.folha, g.q, g.x, g.y, g.z, (g.folha === 'p3Po' ? 4 : 3) * U * (g.tam || 1.2), { meio: 1, sombra: 0 });
  for (const i of E.soltos) P.poe('p3_' + i.id, 0, i.x, 0, i.z, 12 * U, { sombra: 0.18 });
  if (!E.pegou.mesa) P.poe('p3_comida', 0, 5.2, K9.mesa[4], 3.5, 12 * U, { sombra: 0 });
  if (E.S.armario > 0.6 && !E.pegou.armario) P.poe('p3_municao', 0, 1.55, 0.95, 5.66, 12 * U, { sombra: 0, frente: 0.05 });
  if (E.lugar && !E.intro) P.poe('p3Seta', 0, E.lugar.x, E.lugar.y + 0.32 + Math.sin(P.T * 5) * 0.04, E.lugar.z, 7 * U * Math.min(1, Math.hypot(E.lugar.x - P.cam.x, E.lugar.y - P.cam.y, E.lugar.z - P.cam.z) * 0.244), { meio: 1, sombra: 0, brilha: 1, frente: 0.3 });
  if (E.tTiro < 0.09) { const y = E.k < 0.5 ? E.lm.y + 1.12 : 0.95, a = E.k < 0.5 ? E.yaw : E.lm.rumo, d = E.k < 0.5 ? 1.1 : 0.85; P.brilho(E.lm.x + Math.sin(a) * d, y, E.lm.z + Math.cos(a) * d, E.k < 0.5 ? 0.6 : 0.7, [1.1, 0.75, 0.35], E.k < 0.5 ? 0.3 : 0.5); }
  armaFp3d(E);
}

// ---------- o LM visto de cima ----------
function poseLm3d(E) {
  const lm = E.lm, P = E.P, r = lm.rumo - P.C.a, f = Math.cos(r), l = Math.sin(r), t = E.tTiro, anda = lm.vel > 0.12;
  if (E.intro) return ['lmSentaCostas', (P.T / 1.5 | 0) % 2, false];
  if (f > 0.72) lm.tras = true; else if (f < 0.5) lm.tras = false; if (Math.abs(l) > 0.15) lm.vira = l < 0; const v = lm.vira;
  if (E.caiu) return ['lmTombo', Math.min(3, E.caiu * 9 | 0), v];
  if (E.alcanca > 0) return ['lmAgacha', E.alcanca > 0.42 || E.alcanca < 0.12 ? 0 : 1, v];
  if (lm.tras) return ['lmCostasArma', t < 0.1 ? 10 : t < 0.32 ? 9 : t < 0.58 ? 11 : anda ? 1 + (lm.dist / (lm.corre ? 0.3 : 0.17) | 0) % 8 : t < 1.4 ? 9 : 0, false];
  if (t < 0.58 || (t < 1.4 && !anda && !E.recarga)) { const g = E.alvoTela || 0, m = g < -22 ? 0 : g < -8 ? 1 : g < 8 ? 2 : g < 22 ? 3 : 4; return ['p3Mira', m * 3 + (t < 0.1 ? 1 : t > 0.32 && t < 0.58 ? 2 : 0), v]; }
  if (E.recarga && !anda) return ['p3Recarga', E.recarga.fase !== 'poe' ? 3 : E.recarga.t < 0.12 ? 0 : E.recarga.t < 0.26 ? 1 : E.recarga.t < 0.42 ? 2 : 3, v];
  return anda ? (lm.corre ? ['p3Corre', lm.dist / 0.3 | 0, v] : ['p3Anda', lm.dist / 0.15 | 0, v]) : ['p3Para', P.T / 0.14 | 0, v];
}
// ---------- as patas em primeira pessoa ----------
// 2 pixels da tela por pixel de arte. Balanca com o passo e fica um tiquinho pra tras quando a cabeca vira
const ZERO3D = [0, 0, 0];
function quadroFp3d(E) {
  const t = E.tTiro, R = E.recarga;
  if (E.alcanca > 0) return ['lmFpRecarga', E.alcanca > 0.44 ? 5 : E.alcanca > 0.2 ? 6 : 7];
  if (t < 0.62) return ['lmFpTiro', t < 0.055 ? 1 : t < 0.12 ? 2 : t < 0.22 ? 3 : t < 0.34 ? 0 : t < 0.41 ? 4 : t < 0.52 ? 5 : 6];
  if (R) { const k = R.t / P3.arma.cartucho; return ['lmFpRecarga', R.fase !== 'poe' ? 0 : k < 0.25 ? 1 : k < 0.48 ? 2 : k < 0.7 ? 3 : 4]; }
  return ['lmFpTiro', E.lm.corre && E.lm.vel > 2.6 && t > 0.9 ? 7 : 0];
}
function armaFp3d(E) {
  if (E.armaK < 0.02 || !placaUnica) return; const P = E.P, G = placaUnica, lm = E.lm, [n, q] = quadroFp3d(E), A = P.A[n]; if (!A) return;
  const v = Math.min(1, lm.vel / P3.andar), c = lm.dist * (lm.corre ? 2.1 : 2.75), bx = Math.sin(c) * (lm.corre ? 6 : 2.6) * v - E.sway * 9, by = Math.abs(Math.cos(c)) * (lm.corre ? 4.5 : 2.2) * v + (1 - v) * (0.8 + 0.8 * Math.sin(P.T * 1.7)), baixo = 135 + Math.min(226, alturaCss() / P.zoom / 2) / 2, desce = (1 - E.armaK) * (1 - E.armaK) * 80;
  const fogo = E.tTiro < 0.12, l = P.lugar.luz(lm.x, lm.y + 1, lm.z), m = fogo ? [0.86, 0.78, 0.72] : [Math.min(0.92, l[0] * 0.8), Math.min(0.9, l[1] * 0.8), Math.min(0.9, l[2] * 0.8)];   // sem estourar o metal: a cor da folha e a do LM
  P.depois(0.0001, () => G.boneco(A.d, A.w, A.h, (q % A.n) * A.fw, A.fw, (Math.round(bx) + 5) * 2, Math.round(baixo - 270 + Math.round(by + desce + 5) * 2), 2, 0.05, A.h, m, ZERO3D, 1, 0, ZERO3D, 0, 0, 0, 0));
}

// ---------- a escopeta ----------
function atirarProto3d() {
  const E = proto3d, A = P3.arma, lm = E && E.lm; if (!E || E.intro || E.caiu || E.espera > 0 || E.alcanca > 0 || mochilaAberta || (E.k > 0.02 && E.k < 0.98)) return false;
  if (arma.cartuchos < 1) { if (arma.reserva > 0) recarregarProto3d(); else E.toca('sem_municao'); E.espera = 0.3; return false; }
  E.recarga = null; arma.cartuchos--; E.tTiro = 0; E.espera = ARMAS.escopeta.cadencia; E.P.trem = E.k < 0.5 ? 3.5 : 2.2; E.P.escuro = -0.07; E.toca('tiro'); E.toca('bomba', 0.8, 1, 0.33); E.toca('capsula', 0.8, 1, 0.78);
  const cima = E.k > 0.5, vivos = E.infectados.filter(z => !z.morto).map(z => { const dx = z.x - lm.x, dz = z.z - lm.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), b = cima ? lm.rumo : E.yaw; return { z, d, a, da: Math.atan2(Math.sin(a - b), Math.cos(a - b)) }; }).filter(q => q.d < A.alcance && !tapado3d(E, lm.x, lm.z, q.z.x, q.z.z)).sort((a, b) => a.d - b.d);
  let yaw = cima ? lm.rumo : E.yaw, pit = cima ? -0.02 : E.pit; const alvo = vivos.find(q => Math.abs(q.da) < (cima ? 1.15 : 0.075 + 0.35 / q.d));   // a mira ajuda um pouco: o dedo na tela nao e um mouse
  E.alvoTela = 0; if (alvo) { yaw += alvo.da * (cima ? 1 : 0.65); if (cima) { lm.rumo = yaw; const p = E.P.proj(lm.x, 0.8, lm.z), q = E.P.proj(alvo.z.x, 0.8, alvo.z.z); E.alvoTela = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0]) + 1) * 57.3; } }
  if (!cima) E.coice = 0.075;
  const dano = new Map(); let po = 0;
  for (let i = 0; i < ARMAS.escopeta.chumbos; i++) {
    const a = yaw + (Math.random() + Math.random() - 1) * 0.07, b = pit + (Math.random() + Math.random() - 1) * 0.05, y0 = cima ? 0.8 : P3.olho, bateu = vivos.find(q => { const e = Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a)), h = y0 + Math.tan(b) * q.d; return Math.abs(e) * q.d < 0.36 && h > 0 && h < 1.8; });
    if (bateu) { dano.set(bateu.z, (dano.get(bateu.z) || 0) + (bateu.d < A.perto ? 2 : 1)); continue; }
    if (po++ < 4) for (let d = 0.6; d < A.alcance; d += 0.15) { const x = lm.x + Math.sin(a) * d, z = lm.z + Math.cos(a) * d, y = y0 + Math.tan(b) * d; if (y > 0.04 && !(y < 2.9 && CAIXAS3D.some((c, j) => j < 10 && x > c[0] && x < c[2] && z > c[1] && z < c[3]))) continue; for (let n = 0; n < 3; n++) E.gotas.push({ x, y: Math.max(0.05, y), z, vx: (Math.random() - 0.5) * 1.2, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 1.2, q: n % 2, t: 0, folha: 'p3Po', tam: 1.5 }); break; }
  }
  for (const [z, n] of dano) acertaInfectado3d(E, z, n, Math.sin(yaw), Math.cos(yaw)); if (!dano.size) E.toca('chumbo_parede', 0.8, 1, 0.05);
  if (E.tProximo < 1e8) E.tProximo = Math.min(E.tProximo, P3.infectado.proximo[1]); evento('proto3d_tiro', { acertou: dano.size, cartuchos: arma.cartuchos }); pintaHud3d(E); return true;
}
function recarregarProto3d() {
  const E = proto3d; if (!E || E.recarga || E.intro || E.caiu || E.espera > 0 || E.alcanca > 0 || arma.reserva < 1 || arma.cartuchos >= ARMAS.escopeta.cartuchos) return false;
  E.recarga = { fase: 'abre', t: 0, pos: false }; return true;
}
function passoRecarga3d(E, dt) {
  const R = E.recarga, A = P3.arma; if (!R) return; R.t += dt;
  if (R.fase === 'abre') { if (R.t > A.abre) { R.fase = 'poe'; R.t = 0; } }
  else if (R.fase === 'poe') { if (!R.pos && R.t > A.cartucho * 0.5) { R.pos = true; arma.cartuchos++; arma.reserva--; E.toca('recarga'); pintaHud3d(E); } if (R.t > A.cartucho) { R.t = 0; R.pos = false; if (arma.reserva < 1 || arma.cartuchos >= ARMAS.escopeta.cartuchos) R.fase = 'fecha'; } }
  else if (R.t > A.fecha) E.recarga = null;
}

// ---------- o que da pra mexer ----------
const LUGARES3D = [
  ...PORTAS3D.map(p => ({ id: p.id, x: p.x, y: 1.35, z: 0.1, perto: 1.7, texto: E => (E.portas[p.id] ? 'Fechar porta' : 'Abrir porta'), fazer: E => { if (E.portas[p.id] && [E.lm, ...E.amigos, ...E.infectados.filter(z => !z.morto)].some(a => a.x > p.x0 - 0.3 && a.x < p.x1 + 0.3 && a.z > -0.4 && a.z < 0.6)) return; E.portas[p.id] = E.portas[p.id] ? 0 : 1; E.toca('porta_range', 1.1); } })),
  { id: 'armario', x: 1.7, y: 1.75, z: 5.6, perto: 1.8, texto: E => (!E.portas.armario ? 'Abrir o armário' : E.pegou.armario ? '' : 'Pegar cartuchos'), fazer: E => { if (!E.portas.armario) { E.portas.armario = 1; E.toca('armario_range', 1.2); return; } E.pegou.armario = true; arma.reserva += P3.acha.cartuchos; E.toca('mochila'); avisar('Cartuchos: +' + P3.acha.cartuchos); } },
  { id: 'mesa', x: 5.2, y: 1.2, z: 3.5, perto: 1.7, texto: E => (E.pegou.mesa ? '' : 'Pegar lata de comida'), fazer: E => { if (!mochilaDa('comida')) { avisar('Sem espaço'); return; } E.pegou.mesa = true; E.toca('mochila'); avisar('Lata de comida: +1'); } },
  { id: 'ninho', x: 13.9, y: 1.1, z: -2.25, perto: 1.9, texto: () => 'Mexer no ninho', fazer: E => { E.toca('galinha', 1.6); avisar('Vazio'); const g = E.S.galinhas[3]; g.x = 13.4; g.z = -2.6; g.v = Math.random() < 0.5 ? -2.4 : 2.4; g.ate = g.x + g.v * 1.3; } },
];
function acharLugar3d(E) {
  if (E.alcanca > 0 || E.caiu || E.intro) return null; const lm = E.lm; let melhor = null, n = 9;
  const soltos = E.soltos.map(i => ({ id: 'solto', x: i.x, y: 0.45, z: i.z, perto: 1.4, texto: () => 'Pegar ' + MOCHILA_ITENS[i.id].nome.toLowerCase(), fazer: () => { if (!mochilaDa(i.id)) { avisar('Sem espaço'); return; } E.soltos.splice(E.soltos.indexOf(i), 1); E.toca('mochila'); } }));
  for (const l of [...LUGARES3D, ...soltos]) { const d = Math.hypot(l.x - lm.x, l.z - lm.z); if (d > l.perto || !l.texto(E)) continue; const a = Math.atan2(l.x - lm.x, l.z - lm.z) - (E.k < 0.5 ? E.yaw : lm.rumo), frente = Math.cos(a); if (E.k < 0.5 && frente < 0.45 && d > 0.5) continue; const nota = d - frente * 0.8; if (nota < n) { n = nota; melhor = l; } }
  return melhor;
}
function agirProto3d() {
  const E = proto3d, l = E && E.lugar; if (!l || E.alcanca > 0) return false;
  E.recarga = null; E.alcanca = 0.62; E.depois = { t: 0.3, f: () => l.fazer(E) }; if (E.k > 0.5) E.lm.rumo = Math.atan2(l.x - E.lm.x, l.z - E.lm.z); return true;
}
// a mochila de sempre (motor/interface.js) chama estes dois quando o modo esta aberto
function usarNoProto3d(id) {
  const E = proto3d, n = P3.cura[id]; if (!n || E.alcanca > 0) return false; if (E.vida >= P3.vida) { avisar('Nenhuma ferida pra tratar'); return false; }
  mochila.itens[id]--; E.alcanca = 0.62; E.toca(id === 'curativo' ? 'pano' : 'mochila', 1.2); E.vida = Math.min(P3.vida, E.vida + n); pintaHud3d(E); return true;
}
function largarNoProto3d(id, ehArma) {
  const E = proto3d; if (ehArma) { avisar('Não dá pra ficar sem arma nenhuma'); return false; } if (!(mochila.itens[id] > 0)) return false; mochila.itens[id]--;
  const a = E.k < 0.5 ? E.yaw : E.lm.rumo, x = E.lm.x + Math.sin(a) * 0.8, z = E.lm.z + Math.cos(a) * 0.8, livre = !bate3d(E, x, z, 0.15); E.soltos.push({ id, x: livre ? x : E.lm.x, z: livre ? z : E.lm.z }); E.toca('mochila'); return true;
}

// ---------- trocar de visao ----------
function trocarVista3d() { const E = proto3d; if (!E || E.intro || E.caiu) return; E.vista = E.vista ? 0 : 1; E.de = [E.k, E.yaw, 0]; if (!E.vista) { E.yawA = E.yaw + Math.atan2(Math.sin(E.lm.rumo - E.yaw), Math.cos(E.lm.rumo - E.yaw)); E.pitA = -0.02; } E.toca('pano', 0.5, 1.3); pintaHud3d(E, true); }
function camera3d(E) {
  const P = E.P, lm = E.lm, { mix, sm } = P, k = sm(E.k), T = P3.cima, v = Math.min(1, lm.vel / P3.andar) * (1 - k), c = lm.dist * (lm.corre ? 2.1 : 2.75), pit = mix(E.pit + E.coice, -T.inclina, k), d = T.longe * k, cp = Math.cos(pit), sp = Math.sin(pit), s = Math.sin(E.yaw), q = Math.cos(E.yaw), olho = lm.y + P3.olho * (1 - (E.caiu ? Math.min(0.75, E.caiu * 1.6) : 0)) + Math.abs(Math.cos(c)) * 0.045 * v, sobe = T.sobe * k, base = mix(olho, lm.y, k);
  P.corta({ x: lm.x - s * cp * d - s * sp * sobe, y: base - sp * d + cp * sobe, z: lm.z - q * cp * d - q * sp * sobe, yaw: E.yaw, pit, rol: (E.curva + Math.sin(c) * 0.004 * v) * (1 - k) + (E.caiu && k < 0.5 ? Math.min(1, E.caiu * 2) * 0.5 : 0) });
  lm.alfa = P.cl((d - 1) / 1.4); const S = E.S; let tapa = k > 0.3 && naCasa3d(lm.x, lm.z);   // visto de cima, a casa abre quando ela fica entre a camera e o LM
  if (k > 0.3 && !tapa) for (let i = 1, sob = false; i < 24 && !tapa; i++) { const u = i / 24, x = mix(lm.x, P.cam.x, u), z = mix(lm.z, P.cam.z, u), h = mix(0.4, P.cam.y, u) - telha9c(z), na = x > -9.4 && x < 9.4 && z > -1.75 && z < 7.2; tapa = na && (h < 0 ? z > 0.1 && z < 6.7 : sob); sob = na && h < 0; }   // passa por dentro da casa, ou estava debaixo da telha e saiu por cima dela
  if (tapa) { E.teto = E.teto || [0, 0]; E.teto[0] = lm.x; E.teto[1] = lm.z; S.semTeto = E.teto; } else S.semTeto = null;
}
// a abertura: atras do LM no telhado, a camera entra nos olhos dele, ele desce pela telha e pula no quintal. Sem corte
const TELHADO3D = [4.6, 2.92];
function abertura3d(E, dt) {
  const P = E.P, lm = E.lm, { mix, sm, cl } = P, t = E.intro += dt, c = P3.comeco, [tx, tz] = TELHADO3D, ty = telha9c(tz); lm.x = tx; lm.z = tz; lm.y = ty + 0.02; lm.rumo = Math.PI - 0.2; lm.sombra = 0; lm.vel = 0; P.quente = 0.4 * (1 - cl((t - 4) / 3));
  const a = sm(t / 3.4), b = sm((t - 2.6) / 1.7), d = sm((t - 4.3) / 1.6), pulo = cl((t - 5.9) / 0.75), fim = sm((t - 6.75) / 0.7), beira = -1.75, chao = [mix(tx, c.x, 0.6), -3.9], olha = mix(Math.PI + 0.05, c.olha, sm((t - 4.3) / 2)); lm.alfa = cl(1.25 - b * 1.5);
  let x = mix(tx - 0.8, tx, b), y = mix(ty + 1.0, ty + 0.92, b), z = tz + mix(3.6 - a * 0.7, 0.02, b), pit = mix(-0.05, -0.06, b);
  if (t > 4.3) { z = mix(tz, beira, d); y = telha9c(z) + mix(0.92, P3.olho, sm((t - 4.3) / 0.6)) + Math.abs(Math.sin(d * 9)) * 0.05; x = tx; pit = mix(-0.06, -0.3, sm(d * 1.4)); const n = d * 4 | 0; if (n !== E.telha3 && d < 1) { E.telha3 = n; E.toca('telha', 0.9); } }
  if (t > 5.9) { const h0 = telha9c(beira) + P3.olho; x = mix(tx, chao[0], pulo); z = mix(beira, chao[1], pulo); y = h0 + Math.sin(Math.min(1, pulo * 1.25) * Math.PI) * 0.16 - (h0 - P3.olho) * pulo * pulo; pit = mix(-0.3, -0.12, pulo); if (pulo >= 1 && !E.caiuNoChao) { E.caiuNoChao = true; P.trem = 7; E.toca('passo_terra', 2.4, 0.7); E.toca('ofegar_cachorro_grande', 0.7); } }
  if (t > 6.65) { y = P3.olho - 0.42 * (1 - fim); pit = mix(-0.22, -0.02, fim); }
  P.corta({ x, y, z, yaw: olha, pit, rol: 0 });
  if (t > 7.45 || E.pulaIntro) { E.intro = 0; E.pulaIntro = false; lm.sombra = undefined; lm.y = 0; lm.x = chao[0]; lm.z = chao[1]; E.pousou = { x: chao[0], z: chao[1] }; lm.rumo = E.yaw = E.yawA = c.olha; E.rastro = []; for (let i = 6; i >= 0; i--) E.rastro.push({ x: lm.x + 0.3 * i, z: lm.z - 0.05 * i }); el3('jogo').hidden = false; E.toca('sacar_longa'); pintaHud3d(E, true); }
}

// ---------- um quadro ----------
function passoProto3d(E, dt) {
  const P = E.P, lm = E.lm, { cl } = P; if (tAviso > 0 && (tAviso -= dt) <= 0 && toastEl) toastEl.classList.remove('on');
  if (P.semPlaca) { E.semPlacaT = (E.semPlacaT || 0) + dt; if (E.semPlacaT > 2.5) avisoProto3d(true); } else E.semPlacaT = 0;   // a placa caiu no meio (o celular toma de volta): espera voltar, e se nao voltar avisa
  E.tTiro += dt; E.espera -= dt; E.coice *= Math.pow(0.0008, dt); E.curva *= Math.pow(0.02, dt); E.dorT = Math.max(0, E.dorT - dt * 1.4); P.dor[0] = E.dorT; P.dor[1] = cl(1 - E.vida / P3.vida) * 0.75;
  for (const p of ['portaA', 'portaC', 'armario']) { const d = E.portas[p] - E.S[p]; E.S[p] += Math.sign(d) * Math.min(Math.abs(d), dt * 2); }
  for (let i = E.gotas.length - 1; i >= 0; i--) { const g = E.gotas[i]; g.t += dt; g.vy -= 9 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.y < 0.03) { g.y = 0.03; g.vx = g.vz = g.vy = 0; if (g.folha === 'p3Po') g.t += 1; else if (g.q % 3) g.q = 3; } if (g.t > (g.folha === 'p3Po' ? 0.5 : 9)) E.gotas.splice(i, 1); }
  galinhas3d(E, dt);
  if (E.intro) { abertura3d(E, dt); passoAmigosParados3d(E); return; }
  if (E.caiu) { E.caiu += dt; lm.vel = 0; E.armaK = Math.max(0, E.armaK - dt * 2.5); el3('mira').hidden = true; if (E.caiu > 1.2) P.escuro = Math.min(1, P.escuro + dt * 3); if (E.caiu > 2.6) { recomeca3d(E, false); P.escuro = 1; } camera3d(E); return; }
  // olhar
  const tv = E.tecla, gira = (tv.dir ? 1 : 0) - (tv.esq ? 1 : 0); E.yawA += gira * dt * 2.3; const s = Math.min(1, dt * 26), ya = E.yaw; E.yaw += (E.yawA - E.yaw) * (E.k > 0.02 && E.k < 0.98 ? Math.min(1, dt * 9) : s); E.pit += (E.pitA - E.pit) * s; E.sway += (cl((E.yaw - ya) / Math.max(dt, 1e-3) * 0.12, -1, 1) - E.sway) * Math.min(1, dt * 8);
  const alvoK = E.vista; if (E.k !== alvoK) { const n = dt / P3.cima.troca; E.k = alvoK ? Math.min(1, E.k + n) : Math.max(0, E.k - n); if (E.k === alvoK) pintaHud3d(E, true); }
  const comArma = E.k < 0.12 && !mochilaAberta; if (comArma && E.armaK === 0) E.toca('sacar_longa', 0.5); E.armaK = cl(E.armaK + (comArma ? dt * 3.6 : -dt * 5));
  // andar
  let jx = E.stick[0] + (tv.d ? 1 : 0) - (tv.a ? 1 : 0), jy = E.stick[1] + (tv.w ? 1 : 0) - (tv.s ? 1 : 0), m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; m = 1; } if (m < 0.14 || E.alcanca > 0 || (E.k > 0.5 && E.tTiro < 0.3)) m = 0;
  lm.corre = m > 0.93 && (jy > 0.35 || E.k > 0.5) && !E.recarga && !mochilaAberta && E.tTiro > 0.5; const v = m ? (lm.corre ? P3.correr : P3.andar * Math.min(1, m * 1.15)) * (E.recarga ? 0.7 : 1) : 0; lm.vel += (v - lm.vel) * Math.min(1, dt * (m ? 9 : 14)); if (lm.vel < 0.05) lm.vel = 0;
  if (m) { const c = Math.cos(E.yaw), q = Math.sin(E.yaw); E.dir = [(jx * c + jy * q) / m, (jy * c - jx * q) / m]; if (E.k > 0.5) lm.rumo = vira3d(lm.rumo, Math.atan2(E.dir[0], E.dir[1]), Math.min(1, dt * 12)); } if (E.k <= 0.5 && !E.vista) { if (E.k < 0.02) lm.rumo = E.yaw; }
  if (lm.vel && E.dir) { const n = anda3d(E, lm, E.dir[0] * lm.vel * dt, E.dir[1] * lm.vel * dt, 0.28); lm.dist += n; if (n < lm.vel * dt * 0.1) lm.vel *= 0.5; }
  // fazer
  if (E.alcanca > 0) E.alcanca = Math.max(0, E.alcanca - dt); if (E.depois && (E.depois.t -= dt) <= 0) { const f = E.depois.f; E.depois = null; f(); pintaHud3d(E); }
  passoRecarga3d(E, dt); if (arma.cartuchos < 1 && arma.reserva > 0 && !E.recarga && E.espera <= -0.15) recarregarProto3d();
  passoAmigos3d(E, dt); passoInfectados3d(E, dt); const l = acharLugar3d(E); if ((l && l.id) !== (E.lugar && E.lugar.id) || (l && l.texto(E)) !== E.textoLugar) { E.lugar = l; E.textoLugar = l ? l.texto(E) : ''; const b = el3('agir'); b.textContent = E.textoLugar; b.classList.toggle('on', !!l); }
  if (E.vida !== E.vidaHud) pintaHud3d(E); camera3d(E);
}
function passoAmigosParados3d(E) { for (const a of E.amigos) a.rumo = vira3d(a.rumo, Math.atan2(estrada9c(-20) - a.x, -20 - a.z), 0.05); }
function galinhas3d(E, dt) {
  for (const g of E.S.galinhas) { g.t = (g.t || 2 + Math.random() * 6) - dt; const d = longe3d(g, E.lm); if (!E.intro && d < 1.3 && E.lm.vel > 1 && Math.abs(g.v) < 2) { g.v = (g.x > E.lm.x ? 1 : -1) * 2.6; g.ate = g.x + g.v * 0.8; if (!(g.grita > E.P.T)) { g.grita = E.P.T + 4; E.toca('galinha', 1.2); } }
    else if (g.t <= 0 && !g.v) { g.v = Math.random() < 0.5 ? -0.7 : 0.7; g.ate = g.x + g.v * 1.6; g.t = 4 + Math.random() * 7; } if (g.x + g.v * 0.3 < -9 || g.x + g.v * 0.3 > 17) { g.v = 0; } }
}

// ---------- entrada: metade esquerda anda (o direcional nasce onde o dedo encosta), metade direita olha ----------
const dedos3d = new Map(); let ligada3d = false;
function anel3d(x, y, dx, dy, on) { const a = el3('anel'); a.classList.toggle('on', on); a.style.left = x + 'px'; a.style.top = y + 'px'; el3('bola').style.transform = `translate(${dx}px,${dy}px)`; }
function repouso3d() { anel3d(96, alturaCss() - 96, 0, 0, false); }
const RAIO3D = 52;
function desceDedo3d(ev, soOlha) {
  const E = proto3d; if (!E) return; ev.preventDefault(); if (E.intro) { if (E.intro > 0.6) E.pulaIntro = true; return; } const p = pontoNoJogo(ev), anda = !soOlha && p.x < larguraCss() * 0.42;
  if (anda && [...dedos3d.values()].some(d => d.anda)) return; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {} dedos3d.set(ev.pointerId, { anda, x: p.x, y: p.y }); if (anda) anel3d(p.x, p.y, 0, 0, true);
}
function mexeDedo3d(ev) {
  const E = proto3d, d = dedos3d.get(ev.pointerId); if (!E || !d) return; const p = pontoNoJogo(ev);
  if (d.anda) { let dx = p.x - d.x, dy = p.y - d.y; const n = Math.hypot(dx, dy); if (n > RAIO3D) { const s = (n - RAIO3D) / n; d.x += dx * s * 0.9; d.y += dy * s * 0.9; dx *= RAIO3D / n; dy *= RAIO3D / n; } E.stick = [dx / RAIO3D, -dy / RAIO3D]; anel3d(d.x, d.y, dx, dy, true); return; }
  E.yawA += (p.x - d.x) * P3.sensivel; if (E.k < 0.5) E.pitA = E.P.cl(E.pitA - (p.y - d.y) * P3.sensivel * 0.8, -0.75, 0.6); d.x = p.x; d.y = p.y;
}
function sobeDedo3d(ev) { const d = dedos3d.get(ev.pointerId); if (!d) return; dedos3d.delete(ev.pointerId); if (d.anda) { if (proto3d) proto3d.stick = [0, 0]; repouso3d(); } }
const TECLA3D = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', KeyD: 'd', ArrowLeft: 'esq', ArrowRight: 'dir', KeyQ: 'esq' };
function teclaProto3d(ev) {   // na captura: as teclas da fase e das cenas nao podem valer aqui
  const E = proto3d; if (!E) return; const desce = ev.type === 'keydown', k = TECLA3D[ev.code]; ev.stopPropagation(); if (k) { E.tecla[k] = desce; ev.preventDefault(); return; } if (!desce || ev.repeat) return;
  if (E.intro) { E.pulaIntro = true; return; } if (['KeyJ', 'KeyX', 'KeyF', 'Space'].includes(ev.code)) atirarProto3d(); else if (ev.code === 'KeyR') recarregarProto3d(); else if (ev.code === 'KeyE' || ev.code === 'Enter') agirProto3d(); else if (ev.code === 'KeyV') trocarVista3d(); else if (ev.code === 'KeyB' || ev.code === 'KeyI') bolsa3d(); else if (ev.code === 'Escape') { if (mochilaAberta) fecharPaineis(); else sairProto3d(); } else return; ev.preventDefault();
}
function soltaTudo3d() { dedos3d.clear(); repouso3d(); if (proto3d) { proto3d.stick = [0, 0]; proto3d.tecla = {}; } }
function ligaEntrada3d(sim) {
  if (sim === ligada3d) return; ligada3d = sim; const f = sim ? 'addEventListener' : 'removeEventListener'; for (const t of ['keydown', 'keyup']) window[f](t, teclaProto3d, true); window[f]('blur', soltaTudo3d); window[f]('resize', cabe3d); soltaTudo3d();
}
function cabe3d() { repouso3d(); }
function bolsa3d() { if (!proto3d || proto3d.intro) return; if (mochilaAberta) fecharPaineis(); else { abrirMochila(); soltaTudo3d(); } }
{
  const t = el3('toque'); if (t) { t.addEventListener('pointerdown', ev => desceDedo3d(ev)); t.addEventListener('pointermove', mexeDedo3d); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(n, sobeDedo3d); }
  const aperta = (id, f, olha) => { const b = el3(id); if (!b) return; b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.classList.add('ap'); f(); if (olha) desceDedo3d(ev, true); }); if (olha) b.addEventListener('pointermove', mexeDedo3d); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, ev => { b.classList.remove('ap'); if (olha) sobeDedo3d(ev); }); };
  aperta('atirar', atirarProto3d, true); aperta('recarga', recarregarProto3d); aperta('visao', trocarVista3d); aperta('agir', agirProto3d); aperta('bolsa', bolsa3d);   // o dedo que atira tambem mira: arrastar em cima do botao vira a cabeca
  const s = el3('sair'); if (s) s.addEventListener('click', ev => { ev.preventDefault(); som('botao'); sairProto3d(); });
}

// ---------- a interface: as placas e os icones de sempre (motor/hud_arte.js) ----------
Object.assign(IC_HUD, {
  olho3d: ['....lllll....', '..lll...lll..', '.ll..lll..ll.', 'll..lvvvl..ll', 'll..lvvvl..ll', '.vv..lll..vv.', '..vvv...vvv..', '....vvvvv....'],
  cima3d: ['lllll........', 'lllll..l.....', 'vvvvv...l....', '.........l.l.', '..........ll.', '........llll.', '.............', '....vvvvvvv..', '..vvvvvvvvvvv', '....vvvvvvv..'],
  cartucho3d: ['.rrrr.', 'rprrrR', 'rprrrR', 'rprrrR', 'rprrrR', 'rprrrR', 'yyyyyy', 'yyyyyy'],
});
let hudPronto3d = false;
function prepararHud3d() {
  repouso3d(); if (hudPronto3d || !hudNaTela) return; hudPronto3d = true; const q = (id, s) => el3(id).querySelector(s);
  pintarNoCanvas(q('atirar', '.placa'), novaPlaca(54, 43, 'ataque')); for (const id of ['recarga', 'visao', 'bolsa', 'sair']) pintarNoCanvas(q(id, '.placa'), novaPlaca(id === 'sair' ? 24 : 35, id === 'sair' ? 24 : id === 'bolsa' ? 24 : 31, 'ameixa'));
  pintarArmaHud(q('atirar', '.ic'), 'escopeta', false, 84, 43); pintarIconeHud(q('recarga', '.ic'), 'cartucho3d'); desenharNoCanvas(q('bolsa', '.ic'), 'mochila');
}
function pintaHud3d(E, tudo) {   // so quando muda
  E.vidaHud = E.vida; el3('balas').textContent = arma.cartuchos + '/' + arma.reserva; el3('vida').style.width = Math.round(E.vida / P3.vida * 100) + '%'; el3('atirar').classList.toggle('vazio', arma.cartuchos + arma.reserva < 1); if (mochilaAberta) pintarMochila();
  if (!tudo) return; el3('mira').hidden = E.k > 0.05 || !!E.vista; if (hudNaTela) pintarIconeHud(el3('visao').querySelector('.ic'), E.vista ? 'olho3d' : 'cima3d');
}
