// CENA 9 (CINEMA): a mesma cena da roca (roteiro e falas em dados/cena9.json, sem mudar uma palavra), filmada no palco da 8B
// (sistemas/palco.js) e sem corte: a camera sai da lampada da varanda, entra pela porta da sala com o LM, atravessa a casa na
// procura, sai pela porta da cozinha atras dele, sobe no telhado e acaba na estrada.
// E a Cena 9 da historia (o LM: "Amei!!", 23/12/2026); a antiga (sistemas/cena9.js) ficou so no botao dela, na fase de teste. O que veio da 8B vale aqui: LM manca, Chaz fica longe.
// O lugar: sistemas/cena9_lugar.js. As poses: ferramentas/desenhar_cena9.py (assets/cena9).
{
  const b = document.getElementById('btCena9c');
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena('cinema9'); });
}
function acaoCena9Cinema(p) {
  if (p.acao !== 'cinema9') return false;
  cena.esperando = { tipo: 'jogavel' };
  const P = palcoDoJogo(); if (!P) { proximoPasso(); return true; }   // sem tela nao tem palco: a historia segue
  const esta = cena, segue = () => { if (cena === esta) proximoPasso(); }; P.rodar(roteiroCinema9, segue).catch(e => { console.error(e); segue(); });   // um erro no meio da cena nao pode prender a historia no preto
  return true;
}
// o sitio em 3D aos poucos: trabalha ate o instante "ate" (ou um pedacinho so) e devolve true quando acabou
function adiantarSitio9(ate) {
  const P = palcoDoJogo(); if (!P || P.sitio9) return true;
  const obra = P.obra9 || (P.obra9 = montarLugar9c(P));
  try { do { const r = obra.next(); if (r.done) { P.sitio9 = r.value; P.obra9 = null; return true; } } while (performance.now() < ate); } catch (e) { P.obra9 = null; throw e; }
  return false;
}
const passosC9 = () => [].concat(...['sitio9', 'casa9', 'quintal9'].map(k => CENAS[k].passos));
const falaC9 = (quem, pedaco) => passosC9().find(p => p.fala === quem && p.texto.includes(pedaco)).texto;

// ---------- o papel em primeiro plano ----------
const TAMC9 = [[236, 132], [118, 132], [118, 66], [59, 66], [59, 33], [30, 33]];
function papelC9(P, g, o) {   // o: {y (0 no lugar, 1 embaixo da tela), n dobras, k virando, teima, linhas}
  const q = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const n = o.n || 0, k = o.k || 0, zoom = [1, 1.06, 1.18, 1.35, 1.5, 1.7], z = P.mix(zoom[n], zoom[Math.min(5, n + 1)], k), [w, h] = TAMC9[n].map(v => v * z), cx = 240 + Math.sin(P.T * 0.9) * 1.2 + (o.teima || 0), cy = 128 + Math.sin(P.T * 1.3) * 1.2 + o.y * 220;
  const folha = (x, y, a, b, m) => { q(x + 4, y + 5, a, b, 'rgba(0,0,0,.35)'); for (let i = Math.min(5, m); i > 0; i--) { q(x + i, y + i, a, b, '#1b1310'); q(x + i, y + i, a - 1, b - 1, i % 2 ? '#c9bd9c' : '#e0d6b8'); } q(x - 1, y - 1, a + 2, b + 2, '#1b1310'); q(x, y, a, b, '#f2ead2'); q(x, y, a, 1, '#fffaf0'); q(x, y + b - 2, a, 2, '#d2c6a4'); for (let i = 0; i < 14; i++) q(x + hash(i, 1, 71) * (a - 2), y + hash(i, 2, 71) * (b - 2), 2, 1, '#e4dabc'); };
  const texto = (x, y) => {
    for (let i = 1; i < 7; i++) q(x + 7, y + i * h / 7, w - 14, 1, '#d8dcd8'); q(x + 16, y, 1, h, '#e0a8a0'); g.save(); g.fillStyle = '#26397a'; g.textAlign = 'left'; g.textBaseline = 'middle'; let t = 25; const fn = () => { g.font = t + 'px Jersey10,ui-monospace,monospace'; }; fn();
    const M = Math.max(...o.linhas.map(l => (g.measureText(l) || {}).width || 100)); if (M > w - 34) { t *= (w - 34) / M; fn(); } o.linhas.forEach((l, i) => { g.save(); g.translate(x + 22, y + h / 2 + (i - 1) * h * 0.28); g.rotate([-0.012, 0.008, -0.016][i % 3]); g.fillText(l, 0, 0); g.restore(); }); g.restore();
  };
  let mw = w, mh = h;
  if (!k) { folha(cx - w / 2, cy - h / 2, w, h, n); if (!n) texto(cx - w / 2, cy - h / 2); }
  else {   // a metade que esta virando passa por cima da outra
    const lado = n % 2 === 0, [w2, h2] = TAMC9[n + 1].map(v => v * z), ab = Math.cos(k * Math.PI), dx = lado ? w / 4 * (1 - k) : 0, dy = lado ? 0 : h / 4 * (1 - k), x0 = cx - w2 / 2 - dx, y0 = cy - h2 / 2 - dy; folha(x0, y0, w2, h2, n); if (!n) { g.save(); g.beginPath(); g.rect(x0, y0, w2, h2); g.clip(); texto(x0, cy - h / 2); g.restore(); }
    const t = Math.max(2, Math.abs(ab) * (lado ? w2 : h2)), X = lado ? (ab > 0 ? x0 + w2 : x0 + w2 - t) : x0, Y = lado ? y0 : (ab > 0 ? y0 + h2 : y0 + h2 - t), a = lado ? t : w2, b = lado ? h2 : t; q(X - 1, Y - 1, a + 2, b + 2, '#1b1310'); q(X, Y, a, b, ab > 0 ? '#e4dabc' : '#d8cca8'); mw = P.mix(w, w2, k); mh = P.mix(h, h2, k);
  }
  // as patas dele, uma de cada lado, com o braco saindo por baixo da tela
  const im = P.A.lmPata; if (!im) return; if (!im.cv) { im.cv = P.tela(14, 9); const c = im.cv.getContext('2d'), d = c.createImageData(14, 9); d.data.set(im.d.subarray(0, 14 * 9 * 4)); c.putImageData(d, 0, 0); }
  for (const l of [-1, 1]) {
    const x = cx + l * (mw / 2 + 11), y = cy + Math.min(mh * 0.3, 42) + (o.teima || 0) * l; for (let i = 0; i < 75; i++) { const yy = y + 12 + i * 2; if (yy > 250) break; const xx = x + l * i * 0.42, e = 17 + i * 0.1; q(xx - e, yy, e * 2, 2, '#17101a'); q(xx - e + 2, yy, e * 2 - 4, 2, '#3b2a2f'); q(xx + (l > 0 ? e - 9 : 2 - e), yy, 7, 2, '#2c1f25'); }
    g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(x), Math.round(y)); if (l > 0) g.scale(-1, 1); g.drawImage(im.cv, -28, -18, 56, 36); g.restore();
  }
}

// ---------- o roteiro, do comeco ao fim numa tomada so ----------
async function roteiroCinema9(P, liga) {
  const { cl, mix, sm, olhaPara } = P, PI = Math.PI, manco = mancando9(), longe = chazLonge9(), vel = v => v * (manco ? 0.62 : 1), avisa = s => { if (typeof window.aoSom === 'function') window.aoSom(s, {}); }, toca = (s, volume = 1) => { tocarSom(s, { volume }); avisa(s); };
  await P.traz(DADOS.cut8b, ['lmBackRun', 'lmSobe', 'lmPata']); await P.traz(DADOS.cena9); await P.traz(DADOS.costas);
  for (const q of ['lm', 'rilley', 'frankie', 'chaz']) P.doJogo(q + 'Parado', q + 'Andar'); P.doJogo('lmCorrer', 'lmManca');
  if (!P.A.lmCaras) P.caras('lm', ['triste', 'surpreso', 'assustado', 'feliz']); for (const q of ['rilley', 'frankie']) if (!P.A[q + 'Caras']) P.caras(q, ['triste', 'surpreso']);   // uma por uma: a rua e o AP em 3D ja podem ter montado alguma
  await P.fatias(() => adiantarSitio9(performance.now() + 24));   // o que o fim da 8B nao deu conta de montar
  const S = P.lugar = P.sitio9; S.zera(); const INFO = P.info = { olhou: [], dobras: 0, parte: 'chegada', manca: manco, chazLonge: longe };
  S.escada = { b: [12.7, 0, -2.85], t: [12.7, 3.25, -2.25], u: [0.24, 0, -0.34] }; S.galinhas = [{ x: -3.2, z: -4.4, v: 0 }, { x: 1.6, z: -5.6, v: 0 }, { x: 10.6, z: -4.2, v: 0 }, { x: 9.4, z: -5, v: 0 }];
  const lm = P.ator('lm', { x: 2, z: -7.5, rumo: -PI / 2, costas: 'lmBackRun', manca: manco, oculto: true, arma: 'costas' }), ri = P.ator('rilley', { x: -1.4, z: -7.3, rumo: -PI / 2, costas: 'rilleyCostas', oculto: true }), fr = P.ator('frankie', { x: -0.7, z: -7.3, rumo: -PI / 2, costas: 'frankieCostas', oculto: true }), ch = P.ator('chaz', { x: -0.1, z: -7.3, rumo: -PI / 2, costas: 'chazCostas', oculto: true }), vivos = [ri, fr, ch].filter(a => historia.mortos.indexOf(a.id) < 0);
  // poses: gesto(folha, quadros, ritmo) fica trocando de quadro sozinho
  const gesto = (n, qs, s = 0.9) => () => [n, qs[(P.T / s | 0) % qs.length]], G9 = (...q) => gesto('lmGesto', q), falando = (n, quieto, fala, s = 1.4) => f => [n, f ? fala[(P.T * 8 | 0) % fala.length] : quieto[(P.T / s | 0) % quieto.length]];
  // o que vai junto do corpo: a escopeta, o papel, o braco que passa na frente
  lm.extra = a => {
    const Q = P.PXU, y = a.y - 4 * Q, solto = (n, o) => P.poe(n, 0, a.x, y, a.z, 100 * Q, Object.assign({ sombra: 0, alfa: a.alfa, prof: a.y + 0.9 }, o));
    if (a.arma === 'costas') { const g = typeof a.gesto === 'function' ? a.gesto() : a.gesto, t = a.tras || (g ? g[0] === 'lmCostas' : a.deCostas); solto(t ? 'escTras' : 'escLado', { flip: t ? false : a.vira, frente: t ? 0.07 : -0.05 }); }
    if (a.arma === 'colo') { solto('escColo', { flip: a.vira, frente: 0.03 }); const g = a.gesto(); P.poe('lmSentaBraco', g[1], a.x, a.y - P.A.lmSenta.pe * Q, a.z, 64 * Q, { sombra: 0, flip: a.vira, frente: 0.06, prof: a.y + 0.9 }); }
    if (a.arma === 'pe') { const t = a.gesto()[0] === 'lmSentaCostas'; solto(t ? 'escPeTras' : 'escPe', { flip: t ? false : a.vira, frente: t ? -0.05 : a.vira ? -0.04 : 0.03 }); }
    if (a.leva) P.poe('lmLevaBraco', a.dist / 0.15 | 0, a.x, a.y - P.A.lmLeva.pe * Q, a.z, 64 * Q, { sombra: 0, flip: a.vira, frente: 0.32, prof: a.y + 0.9 });
  };
  ri.extra = a => { if (a.papel && !a.gesto && !a.deCostas) { const f = a.vira ? -1 : 1; P.poe('bilhetinho', 0, a.x + P.C.c * 0.3 * f, a.y + 0.46, a.z - P.C.s * 0.3 * f, 6 * P.PXU, { sombra: 0, frente: 0.06, prof: a.y + 0.9 }); } };
  P.aoPisar = a => { const s = a.y > 2 ? 'telha' : dentro9c(a.x, 0.5, a.z) || (a.z > -1.7 && a.z < 0.2 && Math.abs(a.x) < 9) ? 'passo_madeira' : 'passo_terra', d = Math.hypot(a.x - P.cam.x, a.z - P.cam.z); tocarSom(s, { volume: (a.id === 'lm' ? 1.5 : 1.1) / (1 + d * 0.09) }); avisa('passo'); };
  const orbita = (cx, cz, r, a, y, dy = 0, pit = 0) => ({ x: cx - Math.sin(a) * r, y, z: cz - Math.cos(a) * r, yaw: a + dy, pit });
  // a roca de madrugada, tudo gravacao de verdade (o LM pediu, 23/12/2026): vento no trigo, grilo, galinha ciscando, galo aqui e galo longe. Os passarinhos so chegam com o dia
  const FORA = (mato, grilos, passaros, cisca, ...mais) => somAmbiente([{ som: 'amb_mato', vol: mato }, { som: 'amb_grilos', vol: grilos }, { som: 'amb_passaros', vol: passaros }, { som: 'amb_galinheiro', vol: cisca }, ...mais]);
  FORA(0.6, 0.95, 0.12, 0.35, { pontual: 'grilo', cada: [5, 9], vol: 0.9 });
  P.batidas = []; P.vigia = () => { const b = batida9c(P.cam); if (b && P.batidas.length < 60) P.batidas.push([+P.T.toFixed(2), INFO.parte, b, +P.cam.x.toFixed(2), +P.cam.y.toFixed(2), +P.cam.z.toFixed(2)]); };

  // 1. a lampada acesa, o sitio abrindo, o carro. O LM desce com ele andando
  P.corta({ x: -5.52, y: 1.86, z: -1.42, yaw: -0.16, pit: 0.05 }); liga(); som('galo'); P.musica('mus9_chegada');
  let foi = 0; S.farol = 1;
  await P.plano(2.1); P.camera(olhaPara(-3.2, 1.75, -14.8, -1.4, 1.55, 0), 3);
  await P.plano(5.6, (k, t, dt) => {
    const q = cl(t / 5.2); S.carroX = K9.carro[0] + 25 * (1 - q) * (1 - q); S.carroVel = q < 0.97; if (!foi) { foi = 1; som('vida_carro'); }
    if (S.carroX < 1.6 && foi === 1) { foi = 2; lm.oculto = false; lm.x = S.carroX - 1.7; lm.z = -7.7; lm.corre = true; portaCarro9(); }
    if (foi >= 2) P.vai(lm, -6.9, -3.7, vel(3.6), dt);
    if (foi === 2 && t > 3.9) { foi = 3; FORA(0.6, 0.12, 0, 0.3);   // o grito: os grilos calam
      P.diz('lm', falaC9('lm', 'MÃE!'), 'grito'); lm.cara = 'assustado'; P.camera(() => ({ x: mix(lm.x, -6.9, 0.5) + 0.95, y: 1.45, z: lm.z - 3.3, yaw: -0.12, pit: 0.02 }), 2.2); }
  });
  await P.ate(dt => P.vai(lm, -6.9, -3.7, vel(3.6), dt)); lm.corre = false; lm.rumo = 0; S.farol = 0; S.carroVel = 0; P.cala(); lm.cara = '';
  // 2. nada. So galinha. O vento some; uma galinha atravessa na frente dele
  INFO.parte = 'so galinha'; P.volume('amb_mato', 0.14, 0.5); P.volume('amb_grilos', 0.03, 0.4); P.volume('amb_galinheiro', 1, 0.5); S.galinhas.push({ x: -9.6, z: -4.9, v: 0.85, ate: -4.2 }); P.camera({ x: -5.95, y: 1.4, z: -7, yaw: -0.12, pit: 0.03 }, 1.6);
  foi = 0; await P.plano(3.8, (k, t) => { if (t > 1 && !foi) { foi = 1; toca('galinha', 1.5); } if (t > 2.9 && foi === 1) { foi = 2; toca('galinha', 1.1); } });
  // 3. a camera da a volta nele: o rosto, e atras os outros descendo devagar
  INFO.parte = 'chama de novo'; S.carroVazio = 1; let volta = 0; P.camera(() => orbita(-6.9, -3.7, mix(3.3, 2.5, sm(volta)), mix(0, 2.12, sm(volta)), mix(1.4, 1.12, volta), 0.36 * sm(volta), 0.01), 0.35); portaCarro9();
  const desce = [[ri, -4.7, -7.5], [fr, -4.95, -9.0], [ch, longe ? -4.6 : -5.2, longe ? -13.5 : -9.9]], chegou = {}; let nD = 0, tD = 0;
  const descem = dt => { tD += dt; while (nD < 3 && tD > 0.5 + nD * 0.7) { const [a] = desce[nD++]; if (vivos.includes(a)) { a.oculto = false; if (a === ch && longe) { a.x = -4.6; a.z = -13.5; a.rumo = -PI / 2; chegou.chaz = 1; } } } desce.forEach(([a, x, z], i) => { if (i < nD && !chegou[a.id] && P.vai(a, x, z, 1.7, dt)) { chegou[a.id] = 1; a.rumo = -PI / 2 + 0.3; } }); };
  await P.plano(2.6, (k, t, dt) => { volta = k; descem(dt); }); await P.fala('lm', falaC9('lm', 'trouxe os menino'), { fn: (k, t, dt) => descem(dt), seg: 2.4 });
  lm.gesto = G9(5); await P.plano(0.9, (k, t, dt) => descem(dt)); lm.gesto = G9(6); await P.plano(0.35, (k, t, dt) => descem(dt)); lm.gesto = G9(7); await P.plano(1.1, (k, t, dt) => descem(dt)); lm.gesto = null;   // ninguem responde: os ombros caem
  // 4. jogavel: ate a porta
  INFO.parte = 'ate a porta'; P.volume('amb_mato', 0.45, 2); P.volume('amb_grilos', 0.6, 3); P.volume('amb_galinheiro', 0.4, 2); await P.plano(1.9, (k, t, dt) => { volta = 1 - k; descem(dt); }); P.camera(() => ({ x: mix(-6.0, -6.55, cl((lm.z + 3.7) / 3)), y: 1.42, z: Math.min(lm.z - 2.7, -3.35), yaw: -0.13, pit: 0.02 }), 0.9); P.controles('frente'); P.legenda('Procura ela');
  let entrou = false; await P.ate(dt => { descem(dt); if (entrou) return true; const d = P.dir; if (d) { P.vai(lm, -6.9, d > 0 ? -0.62 : -4.6, vel(1.55), dt); if (lm.z > -3.2) P.cala(); } else lm.vel = 0; P.aviso(lm.z > -1.35 ? { id: 'entrar', texto: 'Entrar', x: -6.9, y: 1.55, z: 0, fazer: () => { entrou = true; } } : null); });
  P.aviso(null); P.controles(null); P.cala(); INFO.parte = 'entrando'; som('porta_range', {}); lm.vel = 0; lm.rumo = 0; lm.gesto = () => ['lmCostas', 3];
  somAmbiente([{ som: 'amb_mato', vol: 0.1 }, { som: 'amb_grilos', vol: 0.16 }, { som: 'amb_apartamento', vol: 0.4 }, { som: 'amb_chiado_tv', vol: 0.5 }]);
  await P.plano(1.1, k => { S.portaA = sm(k); if (k > 0.6) lm.gesto = null; }); P.camera(() => ({ x: -6.9 + 0.1 * cl(lm.z / 3), y: 1.42, z: Math.min(lm.z - 2.3, 0.98), yaw: 0.12 * cl(lm.z / 3), pit: 0 }), 0.75);
  await P.ate(dt => P.vai(lm, -6.9, 2.6, vel(1.35), dt)); await P.ate(dt => P.vai(lm, -6.4, K9.anda, vel(1.35), dt)); lm.rumo = PI / 2;
  // 5. a procura. A camera anda com ele: de lado no comodo, por tras do ombro quando passa pelo vao
  INFO.parte = 'procura'; const camCasa = q => { let b = 0; for (const x of K9.div) b = Math.max(b, sm((2.5 - Math.abs(q - x - 1.75)) / 1.1)); const o = mix(1, 2.35, b), z = mix(0.98, 2.75, b), x = Math.max(q - o, -6.85); return { x, y: mix(1.42, 1.36, b), z, yaw: Math.atan2(q + 0.35 - x, K9.anda - z), pit: -0.015 }; };
  const COISAS = {   // onde o LM para, onde o aviso fica, o enquadramento (por cima do ombro) e as poses {segundo: pose}
    retrato: { x: -5.3, z: 5.15, som: 'mus9_casa_1', av: [-5.75, 2.3, 6.5], cam: olhaPara(-6.35, 1.45, 3.35, -5.7, 1.62, 6.5), poses: [[0, 'lmCostas', 0], [1, 'lmCostas', 1], [1.7, 'lmCostas', 2]], depois: [5, 6] },
    tv: { x: -3.72, z: 4.95, av: [-4.35, 1.5, 5.8], cam: olhaPara(-5.2, 1.22, 3.35, -4.3, 1.02, 5.8), poses: [[0, 'lmCostas', 3], [0.7, 'lmCostas', 0]] },
    cama: { x: -0.05, z: 4.55, som: 'mus9_casa_2', av: [-1.3, 1.1, 5.2], cam: olhaPara(-0.75, 1.5, 2.7, -1.0, 0.8, 5.4), rumo: -1.2, poses: [[0, 'lmGesto', 15]], depois: [5, 6] },
    armario: { x: 1.12, z: 4.95, som: 'mus9_casa_3', av: [1.7, 1.9, 5.8], cam: olhaPara(1.2, 1.5, 2.75, 1.55, 1.42, 5.8), poses: [[0, 'lmCostas', 5], [0.9, 'lmCostas', 0], [2, 'lmCostas', 2]] },
    prato: { x: 4.62, z: 4.32, som: 'mus9_casa_4', av: [5.3, 1.3, 3.42], cam: olhaPara(5.3, 1.42, 1.45, 4.98, 1.0, 3.8), rumo: PI / 2, poses: [[0, 'lmGesto', 11 - 1], [2.3, 'lmGesto', 15]] },
    bilhete: { x: 7.7, z: 5.0, av: [8.0, 1.75, 5.7], cam: olhaPara(7.05, 1.5, 3.1, 7.85, 1.52, 5.7) } };
  const cfg = CENAS.casa9.casa9.coisas; P.camera(() => camCasa(lm.x), 0.55); let andou = 0, tv = 0, leu = false; P.legenda('Olha a casa');
  const som9 = (lista, a, b) => { for (const [t, s] of lista || []) if (a < t && b >= t) toca(s, 1.25); };
  while (!leu) {
    let alvo = null; P.controles('lados');
    await P.ate(dt => {
      const d = P.dir; if (d) { P.vai(lm, d > 0 ? 8.35 : -8.2, K9.anda, vel(1.75), dt); andou += dt; if (andou > 1.2) P.cala(); } else lm.vel = 0;
      tv -= dt; if (S.tv && tv < 0) { tv = 0.4; P.volume('amb_chiado_tv', cl(1.1 - Math.abs(lm.x + 4.3) * 0.13, 0.08, 1), 0.3); }
      const c = cfg.filter(q => !INFO.olhou.includes(q.id) && Math.abs(COISAS[q.id].x - lm.x) < 0.85).sort((a, b) => Math.abs(COISAS[a.id].x - lm.x) - Math.abs(COISAS[b.id].x - lm.x))[0], K = c && COISAS[c.id];
      P.aviso(c ? { id: c.id, texto: c.texto, x: K.av[0], y: K.av[1], z: K.av[2], fazer: () => { alvo = c; } } : null); return alvo;
    });
    const c = alvo, K = COISAS[c.id]; P.controles(null); P.aviso(null); P.cala(); INFO.olhou.push(c.id); evento('cena_olhou', { o: c.id }); P.camera(K.cam, 1.15);
    await P.ate(dt => P.vai(lm, K.x, K.z, vel(1.3), dt)); lm.rumo = K.rumo || 0; await P.plano(0.45);
    if (c.id === 'bilhete') { lm.gesto = () => ['lmCostas', 4]; leu = true; break; }
    let a = 0; await P.plano(c.seg + 0.5, (k, t) => {
      som9(REAGE9[c.id], a, t); a = t; const p = K.poses.filter(q => t >= q[0]).pop(); lm.gesto = () => [p[1], p[2]];
      if (c.id === 'tv' && t > 0.45 && S.tv) { S.tv = 0; somAmbiente([{ som: 'amb_mato', vol: 0.1 }, { som: 'amb_grilos', vol: 0.24 }, { som: 'amb_apartamento', vol: 0.3 }]); }   // desligou a TV: sobra o grilo la fora
      if (c.id === 'armario') { S.armario = cl((t - 0.2) / 0.7); S.cabide = t > 0.7 ? Math.sin(t * 6) * Math.max(0, 1 - (t - 0.7) / 2.2) : 0; } if (c.id === 'prato') S.pano = sm(Math.min((t - 0.3) / 0.5, (c.seg - t) / 0.45));
    });
    S.pano = 0; lm.gesto = null; lm.rumo = c.id === 'cama' ? -PI / 2 : PI / 2 + 0.2; lm.cara = c.emocao;   // vira, e o rosto fala
    if (K.som) P.musica(K.som); P.camera(olhaPara(mix(K.cam.x, lm.x, 0.35), 1.08, c.id === 'prato' ? 1.9 : lm.z - 2.35, lm.x + 0.12, 1.02, lm.z), 0.9); if (K.depois) { lm.gesto = G9(K.depois[0]); await P.plano(1); lm.gesto = G9(K.depois[1]); await P.plano(1.1); lm.gesto = null; } else await P.plano(1.6);
    lm.cara = ''; P.camera(() => camCasa(lm.x), 0.95); await P.ate(dt => P.vai(lm, K.x, K9.anda, vel(1.4), dt)); await P.plano(0.3, k => P.camera(() => camCasa(lm.x), mix(0.95, 0.55, k)));
  }
  // o bilhete: tira do ima, e o papel sobe na frente da camera; a cozinha sai de foco
  INFO.parte = 'bilhete'; const linhas = linhasDoBilhete(passosC9().find(p => p.bilhete)), folha = { y: 1, n: 0, k: 0, linhas }; INFO.linhas = linhas; let baixa = false; await P.plano(0.5); som('papel_abre'); S.bilhete = false; P.volume('amb_apartamento', 0.12, 0.6); P.volume('amb_grilos', 0, 0.6); P.volume('amb_mato', 0, 0.6); P.volume('amb_chiado_tv', 0.03, 0.6);
  P.camera({ x: 7.78, y: 1.28, z: 4.35, yaw: 0.12, pit: -0.06 }, 0.8); await P.plano(0.55, k => { lm.alfa = 1 - sm(k); }); P.sobre = g => papelC9(P, g, folha); await P.plano(0.8, k => { folha.y = 1 - sm(k); P.desfoca = sm(k); }); lm.rumo = PI / 2; lm.gesto = G9(0, 1); await P.plano(2.6);
  P.aviso({ id: 'baixar', texto: 'Baixar o bilhete', tela: [480, 418], fazer: () => { baixa = true; } }); await P.ate(() => baixa); P.aviso(null); som('papel_abre'); evento('cena_leu_bilhete', { olhou: INFO.olhou.length });
  // 6. Rilley chega na porta da cozinha. A camera da a volta no LM: ele na frente, Rilley la atras
  INFO.parte = 'na porta'; ri.oculto = !vivos.includes(ri); ri.x = 7.3; ri.z = -2.6; ri.vel = 0; fr.x = 5.6; fr.z = -3.9; fr.rumo = 0.4; if (!longe) { ch.x = 10.1; ch.z = -1.35; ch.rumo = -PI / 2; } else { ch.x = 10.6; ch.z = -6.6; ch.rumo = PI / 2; }
  let gira = 0; P.camera(() => { const k = sm(gira); return { x: mix(mix(7.4, 5.7, sm(k * 2)), 5.75, sm(k * 2 - 1)), y: mix(1.35, 1.08, k), z: mix(3.6, 5.5, k), yaw: mix(0.3, 2.42, k), pit: 0.015 * k }; }, 0.45);
  await P.plano(0.7, k => { folha.y = sm(k); P.desfoca = 1 - sm(k); lm.alfa = sm(k * 1.6 - 0.6); }); P.sobre = null; som('porta_range', {}); let rc = false; const vem = dt => rc || (rc = P.vai(ri, 7.55, 0.45, 1.5, dt));
  await P.plano(2.5, (k, t, dt) => { gira = k; S.portaC = sm(t / 0.9); if (t > 0.4) vem(dt); }); await P.ate(vem); ri.rumo = 0.35; ri.gesto = falando('rilleyGesto', [0], [1, 2]);
  await P.fala('rilley', falaC9('rilley', 'Achou ela'), { seg: 2.4, fn: (k, t) => { if (t > 1.1) lm.gesto = G9(11); } }); await P.plano(1); lm.gesto = G9(0, 1); await P.plano(0.7);
  // dobra, dobra, ate nao dar mais. Rilley espera, fora de foco
  INFO.parte = 'dobrando'; P.camera({ x: 7.35, y: 1.2, z: 4.75, yaw: PI + 0.3, pit: -0.03 }, 1.1); await P.plano(1.3, k => { lm.alfa = 1 - sm(k * 1.7); }); P.sobre = g => papelC9(P, g, folha); let ad = 0;
  await P.plano(9.4, (k, t) => {
    folha.y = 1 - sm(t / 0.7); P.desfoca = 0.55 * sm(t / 0.7); const n = DOBRAS9.filter(d => t - 0.5 >= d).length, prox = DOBRAS9[n]; if (n > INFO.dobras) { INFO.dobras = n; toca('papel_dobra', 1.5); evento('cena_dobrou', { vezes: n }); }
    lm.gesto = n > 4 ? G9(4) : gesto('lmGesto', [2, 3], 0.5); folha.n = n; folha.k = prox === undefined ? 0 : sm((t - 0.5 - (prox - 0.65)) / 0.65); for (const q of [6.6, 7.3, 8]) if (ad < q && t >= q) toca('papel_teima', 1.5); ad = t; folha.teima = n === 5 && t > 6.4 ? Math.sin(t * 46) * (Math.sin((t - 6.4) * 4.4) > 0 ? 2 : 0.3) : 0; if (t > 8.7) { folha.y = sm((t - 8.7) / 0.7); P.desfoca = 0.55 * (1 - folha.y); }
  }); P.sobre = null; P.desfoca = 0;
  INFO.parte = 'tem bolo'; lm.alfa = 0; lm.gesto = falando('lmGesto', [4], [12, 13]); P.camera({ x: 5.72, y: 0.98, z: 5.15, yaw: 1.68, pit: 0.02 }, 1.3); som('ofegar_cachorro_grande'); await P.plano(2.2, k => { lm.alfa = sm(k * 2.2 - 0.5); }); lm.alfa = 1;
  await P.fala('lm', falaC9('lm', 'Tem bolo'), { seg: 2 }); P.musica('mus9_bolo'); await P.plano(1.9);
  // 7. larga o bilhete do lado do prato, passa por Rilley e sai. A porta e o claro no fim do escuro
  INFO.parte = 'larga'; lm.gesto = null; lm.rumo = -PI / 2 - 0.5; P.camera({ x: 3.95, y: 1.52, z: 5.35, yaw: 2.12, pit: -0.08 }, 1.5); await P.plano(0.5); await P.ate(dt => P.vai(lm, 6.5, 4.1, vel(1.25), dt)); lm.rumo = -PI / 2 - 0.4; lm.gesto = G9(8); await P.plano(0.35); lm.gesto = G9(9); await P.plano(0.6); S.naMesa = true; lm.gesto = G9(10); toca('papel_teima', 1.3); await P.plano(0.8); lm.gesto = null; await P.plano(0.3);
  let pega = 0, rs = 0; const anda = (a, l, i, v, dt) => (i < l.length && P.vai(a, l[i][0], l[i][1], v, dt) ? i + 1 : i), SAI = [[7.3, 2], [7.3, -2.4]];
  const rilleyPega = dt => {   // chega na mesa, pega o papel dobrado, olha, e vai atras
    if (pega === 0 && lm.z < 1.6) { pega = 1; ri.gesto = null; } if (pega === 1 && P.vai(ri, 6.4, 3.2, 1.2, dt)) { pega = 2; ri.rumo = -PI / 2; ri.tP = 0; ri.gesto = () => ['rilleyGesto', 3]; }
    if (pega === 2) { ri.tP += dt; if (ri.tP > 0.5 && S.naMesa) { S.naMesa = false; ri.papel = true; ri.gesto = gesto('rilleyGesto', [4, 5]); toca('papel_teima', 1.1); } if (ri.tP > 1.9) { pega = 3; ri.gesto = null; } } if (pega === 3 && rs < 2) rs = anda(ri, SAI, rs, 1.6, dt);
  };
  await P.ate(dt => { if (lm.z < 3.4 || lm.x > 6.8) { ri.gesto = null; P.vai(ri, 6.6, 1.35, 1, dt); } return P.vai(lm, 7.35, 2.6, vel(1.45), dt); }); P.camera({ x: 7.95, y: 1.47, z: 5.05, yaw: 3.44, pit: -0.05 }, 2); await P.ate((dt, t) => P.vai(ri, 6.6, 1.35, 1, dt) || t > 1.2); ri.rumo = 0.9;
  FORA(0.5, 0.75, 0.2, 0.5, { pontual: 'galinha', cada: [8, 15], vol: 0.7 }, { pontual: 'galo_longe', cada: [14, 24] });   // ainda escuro: grilo no mato e o galo do vizinho
  await P.ate(dt => { rilleyPega(dt); S.dia = Math.min(0.26, S.dia + dt * 0.07); return P.vai(lm, 7.35, -1.4, vel(1.45), dt); });
  // 8. passa por todo mundo, pega a escada do galinheiro
  INFO.parte = 'escada'; const olhamLm = () => { for (const a of vivos) if (!(a === ch && longe) && a.vel < 0.1 && !a.gesto) a.rumo = Math.atan2(lm.x - a.x, lm.z - a.z); };
  P.camera({ x: 7.45, y: 1.45, z: 1.5, yaw: PI - 0.02, pit: 0 }, 1.5); await P.ate(dt => { rilleyPega(dt); olhamLm(); return P.vai(lm, 8, -3, vel(1.5), dt); });
  let av = 0; const saida = [[7.3, 5.5, 3.4], [7.3, 1.5, PI - 0.06], [7.3, -2.2, 2.6], [8.1, -5.4, 1.25], [8.4, -6.6, 0.95]]; P.camera(() => { const u = cl(av) * 3 + 1, i = Math.min(3, u | 0), k = sm(u - i), a = saida[i], b = saida[i + 1] || a, x = mix(a[0], b[0], k), z = mix(a[1], b[1], k); return { x, y: 1.45, z, yaw: lm.x > x + 0.3 ? mix(mix(a[2], b[2], k), Math.atan2(lm.x + 0.3 - x, lm.z - z), 0.8) : mix(a[2], b[2], k), pit: 0 }; }, 0.6);
  let la = false; await P.ate((dt, t) => { av = t / 4.4; rilleyPega(dt); olhamLm(); la = la || P.vai(lm, 12.35, -3.3, vel(1.6), dt); if (t > 1.2) P.vai(fr, 3.2, -5.6, 1.3, dt); return la && av > 0.8; }); lm.rumo = 0;
  const E = S.escada, b0 = [...E.b], t0 = [...E.t]; toca('degrau', 1.3); toca('galinha', 1.4); lm.tras = true; lm.gesto = () => ['lmSobe', 1, false];
  const deita = k => { const y = 0.6, x = lm.x, z = lm.z - 0.17; E.b = [mix(b0[0], x + 1.45, k), mix(b0[1], y, k), mix(b0[2], z, k)]; E.t = [mix(t0[0], x - 1.8, k), mix(t0[1], y + 0.06, k), mix(t0[2], z, k)]; E.u = [0.24 * (1 - k), -0.34 * k, -0.34 * (1 - k)]; };
  const leva = () => ['lmLeva', lm.vel > 0.1 ? lm.dist / 0.15 | 0 : 0];
  await P.plano(1.1, (k, t, dt) => { av = 1; rilleyPega(dt); deita(sm(k)); if (k > 0.5 && !lm.leva) { lm.tras = false; lm.leva = true; lm.rumo = -PI / 2; lm.gesto = leva; } });
  // volta com ela, a camera abre ate a casa inteira
  P.camera({ x: 5.3, y: 1.55, z: -8.2, yaw: 0.02, pit: 0.03 }, 2.6); await P.ate(dt => { S.dia = Math.min(0.32, S.dia + dt * 0.02); rilleyPega(dt); olhamLm(); const f = P.vai(lm, 5.05, -3.3, vel(1.45), dt); deita(1); return f; });
  { const b1 = [...E.b], t1 = [...E.t], TETO = [4.75, 3.32]; lm.rumo = 0; lm.leva = false; lm.tras = true; lm.gesto = () => ['lmSobe', 3, false]; let bt = 0; await P.plano(1.2, (k, t, dt) => { rilleyPega(dt); const q = sm(k * 1.15), a = q * PI / 2, bx = mix(b1[0], TETO[0], q); E.b = [bx, mix(b1[1], 0, sm(q * 1.6)), mix(b1[2], -2.72, q)]; E.t = [bx - Math.cos(a) * TETO[1], E.b[1] + Math.sin(a) * TETO[1] * 0.98, mix(t1[2], -1.82, q)]; E.u = [0.42 * Math.sin(a), -0.34 * Math.cos(a), 0]; if (q > 0.97 && !bt) { bt = 1; toca('escada_encosta', 1.3); P.trem = 1.5; } }); lm.gesto = null; lm.tras = false; }
  // 9. sobe. A camera sobe junto e passa da beirada
  INFO.parte = 'subindo'; const olhaTelhado = a => { if (a === ch && longe) { a.rumo = PI / 2; a.gesto = () => ['chazGesto', 3]; return; } a.gesto = null; a.olhaCima = true; a.rumo = Math.atan2(K9.telhado - a.x, 9 - a.z) * 0.4; };   // de costas pra camera, a cabeca pra tras: olhando o LM la em cima
  await P.ate(dt => { rilleyPega(dt); return P.vai(lm, 4.75, -2.9, vel(1.2), dt); }); lm.rumo = 0; lm.tras = true;
  P.camera(() => ({ x: 5.2, y: 1.6 + lm.y * 1.12, z: -6.6 + lm.y * 0.45, yaw: -0.05, pit: 0.03 - lm.y * 0.03 }), 0.9); let deg = -1, susto = 0, sobeY = 0; const postos = [[ri, 6.05, -6.1], [fr, 3.45, -6.3], [ch, longe ? 9.6 : 7.75, longe ? -3.6 : -5]];
  const juntam = dt => { rilleyPega(dt); for (const [a, x, z] of postos) { if (!vivos.includes(a) || (a === ri && rs < 2) || a.la) continue; if (P.vai(a, x, z, 1.5, dt)) { a.la = true; olhaTelhado(a); } } };
  await P.ate(dt => { juntam(dt); S.dia = Math.min(0.42, S.dia + dt * 0.02); const n = sobeY / 0.27 | 0; let esc = 0; if (manco && n === 6 && susto < 0.8) { if (!susto) { som('grito_dor_cachorro_grande'); som('degrau'); P.trem = 2; } susto += dt; esc = Math.sin(cl(susto / 0.8) * PI) * 0.12; } else sobeY += dt * (manco ? 0.46 : 0.68); if (n !== deg) { deg = n; toca('degrau', 1.4); } lm.y = sobeY - esc; lm.z = mix(-2.9, -1.95, cl(lm.y / 2.75)); lm.gesto = () => ['lmSobe', deg, false]; return sobeY >= 2.75; });
  INFO.noTelhado = true; som('telha'); lm.gesto = null; lm.tras = false; lm.y = telha9c(-1.55); lm.z = -1.55; P.camera(() => ({ x: 5.35, y: 5.05, z: -4.3 + cl((lm.z + 1.5) / 4) * 2.4, yaw: -0.1, pit: -0.04 }), 1.7);
  await P.ate(dt => { juntam(dt); const f = P.vai(lm, K9.telhado, 2.92, vel(0.95), dt); lm.y = telha9c(lm.z) + 0.02; return f; });
  lm.rumo = PI - 0.75; await P.plano(1, (k, t, dt) => juntam(dt)); som('telha'); lm.arma = 'colo'; lm.gesto = gesto('lmSenta', [0, 1, 0, 1, 0, 2], 0.8); lm.y = telha9c(2.92) + 0.02; INFO.sentou = true; toca('sacar_longa', 1.2);
  P.camera({ x: 5.25, y: 5.2, z: 0.15, yaw: -0.2, pit: -0.03 }, 1.6); await P.plano(2.8, (k, t, dt) => juntam(dt));
  // 10. la embaixo
  INFO.parte = 'la embaixo'; P.camera({ x: 4.95, y: 1.12, z: -9.7, yaw: 0, pit: 0.155 }, 2.3); await P.plano(4.8, (k, t, dt) => juntam(dt)); await P.ate((dt, t) => { juntam(dt); return postos.every(([a]) => a.la || !vivos.includes(a)) || t > 8; });
  // a Frankie vira pra perguntar; Rilley, com o bilhete na mao, vira pra responder; os dois voltam a olhar pra cima
  fr.gesto = falando('frankieGesto', [0, 1, 0, 4], [2, 3], 0.9); fr.gesto = (g => f => [...g(f), false])(fr.gesto); await P.plano(0.45); await P.fala('frankie', falaC9('frankie', 'fazendo'), { seg: 2.3 }); await P.plano(0.5);
  const vira = falando('rilleyGesto', [6, 6, 6, 9], [7, 8], 0.8); ri.gesto = f => [...vira(f), true]; await P.plano(0.6); await P.fala('rilley', falaC9('rilley', 'Esperando'), { seg: 2.2 }); await P.plano(0.5); if (vivos.includes(fr)) olhaTelhado(fr); await P.plano(0.45); if (vivos.includes(ri)) { olhaTelhado(ri); }
  lm.arma = 'pe'; lm.gesto = () => ['lmSenta', 3]; toca('sacar_longa', 0.6); await P.plano(1.2);   // la em cima ele poe a escopeta em pe do lado e se ajeita: vai demorar
  // 11. a camera sobe do quintal, passa por cima da casa e para atras dele. A estrada. O sol sai. Ninguem vem
  INFO.parte = 'estrada'; let v = 0, recua = 0; const dia0 = S.dia; P.camera(() => { const k = sm(v), a = mix(0, PI, k), r = mix(12.6, 2.7, sm(v * 1.12)) + recua * 2.2, y = mix(1.12, 5.22, sm(v * 1.75)) + recua * 0.42; return { x: K9.telhado - Math.sin(a) * r - 0.78 * k, y, z: 2.92 - Math.cos(a) * r, yaw: a + 0.05 * k, pit: mix(0.155, -0.02 - recua * 0.03, sm(v * 1.3)) - 0.1 * Math.sin(v * PI), rol: Math.sin(v * PI) * 0.03 }; }, 0.5);
  const senta = () => { if (Math.cos(PI - P.C.a) > 0.25) { if (lm.gesto()[0] !== 'lmSentaCostas') { lm.sombra = 0; lm.gesto = gesto('lmSentaCostas', [0, 1], 1.5); } const f = cl(S.dia * 1.3 - 0.4); lm.borda = [0.5 * f, 0.27 * f, 0.08 * f]; } };
  P.musica('mus9_estrada'); P.volume('amb_mato', 0.7, 2); P.volume('amb_grilos', 0.12, 3); P.volume('amb_passaros', 0.35, 2); P.volume('amb_galinheiro', 0.12, 2); await P.plano(7, (k, t) => { v = k; S.dia = mix(dia0, 0.6, k); S.clarao = 0.75 * sm(1 - Math.abs(k - 0.53) / 0.16); S.semCarro = k > 0.53; senta(); });   // semCarro: de tras da cumeeira so aparecia uma lasca do teto do carro, parecendo uma peca solta
  S.clarao = 0; INFO.parte = 'esperando'; P.volume('amb_grilos', 0, 2); P.volume('amb_passaros', 0.7, 3);   // amanheceu: calam os grilos, cantam os passarinhos
  let e = 0;
  await P.plano(15.5, (k, t) => { recua = sm(k); S.dia = mix(0.6, 1, sm(k * 1.1)); P.quente = sm(k); senta(); if (t > 11.3) lm.gesto = () => ['lmSentaCostas', 2]; som9([[1.2, 'galo'], [5, 'ofegar_cachorro_grande'], [9.5, 'galinha'], [11.5, 'choro_lm']], e, t); e = t; if (t > 14.2) P.escuro = Math.max(P.escuro, (t - 14.2) / 1.2); });
}

function estadoCena9Cinema(est) {
  if (!palcoAtivo() || !palcoAtual.info) return; const P = palcoAtual, I = P.info, v = n => +n.toFixed(2);
  est.cinema = { parte: I.parte, olhou: I.olhou, dobras: I.dobras, aviso: P.avisoAgora ? P.avisoAgora.texto : null, andar: P.dir, lm: P.atores.lm && [v(P.atores.lm.x), v(P.atores.lm.y), v(P.atores.lm.z)], camera: [v(P.cam.x), v(P.cam.y), v(P.cam.z)], ms: +P.ms.toFixed(1) };
}
