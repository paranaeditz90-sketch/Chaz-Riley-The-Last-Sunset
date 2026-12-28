// ARTE DA INTERFACE: as placas ameixa dos botoes, os icones e todo o estrago (rachadura, mordida, garra, sangue,
// faixa, remendo dourado), pintados pixel a pixel. Quem decide O QUE pintar e motor/hud_ferido.js.
// 1 pixel de arte = 2 px de CSS. A placa e uma lista de cores (sem DOM), entao da pra testar sem navegador.

const TEMAS_HUD = {   // o contorno, f1/f2 filete claro (cima/baixo), s sombra por dentro, a/b miolo (cima/baixo), n reflexo
  ameixa: { o: '#1a0e2a', f1: '#ab9abf', f2: '#7a6995', s: '#22163a', a: '#392955', b: '#30224a', n: '#54417a' },
  cartao: { o: '#1a0e2a', f1: '#ab9abf', f2: '#7a6995', s: '#1f1433', a: '#2d1e45', b: '#271a3d', n: '#4a3869' },
  ataque: { o: '#2a0a1c', f1: '#f2727a', f2: '#bd3a50', s: '#54102a', a: '#8c1f37', b: '#711533', n: '#b23a52' },
  cura:   { o: '#2a0a1c', f1: '#ff9a94', f2: '#d2505a', s: '#6a1a2c', a: '#a92b3c', b: '#8d2236', n: '#cf5560' },
  creme:  { o: '#1a0e2a', f1: '#fffaf0', f2: '#c9b0a6', s: '#f8ead4', a: '#fdf0da', b: '#f6e5cd', n: '#fffaf0' }
};
const hex3 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function misturarHud(a, b, k) { const A = hex3(a), B = hex3(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
// sorteio sempre igual pra mesma semente: a rachadura nao muda de lugar quando a placa e repintada
function sorteioFixo(s) { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- a placa ----------
const RAIO_PLACA = 6;
function novaPlaca(w, h, tema, op) {
  op = op || {};
  const raio = op.raio || RAIO_PLACA, T0 = TEMAS_HUD[tema] || TEMAS_HUD.ameixa, T1 = {};
  for (const k in T0) T1[k] = op.palido ? misturarHud(T0[k], '#3b3540', 0.24 * op.palido) : T0[k];   // perdendo a cor junto com a vida
  const P = { w, h, T: T1, px: new Array(w * h).fill(null), dentro: new Uint8Array(w * h), sangue: new Map() };
  const cabe = (x, y, d) => {
    const x0 = x - d, y0 = y - d, W0 = w - 2 * d, H0 = h - 2 * d, r = Math.max(1, raio - d);
    if (x0 < 0 || y0 < 0 || x0 >= W0 || y0 >= H0) return false;
    const dx = Math.max(r - x0 - 0.5, x0 + 0.5 - (W0 - r), 0), dy = Math.max(r - y0 - 0.5, y0 + 0.5 - (H0 - r), 0);
    return dx * dx + dy * dy <= r * r + 0.4;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!cabe(x, y, 0)) continue;
    const i = y * w + x; P.dentro[i] = 1;
    P.px[i] = !cabe(x, y, 1.5) ? T1.o : !cabe(x, y, 2.5) ? (y < h * 0.62 ? T1.f1 : T1.f2) : !cabe(x, y, 3.5) ? T1.s : y < h * 0.55 ? T1.a : T1.b;
  }
  if (!op.semBrilho) for (const [x, y] of [[6, 5], [7, 5], [5, 6], [6, 6], [5, 7]]) if (h > 20) por(P, x, y, T1.n);   // reflexo no canto
  return P;
}
function por(P, x, y, cor) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= P.w || y >= P.h) return; const i = y * P.w + x; if (P.px[i]) P.px[i] = cor; }
function tirar(P, x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= P.w || y >= P.h) return; P.px[y * P.w + x] = null; }
function patinha(P, x, y, cor) {   // a pegada: quatro dedos e a almofada
  ['..#...#..', '..##.##..', '#.##.##.#', '##.....##', '##.###.##', '..#####..', '.#######.', '.#######.', '..##.##..'].forEach((l, b) => [...l].forEach((c, a) => { if (c === '#') por(P, x + a, y + b, cor); }));
}
// depois de arrancar pedaco: a beirada nova ganha contorno escuro
function contornarPlaca(P) {
  const marca = [];
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const i = y * P.w + x; if (!P.px[i]) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < P.w && Y < P.h && P.dentro[Y * P.w + X] && !P.px[Y * P.w + X]) { marca.push(i); break; } }
  }
  for (const i of marca) P.px[i] = P.T.o;
}
function pintarNoCanvas(cv, P) {
  cv.width = P.w; cv.height = P.h;
  const g = cv.getContext('2d'); g.clearRect(0, 0, P.w, P.h);
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w;) {
    const c = P.px[y * P.w + x]; let n = 1; if (!c) { x++; continue; }
    while (x + n < P.w && P.px[y * P.w + x + n] === c) n++;
    g.fillStyle = c; g.fillRect(x, y, n, 1); x += n;
  }
}

// ---------- estragos ----------
// os quatro cantos, longe do icone (meio) e do nome (embaixo no meio). ang aponta pra dentro
const CANTOS = [[1, 0], [0, 0], [1, 1], [0, 1]];
function cantoDe(P, n, longe) {
  const [fx, fy] = CANTOS[n % 4], d = longe === undefined ? 0 : longe;
  return { x: fx ? P.w - 1 - d : d, y: fy ? P.h - 1 - d : d, ang: Math.atan2(fy ? -1 : 1, fx ? -1 : 1), fx, fy };
}
function rachar(P, r, x, y, ang, comp, ouro) {
  const esc = ouro ? '#e9b949' : misturarHud(P.T.o, '#000000', 0.35), luz = ouro ? '#ffe9a0' : misturarHud(P.T.f1, P.T.a, 0.35);
  let vira = 0; const rumo = ang;
  for (let i = 0; i < comp; i++) {
    if (vira-- <= 0) { ang = rumo + (r() - 0.5) * 1.7; vira = 2 + r() * 3; if (i > 3 && r() < 0.34) rachar(P, r, x, y, ang + (r() < 0.5 ? 1 : -1) * 0.95, (comp - i) * 0.5, ouro); }
    x += Math.cos(ang); y += Math.sin(ang);
    por(P, x, y, esc); if (!ouro && i < comp * 0.45) por(P, x + 1, y, esc);
    if (i % 3 !== 2) por(P, x + (i < comp * 0.45 && !ouro ? 2 : 1), y + 1, luz);
  }
}
function lascar(P, r, n, tam) {   // um caco que caiu da beirada (n = lado)
  const lado = n % 4, k = 0.24 + r() * 0.5, x = lado === 0 ? P.w * k : lado === 1 ? P.w - 1 : lado === 2 ? P.w * k : 0, y = lado === 0 ? 0 : lado === 1 ? P.h * k : lado === 2 ? P.h - 1 : P.h * k;
  for (let b = -tam; b <= tam; b++) for (let a = -tam; a <= tam; a++) if (Math.abs(a) + Math.abs(b) * (0.8 + r() * 0.5) < tam) tirar(P, x + a, y + b);
}
function sangrarEm(P, x, y) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < P.w && y < P.h && P.px[y * P.w + x]) P.sangue.set(y * P.w + x, 1); }
// sangue juntando na beirada e escorrendo. Devolve onde ele chega embaixo (de la pingam as gotas)
function escorrer(P, r, x0, x1, y0, n, ate) {
  const fins = [];
  for (let x = x0; x <= x1; x++) { const a = 2 + Math.round(1.4 + Math.sin(x * 0.7 + r() * 0.8) * 1.4); for (let y = 0; y < a; y++) sangrarEm(P, x, y0 + y); }
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + 1 + (x1 - x0 - 2) * (n === 1 ? r() : (i + 0.2 + r() * 0.6) / n)), fim = ate !== undefined ? ate : P.h - 1, cheio = i % 2 === 0, y1 = cheio ? fim : y0 + (fim - y0) * (0.35 + r() * 0.35);
    for (let y = y0; y <= y1; y++) { sangrarEm(P, x, y); if (y < y1 - 5 - i * 3 || y > y1 - 3) sangrarEm(P, x + 1, y); }
    for (const [a, b] of [[-1, 0], [2, 0], [-1, -1], [2, -1], [0, 1], [1, 1]]) sangrarEm(P, x + a, y1 - 1 + b);
    if (cheio) fins.push(x);
  }
  return fins;
}
function respingar(P, r, x, y, n, esp) { for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * esp, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; sangrarEm(P, X, Y); if (r() < 0.5) { sangrarEm(P, X + 1, Y); sangrarEm(P, X, Y + 1); sangrarEm(P, X + 1, Y + 1); } } }
function fixarSangue(P, seco) {
  const C = seco ? { m: '#6d1526', c: '#84202f', e: '#430b18' } : { m: '#d11a33', c: '#ff6470', e: '#7c0b20' }, S = P.sangue, w = P.w;
  for (const i of S.keys()) for (const d of [-1, 1, w]) if (!S.has(i + d) && P.px[i + d]) P.px[i + d] = misturarHud(P.px[i + d], '#2a0410', 0.62);
  for (const i of S.keys()) P.px[i] = !S.has(i + 1) || !S.has(i + w) ? C.e : !S.has(i - 1) && S.has(i - w) && Math.floor(i / w) % 9 < 3 ? C.c : C.m;
  if (!seco) for (const i of S.keys()) if (S.has(i - 1) === false && S.has(i + w) && !S.has(i - w)) P.px[i] = '#ffb0b0';
  S.clear();
}
// a faixa atravessada no canto, por cima do estrago
function enfaixar(P, r, n, fase, larg, comp) {
  const c = cantoDe(P, n, Math.min(9, P.h * 0.24)), ang = c.ang + Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), L = (larg || 7) / 2, C = comp || 40;
  const mancha = fase === 0 ? 3.4 : fase === 1 ? 1.8 : 0;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const i = y * P.w + x; if (!P.dentro[i]) continue;
    const dx = x + 0.5 - c.x, dy = y + 0.5 - c.y, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    if (Math.abs(u) > C / 2 || Math.abs(v) > L + 1) continue;
    if (Math.abs(v) > L) { P.px[i] = '#4a3b52'; continue; }
    const m = Math.hypot(u - 1, v * 1.2);
    if (fase === 0 && Math.abs(u) < 7 && (Math.abs(Math.abs(u) - 6) < 0.6)) { P.px[i] = '#c4b3a8'; continue; }   // a gaze por baixo da faixa
    P.px[i] = m < mancha ? (m < mancha - 1.2 ? '#b8434f' : '#dc9c96') : v > L - 1.3 ? '#c4b3a8' : v < -L + 1 ? '#fffaf0' : (x + y * 2) % 5 === 0 ? '#dccdbf' : '#f2e7d8';
  }
}
// cada tipo de ferida estraga do seu jeito. est: 'sangra' | 'aberta' | 'tratada'; fase 0..2 = quanto ja sarou
function marcar(P, r, m) {
  const fresca = m.est !== 'tratada', k = fresca ? 1 : [0.8, 0.55, 0.3][m.fase] || 0.3, c = cantoDe(P, m.lugar), pq = Math.min(1, P.h / 40);
  const carne = m.est === 'sangra' ? '#e02a40' : fresca ? '#a51c33' : '#6d2136';
  if (m.tipo === 'mordida' || m.tipo === 'mordidaSemBraco') {   // um naco do botao foi embora; fecha aos poucos com a faixa
    const R = 11.5 * k * pq;
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
      const dx = x - (c.x + (c.fx ? 1 : -1)), dy = y - (c.y + (c.fy ? 1 : -1)), d = Math.hypot(dx, dy), b = R - 1.6 + 1.9 * Math.abs(Math.sin(Math.atan2(dy, dx) * 4.5));
      if (d < b) tirar(P, x, y); else if (d < b + 2.3) por(P, x, y, d < b + 1.3 ? carne : misturarHud(carne, '#2a0410', 0.5));
    }
    for (let i = 0; i < 4; i++) { const a = c.ang + (i - 1.5) * 0.36, d = R + 4.5; por(P, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, P.T.o); por(P, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d + 1, carne); }   // furos dos dentes
    if (fresca) rachar(P, r, c.x + Math.cos(c.ang) * (R + 1), c.y + Math.sin(c.ang) * (R + 1), c.ang, 13 * pq);
  } else if (m.tipo === 'arranhao') {   // tres garras
    const p = c.ang + Math.PI / 2, n = Math.round(19 * k * pq);
    for (let g = -1; g <= 1; g++) for (let i = 0; i < n - Math.abs(g) * 3; i++) {
      const x = c.x + Math.cos(p) * g * 5 + Math.cos(c.ang) * (i + 3), y = c.y + Math.sin(p) * g * 5 + Math.sin(c.ang) * (i + 3), meio = i > 2 && i < n - 5;
      por(P, x, y, meio ? carne : P.T.o); por(P, x + 1, y, P.T.o); if (meio) por(P, x - 1, y, misturarHud(P.T.f1, P.T.a, 0.3));
    }
  } else if (m.tipo === 'machado') {   // um talho so, de fora a fora
    const n = Math.round(P.w * 0.62 * k), a = c.ang * 0.8 + (c.fx ? Math.PI : 0) * 0.2;
    lascar(P, r, c.fy ? 2 : 0, 0); for (let i = 0; i < n; i++) { const x = c.x + Math.cos(a) * i, y = c.y + Math.sin(a) * i, g = i < n * 0.6 ? 1 : 0; for (let q = -g; q <= g; q++) por(P, x, y + q, P.T.o); por(P, x, y + g + 1, carne); por(P, x, y - g - 1, P.T.f1); }
    rachar(P, r, c.x + Math.cos(a) * n * 0.5, c.y + Math.sin(a) * n * 0.5, a + 1, 9 * k);
  } else if (m.tipo === 'queimadura') {   // beirada carbonizada, com brasa enquanto ninguem cuida
    const R = 19 * k * pq;
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const d = Math.hypot(x - c.x, y - c.y) + r() * 5; if (d < R * 0.32) tirar(P, x, y); else if (d < R * 0.75) por(P, x, y, r() < 0.09 && fresca ? '#ff9440' : r() < 0.5 ? '#120b12' : '#241820'); else if (d < R && r() < 0.6) por(P, x, y, '#2c1c28'); }
  } else if (m.tipo === 'chumbo_amigo') {   // furos de chumbo
    for (let i = 0; i < Math.round(6 * k); i++) { const a = c.ang + (r() - 0.5) * 1.3, d = (6 + r() * 14) * pq, x = Math.round(c.x + Math.cos(a) * d), y = Math.round(c.y + Math.sin(a) * d);
      for (const [q, s] of [[0, 0], [1, 0], [0, 1], [1, 1]]) por(P, x + q, y + s, '#08040c'); por(P, x, y - 1, P.T.f1); por(P, x - 1, y, P.T.f1); por(P, x + 2, y + 1, P.T.s); if (i % 3 === 0) rachar(P, r, x, y, r() * 6.3, 3); }
  } else {   // pancada: afundou e trincou em volta, feito vidro
    const x = c.x + Math.cos(c.ang) * 11 * pq, y = c.y + Math.sin(c.ang) * 11 * pq;
    for (let i = 0; i < 6; i++) rachar(P, r, x, y, i * 1.05 + r() * 0.5, (7 + r() * 7) * k * pq);
    for (let a = 0; a < 6.3; a += 0.3) if (r() < 0.7) por(P, x + Math.cos(a) * 5 * k, y + Math.sin(a) * 4 * k, P.T.o);
    for (const [q, s] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) por(P, x + q, y + s, '#0b0612');
  }
}
// monta a placa machucada. D vem de danosDe (motor/hud_ferido.js). Devolve a placa e onde o sangue pinga
function pintarEstrago(def, D, id) {
  const P = novaPlaca(def.w, def.h, def.tema, { palido: D.palido, semBrilho: !!def.pata }), r = n => sorteioFixo(id + def.id + n);
  if (def.pata) patinha(P, def.pata[0], def.pata[1], D.pata ? '#c21c33' : P.T.n);
  D.cicatrizes.forEach(m => { const c = cantoDe(P, m.lugar); const q = r('ouro' + m.lugar); rachar(P, q, c.x, c.y, c.ang, Math.min(P.w, P.h) * 0.6, true); });   // sarou: a trinca fica remendada com ouro, e depois some
  for (let i = 0; i < D.rachas; i++) { const q = r('racha' + i), c = cantoDe(P, i + 1); rachar(P, q, c.fx ? c.x - 3 : 3, c.fy ? c.y - 2 : 2 + q() * P.h * 0.3, c.ang, (0.45 + q() * 0.3) * P.h); }
  D.marcas.forEach(m => marcar(P, r('m' + m.lugar + m.tipo), m));
  for (let i = 0; i < D.lascas; i++) lascar(P, r('lasca' + i), i + 1, 4 + i % 2);
  contornarPlaca(P);
  const fins = [];
  for (const m of D.marcas) {
    const c = cantoDe(P, m.lugar), q = r('s' + m.lugar), meio = P.w * 0.42;
    if (m.est === 'aberta') { respingar(P, q, c.x + Math.cos(c.ang) * 9, c.y + Math.sin(c.ang) * 9, 5, 7); fixarSangue(P, true); }
    if (m.est === 'sangra' && def.id === 'btCorpo') {   // no cartao o sangue desce do retrato; em cima dos textos so escorre curto
      fins.push(...escorrer(P, q, 6, 38, P.h - 6, 3)); escorrer(P, q, 74, P.w - 5, 2, 3, 12); fixarSangue(P);
    } else if (m.est === 'sangra') { fins.push(...escorrer(P, q, Math.round(c.fx ? P.w - 3 - meio : 3), Math.round(c.fx ? P.w - 4 : 3 + meio), c.fy ? Math.round(P.h * 0.62) : 2, 3)); respingar(P, q, c.x + Math.cos(c.ang) * 12, c.y + Math.sin(c.ang) * 12, 6, 9); fixarSangue(P); }
  }
  if (D.seta) { const q = r('seta'), x = Math.round(P.w / 2); fins.push(...escorrer(P, q, x - 4, x + 3, Math.round(P.h / 2) + 7, D.seta > 1 ? 3 : 2)); fixarSangue(P); }   // o sangue sai de baixo da propria seta
  for (const m of D.marcas) if (m.est === 'tratada') enfaixar(P, r('f'), m.lugar, m.fase, def.h < 30 ? 5 : 7);
  if (D.curando) for (const m of D.marcas) if (m.est !== 'tratada' && m.parte === D.curando.parte) enfaixar(P, r('f'), m.lugar, 0, def.h < 30 ? 5 : 7, 12 * D.curando.passo);   // a faixa vai sendo passada
  return { P, fins };
}
// bafo no vidro: embaca pelas beiradas e fica limpo no meio, onde estao o icone e o nome
function pintarBafo(cv, w, h, id) {
  const P = novaPlaca(w, h, 'ameixa'), r = sorteioFixo('bafo' + id);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!P.dentro[i]) continue;
    const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2), d = Math.pow(Math.abs(dx), 2.4) + Math.pow(Math.abs(dy), 2.4) + (r() - 0.5) * 0.28;
    P.px[i] = d > 0.95 ? '#dcebf4d8' : d > 0.7 ? '#c6dcea9c' : d > 0.48 && (x + y) % 2 ? '#c6dcea70' : null;
  }
  for (let n = 0; n < 7; n++) {   // gotinhas de suor, com o rastro que abriram no embacado
    const x = Math.round(5 + r() * (w - 11)), y = Math.round(n % 2 ? h - 8 - r() * 5 : 4 + r() * 5);
    for (let q = 1; q < 5; q++) if (P.px[(y - q) * w + x]) P.px[(y - q) * w + x] = '#8fb4cc60';
    por2(P, x, y, '#8fd0f0'); por2(P, x + 1, y, '#4f94c4'); por2(P, x, y + 1, '#4f94c4'); por2(P, x + 1, y + 1, '#2f6c9c'); por2(P, x, y - 1, '#f4fcff');
  }
  pintarNoCanvas(cv, P);
}
function por2(P, x, y, cor) { if (x >= 0 && y >= 0 && x < P.w && y < P.h && P.dentro[y * P.w + x]) P.px[y * P.w + x] = cor; }

// ---------- icones (o contorno escuro sai sozinho) ----------
const COR_HUD = { l: '#f1ebf8', v: '#cbbfe0', c: '#fbe6d4', C: '#d9b7a6', r: '#ff3d4f', R: '#b3152c', p: '#ffb3b3', d: '#8fd0f0', D: '#4f94c4', g: '#8fe070', G: '#4fa650', y: '#ffd76a', m: '#6b5a86' };
const IC_HUD = {
  garra: ['r..r..r', 'r..r..r', 'rr.rr.r', '.r..r..', '.rr.rr.', '..r..r.', '..R..R.'], gota: ['..r..', '..r..', '.rpr.', '.prr.', 'rprrR', 'rrrrR', '.rRR.'], faixa: ['.cccc', 'ccrcC', 'crrrC', 'ccrcC', 'CCCC.'], bafo: ['.dd..', 'd..d.', '...d.', 'dddd.', '.....', 'ddddd'],
  bem: ['.g.g.', 'ggggG', 'ggggG', '.ggG.', '..G..'], caveira: ['.lll.', 'lllll', 'l.l.l', 'lllll', '.l.l.'], ferida: ['r...r', '.r.r.', '..r..', '.r.r.', 'r...r'], fraco: ['.r.r.', 'rr.rr', 'rrr.R', '.r.R.', '..R..'],
  esquerda: Array.from({ length: 17 }, (_, y) => { const k = Math.abs(y - 8); return '.'.repeat(k) + (y < 9 ? 'l' : 'v').repeat(9 - k); }),
  pulo: Array.from({ length: 15 }, (_, y) => y < 7 ? '.'.repeat(6 - y) + 'l'.repeat(1 + y * 2) + '.'.repeat(6 - y) : '...' + (y > 11 ? 'vvvvvvv' : 'lllllvv') + '...'),
  correr: Array.from({ length: 13 }, (_, y) => { const k = 6 - Math.abs(y - 6), c = y > 7 ? 'C' : 'c'; return '.'.repeat(k) + c.repeat(3) + '.'.repeat(4) + c.repeat(3) + '.'.repeat(6 - k); }),
  engrenagem: Array.from({ length: 17 }, (_, y) => Array.from({ length: 17 }, (_, x) => { const a = x - 8, b = y - 8, d = Math.hypot(a, b), t = Math.min(Math.abs(a), Math.abs(b)) < 2 || Math.abs(Math.abs(a) - Math.abs(b)) < 2.2; return d < 3 ? '.' : d < 6.3 || (t && d < 8.6) ? (y > 9 ? 'v' : 'l') : '.'; }).join(''))
};
// a perna nao aguenta: a seta de pular trincada ao meio e o segundo risco do correr caido
IC_HUD.pulo_mal = IC_HUD.pulo.map((l, y) => y < 8 ? l + '.' : '.' + l.slice(0, 5) + (y % 2 ? 'm' : '.') + l.slice(6));
IC_HUD.correr_mal = Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => {
  const k = 6 - Math.abs(y - 6), q = 6 - Math.abs(y - 9);
  return y < 13 && x >= k && x < k + 3 ? (y > 7 ? 'C' : 'c') : y > 2 && y !== 8 && y !== 9 && x >= q + 7 && x < q + 10 ? 'C' : '.';
}).join(''));
function pintarIconeHud(cv, nome, esp, op) {
  const M = IC_HUD[nome]; if (!M) return;
  const w = Math.max(...M.map(l => l.length)), h = M.length, W2 = w + 2, H2 = h + 2, g = cv.getContext('2d');
  cv.width = W2; cv.height = H2; if (cv.style) { cv.style.width = W2 * 2 + 'px'; cv.style.height = H2 * 2 + 'px'; }
  const em = (x, y) => { const c = (M[y] || '')[esp ? w - 1 - x : x]; return c && c !== '.' ? c : ''; };
  g.clearRect(0, 0, W2, H2);
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    let c = em(x, y);
    if (c && op && op.sangue && (y > h * 0.7 + (x % 3) || (y > h * 0.5 && x % 4 === 1))) { g.fillStyle = y % 5 === 0 ? '#ff6470' : '#d11a33'; }   // a ponta de baixo molhada de sangue
    else if (c) g.fillStyle = COR_HUD[c]; else if (em(x - 1, y) || em(x + 1, y) || em(x, y - 1) || em(x, y + 1)) g.fillStyle = '#150a22'; else continue;
    g.fillRect(x + 1, y + 1, 1, 1);
  }
}
// a arma da pata no botao de ataque. caida: braco machucado, a arma aponta pro chao
function pintarArmaHud(cv, visual, caida, larg, alt) {
  const im = imagemArma(visual, caida ? 25 : -35, 1, null), k = Math.min(2, Math.max(1, Math.floor(2 * Math.min(larg / im.w, alt / im.h) + 0.2) / 2));
  cv.width = im.w; cv.height = im.h; const g = cv.getContext('2d'); g.clearRect(0, 0, im.w, im.h); g.drawImage(im.cv, 0, 0);
  if (cv.style) { cv.style.width = im.w * k + 'px'; cv.style.height = im.h * k + 'px'; }
}

// ---------- moldes esticaveis (border-image) pros botoes de texto, espacos e paineis ----------
function moldeHud(w, h, tema, raio, mexe) {
  const P = novaPlaca(w, h, tema, { raio }); if (h > 20) for (const [x, y] of [[6, 5], [7, 5], [5, 6], [6, 6], [5, 7]]) por(P, x, y, P.T.a);
  if (mexe) mexe(P);
  const a = novoCanvas(w, h), b = novoCanvas(w * 4, h * 4); pintarNoCanvas(a, P);
  const g = b.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a, 0, 0, w * 4, h * 4);
  return 'url(' + b.toDataURL() + ')';
}
function prepararMoldes() {
  const S = document.documentElement.style; if (!S || !S.setProperty) return;
  const liso = P => { for (let i = 0; i < P.px.length; i++) if (P.px[i] === P.T.b) P.px[i] = P.T.a; };
  S.setProperty('--m-painel', moldeHud(22, 22, 'cartao', 6, liso));
  S.setProperty('--m-bt', moldeHud(14, 14, 'ameixa', 4, liso)); S.setProperty('--m-ouro', moldeHud(14, 14, 'ameixa', 4, P => { liso(P); for (let i = 0; i < P.px.length; i++) if (P.px[i] === P.T.f1 || P.px[i] === P.T.f2) P.px[i] = '#f5c451'; }));
  S.setProperty('--m-azul', moldeHud(14, 14, 'ameixa', 4, P => { liso(P); for (let i = 0; i < P.px.length; i++) if (P.px[i] === P.T.f1 || P.px[i] === P.T.f2) P.px[i] = '#7ad0ff'; }));
  S.setProperty('--m-selo', moldeHud(12, 12, 'ataque', 4, liso)); S.setProperty('--m-creme', moldeHud(18, 18, 'creme', 5, liso));
  const aro = cor => P => { for (let i = 0; i < P.px.length; i++) P.px[i] = P.px[i] === P.T.o ? cor : P.px[i] === P.T.f1 || P.px[i] === P.T.f2 ? cor : null; };
  S.setProperty('--m-pulso', moldeHud(18, 18, 'ameixa', 7, aro('#ff4a5a'))); S.setProperty('--m-ligado', moldeHud(18, 18, 'ameixa', 6, aro('#8fe0ff'))); S.setProperty('--m-alivio', moldeHud(18, 18, 'ameixa', 6, aro('#fff0b8')));
  const rabo = novoCanvas(11, 8), g = rabo.getContext('2d');   // o rabicho do balao
  ['oaaaaaaaaao', 'oaaaaaaaao.', '.oaaaaaao..', '.oaaaaoo...', 'oaaaoo.....', 'oaoo.......', 'oo.........'].forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') { g.fillStyle = c === 'o' ? TEMAS_HUD.creme.o : TEMAS_HUD.creme.b; g.fillRect(x, y, 1, 1); } }));
  S.setProperty('--m-rabo', 'url(' + rabo.toDataURL() + ')');
  for (const [n, C] of [['--m-gota', ['#1f030a', '#ff6470', '#d11a33', '#8c0f24']], ['--m-suor', ['#24506e', '#f4fcff', '#8fd0f0', '#4f94c4']]]) {
    const cv = novoCanvas(5, 7), q = cv.getContext('2d');
    ['..0..', '.020.', '.020.', '01220', '01230', '02330', '.000.'].forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') { q.fillStyle = C[+c]; q.fillRect(x, y, 1, 1); } }));
    S.setProperty(n, 'url(' + cv.toDataURL() + ')');
  }
}
