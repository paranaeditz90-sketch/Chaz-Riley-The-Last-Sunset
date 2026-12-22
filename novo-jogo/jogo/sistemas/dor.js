// DOR: o jogador sente o machucado pela camera (pedido do LM).
// Golpe: pausa de impacto, tranco pro lado do golpe, tremida e clarao vermelho.
// Ferido: vinheta vermelha que pulsa com o coracao (mais rapido com menos vida), som do coracao, cor lavada.
// Mancando: a camera balanca a cada passo. Agarrado: tremidinha constante. Morto: tela escura com a causa.
// Numeros em dados/zumbis.json (dor).

const DOR = ZD.dor;
const dor = { pausa: 0, trancoX: 0, trancoY: 0, tremida: 0, clarao: 0, batida: 0, tBatida: 0, passoManco: 0 };

function dorGolpe(dir, forte, k) {
  k = k == null ? 1 : k;
  dor.pausa = Math.max(dor.pausa, (forte ? DOR.pausaMordida : DOR.pausaGolpe) * k);
  dor.trancoX += (dir || 0) * DOR.tranco * (forte ? 1.6 : 1) * k;
  dor.trancoY += 2 * k;
  dor.tremida = Math.max(dor.tremida, DOR.tremidaGolpe * (forte ? 1.5 : 1) * k);
  dor.clarao = Math.max(dor.clarao, DOR.claraoGolpe * (forte ? 1.4 : 1) * k);
}

// devolve true enquanto o jogo esta na pausa de impacto (o laco pula a fisica)
function passoDor(dt) {
  const j = pers[atual], s = saude[j.id];
  dor.trancoX *= Math.pow(0.0005, dt); dor.trancoY *= Math.pow(0.0005, dt);
  dor.tremida = Math.max(0, dor.tremida - dt);
  dor.clarao = Math.max(0, dor.clarao - dt * 1.6);
  dor.batida = Math.max(0, dor.batida - dt * 3);
  // coracao: com pouca vida bate alto e rapido
  if (s && s.morto <= 0 && (s.vida < DOR.vidaVinheta || s.agarrado)) {
    const f = s.agarrado ? Math.max(0.7, 1 - s.vida / DOR.vidaVinheta) : 1 - s.vida / DOR.vidaVinheta, bpm = DOR.bpmMin + (DOR.bpmMax - DOR.bpmMin) * f;
    dor.tBatida -= dt;
    if (dor.tBatida <= 0) { dor.tBatida = 60 / bpm; dor.batida = 1; som('coracao', { bpm: Math.round(bpm) }); }
  } else dor.tBatida = 0;
  // passo mancando
  if (s && temFerida(j, 'perna') && s.adrenalina <= 0 && j.noChao && Math.abs(j.vx) > 10) dor.passoManco += dt * Math.abs(j.vx) / 18;
  if (dor.pausa > 0) { dor.pausa -= dt; return true; }
  return false;
}

// quanto a camera desloca neste quadro (em px do mundo)
function deslocDor() {
  const j = pers[atual], s = saude[j.id];
  let x = dor.trancoX, y = dor.trancoY;
  if (dor.tremida > 0) { const a = 1 + dor.tremida * 6; x += (Math.random() - 0.5) * a; y += (Math.random() - 0.5) * a * 0.6; }
  if (s && s.agarrado) { x += (Math.random() - 0.5) * 2; y += (Math.random() - 0.5) * 1; }
  if (dor.passoManco > 0 && s && temFerida(j, 'perna') && s.adrenalina <= 0 && Math.abs(j.vx) > 10) {
    // cai no passo da perna ruim e levanta no da boa
    const fase = dor.passoManco % 2;
    y += fase < 1 ? Math.sin(fase * Math.PI) * DOR.balancoManco : 0;
    x += fase < 1 ? Math.sin(fase * Math.PI) * 0.6 * j.olha : 0;
  }
  return { x: Math.round(x), y: Math.round(y) };
}

// vinheta: oval em blocos de 4 px, 4 tons de vermelho escuro; mais fechada com menos vida (guardada por tamanho e nivel)
const vinCache = new Map();   // um desenho por tamanho e nivel (com um so, a luta e a vida baixa se revezavam e redesenhavam todo quadro)
function vinhetaDor(W, H, f) {
  const nivel = Math.round(f * 4), chave = W + 'x' + H + ':' + nivel;
  if (vinCache.has(chave)) return vinCache.get(chave);
  const B = 4, w = Math.ceil(W / B), h = Math.ceil(H / B), cv = novoCanvas(w, h), g = cv.getContext('2d');
  const raio = 1.05 - nivel * 0.07, tons = ['#2a0105', '#4a0308', '#6a070d', '#8a0c13'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5) / w * 2 - 1, dy = (y + 0.5) / h * 2 - 1, d = Math.sqrt(dx * dx * 0.8 + dy * dy * 1.1);
    const t = (d - raio * 0.62) / (raio * 0.5); if (t <= 0) continue;
    const k = Math.min(3, Math.floor(t * 4));
    g.globalAlpha = [0.4, 0.65, 0.85, 1][k]; g.fillStyle = tons[3 - k]; g.fillRect(x, y, 1, 1);
  }
  if (vinCache.size > 12) vinCache.clear();
  vinCache.set(chave, cv);
  return cv;
}

// por cima de tudo, na tela
function desenharDor() {
  const j = pers[atual], s = saude[j.id];
  const W = vistaL, H = vistaA;
  if (s && s.morto <= 0 && s.vida < DOR.vidaVinheta) {
    const f = 1 - s.vida / DOR.vidaVinheta;
    // cor lavada: um veu cinza por cima (o modo 'saturation' de antes obrigava o celular a reler a tela inteira todo quadro)
    ctx.globalAlpha = Math.min(0.32, DOR.lavaCor * f * 0.35);
    px(ctx, 0, 0, W, H, '#6f6a6a');
    ctx.globalAlpha = 1;
    const tr = ctx.getTransform(); ctx.setTransform(escala, 0, 0, escala, 0, 0);
    for (const e of pers) if (e.ferPos && !e.acao) { ctx.drawImage(e.sangueCv, e.ferPos[0] - PAD_VIVO, e.ferPos[1] - PAD_VIVO); e.ferPos = null; }
    ctx.setTransform(tr);
    // vinheta vermelha em pixels grandes (oval), pulsa com o coracao
    ctx.globalAlpha = Math.min(1, 0.6 + 0.4 * f + 0.35 * dor.batida * f);
    ctx.drawImage(vinhetaDor(W, H, f), 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (s && s.morto <= 0 && s.agarrado && s.agarrado.devorando) {   // derrubado: a tela vai escurecendo em vermelho
    ctx.globalAlpha = 0.6 * Math.min(1, s.agarrado.devorando.t / DADOS.zumbis.agarrao.devorarDura); px(ctx, 0, 0, W, H, '#2a0306'); ctx.globalAlpha = 1;
  }
  if (s && s.morto <= 0 && s.agarrado && !s.agarrado.devorando) {   // lutando pela vida: a borda fecha no ritmo do coracao
    ctx.globalAlpha = 0.3 + 0.35 * dor.batida; ctx.drawImage(vinhetaDor(W, H, 0.5), 0, 0, W, H); ctx.globalAlpha = 1;
  }
  if (s && s.morto <= 0 && s.enjoado > 0) {   // vomito: a vista fica esverdeada e escorrendo
    const f = Math.min(1, s.enjoado / 1.5); ctx.globalAlpha = 0.28 * f; px(ctx, 0, 0, W, H, '#6a8a1c'); ctx.globalAlpha = 0.6 * f;
    for (let i = 0; i < 9; i++) { const x = Math.round((i * 0.113 + 0.04) % 1 * W), h = Math.round(H * (0.08 + (i * 37 % 11) / 60) * (1.2 - f * 0.4)); px(ctx, x, 0, 3 + i % 3, h, '#9ab82a'); }
    ctx.globalAlpha = 1;
  }
  if (dor.clarao > 0) { ctx.globalAlpha = Math.min(0.45, dor.clarao * 0.7); px(ctx, 0, 0, W, H, '#c0141c'); ctx.globalAlpha = 1; }
  if (s && s.morto > 0) {
    const k = Math.min(1, (ZD.dano.renasceEm - s.morto) / 1.2);
    ctx.globalAlpha = 0.75 * k; px(ctx, 0, 0, W, H, '#140204'); ctx.globalAlpha = k;
    ctx.fillStyle = '#d23a3a'; ctx.font = '700 14px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const msg = s.causa === 'devorado' ? 'DEVORADO' : s.causa === 'sangrou' ? 'SANGROU ATE MORRER' : 'MORREU';
    ctx.fillText(msg, W / 2, H / 2 - 6);
    ctx.fillStyle = '#c9b8a8'; ctx.font = '400 8px system-ui,sans-serif'; ctx.fillText(j.nome + ' volta no comeco', W / 2, H / 2 + 10);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
}
function estadoDor() {
  return { pausaImpacto: dor.pausa > 0, tremendo: dor.tremida > 0, clarao: +dor.clarao.toFixed(2), coracaoBatendo: dor.tBatida > 0 };
}

// personagem morto: desenha tombado (o desenho.js chama antes e depois do sprite)
function tombarMorto(e, dx, ddy) {
  const s = saude[e.id]; if (!s || s.morto <= 0) return false;
  const ax = dx + QL / 2, ay = ddy + 62;
  ctx.save(); ctx.translate(ax, ay - 22); ctx.rotate(-e.olha * Math.PI / 2); ctx.translate(-ax, -ay + 9);   // deitado: meia grossura (23 px) acima do chao
  return true;
}
