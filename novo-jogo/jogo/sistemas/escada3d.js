// A ESCADA (Cena 6, escada6) FILMADA NO PALCO, no mesmo lugar da escolha (escada_decisao.js), em tres trechos: o urso chegando ("chega"), o que vem depois do
// tiro ("tiro") e o que vem depois de abaixar a arma ("abaixou"). As falas, na mesma ordem, saem de dados/cena6.json. O passo "escada3d" {parte} toca o trecho
// inteiro e pula pro passo que vem depois dele; sem placa de video ele passa direto e a cena segue em 2D, como era.
// Quem atua sao marionetes montadas com os desenhos aprovados (sistemas/marionete3d.js): todo gesto recua, vai e assenta, e quem escuta tambem se mexe.
let semEscada3d = false;
// o lugar 3D fica pronto no escuro do comeco da cena, aos pedacos, pra nao engasgar no corte (chamado por montarEscada, sistemas/cena6.js)
function adiantaEscada3d() {
  const P = pode3d() && !forca3d.sim ? palcoDoJogo() : null; if (!P) return;
  const feito = f => { try { f(); } catch (e) { console.warn('escada adiantada:', e); } };
  P.traz(DADOS.escada6).then(() => P.traz(DADOS.costas)).then(() => { setTimeout(() => feito(() => { if (!P.escada6) P.escada6 = montarEscada3D(P); setTimeout(() => feito(() => fundosDaEscada6(P, P.escada6)), 60); }), 60); }).catch(() => {});
}
function acaoEscada3d(p) {
  if (p.acao !== 'escada3d') return false; const P = !semEscada3d && pode3d() && !forca3d.sim ? palcoDoJogo() : null, esta = cena; if (!P) { semEscada3d = false; proximoPasso(); return true; }
  cena.esperando = { tipo: 'jogavel' }; const chega = p.parte === 'chega', roteiro = chega ? roteiroChega6 : (P, liga) => roteiroDepois6(P, liga, p.parte);
  const pula = () => { if (cena !== esta) return; const acoes = esta.def.passos.map(q => q.acao); cena.i = (chega ? acoes.indexOf('decidirEscada') : acoes.lastIndexOf('corte')) - 1; cena.esperando = null;
    if (chega) { const C = c6(), l = cena.atores.lm; C.seguem = null; C.urso = { x: 318, de: 318, ate: 318, t: 0, seg: 1, q: 5, estado: 'fixo' }; if (l) { l.mirando = l.arma = true; l.olha = 1; l.emocao = 'bravo'; } }   // como a cena de lado deixaria tudo
    proximoPasso(); desenhar(); };
  P.rodar(roteiro, pula).catch(e => { console.error('escada 3D:', e); limparPalco(); if (cena === esta && cena.ativa) { cena.esperando = null; proximoPasso(); } }); return true;
}

const TIRO6 = {   // onde cada um esta no patamar: atras do LM, fora do quadro da escolha
  lm: [-0.62, 0], frankie: [1.4, -1], rilley: [0.7, -2.2], chaz: [-0.9, -2.3], urso: [0.95, 1.05],
};
const chaveNaPata6 = (dx, dy, f) => chave6(dx + QL / 2 + f * 23, dy + 61), chavePega6 = q => (dx, dy, f) => {   // os dedos passam por cima da chave
  const [mx, my] = PEGAR.mao[q], x = dx + (f > 0 ? mx : QL - 1 - mx), y = dy + my, c = novoCanvas(5, 5), g = c.getContext('2d'); g.drawImage(ctx.canvas, x - 2, y - 2, 5, 5, 0, 0, 5, 5); chave6(x, y + 4); ctx.drawImage(c, x - 2, y - 2);
};   // a chave na pata de quem esta agachado, e na de quem acabou de pegar
// o pano ainda no braco: os pixels do mesmo pano caido (quadro 7 do urso), no lugar de onde ele escorrega. 0: no braco; 1 a 4: escorregando
function panoDoUrso6(P) {
  const im = imgs.ursoEscada, c = P.tela(400, QA), g = c.getContext('2d', { willReadFrequently: true }), pano = P.tela(12, 7), h = pano.getContext('2d', { willReadFrequently: true });
  h.drawImage(im, 7 * 80 + 19, 55, 12, 7, 0, 0, 12, 7); { const d = h.getImageData(0, 0, 12, 7); for (let i = 0; i < d.data.length; i += 4) { const [r, q, b] = d.data.slice(i, i + 3); if (!(r > 150 && b > 110) && !(r > 140 && q < 60)) d.data[i + 3] = 0; } h.putImageData(d, 0, 0); }
  const cai = [[[34, 49], [40, 49]], [[33, 50], [39, 49]], [[30, 51], [34, 51]], [[26, 53]], [[21, 54]]];   // do braco ate o chao, escorregando
  cai.forEach((ps, k) => { g.drawImage(im, 7 * 80, 0, 80, QA, k * 80, 0, 80, QA); g.drawImage(im, 7 * 80 + 32, 55, 12, 7, k * 80 + 19, 55, 12, 7); for (const [x, y] of ps) g.drawImage(pano, k * 80 + x, y); });
  P.folha('pano6', c, 80);
}

// atras deles: o lance de escada que sobe pro terceiro e, la em cima, a porta aberta com a TV azul ligada (a mesma do comeco da cena)
const TRAS6 = { z: -3.1, n: 6, passo: 0.46, alto: 0.27, fim: -7.4 };
function fundosDaEscada6(P, S) {
  if (S.temTras) return; S.temTras = true; const K = TRAS6, W = ES6.x1 - ES6.x0, TX = P.TX, topo = K.n * K.alto, TETO = 4.6, h2 = (i, k) => hash(i, k, 57), base = S.luz, C3 = [0, 0, 0];
  // a luz de quem atua: a do lugar mais o que a lanterna devolve dos degraus (S.rebate) e o clarao do tiro (S.clarao)
  S.rebate = 0; S.clarao = 0; S.frio = 1; S.luz = (x, y, z) => { const l = base(x, y, z), r = S.rebate, c = S.clarao; C3[0] = l[0] + r * 0.86 + c * 1.5; C3[1] = l[1] + r * 0.9 + c * 1.2; C3[2] = l[2] + r + c * 0.7; return C3; };
  const tv = (x, y, z) => { const e = 0.95 / (1 + ((x - 0.9) ** 2 + (y - topo - 0.9) ** 2 + (z + 6.6) ** 2) * 0.32); C3[0] = 0.1 + e * 0.42; C3[1] = 0.11 + e * 0.58; C3[2] = 0.17 + e * 1.1; return C3; };
  const pedra = (r, w, h, s) => { r(0, h, w, h, '#5c5964'); for (let i = 0; i < w * h / 60; i++) r(h2(i, s) * w, h2(i, s + 1) * h, 2, 1, i % 2 ? '#53505b' : '#66636f'); }, T = {}, comp = -4 - K.fim;
  T.pisa = P.textura(W * TX, K.passo * TX, (r, g, w, h) => { pedra(r, w, h, 3); r(0, 2, w, 2, '#928e9a'); }, (u, v) => tv(ES6.x0 + u * W, topo * 0.5, -4.6));
  T.espelho = P.textura(W * TX, K.alto * TX, (r, g, w, h) => { pedra(r, w, h, 7); r(0, h, w, 1, '#8a8692'); r(0, 2, w, 2, '#33303b'); }, (u, v) => { const l = tv(ES6.x0 + u * W, topo * 0.4, -4); l[0] *= 0.7; l[1] *= 0.7; l[2] *= 0.7; return l; });
  T.piso = P.textura(W * TX, 1.7 * TX, (r, g, w, h) => pedra(r, w, h, 11), (u, v) => tv(ES6.x0 + u * W, topo, K.fim + v * 1.7));
  T.fim = P.textura(W * TX, (TETO - topo) * TX, (r, g, w, h) => {
    r(0, h, w, h, '#4c4a58'); for (let i = 0; i < 60; i++) r(h2(i, 21) * w, h2(i, 22) * h, 2 + i % 3, 1, i % 3 ? '#454350' : '#555362');
    const a = w * 0.52; r(a - 4, 80, 48, 80, '#4a3a2a'); r(a, 76, 40, 76, '#10131f'); g.fillStyle = '#c8c0a8'; g.font = '700 26px system-ui,sans-serif'; g.textAlign = 'center'; g.save(); g.translate(a - 26, h - 56); g.scale(-1, 1); g.fillText('3', 0, 0); g.restore();   // quem olha esta parede ve ela ao contrario
    r(a + 20, 22, 18, 2, '#8a6a4a'); r(a + 22, 20, 2, 20, '#6a4a2e'); r(a + 35, 20, 2, 20, '#6a4a2e'); r(a + 24, 25, 10, 3, '#e8e8e2'); r(a + 26, 27, 6, 2, '#c8803a');   // a mesa com o prato
  }, (u, v) => tv(ES6.x0 + u * W, TETO - v * (TETO - topo), K.fim));
  T.lado = P.textura(comp * TX, (TETO + 0.2) * TX, (r, g, w, h) => { r(0, h, w, h, '#4c4a58'); for (let y = 0; y < h; y += 12) r(0, y, w, 1, '#413f4c'); for (let i = 0; i < 90; i++) r(h2(i, 31) * w, h2(i, 32) * h, 2 + i % 3, 1, i % 3 ? '#454350' : '#555362'); }, (u, v) => tv(ES6.x0, TETO - v * (TETO + 0.2), K.fim + (1 - u) * comp));
  const frente = S.coisas, breu = [0.035, 0.036, 0.055]; S.tras = false;
  S.coisas = () => {
    frente(); P.chapa([ES6.x0, TETO, ES6.fundo], [W, 0, 0], [0, 0, K.fim - ES6.fundo], breu); if (!S.tras) return; const p = 1 + S.tv * 0.22, m = [p, p, p + S.tv * 0.2];
    for (let i = 0; i < K.n; i++) { const z = K.z - i * K.passo; P.chapa([ES6.x0, (i + 1) * K.alto, z], [W, 0, 0], [0, -K.alto, 0], T.espelho, { m }); P.chapa([ES6.x0, (i + 1) * K.alto, z - K.passo], [W, 0, 0], [0, 0, K.passo], T.pisa, { m }); }
    const zt = K.z - K.n * K.passo; P.chapa([ES6.x0, topo, K.fim], [W, 0, 0], [0, 0, zt - K.fim], T.piso, { m }); P.chapa([ES6.x0, TETO, K.fim], [W, 0, 0], [0, topo - TETO, 0], T.fim, { m });
    P.chapa([ES6.x0, TETO, -4], [0, 0, -comp], [0, -TETO - 0.2, 0], T.lado, { m }); P.chapa([ES6.x1, TETO, -4], [0, 0, -comp], [0, -TETO - 0.2, 0], T.lado, { m });
    const x = ES6.x0 + W * 0.52 + 0.36, liga = 0.55 + S.tv * 0.45; P.chapa([x - 0.24, topo + 1.42, K.fim + 0.02], [0.42, 0, 0], [0, -0.3, 0], [0.5 * liga, 0.68 * liga, 1.15 * liga], { e: 1 }); P.brilho(x - 0.03, topo + 1.25, K.fim + 0.1, 1.5, [0.12, 0.2, 0.42], liga);
  };
}

// tudo que os tres trechos usam: o lugar com os fundos, os quatro atores, o urso e o que caiu dele
async function abreEscada6(P) {
  const { PXU } = P, cam = (x, y, z, ax, ay, az) => P.olhaPara(x, y, z, ax, ay, az); P.cheio = P.emPe = true; P.cabe();
  P.aoParar = () => { P.vigia = P.sobre = null; const S = P.escada6; if (S) { S.tras = S.semDir = false; S.rebate = S.clarao = 0; if (S.passoBase) S.passo = S.passoBase; } limpaMarionetes(P); };
  await P.traz(DADOS.escada6); await P.traz(DADOS.costas); P.doJogo('rilleyParado', 'rilleyAndar'); const S = P.lugar = P.escada6 || (P.escada6 = montarEscada3D(P)); fundosDaEscada6(P, S); if (!P.A.objs6) P.folha('objs6', imgs.objetosEscada, 32); if (!P.A.pano6) panoDoUrso6(P);
  if (!P.A.chave6p) { const c = P.tela(32, 32), antes = ctx; ctx = c.getContext('2d'); try { chave6(14, 30); } finally { ctx = antes; } P.folha('chave6p', c, 32); }   // a chave caida: a mesma que vai pra pata do Chaz
  // o urso: q quadro, ou fala: true (4 e 5, abrindo a boca e o braco). ofega: quanto o corpo sobe e desce
  const M = { sombra: 0.3, urso: null, folha: 'urso', ux: TIRO6.urso[0], uz: TIRO6.urso[1], uy: degrauEs6(TIRO6.urso[1]), ofega: 0, luz: 0.95, objs: [], t: 0 }, G = {}, m = {};
  for (const id of ['lm', 'frankie', 'rilley', 'chaz']) { G[id] = P.ator(id, { x: TIRO6[id][0], z: TIRO6[id][1], oculto: true, sombra: 0.28, luz: 1 }); m[id] = marionete3d(P, id, G[id]); } G.lm.luz = 0.62; G.lm.borda = [0.05, 0.065, 0.13]; G.rilley.costas = 'rilleyCostas'; folhasMachado3d(P); let deCostas = false; G.lm.extra = a => { if (deCostas) machadoNasCostas(P, a); };   // quem barrou a porta desce com o machado
  const E = { M, G, S, m, cam, so: (...ids) => { for (const id in G) G[id].oculto = !ids.includes(id); }, som: (s, volume = 1, taxa = 1) => tocarSom(s, { volume, taxa }),
    ja: (id, o) => { if (id === 'lm') { deCostas = false; G.lm.luz = 0.62; G.lm.borda = [0.05, 0.065, 0.13]; } G[id].gesto = m[id].gesto; m[id].limpa(); return m[id].ja(o); }, faz: (id, o) => m[id].faz(o),   // ja: comeca o plano assim. faz: vai pra la
    costas: (id, q = 0, jeito) => { const f = Math.random() * 6; if (id === 'lm') { deCostas = true; G.lm.luz = 0.85; } G[id].gesto = () => { const [x, y] = jeito ? jeito(M.t + f) : [0, 0.5 + 0.5 * Math.sin((M.t + f) * 2.4)]; return costasVivas3d(P, id === 'lm' ? 'lmMira' : id + 'Costas', typeof q === 'function' ? q() : q, x, y); }; },   // de costas tambem respira treme: () => (M.t % 0.5 < 0.12 ? 1 : 0),
    tras: (v, r = v ? 0.62 : 0) => { S.tras = v; S.rebate = r; if (v) M.urso = null; }, volta: (...ids) => { for (const id of ids) Object.assign(G[id], { x: TIRO6[id][0], z: TIRO6[id][1], y: 0 }); } };
  S.figuras = () => {
    if (M.urso !== null) P.poe(M.folha, M.urso, M.ux, M.uy + M.ofega * Math.sin(M.t * 5.2) - P.A.urso.pe * PXU, M.uz, 64 * PXU, { sombra: M.sombra, piso: M.uy, luz: M.luz });
    for (const o of M.objs) if (o.v) P.poe(o.folha || 'objs6', o.q, o.x, o.y - P.A[o.folha || 'objs6'].pe * PXU, o.z, 32 * PXU * (o.k || 1), { flip: o.flip, sombra: 0.2, piso: o.y, frente: o.frente || 0, luz: o.luz || 1 });
  };
  if (!S.passoBase) S.passoBase = S.passo; S.passo = dt => { S.passoBase(dt); M.t += dt; S.clarao *= Math.pow(0.0004, dt); for (const id in m) if (!G[id].oculto) m[id].passo(dt); };
  return E;
}
const falasDaEscada = (de, ate) => { const ps = CENAS.escada6.passos, a = ps.findIndex(de), b = ps.findIndex((p, i) => i > a && ate(p)); return ps.slice(a, b).map(passoDoCaminho).filter(Boolean); };
const rotulo6 = id => p => p.acao === 'rotulo' && p.id === id;

// ================= o urso chegando, ate a escolha =================
async function roteiroChega6(P, liga) {
  const E = await abreEscada6(P), { M, G, cam, so, som, ja, faz, costas, tras } = E, F = falasDaEscada(p => p.acao === 'ursoSobe', p => p.acao === 'decidirEscada').filter(p => p.fala).map(p => p.texto);
  const poe = (z, q) => { M.uz = z; M.uy = degrauEs6(z); if (q !== undefined) M.urso = q; }, falaU = (a, b, v = 6) => { M.urso = Math.floor(M.t * v) % 2 ? a : b; };
  // 1. de tras do LM: alguem vem subindo do breu, sem ar
  tras(false); so('lm'); costas('lm', 3); poe(4.5, 0); let nP = 0; P.corta({ x: 0.42, y: 1.86, z: -2.75, yaw: 0.08, pit: -0.25 }); P.camera({ x: 0.4, y: 1.78, z: -2.5, yaw: 0.085, pit: -0.235 }, 3.2); P.escuro = P.escuroAlvo = 0; som('ofegar_cachorro_grande', 0.6); liga();
  const sobe = (ate, seg, de = M.uz) => P.plano(seg, (k, t, dt) => { M.uz = de + (ate - de) * k; M.uy += (degrauEs6(M.uz) - M.uy) * Math.min(1, dt * 11); M.urso = Math.floor(t * 6) % 4; const n = t * 3 | 0; if (n !== nP) { nP = n; som('passo', 0.4 + 0.5 * k); } });
  await sobe(2.5, 2.6);
  // 2. o urso, de perto: a sacola, o pano, o alivio de ver gente. Ele ainda sobe falando
  so(); M.ofega = 0.012; P.corta(cam(0.42, 0.72, 0.65, 0.9, degrauEs6(2.4) + 0.95, 2.4)); P.camera(cam(0.5, 0.78, 0.72, 0.9, degrauEs6(2.1) + 1.0, 2.05), 2.4); som('ofegar_cachorro_grande', 0.7);
  await P.plano(0.45, (k, t) => { M.urso = t < 0.25 ? 1 : 0; }); await P.fala('urso', F[0], { seg: 2.15, fn: (k, t, dt) => { M.uz = 2.5 - 0.45 * P.sm(k); M.uy += (degrauEs6(M.uz) - M.uy) * Math.min(1, dt * 11); M.urso = Math.floor(t * 6) % 4; } });
  // 3. a escopeta sobe: ele encolhe, levanta de uma vez, e assenta na mira
  tras(true, 0.72); so('lm'); ja('lm', { arma: 1, cano: 55, emo: 'assustado', olhar: null, vira: false }); P.corta(cam(0.92, 1.1, 1.22, -0.4, 1.0, 0)); P.camera(cam(0.78, 1.12, 0.98, -0.42, 1.03, 0), 2);
  await P.plano(0.2); faz('lm', { cabeca: [-2, 1], tronco: -1, estica: -2 }); await P.plano(0.14); som('bomba'); P.trem = 1.2; faz('lm', { mira: 1, cano: 0, emo: 'bravo', pisca: false, cabeca: [2, 1], tronco: 2, estica: 0 }); await P.plano(0.3); await P.fala('lm', F[1], { seg: 1.15 });
  // 4. o urso trava, levanta as patas, mostra o pano
  tras(false); so(); M.urso = 5; M.ofega = 0.02; poe(2.0); P.corta(cam(0.45, 0.95, 0.4, 0.88, degrauEs6(2.0) + 0.95, 2.0)); P.camera(cam(0.55, 0.85, 0.72, 0.84, degrauEs6(2.0) + 0.78, 2.0), 2.4); som('mochila', 0.6);
  await P.plano(0.35, k => { M.uz = 2.0 + 0.16 * P.sm(k * 2); }); await P.fala('urso', F[2], { seg: 2.35, fn: (k, t) => { M.urso = t % 0.62 < 0.36 ? 5 : 4; } });
  // 5. cada palavra e um tranco. Ele nao pisca
  tras(true, 0.72); so('lm'); ja('lm', { arma: 1, mira: 1, emo: 'bravo', olhar: null, treme: 1, cabeca: [1, 1], tronco: 1, pisca: false }); P.corta(cam(0.62, 1.12, 0.92, -0.46, 1.04, 0)); P.camera(cam(0.54, 1.13, 0.82, -0.48, 1.06, 0), 1.6);
  await P.plano(0.35); E.m.lm.tranco(6, 2, 3); await P.fala('lm', F[3], { seg: 1.15, fn: (k, t, dt) => { if (t >= 0.5 && t - dt < 0.5) { E.m.lm.tranco(6, 2, 3); P.trem = 0.8; } } });
  // 6. a Frankie: da meio passo, chama baixo. O Rilley so escuta, o Chaz recua
  tras(true); so('frankie', 'rilley'); ja('frankie', { emo: 'assustado', cabeca: [-1, 1] }); ja('rilley', { emo: 'neutro', olhar: 2 }); P.corta(cam(0.74, 1.24, 0.42, 1.3, 1.1, -1)); P.camera(cam(0.82, 1.24, 0.2, 1.34, 1.12, -1), 1.8);
  await P.plano(0.35); faz('rilley', { olhar: null, cabeca: [1, -1] }); faz('frankie', { cabeca: [2, 0], tronco: 2 }); await P.fala('frankie', F[4], { seg: 1.0, fn: (k, t, dt) => { G.frankie.z = -1 + 0.08 * P.sm(k * 2); } }); faz('frankie', { cabeca: [0, 1], tronco: 0 }); await P.plano(0.3); E.volta('frankie');
  // 7. o quadro da escolha: ele tenta de novo
  tras(false); so('lm'); costas('lm', E.treme); poe(1.96, 4); P.corta({ x: 0.4, y: 1.78, z: -2.45, yaw: 0.085, pit: -0.225 }); await P.plano(0.3);
  await P.fala('urso', F[5], { seg: 1.6, fn: (k, t, dt) => { M.uz = 1.96 - 0.46 * P.sm(k * 1.4); M.uy += (degrauEs6(M.uz) - M.uy) * Math.min(1, dt * 11); falaU(5, 4, 4); } }); P.cala(); P.atores = {};
}

// ================= depois da escolha =================
async function roteiroDepois6(P, liga, parte) {
  const E = await abreEscada6(P), tiro = parte === 'tiro', daqui = falasDaEscada(rotulo6(tiro ? 'atirou' : 'abaixou'), p => (tiro ? rotulo6('carroNe')(p) : p.acao === 'vai')), F = daqui.filter(p => p.fala).map(p => p.texto), rel = daqui.filter(p => p.acao === 'relacao');
  await (tiro ? depoisDoTiro6 : semTiro6)(P, E, liga, F, rel); await aChave6(P, E, tiro, F); P.cala(); P.atores = {}; E.M.objs = [];
}
async function depoisDoTiro6(P, E, liga, F, rel) {
  const { M, G, S, m, cam, so, som, ja, faz, costas, tras } = E, uY = M.uy, sm = P.sm;
  // ---------- 1. o tiro: a camera mostra a Frankie. O clarao bate nela, ela encolhe, abre o olho, ve, e as patas vao pra boca ----------
  tras(true); so('frankie', 'rilley', 'chaz'); ja('frankie', { emo: 'panico', pose: 'susto' }); ja('rilley', { emo: 'panico', pose: 'susto' }); ja('chaz', { vira: true, emo: 'panico', pose: 'susto' }); m.frankie.tranco(-7, 4); m.rilley.tranco(-6, 3);
  P.corta(cam(0.72, 1.24, 0.5, 1.3, 1.1, -1)); P.camera(cam(0.8, 1.24, 0.24, 1.34, 1.14, -1), 2.6); P.escuro = P.escuroAlvo = 0; S.clarao = 2.4; P.trem = 5; som('tiro'); liga(); await P.plano(1.0); faz('frankie', { cabeca: [1, -1] }); await P.plano(0.3); faz('frankie', { pose: 'boca', cabeca: [-1, 1] }); await P.plano(0.7); faz('rilley', { pose: null, emo: 'assustado', cabeca: [1, 0], olhar: null }); await P.plano(0.6);
  // ---------- 2. por cima do ombro do LM, o mesmo quadro da escolha: ele no chao. A camera vai no braco, e o pano escorrega ----------
  tras(false); so('lm'); costas('lm', E.treme); M.urso = 0; M.folha = 'pano6'; const saco = { q: 1, x: 1.62, y: uY, z: 0.98, v: true }, lata = { luz: 1.5, q: 3, x: 0.6, y: uY, z: 1.2, v: true, vz: 1.5 }, fralda = { luz: 1.5, q: 4, x: 0.75, y: uY, z: 1.3, v: true, vz: 1.1 }; M.objs = [saco, lata, fralda];
  const rola = (o, dt, vx) => { o.vz *= Math.pow(0.72, dt); o.z += o.vz * dt; o.x += vx * dt * Math.min(1, o.vz); const ch = degrauEs6(o.z); o.vy = (o.vy || 0) - 9 * dt; o.y += o.vy * dt; if (o.y <= ch) { if (o.vy < -1.1) som('metal', 0.35 * Math.min(1, -o.vy / 3), 1.3); o.y = ch; o.vy = o.vy < -0.8 ? -o.vy * 0.36 : 0; } o.flip = Math.floor(o.z * 3) % 2 === 0; };
  P.corta({ x: 0.5, y: 1.62, z: -1.98, yaw: 0.105, pit: -0.2 }); som('aterrissar'); som('mochila'); P.trem = 2; await P.plano(1.0, (k, t, dt) => { rola(lata, dt, -0.12); if (t > 0.15) rola(fralda, dt, -0.1); });
  so(); P.camera(cam(0.86, 0.72, 0.36, 0.95, uY + 0.36, 1.05), 1.1); await P.plano(1.0, (k, t, dt) => { rola(lata, dt, 0); rola(fralda, dt, 0); }); lata.v = fralda.v = false; M.sombra = 0;
  P.corta(cam(0.8, 0.62, 0.0, 0.8, 0.0, 1.05)); P.camera(cam(0.82, 0.58, 0.16, 0.84, -0.03, 1.05), 2); M.urso = 0; await P.plano(0.5); som('pano', 1.1, 0.8); await P.plano(0.75, k => { M.urso = Math.min(4, k * 5.2 | 0); }); M.folha = 'urso'; M.urso = 7; await P.plano(1.6);   // o antebraco enche a tela: um corte reto. Nenhuma mordida
  // ---------- 3. o LM, de frente: a mira ainda la, o ar preso. O olho desce, acha o braco, e a cara muda. O cano cai sozinho ----------
  tras(true, 0.72); so('lm'); ja('lm', { arma: 1, mira: 1, emo: 'bravo', olhar: null, pisca: false, treme: 1, cabeca: [1, 1], tronco: 1, folego: 0.7 }); P.corta(cam(0.92, 1.1, 1.22, -0.4, 1.0, 0)); P.camera(cam(0.7, 1.12, 0.92, -0.44, 1.03, 0), 4.6);
  await P.plano(0.7); faz('lm', { olhar: 2, cabeca: [1, 2] }); await P.plano(0.6); faz('lm', { emo: 'assustado', olhar: undefined, cabeca: [-2, -1], tronco: -1, estica: 1 }); som('ofegar_cachorro', 0.5); await P.plano(0.55); faz('lm', { cano: 20, cabeca: [-1, 1], tronco: 0, estica: 0 }); await P.plano(0.3); await P.fala('lm', F[0], { seg: 1.8 }); faz('lm', { cabeca: [0, 2], estica: -1 });
  // ---------- 4. a sacola: a lata de leite desce quicando e para num degrau, com a carinha pra ca. O pacote de fralda do lado ----------
  M.sombra = 0.3; tras(false, 0.25); so(); M.urso = null; Object.assign(lata, { v: true, q: 3, x: 0.75, z: 2.45, y: degrauEs6(2.45) + 0.3, vz: 1.75, vy: 0 }); Object.assign(fralda, { v: true, x: -0.1, z: 2.95, y: degrauEs6(2.95) + 0.3, vz: 1.15, vy: 0, k: 0.9 }); P.corta(() => cam(lata.x - 0.22, lata.y + 1.25, lata.z - 1.1, lata.x - 0.16, lata.y + 0.14, lata.z)); let parou = 0;
  await P.plano(2.6, (k, t, dt) => { if (t < 1.1) rola(lata, dt, -0.18); else if (!parou) { parou = 1; lata.q = 2; lata.flip = false; const n = Math.floor((lata.z - ES6.z0) / ES6.passo); lata.z = ES6.z0 + (n + 0.3) * ES6.passo; lata.y = degrauEs6(lata.z); som('lata_pega', 0.35, 0.9); } if (t < 1.0) rola(fralda, dt, -0.03); else fralda.y = degrauEs6(fralda.z); });
  // ---------- 5. ninguem responde: a Frankie vira a cara. De tras dos tres, ele la, esperando alguem falar, e a arma baixando ----------
  tras(true); so('frankie', 'rilley'); ja('frankie', { emo: 'chorando', pose: 'boca', cabeca: [1, 0], folego: 0.9 }); ja('rilley', { emo: 'assustado', olhar: null, cabeca: [0, 1] }); P.corta(cam(0.84, 1.14, 0.22, 1.34, 1.02, -1)); P.camera(cam(0.9, 1.08, 0.06, 1.36, 0.9, -1), 1.8); som('choro_lm', 0.7, 1.3); await P.plano(0.9); faz('frankie', { cabeca: [-1, 3], estica: -2, tronco: -1 }); faz('rilley', { emo: 'neutro', olhar: 0, cabeca: [0, 2] }); await P.plano(0.35); m.frankie.tranco(0, -6); await P.plano(0.35); faz('rilley', { olhar: null }); await P.plano(0.3);
  tras(false, 0.24); M.urso = 7; so('lm', 'frankie', 'rilley', 'chaz'); let cano = 0; costas('lm', () => (cano > 0.55 ? 3 : 2), () => [cano > 1.1 ? (cano > 1.5 ? -2 : -1) : 0, cano > 0.7 ? 1 : 0]); costas('frankie', 0, t => [0, Math.sin(t * 7) > 0.2 ? 1 : 0]); costas('rilley', 0, () => [0, cano > 1.4 ? 2 : 0]); costas('chaz', 0, () => [cano > 1.2 ? 1 : 0, cano > 0.9 ? 1 : 0]); G.rilley.x = 1.3; G.frankie.x = 1.5; P.corta(cam(0.06, 2.3, -3.95, 0.2, 0.42, 0.5)); P.camera(cam(0.06, 2.24, -3.75, 0.2, 0.44, 0.5), 2); await P.plano(1.8, (k, t) => { cano = t; }); E.volta('frankie', 'rilley');
  // ---------- 6. ele vira pros tres. Olha um por um, puxa o ar, e grita ----------
  tras(false, 0.5); so('lm'); ja('lm', { arma: 1, cano: 55, vira: false, emo: 'assustado', cabeca: [0, 3] }); P.corta(cam(1.5, 1.32, -1.6, -0.24, 0.98, 0.25)); P.camera(cam(0.86, 1.28, -1.02, -0.36, 1.05, 0.14), 2.2); await P.plano(0.35); faz('lm', { vira: true, cabeca: [0, 0] }); await P.plano(0.5); faz('lm', { emo: 'bravo', careta: [3, 5], pisca: false, cabeca: [-2, 2], tronco: -2, estica: -2 }); await P.plano(0.26);
  faz('lm', { careta: [null, null], olhar: null, boca: 'aberta', cabeca: [3, 0], tronco: 3, estica: 2, cano: 35 }); P.trem = 1.8; await P.fala('lm', F[1], { seg: 1.35, efeito: 'grito', fn: (k, t, dt) => { if (t >= 0.42 && t - dt < 0.42) { faz('lm', { careta: [null, 5], boca: null }); m.lm.tranco(9, -5, 4); P.trem = 2.4; } if (t >= 1.0 && t - dt < 1.0) faz('lm', { careta: null, boca: undefined }); } });
  faz('lm', { emo: 'panico', careta: null, boca: undefined, olhar: undefined, cabeca: [-1, 0], tronco: 0, estica: 0, cano: 55, folego: 1.3, treme: 1 }); await P.plano(0.8);
  // ---------- 7. os tres, e nenhuma palavra: a Frankie nao olha, o Rilley olha, o Chaz da um passo pra tras ----------
  tras(true); so('frankie', 'rilley', 'chaz'); ja('frankie', { emo: 'chorando', pose: 'boca', cabeca: [1, 3], estica: -1, folego: 0.9 }); ja('rilley', { olhar: null }); ja('chaz', { emo: 'assustado', cabeca: [0, 0] }); P.corta(cam(-0.35, 1.32, 0.95, 0.42, 1.0, -1.8)); P.camera(cam(-0.3, 1.3, 0.8, 0.42, 1.0, -1.8), 2.2); for (const p of rel) mostrarRelacao(p);
  await P.plano(0.6); faz('chaz', { cabeca: [-2, 1], tronco: -2, anda: t => 7 - Math.floor(t * 7) % 8 }); m.chaz.v.tPose = 0; await P.plano(0.6, k => { G.chaz.x = TIRO6.chaz[0] + 0.24 * sm(k); G.chaz.z = TIRO6.chaz[1] - 0.12 * sm(k); }); faz('chaz', { anda: undefined, tronco: 0, cabeca: [0, 2], emo: 'triste' }); await P.plano(0.8); E.volta('chaz');
  // ---------- 8. o Rilley olha o braco, olha a escada pra cima, fecha o olho um instante, e desce sem falar nada ----------
  const doRilley = o => { tras(true); so('rilley'); ja('rilley', Object.assign({ olhar: null }, o)); P.corta(cam(0.1, 1.2, -0.6, 0.66, 1.06, -2.2)); P.camera(cam(0.14, 1.2, -0.74, 0.66, 1.08, -2.2), 2); }; doRilley(); await P.plano(0.4); faz('rilley', { olhar: 2, cabeca: [1, 2] }); await P.plano(0.6);
  tras(false); so(); M.urso = 7; M.sombra = 0; P.corta(cam(0.82, 0.58, 0.12, 0.84, -0.03, 1.05)); P.camera(cam(0.83, 0.55, 0.24, 0.86, -0.05, 1.05), 1); await P.plano(0.85); doRilley({ olhar: 2, cabeca: [1, 2] }); await P.plano(0.25); faz('rilley', { olhar: 3, cabeca: [-2, -3], tronco: -1, estica: 1 }); await P.plano(0.55);
  so(); tras(true, 0.2); P.corta(cam(0.75, 1.3, -2.3, 0.62, 2.35, -7)); P.camera(cam(0.75, 1.32, -2.5, 0.62, 2.4, -7), 1); await P.plano(0.95); doRilley({ olhar: 3, cabeca: [-2, -3], tronco: -1, estica: 1 }); await P.plano(0.2); faz('rilley', { olhar: 0, cabeca: [0, 2], tronco: 0, estica: -1 }); await P.plano(0.55);
  tras(false, 0.3); M.sombra = 0.3; M.urso = 7; so('lm', 'rilley'); G.rilley.gesto = null; costas('lm', 3, () => [G.rilley.z > 0.2 ? 1 : 0, G.rilley.z > 1.6 ? 2 : 0]); G.lm.x = -0.95; G.lm.luz = 1.1; Object.assign(G.rilley, { x: 0.16, z: -0.95, rumo: 0, deCostas: true, luz: 0.6 }); P.corta({ x: 0.3, y: 1.8, z: -2.7, yaw: 0.05, pit: -0.24 }); let nP = 0;
  await P.plano(3.0, (k, t, dt) => { const R = G.rilley; P.vai(R, 0.02, 4.6, 1.35, dt); R.y += (degrauEs6(R.z) - R.y) * Math.min(1, dt * 12); const n = R.dist / 0.55 | 0; if (n !== nP) { nP = n; som('passo', 0.8, 0.95); } }); G.rilley.oculto = true; G.lm.x = TIRO6.lm[0];
  // ---------- 9. a escopeta: ele puxa a telha. Vazia. A pata tremendo; ele aperta o olho ----------
  tras(true, 0.72); so('lm'); ja('lm', { arma: 1, emo: 'panico', cano: 10, cabeca: [1, 3], folego: 1 }); P.corta(cam(0.2, 0.86, 1.26, -0.78, 0.72, 0.1)); P.camera(cam(0.14, 0.86, 1.14, -0.78, 0.74, 0.1), 2); await P.plano(0.5); faz('lm', { puxada: 1, tronco: -2, cabeca: [1, 4] }); som('bomba', 0.8); await P.plano(0.5); faz('lm', { puxada: 0, tronco: 1 }); await P.plano(0.3); som('sem_municao', 1.3); m.lm.tranco(0, 4); await P.plano(0.4);
  faz('lm', { emo: 'bravo', olhar: 2, pisca: false, puxada: 1, tronco: -2 }); som('bomba', 0.9, 1.15); await P.plano(0.2); faz('lm', { puxada: 0, tronco: 2 }); await P.plano(0.2); som('sem_municao', 1.3); m.lm.tranco(0, 5); faz('lm', { emo: 'assustado', olhar: null, cabeca: [-1, 1], tronco: 0 }); await P.plano(0.6);
  ja('lm', { arma: 1, pose: 'maos', emo: 'assustado', olhar: 2, treme: 2, cabeca: [0, 0], folego: 1.2 }); G.lm.borda = [0.13, 0.17, 0.32]; P.corta(cam(0.42, 0.84, 1.12, -0.6, 0.7, 0)); P.camera(cam(0.32, 0.86, 1.0, -0.6, 0.74, 0), 2); som('ofegar_cachorro', 0.5); await P.plano(1.5); faz('lm', { careta: [2, 5], cabeca: [1, 4], estica: -2 }); await P.plano(1.0);
}
// ---------- o caminho de abaixar a arma ----------
async function semTiro6(P, E, liga, F, rel) {
  const { M, G, S, m, cam, so, som, ja, faz, costas, tras } = E, curado = cena.c6 && cena.c6.curado ? 12 : 0;
  // 1. ele olha a propria pata: quase. Fecha o olho e solta o ar
  tras(true, 0.72); so('lm'); ja('lm', { arma: 1, pose: 'maos', emo: 'assustado', olhar: 2, treme: 2, cabeca: [0, 0], folego: 0.9 }); G.lm.borda = [0.13, 0.17, 0.32]; P.corta(cam(0.42, 0.84, 1.16, -0.6, 0.7, 0)); P.camera(cam(0.32, 0.88, 1.02, -0.6, 0.76, 0), 1.9); P.escuro = P.escuroAlvo = 0; som('ofegar_cachorro', 0.5); liga(); await P.plano(1.2); faz('lm', { emo: 'neutro', olhar: 0, estica: 2, treme: 0 }); await P.plano(0.35); faz('lm', { estica: -2, cabeca: [1, 2] }); await P.plano(0.55);
  // 2. a Frankie solta o ar junto. O Rilley olha pro LM
  tras(true); so('frankie', 'rilley', 'chaz'); ja('frankie', { emo: 'assustado', estica: 2 }); ja('rilley', { olhar: 2 }); ja('chaz', { vira: true, emo: 'assustado' }); P.corta(cam(0.78, 1.22, 0.3, 1.32, 1.12, -1)); P.camera(cam(0.84, 1.22, 0.14, 1.34, 1.14, -1), 1.6); mostrarRelacao(rel[0]); await P.plano(0.45); faz('frankie', { emo: 'neutro', olhar: 0, estica: -2, cabeca: [1, 2] }); faz('rilley', { olhar: null, cabeca: [0, -1] }); await P.plano(0.7); faz('frankie', { olhar: null, cabeca: [0, 0], estica: 0 }); await P.plano(0.45);
  // 3. o urso agradece
  tras(false); so(); M.ofega = 0.014; M.urso = curado; M.uz = 1.2; M.uy = degrauEs6(1.2); P.corta(cam(0.5, 1.12, -0.35, 0.86, M.uy + 1.0, 1.2)); P.camera(cam(0.56, 1.1, -0.2, 0.86, M.uy + 1.02, 1.2), 2.6); await P.plano(0.45, (k, t) => { M.urso = curado + (t < 0.25 ? 0 : 1); }); await P.fala('urso', F[0], { seg: 2.1, fn: (k, t) => { M.urso = curado + (Math.floor(t * 5) % 2 ? 0 : 1); } }); M.ofega = 0;
  // 4. ele passa por todo mundo, correndo, e uma chave cai. Filmado de lado, de fora da parede: cada um vira a cabeca quando ele passa
  const chv = { folha: 'chave6p', q: 0, v: false, x: 0.5, y: 0.5, z: 0.4, vz: 0.55, vy: 1.2 }; M.luz = 0.72; M.objs = [chv]; so('lm', 'frankie', 'rilley', 'chaz'); [['lm', -0.62, 0.05], ['frankie', -0.8, -0.85], ['rilley', -0.95, -1.75], ['chaz', -1.05, -2.6]].forEach(([id, x, z]) => Object.assign(G[id], { x, z, y: 0 })); tras(false, 0.62); S.semDir = true; M.urso = curado; M.ux = 0.35;
  ja('lm', { arma: 1, cano: 55 }); ja('frankie', { emo: 'assustado' }); ja('rilley', {}); ja('chaz', { emo: 'assustado' }); G.frankie.luz = 0.6; P.corta(cam(3.5, 1.28, -0.55, -0.6, 0.62, -0.62)); P.camera(cam(3.4, 1.26, -0.85, -0.6, 0.62, -0.95), 2); let nP = 0;
  await P.plano(3.0, (k, t, dt) => { if (M.urso !== null) { M.uz -= (t < 0.2 ? -0.5 : Math.min(2.5, (t - 0.2) * 4)) * dt; const ch = degrauEs6(M.uz) + Math.abs(Math.sin(t * 17)) * 0.07; M.uy += (ch - M.uy) * Math.min(1, dt * 18); M.urso = Math.floor(t * 12) % 4 + curado; const n = t * 6 | 0; if (n !== nP) { nP = n; som('passo'); } if (M.uz < -4.2) M.urso = null; }
    for (const id of ['lm', 'frankie', 'rilley', 'chaz']) { const d = M.uz - G[id].z; if (d < 0.7 && !m[id].v.viu) { m[id].v.viu = 1; m[id].tranco(-4, 2, -3); if (id !== 'rilley') faz(id, { emo: 'surpreso' }); } if (m[id].v.viu && G[id].recua !== 0) { G[id].recua = Math.max(0, (G[id].recua === undefined ? 0.16 : G[id].recua) - dt * 0.7); G[id].x -= dt * 0.7; } if (d < -0.1 && !m[id].a.vira) faz(id, { vira: true, cabeca: [1, 0] }); }
    if (!chv.v && M.uz < 0.4) { chv.v = true; chv.z = M.uz + 0.3; chv.y = 0.42; som('chave'); } if (chv.v) { chv.vy -= 9 * dt; chv.z += chv.vz * dt; chv.y += chv.vy * dt; const ch = degrauEs6(chv.z); if (chv.y < ch) { if (chv.vy < -1.2) som('chave', 0.6, 1.2); chv.y = ch; chv.vy = chv.vy < -0.9 ? -chv.vy * 0.4 : 0; chv.vz *= 0.6; } } });
  // 5. os quatro olhando pra cima, pra onde ele foi, na mesma ordem: o LM embaixo, o Chaz la na frente
  S.semDir = false; M.luz = 0.95; M.objs = []; tras(true, 0.35); [['lm', -0.95, 0.1], ['frankie', -0.1, -0.7], ['rilley', 0.7, -1.4], ['chaz', 1.6, -2.0]].forEach(([id, x, z]) => Object.assign(G[id], { x, z })); costas('lm', 3, t => [1, t % 3 < 1.5 ? 0 : 1]); for (const id of ['frankie', 'rilley', 'chaz']) costas(id, 5); G.frankie.luz = 0.5; G.rilley.luz = G.chaz.luz = 0.9; G.lm.luz = 1.2;
  P.corta(cam(-0.1, 2.2, 2.5, 0.24, 1.42, -2.4)); P.camera(cam(-0.1, 2.2, 2.3, 0.24, 1.56, -2.4), 2); if (rel[1]) mostrarRelacao(rel[1]); await P.plano(1.7);
  // 6. a chave no degrau
  tras(false, 0.25); so(); M.objs = [chv]; Object.assign(chv, { x: 0.51, z: 1.12, y: degrauEs6(1.1), v: true }); P.corta(cam(0.5, 0.62, 0.05, 0.45, degrauEs6(1.1) + 0.12, 1.1)); P.camera(cam(0.5, 0.56, 0.2, 0.45, degrauEs6(1.1) + 0.12, 1.1), 1); await P.plano(0.9); E.volta('lm', 'frankie', 'rilley');
}
// ---------- a chave: igual nos dois caminhos, so muda a cara de quem acabou de ver o que viu ----------
const uY6 = () => degrauEs6(TIRO6.urso[1]);
async function aChave6(P, E, morto, F) {
  const { M, G, m, cam, so, som, ja, faz, tras } = E, sm = P.sm, fim = falasDaEscada(rotulo6('carroNe'), p => p.acao === 'corte'), Fc = fim.find(p => p.fala).texto, emo = morto ? 'triste' : 'neutro', yz = degrauEs6(1.1), comChave = { extra: chaveNaPata6, nome: 'chave' }; Object.assign(G.chaz, { x: -0.12, z: 1.1, y: yz, luz: 0.72, frente: 0.25 }); const chao = { folha: 'chave6p', q: 0, v: true, x: 0.51, z: 1.12, y: yz, frente: 0.3 }, saco = { q: 1, x: 1.62, y: uY6(), z: 0.98, v: morto }; M.objs = [chao, saco];
  // o Chaz chega, se agacha do lado, e acha a chave. So depois olha pra eles
  tras(false, 0.25); so('chaz'); if (morto) M.urso = 7; ja('chaz', { emo, olhar: 2, cabeca: [1, 2] }); P.corta(cam(0.42, 1.55, -0.75, 0.34, 0.56, 1.08)); P.camera(cam(0.36, 1.35, -0.36, 0.28, 0.36, 1.08), 1.8); await P.plano(0.45); faz('chaz', { cabeca: [2, 3], estica: -2, tronco: 1 }); await P.plano(0.16); faz('chaz', { pega: 0, cabeca: [1, 0], estica: 0 }); await P.plano(0.16); faz('chaz', { pega: 1, cabeca: [2, 1] }); await P.plano(0.18); som('pano', 0.4);
  faz('chaz', { pega: undefined, pose: 'agachado', cabeca: [0, 1], tronco: 0 }); m.chaz.tranco(3, 5); await P.plano(0.5); faz('chaz', { cabeca: [2, 2], tronco: 1 }); await P.plano(0.25); chao.v = false; faz('chaz', Object.assign({ cabeca: [1, 2], tronco: 0 }, comChave)); som('chave', 0.6); await P.plano(0.45); faz('chaz', { cabeca: [0, 0], olhar: morto ? 2 : null }); await P.fala('chaz', morto ? F[2] : F[1], { seg: 2.0 }); faz('chaz', { cabeca: [-1, -2], olhar: 3 }); await P.plano(0.4);
  // todo mundo olha pro Chaz: um de cada vez
  const olham = () => { tras(true); so('lm', 'frankie', ...(morto ? [] : ['rilley'])); G.frankie.luz = 0.52; Object.assign(G.frankie, { x: 0.36, z: -0.35, y: 0 }); Object.assign(G.lm, { x: -0.78, z: 0, y: 0 }); Object.assign(G.rilley, { x: 1.5, z: -1.0, y: 0, luz: 1 }); }; olham();
  ja('lm', { arma: 1, cano: 55, vira: true, emo, olhar: 0, cabeca: [1, 3] }); G.lm.luz = 0.82; ja('frankie', { vira: true, emo: morto ? emo : 'assustado', cabeca: [0, 2] }); ja('rilley', { vira: true, olhar: 3 }); P.corta(cam(-0.02, 0.5, 1.75, 0.0, 1.05, -0.2)); P.camera(cam(-0.02, 0.52, 1.6, 0.0, 1.06, -0.2), 1.6); await P.plano(0.3); faz('frankie', { vira: false, olhar: 2, cabeca: [1, 1] }); await P.plano(0.3); faz('lm', { olhar: 2, cabeca: [1, 1] }); faz('rilley', { vira: false, olhar: 2, cabeca: [1, 1] }); await P.plano(0.9);
  // "A gente precisa de um carro. Ne?": ele olha a chave, e no "ne?" levanta a cara
  tras(false, 0.3); so('chaz'); M.urso = morto ? 7 : null; ja('chaz', Object.assign({ pose: 'agachado', emo, olhar: 2, cabeca: [1, 2] }, comChave)); P.corta(cam(0.34, 1.26, -0.22, 0.12, 0.38, 1.1)); P.camera(cam(0.28, 1.2, -0.06, 0.1, 0.42, 1.1), 3); await P.plano(0.45); await P.fala('chaz', Fc, { seg: 2.1, fn: (k, t, dt) => { if (t >= 1.35 && t - dt < 1.35) faz('chaz', { olhar: 3, cabeca: [-1, -2], tronco: -1 }).tranco(-3, -5); } }); await P.plano(0.8);
  // ninguem diz que sim: o LM desvia o olho. A Frankie respira, e vai
  olham(); ja('lm', { arma: 1, cano: 55, vira: true, emo, olhar: 2, cabeca: [1, 1] }); G.lm.luz = 0.82; ja('frankie', { vira: false, emo, olhar: 2, cabeca: [1, 1] }); ja('rilley', { vira: false, olhar: 2 }); P.corta(cam(0.02, 0.62, 1.7, 0.0, 1.08, -0.2)); await P.plano(0.4); faz('lm', { olhar: 1, cabeca: [-1, 2] }); await P.plano(0.35); faz('frankie', { olhar: 0, estica: 2, cabeca: [0, 0] }); await P.plano(0.4); faz('frankie', { olhar: null, estica: -1, cabeca: [1, 1] }); await P.plano(0.25); faz('frankie', { anda: t => Math.floor(t * 9) % 8, tronco: 1 }); m.frankie.v.tPose = 0; await P.plano(0.45, k => { G.frankie.x = 0.62 - 0.28 * k; G.frankie.z = -0.35 + 0.55 * k; });
  // ela chega pelo lado dele, estende a pata, pega, e fica olhando a chave na mao. O urso continua ali
  tras(false, 0.3); so('chaz', 'frankie'); if (morto) M.urso = 7; G.chaz.x = 0.12; ja('chaz', Object.assign({ vira: true, pose: 'agachado', emo, olhar: 3, cabeca: [-1, -2] }, comChave)); Object.assign(G.frankie, { x: -1.4, z: 0.62, y: 0, luz: 1.55, frente: 0 }); ja('frankie', { emo, anda: t => Math.floor(t * 9) % 8 }); P.corta(cam(-0.42, 1.84, -1.5, -0.62, 0.66, 0.85)); P.camera(cam(-0.56, 1.78, -1.3, -0.86, 0.74, 0.85), 2.6);
  await P.plano(0.6, k => { G.frankie.x = -1.4 + 0.24 * sm(k); }); faz('frankie', { anda: undefined, cabeca: [-1, 0], tronco: -1 }); await P.plano(0.25); const pega = q => faz('frankie', { pega: q, tronco: 1, cabeca: [1, 2], extra: q > 1 && q < 9 ? chavePega6(q) : null, nome: 'pega' + q }); pega(0); await P.plano(0.14); pega(1); await P.plano(0.16); faz('chaz', { extra: null, nome: '', olhar: 2, cabeca: [1, 1] }); som('chave'); for (const p of fim) if (p.acao === 'relacao') mostrarRelacao(p); pega(2); await P.plano(0.3); pega(3); await P.plano(0.16); pega(4); faz('frankie', { cabeca: [0, 2], tronco: 0, olhar: 2 }); await P.plano(1.1, k => { G.frankie.x = -1.16 - 0.16 * sm(k * 2); }); faz('chaz', { olhar: 3, cabeca: [-1, -1] }); await P.plano(0.6);
}
