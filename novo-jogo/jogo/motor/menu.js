/* ---------- menu inicial ----------
   Um PC de tubo na mesa, com a fogueira dos quatro na tela. O jogador mexe pelo TECLADO do PC: cada opcao e uma
   tecla grande embaixo, onde o dedao ja esta, e a tela fica livre pra cena. Mudou a pagina, mudam as teclas; nas
   paginas de personagem e dificuldade cada tecla fica embaixo da coluna dela na tela (e a coluna tambem aceita toque).
   Em "Jogar" a camera entra na tela do PC: a luta (motor/menu_luta.js) vira o fundo inteiro, em laco, e o teclado fica na
   frente com as escolhas, ja valendo. Camadas, de tras pra frente: #inicioLuta, #inicioTela (a sala), #inicioFrente
   (teclado e quem se escolhe) e os botoes. A arte esta em motor/menu_arte.js. O jogo fica parado enquanto o menu esta aberto (motor/laco.js olha noMenu). */
const inicioEl = el('inicio'), inicioTela = el('inicioTela'), inicioFrente = el('inicioFrente'), lutaCx = el('inicioLutaCx');
let noMenu = false, menuT = 0, mm = null, medidaMenu = '', loopsMenu = {}, pagInicio = 'pgMenu', chiado = 0;
let entra = 0, pagAntes = 'pgMenu', troca = 1, trocaDir = 1, vento = 0, ventoT = 0, elenco = 0, noites = 0, soco = 0, frenteSuja = true;   // transicoes: entra = camera dentro da tela do PC (0 a 1)
let faiscas = [], vaporExtra = 0, relampago = 0, proxRelampago = 14, pulinho = {};
const PAGINAS = ['pgMenu', 'pgPersonagem', 'pgDificuldade', 'pgCreditos', 'pgOpcoes', 'pgSobrescrever', 'pgSunset'];
const NA_LUTA = { pgPersonagem: true, pgDificuldade: true };
const QUATRO = ['lm', 'chaz', 'rilley', 'frankie'], DIFICULDADES = ['facil', 'medio', 'dificil', 'hardcore'];
// quem, distancia do fogo, altura em relacao ao chao, virado pra esquerda, atraso do ciclo. Os de tras primeiro
const RODA = [['rilley', -39, -7, false, 1.7], ['lm', 39, -7, true, 0.6], ['chaz', -83, 1, false, 0], ['frankie', 84, 1, true, 2.9]];
const CICLO = [[0, 1.3], [1, 0.45], [2, 0.9], [3, 0.8], [4, 0.14], [3, 0.6], [5, 0.45]];   // quadros de *_estrelas: 4 e o piscar
const fogoGrande = novoFogo(23, 40), fogosDif = [[21, 38, 1.15], [17, 26, 1.05], [13, 17, 0.95], [9, 9, 0.85]].map(([l, a, f]) => Object.assign(novoFogo(l, a), { forca: f }));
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
  for (const q of QUATRO) if (imgs[q + 'Parado']) de[q] = iluminar(imgs[q + 'Parado'], 52, 16, 0, 0, 0.6);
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
  inicioFrente.width = w; inicioFrente.height = h; inicioFrente.style.width = lutaCx.style.width = inicioTela.style.width; inicioFrente.style.height = lutaCx.style.height = inicioTela.style.height;
  const baixo = h < 200, alturaTecla = Math.min(Math.round(h * 0.2), Math.max(baixo ? 28 : 31, Math.round((baixo ? 54 : 58) * dpr / esc)));   // uns 58 px de dedo; tela bem baixa aperta um pouco
  const ty = h - alturaTecla - 14, mesa = ty - 4, y0 = baixo ? 10 : 13;
  const lado = Math.max(50, Math.min(92, Math.round(w * 0.19)));
  const sh = Math.min(mesa - 17 - y0, Math.round((w - 2 * lado) / 1.2)), sw = Math.min(w - 2 * lado - 20, Math.round(sh * 1.95)) & ~3;
  const x0 = (w - sw) >> 1, dir = x0 + sw + 10, sobra = w - dir;
  const topoY = Math.max(y0, mesa - 17 - sh);   // tela alta: o monitor desce ate a mesa
  const tx = Math.max(5, x0 - 56), tl = w - 2 * tx;
  const jan = { x: dir - 12, y: 12, l: w - dir + 12 - 8, a: mesa - 12 - 18 - 12, meio: dir + Math.round((sobra - 22) * 0.5) };
  mm = { w, h, p: esc / dpr, x0, y0: topoY, sw, sh, mesa, jan, tec: { x: tx, y: ty, l: tl, a: alturaTecla }, chao: sh - (baixo ? 17 : 21),
    cafe: { x: Math.max(28, Math.round((x0 - 10) * 0.66)), y: mesa + 1 }, livros: { x: Math.round((x0 - 10) * 0.66) - 66, y: mesa - 5 },
    fita: sobra > 66 ? { x: dir + 5, y: mesa - 29 } : null };
  const A = prepararArte();
  Object.assign(mm, { A, fundo: pintarFundo(mm), frente: pintarFrente(mm), teclado: pintarTeclado(mm), sombra: pintarSombra(w, h, ty), luzPalco: luzPx(sw >> 2, 90, sw >> 3, 78, (sw >> 3) + 2, 64, '#ffb070', 0.8, 6), velha: novoCanvas(sw, sh), nova: novoCanvas(sw, sh), campo: pintarCampo(sw, sh, mm.chao), nuvens: pintarNuvens(sw), vidro: pintarVidroPc(sw, sh),
    galhos: pintarGalhos(x0 - 10, mesa - 52),
    luzFogo: [1, 0.9, 0.8].map(k => luzPx(sw, sh, sw / 2, mm.chao, 118 * k, 62 * k, '#ff7a3a', 0.36, 6)), luzChao: luzPx(sw, sh, sw / 2, mm.chao + 10, 112, 13, '#ff8a40', 0.42, 5) });
  frenteSuja = true; prepararFundo(w, h); Object.assign(lutaTela.style, { left: -MG * mm.p + 'px', top: -MG * mm.p + 'px', width: lu.W * mm.p + 'px', height: lu.H * mm.p + 'px', transformOrigin: lu.W / 2 * mm.p + 'px ' + (lu.foco + MG) * mm.p + 'px' });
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
function paginaDoPC(qual, g, t, dt) {
  if (qual === 'pgOpcoes') cenaOpcoes(g, t);
  else if (qual === 'pgCreditos' || qual === 'pgSobrescrever' || qual === 'pgSunset') { ceuVivo(g, t); g.fillStyle = 'rgba(13,10,38,.62)'; g.fillRect(0, 0, mm.sw, mm.sh); }
  else cenaFogueira(g, t, dt);
}
function telaDoPC(g, t, dt) {
  if (troca < 1) {   // a imagem rola como tv fora de sintonia: a pagina velha sai e a nova entra
    troca = Math.min(1, troca + dt / 0.42);
    const k = 1 - Math.pow(1 - troca, 3), y = Math.round(k * (mm.sh + 10)) * trocaDir;
    for (const [c, qual] of [[mm.velha, pagAntes], [mm.nova, pagInicio]]) { const q = c.getContext('2d'); q.imageSmoothingEnabled = false; paginaDoPC(qual, q, t, dt / 2); }
    ret(g, 0, 0, mm.sw, mm.sh, '#0c0818'); g.drawImage(mm.velha, 0, -y); g.drawImage(mm.nova, 0, -y + (mm.sh + 10) * trocaDir);
    for (let i = 0; i < 6 * (1 - troca); i++) ret(g, 0, Math.floor(Math.random() * mm.sh), mm.sw, 1, 'rgba(230,208,224,.35)');
  } else paginaDoPC(pagInicio, g, t, dt);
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
  const t = menuT, alvo = NA_LUTA[pagInicio] ? 1 : 0;
  vento = Math.max(0, vento - dt * 1.4); ventoT += dt * (1 + vento * 5);   // trocar de pagina mexe as folhas
  if (entra !== alvo) entra = alvo ? Math.min(1, entra + dt / 0.75) : Math.max(0, entra - dt / 0.6);
  if (menuT > 0.6) prepararFundo(mm.w, mm.h);
  camera(macio(entra), entra > 0 ? desenharFundo(dt) : null);
  if (entra < 1) desenharSala(t, dt);
  desenharFrente(t, dt);
}
// entrando na tela do PC: a sala cresce em volta do buraco da tela ate sumir pelos lados, e a luta cresce junto por tras
function camera(e, c) {
  const { w, h, p, x0, y0, sw, sh } = mm, S = Math.max(w / sw, h / sh) * 1.05, z = Math.pow(S, e), bx = x0 + sw / 2, by = y0 + sh / 2;
  const cx = bx + (w / 2 - bx) * e, cy = by + (h / 2 - by) * e, some = e >= 1 ? 'hidden' : 'visible';
  if (inicioTela.style.visibility !== some) inicioTela.style.visibility = some;
  inicioTela.style.transform = e > 0 ? 'translate(' + (cx - bx * z) * p + 'px,' + (cy - by * z) * p + 'px) scale(' + z + ')' : '';
  lutaCx.style.display = e > 0 ? 'block' : 'none'; if (!c) return;
  const k = e >= 1 ? 1 : Math.max(Math.min(sw * z, w) / w, Math.min(sh * z, h) / h) * 1.04;
  soco = Math.max(0, soco - soco * 9 * (1 / 60) - 0.0005);
  lutaCx.style.transform = e >= 1 ? '' : 'translate(' + (cx - k * w / 2) * p + 'px,' + (cy - k * h / 2) * p + 'px) scale(' + k + ')';
  const zoom = c.zoom + soco; lutaTela.style.transform = 'translate(' + c.dx * zoom * p + 'px,' + c.dy * zoom * p + 'px) scale(' + zoom + ')';
}
function desenharSala(t, dt) {
  const { x0, y0, sw, sh } = mm, g = inicioTela.getContext('2d', NA_MEMORIA);
  g.imageSmoothingEnabled = false;
  g.drawImage(mm.fundo, 0, 0); chuvaNaJanela(g, t);
  g.drawImage(mm.frente, 0, 0);
  if (entra > 0) g.clearRect(x0, y0, sw, sh);   // o buraco por onde se ve a luta
  else { g.save(); g.beginPath(); g.rect(x0, y0, sw, sh); g.clip(); g.translate(x0, y0); telaDoPC(g, t, dt); g.restore(); }
  if (entra > 0 && chiado > 0) { chiado -= dt; for (let y = 0; y < sh; y += 2) if (Math.random() < 0.5) ret(g, x0, y0 + y, sw, 2, Math.random() < 0.5 ? '#2a1d4a' : '#6a4a86'); }
  g.drawImage(mm.vidro, x0, y0);
  ret(g, x0 + sw - 9, y0 + sh + 7, 3, 3, Math.sin(t * 2) > -0.7 ? '#8dffb0' : '#3a7a5a');   // luz de ligado
  balancarGalhos(g, mm.galhos, ventoT); vaporDoCafe(g, t);
  if (mm.fita) for (const dx of [16, 30]) pintarCarretel(g, mm.fita.x + dx, mm.fita.y + 12, 3, musicaTocando() ? t * 1.6 : 0.3, '#1c1530');
}
// ---------- na frente da luta: sombra pra ler bem, quem se escolhe e o teclado ----------
function pintarSombra(w, h, ty) {   // escurece embaixo (atras das escolhas), uma faixa em cima (atras do titulo) e os cantos
  const c = novoCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const baixo_ = Math.max(0, Math.min(1, (y - ty + 84) / 74)), cima = Math.max(0, Math.min(1, 1.5 - y / 28)) * 0.72, canto = Math.pow(Math.abs(x / w - 0.5) * 2, 3) * 0.45, v = Math.max(baixo_ * 0.86, cima, canto), o = (y * w + x) * 4;
    im.data[o] = 18; im.data[o + 1] = 11; im.data[o + 2] = 36; im.data[o + 3] = 255 * Math.floor(v * 9 + bayer(x, y)) / 9;
  }
  g.putImageData(im, 0, 0); return c;
}
function desenharFrente(t, dt) {
  const g = inicioFrente.getContext('2d', NA_MEMORIA), passo = dt / 0.32;
  elenco = pagInicio === 'pgPersonagem' && entra > 0.45 ? Math.min(1, elenco + passo) : Math.max(0, elenco - passo * 1.6);
  noites = pagInicio === 'pgDificuldade' && entra > 0.45 ? Math.min(1, noites + passo) : Math.max(0, noites - passo * 1.6);
  if (!entra && !elenco && !noites) { if (frenteSuja) { g.clearRect(0, 0, mm.w, mm.h); g.drawImage(mm.teclado, 0, 0); frenteSuja = false; } return; }
  frenteSuja = true; g.imageSmoothingEnabled = false; g.clearRect(0, 0, mm.w, mm.h);
  g.globalAlpha = macio(entra); g.drawImage(mm.sombra, 0, 0); g.globalAlpha = 1;
  const { x0, sw, tec, A } = mm, col = sw / 4, pe = tec.y + 20, sobe = (k, i) => { const u = Math.max(0, Math.min(1, k * 1.6 - i * 0.2)); return Math.round((1 - (1 - Math.pow(1 - u, 3)) * (1 + 0.12 * Math.sin(u * Math.PI))) * 50); };
  if (elenco > 0) {
    if (elenco === 1) for (let i = 0; i < 4; i++) somarLuz(g, mm.luzPalco, Math.round(x0 + col * i), tec.y - 84);
    QUATRO.forEach((q, i) => { const cx = Math.round(x0 + col * (i + 0.5)), f = A.de[q]; if (f) g.drawImage(f, (Math.floor(t * 7 + i * 5) % 16) * 52, 0, 52, 64, cx - 26, pe - 63 + sobe(elenco, i), 52, 64); });
    if (elenco === 1) QUATRO.forEach((q, k) => {   // a setinha em cima de quem da pra escolher: os quatro, cada uma no seu tempo
      const sx = Math.round(x0 + col * (k + 0.5)), sy = pe - 73 + (Math.sin(t * 4 - k * 0.8) > 0 ? 1 : 0);
      for (let i = -1; i < 6; i++) ret(g, sx - 6 + Math.max(0, i), sy + i, 13 - 2 * Math.max(0, i), 2, '#1b0f33');
      for (let i = 0; i < 5; i++) ret(g, sx - 4 + i, sy + i, 9 - 2 * i, 1, i ? '#ffc274' : '#fff0b8');
    });
  }
  if (noites > 0) DIFICULDADES.forEach((d, i) => {   // a fogueira vai morrendo e os olhos vao chegando
    const x = Math.round(x0 + col * i), cx = Math.round(x + col / 2), f = fogosDif[i], y = tec.y - 2 + sobe(noites, i);
    if (noites === 1) for (let n = 0; n < [0, 2, 4, 6][i]; n++) {
      if (Math.sin(t * 0.8 + n * 2.3 + i) < -0.55 || (t * 0.7 + n * 0.37 + i * 0.21) % 3 < 0.14) continue;
      const [ux, uy] = OLHOS[n], ox = x + 4 + Math.floor(ux * (col - 15)), oy = tec.y - 8 - Math.floor(uy * 26), cor = i === 3 ? '#ff5a4a' : i === 2 ? '#ffb04a' : '#d9e07a';
      ret(g, ox - 1, oy - 1, 9, 4, '#120b24'); ret(g, ox, oy, 2, 2, cor); ret(g, ox + 5, oy, 2, 2, cor);
    }
    pintarLenha(g, cx, y, [12, 11, 9, 7][i]); passoFogo(f, dt, f.forca); pintarFogo(g, f, cx, y);
  });
  g.drawImage(mm.teclado, 0, 0);
}
const OLHOS = [[0.0, 0.25], [1, 0.1], [0.06, 0.8], [0.95, 0.62], [0.2, 1], [0.8, 1]];   // onde cada par de olhos aparece

// ---------- paginas e botoes ----------
function paginaInicio(nome) {
  if (nome !== pagInicio) {
    const luta = NA_LUTA[nome], lutava = NA_LUTA[pagInicio]; vento = 1;
    if (luta && !lutava) { chiado = 0.14; comecarFundo(); troca = 1; }
    else if (luta) soco = 0.3;                       // de uma escolha pra outra: a camera da um soco pra dentro da luta
    else if (lutava) troca = 1;
    else { pagAntes = pagInicio; troca = 0; trocaDir = nome === 'pgMenu' ? -1 : 1; }
  }
  pagInicio = nome;
  for (const id of PAGINAS) el(id).classList.toggle('ativa', id === nome);
}
// escurece, faz o que tem que fazer e clareia ja no jogo
let saindo = false;
function sairCom(fn) {
  if (saindo) return; saindo = true; soco = 0.5;
  const veu = el('inicioVeu'); veu.classList.add('fecha');
  setTimeout(() => { saindo = false; fn(); veu.classList.remove('fecha'); }, 420);
}
function abrirInicio() {
  vestirPapel('lm');   // no menu cada um e cada um
  noMenu = true; faiscas = []; relampago = 0;
  inicioEl.classList.add('aberto'); document.body.classList.add('noMenu');
  el('btSomInicio').textContent = el('btSom').textContent;
  if (!document.documentElement.requestFullscreen) el('btCheiaInicio').disabled = true;
  fecharPaineis(); paginaInicio('pgMenu'); entra = 0; elenco = 0; noites = 0; troca = 1; soltarTudo();
}
function fecharInicio() {
  noMenu = false;
  inicioEl.classList.remove('aberto'); document.body.classList.remove('noMenu');
  for (const l of Object.values(loopsMenu)) if (l) { try { const a = audioCtx.currentTime; l.ganho.gain.setTargetAtTime(0, a, 0.35); l.fonte.stop(a + 1.6); } catch (e) {} }
  loopsMenu = {};
}
let praMissao = false;   // a mesma pagina de dificuldade serve pra historia e pra missao
function paginaDificuldade() {
  const chance = SV.infeccao.chance;
  el('difSobre').textContent = praMissao ? 'chegue no carro antes de escurecer' : 'chance de uma mordida infectar';
  for (const d of DIFICULDADES) { const [a, b] = ZD.dificuldades[d].bando; el('chance_' + d).textContent = praMissao ? 'bando de ' + (a === b ? a : a + ' a ' + b) : 'infecção ' + Math.round(chance[d] * 100) + '%'; }
  paginaInicio('pgDificuldade');
}
// jogando a historia, "Pular cena" segue pra proxima; no fim volta pro menu
const ORDEM_HISTORIA = ['elevador', 'rua', 'apartamento3', 'corredor4', 'apartamento5', 'apartamento6', 'carro7', 'carro8', 'telhado8b', 'cinema9', 'sitio6'];
const PARTE_DA_HISTORIA = { origem: 'elevador', escada6: 'apartamento6', garagem6: 'apartamento6', avenida7: 'carro7', posto8: 'carro8', foto8: 'carro8', fotoTurma8: 'carro8', fotoChao8: 'telhado8b' };   // pedaco de cena -> a cena dele
let naHistoria = false;
// a proxima cena de verdade: o corte que vem depois do passo de agora; quem corta por codigo (a 8B) segue a ordem
function proximaDaHistoria() {
  const ps = (cena.def && cena.def.passos) || [];
  for (let k = Math.max(0, cena.i); k < ps.length; k++) if (ps[k].acao === 'corte' && CENAS[ps[k].para]) return ps[k].para;
  if (ps.some(p => p.acao === 'fim')) return null;
  const i = ORDEM_HISTORIA.indexOf(PARTE_DA_HISTORIA[cena.id] || cena.id);
  return i >= 0 ? ORDEM_HISTORIA[i + 1] || null : null;
}
function pularCena() {
  if (arvoreAberta()) { fecharArvore(); return; }
  const prox = naHistoria ? seguirHistoria(cena.id, proximaDaHistoria()) : null; if (naHistoria) pulouNos(cena.id);
  if (prox && viraCapitulo(cena.id, prox)) { abrirArvore({ cap: capDaCena(cena.id), fim: true, aoFechar: () => pularPara(prox) }); return; }   // o capitulo acabou: a arvore dele
  pularPara(prox);
}
function pularPara(prox) {
  sairDaCena(true);
  if (!naHistoria) return;
  if (prox) { relFotos[prox] = JSON.stringify(relacoes); comecarCena(prox); }   // pular nao apaga a amizade
  else abrirInicio();
}
let quemChega = 'lm';   // quem chega da roca
function comecarHistoria(d, quem = 'lm') {
  sairMissao(); if (cena.ativa) sairDaCena(false);
  zerarHistoria(); historia.protagonista = quem; vestirPapel(quem); naHistoria = true; mudarDificuldade(d); fecharInicio(); palcoDoJogo();   // motor/salvar.js. O palco dos trechos em 3D nasce aqui, com a tela preta, pra nao pesar no meio de uma cena
  comecarCena('origem');   // a abertura (sistemas/origem.js), que corta pra CENA_INICIO
}
function comecarTeste() { sairMissao(); naHistoria = false; fecharInicio(); if (cena.ativa) sairDaCena(false); somAmbiente(null); }

function clique(id, fn) { const b = el(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); if (saindo) return; if (noMenu) som('botao'); fn(); }); }
// ja tem jogo salvo: pergunta antes de comecar outro por cima
let podeSobrescrever = false;
function menuSalvo() { const b = el('btContinuar'); if (!b) return; const tem = temHistoriaSalva(); b.hidden = !tem; el('btJogar').textContent = tem ? 'Novo jogo' : 'Jogar'; el('teclasMenu').classList.toggle('seis', tem); el('continuarOnde').textContent = el('salvoOnde').textContent = resumoSalvo(); }
menuSalvo();
const quemSalvo = () => (salvo.historia && salvo.historia.estado.historia.protagonista) || 'lm';
for (const id of ['btContinuar', 'btContinuarSalvo']) clique(id, () => { preparaPapel(quemSalvo()); sairCom(() => comPapel(quemSalvo(), continuarHistoria)); });
clique('btJogar', () => { podeSobrescrever = false; paginaInicio(temHistoriaSalva() ? 'pgSobrescrever' : 'pgPersonagem'); });
clique('btSobrescrever', () => { podeSobrescrever = true; paginaInicio('pgPersonagem'); });
clique('btTeste', () => sairCom(comecarTeste));
clique('btMundo', () => sairCom(comecarMundo));   // sistemas/mundo.js
clique('btCreditos', () => paginaInicio('pgCreditos'));
clique('btOpcoes', () => paginaInicio('pgOpcoes'));
clique('btSunset', () => paginaInicio('pgSunset')); clique('voltarSunset', () => paginaInicio('pgMenu'));
clique('btPrologo', () => sairCom(() => { comecarTeste(); comecarCena('sunset0'); }));
clique('btCap1', () => sairCom(() => { comecarTeste(); comecarCena('sunset1'); }));
clique('btCheiaInicio', () => el('btCheia').click());
clique('btSomInicio', () => { el('btSom').click(); el('btSomInicio').textContent = el('btSom').textContent; });
for (const [q, n] of [['lm', 'Lm'], ['chaz', 'Chaz'], ['rilley', 'Rilley'], ['frankie', 'Frankie']]) for (const id of ['pers', 'col']) clique(id + n, () => { praMissao = false; quemChega = q; preparaPapel(q); paginaDificuldade(); });   // quem chega da roca (sistemas/papeis.js)
clique('btMissao', () => { praMissao = true; paginaDificuldade(); });
for (const d of DIFICULDADES) for (const id of ['df_', 'col_']) clique(id + d, () => { if (!praMissao && temHistoriaSalva() && !podeSobrescrever) { paginaInicio('pgSobrescrever'); return; } sairCom(() => (praMissao ? comecarMissao(d) : comPapel(quemChega, () => comecarHistoria(d, quemChega)))); });
for (const id of ['voltarPers', 'voltarCred', 'voltarOpc', 'voltarSob']) clique(id, () => paginaInicio('pgMenu'));
clique('voltarDif', () => paginaInicio(praMissao ? 'pgMenu' : 'pgPersonagem'));
clique('btInicio', () => { if (cena.ativa) sairDaCena(false); sairMissao(); abrirInicio(); });
// toques de brincadeira na cena: um personagem da um pulinho, o cafe solta mais vapor, a janela relampeja
inicioTela.addEventListener('pointerdown', ev => {
  if (!mm || !noMenu || entra > 0) return;
  const p = pontoNoJogo(ev), k = mm.w / parseFloat(inicioTela.style.width), x = p.x * k, y = p.y * k;
  if (Math.abs(x - mm.cafe.x) < 28 && y > mm.cafe.y - 45 && y < mm.cafe.y + 5) vaporExtra = 1;
  else if (x > mm.x0 + mm.sw + 14 && y < mm.jan.y + mm.jan.a) { if (relampago <= 0) relampago = 0.55; }
  else if (pagInicio === 'pgMenu' && y > mm.y0 + mm.chao - 54 && y < mm.y0 + mm.sh) {
    let quem = null, menor = 30; for (const [q, dx] of RODA) { const d = Math.abs(x - mm.x0 - mm.sw / 2 - dx); if (d < menor) { menor = d; quem = q; } }
    if (quem && !(pulinho[quem] > 0)) pulinho[quem] = 0.32;
  }
});
