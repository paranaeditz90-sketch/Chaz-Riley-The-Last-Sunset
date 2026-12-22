/* ---------- menu inicial: a arte ----------
   Uma mesa num quarto, fim de tarde com chuva. No meio, um PC de tubo; na esquerda, folhagem e cafe quente; na
   direita, a janela. Tudo e pintado aqui em pixel de verdade (1 pixel de arte = varios da tela), com degrades
   pontilhados em vez de transparencia lisa. O que nao se mexe e pintado uma vez so (pintarFundo, pintarFrente).
   Os personagens sao os sprites do jogo (*_estrelas e *_parado); aqui so entra a luz em cima deles. */
const corRgb = {};
function rgbDe(c) { return corRgb[c] || (corRgb[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
function ret(g, x, y, l, a, cor) { g.fillStyle = cor; g.fillRect(x, y, l, a); }
// caixa com o canto comido em r pixels
function caixaPx(g, x, y, l, a, r, cor) {
  g.fillStyle = cor;
  for (let i = 0; i < r; i++) { const d = r - Math.floor(Math.sqrt(r * r - (r - i - 0.5) * (r - i - 0.5)) + 0.5); g.fillRect(x + d, y + i, l - 2 * d, 1); g.fillRect(x + d, y + a - 1 - i, l - 2 * d, 1); }
  g.fillRect(x, y + r, l, a - 2 * r);
}
function elipsePx(g, cx, cy, rx, ry, cor) {
  g.fillStyle = cor;
  for (let y = -ry; y <= ry; y++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.4) * (ry + 0.4))))); g.fillRect(cx - m, cy + y, 2 * m + 1, 1); }
}
// degrade vertical pontilhado entre as cores da lista
function degradePx(g, x, y, l, a, cores) {
  const c = novoCanvas(l, a), q = c.getContext('2d'), im = q.createImageData(l, a), n = cores.length - 1, C = cores.map(rgbDe);
  for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) {
    const p = j / Math.max(1, a - 1) * n, k = Math.min(n - 1, Math.floor(p)), f = Math.max(0, Math.min(1, (p - k - 0.5) * 1.7 + 0.5));
    const v = C[f > bayer(i, j) ? k + 1 : k], o = (j * l + i) * 4;
    im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 255;
  }
  q.putImageData(im, 0, 0); g.drawImage(c, x, y);
}
// luz em degraus pontilhados; devolve um canvas pra somar com 'lighter'
function luzPx(l, a, cx, cy, rx, ry, cor, forca, degraus) {
  const c = novoCanvas(l, a), q = c.getContext('2d'), im = q.createImageData(l, a), v = rgbDe(cor);
  for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) {
    const d = Math.sqrt(((x - cx) / rx) * ((x - cx) / rx) + ((y - cy) / ry) * ((y - cy) / ry)); if (d >= 1) continue;
    const s = Math.floor((1 - d) * (1 - d * 0.4) * degraus + bayer(x, y)) / degraus, o = (y * l + x) * 4;
    im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 255 * forca * s;
  }
  q.putImageData(im, 0, 0); return c;
}
function somarLuz(g, luz, x, y) { g.globalCompositeOperation = 'lighter'; g.drawImage(luz, x || 0, y || 0); g.globalCompositeOperation = 'source-over'; }

// ---------- letras ----------
const LETRAS = { C: '01110 11011 11000 11000 11000 11011 01110', H: '11011 11011 11011 11111 11011 11011 11011', A: '01110 11011 11011 11111 11011 11011 11011', Z: '11111 00011 00110 01100 11000 11000 11111',
  '&': '01100 10010 10100 01000 10101 10010 01101', R: '11110 11011 11011 11110 11110 11011 11011', I: '11 11 11 11 11 11 11', L: '11000 11000 11000 11000 11000 11000 11111', E: '11111 11000 11000 11110 11000 11000 11111',
  Y: '11011 11011 11011 01110 00100 00100 00100', T: '11111 00100 00100 00100 00100 00100 00100', S: '01111 11000 11000 01110 00011 00011 11110', ' ': '000 000 000 000 000 000 000' };
LETRAS.T = '111111 001100 001100 001100 001100 001100 001100'; LETRAS.Y = '110011 110011 110011 011110 001100 001100 001100';
function larguraLetras(txt, esp) { let l = 0; for (const c of txt) l += LETRAS[c].split(' ')[0].length + esp; return l - esp; }
function letrasPx(g, txt, x, y, esp, cor) {
  g.fillStyle = cor;
  for (const c of txt) { const L = c === ' ' ? ['000'] : LETRAS[c].split(' '); L.forEach((lin, j) => { for (let i = 0; i < lin.length; i++) if (lin[i] === '1') g.fillRect(x + i, y + j, 1, 1); }); x += L[0].length + esp; }
}
// as letras grandes de SUNSET (17 x 20), montadas com blocos
const GRANDES = {
  S: [[2, 0, 13, 5], [0, 2, 6, 8], [2, 8, 13, 5], [11, 10, 6, 8], [2, 15, 13, 5], [11, 2, 6, 4], [0, 14, 6, 4]],
  U: [[0, 0, 6, 18], [11, 0, 6, 18], [2, 15, 13, 5]],
  N: [[0, 0, 5, 20], [12, 0, 5, 20], [5, 2, 2, 7], [7, 5, 3, 7], [10, 8, 2, 7]],
  E: [[0, 0, 6, 20], [0, 0, 16, 5], [0, 8, 14, 5], [0, 15, 16, 5]],
  T: [[0, 0, 17, 5], [5, 0, 7, 20]] };
function pintarLogo() {
  const L = 6 * 19 - 2, w = L + 60, h = 56, c = novoCanvas(w, h), g = c.getContext('2d'), x0 = 30, y0 = 30, cx = w >> 1;
  // o sol se pondo atras da palavra, entre THE e LAST, cortado em faixas
  const FAIXA = ['#fff0b8', '#ffdf94', '#ffc274', '#fba266', '#f08066', '#d9626c'], r = 17;
  for (let y = -r - 2; y <= 0; y++) { const m = Math.floor(Math.sqrt((r + 2) * (r + 2) - y * y)); ret(g, cx - m, y0 + y, 2 * m, 1, '#1b0f33'); }
  for (let y = -r; y <= -4; y++) { if (y === -6 || y === -10) continue; const m = Math.floor(Math.sqrt(r * r - y * y)); ret(g, cx - m, y0 + y, 2 * m, 1, FAIXA[Math.min(5, Math.floor((y + r) / 3))]); }
  const m = novoCanvas(w, h), q = m.getContext('2d'); q.fillStyle = '#fff';
  'SUNSET'.split('').forEach((l, i) => { for (const [x, y, a, b] of GRANDES[l]) q.fillRect(x0 + i * 19, y0, 0, 0), q.fillRect(x0 + i * 19 + x, y0 + y, a, b); });
  const pinta = cor => { const k = novoCanvas(w, h), z = k.getContext('2d'); z.drawImage(m, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = cor; z.fillRect(0, 0, w, h); return k; };
  const esc = pinta('#1b0f33'), lado = pinta('#8a2f55');
  for (let y = -2; y <= 4; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y > 2 ? y - 2 : y) < 4) g.drawImage(esc, x, y);
  g.drawImage(lado, 0, 1); g.drawImage(lado, 0, 2);
  const face = novoCanvas(w, h), f = face.getContext('2d');
  degradePx(f, 0, y0, w, 20, ['#fff4d2', '#ffe2a0', '#ffc07a', '#f98f68', '#e2686e']);
  f.globalCompositeOperation = 'destination-in'; f.drawImage(m, 0, 0); g.drawImage(face, 0, 0);
  g.fillStyle = '#fffbea';   // brilho na quina de cima de cada letra
  'SUNSET'.split('').forEach((l, i) => { const X = x0 + i * 19; if (l === 'N' || l === 'U') { const m = l === 'N' ? 5 : 6; g.fillRect(X, y0, m, 1); g.fillRect(X + 17 - m, y0, m, 1); } else g.fillRect(X + (l === 'S' ? 2 : 0), y0, l === 'S' ? 13 : l === 'E' ? 16 : 17, 1); });
  const contornado = (txt, x, y, esp, cor) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [0, 2], [1, 2], [-1, 2]]) letrasPx(g, txt, x + a, y + b, esp, '#1b0f33'); letrasPx(g, txt, x, y, esp, cor); };
  contornado('CHAZ & RILLEY', Math.round(cx - larguraLetras('CHAZ & RILLEY', 2) / 2), 4, 2, '#ffd3c4');
  contornado('THE', cx - 25 - larguraLetras('THE', 5), 18, 5, '#fff4d2'); contornado('LAST', cx + 24, 18, 3, '#fff4d2');
  return c;
}

// ---------- a sala ----------
// atras: a parede e o lado de fora da janela (a chuva cai por cima disto)
function pintarFundo(m) {
  const { w, h, x0, y0, sw, sh, mesa, jan } = m, c = novoCanvas(w, h), g = c.getContext('2d');
  degradePx(g, 0, 0, w, mesa, ['#17132f', '#1c1738', '#241c44', '#2d2250', '#382a59']);
  for (let x = (w >> 1) % 22; x < w; x += 22) for (let y = 8; y < mesa; y += 22) { const d = ((x / 22 | 0) + (y / 22 | 0)) % 2 * 11; ret(g, x, y + d, 1, 3, '#33285a'); ret(g, x - 1, y + d + 1, 3, 1, '#33285a'); }   // papel de parede
  somarLuz(g, luzPx(w, mesa, x0 + sw / 2, y0 + sh * 0.55, sw * 0.86, sh * 0.95, '#7a5ab8', 0.42, 7));
  // a paisagem
  const { x, y, l, a } = jan, hor = Math.round(a * 0.74);
  degradePx(g, x, y, l, hor, ['#1f2650', '#292c5c', '#3a3569', '#544076', '#784d7e', '#a65f7c', '#d57b72', '#f0a070']);
  ret(g, x, y + hor, l, a - hor, '#4a3560');
  for (const [dx, dy, larg, cor] of [[0.02, 0.2, 0.5, '#33335f'], [0.4, 0.26, 0.6, '#3f3868'], [0.1, 0.42, 0.55, '#5a4275'], [0.55, 0.5, 0.45, '#8a5478'], [0.0, 0.6, 0.4, '#b0677a']]) {
    const nx = x + Math.round(dx * l), ny = y + Math.round(dy * a), nl = Math.round(larg * l);
    for (let i = 0; i < 4; i++) ret(g, nx + [6, 2, 0, 5][i], ny + i, Math.max(1, nl - [16, 6, 0, 9][i]), 1, cor);
  }
  const predios = (sem, min, var_, cor, borda, luz) => {
    for (let px = x - Math.floor(hash(sem, 1, 1) * 6), i = 0; px < x + l; i++) {
      const pl = 9 + Math.floor(hash(i, sem, 2) * 9), pa = Math.round(a * (min + hash(i, sem, 3) * var_)), py = y + a - pa, ini = Math.max(x, px), fim = Math.min(x + l, px + pl);
      ret(g, ini, py, fim - ini, pa, cor); if (px >= x) ret(g, px, py, 1, pa, borda); ret(g, ini, py, fim - ini, 1, borda);
      if (hash(i, sem, 4) > 0.55 && px + 3 > x && px + 7 < x + l) { ret(g, px + 3, py - 3, 4, 3, cor); ret(g, px + 4, py - 7, 1, 4, cor); }
      if (luz) for (let yy = py + 3; yy < y + a - 2; yy += 4) for (let xx = px + 2; xx < px + pl - 2; xx += 3) if (xx > x && xx < x + l - 1 && hash(xx, yy, sem) > 0.66) ret(g, xx, yy, 1, 2, hash(yy, xx, sem) > 0.4 ? '#ffd08a' : '#f79a6a');
      px += pl + (hash(i, sem, 5) > 0.7 ? 2 : 0);
    }
  };
  predios(7, 0.3, 0.2, '#6b4672', '#7d5179', false);
  predios(3, 0.2, 0.2, '#41305f', '#533c6e', true);
  predios(5, 0.08, 0.16, '#241c42', '#352a55', true);
  return c;
}
// na frente: caixilho, cortina, mesa, monitor, cafe, livros e toca-fitas (transparente onde nao tem nada)
function pintarFrente(m) {
  const { w, h, x0, y0, sw, sh, mesa, jan, cafe, fita, livros } = m, c = novoCanvas(w, h), g = c.getContext('2d');
  // caixilho
  const { x, y, l, a } = jan, M = '#8b6a86', MC = '#b48fa0', ME = '#5a4166', K = '#140f28';
  ret(g, x - 6, y - 6, l + 12, 1, K); ret(g, x - 5, y - 5, l + 10, 5, M); ret(g, x - 5, y - 5, l + 10, 1, MC); ret(g, x, y - 1, l, 1, ME);
  ret(g, x + l, y - 5, 5, a + 5, M); ret(g, x + l + 5, y - 6, 1, a + 6, K); ret(g, x + l, y, 1, a, ME);
  const mx_ = jan.meio, my_ = y + Math.round(a * 0.36);
  ret(g, mx_ - 1, y, 4, a, M); ret(g, mx_ - 1, y, 1, a, MC); ret(g, mx_ + 2, y, 1, a, ME);
  ret(g, x, my_, l, 4, M); ret(g, x, my_, l, 1, MC); ret(g, x, my_ + 3, l, 1, ME);
  ret(g, x - 8, y + a, l + 20, 6, M); ret(g, x - 8, y + a, l + 20, 2, MC); ret(g, x - 8, y + a + 5, l + 20, 1, ME); ret(g, x - 8, y + a + 6, l + 20, 1, K);
  // cortina presa no canto
  const cl = Math.min(26, Math.round((w - x0 - sw) * 0.27)), fundoC = mesa + 4;
  for (let yy = 0; yy < fundoC; yy++) {
    const aperto = yy < fundoC * 0.62 ? cl - Math.round(Math.pow(yy / (fundoC * 0.62), 2) * cl * 0.42) : Math.round(cl * 0.58 + Math.pow((yy - fundoC * 0.62) / (fundoC * 0.38), 0.7) * cl * 0.24);
    for (let i = 0; i < aperto; i++) {
      const dobra = Math.sin((i / aperto) * 15 + 0.6), xx = w - 1 - i;
      ret(g, xx, yy, 1, 1, i === aperto - 1 ? '#f0a58c' : i === aperto - 2 ? '#b8657a' : dobra > 0.45 ? '#8a4a72' : dobra > -0.35 ? '#6c3a63' : '#4c2a52');
    }
  }
  const ny = Math.round(fundoC * 0.62), nl = Math.round(cl * 0.58) + 1; ret(g, w - nl, ny - 1, nl, 4, '#e9b06a'); ret(g, w - nl, ny + 2, nl, 1, '#a8693f');
  ret(g, x0 + sw, 1, w, 3, '#2a1c3c'); ret(g, x0 + sw, 1, w, 1, '#6a4a72');

  // mesa
  const topo = mesa - 11;
  degradePx(g, 0, topo, w, h - topo, ['#7a4a5c', '#6a3f55', '#57344d', '#452b45', '#38233d']);
  ret(g, 0, topo, w, 1, '#b8747a'); ret(g, 0, topo - 1, w, 1, K);
  for (let i = 0; i < w / 9; i++) { const yy = topo + 3 + Math.floor(hash(i, 5, 90) * (h - topo - 4)); ret(g, Math.floor(hash(i, 3, 90) * w), yy, 8 + Math.floor(hash(i, 7, 90) * 26), 1, hash(i, 9, 90) > 0.5 ? 'rgba(255,190,160,.10)' : 'rgba(30,14,40,.22)'); }
  somarLuz(g, luzPx(w, h - topo, x0 + sw / 2, 4, sw * 0.62, 34, '#8a6ad8', 0.42, 6), 0, topo);
  somarLuz(g, luzPx(w, h - topo, x0 + sw + 62, 6, 64, 30, '#ff9a70', 0.3, 5), 0, topo);

  pintarMonitor(g, m);
  pintarLivros(g, livros.x, livros.y);
  pintarCafe(g, cafe.x, cafe.y);
  if (fita) pintarTocaFitas(g, fita.x, fita.y);
  return c;
}
// o teclado fica numa camada so dele, na frente de tudo: quando a camera entra na tela do PC, ele nao sai do lugar.
// As teclas de verdade sao botoes HTML por cima
function pintarTeclado(m) {
  const { w, h } = m, { x: tx, y: ty, l: tl, a: ta } = m.tec, c = novoCanvas(w, h), g = c.getContext('2d'), K = '#140f28';
  ret(g, tx - 3, ty + 2, tl + 8, h, 'rgba(18,10,34,.45)');
  caixaPx(g, tx - 1, ty - 1, tl + 2, ta + 12, 4, K); caixaPx(g, tx, ty, tl, ta + 10, 3, '#7c6f94'); ret(g, tx + 3, ty, tl - 6, 1, '#c3b4cc'); ret(g, tx, ty + 3, 1, ta, '#a093b0'); ret(g, tx + tl - 1, ty + 3, 1, ta, '#574b72');
  caixaPx(g, tx + 4, ty + 3, tl - 8, ta + 10, 2, '#2a2140');
  for (let k = tx + 7, i = 0; k < tx + tl - 12; k += 11, i++) {   // fileira miuda de cima
    const cor = i === 0 ? ['#e8876a', '#f7ab86', '#9a4a48'] : i % 5 === 4 ? ['#8d80a8', '#a99cc0', '#5b4f78'] : ['#c9bccb', '#e4d8df', '#81748f'];
    ret(g, k, ty + 5, 9, 4, cor[0]); ret(g, k, ty + 5, 9, 1, cor[1]); ret(g, k, ty + 8, 9, 1, cor[2]);
  }
  return c;
}
function pintarMonitor(g, m) {
  const { x0, y0, sw, sh, mesa } = m, K = '#140f28', x = x0 - 10, y = y0 - 8, l = sw + 20, a = sh + 22, cx = x0 + (sw >> 1);
  // pe e sombra na mesa
  elipsePx(g, cx, mesa + 1, (l >> 1) + 2, 4, 'rgba(18,10,34,.5)');
  ret(g, cx - 48, y + a - 1, 96, mesa - y - a + 3, K); ret(g, cx - 47, y + a, 94, mesa - y - a + 1, '#574b72'); ret(g, cx - 47, y + a, 94, 1, '#3c3258');
  // corpo
  caixaPx(g, x - 1, y - 1, l + 2, a + 2, 6, K); caixaPx(g, x, y, l, a, 5, '#8b7ea2');
  caixaPx(g, x + 1, y + 1, l - 2, 5, 2, '#a599b8'); ret(g, x + 5, y, l - 10, 1, '#d3c6d6'); ret(g, x, y + 5, 1, a - 10, '#b3a6c2');
  ret(g, x + l - 2, y + 5, 2, a - 10, '#64577f'); ret(g, x + 5, y + a - 2, l - 10, 2, '#5a4e76'); ret(g, x + 3, y + a - 3, l - 6, 1, '#756890');
  for (let i = 0; i < l * a / 60; i++) { const px_ = x + 3 + Math.floor(hash(i, 2, 77) * (l - 6)), py = y + 3 + Math.floor(hash(i, 4, 77) * (a - 6)); ret(g, px_, py, 1, 1, hash(i, 6, 77) > 0.5 ? '#94879f' : '#82759a'); }   // plastico velho
  // moldura funda em volta da tela
  caixaPx(g, x0 - 5, y0 - 4, sw + 10, sh + 8, 5, '#4a3f66'); ret(g, x0, y0 + sh + 3, sw, 1, '#b3a6c2'); ret(g, x0 + sw + 4, y0 + 2, 1, sh - 4, '#a093b0');
  caixaPx(g, x0 - 4, y0 - 3, sw + 8, sh + 6, 4, '#2b2142'); caixaPx(g, x0 - 2, y0 - 2, sw + 4, sh + 4, 4, '#0c0818');
  // queixo: plaqueta, grade de som, botoes e luz
  const qy = y0 + sh + 6;
  ret(g, x0 + 2, qy, 34, 6, '#3a2f55'); ret(g, x0 + 2, qy + 5, 34, 1, '#a599b8');
  for (let i = 0; i < 4; i++) ret(g, x0 + 5 + i * 3, qy + 2, 2, 1, ['#ffd98a', '#f98f68', '#d2586c', '#7a4a8a'][i]); ret(g, x0 + 20, qy + 2, 12, 1, '#8b7ea2');
  for (let i = 0; i < 9; i++) { ret(g, cx - 18 + i * 4, qy, 2, 5, '#4a3f66'); ret(g, cx - 16 + i * 4, qy, 1, 5, '#a599b8'); }
  for (let i = 0; i < 3; i++) { ret(g, x0 + sw - 44 + i * 9, qy, 7, 5, '#5f5379'); ret(g, x0 + sw - 44 + i * 9, qy, 7, 1, '#b3a6c2'); ret(g, x0 + sw - 44 + i * 9, qy + 4, 7, 1, '#40355c'); }
  caixaPx(g, x0 + sw - 12, qy - 1, 9, 7, 2, '#40355c');
  // adesivos: nuvem rosa, solzinho e os bilhetes na lateral
  const bx = x0 + sw + 2;
  for (const [yy, cor, som_, tr] of [[0.2, '#ffd98a', '#d99a5a', [6, 4, 7]], [0.34, '#f5a3a8', '#c06a80', [5, 7, 3]]]) { const by = y0 + Math.round(sh * yy); ret(g, bx - 1, by + 1, 14, 14, 'rgba(20,12,40,.45)'); ret(g, bx, by, 13, 13, cor); ret(g, bx, by, 13, 2, som_); ret(g, bx + 10, by + 10, 3, 3, som_); tr.forEach((t, i) => ret(g, bx + 2, by + 4 + i * 3, t + 1, 1, '#7a4456')); }
  const ax = x - 1, ay = y0 + Math.round(sh * 0.72);
  caixaPx(g, ax, ay + 2, 11, 5, 2, '#fff0f0'); caixaPx(g, ax + 2, ay - 1, 7, 6, 2, '#fff0f0'); caixaPx(g, ax + 1, ay + 3, 9, 3, 1, '#f3b3c6'); caixaPx(g, ax + 3, ay, 5, 4, 2, '#f9cdd8');
}
function pintarLivros(g, x, y) {   // y = mesa
  const K = '#140f28';
  ret(g, x - 2, y - 1, 52, 4, 'rgba(18,10,34,.4)');
  for (const [dx, dy, l, a, cor, cl, es, faixa] of [[0, 0, 46, 9, '#35618a', '#5287ab', '#234063', '#e9d6a8'], [3, 9, 41, 8, '#a34a5c', '#c86a72', '#6f2d48', '#ffd98a'], [-2, 17, 42, 7, '#4f7a62', '#74a07c', '#33544c', '#efe2cc']]) {
    const by = y - dy - a; ret(g, x + dx - 1, by - 1, l + 2, a + 2, K); ret(g, x + dx, by, l, a, cor); ret(g, x + dx, by, l, 1, cl); ret(g, x + dx, by + a - 1, l, 1, es);
    ret(g, x + dx + l - 9, by, 2, a, faixa); ret(g, x + dx + l - 5, by, 1, a, faixa); ret(g, x + dx + 8, by + (a >> 1), 16, 1, faixa);
  }
}
function pintarCafe(g, x, y) {   // x = meio da xicara, y = base
  const K = '#140f28';
  elipsePx(g, x + 2, y + 2, 25, 4, 'rgba(18,10,34,.45)');
  elipsePx(g, x, y, 23, 4, K); elipsePx(g, x, y - 1, 22, 3, '#d9c6cf'); elipsePx(g, x, y - 1, 16, 2, '#a88fa8'); ret(g, x - 15, y - 4, 30, 1, '#f7e9e2');
  // asa
  caixaPx(g, x - 25, y - 26, 13, 17, 5, K); caixaPx(g, x - 24, y - 25, 12, 15, 5, '#c9aeb8'); ret(g, x - 20, y - 25, 7, 2, '#f0dcd8'); caixaPx(g, x - 21, y - 22, 8, 9, 3, K); caixaPx(g, x - 20, y - 21, 8, 7, 2, '#3a2850');
  // corpo
  for (let i = 0; i < 31; i++) {
    const m = i > 24 ? 16 - Math.round(Math.pow((i - 24) / 6, 2) * 5) : 16, yy = y - 33 + i;
    ret(g, x - m - 1, yy, 2 * m + 2, 1, K); ret(g, x - m, yy, 2 * m, 1, '#ecdbd4');
    ret(g, x - m, yy, 5, 1, '#b99fb0'); ret(g, x - m + 5, yy, 3 + (yy & 1), 1, '#d6c0c6'); ret(g, x + m - 4, yy, 3, 1, '#fff6ea'); ret(g, x + m - 1, yy, 1, 1, '#c9a8ee');
  }
  ret(g, x - 12, y - 2, 24, 1, K);
  // o solzinho na louca
  for (let j = -8; j <= 0; j++) if (j !== -3 && j !== -1) { const m = Math.floor(Math.sqrt(72 - j * j)); ret(g, x - m + 1, y - 9 + j, 2 * m, 1, j < -5 ? '#ffc274' : j < -3 ? '#f98f68' : '#d2586c'); }
  // boca e cafe
  elipsePx(g, x - 1, y - 33, 17, 4, K); elipsePx(g, x - 1, y - 33, 16, 3, '#fff6ea'); elipsePx(g, x - 1, y - 32, 13, 2, '#4a2430'); elipsePx(g, x + 1, y - 32, 9, 1, '#6f3a34'); ret(g, x + 3, y - 33, 5, 1, '#b5704c');
}
function pintarTocaFitas(g, x, y) {   // canto de cima; 46 x 27
  const K = '#140f28';
  ret(g, x - 1, y + 26, 50, 3, 'rgba(18,10,34,.45)');
  ret(g, x + 10, y - 5, 26, 1, K); ret(g, x + 9, y - 4, 1, 4, K); ret(g, x + 36, y - 4, 1, 4, K); ret(g, x + 10, y - 4, 26, 1, '#a599b8');
  caixaPx(g, x - 1, y - 1, 48, 29, 3, K); caixaPx(g, x, y, 46, 27, 2, '#c4574f'); ret(g, x + 2, y, 42, 1, '#ee8a72'); ret(g, x + 2, y + 26, 42, 1, '#7e3044'); ret(g, x + 45, y + 2, 1, 23, '#8f3a46');
  caixaPx(g, x + 9, y + 4, 28, 14, 2, K); caixaPx(g, x + 10, y + 5, 26, 12, 1, '#2f2647'); ret(g, x + 12, y + 6, 22, 2, '#f0dcc4'); ret(g, x + 12, y + 8, 22, 1, '#f98f68');
  for (const dx of [3, 39]) for (let i = 0; i < 4; i++) ret(g, x + dx, y + 5 + i * 3, 4, 1, '#7e3044');
  for (let i = 0; i < 5; i++) { ret(g, x + 11 + i * 5, y + 20, 4, 3, '#f0dcc4'); ret(g, x + 11 + i * 5, y + 22, 4, 1, '#a88fa8'); }
}
// folhagem de palmeira entrando pelo canto de cima, como na referencia: laminas compridas e finas, caindo.
// larg/alto = o espaco livre a esquerda do PC e acima do cafe. Cada galho num canvas, pra balancar sozinho
function pintarGalhos(larg, alto) {
  const ex = larg / 96, ey = alto / 112, e = Math.max(0.6, Math.min(1.35, (ex + ey) / 2));
  // comeco x, ponta x, ponta y, quanto sobe no meio, tamanho da folha, tom, folhas de cada lado
  return [[30, 94, 30, 4, 30, 0, 9], [-6, 24, 96, 20, 29, 0, 9], [6, 66, 80, 22, 34, 1, 10], [-10, 44, 60, 12, 30, 1, 8], [10, 88, 52, 27, 35, 2, 11]].map(([ini, fx, fy, sobe, tam, tom, nf], n) => {
    const w = Math.ceil(134 * ex + 20), h = Math.ceil(alto + 24), c = novoCanvas(w, h), g = c.getContext('2d');
    const [esc, med, cla] = [['#171c3a', '#20304c', '#2c4259'], ['#1a3444', '#27574f', '#41805f'], ['#1f4848', '#357657', '#86ba72']][tom];
    const P0 = [ini * ex, -5], P2 = [fx * ex, fy * ey], P1 = [(ini + fx) * 0.5 * ex + 6, (fy * 0.5 - sobe) * ey];
    const ponto = u => [(1 - u) * (1 - u) * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0], (1 - u) * (1 - u) * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1]];
    const folha = (x, y, a, comp) => {   // uma lamina: abre rapido, afina devagar ate a ponta e cai com o peso
      for (let i = 0; i < comp; i++) {
        const u = i / comp, gr = u < 0.1 ? 1 : u < 0.55 ? 3 : u < 0.82 ? 2 : 1, X = Math.round(x), Y = Math.round(y), pe = Math.abs(Math.sin(a)) > 0.75;
        if (pe) { ret(g, X - (gr >> 1), Y, gr, 1, med); ret(g, X - (gr >> 1), Y, 1, 1, esc); if (gr > 1) ret(g, X - (gr >> 1) + gr - 1, Y, 1, 1, cla); }
        else { ret(g, X, Y - (gr >> 1), 1, gr, med); ret(g, X, Y - (gr >> 1) + gr - 1, 1, 1, esc); if (gr > 1) ret(g, X, Y - (gr >> 1), 1, 1, cla); }
        x += Math.cos(a); y += Math.sin(a); a += (Math.PI / 2 - a) * 0.055;
      }
    };
    for (let i = 1; i <= nf; i++) {
      const u = 0.1 + 0.9 * i / nf, [x, y] = ponto(u), [x1, y1] = ponto(u - 0.03), d = Math.atan2(y - y1, x - x1), comp = Math.round((Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.55)) * tam) * e * (0.86 + hash(i, n, 8) * 0.24));
      folha(x, y, d - 0.95 + u * 0.75, comp * 0.8); folha(x, y, d + 0.95 - u * 0.6, comp);
    }
    for (let i = 0; i <= 120; i++) { const [x, y] = ponto(i / 120); ret(g, Math.round(x), Math.round(y), 2, 1, cla); ret(g, Math.round(x), Math.round(y) + 1, 2, 1, esc); }
    return { c, tom, w, h, f: n * 1.7 };
  });
}
function balancarGalhos(g, galhos, t) {
  for (const { c, w, h, f, tom } of galhos) for (let x = 0; x < w; x += 6) {
    const d = Math.round(Math.sin(t * 0.75 + f - x * 0.018) * (x / w) * (2.2 + tom * 0.6) + Math.sin(t * 1.9 + f) * (x / w) * 0.6);
    g.drawImage(c, x, 0, 6, h, x, d - 2, 6, h);
  }
}

// ---------- a tela do PC ----------
// o fim de tarde na roca: ceu, serra, a cidade ao longe, pinheiros nas pontas e o gramado
function pintarCampo(w, h, chao) {
  const c = novoCanvas(w, h), g = c.getContext('2d'), hor = chao - 14;
  degradePx(g, 0, 0, w, hor, ['#0d0f2e', '#12133a', '#1a1848', '#261f56', '#382962', '#53346d', '#7a4373', '#a95772', '#d5736c']);
  for (let i = 0; i < w * 1.6; i++) {   // poeira de estrelas numa faixa
    const u = hash(i, 2, 21), d = (hash(i, 4, 23) + hash(i, 6, 29) + hash(i, 9, 31) - 1.5) * hor * 0.24, yy = hor * (0.62 - u * 0.55) + d;
    if (yy < hor * 0.62) ret(g, Math.floor(u * w), Math.floor(yy), 1, 1, hash(i, 8, 31) > 0.86 ? '#a79ad8' : '#3a3272');
  }
  for (let i = 0; i < w * hor / 210; i++) { const yy = Math.floor(Math.pow(hash(i, 17, 9), 1.4) * hor * 0.72); ret(g, Math.floor(hash(i, 13, 7) * w), yy, 1, 1, hash(i, 11, 5) > 0.75 ? '#ffe9cf' : '#8f88cc'); }
  const lx = w - 27, ly = 19;   // lua fina
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y <= 66 && (x + 4) * (x + 4) + (y + 2) * (y + 2) > 58) ret(g, lx + x, ly + y, 1, 1, x * x + y * y > 50 ? '#e2cdb8' : '#fff0d2');
  const serra = (base, a1, f1, a2, f2, s, cor, quina) => { for (let x = 0; x < w; x++) { const yy = Math.round(base - a1 * Math.abs(Math.sin(x * f1 + s)) - a2 * Math.sin(x * f2 + s * 2)); ret(g, x, yy, 1, chao - yy + 4, cor); if (quina) ret(g, x, yy, 1, 1, quina); } };
  serra(hor - 3, 13, 0.017, 3, 0.071, 0.7, '#6a3c6c', '#8a4c72');
  // cidade ao longe, com as ultimas luzes
  for (let i = 0; i < 15; i++) { const x = Math.round(w * 0.5 - 34 + i * 4.6), a = 4 + Math.floor(hash(i, 3, 61) * 11 * (1 - Math.abs(i - 7) / 11)); ret(g, x, hor - a, 4, a + 4, '#4c2f5e'); if (hash(i, 5, 61) > 0.45) ret(g, x + 1, hor - a + 2, 1, 1, '#ffc274'); if (hash(i, 7, 61) > 0.5) ret(g, x + 2, hor - a + 5, 1, 1, '#ff9a70'); }
  serra(hor + 3, 7, 0.026, 2, 0.09, 2.6, '#3a2755', '#4d3262');
  serra(hor + 9, 5, 0.034, 2, 0.12, 4.1, '#241c42', '#33284f');
  const pinheiro = (x, base, alt, cor, luz) => { for (let r = 0; r < alt; r++) { const nivel = r % 7, meia = Math.round(r * 0.2 + nivel * 0.75); ret(g, x - meia, base - alt + r, meia * 2 + 1, 1, cor); if (luz && nivel > 4) ret(g, luz > 0 ? x + meia - 1 : x - meia, base - alt + r, 2, 1, '#3a3458'); } ret(g, x - 1, base, 3, 4, cor); };
  for (let i = 0; i < w / 9; i++) { const x = Math.floor(hash(i, 19, 41) * w); if (Math.abs(x - w / 2) > w * 0.2) pinheiro(x, chao + 1, 14 + Math.floor(hash(i, 23, 43) * 16), '#1a1636', 0); }
  for (const [x, alt] of [[-2, 78], [13, 56], [29, 40]]) { pinheiro(x, chao + 3, alt, '#0f0e26', 1); pinheiro(w - 1 - x, chao + 3, alt - 6, '#0f0e26', -1); }
  degradePx(g, 0, chao, w, h - chao, ['#233244', '#1c293c', '#162034']);
  for (let i = 0; i < w * 1.3; i++) {
    const x = Math.floor(hash(i, 37, 7) * w), yy = chao + Math.floor(hash(i, 41, 11) * (h - chao)), a = 1 + Math.floor(hash(i, 43, 3) * 3);
    ret(g, x, yy - a, 1, a + 1, hash(i, 47, 5) > 0.5 ? '#2f4552' : '#121a2e');
  }
  for (let i = 0; i < w / 22; i++) { const x = Math.floor(hash(i, 53, 7) * w), yy = chao + 3 + Math.floor(hash(i, 59, 11) * (h - chao - 5)); ret(g, x, yy, 1, 3, '#2f4552'); ret(g, x - 1, yy - 1, 3, 1, '#d99ab0'); ret(g, x, yy - 2, 1, 3, '#d99ab0'); ret(g, x, yy - 1, 1, 1, '#ffe2a0'); }
  return c;
}
function pintarNuvens(w) {
  return [[0.05, 46, 54, 0.9], [0.62, 60, 66, 1.4], [0.34, 72, 40, 0.6]].map(([x, y, l, v], n) => {
    const c = novoCanvas(l, 16), g = c.getContext('2d');
    for (let i = 0; i < 7; i++) { const r = 3 + Math.floor(hash(i, n, 5) * 5 * (1 - Math.abs(i - 3) / 5)), cx = Math.round(l * (0.14 + i * 0.12)); elipsePx(g, cx, 14 - r, r + 3, r, '#6a3f72'); }
    for (let i = 0; i < 7; i++) { const r = 3 + Math.floor(hash(i, n, 5) * 5 * (1 - Math.abs(i - 3) / 5)), cx = Math.round(l * (0.14 + i * 0.12)); elipsePx(g, cx, 16 - r, r + 3, r, '#472c62'); }
    ret(g, 2, 13, l - 4, 3, '#472c62'); return { c, x: x * w, y, v, l };
  });
}
// vidro: linhas do tubo, cantos escuros, cantos redondos e o reflexo da janela
function pintarVidroPc(w, h) {
  const c = novoCanvas(w, h), g = c.getContext('2d');
  for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(8,4,24,' + (0.18 * Math.pow(1 - i / 9, 1.6)).toFixed(3) + ')'; g.fillRect(i, i, w - 2 * i, 1); g.fillRect(i, h - 1 - i, w - 2 * i, 1); g.fillRect(i, i + 1, 1, h - 2 * i - 2); g.fillRect(w - 1 - i, i + 1, 1, h - 2 * i - 2); }
  g.fillStyle = 'rgba(255,214,220,.06)'; for (let y = 5; y < 44; y++) for (const [d, l] of [[0, 15], [18, 22]]) if (y !== 22 && y !== 23) g.fillRect(w - 62 + d - Math.floor(y * 0.35), y, l, 1);
  ret(g, 8, 4, 18, 1, 'rgba(255,240,250,.13)'); ret(g, 5, 7, 1, 9, 'rgba(255,240,250,.10)');
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((6.5 - x) * (6.5 - x) + (6.5 - y) * (6.5 - y) > 46) for (const [a, b] of [[x, y], [w - 1 - x, y], [x, h - 1 - y], [w - 1 - x, h - 1 - y]]) ret(g, a, b, 1, 1, '#0c0818');
  return c;
}
// um sprite do jogo com a luz do lugar: tinta da noite por cima e um filete quente nas bordas viradas pro fogo.
// lado: 1 = fogo a direita, -1 = a esquerda, 0 = luz de cima. Nao muda o desenho, so a luz.
function iluminar(img, qw, n, lado, noite, forca) {
  const c = novoCanvas(qw * n, 64), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, qw * n, 64), D = im.data, W = qw * n, op = (x, y) => y >= 0 && y < 64 && x >= 0 && x < W && D[(y * W + x) * 4 + 3] > 100, F = [];
  for (let y = 0; y < 64; y++) for (let x = 0; x < W; x++) if (op(x, y)) {
    let q = 0;
    if (lado) { if (!op(x + lado, y)) q = 0.6; else if (!op(x + 2 * lado, y)) q = 0.28; const dentro = lado > 0 ? (x % qw) / qw : 1 - (x % qw) / qw; q *= 0.3 + dentro * 0.6; }
    else if (forca) { if (!op(x, y - 1)) q = 0.6; else if (!op(x, y - 2)) q = 0.25; }
    F.push((y * W + x) * 4, q * forca);
  }
  for (let i = 0; i < F.length; i += 2) { const o = F[i], q = F[i + 1]; [[20, 255], [18, 166], [64, 92]].forEach(([nt, fg], k) => { D[o + k] = D[o + k] * (1 - noite) + nt * noite; D[o + k] += (fg - D[o + k]) * q; }); }
  g.putImageData(im, 0, 0); return c;
}
// fogo de verdade em pixel: o calor sobe de baixo e vai perdendo forca (um automato pequeno)
const BRASA = [null, '#5c1f3a', '#8e2a35', '#c23f2b', '#e8642a', '#f98d32', '#ffb648', '#ffdc7a', '#fff6d6'];
function novoFogo(l, a) { return { l, a, v: new Float32Array(l * a), t: 0 }; }
function passoFogo(f, dt, forca) {
  f.t += dt; if (f.t < 1 / 22) return; f.t = Math.min(f.t - 1 / 22, 1 / 22);
  const { l, a, v } = f, meio = (l - 1) / 2;
  for (let x = 0; x < l; x++) { const d = Math.abs(x - meio) / (meio * 0.9); v[(a - 1) * l + x] = d < 1 ? (1 - d * d * 0.6) * (0.75 + Math.random() * 0.4) * 8.6 : 0; }
  const lado = Math.random() < 0.5 ? -1 : 1, em = (x, y) => v[y * l + Math.max(0, Math.min(l - 1, x))];
  for (let y = 0; y < a - 1; y++) for (let x = 0; x < l; x++) {
    const d = Math.abs(x - meio) / meio, k = x + (Math.random() < 0.4 ? lado : 0) + (Math.random() < 0.3 ? Math.sign(x - meio) : 0);
    v[y * l + x] = Math.max(0, (em(k, y + 1) * 2 + em(k - 1, y + 1) + em(k + 1, y + 1)) / 4 - (0.08 + Math.random() * 0.3 + d * d * 0.35) * (32 / a) / forca);
  }
}
function pintarFogo(g, f, cx, base) {
  for (let y = 0; y < f.a; y++) for (let x = 0; x < f.l; x++) { const q = Math.min(8, Math.floor(f.v[y * f.l + x])); if (q > 0) ret(g, cx - (f.l >> 1) + x, base - f.a + y, 1, 1, BRASA[q]); }
}
function pintarLenha(g, cx, base, m) {
  for (let i = -m; i <= m; i += 5) { const y = base + (Math.abs(i) > m * 0.6 ? -1 : 1); ret(g, cx + i - 2, y, 5, 3, '#3b3354'); ret(g, cx + i - 2, y, 4, 1, '#8a6474'); }
  for (let k = 0; k < m; k++) for (const s of [-1, 1]) { ret(g, cx + s * (m - 3 - k * 1.7 | 0) - 1, base - 1 - (k * 0.45 | 0), 3, 2, '#4a2734'); ret(g, cx + s * (m - 3 - k * 1.7 | 0) - 1, base - 1 - (k * 0.45 | 0), 2, 1, k % 4 ? '#7a4038' : '#e8642a'); }
}
// a fita grande da pagina de opcoes (92 x 58)
function pintarFita() {
  const c = novoCanvas(94, 60), g = c.getContext('2d'), K = '#140f28';
  caixaPx(g, 0, 0, 94, 60, 4, K); caixaPx(g, 1, 1, 92, 58, 3, '#5b4d7c'); ret(g, 4, 1, 86, 1, '#a394c0'); ret(g, 4, 58, 86, 1, '#3c3158');
  caixaPx(g, 7, 6, 80, 38, 2, '#f3e2cc'); ret(g, 9, 6, 76, 1, '#fffaf0');
  for (let i = 0; i < 5; i++) ret(g, 7, 22 + i * 3, 80, 3, ['#ffd98a', '#ffb070', '#f98f68', '#d2586c', '#7a4a8a'][i]);
  for (const y of [11, 15]) ret(g, 13, y, y === 11 ? 46 : 60, 1, '#c9a8a8');
  caixaPx(g, 22, 20, 50, 19, 4, K); caixaPx(g, 23, 21, 48, 17, 3, '#2f2647'); ret(g, 39, 24, 16, 11, '#1c1530');
  ret(g, 18, 48, 58, 11, '#463a66'); ret(g, 18, 48, 58, 1, '#7a6b9c'); for (const x of [25, 34, 58, 67]) ret(g, x, 52, 3, 3, K);
  for (const [x, y] of [[4, 4], [88, 4], [4, 54], [88, 54]]) ret(g, x, y, 2, 2, '#a394c0');
  return c;
}
function pintarCarretel(g, cx, cy, r, ang, cor) {
  elipsePx(g, cx, cy, r, r, '#f3e2cc'); elipsePx(g, cx, cy, r - 2, r - 2, cor);
  for (let i = 0; i < 6; i++) ret(g, Math.round(cx + Math.cos(ang + i * Math.PI / 3) * (r - 2)), Math.round(cy + Math.sin(ang + i * Math.PI / 3) * (r - 2)), 1, 1, '#f3e2cc');
}
