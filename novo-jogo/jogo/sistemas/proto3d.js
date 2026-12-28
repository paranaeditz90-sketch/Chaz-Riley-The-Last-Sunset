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
  const c = P3.comeco, E = { P, S, L: null, D: P3.infectado, cima: P3.cima, desarmado: false, preso: 0, tGira: -9, lm: null,   // L: outro lugar no lugar do sitio (sistemas/apartamento3d.js): por onde da pra passar, o que da pra mexer, quem agarra quem
    amigos: [], infectados: [], gotas: [], rastro: [], nasceram: 0, abatidos: 0, tProximo: 1e9, vida: P3.vida, dorT: 0, curva: 0, caiu: 0, kit: kitProto3d(), portas: { portaA: 1, portaC: 1, armario: 0 }, pegou: {}, soltos: [], carro: null,
    yaw: c.olha, pit: -0.02, yawA: c.olha, pitA: -0.02, k: 0, vista: 0, de: null, stick: [0, 0], tecla: {}, armaK: 0, tTiro: 9, espera: 0, coice: 0, recarga: null, alcanca: 0, depois: null, balanco: 0, intro: 0, lugar: null, sway: 0,
    toca: (s, volume = 1, taxa = 1, atraso = 0) => { tocarSom(s, { volume, taxa, atraso }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); } };
  return E;
}
async function roteiroProto3d(P, liga) {
  const E = proto3d = novoProto3d(P, null), semPlaca = !!opProto3d.semPlaca; P.aoParar = limpaProto3d; P.vigia = null; P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe();
  conferirKit(); porArmamento(['escopeta'], 'escopeta'); arma.cartuchos = P3.arma.cartuchos; arma.reserva = P3.arma.reserva;
  document.body.classList.add('noProto'); el3('').hidden = false; el3('carrega').hidden = false; el3('jogo').hidden = true; prepararHud3d();
  await P.traz(P3.folhas); await P.traz(DADOS.costas); await P.traz(DADOS.cena9, ['lmSentaCostas']);
  P.doJogo('lmAgacha', 'lmTombo');
  await P.fatias(() => adiantarSitio9(performance.now() + 24)); folhasDoLm3d(P); for (const [q] of P3.amigos) { await P.fatias(() => true); folhasDosAmigos3d(P, q); } await P.fatias(() => true); folhasDoInfectado3d(P); folhasPequenas3d(P);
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
  const P = E.P, c = P3.comeco, x = c.x, z = c.z; Object.assign(E, { infectados: [], gotas: [], rastro: [], vida: P3.vida, dorT: 0, curva: 0, caiu: 0, recarga: null, alcanca: 0, depois: null, tTiro: 9, espera: 0, yaw: c.olha, yawA: c.olha, pit: -0.02, pitA: -0.02, armaK: 0, tProximo: P3.infectado.primeiro, nasceram: 0, intro: abertura ? 0.001 : 0, entra: undefined, perigo: null, tAmigos: 0, correndo: false, manche: [0, 0], mira: { a: 0, on: false, t: 0 }, alvo: null, miraA: c.olha, miraL: 0 });
  P.trem = 0; P.escuroAlvo = 0; P.dor = [0, 0]; for (let i = 6; i >= 0; i--) E.rastro.push({ x: x + 0.2 * i, z: z + 0.45 * i });
  const lm = E.lm = P.ator('lm', { x, z, rumo: c.olha, corre: false }); lm.gesto = () => poseLm3d(E); lm.extra = a => { if (E.intro && E.intro < 4.6) P.poe('escPeTras', 0, a.x, a.y - 4 * P.PXU, a.z, 100 * P.PXU, { sombra: 0, alfa: a.alfa, frente: -0.05 }); };
  E.amigos = P3.amigos.map(([id, ax, az]) => { const a = P.ator(id, { x: ax, z: az, rumo: c.olha, tTiro: 9, modo: 'quieto', porque: '', olha: Math.atan2(estrada9c(-20) - ax, -20 - az) }); a.gesto = () => poseAmigo3d(E, a); return a; });   // ficam onde estao, olhando a estrada, ate o LM ir longe
  E.S.galinhas = [{ x: -3.2, z: -4.4, v: 0 }, { x: 0.4, z: -9.6, v: 0 }, { x: 10.6, z: -4.2, v: 0 }, { x: 13.4, z: -3.4, v: 0 }]; el3('jogo').hidden = abertura; pintaHud3d(E, true);
}
function pisa3d(a) { const E = proto3d; if (!E || E.intro) return; const dentro = naCasa3d(a.x, a.z) || (a.z > -1.7 && a.z < 0.2 && Math.abs(a.x) < 9); E.toca(dentro ? 'passo_madeira' : 'passo_terra', (a.id === 'lm' ? 1.2 : 0.7) / (1 + longe3d(a, E.lm) * 0.18)); }

// ---------- o lugar: o sitio de sempre, mais o que e deste modo ----------
function lugarProto3d(E) {
  const { P, S } = E, L = Object.create(S), VERM = P.textura(40, 40, r => { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const a = Math.atan2(y - 20, x - 20), d = Math.hypot(x - 20, y - 20) / (15 + 3 * Math.sin(a * 3 + 1) + 2 * Math.sin(a * 7)); if (d < 1) r(x, 40 - y, 1, 1, d > 0.86 ? '#5c0a0e' : hash(x >> 1, y >> 1, 4) > 0.8 ? '#a8161c' : '#8a1015'); } });
  L.coisas = () => { S.coisas(); for (const z of E.infectados) if (z.poca) { const r = 0.95 * Math.sqrt(z.poca), l = S.luz(z.x, 0.1, z.z), y = 0.02 + z.n % 5 * 0.002; P.chapa([z.x - r, y, z.z + r * 0.8], [r * 2, 0, 0], [0, 0, -r * 1.6], VERM, { m: [l[0], l[1], l[2]] }); } };
  L.figuras = () => { S.figuras(); figuras3d(E); };
  L.passo = dt => { if (S.passo) S.passo(dt); }; return L;
}
// manda todas as folhas pra placa de uma vez, com a tela ainda preta: senao cada desenho novo (o primeiro tiro, o primeiro infectado) daria um engasgo
function aquece3d(E) { E.quente3 = true; const G = placaUnica, A = E.P.A; if (!G || opProto3d.semPlaca) return; for (const n in A) if (/^(p3|lmFp|lmCostasArma|lmSentaCostas|lmAgacha|lmTombo|esc(Pe)?Tras)/.test(n) ? !(E.L && E.L.semFolhas.test(n)) : E.L && E.L.folhas.test(n)) for (const d of [A[n].d, A[n].v]) if (d) G.boneco(d, A[n].w, A[n].h, 0, 1, -99, -99, 1, 1, 0, ZERO3D, ZERO3D, 1, 0, ZERO3D, 0, 0, 0, 0); }
// CONTRALUZ: o clarao do sol nascendo soma luz por cima de tudo que esta na frente dele, e o infectado (palido) sumia nele, com os olhos junto.
// Quem esta na frente do sol escurece, como numa foto, e ganha o fio de sol na beirada: a silhueta volta e o amanhecer continua igual. 0 a 1
function contraluz3d(E, x, z) {
  const P = E.P, c = P.cam; if (E.L || E.k > 0.5 || naCasa3d(c.x, c.z) || naCasa3d(x, z)) return 0; const alto = -0.075 + 0.19 * P.cl((E.S.dia - 0.45) / 0.55), s = P.proj(c.x + Math.sin(K9.sol) * 90, c.y + alto * 90, c.z + Math.cos(K9.sol) * 90), q = P.proj(x, 0.95, z);
  return s[2] < 1 || q[2] < 0.3 ? 0 : P.cl(1.15 - Math.max(0, Math.hypot(s[0] - q[0], s[1] - q[1]) - 200 / q[2]) / 170);
}
const fioDeSol3d = k => [0.3 * k, 0.19 * k, 0.07 * k];
// o clarao do tiro nasce na ponta do cano do DESENHO: de costas ela fica pra direita (ou esquerda, virado) e pra cima, nao na frente do corpo
function fogo3d(E, a, tras, vira, raio) { const P = E.P, d = (vira ? -1 : 1) * 0.85; P.brilho(a.x + P.C.c * d, a.y + (tras ? 1.12 : 0.74) / P.C.cp, a.z - P.C.s * d, raio, [1.1, 0.75, 0.35], 0.5); }
function figuras3d(E) {
  const P = E.P, U = P.PXU; if (!E.quente3) aquece3d(E);
  for (const z of E.infectados) {
    const l = Math.sin((E.k < 0.5 ? z.rumo || 0 : Math.atan2(E.lm.x - z.x, E.lm.z - z.z)) - azimute3d(E, z)); if (!z.morto && Math.abs(l) > 0.34 && l < 0 !== z.vira && P.T - (z.tVira || 0) > 0.6) { z.vira = l < 0; z.tVira = P.T; } const ct = contraluz3d(E, z.x, z.z), o = { flip: z.vira, sombra: 0.5, luz: E.L || naCasa3d(z.x, z.z) ? 1 : P.mix(0.88, 0.5, ct) }; if (ct > 0.05) o.borda = fioDeSol3d(ct * Math.min(1, 4 / longe3d(z, E.lm)));   // com folga, e em primeira pessoa pelo rumo dele: antes um passo pro lado ja virava
    if (z.morto && z.tEst > 0.12) { const A = P.A['p3Chao' + z.cab]; P.poe('p3Chao' + z.cab, z.tEst < 0.3 ? 4 : 5, z.x, -A.pe * U, z.z, 64 * U, Object.assign(o, { sombra: 0.8, piso: 0 })); continue; }
    if (P.T - (z.tVira || -9) < 0.07) { P.poe('p3ZumbiVira', z.cab, z.x, -2 * U, z.z, ALT3D * U, Object.assign(o, { piso: 0 })); continue; }
    const q = z.morto || z.estado === 'tonto' || z.susto > 0 ? 19 : z.estado === 'arma' ? 16 + (P.T * 22 | 0) % 2 : z.estado === 'bote' || z.estado === 'segura' ? 18 : (z.segue ? 8 : 0) + (z.anda ? z.ciclo | 0 : 3) % 8;
    P.poe('p3Zumbi' + z.cab, q, z.x, -2 * U - (z.anda && z.ciclo % 4 < 2 ? U : 0), z.z, 72 * U, Object.assign(o, { piso: 0 }));
  }
  for (const g of E.gotas) if (E.k > 0.5 || Math.hypot(g.x - P.cam.x, g.z - P.cam.z) > 1.4) P.poe(g.folha, g.q, g.x, g.y, g.z, (g.folha === 'p3Po' ? 4 : 3) * U * (g.tam || 1.2), { meio: 1, sombra: 0 });
  for (const i of E.soltos) P.poe('p3_' + i.id, 0, i.x, 0, i.z, 12 * U, { sombra: 0.18 });
  if (!E.L && !E.pegou.mesa) P.poe('p3_comida', 0, 5.2, K9.mesa[4], 3.5, 12 * U, { sombra: 0 });
  if (E.S.armario > 0.6 && !E.pegou.armario) P.poe('p3_municao', 0, 1.55, 0.95, 5.66, 12 * U, { sombra: 0, frente: 0.05 });
  if (E.lugar && !E.intro) P.poe('p3Seta', 0, E.lugar.x, E.lugar.y + 0.32 + Math.sin(P.T * 5) * 0.04, E.lugar.z, 7 * U * Math.min(1, Math.hypot(E.lugar.x - P.cam.x, E.lugar.y - P.cam.y, E.lugar.z - P.cam.z) * 0.244), { meio: 1, sombra: 0, brilha: 1, frente: 0.3 });
  for (const b of E.amigos) if (b.tTiro < 0.09 && !(b.alfa < 0.3)) fogo3d(E, b, b.tras, !b.tras && b.vira, 0.5);
  if (E.tTiro < 0.09) { if (E.k < 0.5) P.brilho(E.lm.x + Math.sin(E.yaw) * 1.1, E.lm.y + 1.12, E.lm.z + Math.cos(E.yaw) * 1.1, 0.6, [1.1, 0.75, 0.35], 0.3); else fogo3d(E, E.lm, E.lm.tras, E.lm.vira, 0.7); }
  chaoDaMira3d(E); armaFp3d(E);
}

// ---------- o LM visto de cima ----------
function poseLm3d(E) {
  const lm = E.lm, P = E.P, t = E.tTiro, anda = lm.vel > 0.12;
  if (E.intro) return ['lmSentaCostas', (P.T / 1.5 | 0) % 2, false]; if (E.L) { const q = E.L.poseLm(); if (q) return q; }
  const g = vista3d(E, lm, P.C.a), v = lm.vira, passo = lm.dist / (lm.corre ? 0.3 : 0.17) | 0, aponta = mirando3d(E) || (E.alvo && !anda);
  if (E.caiu) return ['lmTombo', Math.min(3, E.caiu * 9 | 0), v];
  if (E.alcanca > 0) return ['lmAgacha', E.alcanca > 0.42 || E.alcanca < 0.12 ? 0 : 1, v];
  if (g && t > 0.1) return ['p3LmVira', g[0] ? 1 : 0, g[1]];
  if (lm.tras && anda && lm.corre && !aponta && t >= 0.58) return ['lmCostasArmaCorre', passo % 8, false];
  if (lm.tras) return ['lmCostasArma', t < 0.1 ? 10 : t < 0.32 ? 9 : t < 0.58 ? 11 : anda ? (aponta ? 12 : 1) + passo % 8 : aponta || t < 1.4 ? 9 : 20 + (P.T / 0.48 | 0) % 4, v && (aponta || t < 1.4)];
  if (t < 0.58 || (!E.recarga && !anda && (aponta || t < 1.4))) { const g = E.alvoTela || 0, m = g < -22 ? 0 : g < -8 ? 1 : g < 8 ? 2 : g < 22 ? 3 : 4; return ['p3LmMira', m * 3 + (t < 0.1 ? 1 : t > 0.32 && t < 0.58 ? 2 : 0), v]; }
  if (E.recarga && !anda) return ['p3LmRecarga', E.recarga.fase !== 'poe' ? 3 : E.recarga.t < 0.12 ? 0 : E.recarga.t < 0.26 ? 1 : E.recarga.t < 0.42 ? 2 : 3, v];
  return anda ? [lm.corre ? 'p3LmCorre' : aponta ? 'p3LmAndaMira' : 'p3LmAnda', lm.dist / (lm.corre ? 0.3 : 0.15) | 0, v] : ['p3LmPara', parado3d(E, 'p3Lm', P.T), v];
}
// ---------- as patas em primeira pessoa ----------
// 2 pixels da tela por pixel de arte. Balanca com o passo e fica um tiquinho pra tras quando a cabeca vira
const ZERO3D = [0, 0, 0]; let alto3d = 412;   // a altura da tela, lida so quando ela muda (cabe3d): perguntar ao navegador todo quadro custava caro
function quadroFp3d(E) {
  const t = E.tTiro, R = E.recarga;
  if (E.alcanca > 0) return ['lmFpRecarga', E.alcanca > 0.44 ? 5 : E.alcanca > 0.2 ? 6 : 7];
  if (t < 0.62) return ['lmFpTiro', t < 0.055 ? 1 : t < 0.12 ? 2 : t < 0.22 ? 3 : t < 0.34 ? 0 : t < 0.41 ? 4 : t < 0.52 ? 5 : 6];
  if (R) { const k = R.t / P3.arma.cartucho; return ['lmFpRecarga', R.fase !== 'poe' ? 0 : k < 0.25 ? 1 : k < 0.48 ? 2 : k < 0.7 ? 3 : 4]; }
  return ['lmFpTiro', E.lm.corre && E.lm.vel > 2.6 && t > 0.9 ? 7 : 0];
}
function armaFp3d(E) {
  if (E.armaK < 0.02 || !placaUnica) return; const P = E.P, G = placaUnica, lm = E.lm, [n, q] = quadroFp3d(E), A = P.A[n]; if (!A) return;
  const v = Math.min(1, lm.vel / P3.andar), c = lm.dist * (lm.corre ? 2.1 : 2.75), bx = Math.sin(c) * (lm.corre ? 6 : 2.6) * v - E.sway * 9, by = Math.abs(Math.cos(c)) * (lm.corre ? 4.5 : 2.2) * v + (1 - v) * (0.8 + 0.8 * Math.sin(P.T * 1.7)), baixo = 135 + Math.min(226, alto3d / P.zoom / 2) / 2, desce = (1 - E.armaK) * (1 - E.armaK) * 80;
  const fogo = E.tTiro < 0.12, l = P.lugar.luz(lm.x, lm.y + 1, lm.z), m = fogo ? [0.86, 0.78, 0.72] : [Math.min(0.92, l[0] * 0.8), Math.min(0.9, l[1] * 0.8), Math.min(0.9, l[2] * 0.8)];   // sem estourar o metal: a cor da folha e a do LM
  P.depois(0.0001, () => G.boneco(A.d, A.w, A.h, (q % A.n) * A.fw, A.fw, (Math.round(bx) + 5) * 2, Math.round(baixo - 270 + Math.round(by + desce + 5) * 2), 2, 0.05, A.h, m, ZERO3D, 1, 0, ZERO3D, 0, 0, 0, 0));
}

// ---------- a escopeta ----------
function atirarProto3d() {
  const E = proto3d, A = P3.arma, lm = E && E.lm; if (!E || E.intro || E.caiu || E.desarmado || E.preso > 0 || E.espera > 0 || E.alcanca > 0 || mochilaAberta || (E.k > 0.02 && E.k < 0.98)) return false;
  if (arma.cartuchos < 1) { if (arma.reserva > 0) recarregarProto3d(); else E.toca('sem_municao'); E.espera = 0.3; return false; }
  E.recarga = null; arma.cartuchos--; E.tTiro = 0; E.espera = ARMAS.escopeta.cadencia; E.P.trem = E.k < 0.5 ? 3.5 : 2.2; E.P.escuro = -0.07; E.toca('tiro'); E.toca('bomba', 0.8, 1, 0.33); E.toca('capsula', 0.8, 1, 0.78);
  if (E.k > 0.5) miraDeCima3d(E, 0); const cima = E.k > 0.5, rumoTiro = cima ? E.miraA : E.yaw, vivos = E.infectados.filter(z => !z.morto).map(z => { const dx = z.x - lm.x, dz = z.z - lm.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); return { z, d, a, da: angulo3d(a - rumoTiro) }; }).filter(q => q.d < A.alcance && !tapado3d(E, lm.x, lm.z, q.z.x, q.z.z)).sort((a, b) => a.d - b.d);
  let yaw = rumoTiro, pit = cima ? -0.02 : E.pit; if (cima) { lm.rumo = yaw; if (E.mira.t > 0) E.mira.t = P3.mira.segura; }   // de cima sai exatamente pela linha que esta no chao: quem ajuda e a mira, antes do tiro, e da pra ver
  else { const alvo = vivos.find(q => Math.abs(q.da) < 0.075 + 0.35 / q.d); if (alvo) yaw += alvo.da * 0.65; E.coice = 0.075; }   // a mira ajuda um pouco: o dedo na tela nao e um mouse
  const dano = new Map(); let po = 0;
  for (let i = 0; i < ARMAS.escopeta.chumbos; i++) {
    const a = yaw + (Math.random() + Math.random() - 1) * 0.07, b = pit + (Math.random() + Math.random() - 1) * 0.05, y0 = cima ? 0.8 : P3.olho, bateu = vivos.find(q => { const e = Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a)), h = y0 + Math.tan(b) * q.d; return Math.abs(e) * q.d < 0.36 && h > 0 && h < 1.8; });
    if (bateu) { dano.set(bateu.z, (dano.get(bateu.z) || 0) + (bateu.d < A.perto ? 2 : 1)); continue; }
    if (po++ < 4) for (let d = 0.6; d < A.alcance; d += 0.15) { const x = lm.x + Math.sin(a) * d, z = lm.z + Math.cos(a) * d, y = y0 + Math.tan(b) * d; if (y > 0.04 && !(y < 2.9 && paredes3d(E).some(c => x > c[0] && x < c[2] && z > c[1] && z < c[3]))) continue; for (let n = 0; n < 3; n++) E.gotas.push({ x, y: Math.max(0.05, y), z, vx: (Math.random() - 0.5) * 1.2, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 1.2, q: n % 2, t: 0, folha: 'p3Po', tam: 1.5 }); break; }
  }
  for (const [z, n] of dano) acertaInfectado3d(E, z, n, Math.sin(yaw), Math.cos(yaw)); if (!dano.size) E.toca('chumbo_parede', 0.8, 1, 0.05);
  if (E.tProximo < 1e8) E.tProximo = Math.min(E.tProximo, P3.infectado.proximo[1]); evento('proto3d_tiro', { acertou: dano.size, cartuchos: arma.cartuchos }); if (E.L) E.L.atirou(yaw, dano.size); pintaHud3d(E); return true;
}
// ---------- a mira de cima ----------
// Arrastar o lado direito aponta (e a mira fica onde foi deixada por uns segundos). Sem apontar, a mira vai no infectado mais perto a frente.
// Nos dois jeitos E.miraA e pra onde o tiro sai e E.alvo e quem vai levar, e os dois aparecem no chao ANTES do tiro (chaoDaMira3d)
const mirando3d = E => E.k > 0.5 && (E.mira.on || E.mira.t > 0);
function miraDeCima3d(E, dt) {
  const M = P3.mira, P = E.P, lm = E.lm; if (E.k < 0.5 || E.desarmado) { E.alvo = null; E.miraL = 0; E.mira.t = 0; E.mira.on = false; E.miraA = lm.rumo; return; }
  if (!E.mira.on && E.mira.t > 0) E.mira.t = lm.corre ? 0 : E.mira.t - dt; const manual = mirando3d(E), base = manual ? E.mira.a : lm.rumo; let melhor = null, nota = 1e9;
  for (const z of E.infectados) {
    if (z.morto) continue; const d = longe3d(z, lm), a = Math.atan2(z.x - lm.x, z.z - lm.z), da = Math.abs(angulo3d(a - base)); if (d > M.alcance || tapado3d(E, lm.x, lm.z, z.x, z.z)) continue;
    if (manual ? da > Math.max(M.ajuda, 0.4 / d) : da > (z === E.alvo ? M.frente + 0.25 : M.frente) && d > M.colado) continue; if (!manual) { const p = P.proj(z.x, 0.8, z.z); if (p[2] < 0.3 || p[0] < 6 || p[0] > P.W - 6 || p[1] < 24 || p[1] > P.H + 10) continue; }   // so quem aparece na tela
    const n = manual ? da * 4 + d * 0.05 : d - (z === E.alvo ? 0.9 : 0); if (n < nota) { nota = n; melhor = z; }
  }
  if (melhor !== E.alvo) { E.alvo = melhor; E.tAlvo = P.T; }
  const quer = melhor ? Math.atan2(melhor.x - lm.x, melhor.z - lm.z) : base; E.miraA = dt ? vira3d(E.miraA, quer, Math.min(1, dt * 24)) : quer;
  if (E.tTiro > 0.3 && !(E.alcanca > 0) && (manual || (melhor && lm.vel < 0.15))) lm.rumo = vira3d(lm.rumo, quer, Math.min(1, dt * 13));   // o corpo acompanha a mira
  E.miraSo = !manual && !melhor;   // ninguem na mira: com perigo por perto, so um risco curto pra onde a arma aponta
  E.miraL = melhor ? longe3d(melhor, lm) : E.miraSo && !E.perigo && E.tTiro > 2 ? 0 : vaoLivre3d(E, lm.x, lm.z, E.miraA, manual ? M.linha : 2.6);
  const p = P.proj(lm.x, 0.8, lm.z), q = P.proj(lm.x + Math.sin(E.miraA) * 3, 0.8, lm.z + Math.cos(E.miraA) * 3); E.alvoTela = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0]) + 0.1) * 57.3;
}
function vaoLivre3d(E, x0, z0, a, max) {   // ate onde da pra ver em linha reta: parede ou porta fechada
  const s = Math.sin(a), c = Math.cos(a); for (let d = 0.4; d < max; d += 0.16) { const x = x0 + s * d, z = z0 + c * d; for (const q of paredes3d(E)) if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) return d; if (!E.L) for (const p of PORTAS3D) if (E.S[p.id] < 0.5 && x > p.x0 && x < p.x1 && z > 0 && z < 0.2) return d; } return max;
}
// o cone e a linha no chao, e o aro em volta de quem vai levar o tiro
function texturasDaMira3d(P) {
  const L = P3.mira.linha, Q = 22, w = Math.round(2 * Math.tan(P3.mira.ajuda) * L * Q) + 4, h = Math.round(L * Q), meio = w / 2;
  return {
    luz: P.textura(w, h, (r, g) => { for (let y = 0; y < h; y++) { const m = y / h * (meio - 2); for (let x = 0; x < w; x++) if (Math.abs(x + 0.5 - meio) < m) { g.fillStyle = `rgba(255,255,255,${(0.75 * (1 - y / h) + 0.1).toFixed(3)})`; g.fillRect(x, y, 1, 1); } } }),
    linha: P.textura(w, h, (r, g) => { g.fillStyle = '#fff'; for (let y = 0; y < h; y++) { const m = y / h * (meio - 2); if (y % 14 < 8 && y > 12) g.fillRect(Math.round(meio) - 1, y, 2, 1); if (y % 8 < 5 && y > 30) { g.fillRect(Math.round(meio - m) - 1, y, 1, 1); g.fillRect(Math.round(meio + m), y, 1, 1); } } }),
    risco: P.textura(w, h, (r, g) => { g.fillStyle = '#fff'; for (let y = 14; y < h; y++) if (y % 14 < 8) g.fillRect(Math.round(meio) - 1, y, 2, 1); }),
    aro: P.textura(34, 34, (r, g) => { for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) { const d = Math.hypot(x - 16.5, y - 16.5), a = Math.atan2(y - 16.5, x - 16.5) / Math.PI * 4, vao = Math.abs(a - Math.round(a / 2) * 2) < 0.28; if (vao) continue; if (d < 16.4 && d > 11.6) { g.fillStyle = d < 15.4 && d > 12.6 ? '#ff3d4f' : '#2a0a1c'; g.fillRect(x, y, 1, 1); } } }),
  };
}
// uma chapa deitada no chao, direto pra placa (a camera de cima nunca chega perto dela, nao precisa do corte de P.chapa). marca: 2 sem nevoa, 4 luz somada
const BRANCO3D = [1, 1, 1];
function noChao3d(E, x, y, z, ux, uz, vx, vz, k, tex, m, marca) { const G = placaUnica, P = E.P; if (!G || opProto3d.semPlaca) return; const Q = [[0, 0], [1, 0], [1, k], [0, k]].map(([u, v]) => { const p = P.proj(x + ux * u + vx * v, y, z + uz * u + vz * v); return [p[0], p[1], p[2], u, v]; }); if (Q.every(q => q[2] > 0.3)) G.chapa(Q, tex, tex.w, tex.h, m, marca); }
function chaoDaMira3d(E) {
  if (!E.miraL || E.k < 0.9 || E.caiu || E.intro || E.alcanca > 0) return; const P = E.P, T = E.texMira = E.texMira || texturasDaMira3d(P), lm = E.lm, a = E.miraA, s = Math.sin(a), c = Math.cos(a), L = P3.mira.linha, meia = Math.tan(P3.mira.ajuda) * L, z = E.alvo, k = Math.min(1, E.miraL / L), cor = z ? [1, 0.3, 0.3] : [1, 0.9, 0.55];
  const x0 = lm.x - c * meia, z0 = lm.z + s * meia, ux = c * meia * 2, uz = -s * meia * 2, vx = s * L, vz = c * L;
  P.depois(900, () => { if (!E.miraSo) noChao3d(E, x0, 0.035, z0, ux, uz, vx, vz, k, T.luz, [cor[0] * 0.42, cor[1] * 0.42, cor[2] * 0.42], 6); noChao3d(E, x0, 0.04, z0, ux, uz, vx, vz, k, E.miraSo ? T.risco : T.linha, cor, 2); if (z) { const r = 0.72 + 0.16 * Math.max(0, 1 - (P.T - E.tAlvo) * 5) + 0.03 * Math.sin(P.T * 7); noChao3d(E, z.x - r, 0.045, z.z + r, r * 2, 0, 0, -r * 2, 1, T.aro, BRANCO3D, 2); } });
  if (z) P.poe('p3Alvo', 0, z.x, 1.98 + Math.abs(Math.sin(P.T * 5)) * 0.06, z.z, 9 * P.PXU, { meio: 1, sombra: 0, brilha: 1, frente: 0.4 });
}
function recarregarProto3d() {
  const E = proto3d; if (!E || E.recarga || E.desarmado || E.preso > 0 || E.intro || E.caiu || E.espera > 0 || E.alcanca > 0 || arma.reserva < 1 || arma.cartuchos >= ARMAS.escopeta.cartuchos) return false;
  E.recarga = { fase: 'abre', t: 0, pos: false }; return true;
}
function passoRecarga3d(E, dt) {
  const R = E.recarga, A = P3.arma; if (!R) return; R.t += dt * (E.recargaVel || 1);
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
  for (const l of [...(E.L ? E.L.lugares : LUGARES3D), ...soltos]) { const d = Math.hypot(l.x - lm.x, l.z - lm.z); if (d > l.perto || !l.texto(E)) continue; const a = Math.atan2(l.x - lm.x, l.z - lm.z) - (E.k < 0.5 ? E.yaw : lm.rumo), frente = Math.cos(a); if (E.k < 0.5 && frente < 0.45 && d > 0.5) continue; const nota = d - frente * 0.8; if (nota < n) { n = nota; melhor = l; } }
  return melhor;
}
function agirProto3d() {
  const E = proto3d, l = E && E.lugar; if (!l || E.alcanca > 0) return false; if (l.trancado && l.trancado(E)) { E.toca('sem_municao', 0.7, 0.9); return false; }   // so um cadeado, sem dizer o que era, como na escada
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
function trocarVista3d() { const E = proto3d; if (!E || E.intro || E.caiu) return; E.vista = E.vista ? 0 : 1; E.mira.t = 0; E.mira.on = false; E.miraA = E.lm.rumo; for (const [k, d] of dedos3d) if (!d.anda) dedos3d.delete(k); repousoMira3d(); if (!E.vista) { E.yawA = E.yaw + Math.atan2(Math.sin(E.lm.rumo - E.yaw), Math.cos(E.lm.rumo - E.yaw)); E.pitA = -0.02; } E.toca('pano', 0.5, 1.3); pintaHud3d(E, true); }
function camera3d(E) {
  const P = E.P, lm = E.lm, { mix, sm } = P, k = sm(E.k), T = E.cima, v = Math.min(1, lm.vel / P3.andar) * (1 - k), c = lm.dist * (lm.corre ? 2.1 : 2.75), pit = mix(E.pit + E.coice, -T.inclina, k), d = T.longe * k, cp = Math.cos(pit), sp = Math.sin(pit), s = Math.sin(E.yaw), q = Math.cos(E.yaw), olho = lm.y + P3.olho * (1 - (E.caiu ? Math.min(0.75, E.caiu * 1.6) : 0)) + Math.abs(Math.cos(c)) * 0.045 * v, sobe = T.sobe * k, base = mix(olho, lm.y, k);
  P.corta({ x: lm.x - s * cp * d - s * sp * sobe, y: base - sp * d + cp * sobe, z: lm.z - q * cp * d - q * sp * sobe, yaw: E.yaw, pit, rol: (E.curva + Math.sin(c) * 0.004 * v) * (1 - k) + (E.caiu && k < 0.5 ? Math.min(1, E.caiu * 2) * 0.5 : 0) });
  lm.alfa = P.cl((d - 1) / 1.4); if (E.L) return; const S = E.S; let tapa = k > 0.3 && naCasa3d(lm.x, lm.z);   // visto de cima, a casa abre quando ela fica entre a camera e o LM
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
  if (t > 7.45 || E.pulaIntro) { E.intro = 0; E.pulaIntro = false; lm.sombra = undefined; lm.y = 0; lm.x = chao[0]; lm.z = chao[1]; lm.rumo = E.yaw = E.yawA = c.olha; E.rastro = []; for (let i = 6; i >= 0; i--) E.rastro.push({ x: lm.x + 0.3 * i, z: lm.z - 0.05 * i }); el3('jogo').hidden = false; E.toca('sacar_longa'); pintaHud3d(E, true); }
}

// ---------- um quadro ----------
function passoProto3d(E, dt) {
  const P = E.P, lm = E.lm, { cl } = P; if (tAviso > 0 && (tAviso -= dt) <= 0 && toastEl) toastEl.classList.remove('on');
  if (P.semPlaca) { E.semPlacaT = (E.semPlacaT || 0) + dt; if (E.semPlacaT > 2.5) { if (E.L) { E.L.semPlaca(); return; } avisoProto3d(true); } } else E.semPlacaT = 0;   // a placa caiu no meio (o celular toma de volta): espera voltar, e se nao voltar avisa
  E.tTiro += dt; E.espera -= dt; E.coice *= Math.pow(0.0008, dt); E.curva *= Math.pow(0.02, dt); E.dorT = Math.max(0, E.dorT - dt * 1.4); P.dor[0] = E.dorT; P.dor[1] = cl(1 - E.vida / P3.vida) * 0.75;
  if (!E.L) for (const p of ['portaA', 'portaC', 'armario']) { const d = E.portas[p] - E.S[p]; E.S[p] += Math.sign(d) * Math.min(Math.abs(d), dt * 2); }
  for (let i = E.gotas.length - 1; i >= 0; i--) { const g = E.gotas[i]; g.t += dt; g.vy -= 9 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.y < 0.03) { g.y = 0.03; g.vx = g.vz = g.vy = 0; if (g.folha === 'p3Po') g.t += 1; else if (g.q % 3) g.q = 3; } if (g.t > (g.folha === 'p3Po' ? 0.5 : 9)) E.gotas.splice(i, 1); }
  if (E.L) E.L.passo(dt); else galinhas3d(E, dt);
  if (E.intro) { abertura3d(E, dt); passoAmigosParados3d(E); return; }
  if (E.caiu) { E.caiu += dt; lm.vel = 0; E.armaK = Math.max(0, E.armaK - dt * 2.5); el3('mira').hidden = true; if (E.caiu > 1.2) P.escuro = Math.min(1, P.escuro + dt * 3); if (E.caiu > 2.6) { recomeca3d(E, false); P.escuro = 1; } camera3d(E); return; }
  // olhar
  const tv = E.tecla, gira = (tv.dir ? 1 : 0) - (tv.esq ? 1 : 0); E.yawA += gira * dt * 2.3; if (gira) E.tGira = P.T; const s = Math.min(1, dt * 26), ya = E.yaw; E.yaw += (E.yawA - E.yaw) * (E.k > 0.02 && E.k < 0.98 ? Math.min(1, dt * 9) : s); E.pit += (E.pitA - E.pit) * s; E.sway += (cl((E.yaw - ya) / Math.max(dt, 1e-3) * 0.12, -1, 1) - E.sway) * Math.min(1, dt * 8);
  const alvoK = E.vista; if (E.k !== alvoK) { const n = dt / P3.cima.troca; E.k = alvoK ? Math.min(1, E.k + n) : Math.max(0, E.k - n); if (E.k === alvoK) pintaHud3d(E, true); }
  const comArma = E.k < 0.12 && !mochilaAberta && !E.desarmado; if (comArma && E.armaK === 0) E.toca('sacar_longa', 0.5); E.armaK = cl(E.armaK + (comArma ? dt * 3.6 : -dt * 5));
  // andar
  const qx = E.stick[0] + (tv.d ? 1 : 0) - (tv.a ? 1 : 0), qy = E.stick[1] + (tv.w ? 1 : 0) - (tv.s ? 1 : 0), sv = Math.min(1, dt * (qx || qy ? 16 : 30)), J = E.manche; J[0] += (qx - J[0]) * sv; J[1] += (qy - J[1]) * sv;   // o direcional chega macio: sem degrau entre parado, devagar e depressa
  let jx = J[0], jy = J[1], m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; m = 1; } if (m < 0.05 || (!qx && !qy) || E.alcanca > 0 || E.preso > 0 || (E.k > 0.5 && E.tTiro < 0.3)) m = 0;
  if (E.correndo) { if (qx || qy) { E.jaCorreu = true; E.tSolto = 0; } else if ((E.tSolto += dt) > (E.jaCorreu ? 0.18 : 2.5)) correrProto3d(false); }   // parou: desliga sozinho
  lm.corre = E.correndo && m > 0.3 && (jy > 0.1 * m || E.k > 0.5) && !E.recarga && !mochilaAberta && E.tTiro > 0.5 && !E.mira.on; const v = m ? (lm.corre ? P3.correr : P3.andar * (0.22 + 0.78 * m)) * (E.recarga ? 0.7 : 1) : 0; lm.vel += (v - lm.vel) * Math.min(1, dt * (m ? 9 : 14)); if (lm.vel < 0.05) lm.vel = 0;
  if (m) { const c = Math.cos(E.yaw), q = Math.sin(E.yaw); E.dir = [(jx * c + jy * q) / m, (jy * c - jx * q) / m]; if (E.k > 0.5 && !mirando3d(E) && E.tTiro > 0.3) lm.rumo = vira3d(lm.rumo, Math.atan2(E.dir[0], E.dir[1]), Math.min(1, dt * 12)); } if (E.k <= 0.5 && !E.vista) { if (E.k < 0.02) lm.rumo = E.yaw; }
  if (lm.vel && E.dir) { const n = anda3d(E, lm, E.dir[0] * lm.vel * dt, E.dir[1] * lm.vel * dt, 0.28); lm.dist += n; if (n < lm.vel * dt * 0.1) lm.vel *= 0.5; }
  // fazer
  if (E.alcanca > 0) E.alcanca = Math.max(0, E.alcanca - dt); if (E.depois && (E.depois.t -= dt) <= 0) { const f = E.depois.f; E.depois = null; f(); pintaHud3d(E); }
  passoRecarga3d(E, dt); if (arma.cartuchos < 1 && arma.reserva > 0 && !E.recarga && E.espera <= -0.15) recarregarProto3d();
  miraDeCima3d(E, dt); if (E.L) E.L.amigos(dt); else passoAmigos3d(E, dt); passoInfectados3d(E, dt); E.nq = (E.nq || 0) + 1; const l = E.nq % 3 ? E.lugar : acharLugar3d(E); if ((l && l.id) !== (E.lugar && E.lugar.id) || (l && l.texto(E)) !== E.textoLugar) { E.lugar = l; E.textoLugar = l ? l.texto(E) : ''; const b = el3('agir'), t = !!l && !!l.trancado && l.trancado(E); b.textContent = t ? '' : E.textoLugar; b.classList.toggle('on', !!l); b.classList.toggle('trancado', t); }
  if (E.vida !== E.vidaHud) pintaHud3d(E); camera3d(E);
}
function passoAmigosParados3d(E) { for (const a of E.amigos) a.rumo = vira3d(a.rumo, Math.atan2(estrada9c(-20) - a.x, -20 - a.z), 0.05); }
function galinhas3d(E, dt) {
  for (const g of E.S.galinhas) { g.t = (g.t || 2 + Math.random() * 6) - dt; const d = longe3d(g, E.lm); if (!E.intro && d < 1.3 && E.lm.vel > 1 && Math.abs(g.v) < 2) { g.v = (g.x > E.lm.x ? 1 : -1) * 2.6; g.ate = g.x + g.v * 0.8; if (!(g.grita > E.P.T)) { g.grita = E.P.T + 4; E.toca('galinha', 1.2); } }
    else if (g.t <= 0 && !g.v) { g.v = Math.random() < 0.5 ? -0.7 : 0.7; g.ate = g.x + g.v * 1.6; g.t = 4 + Math.random() * 7; } if (g.x + g.v * 0.3 < -9 || g.x + g.v * 0.3 > 17) { g.v = 0; } }
}

// ---------- entrada: metade esquerda anda (o direcional nasce onde o dedo encosta), metade direita olha (em primeira pessoa) ou aponta (de cima) ----------
// De cima, um segundo dedo na direita gira a camera. O dedo que atira tambem olha ou aponta, se arrastar
const dedos3d = new Map(); let ligada3d = false;
const RAIO3D = 46, MORTA3D = 0.17, FOLGA3D = 72;
function anel3d(x, y, dx, dy, on) { const a = el3('anel'); a.classList.toggle('on', on); a.style.left = x + 'px'; a.style.top = y + 'px'; el3('bola').style.transform = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`; }
function repouso3d() { anel3d(92, alturaCss() - 88, 0, 0, false); }
function anelMira3d(x, y, dx, dy) { const a = el3('anelmira'); a.hidden = false; a.style.left = x + 'px'; a.style.top = y + 'px'; el3('bolamira').style.transform = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`; }
function repousoMira3d() { el3('anelmira').hidden = true; }
// quanto o dedo empurrou: nada na zona morta, e dai pra fora cresce devagar no comeco (da pra dar um passinho) ate o passo inteiro na beira
function empurrao3d(dx, dy) { const n = Math.min(1, Math.hypot(dx, dy) / RAIO3D); if (n <= MORTA3D) return [0, 0]; const f = Math.pow((n - MORTA3D) / (1 - MORTA3D), 1.25) / Math.hypot(dx, dy); return [dx * f, -dy * f]; }
function desceDedo3d(ev, soOlha) {
  const E = proto3d; if (!E || arvoreAberta()) return; ev.preventDefault(); if (E.intro) { if (E.intro > 0.6) E.pulaIntro = true; return; } const p = pontoNoJogo(ev), W = larguraCss(), H = alturaCss(), D = [...dedos3d.values()];
  let tipo = !soOlha && p.x < W * 0.42 ? 'anda' : !E.vista ? 'olha' : E.desarmado || D.some(d => d.tipo === 'mira') ? 'gira' : 'mira'; if (tipo === 'anda' && D.some(d => d.anda)) return;
  try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {}
  const d = { tipo, anda: tipo === 'anda', x: p.x, y: p.y, botao: !!soOlha }; dedos3d.set(ev.pointerId, d);
  if (d.anda) { const cx = Math.max(FOLGA3D, p.x), cy = Math.min(H - FOLGA3D, Math.max(FOLGA3D, p.y)); d.x = cx; d.y = cy; mexeManche3d(E, d, p); }   // perto da beira o anel nasce inteiro na tela, e o dedo ja comeca empurrando
}
function mexeManche3d(E, d, p) {
  let dx = p.x - d.x, dy = p.y - d.y; const n = Math.hypot(dx, dy); if (n > RAIO3D) { const s = Math.max(0, n - RAIO3D * 1.5) / n; d.x += dx * s; d.y += dy * s; dx *= RAIO3D / n; dy *= RAIO3D / n; }   // so vem atras do dedo quando ele passa bem da beira
  E.stick = empurrao3d(dx, dy); anel3d(d.x, d.y, dx, dy, true);
}
function mexeDedo3d(ev) {
  const E = proto3d, d = dedos3d.get(ev.pointerId); if (!E || !d) return; const p = pontoNoJogo(ev);
  if (d.anda) { mexeManche3d(E, d, p); return; }
  if (d.tipo === 'mira') {   // a direcao do dedo na tela e a da linha no chao (a camera inclinada achata o chao: desconta)
    let dx = p.x - d.x, dy = p.y - d.y; const n = Math.hypot(dx, dy); if (n < 11 && !E.mira.on) return; if (n > 54) { const s = (n - 54) / n; d.x += dx * s; d.y += dy * s; }
    if (n > 5) E.mira.a = E.yaw + Math.atan2(dx, -dy / Math.sin(E.cima.inclina)); E.mira.on = true; E.mira.t = P3.mira.segura; const k = Math.min(1, 26 / (n || 1)); if (!d.botao) anelMira3d(d.x, d.y, dx * k, dy * k); return;
  }
  E.tGira = E.P.T; E.yawA += (p.x - d.x) * P3.sensivel; if (E.k < 0.5 && d.tipo === 'olha') E.pitA = E.P.cl(E.pitA - (p.y - d.y) * P3.sensivel * 0.8, -0.75, 0.6); d.x = p.x; d.y = p.y;
}
function sobeDedo3d(ev) { const d = dedos3d.get(ev.pointerId); if (!d) return; dedos3d.delete(ev.pointerId); if (d.anda) { if (proto3d) proto3d.stick = [0, 0]; repouso3d(); } else if (d.tipo === 'mira') { if (proto3d) proto3d.mira.on = false; repousoMira3d(); } }
const TECLA3D = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', KeyD: 'd', ArrowLeft: 'esq', ArrowRight: 'dir', KeyQ: 'esq' };
function teclaProto3d(ev) {   // na captura: as teclas da fase e das cenas nao podem valer aqui
  const E = proto3d; if (!E || arvoreAberta()) return; const desce = ev.type === 'keydown', k = TECLA3D[ev.code]; ev.stopPropagation(); if (k) { E.tecla[k] = desce; ev.preventDefault(); return; } if (!desce || ev.repeat) return;
  if (E.intro) { E.pulaIntro = true; return; } if (['KeyJ', 'KeyX', 'KeyF', 'Space'].includes(ev.code)) atirarProto3d(); else if (ev.code === 'KeyR') recarregarProto3d(); else if (ev.code === 'KeyE' || ev.code === 'Enter') agirProto3d(); else if (ev.code === 'KeyV') trocarVista3d(); else if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') correrProto3d(); else if (E.L) return; else if (ev.code === 'KeyB' || ev.code === 'KeyI') bolsa3d(); else if (ev.code === 'Escape') { if (mochilaAberta) fecharPaineis(); else sairProto3d(); } else return; ev.preventDefault();
}
function soltaTudo3d() { dedos3d.clear(); repouso3d(); repousoMira3d(); if (proto3d) { proto3d.stick = [0, 0]; proto3d.tecla = {}; if (proto3d.mira) proto3d.mira.on = false; } }
function ligaEntrada3d(sim) {
  if (sim === ligada3d) return; ligada3d = sim; const f = sim ? 'addEventListener' : 'removeEventListener'; for (const t of ['keydown', 'keyup']) window[f](t, teclaProto3d, true); window[f]('blur', soltaTudo3d); window[f]('resize', cabe3d); if (sim) cabe3d(); soltaTudo3d();
}
function cabe3d() { alto3d = alturaCss() || 412; repouso3d(); }
function bolsa3d() { if (!proto3d || proto3d.intro) return; if (mochilaAberta) fecharPaineis(); else { abrirMochila(); soltaTudo3d(); } }
{
  const t = el3('toque'); if (t) { t.addEventListener('pointerdown', ev => desceDedo3d(ev)); t.addEventListener('pointermove', mexeDedo3d); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(n, sobeDedo3d); }
  const aperta = (id, f, olha) => { const b = el3(id); if (!b) return; b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.classList.add('ap'); f(); if (olha) desceDedo3d(ev, true); }); if (olha) b.addEventListener('pointermove', mexeDedo3d); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, ev => { b.classList.remove('ap'); if (olha) sobeDedo3d(ev); }); };
  aperta('atirar', atirarProto3d, true); aperta('recarga', recarregarProto3d); aperta('correr', () => correrProto3d()); aperta('visao', trocarVista3d); aperta('agir', agirProto3d); aperta('bolsa', bolsa3d);   // o dedo que atira tambem mira: arrastar em cima do botao vira a cabeca
  const s = el3('sair'); if (s) s.addEventListener('click', ev => { ev.preventDefault(); som('botao'); sairProto3d(); });
}

// ---------- a interface: as placas e os icones de sempre (motor/hud_arte.js) ----------
Object.assign(IC_HUD, {
  olho3d: ['....lllll....', '..lll...lll..', '.ll..lll..ll.', 'll..lvvvl..ll', 'll..lvvvl..ll', '.vv..lll..vv.', '..vvv...vvv..', '....vvvvv....'],
  cima3d: ['lllll........', 'lllll..l.....', 'vvvvv...l....', '.........l.l.', '..........ll.', '........llll.', '.............', '....vvvvvvv..', '..vvvvvvvvvvv', '....vvvvvvv..'],
  cartucho3d: ['.rrrr.', 'rprrrR', 'rprrrR', 'rprrrR', 'rprrrR', 'rprrrR', 'yyyyyy', 'yyyyyy'],
});
let hudPronto3d = false;
// o direcional, com as mesmas placas dos botoes (novaPlaca, motor/hud_arte.js) so que redondas: um prato fundo com quatro setinhas, e a manopla com a pata
function baseDoManche3d(n, tema = 'ameixa') {
  const p = novaPlaca(n, n, tema, { raio: n / 2, semBrilho: true }), T = p.T, m = (n - 1) / 2, fundo = n * 0.33;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, d = Math.hypot(x - m, y - m); if (!p.px[i] || d > n / 2 - 3.6) continue; p.px[i] = d < fundo - 1 ? T.s + 'c0' : d < fundo ? T.o : d < fundo + 1 && y > m ? T.n : p.px[i] + 'd8'; }   // o fundo do prato e meio transparente: da pra ver o chao por baixo
  if (n > 50) for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) for (let j = -l; j <= l; j++) { const a = 5 + l, q = [[m + j, a], [m + j, n - 1 - a], [a, m + j], [n - 1 - a, m + j]][k], cor = k === 1 ? T.f2 : T.f1; por(p, Math.round(q[0]), Math.round(q[1]), cor); }
  return p;
}
function bolaDoManche3d(n, tema, pata) {
  const p = novaPlaca(n, n, tema, { raio: n / 2, semBrilho: true }), T = p.T, m = (n - 1) / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (p.px[i] === T.a) p.px[i] = misturarHud(T.n, T.f1, 0.12); else if (p.px[i] === T.b) p.px[i] = T.n; if ((p.px[i] === T.n) && y > m + n * 0.2) p.px[i] = misturarHud(T.n, T.b, 0.55); }
  if (pata) patinha(p, Math.round(m - 4), Math.round(m - 4), T.f1); else for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) por(p, Math.round(n * 0.3) + x, Math.round(n * 0.26) + y, T.f1); return p;
}
function prepararHud3d() {
  repouso3d(); if (hudPronto3d || !hudNaTela) return; hudPronto3d = true; const q = (id, s) => el3(id).querySelector(s);
  pintarNoCanvas(q('atirar', '.placa'), novaPlaca(54, 43, 'ataque')); for (const id of ['recarga', 'visao', 'correr', 'bolsa', 'sair']) pintarNoCanvas(q(id, '.placa'), novaPlaca(id === 'sair' ? 24 : 35, id === 'sair' ? 24 : id === 'bolsa' ? 24 : 31, 'ameixa'));
  pintarNoCanvas(el3('anel').querySelector('.placa'), baseDoManche3d(66)); pintarNoCanvas(el3('bola'), bolaDoManche3d(30, 'ameixa', true)); pintarNoCanvas(el3('anelmira').querySelector('.placa'), baseDoManche3d(40, 'ataque')); pintarNoCanvas(el3('bolamira'), bolaDoManche3d(18, 'ataque')); pintarIconeHud(q('correr', '.ic'), 'correr');
  pintarArmaHud(q('atirar', '.ic'), 'escopeta', false, 84, 43); pintarIconeHud(q('recarga', '.ic'), 'cartucho3d'); desenharNoCanvas(q('bolsa', '.ic'), 'mochila');
}
function correrProto3d(sim) {   // liga e desliga com um toque; para de andar, desliga sozinho (passoProto3d)
  const E = proto3d; if (!E || E.intro || E.caiu) return; E.correndo = sim === undefined ? !E.correndo : sim; E.jaCorreu = false; E.tSolto = 0; const b = el3('correr'); b.classList.toggle('ligado', E.correndo); if (hudNaTela) pintarNoCanvas(b.querySelector('.placa'), placaCorrer3d(E.correndo));
}
function placaCorrer3d(sim) { const p = novaPlaca(35, 31, 'ameixa'); if (sim) for (let i = 0; i < p.px.length; i++) p.px[i] = p.px[i] === p.T.f1 || p.px[i] === p.T.f2 ? '#f5c451' : p.px[i] === p.T.a ? '#54417a' : p.px[i] === p.T.b ? '#46356a' : p.px[i]; return p; }   // ligado: o filete dourado de "escolhido" que o resto da interface usa
function pintaHud3d(E, tudo) {   // so quando muda
  E.vidaHud = E.vida; el3('balas').textContent = arma.cartuchos + '/' + arma.reserva; el3('vida').style.width = Math.round(E.vida / P3.vida * 100) + '%'; el3('atirar').classList.toggle('vazio', arma.cartuchos + arma.reserva < 1); if (mochilaAberta) pintarMochila();
  if (!tudo) return; el3('mira').hidden = E.k > 0.05 || !!E.vista; if (hudNaTela) pintarIconeHud(el3('visao').querySelector('.ic'), E.vista ? 'olho3d' : 'cima3d');
}
