// PROJECT SUNSET, a Parte 2: o PROLOGO, filmado no palco (sistemas/palco.js) em cima do sitio da Cena 9 (cena9_lugar.js), de noite. O Chaz afina o
// violao na mureta (a folha do modo Mundo), o LM do lado, o carro do urso debaixo da lona, e a mae do Andy acordada na janela. Depois o titulo.
// Falas em dados/sunset.json. Abre pela aba "Project Sunset" do menu e volta pra ela no fim (ou no "Pular cena").
let naSunset = false;
function acaoSunset(p) {
  if (p.acao === 'sunsetFim') { sairDaCena(false); return true; }
  if (p.acao === 'sunsetHospital') { const P = palcoDoJogo(), esta = cena; if (!P) return false; naSunset = true; cena.esperando = { tipo: 'jogavel' }; cena.fade = cena.fadeAlvo = 1;
    const segue = () => { if (cena === esta) proximoPasso(); }; P.rodar(roteiroHospital, segue).catch(e => { console.error('capitulo 1:', e); segue(); }); return true; }
  if (p.acao !== 'sunsetPrologo') return false;
  const P = palcoDoJogo(), esta = cena; if (!P) return false;
  naSunset = true; cena.esperando = { tipo: 'jogavel' }; cena.fade = cena.fadeAlvo = 1;   // preto enquanto o sitio monta
  const segue = () => { if (cena === esta) proximoPasso(); };
  P.rodar(roteiroSunset, segue).catch(e => { console.error('project sunset:', e); segue(); }); return true;
}
function aoSairDaSunset() {   // chamado por aoSairDaCena (sistemas/cena2.js): fim ou "Pular cena", volta pra aba
  if (!naSunset) return; naSunset = false; limparPalco(); setTimeout(() => { abrirInicio(); paginaInicio('pgSunset'); }, 0);
}
let violaoSunset = null, tocaCorda = null;   // tocaCorda: so existe enquanto o jogador afina
for (let i = 0; i < 3; i++) { const b = document.getElementById('plcorda' + i); if (b) b.addEventListener('pointerdown', ev => { if (ev.preventDefault) ev.preventDefault(); if (tocaCorda) tocaCorda(i); }); }
async function folhaViolaoSunset(P) {   // a folha do modo Mundo tem o corpo na linha de cima e as cabecas na de baixo: aqui viram duas folhas
  if (violaoSunset !== P) { const im = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = DADOS.mundo.folhas.chaz_violao; });
    for (const [n, y] of [['ssViolao', 0], ['ssViolaoCab', 72]]) { const c = P.tela(im.width, 72); c.getContext('2d').drawImage(im, 0, y, im.width, 72, 0, 0, im.width, 72); P.folha(n, c, 80); }
    violaoSunset = P; }
}
function lonaSunset(P) {   // a lona e a silhueta do proprio carro, coberta: nada de desenho novo de carro. As rodas ficam de fora, pra se ler que e um carro
  if (P.A.ssLona) return; const c = P.A.carro, w = c.fw, h = c.h, t = P.tela(w, h), g = t.getContext('2d'), tem = (x, y) => c.d[(y * c.w + x) * 4 + 3] > 0;
  const im = g.createImageData(w, h), barra = h - 17, cor = (x, y, r, gg, b) => { const i = (y * w + x) * 4; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = 255; };
  const topo = []; for (let x = 0; x < w; x++) { let y = 0; while (y < h && !tem(x, y)) y++; topo.push(y); }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h - 3; y++) if (y > barra && tem(x, y)) { const i = (y * c.w + x) * 4; cor(x, y, c.d[i] * 0.92, c.d[i + 1] * 0.85, c.d[i + 2] * 0.85); }   // o que sobra pra fora: rodas e saia
    const y0 = Math.min(topo[x], topo[x - 1] === undefined ? h : topo[x - 1] + 1, topo[x + 1] === undefined ? h : topo[x + 1] + 1); if (y0 >= barra) continue;
    const b = barra + Math.round(Math.sin(x * 0.45) * 1.4), dobra = (x + Math.round(Math.sin(x * 0.13) * 3)) % 17;
    for (let y = y0; y <= b && y < h; y++) { const borda = y === y0 || y >= b, luz = y < y0 + 2 ? 1.45 : dobra < 2 && y > y0 + 7 ? 0.66 : dobra === 2 && y > y0 + 7 ? 1.22 : y > b - 5 ? 0.78 : 1; if (borda) cor(x, y, 14, 20, 26); else cor(x, y, 62 * luz, 92 * luz, 118 * luz); }
  }
  g.putImageData(im, 0, 0); P.folha('ssLona', t, w);
}
async function roteiroSunset(P, liga) {
  const { sm, mix } = P, F = CENAS.sunset0.falas, cam = (x, y, z, ax, ay, az) => P.olhaPara(x, y, z, ax, ay, az), som = (s, volume = 1, taxa = 1) => { tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); };
  P.cheio = P.emPe = true; P.cabe(); document.body.classList.add('jogo3d');
  await P.traz(DADOS.cena9, ['lmSenta']); P.doJogo('carameloParado'); await P.traz(DADOS.cena9); await folhaViolaoSunset(P);
  await P.fatias(() => adiantarSitio9(performance.now() + 24));
  const S = P.lugar = P.sitio9; S.zera(); S.semCarro = true; S.semPrato = true; S.semBrilhoCozinha = true; lonaSunset(P);
  const U = P.PXU, E = { chaz: 0, lm: 0, maoT: 0, fecha: 0, mae: false, maeVira: false, so: '' }, CH = [3.25, -0.95], LM = [4.75, -0.95], MAE = [4.36, 0.7], figuras = S.figuras;
  S.figuras = () => {
    figuras();
    if (E.mae) P.poe('carameloParado', 0, MAE[0], 0.62 - P.A.carameloParado.pe * U + (P.falando === 'maeAndy' && P.tFala < P.durFala && (P.T * 7 | 0) % 2 ? U : 0), MAE[1], 56 * U, { sombra: 0, luz: 0.8, flip: E.maeVira });
    const fala = q => P.falando === q && P.tFala < P.durFala, resp = (P.T * 0.6 | 0) % 2;
    // o Chaz: corpo e cabeca sao duas camadas; a mao so mexe quando ele afina
    const corpo = E.maoT > 0 ? [0, 1, 2, 1][(P.T * 7 | 0) % 4] : 6, o = { sombra: 0, frente: 0.3, prof: 0.9 };
    if (!E.so || E.so === 'chaz') { P.poe('ssViolao', corpo, CH[0], -2 * U, CH[1], 72 * U, o); P.poe('ssViolaoCab', fala('chaz') && (P.T * 3 | 0) % 4 === 1 ? 2 : E.chaz, CH[0], -2 * U + (fala('chaz') && (P.T * 7 | 0) % 2 ? U : 0), CH[1], 72 * U, { sombra: 0, frente: 0.32, prof: 0.9 }); }
    if (!E.so || E.so === 'lm') P.poe('lmSenta', E.lm === 0 ? resp : E.lm, LM[0], -P.A.lmSenta.pe * U + (fala('lm') && (P.T * 7 | 0) % 2 ? U : 0), LM[1], 64 * U, { flip: true, sombra: 0.4, piso: 0 });
    P.poe('ssLona', 0, K9.carro[0], 0, K9.carro[1], P.A.carro.h * U * 1.12, { flip: 1, sombra: 2 });
  };
  const coisas = S.coisas; S.coisas = () => { coisas(); P.bloco(CH[0] - 0.55, 0, CH[1] - 0.05, CH[0] + 0.45, 14 * U, CH[1] + 0.32, [0.2, 0.15, 0.12]); };   // a mureta dele
  let titulo = 0; const cordas = document.getElementById('plviolao'); cordas.hidden = true; P.aoParar = () => { tocaCorda = null; cordas.hidden = true; S.figuras = figuras; S.coisas = coisas; S.semCarro = S.semPrato = S.semBrilhoCozinha = false; P.sobre = null; document.body.classList.remove('jogo3d'); };
  const dt = seg => P.plano(seg, (k, t, d) => { E.maoT -= d || 0; });
  const diz = (i, seg) => P.fala(F[i].fala, F[i].texto, { seg, fn: (k, t, d) => { E.maoT -= d || 0; } });
  // O TRECHO JOGADO: as tres cordas. Cada toque aperta um pouco; a corda treme menos ate parar. Sem relogio e sem erro: e um momento quieto
  const NOTAS = ['mu_violao_re', 'mu_violao_sol', 'mu_violao_si'];
  const afinar = async () => {
    const off = [-3, -2, -4], bt = [0, 1, 2].map(k => document.getElementById('plcorda' + k));
    const pinta = () => bt.forEach((b, k) => { b.classList.toggle('ok', !off[k]); b.classList.toggle('treme', !!off[k]); if (b.style.setProperty) b.style.setProperty('--a', Math.abs(off[k]) * 1.7 + 'px'); });
    P.info = { parte: 'violao', off }; pinta(); cordas.hidden = false;
    tocaCorda = k => { if (!off[k]) return; off[k]++; E.maoT = 0.45; som(NOTAS[k], 0.6, 1 + off[k] * 0.035); if (!off[k]) E.fecha = 0.55; pinta(); };
    await P.ate(d => { E.maoT -= d; E.fecha -= d; E.chaz = E.fecha > 0 ? 1 : 0; return off.every(v => !v); });
    tocaCorda = null; P.info = { parte: 'cena' }; await dt(0.45); E.maoT = 0.8; for (const n of NOTAS) { som(n, 0.5, 1); await dt(0.13); } await dt(0.55); cordas.hidden = true;
  };
  // ---------- a noite, o sitio, os dois na varanda ----------
  const plano = (a, b, k = 0.4, so = '') => { E.so = so; P.corta(cam(...a)); if (b) P.camera(cam(...b), k); };
  const dois = () => plano([4.0, 1.15, -4.05, 4.0, 0.95, -0.9], [4.0, 1.12, -3.75, 4.0, 0.95, -0.9]);
  const soLm = () => plano([4.95, 1.15, -3.2, 4.72, 0.97, -0.95], [4.92, 1.13, -2.95, 4.72, 0.97, -0.95], 0.5, 'lm');
  const soChaz = () => plano([3.05, 1.35, -3.55, 3.25, 1.22, -0.95], [3.08, 1.33, -3.3, 3.25, 1.22, -0.95], 0.5, 'chaz');
  plano([0.2, 2.4, -10.5, 3.2, 1.2, -0.6], [3.2, 1.4, -5.6, 4.0, 0.9, -0.9], 0.55); P.escuro = 1; liga(); await dt(1.6);
  // sem corte: a camera desce ate as patas, o jogador afina, ele levanta o olho e a conversa comeca do mesmo plano
  P.camera(cam(3.9, 1.1, -3.35, 3.2, 0.62, -0.95), 1.3); await dt(2.3); E.so = 'chaz'; await afinar();
  E.so = ''; E.chaz = 2; await dt(0.5); P.camera(cam(4.0, 1.14, -3.85, 4.0, 0.95, -0.9), 1.1); await dt(1.4); await diz(0, 2.6);
  soLm(); await diz(1, 2.1);
  soChaz(); E.chaz = 5; await dt(0.5); E.chaz = 0; await diz(2, 2.4);
  plano([4.9, 1.08, -3.0, 4.74, 0.95, -0.95], [4.82, 1.02, -2.55, 4.74, 0.93, -0.95], 0.3, 'lm'); E.lm = 3; await diz(3, 2.6);
  dois(); E.chaz = 2; E.lm = 3; await dt(0.5); E.mae = true; som('passo_madeira', 0.18, 0.8); await dt(0.6); await diz(4, 3);   // ela chega na janela atras deles, enquanto a pergunta e dita
  soLm(); E.lm = 3; await dt(0.9); E.lm = 0; await diz(5, 2.8);
  soChaz(); E.chaz = 2; await diz(6, 2);
  // o carro: ele olha, e a ultima palavra e dita de tras do carro, com a varanda no fundo
  E.lm = 4; soLm(); E.lm = 4; await dt(1.1);
  plano([0.4, 2.05, -13.7, -0.1, 0.75, -4.2], [0.3, 1.9, -13.0, -0.1, 0.75, -4.2], 0.25); await dt(1.2); await diz(7, 3); await dt(0.7);
  // ---------- ela ouviu ----------
  plano([4.3, 1.55, -3.6, 4.5, 1.3, 0.3], [4.5, 1.6, -1.75, 4.5, 1.55, 0.5], 0.35, 'ninguem'); E.lm = 0; E.chaz = 0; E.maoT = 1.6; som('mu_violao_sol', 0.35, 0.98); await dt(2.2);
  // ---------- a mentira nasce: o filho chama de dentro, ela responde olhando pro LM; ele escuta e nao corrige ----------
  E.maeVira = true; await dt(0.3); await diz(8, 3); await dt(1.1); E.maeVira = false; await dt(1.3); await diz(9, 3.2); await dt(0.9);
  E.lm = 0; plano([3.3, 1.3, -3.2, 4.55, 1.12, -0.4], [3.48, 1.26, -2.95, 4.55, 1.1, -0.4], 0.3, 'lm'); await dt(1.4); E.lm = 3; await dt(2.4);
  // ---------- o titulo ----------
  P.sobre = g => { if (titulo <= 0) return; g.save(); g.globalAlpha = 1; g.fillStyle = '#07050c'; g.fillRect(0, 0, P.W, P.H); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.globalAlpha = sm(Math.min(1, titulo / 1.2)); g.fillStyle = '#f2a65a'; g.font = '52px Jersey10,ui-monospace,monospace'; g.fillText('PROJECT SUNSET', P.W / 2, P.H / 2 - 14);
    g.globalAlpha = sm(Math.min(1, Math.max(0, titulo - 1.4) / 1.2)); g.fillStyle = '#c9bde0'; g.font = '17px Jersey10,ui-monospace,monospace'; g.fillText('A vida de Andy foi construída em cima de uma mentira', P.W / 2, P.H / 2 + 26); g.restore(); };
  somAmbiente(null); await P.plano(5.6, (k, t) => { titulo = t + 0.01; });
}
