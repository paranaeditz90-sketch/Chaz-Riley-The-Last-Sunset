// A NOITE DO ALERTA EM 2D COM 3D: a porta arrombada e a luta da Parte 5 (dados/cena5.json) na mao do jogador, quando ha placa de video.
// Entra e sai sem corte: comeca no mesmo enquadramento da cena 2D, a camera vai pras costas do LM, e no fim volta pro lado, com os corpos onde
// cairam e os cartuchos que sobraram. Nenhuma fala. Ninguem morre nem e mordido nesta noite (a historia e fixa): eles agarram, o LM empurra.
// O lugar e apartamento3d_lugar.js; a escopeta, a mira, o toque e o infectado sao os do sitio 3D (proto3d*.js), que perguntam tudo pelo E.L daqui.
const A3 = DADOS.apartamento3d, AMIGOS_AP = Object.keys(A3.amigos);
let semAp3d = false;   // a placa caiu no meio: o resto desta vez e em 2D
function acaoAp3d(p) {
  if (p.acao !== 'ap3d') return false; const P = !semAp3d && pode3d() ? palcoDoJogo() : null, esta = cena; if (!P) { semAp3d = false; proximoPasso(); return true; }
  cena.esperando = { tipo: 'jogavel' };
  P.rodar((P, liga) => roteiroAp3d(P, liga, p), () => { if (cena === esta) irPraRotulo(p.ir); }).catch(e => { console.error('AP 3D:', e); ap2d(esta); }); return true;
}
// sem placa: a mesma porta e a mesma luta em 2D, do comeco (o roteiro 2D continua logo depois deste passo). A cena 2D nao mudou nada ate aqui
function ap2d(esta) { limparPalco(); if (cena === esta && cena.ativa && cena.esperando && cena.esperando.tipo === 'jogavel') { cena.esperando = null; proximoPasso(); } }

// ---------- por onde da pra passar ----------
const PORTA_AP = [KA.p(KA.porta[0]), KA.z1 - 0.02, KA.p(KA.porta[1]), KA.z1 + 0.1], DIV_AP = [AP.parede1, AP.parede2].map(x => [KA.p(x), KA.p(x + 5)]);
const CAIXAS_AP = Object.values(MOVEIS_AP).map(f => [KA.p(f[0]), f[2], KA.p(f[1]), f[3]]);
const PAREDES_AP = [[-0.3, KA.z1, PORTA_AP[0], KA.corr.z0], [PORTA_AP[2], KA.z1, KA.lx + 0.3, KA.corr.z0], [-0.3, KA.z0 - 0.3, 0, KA.z1], [KA.lx, KA.z0 - 0.3, KA.lx + 0.3, KA.z1], [-0.3, KA.z0 - 0.3, KA.lx + 0.3, KA.z0],
  ...DIV_AP.flatMap(([a, b]) => [[a, KA.z0, b, KA.vao[0]], [a, KA.vao[1], b, KA.z1]]), ...['geladeira', 'beliche', 'roupa'].map(id => MOVEIS_AP[id]).map(f => [KA.p(f[0]), f[2], KA.p(f[1]), f[3]])], FECHADAS_AP = PAREDES_AP.concat([PORTA_AP]);
const aberta3d = S => S.porta.cai > 0.55;
function bateAp(E, x, z, r, quem) {
  if (z > KA.z1 - r) {   // a porta: so o infectado passa, e so com ela no chao. Atras dela, o corredor do predio
    if (!quem || quem.cab === undefined) return true; if (z < KA.corr.z0 + r) return !(aberta3d(E.S) && x > PORTA_AP[0] + r * 0.6 && x < PORTA_AP[2] - r * 0.6); return x < -2.8 || x > KA.corr.x1 - r || z > KA.corr.z1 - r;
  }
  if (x < r || x > KA.lx - r || z < KA.z0 + r) return true;
  for (const [a, b] of DIV_AP) if (x > a - r && x < b + r && (z < KA.vao[0] + r || z > KA.vao[1] - r)) return true;
  for (const c of CAIXAS_AP) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
  if (quem === E.lm) for (const b of E.amigos) if (b.modo === 'canto' && Math.hypot(b.x - x, b.z - z) < 0.52) return true;   // o LM nao passa por cima deles: o Chaz fecha a passagem do corredor
  return false;
}
function caminhoAp(z, alvo) {
  if (z.z > KA.z1 - 0.3) return z.z > KA.corr.z0 + 0.1 && Math.abs(z.x - KA.portaX) > 0.14 ? { x: KA.portaX, z: Math.max(z.z, KA.corr.z0 + 0.45) } : { x: KA.portaX + 0.04, z: 1.2 };   // primeiro fica de frente pro vao, depois entra (senao raspa no batente e nunca passa)
  if (z.z > 0.72 && z.x < 2.1 && alvo.x > 1.9) return { x: 1.5, z: 0.5 };   // nao raspa na TV nem no sofa
  for (const [a, b] of DIV_AP) { const m = (a + b) / 2; if ((z.x - m) * (alvo.x - m) >= 0) continue; const s = Math.sign(alvo.x - z.x), meio = (KA.vao[0] + KA.vao[1]) / 2, perto = Math.abs(z.x - m) < 0.6 && Math.abs(z.z - meio) < 0.3; return { x: m + s * (perto ? 0.7 : -0.5), z: meio }; }
  return alvo;
}

// ---------- as folhas ----------
// montadas aos poucos durante a propria cena 2D (motor/laco.js), uma por vez, pra entrada nao engasgar
async function folhasAp3d(P, folga = () => new Promise(ok => setTimeout(ok))) {
  await P.traz(P3.folhas); await folga(); await P.traz(DADOS.costas); await folga(); await P.traz(DADOS.janela); await folga(); P.doJogo('lmAgacha', 'lmTombo', 'lmAtuacao', 'rilleyPegar'); await folga(); await folhasSoltas3d(P); await folga();
  for (const id of AMIGOS_AP) { P.doJogo(id + 'Parado', id + 'Andar'); await folga(); P.doJogo(id + 'Correr', id + 'Atuacao'); await folga(); if (!P.A[id + 'SoltoVira']) virando3d(P, id + 'SoltoVira', [[id + 'Parado', 0], [id + 'Costas', 0]]); if (!P.A['ap' + id + 'Panico']) P.caras(id, ['panico'], 'ap' + id + 'Panico'); await folga(); }
  const fila = []; folhasDoLm3d(P, fila); for (const f of fila) { f(); await folga(); } folhasDoInfectado3d(P); await folga(); folhasPequenas3d(P); await folga();
  if (!P.A.apLmBarra) { const com = pintorArmado3d('lm', 'escopeta'), x = ARMAS.escopeta.pose.x; tira3d(P, 'apLmBarra', LARG3D, ALT3D, PES3D, 4, (g, X, p, f, q) => com(g, X, p, f, 'Parado', 0, [{ ang: -66, x: x - 2 }, { ang: -58, x: x - 1 }, { ang: -48, x: x + 5 }, { ang: -34, x: x + 7 }][q]), (NUMERO3.lmParado || []).some(Boolean)); }   // a escopeta atravessada segurando o infectado, e o empurrao
}
function preparaAp3d(P) { return P.apFolhas || (P.apFolhas = folhasAp3d(P).catch(e => { P.apFolhas = null; throw e; })); }
// chamado a cada quadro da cena 2D: o lugar primeiro, as folhas depois
function adiantarLutaAp3d(ate) { const P = pode3d() && !forca3d.sim ? palcoDoJogo() : null; if (!P || !adiantarAp3d(ate)) return; if (!P.apFolhas) preparaAp3d(P).catch(e => console.error(e)); }
// a Frankie sentada no sofa: a mesma pose montada da cena 2D (sistemas/sentado.js)
function folhaSentadaAp(P, a) {
  if (!a.sentado) return null; const id = a.sprite || a.id, nome = id + 'Parado', S = sentParams(id), M = sentAnalisar(nome, imgs[nome], S), e = sentEstado(a, DEF_ATOR[id] || {}, 0, S, M), cv = novoCanvas(QL + SENT_PAD * 2, QA + SENT_PAD * 2); sentMontar(cv, a.olha < 0 ? espelho[nome] : imgs[nome], 0, a.olha, S, M, Object.assign(e, { resp: 0 }));
  const f = P.folha('ap' + id + 'Senta', cv, cv.width); f.chao = cv.height - (SENT_PAD + e.pisoY) - f.pe; return 'ap' + id + 'Senta';   // chao: quantas linhas o pe fica acima do piso
}

// ---------- o estado da luta ----------
function novaLutaAp(P, S, caminho) {
  const E = novoProto3d(P, S), D = Object.assign({}, A3.infectado), at = cena.atores.lm, L = { rota: caminho, t: 0, conta: false, nBat: 0, nTiro: 0, tranco: 0, fresta: 0, racha: 0, cai: -1, prox: 0, mortos: 0, fimT: 0, tiros: 0, livreEm: 0, tEmpurra: -9, segurando: null, tCaiu: -9 };
  D.juntos = Math.min(D.juntos, DIF().bando[1] < 4 ? 2 : 3);
  Object.assign(E, { D, L, cima: Object.assign({}, A3.camera), desarmado: caminho !== 'armado', cara: '', yaw: 0, yawA: 0, pit: -0.02, pitA: -0.02, k: 1, vista: 1, correndo: false, jaCorreu: false, tSolto: 0, manche: [0, 0], mira: { a: 0, on: false, t: 0 }, alvo: null, miraA: 0, miraL: 0, perigo: null, tAmigos: 0, dir: null });
  const lm = E.lm = P.ator('lm', { x: KA.p(at.x), z: 0, rumo: at.olha * Math.PI / 2, corre: false }); lm.gesto = () => poseLm3d(E); E.cara = 'assustado';
  E.amigos = AMIGOS_AP.map(id => { const q = cena.atores[id], d = A3.amigos[id], a = P.ator(id, { x: KA.p(q.x), z: q.sentado ? 1.2 : d.z, rumo: q.olha * Math.PI / 2, tTiro: 9, modo: q.sentado ? 'sofa' : 'fica', foge: d.foge, d, tSusto: -9, alfa: 1, medo: 0 }); if (q.sentado) { a.senta = folhaSentadaAp(P, q); a.sombra = 0; } a.gesto = () => poseAmigoAp(E, a); return a; });
  S.quem = lm; S.mochila = true;
  Object.assign(L, {
    folhas: caminho === 'armado' ? /^((chaz|rilley|frankie)(Parado|Andar|Correr|Atuacao|Costas|SoltoVira|Pegar)$|ap)/ : /^(lm(BackRun|Parado|Andar|Correr|Caras|Atuacao|SoltoVira)|(chaz|rilley|frankie)(Parado|Andar|Correr|Atuacao|Costas|SoltoVira|Pegar)$|ap)/, semFolhas: /^(p3(Chaz|Rilley|Frankie)|p3_|esc|lmSenta|lmTombo)/,
    paredes: () => (aberta3d(S) ? PAREDES_AP : FECHADAS_AP), bate: (x, z, r, quem) => bateAp(E, x, z, r, quem), caminho: caminhoAp,
    alvo: z => { let m = lm, d = longe3d(z, lm) - 1; for (const a of E.amigos) { const n = longe3d(z, a); if (n < d) { d = n; m = a; } } return m; },   // vai no LM; so vai num deles se o LM deixou passar
    poseLm: () => poseLmAp(E), agarrou: (z, quem) => agarraAp(E, z, quem), atirou: (yaw, n) => atirouAp(E, yaw, n), passo: dt => passoAp(E, dt), amigos: dt => passoAmigosAp(E, dt), semPlaca: () => { const esta = cena; ap2d(esta); },
    morreu: z => { L.mortos++; if (L.segurando === z) { L.segurando = null; E.preso = 0; L.livreEm = P.T + D.folga; } const v = 1 / (1 + longe3d(z, lm) * 0.1); E.toca('acerto_alvo', 1.5 * v, 0.7); E.toca('golpe_pesado', 0.9 * v, 0.6, 0.34); evento('cena_zumbi_morreu', { zumbi: 'ap' + (z.n + 1), faltam: A3.total - L.mortos }); },
    lugares: [{ id: 'mochila', get x() { return ondeMochilaAp(S)[0]; }, y: 0.62, get z() { return ondeMochilaAp(S)[1]; }, perto: 1.3, texto: () => (E.desarmado ? (L.nBat ? 'Pegar a escopeta' : '') : arma.cartuchos + arma.reserva < 2 && !(L.balas && L.balas.tem) && L.mortos < A3.total ? 'Procurar cartuchos' : ''), fazer: () => { if (!E.desarmado) { arma.reserva += A3.acha; E.toca('mochila'); avisar('Cartuchos: +' + A3.acha); return; } E.desarmado = false; E.toca('mochila'); E.toca('sacar_longa', 1, 1, 0.2); E.tTiro = 1; objetivoAp(E); evento('cena_escopeta', { quem: 'lm' }); const q = relacaoDaArma({ entre: ['lm', 'frankie'], delta: 0 }); if (q) mostrarRelacao(q); } },
      { id: 'agua', x: KA.p(272), y: 1.3, z: 1.3, perto: 1.35, texto: () => (L.cai >= 0 && !L.agua && L.mortos < A3.total ? 'Jogar a água fervendo' : ''), trancado: () => !historia.agua, fazer: () => jogaAguaAp(E) }],
  });
  return E;
}
function objetivoAp(E) { document.body.classList.toggle('armado', !E.desarmado); el3('objTxt').textContent = E.desarmado ? 'Pegar a escopeta na mochila' : 'Segurar a porta'; el3('obj').hidden = E.desarmado && !E.L.nBat; pintaHud3d(E, true); }
function setaAp(E) { const alvo = E.desarmado ? ondeMochilaAp(E.S) : [KA.portaX, KA.z1], a = angulo3d(Math.atan2(alvo[0] - E.lm.x, alvo[1] - E.lm.z) - E.yaw), g = Math.round(a * 57.3 / 15) * 15; if (g !== E.setaG) { E.setaG = g; el3('objSeta').style.transform = 'rotate(' + g + 'deg)'; } }

// ---------- a mochila anda: quem ja sabia da escopeta (contou, sistemas/mochila3d.js) empurra ela pelo chao ate o LM ----------
const ondeMochilaAp = S => S.mochilaEm || [KA.p(KA.mochila[0]), KA.mochila[1]];
function empurraMochilaAp(E, a) {
  const { P, S, L, lm } = E, de = ondeMochilaAp(S), dx = lm.x - de[0], dz = lm.z - de[1], d = Math.hypot(dx, dz); if (!E.desarmado || L.empurrou || d < 0.9) return; const n = Math.min(d - 0.62, 4.2); let ate = de; for (let k = n; k > 0.2; k -= 0.2) { const q = [de[0] + dx / d * k, de[1] + dz / d * k]; if (!bateAp(E, q[0], q[1], 0.16, a)) { ate = q; break; } }
  L.empurrou = { de, ate, t: 0 }; a.empurra = 0.5; a.vel = 0; a.rumo = Math.atan2(dx, dz); evento('cena_empurrou_mochila', { quem: a.id });
}
function passoMochilaAp(E, dt) { const q = E.L.empurrou; if (!q || q.t >= 1) return; const antes = q.t; q.t += dt / 0.95; if (antes < 0.2) { if (q.t >= 0.2) { E.toca('pano', 1.3, 0.7); E.toca('mochila', 0.8, 0.8); } return; } const k = 1 - (1 - Math.min(1, (q.t - 0.2) / 0.8)) ** 3; E.S.mochilaEm = [E.P.mix(q.de[0], q.ate[0], k), E.P.mix(q.de[1], q.ate[1], k)]; }
// ---------- a agua do cafe: quem pos no fogo antes do alerta joga em quem estiver na frente. Ideia do LM (25/12/2026): "seria melhor agua quente (por causa do cafe)" ----------
function jogaAguaAp(E) {
  const { P, L, lm } = E, D = A3.agua; let perto = null, n = D.longe; for (const z of E.infectados) { if (z.morto || z.z > KA.z1) continue; const d = longe3d(z, lm); if (d < n) { n = d; perto = z; } } const r = perto ? Math.atan2(perto.x - lm.x, perto.z - lm.z) : E.yaw; L.agua = { t: 0, r, x: lm.x, z: lm.z }; lm.rumo = r; E.toca('vapor', 1.1, 1.2); E.toca('vida_agua', 1.4, 1.3); P.trem = Math.max(P.trem, 1.6); let pegou = 0;
  for (const z of E.infectados) { if (z.morto || longe3d(z, lm) > D.longe || Math.abs(angulo3d(Math.atan2(z.x - lm.x, z.z - lm.z) - r)) > D.abre) continue; pegou++; const d = longe3d(z, lm) || 1; if (E.L.segurando === z) { E.L.segurando = null; E.preso = 0; } z.vida = Math.max(1, z.vida - D.dano); z.estado = 'tonto'; z.vitima = null; z.tEst = -D.tonto; for (let i = 0; i < 3; i++) anda3d(E, z, (z.x - lm.x) / d * 0.16, (z.z - lm.z) / d * 0.16, 0.25); z.ex = z.ez = 0; z.desliza = 0; z.queima = D.tonto; E.toca('zumbi_gemido', 1.6, 1.35 + Math.random() * 0.2); }
  evento('cena_agua_fervendo', { pegou });
}

// ---------- a porta ----------
function poeira3d(E, n, x, y, z, forca) { for (let i = 0; i < n; i++) E.gotas.push({ x: x + (Math.random() - 0.5) * 0.8, y: y * Math.random(), z, vx: (Math.random() - 0.5) * forca, vy: Math.random() * forca * 0.7, vz: -Math.random() * forca, q: Math.random() * 2 | 0, t: 0, folha: 'p3Po', tam: 1 + Math.random() }); }
function pancadaAp(E, f) {
  const { P, S, L } = E, d = longe3d(E.lm, { x: KA.portaX, z: KA.z1 }); L.tranco = f; L.apaga = 0.22 + f * 0.14; P.trem = Math.max(P.trem, 1.2 + f * 1.1); E.toca('porta_pancada', 1.5 / (1 + d * 0.06), 0.94 + Math.random() * 0.1); poeira3d(E, 5 + f * 3, KA.portaX, 1.9, KA.z1 - 0.08, 0.7 + f * 0.4); evento('cena_pancada', { n: L.nBat });
  if (L.nBat % 2) E.toca('zumbi_gemido', 0.9, 0.85 + Math.random() * 0.2);
}
function assustaAp(E, forte) { const T = E.P.T; E.amigos.forEach((a, i) => { a.tSusto = T + i * 0.05; if (forte) a.medo = 1; }); }
function passoAp(E, dt) {
  passoMochilaAp(E, dt); if (E.L.agua) E.L.agua.t += dt; for (const z of E.infectados) if (z.queima > 0) z.queima -= dt;
  const { P, S, L, lm } = E, R = A3.ritmo[L.rota], Q = S.porta, { cl } = P;
  S.clarao = Math.max(0, S.clarao - dt * 9); L.tranco *= Math.pow(0.002, dt); L.apaga = Math.max(0, (L.apaga || 0) - dt * 1.5); L.fresta = Math.max(0, L.fresta - dt * 9); Q.trem = Math.abs(Math.sin(P.T * 58)) * L.tranco; E.preso = Math.max(0, E.preso - dt);
  S.lamp = 1 - L.apaga * (0.6 + 0.4 * Math.sin(P.T * 47)); if (L.conta) L.t += dt;
  while (L.nTiro < R.tiros.length && L.t >= R.tiros[L.nTiro]) { L.nTiro++; L.fresta = 1; E.toca('tiro_corredor', 1.1, 0.96 + Math.random() * 0.08); evento('cena_tiro_corredor', { n: L.nTiro }); if (L.nTiro === R.tiros.length - 1) assustaAp(E); }
  while (L.nBat < R.batidas.length && L.t >= R.batidas[L.nBat]) { L.nBat++; pancadaAp(E, 1 + L.nBat * 0.16); if (L.nBat === 1) { assustaAp(E); for (const a of E.amigos) a.vai = P.T + (L.balas && a === L.balas.com ? A3.balas.espera : a.d.espera); objetivoAp(E); } }
  Q.racha = Math.min(3, L.nBat / R.batidas.length * 2.6 + L.racha);
  if (L.cai < 0 && L.t >= R.cai) { L.cai = 0; L.prox = 1.9; P.trem = 5; E.toca('porta_arromba', 1.5); poeira3d(E, 16, KA.portaX, 2, KA.z1 - 0.1, 2.2); assustaAp(E, true); evento('cena_porta_arrombada', {}); evento('cena_luta', { quem: 'lm', zumbis: A3.total }); nasceAp(E); nasceAp(E); }
  if (L.cai >= 0 && Q.cai < 1) {   // ela cai pra dentro, cada vez mais depressa. Quem estava embaixo e jogado pra tras
    L.cai += dt; Q.cai = cl((L.cai / 0.42) ** 2); if (lm.x > PORTA_AP[0] - 0.35 && lm.x < PORTA_AP[2] + 0.35 && lm.z > -0.25) { E.preso = 0.25; anda3d(E, lm, dt * 1.6, -dt * 5.4, 0.28); }
    if (Q.cai >= 1) { P.trem = 6; L.tCaiu = P.T; E.toca('golpe_acerta', 1.6, 0.5); poeira3d(E, 22, KA.portaX, 0.2, 0.6, 2.6); }
  }
  if (L.cai >= 0) { S.corr = Math.min(1, S.corr + dt * 3.2); const f = P.T % 5.3; S.corrF = f < 0.08 || (f > 0.2 && f < 0.26) ? 0.35 : 1; }   // a luz do corredor pisca
  // entram pela porta, no maximo "juntos" de cada vez
  if (L.cai >= 0.3 && E.nasceram < A3.total && (L.prox -= dt) <= 0 && E.infectados.filter(z => !z.morto).length < E.D.juntos) { nasceAp(E); const [a, b] = E.D.proximo; L.prox = a + Math.random() * (b - a); }
  for (const z of E.infectados) {
    if (z.desliza > 0) { z.desliza -= dt; anda3d(E, z, z.ex * dt * 4.2, z.ez * dt * 4.2, 0.25); }
    if (z.morto && (z.tMorto = (z.tMorto || 0) + dt) < 1.6) for (const b of E.infectados) { const d = longe3d(z, b); if (b === z || !b.morto || d > 0.72) continue; const a = d > 0.02 ? Math.atan2(z.x - b.x, z.z - b.z) : z.n * 2.4; anda3d(E, z, Math.sin(a) * dt * 1.5, Math.cos(a) * dt * 0.9, 0.2); }   // um corpo nao cai em cima do outro
    if (z.estado !== 'segura' || z.morto) continue; const v = z.vitima, d = longe3d(z, v); if (d > 0.66) { const n = Math.min(d - 0.66, dt * 6); z.x += (v.x - z.x) / d * n; z.z += (v.z - z.z) / d * n; }
    if (z.tEst > z.solta) soltaAp(E, z, v);
  }
  if (L.mortos >= A3.total) L.fimT += dt;
}
function nasceAp(E) {
  const n = E.nasceram++, [x, z] = [[KA.portaX, 2.5], [0.5, 3.15], [2.4, 3.1], [-1.2, 3], [2.8, 3.2]][n % 5]; E.infectados.push({ n, cab: n % 2, x, z, vida: E.D.vida, t: Math.random() * 3, ciclo: Math.random() * 8, estado: 'manca', tEst: 0, espera: 0, vira: false, geme: Math.random() * 0.8, pancada: 0, morto: false, avisou: true, desliza: 0, rumo: Math.PI });
}
// ---------- agarrar e empurrar ----------
function agarraAp(E, z, quem) {
  const { P, L, lm } = E; if (z.estado !== 'bote') return; if (quem === lm && (E.preso > 0 || P.T < L.livreEm)) { z.espera = 0.5; return; }
  z.estado = 'segura'; z.tEst = 0; z.vitima = quem; z.solta = quem === lm ? E.D.segura : 0.4; const vol = 1 / (1 + longe3d(z, lm) * 0.12); E.toca('zumbi_gemido', 2 * vol, 1.4); E.toca('pano', 1.2 * vol, 0.8); if (quem !== lm) { quem.tSusto = P.T; return; }
  L.segurando = z; E.preso = E.D.segura; E.recarga = null; E.alcanca = 0; E.depois = null; E.dorT = 0.9; P.trem = Math.max(P.trem, 4); lm.vel = 0; lm.rumo = Math.atan2(z.x - lm.x, z.z - lm.z); E.toca('esforco_cachorro_grande', 0.9); evento('cena_agarrado', { zumbi: 'ap' + (z.n + 1) });
}
function soltaAp(E, z, v) {
  const { P, L, lm } = E, d = longe3d(z, v) || 1; z.estado = 'tonto'; z.tEst = 0; z.ex = (z.x - v.x) / d; z.ez = (z.z - v.z) / d; z.desliza = 0.26; z.espera = E.D.espera; z.vitima = null; E.toca('golpe_pesado', 1.1, 0.85); P.trem = Math.max(P.trem, 2.4); if (v !== lm) return;
  L.segurando = null; L.tEmpurra = P.T; L.livreEm = P.T + E.D.folga; E.preso = 0.22; evento('cena_empurrou_zumbi', { zumbi: 'ap' + (z.n + 1) });
}
// o clarao na sala, e o tiro na porta que ainda esta em pe
function atirouAp(E, yaw, n) {
  const { S, L, lm } = E; L.tiros++; S.clarao = 1; S.claraoX = lm.x + Math.sin(yaw) * 0.9; S.claraoZ = lm.z + Math.cos(yaw) * 0.9; evento('cena_tiro', { acertou: n || null, cartuchos: arma.cartuchos });
  if (L.cai >= 0 || Math.cos(yaw) < 0.1) return; const d = (KA.z1 - 0.05 - lm.z) / Math.cos(yaw), x = lm.x + Math.sin(yaw) * d; if (x < PORTA_AP[0] || x > PORTA_AP[2] || tapado3d(E, lm.x, lm.z, x, KA.z1 - 0.06)) return; L.racha += 0.5; L.tranco = 0.8; E.toca('chumbo_parede', 1, 0.8); poeira3d(E, 9, x, 1.4, KA.z1 - 0.06, 1.6);
}

// ---------- as poses ----------
function poseLmAp(E) {
  const { P, L, lm } = E, t = P.T - L.tEmpurra, preso = L.segurando, treme = (P.T * 13 | 0) % 2; if (E.alcanca > 0) return null;
  if (preso || t < 0.3) { vista3d(E, lm, P.C.a); const v = lm.vira; if (E.desarmado) return lm.tras ? ['lmBackRun', preso ? 16 + treme : 0, false] : ['lmAtuacao', preso ? 2 + treme : 4, v]; return lm.tras ? ['lmCostasArma', preso ? 9 + treme * 2 : 11, v] : ['apLmBarra', preso ? treme : t < 0.12 ? 2 : 3, v]; }
  return E.desarmado ? poseSolta3d(E, false) : null;
}
function poseAmigoAp(E, a) {
  const { P } = E, id = a.id; if (a.senta && a.modo === 'sofa') return [a.senta, 0, false];
  const g = vista3d(E, a, azimute3d(E, a)), anda = a.vel > 0.12, t = P.T - a.tSusto, v = a.vira; if (g) return [id + 'SoltoVira', g[0] ? 1 : 0, g[0] ? false : g[1]];
  if (a.empurra > 0) return [id + 'Pegar', a.empurra > 0.36 ? 1 : a.empurra > 0.26 ? 2 : 4, v];   // se abaixa, empurra e solta
  if (a.da > 0 && !anda) return [id + 'Pegar', 4, v];   // passando as balas
  if (a.tras) return [id + 'Costas', anda ? 1 + (a.dist / 0.29 | 0) % 4 : 0, false]; if (anda) return [id + (a.corre ? 'Correr' : 'Andar'), a.dist / (a.corre ? 0.3 : 0.15) | 0, v];
  if (t >= 0 && t < (a.medo ? 1.5 : 0.75)) return [id + 'Atuacao', t < 0.09 ? 0 : t < 0.5 ? 1 : 2 + ((t - 0.5) / 0.07 | 0) % 2, v];   // o mesmo susto da cena 2D (sistemas/atuacao.js)
  return a.medo ? ['ap' + id + 'Panico', 3, v] : [id + 'Parado', a.t / 0.14 | 0, v];
}
// ---------- as balas ficaram com Rilley (sistemas/janela3d.js): a arma comeca vazia, Rilley corre pro lado do LM e vai passando, com a porta ja apanhando.
// Comeca pior. Enquanto ficar do lado dele, recarregar leva metade do tempo ----------
function passoBalasAp(E, a, dt) {
  const { P, lm, L } = E, B = L.balas, D = A3.balas, dx = lm.x - KA.portaX, dz = lm.z - KA.z1, n = Math.hypot(dx, dz) || 1, livre = (x, z) => !bateAp(E, x, z, 0.24, a);
  // do lado, nunca na frente: primeiro o que nao tapa a porta. Fica no lugar que escolheu enquanto couber
  const ali = i => { const q = D.lados[i]; return [lm.x - dz / n * q - dx / n * 0.1, lm.z + dx / n * q - dz / n * 0.1]; }; if (B.i === undefined || !livre(...ali(B.i))) { B.i = D.lados.findIndex((_, i) => livre(...ali(i))); if (B.i < 0) B.i = undefined; } const alvo = B.i === undefined ? [lm.x + dx / n * 0.6, lm.z + dz / n * 0.6] : ali(B.i);
  const d = Math.hypot(alvo[0] - a.x, alvo[1] - a.z), e = longe3d(a, lm); a.da = Math.max(0, (a.da || 0) - dt); B.anda = d > (B.anda ? 0.12 : 0.45);
  a.frente = 0.25; if (B.anda) { a.corre = d > 1.1; a.vel += ((a.corre ? 4.1 : 2) - a.vel) * Math.min(1, dt * 8); const vx = (alvo[0] - a.x) / d, vz = (alvo[1] - a.z) / d, m = anda3d(E, a, vx * a.vel * dt, vz * a.vel * dt, 0.2); a.dist += m; a.rumo = vira3d(a.rumo, Math.atan2(vx, vz), Math.min(1, dt * 9)); if (m < a.vel * dt * 0.2) anda3d(E, a, 0, -dt * 2, 0.2); }
  else { a.vel = 0; a.corre = false; a.rumo = vira3d(a.rumo, Math.atan2(lm.x - a.x, lm.z - a.z), Math.min(1, dt * 9)); }
  const junto = e < D.perto && !E.desarmado; E.recargaVel = junto ? D.recarga : 1; if (junto && arma.reserva > 0 && arma.cartuchos < ARMAS.escopeta.cartuchos && E.tTiro > 0.75 && !E.mira.on) recarregarProto3d();   // a bala vem na mao: carrega sem o jogador pedir
  if (!junto || !B.tem || E.preso > 0) { B.t = Math.min(B.t, D.cada * 0.5); return; }
  if ((B.t += dt) >= D.cada) { B.t = 0; B.tem--; a.da = 0.42; arma.reserva++; E.toca('capsula', 0.6, 1.15); pintaHud3d(E); evento('cena_passou_bala', { quem: a.id, faltam: B.tem }); }
}
// ---------- os tres: levam o susto, correm pro fundo da cozinha e ficam la, virados pra porta ----------
function passoAmigosAp(E, dt) {
  const { P, lm, L } = E, { cl } = P; E.perigo = E.infectados.find(z => !z.morto) || null;
  for (const a of E.amigos) {
    const t = P.T - a.tSusto, pula = t > 0 && t < 0.24 && a.modo !== 'levanta' ? Math.sin(t / 0.24 * Math.PI) * 0.09 : 0; if (a.modo !== 'levanta') a.y = (a.modo === 'sofa' ? altoSofa(P, a) : 0) + pula;
    const p = P.proj(a.x, 0.8, a.z), q = P.proj(lm.x, 0.8, lm.z), perto = q[2] - 0.5 - p[2], some = perto <= 0 ? 1 : Math.abs(p[0] - q[0]) < 62 ? 0.3 : cl(1 - (perto - 0.6) / 1.6); a.alfa += ((E.k < 0.5 ? cl((longe3d(a, lm) - 0.7) / 0.6) : some) - a.alfa) * Math.min(1, dt * 7);   // entre a camera e o LM: vira sombra, e some se chega perto dela (senao fica gigante na frente da luta)
    if (a.vai && P.T >= a.vai && (a.modo === 'fica' || a.modo === 'sofa')) { a.vai = 0; a.passo = 0; if (a.modo === 'sofa') { a.modo = 'levanta'; a.t0 = P.T; a.z0 = a.z; a.y0 = a.y; a.sombra = undefined; } else a.modo = L.balas && a === L.balas.com ? 'balas' : 'foge'; }
    if (a.modo === 'levanta') { const k = cl((P.T - a.t0) / 0.3); a.z = P.mix(a.z0, a.d.z, k); a.y = P.mix(a.y0, 0, k) + Math.sin(k * Math.PI) * 0.16; if (k >= 1) { a.y = 0; a.modo = 'foge'; } continue; }
    if (a.empurra > 0) { a.empurra -= dt; a.vel = 0; continue; }
    if (a.modo === 'foge') {
      if (a.id === 'frankie' && historia.mochila === 'contou' && E.desarmado && !L.empurrou) { const q = ondeMochilaAp(E.S); if (Math.hypot(q[0] - a.x, q[1] - a.z) < 0.75) { empurraMochilaAp(E, a); if (a.empurra > 0) continue; } }
      const w = a.foge[a.passo], fim = a.passo === a.foge.length - 1, d = Math.hypot(w[0] - a.x, w[1] - a.z); a.corre = true; if (d < (fim ? 0.12 : 0.5)) { if (fim) { a.modo = 'canto'; a.vel = 0; a.corre = false; } else a.passo++; continue; }
      a.vel += (4 * (fim ? Math.min(1, 0.3 + d * 0.7) : 1) - a.vel) * Math.min(1, dt * 7); let vx = (w[0] - a.x) / d, vz = (w[1] - a.z) / d; const e = longe3d(a, lm); if (e < 0.85) { const ux = (a.x - lm.x) / (e || 1), uz = (a.z - lm.z) / (e || 1); vx += ux * 0.9; vz += uz * 0.9; const m = Math.hypot(vx, vz) || 1; vx /= m; vz /= m; }
      const n = anda3d(E, a, vx * a.vel * dt, vz * a.vel * dt, 0.2); a.dist += n; a.rumo = vira3d(a.rumo, Math.atan2(vx, vz), Math.min(1, dt * 9)); a.preso = n < a.vel * dt * 0.3 ? (a.preso || 0) + dt : 0; if (a.preso > 0.25) { anda3d(E, a, 0, -dt * 2.4, 0.2); if (a.preso > 1.6) { a.modo = 'canto'; a.vel = 0; a.corre = false; } } continue;
    }
    if (a.modo === 'balas') { passoBalasAp(E, a, dt); continue; }
    if (a.modo === 'volta') continue; a.vel = 0; if (a.modo === 'canto') { const z = E.infectados.find(z => !z.morto && longe3d(z, a) < 2.4); a.rumo = vira3d(a.rumo, z ? Math.atan2(z.x - a.x, z.z - a.z) : Math.atan2(KA.portaX - a.x, 1 - a.z), Math.min(1, dt * 6)); }
  }
}
const altoSofa = (P, a) => { const f = P.A[a.senta]; return f ? f.chao * P.PXU : 0; };
// a camera acompanha devagar quem esta vindo (ou a porta), se o jogador nao estiver girando ela com o dedo
function cameraSegueAp(E, dt) {
  const { lm, L } = E; if (!E.vista || E.P.T - E.tGira < 2.2 || E.mira.on) return; let alvo = { x: KA.portaX, z: KA.z1 + 0.6 }, d = 9; for (const z of E.infectados) { if (z.morto) continue; const n = longe3d(z, lm); if (n < d && z.z < KA.z1) { d = n; alvo = z; } } if (E.desarmado && L.nBat) alvo = { x: KA.p(150), z: 1.6 };
  const a = angulo3d(Math.atan2(alvo.x - lm.x, alvo.z - lm.z) - E.yawA), sobra = Math.abs(a) - 0.4; if (sobra > 0) E.yawA += Math.sign(a) * Math.min(sobra, 1.2) * dt * 1.5;
}

// ---------- o lugar com a luta: o sangue, a fresta de luz embaixo da porta, quem esta la ----------
function lugarAp3d(E) { const L = lugarProto3d(E), { P, S } = E, FRESTA = P.textura(4, 4, r => r(0, 4, 4, 4, '#fff0c0')); S.extras = () => { const f = E.L.fresta; if (f > 0.02 && E.L.cai < 0) P.chapa([PORTA_AP[0], 0.02, KA.z1 - 0.02], [PORTA_AP[2] - PORTA_AP[0], 0, 0], [0, 0, -0.14 - f * 0.2], FRESTA, { m: [1.5 * f, 1.25 * f, 0.8 * f] }); }; S.gente = () => { const f = E.L.fresta; if (f > 0.02 && E.L.cai < 0) P.brilho(KA.portaX, 0.06, KA.z1 - 0.1, 0.9, [1, 0.8, 0.45], 0.6 * f);
  chaleiraAp(P, P.T, E.L.agua); if (E.L.agua && E.L.agua.t < 1.5) { const q = E.L.agua, k = Math.min(1, q.t / 0.28); for (let i = 0; i < 14; i++) { const d = (0.4 + (i % 5) * 0.42) * k, r = q.r + ((i * 7 % 11) / 11 - 0.5) * 1.1, sobe = q.t * 0.9 * (0.5 + (i % 3) * 0.3); P.poe('apVapor', 0, q.x + Math.sin(r) * d, 0.75 + (q.t < 0.28 ? Math.sin(k * Math.PI) * 0.35 : 0) + sobe, q.z + Math.cos(r) * d, (7 + q.t * 16 + i % 4 * 2) * P.PXU, { sombra: 0, frente: 0.3, alfa: 0.75 * P.cl((1.5 - q.t) / 0.9) }); } }
  for (const z of E.infectados) if (z.queima > 0) for (let i = 0; i < 2; i++) { const k = (P.T * 0.9 + i / 2 + z.n * 0.3) % 1; P.poe('apVapor', 0, z.x + Math.sin(k * 6 + z.n) * 0.14, 1.0 + k * 0.7, z.z, (5 + k * 6) * P.PXU, { sombra: 0, frente: 0.4, alfa: 0.6 * (1 - k) }); }
  const B = E.L.balas, a = B && B.com; if (a && a.da > 0) { const k = 1 - a.da / 0.42, lm = E.lm; P.poe('cartuchoCai', (k * 5 | 0) % 4, P.mix(a.x, lm.x, k), 0.62 + Math.sin(k * Math.PI) * 0.5, P.mix(a.z, lm.z, k), 15 * P.PXU, { sombra: 0, frente: 1.1, brilha: 1 }); }   // a bala indo da mao de Rilley pra do LM, por cima dos dois
  }; return L; }

// ---------- o enquadramento da cena 2D, no palco: a mesma escala, o mesmo meio e o chao na mesma linha ----------
function ladoAp(P) {
  const D = cena.dir || {}, z = D.z > 1.004 ? D.z : 1, L = vistaL / z, A = vistaA / z, ay = D.alvo && D.alvo.y !== null ? (vistaA - (padFala || 0)) * 0.54 : vistaA / 2, sx = P.cl((z > 1 ? D.x - L / 2 : 0) / (vistaL - L || 1)) * (vistaL - L), sy = P.cl((z > 1 ? D.y - ay / z : 0) / (vistaA - A || 1)) * (vistaA - A);   // o mesmo recorte do quadroPerto (sistemas/direcao.js)
  const porPonto = larguraCss() / L, d = 8.203 * 2 * P.zoom / porPonto, chao = (cena.chaoTela || vistaA * 0.82) - sy - A / 2; return { x: KA.p((cena.camX || 0) + sx + L / 2), y: chao * porPonto / (2 * P.zoom) * d / P.F, z: -d, yaw: 0, pit: 0, rol: 0 };
}
// as barras de cinema da cena 2D: k = 1 fechadas (iguais as de la), 0 abertas. So a parte do palco que aparece na tela conta
function barrasAp(P, k) {
  if (k <= 0.01) { P.sobre = null; return; } const H = 270, vis = alturaCss() / (2 * P.zoom), h = Math.round((H - vis) / 2 + vis * 0.085 * P.sm(k)); P.sobre = g => { g.fillStyle = '#000'; g.fillRect(0, 0, 480, h); g.fillRect(0, H - h, 480, h); };
}
async function roteiroAp3d(P, liga, p) {
  const semPlaca = forca3d.sim, { mix, sm } = P, raiz = document.getElementById('palco'), esta = cena; let ligado = false;
  P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); raiz.style.opacity = 0; P.mostra2d = 1; document.body.classList.add('jogo3d', 'luta3d'); el3('').hidden = false; for (const n of ['jogo', 'obj', 'carrega']) el3(n).hidden = true;
  P.aoParar = () => { raiz.style.opacity = ''; P.mostra2d = false; P.vigia = P.aoPisar = null; limpaProto3d(); document.body.classList.remove('jogo3d', 'luta3d', 'armado'); el3('').hidden = true; el3('obj').hidden = true; el3('agir').classList.remove('on'); if (P.ap3d) P.ap3d.zera(); };
  const t0 = performance.now(), espera = setTimeout(() => { if (!ligado && palcoAtual === P && P.ativo) el3('carrega').hidden = false; }, 700);
  await preparaAp3d(P); await P.fatias(() => adiantarAp3d(performance.now() + 24)); const S = P.ap3d; if (!S) throw new Error('o AP nao montou'); S.zera();
  if (!semPlaca) await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  clearTimeout(espera); el3('carrega').hidden = true;
  P.dor = [0, 0]; const E = proto3d = novaLutaAp(P, S, p.caminho), { lm, L } = E; conferirKit(); porArmamento(['escopeta'], 'escopeta'); arma.cartuchos = ARMAS.escopeta.cartuchos; arma.reserva = Math.round(A3.reserva * DIF().municao); if (historia.janela === 'deu') { L.balas = { com: E.amigos.find(a => a.id === 'rilley'), tem: arma.cartuchos + arma.reserva, t: 0, voa: [] }; arma.cartuchos = arma.reserva = 0; } prepararHud3d(); P.lugar = lugarAp3d(E); P.info = { parte: 'lado', caminho: p.caminho };
  P.aoPisar = a => E.toca('passo_madeira', (a.id === 'lm' ? 1 : 0.55) * (a.corre ? 1.25 : 1) / (1 + longe3d(a, lm) * 0.18), a.id === 'lm' ? 1 : 1.1);
  const vive = dt => { E.tTiro += dt; for (let i = E.gotas.length - 1; i >= 0; i--) if ((E.gotas[i].t += dt) > 9) E.gotas.splice(i, 1); L.passo(dt); L.amigos(dt); }, voa = (seg, alvo, cada) => { const de = Object.assign({}, P.cam); return P.plano(seg, (k, t, dt) => { const s = sm(k), a = alvo(); vive(dt); if (cada) cada(dt, k, t); P.corta({ x: mix(de.x, a.x, s), y: mix(de.y, a.y, s), z: mix(de.z, a.z, s), yaw: de.yaw + angulo3d(a.yaw - de.yaw) * s, pit: mix(de.pit, a.pit, s), rol: 0 }); }); };
  // ---------- 1. o quadro da cena 2D vira 3D por baixo, e a camera vai pras costas dele sem corte ----------
  P.corta(ladoAp(P)); barrasAp(P, 1); P.escuro = P.escuroAlvo = 0; ligado = true; liga(); await P.plano(0.06); await P.plano(0.35, (k, t, dt) => { vive(dt); raiz.style.opacity = k; }); raiz.style.opacity = ''; P.mostra2d = false;
  const praPorta = () => Math.atan2(KA.portaX - lm.x, KA.z1 - lm.z); E.yaw = E.yawA = Math.max(-1.05, Math.min(-0.8, praPorta())); P.info.parte = 'gira';
  await voa(1.55, () => lugarDaCamera3d(E), (dt, k, t) => { barrasAp(P, 1 - k * 1.3); if (t > 0.2) lm.rumo = vira3d(lm.rumo, praPorta(), Math.min(1, dt * 7)); });
  // ---------- 2. com o jogador: a porta apanha, cai, e os cinco entram ----------
  P.info.parte = 'jogo'; E.miraA = lm.rumo; L.conta = true; E.tGira = P.T; el3('jogo').hidden = false; objetivoAp(E); ligaEntrada3d(true); evento('cena_jogavel', { quem: 'lm', em: 'ap3d' });
  await P.ate(dt => { passoProto3d(E, dt); cameraSegueAp(E, dt); setaAp(E); return proto3d !== E || (L.fimT > 1.3 && E.espera <= 0 && !(E.alcanca > 0)); });
  // ---------- 3. silencio. Ele fica onde esta, os tres chegam perto, a camera volta pro lado e a cena 2D continua dali ----------
  P.info.parte = 'volta'; evento('cena_luta_fim', { tiros: L.tiros }); evento('cena_jogavel_fim', { quem: 'lm', em: 'ap3d' }); ligaEntrada3d(false); E.recarga = null; E.correndo = lm.corre = false; E.mira.on = false; E.mira.t = 0; E.miraL = 0; E.alvo = null; E.vista = E.k = 1; el3('jogo').hidden = true; el3('obj').hidden = true; if (mochilaAberta) fecharPaineis();
  if (historia.brigadeiro) { const c = Object.assign({}, P.cam), al = lm.alfa; P.info.parte = 'panela'; await panelaIntacta(P, S, vive); P.corta(c); lm.alfa = al; P.info.parte = 'volta'; }   // ninguem comeu
  const px = entregarAp(E); P.mostra2d = 1; await P.plano(0.05, (k, t, dt) => vive(dt)); P.mostra2d = false; for (const a of E.amigos) a.modo = 'volta';
  await voa(2.1, () => ladoAp(P), (dt, k, t) => {
    barrasAp(P, k * 1.3 - 0.3);    lm.alfa += (1 - lm.alfa) * Math.min(1, dt * 5); E.armaK += (0 - E.armaK) * Math.min(1, dt * 9); E.k = 1; if (P.vai(lm, KA.p(px), 0, 1.5, dt)) lm.rumo = vira3d(lm.rumo, -Math.PI / 2, Math.min(1, dt * 7)); for (const a of E.amigos) { a.alfa += (1 - a.alfa) * Math.min(1, dt * 5); a.medo = 1; if (t < a.d.espera * 0.5) continue; if (P.vai(a, KA.p(a.d.volta), 0, 1.75, dt)) a.rumo = vira3d(a.rumo, -Math.PI / 2, Math.min(1, dt * 7)); }
  });
  P.mostra2d = 1; await P.plano(0.4, (k, t, dt) => { vive(dt); P.corta(ladoAp(P)); raiz.style.opacity = 1 - k; }); if (cena !== esta) throw 'fim';
}
// o que a cena 2D precisa saber do que aconteceu aqui: os corpos, as pocas, a porta no chao, os cartuchos e onde cada um parou. Devolve o x (px) do LM
function espalhaAp(xs) { const o = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]); for (let v = 0; v < 12; v++) for (let i = 1; i < o.length; i++) { const f = 15 - (o[i][0] - o[i - 1][0]); if (f > 0) { o[i - 1][0] -= f / 2; o[i][0] += f / 2; } } const sai = []; let menor = 30; for (const [x, i] of o) { sai[i] = Math.max(menor, x); menor = sai[i] + 13; } const k = Math.max(0, ...sai.map(x => x - 172)); return sai.map(x => Math.round(Math.max(24, k ? 24 + (x - 24) * (148 / (148 + k)) : x))); }   // lado a lado, pra nao virar um monte so, e nenhum embaixo dos tres
function entregarAp(E) {
  const { L, lm } = E, px = v => Math.round(v / KA.U), xs = espalhaAp(E.infectados.filter(z => z.morto).map(z => z.x / KA.U)), x = Math.max(66, Math.min(160, px(lm.x))), mortos = E.infectados.filter(z => z.morto), corpos = mortos.map((z, n) => ({ folha: folhaChao({ cabeca: z.cab, bracos: { frente: 1, tras: 1 } }), semCabeca: false, x: xs[n], olha: z.vira ? -1 : 1, t: 9, vx: 0, n }));
  historia.balas = Math.max(0, Math.min(ARMAS.escopeta.cartuchos, arma.cartuchos + arma.reserva));   // o que estava no bolso vai pra arma
  cena.luta = { ativa: false, quem: 'lm', total: A3.total, de: 66, ate: 176, nasceram: A3.total, mortos: A3.total, t: 0, fimT: 0, prox: 9, z: [], corpos, gotas: [], manchas: corpos.flatMap(c => [-9, -4, 3, 8].map(d => ({ x: c.x + d, y: (c.n + d & 1), w: 2, cor: CORES_SANGUE[(c.n + d) & 3], chao: true }))), pocas: corpos.map(c => ({ x: c.x, r: 9, max: 9 + c.n * 1.4 })), arma: 'escopeta', lado: 1, golpe: undefined, cart: historia.balas, espera: 0, bombeou: true, recarregando: false, tRec: 0, clarao: 0, recuo: 0, preso: 0, tiros: L.tiros };
  cena.camX = null; cena.dir = { z: 1, x: vistaL / 2, y: vistaA / 2, barras: 1, t: cena.t, alvo: null, tFala: -9 }; cena.arromba = null; cena.portaQuebrada = 1; cena.porta.v = cena.porta.alvo = 0; const poe = (id, onde) => Object.assign(cena.atores[id], { x: onde, x0: onde, olha: -1, sentado: false, pose: null, alvoX: null, aoChegar: null, vel: 0, anim: 'parado' });
  poe('lm', x); cena.atores.lm.arma = true; flags.lmArmado = true; for (const id of AMIGOS_AP) { poe(id, A3.amigos[id].volta); mudarEmocao(id, 'panico', 'cena'); } mudarEmocao('lm', 'bravo', 'cena'); return x;
}
