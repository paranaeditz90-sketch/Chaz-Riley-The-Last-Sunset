// CHEFE, O QUE SO O RATO DO HARDCORE SABE (numeros em dados/chefe_rato.json, "esperto"; quem chama: sistemas/chefe_rato.js).
// finta      de pe com o braco CAIDO e a boca fechada: mentira, desce sem agarrar. Braco no alto e boca aberta: de verdade.
// agacha     barriga no chao, traseiro balancando, dentes batendo; depois salta rente ao chao: pular por cima.
// mergulha   pula no canal; a sombra nada; bolhas paradas num lugar = ali que ele sai.
// recua      ja se queimou: escutou a valvula e estava solto, pula pra fora da faixa. De pe, saltando ou agachado nao consegue.
// devora     come quem matou e recupera vida; dano o bastante faz ele largar.
const AGUA_Y = 40;   // a linha da agua, abaixo do chao
const SOLTO = { anda: 1, vira: 1, fareja: 1, prepara: 1, para: 1 };
const nosLimites = x => Math.max(ARENA.x0 + 92, Math.min(ARENA.x1 - 92, x));
const vaporLigado = () => { const i = chefe.valvulas.findIndex(v => v.abrindo > 0); return i >= 0 ? VALVULAS[i].bico : chefe.jato ? chefe.jato.x : null; };
function vaporNaFrente(r) {   // nao entra andando no jato
  const b = r.queimado ? vaporLigado() : null; return b !== null && (b - r.x) * r.olha > 0 && Math.abs(b - r.x) < CR.vapor.largo + 24;
}
function sortearFinta(r, X) {
  const base = doChefe(CR.agarrao.aviso); r.finta = false; r.avisoAte = base; if (!X) return;
  r.finta = r.fintas < 2 && Math.random() < X.finta.chance; r.fintas = r.finta ? r.fintas + 1 : 0;
  r.avisoAte = r.finta ? sortearEntre(...X.finta.dura) : base + sortearEntre(...X.finta.demora);
}
// de quatro e livre: escolhe um dos golpes novos. true = comecou
function comecaEsperto(r, X, j, rel) {
  if (Math.abs(rel) < 58 && r.t > 0.12 && !j.pego && j.pisca <= 0) {   // embaixo dele nao e esconderijo: pula pra tras e encara
    const c = centro(j), lado = c - ARENA.x0 < 250 ? 1 : ARENA.x1 - c < 250 ? -1 : -r.olha; ratoVai(r, 'recua'); r.recuaDir = lado; r.recuaDe = c; r.olha = -lado; r.mordeEm = Math.min(r.mordeEm, 0.4); som('rato_chiado'); evento('rato_abriu_espaco'); return true;
  }
  if (r.mergulhaEm <= 0 && r.vida < r.vidaMax * X.agua.abaixo && !j.pego) { ratoVai(r, 'mergulha'); som('rato_guincho'); evento('rato_mergulhou'); return true; }
  if (r.saltaEm <= 0 && rel > X.bote.de && rel < X.bote.ate && !j.pego && j.pisca <= 0 && vaporLigado() === null) { agachar(r, X, false); return true; }
  return false;
}
// o segundo bote (abaixo da metade da vida) vem logo depois do primeiro: vira, agacha de novo e avisa um pouco mais curto
function agachar(r, X, segundo) { ratoVai(r, 'agacha'); r.segundo = segundo; r.preparo = segundo ? X.bote.prepara2 : X.bote.prepara; som('rato_dentes'); evento('rato_agachou', { segundo }); }
function morderNoCaminho(r, j, G, tipo) {
  machucar(j, 'arranhao', r.olha, { mult: G.mult, naoMata: true }); j.vx = r.olha * (G.empurra || 180); j.vy = -150; j.noChao = false; j.pisca = 1.1; som('rato_mordida'); evento(tipo, { quem: j.id });
  r.agarraEm = Math.max(r.agarraEm, 1.2); r.mordeEm = Math.max(r.mordeEm, 1.4);
}
// os estados novos. true = este passo ja foi resolvido aqui
function passoEsperto(r, X, j, vivo, rel, pressa, dt) {
  const E = r.estado, B = X.bote, W = X.agua; r.dy = 0;
  // o chiado da valvula: queimado uma vez, foge se estiver solto
  const bico = r.queimado ? vaporLigado() : null;
  if (bico !== null && SOLTO[E] && Math.abs(r.x - bico) < CR.vapor.largo + X.vapor.folga - 2) { ratoVai(r, 'recua'); r.recuaDir = Math.sign(r.x - bico) || -r.olha; r.recuaDe = bico; som('rato_chiado'); evento('rato_desviou'); return true; }
  if (E === 'recua') {
    const longe = Math.abs(r.x - r.recuaDe) >= CR.vapor.largo + X.vapor.folga;
    if (r.t > X.vapor.reage && !longe) { r.x = nosLimites(r.x + r.recuaDir * X.vapor.vel * dt); r.dy = -7; }
    else if (r.t > X.vapor.reage && !r.fez) { r.fez = 1; som('rato_passo'); poeira(r.x, ARENA.chao, 5, 40); r.saltaEm = Math.min(r.saltaEm, CR.vapor.dura + 0.2); }
    if (longe && r.t > 0.45) ratoVai(r, 'anda'); return true;
  }
  if (r.comida !== undefined && r.comida !== null && (E === 'anda' || E === 'vira')) {   // alguem sangrou ate cair: ele larga tudo e vai comer
    const lado = Math.sign(r.comida - r.x) || r.olha, alvo = nosLimites(r.comida - lado * 78), d = alvo - r.x; r.olha = lado;
    if (Math.abs(d) > 5) { andarRato(r, Math.sign(d) * doChefe(CR.vel) * 1.6, dt); return true; }
    r.comida = null; ratoVai(r, 'devora'); r.t = 0.34; r.barriga = 0; r.curou = 0; return true;
  }
  if (E === 'finta') { if (r.t >= r.avisoAte) { r.fintou = true; ratoVai(r, 'volta'); evento('rato_fingiu'); } return true; }
  if (E === 'agacha') { if (r.t >= r.preparo) { ratoVai(r, 'salta'); r.andou = 0; som('rato_bote'); } return true; }
  if (E === 'salta') {
    const x = nosLimites(r.x + r.olha * B.vel * dt), k = Math.min(1, r.andou / B.anda), parede = Math.abs(x - r.x) < 0.01; r.andou += Math.abs(x - r.x); r.x = x; r.dy = -9 * Math.sin(k * Math.PI);
    if (!parede && !r.fez && vivo && !j.pego && j.pisca <= 0 && rel > 18 && rel < 88 && j.y + j.h > ARENA.chao - B.altura) { r.fez = 1; morderNoCaminho(r, j, B, 'rato_bote_pegou'); }
    if (r.andou >= B.anda || parede) { if (!r.fez) evento('rato_bote_errou'); ratoVai(r, 'para'); r.saltaEm = sortearEntre(...B.cada) * pressa; som('rato_passo'); tremor = Math.max(tremor, 0.12); poeira(r.x + r.olha * 50, ARENA.chao, 8, 60); }
    return true;
  }
  if (E === 'para') { r.x = nosLimites(r.x + r.olha * 90 * Math.max(0, 1 - r.t / 0.3) * dt); r.mordeEm = Math.max(r.mordeEm, 0.4); if (r.t > B.para) {
      const de = centro(j) - r.x; if (vivo && !r.segundo && !j.pego && j.pisca <= 0 && r.vida < r.vidaMax * W.abaixo && Math.abs(de) > B.de * 0.8 && vaporLigado() === null && Math.random() < B.chance2) { r.olha = Math.sign(de); agachar(r, X, true); } else ratoVai(r, 'anda');
    } return true; }
  if (E === 'mergulha') {   // encolhe, pula por cima da beirada e afunda
    if (r.t > 0.32) { const k = (r.t - 0.32) / 0.5; r.dy = -70 * k + 260 * k * k; }
    if (!r.fez && r.t > 0.62) { r.fez = 1; som('rato_agua'); tremor = Math.max(tremor, 0.2); espirrar(r.x, 34, 1); }
    if (r.t > 0.86) { ratoVai(r, 'submerso'); r.nada = sortearEntre(...W.nada); r.saiX = null; r.nadaPra = nosLimites(ARENA.x0 + ARENA.x1 - r.x); }
    return true;
  }
  if (E === 'submerso') {
    if (r.saiX === null && r.t >= r.nada && vivo) { r.saiX = nosLimites(centro(j)); r.t = r.nada; som('rato_bolhas'); evento('rato_borbulhou', { x: Math.round(r.saiX) }); }
    const alvo = r.saiX === null ? r.nadaPra : r.saiX, d = alvo - r.x; r.x += Math.sign(d) * Math.min(Math.abs(d), (r.saiX === null ? 230 : 620) * dt);
    if (Math.abs(d) < 6 && r.saiX === null) r.nadaPra = nosLimites(ARENA.x0 + 92 + Math.random() * (ARENA.x1 - ARENA.x0 - 184));
    r.ondaEm = (r.ondaEm || 0) - dt; if (r.ondaEm <= 0) { r.ondaEm = r.saiX === null ? 0.26 : 0.11; onda(r.saiX === null ? r.x : r.saiX + (Math.random() - 0.5) * 70, r.saiX === null ? 20 : 38); if (r.saiX !== null) espirrar(r.saiX + (Math.random() - 0.5) * 84, 6, 0.75 + 0.4 * (r.t - r.nada) / W.aviso); }
    if (r.saiX !== null && r.t >= r.nada + W.aviso) { r.x = r.saiX; ratoVai(r, 'emerge'); r.olha = Math.sign(centro(j) - r.x) || r.olha; som('rato_agua'); som('rato_guincho'); tremor = Math.max(tremor, 0.3); espirrar(r.x, 44, 1.2); evento('rato_saiu_da_agua'); }
    return true;
  }
  if (E === 'emerge') {
    const k = Math.min(1, r.t / 0.5); r.dy = 120 * (1 - k) * (1 - k) - 150 * k * (1 - k);
    if (!r.fez && r.t > 0.06 && r.t < 0.26 && vivo && !j.pego && j.pisca <= 0 && Math.abs(centro(j) - r.x) < W.largo && j.y + j.h > ARENA.chao - 42) { r.fez = 1; r.olha = Math.sign(centro(j) - r.x) || r.olha; morderNoCaminho(r, j, W, 'rato_pegou_de_baixo'); }
    if (r.t > 0.5 && r.fez < 2) { r.fez = 2; som('rato_batida', { fraco: true }); poeira(r.x, ARENA.chao, 7, 50); espirrar(r.x, 12, 0.5); }
    if (r.t > 0.8) { r.mergulhaEm = sortearEntre(...W.cada) * pressa; r.mordeEm = Math.max(r.mordeEm, 0.5); r.agarraEm = Math.max(r.agarraEm, 0.6); r.saltaEm = Math.max(r.saltaEm, 0.6); ratoVai(r, 'anda'); }
    return true;
  }
  if (E === 'devora') {
    const C = X.come, k = Math.max(0, Math.min(1, (r.t - 0.6) / (C.dura - 0.8))), quer = k * C.parte * r.vidaMax, mais = Math.min(quer - r.curou, r.vidaMax - r.vida);
    if (quer > r.curou) { r.curou = quer; r.vida += Math.max(0, mais); }
    if (r.t > 0.5 && !(r.comeuEm > chefe.t)) { r.comeuEm = chefe.t + 0.62; som('rato_come'); jorrarSangue(r.x + r.olha * 78, ARENA.chao - 10, 5, r.olha, 0.7); }
    if (r.t > C.dura) { evento('rato_comeu', { curou: Math.round(r.curou) }); fimDoBanquete(r); } return true;
  }
  return false;
}
function fimDoBanquete(r) { r.agarraEm = 2.5; r.mordeEm = 1.4; r.saltaEm = 1.2; som('rato_guincho'); ratoVai(r, 'anda'); }

// ---------- a agua do canal mexendo ----------
function onda(x, raio) { chefe.ondas.push({ x, t: 0, raio }); }
function espirrar(x, n, f) { for (let i = 0; i < n; i++) chefe.gotas.push({ x: x + (Math.random() - 0.5) * 70 * Math.min(1, f), y: ARENA.chao + AGUA_Y, vx: (Math.random() - 0.5) * 190 * f, vy: -(130 + Math.random() * 210) * f - 60, l: 1 + Math.floor(Math.random() * 3) }); onda(x, 60 * f); }
function passoAgua(dt) {
  for (let i = chefe.ondas.length - 1; i >= 0; i--) if ((chefe.ondas[i].t += dt) > 0.7) chefe.ondas.splice(i, 1);
  for (let i = chefe.gotas.length - 1; i >= 0; i--) { const q = chefe.gotas[i]; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > ARENA.chao + AGUA_Y + 2 && q.vy > 0) chefe.gotas.splice(i, 1); }
}
function desenharAgitoNaAgua(cx, cy, r) {
  if (!chefe.ondas.length && !chefe.gotas.length && r.estado !== 'submerso') return;
  const y0 = fino(ARENA.chao + AGUA_Y - cy);
  if (r.estado === 'submerso') { const x = fino(r.x - cx), v = Math.round(Math.sin(chefe.t * 9) * 3); ctx.globalAlpha = 0.6; discoPx(ctx, x, y0 + 12, 46, 8, '#08130f'); discoPx(ctx, x - 52, y0 + 12 + v, 16, 3, '#08130f'); ctx.globalAlpha = 1; }
  for (const o of chefe.ondas) { const k = o.t / 0.7, l = Math.round(6 + o.raio * k), a = Math.round(2 + 6 * k); ctx.globalAlpha = 0.9 * (1 - k); for (const s of [-1, 1]) { px(ctx, fino(o.x - cx) - Math.round(l * 0.6), y0 + 9 + s * a, Math.round(l * 1.2), 1, '#a8d8bc'); px(ctx, fino(o.x - cx) + s * l - 3, y0 + 9 - Math.round(a / 2), 5, 1, '#7ab898'); px(ctx, fino(o.x - cx) + s * l - 3, y0 + 9 + Math.round(a / 2), 5, 1, '#7ab898'); } }
  ctx.globalAlpha = 1;
  if (r.estado === 'submerso' && r.saiX !== null) for (let i = 0; i < 9; i++) { const u = (chefe.t * 2.3 + i * 0.37) % 1, x = fino(r.saiX - cx) + Math.round((hash(i, 3, 71) - 0.5) * 84), R = 2 + Math.round(3 * u); if (u > 0.92) continue; discoPx(ctx, x, y0 + 8 - Math.round(u * 5), R, R, '#5a9a7c'); px(ctx, x - 1, y0 + 7 - Math.round(u * 5) - R + 2, 2, 1, '#d8f4e4'); }
  for (const q of chefe.gotas) px(ctx, fino(q.x - cx), fino(q.y - cy), q.l, q.l + (q.vy < 0 ? 1 : 0), q.l > 2 ? '#6aa88a' : '#b8e0cc');
}

// ---------- as poses novas ----------
function poseEsperta(r, p, chacoalha) {
  const X = esperto(), E = r.estado, t = r.t, c = p.cab; if (!X) return;
  const pe = () => { p.forma = 'pe'; p.anda = 0; c.dx = 0; c.dy = 0; c.ang = 0; };
  if (E === 'finta') { pe(); p.lean = 0.02; p.braco = 20; p.perto = 4; c.ang = 4; p.rabo = 0.3; }
  else if (E === 'agacha') { const k = suaveR(t / 0.16); p.anda = 0; p.caido = 0.66 * k; c.dy = Math.round(-4 * k); c.dx = Math.round(-5 * k); c.ang = 6 * k + chacoalha * 0.8; p.rabo = 1.6; }
  else if (E === 'salta') { const k = Math.min(1, (r.andou || 0) / X.bote.anda); p.anda = 0; p.caido = 0.3 * (1 - k); p.solta = 1 - k * 0.5; p.giro = 7 * (1 - k); c.boca = true; c.ang = 4; c.dx = 4; p.rabo = 0.5; }
  else if (E === 'para') { const k = Math.max(0, 1 - t / X.bote.para); p.bob = Math.round(5 * k); c.dy = Math.round(4 * k); c.ang = 6 * k; }
  else if (E === 'recua') { const k = r.dy ? 1 : Math.max(0, 1 - t / 0.45); p.giro = 9 * k; p.solta = 0.6 * k; c.boca = true; c.ang = -10 + chacoalha * 0.6; c.dx = -4; }
  else if (E === 'mergulha') { if (t < 0.32) { const k = suaveR(t / 0.2); p.caido = 0.4 * k; } else { const k = Math.min(1, (t - 0.32) / 0.3); p.giro = 16 - 40 * k; p.solta = 0.8; c.ang = 8; } }
  else if (E === 'emerge') { const k = Math.min(1, t / 0.5); p.giro = 30 * (1 - k); p.solta = 1 - k; c.boca = t < 0.55; c.ang = -8 * (1 - k); if (k === 1) { p.bob = Math.round(5 * Math.max(0, 1 - (t - 0.5) / 0.25)); c.dy = p.bob; } }
  else if (E === 'devora') {
    if (t < 0.14) { pe(); p.lean = 0.25; p.braco = 15; } else if (t < 0.34) { p.giro = 28 * (1 - suaveR((t - 0.14) / 0.2)); p.solta = p.giro / 28; }
    else { const k = suaveR((t - 0.34) / 0.3), m = Math.sin(t * 15); p.anda = 0; p.caido = 0.5 * k; c.dy = Math.round(9 * k + m * 2); c.dx = Math.round(2 * k + Math.sin(t * 7)); c.ang = 20 * k + m * 5; c.boca = m > 0.2; p.sangueNaBoca = true; }
  }
}
