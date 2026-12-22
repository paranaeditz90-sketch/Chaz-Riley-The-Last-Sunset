// CENA 8B (o frentista, falas em dados/cena8b.json): a chegada no posto, a perseguicao no telhado (anda, corre e pula) e a
// cutscene com a escolha, que e a versao que o LM aprovou (sistemas/cutscene8b.js). Aqui fica o que e do jogo: quem cai,
// o que muda na historia depois da escolha e quem morreu (historia.mortos; as cenas seguintes tiram: mortosSomem, se_vivo).

const PAR8B = { lm: 'chaz', chaz: 'lm', rilley: 'frankie', frankie: 'rilley' };
const TELHADO = {   // o telhado em coordenadas de mundo: alt = altura do piso (px pra cima); entre um trecho e outro, vao
  trechos: [{ de: -60, ate: 330, alt: 0 }, { de: 362, ate: 620, alt: 8 }, { de: 650, ate: 1002, alt: -4 }],
  canos: [480, 880], telhas: [200, 770], escada: 900, chega: 946
};
const c8b = () => cena.c8b || (cena.c8b = {});
let cut8b = null, somAntes8b = null;
{
  const b = document.getElementById('btCena8b');
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena('telhado8b'); });
}
const altura8b = x => { const t = TELHADO.trechos.find(q => x >= q.de && x <= q.ate); return t ? t.alt : null; };
function cut8bAtivo() { return !!(cut8b && cut8b.ativo); }
function limparCena8b() { if (cut8bAtivo()) cut8b.parar(); }
// quem fica pendurado: o par do jogador; se o par ja morreu, quem sobrou com mais amizade
function quemCai8b(quem) {
  const vivo = id => id !== quem && historia.mortos.indexOf(id) < 0;
  if (vivo(PAR8B[quem])) return PAR8B[quem];
  return ['chaz', 'rilley', 'frankie', 'lm'].filter(vivo)[0];
}

// ---------- acoes do roteiro ----------
function acaoCena8b(p) {
  const a = p.acao, C = c8b();
  const segue = () => { proximoPasso(); return true; };
  const dura = seg => { cena.esperando = { tipo: 'tempo', seg }; return true; };
  if (a === 'montar8b') {
    historia.mortos.length = 0; historia.frentista = null;
    C.quem = historia.quem || 'lm'; C.cai = quemCai8b(C.quem); C.plano = null; C.t = 0;
    const cfg = cena.def.posto8, P = c7();
    P.posto = { pegos: { bomba: true, lixeira: true, borracharia: true }, pocas: [], entregues: Math.max(1, historia.galoes === null ? 2 : historia.galoes), mangueira: true };
    P.carro = { x: cfg.carro, giro: 0, vel: 0, luz: true }; P.t = 0;
    cena.luta = { ativa: false, quem: C.quem, total: 99, mortos: 0, nasceram: 0, t: 0, fimT: 0, prox: 9, z: [], corpos: [], gotas: [], manchas: [], pocas: [], cart: 0, clarao: 0, recuo: 0, preso: 0, tiros: 0 };
    return segue();
  }
  if (a === 'lata8b') { C.lata = { t: 0, seg: p.seg }; som('lata_telhado'); return dura(p.seg); }
  if (a === 'perseguir8b') {
    C.lata = null;
    C.jog = { p, x: 30, a: 0, vy: 0, vel: 0, olha: 1, quadro: 0, dist: 0, trope: 0, g: 170, gq: 0, hist: [], telhas: {}, t: 0, fora: 0 };
    C.plano = { nome: 'telhado' };
    c2().jog = { quem: C.quem, ate: 1e9, de: -1e9, dica: true, x0: cena.atores[C.quem].x, andou: false, t: 0, manual: true };
    ent.pedido = false; cena.esperando = { tipo: 'jogavel' };
    return true;
  }
  if (a === 'cutscene8b') {   // a cutscene toma a tela; o fim dela chama terminarCutscene8b
    C.plano = { nome: 'fim' }; C.naCutscene = true; porAcao7(null); dica7('');
    somAmbiente([]);   // a chuva e os sons sao dela
    cena.esperando = { tipo: 'jogavel' };
    const tela = document.getElementById('c8c'), g = tela && tela.getContext && tela.getContext('2d');
    if (g && typeof g.createImageData === 'function' && g.createImageData(1, 1)) { cut8b = cut8b || criarCutscene8b(terminarCutscene8b); cut8b.iniciar(); }
    evento('cena_cutscene', { cena: cena.id });
    return true;
  }
  if (a === 'seguir8b') {
    const para = historia.foto === 'jogar' ? 'fotoChao8' : 'sitio6';
    cena.cortePara = para; cena.fadeAlvo = 1;
    const reg = cenasVistas[cena.id]; if (reg) reg.terminou = true;
    evento('cena_corte', { de: cena.id, para }); cena.esperando = { tipo: 'corte' }; return true;
  }
  return false;
}
// r: {escolha: 'atras' | 'puxar' | 'tempo', chance, aguentou (se foi atras), toma (ficou com o galao)}
function terminarCutscene8b(r) {
  const C = cena.c8b; if (!C || !C.naCutscene || !r) return;
  C.naCutscene = false;
  const perde = () => { if (historia.galoes !== null) historia.galoes = Math.max(0, historia.galoes - 1); };
  const amizade = delta => { if (C.quem !== C.cai) mostrarRelacao({ entre: [C.quem, C.cai], delta }); };
  let morreu = false;
  if (r.escolha === 'puxar') { historia.frentista = 'puxou'; perde(); amizade(1); }
  else if (r.escolha === 'atras') { historia.frentista = r.toma ? 'tomou' : 'deixou'; if (!r.toma) perde(); if (r.aguentou) amizade(-1); else morreu = true; }
  else { historia.frentista = 'travou'; perde(); morreu = true; }
  if (morreu) { historia.mortos.push(C.cai); evento('personagem_morreu', { quem: C.cai, onde: 'cena 8B', como: 'caiu do telhado' }); }
  evento('cena_escolheu', { cena: cena.id, id: 'telhado', escolha: r.escolha, chance: r.chance });
  somAmbiente(cena.def.somAmbiente || []);
  proximoPasso();
}

// ---------- passo ----------
function passoCena8b(dt) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b') return;
  C.t += dt; c7().t += dt;
  if (C.lata) C.lata.t += dt;
  if (C.jog) passoPerseguicao8b(dt, C);
  zumbisPatio8b(dt, C);
}
function passoPerseguicao8b(dt, C) {
  const J = C.jog, lm = cena.atores[C.quem], falando = dialogo.ativo;
  J.t += dt; J.trope = Math.max(0, J.trope - dt);
  const dir = falando ? 0 : ent.dir, corre = dir !== 0 && ent.correr;
  J.vel += (dir * (corre ? 136 : 96) * (J.trope > 0 ? 0.35 : 1) - J.vel) * Math.min(1, dt * 12);
  if (dir) J.olha = dir;
  let x = Math.max(-40, Math.min(990, J.x + J.vel * dt));
  const chao = altura8b(J.x), noChao = chao !== null && J.a <= chao + 0.01 && J.vy <= 0;
  const novoChao = altura8b(x);
  if (novoChao !== null && J.a < novoChao - 7) { x = J.x; J.vel = 0; }   // bateu na parede do trecho mais alto
  for (const k of TELHADO.canos) if (Math.abs(x - k) < 9 && J.a < (altura8b(k) || 0) + 11) { x = J.x < k ? k - 9 : k + 9; J.vel = 0; }
  if (Math.abs(x - J.x) > 0.01) J.andou = true;
  J.x = x;
  J.vy -= 520 * dt; J.a += J.vy * dt;
  const piso = altura8b(J.x);
  if (piso !== null && J.a <= piso && J.a > piso - 12 && J.vy <= 0) { if (J.vy < -90) som('passo', { personagem: C.quem }); J.a = piso; J.vy = 0; }
  J.chaoT = piso !== null && J.a <= piso + 0.5 && J.vy <= 0 ? 0.12 : Math.max(0, (J.chaoT || 0) - dt);   // um instante de folga pra quem aperta ja saindo da beirada
  if (J.a < -60) {   // caiu no vao: volta pra borda, o guaxinim ganha chao
    const antes = TELHADO.trechos.filter(t => t.ate < J.x + 4).pop() || TELHADO.trechos[0];
    J.x = antes.ate - 62; J.a = antes.alt; J.vy = 0; J.vel = 0; J.fora++; J.g = Math.min(985, J.g + 40); som('telha_solta'); tremer(2); evento('cena_escorregou', { x: Math.round(J.x) });
  }
  for (const k of TELHADO.telhas) if (!J.telhas[k] && noChao && Math.abs(J.x - k) < 8) { J.telhas[k] = J.t; J.trope = 0.7; som('telha_solta'); tremer(1); evento('cena_tropecou', { x: k }); }
  const andando = J.a <= (piso === null ? -999 : piso) + 0.5 && Math.abs(J.vel) > 8;
  if (andando) { J.dist += Math.abs(J.vel) * dt; const ppq = corre ? FIS.pxPorQuadroCorrer : FIS.pxPorQuadro; while (J.dist >= ppq) { J.dist -= ppq; J.quadro = (J.quadro + 1) % 8; if (J.quadro === 1 || J.quadro === 5) som('passo', { personagem: C.quem }); } }
  J.anim = piso === null || J.a > piso + 1 ? 'pulo' : andando ? (corre ? 'correr' : 'andar') : 'parado';
  J.hist.push({ t: J.t, x: J.x, a: J.a, olha: J.olha, anim: J.anim, quadro: J.quadro });
  while (J.hist.length > 2 && J.hist[1].t < J.t - 0.45) J.hist.shift();
  // o guaxinim: foge sempre um pouco na frente, nunca some da tela
  const quer = Math.max(J.g, Math.min(985, J.x + 128));
  const anda = Math.min(quer - J.g, 104 * dt); J.g += anda; J.gq += anda / 9;
  porAcao7({ texto: 'Pular', fazer: () => { if (J.chaoT > 0 && J.vy <= 0) { J.chaoT = 0; J.vy = 182; if (ent.dir) J.vel = ent.dir * Math.max(Math.abs(J.vel), 96); som('passo', { personagem: C.quem }); evento('cena_pulou', { x: Math.round(J.x) }); } } });
  dica7(J.t < 2.5 ? 'Corre atrás dele. Pular: botão (ou espaço)' : J.trope > 0 ? 'Telha solta!' : TELHADO.canos.some(k => k > J.x && k - J.x < 50) || TELHADO.trechos.some(t => t.ate > J.x && t.ate - J.x < 34 && t.ate < 1000) ? 'Pula!' : '');
  if (J.x >= TELHADO.chega && J.a <= (piso || 0) + 1) {
    const fim = J.p.pronto; C.jog = null; c2().jog = null; porAcao7(null); dica7(''); irPraRotulo(fim);
  }
}
// o barulho junta gente no patio: um a mais de tempos em tempos, andando pra baixo de quem esta em cima
function zumbisPatio8b(dt, C) {
  const L = cena.luta; if (!L || !C.plano) return;
  const alvo = C.jog ? C.jog.x : 960;
  if (C.jog && L.z.length < Math.min(9, 1 + Math.floor(C.jog.t * 0.8))) {
    const n = L.z.length, lado = n % 2 ? -1 : 1, x = alvo + lado * (230 + n * 14);
    L.z.push({ x, olha: -lado, cabeca: n % 2, bracos: { frente: 1, tras: n % 3 ? 1 : 0 }, vel: 20 + (n % 4) * 6, quadro: n % 8, dist: 0, tonto: 0, preparo: 0, boca: 0, agarrando: false, furos: [] });
    if (n % 3 === 0) som('zumbi_gemido', { zumbi: 'patio' + n });
  }
  L.z.forEach((z, i) => {
    const d = alvo + (i - 4) * 17 - z.x;
    if (Math.abs(d) > 4) { z.olha = Math.sign(d); z.x += z.olha * z.vel * dt; z.dist += z.vel * dt; while (z.dist >= 5) { z.dist -= 5; z.quadro = (z.quadro + 1) % 8; } }
    z.boca = Math.sin(C.t * 3 + i) > 0.7 ? 1 : 0;
  });
}

// ---------- desenho ----------
// o frentista (desenho do LM): quadros de 64x70, 0 a 7 correndo e 8 parado
function frentista8b(x, pe, q, olha, e) {
  const img = imgs.frentista8b; if (!img) return;
  const w = Math.round(64 * e), h = Math.round(70 * e), y = Math.round(pe - 68 * e);
  ctx.save(); ctx.translate(Math.round(x), 0); if (olha < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, q * 64, 0, 64, 70, -Math.round(w / 2), y, w, h); ctx.restore();
}
function desenharTelhado8b() {
  const C = c8b(), P = C.plano;
  if (!P) { desenharPosto8(); cena.luzDoLugar = 'posto de estrada, os galoes em fila do lado do carro'; return; }
  if (P.nome === 'fim') { px(ctx, 0, 0, vistaL, vistaA, '#000'); return; }
  planoTelhado8b(C);
  cena.luzDoLugar = 'no telhado do posto, atras do frentista';
}
// no chao, o frentista corre pelo telhado da loja: menor, porque esta longe (chamado por desenharPosto8 antes da luz)
function extraPosto8b(X, oy) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b' || !C.lata) return;
  const t = Math.min(1, C.lata.t / C.lata.seg), corre = t < 1;
  frentista8b(X(336 + t * 96), oy + 22, corre ? Math.floor(C.lata.t * 14) % 8 : 8, corre ? 1 : -1, 0.54);
}
function focoPosto8b() { return cena.c8b && cena.def.cenario === 'telhado8b' && cena.c8b.lata ? 290 : 0; }
function ator8b(id, x, a, pes, camX, extra) {   // desenha um ator na posicao de mundo do telhado, sem mexer no estado dele
  const q = cena.atores[id]; if (!q) return;
  const antes = { x: q.x, dy: q.dy, olha: q.olha, anim: q.anim, quadro: q.quadro, sentado: q.sentado, tParado: q.tParado, oculto: q.oculto };
  Object.assign(q, { x, dy: -a, oculto: false, tParado: cena.t }, extra || {});
  const d = DEF_ATOR[q.sprite || q.id];
  if (q.anim === 'correr' && !d.correr) q.anim = 'andar';
  desenharAtor(q, fino(x - camX), pes);
  Object.assign(q, antes);
}
function cenarioTelhado8b(camX, oy, roofY) {
  const X = w => fino(w - camX), patio = roofY + 60;
  luzComecar('#848cba'); LUZ.borda = { lado: 1, cor: '#8a98d0', forca: 0.45 };
  ceuNoite7(roofY - 16);
  discoPx(ctx, Math.round(vistaL * 0.78 - camX * 0.03), oy - 6, 9, 9, '#d8dcf0'); discoPx(ctx, Math.round(vistaL * 0.78 - camX * 0.03) - 3, oy - 8, 2, 2, '#b8bedc');
  for (let x = 0; x < vistaL; x++) { const w = x + camX * 0.25; px(ctx, x, roofY - 16 - Math.round(10 + Math.sin(w * 0.021) * 8 + Math.sin(w * 0.07) * 3), 1, 60, '#0c1120'); }
  px(ctx, 0, roofY + 14, vistaL, vistaA, '#1c1e2a'); px(ctx, 0, patio - 8, vistaL, vistaA, '#262834'); px(ctx, 0, patio - 8, vistaL, 1, '#3c4054');
  for (let i = 0; i < 90; i++) px(ctx, X(hash(i, 1, 93) * 1200 - 80), patio + Math.floor(hash(i, 2, 93) * 60) - 4, 2 + i % 3, 1, '#343748');
  for (const wx of [80, 430, 760]) { px(ctx, X(wx), patio - 28, 14, 28, '#3a4260'); px(ctx, X(wx), patio - 28, 14, 7, '#6a3032'); px(ctx, X(wx + 2), patio - 18, 10, 6, '#0e1018'); }
  // placa POSTO de pe, atras da corrida
  { const x = X(560); px(ctx, x + 8, roofY - 44, 3, 40, '#12131e'); px(ctx, x + 34, roofY - 44, 3, 40, '#12131e'); px(ctx, x - 2, roofY - 62, 50, 20, '#6a2c30'); px(ctx, x - 2, roofY - 62, 50, 2, '#8a4448'); escreverPx(ctx, 'POSTO', x + 12, roofY - 55, '#e8d8b8'); }
  for (const t of TELHADO.trechos) {
    const x = X(t.de), w = Math.round(t.ate - t.de), y = roofY - t.alt;
    if (x > vistaL || x + w < 0) continue;
    px(ctx, x + 4, y + 10, w - 8, patio - y - 16, '#20222f'); px(ctx, x + 4, y + 10, w - 8, 2, '#12131c');
    for (let wx = 20; wx < w - 30; wx += 46) { px(ctx, x + wx, y + 22, 18, 14, '#0e1018'); px(ctx, x + wx, y + 22, 18, 2, '#343a54'); }
    px(ctx, x, y, w, 10, '#3e4462'); px(ctx, x, y, w, 2, '#6a729a'); px(ctx, x, y + 8, w, 2, '#262a40');
    for (let wx = 6; wx < w; wx += 13) px(ctx, x + wx, y + 2, 1, 6, '#30344c');
  }
  { const x = X(TELHADO.escada), y = roofY + 4; if (x > -20 && x < vistaL + 20) { px(ctx, x - 7, y - 16, 2, patio - y + 16, '#5a5a68'); px(ctx, x + 6, y - 16, 2, patio - y + 16, '#5a5a68'); for (let k = -12; k < patio - y; k += 7) px(ctx, x - 6, y + k, 13, 1, '#7a7a8a'); } }
  for (const k of TELHADO.canos) { const x = X(k), y = roofY - (altura8b(k) || 0); px(ctx, x - 6, y - 12, 13, 12, '#12131c'); px(ctx, x - 5, y - 11, 11, 11, '#7a7e90'); px(ctx, x - 5, y - 11, 11, 2, '#aab0c4'); px(ctx, x - 7, y - 14, 15, 3, '#585c6e'); }
  for (const k of TELHADO.telhas) { const C = c8b(), caiu = C.jog ? C.jog.telhas[k] : 0, y = roofY - (altura8b(k) || 0); const s = caiu ? C.jog.t - caiu : 0; if (s < 1.2) { const dy = caiu ? Math.round(s * s * 90) : 0, dx = caiu ? Math.round(s * 30) : 0; px(ctx, X(k) - 7 + dx, y - 2 + dy, 14, 3, '#b0604a'); px(ctx, X(k) - 7 + dx, y - 2 + dy, 14, 1, '#d88a68'); } }
  lutaNaFrente(X(0), patio + 24);
  return X;
}
function planoTelhado8b(C) {
  const oy = topoDoLugar(130), roofY = oy + 90, meu = C.quem, cai = C.cai, J = C.jog;
  const camX = fino(Math.max(-70, J ? J.x - vistaL * 0.36 : 960 - vistaL / 2));
  cenarioTelhado8b(camX, oy, roofY);
  const piso = x => { const h = altura8b(x); return h === null ? -4 : h; };
  if (J) {
    const vao = altura8b(J.g) === null, ga = vao ? 14 : piso(J.g), foge = J.g < Math.min(985, J.x + 127) || J.vel > 8;
    frentista8b(J.g - camX, roofY - ga, foge ? Math.floor(J.gq) % 8 : 8, 1, 0.92);
    const h = J.hist[0];
    if (h && J.t > 0.5) ator8b(cai, h.x - 16, h.a, roofY, camX, { olha: h.olha, anim: h.anim === 'pulo' ? 'parado' : h.anim, quadro: h.quadro });
    ator8b(meu, J.x, J.a, roofY, camX, { olha: J.olha, anim: J.anim === 'pulo' ? 'parado' : J.anim, quadro: J.quadro });
  }
  luzPonto(vistaL / 2, roofY - 30, 110, '#b0b4d8', 4, 0.6);
  luzAplicar(0.45);
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena8b(est) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b') return;
  est.frentista = { plano: C.naCutscene ? 'cutscene' : C.plano ? C.plano.nome : 'no chao', quemPodeCair: C.cai };
  if (C.naCutscene && cut8bAtivo()) est.frentista.tempoCutscene = +cut8b.T.toFixed(2);
  if (C.jog) est.frentista.perseguicao = { x: Math.round(C.jog.x), alt: Math.round(C.jog.a), falta: Math.round(TELHADO.chega - C.jog.x), guaxinim: Math.round(C.jog.g), escorregou: C.jog.fora };
  if (historia.mortos.length) est.mortos = historia.mortos.slice();
}
