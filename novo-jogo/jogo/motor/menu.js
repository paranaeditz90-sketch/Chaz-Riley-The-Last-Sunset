/* ---------- menu inicial: o PC na mesa ----------
   Dentro da tela do PC, os quatro em volta da fogueira olhando as estrelas. Do lado esquerdo, planta e cafe quente;
   do direito, a janela com chuva no fim da tarde. Tudo desenhado em baixa resolucao e ampliado pelo CSS (pixel de
   verdade e barato). Os botoes sao HTML por cima da tela do PC. O jogo fica parado enquanto o menu esta aberto. */
const inicioEl = el('inicio'), inicioTela = el('inicioTela'), inicioCaixa = el('inicioCaixa');
let noMenu = false, menuT = 0, cena_menu = null, medidaMenu = '', faiscas = [], loopsMenu = {};
const PAGINAS = ['pgMenu', 'pgPersonagem', 'pgDificuldade', 'pgCreditos', 'pgOpcoes'];
const RODA = [   // quem, distancia do fogo, altura em relacao ao chao, virado pra esquerda, atraso do ciclo. Os de tras primeiro
  ['rilley', -43, -11, false, 1.7], ['lm', 43, -11, true, 0.6], ['chaz', -87, 4, false, 0], ['frankie', 90, 4, true, 2.9]];
const CICLO = [[0, 1.1], [1, 0.45], [2, 0.8], [3, 0.8], [4, 0.14], [3, 0.5], [5, 0.45]];   // quadros de *_estrelas: 4 e o piscar
const sombraMenu = novoCanvas(80, 64), sm = sombraMenu.getContext('2d');
const contornoMenu = novoCanvas(80, 64), cm = contornoMenu.getContext('2d');
// a silhueta de um quadro numa cor so, pra fazer o filete de luz em volta
function silhueta(img, q, cor) {
  cm.globalCompositeOperation = 'source-over'; cm.clearRect(0, 0, 80, 64); cm.drawImage(img, q * 80, 0, 80, 64, 0, 0, 80, 64);
  cm.globalCompositeOperation = 'source-in'; cm.fillStyle = cor; cm.fillRect(0, 0, 80, 64);
  return contornoMenu;
}

function quadroCiclo(t) {
  let x = t % CICLO.reduce((s, c) => s + c[1], 0);
  for (const [q, d] of CICLO) { if (x < d) return q; x -= d; }
  return 0;
}
function medirMenu() {
  const dpr = window.devicePixelRatio || 1, cw = larguraCss(), ch = alturaCss();
  const esc = Math.max(1, Math.floor(Math.min(cw * dpr / 470, ch * dpr / 235)));
  const w = Math.ceil(cw * dpr / esc), h = Math.ceil(ch * dpr / esc), chave = w + 'x' + h + 'x' + esc;
  if (chave === medidaMenu) return;
  medidaMenu = chave;
  inicioTela.width = w; inicioTela.height = h;
  inicioTela.style.width = (w * esc / dpr) + 'px'; inicioTela.style.height = (h * esc / dpr) + 'px';
  // a tela do PC no meio; o que sobra dos lados e da planta, do cafe e da janela
  const lado = Math.max(64, Math.round(w * 0.17));
  let sw = w - 2 * lado - 16; const sh = Math.min(h - 50, Math.round(sw / 1.45)); sw = Math.min(sw, Math.round(sh * 1.75));
  const x0 = Math.round((w - sw) / 2), y0 = Math.max(12, Math.round((h - sh - 40) / 2) + 8), mesa = y0 + sh + 20, gy = sh - 10;
  const pisca = [];
  for (let i = 0; i < Math.round(sw * gy / 900); i++)
    pisca.push({ x: Math.floor(hash(i, 3, 11) * sw), y: Math.floor(hash(i, 5, 17) * (gy - 50)), v: 0.6 + hash(i, 7, 2) * 2.2, f: hash(i, 9, 4) * 6, grande: hash(i, 1, 8) > 0.86 });
  const janela = { x: x0 + sw + 20, y: 14, w: w - (x0 + sw + 20) - 9, h: mesa - 36 };
  cena_menu = { w, h, x0, y0, sw, sh, gy, mesa, janela, pisca, ceu: pintarFundoMenu(sw, sh, gy), sala: pintarSala(w, h, x0, y0, sw, sh, mesa, janela), vidro: pintarVidro(sw, sh),
    xicara: { x: x0 - 32, y: mesa - 23 }, led: { x: x0 + sw - 8, y: y0 + sh + 5 } };
  const px = v => (v * esc / dpr) + 'px';
  Object.assign(inicioCaixa.style, { left: px(x0), top: px(y0), width: px(sw), height: px(sh) });
  if (inicioCaixa.style.setProperty) inicioCaixa.style.setProperty('--u', (sh * esc / dpr / 100) + 'px');
}
// o que nao se mexe em volta da tela: parede, janela (o lado de fora), mesa, monitor, planta, teclado e a xicara
function pintarSala(w, h, x0, y0, sw, sh, mesa, j) {
  const c = novoCanvas(w, h), g = c.getContext('2d');
  const R = (x, y, l, a, cor) => { g.fillStyle = cor; g.fillRect(x, y, l, a); };
  R(0, 0, w, h, '#171026');
  for (let x = 6; x < w; x += 34) R(x, 0, 1, mesa, '#1e1530');
  R(0, mesa - 46, w, 1, '#241a38');
  g.globalCompositeOperation = 'lighter';   // o brilho da tela na parede
  const luz = g.createRadialGradient(x0 + sw / 2, y0 + sh / 2, sh * 0.35, x0 + sw / 2, y0 + sh / 2, sw * 0.8);
  luz.addColorStop(0, 'rgba(96,86,190,.30)'); luz.addColorStop(1, 'rgba(96,86,190,0)');
  R(0, 0, w, h, luz); g.globalCompositeOperation = 'source-over';
  // janela: fim de tarde quase escuro, predios, persiana
  if (j.w > 18) {
    R(j.x - 5, j.y - 5, j.w + 10, j.h + 10, '#0e0a17'); R(j.x - 4, j.y - 4, j.w + 8, j.h + 8, '#5a4356');
    const CEU = ['#141a3e', '#1d2250', '#2b2a5e', '#3f3168', '#5b3a6e', '#7e476e', '#a55a69', '#cc7862', '#e09a68'];
    for (let i = 0; i < CEU.length; i++) { const a = Math.floor(j.h * 0.82 * i / CEU.length), b = Math.floor(j.h * 0.82 * (i + 1) / CEU.length); R(j.x, j.y + a, j.w, b - a, CEU[i]); }
    R(j.x, j.y + Math.floor(j.h * 0.82), j.w, j.h - Math.floor(j.h * 0.82), '#2a1c36');
    for (let x = j.x, i = 0; x < j.x + j.w; i++) {
      const l = 9 + Math.floor(hash(i, 51, 1) * 9), alt = Math.round(j.h * (0.2 + hash(i, 53, 2) * 0.22)), larg = Math.min(l, j.x + j.w - x), topo = j.y + j.h - alt;
      R(x, topo, larg, alt, i % 2 ? '#171229' : '#1f1833');
      for (let yy = topo + 3; yy < j.y + j.h - 3; yy += 5) for (let xx = x + 2; xx < x + larg - 2; xx += 4) if (hash(xx, yy, 57) > 0.8) R(xx, yy, 2, 2, hash(xx, yy, 58) > 0.5 ? '#ffd98a' : '#e8a860');
      x += l;
    }
  }
  // mesa
  R(0, mesa, w, 2, '#7a4f52'); R(0, mesa + 2, w, h - mesa - 2, '#402833'); for (let x = 0; x < w; x += 47) R(x, mesa + 6 + (x % 3) * 3, 26, 1, '#4f3440');
  // monitor: corpo bege de PC antigo, pe e teclado
  const mx = x0 - 8, my = y0 - 8, mw = sw + 16, mh = sh + 20;
  R(mx + mw / 2 - 20, my + mh, 40, mesa - (my + mh) + 1, '#3a3346'); R(mx + mw / 2 - 42, mesa - 1, 84, 4, '#4a4258'); R(mx + mw / 2 - 42, mesa + 3, 84, 1, '#2a2434');
  R(mx + 2, my - 1, mw - 4, mh + 2, '#0d0a14'); R(mx - 1, my + 2, mw + 2, mh - 4, '#0d0a14');
  R(mx + 1, my + 1, mw - 2, mh - 2, '#6e6276'); R(mx + 1, my + 1, mw - 2, 2, '#9b8fa0'); R(mx + 1, my + mh - 4, mw - 2, 3, '#4d4358'); R(mx + mw - 4, my + 3, 3, mh - 7, '#554a60');
  R(x0 - 2, y0 - 2, sw + 4, sh + 4, '#0b0812');
  for (let i = 0; i < 4; i++) R(mx + 10 + i * 5, my + mh - 9, 3, 2, '#3c3348');   // saida de som
  R(mx + mw / 2 - 16, my + mh - 10, 32, 5, '#4d4358'); for (let i = 0; i < 6; i++) R(mx + mw / 2 - 13 + i * 5, my + mh - 8, 3, 1, '#c9bfae');
  for (const [dx, cor] of [[-13, '#e8c85a'], [3, '#e58aa0']]) { R(mx + mw + dx, my + mh - 15, 11, 11, cor); R(mx + mw + dx + 2, my + mh - 12, 7, 1, '#6a4a30'); R(mx + mw + dx + 2, my + mh - 9, 5, 1, '#6a4a30'); }
  const tl = Math.min(170, sw - 60), tx = Math.round(x0 + sw / 2 - tl / 2), ty = mesa + 5;
  R(tx - 2, ty - 1, tl + 4, 12, '#1a1422'); R(tx - 1, ty, tl + 2, 9, '#5c5268');
  for (let y = 0; y < 3; y++) for (let x = tx + 2 + y * 2; x < tx + tl - 5; x += 7) R(x, ty + 1 + y * 3, 5, 2, '#b9adb8');
  planta(g, Math.max(26, Math.round(x0 * 0.34)), mesa, Math.max(70, mesa - 14));
  // xicara
  const xx = x0 - 36, xy = mesa - 23;
  R(xx - 5, mesa - 2, 36, 4, '#1a1018'); R(xx - 4, mesa - 1, 34, 2, '#d8ccc0');
  R(xx + 23, xy + 4, 7, 3, '#b4473a'); R(xx + 28, xy + 5, 3, 9, '#b4473a'); R(xx + 23, xy + 12, 7, 3, '#b4473a');
  R(xx, xy, 24, 22, '#1a1018'); R(xx + 1, xy + 1, 22, 20, '#c9533f'); R(xx + 1, xy + 1, 4, 20, '#e07a5e'); R(xx + 19, xy + 1, 4, 20, '#9c382c');
  R(xx + 1, xy, 22, 4, '#f0e2d0'); R(xx + 4, xy + 1, 16, 3, '#4a2414'); R(xx + 8, xy + 1, 6, 1, '#8a5030'); R(xx + 8, xy + 10, 8, 6, '#f0e2d0'); R(xx + 10, xy + 12, 4, 2, '#c9533f');
  return c;
}
// palmeira de vaso, folhas compridas caindo (como a da referencia)
function planta(g, px, mesa, alto) {
  const R = (x, y, l, a, cor) => { g.fillStyle = cor; g.fillRect(Math.round(x), Math.round(y), l, a); };
  const base = mesa - 21, topo = base - Math.round(alto * 0.36), folha = Math.min(1, alto / 190);
  for (let y = topo; y < base; y++) { R(px - 2, y, 5, 1, (y % 6 < 2) ? '#4a3626' : '#6b5034'); R(px - 2, y, 1, 1, '#2e2118'); R(px + 2, y, 1, 1, '#2e2118'); }
  for (const [dx, sobe, ponta, cor, clara] of [[-34, 0.34, -0.06, '#1c4a39', '#2c6a4e'], [36, 0.36, -0.1, '#1c4a39', '#2c6a4e'], [-42, 0.5, 0.2, '#256046', '#3d8a63'],
      [46, 0.52, 0.22, '#256046', '#3d8a63'], [-26, 0.66, 0.46, '#2c6e4c', '#4ea674'], [30, 0.68, 0.44, '#2c6e4c', '#4ea674'], [-6, 0.74, 0.62, '#347c56', '#62bf87'], [12, 0.7, 0.54, '#347c56', '#62bf87']]) {
    const tx = px + dx * folha, ty = topo - alto * ponta * 0.8, kx = px + dx * folha * 0.35, ky = topo - alto * sobe * 0.8;
    for (let i = 0; i <= 38; i++) {
      const u = i / 38, x = (1 - u) * (1 - u) * px + 2 * (1 - u) * u * kx + u * u * tx, y = (1 - u) * (1 - u) * topo + 2 * (1 - u) * u * ky + u * u * ty;
      R(x, y, 2, 2, clara);
      const tam = Math.round(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)) * 10 * folha) + 1;
      for (let k = 1; k <= tam && i % 2 === 0; k++) { R(x - k, y + k * 0.75, 1, 2, k < tam * 0.65 ? cor : clara); R(x + k, y + k * 0.75, 1, 2, k < tam * 0.5 ? cor : clara); }
    }
  }
  R(px - 17, base - 2, 34, 7, '#1a1018'); R(px - 16, base - 1, 32, 5, '#d0734a');
  R(px - 13, base + 5, 26, 17, '#1a1018'); R(px - 12, base + 5, 24, 16, '#a9543a'); R(px - 12, base + 5, 5, 16, '#c56a46'); R(px + 7, base + 5, 5, 16, '#85392c');
}
// vidro do monitor: linhas, sombra nos cantos, um reflexo e os cantos arredondados
function pintarVidro(sw, sh) {
  const c = novoCanvas(sw, sh), g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.11)'; for (let y = 0; y < sh; y += 2) g.fillRect(0, y, sw, 1);
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.2 * (1 - i / 10)).toFixed(3) + ')'; g.fillRect(i, i, sw - 2 * i, 1); g.fillRect(i, sh - 1 - i, sw - 2 * i, 1); g.fillRect(i, i + 1, 1, sh - 2 * i - 2); g.fillRect(sw - 1 - i, i + 1, 1, sh - 2 * i - 2); }
  g.fillStyle = 'rgba(255,255,255,.045)'; for (let y = 0; y < sh * 0.5; y++) g.fillRect(Math.round(sw * 0.62 - y * 0.5), y, 26, 1);
  g.fillStyle = '#0b0812';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if ((5.5 - x) * (5.5 - x) + (5.5 - y) * (5.5 - y) > 34) { g.fillRect(x, y, 1, 1); g.fillRect(sw - 1 - x, y, 1, 1); g.fillRect(x, sh - 1 - y, 1, 1); g.fillRect(sw - 1 - x, sh - 1 - y, 1, 1); }
  return c;
}
function chuvaNaJanela(g, t) {
  const j = cena_menu.janela; if (j.w <= 18) return;
  g.fillStyle = 'rgba(178,196,255,.42)';
  for (let i = 0; i < Math.round(j.w * j.h / 330); i++) {
    const alto = 3 + (i % 3), y = (hash(i, 61, 1) * j.h + t * (130 + hash(i, 63, 2) * 90)) % (j.h - alto - 1), x = (hash(i, 67, 3) * j.w - y * 0.14 + j.w * 4) % j.w;
    g.fillRect(Math.floor(j.x + x), Math.floor(j.y + y), 1, alto);
  }
  for (let i = 0; i < 16; i++) {   // gotas no vidro: ficam paradas e de repente escorrem
    const ciclo = 5 + hash(i, 71, 1) * 7, u = (t + hash(i, 73, 2) * ciclo) % ciclo, desce = u > ciclo - 1.4 ? (u - (ciclo - 1.4)) / 1.4 : 0;
    const x = j.x + 2 + Math.floor(hash(i, 79, 3) * (j.w - 4)), y0 = j.y + 3 + Math.floor(hash(i, 83, 4) * j.h * 0.7), y = Math.min(j.y + j.h - 4, y0 + Math.round(desce * desce * 46));
    if (desce) { g.fillStyle = 'rgba(200,215,255,.25)'; g.fillRect(x, y0, 1, y - y0); }
    g.fillStyle = 'rgba(225,235,255,.85)'; g.fillRect(x, y, 1, 2);
  }
  g.fillStyle = '#5a4356'; g.fillRect(j.x + Math.floor(j.w / 2) - 1, j.y, 2, j.h); g.fillRect(j.x, j.y + Math.floor(j.h * 0.48), j.w, 2);
  for (let y = j.y; y < j.y + 30; y += 6) { g.fillStyle = '#8a6a72'; g.fillRect(j.x, y, j.w, 3); g.fillStyle = '#4a3442'; g.fillRect(j.x, y + 3, j.w, 1); }
  g.fillStyle = '#7a5c6a'; g.fillRect(j.x - 7, j.y + j.h + 4, j.w + 14, 4);
}
function vaporDoCafe(g, t) {
  const { x, y } = cena_menu.xicara;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 16; i++) {
    const u = (i / 16 + t * 0.22 + k * 0.33) % 1;
    g.fillStyle = 'rgba(235,228,245,' + (0.5 * Math.sin(Math.PI * u)).toFixed(3) + ')';
    g.fillRect(Math.round(x + 5 + k * 4 + Math.sin(u * 7 + t * 1.6 + k * 2) * (1 + u * 3)), Math.round(y - 2 - u * 26), 1, 2);
  }
}

// tudo que nao se mexe: ceu em faixas, via lactea, lua, morros, pinheiros e o chao
function pintarFundoMenu(w, h, gy) {
  const c = novoCanvas(w, h), g = c.getContext('2d');
  const CEU = ['#0a0e26', '#0e1332', '#13183f', '#1a1e4a', '#222253', '#2d285a', '#3a2d5f', '#493362'];
  for (let i = 0; i < CEU.length; i++) {
    const y0 = Math.floor(gy * i / CEU.length), y1 = Math.floor(gy * (i + 1) / CEU.length);
    g.fillStyle = CEU[i]; g.fillRect(0, y0, w, y1 - y0);
    if (i + 1 < CEU.length) { g.fillStyle = CEU[i + 1]; for (let x = 0; x < w; x += 2) { g.fillRect(x, y1 - 1, 1, 1); g.fillRect(x + 1, y1 - 3, 1, 1); } }
  }
  for (let i = 0; i < w * 3; i++) {   // via lactea: poeira numa faixa inclinada
    const u = hash(i, 2, 21), d = (hash(i, 4, 23) + hash(i, 6, 29) - 1) * gy * 0.16;
    g.fillStyle = hash(i, 8, 31) > 0.85 ? 'rgba(214,208,255,.45)' : 'rgba(150,140,220,.2)';
    g.fillRect(Math.floor(u * w), Math.floor(gy * (0.62 - u * 0.48) + d), 1, 1);
  }
  for (let i = 0; i < Math.round(w * gy / 260); i++) {
    g.fillStyle = hash(i, 11, 5) > 0.8 ? 'rgba(255,240,214,.75)' : 'rgba(196,204,255,.55)';
    g.fillRect(Math.floor(hash(i, 13, 7) * w), Math.floor(hash(i, 17, 9) * (gy - 30)), 1, 1);
  }
  const lx = Math.round(w * 0.9), ly = Math.round(gy * 0.15);   // lua minguante
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++)
    if (x * x + y * y <= 81 && (x + 5) * (x + 5) + (y + 3) * (y + 3) > 70) { g.fillStyle = x * x + y * y > 56 ? '#cfc9a8' : '#efe9c6'; g.fillRect(lx + x, ly + y, 1, 1); }
  for (let x = 0; x < w; x++) {
    let y = gy - 36 - Math.round(10 * Math.sin(x * 0.021 + 1) + 6 * Math.sin(x * 0.057));
    g.fillStyle = '#1c1a3c'; g.fillRect(x, y, 1, gy - y);
    y = gy - 17 - Math.round(7 * Math.sin(x * 0.033 + 4) + 4 * Math.sin(x * 0.09));
    g.fillStyle = '#12132b'; g.fillRect(x, y, 1, gy - y);
  }
  const pinheiro = (x, base, alt, cor) => {
    g.fillStyle = cor;
    for (let r = 0; r < alt; r++) { const meia = Math.round((r / alt) * alt * 0.2 + (r % 9) * 0.8); g.fillRect(x - meia, base - alt + r, meia * 2 + 1, 1); }
    g.fillRect(x - 2, base, 4, 4);
  };
  const cx = w / 2;
  for (let i = 0; i < w / 14; i++) { const x = Math.floor(hash(i, 19, 41) * w); if (Math.abs(x - cx) > 62) pinheiro(x, gy - 2, 22 + Math.floor(hash(i, 23, 43) * 22), '#0c0f23'); }
  for (const [x, alt] of [[6, 84], [24, 58], [w - 7, 92], [w - 27, 60]]) pinheiro(x, gy + 1, alt, '#070a17');
  g.fillStyle = '#141d1b'; g.fillRect(0, gy, w, h - gy);
  g.fillStyle = '#101716'; g.fillRect(0, gy + 16, w, h - gy - 16);
  for (let i = 0; i < w; i++) {
    g.fillStyle = '#26361f'; if (hash(i, 29, 3) > 0.55) g.fillRect(i, gy - (hash(i, 31, 5) > 0.8 ? 2 : 1), 1, 3);
    g.fillStyle = '#1b2620'; g.fillRect(Math.floor(hash(i, 37, 7) * w), gy + 4 + Math.floor(hash(i, 41, 11) * (h - gy - 4)), 2, 1);
  }
  return c;
}
// um dos quatro: azulado pela noite e com a luz laranja do lado do fogo
function sentadoNoFogo(img, q, ladoFogo) {
  sm.globalCompositeOperation = 'source-over'; sm.clearRect(0, 0, 80, 64);
  sm.drawImage(img, q * 80, 0, 80, 64, 0, 0, 80, 64);
  sm.globalCompositeOperation = 'source-atop';
  sm.fillStyle = 'rgba(22,24,78,.17)'; sm.fillRect(0, 0, 80, 64);
  const luz = sm.createLinearGradient(ladoFogo > 0 ? 74 : 6, 0, ladoFogo > 0 ? 18 : 62, 0);
  luz.addColorStop(0, 'rgba(255,146,54,.40)'); luz.addColorStop(1, 'rgba(255,146,54,0)');
  sm.fillStyle = luz; sm.fillRect(0, 0, 80, 64);
  sm.globalCompositeOperation = 'destination-over';   // filete: laranja do lado do fogo, azul da lua por cima
  sm.drawImage(silhueta(img, q, '#d9772f'), ladoFogo, 0);
  sm.drawImage(silhueta(img, q, '#7180c8'), -ladoFogo, -1);
  sm.globalCompositeOperation = 'source-over';
  return sombraMenu;
}
function pintarFogueira(g, cx, base, t) {
  for (let i = -3; i <= 3; i++) { g.fillStyle = i % 2 ? '#47434f' : '#5d5764'; g.fillRect(cx + i * 5 - 2, base - 2 + (Math.abs(i) > 2 ? -1 : 1), 4, 3); }
  for (let k = 0; k < 14; k++) { g.fillStyle = k % 5 ? '#43271a' : '#6b3f24'; g.fillRect(cx - 12 + k, base - 3 - Math.floor(k / 3), 3, 3); g.fillRect(cx + 10 - k, base - 3 - Math.floor(k / 3), 3, 3); }
  for (const [cor, meia, alt] of [['#b8361a', 13, 34], ['#f0831f', 9, 25], ['#ffd45e', 5, 16], ['#fff3c2', 2, 8]]) {
    g.fillStyle = cor;
    for (let x = -meia; x <= meia; x++) {
      const onda = Math.sin(t * 9 + x * 0.9 + meia) * 0.18 + Math.sin(t * 13.7 - x * 1.7) * 0.14 + Math.sin(t * 4.3 + x * 0.3) * 0.1;
      const alto = Math.max(1, Math.round(alt * (1 - x * x / (meia * meia + 5)) * (1 + onda)));
      g.fillRect(cx + x, base - 5 - alto, 1, alto);
    }
  }
}
// o que esta passando na tela do PC: a fogueira (coordenadas da tela, 0,0 no canto dela)
function telaDoPC(g, t, dt) {
  const { sw: w, gy, ceu, pisca } = cena_menu, cx = Math.round(w / 2);
  g.drawImage(ceu, 0, 0);
  for (const s of pisca) {
    const a = 0.5 + 0.5 * Math.sin(t * s.v + s.f); if (a < 0.45) continue;
    g.fillStyle = 'rgba(240,238,255,' + a.toFixed(2) + ')'; g.fillRect(s.x, s.y, 1, 1);
    if (s.grande && a > 0.75) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
  }
  const volta = t % 9, n = Math.floor(t / 9);   // estrela cadente de vez em quando
  if (volta < 0.7) {
    const x0 = w * (0.2 + hash(n, 3, 3) * 0.6), y0 = gy * (0.1 + hash(n, 5, 5) * 0.3);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,250,225,' + ((1 - i / 14) * (1 - volta)).toFixed(2) + ')'; g.fillRect(Math.round(x0 + volta * 120 - i * 2), Math.round(y0 + volta * 56 - i), 2, 1); }
  }
  const tremor = 1 + Math.sin(t * 11) * 0.07 + Math.sin(t * 5.3) * 0.05, fogoY = gy + 6;
  g.globalCompositeOperation = 'lighter';
  const brilho = g.createRadialGradient(cx, fogoY - 10, 4, cx, fogoY - 10, 120 * tremor);
  brilho.addColorStop(0, 'rgba(255,136,44,.34)'); brilho.addColorStop(0.45, 'rgba(200,90,40,.12)'); brilho.addColorStop(1, 'rgba(160,70,40,0)');
  g.fillStyle = brilho; g.fillRect(cx - 130, fogoY - 140, 260, 200);
  g.globalCompositeOperation = 'source-over';
  let fogoPronto = false;
  for (const [quem, dx, dy, esquerda, atraso] of RODA) {
    if (dy > 0 && !fogoPronto) { pintarFogueira(g, cx, fogoY, t); fogoPronto = true; }
    const folha = (esquerda ? espelho : imgs)[quem + 'Estrelas']; if (!folha) continue;
    const x = cx + dx - 40, y = gy + dy - 62;
    g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(cx + dx - 26, gy + dy - 1, 52, 2); g.fillRect(cx + dx - 20, gy + dy + 1, 40, 1);
    g.drawImage(sentadoNoFogo(folha, quadroCiclo(t + atraso), dx < 0 ? 1 : -1), Math.round(x), Math.round(y));
  }
  if (faiscas.length < 16 && Math.random() < dt * 9) faiscas.push({ x: cx + (Math.random() - 0.5) * 12, y: fogoY - 20, vx: (Math.random() - 0.5) * 9, vy: -14 - Math.random() * 20, vida: 1 });
  for (const f of faiscas) { f.x += f.vx * dt + Math.sin(t * 3 + f.y * 0.1) * dt * 6; f.y += f.vy * dt; f.vida -= dt * 0.55; if (f.vida > 0) { g.fillStyle = f.vida > 0.55 ? '#ffd45e' : '#e0601f'; g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); } }
  faiscas = faiscas.filter(f => f.vida > 0);
  for (let i = 0; i < 4; i++) {   // fumaca
    const u = (t * 0.17 + i / 4) % 1;
    g.fillStyle = 'rgba(170,160,190,' + (0.14 * (1 - u)).toFixed(3) + ')';
    const lado = 3 + Math.round(u * 6); g.fillRect(Math.round(cx + Math.sin(t * 0.8 + i * 2) * u * 12 - lado / 2), Math.round(fogoY - 30 - u * 70), lado, lado);
  }
  for (let i = 0; i < 7; i++) {   // vagalumes
    const a = Math.sin(t * (0.7 + i * 0.13) + i * 4); if (a < 0.2) continue;
    g.fillStyle = 'rgba(206,255,140,' + (a * 0.85).toFixed(2) + ')';
    g.fillRect(Math.round((hash(i, 43, 2) * w + Math.sin(t * 0.3 + i) * 18) % w), Math.round(gy - 14 - hash(i, 47, 3) * 40 + Math.cos(t * 0.5 + i) * 6), 1, 1);
  }
}
const LOOPS_MENU = [['musica_menu', 1, 1.4], ['amb_chuva_janela', 1, 1], ['amb_fogueira', 0.45, 0.7]];
function desenharInicio(dt) {
  medirMenu(); menuT += dt;
  if (audioPronto()) for (const [som_, vol, entra] of LOOPS_MENU) if (!loopsMenu[som_]) loopsMenu[som_] = abrirLoop(som_, { canal: 'amb', vol, entra });
  el('inicioSom').style.display = audioPronto() ? 'none' : 'block';
  if (ambDesejado.length) somAmbiente([]);   // o fundo do jogo fica quieto no menu
  const t = menuT, { x0, y0, sw, sh, sala, vidro, led } = cena_menu, g = inicioTela.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sala, 0, 0);
  chuvaNaJanela(g, t); vaporDoCafe(g, t);
  g.save(); g.beginPath(); g.rect(x0, y0, sw, sh); g.clip(); g.translate(x0, y0);
  telaDoPC(g, t, dt);
  g.restore();
  g.drawImage(vidro, x0, y0);
  g.fillStyle = Math.sin(t * 2) > -0.6 ? '#7dff8a' : '#2f6a40'; g.fillRect(led.x, led.y, 2, 2);
}

function paginaInicio(nome) { for (const id of PAGINAS) el(id).classList.toggle('ativa', id === nome); el('inicioTitulo').style.visibility = nome === 'pgMenu' ? '' : 'hidden'; }
function abrirInicio() {
  noMenu = true; faiscas = [];
  inicioEl.classList.add('aberto'); document.body.classList.add('noMenu');
  fecharPaineis(); paginaInicio('pgMenu'); soltarTudo();
}
function fecharInicio() {
  noMenu = false;
  inicioEl.classList.remove('aberto'); document.body.classList.remove('noMenu');
  for (const l of Object.values(loopsMenu)) if (l) { try { const a = audioCtx.currentTime; l.ganho.gain.setTargetAtTime(0, a, 0.35); l.fonte.stop(a + 1.6); } catch (e) {} }
  loopsMenu = {};
}
function paginaPersonagem() {
  for (const q of ['lm', 'chaz', 'rilley', 'frankie']) {
    const c = el('carta_' + q), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 52, 64);
    if (imgs[q + 'Parado']) g.drawImage(imgs[q + 'Parado'], 0, 0, 52, 64, 0, 0, 52, 64);
  }
  paginaInicio('pgPersonagem');
}
function paginaDificuldade() {
  const chance = SV.infeccao.chance;
  for (const d of ['facil', 'medio', 'dificil', 'hardcore']) el('chance_' + d).textContent = 'infecção por mordida: ' + Math.round(chance[d] * 100) + '%';
  paginaInicio('pgDificuldade');
}
// jogando a historia, "Pular cena" segue pra proxima; no fim volta pro menu
const ORDEM_HISTORIA = ['elevador', 'rua', 'apartamento3', 'corredor4', 'apartamento5', 'apartamento6'];
let naHistoria = false;
function pularCena() {
  const i = ORDEM_HISTORIA.indexOf(cena.id);
  sairDaCena(true);
  if (!naHistoria) return;
  if (i >= 0 && i + 1 < ORDEM_HISTORIA.length) comecarCena(ORDEM_HISTORIA[i + 1]); else abrirInicio();
}
function comecarHistoria(d) {
  naHistoria = true; mudarDificuldade(d); fecharInicio();
  if (cena.ativa) sairDaCena(false);
  comecarCena(CENA_INICIO);
}
function comecarTeste() { naHistoria = false; fecharInicio(); if (cena.ativa) sairDaCena(false); somAmbiente(null); }

function clique(id, fn) { const b = el(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); fn(); }); }
clique('btJogar', paginaPersonagem);
clique('btTeste', comecarTeste);
clique('btCreditos', () => paginaInicio('pgCreditos'));
clique('btOpcoes', () => paginaInicio('pgOpcoes'));
clique('voltarOpc', () => paginaInicio('pgMenu'));
clique('btCheiaInicio', () => el('btCheia').click());
clique('btSomInicio', () => { el('btSom').click(); el('btSomInicio').textContent = el('btSom').textContent; });
clique('persLm', paginaDificuldade);
for (const d of ['facil', 'medio', 'dificil', 'hardcore']) clique('df_' + d, () => comecarHistoria(d));
clique('voltarPers', () => paginaInicio('pgMenu'));
clique('voltarDif', paginaPersonagem);
clique('voltarCred', () => paginaInicio('pgMenu'));
clique('btInicio', () => { if (cena.ativa) sairDaCena(false); abrirInicio(); });
