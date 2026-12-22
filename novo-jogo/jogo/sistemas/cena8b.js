// CENA 8B (o frentista, roteiro em dados/cena8b.json): o posto, a perseguicao no telhado (anda, corre e pula), a cutscene
// com tres planos em "3D" (o letreiro por tras e o patio visto de cima, desenhados com perspectiva no proprio canvas) e a
// escolha com relogio. Quem morre aqui fica em historia.mortos, e as cenas seguintes tiram ele (cena.def.mortosSomem, se_vivo).

const PAR8B = { lm: 'chaz', chaz: 'lm', rilley: 'frankie', frankie: 'rilley' };
const NOME8B = { lm: 'LM', chaz: 'Chaz', rilley: 'Rilley', frankie: 'Frankie' };
const TELHADO = {   // o telhado em coordenadas de mundo: alt = altura do piso (px pra cima); entre um trecho e outro, vao
  trechos: [{ de: -60, ate: 330, alt: 0 }, { de: 362, ate: 620, alt: 8 }, { de: 650, ate: 1002, alt: -4 }],
  canos: [480, 880], telhas: [200, 770], escada: 900, chega: 946
};
const c8b = () => cena.c8b || (cena.c8b = {});
const escolhaEl = document.getElementById('escolha8b'), pretoEl = document.getElementById('preto8b');
{
  const b = document.getElementById('btCena8b');
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena('telhado8b'); });
  for (const [id, v] of [['btn8bAtras', 'atras'], ['btn8bPuxar', 'puxar']]) { const btn = document.getElementById(id); if (btn) btn.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); decidir8b(v); }); }
}
window.addEventListener('keydown', ev => {
  if (!cena.c8b || !cena.c8b.relogio) return;
  const v = ev.code === 'ArrowLeft' || ev.code === 'KeyA' ? 'atras' : ev.code === 'ArrowRight' || ev.code === 'KeyD' ? 'puxar' : null;
  if (v) { ev.preventDefault(); decidir8b(v); }
}, true);

const altura8b = x => { const t = TELHADO.trechos.find(q => x >= q.de && x <= q.ate); return t ? t.alt : null; };
const dados8b = () => cena.def.quem_cai[c8b().cai];
function pronCai8b() { return cena.def && cena.def.quem_cai ? cena.def.quem_cai[c8b().cai].pron : 'ELE'; }
function limparCena8b() {
  if (escolhaEl) escolhaEl.classList.remove('on');
  if (pretoEl) pretoEl.classList.remove('on');
}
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
    C.plano = { nome: 'telhado', t: 0, seg: 1e9 };
    c2().jog = { quem: C.quem, ate: 1e9, de: -1e9, dica: true, x0: cena.atores[C.quem].x, andou: false, t: 0, manual: true };
    ent.pedido = false; cena.esperando = { tipo: 'jogavel' };
    return true;
  }
  if (a === 'plano8b') {
    C.plano = { nome: p.plano, t: 0, seg: p.seg, marcou: {} };
    if (p.plano === 'letreiro') som('pneu_cantando');
    if (p.plano === 'solta') som('relogio_fim');
    return dura(p.seg);
  }
  if (a === 'falaDe8b') {
    mudarEmocao(C.cai, p.linha === 'pendurado' ? 'assustado' : p.linha === 'puxado' ? 'surpreso' : 'triste', 'cena');
    abrirFalaCena({ fala: C.cai, texto: dados8b()[p.linha], efeito: p.efeito, para: false }); return true;
  }
  if (a === 'falaCade8b') { C.plano = { nome: 'marcas', t: 9, seg: 9, marcou: {} }; abrirFalaCena({ fala: C.cai === 'frankie' ? 'lm' : 'frankie', texto: dados8b().cade, para: false }); return true; }
  if (a === 'escolha8b') {
    C.plano = { nome: 'escolha', t: 0, seg: 1e9, marcou: {} };
    C.relogio = { p, t: 0, seg: cena.def.relogio.segundos, chance: cena.def.relogio.chance, tic: 0 };
    const nome = C.cai === 'chaz' ? 'o Chaz' : C.cai === 'frankie' ? 'a Frankie' : NOME8B[C.cai];
    const t = document.getElementById('nomeCai8b'); if (t) t.textContent = 'Puxar ' + nome;
    if (escolhaEl) escolhaEl.classList.add('on');
    uiRelogio8b(); som('fala_abre');
    evento('cena_escolha', { cena: cena.id, id: 'telhado', opcoes: ['Ir atrás do cara', 'Puxar ' + nome], segundos: C.relogio.seg });
    cena.esperando = { tipo: 'jogavel' }; return true;
  }
  if (a === 'amizade8b') {
    if (C.quem !== C.cai) mostrarRelacao({ entre: [C.quem, C.cai], delta: p.delta });
    return segue();
  }
  if (a === 'ir8b') { irPraRotulo(p.para); return true; }
  if (a === 'galao8b') { historia.frentista = p.tomou ? 'tomou' : 'deixou'; if (!p.tomou) perderGalao8b(); C.tomou = p.tomou; return segue(); }
  if (a === 'voltar8b') { if (C.morreu) { irPraRotulo(p.caiu); return true; } return segue(); }
  if (a === 'morreu8b') {
    historia.mortos.push(C.cai);
    const t = document.getElementById('preto8bTexto'); if (t) t.textContent = NOME8B[C.cai] + ' morreu. A história continua.';
    if (pretoEl) pretoEl.classList.add('on');
    som('relogio_fim'); evento('personagem_morreu', { quem: C.cai, onde: 'cena 8B', como: 'caiu do telhado' });
    return dura(p.seg);
  }
  if (a === 'seguir8b') {
    const para = historia.foto === 'jogar' ? 'fotoChao8' : 'sitio6';
    cena.cortePara = para; cena.fadeAlvo = 1;
    const reg = cenasVistas[cena.id]; if (reg) reg.terminou = true;
    evento('cena_corte', { de: cena.id, para }); cena.esperando = { tipo: 'corte' }; return true;
  }
  return false;
}
function perderGalao8b() { if (historia.galoes !== null) historia.galoes = Math.max(0, historia.galoes - 1); }

// ---------- a escolha com relogio ----------
function chance8b() { const R = c8b().relogio; return Math.max(0, Math.round(R.chance - R.t * cena.def.relogio.cai_por_segundo)); }
function uiRelogio8b() {
  const R = c8b().relogio; if (!R || !escolhaEl) return;
  const resta = Math.max(0, 1 - R.t / R.seg);
  for (const id of ['anel8bAtras', 'anel8bPuxar']) { const c = document.getElementById(id); if (c) c.style.strokeDashoffset = String(Math.round((1 - resta) * 289)); }
  const t = document.getElementById('chance8b'); if (t) t.textContent = 'Chance de aguentar: ' + chance8b() + '%';
  escolhaEl.classList.toggle('pouco', resta < 0.34);
}
function decidir8b(v) {
  const C = c8b(), R = C.relogio; if (!R || (v !== 'atras' && v !== 'puxar' && v !== 'tempo')) return;
  if (v !== 'tempo' && R.t < ESCOLHA_TRAVA) return;
  const chance = chance8b(); C.relogio = null;
  if (escolhaEl) escolhaEl.classList.remove('on');
  if (v === 'puxar') { historia.frentista = 'puxou'; C.morreu = false; perderGalao8b(); }
  else if (v === 'atras') C.morreu = Math.random() * 100 >= chance;
  else { historia.frentista = 'travou'; C.morreu = true; perderGalao8b(); }
  som('escolha', { marca: v });
  evento('cena_escolheu', { cena: cena.id, id: 'telhado', escolha: v, chance });
  irPraRotulo(R.p[v]);
}

// ---------- passo ----------
function passoCena8b(dt) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b') return;
  C.t += dt; c7().t += dt;
  if (C.lata) C.lata.t += dt;
  const P = C.plano; if (P) P.t += dt;
  const R = C.relogio;
  if (R) {
    R.t += dt; const tic = Math.floor(R.t * (R.t > R.seg * 0.66 ? 3 : 1));
    if (tic !== R.tic) { R.tic = tic; som('relogio_tic'); }
    uiRelogio8b();
    if (R.t >= R.seg) decidir8b('tempo');
  }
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
function desenharTelhado8b() {
  const C = c8b(), P = C.plano;
  if (!P) { desenharPosto8(); cena.luzDoLugar = 'posto de estrada, os galoes em fila do lado do carro'; return; }
  const n = P.nome;
  if (n === 'letreiro') plano3dLetreiro(P);
  else if (n === 'queda' || n === 'solta' || n === 'puxa' || n === 'marcas') plano3dPatio(C, P, n);
  else if (n === 'escolha') planoEscolha8b(C, P);
  else if (n === 'maos') planoMaos8b(C, P);
  else planoTelhado8b(C, P, n);
  cena.luzDoLugar = n === 'telhado' ? 'no telhado do posto, atras do frentista' : 'cutscene no telhado do posto';
}
// no chao, o guaxinim corre pelo telhado da loja: menor, porque esta longe (chamado por desenharPosto8 antes da luz)
function extraPosto8b(X, oy) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b' || !C.lata) return;
  const t = Math.min(1, C.lata.t / C.lata.seg), corre = t < 1, img = corre ? imgs.guaxinimCorre : espelho.guaxinimParado, e = 0.54;
  const x = X(336 + t * 96), w = Math.round(QL * e), h = Math.round(QA * e), pe = oy + 22;
  if (img) ctx.drawImage(img, corre ? (Math.floor(C.lata.t * 11) % 4) * QL : 0, 0, QL, QA, x - w / 2, pe - Math.round(62 * e), w, h);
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
function planoTelhado8b(C, P, n) {
  const oy = topoDoLugar(130), roofY = oy + 90, t = P.t, meu = C.quem, cai = C.cai, g = 'frentista';
  const fixo = { empurrao: 962, vaiembora: 900, salvo: 975, encurrala: 960, sentado: 978, rosto: 950 }[n];
  const J = C.jog;
  let camX = n === 'telhado' && J ? J.x - vistaL * 0.36 : (fixo || 960) - vistaL / 2;
  if (n === 'encurrala') camX = entre(880, 985, suave(t / P.seg)) - vistaL * 0.55;
  camX = fino(Math.max(-70, camX));
  const X = cenarioTelhado8b(camX, oy, roofY), piso = x => { const h = altura8b(x); return h === null ? -4 : h; };
  const desenha = (id, x, a, extra) => ator8b(id, x, a, roofY, camX, extra);
  if (n === 'telhado' && J) {
    const vao = altura8b(J.g) === null, ga = vao ? 14 : piso(J.g);
    desenha(g, J.g, ga, { olha: 1, anim: J.g < Math.min(985, J.x + 127) || J.vel > 8 ? 'correr' : 'parado', quadro: Math.floor(J.gq) % 4 });
    const h = J.hist[0];
    if (h && J.t > 0.5) desenha(cai, h.x - 16, h.a, { olha: h.olha, anim: h.anim === 'pulo' ? 'parado' : h.anim, quadro: h.quadro });
    desenha(meu, J.x, J.a, { olha: J.olha, anim: J.anim === 'pulo' ? 'parado' : J.anim, quadro: J.quadro });
  } else if (n === 'empurrao') {
    const pega = Math.min(1, t / 0.7), puxa = Math.max(0, Math.min(1, (t - 1.2) / 0.35)), cai_ = Math.max(0, t - 1.55);
    const gx = 966 - puxa * 16, ax = entre(1000, 984, pega) + puxa * 16 + cai_ * 18;
    desenha(meu, 920, piso(920), { olha: 1, anim: 'parado' });
    desenha(g, gx, piso(gx), { olha: puxa > 0 ? -1 : 1, anim: 'parado' });
    if (cai_ < 0.9) desenha(cai, ax, -4 - cai_ * cai_ * 130, { olha: -1, anim: t < 0.7 ? 'andar' : 'parado', quadro: Math.floor(t * 10) % 8 });
    if (t > 0.6 && puxa < 0.6) { const y = roofY - piso(980) - 24; px(ctx, X(gx) + 8, y, Math.max(2, Math.round(ax - gx - 16)), 4, '#1b1014'); px(ctx, X(gx) + 8, y + 1, Math.max(2, Math.round(ax - gx - 16)), 2, '#7b7787'); }   // o braco que um segura e o outro puxa
    if (puxa > 0 && !P.marcou.puxao) { P.marcou.puxao = true; som('zumbi_empurra'); tremer(3); }
  } else if (n === 'rosto') {
    const olha = t < P.seg * 0.5 ? -1 : 1;
    desenha(meu, 950, piso(950), { olha, anim: 'parado' });
    aproximar(4.2, X(950), roofY - piso(950) - 36);
  } else if (n === 'vaiembora') {
    const olhou = t > 0.9 && t < 2.1, desce = Math.max(0, t - 2.1);
    desenha(meu, 992, piso(992), { olha: -1, anim: 'parado', sentado: true });
    desenha(cai, 946, piso(946), { olha: -1, anim: 'parado', sentado: true });
    if (desce < 0.8) desenha(g, TELHADO.escada, piso(900) - desce * 60, { olha: olhou ? 1 : -1, anim: 'parado' });
  } else if (n === 'salvo') {
    desenha(meu, 940, piso(940), { olha: 1, anim: 'parado', sentado: true });
    desenha(cai, 988, piso(988), { olha: -1, anim: 'parado', sentado: true });
    aproximar(1.7, X(964), roofY - 24);
  } else if (n === 'encurrala') {
    const k = suave(t / P.seg), mx = entre(890, 946, k), gx = entre(960, 992, Math.min(1, k * 1.5));
    desenha(g, gx, piso(gx), { olha: k > 0.75 ? -1 : 1, anim: k < 0.66 ? 'correr' : 'parado', quadro: Math.floor(t * 9) % 4 });
    desenha(meu, mx, piso(mx), { olha: 1, anim: k < 0.95 ? 'andar' : 'parado', quadro: Math.floor(t * 10) % 8 });
  } else if (n === 'sentado') {
    const chega = entre(905, 932, suave(t / P.seg));
    desenha(cai, 986, piso(986), { olha: 1, anim: 'parado', sentado: true });
    desenha(meu, chega, piso(chega), { olha: 1, anim: t < P.seg * 0.9 ? 'andar' : 'parado', quadro: Math.floor(t * 7) % 8 });
    if (C.tomou) { const y = roofY - piso(chega); desenharGalao(X(chega) + 16, y - 6, true); }
    aproximar(1.6, X(955), roofY - 24);
  }
  luzPonto(vistaL / 2, roofY - 30, 110, '#b0b4d8', 4, 0.6);
  luzAplicar(0.45);
}

// ---------- "3D": perspectiva no proprio canvas ----------
function poligono8b(pts, cor) {
  ctx.fillStyle = cor; ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(Math.round(p[0]), Math.round(p[1])) : ctx.moveTo(Math.round(p[0]), Math.round(p[1])));
  ctx.closePath(); ctx.fill();
}
const LETRAS8B = { P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'] };
// o letreiro visto por tras (as letras saem espelhadas), com os tres correndo la do outro lado, em 2D
function plano3dLetreiro(P) {
  const t = P.t, k = Math.min(1, t / P.seg), C = c8b();
  const f = 270, camX = entre(70, -70, suave(k)), cy = Math.round(vistaA * 0.46);
  const proj = (x, y, z) => [vistaL / 2 + f * (x - camX) / z, cy - f * (y - 8) / z];
  luzComecar('#848cba'); LUZ.borda = { lado: -1, cor: '#8a98d0', forca: 0.4 };
  ceuNoite7(cy + 26);
  discoPx(ctx, Math.round(vistaL * 0.2 + camX * 0.1), cy - 62, 9, 9, '#d8dcf0');
  const chaoLonge = -30;   // a cobertura onde eles correm
  poligono8b([proj(-700, chaoLonge, 420), proj(700, chaoLonge, 420), proj(700, chaoLonge, 120), proj(-700, chaoLonge, 120)], '#30364e');
  for (let z = 140; z < 420; z += 40) poligono8b([proj(-700, chaoLonge, z + 3), proj(700, chaoLonge, z + 3), proj(700, chaoLonge, z), proj(-700, chaoLonge, z)], '#242a40');
  // os corredores, no fundo
  const zc = 300, esc = f / zc;
  const corre = (id, atraso, folha, n, w) => {
    const x = entre(-260, 250, k * 1.08 - atraso), p = proj(x, chaoLonge, zc), img = imgs[folha];
    if (img) ctx.drawImage(img, (Math.floor(t * 12 + atraso * 40) % n) * w, 0, w, QA, Math.round(p[0] - w * esc / 2), Math.round(p[1] - 62 * esc), Math.round(w * esc), Math.round(QA * esc));
  };
  for (const [id, atraso] of [['frentista', 0], [C.quem, 0.16], [C.cai, 0.27]]) {
    if (id === 'frentista') corre(id, atraso, 'guaxinimCorre', 4, QL);
    else { const d = DEF_ATOR[id]; corre(id, atraso, d.correr || d.andar, d.correr ? d.quadrosCorrer || 8 : d.quadrosAndar || 8, QL); }
  }
  luzAplicar(0.35);
  // as letras, perto da camera: caixas de verdade, de costas (espelhadas)
  const vox = 7, z0 = 150, z1 = 166, base = -22, palavra = 'POSTO', larg = palavra.length * 5 * vox + (palavra.length - 1) * 10;
  const caixas = [];
  [...palavra].forEach((ch, i) => LETRAS8B[ch].forEach((lin, r) => [...lin].forEach((v, c) => {
    if (v !== '1') return;
    const xNormal = -larg / 2 + i * (5 * vox + 10) + c * vox;
    caixas.push([-xNormal - vox, base + (6 - r) * vox]);   // espelhado: estamos atras da placa
  })));
  for (const x of [-larg / 2 + 8, -14, larg / 2 - 14]) poligono8b([proj(x, base, z1), proj(x + 5, base, z1), proj(x + 5, chaoLonge - 30, z1), proj(x, chaoLonge - 30, z1)], '#0c0d16');
  poligono8b([proj(-larg / 2 - 10, base - 1, z0), proj(larg / 2 + 10, base - 1, z0), proj(larg / 2 + 10, base - 8, z0), proj(-larg / 2 - 10, base - 8, z0)], '#14151f');
  for (const [x, y] of caixas) {   // primeiro os lados de todas, depois as faces: nenhuma tampa a da vizinha
    if (camX < x) poligono8b([proj(x, y + vox, z0), proj(x, y + vox, z1), proj(x, y, z1), proj(x, y, z0)], '#3a181e');
    if (camX > x + vox) poligono8b([proj(x + vox, y + vox, z0), proj(x + vox, y + vox, z1), proj(x + vox, y, z1), proj(x + vox, y, z0)], '#3a181e');
    if (y + vox < 8) poligono8b([proj(x, y + vox, z0), proj(x + vox, y + vox, z0), proj(x + vox, y + vox, z1), proj(x, y + vox, z1)], '#8a4a4e');
  }
  for (const [x, y] of caixas) {
    const a = proj(x, y + vox, z0), b = proj(x + vox, y, z0), w = Math.round(b[0]) - Math.round(a[0]) + 1, h = Math.round(b[1]) - Math.round(a[1]) + 1;
    px(ctx, Math.round(a[0]), Math.round(a[1]), w, h, '#6a2a32');
    if (!caixas.some(q => q[0] === x && q[1] === y + vox)) px(ctx, Math.round(a[0]), Math.round(a[1]), w, 2, '#c0686c');
  }
}
// o telhado e o patio visto de cima. Camera olhando pra baixo: o topo do predio em primeiro plano, a mao na beirada
function plano3dPatio(C, P, modo) {
  const t = P.t, Wc = vistaL, Hc = vistaA;
  const th = 0.72, st = Math.sin(th), ct = Math.cos(th), f = Math.max(230, Math.min(330, Wc * 0.55));
  const cam = [58, 96, -118], balanco = Math.sin(cena.t * 1.3) * 0.8, cy = Hc * 0.46;
  const proj = (x, y, z) => { const dx = x - cam[0], dy = y - cam[1], dz = z - cam[2], zz = -dy * st + dz * ct, yy = dy * ct + dz * st; return [Wc / 2 + f * dx / zz + balanco, cy - f * yy / zz, f / zz]; };
  const quad = (a, b, c, d, cor) => poligono8b([proj(...a), proj(...b), proj(...c), proj(...d)], cor);
  const caixa = (x, y, z, w, h, d, topo, frente, lado) => {
    quad([x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d], topo);
    quad([x, y + h, z], [x + w, y + h, z], [x + w, y, z], [x, y, z], frente);
    if (cam[0] < x) quad([x, y + h, z], [x, y + h, z + d], [x, y, z + d], [x, y, z], lado);
    if (cam[0] > x + w) quad([x + w, y + h, z], [x + w, y + h, z + d], [x + w, y, z + d], [x + w, y, z], lado);
  };
  px(ctx, 0, 0, Wc, Hc, '#0b0e1c');
  const chao = -250, beira = 24;   // o patio la embaixo e onde o telhado acaba (x)
  quad([-700, chao, 520], [700, chao, 520], [700, chao, -220], [-700, chao, -220], '#262834');
  for (let z = -200; z < 520; z += 56) quad([-700, chao, z + 2], [700, chao, z + 2], [700, chao, z], [-700, chao, z], '#343748');
  for (let x = -672; x < 700; x += 112) quad([x, chao, 520], [x + 2, chao, 520], [x + 2, chao, -220], [x, chao, -220], '#1d1f2a');
  caixa(120, chao, 190, 74, 24, 38, '#c24a3a', '#8a2c26', '#6a201c'); caixa(136, chao + 24, 196, 42, 18, 28, '#d8685a', '#2a3450', '#1c2438');   // o carro vermelho
  for (const x of [54, 92]) caixa(x, chao, 120, 14, 44, 12, '#8a92b0', '#46506e', '#343c56');   // as bombas
  caixa(-60, chao, 250, 60, 36, 40, '#4a5070', '#2c3044', '#20222f');
  // os infectados la embaixo, juntando
  const juntar = modo === 'solta' ? Math.min(1, t / 1.6) : 0;
  const Z = (i) => { const x0 = 40 + hash(i, 1, 95) * 150 - 40, z0 = 20 + hash(i, 2, 95) * 150, a = cena.t * (0.5 + hash(i, 3, 95)) + i; return [entre(x0 + Math.sin(a) * 9, 46 + Math.sin(i) * 20, juntar), entre(z0 + Math.cos(a) * 7, 20 + Math.cos(i) * 16, juntar), i]; };
  const bichos = []; for (let i = 0; i < 11; i++) bichos.push(Z(i));
  for (const [x, z, i] of bichos.sort((a, b) => b[1] - a[1])) {
    const p = proj(x, chao, z), e = p[2] * 0.72, w = Math.round(QL * e), h = Math.round(QA * e), dx = Math.round(p[0] - w / 2), dy = Math.round(p[1] - 62 * e), olha = hash(i, 4, 95) < 0.5 ? espelho : imgs;
    discoPx(ctx, p[0], p[1], Math.max(3, w / 4), 2, '#14101c');
    if (!olha.zumbiCorpo) continue;
    ctx.drawImage(olha.zumbiCorpo, (Math.floor(cena.t * 6 + i) % 8) * QL, 0, QL, QA, dx, dy, w, h);
    ctx.drawImage(olha.zumbiCabecas, ((i % 2) * 2 + (Math.sin(cena.t * 4 + i) > 0.4 ? 1 : 0)) * QL, 0, QL, QA, dx, dy, w, h);
  }
  px(ctx, 0, 0, Wc, Hc, 'rgba(12,10,30,0.22)');
  // o predio: topo e a face do lado (a beirada de onde ele pende)
  quad([beira, chao, -30], [beira, chao, 90], [beira, 0, 90], [beira, 0, -30], '#2c3044');
  quad([-500, chao, -30], [beira, chao, -30], [beira, 0, -30], [-500, 0, -30], '#20222f');
  quad([-500, 0, 90], [beira, 0, 90], [beira, 0, -30], [-500, 0, -30], '#4a5070');
  for (let x = -480; x < beira; x += 26) quad([x, 0.2, 90], [x + 2, 0.2, 90], [x + 2, 0.2, -30], [x, 0.2, -30], '#3e4462');
  quad([beira - 5, 0.4, 90], [beira, 0.4, 90], [beira, 0.4, -30], [beira - 5, 0.4, -30], '#8a92b8');
  // quem esta pendurado: a pata na beirada, o braco ate o ombro e o corpo balancando; a sombra la embaixo da a altura
  const cai = cena.atores[C.cai], d = DEF_ATOR[cai.sprite || cai.id], folha = imgs[d.parado];
  let desce = 0, solta = 0;
  if (modo === 'puxa') desce = entre(10, -30, suave((t - 0.9) / 1.3));
  if (modo === 'solta') { solta = Math.max(0, t - 0.5); desce = 10 + solta * solta * 150; }
  const solto = modo === 'solta' && t > 0.5, some = modo === 'marcas' || desce > 230;
  const cor = { chaz: '#2a44c8', lm: '#3a2a30', rilley: '#8a2430', frankie: '#e8dcc8' };
  const linha = (a, b, larg, c) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 0; i <= n; i++) { const q = i / n; px(ctx, Math.round(a[0] + (b[0] - a[0]) * q - larg / 2), Math.round(a[1] + (b[1] - a[1]) * q - larg / 2), larg, larg, c); } };
  const braco = (a, b, c) => { linha(a, b, 10, '#17111c'); linha(a, b, 6, c); };
  const pata = (x, y, c, s) => { const m = Math.max(5, Math.round(8 * s)); px(ctx, x - m - 1, y - m, m * 2 + 2, m + 4, '#17111c'); px(ctx, x - m, y - m + 1, m * 2, m + 1, c); for (let i = 0; i < 3; i++) px(ctx, x - m + 1 + i * Math.round(m * 0.66), y + 2, Math.max(2, Math.round(m * 0.5)), Math.max(2, Math.round(m * 0.4)), c); px(ctx, x - m, y - m + 1, m * 2, 1, 'rgba(255,255,255,0.3)'); };
  const beirada = proj(beira - 1, 1, 6), mao = [beirada[0], beirada[1] + (solto ? solta * solta * 120 : 0)];
  if (modo !== 'marcas') { const s0 = proj(beira + 20, chao, 6), r = Math.max(5, 15 * s0[2] * (1 + solta * 0.6)); discoPx(ctx, s0[0], s0[1], r, r * 0.45, '#08060e'); }
  let ombro = null;
  if (!some && folha) {
    const h = Math.round(Math.max(26, 54 * proj(beira + 14, -30 - desce, 6)[2])), w = Math.round(h * QL / QA);
    const giro = (solto ? solta * 2.2 : Math.sin(cena.t * 2.4) * 0.09) - 0.06, ax = Math.round(mao[0]), ay = Math.round(mao[1] + desce * (solto ? 0.5 : 0.7));
    const gira = (x, y) => [ax + x * Math.cos(giro) - y * Math.sin(giro), ay + x * Math.sin(giro) + y * Math.cos(giro)];
    ombro = gira(w * 0.3, h * 0.66);
    if (!solto) braco(mao, ombro, cor[C.cai]);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(giro); ctx.drawImage(folha, 0, 0, QL, QA, Math.round(w * 0.04), Math.round(h * 0.1), w, h); ctx.restore();
  }
  if (modo !== 'marcas' && !solto && !(modo === 'puxa' && t > 1.9)) pata(Math.round(mao[0]), Math.round(mao[1]), cor[C.cai], beirada[2] * 0.6);
  if (modo === 'marcas') for (let i = 0; i < 4; i++) for (let s = 0; s < 14; s++) { const p = proj(beira - 16 + s, 0.8, -4 + i * 6 + (s > 9 ? 1 : 0)); px(ctx, Math.round(p[0]), Math.round(p[1]), 2, 1, s < 11 ? '#c8cbe0' : '#e8ecff'); }
  if (modo === 'puxa') {   // quem puxa: o proprio jogador na beirada, inclinado, o braco descendo ate a pata
    const k = suave(Math.min(1, t / 0.9)), volta = suave((t - 0.9) / 1.3), eu = DEF_ATOR[C.quem], minha = imgs[eu.parado];
    const pe = proj(beira - 30 - volta * 26, 0, 8), h = Math.round(58 * pe[2]), w = Math.round(h * QL / QA);
    if (minha) { ctx.save(); ctx.translate(Math.round(pe[0]), Math.round(pe[1])); ctx.rotate(0.42 * k * (1 - volta)); ctx.drawImage(minha, 0, 0, QL, QA, -w / 2, -Math.round(h * 0.97), w, h); ctx.restore(); }
    const ombro2 = [pe[0] + h * 0.2, pe[1] - h * 0.3], alvo = [entre(ombro2[0], mao[0], k), entre(ombro2[1], mao[1] - 3, k)];
    braco(ombro2, alvo, cor[C.quem]); pata(Math.round(alvo[0]), Math.round(alvo[1]), cor[C.quem], beirada[2] * 0.55);
    if (t > 0.9 && !P.marcou.pegou) { P.marcou.pegou = true; som('zumbi_agarra'); tremer(2); }
  }
}
// Os dois enquadramentos do video que o LM mandou (o telhado de Detroit), com a camera na altura do olho:
// as maos na beirada em primeiro plano com quem escolheu correndo la atras, e a escolha por cima do ombro.
const COR8B = { chaz: '#2a44c8', lm: '#3a2a30', rilley: '#8a2430', frankie: '#e8dcc8' };
function ceu8b(hz) {
  ceuNoite7(hz);
  discoPx(ctx, Math.round(vistaL * 0.82), Math.round(hz * 0.34), 9, 9, '#d8dcf0'); discoPx(ctx, Math.round(vistaL * 0.82) - 3, Math.round(hz * 0.34) - 2, 2, 2, '#b8bedc');
  for (let x = 0; x < vistaL; x += 2) { const h = 8 + Math.floor(hash(x >> 4, 3, 98) * 20); px(ctx, x, hz - h, 2, h + 2, '#0c1120'); if (hash(x, 5, 98) < 0.035) px(ctx, x, hz - h + 3, 1, 2, '#c8a860'); }
}
// piso do telhado em perspectiva: as juntas fogem pro ponto de fuga
function piso8b(vx, hz, y0, bordaEm) {
  const H = vistaA, W = vistaL;
  poligono8b([[0, y0], [bordaEm(y0), y0], [bordaEm(H), H], [0, H]], '#3a4060');
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(bordaEm(y0), y0); ctx.lineTo(bordaEm(H), H); ctx.lineTo(0, H); ctx.clip();
  const k = (H - hz) / (y0 - hz);
  for (let x = -W * 0.3; x < W; x += W * 0.085) poligono8b([[x, y0], [x + 2, y0], [vx + (x + 2 - vx) * k, H], [vx + (x - vx) * k, H]], '#2e3450');
  for (let n = 1; n < 9; n++) { const y = Math.round(y0 + (H - y0) * (n * n) / 81); px(ctx, 0, y, W, 1, '#2e3450'); }
  ctx.restore();
}
function sprite8b(img, q, x, pe, e) { if (img) ctx.drawImage(img, q * QL, 0, QL, QA, Math.round(x - QL * e / 2), Math.round(pe - 62 * e), Math.round(QL * e), Math.round(QA * e)); }
function pataGrande8b(x, y, cor, s, braco, vira) {   // a pata de quem segura na beirada: palma e tres dedos redondos por cima
  const m = v => v * s, pe = braco === undefined ? vistaA + 10 - y : braco, v = vira || 0;
  poligono8b([[x - m(10), y], [x + m(10), y], [x + m(11) + v, y + pe], [x - m(11) + v, y + pe]], '#17111c');
  poligono8b([[x - m(7.5), y], [x + m(7.5), y], [x + m(8.5) + v, y + pe], [x - m(8.5) + v, y + pe]], cor);
  discoPx(ctx, x, y + m(1), m(15), m(11), '#17111c'); discoPx(ctx, x, y + m(1), m(12.5), m(8.5), cor);
  for (let i = -1; i <= 1; i++) { const dx = x + m(i * 9), dy = y - m(7) + (i ? m(1.5) : 0); discoPx(ctx, dx, dy, m(6), m(6), '#17111c'); discoPx(ctx, dx, dy, m(4.2), m(4.2), cor); discoPx(ctx, dx - m(1), dy - m(1.5), m(1.6), m(1.2), 'rgba(255,255,255,0.3)'); }
}
const luzes8b = {};
function luzCostas8b(img, id) {   // a mesma silhueta em azul claro, por tras: o contorno de luz
  if (!luzes8b[id]) { const c = novoCanvas(QL, QA), g = c.getContext('2d'); g.drawImage(img, 0, 0, QL, QA, 0, 0, QL, QA); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#7a8ac8'; g.fillRect(0, 0, QL, QA); luzes8b[id] = c; }
  return luzes8b[id];
}
// visto da beirada, por quem esta pendurado: as maos em primeiro plano, e quem vai escolher correndo pra ca
function planoMaos8b(C, P) {
  const t = P.t, W = vistaL, H = vistaA, hz = Math.round(H * 0.34), y0 = hz + 22, k = suave(Math.min(1, t / (P.seg * 0.9)));
  luzComecar('#848cba'); LUZ.borda = { lado: 1, cor: '#8a98d0', forca: 0.45 };
  ceu8b(hz);
  px(ctx, 0, hz, W, H, '#141622');
  // a placa POSTO, de pe no telhado, atras de quem corre
  { const x = Math.round(W * 0.56 + t * 4); px(ctx, x + 14, y0 - 30, 4, 34, '#12131e'); px(ctx, x + 106, y0 - 30, 4, 34, '#12131e'); px(ctx, x, y0 - 66, 124, 38, '#6a2c30'); px(ctx, x, y0 - 66, 124, 3, '#9a4a4e');
    ctx.save(); ctx.translate(x + 33, y0 - 56); ctx.scale(3, 3); escreverPx(ctx, 'POSTO', 0, 0, '#f0e0c0'); ctx.restore(); }
  piso8b(W * 0.42, hz, y0, () => W + 10);
  luzAplicar(0.45);
  const d = DEF_ATOR[C.quem], folha = imgs[d.correr || d.andar], n = d.correr ? d.quadrosCorrer || 8 : d.quadrosAndar || 8;
  const e = entre(0.7, 1.75, k), x = entre(W * 0.2, W * 0.55, k), pe = entre(y0 + 6, H * 0.8, k);
  discoPx(ctx, Math.round(x), Math.round(pe), Math.round(13 * e), 2, '#14101c');
  sprite8b(k < 1 ? folha : imgs[d.parado], k < 1 ? Math.floor(t * 13) % n : 0, x, pe, e);
  // a beirada bem na frente da camera, com as maos
  const bt = Math.round(H * 0.74), treme = Math.round(Math.sin(cena.t * 23) * 0.6), desce = Math.round(Math.min(6, t * 2.2));
  px(ctx, 0, bt, W, 16, '#6a729a'); px(ctx, 0, bt, W, 3, '#9aa2c8'); px(ctx, 0, bt + 16, W, H, '#232638'); px(ctx, 0, bt + 16, W, 3, '#141622');
  for (let i = 0; i < 26; i++) px(ctx, Math.floor(hash(i, 1, 99) * W), bt + 4 + Math.floor(hash(i, 2, 99) * 10), 3, 1, '#585f84');
  pataGrande8b(Math.round(W * 0.2) + treme, bt + 3 + desce, COR8B[C.cai], 1.35, undefined, -14);
  pataGrande8b(Math.round(W * 0.42) - treme, bt + 1 + desce, COR8B[C.cai], 1.45, undefined, 12);
}
// a escolha por cima do ombro, na altura do olho: o frentista fugindo na esquerda, o amigo na beirada a direita
function planoEscolha8b(C, P) {
  const t = P.t, W = vistaL, H = vistaA, hz = Math.round(H * 0.4), y0 = hz + 14, k = Math.min(1, t / cena.def.relogio.segundos);
  const x0 = W * 0.66, x1 = W * 0.93, borda = y => x0 + (x1 - x0) * (y - y0) / (H - y0);
  luzComecar('#848cba'); LUZ.borda = { lado: 1, cor: '#8a98d0', forca: 0.45 };
  ceu8b(hz);
  px(ctx, 0, hz, W, H, '#1c1f2e');
  // o patio la embaixo, depois da beirada: os infectados pequenos, menores quanto mais longe
  for (let i = 0; i < 9; i++) { const f = hash(i, 1, 100), e = 0.26 + f * 0.34, x = borda(y0 + f * (H - y0)) + 18 + hash(i, 2, 100) * 90, pe = y0 + 14 + f * (H - y0 - 8) + Math.sin(cena.t * 1.4 + i) * 1.5, m = i % 2 ? espelho : imgs;
    if (!m.zumbiCorpo) continue; sprite8b(m.zumbiCorpo, Math.floor(cena.t * 5 + i) % 8, x, pe, e); sprite8b(m.zumbiCabecas, (i % 2) * 2, x, pe - 1, e); }
  px(ctx, 0, hz, W, H, 'rgba(10,10,28,0.18)');
  piso8b(W * 0.45, hz, y0, borda);
  px(ctx, 0, y0 - 5, Math.round(x0), 6, '#4a5070'); px(ctx, 0, y0 - 5, Math.round(x0), 2, '#8a92b8');   // a mureta do fundo
  poligono8b([[x0 - 2, y0 - 5], [x0 + 4, y0 - 5], [x1 + 12, H], [x1, H]], '#8a92b8');   // a beirada da direita
  poligono8b([[x0 + 4, y0 - 5], [x0 + 8, y0 - 5], [x1 + 22, H], [x1 + 12, H]], '#2c3044');
  luzAplicar(0.45);
  // a cor some do mundo; so quem esta em jogo continua colorido
  ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = Math.min(0.85, t * 2.4); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); ctx.restore();
  // o frentista se afastando no mesmo telhado, devagar
  { const x = entre(W * 0.31, W * 0.25, k), pe = entre(y0 + 44, y0 + 18, k), e = entre(1.1, 0.82, k);
    discoPx(ctx, Math.round(x), Math.round(pe), Math.round(14 * e), 2, '#14101c'); sprite8b(espelho.guaxinimCorre, Math.floor(t * 3.5) % 4, x, pe, e); }
  // o amigo pendurado na beirada: a cabeca aparecendo do lado de fora, as duas patas agarradas e escorregando
  { const d = DEF_ATOR[C.cai], yv = Math.round(y0 + (H - y0) * 0.44), xv = borda(yv), desce = Math.min(10, t * 1.8), e = 1.55, balanco = Math.sin(cena.t * 2.2) * 2;
    ctx.save(); ctx.beginPath(); ctx.moveTo(xv - 16, 0); ctx.lineTo(W, 0); ctx.lineTo(W, yv + 40); ctx.lineTo(borda(yv + 40) + 8, yv + 40); ctx.lineTo(xv - 4, yv - 2); ctx.closePath(); ctx.clip();
    sprite8b(espelho[d.parado], 0, xv + 28 + balanco, yv + 55 + desce, e); ctx.restore();
    pataGrande8b(Math.round(xv) + 1, yv, COR8B[C.cai], 0.72, 18, 9); pataGrande8b(Math.round(borda(yv + 26)) + 1, yv + 26, COR8B[C.cai], 0.8, 18, 9); }
  // quem escolhe, de costas, na altura da camera: olha pra um lado, depois pro outro
  const d = DEF_ATOR[C.quem], costas = imgs[C.quem + 'Costas'] || imgs[d.parado], lado = Math.sin(t * 2.5), e = H * 0.82 / QA, cx = W * 0.51 + lado * 3, sobe = Math.sin(cena.t * 2.6);
  if (costas) {
    const w = QL * e, h = QA * e;
    ctx.save(); ctx.translate(Math.round(cx), Math.round(H * 0.27 + h * 0.45 + sobe)); ctx.rotate(lado * 0.025);
    ctx.drawImage(luzCostas8b(costas, C.quem), -w / 2 - 2, -h * 0.45 - 2, w, h); ctx.drawImage(costas, 0, 0, QL, QA, -w / 2, -h * 0.45, w, h); ctx.restore();
  }
  for (let i = 0; i < 4; i++) px(ctx, 0, Math.round(H * (0.76 + i * 0.06)), W, H, 'rgba(8,6,18,0.14)');   // escurece embaixo, em degraus
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena8b(est) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b') return;
  est.frentista = { plano: C.plano ? C.plano.nome : 'no chao', quemPodeCair: C.cai };
  if (C.jog) est.frentista.perseguicao = { x: Math.round(C.jog.x), alt: Math.round(C.jog.a), falta: Math.round(TELHADO.chega - C.jog.x), guaxinim: Math.round(C.jog.g), escorregou: C.jog.fora };
  if (C.relogio) est.frentista.escolha = { opcoes: ['atras', 'puxar'], resta: +(C.relogio.seg - C.relogio.t).toFixed(1), chance: chance8b() };
  if (historia.mortos.length) est.mortos = historia.mortos.slice();
}
