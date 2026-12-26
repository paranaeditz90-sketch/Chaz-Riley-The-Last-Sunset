// A RUA (LM) EM 2D COM 3D: o que se joga no lugar da cena 'rua' (dados/cena2.json) quando ha placa de video. Os mesmos acontecimentos e as mesmas
// falas, lidas de la, palavra por palavra: ele desce do onibus as 18:00, confere o celular, anda um quarteirao com o jogador, a ambulancia passa.
// O lugar esta em rua3d_lugar.js, o andar em jogo3d.js. Os sinais do surto sao mudos e so os que cabem as 18:00 (planos/capitulos.md): a mesa do
// domino da abertura vazia, com uma cadeira no chao; o vizinho que recusou o pao parado do lado; alguem que nao esta bem no banco do ponto; a sirene.
const PASSOS_RUA = () => CENAS.rua.passos, FALAS_RUA = () => PASSOS_RUA().filter(p => p.fala), FIM_RUA = 52;   // z em que a sirene vem: quase na esquina
function acaoRua3d(p) {
  if (p.acao !== 'rua3d') return false; cena.esperando = { tipo: 'jogavel' }; const P = palcoDoJogo(), esta = cena; if (!P) { rua2d(); return true; }
  P.rodar(roteiroRua3d, () => { if (cena === esta) { cena.fade = 1; proximoPasso(); } }).catch(e => { console.error('rua 3D:', e); if (cena === esta) rua2d(); }); return true;
}
// a placa de video nao respondeu, ou caiu no meio: o mesmo trecho em 2D, do comeco. A historia nao para
function rua2d() { NOS.rua.sem3d = true; limparPalco(); if (cena.ativa) comecarCena('rua', true); }
// onde nao da pra passar: as paredes, os postes, o banco, a mesa, os carros parados e o onibus
const CAIXAS_RUA = [...PARADOS_R.map(([x, z]) => [x - 0.86, z - 2.05, x + 0.86, z + 2.05]), ...KR.postes.map(([x, z]) => [x - 0.1, z - 0.1, x + 0.1, z + 0.1]), [2.6, 8.1, 3.1, 10.3], [KR.mesa[0] - 0.5, KR.mesa[1] - 0.45, KR.mesa[0] + 0.5, KR.mesa[1] + 0.45], [0.4, 6.3, 0.6, 6.5]];
function bateRua(x, z, r) {
  const noCruz = z > KR.esq[0] + r && z < KR.esq[1] - r; if (z < -7 || z > 66 || x < -14 || x > 4.6 || (!noCruz && (x > KR.xd - r || x < KR.xe + r))) return true;
  for (const c of CAIXAS_RUA) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
  const S = palcoAtual.rua3d, B = S && S.onibus; return !!(B && !B.foi && x < -0.25 + r && x > -2.8 - r && z < B.z + r && z > B.z - 7.6 - r);
}
async function roteiroRua3d(P, liga) {
  const semPlaca = forca3d.sim, { cl, mix, sm } = P, PI = Math.PI, F = FALAS_RUA(), toca = (s, volume = 1, taxa = 1) => { tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); };
  let ligado = false, E = null; P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); document.body.classList.add('jogo3d'); el3('').hidden = false; el3('jogo').hidden = true; el3('obj').hidden = true; el3('carrega').hidden = true;
  P.aoParar = () => { P.vigia = null; P.aoPisar = null; sirenePara(); limpaJogo3d(); document.body.classList.remove('jogo3d'); el3('').hidden = true; if (P.rua3d) P.rua3d.zera(); };
  const t0 = performance.now(), espera = setTimeout(() => { if (!ligado && palcoAtual === P && P.ativo) el3('carrega').hidden = false; }, 700);   // so aparece se demorar
  await folhasSoltas3d(P); await folhasDaGente3d(P, [{ id: 'operario', quadros: [[14, 'triste'], [15, 'triste'], [14, 'pisca']] }, { id: 'domino1', quadros: [[8, 'triste'], [9, 'triste'], [8, 'pisca'], [18, 'susto']] }, { id: 'padeiro', quadros: [[19, 'neutra'], [20, 'neutra'], [8, 'neutra'], [18, 'susto']] }, { id: 'corredora', quadros: [0, 1, 2, 3, 4, 5, 6, 7].map(q => [q, 'neutra']).concat([[8, 'neutra'], [18, 'susto']]) }]);
  await P.fatias(() => adiantarRua3d(performance.now() + 24)); const S = P.rua3d; if (!S) throw new Error('a rua nao montou'); S.zera();
  if (!semPlaca) await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  P.lugar = S; clearTimeout(espera); el3('carrega').hidden = true; E = novoJogo3d(P, { x: -0.9, z: 0.35, olha: PI / 2, bate: bateRua }); const lm = E.lm; lm.oculto = true; P.info = { parte: 'onibus', passou: false };
  P.aoPisar = a => { if (a.id === 'lm') toca('passo_terra', 0.85 + (a.corre ? 0.35 : 0), 1.25); };
  // quem esta na rua. Todos ja existem no modo Mundo e na abertura; ninguem fala
  const G = S.gente = [{ id: 'operario', x: 2.82, z: 9.55, y: 0.02, vira: true, q: t => (t % 3.4 < 0.16 ? 2 : (t * 0.7 | 0) % 2) }, { id: 'domino1', x: 3.05, z: 28.6, vira: true, q: t => (S.amb ? 3 : t % 4.1 < 0.14 ? 2 : (t * 0.6 | 0) % 2) }, { id: 'padeiro', x: 3.05, z: 24.6, vira: true, q: t => (S.amb ? 3 : lm.z > 16 && lm.z < 30 ? 2 : (t * 1.6 | 0) % 2) }, { id: 'corredora', x: -10.6, z: 59, vira: false, q: (t, p) => (S.amb ? (Math.abs(S.amb.z - p.z) < 26 ? 9 : 8) : (p.x + 20) * 3.4 & 7) }];
  let respiro = 1, longe = 6, carroT = 4, semT = 0; const bafos = [], B = S.onibus;
  S.passo = dt => {   // o que se mexe sozinho
    respiro -= dt; if (respiro <= 0 && !lm.oculto && !(lm.tras && E.k > 0.5)) { respiro = 2.6; const s = E.k < 0.5 ? [lm.x + Math.sin(E.yaw) * 0.9, 0.86, lm.z + Math.cos(E.yaw) * 0.9] : [lm.x + Math.sin(lm.rumo) * 0.36, 0.98, lm.z + Math.cos(lm.rumo) * 0.36]; for (let i = 0; i < 3; i++) bafos.push({ x: s[0], y: s[1], z: s[2], t: -i * 0.09, r: E.k < 0.5 ? E.yaw : lm.rumo, f: E.k < 0.5 ? 0.22 : 0.6 }); } for (let i = bafos.length - 1; i >= 0; i--) if ((bafos[i].t += dt) > 1.1) bafos.splice(i, 1);   // o folego de frio
    const p = G[3]; if (!S.amb && P.info.parte !== 'ambulancia') { p.x += dt * 2.2; if (p.x > 5.4) p.x = -15; } else if (p.x > KR.guiaE - 0.4 && p.x < 0.4) { p.x += dt * 4.4 * (p.x > -5 ? 1 : -1); } const M = S.carro; if (!S.amb && !M && P.info.parte === 'andar' && (carroT -= dt) <= 0) { S.carro = { x: KR.faixa.desce, z: Math.min(112, lm.z + 58), r: -1, v: 9 }; toca('vida_carro', 0.7); carroT = 9 + Math.random() * 7; }
    if (M) { const f = M.z - lm.z, para = Math.abs(lm.x - M.x) < 1.5 && f > 0 && f < 7.5; if (para && !M.buzinou) { M.buzinou = true; toca('buzina_distante', 0.9); } M.v += ((para ? 0 : P.info.parte === 'andar' ? 9 : 12) - M.v) * Math.min(1, dt * (para ? 7 : 1.5)); M.z += M.r * M.v * dt; if (M.z < lm.z - 40) S.carro = null; }   // um carro de vez em quando; ele para se tiver alguem na frente
    if (P.info.parte === 'andar' && longe > 0 && lm.z > 14 && (longe -= dt) < 5.9 && !P.info.sirene) { P.info.sirene = true; toca('vida_sirene_longe', 2.4); }   // ao longe, antes de ela chegar
    if (B.vel > 0) { B.vel = Math.min(9, B.vel + dt * 3.1); B.z += B.vel * dt; if (B.z > 104) B.foi = true; }
    if (S.luzAmb) S.luzAmb.cor = Math.floor(P.T * 9) % 2 ? [1, 0.22, 0.16] : [0.2, 0.4, 1.15]; if (!semPlaca) { semT = P.semPlaca ? semT + dt : 0; if (semT > 2.5) rua2d(); }
  };
  S.bafos = bafos; P.vigia = () => { S.tapa = P.info.parte === 'andar' && E.k > 0.5 ? 6.6 : 0; if (E.k < 0.98 && lm.alfa < 0.04) lm.sombra = 0; else lm.sombra = undefined; };
  const cel = { k: 0, quer: 0 }, arteCel = celularArte('lm', CENAS.rua.rua.hora); P.sobre = null; const celular = dt => { cel.k = cl(cel.k + Math.sign(cel.quer - cel.k) * dt / (cel.quer ? 0.42 : 0.26)); P.sobre = cel.k > 0 ? g => { const s = cel.quer ? 1 - Math.pow(1 - cel.k, 3) + Math.sin(cel.k * PI) * 0.05 : cel.k * cel.k, y = Math.round(58 + (1 - s) * 205 + Math.sin(P.T * 1.7) * 0.8), x = 300; g.drawImage(arteCel.off, x, y); if (cel.t > 0.5 && cel.quer) { g.globalAlpha = Math.round(cl((cel.t - 0.5) / 0.22) * 4) / 4; g.drawImage(arteCel.on, x, y); g.globalAlpha = 1; } } : null; };

  // ---------- 1. o onibus parado no ponto. Ele desce, a porta fecha, o 17 vai embora ----------
  const deFrente = t => P.olhaPara(mix(3.15, 3.0, t), mix(1.5, 1.42, t), mix(6.9, 6.3, t), mix(-0.7, 0.2, t), 1.12, mix(-0.6, 0.6, t)); let tc = 0; P.corta(() => deFrente(sm(tc)));
  P.camera(dt => { tc = Math.min(1, tc + (dt || 0) / 6); return deFrente(sm(tc)); }, 0.4); P.escuro = 1; ligado = true; liga(); await P.plano(0.9);
  lm.oculto = false; lm.sombra = 0; toca('passo_madeira', 1); await P.ate(dt => P.vai(lm, 1.15, 0.5, 1.7, dt)); lm.sombra = undefined; await P.plano(0.25, () => { lm.rumo = vira3d(lm.rumo, 0.5, 0.12); });
  som('porta_fecha', { cenario: 'rua', porta: 'principal' }); await P.plano(0.5, k => { B.porta = k; }); B.porta = 1; toca('onibus_parte'); B.vel = 0.12;
  await P.plano(2.3, (k, t) => { lm.rumo = vira3d(lm.rumo, t < 1.4 ? 0.2 : 0.9, 0.06); });
  // ---------- 2. o celular: 18:00 ----------
  P.info.parte = 'celular'; P.camera(P.olhaPara(2.55, 1.25, 3.0, 1.0, 1.02, 0.4), 1.1); toca('mochila', 0.8); cel.quer = 1; cel.t = 0; await P.plano(2.4, (k, t, dt) => { cel.t += dt; celular(dt); lm.rumo = vira3d(lm.rumo, 0.9, 0.08); });
  const doRoteiro = (f, o) => P.fala('lm', f.texto, Object.assign({ efeito: f.efeito }, o)); await doRoteiro(F[0], { fn: (k, t, dt) => { cel.t += dt; celular(dt); } }); cel.quer = 0; await doRoteiro(F[1], { fn: (k, t, dt) => celular(dt) }); P.sobre = null;
  // ---------- 3. um quarteirao, com o jogador. A camera vai pra tras dele sem corte ----------
  E.yaw = E.yawA = 0; E.k = E.vista = 1; P.camera(() => lugarDaCamera3d(E), 0.85); await P.plano(1.5, (k, t) => { if (t > 0.35) lm.rumo = vira3d(lm.rumo, 0, 0.09); }); P.info.parte = 'andar'; lm.rumo = 0; ligaControle(E, true, nomes('Ir pro AP do Chaz'), [1.8, FIM_RUA + 6]); evento('cena_jogavel', { quem: 'lm', em: 'rua3d' });
  await P.ate(dt => { passoJogo3d(E, dt); return lm.z >= FIM_RUA; }); evento('cena_jogavel_fim', { quem: 'lm', em: 'rua3d' });
  // ---------- 4. a ambulancia. Quem estiver na pista sobe na calcada; ela passa, ele vira e acompanha ----------
  P.info.parte = 'ambulancia'; ligaControle(E, false); const A = { x: KR.faixa.desce, z: lm.z + 74, r: -1, f: 0 }; const lado = lm.x < -5 ? [-11.6, 1] : [1.7, -1]; let foi = 0, olhou = false; S.luzAmb = { x: A.x, z: A.z, f: 0, cor: [1, 0.2, 0.2] };
  if (!E.vista || E.k < 1) { E.vista = 1; } const de = Object.assign({}, P.cam); let t4 = 0; P.camera(() => { const zc = lm.z - 3.1, xc = lado[0] + lado[1] * -1.25, k = sm(t4 / 1.3), mira = Math.max(lm.z - 26, Math.min(lm.z + 30, A.z)), a = P.olhaPara(xc, 1.5, zc, mix(lm.x, A.x, 0.62), 1.1, mix(lm.z + 5, mira, cl((t4 - 0.9) / 0.6))); return k < 1 ? { x: mix(de.x, a.x, k), y: mix(de.y, a.y, k), z: mix(de.z, a.z, k), yaw: de.yaw + angulo3d(a.yaw - de.yaw) * k, pit: mix(de.pit, a.pit, k), rol: 0 } : a; }, 0.28);
  sireneDaRua(true); S.amb = A; await P.ate(dt => {
    t4 += dt; if (E.k < 1) E.k = Math.min(1, E.k + dt / 0.5); lm.alfa = 1; if (Math.abs(lm.x - lado[0]) > 0.12 && !olhou) P.vai(lm, lado[0], lm.z, P3.correr, dt); else { lm.vel = 0; lm.rumo = vira3d(lm.rumo, olhou ? Math.atan2(A.x - lm.x, A.z - lm.z) : 0, Math.min(1, dt * (olhou ? 7 : 5))); }
    A.z -= 25 * dt; const d = A.z - lm.z; A.f = 1; S.luzAmb.x = A.x; S.luzAmb.z = A.z; S.luzAmb.f = cl((74 - Math.abs(d)) / 40); sireneDaRua(false, d); if (Math.abs(d) < 5 && !P.info.passou) { P.info.passou = true; P.trem = 7; toca('pneu_cantando', 0.35, 1.1); E.cara = 'assustado'; } if (d < -1.5) olhou = true;
    if (d < -62) foi += dt; return foi > 0.35; });
  S.amb = S.luzAmb = null; sirenePara(); evento('ambulancia', { estado: 'foi' });
  // ---------- 5. as duas falas, com a cara dele na luz do poste ----------
  P.info.parte = 'fim'; const r = lm.rumo; P.camera(P.olhaPara(lm.x - lado[1] * -0.9, 1.18, lm.z - 2.7, lm.x + lado[1] * 0.15, 1.02, lm.z), 0.9); await P.plano(0.5, () => { lm.rumo = vira3d(lm.rumo, PI + lado[1] * 0.75, 0.1); }); E.cara = F[2].emocao || 'surpreso'; await doRoteiro(F[2]); E.cara = F[3].emocao || 'feliz'; await doRoteiro(F[3]); await P.plano(0.4); P.escuroAlvo = 1; await P.plano(0.5, k => { P.escuro = Math.max(P.escuro, k); });
}
// a sirene de sempre (sistemas/cena2.js): mais aguda vindo, mais grave indo. d: quanto falta pra ela chegar nele
function sireneDaRua(comeca, d = 90) {
  if (comeca) { som('sirene'); evento('ambulancia', { estado: 'vindo' }); } if (!audioPronto()) return; if (!sirene) sireneLigar(); if (!sirene) return; const perto = 1 / (1 + (d / 15) * (d / 15)), cents = 190 * Math.tanh(d / 6), t = audioCtx.currentTime;
  try { if (sirene.loop) { const l = sirene.loop; l.ganho.gain.setTargetAtTime((SONS.sirene_loop.volume == null ? 1 : SONS.sirene_loop.volume) * Math.max(0.05, perto), t, 0.05); l.fonte.playbackRate.setTargetAtTime(Math.pow(2, cents / 1200), t, 0.04); if (l.filtro) l.filtro.frequency.setTargetAtTime(1400 + 5000 * perto, t, 0.05); } else { sirene.g.gain.setTargetAtTime(0.17 * Math.max(0.05, perto), t, 0.05); sirene.o.detune.setTargetAtTime(cents, t, 0.04); } } catch (e) {}
}
