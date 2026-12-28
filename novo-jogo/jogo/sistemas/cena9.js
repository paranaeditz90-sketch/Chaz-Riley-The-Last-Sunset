// CENA 9 (a roca, roteiro em dados/cena9.json): a chegada no sitio da mae do LM, a procura pela casa, o bilhete e o telhado.
// Usa as cores da casa do sitio (Cena 6), o andar jogavel e o botao de acao das Cenas 2 e 7, e as folhas do LM de costas e
// subindo escada que ja existiam na cutscene da 8B. A mae nunca aparece.
// O que veio da 8B muda so a encenacao, sem fala: historia.machucado >= 3 e o LM manca; amizade do Chaz com o LM < 5 e o Chaz fica longe, de costas.

{
  const b = document.getElementById('btCena9');
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena('sitio9'); });
}
const c9 = () => cena.c9 || (cena.c9 = {});
const TELHADO9 = 102, ESCADA9 = 58, GALINHEIRO9 = 196, PORTA9 = 0;
const CHAO9 = '#8a6a48';
const mancando9 = () => historia.machucado >= 3;
const chazLonge9 = () => relacaoDe('chaz', 'lm').amizade < 5;
const velocidade9 = v => v * (mancando9() ? 0.6 : 1);
// folhas da cutscene da 8B (dados.cut8b: {nome: [largura do quadro, png]}), abertas so quando a cena comeca
const folhas9 = {};
function folha9(nome) {
  if (folhas9[nome]) return folhas9[nome];
  const f = (DADOS.cut8b || {})[nome]; if (!f) return null;
  const im = new Image(), F = folhas9[nome] = { im, larg: f[0], ok: false, borda: null };
  im.onload = () => { F.ok = true; }; im.src = 'data:image/png;base64,' + f[1];
  return F;
}
const portaCarro9 = () => tocarSom('porta_pancada', { volume: 0.45, taxa: 1.5 });
function limpaZoom9() { const Z = c2().zoom; Z.z = Z.de = Z.para = 1; Z.seg = 0; }
function camera9(x, y, z, dt, rapidez) {   // a camera persegue o ponto (x do mundo, y acima do chao negativo), sem tranco
  const Z = c2().zoom, k = dt ? 1 - Math.exp(-(rapidez || 2) * dt) : 1;
  Z.seg = 0; Z.x += (x - Z.x) * k; Z.y += (y - Z.y) * k; Z.z += (z - Z.z) * k; Z.para = Z.z;
}
function olharPro9(alvoX) { for (const k of ['rilley', 'frankie', 'chaz']) { const q = cena.atores[k]; if (q && !(k === 'chaz' && c9().longe)) q.olha = alvoX < q.x ? -1 : 1; } }

// ---------- acoes do roteiro ----------
function acaoCena9(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem], C = c9(), A = cena.atores;
  const dura = () => { cena.esperando = { tipo: 'tempo', seg: p.seg || 1 }; return true; };
  const segue = () => { proximoPasso(); return true; };
  if (a === 'montar9') {
    for (const n of ['lmSobe', 'lmBack', 'lmPata']) folha9(n);
    C.t = 0; C.vistas = {}; C.longe = chazLonge9(); C.luzTv = true; C.telhado = false;
    if (A.lm) { A.lm.manca = mancando9(); A.lm.costas = true; }
    limpaZoom9();
    if (cena.id === 'quintal9') { if (C.longe && A.chaz) { A.chaz.x = 428; A.chaz.olha = 1; } if (A.rilley) A.rilley.bilhete = true; C.escada = { x: GALINHEIRO9, deitada: 0 }; }
    else C.escada = { x: GALINHEIRO9, deitada: 0 };
    return segue();
  }
  if (a === 'chegada9') { C.chega = { t: 0, seg: p.seg }; const Z = c2().zoom; Z.x = 26; Z.y = -66; Z.z = Z.para = 3.4; return dura(); }
  if (a === 'soGalinha9') { C.chega = null; C.galinha = { t: 0 }; som('galinha'); return dura(); }
  if (a === 'descem9') { C.galinha = null; C.descem = { t: 0, n: 0 }; portaCarro9(); return dura(); }
  if (a === 'entrar9' && at) { C.entra = true; comecarJog7(at); c2().jog.de = -110; return true; }
  if (a === 'procurar9' && at) { C.busca = p; comecarJog7(at); c2().jog.de = 14; return true; }
  if (a === 'naPorta9') {
    const r = A.rilley; if (r) { r.oculto = false; r.x = 318; r.alvoX = 350; r.olha = 1; }
    if (A.lm) { A.lm.olha = 1; A.lm.bilhete = true; }
    som('passo', { personagem: 'rilley' }); return dura();
  }
  if (a === 'dobrar9') { C.dobra = { t: 0, n: 0 }; if (A.lm) A.lm.olha = 1; return dura(); }
  if (a === 'perto9' && at) { C.dobra = null; C.foco = { x: at.x - 8, y: -22, z: 2 }; som('ofegar_cachorro_grande'); return dura(); }
  if (a === 'larga9') { C.foco = null; C.larga = { t: 0, fase: 0 }; return dura(); }
  if (a === 'telhado9' && at) { C.sobe = { fase: 0, t: 0, dist: 0, q: 0 }; som('porta_range', {}); cena.esperando = { tipo: 'subida9' }; return true; }
  if (a === 'turma9') { C.foco = { x: 64, y: -72, z: 1 }; olharPro9(-40); return dura(); }
  if (a === 'estrada9') { C.foco = null; limpaZoom9(); C.estrada = { t: 0, seg: p.seg || 14 }; som('galo'); return dura(); }
  return false;
}

// ---------- passo ----------
function passoCena9(dt) {
  const C = cena.c9; if (!C || C.t === undefined) return;
  C.t += dt;
  const A = cena.atores, lm = A.lm, J = c2().jog;
  if (J && J.quem === 'lm') J.velMax = C.olhando || C.leitura ? 0 : mancando9() ? 34 : undefined;
  if (cena.def.cenario === 'casa9') { passoCasa9(dt, C, lm); return; }
  const E = C.chega;
  if (E) {   // a lampada, o sitio abrindo, o carro chegando; o LM pula com ele andando
    const antes = E.t; E.t += dt; const k = suave((E.t - 1.4) / 4.2);
    camera9(26 + (200 - 26) * k, -66 + 6 * k, 3.4 - 2.4 * k);
    if (antes < 1.2 && E.t >= 1.2) som('vida_carro');
    if (lm && antes < 5.3 && E.t >= 5.3) { lm.oculto = false; lm.x = carroX9(C) - 34; portaCarro9(); som('passo', { personagem: 'lm' }); lm.pulo = 0.22; }
    if (lm && !lm.oculto) andar7(lm, 262, 95, dt), passosDe9(lm);
  }
  const G = C.galinha;
  if (G) { G.t += dt; camera9(150, -30, 1.9, dt, 1.6); if (!G.fez && G.t > 1.7) { G.fez = true; som('galinha'); } }
  const D = C.descem;
  if (D) {
    camera9(200, -60, 1, dt, 2.4); D.t += dt;
    const ordem = ['rilley', 'frankie', 'chaz'];
    while (D.n < 3 && D.t > 0.25 + D.n * 0.45) { const k = ordem[D.n++], q = A[k]; if (!q || historia.mortos.indexOf(k) >= 0) continue; q.oculto = false; som('passo', { personagem: k }); if (k === 'chaz' && C.longe) { q.x = 446; q.olha = 1; } else q.alvoX = { rilley: 272, frankie: 311, chaz: 350 }[k]; }
  }
  if (C.entra && J && !dialogo.ativo) {
    camera9(200, -60, 1, dt, 2.4);
    if (lm.x > 330) { lm.x = 330; lm.vel = Math.min(0, lm.vel); }
    const perto = Math.abs(lm.x - PORTA9) < 26;
    porAcao7(perto ? { texto: 'Entrar', fazer: () => { C.entra = false; som('porta_range', {}); C.portaAberta = true; pararJog7(); proximoPasso(); } } : null);
    dica7(perto ? '' : J.andou ? '' : 'Procura ela');
  }
  C.tilt = (C.tilt || 0) + ((C.telhado || (C.sobe && C.sobe.fase >= 4) ? 28 : 0) - (C.tilt || 0)) * Math.min(1, dt * 2);   // a camera sobe com ele
  if (C.sobe) passoTelhado9(dt, C, lm);
  else if (C.foco && !C.estrada) camera9(C.foco.x, C.foco.y, C.foco.z, dt, 2);
  if (C.telhado && lm && lm.fixo) lm.fixo[1] = Math.floor(C.t / 0.28) % 10;
  const R = C.estrada;
  if (R) {
    const antes = R.t; R.t += dt;
    if (antes < 5 && R.t >= 5) som('ofegar_cachorro_grande');
    if (antes < 9.5 && R.t >= 9.5) tocarSom('galinha', { volume: 0.4 });
    if (antes < 11.5 && R.t >= 11.5) tocarSom('choro_lm', { volume: 0.7 });
  }
}
function passosDe9(q) { if (q.anim !== 'andar') return; if (q.quadro !== q.quadro9 && (q.quadro === 1 || q.quadro === 5)) som('passo', { personagem: q.id }); q.quadro9 = q.quadro; }
function anda9(q, alvo, vel, dt) { const fim = andar7(q, alvo, velocidade9(vel), dt); passosDe9(q); return fim; }

// passa pelos tres, pega a escada do galinheiro, volta, encosta na casa, sobe e senta
function passoTelhado9(dt, C, lm) {
  const S = C.sobe, L = C.escada; S.t += dt; lm.controlado = true;
  const vai = f => { S.fase = f; S.t = 0; };
  if (S.fase < 4) { olharPro9(lm.x); camera9(Math.max(60, Math.min(230, lm.x + 20)), -52, 1.45, dt, 1.8); }
  if (S.fase === 0) { if (anda9(lm, GALINHEIRO9 - 20, 66, dt)) { lm.olha = 1; vai(1); } }
  else if (S.fase === 1) {   // tira a escada da parede do galinheiro
    lm.arma = 'bracos'; const k = suave(S.t / 0.7); lm.bracos = { perto: [10 + 4 * k, 30 - 7 * k], longe: [15, 32 - 7 * k] }; L.deitada = k;
    if (!S.fez) { S.fez = true; som('degrau'); tocarSom('galinha', { volume: 0.9 }); }
    if (S.t > 0.8) { lm.olha = -1; S.fez = false; vai(2); }
  } else if (S.fase === 2) {   // volta com ela no ombro
    lm.bracos = { perto: [10, 22], longe: [16, 24] };
    const fim = anda9(lm, ESCADA9 + 22, 54, dt); L.x = lm.x - 6;
    if (fim) vai(3);
  } else if (S.fase === 3) {
    const k = suave(S.t / 0.8); L.deitada = 1 - k; L.x = (lm.x - 6) + (ESCADA9 - lm.x + 6) * k; lm.olha = -1; lm.bracos = { perto: [10, 22 + 8 * k], longe: [15, 24 + 8 * k] };
    if (!S.fez && S.t > 0.72) { S.fez = true; som('escada_encosta'); }
    if (S.t > 1.15) { lm.arma = false; vai(4); }
  } else if (S.fase === 4) {
    camera9(ESCADA9, lm.dy - 34, 1.55, dt, 2.2); olharPro9(ESCADA9);
    if (Math.abs(lm.x - ESCADA9) > 1.5 && !S.nela) { anda9(lm, ESCADA9, 46, dt); return; }
    S.nela = true; lm.x = ESCADA9; lm.anim = 'parado';
    const ritmo = mancando9() ? 0.62 : 0.42, n = Math.floor(S.dist / 9), manca = mancando9() && n === 6 && (S.susto = (S.susto || 0) + dt) < 0.7;   // machucado: escorrega um degrau e respira
    if (manca) { if (!S.gemeu) { S.gemeu = true; som('grito_dor_cachorro_grande'); som('degrau'); } S.escorrega = Math.sin(Math.min(1, S.susto / 0.7) * Math.PI) * 4; }
    else { S.escorrega = 0; S.dist += 9 / ritmo * dt; }
    if (Math.floor(S.dist / 9) !== S.q) { S.q = Math.floor(S.dist / 9); som('degrau'); }
    lm.dy = -Math.min(TELHADO9, S.dist) + (S.escorrega || 0);
    if (S.dist >= TELHADO9) { lm.dy = -TELHADO9; C.telhado = true; som('telha'); vai(5); }
  } else if (S.fase === 5) {
    camera9(20, -TELHADO9 - 6, 1.4, dt, 2);
    if (anda9(lm, -34, 40, dt)) { lm.olha = 1; vai(6); }
  } else if (S.fase === 6) {
    camera9(10, -TELHADO9 - 10, 1.5, dt, 1.4);
    if (S.t > 0.5 && !lm.fixo) { lm.fixo = ['lmEstrelas', 0]; som('telha'); som('sacar_longa'); }
    if (S.t > 3) { C.sobe = null; lm.controlado = false; proximoPasso(); }
  }
}

// ---------- a procura ----------
const REAGE9 = {   // t = segundos da reacao: sons e o que muda na casa
  retrato: [[0.1, 'pano'], [1, 'choro_lm']],
  tv: [[0.45, 'tv_desliga']],
  cama: [[0.4, 'pano'], [1.1, 'ofegar_cachorro_grande']],
  armario: [[0.2, 'armario_range'], [1.7, 'choro_lm']],
  prato: [[0.3, 'pano'], [0.9, 'ofegar_cachorro_grande'], [2.1, 'pano']]
};
function passoCasa9(dt, C, lm) {
  const cfg = cena.def.casa9, J = c2().jog, O = C.olhando, B = C.leitura;
  if (lm.x > cfg.largura - 26) { lm.x = cfg.largura - 26; lm.vel = Math.min(0, lm.vel); }
  if (O) {
    const antes = O.t; O.t += dt;
    for (const [t, s] of REAGE9[O.id] || []) if (antes < t && O.t >= t) som(s);
    if (O.id === 'tv' && antes < 0.45 && O.t >= 0.45) { C.luzTv = false; somAmbiente(cena.def.somAmbiente.filter(a => a.som !== 'amb_chiado_tv')); }
    if (antes < 0.7 && O.t >= 0.7) mudarEmocao('lm', O.emocao, 'cena');
    const k = suave(Math.min(O.t / 0.4, (O.seg - O.t) / 0.4)); C.tocando = k;
    lm.arma = k > 0.05 ? 'bracos' : false; lm.bracos = { perto: [6 + 15 * k, 17 + 8 * k], longe: [10 + 13 * k, 18 + 9 * k] };   // sem passar na frente da cara
    camera9(O.x + (O.id === 'cama' ? 6 : 0), -46, 1.35, dt, 2.4);
    if (O.t >= O.seg) { C.olhando = null; lm.arma = false; mudarEmocao('lm', 'neutro', 'cena'); }
    porAcao7(null); return;
  }
  if (B) {
    B.t += dt; camera9(lm.x + 6, -46, 1.5, dt, 1.6);
    porAcao7(B.t > 2.2 ? { texto: 'Baixar o bilhete', fazer: () => { C.leitura = null; som('papel_abre'); evento('cena_leu_bilhete', { olhou: Object.keys(C.vistas).length }); const vai = C.busca.pronto; C.busca = null; pararJog7(); irPraRotulo(vai); } } : null);
    return;
  }
  if (C.busca && J && !dialogo.ativo) {
    camera9(lm.x, -53, 1, dt, 2.4);
    const c = cfg.coisas.filter(q => !C.vistas[q.id] && Math.abs(q.x - lm.x) < 20).sort((m, n) => Math.abs(m.x - lm.x) - Math.abs(n.x - lm.x))[0];
    porAcao7(c ? { texto: c.texto, fazer: () => {
      C.vistas[c.id] = true; lm.vel = 0; lm.olha = c.x >= lm.x - 2 ? 1 : -1; evento('cena_olhou', { o: c.id });
      if (c.id === 'bilhete') { C.leitura = { t: 0, linhas: linhasDoBilhete(C.busca) }; som('papel_abre'); dica7(''); } else C.olhando = { id: c.id, t: 0, x: c.x, seg: c.seg, emocao: c.emocao };
    } } : null);
    dica7(J.andou || C.t > 6 ? '' : 'Olha a casa');
    return;
  }
  const D = C.dobra;
  if (D) {
    const antes = D.t; D.t += dt;
    DOBRAS9.forEach(d => { if (antes < d && D.t >= d) { D.n++; som('papel_dobra'); evento('cena_dobrou', { vezes: D.n }); } });
    for (const t of [6.5, 7.2, 7.9]) if (antes < t && D.t >= t) som('papel_teima');
    if (antes < 8.3 && D.t >= 8.3) som('choro_lm');
    return;
  }
  if (C.foco) { camera9(C.foco.x, C.foco.y, C.foco.z, dt, 2); return; }
  const G = C.larga;
  if (G) {   // deixa o bilhete na mesa, passa por Rilley e sai; Rilley chega perto e pega
    G.t += dt; const r = cena.atores.rilley; camera9(396, -46, 1.3, dt, 1.6); lm.controlado = true;
    if (G.fase === 0 && anda9(lm, 412, 52, dt)) { G.fase = 1; G.t1 = 0; }
    else if (G.fase === 1) { G.t1 += dt; if (G.t1 > 0.25 && lm.bilhete) { lm.bilhete = false; C.naMesa = true; som('papel_teima'); } if (G.t1 > 0.8) G.fase = 2; }
    else if (G.fase === 2) {
      anda9(lm, 250, 58, dt);
      if (r && lm.x < r.x - 16) { r.controlado = true; r.olha = 1; if (anda9(r, 392, 50, dt) && C.naMesa) { C.naMesa = false; r.bilhete = true; som('papel_teima'); } }
      else if (r) r.olha = lm.x > r.x ? 1 : -1;
    }
    return;
  }
  if (lm.bilhete) camera9(420, -46, 1.25, dt, 2);
}

// ---------- desenho: coisas de papel ----------
const DOBRAS9 = [0.9, 2.3, 3.5, 4.5, 5.3];   // em que segundo cada dobra fecha
const TAM9 = [[196, 116], [98, 116], [98, 58], [49, 58], [49, 29], [25, 29]];
function folhaDePapel9(x, y, w, h, n) {
  x = Math.round(x); y = Math.round(y); w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  px(ctx, x + 3, y + 4, w, h, 'rgba(0,0,0,.4)');
  for (let i = Math.min(4, n); i > 0; i--) { px(ctx, x + i, y + i, w, h, '#1b1310'); px(ctx, x + i, y + i, w - 1, h - 1, i % 2 ? '#c9bd9c' : '#e0d6b8'); }   // as camadas dobradas
  px(ctx, x - 1, y - 1, w + 2, h + 2, '#1b1310'); px(ctx, x, y, w, h, '#f2ead2'); px(ctx, x, y, w, 1, '#fffaf0'); px(ctx, x, y + h - 2, w, 2, '#d2c6a4');
}
function patas9(cx, cy, w, h, treme) {   // as patas dele, uma de cada lado do papel, em primeiro plano
  const F = folha9('lmPata'), z = 3.4, pw = 14 * z, ph = 9 * z;
  for (const l of [-1, 1]) {
    const x = Math.round(cx + l * (w / 2 + (w > 150 ? 12 : w > 60 ? 6 : 13))), y = Math.round(cy + Math.min(h * 0.36, 40) + (treme || 0) * l);
    for (let i = 0; i < 60; i++) { const yy = y + 10 + i * 2; if (yy > vistaA) break; const xx = x + Math.round(l * i * 0.55); px(ctx, xx - 15, yy, 30, 2, '#17101a'); px(ctx, xx - 13, yy, 26, 2, '#3b2a2f'); px(ctx, xx + (l > 0 ? 5 : -13), yy, 8, 2, '#2c1f25'); }
    if (F && F.ok) { ctx.save(); ctx.translate(x, y); if (l > 0) ctx.scale(-1, 1); ctx.drawImage(F.im, 0, 0, 14, 9, -pw / 2, -ph / 2, pw, ph); ctx.restore(); }
  }
}
function bilheteGrande9(linhas, t) {
  ctx.globalAlpha = 0.74 * Math.min(1, t / 0.4); px(ctx, 0, 0, vistaL, vistaA, '#0c0810'); ctx.globalAlpha = 1;
  const k = suave(t / 0.5), [w, h] = TAM9[0], cx = Math.round(vistaL / 2), cy = Math.round(vistaA * 0.47 + (1 - k) * vistaA + Math.sin(t * 1.3) * 0.8);
  folhaDePapel9(cx - w / 2, cy - h / 2, w, h, 0); textoBilhete9(linhas, cx, cy, w, h); patas9(cx, cy, w, h, 0);
}
function textoBilhete9(linhas, cx, cy, w, h) {
  for (let i = 1; i < 6; i++) px(ctx, Math.round(cx - w / 2 + 6), Math.round(cy - h / 2 + i * h / 6), w - 12, 1, '#d8dcd8');
  px(ctx, Math.round(cx - w / 2 + 12), Math.round(cy - h / 2), 1, h, '#e0a8a0');
  ctx.save(); ctx.fillStyle = '#26397a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let tam = 19; ctx.font = tam + 'px Jersey10,ui-monospace,monospace';
  const maior = Math.max(...linhas.map(l => (ctx.measureText(l) || {}).width || 100)); if (maior > w - 26) { tam *= (w - 26) / maior; ctx.font = tam + 'px Jersey10,ui-monospace,monospace'; }
  linhas.forEach((l, i) => { ctx.save(); ctx.translate(cx - w / 2 + 17, cy + (i - 1) * h * 0.27); ctx.rotate([-0.012, 0.008, -0.016][i % 3]); ctx.fillText(l, 0, 0); ctx.restore(); });
  ctx.restore();
}
function dobrando9(D, linhas) {
  px(ctx, 0, 0, vistaL, vistaA, 'rgba(12,8,16,.8)');
  const n = Math.min(D.n, 5), prox = DOBRAS9[n], cx = Math.round(vistaL / 2), cy = Math.round(vistaA * 0.45), [w, h] = TAM9[n];
  const teima = n === 5 && D.t > 6.3 ? Math.sin(D.t * 46) * (Math.sin((D.t - 6.3) * 4.4) > 0 ? 1.6 : 0.3) : 0;
  const k = prox !== undefined ? suave((D.t - (prox - 0.65)) / 0.65) : 0;   // a metade que esta virando
  if (k <= 0) { folhaDePapel9(cx - w / 2 + teima, cy - h / 2, w, h, n); if (!n) textoBilhete9(linhas, cx, cy, w, h); patas9(cx, cy, w, h, teima); return; }
  const deLado = n % 2 === 0, [w2, h2] = TAM9[n + 1], abre = Math.cos(k * Math.PI);   // 1 aberta, -1 fechada por cima
  const dx = deLado ? w / 4 * (1 - k) : 0, dy = deLado ? 0 : h / 4 * (1 - k);          // o papel volta pro meio enquanto fecha
  const x0 = cx - w2 / 2 - dx, y0 = cy - h2 / 2 - dy;
  folhaDePapel9(x0, y0, w2, h2, n);
  if (!n) { ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w2, h2); ctx.clip(); textoBilhete9(linhas, x0 + w / 2, cy, w, h); ctx.restore(); }
  const tam = Math.max(2, Math.abs(abre) * (deLado ? w2 : h2)), cor = abre > 0 ? '#e4dabc' : '#d8cca8';
  const X = deLado ? (abre > 0 ? x0 + w2 : x0 + w2 - tam) : x0, Y = deLado ? y0 : (abre > 0 ? y0 + h2 : y0 + h2 - tam), LW = deLado ? tam : w2, LH = deLado ? h2 : tam;
  px(ctx, Math.round(X) - 1, Math.round(Y) - 1, Math.round(LW) + 2, Math.round(LH) + 2, '#1b1310'); px(ctx, Math.round(X), Math.round(Y), Math.round(LW), Math.round(LH), cor);
  patas9(cx, cy, w + (w2 - w) * k, h + (h2 - h) * k, 0);
}
function papelNaPata9(a, ox, chaoY) {
  if (!a.bilhete || a.oculto) return;
  const x = Math.round(ox + a.x + a.olha * 15), y = Math.round(chaoY + a.dy - 25), g = a.id === 'lm' && !cena.c9.larga && !(cena.falando && cena.falando.quem === 'lm') && cena.def.passos[cena.i].acao !== 'perto9';
  px(ctx, x - 5, y - 5, g ? 13 : 8, g ? 10 : 8, '#1b1310'); px(ctx, x - 4, y - 4, g ? 11 : 6, g ? 8 : 6, '#f2ead2'); if (g) for (let i = 0; i < 3; i++) px(ctx, x - 2, y - 3 + i * 2, 7, 1, '#7a88b8'); else px(ctx, x - 1, y - 4, 1, 6, '#c9bd9c');
}
// quem esta em cena, com a escopeta atravessada nas costas do LM
function atores9(ox, chaoY) {
  for (const a of atoresEmOrdem()) {
    if (a.id === 'lm' && a.costas && !a.oculto && !a.fixo) desenharArmaPeca(ctx, 'escopeta', ox + a.x - a.olha * 17, chaoY + a.dy - 50, -a.olha, { ang: -52 });
    desenharAtor(a, ox + a.x, chaoY); papelNaPata9(a, ox, chaoY);
  }
}
function barras9(k) { const h = Math.round(vistaA * 0.085 * suave(k)); if (h > 0) { px(ctx, 0, 0, vistaL, h, '#000000'); px(ctx, 0, vistaA - h, vistaL, h + 1, '#000000'); } }

// ---------- o sitio por fora ----------
const NOITE9 = ['#1a2044', '#2a2c5a', '#463f70', '#74527e', '#ac6a7c', '#dc926e'], MANHA9 = ['#3a4a7a', '#5a5e8e', '#8a6c94', '#c07c80', '#e8966a', '#f8b868'], DIA9 = ['#5a7ab0', '#7a92ba', '#a8a4b8', '#dcb49c', '#f8c888', '#ffe0a0'];
function ceu9(hz, k) {
  const de = k < 1 ? NOITE9 : MANHA9, pra = k < 1 ? MANHA9 : DIA9, u = k < 1 ? k : k - 1, n = de.length;
  for (let i = 0; i < n; i++) {
    const y0 = Math.floor(hz * i / n), y1 = Math.floor(hz * (i + 1) / n), cor = misturar(de[i], pra[i], u); px(ctx, 0, y0, vistaL, y1 - y0 + 1, cor);
    if (i < n - 1) { const c2_ = misturar(de[i + 1], pra[i + 1], u); for (let y = y1 - 3; y < y1; y++) for (let x = y & 1; x < vistaL; x += y === y1 - 1 ? 2 : 4) px(ctx, x, y, 1, 1, c2_); }
  }
  if (k < 0.7) for (let i = 0; i < 34; i++) { ctx.globalAlpha = (0.7 - k) * (0.6 + 0.4 * Math.sin(cena.t * 2 + i)); px(ctx, Math.floor(hash(i, 1, 90) * vistaL), Math.floor(hash(i, 2, 90) * hz * 0.5), 1, 1, '#e8e0f0'); } ctx.globalAlpha = 1;
}
function carroX9(C) { const x = cena.def.sitio9.carro, E = C.chega; if (!E) return x; const k = Math.max(0, Math.min(1, (E.t - 1.6) / 4.6)); return x + 330 * (1 - k) * (1 - k); }
function escada9(ox, chaoY, L) {   // 0 em pe, 1 deitada no ombro
  const k = L.deitada, n = 104, a = (1 - k) * Math.PI / 2, base = k * 23, dx = Math.cos(a), dy = Math.sin(a), meio = k * 50;
  for (let i = 0; i <= n; i++) for (const l of [-6, 6]) px(ctx, Math.round(ox + L.x + (i - meio) * dx + l * dy), Math.round(chaoY - base - i * dy + l * 0.7 * dx), 2, 2, i % 9 < 1 ? '#a87a48' : '#8a6238');
  for (let i = 7; i < n; i += 9) for (let l = -5; l <= 5; l++) px(ctx, Math.round(ox + L.x + (i - meio) * dx + l * dy), Math.round(chaoY - base - i * dy + l * 0.7 * dx), 2, 2, '#b88a54');
}
function galinha9(x, y, i, para) {
  const g = imgs.galinha; if (!g) return;
  const t = cena.t + i * 1.7, c = (t * 0.45) % 3, q = para ? Math.floor(t * 1.5) % 2 : c < 1 ? Math.floor(t * 2) % 2 : c < 2 ? 2 + Math.floor(t * 5) % 2 : 4 + Math.floor(t * 6) % 2;
  const d = para ? 0 : (c > 2 ? (c - 2) * 12 : 0) * (i % 2 ? 1 : -1); ctx.save(); ctx.translate(fino(x + d), y - 30); if (i % 2) ctx.scale(-1, 1); ctx.drawImage(g, q * 32, 0, 32, 32, -16, 0, 32, 32); ctx.restore();   // a folha espelhada do jogo e cortada em 52 px, nao serve pra ela
}
function desenharSitio9() {
  const C = c9(), cfg = cena.def.sitio9, W = vistaL, H = vistaA;
  if (C.estrada) { desenharEstrada9(C.estrada); return; }
  const lm = cena.atores.lm, dia = Math.min(1, cfg.dia + (C.t || 0) * 0.006);
  const camX = camera7(-150, 490, C.chega ? 200 : c2().jog || C.sobe ? lm.x + 40 : C.galinha ? 180 : cena.id === 'quintal9' ? 60 : 230), ox = -camX, chaoY = topoDoLugar(176) + 158 + Math.round(C.tilt || 0), X = x => ox + x;
  luzComecar(misturar('#7e84b4', '#d8c8c0', dia));
  ceu9(chaoY - 30, dia);
  const sol = Math.round(W * 0.86), sy = chaoY - 34 - Math.round(dia * 8);
  if (dia > 0.3) { ctx.globalAlpha = Math.min(1, (dia - 0.3) * 3); discoPx(ctx, sol, sy, 10, 10, '#ffe8a0'); ctx.globalAlpha = 1; }
  const longe = misturar('#2c3050', '#5a5a68', dia), perto = misturar('#243040', '#4a5a48', dia);
  for (let x = 0; x < W; x++) { const a = x + camX * 0.15, b = x + camX * 0.35; px(ctx, x, chaoY - 48 - Math.round(Math.sin(a * 0.017) * 13 + Math.sin(a * 0.05) * 4), 1, 60, longe); px(ctx, x, chaoY - 32 - Math.round(Math.sin(b * 0.03) * 7 + Math.sin(b * 0.11) * 3), 1, 40, perto); }
  px(ctx, 0, chaoY - 12, W, H - chaoY + 12, CHAO9); px(ctx, 0, chaoY - 12, W, 1, '#a88a60'); px(ctx, 0, chaoY, W, 1, '#7a5a3c');
  for (let i = 0; i < 150; i++) { const x = X(Math.floor(hash(i, 1, 67) * 800) - 240), y = chaoY - 9 + Math.floor(hash(i, 2, 67) * 100); if (x > -4 && x < W) { px(ctx, x, y, 2 + i % 2, 1, i % 3 ? '#6a7a3a' : '#a89070'); if (i % 4 === 0) px(ctx, x + 1, y - 2, 1, 2, '#7a8a44'); } }
  // a estrada de terra saindo pela direita, a cerca remendada e uma arvore
  for (let i = 0; i < 9; i++) px(ctx, X(250 - i * 5), chaoY + 1 + i, 600, 1, i % 4 === 3 ? '#8a6c4a' : '#a08058');
  const tr = X(-118); px(ctx, tr, chaoY - 62, 9, 54, '#4a3424'); px(ctx, tr + 6, chaoY - 62, 3, 54, '#36261c');
  for (const [a, b, w, h, cor] of [[4, -92, 38, 24, '#2e4430'], [-16, -78, 24, 17, '#34502f'], [24, -76, 24, 16, '#2a3e2c'], [0, -100, 24, 13, '#46653a']]) discoPx(ctx, tr + a, chaoY + b, w, h, cor);
  for (let x = -146; x < 486; x += 16) { if (x > -132 && x < 62) continue; const torto = Math.round(hash(x, 3, 67) * 3); px(ctx, X(x), chaoY - 30 + torto, 3, 21 - torto, '#6a4a30'); }
  px(ctx, X(62), chaoY - 26, 424, 2, '#7a5a3a'); px(ctx, X(62), chaoY - 18, 424, 2, '#7a5a3a'); px(ctx, X(276), chaoY - 28, 18, 14, '#5a6a72'); px(ctx, X(278), chaoY - 26, 14, 1, '#8a9aa2');
  const r = (x, y, w, h, cor) => px(ctx, X(x), chaoY - y, w, h, cor);
  galinheiro9(r); if (C.escada && C.escada.x === GALINHEIRO9 && !(C.sobe && C.sobe.fase > 0)) escada9(ox, chaoY, C.escada);
  casaFora9(r, X, chaoY, C);
  r(72, 13, 13, 13, '#7a828c'); r(71, 14, 15, 2, '#a8b0ba'); r(73, 17, 11, 1, '#5a626c');   // o balde
  desenharCarroV(Math.round(X(carroX9(C))), chaoY, -1, COR_CARRO, -carroX9(C) / 10);
  if (C.chega && C.chega.t < 6) for (let i = 0; i < 7; i++) { const k = (C.t * 0.9 + i / 7) % 1; ctx.globalAlpha = (1 - k) * 0.3; discoPx(ctx, X(carroX9(C)) + 66 + k * 44, chaoY - 3 - k * 14, 4 + k * 9, 3 + k * 6, '#c8a880'); } ctx.globalAlpha = 1;
  const naMao = C.sobe && C.sobe.fase > 0 && C.sobe.fase < 4;   // carregada, a escada passa na frente de todo mundo
  if (!naMao && C.escada.x !== GALINHEIRO9) escada9(ox, chaoY, C.escada);
  galinha9(X(150), chaoY + 3, 0, !!C.galinha); galinha9(X(226), chaoY + 6, 1); galinha9(X(262), chaoY - 2, 2);
  cena.vidaOrigem = { ox, chaoY };
  const S = C.sobe, nela = S && S.fase === 4 && S.nela, F = folha9('lmSobe');
  if (nela) lm.oculto = true;
  atores9(ox, chaoY); if (naMao) escada9(ox, chaoY, C.escada);
  if (nela) {   // subindo, de costas, com a escopeta atravessada
    lm.oculto = false; const x = Math.round(X(lm.x)), y = Math.round(chaoY + lm.dy);
    if (F && F.ok) ctx.drawImage(F.im, (S.q % 4) * 68, 0, 68, 82, x - 34, y - 73, 68, 82);
    desenharArmaPeca(ctx, 'escopeta', x + 21, y - 33, 1, { ang: -26 });
  }
  if (lm && lm.fixo) desenharArmaPeca(ctx, 'escopeta', X(lm.x) + 31, chaoY + lm.dy - 13, 1, { ang: -4 });   // no colo
  for (let i = 0; i < 7; i++) { const x = ((cena.t * (3 + i) + i * 110) % (W + 140)) - 70; ctx.globalAlpha = 0.17; px(ctx, Math.round(x), chaoY - 14 + i * 4, 64, 3, '#f0e8ff'); } ctx.globalAlpha = 1;
  luzPonto(sol, sy, 130, '#ffc070', 5, 0.8 * Math.max(0.2, dia));
  const pisca = 1 - 0.06 * Math.abs(Math.sin(cena.t * 9) * Math.sin(cena.t * 2.3));   // a lampada da varanda
  luzPonto(X(26), chaoY - 62, Math.round(96 * pisca), misturar('#ffd890', '#e8d0b0', dia), 6, 0.9); brilhoPonto(X(26), chaoY - 66, 13, '#ffe0a0', 0.6, 4);
  luzAplicar(0.35);
  aplicarZoom(X, chaoY);
  const E = C.chega; barras9(E ? Math.min(1, E.t < 6 ? 1 : (E.seg - E.t) / 1.2) : S ? Math.min(1, S.t + S.fase) : cena.id === 'quintal9' ? 1 : 0);
  cena.luzDoLugar = dia < 0.5 ? 'quase amanhecendo: a lampada da varanda acesa' : 'amanhecer no sitio';
}
function galinheiro9(r) {
  r(200, 58, 66, 58, '#6a4a30'); for (let i = 0; i < 9; i++) r(200 + i * 8, 58, 1, 58, '#54391f'); r(200, 30, 66, 2, '#8a6238');
  r(208, 52, 34, 20, '#241a18'); for (let i = 0; i <= 8; i++) r(208 + i * 4, 52, 1, 20, '#8a8e88'); for (let i = 0; i <= 5; i++) r(208, 52 - i * 4, 34, 1, '#8a8e88'); r(207, 53, 36, 1, '#a87a48'); r(207, 32, 36, 1, '#a87a48');
  r(246, 24, 14, 24, '#1c1412'); r(245, 25, 16, 1, '#a87a48'); r(238, 3, 20, 3, '#8a6238');
  r(194, 66, 78, 8, '#8a4a32'); r(197, 69, 72, 4, '#a05a3c'); for (let x = 196; x < 270; x += 7) r(x, 64, 3, 5, '#74382a');
}
function casaFora9(r, X, chaoY, C) {   // as mesmas cores e as mesmas partes da casa da Cena 6, na altura de quem entra nela
  const T = TELHADO9;
  r(-126, 88, 180, 88, '#c8a882'); r(-126, 88, 180, 3, '#8a6a4a'); r(-126, 14, 180, 14, '#a8744e'); r(-126, 15, 180, 1, '#8a5a3c');
  for (let i = 0; i < 40; i++) r(-122 + Math.floor(hash(i, 4, 67) * 168), 18 + Math.floor(hash(i, 5, 67) * 62), 5, 2, '#b89470');
  r(-96, 62, 36, 32, '#4a3424'); r(-93, 59, 30, 26, '#2a2430'); r(-91, 57, 26, 22, misturar('#c89050', '#5a5060', 0.35)); r(-79, 59, 2, 26, '#4a3424'); r(-93, 47, 30, 2, '#4a3424'); r(-93, 59, 8, 24, '#d8c8b8'); r(-71, 59, 8, 24, '#d8c8b8'); r(-98, 29, 40, 3, '#8a6a4a');
  for (let i = 0; i < 5; i++) { r(-94 + i * 7, 34, 5, 5, '#a05a3c'); r(-93 + i * 7, 39, 3, 5, i % 2 ? '#c85a6a' : '#5a8a4a'); }   // latas com flor na janela
  r(-17, 77, 34, 77, '#5a3c24'); r(-14, 74, 28, 74, C.portaAberta || cena.id === 'quintal9' ? '#2a1c1a' : '#6e4a2c');
  if (!(C.portaAberta || cena.id === 'quintal9')) { r(-10, 68, 9, 26, '#5f3f26'); r(2, 68, 9, 26, '#5f3f26'); r(-10, 36, 21, 28, '#5f3f26'); r(9, 38, 2, 4, '#e0c27a'); } else { r(-14, 74, 6, 74, '#6e4a2c'); }
  r(-20, 3, 40, 3, '#8a7a6a');
  r(24, 74, 4, 3, '#3a2a20'); r(23, 71, 6, 2, '#3a2a20'); r(24, 69, 4, 5, '#fff2c0'); r(25, 64, 2, 1, '#ffe08a');   // a lampada
  for (let i = 0; i < 2; i++) { const a = cena.t * (3.1 + i) + i * 2; r(26 + Math.round(Math.sin(a) * 7), 67 + Math.round(Math.cos(a * 1.7) * 5), 1, 1, '#f8e8c0'); }   // mariposa
  r(-46, 84, 3, 84, '#7a5232'); r(43, 84, 3, 84, '#7a5232');
  r(-136, T - 6, 200, 10, '#8a4a32'); r(-130, T, 188, 7, '#a05a3c'); r(-130, T, 188, 1, '#c07a54'); for (let x = -134; x < 62; x += 7) { r(x, T - 7, 3, 7, '#74382a'); r(x + 3, T - 1, 3, 5, '#b46a48'); }
}

// ---------- a casa por dentro: sala, quarto, cozinha ----------
function desenharCasa9() {
  const C = c9(), cfg = cena.def.casa9, W = vistaL, H = vistaA, Hc = 108, L = cfg.largura, lm = cena.atores.lm;
  const chaoY = topoDoLugar(130) + 114, camX = camera7(0, L, C.larga || lm.bilhete ? 410 : lm.x + lm.olha * 24), ox = -camX, X = x => ox + x, r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor);
  const O = C.olhando, V = C.vistas || {};
  luzComecar('#8c8794');
  px(ctx, 0, 0, W, H, '#1a1216');
  // paredes, rodape e chao de tabua
  r(0, Hc, 172, Hc, '#d2b48c'); r(0, 38, 172, 38, '#7c9a88'); r(0, 39, 172, 2, '#5a7466');
  r(178, Hc, 148, Hc, '#a8b8c4'); r(178, 38, 148, 38, '#8898a8'); r(178, 39, 148, 2, '#6a7888');
  r(332, Hc, L - 332, Hc, '#e0d2b0'); r(332, 60, L - 332, 60, '#dfe6e2'); for (let x = 332; x < L; x += 9) r(x, 60, 1, 60, '#c2ccc8'); for (let y = 60; y > 0; y -= 9) r(332, y, L - 332, 1, '#c2ccc8'); r(332, 62, L - 332, 2, '#a05a3c');
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i, 1, 93) * (L - 8)); if ((x > 168 && x < 180) || (x > 322 && x < 334)) continue; r(x, 66 + Math.floor(hash(i, 2, 93) * 38), 4, 1, 'rgba(70,40,30,.16)'); }
  px(ctx, X(0), chaoY - 3, L, 3, '#4a3226'); px(ctx, X(0), chaoY, L, H - chaoY, '#7e553a');
  for (let y = 0; y < H - chaoY; y += 7) { px(ctx, X(0), chaoY + y, L, 1, '#64402c'); for (let x = (y % 14) * 3; x < L; x += 52) px(ctx, X(x), chaoY + y, 1, 7, '#64402c'); }
  cena.vidaOrigem = { ox, chaoY };
  sala9(r, C, O, V); quarto9(r, O, V); cozinha9(r, C, O, V);
  // forro, telha por cima e as paredes cortadas com o vao da porta
  r(-6, Hc + 6, L + 12, 6, '#5a3c28'); r(-6, Hc + 20, L + 12, 14, '#8a4a32'); for (let x = -4; x < L; x += 8) r(x, Hc + 20, 3, 14, '#74382a');
  r(-6, Hc, 6, Hc, '#8a6a4a'); r(L, Hc, 6, Hc, '#8a6a4a');
  for (const x of [172, 326]) { r(x, Hc, 6, Hc - 76, '#8a6a4a'); r(x - 1, 78, 8, 3, '#5a3c24'); r(x, 76, 6, 76, '#6e5844'); r(x + 5, 76, 1, 76, '#4a3628'); }
  atores9(ox, chaoY);
  // luz da manha entrando pelas janelas, a TV e a lampada da cozinha
  for (const [x, w, f] of [[52, 34, 1], [214, 30, 0.8], [426, 34, 1]]) { luzRet(X(x), chaoY - 82, w, 30, '#ffe8c8', 2); luzFeixe(X(x), chaoY - 82, w, 88, 34, '#ecc8a0', 3); brilhoFeixe(X(x), chaoY - 82, w, 84, 34, '#ffd8a0', 0.1 * f, 3); poeiraLuz(X(x) + 8, chaoY - 78, 52, 74, 12, '#ffe8c0', cena.t, x); }
  luzRet(X(4), chaoY - 74, 30, 74, '#f0d0b0', 3); luzPonto(X(26), chaoY - 4, 60, '#e8c8a8', 4, 0.5);
  if (C.luzTv) { const p = 0.7 + 0.3 * Math.abs(Math.sin(cena.t * 23) * Math.sin(cena.t * 7)); luzPonto(X(154), chaoY - 36, Math.round(62 * p), '#c0d0f0', 4, 0.9); brilhoPonto(X(154), chaoY - 38, 16, '#b8c8ff', 0.24 * p, 3); }
  luzPonto(X(396), chaoY - 78, 78, '#ffe4b8', 5, 1); brilhoPonto(X(396), chaoY - 88, 8, '#ffe8c0', 0.4, 3);
  if (lm && !lm.oculto) luzPonto(X(lm.x), chaoY - 34, 46, '#cfc4bc', 3, 1);
  luzAplicar(0.5);
  aplicarZoom(X, chaoY);
  const bil = cena.def.passos.find(p => p.bilhete), linhas = bil ? linhasDoBilhete(bil) : [];
  if (C.leitura) bilheteGrande9(C.leitura.linhas, C.leitura.t);
  if (C.dobra) dobrando9(C.dobra, linhas);
  barras9(C.busca || C.leitura ? 0 : 1);
  cena.luzDoLugar = 'a casa quieta, com a luz da manha entrando pelas janelas';
}
function janela9(r, x, w, cor) {   // vidro com o amanhecer, cortina e peitoril
  r(x - 3, 85, w + 6, 36, '#5a3c24'); r(x, 82, w, 30, '#f0b888'); r(x, 72, w, 10, '#e8c8a0'); r(x, 60, w, 8, '#6a7a58'); r(x + w / 2 - 1, 82, 2, 30, '#5a3c24'); r(x, 67, w, 1, '#5a3c24');
  const v = Math.round(Math.sin(cena.t * 0.9 + x) * 1.2); r(x - 5, 87, w + 10, 2, '#3a2a20'); r(x - 4, 85, 8 + v, 33, cor); r(x + w - 4 - v, 85, 8 + v, 33, cor); for (let i = 0; i < 3; i++) { r(x - 2 + i * 3, 85, 1, 32, 'rgba(60,30,30,.2)'); r(x + w - 2 + i * 2, 85, 1, 32, 'rgba(60,30,30,.2)'); }
}
function sala9(r, C, O, V) {
  r(4, 77, 32, 77, '#5a3c24'); r(7, 74, 26, 74, '#f0c898'); r(7, 40, 26, 14, '#8a9a68'); r(7, 26, 26, 26, '#a88058'); r(28, 74, 5, 74, '#6e4a2c');   // a porta da frente aberta
  janela9(r, 52, 34, '#c86a5a');
  // foto do LM na parede, e uma mais velha do lado, so a moldura marcada: a mae nao aparece
  const torta = O && O.id === 'retrato' && O.t > 0.5 && O.t < 1.6 ? 1 : 0;
  r(94, 92 + torta, 22, 26, '#5a3a22'); r(96, 90 + torta, 18, 22, '#e8dcc0'); r(97, 89 + torta, 16, 20, '#9ab8b0');
  const im = imgs.lmParado;
  if (im) { const p = cena.vidaOrigem; if (p) ctx.drawImage(im, 12, 2, 32, 40, p.ox + 97, p.chaoY - 89 - torta, 16, 20); }
  // sofa com a manta de croche
  r(62, 34, 66, 34, '#6a3a34'); r(64, 32, 62, 18, '#8a4e44'); r(58, 24, 8, 24, '#7a443c'); r(124, 24, 8, 24, '#7a443c'); r(66, 16, 58, 8, '#9a5a4e'); r(94, 16, 1, 8, '#6a3a34'); r(60, 3, 4, 3, '#2a1a16'); r(126, 3, 4, 3, '#2a1a16');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) r(72 + i * 5, 34 - j * 5, 5, 5, ['#e8c878', '#c86a5a', '#7aa0a8', '#f0e4cc'][(i + j) % 4]);
  // a TV fora do ar numa mesinha
  r(138, 20, 34, 3, '#7a5232'); r(140, 17, 3, 17, '#5a3c24'); r(167, 17, 3, 17, '#5a3c24'); r(139, 50, 31, 30, '#2a2428'); r(141, 48, 23, 24, '#10121a'); r(166, 44, 2, 2, '#c8a060'); r(166, 38, 2, 2, '#8a8a8a'); r(150, 60, 1, 10, '#6a6a72'); r(158, 62, 1, 12, '#6a6a72'); r(143, 62, 6, 1, '#6a6a72');
  if (C.luzTv) { const f = Math.floor(cena.t * 16); for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const h = hash(x + f * 13, y + f * 7, 5); r(141 + x * 2 - (x === 11 ? 1 : 0), 48 - y * 2, 2, 2, h > 0.66 ? '#d8e0f0' : h > 0.33 ? '#7a84a0' : '#2c3248'); } }
  else r(143, 46, 6, 1, '#3a4258');
}
function quarto9(r, O, V) {
  janela9(r, 214, 30, '#e0d0a8');
  // cama feita, colcha de retalho, travesseiro liso; o chinelo do lado
  r(192, 46, 5, 46, '#5a3c24'); r(260, 30, 5, 30, '#5a3c24'); r(197, 24, 64, 14, '#e8e0d0'); r(199, 31, 18, 8, '#ffffff'); r(199, 25, 18, 2, '#c8ccd4'); r(218, 28, 43, 18, '#b85a5a');
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) r(219 + i * 6, 27 - j * 6, 5, 5, ['#e0b060', '#6a94a4', '#c86a5a', '#e8dcc0', '#7a9a6a'][(i * 2 + j) % 5]);
  if (O && O.id === 'cama') { const k = cena.c9.tocando || 0; r(206, 31, 8, Math.round(3 * k), '#d8dce4'); }
  r(197, 9, 63, 4, '#5a3c24'); r(268, 3, 7, 3, '#c86a8a'); r(277, 3, 7, 3, '#c86a8a'); r(269, 4, 4, 1, '#e8a0b8'); r(278, 4, 4, 1, '#e8a0b8');
  // guarda-roupa: roupa dela de um lado, um cabide vazio do outro
  const ab = V.armario ? (O && O.id === 'armario' ? suave((O.t - 0.2) / 0.7) : 1) : 0;
  r(276, 86, 40, 86, '#5a3820'); r(278, 84, 36, 80, '#7a5232');
  if (ab > 0) {
    r(279, 82, 34, 74, '#241814'); r(279, 76, 34, 1, '#a8a8a8'); for (let i = 0; i < 4; i++) { r(281 + i * 4, 75, 4, 34 - i % 2 * 5, ['#8a5a7a', '#c8a878', '#5a7a8a', '#b86a5a'][i]); r(281 + i * 4, 75, 1, 32, 'rgba(0,0,0,.25)'); }
    const b = O && O.id === 'armario' ? Math.round(Math.sin(O.t * 7) * 3 * Math.max(0, 1 - O.t / 2.6)) : 0;   // o cabide vazio balanca
    r(306, 76, 1, 3, '#d8d8d8'); for (let i = 0; i < 6; i++) { r(306 - i + b * (i > 2 ? 1 : 0), 73 - Math.floor(i / 2), 1, 1, '#e0c890'); r(306 + i + b * (i > 2 ? 1 : 0), 73 - Math.floor(i / 2), 1, 1, '#e0c890'); } r(300 + b, 70, 13, 1, '#e0c890');
  }
  const w = Math.round(18 * (1 - ab * 0.8)); r(278 - Math.round(ab * 5), 84, w, 80, '#8a6040'); r(278 - Math.round(ab * 5) + w - 1, 84, 1, 80, '#5a3820'); r(314 - w + Math.round(ab * 5), 84, w, 80, '#8a6040'); r(314 - w + Math.round(ab * 5), 84, 1, 80, '#5a3820');
  if (!ab) { r(293, 46, 1, 6, '#e0c27a'); r(298, 46, 1, 6, '#e0c27a'); }
}
function cozinha9(r, C, O, V) {
  janela9(r, 426, 34, '#8ab0a0');
  // fogao de lenha com a chaleira, prateleira de lata
  r(428, 34, 38, 34, '#a05a3c'); r(426, 36, 42, 4, '#c8c0b0'); r(434, 22, 14, 14, '#1c1210'); r(436, 12, 10, 3, '#5a2418'); r(438, 13, 3, 1, '#c86030'); r(452, 44, 11, 8, '#3a4a6a'); r(455, 47, 5, 3, '#3a4a6a'); r(463, 42, 3, 2, '#3a4a6a'); r(453, 43, 3, 1, '#7a90b8');
  r(342, 84, 30, 3, '#7a5232'); for (let i = 0; i < 4; i++) { r(344 + i * 7, 93 - i, 6, 9 - i, ['#c85a4a', '#d8a850', '#5a8a7a', '#c8c0b0'][i]); r(344 + i * 7, 94 - i, 6, 1, '#f0e8d8'); }
  // mesa com toalha e o prato coberto
  r(370, 32, 54, 4, '#f0e4d0'); for (let i = 0; i < 9; i++) { r(370 + i * 6, 32, 3, 4, '#d86a5a'); r(370 + i * 6, 28, 5, 3 + i % 2, '#f0e4d0'); } r(374, 28, 3, 28, '#6a4630'); r(417, 28, 3, 28, '#6a4630');
  const k = O && O.id === 'prato' ? suave(Math.min((O.t - 0.3) / 0.5, (O.seg - 0.2 - O.t) / 0.5)) : 0, s = Math.round(k * 13);
  r(383, 34, 28, 2, '#e8ecf0'); r(386, 32, 22, 1, '#a8b0b8');
  if (k > 0) { r(388, 43, 18, 9, '#c88a4a'); r(388, 43, 18, 3, '#8a4a2a'); r(388, 38, 18, 1, '#f0d8a8'); r(400, 43, 6, 9, '#e8c078'); }   // o bolo, com uma fatia ja cortada
  r(385 + Math.round(k * 5), 45 + s, 24, 4, '#f4f0e8'); r(383 + Math.round(k * 5), 41 + s, 28, 7 - Math.round(k * 2), '#e4e0dc'); for (let i = 0; i < 5; i++) r(384 + i * 6 + Math.round(k * 5), 40 + s, 3, 1, '#7a9ad0'); r(395 + Math.round(k * 5), 46 + s, 4, 2, '#f4f0e8');
  if (C.naMesa) { r(413, 36, 8, 5, '#1b1310'); r(414, 35, 6, 3, '#f2ead2'); }
  r(396, 108, 1, 16, '#3a2a20'); r(391, 93, 11, 4, '#8a9a78'); r(394, 89, 5, 3, '#fff2c8');
  // geladeira antiga, arredondada, com o bilhete no ima
  r(470, 80, 30, 80, '#6a8a8a'); r(471, 82, 28, 80, '#9ac0ba'); r(471, 82, 28, 2, '#d0ece4'); r(471, 54, 28, 1, '#5a7a7a'); r(473, 72, 2, 12, '#e8ecec'); r(473, 48, 2, 14, '#e8ecec'); r(472, 3, 4, 3, '#2a2a2a'); r(494, 3, 4, 3, '#2a2a2a'); r(492, 81, 5, 78, '#84aaa6');
  if (!V.bilhete) { r(479, 73, 13, 13, '#1b1310'); r(480, 72, 11, 11, '#f8f0d4'); for (let i = 0; i < 4; i++) r(482, 69 - i * 2, 7 - i % 2 * 2, 1, '#6a78b0'); r(484, 73, 3, 3, '#e04a3a'); }
}

// ---------- o fim: por tras dele, na altura do olho, e a estrada vazia ----------
function desenharEstrada9(R) {
  const W = vistaL, H = vistaA, k = suave(R.t / (R.seg - 1.5)), t = R.t, hz = Math.round(H * (0.5 - 0.03 * k)), vx = Math.round(W * (0.66 - 0.05 * k)), dia = 0.72 + k * 0.75;
  ceu9(hz, dia);
  // nuvens compridas, o sol saindo atras do morro
  for (let i = 0; i < 9; i++) { const y = Math.round(hz * (0.16 + hash(i, 2, 95) * 0.62)), l = 40 + hash(i, 3, 95) * 90, x = ((hash(i, 1, 95) * W * 1.3 + t * (1 + i % 3)) % (W + 160)) - 120; ctx.globalAlpha = 0.5; px(ctx, Math.round(x), y, Math.round(l), 2, '#ffd0a8'); px(ctx, Math.round(x + 9), y - 2, Math.round(l * 0.6), 2, '#f8b8a0'); px(ctx, Math.round(x + 16), y + 2, Math.round(l * 0.5), 1, '#c88a98'); } ctx.globalAlpha = 1;
  const sy = hz + 8 - Math.round(k * 24);
  for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.1 + i * 0.035; discoPx(ctx, vx + 10, sy, 74 - i * 13, 62 - i * 11, '#ffd890'); } ctx.globalAlpha = 1; discoPx(ctx, vx + 10, sy, 11, 11, '#fff0b8');
  if (t > 3) for (let i = 0; i < 5; i++) { const x = W * 0.12 + (t - 3) * 11 + i * 9 - (i % 2) * 4, y = hz * 0.34 + (i % 3) * 5 - (t - 3) * 1.2, b = Math.floor(t * 5 + i) % 2; px(ctx, Math.round(x), Math.round(y), 1, 1, '#3a3048'); px(ctx, Math.round(x) - 2, Math.round(y) - b, 2, 1, '#3a3048'); px(ctx, Math.round(x) + 1, Math.round(y) - b, 2, 1, '#3a3048'); }
  for (let x = 0; x < W; x++) { px(ctx, x, hz - Math.round(9 + Math.sin(x * 0.021 + 1) * 8 + Math.sin(x * 0.06) * 3), 1, 24, '#7a6480'); px(ctx, x, hz - Math.round(3 + Math.sin(x * 0.035 + 4) * 4 + Math.sin(x * 0.13) * 1.5), 1, 12, '#5a5a5c'); }
  // o campo e a estrada de terra, em perspectiva: serpenteia ate sumir no morro
  const F = H - hz, meio = u => vx + Math.sin(u * 5.2 + 0.4) * 34 * u * (1 - u * 0.55) + (W * 0.6 - vx) * u * u, larg = u => 1.5 + 46 * Math.pow(u, 1.35);
  for (let y = 0; y < F; y++) {
    const u = y / F, z = 1 / (u + 0.03), faixa_ = Math.floor(z * 2.2) % 2, c = misturar(faixa_ ? '#8a8450' : '#7a7a48', faixa_ ? '#5a6a38' : '#4e5e32', u); px(ctx, 0, hz + y, W, 1, c);
    const m = meio(u), l = larg(u); px(ctx, Math.round(m - l), hz + y, Math.round(l * 2), 1, misturar('#e8b888', '#a07a54', u)); px(ctx, Math.round(m - l * 0.62), hz + y, Math.max(1, Math.round(l * 0.3)), 1, misturar('#c89870', '#84603f', u)); px(ctx, Math.round(m + l * 0.34), hz + y, Math.max(1, Math.round(l * 0.3)), 1, misturar('#c89870', '#84603f', u));
  }
  for (let i = 0; i < 90; i++) { const u = Math.pow(hash(i, 1, 96), 1.6) * 0.95 + 0.04, x = hash(i, 2, 96) * W; if (Math.abs(x - meio(u)) < larg(u) + 3) continue; const h = 1 + Math.round(u * 5); px(ctx, Math.round(x + Math.sin(t * 1.6 + i) * u), Math.round(hz + u * F) - h, 1, h, i % 3 ? '#93945a' : '#3e4e2c'); }
  for (let i = 0; i < 13; i++) {   // arvores do pasto, com a sombra vindo pro nosso lado
    const u = 0.03 + Math.pow(hash(i, 5, 96), 2) * 0.34, x = Math.round(hash(i, 6, 96) * W), y = Math.round(hz + u * F), a = 5 + u * 62; if (Math.abs(x - meio(u)) < larg(u) + a) continue;
    ctx.globalAlpha = 0.35; discoPx(ctx, x - Math.sign(vx - x) * a * 0.5, y + a * 0.16, a * 0.9, Math.max(1, a * 0.14), '#3a4428'); ctx.globalAlpha = 1;
    px(ctx, x - Math.ceil(a * 0.06), Math.round(y - a * 0.7), Math.max(1, Math.round(a * 0.13)), Math.round(a * 0.7), '#4a3428');
    discoPx(ctx, x, y - a, a * 0.62, a * 0.42, '#47522f'); discoPx(ctx, x + Math.sign(vx - x) * a * 0.12, y - a * 1.12, a * 0.44, a * 0.24, '#7c7a42');
  }
  for (let i = 0; i < 12; i++) { const u = 0.95 * Math.pow(0.74, i), y = Math.round(hz + u * F), h = Math.max(1, Math.round(38 * u)), w = Math.max(1, Math.round(4 * u)); for (const l of [-1, 1]) { const x = Math.round(meio(u) + l * (larg(u) + 14 * u + 1)); px(ctx, x, y - h, w, h, '#4a3428'); if (u > 0.1) px(ctx, x + w - 1, y - h, 1, h, '#e0a070'); } }
  for (let i = 0; i < 11; i++) { const u = 0.95 * Math.pow(0.74, i), v = u * 0.74; for (const l of [-1, 1]) { const xa = meio(u) + l * (larg(u) + 14 * u + 1), xb = meio(v) + l * (larg(v) + 14 * v + 1); for (const a of [0.85, 0.45]) { const ya = hz + u * F - 38 * u * a, yb = hz + v * F - 38 * v * a, n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya)))); for (let q = 0; q <= n; q++) px(ctx, Math.round(xa + (xb - xa) * q / n), Math.round(ya + (yb - ya) * q / n), 1, 1, '#5a4030'); } } }
  for (let i = 0; i < 7; i++) { const x = ((t * (2 + i * 0.6) + i * 90) % (W + 200)) - 100, y = hz + 3 + i * 5; ctx.globalAlpha = 0.2 * (1.2 - k * 0.6); px(ctx, Math.round(x), y, 90 + i * 8, 3, '#ffe4d0'); } ctx.globalAlpha = 1;
  // primeiro plano: a cumeeira de telha, ele sentado de costas, a escopeta atravessada no colo
  const z = 3.1 - 2.1 * k, lx = W * (0.3 + 0.06 * k), base = H * (0.99 - 0.13 * k), B = folha9('lmBack');
  ctx.save(); ctx.translate(Math.round(lx), Math.round(base)); ctx.scale(z, z);
  const esq = -Math.ceil(lx / z) - 8, dir = Math.ceil((W - lx) / z) + 8, fundo = Math.ceil((H - base) / z) + 6;
  const respira = Math.sin(t * 1.9) > 0.2 ? 1 : 0;
  desenharArmaPeca(ctx, 'escopeta', 37, -9, 1, { ang: -5 });
  if (B && B.ok) {
    if (!B.borda && B.im.width) { const c = novoCanvas(49, B.im.height), g = c.getContext('2d'); g.drawImage(B.im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffb070'; g.fillRect(0, 0, 49, 99); B.borda = c; }
    const sobra = B.im.height - 49;   // a orelha do Rilley e mais alta
    if (B.borda) { ctx.globalAlpha = 0.85; ctx.drawImage(B.borda, -23, -47 - sobra + respira); ctx.globalAlpha = 1; }   // o sol na beirada do pelo
    ctx.drawImage(B.im, 0, 0, 49, 32 + sobra, -24, -46 - sobra + respira, 49, 32 + sobra); ctx.drawImage(B.im, 0, 32 + sobra, 49, 17, -24, -14, 49, 17);
  }
  px(ctx, esq, 0, dir - esq, fundo, '#7e4430'); px(ctx, esq, -1, dir - esq, 1, '#f0a878'); px(ctx, esq, 0, dir - esq, 3, '#a8603f'); px(ctx, esq, 3, dir - esq, 1, '#4e261e');
  for (let l = 0; l * 10 + 4 < fundo; l++) for (let x = Math.floor(esq / 10) * 10 + (l % 2) * 5; x < dir; x += 10) { px(ctx, x, 4 + l * 10, 7, 9, l % 2 ? '#8c4c35' : '#94523a'); px(ctx, x, 4 + l * 10, 2, 9, '#b06a4a'); px(ctx, x + 7, 4 + l * 10, 3, 10, '#5a2c22'); px(ctx, x, 12 + l * 10, 7, 1, '#5a2c22'); }
  ctx.restore();
  ctx.globalAlpha = 0.1 + 0.06 * k; px(ctx, 0, 0, W, H, '#ffb060'); ctx.globalAlpha = 1;
  barras9(1);
  cena.luzDoLugar = 'o sol saindo no fim da estrada, vista por tras do LM no telhado';
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena9(est) {
  const C = cena.c9; if (!C) return;
  est.roca = { mancando: mancando9(), chazLonge: !!C.longe, olhou: Object.keys(C.vistas || {}), lendoBilhete: !!C.leitura, dobras: C.dobra ? C.dobra.n : undefined, noTelhado: !!C.telhado, plano: C.estrada ? 'por tras do LM, a estrada' : C.dobra ? 'as patas dobrando o bilhete' : 'de lado' };
  if (cena.c7 && cena.c7.acao) est.botaoDeAcao = cena.c7.acao.texto;
}
