// DENTRO DO CARRO, na garagem (Cena 6, garagem6), pelo palco: os mesmos passos escritos pelo LM (o pagode no talo e ninguem mexe; ele desliga; a cadeirinha;
// "O portão não abre sem luz."; "Segura em alguma coisa."), so que com a camera la dentro, em cortes, e com quem a buzina chamou batendo no vidro.
// Fica entre a garagem jogavel (garagem3d.js) e a saida (roteiroSaida3d), tudo no mesmo palco, sem tela preta. As falas vem de dados/cena6.json.
// O carro e montado dentro da propria garagem, na vaga onde ele esta. w: pro lado (direita de quem dirige), y: altura, l: pra frente.
const CD = { gente: { frankie: [-0.68, 0.2, 0.28], lm: [0.68, 0.2, 0.28], chaz: [-0.74, 0.3, -1.06], rilley: [0.74, 0.3, -1.06] }, cad: [0, 0.98, -1.12] };
function montarDentro3d(P, S) {
  if (S.dentroPronto) return; const luzR = (l, d, b = [4, 4, 4]) => P.textura(24, 12, (r, g, w, h) => { r(0, h, w, h, '#10141a'); r(1, h - 1, w - 2, h - 2, '#1c222c'); r(3, h - 3, 13, 6, l); b.forEach((q, i) => r(4 + i * 4, h - 8 + q, 2, q, d)); r(18, h - 3, 3, 3, '#4a4456'); r(18, h - 7, 3, 2, '#4a4456'); });
  S.dentroPronto = { capo: P.textura(72, 48, (r, g, w, h) => { r(0, h, w, h, misturar(COR_CARRO, '#100818', 0.3)); r(3, h, w - 6, h, misturar(COR_CARRO, '#100818', 0.14)); for (const x of [16, w - 17]) r(x, h, 1, h, misturar(COR_CARRO, '#100818', 0.5)); r(w / 2, h, 1, h, misturar(COR_CARRO, '#ffffff', 0.14)); r(0, 6, w, 6, '#17131c'); for (const x of [10, 40]) { r(x, 8, 22, 2, '#0c0a10'); r(x + 18, 10, 3, 3, '#0c0a10'); } r(0, h, w, 1, '#1b1622'); }), vidro: P.textura(60, 40, (r, g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = (x + y * 0.8) % 46; if ((d < 7 || (d > 11 && d < 14)) && (x + y) % 2 === 0) r(x, y + 1, 1, 1, '#6a7490'); } }), ligado: [[2, 5, 3], [5, 3, 4], [3, 2, 5], [4, 5, 2]].map(b => luzR('#70ffb0', '#e8ffe8', b)), apagado: luzR('#1b3a2c', '#24503c'),
    volante: P.textura(40, 40, (r, g) => { g.strokeStyle = '#0e0c13'; g.lineWidth = 6; g.beginPath(); g.arc(20, 20, 16, 0, 7); g.stroke(); g.strokeStyle = '#4a4456'; g.lineWidth = 2; g.beginPath(); g.arc(20, 20, 16, 3.4, 6); g.stroke(); r(5, 23, 30, 5, '#0e0c13'); r(15, 27, 10, 12, '#1b1822'); r(16, 26, 8, 2, '#3a3546'); }) };
}
// o carro por dentro, montado em volta de c {x, z, r}: bancos, painel, vidros, luz, os quatro sentados. Serve pra garagem e pra estrada (estrada3d.js).
// M: o que muda na cena {radio, luz do radio, ti: relogio, banco: abre os da frente, cad, semCad}. teto: a luzinha de dentro
function interior3d(P, S, c, M, cara0, luzTeto = 0.46) {
  const PI = Math.PI, D = S.dentroPronto, sm = P.sm;
  const a = c.r > 0 ? 0 : PI, f0 = Math.sin(a), f1 = Math.cos(a), pt = (w, y, l) => [c.x + f1 * w + f0 * l, y, c.z - f0 * w + f1 * l], ve = (w, y, l) => [f1 * w + f0 * l, y, -f0 * w + f1 * l], cam = (w, y, l, tw, ty, tl) => { const p = pt(w, y, l), q = pt(tw, ty, tl); return P.olhaPara(p[0], p[1], p[2], q[0], q[1], q[2]); };
  const cor = h => rgbDe(h).slice(0, 3).map(v => v / 255), FORRO = cor('#2b2735'), PORTA = cor('#39344a'), BANCO = cor('#3c3850'), BEIRA = cor('#5a5470'), PAINEL = cor('#241f30'), LATA = cor(COR_CARRO);
  const caixa = (w0, y0, l0, w1, y1, l1, t, k = 1) => { const p = pt(w0, y0, l0), q = pt(w1, y1, l1), x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), z0 = Math.min(p[2], q[2]), z1 = Math.max(p[2], q[2]), m = S.luz((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); P.bloco(x0, y0, z0, x1, y1, z1, t, [m[0] * k, m[1] * k, m[2] * k]); };
  // o radio pinta o carro de verde, no tempo da musica; sem ele, so a luzinha do teto e o que volta do farol na parede
  const rad = pt(0, 1.0, 0.8), teto = pt(0, 1.9, -0.3); S.interna = (x, y, z, o) => { const q = (x - teto[0]) ** 2 + (y - teto[1]) ** 2 + (z - teto[2]) ** 2, h = (luzTeto + (1 - M.luz) * 0.16) / (1 + q * 0.45), d = (x - rad[0]) ** 2 + (y - rad[1]) ** 2 + (z - rad[2]) ** 2, g = M.luz * 0.75 / (1 + d * 0.9); o[0] += h * 1.05 + g * 0.42; o[1] += h * 0.95 + g * 0.86; o[2] += h * 0.85 + g * 0.56; };
  S.extras = () => {
    caixa(-1.3, 0.1, -1.7, 1.3, 0.2, 1.2, FORRO, 0.5); caixa(-1.36, 0.15, -1.75, -1.28, 1.0, 1.05, PORTA); caixa(1.28, 0.15, -1.75, 1.36, 1.0, 1.05, PORTA); caixa(-1.4, 1.0, -1.75, -1.26, 1.05, 1.05, BEIRA); caixa(1.26, 1.0, -1.75, 1.4, 1.05, 1.05, BEIRA);
    caixa(-1.34, 2.1, -1.65, 1.34, 2.2, 0.95, FORRO); caixa(-1.4, 2.08, -1.7, 1.4, 2.24, -1.6, LATA, 0.8); caixa(-1.4, 2.06, 0.9, 1.4, 2.2, 1.02, LATA, 0.8);
    for (const s of [-1, 1]) for (const [l, g] of [[0.92, 0.1], [-0.42, 0.09], [-1.7, 0.16]]) caixa(s * 1.28, 1.04, l, s * 1.38, 2.12, l + g, FORRO, 0.9);
    for (const s of [-1, 1]) for (const [l, d] of [[0.92, 1.25], [-0.42, 1.12]]) P.chapa(pt(s * 1.33, 2.08, l), ve(0, 0, -d), [0, -1.03, 0], D.vidro, { m: M.vidro || [0.62, 0.62, 0.62] });   // o reflexo no vidro: quem esta la fora fica atras dele
    caixa(-1.3, 0.2, 0.95, 1.3, 0.98, 1.45, PAINEL); caixa(-1.3, 0.96, 0.93, 1.3, 1.0, 1.46, BEIRA, 0.7); { const m = S.luz(...pt(0, 1.2, 1.2)).map(v => Math.min(0.62, v * 0.85)); P.chapa(pt(-1.3, 0.8, 3.0), ve(2.6, 0, 0), ve(0, 0.13, -1.55), D.capo, { m }); }   // painel e capo (o capo nunca brilha mais que a rua)
    for (const s of [-1, 1]) { const b = s * (M.banco || 0.68); caixa(b - 0.42, 0.2, -0.16, b + 0.42, 1.3, 0.02, BANCO); caixa(b - 0.42, 1.28, -0.17, b + 0.42, 1.33, 0.03, BEIRA); } if (M.banco) caixa(-0.56, 0.2, -0.34, 0.56, 0.86, -0.12, BANCO); caixa(-1.28, 0.2, -1.62, 1.28, 1.34, -1.45, BANCO); caixa(-1.28, 1.32, -1.63, 1.28, 1.37, -1.44, BEIRA); caixa(-1.28, 0.2, -1.5, 1.28, 0.62, -0.75, BANCO, 0.9);
    const m = S.luz(...pt(0, 1, 0.8)).slice(), on = M.radio > 0; P.chapa(pt(-0.2, 0.93, 0.925), ve(0.4, 0, 0), [0, -0.2, 0], on ? D.ligado[(M.ti * 5.6 | 0) % 4] : D.apagado, { m: on ? [1.2, 1.2, 1.2] : m, e: on ? 1 : 0 }); P.chapa(pt(-0.95, 1.1, 0.8), ve(0.54, 0, 0), [0, -0.5, 0.14 * c.r], D.volante, { m });
  };
  const G = {}; for (const id in CD.gente) { if (!P.A[id + 'Caras']) P.caras(id, ['triste', 'surpreso', 'assustado', 'feliz', 'bravo', 'chorando']); const [w, y, l] = CD.gente[id], p = pt(w, y, l); G[id] = P.ator(id, { x: p[0], y: p[1], z: p[2], rumo: a - w * 0.5, sombra: 0, cara: cara0[id], donoDaVista: true, frente: 0.3, luz: papelDe(id) === 'lm' ? 1.18 : 1 }); }   // o LM e marrom-escuro: com a mesma luz dos outros some no banco
  if (P.A.frankieCaras.emo.indexOf('chorando') < 0 || P.A.frankieCaras.emo.indexOf('bravo') < 0) for (const id in CD.gente) P.caras(id, ['triste', 'surpreso', 'assustado', 'feliz', 'bravo', 'chorando']);
  const vira = (id, d) => { G[id].vira = d < 0; }, olha = o => { for (const id in o) vira(id, o[id]); }; const frente = v => { G.frankie.oculto = G.lm.oculto = !v; };   // com a camera no meio dos bancos, quem vai na frente fica atras dela
  const poeNo = (id, w, y, l) => { const p = pt(w, y, l); G[id].x = p[0]; G[id].y = p[1]; G[id].z = p[2]; };
  const cadeira = () => { const q = pt(CD.cad[0] + (M.cad || 0), CD.cad[1], CD.cad[2]); if (P.A.garCadeirinha && !M.semCad) P.poe('garCadeirinha', 0, q[0], q[1] - 0.05, q[2], 40 * P.PXU * 0.78, { sombra: 0, luz: 1.15, frente: 0.34 }); };
  const largo = (l = 0, y = 0) => { M.banco = 0.98; poeNo('frankie', -0.98, 0.2 + y * 0.6, 0.28 - l); poeNo('lm', 0.92, 0.2 + y, 0.28 - l); poeNo('chaz', -0.44, 0.41 + y * 1.3, -1.06 - l); poeNo('rilley', 0.56, 0.38 + y * 0.8, -1.06 - l); }, volta = () => { for (const id in CD.gente) poeNo(id, ...CD.gente[id]); M.banco = 0; };
  return { a, pt, ve, cam, G, olha, frente, poeNo, cadeira, largo, volta };
}
async function roteiroDentro3d(P, de) {
  await P.traz(DADOS.cena9, ['lmCostas']); await P.traz(DADOS.cut8b, ['lmPata']); P.doJogo('lmParado', 'chazParado', 'rilleyParado', 'frankieParado'); const { cl, sm, mix } = P, PI = Math.PI, S = P.garagem3d, som = (s, volume = 1, taxa = 1) => tocarSom(s, { volume, taxa }); montarDentro3d(P, S); S.zera(); S.porta = 1; S.lanterna = 0; P.atores = {}; P.sobre = P.vigia = P.aoPisar = P.dor = null; P.nevoa[3] = 0; P.info = { parte: 'dentro' };
  const c = Object.assign({}, de.carro, { arte: 'urso', urso: true, some: true }); S.carros = PARADOS_G.map(([v, f, tipo, cor]) => ({ x: KG.vagaX(v), z: KG.fila[f], r: f ? -1 : 1, arte: tipo + cor })).concat([c]);
  // Se o urso ficou vivo ninguem chora: eles so estao levando o carro dele
  const vivo = historia.urso === 'vivo', M = { radio: 1, luz: 0, ti: 0 }, { a, pt, cam, G, olha, frente, poeNo, cadeira, largo, volta } = interior3d(P, S, c, M, vivo ? { frankie: '', lm: '', chaz: '', rilley: '' } : { frankie: 'chorando', lm: 'assustado', chaz: 'triste', rilley: '' });
  // de fora: so quem a buzina chamou. Um no vidro da Frankie, outro no do banco de tras; e sempre alguem de longe no farol
  const V = [], batem = de.buzina ? 2 : 0; for (const [w, l, n] of [[-1.74, 0.42, 0], [1.76, -0.75, 1]].slice(0, batem)) V.push({ w, l, n, t: 1.3 + n * 0.8, some: true, bate: 0 });
  const longe = [[1.9, 5.0, 0], [-2.8, 6.2, 1], [0.5, 6.7, 0]].slice(0, de.buzina ? 3 : 2).map(([w, l, cab], n) => { const p = pt(w, 0, l); return { n, cab, x: cl(p[0], 1, KG.lx - 1), z: cl(p[2], 1.2, KG.lz - 1.2), rumo: de.buzina ? a + PI : a + (n ? 1 : -1) * PI / 2, estado: 'vai', t: n, ciclo: n * 2.1, vira: false, tVira: -9, anda: true, morto: false, tMorto: 0 }; });
  { const p = pt(0, 0, 6.5); S.clarao = 0.4; S.claraoX = p[0]; S.claraoZ = p[2]; }   // o farol la na frente
  let tm = 0; S.gente = () => { if (!M.perto) genteG({ P, S, inf: longe }); cadeira();
    for (const v of V) if (!v.some) { const p = pt(v.w + (v.w < 0 ? 0.12 : -0.12) * v.bate, 0.02, v.l); P.poe('p3Zumbi' + v.n, v.bate > 0.3 ? 18 : 19, p[0], p[1], p[2], 74 * P.PXU, { sombra: 0, flip: Math.cos(P.C.a - a) < 0 ? v.w > 0 : v.w < 0, luz: 1.15, corta: 0.47 }); }
    if (M.pata !== undefined) { const p = pt(0.13 + 0.05 * (1 - M.pata), 0.59 - 0.32 * (1 - M.pata), 0.87); P.poe('lmPata', 0, p[0], p[1], p[2], 9 * P.PXU * 1.1, { sombra: 0, luz: 0.85, frente: 0.05 }); } };
  S.passo = dt => { try { adiantarEstrada3d(performance.now() + 1.6); } catch (e) { console.error(e); } M.ti += dt; for (const z of longe) { z.t += dt; z.ciclo += dt * 2.4; z.x += Math.sin(z.rumo) * 0.1 * dt; z.z += Math.cos(z.rumo) * 0.1 * dt; }
    if (M.radio > 0) { tm -= dt; if (tm <= 0) { tm = 1.42; som('pagode'); } M.luz = 0.72 + 0.28 * Math.max(0, Math.cos((1.42 - tm) / 0.355 * PI * 2)); } else M.luz = Math.max(0, M.luz - dt * 9);
    for (const v of V) { v.bate = Math.max(0, v.bate - dt * 3.4); if (M.ti > v.t) { v.some = false; v.t = M.ti + 1.05 + Math.random() * 0.7; v.bate = 1; som('golpe_pesado', 0.9, 1.1); som('metal', 0.8, 0.85); P.trem = Math.max(P.trem, 2.2); } } };
  const FALA = quem => CENAS.garagem6.passos.find(p => p.fala === quem).texto;

  // 1. de frente, os quatro e a cadeirinha no meio (os da frente mais pra porta e os de tras mais pro meio, senao so aparece a orelha deles). O pagode no talo. Ninguem mexe
  largo();
  S.farol = 0.3; olha({ frankie: 1, lm: -1, chaz: 1, rilley: -1 }); P.corta(cam(0.14, 1.8, 2.3, 0.02, 1.2, -0.3)); P.camera(cam(0.1, 1.72, 1.86, 0.02, 1.22, -0.3), 3.6); P.escuro = P.escuroAlvo = 0; await P.plano(2.8); volta();
  // 2. a cara da Frankie no verde do radio. 3. a do Rilley. Nada
  G.chaz.oculto = true; olha({ frankie: 1 }); P.corta(cam(-0.08, 1.5, 1.6, -0.7, 1.24, 0.28)); P.camera(cam(-0.16, 1.48, 1.5, -0.7, 1.24, 0.28), 2.5); await P.plano(1.6); G.chaz.oculto = false;
  frente(false); olha({ rilley: -1 }); P.corta(cam(-0.1, 1.5, 0.15, 0.74, 1.24, -1.06)); P.camera(cam(-0.04, 1.49, 0.06, 0.74, 1.24, -1.06), 2.2); await P.plano(1.4);
  // 4. de tras: os dois da frente, o radio aceso, o vidro, a garagem la fora
  frente(true); G.chaz.oculto = G.rilley.oculto = M.semCad = true; poeNo('frankie', -0.8, 0.2, 0.28); poeNo('lm', 0.8, 0.2, 0.28); G.frankie.frente = G.lm.frente = 0; G.frankie.gesto = () => ['frankieCostas', 0, false]; G.lm.gesto = () => ['lmCostas', 0, false]; P.corta(cam(0.02, 1.74, -1.2, 0, 1.28, 1.4)); P.camera(cam(0.02, 1.7, -1.0, 0, 1.22, 1.4), 2.4); await P.plano(1.2);
  G.frankie.frente = G.lm.frente = 0.3; G.frankie.gesto = G.lm.gesto = null; M.semCad = false; poeNo('frankie', ...CD.gente.frankie); poeNo('lm', ...CD.gente.lm);
  // o LM olha pro radio, e o corte cai no olhar: a pata dele, o botao, a luz apaga
  const doLm = () => { G.rilley.oculto = G.chaz.oculto = true; P.corta(cam(0.12, 1.5, 1.5, 0.7, 1.22, 0.28)); P.camera(cam(0.16, 1.49, 1.42, 0.7, 1.22, 0.28), 1.6); }; doLm(); olha({ lm: -1 }); await P.plano(0.6); olha({ lm: 1 }); await P.plano(0.6);
  frente(false); M.perto = true; P.corta(cam(-0.06, 1.2, 0.2, 0.0, 0.93, 0.92)); P.camera(cam(-0.03, 1.19, 0.24, 0.02, 0.92, 0.92), 1.4); await P.plano(0.25); await P.plano(0.22, k => { M.pata = sm(k); }); som('chave'); M.radio = 0; if (V[0]) V[0].t = M.ti + 0.3;   // desligou, e no silencio o vidro apanha
  P.trem = Math.max(P.trem, 0.7); await P.plano(0.5); await P.plano(0.25, k => { M.pata = 1 - sm(k); }); M.pata = undefined; await P.plano(0.15); M.perto = false;
  // 5. o silencio: o Chaz do lado da cadeirinha
  G.chaz.oculto = G.rilley.oculto = false; frente(false); M.cad = 0.2; poeNo('chaz', -0.8, 0.3, -1.06); olha({ chaz: 1 }); P.corta(cam(-0.16, 1.5, 0.12, -0.36, 1.2, -1.08)); P.camera(cam(-0.2, 1.48, 0.0, -0.36, 1.2, -1.08), 2.6); await P.plano(0.8); if (vivo) olha({ chaz: -1 }); await P.plano(1.5); M.cad = 0; poeNo('chaz', ...CD.gente.chaz);
  // 6. o Rilley fala, com a Frankie e o para-brisa na cabeca dele
  olha({ rilley: -c.r }); P.corta(cam(-0.1, 1.5, 0.15, 0.7, 1.16, -1.06)); P.camera(cam(-0.06, 1.5, 0.1, 0.7, 1.16, -1.06), 2); await P.fala('rilley', FALA('rilley'), { seg: 2.1 });
  // o LM escuta e olha pra ela
  frente(true); olha({ lm: -1 }); doLm(); await P.plano(0.3); olha({ lm: 1 }); await P.plano(0.6); G.chaz.oculto = true;
  // 7. ela decide. O corte pra fora cai no fim da fala
  frente(true); G.lm.oculto = true; G.frankie.cara = 'bravo'; olha({ frankie: 1 }); P.corta(cam(-0.3, 1.46, 1.42, -0.68, 1.2, 0.28)); P.camera(cam(-0.4, 1.43, 1.16, -0.68, 1.24, 0.28), 1.7); await P.fala('frankie', FALA('frankie'), { seg: 1.75 });
  // ela nao espera ninguem segurar: os quatro vao pra tras no tranco
  G.lm.oculto = G.chaz.oculto = G.rilley.oculto = false; olha({ lm: 1, chaz: 1, rilley: -1 }); if (!vivo) G.chaz.cara = 'assustado'; const tranco = (l, y) => { largo(l, y); poeNo('lm', 1.06, 0.2 + y, 0.28 - l); poeNo('rilley', 0.48, 0.42 + y * 0.8, -1.06 - l); }; tranco(0, 0); P.corta(cam(0.04, 1.74, 2.05, 0.02, 1.22, -0.3)); som('motor_pega', 1.2, 1.25); som('pneu_cantando');
  await P.plano(0.14); P.trem = 3; await P.plano(0.5, k => { const q = Math.min(1, k * 2.6), v = sm(q) * (1 - 0.35 * sm(Math.max(0, k * 1.6 - 0.6))); tranco(0.2 * v, 0.07 * Math.sin(q * PI)); P.trem = Math.max(P.trem, 1.6); });
  P.cala(); P.atores = {}; S.extras = S.interna = null;
}
