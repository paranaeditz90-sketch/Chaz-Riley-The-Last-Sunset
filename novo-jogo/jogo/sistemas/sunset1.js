// PROJECT SUNSET, capitulo 1, "Febre": a rua ate o velho hospital. Pedido do LM (28/12/2026): um percurso normal, jogado; e do nada o Chaz quase leva
// uma bala que na verdade era pro zumbi que vinha atras dele. O atirador nao viu nem ele nem o LM. Sem fala nenhuma.
// O lugar e a rua em 3D da Parte 1 (rua3d_lugar.js), de noite, com o hospital fechando o fim e um carro enferrujado. A gangue sao moradores do modo
// Mundo com a cara brava (provisorio ate o LM mandar os desenhos). Abre pelo botao "Capitulo 1" da aba Project Sunset.
const ferrugem = A => {   // a mesma arte de carro, comida de ferrugem: manchas, escorrido e um remendo de outra cor
  const cv = novoCanvas(A.cv.width, A.cv.height), g = cv.getContext('2d'), h = (i, k) => hash(i, k, 71), W = cv.width, H = cv.height; g.drawImage(A.cv, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 46; i++) { const x = h(i, 1) * W | 0, y = H * (0.42 + h(i, 2) * 0.5) | 0, n = 3 + h(i, 3) * 9 | 0; for (let k = 0; k < n; k++) { g.fillStyle = ['#8a4a22', '#a8622c', '#5a2c18', '#3c2018'][(h(i * 9 + k, 4) * 4) | 0]; g.fillRect(x + (h(k, i) * n | 0) - (n >> 1), y + (h(k, i + 50) * n * 0.6 | 0), 2 + (h(k, 7) * 3 | 0), 1 + (h(k, 8) * 2 | 0)); } if (i % 3 === 0) { g.fillStyle = '#6e3a1e'; g.fillRect(x, y, 1, 5 + h(i, 5) * 9 | 0); } }
  return Object.assign({}, A, { cv });
};
const HZ = 54, FERRUGEM = [-1.05, 28.2, 1, 'seda', '#6f6a5e', ferrugem], GANGUE = [   // [quem, x, z, quadro do corpo (MQ), arma de armas_arte.js, angulo dela]
  ['repositor', -6.7, 49.6, 17, 'taco', -50], ['agricultor', -5.7, 50.9, 17, 'machado', -55], ['operario', -2.7, 49.1, 17, 'fuzil', -30], ['domino2', -2.0, 50.9, 22, null, 0], ['corredora', -5.3, 48.3, 17, 'taco_pregos', -50],
  ['padeiro', -7.6, 48.5, 17, 'escopeta', 20], ['dona', -8.0, 50.7, 22, null, 0], ['estudante', -8.9, 51.6, 17, 'pe_de_cabra', -50], ['escritorio', -9.3, 49.3, 17, 'pistola', 30], ['vizinha', -3.3, 51.7, 8, null, 0]];
// quem segura arma: corpo, cabeca brava, a arma no cabo da pata de perto e, por cima, as duas patas de novo. Quadro de 104x72, o bicho a partir de x 26, pe na linha 63
const ESPECIE_HP = { repositor: 'caramelo', operario: 'urso', agricultor: 'onca', domino1: 'urso', domino2: 'caramelo', corredora: 'panda', padeiro: 'panda', dona: 'panda', estudante: 'onca', escritorio: 'onca', vizinha: 'urso' };
function folhaArmado(P, nome, id, q, arma, graus, sobe = 0) {   // sobe: a arma e as patas uns pixels acima (quem mira)
  if (P.A[nome]) return; const faz = v => {
    const c = P.tela(104, 72), g = c.getContext('2d'), f = muFolha(id, v, QL, QA), [dx, dy] = MQ.cabeca[q], X = 26, lado = x => (v ? QL - 1 - x : x), camada = l => g.drawImage(f, q * QL, l * QA, QL, QA, X, 0, QL, QA);
    camada(0); g.drawImage(f, CARA.brava * QL, QA * 2, QL, QA, X + (v ? -dx : dx), dy, QL, QA); camada(1);
    if (arma) { const M = [MQ.longe[ESPECIE_HP[id]][q], MQ.perto[ESPECIE_HP[id]][q]]; desenharArte(g, arma, X + lado(M[1][0]), M[1][1] - sobe, v ? -1 : 1, graus);
      for (const [mx, my] of M) g.drawImage(f, q * QL + lado(mx) - 3, my - 3, 7, 6, X + lado(mx) - 3, my - 3 - sobe, 7, 6); }
    return c; }; P.folha(nome, faz(false), 104, faz(true));
}
const ATIRADOR = [-3.1, 4.45, 53.45], PORTA_HP = [3.0, 51.6], VELHO2 = [-1.05, 46.8, 1, 'hatch', '#7d7466', ferrugem];
// os carros da calcada da direita: [z do meio, meio comprimento, altura]. Atras deles o holofote nao pega (tapado() faz a conta de verdade, do atirador ate o peito)
const COBRE_HP = [[28.2, 2.15, 1.4], [34.6, 2.0, 1.4], [40.1, 2.15, 1.4], [46.8, 2.0, 1.4]], PONTOS_HP = COBRE_HP.map(([z, m]) => [-0.75, z - m - 0.4]);
// os dois agachados atras do carro enferrujado: a cabeca (1,15) tem que ficar abaixo da linha do atirador (testes/testar_sunset1.js confere)
const ESCONDE_HP = { chaz: [-1.35, 25.45], lm: [-0.5, 24.75] };
function tapadoHospital(x, z, y) { for (let i = 1; i < 60; i++) { const k = i / 60, X = x + (ATIRADOR[0] - x) * k, Y = y + (ATIRADOR[1] + 0.9 - y) * k, Q = z + (ATIRADOR[2] - z) * k; if (Y > 1.4) return false; for (const [zc, m, h] of COBRE_HP) if (X > -2.0 && X < -0.1 && Math.abs(Q - zc) < m && Y < h) return true; } return false; }
function* montarHospital3d(P) {
  const S = yield* montarRua3d(P, [FERRUGEM, VELHO2], ferrugem), { TX } = P, W = KR.xd - KR.xe, H = 9.4, h2 = (i, k) => hash(i, k, 57); S.onibus.foi = true;
  const parede = P.textura(Math.round(W * TX), Math.round(H * TX), (r, g, w, h) => {
    r(0, h, w, h, '#6d6a72'); for (let i = 0; i < 700; i++) r(h2(i, 1) * w, h2(i, 2) * h, 6, 3, i % 2 ? '#5d5a63' : '#7b7880'); r(0, h, w, 8, '#44414a'); r(0, 14, w, 14, '#2e2b34');
    for (let a = 0; a < 3; a++) for (let i = 0; i < 9; i++) { const x = 22 + i * (w - 80) / 8, y = h - 100 - a * 92, v = h2(i, a + 5); r(x - 4, y + 54, 44, 58, '#35323c'); r(x, y + 50, 36, 50, v < 0.14 ? '#e8b060' : '#141422'); if (v > 0.62) { r(x, y + 50, 36, 6, '#8a6a46'); r(x + 2, y + 30, 32, 5, '#7a5a3a'); } else r(x + 17, y + 50, 2, 50, '#35323c'); }
    r(w / 2 - 62, 80, 124, 80, '#24222c'); r(w / 2 - 56, 74, 112, 74, '#08070d'); r(w / 2 - 1, 74, 2, 74, '#3a3844'); r(w / 2 - 92, 112, 184, 28, '#e4e0d4'); r(w / 2 - 92, 86, 184, 3, '#9a968c'); escreverPx(g, 'HOSPITAL', Math.round(w / 2 - 46), h - 106, '#1c6a4a');
    for (let i = 0; i < 30; i++) r(h2(i, 9) * w, h2(i, 10) * 60, 14, 2, '#8a2a24');
  }, () => [0.62, 0.55, 0.66]);
  const porta = P.textura(47, 79, (r, g, w, h) => { r(0, h, w, h, '#2a2c34'); r(3, h - 3, w - 6, h - 3, '#4d6a66'); r(6, h - 8, w - 12, 26, '#3f5955'); r(6, 34, w - 12, 28, '#3f5955'); r(w - 11, 40, 5, 3, '#c8c2b0'); for (let i = 0; i < 22; i++) r(h2(i, 21) * w, h2(i, 22) * h, 4, 6, '#7a4426'); r(9, h - 10, 29, 12, '#d8d2c0'); escreverPx(g, 'SERV', 13, 14, '#8a2a24'); });
  // a poca de luz: opaca, de borda pontilhada (a luz somada some aqui: o chao desta rua e pintado depois dela)
  const luz = P.textura(56, 56, (r, g) => { for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) { const d = Math.hypot(x - 27.5, y - 27.5) / 27.5, k = d < 0.62 ? 1 : d < 0.82 ? ((x + y) % 2 ? 1 : d < 0.72) : (x % 2 === 0 && y % 2 === 0 && d < 1); if (!k) continue; const v = h2(x, y + 90), c = d < 0.4 ? ['#c9bd94', '#beb188'] : d < 0.62 ? ['#a99c78', '#9d906e'] : ['#857a62', '#7a6f5a']; g.fillStyle = c[v < 0.5 ? 0 : 1]; g.fillRect(x, y, 1, 1); } });
  const coisas = S.coisas;
  S.coisas = () => {
    coisas(); P.chapa([KR.xe, H, HZ], [W, 0, 0], [0, -H, 0], parede, { um: 1 });
    P.bloco(ATIRADOR[0] - 1.3, ATIRADOR[1] - 0.22, HZ - 0.95, ATIRADOR[0] + 1.3, ATIRADOR[1], HZ, [0.2, 0.19, 0.24]); for (let i = 0; i < 6; i++) P.bloco(ATIRADOR[0] - 1.28 + i * 0.5, ATIRADOR[1], HZ - 0.95, ATIRADOR[0] - 1.22 + i * 0.5, ATIRADOR[1] + 0.34, HZ - 0.9, [0.14, 0.13, 0.17]);
    P.bloco(-4.3, 0, 49.7, -3.7, 0.85, 50.3, [0.22, 0.12, 0.08]);
    P.chapa([KR.xd - 0.03, 2.2, PORTA_HP[1] + 0.65], [0, 0, -1.3], [0, -2.2, 0], porta, { um: 1 });
    if (S.foco) { const F = S.foco, R = F.r; P.chapa([F.x - R, 0.05, F.z + R], [2 * R, 0, 0], [0, 0, -2 * R], luz, { m: [0.35 + F.k * 0.75, 0.33 + F.k * 0.75, 0.3 + F.k * 0.72], e: 1 }); }
  };
  return S;
}
async function roteiroHospital(P, liga) {
  const { sm, mix, cl } = P, PI = Math.PI, semPlaca = forca3d.sim, cam = (x, y, z, ax, ay, az) => P.olhaPara(x, y, z, ax, ay, az), som = (s, volume = 1, taxa = 1) => { tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); };
  P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); document.body.classList.add('jogo3d'); el3('').hidden = false; for (const n of ['jogo', 'obj', 'carrega']) el3(n).hidden = true;
  P.aoParar = () => { P.vigia = null; P.aoPisar = null; P.sobre = null; limpaJogo3d(); document.body.classList.remove('jogo3d'); el3('').hidden = true; };
  await folhasSoltas3d(P, 'chaz'); await P.traz(DADOS.cut8b, ['lmBackRun']); P.doJogo('lmParado', 'lmAndar', 'lmCorrer');
  await P.traz(DADOS.sunset); folhasDoInfectado3d(P); await new Promise(ok => muAbrirFolhas(ok)); for (const [id, , , q, arma, gr] of GANGUE) folhaArmado(P, 'hp_' + id, id, q, arma, gr); folhaArmado(P, 'hpAtirador', 'domino1', 17, 'fuzil', 15, 3);
  const obra = P.hospital ? null : montarHospital3d(P); if (obra) await P.fatias(() => { const t = performance.now() + 24; do { const r = obra.next(); if (r.done) { P.hospital = r.value; return true; } } while (performance.now() < t); return false; });
  const S = P.hospital; S.zera(); S.onibus.foi = true;
  if (!semPlaca) { const t0 = performance.now(); await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; }); }
  P.lugar = S;
  // quem anda nao sai da calcada da direita, e nao passa da fileira do carro enferrujado
  const bate = (x, z, r) => x < 0.3 + r || x > KR.xd - r - 0.15 || z < 0.3 || z > 25.2 || bateRua(x, z, r);
  const E = novoJogo3d(P, { quem: 'chaz', x: 1.7, z: 1.2, olha: 0, bate }), ch = E.lm, lm = P.ator('lm', { x: 1.1, z: 3.4, rumo: 0, costas: 'lmBackRun' }); P.info = { parte: 'andar', quem: E };
  P.aoPisar = a => som('passo_terra', a === ch ? 0.85 : 0.4, 1.2);
  // ---------- o que a rua ganha alem dela: a gangue, o atirador, o zumbi, a bala ----------
  const U = P.PXU, Z = { x: 0.9, z: 17.5, vivo: true, t: 0, ve: false, anda: false }, B = { t: 0 }, V = { atirador: 1, brilho: 0, gangue: true }, figuras = S.figuras, BOCA = [ATIRADOR[0] + 0.98, ATIRADOR[1] + 0.36, ATIRADOR[2] - 0.3];
  S.figuras = () => {
    figuras();
    if (Z.ve) { if (Z.vivo) P.poe('p3Zumbi0', Z.leva ? 19 : Z.anda ? (P.T * 6 | 0) % 8 : 0, Z.x, -P.A.p3Zumbi0.pe * U, Z.z, 72 * U, { sombra: 0.42, piso: 0 }); else P.poe('p3Chao0', Math.min(P.A.p3Chao0.n - 1, Z.t * 12 | 0), Z.x, -P.A.p3Chao0.pe * U, Z.z - 0.25, P.A.p3Chao0.h * U, { sombra: 0.3, piso: 0 }); }
    const fogo = 0.8 + 0.2 * Math.sin(P.T * 17) * Math.sin(P.T * 6.3); P.brilho(-4, 1.15, 50, 1.7, [1.0, 0.5, 0.15], 0.85 * fogo); P.brilho(-4, 0.95, 50, 0.5, [1.2, 0.9, 0.4], fogo);
    for (let i = 0; i < 10; i++) { const v = (P.T * (0.5 + (i % 3) * 0.2) + i * 0.13) % 1; P.ponto(-4 + Math.sin(i * 2.4 + P.T) * 0.22, 0.9 + v * 1.6, 50 + Math.cos(i) * 0.2, [1.3, 0.7, 0.2], 0.035 * (1 - v)); }
    if (V.gangue) GANGUE.forEach(([id, x, z], i) => { const f = 'hp_' + id, vira = x > -4, mexe = (P.T * 0.7 + i * 1.3) % 3 < 0.16 ? U : 0; P.poe(f, 0, x, mexe - P.A[f].pe * U, z, 72 * U, { flip: vira, sombra: 0.4, piso: 0 }); });
    if (V.atirador) P.poe('hpAtirador', 0, ATIRADOR[0], ATIRADOR[1] - P.A.hpAtirador.pe * U, ATIRADOR[2], 72 * U, { sombra: 0 });
    if (S.foco && S.foco.k > 0.05) { const F = S.foco; P.brilho(F.x, 0.5, F.z, 1.9, [1.0, 0.92, 0.66], 0.42 * F.k); for (let i = 1; i < 16; i++) { const k = i / 16; P.ponto(mix(BOCA[0], F.x, k), mix(BOCA[1], 0.1, k), mix(BOCA[2], F.z, k), [0.5, 0.46, 0.32], 0.02 + 0.05 * k); } }   // o feixe
    if (V.brilho > 0) { P.brilho(BOCA[0], BOCA[1], BOCA[2], 0.45 + Math.sin(P.T * 9) * 0.1, [1.2, 1.15, 0.9], V.brilho); }
    if (B.t > 0) { const k = 1 - B.t / B.dur; for (let i = 0; i < 70; i++) { const u = k * 1.25 - i * 0.012; if (u < 0 || u > 1) continue; P.ponto(mix(B.de[0], B.ate[0], u), mix(B.de[1], B.ate[1], u), mix(B.de[2], B.ate[2], u), [1.8 - i * 0.02, 1.5 - i * 0.02, 0.8], 0.04 * (1 - i / 70) + 0.008); } P.brilho(B.ate[0], B.ate[1], B.ate[2], 0.7, [1.3, 0.8, 0.4], k > 0.75 ? 0.8 : 0); }
  };
  const parar = P.aoParar; P.aoParar = () => { S.figuras = figuras; S.foco = null; S.tapa = 0; parar(); };
  const passo = dt => { B.t -= dt; Z.t += dt; };
  P.vigia = () => { S.tapa = E.manda && E.k > 0.5 ? 6.6 : 0; };   // arvore e poste entre a camera e ele somem
  // o LM vai na frente, olhando: e um percurso comum
  const guia = dt => { const alvo = Math.min(27.5, ch.z + 3.6), longe = alvo - lm.z; if (longe > 0.25) { P.vai(lm, 0.65 + Math.sin(lm.z * 0.21) * 0.15, alvo, Math.min(2.6, 0.9 + longe), dt); } else { lm.vel = 0; lm.rumo = 0; } };
  // ---------- ANTES: o percurso, sem nada avisando ----------
  E.yaw = E.yawA = 0; E.k = E.vista = 1; P.camera(() => lugarDaCamera3d(E), 0.6); P.escuro = 1; P.escuroAlvo = 0.12; liga(); await P.plano(0.4); ligaControle(E, true, 'Ir até o hospital', [1.6, 26]); evento('cena_jogavel', { quem: 'chaz', em: 'sunset1' });
  await P.ate(dt => { passoJogo3d(E, dt); guia(dt); passo(dt); if (ch.z > 9) Z.ve = false; return ch.z >= 22.6; }); evento('cena_jogavel_fim', { quem: 'chaz', em: 'sunset1' });
  // ---------- DURANTE: sem corte. A camera escorrega pro lado dele; tem alguem chegando atras ----------
  ligaControle(E, false); el3('').hidden = true; P.info.parte = 'cena'; P.escuroAlvo = 0.1; const de = [ch.x, ch.z];
  Object.assign(Z, { ve: true, anda: true, x: 0.95, z: 21.0 });
  P.camera(cam(3.45, 1.35, 25.6, 0.45, 0.85, 24.6), 1.0);
  await P.ate((dt, t) => { guia(dt); passo(dt); const a = P.vai(ch, 0.75, 25.0, 1.15, dt); if (Z.z < 23.6) Z.z += 0.95 * dt; else Z.anda = false; if (lm.z < 27.5) P.vai(lm, 1.3, 27.5, 1.3, dt); else lm.vel = 0; return t > 2.6 && a; });
  ch.vel = 0; ch.rumo = 0; som('zumbi_gemido', 0.9, 0.8); E.pose = ['chazParado', 0, false]; await P.plano(0.55, () => { passo(1 / 60); });
  // o estalo, em camera lenta: a bala vem la da frente, raspa a orelha dele e acha o zumbi
  P.corta(cam(3.9, 1.3, 24.55, 0.6, 0.98, 24.55)); P.camera(cam(3.65, 1.28, 24.55, 0.6, 0.98, 24.55), 0.4); som('tiro_fuzil', 1, 0.7); P.trem = 6; Object.assign(B, { t: 1.1, dur: 1.1, de: [0.62, 1.98, 29], ate: [Z.x, 1.28, Z.z] });
  await P.plano(1.1, (k, tt) => { const d = k < 1 ? 1.1 / 60 : 0; passo(d); B.t = Math.max(0.001, 1.1 * (1 - k)); if (tt > 0.62) E.pose = ['chazSusto', tt < 0.8 ? 0 : 1, false]; if (tt > 0.95) Z.leva = true; }); B.t = 0; Z.vivo = false; Z.t = 0; P.trem = 8; som('zumbi_gemido', 0.8, 0.6); som('golpe_pesado', 0.6);
  // o susto, de perto
  E.pose = ['chazSusto', 2, false]; P.corta(cam(2.75, 1.2, 24.95, 0.7, 0.95, 24.95)); P.camera(cam(2.45, 1.15, 24.97, 0.72, 0.95, 24.97), 0.35); som('grito_dor_cachorro', 0.5, 1.25);
  await P.plano(1.5, (k, tt, dt) => { passo(dt); E.pose[1] = 2 + (tt * 14 | 0) % 2; });
  // o LM puxa ele pra tras do carro (a camera vai pela rua, sem arvore no meio)
  E.pose = null; lm.x = 1.2; lm.z = 26.8; P.corta(cam(-3.9, 1.5, 21.6, -0.8, 0.75, 25.3)); P.camera(cam(-3.55, 1.3, 22.1, -0.85, 0.66, 25.3), 0.5);
  await P.ate((dt, tt) => { passo(dt); const a = P.vai(ch, ESCONDE_HP.chaz[0], ESCONDE_HP.chaz[1], 3.2, dt), b = P.vai(lm, ESCONDE_HP.lm[0], ESCONDE_HP.lm[1], 4.2, dt); return (a && b) || tt > 2.6; });
  ch.vel = lm.vel = 0; const treme = (n, i, vira) => () => [n, i + (P.T * 9 | 0) % 2, vira]; ch.gesto = treme('chazSusto', 4, true); lm.gesto = treme('lmSusto', 0, true); som('pano', 0.7); await P.plano(1.4, (k, tt, dt) => passo(dt));
  // ---------- DEPOIS: quem atirou. Por cima do capo ----------
  som('amb_fogueira', 0.5); P.corta(cam(-2.55, 1.15, 23.4, -2.2, 1.2, 40)); P.camera(cam(-2.55, 2.5, 24.4, -3.2, 2.2, HZ), 0.2); await P.plano(2.8, (k, t, dt) => passo(dt));
  P.corta(cam(-1.6, 4.4, 46.5, -3.0, 5.1, HZ)); P.camera(cam(-2.3, 4.9, 49.6, -2.95, 5.15, HZ), 0.4); V.brilho = 0.9; await P.plano(2.1, (k, t, dt) => { passo(dt); if (t > 1.4) V.brilho = 0; });
  P.corta(cam(-2.4, 1.5, 43.2, -3.8, 0.9, 50)); P.camera(cam(-4.2, 1.35, 44.6, -4.2, 0.9, 50), 0.22); await P.plano(3.2, (k, t, dt) => passo(dt));
  P.corta(cam(-3.3, 1.15, 45.4, -2.75, 0.94, 49.6)); P.camera(cam(-3.15, 1.1, 46.0, -2.75, 0.94, 49.6), 0.3); await P.plano(2.2, (k, t, dt) => passo(dt));
  // os dois, atras do carro: o susto vira raiva
  lm.gesto = treme('lmSusto', 0, true); ch.gesto = treme('chazSusto', 4, true); P.corta(cam(-2.85, 1.15, 22.75, -0.9, 0.82, 25.2)); P.camera(cam(-2.6, 1.08, 23.0, -0.9, 0.82, 25.2), 0.3); await P.plano(1.6, (k, t, dt) => passo(dt));
  lm.gesto = () => ['lmSusto', 2, true]; await P.plano(0.5); ch.gesto = () => ['chazSusto', 6, true]; await P.plano(2);
  // ---------- SEGUNDA PARTE: a travessia. O holofote do atirador varre a rua; de carro em carro ate a porta de servico ----------
  const J = P.info, foco = S.foco = { x: -1, z: 44, r: 1.55, k: 0 }; let visto = 0, tf = 0, ponto = 0, vezes = 0; V.brilho = 0;
  const bate2 = (x, z, r) => x < -2.6 + r || x > KR.xd - r - 0.1 || z < 23.2 || z > 52.9 || bateRua(x, z, r) || COBRE_HP.some(([zc, m]) => x > -2.0 - r && x < -0.1 + r && Math.abs(z - zc) < m + r);
  E.op.bate = bate2; ch.x = PONTOS_HP[0][0]; ch.z = PONTOS_HP[0][1]; lm.x = ESCONDE_HP.lm[0]; lm.z = ESCONDE_HP.lm[1]; ch.gesto = f => poseSolta3d(E, f); E.pose = null; ch.rumo = lm.rumo = 0; E.yaw = E.yawA = 0; E.pit = E.pitA = -0.02;
  const varre = dt => { tf += dt * (vezes > 2 ? 0.72 : 1); foco.z = 38 + 12.5 * Math.sin(tf * 0.42 + 1.2); foco.x = 0.1 + 1.5 * Math.sin(tf * 1.05); foco.k += (0.85 - foco.k) * Math.min(1, dt * 2); V.brilho = 0.55; };
  P.camera(() => lugarDaCamera3d(E), 0.9); som('arma_troca', 0.6, 0.7); await P.plano(1.5, (k, tt, dt) => { passo(dt); varre(dt); });
  J.parte = 'travessia'; J.foco = foco; J.pontos = PONTOS_HP; el3('').hidden = false; ligaControle(E, true, 'Chegar na porta de serviço', PORTA_HP); evento('cena_jogavel', { quem: 'chaz', em: 'sunset1b' });
  const noFoco = () => Math.hypot(ch.x - foco.x, ch.z - foco.z) < foco.r && !tapadoHospital(ch.x, ch.z, ch.vel < 0.15 ? 0.5 : 0.85);
  const segueLm = dt => { const [px, pz] = PONTOS_HP[ponto], q = ponto ? [px - 0.7, pz - 0.2] : ESCONDE_HP.lm; if (Math.hypot(q[0] - lm.x, q[1] - lm.z) > 0.12 && (lm.vel > 0.1 || Math.abs(foco.z - lm.z) > 3)) { const lado = q[1] - lm.z > 1.2; P.vai(lm, lado ? 0.55 : q[0], lado ? Math.min(q[1] - 1, lm.z + 1.5) : q[1], 3.4, dt); lm.gesto = null; } else { lm.vel = 0; lm.rumo = 0; lm.gesto = () => ['lmSusto', 2 + (P.T * 1.6 | 0) % 2, false]; } };
  const abaixado = () => ch.vel < 0.12 && tapadoHospital(ch.x, ch.z, 0.5);
  while (true) {
    const fim = await P.ate(dt => {
      passoJogo3d(E, dt); passo(dt); varre(dt); segueLm(dt);
      for (let i = ponto + 1; i < PONTOS_HP.length; i++) if (Math.hypot(ch.x - PONTOS_HP[i][0], ch.z - PONTOS_HP[i][1]) < 1.1 && tapadoHospital(ch.x, ch.z, 0.6)) ponto = J.ponto = i;
      visto = Math.max(0, visto + (noFoco() ? dt : -dt * 1.5)); J.visto = visto; J.escondido = abaixado(); E.pose = J.escondido ? ['chazSusto', 6 + (P.T * 1.6 | 0) % 2, false] : null;
      if (ch.x > PORTA_HP[0] - 0.75 && Math.abs(ch.z - PORTA_HP[1]) < 0.8) return 'porta'; return visto > 0.42 ? 'visto' : false; });
    if (fim === 'porta') break;
    // visto: o tiro bate no chao, do lado; ele pula de susto e volta pro ultimo carro
    vezes++; visto = 0; J.vezes = vezes; ligaControle(E, false); ch.vel = 0; som('tiro_fuzil', 1); P.trem = 9; Object.assign(B, { t: 0.2, dur: 0.2, de: BOCA, ate: [ch.x + 0.5, 0.05, ch.z + 0.35] }); E.pose = ['chazSusto', 1, false]; som('grito_dor_cachorro', 0.4, 1.25);
    await P.plano(0.75, (k, tt, dt) => { passo(dt); if (tt > 0.25) E.pose = ['chazSusto', 2 + (tt * 14 | 0) % 2, false]; }); P.escuroAlvo = 1; await P.plano(0.45); await P.plano(0.25, () => { P.escuro = 1; });
    [ch.x, ch.z] = PONTOS_HP[ponto]; tf = -1.4 / 0.42 - 1.2; E.pose = null; E.yaw = E.yawA = 0; ch.rumo = 0; P.escuroAlvo = 0.1; await P.plano(0.5, (k, tt, dt) => varre(dt)); ligaControle(E, true, 'Chegar na porta de serviço', PORTA_HP);
  }
  evento('cena_jogavel_fim', { quem: 'chaz', em: 'sunset1b' });
  // ---------- a porta: sem corte, a camera fica do lado de fora ----------
  const longe = dt => { foco.z += (27 - foco.z) * Math.min(1, dt * 1.6); foco.x += (-4 - foco.x) * Math.min(1, dt * 1.6); };   // a luz ja foi varrer o outro lado: senao o atirador veria os dois na porta
  ligaControle(E, false); el3('').hidden = true; J.parte = 'cena'; lm.x = 1.6; lm.z = Math.max(lm.z, 48.6); lm.gesto = null; E.pose = null; P.camera(cam(0.1, 1.35, 50.3, 3.3, 0.95, 51.5), 0.7);
  await P.ate((dt, tt) => { passo(dt); longe(dt); const a = P.vai(ch, 3.05, 51.75, 1.6, dt), b = P.vai(lm, 2.9, 50.4, 3.6, dt); return (a && b) || tt > 2.4; }); ch.vel = lm.vel = 0; ch.rumo = PI / 2; som('porta_range', 0.7); await P.plano(1.3, (k, tt, dt) => { passo(dt); longe(dt); });
  // ---------- o titulo ----------
  let titulo = 0; P.sobre = g => { if (titulo <= 0) return; g.save(); g.fillStyle = '#07050c'; g.globalAlpha = sm(cl(titulo / 0.8)); g.fillRect(0, 0, P.W, P.H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2a65a'; g.font = '40px Jersey10,ui-monospace,monospace'; g.fillText('CAPÍTULO 1: FEBRE', P.W / 2, P.H / 2 - 10);
    g.fillStyle = '#c9bde0'; g.font = '18px Jersey10,ui-monospace,monospace'; g.fillText('continua', P.W / 2, P.H / 2 + 22); g.restore(); };
  P.info.parte = 'titulo'; await P.plano(3.6, (k, t) => { titulo = t + 0.01; });
}
