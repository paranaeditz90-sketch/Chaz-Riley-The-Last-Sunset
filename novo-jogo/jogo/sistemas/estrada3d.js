// "PRA ONDE?" (Cena 7, carro7) FILMADO DENTRO DO CARRO, pelo palco: as mesmas falas, na mesma ordem, lidas de dados/cena7.json. A rua corre nos vidros
// (estrada3d_lugar.js) e os postes varrem a cara de quem fala. No fim ela freia, porque a avenida esta travada, e a cena seguinte (avenida7) abre em cima disso.
// Sem placa de video, o passo 'estrada3d' passa direto e a cena segue em 2D, como era.
let semEstrada3d = false;
function acaoEstrada3d(p) {
  if (p.acao !== 'estrada3d') return false; const P = !semEstrada3d && pode3d() && !forca3d.sim ? palcoDoJogo() : null, esta = cena; if (!P) { semEstrada3d = false; proximoPasso(); return true; }
  cena.esperando = { tipo: 'jogavel' }; cena.fade = cena.fadeAlvo = 1;
  const pula = () => { if (cena !== esta) return; cena.i = esta.def.passos.map(q => q.acao).lastIndexOf('corte') - 1; cena.fade = cena.fadeAlvo = 0; cena.esperando = null; proximoPasso(); desenhar(); };
  P.rodar(roteiroEstrada3d, pula).catch(e => { console.error('estrada 3D:', e); limparPalco(); if (cena === esta && cena.ativa) { cena.fade = cena.fadeAlvo = 0; cena.esperando = null; proximoPasso(); } }); return true;
}
async function roteiroEstrada3d(P, liga) {
  const { cl, sm, mix } = P, t0 = performance.now(), som = (s, volume = 1, taxa = 1) => tocarSom(s, { volume, taxa }); P.soPlaca = P.emPe = P.cheio = true; P.cabe(); P.aoParar = () => { P.vigia = P.aoPisar = P.sobre = null; if (P.estrada3d) P.estrada3d.zera(); };
  await P.traz(DADOS.costas); await P.traz(DADOS.cena9, ['lmCostas']); P.doJogo('lmParado', 'chazParado', 'rilleyParado', 'frankieParado');
  await P.fatias(() => adiantarEstrada3d(performance.now() + 24)); const S = P.estrada3d; if (!S) throw new Error('a estrada nao montou'); S.zera();
  await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  montarDentro3d(P, S); P.info = { parte: 'estrada' }; P.lugar = S;
  const vivo = historia.urso === 'vivo', M = { radio: 0, luz: 0, ti: 0, vel: 11, vidro: [0.3, 0.31, 0.36], braco: true }, c = { x: 0, z: 0, r: 1 }, { cam, pt, G, olha, frente, poeNo, cadeira, largo, volta } = interior3d(P, S, c, M, vivo ? { frankie: '', lm: '', chaz: '', rilley: '' } : { frankie: 'chorando', lm: 'triste', chaz: 'triste', rilley: '' }, 0.4); G.lm.luz = 1.25;
  if (!P.A.chazBraco) { const b = imagemBraco('chaz', coresPata('chaz'), false, 19, -8, 1); P.folha('chazBraco', b.cv); }   // o braco dele por cima da cadeirinha, sem perceber (o mesmo braco da cena de lado)
  S.gente = () => { cadeira(); if (M.braco && !M.semCad) { const p = pt(G.chaz.x + (M.banco ? 0.3 : 0.47), G.chaz.y + (M.banco ? 0.5 : 0.67), -0.9), A = P.A.chazBraco; P.poe('chazBraco', 0, p[0], p[1], p[2], A.h * P.PXU, { sombra: 0, frente: 0.75, flip: true, luz: G.chaz.luz }); } };
  S.passo = dt => { M.ti += dt; S.corre += M.vel * dt; if (S.trava !== null) { S.trava -= M.vel * dt; S.tS += dt; } P.trem = Math.max(P.trem, M.vel > 1 ? 0.35 : 0); };
  const F = CENAS.carro7.passos.filter(p => p.fala).map(p => p.texto), cara = (id, e) => { G[id].cara = vivo ? '' : e; };
  // ---------- 1. de tras: os dois da frente, a rua vindo. So o barulho do pneu ----------
  const costas = v => { G.chaz.oculto = G.rilley.oculto = M.semCad = v; if (v) { poeNo('frankie', -0.8, 0.2, 0.28); poeNo('lm', 0.8, 0.2, 0.28); } else volta(); G.frankie.frente = G.lm.frente = v ? 0 : 0.3; G.frankie.gesto = v ? () => ['frankieCostas', 0, false] : null; G.lm.gesto = v ? () => ['lmCostas', 0, false] : null; };
  frente(true); costas(true); P.corta(cam(0.02, 1.74, -1.25, 0, 1.3, 1.4)); P.camera(cam(0.02, 1.7, -1.02, 0, 1.28, 1.4), 3); P.escuro = P.escuroAlvo = 0; liga(); await P.plano(1.7);
  // 2. o Chaz com o braco por cima da cadeirinha
  costas(false); frente(false); M.cad = 0.2; poeNo('chaz', -0.72, 0.3, -1.06); olha({ chaz: 1, rilley: -1 }); P.corta(cam(-0.16, 1.5, 0.12, -0.36, 1.2, -1.08)); P.camera(cam(-0.2, 1.48, 0.02, -0.36, 1.2, -1.08), 3); await P.plano(2.1); M.cad = 0; volta();
  // 3. ela pergunta sem tirar o olho da rua
  frente(true); G.chaz.oculto = G.lm.oculto = true; olha({ frankie: 1 }); P.corta(cam(-0.1, 1.5, 1.56, -0.7, 1.22, 0.28)); P.camera(cam(-0.18, 1.48, 1.44, -0.7, 1.22, 0.28), 3); await P.plano(0.5); cara('frankie', 'triste'); await P.fala('frankie', F[0], { seg: 1.5 });
  // 4. ele responde pro vidro
  const doLm = (t = 2) => { G.lm.oculto = false; G.rilley.oculto = G.chaz.oculto = true; P.corta(cam(0.12, 1.5, 1.5, 0.7, 1.22, 0.28)); P.camera(cam(0.17, 1.49, 1.38, 0.7, 1.22, 0.28), t); };
  doLm(); olha({ lm: -1 }); G.lm.cara = ''; await P.plano(0.55); await P.fala('lm', F[1], { seg: 1.5 });
  // 5. os quatro: ela vira pra ele. Os de tras escutam
  G.chaz.oculto = G.rilley.oculto = false; largo(); olha({ frankie: -1, lm: -1, chaz: 1, rilley: 1 }); P.corta(cam(0.12, 1.78, 2.2, 0.02, 1.2, -0.3)); P.camera(cam(0.08, 1.72, 1.9, 0.02, 1.22, -0.3), 3.4); await P.plano(0.35); await P.fala('frankie', F[2], { seg: 2.3 }); await P.plano(0.45); volta();
  // 6. o silencio dele, e a resposta. A camera chega devagar
  doLm(5); S.corre = KE.poste * 6 + KE.poste * 2 - M.vel * 4.1; G.lm.cara = vivo ? '' : 'triste'; await P.plano(1.2); olha({ lm: 1 }); P.camera(cam(0.3, 1.46, 1.16, 0.7, 1.26, 0.28), 4.4); await P.fala('lm', F[3], { seg: 3.6 });
  if (historia.ligacao === 'deixou' || historia.ligacao === 'tempo') { G.lm.oculto = true; await chamadaPerdida(P, som); doLm(3); olha({ lm: 1 }); await P.plano(0.6); olha({ lm: -1 }); G.lm.cara = 'triste'; await P.plano(1.0); }   // 6b. o celular no colo dele (sistemas/ligacao3d.js)
  // 7. ela escuta, e olha de novo pra frente: a avenida travada. O vermelho da sirene chega antes na cara dela
  G.rilley.oculto = false; frente(true); G.lm.oculto = G.chaz.oculto = true; olha({ frankie: -1 }); P.corta(cam(-0.1, 1.5, 1.56, -0.7, 1.22, 0.28)); P.camera(cam(-0.16, 1.48, 1.46, -0.7, 1.22, 0.28), 2); await P.plano(0.7); S.trava = 26; olha({ frankie: 1 }); await P.plano(0.45); G.frankie.cara = 'surpreso'; await P.plano(0.35);
  // 8. de tras: a luz do farol acha os carros largados, e ela pisa no freio
  costas(true); frente(true); S.trava = Math.min(S.trava, 17); P.corta(cam(0.02, 1.76, -1.1, 0, 1.3, 1.4)); P.camera(cam(0.02, 1.76, -0.96, 0, 1.3, 1.4), 1); som('onibus_freio', 0.8, 1.15); som('pneu_cantando', 0.7); const v0 = M.vel, d0 = S.trava - 5, dur = 2 * d0 / v0;
  await P.plano(dur * 0.55, k => { M.vel = v0 * (1 - k * 0.55); const q = sm(Math.min(1, k * 2)); for (const [id, w] of [['frankie', -0.8], ['lm', 0.8]]) poeNo(id, w, 0.2 - 0.02 * q, 0.28 + 0.12 * q); P.trem = Math.max(P.trem, 1.6 * (1 - k * 0.5)); });
  // 9. pelo para-brisa, sem ninguem na frente: portas abertas, a ambulancia atravessada. O carro para
  G.frankie.oculto = G.lm.oculto = true; P.corta(cam(0.04, 1.5, 0.3, 0.02, 1.36, 3)); P.camera(cam(0.04, 1.46, 0.5, 0.02, 1.42, 3), 1.6); const v1 = M.vel, r1 = Math.max(0.2, S.trava - 5), d1 = 2 * r1 / v1; await P.plano(d1, k => { M.vel = v1 * (1 - k); P.trem = Math.max(P.trem, 1.1 * (1 - k)); }); M.vel = 0; P.trem = 2; await P.plano(1.2);
  // 10. e a cara dos quatro, no vermelho que pisca
  costas(false); frente(true); G.chaz.oculto = G.rilley.oculto = false; largo(); olha({ frankie: 1, lm: 1, chaz: 1, rilley: 1 }); G.frankie.cara = vivo ? '' : 'triste'; G.lm.cara = 'assustado'; P.corta(cam(0.12, 1.76, 2.05, 0.02, 1.22, -0.3)); P.camera(cam(0.1, 1.74, 1.92, 0.02, 1.22, -0.3), 2); await P.plano(1.3);
  P.cala(); P.atores = {}; S.extras = S.interna = null;
}
