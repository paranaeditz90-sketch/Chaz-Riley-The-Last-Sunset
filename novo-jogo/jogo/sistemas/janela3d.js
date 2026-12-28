// A JANELA (planos/roteiro "Sete minutos", aprovada pelo LM em 24/12/2026: "Constroi a janela"): os sete minutos entre o plantao (21:40) e o alerta (21:47),
// jogados em 2D com 3D no mesmo AP da luta (apartamento3d_lugar.js). Fica no fim da cena apartamento4 (dados/cena4.json, passo "janela3d") e volta no
// rotulo dele. As falas sao lidas de la, palavra por palavra; sem placa de video a conversa e a escolha seguem em 2D, com os mesmos passos.
// JOGO: a camera nas costas do LM, sem corte. Rilley espera na janela, o Chaz pede o leite condensado da cozinha. Nada na tela avisa do tempo: so o relogio
// da cozinha anda. CUTSCENE: a conversa. ESCOLHA: o mundo para e o LM responde. O que ele fez fica em historia.janela ('deu', 'ficou', 'tempo' ou
// 'ninguem' = nao foi falar) e muda o 21:50 (passoDoCaminho) e a luta (passoBalasAp, em apartamento3d.js).
const PASSOS_JAN = () => CENAS.apartamento4.passos, FALA_JAN = id => PASSOS_JAN().find(p => p.janela === id);
const JN = { x0: KA.p(150), x1: KA.p(198), y0: KA.p(50), y1: KA.p(90), meio: KA.p(174), z: KA.z1, sofa: KA.p(16), seg: 80, escolha: 6,   // sofa: a altura do assento. seg: quanto dura o tempo escondido
  rilley: [5.0, 1.24], fogao: [KA.p(253), 1.02], pia: [KA.p(290), 0.62], levanta: [KA.p(122), -0.4], espera: [7.86, 0.12], chaleira: [KA.p(304), 1.0],   // espera: a Frankie, do lado da mochila
  toca: 46,   // 21:44: a mae liga, com ou sem alguem esperando resposta
  sirenes: [[16, 1.2], [36, 2], [52, 3.2], [64, 4.6], [73, 6.5]] };   // o tempo passando se ouve e se ve: uma sirene cada vez mais perto e a luz dela no vidro (LM, 25/12/2026: compare com o Detroit)
const ICONE_MAO = 'M12 20V11h3v7h1V8h3v10h1V8h3v10h1v-7h3v13l-4 7h-9l-5-8 2-3zM9 19l3 4', ICONE_PUNHO = 'M10 14h4v-3h5v2h5v2h5v9l-4 7H14l-4-7z';
function acaoJanela3d(p) {
  if (p.acao === 'ligacaoResposta') { respostaLigacao(p.fez); proximoPasso(); return true; }
  if (p.acao === 'ligacaoPerdida') { if (naoAtendeu()) proximoPasso(); else irPraRotulo(p.ir); return true; }
  if (p.acao === 'ligacaoPula') { if (historia.ligacao) irPraRotulo(p.ir); else proximoPasso(); return true; }
  if (p.acao === 'mochilaResposta') { respostaMochila(p.fez); proximoPasso(); return true; }
  if (p.acao === 'janelaResposta') { respostaJanela(p.fez); proximoPasso(); return true; }
  if (p.acao !== 'janela3d') return false; const P = pode3d() ? palcoDoJogo() : null, esta = cena; historia.janela = historia.mochila = historia.ligacao = null; historia.agua = historia.armaVista = historia.brigadeiro = false; if (!P) { proximoPasso(); return true; }
  cena.esperando = { tipo: 'jogavel' }; const sai = () => { if (cena === esta) irPraRotulo(p.ir); };
  P.rodar((P, liga) => roteiroJanela3d(P, liga), sai).catch(e => { console.error('janela 3D:', e); janela2d(esta, p); }); return true;
}
// a placa caiu no meio: se ele ja respondeu, segue; senao a mesma conversa em 2D, do comeco
function janela2d(esta, p) { limparPalco(); if (cena !== esta || !cena.ativa || !cena.esperando || cena.esperando.tipo !== 'jogavel') return; cena.esperando = null; if (historia.janela) irPraRotulo(historia.mochila ? p.ir : 'mochila2d'); else proximoPasso(); }
function respostaJanela(r) {   // vale pro 3D e pro 2D. Quem nao recebeu as balas, ou ficou esperando, perde 1 de amizade
  if (historia.janela) return; historia.janela = r; if (r !== 'deu') mostrarRelacao({ entre: ['lm', 'rilley'], delta: -1 });
}

// ---------- o que esta cena poe a mais no AP: a TV ligada, o relogio, o predio por fora, o trinco e o reflexo ----------
async function montarJanela3d(P, S) {
  if (P.janela3d) return P.janela3d; const X = KA.p, T = {}, h2 = (a, b) => hash(a, b, 63), jan = P.tela(48, 30);
  T.tv = []; for (let i = 0; i < 10; i++) { const t = 1 + i * 0.4, c = jan.getContext('2d'); c.drawImage(jornalNaTV(t), 0, 0); T.tv.push(P.textura(48, 30, (r, g) => g.drawImage(jan, 0, 0))); }
  T.relogio = [0, 1, 2, 3, 4, 5, 6, 7].map(m => P.textura(9, 9, (r, g, w, h) => { r(0, 9, 9, 9, '#4a3a2e'); r(1, 8, 7, 7, '#efe6d2'); const a = (40 + m) / 60 * 2 * Math.PI, b = (9 + (40 + m) / 60) / 12 * 2 * Math.PI; for (const [q, n, cor] of [[b, 2, '#1a1310'], [a, 3, '#1a1310']]) for (let i = 0; i <= n; i++) r(4 + Math.round(Math.sin(q) * i), 5 + Math.round(Math.cos(q) * i), 1, 1, cor); }));
  // o predio por fora, com as cores da fachada em 2D (cenarios.js): tijolo, laje, a janela deles vazada e a do vizinho de baixo
  const x0 = -1.2, y0 = -2.6, W = Math.round(12.4 / KA.U), H = Math.round(7.6 / KA.U), px = x => (x - x0) / KA.U, py = y => (y - y0) / KA.U;
  T.fora = P.textura(W, H, (r, g, w, h) => {   // x cresce pra esquerda de quem olha de fora
    const R = (x, y, a, b, c) => r(w - x - a, y, a, b, c); r(0, h, w, h, '#4a3640'); for (let y = 0, l = 0; y < h; y += 6, l++) for (let x = (l % 2) * 6 - 12; x < w; x += 12) r(x, y + 6, 11, 5, h2(x + 40, l) < 0.15 ? '#523a44' : '#553e48');
    for (const y of [py(0) - 8, py(KA.alto) + 14]) { r(0, y, w, 8, '#5e4a52'); r(0, y, w, 1, '#7a6470'); }
    const vizinho = (x, y, acesa) => { R(x - 2, y + 2, 52, 44, '#2e2228'); R(x, y, 48, 40, acesa ? '#e8b468' : '#33304a'); if (acesa) R(x, y, 9, 40, '#c8506a'); else R(x, y, 48, 9, '#4a4466'); R(x + 23, y, 2, 40, '#2e2228'); R(x - 4, y - 42, 56, 2, '#7a6470'); };
    vizinho(px(JN.x0), py(JN.y1) - 128, true); vizinho(px(JN.x0) - 92, py(JN.y1) - 128, false); vizinho(px(JN.x0) + 92, py(JN.y1), false); vizinho(px(JN.x0) + 92, py(JN.y1) - 128, false);
    const a = Math.round(px(JN.x0)), b = Math.round(py(JN.y1)); R(a - 3, b + 3, 54, 46, '#2e2228'); R(a - 5, b - 42, 58, 3, '#7a6470'); R(a - 5, b - 45, 58, 1, '#33262c'); g.clearRect(w - a - 48, h - b, 48, 40); R(a, b, 5, 40, '#8a3a3a'); R(a + 43, b, 5, 40, '#8a3a3a'); for (let i = 0; i < 40; i += 4) { R(a + 2, b - i, 1, 3, '#6a2a2a'); R(a + 45, b - i, 1, 3, '#6a2a2a'); } R(a + 23, b, 2, 40, '#4a3a2a');
  }, (u, v) => { const x = x0 + (1 - u) * 12.4, y = y0 + (1 - v) * 7.6, l = 0.62 / (1 + ((x - JN.meio) ** 2 + (y - 1.7) ** 2) * 0.9), n = 0.3 / (1 + ((x - JN.meio) ** 2 + (y + 1.6) ** 2) * 1.4); return [0.5 + l + n, 0.47 + l * 0.8 + n * 0.75, 0.68 + l * 0.42 + n * 0.3]; });
  T.vidro = P.textura(48, 40, (r, g, w, h) => { for (let i = 0; i < h; i++) { r(6 + i * 0.5 | 0, h - i, 5, 1, 'rgba(120,140,220,1)'); r(30 + i * 0.4 | 0, h - i, 3, 1, 'rgba(120,140,220,1)'); } });
  // o reflexo dos dois no vidro, de noite. A cidade ja vem pintada atras, apagada e longe dos rostos: somar luz por cima dela riscava a cara dos dois.
  // So a cabeca e os ombros: o 3 do peito nao aparece virado. baixa: quantos pontos o LM abaixou a cabeca
  // pose: o LM do reflexo atua com as poses de 'esperando' da ligacao (respira, pisca, desvia, encara). pis: Rilley de olho fechado
  const Z = 3, reflexo = (pose, boca, pis, baixa) => P.textura(48 * Z, 40 * Z, (r, g, w, h) => {
    const c = P.tela(w, h), q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.fillStyle = '#141633'; q.fillRect(0, 0, w, h); q.fillStyle = '#1b1c3e'; q.fillRect(0, 54, w, h - 54); q.fillStyle = '#0f1026'; for (const [x, y, a] of [[0, 78, 22], [22, 66, 14], [52, 72, 24], [80, 60, 12], [126, 70, 18]]) q.fillRect(x, y, a, h - y); q.fillStyle = '#9a7f52'; for (const [x, y] of [[4, 88], [10, 98], [27, 60], [72, 66], [134, 64], [139, 84], [58, 58], [16, 82]]) q.fillRect(x, y, 2, 2);
    const cabeca = (id, x, y, esc, vira, k, de, q0) => { const t = P.tela(52, 64), u = t.getContext('2d'); u.drawImage(de, q0 * 52, 0, 52, 64, 0, 0, 52, 64); if (k) u.drawImage(imgs[ROSTOS.personagens[id].folha], (ROSTOS.emocoes.length * 2 + k - 1) * 52, 0, 52, 64, 0, 0, 52, 64); q.save(); q.translate(x + (vira ? 52 * esc : 0), y); q.scale(vira ? -esc : esc, esc); q.globalAlpha = 1; const m = P.tela(52, 64), v = m.getContext('2d'); v.drawImage(t, 0, 0); v.globalCompositeOperation = 'source-in'; v.fillStyle = '#141633'; v.fillRect(0, 0, 52, 64); q.drawImage(m, 0, 0); q.globalAlpha = 0.66; q.drawImage(t, 0, 0); q.restore(); };
    cabeca('lm', -14, 53 + baixa, 1.75, false, 0, P.A.lmFone.cv, quadroLig(pose)[1]); cabeca('rilley', 62, 57, 1.75, true, boca, imgs.rilleyParado, pis ? 13 : 0); g.drawImage(c, 0, 0);
  });
  const feitos = {}; T.reflexo = (...a) => feitos[a.join()] || (feitos[a.join()] = reflexo(...a));
  const solta = P.tela(8, 8), s = solta.getContext('2d'); [['#5a6a8a', 1, 0, 6, 8], ['#e8ecf4', 1, 0, 6, 2], ['#3a5ab0', 1, 3, 6, 3], ['#d8dce8', 2, 0, 1, 8]].forEach(([c, x, y, a, b]) => { s.fillStyle = c; s.fillRect(x, y, a, b); }); s.fillStyle = '#100a15'; s.fillRect(0, 0, 1, 8); s.fillRect(7, 0, 1, 8); P.folha('janLata', solta);
  await P.traz(DADOS.janela); await montarMochila3d(P); await montarLigacao3d(P); P.doJogo('rilleyPegar', 'lmAgacha'); for (const id of AMIGOS_AP) if (!P.A['jan' + id]) P.caras(id, ['bravo', 'triste', 'surpreso'], 'jan' + id);
  for (const n of ['rilleyMao', 'rilleyPalma', 'cartuchoCai', 'lmFone']) { const A = P.A[n]; if (A.cv) continue; A.cv = P.tela(A.w, A.h); const g = A.cv.getContext('2d'), I = g.createImageData(A.w, A.h); I.data.set(A.d); g.putImageData(I, 0, 0); }
  return P.janela3d = T;
}
// a mesma mao fora de foco: cada ponto vira a media dos vizinhos
function foraDeFoco(P, nome, q, raio) {
  const A = P.A[nome], k = nome + q; if (!A.mole) A.mole = {}; if (A.mole[k]) return A.mole[k]; const w = A.fw, h = A.h, c = P.tela(w, h), g = c.getContext('2d'), I = g.createImageData(w, h), n = (raio * 2 + 1) ** 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, v = 0, b = 0, a = 0; for (let j = -raio; j <= raio; j++) for (let i = -raio; i <= raio; i++) { const X = Math.max(0, x + i), Y = Math.min(h - 1, Math.max(0, y + j)); if (X >= w) continue; const o = (Y * A.w + q * w + X) * 4, m = A.d[o + 3]; r += A.d[o] * m; v += A.d[o + 1] * m; b += A.d[o + 2] * m; a += m; } const o = (y * w + x) * 4; if (a) { I.data[o] = r / a; I.data[o + 1] = v / a; I.data[o + 2] = b / a; I.data[o + 3] = a / n; } }
  g.putImageData(I, 0, 0); return A.mole[k] = c;
}

// ---------- o roteiro ----------
async function roteiroJanela3d(P, liga) {
  const semPlaca = forca3d.sim, { cl, mix, sm } = P, PI = Math.PI, raiz = document.getElementById('palco'), esta = cena, toca = (s, volume = 1, taxa = 1) => { tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); }; let ligado = false;
  P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); raiz.style.opacity = 0; P.mostra2d = 1; document.body.classList.add('jogo3d', 'janela3d'); el3('').hidden = false; for (const n of ['jogo', 'obj', 'carrega', 'compras']) el3(n).hidden = true;
  P.aoParar = () => { raiz.style.opacity = ''; P.mostra2d = false; P.vigia = P.aoPisar = null; limpaJogo3d(); document.body.classList.remove('jogo3d', 'janela3d'); el3('').hidden = true; if (P.ap3d) P.ap3d.zera(); };
  const t0 = performance.now(), espera = setTimeout(() => { if (!ligado && palcoAtual === P && P.ativo) el3('carrega').hidden = false; }, 700);
  await preparaAp3d(P); await P.fatias(() => adiantarAp3d(performance.now() + 24)); const S = P.ap3d; if (!S) throw new Error('o AP nao montou'); S.zera(); const T = await montarJanela3d(P, S);
  if (!semPlaca) await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  P.lugar = S; clearTimeout(espera); el3('carrega').hidden = true;

  // ---------- quem esta na sala, no lugar da cena 2D ----------
  const at = cena.atores, X = KA.p, info = P.info = { parte: 'lado', tempo: 0, falou: false, leite: 0, fora: false, reflexo: 0, trinco: 0, para: false, sirene: 0, baixa: 0, rel: 0, abriu: false, luz: null };   // leite: 0 na mochila, 1 na mao do LM, 2 com o Chaz
  const fundo = { rilley: 0.18, chaz: -0.16, frankie: 0.1 }, G = { S, amigos: [], lm: null };
  const E = novoJogo3d(P, { quem: 'lm', x: X(at.lm.x), z: at.lm.sentado ? 1.2 : 0, olha: at.lm.olha * PI / 2, cima: A3.camera, bate: (x, z, r) => bateAp(G, x, z, r, null) || G.amigos.some(a => !a.y && Math.hypot(a.x - x, a.z - z) < 0.3 + r) }), lm = E.lm; G.lm = S.quem = lm;
  // corte seco: cada um ja nasce virado pro lado certo. Sem isto a virada (vista3d) tocava depois do corte
  const olhaCorte = () => { const c = P.cam, o = info.cOlho; if (o && (Math.hypot(c.x - o[0], c.z - o[1]) > 0.9 || Math.abs(angulo3d(c.yaw - o[2])) > 0.5)) for (const b of G.amigos) b.tras = undefined; info.cOlho = [c.x, c.z, c.yaw]; };
  const pose = a => fala => { olhaCorte(); if (a.folha) return a.folha; const id = a.id, g = info.para ? null : vista3d(E, a, azimute3d(E, a)), anda = a.vel > 0.12, v = a.vira; if (g) return [id + 'SoltoVira', g[0] ? 1 : 0, g[0] ? false : g[1]]; if (id === 'frankie' && !a.tras && !anda && !fala && info.parte === 'andar' && !historia.mochila && !a.rota.length) { const t = info.rel % 6, n = t < 2.2 ? '' : t < 2.3 ? 'espiaX' : t < 3.9 ? 'espia' : t < 4 ? 'espiaP' : t < 4.1 ? 'pendeX' : t < 5.3 ? 'pende' : ''; if (n) return [...quadroMoc(id, n), v]; }   // ela espia a mochila e olha de volta, esperando
    if (a.tras) return [id + 'Costas', anda ? 1 + (a.dist / 0.29 | 0) % 4 : 0, false]; if (anda) return [id + 'Andar', a.dist / 0.15 | 0, v]; const C = P.A['jan' + id]; return fala || a.cara ? ['jan' + id, Math.max(0, C.emo.indexOf(a.cara)) * 3 + (fala ? 1 + (P.T * 8 | 0) % 2 : 0), v] : [id + 'Parado', info.para ? 0 : a.t / 0.14 | 0, v]; };
  for (const id of AMIGOS_AP) { const q = at[id], a = P.ator(id, { x: X(q.x), z: fundo[id], rumo: q.olha * PI / 2, rota: [] }); a.gesto = pose(a); G.amigos.push(a); } const [ri, cz, fr] = ['rilley', 'chaz', 'frankie'].map(id => P.atores[id]); ri.cara = 'bravo';
  const senta = at.lm.sentado ? folhaSentadaAp(P, at.lm) : null; if (senta) { E.pose = [senta, 0, false]; lm.y = P.A[senta].chao * P.PXU; lm.sombra = 0; }
  const poeAtor = (a, x, z, rumo, y = 0) => { Object.assign(a, { x, y, z, rumo, vel: 0, rota: [], folha: null, oculto: false, alfa: 1, frente: 0, sombra: y ? 0 : undefined, tras: undefined, frenteA: undefined }); };
  // rota: [x, z, velocidade] | ['sobe' ou 'desce', x, z] | funcao
  function seguirRota(a, dt) {
    const w = a.rota[0]; if (!w) { a.vel = 0; return; } if (typeof w === 'function') { a.rota.shift(); w(); return; }
    if (typeof w[0] === 'string') { if (!w.de) { w.de = [a.x, a.y, a.z]; w.t = 0; a.rumo = Math.atan2(w[1] - a.x, w[2] - a.z); a.vel = 0; toca('pano', 0.7, 1.2); } const k = cl((w.t += dt) / 0.34), y = w[0] === 'sobe' ? JN.sofa : 0; a.x = mix(w.de[0], w[1], k); a.z = mix(w.de[2], w[2], k); a.y = mix(w.de[1], y, k) + Math.sin(k * PI) * 0.24; a.sombra = 0; if (k >= 1) { a.y = y; a.sombra = y ? 0 : undefined; a.rota.shift(); toca('sentar', 0.5, 1.2); } return; }
    if (P.vai(a, w[0], w[1], w[2] || 1.7, dt)) a.rota.shift();
  }
  S.passo = dt => {   // o mundo. Desde 26/12/2026 ele nao para nem na escolha
    if (info.para) return; info.rel += dt; if (info.luz && (info.luz.t += dt) > 3.4) info.luz = null; for (const a of G.amigos) { seguirRota(a, dt); if (a.frenteA !== undefined && !a.rota.length && !a.vel) a.rumo = vira3d(a.rumo, a.frenteA, Math.min(1, dt * 7)); }
    if (info.parte === 'andar') { const n = JN.sirenes.filter(q => q[0] <= info.tempo).length; info.tempo += dt; const m = JN.sirenes.filter(q => q[0] <= info.tempo).length; if (m > n) { info.luz = { t: 0, f: m / JN.sirenes.length }; toca('vida_sirene_longe', JN.sirenes[m - 1][1]); evento('janela_sirene', { n: m }); } } info.sirene += dt; if (!semPlaca) { info.sem = P.semPlaca ? (info.sem || 0) + dt : 0; if (info.sem > 2.5) P.falhou(new Error('a placa caiu')); }
  };
  P.vigia = dt => {   // quem fica entre a camera e o LM vira sombra, como na luta
    if (info.parte !== 'andar') return; for (const a of G.amigos) { const p = P.proj(a.x, 0.8, a.z), q = P.proj(lm.x, 0.8, lm.z), perto = q[2] - 0.5 - p[2], some = perto <= 0 ? 1 : Math.abs(p[0] - q[0]) < 62 ? 0.3 : 1; a.alfa = a.alfa === undefined ? 1 : a.alfa; a.alfa += ((E.k < 0.5 ? cl((longe3d(a, lm) - 0.7) / 0.6) : some) - a.alfa) * Math.min(1, dt * 7); }
  };
  P.aoPisar = a => toca('passo_madeira', (a.id === 'lm' ? 0.8 : 0.45) / (1 + longe3d(a, lm) * 0.18), a.id === 'lm' ? 1 : 1.1);

  // ---------- o que se ve a mais ----------
  S.extras = () => {
    const c = P.cam, C_ = P.chapa; if (c.z < KA.z1) { const f = T.tv[(P.T / 0.4 | 0) % T.tv.length]; C_([X(84), X(32), 1.594], [X(24), 0, 0], [0, -X(15), 0], f, { m: [1.05, 1.05, 1.1] }); C_([X(243), X(98), KA.z1 - 0.006], [X(9), 0, 0], [0, -X(9), 0], T.relogio[Math.min(7, info.tempo / JN.seg * 7 | 0)], { m: [0.95, 0.92, 0.84] }); }
    if (c.z < KA.z1 && info.reflexo > 0) { const b = P.falando === 'rilley' && P.tFala < P.durFala ? 1 + (P.T * 8 | 0) % 2 : 0; C_([JN.x0, JN.y1, KA.z1 - 0.004], [JN.x1 - JN.x0, 0, 0], [0, JN.y0 - JN.y1, 0], T.reflexo(info.lmR || 'dec', info.baixa ? 0 : b, !b && info.riP ? 1 : 0, [0, 2, 5][info.baixa]), { m: [1, 1, 1.05] }); for (const [a, b, w, h, cor] of [[173, 90, 2, 40, '#6a4a2e'], [150, 90, 2, 40, '#6a4a2e'], [196, 90, 2, 40, '#6a4a2e']]) { const l = rgb01(cor); C_([X(a), X(b), KA.z1 - 0.008], [X(w), 0, 0], [0, -X(h), 0], l, { m: [0.95, 0.9, 0.9] }); } }
    if (info.trinco > 0 && c.z < KA.z1) { const k = sm(info.trinco - 1), a = mix(0.1, 1.35, k), L = 0.2, y = 1.5, dx = Math.sin(a) * L, dy = Math.cos(a) * L, e = 0.05, l = [0.78, 0.74, 0.66]; P.bloco(JN.meio - 0.05, y - 0.07, KA.z1 - 0.05, JN.meio + 0.05, y + 0.07, KA.z1 - 0.01, [0.42, 0.38, 0.34]); C_([JN.meio - e * Math.cos(a), y + e * Math.sin(a), KA.z1 - 0.06], [e * 2 * Math.cos(a), -e * 2 * Math.sin(a), 0], [dx, dy, 0], l); }
    if (info.fora) { const w = 12.4, h = 7.6; C_([x0f + w, y0f + h, KA.z1 + 0.08], [-w, 0, 0], [0, -h, 0], T.fora); C_([JN.x1, JN.y1, KA.z1 + 0.06], [JN.x0 - JN.x1, 0, 0], [0, JN.y0 - JN.y1, 0], T.vidro, { soma: 0.16 }); }
  }; const x0f = -1.2, y0f = -2.6;
  S.gente = () => {
    P.brilho(X(96), X(24), 1.45, 1.0, [0.35, 0.5, 0.85], 0.22 + 0.08 * Math.sin(P.T * 7) * Math.sin(P.T * 2.3));
    if (info.leite === 1 && !lm.oculto && info.parte === 'andar') { const r = lm.rumo + 0.9; P.poe('janLata', 0, lm.x + Math.sin(r) * 0.26, 0.52, lm.z + Math.cos(r) * 0.26, 8 * P.PXU, { sombra: 0, frente: lm.tras ? 0.1 : 0.4 }); } if (info.leite === 2) P.poe('janLata', 0, X(287), X(28), 1.45, 8 * P.PXU, { sombra: 0 });
    if (info.luz && !info.fora) { const { t, f } = info.luz, k = cl(t / 0.7) * cl((3.4 - t) / 0.9) * (0.35 + 0.65 * f), x = mix(JN.x1 + 0.3, JN.x0 - 0.3, t / 3.4), c = (t * 2.8 | 0) % 2 ? [0.95, 0.1, 0.14] : [0.15, 0.25, 1]; P.brilho(x, 1.95, KA.z1 - 0.12, 0.75, c, 0.75 * k); P.brilho(mix(x, JN.meio, 0.3), 2.6, 0.7, 1.7, c, 0.26 * k * f); }   // a viatura passando la embaixo: a luz varre o vidro e a parede
    chaleiraAp(P, info.rel); bancoAp(P, cz); if (info.lataChao) P.poe('janLata', 0, info.lataChao[0], 0, info.lataChao[1], 8 * P.PXU, { sombra: 0.14 }); if (info.bala) P.poe('cartuchoCai', 1, lm.x + 0.42, E.pose && E.pose[1] ? 0.02 : 0.24, lm.z, 13 * P.PXU, { sombra: 0, frente: 0.5 });
    if (info.fora) { const t = info.sirene, k = cl(t / 0.8) * cl((4.4 - t) / 1.2), f = (t * 2.6 | 0) % 2; P.brilho(mix(8.4, 1.2, cl(t / 4.4)), -0.6, KA.z1 + 0.35, 2.6, f ? [0.9, 0.1, 0.12] : [0.16, 0.25, 1], 0.5 * k); for (const a of [lm, ri]) P.brilho(a.x, a.y + 1.0, a.z - 0.02, 0.8, f ? [0.9, 0.1, 0.12] : [0.16, 0.25, 1], 0.3 * k); }   // uma ambulancia passa la embaixo. Os dois estao se olhando
  };

  // ---------- a mao de perto ----------
  const naSala = () => { for (const a of G.amigos) a.frente = 0.55; };   // com a camera alta o boneco deita um pouco pra tras: sem isto a cabeca entra na geladeira e na parede
  let mao = null; const barras = k => { if (k > 0.01) barrasAp(P, k); else P.sobre = mao; };
  const desenha = (g, nome, q, x, y, foco, vira) => { const A = P.A[nome]; g.save(); g.imageSmoothingEnabled = false; if (vira) { g.translate(480, 0); g.scale(-1, 1); } if (foco < 0.99) { g.globalAlpha = 1; g.drawImage(foraDeFoco(P, nome, q, 2), x, y, 480, A.h * 3); } if (foco > 0.01) { g.globalAlpha = foco; g.drawImage(A.cv, q * A.fw, 0, A.fw, A.h, x, y, 480, A.h * 3); } g.restore(); };
  const voa = (seg, alvo, cada) => { const de = Object.assign({}, P.cam); return P.plano(seg, (k, t, dt) => { const s = sm(k), a = alvo(); if (cada) cada(dt, k, t); P.corta({ x: mix(de.x, a.x, s), y: mix(de.y, a.y, s), z: mix(de.z, a.z, s), yaw: de.yaw + angulo3d(a.yaw - de.yaw) * s, pit: mix(de.pit, a.pit, s), rol: 0 }); }); };
  const marca = id => { const f = FALA_JAN(id); esta.falasVistas.push({ n: esta.falasVistas.length + 1, t: +tempo.toFixed(2), falante: f.fala, falanteId: f.fala, texto: f.texto, falado: f.texto, rubricas: [] }); return f; }, diz = (id, o) => { const f = marca(id); return P.fala(f.fala, f.texto, o); };

  // ---------- 1. o quadro da cena 2D vira 3D por baixo. Rilley aponta a janela e vai; o Chaz ja esta na cozinha ----------
  P.corta(ladoAp(P)); barras(1); P.escuro = P.escuroAlvo = 0; ligado = true; liga(); await P.plano(0.06); await P.plano(0.35, k => { raiz.style.opacity = k; }); raiz.style.opacity = ''; P.mostra2d = false;
  naSala(); cz.rota = [[X(150), -0.7], [X(230), -0.3], JN.fogao]; cz.frenteA = 0;
  await P.plano(0.5); await P.plano(0.5, () => { ri.rumo = vira3d(ri.rumo, 0.45, 0.2); }); await P.plano(0.5, () => { ri.rumo = vira3d(ri.rumo, PI / 2, 0.2); });   // olha pra janela, volta nele
  fr.rota = [[X(70), -1.1], [X(250), -0.8], JN.espera]; fr.frenteA = -1.1;   // ela fica do lado da mochila, de olho nela
  ri.rota = [[X(128), 0.3], [JN.rilley[0] - 0.1, 0.62], ['sobe', ...JN.rilley]]; ri.frenteA = 0; await P.plano(0.7); info.parte = 'gira';
  const lev = { x: lm.x, y: lm.y, z: lm.z }; E.yaw = E.yawA = 0; let de = 0;
  await voa(2.3, () => lugarDaCamera3d(E), (dt, k, t) => { barras(1 - k * 1.3); if (t < 0.85) return; if (E.pose) { E.pose = null; lm.sombra = undefined; toca('pano', 0.6); } de = cl(de + dt / 0.32); if (de < 1) { lm.y = mix(lev.y, 0, de) + Math.sin(de * PI) * 0.1; lm.z = mix(lev.z, 0.62, de); return; } lm.y = 0; if (P.vai(lm, ...JN.levanta, 1.6, dt)) lm.rumo = vira3d(lm.rumo, 0, Math.min(1, dt * 7)); }); barras(0); P.sobre = null;

  // ---------- 2. JOGO: dois chamam ao mesmo tempo ----------
  const perto = (x, z) => Math.hypot(lm.x - x, lm.z - z); let quer = null, pega = 0, some = null;
  const pegar = (fn, em) => { pega = 0.62; E.pose = ['lmAgacha', 0]; lm.vel = 0; lm.rumo = Math.atan2(em[0] - lm.x, em[1] - lm.z); some = fn; toca('mochila', 0.6); };
  const porAgua = () => { pega = 1.7; E.pose = false; lm.vel = 0; lm.rumo = Math.atan2(JN.chaleira[0] - lm.x, 1.5 - lm.z); toca('vida_agua', 0.8); some = () => { historia.agua = true; info.chama = info.rel; evento('janela_agua', {}); }; };   // a agua do cafe: na luta ela esta fervendo (sistemas/apartamento3d.js)
  function avisoDaqui() {
    if (pega > 0) { P.aviso(null); return; } let m = 9, a = null; const v = (d, lim, x) => { if (d < lim && d < m) { m = d; a = x; } };
    if (!info.falou && !info.perdeu && ri.y > 0 && !ri.rota.length) v(perto(ri.x, ri.z), 1.42, { texto: nomes('Falar com Rilley'), em: [ri.x + 0.6, 2.25, ri.z], f: () => { quer = 'rilley'; } });
    if (info.pediu && !historia.mochila && !info.perdeu) v(perto(X(KA.mochila[0]), KA.mochila[1]), 1.15, { texto: 'Abrir a mochila', em: [X(KA.mochila[0]), 0.75, KA.mochila[1]], f: () => pegar(() => { quer = 'mochila'; }, [X(KA.mochila[0]), KA.mochila[1]]) });
    if (!historia.agua) v(perto(...JN.chaleira), 1.25, { texto: 'Pôr água pro café', em: [JN.chaleira[0], 1.35, 1.5], f: porAgua });
    if (info.lataChao && info.parte === 'andar') { const l = info.lataChao; v(perto(...l), 1.1, { texto: 'Pegar o leite condensado', em: [l[0], 0.62, l[1]], f: () => pegar(() => { info.lataChao = null; info.leite = 1; toca('lata_pega', 0.6); }, l) }); }
    if (info.leite === 1) v(perto(cz.x, cz.z), 1.2, { texto: nomes('Entregar pro Chaz'), em: [cz.x, 2.0, cz.z], f: () => { info.leite = 2; toca('lata_pega', 0.6, 0.9); cz.pulo = 1; evento('janela_leite', { fez: 'entregou' }); } });
    if (info.falou || historia.mochila) v(perto(X(150), 0.9), 0.95, { texto: 'Sentar', em: [X(150), 1.15, 1.2], f: () => { quer = 'sofa'; } });
    P.aviso(a && { id: a.texto, texto: a.texto, x: a.em[0], y: a.em[1], z: a.em[2], fazer: a.f });
  }
  const jogar = async ate => {   // devolve 'rilley', 'mochila', 'sofa' ou 'tempo'
    info.parte = 'andar'; quer = null; ligaControle(E, true, ''); el3('obj').hidden = true;
    await P.ate(dt => { if (pega > 0) { pega -= dt; if (E.pose) E.pose[1] = pega > 0.5 || pega < 0.12 ? 0 : 1; if (pega < 0.3 && some) { some(); some = null; } if (pega <= 0) E.pose = null; cameraJogo3d(E); } else passoJogo3d(E, dt); avisoDaqui(); if (!info.pediu && info.tempo > 1.1) { info.pediu = true; const f = FALA_JAN('leite'); P.diz(f.fala, f.texto); } else if (info.pediu && P.falando && P.tFala > P.durFala + 0.9) P.cala(); return pega <= 0 && (quer || info.tempo > ate || (!historia.ligacao && info.tempo >= JN.toca)); });
    P.aviso(null); P.cala(); ligaControle(E, false); lm.vel = 0; info.parte = 'cena'; const q = quer || (!historia.ligacao && info.tempo >= JN.toca && info.tempo <= ate ? 'celular' : 'tempo'); quer = null; return q;
  };
  const deCostas = (x, z, yaw) => { poeAtor(lm, x, z, yaw); E.pose = null; E.cara = ''; poeAtor(ri, ...JN.rilley, 0, JN.sofa); ri.cara = info.falou ? '' : 'bravo'; poeAtor(cz, ...JN.fogao, 0); poeAtor(fr, ...(historia.mochila ? JN.pia : JN.espera), historia.mochila ? 0 : -1.1); naSala(); E.yaw = E.yawA = yaw; E.k = E.vista = 1; P.corta(() => lugarDaCamera3d(E)); };
  const N = { E, S, info, lm, ri, cz, fr, toca, diz, poeAtor, esta, raiz, marca, parou: () => {}, mao: f => { mao = f; } };
  evento('cena_jogavel', { quem: 'lm', em: 'janela3d' });
  for (let ate = JN.seg; ;) {
    const q = await jogar(ate); if (q === 'rilley') { info.falou = true; await conversa(); info.emCima = historia.janela === 'tempo'; } else if (q === 'mochila') { await conversaMochila(P, N); info.emCima = false; } else if (q === 'celular') { await tocaSozinho(); info.emCima = false; } else break;
    if (historia.ligacao === 'atendeu' && !info.ligou) { info.ligou = true; info.emCima = false; info.perdeu = true; await conversaLigacao(P, N, q === 'rilley' ? { x: 4.9, desce: [3.8, JN.sofa, 0.1] } : { x: 7.0 }); if (info.tempo >= JN.seg - 1) break; deCostas(9.45, -0.3, -PI / 2); if (!historia.janela && !historia.mochila) info.perdeu = false; else ate = Math.min(JN.seg, info.tempo + 26); continue; }   // so da tempo de duas pessoas
    if (JN.seg - info.tempo < 10 || (historia.janela && historia.mochila && info.leite > 1)) break; info.emCima = false; if (q === 'rilley') deCostas(X(150), -0.25, 0.6); else if (q === 'celular') deCostas(info.onde[0], info.onde[1], info.onde[2]); else deCostas(6.1, -0.2, -0.55); if (historia.janela && historia.mochila) ate = Math.min(JN.seg, info.tempo + 26);
  }
  // quem ficou esperando desiste. Ninguem fala nada
  if (!historia.janela) { respostaJanela('ninguem'); poeAtor(ri, ...JN.rilley, 0, JN.sofa + 0.16); P.corta(P.olhaPara(3.7, 1.75, -0.5, 4.95, 1.55, 1.3)); P.camera(P.olhaPara(3.8, 1.74, -0.35, 4.95, 1.55, 1.3), 2); lm.oculto = true; await P.plano(1.7, (k, t) => { if (t > 0.45) ri.frenteA = -2.2; }); lm.oculto = false; }
  if (!historia.mochila) { historia.mochila = 'ninguem'; await montarMochila3d(P); await desisteMochila(P, N); }
  await sofa(); evento('cena_jogavel_fim', { quem: 'lm', em: 'janela3d' }); if (cena !== esta) throw 'fim';

  // 21:44 e ninguem esperando resposta: o celular toca com ele no meio da sala
  async function tocaSozinho() {
    const x = lm.x, z = lm.z, l = x > 5.2 ? -1 : 1, g0 = lm.gesto, t0 = P.T; info.onde = [x, z, E.yaw]; E.pose = null; lm.rumo = PI / 2; let n = 'para'; lm.gesto = () => atoLig(P, n, false, t0); for (const a of [ri, cz, fr]) a.alfa = 1; lm.alfa = 1;
    P.corta(P.olhaPara(x + 1.5 * l, 1.3, Math.max(-2.5, z - 1.5), x, 1.05, z)); P.camera(P.olhaPara(x + 1.35 * l, 1.28, Math.max(-2.4, z - 1.3), x, 1.05, z), 1.4); toca('celular_toque', 0.6); await P.plano(0.3); n = 'solta'; await P.plano(0.55); n = 'apoia'; toca('mochila', 0.4); await P.plano(0.25);
    lm.oculto = true; P.corta(P.olhaPara(3.6, 1.5, -2.3, 6.2, 1.2, 0.9)); P.camera(P.olhaPara(3.75, 1.5, -2.15, 6.2, 1.2, 0.9), 9); const lC = DADOS.mochila.nomes.chazPanela, gC = cz.gesto; let tC = -1; cz.gesto = () => { const t = tC < 0 ? -1 : P.T - tC, n = t < 0 ? 0 : t < 0.35 ? 'para' : t < 0.9 ? 'ergue' : t < 1.5 ? 'ergue2' : t < 1.8 ? 'para' : t > 4.4 && t < 5.2 ? 'ergue' : 0; return ['chazPanela', lC.indexOf(n || 'mexe' + (P.T * 5 | 0) % 4), false]; };   // o Chaz ouve: a colher para, a orelha sobe, e ele volta a mexer
    await tocaLigacao(P, N, { reage: k => { if (k === 'toca') { tC = P.T; fr.frenteA = -PI / 2; } } }); cz.gesto = gC; fr.frenteA = undefined; lm.oculto = false; n = 'solta'; P.corta(P.olhaPara(x + 1.15 * l, 1.24, z - 0.75, x, 1.1, z)); P.camera(P.olhaPara(x + 1.0 * l, 1.23, z - 0.66, x, 1.12, z), 2); await P.plano(0.95); n = 'para'; await P.plano(0.5); lm.gesto = g0;   // a cara dele, depois
  }
  // ---------- 3. A CONVERSA ----------
  async function conversa() {
    evento('janela_conversa', {}); ri.cara = ''; poeAtor(cz, ...JN.fogao, 0); poeAtor(fr, ...JN.pia, 0);
    // a mao no trinco: Rilley tranca a janela, como a TV mandou
    lm.oculto = true; poeAtor(ri, JN.meio + 0.3, 1.62, -PI / 2, 0.86); ri.folha = ['rilleyPegar', 0, true]; info.trinco = 1; P.corta(P.olhaPara(4.4, 1.74, 0.02, 4.82, 1.72, 1.9)); P.camera(P.olhaPara(4.46, 1.72, 0.18, 4.82, 1.7, 1.9), 2.2);
    await P.plano(0.6, (k, t) => { ri.folha[1] = Math.min(4, t / 0.09 | 0); }); toca('chave', 0.7, 1.1); await P.plano(0.3, k => { info.trinco = 1 + k; ri.folha[1] = k < 0.5 ? 4 : 3; ri.y = 0.86 - 0.05 * sm(k); }); info.trinco = 2; P.trem = 0.5; await P.plano(0.22); ri.folha = ['rilleyParado', 0, false]; await P.plano(0.45);
    // Rilley olha pra mochila no chao da cozinha, com os outros dois ali do lado. E a mochila que explica a pergunta. Fechada: a Frankie ainda nao sabe
    info.trinco = 0; ri.oculto = true; poeAtor(cz, X(264), 0.42, 0); poeAtor(fr, X(294), 0.3, 0); P.corta(P.olhaPara(6.2, 1.25, -0.5, 6.62, 0.16, 0.9)); P.camera(P.olhaPara(6.26, 1.12, -0.28, 6.62, 0.16, 0.9), 1.5); await P.plano(1.25); poeAtor(cz, ...JN.fogao, 0); poeAtor(fr, ...JN.pia, 0);
    // de fora do predio: a pergunta sai abafada pelo vidro. So o jogador ve o que passa la embaixo
    info.trinco = 0; info.fora = true; info.sirene = 0; poeAtor(lm, 3.62, -0.7, PI / 2, 0.8); poeAtor(ri, 4.94, -0.7, -PI / 2, 0.8); E.cara = ''; somAmbiente([{ som: 'amb_vento', vol: 0.5 }, { som: 'amb_rua_transito', vol: 0.25 }, { som: 'sirene_loop', vol: 0.12 }]);
    P.corta(P.olhaPara(5.35, 1.75, 4.5, 4.62, 1.72, 1.9)); P.camera(P.olhaPara(5.05, 1.8, 3.9, 4.66, 1.82, 1.9), 4.5); await P.plano(1.15); await diz('pergunta', { seg: 2.7 });
    // por cima do ombro de Rilley: o rosto dele no "Ta."
    info.fora = false; somAmbiente(esta.def.somAmbiente || []); poeAtor(ri, 5.1, 0.12, -PI / 2, JN.sofa - 0.12); poeAtor(lm, 4.1, 1.2, PI / 2, JN.sofa); lm.frente = 0.5; P.corta(P.olhaPara(6.3, 1.86, 1.15, 4.1, 1.56, 0.86)); P.camera(P.olhaPara(6.15, 1.84, 1.15, 4.1, 1.57, 0.88), 2.4); await P.plano(0.45); await diz('ta', { seg: 1.1 });
    // a mao aberta na frente, o LM atras. Na hora de escolher o foco passa da mao pra cara dele
    poeAtor(ri, 5.42, 0.5, -PI / 2, JN.sofa + 0.14); poeAtor(lm, 3.8, 0.1, PI / 2, JN.sofa); let mq = 0, foco = 1, sobe = 0; const cam4 = k => P.olhaPara(mix(4.7, 4.68, k), 1.75, mix(1.84, 1.7, k), mix(4.52, 4.5, k), 1.5, 0.1);
    P.sobre = mao = g => desenha(g, 'rilleyMao', mq, -64, Math.round(mix(220, 58, sobe)), foco); P.desfoca = 0.75; P.corta(cam4(0)); await P.plano(0.4, k => { sobe = sm(k); }); sobe = 1; E.cara = 'surpreso'; await diz('pede', { seg: 1.7, fn: (k, t) => { if (t > 0.75) E.cara = ''; } }); E.cara = '';
    // 21:44. Se Rilley e a segunda pessoa, o celular toca aqui, com a mao ainda estendida atras dele (sistemas/ligacao3d.js)
    if (segundaConversa('rilley')) {
      P.sobre = mao = null; P.desfoca = 0; lm.oculto = true; const aR = atuaLig(P, 'rilleyEspera', 'rilley'), gR = ri.gesto; ri.gesto = aR.gesto; aR.faz('pede');
      P.corta(P.olhaPara(3.62, 1.74, -0.12, 4.75, 1.62, 0.42)); P.camera(P.olhaPara(3.72, 1.74, -0.06, 4.78, 1.62, 0.42), 9); const lig = await tocaLigacao(P, N, { reage: k => aR.faz(k === 'toca' ? [['alerta', 0.28], ['cel', 0.75], ['pede', 1.1], ['celR', 0.5], ['pede', 0.9], ['cansa', 1.2], ['cansaC', 0.7], ['cansa', 9]] : k === 'atendeu' ? [['cel', 0.35], ['pede', 9]] : [['cansaC', 0.4], ['cansa', 9]]) });
      if (lig === 'atendeu') { aR.faz([['pede', 0.3], ['cansa', 0.35], ['cansaC', 0.35], ['recolhe', 0.3], ['murcha', 0.8], ['murchaP', 0.13], ['desvia', 9]]); await P.plano(2.65); ri.rumo = ri.frenteA = 0.95; ri.deCostas = true; ri.gesto = gR; await P.plano(0.8); respostaJanela('tempo'); lm.oculto = false; return; }   // o braco cansa, desce, a orelha cai, e Rilley volta pra janela
      aR.faz('cansa', ['cansa', 'fala0', 'fala1']); await diz('ligAtendeR', { seg: 1.4 }); ri.gesto = gR; lm.oculto = false; ri.oculto = true; E.cara = ''; P.corta(cam4(0)); P.camera(cam4(1), 2); await P.plano(0.5); await diz('ligDepois', { seg: 1.35 }); await P.plano(0.25); N.parou(); ri.oculto = false; mq = 0; sobe = 0; foco = 1; P.sobre = mao = g => desenha(g, 'rilleyMao', mq, -64, Math.round(mix(220, 58, sobe)), foco); P.desfoca = 0.75; P.corta(cam4(0)); await P.plano(0.4, k => { sobe = sm(k); }); sobe = 1; await P.plano(0.35);
    }
    evento('cena_escolha', { cena: esta.id, id: 'balas', opcoes: ['Dar as balas', 'Ficar com elas'], segundos: JN.escolha }); P.volume('amb_apartamento', 0.45, 0.3); toca('decide_abre'); raiz.classList.add('perto');
    // o mundo nao para (LM, 26/12/2026: "Faz os dois"): o LM olha a mao aberta, desvia, engole, encara. Do outro lado, a espera: pisca, e o braco vai cansando
    const aL = atuaLig(P, 'lmFone', 'lm', true), aRi = atuaLig(P, 'rilleyEspera', 'rilley', false), gL = lm.gesto, gRi = ri.gesto; lm.gesto = aL.gesto; ri.gesto = aRi.gesto;
    aL.faz([['decM', 1.0], ['dec', 0.7], ['decL', 1.0], ['decE', 0.3], ['decM', 0.8], ['decC', 0.6], ['dec', 0.5], ['decM', 9]]); aRi.faz([['pede', 1.7], ['alerta', 0.35], ['pede', 1.2], ['cansa', 1.3], ['cansaC', 0.5], ['cansa', 9]]);
    const r = P.decidiu = await P.decide([{ id: 'deu', texto: 'DAR AS BALAS', icone: ICONE_MAO }, { id: 'ficou', texto: 'FICAR COM ELAS', icone: ICONE_PUNHO }], JN.escolha, (k, t) => { const s = sm(t / 0.8); foco = 1 - s; P.desfoca = 0.75 * (1 - s); sobe = 1 - 0.15 * sm(k) + 0.012 * Math.sin(t * 5.3) * (0.4 + k); mq = t > 5.35 ? 1 : 0; P.corta(cam4(sm(k))); }); raiz.classList.remove('perto'); if (r !== 'tempo') { lm.gesto = gL; ri.gesto = gRi; }
    P.volume('amb_apartamento', 1, 0.6); escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: 'lm', conversa: 'cena:' + esta.id, com: 'rilley', no: 'balas', pergunta: '', escolha: r, marca: r, opcoes: [] }); evento('cena_escolheu', { cena: esta.id, id: 'balas', escolha: r });
    if (r === 'deu') {
      // ele tira as balas agachado na mochila, com a Frankie de costas ali do lado
      P.sobre = mao = null; P.desfoca = 0; ri.oculto = true; poeAtor(lm, 5.86, 0.35, PI / 2); lm.oculto = false; E.pose = ['lmAgacha', 1]; P.corta(P.olhaPara(5.7, 0.86, -1.75, 6.5, 0.8, 0.9)); P.camera(P.olhaPara(5.82, 0.82, -1.35, 6.5, 0.78, 0.9), 2.6); toca('mochila', 0.5);
      await P.plano(2.5, (k, t) => { E.pose[1] = t > 1.25 || t % 0.62 < 0.18 ? 0 : 1; if (t > 0.5 && !lm.ouviu) { lm.ouviu = 1; toca('recarga', 0.45, 1.15); } if (t > 1.1 && lm.ouviu < 2) { lm.ouviu = 2; toca('recarga', 0.45, 1.05); } if (t > 1.1) fr.frenteA = -PI / 2; if (t > 2.05) fr.frenteA = 0; info.bala = t > 0.45 && t < 1.25 ? 1 : 0; }); info.bala = 0;
      // de cima, bala por bala
      E.pose = null; lm.oculto = ri.oculto = true; let nb = 0, cai = 0, fecha = 0, tB = -9, puxa = 0; const afunda = () => Math.round(14 + 5 * Math.max(0, 1 - (P.T - tB) / 0.17) + puxa), lugar = [[-34, -26], [2, -36], [34, -22], [-16, 12], [18, 16], [4, -8]];
      P.sobre = mao = g => { desenha(g, 'rilleyPalma', fecha || nb, 0, afunda(), 1); if (!fecha && cai > 0 && nb < 6) { const A = P.A.cartuchoCai, k = cai * cai, t = mix(235, 146, k), [dx, dy] = lugar[nb]; g.save(); g.imageSmoothingEnabled = false; g.drawImage(A.cv, (nb + (cai * 3 | 0)) % 4 * 40, 0, 40, 40, Math.round(240 + dx - t / 2), Math.round(mix(-150, 170 + dy, k) - t / 2), t, t); g.restore(); } };
      P.desfoca = 1; P.corta(P.olhaPara(6.1, 1.7, 0.0, 6.12, 0, 0.35)); await P.plano(0.25); for (; nb < 6;) { await P.plano(0.27, k => { cai = k; }); nb++; cai = 0; tB = P.T; toca('capsula', 0.75, 0.9 + nb * 0.03); await P.plano(0.1); } await P.plano(0.3); fecha = 7; await P.plano(0.12); fecha = 8; toca('pano', 0.6, 0.9); await P.plano(0.75, (k, t) => { puxa = t < 0.12 ? -4 * t / 0.12 : -4 + 64 * sm((t - 0.12) / 0.63); });   // a mao fechada recolhe
    } else {   // ficou, ou o tempo acabou: a mao fecha vazia
      const s0 = sobe; if (r === 'ficou') { foco = 1; P.desfoca = 0; } else { aL.faz('decM'); aRi.faz([['cansa', 0.5], ['cansaC', 0.5], ['recolhe', 9]]); await P.plano(0.3, k => { foco = sm(k); P.desfoca = 0.6 * sm(k); }); } if (r === 'ficou') { P.sobre = mao = g => desenha(g, 'rilleyMao', mq, -64, Math.round(mix(220, 58, sobe)), 0); await diz('porque', { seg: 1.7, fn: k => { sobe = s0 * (1 - sm((k - 0.3) * 2.4)); mq = k > 0.26 ? 1 : 0; } }); }
      else { await P.plano(0.4); toca('pano', 0.5, 0.9); mq = 1; await P.plano(0.14); mq = 2; await P.plano(0.7); await P.plano(0.55, k => { sobe = s0 * (1 - sm(k)); }); }
    }
    P.sobre = mao = null; P.desfoca = 0; E.cara = ''; lm.gesto = gL; ri.gesto = gRi; respostaJanela(r);
    if (r === 'tempo') { poeAtor(ri, 5.1, 1.24, 0, JN.sofa); poeAtor(lm, 4.0, 1.24, 0, JN.sofa); naSala(); lm.frente = 0.55; P.corta(P.olhaPara(3.7, 1.7, -2.3, 4.7, 1.3, 1.4)); P.camera(P.olhaPara(3.85, 1.68, -1.9, 4.7, 1.32, 1.4), 2.8); await P.plano(2.4); }   // ninguem fala nada
    else { lm.oculto = ri.oculto = true; info.reflexo = 1; P.corta(P.olhaPara(4.76, 1.76, 0.6, 4.76, 1.74, 1.9)); P.camera(P.olhaPara(4.78, 1.74, 0.82, 4.78, 1.72, 1.9), 4);
      const resp = t => t % 1.2 < 0.6 ? 'dec' : 'decR', lmR = t => t < 0.7 ? resp(t) : t < 0.82 ? 'decP' : t < 1.45 ? 'decM' : t < 1.57 ? 'decMP' : t < 2.3 ? 'decC' : t < 2.42 ? 'decP' : resp(t);   // ouve, pisca, desvia, encara, assenta
      info.lmR = 'dec'; await P.plano(0.55, (k, t) => { info.riP = t > 0.22 && t < 0.34; }); info.riP = false; await diz(r === 'deu' ? 'olhaDeu' : 'olhaFicou', { fn: (k, t) => { info.lmR = lmR(t); } });
      info.lmR = 'decM'; info.baixa = 1; await P.plano(0.12); info.baixa = 2; await P.plano(0.45, (k, t) => { info.lmR = t < 0.14 ? 'decMP' : 'decM'; }); info.baixa = info.reflexo = 0; info.lmR = null; }
    lm.oculto = ri.oculto = false; ri.folha = null;
  }
  // ---------- 4. ele se joga no sofa. No baque, corta seco pro alerta, com todo mundo ja no lugar ----------
  async function sofa() {
    if (info.leite > 1) await brigadeiroPronto(P, N);
    info.parte = 'sofa'; poeAtor(ri, 4.94, 1.24, 0, JN.sofa); naSala(); const cima = info.emCima, S0 = folhaSentadaAp(P, Object.assign({}, at.lm, { sentado: true, olha: -1 })), chao = P.A[S0].chao * P.PXU; poeAtor(lm, X(146), cima ? 1.2 : 0.15, 0, cima ? JN.sofa : 0); if (cima) lm.frente = 0.6; E.pose = null;   // emCima: o tempo acabou, e o LM ja estava de pe no sofa
    P.corta(P.olhaPara(5.35, 1.25, -2.35, 4.35, 1.12, 1.1)); P.camera(P.olhaPara(5.25, 1.22, -2.15, 4.33, 1.12, 1.1), 1.7); if (cima) await P.plano(0.55); else await P.ate(dt => P.vai(lm, X(146), 0.72, 1.5, dt)); await P.plano(0.14, () => { lm.vel = 0; lm.rumo = vira3d(lm.rumo, -PI / 2, 0.4); }); lm.rumo = -PI / 2;
    await P.plano(0.4, k => { lm.z = mix(cima ? 1.2 : 0.72, 1.2, k); lm.y = Math.sin(k * PI) * 0.34 + mix(cima ? JN.sofa : 0, chao, k); lm.sombra = 0; lm.frente = 0.6; if (k > 0.2) E.pose = [S0, 0, false]; }); toca('sentar', 1.4, 0.8); P.trem = 2.2; ri.pulo = 1; await P.plano(0.12); lm.frente = 0;
  }
}
