/* ---------- menu inicial ----------
   Um PC de tubo na mesa, com a fogueira dos quatro na tela. O jogador mexe pelo TECLADO do PC: cada opcao e uma
   tecla grande embaixo, onde o dedao ja esta, e a tela fica livre pra cena. Mudou a pagina, mudam as teclas; nas
   paginas de personagem e dificuldade cada tecla fica embaixo da coluna dela na tela (e a coluna tambem aceita toque).
   A arte esta em motor/menu_arte.js. O jogo fica parado enquanto o menu esta aberto (motor/laco.js olha noMenu). */
const inicioEl = el('inicio'), inicioTela = el('inicioTela');
let noMenu = false, menuT = 0, mm = null, medidaMenu = '', loopsMenu = {}, pagInicio = 'pgMenu', chiado = 0;
let faiscas = [], vaporExtra = 0, relampago = 0, proxRelampago = 14, pulinho = {};
const PAGINAS = ['pgMenu', 'pgPersonagem', 'pgDificuldade', 'pgCreditos', 'pgOpcoes'];
const QUATRO = ['lm', 'chaz', 'rilley', 'frankie'], DIFICULDADES = ['facil', 'medio', 'dificil', 'hardcore'];
// quem, distancia do fogo, altura em relacao ao chao, virado pra esquerda, atraso do ciclo. Os de tras primeiro
const RODA = [['rilley', -39, -7, false, 1.7], ['lm', 39, -7, true, 0.6], ['chaz', -83, 1, false, 0], ['frankie', 84, 1, true, 2.9]];
const CICLO = [[0, 1.3], [1, 0.45], [2, 0.9], [3, 0.8], [4, 0.14], [3, 0.6], [5, 0.45]];   // quadros de *_estrelas: 4 e o piscar
const fogoGrande = novoFogo(23, 40), fogosDif = [[21, 38, 1.1], [17, 28, 1], [13, 18, 0.9], [9, 8, 0.8]].map(([l, a, f]) => Object.assign(novoFogo(l, a), { forca: f }));
function quadroCiclo(t) {
  let x = t % CICLO.reduce((s, c) => s + c[1], 0);
  for (const [q, d] of CICLO) { if (x < d) return q; x -= d; }
  return 0;
}

// cada um no seu tempo: respira e pisca, e a cada 5 a 9 s olha em volta por um instante.
// Quadros da folha: 6 pra frente, 7 pra tras, 8 o fogo, 9 o alto do ceu. So entra num quadro de peito cheio (0, 1, 5),
// senao o peito pula 1 px.
const olhares = {};
function quadroDoAmigo(quem, t, atraso) {
  const o = olhares[quem] || (olhares[quem] = { q: null, ini: 0, fim: 0, prox: t + 1.5 + Math.random() * 5 });
  const respira = quadroCiclo(t + atraso);
  if (o.q !== null && t >= o.fim) { o.q = null; o.prox = t + 5 + Math.random() * 4; }
  else if (o.q === null && t >= o.prox && (respira === 0 || respira === 1 || respira === 5)) {
    const r = Math.random(); o.q = r < 0.45 ? 7 : r < 0.7 ? 8 : 9;
    o.ini = t; o.fim = t + 0.7 + Math.random() * (quem === 'frankie' && o.q === 9 ? 0.1 : 0.6);
  }
  if (o.q === null) return respira;
  return o.q === 7 && (t - o.ini < 0.14 || o.fim - t < 0.14) ? 6 : o.q;   // pra olhar pra tras o olho passa pela frente, sem pular
}

// ---------- medidas: um pixel de arte = "esc" pixels do aparelho, sempre inteiro ----------
let artePronta = null;   // o que nao depende do tamanho da tela
function prepararArte() {
  if (artePronta) return artePronta;
  const luz = {}, de = {};
  for (const [q, dx, , esq] of RODA) if (imgs[q + 'Estrelas']) luz[q] = iluminar((esq ? espelho : imgs)[q + 'Estrelas'], 80, imgs[q + 'Estrelas'].width / 80, dx < 0 ? 1 : -1, 0, 0.75);
  for (const q of QUATRO) if (imgs[q + 'Parado']) de[q] = iluminar(imgs[q + 'Parado'], 52, 16, 0, q === 'lm' ? 0 : 0.3, q === 'lm' ? 0.55 : 0.1);
  return artePronta = { luz, de, logo: pintarLogo(), fita: pintarFita() };
}
function medirMenu() {
  const dpr = window.devicePixelRatio || 1, cw = larguraCss(), ch = alturaCss();
  const esc = Math.max(1, Math.floor(Math.min(cw * dpr / 318, ch * dpr / 186)));
  const w = Math.ceil(cw * dpr / esc), h = Math.ceil(ch * dpr / esc), chave = w + 'x' + h + 'x' + esc + 'x' + dpr;
  if (chave === medidaMenu) return;
  medidaMenu = chave;
  inicioTela.width = w; inicioTela.height = h;
  inicioTela.style.width = (w * esc / dpr) + 'px'; inicioTela.style.height = (h * esc / dpr) + 'px';
  const baixo = h < 200, alturaTecla = Math.min(Math.round(h * 0.2), Math.max(baixo ? 28 : 31, Math.round((baixo ? 54 : 58) * dpr / esc)));   // uns 58 px de dedo; tela bem baixa aperta um pouco
  const ty = h - alturaTecla - 14, mesa = ty - 4, y0 = baixo ? 10 : 13;
  const lado = Math.max(50, Math.min(92, Math.round(w * 0.19)));
  const sh = Math.min(mesa - 17 - y0, Math.round((w - 2 * lado) / 1.2)), sw = Math.min(w - 2 * lado - 20, Math.round(sh * 1.95)) & ~3;
  const x0 = (w - sw) >> 1, dir = x0 + sw + 10, sobra = w - dir;
  const topoY = Math.max(y0, mesa - 17 - sh);   // tela alta: o monitor desce ate a mesa
  const tx = Math.max(5, x0 - 56), tl = w - 2 * tx;
  const jan = { x: dir - 12, y: 12, l: w - dir + 12 - 8, a: mesa - 12 - 18 - 12, meio: dir + Math.round((sobra - 22) * 0.5) };
  mm = { w, h, x0, y0: topoY, sw, sh, mesa, jan, tec: { x: tx, y: ty, l: tl, a: alturaTecla }, chao: sh - (baixo ? 17 : 21),
    cafe: { x: Math.max(28, Math.round((x0 - 10) * 0.66)), y: mesa + 1 }, livros: { x: Math.round((x0 - 10) * 0.66) - 66, y: mesa - 5 },
    fita: sobra > 66 ? { x: dir + 5, y: mesa - 29 } : null };
  const A = prepararArte();
  Object.assign(mm, { A, fundo: pintarFundo(mm), frente: pintarFrente(mm), campo: pintarCampo(sw, sh, mm.chao), nuvens: pintarNuvens(sw), vidro: pintarVidroPc(sw, sh),
    galhos: pintarGalhos(x0 - 10, mesa - 52),
    luzFogo: [1, 0.9, 0.8].map(k => luzPx(sw, sh, sw / 2, mm.chao, 118 * k, 62 * k, '#ff7a3a', 0.36, 6)), luzChao: luzPx(sw, sh, sw / 2, mm.chao + 10, 112, 13, '#ff8a40', 0.42, 5) });
  mm.estrelas = [];
  for (let i = 0; i < sw * sh / 620; i++) mm.estrelas.push({ x: Math.floor(hash(i, 3, 11) * sw), y: Math.floor(hash(i, 5, 17) * mm.chao * 0.62), v: 0.5 + hash(i, 7, 2) * 1.8, f: hash(i, 9, 4) * 6, g: hash(i, 1, 8) > 0.8 });
  if (inicioEl.style.setProperty) {
    const px = v => (v * esc / dpr) + 'px', P = (n, v) => inicioEl.style.setProperty(n, v), meia = Math.max(1, Math.round(esc / 2)) / dpr;
    P('--p', px(1)); P('--sx', px(x0)); P('--sy', px(topoY)); P('--sw', px(sw)); P('--sh', px(sh)); P('--kx', px(tx + 6)); P('--ky', px(ty + 11)); P('--kw', px(tl - 12)); P('--kh', px(alturaTecla));
    P('--volta', px(x0 - tx - 8)); P('--f1', (Math.max(1, Math.round(esc * 0.8)) / dpr * 18.6667) + 'px'); P('--f2', (meia * 18.6667) + 'px');
  }
}

// ---------- o que se mexe na sala ----------
function chuvaNaJanela(g, t) {
  const { x, y, l, a } = mm.jan;
  if (relampago > 0) { g.fillStyle = 'rgba(214,210,255,' + (Math.floor(relampago * 5) / 5 * 0.5).toFixed(2) + ')'; g.fillRect(x, y, l, a); }
  g.save(); g.beginPath(); g.rect(x, y, l, a); g.clip();
  for (const [n, vel, alto, cor, s] of [[l * a / 210, 120, 4, 'rgba(150,160,220,.34)', 1], [l * a / 420, 190, 8, 'rgba(206,214,255,.5)', 2]]) {
    g.fillStyle = cor;
    for (let i = 0; i < n; i++) {
      const yy = (hash(i, 61, s) * (a + 20) + t * (vel + hash(i, 63, s) * 50)) % (a + 20) - 10, xx = (hash(i, 67, s) * l - yy * 0.2 + l * 4) % l;
      g.fillRect(Math.floor(x + xx), Math.floor(y + yy), 1, alto >> 1); g.fillRect(Math.floor(x + xx) - 1, Math.floor(y + yy) + (alto >> 1), 1, alto >> 1);
    }
  }
  for (let i = 0; i < l / 3; i++) {   // gotas no vidro: param, engordam e escorrem
    const ciclo = 6 + hash(i, 71, 1) * 9, u = (t + hash(i, 73, 2) * ciclo) % ciclo, corre = Math.max(0, u - ciclo + 1.6) / 1.6;
    const xx = x + 2 + Math.floor(hash(i, 79, 3) * (l - 5)), yi = y + 4 + Math.floor(hash(i, 83, 4) * a * 0.75), yy = yi + Math.round(corre * corre * 52);
    if (corre) { g.fillStyle = 'rgba(214,220,255,.2)'; g.fillRect(xx, yi, 1, yy - yi); }
    g.fillStyle = 'rgba(236,238,255,.8)'; g.fillRect(xx, yy, 1, 1); g.fillStyle = 'rgba(190,196,240,.55)'; g.fillRect(xx, yy + 1, u > ciclo * 0.4 ? 2 : 1, u > ciclo * 0.6 ? 2 : 1);
  }
  g.restore();
}
function vaporDoCafe(g, t) {
  const { x, y } = mm.cafe, forca = 0.3 + vaporExtra * 0.4;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 30; i++) {
    const u = (i / 30 + t * 0.13 + k * 0.37) % 1, onda = Math.sin(u * 8 + t * 0.9 + k * 2.1) * (1 + u * 5), a = Math.sin(Math.PI * Math.min(1, u * 1.15)) * forca;
    if (a <= 0.03 || Math.sin(u * 5 + k * 3 + t * 0.4) < -0.55) continue;
    g.fillStyle = 'rgba(255,236,232,' + (Math.ceil(a * 8) / 8 * 0.75).toFixed(2) + ')';
    g.fillRect(Math.round(x - 7 + k * 6 + onda), Math.round(y - 37 - u * 44), u > 0.5 ? 3 : 2, 2);
  }
}
function musicaTocando() { return audioPronto() && modoSom !== 2; }

// ---------- o que passa na tela do PC ----------
function ceuVivo(g, t) {
  const { sw, chao, campo, nuvens, estrelas } = mm;
  g.drawImage(campo, 0, 0);
  for (const s of estrelas) {
    const a = Math.sin(t * s.v + s.f); if (a < -0.2) continue;
    ret(g, s.x, s.y, 1, 1, a > 0.5 ? '#fff6e6' : '#b9b0e6');
    if (s.g && a > 0.72) { ret(g, s.x - 1, s.y, 3, 1, '#d9d0f5'); ret(g, s.x, s.y - 1, 1, 3, '#d9d0f5'); ret(g, s.x, s.y, 1, 1, '#ffffff'); }
  }
  const volta = t % 11, n = Math.floor(t / 11);   // estrela cadente
  if (volta < 0.8) { const x = sw * (0.06 + hash(n, 3, 3) * 0.7), y = chao * (0.05 + hash(n, 5, 5) * 0.25); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,246,222,' + ((1 - i / 16) * (1 - volta)).toFixed(2) + ')'; g.fillRect(Math.round(x + volta * 95 - i * 2), Math.round(y + volta * 44 - i), 2, 1); } }
}
function cenaFogueira(g, t, dt) {
  const { sw, chao, A, luzFogo, luzChao } = mm, cx = sw >> 1, perto = Math.min(1, (sw - 14) / 238);
  g.drawImage(mm.campo, 0, 0); ceuVivo(g, t);
  for (const n of mm.nuvens) { const x = (n.x + t * n.v) % (sw + n.l) - n.l; g.drawImage(n.c, Math.round(x), Math.round(n.y * mm.sh / 134)); }
  g.drawImage(mm.campo, 0, chao - 18, sw, mm.sh - chao + 18, 0, chao - 18, sw, mm.sh - chao + 18);
  g.drawImage(A.logo, cx - (A.logo.width >> 1), mm.sh < 124 ? -4 : Math.max(0, Math.round((chao - 118) * 0.45)));
  const treme = Math.floor(1.5 + Math.sin(t * 9) * 0.8 + Math.sin(t * 5.3) * 0.7);
  somarLuz(g, luzFogo[Math.max(0, Math.min(2, treme))]); somarLuz(g, luzChao);
  const base = chao + 9; let feito = false;
  for (const [quem, dx, dy, , atraso] of RODA) {
    if (dy > 0 && !feito) { pintarLenha(g, cx, base, 12); pintarFogo(g, fogoGrande, cx, base); feito = true; }
    const f = A.luz[quem]; if (!f) continue;
    const X = Math.round(cx + dx * perto), Y = chao + 9 + dy, p = pulinho[quem] || 0, sobe = p > 0 ? Math.round(Math.sin(p / 0.32 * Math.PI) * 6) : 0;
    elipsePx(g, X, Y, 27, 2, 'rgba(8,8,28,.5)');
    const qa = quadroDoAmigo(quem, t, atraso);
    g.drawImage(f, (qa * 80 < f.width ? qa : 0) * 80, 0, 80, 64, X - 40, Y - 62 - sobe, 80, 64);
  }
  passoFogo(fogoGrande, dt, 1.25);
  if (faiscas.length < 14 && Math.random() < dt * 7) faiscas.push({ x: cx + (Math.random() - 0.5) * 12, y: base - 20, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 18, vida: 1 });
  for (const f of faiscas) { f.x += (f.vx + Math.sin(t * 3 + f.y * 0.1) * 6) * dt; f.y += f.vy * dt; f.vida -= dt * 0.5; if (f.vida > 0) ret(g, Math.round(f.x), Math.round(f.y), 1, 1, f.vida > 0.6 ? '#ffdc7a' : f.vida > 0.3 ? '#f98d32' : '#8e2a35'); }
  faiscas = faiscas.filter(f => f.vida > 0);
  for (let i = 0; i < 6; i++) { const a = Math.sin(t * (0.6 + i * 0.11) + i * 4); if (a > 0.3) ret(g, Math.round((hash(i, 43, 2) * sw + Math.sin(t * 0.3 + i) * 16 + sw) % sw), Math.round(chao - 4 - hash(i, 47, 3) * 26 + Math.cos(t * 0.5 + i) * 5), 1, 1, a > 0.7 ? '#e6ff9e' : '#8fae6a'); }   // vagalumes
}
function cenaPersonagens(g, t) {
  const { sw, sh, A } = mm, col = sw / 4, pe = mm.chao + 12;
  ceuVivo(g, t); g.fillStyle = 'rgba(13,10,38,.42)'; g.fillRect(0, 0, sw, sh);
  if (!mm.luzPalco) mm.luzPalco = luzPx(Math.round(col), sh, col / 2, pe, col * 0.5, 80, '#ffb070', 0.72, 6);
  somarLuz(g, mm.luzPalco, 0, 0);
  QUATRO.forEach((q, i) => {
    const cx = Math.round(col * (i + 0.5)), f = A.de[q]; elipsePx(g, cx, pe, 17, 2, 'rgba(8,8,28,.6)');
    if (f) g.drawImage(f, (Math.floor(t * 7 + i * 5) % 16) * 52, 0, 52, 64, cx - 26, pe - 63, 52, 64);
  });
  const sx = Math.round(col / 2), sy = pe - 73 + (Math.sin(t * 4) > 0 ? 1 : 0);   // a setinha em cima de quem da pra escolher
  for (let i = -1; i < 6; i++) ret(g, sx - 6 + Math.max(0, i), sy + i, 13 - 2 * Math.max(0, i), 2, '#1b0f33');
  for (let i = 0; i < 5; i++) ret(g, sx - 4 + i, sy + i, 9 - 2 * i, 1, i ? '#ffc274' : '#fff0b8');
}
const OLHOS = [[0.08, 0.3], [0.86, 0.16], [0.3, 0.72], [0.92, 0.62], [0.0, 0.0], [0.62, 0.94], [0.7, 0.42], [0.04, 0.95], [0.34, 0.4]];   // onde cada par de olhos aparece
// quatro noites: a fogueira vai morrendo e os olhos no mato vao chegando
function cenaDificuldade(g, t, dt) {
  const { sw, sh, chao } = mm, col = sw / 4, pe = chao + 10;
  DIFICULDADES.forEach((d, i) => {
    const x = Math.round(col * i), l = Math.round(col * (i + 1)) - x, cx = x + (l >> 1), f = fogosDif[i];
    g.save(); g.beginPath(); g.rect(x, 0, l, sh); g.clip();
    if (!mm.noites) mm.noites = DIFICULDADES.map((_, k) => { const c = novoCanvas(l + 1, sh), q = c.getContext('2d'); degradePx(q, 0, 0, l + 1, chao, [['#1a1848', '#3a2a68', '#7a4a7a', '#d57b72'], ['#141440', '#2a2158', '#543468', '#8a4a6e'], ['#0f0f30', '#1c1640', '#33204c', '#4c2a4e'], ['#0c0818', '#1a0c22', '#34102a', '#5a1a2c']][k]);
      for (let n = 0; n < 9; n++) { const px_ = Math.floor(hash(n, k, 91) * l), al = 26 + Math.floor(hash(n, k, 93) * 34); for (let r = 0; r < al; r++) { const m = Math.round(r * 0.17 + (r % 7) * 0.7); ret(q, px_ - m, chao + 2 - al + r, 2 * m + 1, 1, n < 5 ? ['#2b2350', '#1f1a42', '#171434', '#160a1c'][k] : ['#1a1638', '#141130', '#0f0d24', '#0c0614'][k]); } }
      degradePx(q, 0, chao, l + 1, sh - chao, [['#2a3a48', '#1a2438'], ['#212e40', '#151d32'], ['#181f34', '#101528'], ['#1a1020', '#0e0816']][k]);
      somarLuz(q, luzPx(l + 1, sh, l / 2, pe - 4, [40, 34, 27, 16][k], [56, 44, 32, 17][k], '#ff7a3a', [0.6, 0.5, 0.42, 0.36][k], 6)); return c; });
    g.drawImage(mm.noites[i], x, 0);
    for (let n = 0; n < [0, 2, 5, 9][i]; n++) {   // pares de olhos
      const abre = Math.sin(t * 0.8 + n * 2.3 + i) > -0.55 && (t * 0.7 + n * 0.37 + i * 0.21) % 3 > 0.14; if (!abre) continue;
      const [ux, uy] = OLHOS[n], ox = x + 5 + Math.floor(ux * (l - 17)), oy = chao - 5 - Math.floor(uy * sh * 0.3), cor = i === 3 ? '#ff5a4a' : i === 2 ? '#ffb04a' : '#d9e07a';
      ret(g, ox, oy, 2, 2, cor); ret(g, ox + 5, oy, 2, 2, cor);
    }
    pintarLenha(g, cx, pe, [11, 10, 8, 7][i]); passoFogo(f, dt, f.forca); pintarFogo(g, f, cx, pe);
    g.restore(); if (i) ret(g, x - 1, 0, 2, sh, '#0c0818');
  });
}
function cenaOpcoes(g, t) {
  const { sw, sh, A } = mm, cx = sw >> 1, y = Math.round(sh * 0.56) - 28, tocando = musicaTocando();
  ceuVivo(g, t); g.fillStyle = 'rgba(13,10,38,.5)'; g.fillRect(0, 0, sw, sh);
  for (let i = 0; i < Math.floor(sw / 7); i++) {   // as barras da musica
    const v = tocando ? 0.3 + 0.7 * Math.abs(Math.sin(t * (1.3 + hash(i, 1, 5) * 1.7) + i * 0.8) * Math.sin(t * 0.7 + i * 0.35)) : 0.08, a = Math.round(v * sh * 0.4);
    for (let k = 0; k < a; k += 4) ret(g, 3 + i * 7, sh - 8 - k, 5, 3, k > sh * 0.24 ? '#a95772' : k > sh * 0.12 ? '#6a3f72' : '#3f2f68');
  }
  g.drawImage(A.fita, cx - 47, y); const ang = tocando ? t * 1.6 : 0.3;
  elipsePx(g, cx - 13, y + 29, 11, 7, '#4a2430'); pintarCarretel(g, cx - 15, y + 29, 5, ang, '#1c1530'); pintarCarretel(g, cx + 15, y + 29, 5, ang, '#1c1530');
}
function telaDoPC(g, t, dt) {
  if (pagInicio === 'pgPersonagem') cenaPersonagens(g, t);
  else if (pagInicio === 'pgDificuldade') cenaDificuldade(g, t, dt);
  else if (pagInicio === 'pgOpcoes') cenaOpcoes(g, t);
  else if (pagInicio === 'pgCreditos') { ceuVivo(g, t); g.fillStyle = 'rgba(13,10,38,.62)'; g.fillRect(0, 0, mm.sw, mm.sh); }
  else cenaFogueira(g, t, dt);
  if (chiado > 0) {   // troca de canal
    chiado -= dt;
    for (let y = 0; y < mm.sh; y += 2) { const v = Math.random(); if (v < 0.55) ret(g, 0, y, mm.sw, 2, v < 0.2 ? '#2a1d4a' : v < 0.42 ? '#140e2c' : '#6a4a86'); }
    for (let i = 0; i < 160; i++) ret(g, Math.floor(Math.random() * mm.sw), Math.floor(Math.random() * mm.sh), 3, 1, '#e6d0e0');
  }
  const faixa = (t * 22) % (mm.sh * 2.4); g.fillStyle = 'rgba(255,225,240,.03)'; g.fillRect(0, Math.floor(faixa), mm.sw, 14);
}
const LOOPS_MENU = [['musica_menu', 1, 1.4], ['amb_chuva_janela', 1, 1], ['amb_fogueira', 0.45, 0.7]];
function desenharInicio(dt) {
  medirMenu(); menuT += dt;
  if (audioPronto()) for (const [som_, vol, entra] of LOOPS_MENU) if (!loopsMenu[som_]) loopsMenu[som_] = abrirLoop(som_, { canal: 'amb', vol, entra });
  el('inicioSom').style.display = audioPronto() || pagInicio !== 'pgMenu' ? 'none' : 'block';
  if (ambDesejado.length) somAmbiente([]);   // o fundo do jogo fica quieto no menu
  vaporExtra = Math.max(0, vaporExtra - dt * 0.4); relampago = Math.max(0, relampago - dt * 2.2);
  if (menuT > proxRelampago) { relampago = 0.55; proxRelampago = menuT + 18 + Math.random() * 25; }
  for (const q in pulinho) pulinho[q] = Math.max(0, pulinho[q] - dt);
  const t = menuT, { x0, y0, sw, sh } = mm, g = inicioTela.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(mm.fundo, 0, 0); chuvaNaJanela(g, t);
  g.drawImage(mm.frente, 0, 0);
  g.save(); g.beginPath(); g.rect(x0, y0, sw, sh); g.clip(); g.translate(x0, y0); telaDoPC(g, t, dt); g.restore();
  g.drawImage(mm.vidro, x0, y0);
  ret(g, x0 + sw - 9, y0 + sh + 7, 3, 3, Math.sin(t * 2) > -0.7 ? '#8dffb0' : '#3a7a5a');   // luz de ligado
  balancarGalhos(g, mm.galhos, t); vaporDoCafe(g, t);
  if (mm.fita) for (const dx of [16, 30]) pintarCarretel(g, mm.fita.x + dx, mm.fita.y + 12, 3, musicaTocando() ? t * 1.6 : 0.3, '#1c1530');
}

// ---------- paginas e botoes ----------
function paginaInicio(nome) {
  if (nome !== pagInicio) chiado = 0.16;
  pagInicio = nome;
  for (const id of PAGINAS) el(id).classList.toggle('ativa', id === nome);
}
function abrirInicio() {
  noMenu = true; faiscas = []; relampago = 0;
  inicioEl.classList.add('aberto'); document.body.classList.add('noMenu');
  el('btSomInicio').textContent = el('btSom').textContent;
  if (!document.documentElement.requestFullscreen) el('btCheiaInicio').disabled = true;
  fecharPaineis(); paginaInicio('pgMenu'); soltarTudo();
}
function fecharInicio() {
  noMenu = false;
  inicioEl.classList.remove('aberto'); document.body.classList.remove('noMenu');
  for (const l of Object.values(loopsMenu)) if (l) { try { const a = audioCtx.currentTime; l.ganho.gain.setTargetAtTime(0, a, 0.35); l.fonte.stop(a + 1.6); } catch (e) {} }
  loopsMenu = {};
}
function paginaDificuldade() {
  const chance = SV.infeccao.chance;
  for (const d of DIFICULDADES) el('chance_' + d).textContent = 'infecção ' + Math.round(chance[d] * 100) + '%';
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

function clique(id, fn) { const b = el(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); if (noMenu) som('botao'); fn(); }); }
clique('btJogar', () => paginaInicio('pgPersonagem'));
clique('btTeste', comecarTeste);
clique('btCreditos', () => paginaInicio('pgCreditos'));
clique('btOpcoes', () => paginaInicio('pgOpcoes'));
clique('btCheiaInicio', () => el('btCheia').click());
clique('btSomInicio', () => { el('btSom').click(); el('btSomInicio').textContent = el('btSom').textContent; });
for (const id of ['persLm', 'colLm']) clique(id, paginaDificuldade);
for (const d of DIFICULDADES) for (const id of ['df_', 'col_']) clique(id + d, () => comecarHistoria(d));
for (const id of ['voltarPers', 'voltarCred', 'voltarOpc']) clique(id, () => paginaInicio('pgMenu'));
clique('voltarDif', () => paginaInicio('pgPersonagem'));
clique('btInicio', () => { if (cena.ativa) sairDaCena(false); abrirInicio(); });
// toques de brincadeira na cena: um personagem da um pulinho, o cafe solta mais vapor, a janela relampeja
inicioTela.addEventListener('pointerdown', ev => {
  if (!mm || !noMenu) return;
  const p = pontoNoJogo(ev), k = mm.w / parseFloat(inicioTela.style.width), x = p.x * k, y = p.y * k;
  if (Math.abs(x - mm.cafe.x) < 28 && y > mm.cafe.y - 45 && y < mm.cafe.y + 5) vaporExtra = 1;
  else if (x > mm.x0 + mm.sw + 14 && y < mm.jan.y + mm.jan.a) { if (relampago <= 0) relampago = 0.55; }
  else if (pagInicio === 'pgMenu' && y > mm.y0 + mm.chao - 54 && y < mm.y0 + mm.sh) {
    let quem = null, menor = 30; for (const [q, dx] of RODA) { const d = Math.abs(x - mm.x0 - mm.sw / 2 - dx); if (d < menor) { menor = d; quem = q; } }
    if (quem && !(pulinho[quem] > 0)) pulinho[quem] = 0.32;
  }
});
