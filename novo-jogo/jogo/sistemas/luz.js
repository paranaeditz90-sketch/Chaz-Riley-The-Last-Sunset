// LUZ: luz, sombra e efeitos das cenas, tudo em degraus de pixel (sem borrao).
// Como funciona: cada cenario (sistemas/cenarios.js) chama luzComecar(ambiente), declara as fontes de luz
// (lampada, sol, janela...) e desenha o lugar. No fim, luzAplicar() multiplica o "mapa de luz" por cima
// (escurece onde nao tem luz, tinge com a cor da luz) e soma o "brilho" (raios de luz no ar, halo, poeira).
// Os personagens ganham sombra no pe e luz na borda do lado de onde vem a luz.
// Cores e posicoes de cada lugar ficam em dados/cenas.json, campo "luz" de cada cena.

const LUZ = { fontes: [], ambiente: '#ffffff', borda: null };
let luzCv = null, luzG = null, brilhoCv = null, brilhoG = null, vinhetaCv = null, vinhetaChave = '';

function corRGB(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function corHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function misturar(a, b, k) { const A = corRGB(a), B = corRGB(b); return corHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }

// pinta um disco/elipse em linhas de pixel (borda em degrau, sem antialias)
function discoPx(c, cx, cy, rx, ry, cor) {
  cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(0, Math.round(rx)); ry = Math.max(0, Math.round(ry));
  if (!rx || !ry) return;
  c.fillStyle = cor;
  for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry))); c.fillRect(cx - w, cy + dy, w * 2 + 1, 1); }
}
// trapezio (cone de luz): topo em (cx, y0) com meia-largura a, base em y1 com meia-largura b
function conePx(c, cx, y0, y1, a, b, cor) {
  c.fillStyle = cor;
  const h = Math.max(1, y1 - y0);
  for (let y = 0; y < h; y++) { const w = Math.round(a + (b - a) * y / h); c.fillRect(Math.round(cx - w), Math.round(y0 + y), w * 2 + 1, 1); }
}

// ---------- mapa de luz (multiplica) e brilho (soma) ----------
function luzComecar(ambiente, borda) {
  const w = vistaL, h = vistaA;
  if (!luzCv || luzCv.width !== w || luzCv.height !== h) {
    luzCv = novoCanvas(w, h); luzG = luzCv.getContext('2d');
    brilhoCv = novoCanvas(w, h); brilhoG = brilhoCv.getContext('2d');
    luzG.imageSmoothingEnabled = false; brilhoG.imageSmoothingEnabled = false;
  }
  LUZ.fontes = []; LUZ.brilhou = false; LUZ.ambiente = ambiente || '#ffffff'; LUZ.borda = borda || null;
  luzG.globalCompositeOperation = 'source-over'; luzG.fillStyle = LUZ.ambiente; luzG.fillRect(0, 0, w, h);
  brilhoG.globalCompositeOperation = 'source-over'; brilhoG.clearRect(0, 0, w, h);
  luzG.globalCompositeOperation = 'lighten';    // luzes que se cruzam ficam com a mais forte
  brilhoG.globalCompositeOperation = 'lighter';
}
// fonte de luz redonda em degraus: o meio tem a cor, cada anel pra fora chega mais perto do ambiente
// (x, y em pixel de tela). achatar < 1 deixa a luz mais larga que alta (poca no chao)
// a cor sobe devagar nos aneis de fora e forte no miolo (k ao quadrado), pra nao virar um "alvo" de aneis iguais
function luzPonto(x, y, raio, cor, passos, achatar, borda) {
  passos = passos || 5; achatar = achatar || 1;
  for (let i = 0; i < passos; i++) {
    const k = Math.pow((i + 1) / passos, 1.8), r = raio * (1 - i / passos);
    discoPx(luzG, x, y, r, r * achatar, misturar(LUZ.ambiente, cor, k));
  }
  LUZ.fontes.push({ x, y, raio, cor: borda || cor });
}
// recorta a luz e o brilho num retangulo (a luz de um comodo nao vaza pela laje nem pela parede)
function luzRecorte(x, y, w, h) {
  for (const g of [luzG, brilhoG]) { g.save(); g.beginPath(); g.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.clip(); }
}
function luzSemRecorte() { luzG.restore(); brilhoG.restore(); }
// pinta a luz de uma area por cima de tudo (ceu la fora, janela clara, um comodo inteiro com outra luz de base)
function luzPintar(x, y, w, h, cor) {
  luzG.globalCompositeOperation = 'source-over'; luzG.fillStyle = cor;
  luzG.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  luzG.globalCompositeOperation = 'lighten';
}
// feixe de luz no mapa (paralelogramo: de (x0,y0) com largura w, desce h linhas andando dx pro lado)
function luzFeixe(x0, y0, w, h, dx, cor, passos) {
  passos = passos || 3;
  for (let i = 0; i < passos; i++) {
    const enc = i * w / (passos * 2.2);
    luzG.fillStyle = misturar(LUZ.ambiente, cor, (i + 1) / passos);
    for (let y = 0; y < h; y++) luzG.fillRect(Math.round(x0 + enc + dx * y / h), Math.round(y0 + y), Math.max(1, Math.round(w - enc * 2)), 1);
  }
}
// retangulo de luz (mancha de janela, porta aberta), com degraus pra dentro
function luzRet(x, y, w, h, cor, passos) {
  passos = passos || 3;
  for (let i = 0; i < passos; i++) {
    const k = (i + 1) / passos, m = i * 2;
    luzG.fillStyle = misturar(LUZ.ambiente, cor, k);
    luzG.fillRect(Math.round(x + m), Math.round(y + m), Math.max(0, Math.round(w - 2 * m)), Math.max(0, Math.round(h - 2 * m)));
  }
}
// raio de luz no ar (cone que sai da lampada), somado por cima: forca 0..1 de cada degrau
function brilhoCone(cx, y0, y1, a, b, cor, forca, passos) {
  LUZ.brilhou = true;
  passos = passos || 3;
  for (let i = 0; i < passos; i++) {
    const k = 1 - i / passos;
    brilhoG.globalAlpha = forca / passos;
    conePx(brilhoG, cx, y0, y1, a * k + 0.5, b * k + 0.5, cor);
  }
  brilhoG.globalAlpha = 1;
}
// feixe inclinado (luz de janela entrando de lado): paralelogramo de (x0,y0,w) ate deslocar dx em h linhas
function brilhoFeixe(x0, y0, w, h, dx, cor, forca, passos) {
  LUZ.brilhou = true;
  passos = passos || 3;
  for (let i = 0; i < passos; i++) {
    const enc = i * w / (passos * 2.2);
    brilhoG.globalAlpha = forca / passos; brilhoG.fillStyle = cor;
    for (let y = 0; y < h; y++) brilhoG.fillRect(Math.round(x0 + enc + dx * y / h), Math.round(y0 + y), Math.max(1, Math.round(w - enc * 2)), 1);
  }
  brilhoG.globalAlpha = 1;
}
function brilhoPonto(x, y, raio, cor, forca, passos) {
  LUZ.brilhou = true;
  passos = passos || 3;
  for (let i = 0; i < passos; i++) { brilhoG.globalAlpha = forca / passos; discoPx(brilhoG, x, y, raio * (1 - i / passos), raio * (1 - i / passos), cor); }
  brilhoG.globalAlpha = 1;
}
// poeirinha flutuando dentro de uma area de luz (deterministico: nao guarda nada)
function poeiraLuz(x, y, w, h, n, cor, t, semente) {
  LUZ.brilhou = true;
  brilhoG.fillStyle = cor;
  for (let i = 0; i < n; i++) {
    const vx = (hash(i, semente, 1) - 0.5) * 4, vy = 1.5 + hash(i, semente, 2) * 3;
    const px0 = hash(i, semente, 3) * w + vx * t + Math.sin(t * 0.7 + i) * 3, py0 = hash(i, semente, 4) * h + vy * t;
    const xx = ((px0 % w) + w) % w, yy = ((py0 % h) + h) % h;
    const vida = (Math.sin(t * (0.8 + hash(i, semente, 5)) + i * 2.1) + 1) / 2;
    if (vida < 0.35) continue;
    brilhoG.globalAlpha = 0.18 + 0.5 * vida;
    brilhoG.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1);
  }
  brilhoG.globalAlpha = 1;
}

// junta tudo por cima do que foi desenhado
function luzAplicar(vinheta) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(luzCv, 0, 0);
  if (LUZ.brilhou) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(brilhoCv, 0, 0); }   // sem brilho nenhum, nao passa a folha vazia pela tela toda
  ctx.globalCompositeOperation = 'source-over';
  if (vinheta !== false) desenharVinheta(vinheta || 0.5);
  ctx.restore();
}
// vinheta em degraus nos cantos (fica guardada ate mudar o tamanho da tela)
function desenharVinheta(forca) {
  const w = vistaL, h = vistaA, chave = w + 'x' + h;
  if (vinhetaChave !== chave) {
    vinhetaChave = chave; vinhetaCv = novoCanvas(w, h);
    const g = vinhetaCv.getContext('2d');
    const degraus = 8;
    for (let i = 0; i < degraus; i++) {
      const k = i / degraus, mx = Math.round(w * (0.5 - 0.5 * (0.62 + 0.38 * (1 - k)))), my = Math.round(h * (0.5 - 0.5 * (0.5 + 0.5 * (1 - k))));
      g.fillStyle = 'rgba(12,8,22,0.045)';
      // tudo menos uma elipse no meio: pinta linha por linha fora da elipse
      const rx = w / 2 - mx, ry = h / 2 - my;
      for (let y = 0; y < h; y++) {
        const dy = (y - h / 2) / ry;
        if (Math.abs(dy) >= 1) { g.fillRect(0, y, w, 1); continue; }
        const hw = Math.round(rx * Math.sqrt(1 - dy * dy));
        g.fillRect(0, y, Math.round(w / 2 - hw), 1); g.fillRect(Math.round(w / 2 + hw), y, w, 1);
      }
    }
  }
  ctx.globalAlpha = Math.min(1, forca * 2); ctx.drawImage(vinhetaCv, 0, 0); ctx.globalAlpha = 1;
}

// ---------- personagens: sombra no pe e luz na borda ----------
function sombraPe(sx, pes, larg, forca) {
  ctx.globalAlpha = forca === undefined ? 0.32 : forca;
  discoPx(ctx, sx, pes, larg / 2, 2, '#140c1c');
  discoPx(ctx, sx, pes, larg / 2 - 4, 1, '#140c1c');
  ctx.globalAlpha = 1;
}
// mascara da borda: pixels do sprite que tem vazio do lado da luz (lado -1 esquerda, 1 direita) e em cima
const cacheBorda = {};
function folhaBorda(img, chave, lado, cor) {
  const k = chave + '|' + lado + '|' + cor;
  if (cacheBorda[k]) return cacheBorda[k];
  const w = img.width, h = img.height;
  const src = novoCanvas(w, h), sg = src.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0);   // so pra ler: fora da placa de video, senao o celular para e espera ela
  const lido = sg.getImageData(0, 0, w, h);
  const out = novoCanvas(w, h), og = out.getContext('2d'), od = og.createImageData(w, h);
  if (!lido || !od) return null;   // sem leitura de pixel (ex.: teste sem navegador): sem borda
  const o = od.data;
  const d = lido.data;
  const [r, g, b] = corRGB(cor);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    if (d[i + 3] < 128) continue;
    const v = x + lado, ladoVazio = v < 0 || v >= w || d[i + lado * 4 + 3] < 128, cimaVazio = y === 0 || d[i - w * 4 + 3] < 128;
    // nao vaza pra fora do quadro (cada quadro tem QL de largura)
    if (ladoVazio && ((x + lado) % QL === (lado > 0 ? 0 : QL - 1))) continue;
    if (!ladoVazio && !cimaVazio) continue;
    o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = ladoVazio ? 200 : 110;
  }
  og.putImageData(od, 0, 0);
  return (cacheBorda[k] = out);
}
// qual luz bate mais forte nesse ponto (pra saber de que lado fica a borda clara)
function luzMaisForte(sx, sy) {
  let melhor = null, nota = 0;
  for (const f of LUZ.fontes) {
    const d = Math.hypot(f.x - sx, (f.y - sy) * 0.7);
    const n = Math.max(0, 1 - d / (f.raio * 1.4));
    if (n > nota) { nota = n; melhor = f; }
  }
  if (LUZ.borda && nota < 0.35) return { lado: LUZ.borda.lado, cor: LUZ.borda.cor, forca: LUZ.borda.forca || 0.7 };
  if (!melhor) return null;
  return { lado: melhor.x < sx ? -1 : 1, cor: melhor.cor, forca: Math.min(1, nota * 1.6) };
}
function desenharBorda(img, nomeFolha, olha, q, dx, dy, sx, sy, V) {
  if (!LUZ.fontes.length && !LUZ.borda) return;
  const L = luzMaisForte(sx, sy); if (!L || L.forca < 0.08) return;
  const f = folhaBorda(img, nomeFolha + (olha < 0 ? '<' : '>'), L.lado, L.cor);
  if (!f) return;
  ctx.globalAlpha = L.forca;
  desenharVivoBorda(ctx, f, q, dx, dy, V, olha);   // a borda passa pela mesma fatia do corpo (sistemas/movimento.js)
  ctx.globalAlpha = 1;
}

// ---------- transicao pixelada (no lugar do preto liso) ----------
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const padroesCorte = [];
function transicaoPixel(k) {
  if (k <= 0) return;
  if (k >= 1) { px(ctx, 0, 0, vistaL, vistaA, '#07050a'); return; }
  // escurece em pontinhos (Bayer 4x4) varrendo da esquerda pra direita, em faixas de 16 px
  const faixa = 16, n = Math.ceil(vistaL / faixa);
  for (let c = 0; c < n; c++) {
    const kc = Math.max(0, Math.min(1, k * 1.7 - 0.7 * c / n));
    const nivel = Math.min(16, Math.ceil(kc * 16));
    if (nivel <= 0) continue;
    if (nivel >= 16) { px(ctx, c * faixa, 0, faixa, vistaA, '#07050a'); continue; }
    if (!padroesCorte[nivel]) {
      const t = 2, cv = novoCanvas(4 * t, 4 * t), g = cv.getContext('2d');
      g.fillStyle = '#07050a';
      for (let i = 0; i < 16; i++) if (BAYER4[i] < nivel) g.fillRect((i % 4) * t, Math.floor(i / 4) * t, t, t);
      padroesCorte[nivel] = ctx.createPattern(cv, 'repeat');
    }
    ctx.fillStyle = padroesCorte[nivel]; ctx.fillRect(c * faixa, 0, faixa, vistaA);
  }
}
