// LUZ: luz, sombra e efeitos das cenas, tudo em degraus de pixel (sem borrao).
// Como funciona: cada cenario (sistemas/cenarios.js) chama luzComecar(ambiente), declara as fontes de luz
// (lampada, sol, janela...) e desenha o lugar. No fim, luzAplicar() multiplica o "mapa de luz" por cima
// (escurece onde nao tem luz, tinge com a cor da luz) e soma o "brilho" (raios de luz no ar, halo, poeira).
// Os personagens ganham sombra no pe e luz na borda do lado de onde vem a luz.
// Cores e posicoes de cada lugar ficam em dados/cenas.json, campo "luz" de cada cena.

const LUZ = { fontes: [], ambiente: '#ffffff', borda: null };
let luzCv = null, luzG = null, brilhoCv = null, brilhoG = null;

function corRGB(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function corHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function misturar(a, b, k) { const A = corRGB(a), B = corRGB(b); return corHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }

// pinta um disco/elipse em linhas de pixel (borda em degrau, sem antialias)
function discoPx(c, cx, cy, rx, ry, cor) {
  cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(0, Math.round(rx)); ry = Math.max(0, Math.round(ry));
  if (!rx || !ry) return;
  c.fillStyle = cor;
  for (let dy = -ry, de = -ry, w = 0; dy <= ry; dy++) {   // linhas seguidas da mesma largura viram um retangulo so
    const p = dy < ry ? Math.round(rx * Math.sqrt(1 - ((dy + 1) * (dy + 1)) / (ry * ry))) : -1; if (dy === -ry) w = 0;
    if (p !== w) { c.fillRect(cx - w, cy + de, w * 2 + 1, dy - de + 1); de = dy + 1; w = p; }
  }
}
// trapezio (cone de luz): topo em (cx, y0) com meia-largura a, base em y1 com meia-largura b
function conePx(c, cx, y0, y1, a, b, cor) {
  c.fillStyle = cor;
  const h = Math.max(1, y1 - y0);
  for (let y = 0; y < h; y++) { const w = Math.round(a + (b - a) * y / h); c.fillRect(Math.round(cx - w), Math.round(y0 + y), w * 2 + 1, 1); }
}

// ---------- mapa de luz (multiplica) e brilho (soma) ----------
// Quem chama so ENCOMENDA: cada fonte vira uma linha de uma das duas filas (a da luz e a do brilho). No luzAplicar, se a fila saiu igual
// a do quadro anterior, a folha pronta serve e nada e pintado de novo. Repintar os aneis todo quadro era metade dos retangulos das cenas.
const FILAL = { cv: null, g: null, tem: [], fez: null, modo: 'lighten' }, FILAB = { cv: null, g: null, tem: [], fez: null, modo: 'lighter', caixa: null };
function encomenda(F, faz, ...args) { F.tem.push(faz, args.length); for (const a of args) F.tem.push(a); }
function pintarFila(F) {   // devolve true se teve que pintar
  const a = F.tem, b = F.fez; let igual = !!b && a.length === b.length; for (let i = 0; igual && i < a.length; i++) if (a[i] !== b[i]) igual = false;
  if (igual) return false;
  const g = F.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (F === FILAL) { g.fillStyle = LUZ.ambiente; g.fillRect(0, 0, F.cv.width, F.cv.height); } else { const c = F.caixa; if (!b || !c) g.clearRect(0, 0, F.cv.width, F.cv.height); else if (c[2] > c[0]) g.clearRect(Math.floor(c[0]), Math.floor(c[1]), Math.ceil(c[2] - c[0]) + 2, Math.ceil(c[3] - c[1]) + 2); F.caixa = [1e9, 1e9, -1e9, -1e9]; }
  g.globalCompositeOperation = F.modo;
  for (let i = 0; i < a.length;) { const n = a[i + 1], args = a.slice(i + 2, i + 2 + n); if (!figuraDeLuz(F, a[i], args)) a[i](g, ...args); i += 2 + n; }
  F.fez = a.slice(); return true;
}
function crescerCaixa(x0, y0, x1, y1) { const c = FILAB.caixa; c[0] = Math.min(c[0], x0 - 2); c[1] = Math.min(c[1], y0 - 2); c[2] = Math.max(c[2], x1 + 2); c[3] = Math.max(c[3], y1 + 2); }   // onde tem brilho: so esse pedaco e somado na tela
// a mesma luz em outro lugar (poste que passa, lanterna que anda, uma luz parada do lado de uma que pisca) nao e refeita ponto a ponto: na segunda vez
// que ela aparece vira uma figura pronta, e dai em diante e uma copia so. Cada uma diz onde comeca e o tamanho em volta desse ponto
const FIGLUZ = { f: new Map(), area: 0 };
function figuraDeLuz(F, faz, a) {
  const D = faz.caixa && faz.caixa(...a); if (!D) return false;
  const [x, y, x0, y0, x1, y1] = D, fx = x - Math.floor(x), fy = y - Math.floor(y), w = Math.ceil(x1 - x0) + 3, h = Math.ceil(y1 - y0) + 3; if (w > 700 || h > 500 || w < 3 || h < 3) return false;
  const chave = faz.name + '|' + fx + '|' + fy + '|' + (F === FILAL ? LUZ.ambiente : '') + '|' + faz.resto(...a).join('|'), M = FIGLUZ.f; let K = M.get(chave);
  if (!K) { if (M.size > 500) { M.clear(); FIGLUZ.area = 0; } M.set(chave, { cv: null }); return false; }
  const bx = Math.floor(x0) - 1, by = Math.floor(y0) - 1;
  if (!K.cv) {
    if (FIGLUZ.area + w * h > 3e6) { M.clear(); FIGLUZ.area = 0; M.set(chave, K); }   // 12 MB no maximo
    FIGLUZ.area += w * h; K.cv = novoCanvas(w, h); const g = K.cv.getContext('2d'), c = FILAB.caixa; g.globalCompositeOperation = F.modo; g.translate(-Math.floor(x) - bx, -Math.floor(y) - by); faz(g, ...a); FILAB.caixa = c;
  }
  if (F === FILAB) crescerCaixa(x + x0, y + y0, x + x1, y + y1);
  F.g.drawImage(K.cv, Math.floor(x) + bx, Math.floor(y) + by); return true;
}
function luzComecar(ambiente, borda) {
  const w = vistaL, h = vistaA;
  if (!luzCv || luzCv.width !== w || luzCv.height !== h) {
    luzCv = novoCanvas(w, h); luzG = luzCv.getContext('2d');
    brilhoCv = novoCanvas(w, h); brilhoG = brilhoCv.getContext('2d');
    luzG.imageSmoothingEnabled = false; brilhoG.imageSmoothingEnabled = false;
    FILAL.cv = luzCv; FILAL.g = luzG; FILAB.cv = brilhoCv; FILAB.g = brilhoG; FILAL.fez = FILAB.fez = null;
  }
  LUZ.fontes = []; LUZ.brilhou = false; LUZ.ambiente = ambiente || '#ffffff'; LUZ.borda = borda || null; LUZ.recorte = []; LUZ.poeira = [];
  FILAL.tem = [LUZ.ambienteDaFila, 1, LUZ.ambiente]; FILAB.tem = [];
}
LUZ.ambienteDaFila = () => {};   // so pra cor do ambiente fazer parte da fila
// fonte de luz redonda em degraus: o meio tem a cor, cada anel pra fora chega mais perto do ambiente
// (x, y em pixel de tela). achatar < 1 deixa a luz mais larga que alta (poca no chao)
// a cor sobe devagar nos aneis de fora e forte no miolo (k ao quadrado), pra nao virar um "alvo" de aneis iguais
function luzPonto(x, y, raio, cor, passos, achatar, borda) {
  encomenda(FILAL, pintaPonto, Math.round(x), Math.round(y), raio, cor, passos || 5, achatar || 1);
  LUZ.fontes.push({ x, y, raio, cor: borda || cor });
}
function pintaPonto(g, x, y, raio, cor, passos, achatar) {
  for (let i = 0; i < passos; i++) {
    const k = Math.pow((i + 1) / passos, 1.8), r = raio * (1 - i / passos);
    discoPx(g, x, y, r, r * achatar, misturar(LUZ.ambiente, cor, k));
  }
}
// recorta a luz e o brilho num retangulo (a luz de um comodo nao vaza pela laje nem pela parede)
function luzRecorte(x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  for (const F of [FILAL, FILAB]) encomenda(F, pintaRecorte, x, y, w, h);
  LUZ.recorte.push([x, y, w, h]);
}
function pintaRecorte(g, x, y, w, h) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); }
function luzSemRecorte() { for (const F of [FILAL, FILAB]) encomenda(F, pintaSemRecorte); LUZ.recorte.pop(); }
function pintaSemRecorte(g) { g.restore(); }
// pinta a luz de uma area por cima de tudo (ceu la fora, janela clara, um comodo inteiro com outra luz de base)
function luzPintar(x, y, w, h, cor) { encomenda(FILAL, pintaArea, Math.round(x), Math.round(y), Math.round(w), Math.round(h), cor); }
function pintaArea(g, x, y, w, h, cor) { g.globalCompositeOperation = 'source-over'; g.fillStyle = cor; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'lighten'; }
// feixe de luz no mapa (paralelogramo: de (x0,y0) com largura w, desce h linhas andando dx pro lado)
function luzFeixe(x0, y0, w, h, dx, cor, passos) { encomenda(FILAL, pintaFeixe, x0, y0, w, h, dx, cor, passos || 3); }
function pintaFeixe(g, x0, y0, w, h, dx, cor, passos) {
  for (let i = 0; i < passos; i++) {
    const enc = i * w / (passos * 2.2);
    g.fillStyle = misturar(LUZ.ambiente, cor, (i + 1) / passos);
    for (let y = 0; y < h; y++) g.fillRect(Math.round(x0 + enc + dx * y / h), Math.round(y0 + y), Math.max(1, Math.round(w - enc * 2)), 1);
  }
}
// retangulo de luz (mancha de janela, porta aberta), com degraus pra dentro
function luzRet(x, y, w, h, cor, passos) { encomenda(FILAL, pintaRet, x, y, w, h, cor, passos || 3); }
function pintaRet(g, x, y, w, h, cor, passos) {
  for (let i = 0; i < passos; i++) {
    const k = (i + 1) / passos, m = i * 2;
    g.fillStyle = misturar(LUZ.ambiente, cor, k);
    g.fillRect(Math.round(x + m), Math.round(y + m), Math.max(0, Math.round(w - 2 * m)), Math.max(0, Math.round(h - 2 * m)));
  }
}
// raio de luz no ar (cone que sai da lampada), somado por cima: forca 0..1 de cada degrau
function brilhoCone(cx, y0, y1, a, b, cor, forca, passos) { LUZ.brilhou = true; encomenda(FILAB, pintaCone, cx, y0, y1, a, b, cor, forca, passos || 3); }
function pintaCone(g, cx, y0, y1, a, b, cor, forca, passos) {
  const m = Math.max(a, b) + 1; crescerCaixa(cx - m, Math.min(y0, y1), cx + m, Math.max(y0 + 1, y1));
  for (let i = 0; i < passos; i++) {
    const k = 1 - i / passos;
    g.globalAlpha = forca / passos;
    conePx(g, cx, y0, y1, a * k + 0.5, b * k + 0.5, cor);
  }
  g.globalAlpha = 1;
}
// feixe inclinado (luz de janela entrando de lado): paralelogramo de (x0,y0,w) ate deslocar dx em h linhas
function brilhoFeixe(x0, y0, w, h, dx, cor, forca, passos) { LUZ.brilhou = true; encomenda(FILAB, pintaBrilhoFeixe, x0, y0, w, h, dx, cor, forca, passos || 3); }
function pintaBrilhoFeixe(g, x0, y0, w, h, dx, cor, forca, passos) {
  crescerCaixa(Math.min(x0, x0 + dx), y0, Math.max(x0, x0 + dx) + Math.max(1, w), y0 + h);
  for (let i = 0; i < passos; i++) {
    const enc = i * w / (passos * 2.2);
    g.globalAlpha = forca / passos; g.fillStyle = cor;
    for (let y = 0; y < h; y++) g.fillRect(Math.round(x0 + enc + dx * y / h), Math.round(y0 + y), Math.max(1, Math.round(w - enc * 2)), 1);
  }
  g.globalAlpha = 1;
}
function brilhoPonto(x, y, raio, cor, forca, passos) { LUZ.brilhou = true; encomenda(FILAB, pintaBrilhoPonto, Math.round(x), Math.round(y), raio, cor, forca, passos || 3); }
function pintaBrilhoPonto(g, x, y, raio, cor, forca, passos) {
  crescerCaixa(x - raio, y - raio, x + raio, y + raio);
  for (let i = 0; i < passos; i++) { g.globalAlpha = forca / passos; discoPx(g, x, y, raio * (1 - i / passos), raio * (1 - i / passos), cor); }
  g.globalAlpha = 1;
}
// poeirinha flutuando dentro de uma area de luz (deterministico: nao guarda nada). Mexe todo quadro: vai direto na tela, depois do brilho
function poeiraLuz(x, y, w, h, n, cor, t, semente) { LUZ.poeira.push([x, y, w, h, n, cor, t, semente, LUZ.recorte.slice()]); }
function pintaPoeira(x, y, w, h, n, cor, t, semente, dentro) {
  ctx.fillStyle = cor;
  for (let i = 0; i < n; i++) {
    const vx = (hash(i, semente, 1) - 0.5) * 4, vy = 1.5 + hash(i, semente, 2) * 3;
    const px0 = hash(i, semente, 3) * w + vx * t + Math.sin(t * 0.7 + i) * 3, py0 = hash(i, semente, 4) * h + vy * t;
    const xx = Math.round(x + ((px0 % w) + w) % w), yy = Math.round(y + ((py0 % h) + h) % h);
    const vida = (Math.sin(t * (0.8 + hash(i, semente, 5)) + i * 2.1) + 1) / 2;
    if (vida < 0.35 || dentro.some(r => xx < r[0] || yy < r[1] || xx >= r[0] + r[2] || yy >= r[1] + r[3])) continue;
    ctx.globalAlpha = 0.18 + 0.5 * vida;
    ctx.fillRect(xx, yy, 1, 1);
  }
  ctx.globalAlpha = 1;
}

// onde cada luz comeca (x, y), a caixa em volta desse ponto e o que mais muda o desenho dela
const semPos = (n, ...a) => a.slice(n);
pintaPonto.caixa = (x, y, r, cor, p, ach) => [x, y, -r - 1, -r * ach - 1, r + 1, r * ach + 1]; pintaPonto.resto = (...a) => semPos(2, ...a);
pintaBrilhoPonto.caixa = (x, y, r) => [x, y, -r - 1, -r - 1, r + 1, r + 1]; pintaBrilhoPonto.resto = (...a) => semPos(2, ...a);
pintaFeixe.caixa = pintaBrilhoFeixe.caixa = (x, y, w, h, dx) => [x, y, Math.min(0, w, dx, w + dx) - 1, -1, Math.max(0, w, dx, w + dx) + 2, h + 1]; pintaFeixe.resto = pintaBrilhoFeixe.resto = (...a) => semPos(2, ...a);
pintaCone.caixa = (x, y0, y1, a, b) => { const m = Math.max(a, b) + 2; return [x, y0, -m, -1, m, Math.max(1, y1 - y0) + 1]; }; pintaCone.resto = (x, y0, y1, ...a) => [y1 - y0, ...a];

// junta tudo por cima do que foi desenhado
function luzAplicar(vinheta) {
  if (vinheta !== false) { const f = Math.min(1, (vinheta || 0.5) * 2); encomenda(FILAL, pintaVinhetaLuz, f); if (LUZ.brilhou) encomenda(FILAB, pintaVinhetaBrilho, f); }
  pintarFila(FILAL); pintarFila(FILAB);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(luzCv, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  if (LUZ.brilhou && FILAB.caixa) {   // so o pedaco que tem brilho
    const c = FILAB.caixa, x = Math.max(0, Math.floor(c[0])), y = Math.max(0, Math.floor(c[1])), w = Math.min(vistaL, Math.ceil(c[2])) - x, h = Math.min(vistaA, Math.ceil(c[3])) - y;
    if (w > 0 && h > 0) ctx.drawImage(brilhoCv, x, y, w, h, x, y, w, h);
  }
  for (const p of LUZ.poeira) pintaPoeira(...p);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
// vinheta em degraus nos cantos. Vai DENTRO do mapa de luz (so e pintada quando a luz muda), pra nao passar mais uma folha por cima da tela inteira:
// cobrir x com a cor V na forca a da x*(1-a) + V*a. Multiplicar x por (1-a) + (V/x)*a da o mesmo; aqui x vale 100, o tom do meio das cenas.
// A diferenca e de no maximo uns 5 tons no azul, so na quina da tela.
function pintaVinhetaLuz(g, forca) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = forca; g.drawImage(folhaVinheta(), 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'lighten'; }
function pintaVinhetaBrilho(g, forca) { const c = FILAB.caixa, x = Math.max(0, Math.floor(c[0])), y = Math.max(0, Math.floor(c[1])), w = Math.min(vistaL, Math.ceil(c[2])) - x, h = Math.min(vistaA, Math.ceil(c[3])) - y; if (w <= 0 || h <= 0) return;
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = forca; g.drawImage(folhaVinheta(), x, y, w, h, x, y, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
const vinhetas = {};
function folhaVinheta(tinta) {   // guardada ate mudar o tamanho da tela
  tinta = tinta || 'rgba(31,20,56,0.045)'; const w = vistaL, h = vistaA, chave = w + 'x' + h, F = vinhetas[tinta] || (vinhetas[tinta] = {});
  if (F.chave !== chave) {
    F.chave = chave; F.cv = novoCanvas(w, h);
    const g = F.cv.getContext('2d');
    const degraus = 8;
    for (let i = 0; i < degraus; i++) {
      const k = i / degraus, mx = Math.round(w * (0.5 - 0.5 * (0.62 + 0.38 * (1 - k)))), my = Math.round(h * (0.5 - 0.5 * (0.5 + 0.5 * (1 - k))));
      g.fillStyle = tinta;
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
  return F.cv;
}
function desenharVinheta(forca) { ctx.globalAlpha = Math.min(1, forca * 2); ctx.drawImage(folhaVinheta('rgba(12,8,22,0.045)'), 0, 0); ctx.globalAlpha = 1; }   // por cima do que ja esta na tela, pra quem nao usa o mapa de luz

// ---------- personagens: sombra no pe e luz na borda ----------
function sombraPe(sx, pes, larg, forca) {
  if (forca === undefined) forca = 0.32; const m = Math.round(larg / 2) + 1;
  const A = arteV('sombra' + larg + '|' + forca, () => {
    const cv = novoCanvas(m * 2 + 1, 5), g = cv.getContext('2d'); g.globalAlpha = forca; discoPx(g, m, 2, larg / 2, 2, '#140c1c'); discoPx(g, m, 2, larg / 2 - 4, 1, '#140c1c'); return { cv };
  });
  ctx.globalAlpha = 1; ctx.drawImage(A.cv, Math.round(sx) - m, Math.round(pes) - 2);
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
