// A GARAGEM DO PREDIO EM 3D, pro palco (sistemas/palco.js): o trecho jogavel entre a escada e o carro do urso (Cena 6, caminho fugir; "Pode sim" do LM em 24/12/2026).
// Escura de verdade: so a lanterna do celular do Chaz na porta, a lua pela fresta do portao e, quando a chave responde, o pisca-alerta do carro,
// que por um instante mostra tudo (inclusive quem mais esta la embaixo). So desenha pela placa de video. x cresce da porta da escada pro portao; as vagas ficam dos dois lados.
const KG = { lx: 23, lz: 14, alto: 2.75, porta: [6.45, 7.55, 2.15], portao: [4.5, 9.5, 2.35], vaga: 2.9, vaga0: 3, fila: [2.2, 11.8], corredor: [4.75, 9.25], pilar: 0.19 };
KG.vagaX = i => KG.vaga0 + i * KG.vaga;
// os outros carros: [vaga, fila (0 a de z menor, 1 a outra), modelo, cor]. O do urso fica numa das tres vagas de "lugares"
const PARADOS_G = [[0, 0, 'seda', '#8a8f98'], [2, 0, 'hatch', '#d8d4cc'], [3, 0, 'seda', '#3a6ab0'], [6, 0, 'seda', '#4a7a52'], [1, 1, 'seda', '#7a4a8a'], [3, 1, 'hatch', '#a83a3a'], [4, 1, 'seda', '#d8d4cc'], [6, 1, 'hatch', '#3a6ab0']], LUGARES_G = [[4, 0], [5, 1], [5, 0]];
const PILARES_G = [1, 3, 5].flatMap(i => [4.6, 9.4].map(z => [KG.vaga0 + (i - 0.5) * KG.vaga, z]));

function* montarGaragem3d(P) {
  const { cl, mix, sm, N2, N3 } = P, U = 1.75 / 64, T = {}, S = { pisca: 0, piscaX: 0, piscaZ: 0, clarao: 0, claraoX: 0, claraoZ: 0, lanterna: 1, luzinha: null, quem: null, carros: [], porta: 0, farol: 0 }, faixas = [], h2 = (i, k) => hash(i, k, 63), cor3 = c => rgbDe(c).slice(0, 3).map(v => v / 255);
  function* folga() { while (faixas.length) { const t = faixas.shift(); for (let y = 0; y < t.h; y += 12) { t.faixa(y, Math.min(t.h, y + 12)); yield; } } yield; }
  const { veic, poeVeic, poeGira, caro } = oficina3d(P, T, folga, faixas), px_ = v => Math.round(v / U), H = px_(KG.alto);
  // ---------- a luz: a mesma conta aqui (paredes, carros, bonecos) e na placa (o chao) ----------
  const L3 = [0, 0, 0]; S.luz = (x, y, z) => {
    let r = 0.07, g = 0.08, b = 0.132; const dx = x - 0.3, dy = y - 1.3, dz = z - 7, d2 = dx * dx + dy * dy + dz * dz, cs = (dx * 0.995 - dy * 0.1) / (Math.sqrt(d2) || 1), k = S.lanterna * sm((cs - 0.86) / 0.12) * 0.62 / (1 + d2 * 0.03);
    r += k * 0.9; g += k * 0.93; b += k; const f = 0.42 / (1 + ((x - KG.lx) ** 2 + (z - 7) ** 2 * 0.35) * 0.16); r += f * 0.5; g += f * 0.68; b += f;
    if (S.quem) { const q = (x - S.quem.x) ** 2 + (z - S.quem.z) ** 2, h = 0.24 / (1 + q * 0.3); r += h * 0.85; g += h * 0.9; b += h * 1.1; }
    if (S.pisca > 0) { const q = (x - S.piscaX) ** 2 + (z - S.piscaZ) ** 2, h = S.pisca * 1.15 / (1 + q * 0.035); r += h; g += h * 0.55; b += h * 0.14; }
    if (S.clarao > 0) { const q = (x - S.claraoX) ** 2 + (z - S.claraoZ) ** 2, h = S.clarao * 1.6 / (1 + q * 0.05); r += h; g += h * 0.82; b += h * 0.5; }
    L3[0] = r; L3[1] = g; L3[2] = b; if (S.interna) S.interna(x, y, z, L3); return L3;
  };
  // ---------- paredes: um pedaco por vaga, pra luz mudar de um pro outro ----------
  const canto = (u, v) => { const y = 1 - v, k = 0.72 + 0.28 * cl(y * 4) - 0.12 * cl((y - 0.8) * 5); L3[0] = L3[1] = L3[2] = k; return L3; }, reboco = (r, w, h, s) => { r(0, h, w, h, '#7c7a82'); for (let i = 0; i < w * h / 42; i++) r(h2(i, s) * w, h2(i, s + 1) * h, 2 + i % 3, 1, i % 3 ? '#737178' : '#86848c'); r(0, 34, w, 34, '#54606e'); r(0, 35, w, 2, '#b8a23c'); for (let i = 0; i < 20; i++) r(h2(i, s + 2) * w, h2(i, s + 3) * 32, 5, 1, '#4a5562'); r(0, 3, w, 3, '#2c2a32'); };
  T.muro = []; for (let i = 0; i < 4; i++) { T.muro.push(P.textura(px_(KG.vaga), H, (r, g, w, h) => {
    reboco(r, w, h, 3 + i * 7); if (i === 1) { r(20, 74, 5, 74, '#8a5a3a'); r(21, 74, 1, 74, '#b07a50'); r(18, 52, 9, 3, '#5a3a26'); } if (i === 2) { r(40, 82, 26, 18, '#c8b04a'); r(42, 80, 22, 14, '#1c1a20'); r(47, 77, 12, 2, '#e8d070'); r(47, 73, 9, 2, '#e8d070'); } if (i === 3) { for (let k = 0; k < 9; k++) r(60 + h2(k, 5) * 14, 96 - k * 9, 3, 9, '#66646c'); }   // cano, placa, infiltracao
  }, canto, faixas)); yield* folga(); }
  const LD = 7, wz = KG.lz / LD;   // as pontas: 7 pedacos de 2 m
  T.ponta = [0, 1].map(k => P.textura(px_(wz), H, (r, g, w, h) => reboco(r, w, h, 41 + k * 5), canto, faixas));
  T.escada = P.textura(px_(wz), H, (r, g, w, h) => { reboco(r, w, h, 55); const a = px_(KG.porta[0] - 6), l = px_(KG.porta[1] - KG.porta[0]), p = px_(KG.porta[2]); r(a - 3, p + 3, l + 6, p + 3, '#3a3840'); g.clearRect(a, h - p, l, p); r(a + 6, p + 14, l - 12, 9, '#1f4a34'); r(a + 9, p + 12, l - 18, 5, '#8af0b0'); }, canto, faixas); yield* folga();
  T.folha = P.textura(px_(KG.porta[1] - KG.porta[0]), px_(KG.porta[2]), (r, g, w, h) => { r(0, h, w, h, '#6a3a34'); r(1, h - 1, w - 2, h - 2, '#7e463e'); r(3, h - 6, w - 6, 26, '#70403a'); r(3, 34, w - 6, 28, '#70403a'); r(4, 42, w - 12, 3, '#b8b4c0'); r(4, 41, w - 12, 1, '#5a5662'); });
  T.portao = P.textura(px_(KG.portao[1] - KG.portao[0]), px_(KG.portao[2]), (r, g, w, h) => { for (let x = 0; x < w; x += 5) { r(x, h, 3, h, '#8a8e98'); r(x, h, 1, h, '#a8acb6'); } for (const y of [h, h - 26, 30, 6]) r(0, y, w, 5, '#6e727c'); r(w / 2 - 8, 44, 16, 13, '#3a3c44'); r(w / 2 - 6, 42, 5, 4, '#6a2420'); });   // sem luz, a luzinha do motor esta apagada
  T.rua = P.textura(px_(KG.portao[1] - KG.portao[0]), px_(KG.portao[2]), (r, g, w, h) => { r(0, h, w, h, '#1c2848'); r(0, h, w, 26, '#26355c'); r(0, 22, w, 22, '#141a30'); for (let i = 0; i < 9; i++) r(h2(i, 71) * w, 40 + h2(i, 72) * 30, 6 + i, 18 + i * 2, '#121830'); r(26, 62, 3, 3, '#e8b060'); r(120, 54, 3, 3, '#e8b060'); });
  T.pilar = P.textura(14, H, (r, g, w, h) => { r(0, h, w, h, '#8a8890'); for (let i = 0; i < 40; i++) r(h2(i, 81) * w, h2(i, 82) * h, 3, 1, i % 2 ? '#7e7c84' : '#96949c'); for (let y = 0; y < 5; y++) r(0, 40 - y * 8, w, 4, y % 2 ? '#1e1c22' : '#d0b030'); r(0, 4, w, 4, '#3a3840'); });
  T.pilarCorte = P.textura(14, px_(0.95), (r, g, w, h) => { r(0, h, w, h, '#8a8890'); for (let i = 0; i < 14; i++) r(h2(i, 81) * w, h2(i, 82) * h, 3, 1, i % 2 ? '#7e7c84' : '#96949c'); for (let y = 0; y < 5; y++) r(0, 40 - y * 8, w, 4, y % 2 ? '#1e1c22' : '#d0b030'); r(0, 4, w, 4, '#3a3840'); }); yield* folga();
  // ---------- os carros. No do urso da pra ver a cadeirinha pelo vidro de tras ----------
  for (const [, , tipo, c] of PARADOS_G) if (!T[tipo + c]) yield* veic(tipo + c, arteCarro(tipo, c, true), caro(c, tipo));
  { const A = arteCarro('hatch', COR_CARRO, true), cad = imgs.cadeirinha, cv = P.tela(A.cv.width, A.cv.height), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; if (cad) { g.save(); g.beginPath(); g.rect(A.ax - 43, A.ay - 45, 27, 16); g.clip(); g.drawImage(A.cv, 0, 0); g.globalAlpha = 0.95; g.drawImage(cad, 0, 0, 32, 40, A.ax - 40, A.ay - 45, 22, 28); g.restore(); const s = P.tela(cv.width, cv.height); s.getContext('2d').drawImage(cv, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(A.cv, 0, 0); g.drawImage(s, 0, 0); } else g.drawImage(A.cv, 0, 0);
    yield* veic('urso', Object.assign({}, A, { cv }), caro(COR_CARRO, 'hatch')); const V = T.urso; T.ursoPorta = P.textura(V.L, V.H, (r, g) => { g.imageSmoothingEnabled = false; g.drawImage(A.cv, -(A.ax - 59), -(A.ay - V.H)); }); }   // a porta aberta nao leva a cadeirinha junto
  if (imgs.cadeirinha) P.folha('garCadeirinha', imgs.cadeirinha, 32);
  // ---------- o chao num mapa so: cimento, faixas das vagas, setas, oleo. A luz entra na placa ----------
  const MW = px_(KG.lx), MH = px_(KG.lz), mapa = new Float32Array(MW * MH * 3), C1 = cor3('#6e6c74'), FX = cor3('#c8c2a8'), manchas = Array.from({ length: 16 }, (_, i) => [h2(i, 91) * KG.lx, h2(i, 92) * KG.lz, 0.25 + h2(i, 93) * 0.5]);
  for (let j = 0; j < MH; j++) { if (j % 8 === 7) yield; const z = (j + 0.5) * U; for (let i = 0; i < MW; i++) {
    const x = (i + 0.5) * U, a = (j * MW + i) * 3, n = N2[((j * 3) & 255) * 256 + ((i * 3) & 255)], n3 = N3[((j * 5) & 255) * 256 + ((i * 2) & 255)]; let c = C1, k = 0.8 + n * 0.28 + (n3 - 0.5) * 0.12;
    const vx = ((x - KG.vaga0 - KG.vaga / 2) % KG.vaga + KG.vaga) % KG.vaga, naVaga = z < 4.4 || z > 9.6; if (naVaga && x > 1.4 && x < 21.9 && (vx < 0.05 || vx > KG.vaga - 0.05) && n > 0.22) { c = FX; k = 0.75; }
    if (Math.abs(z - 7) < 0.55) { const s = ((x - 3) % 5 + 5) % 5, d = Math.abs(z - 7); if ((s < 1.2 && d < 0.07) || (s >= 1.2 && s < 1.7 && d < (1.7 - s) * 0.75)) if (n > 0.3) { c = FX; k = 0.6; } }   // setas pro portao
    for (const m of manchas) { const d = ((x - m[0]) ** 2 * (m[2] > 0.5 ? 0.35 : 1) + (z - m[1]) ** 2 * (m[2] > 0.5 ? 3 : 1.6)) / (m[2] * m[2]); if (d < 1 && d < n * 0.9 + n3 * 0.5 - 0.15) k *= 0.62 + 0.3 * n3; }
    for (const [v, f] of PARADOS_G) { const a = Math.max(0, Math.abs(x - KG.vagaX(v)) - 0.6), b = Math.max(0, Math.abs(z - KG.fila[f]) - 1.62); if (a < 0.4 && b < 0.4) k *= 0.3 + 0.7 * cl(Math.hypot(a, b) / 0.4); }   // a sombra embaixo de cada carro
    if (i % 212 === 0 || j % 170 === 0) k *= 0.72; const e = Math.min(x, z, KG.lx - x, KG.lz - z); if (e < 0.3) k *= 0.6 + e * 1.3; mapa[a] = c[0] * k; mapa[a + 1] = c[1] * k; mapa[a + 2] = c[2] * k;
  } }
  S.chao = (x, z, d, o) => { const i = x / U | 0, j = z / U | 0; if (x < 0 || z < 0 || i >= MW || j >= MH) { o[0] = o[1] = 0.012; o[2] = 0.025; return; } const a = (j * MW + i) * 3, l = S.luz(x, 0, z); o[0] = mapa[a] * l[0]; o[1] = mapa[a + 1] * l[1]; o[2] = mapa[a + 2] * l[2]; }; S.ceu = (a, e, o) => { o[0] = o[1] = 0.012; o[2] = 0.025; };
  S.sombras = new Float32Array(9 * 4);   // carros no chao: x, z, meia largura, meio comprimento
  const vals = { quem: [0, 0], carro: [-9, -9, 0, 0], pisca: [0, 0, 0], tiro: [0, 0, 0], lanterna: 1 };
  S.placa = { texturas: () => ({ mapa: [MW, MH, 3, mapa] }), valores: () => { const q = S.carros.find(a => a.urso); if (q) { const d = q.gira !== undefined; vals.carro[0] = q.x; vals.carro[1] = q.z; vals.carro[2] = d ? 1.8 : 0.66; vals.carro[3] = d ? 0.66 : 1.8; } if (S.quem) { vals.quem[0] = S.quem.x; vals.quem[1] = S.quem.z; } vals.pisca[0] = S.piscaX; vals.pisca[1] = S.piscaZ; vals.pisca[2] = S.pisca; vals.tiro[0] = S.claraoX; vals.tiro[1] = S.claraoZ; vals.tiro[2] = S.clarao; vals.lanterna = S.lanterna; return vals; }, glsl: `
uniform vec2 quem; uniform vec4 carro; uniform vec3 pisca, tiro; uniform float lanterna;
vec3 ceu(float az, float el){ return vec3(.012, .012, .025); }
float vaga(float X, float Q){ return 0.; }
vec3 chao(float X, float Q, float t){ int x = int(X / ${U}), y = int(Q / ${U}); if (X < 0. || Q < 0. || x >= ${MW} || y >= ${MH}) return vec3(.012, .012, .025);
  vec3 c = texelFetch(mapa, ivec2(x, y), 0).rgb; vec2 e = max(abs(vec2(X, Q) - carro.xy) - carro.zw, 0.); c *= mix(.3, 1., clamp(length(e) / .4, 0., 1.)); vec3 l = vec3(.07, .08, .132); vec3 d = vec3(X - .3, -1.3, Q - 7.); float d2 = dot(d, d), cs = (d.x * .995 + .13) / sqrt(d2), k = clamp((cs - .86) / .12, 0., 1.);
  l += lanterna * k * k * (3. - 2. * k) * .62 / (1. + d2 * .03) * vec3(.9, .93, 1.);
  float gz = Q - 7., gx = ${KG.lx.toFixed(1)} - X, f = .42 / (1. + (gx * gx + gz * gz * .35) * .16); l += f * vec3(.5, .68, 1.);
  float fr = abs(fract(Q * 2.4) - .5) * 2., g2 = (1. - smoothstep(2.2, 2.7 + gx * .12, abs(gz))) * smoothstep(.2, .7, fr) * .34 / (1. + gx * gx * .16); l += g2 * vec3(.4, .55, .85);
  vec2 q = vec2(X, Q) - quem; l += .24 / (1. + dot(q, q) * .3) * vec3(.85, .9, 1.1);
  if (pisca.z > 0.) { q = vec2(X, Q) - pisca.xy; l += pisca.z * 1.15 / (1. + dot(q, q) * .035) * vec3(1., .55, .14); }
  if (tiro.z > 0.) { q = vec2(X, Q) - tiro.xy; l += tiro.z * 1.6 / (1. + dot(q, q) * .05) * vec3(1., .82, .5); } return c * l; }` };
  // ---------- monta o quadro ----------
  const mm = (x, y, z, k = 1) => { const l = S.luz(x, y, z); return [l[0] * k, l[1] * k, l[2] * k]; };
  // pilar entre a camera e quem se controla: fica so o pe dele, como parede de jogo de cima
  const tapaPilar = (c, x, z) => { const q = S.quem; if (!q || !S.corta) return false; const dx = q.x - c.x, dz = q.z - c.z, n = dx * dx + dz * dz, k = ((x - c.x) * dx + (z - c.z) * dz) / n; return k > 0.02 && k < 0.97 && Math.hypot(c.x + dx * k - x, c.z + dz * k - z) < 0.62; };
  // porta de carro aberta: o pedaco da lateral gira na dobradica, e atras dele aparece o escuro de dentro. i: 0 a da frente, 1 a de tras
  const PORTAS = [[-11, 21], [-31, -11]], portaAberta = (q, i, k, m) => {
    const V = T[q.arte], e = V.k, c = P.cam, hw = V.larg / 2, fora = c.x > q.x ? 1 : -1, X0 = q.x + fora * (hw + 0.012), comp = V.L * e, z0 = q.z - q.r * comp / 2, [a, b] = PORTAS[i], u = x => (x + 59) / V.L, v = y => (V.H - y) / V.H, g = k * 1.15, y0 = v(47), y1 = v(8), pts = i ? [[u(a), y0], [u(b), y0], [u(b), y1], [u(-26), y1], [u(-28), v(17)], [u(a), v(20)]] : [[u(a), y0], [u(b), y0], [u(b), y1], [u(a), y1]];   // a de tras desvia da roda
    P.chapa([X0, V.H * e, z0], [0, 0, q.r * comp], [0, -V.H * e, 0], [0.09, 0.08, 0.1], { m, pts: [[u(a) + 0.012, v(40)], [u(b) - (i ? 0.012 : 0.1), v(40)], [u(b) - 0.012, v(29)], [u(b) - 0.012, y1], ...(i ? [[u(-26), y1], [u(-28), v(17)], [u(a) + 0.012, v(20)]] : [[u(a) + 0.012, y1]])] });
    const zh = z0 + q.r * u(b) * comp, U1 = [-fora * Math.sin(g) * comp, 0, q.r * Math.cos(g) * comp]; P.chapa([X0 - U1[0] * u(b), V.H * e, zh - U1[2] * u(b)], U1, [0, -V.H * e, 0], T.ursoPorta || V.lado[0], { m: [m[0] * 0.8, m[1] * 0.8, m[2] * 0.85], pts });
  };
  // visto da rua: a parede de fora, a calcada e o portao, que abre em dois quando o carro bate (F.k: 0 inteiro, 1 arrebentado)
  const praFora = F => {
    const C = P.chapa, [a, b, h] = KG.portao, x = KG.lx + 0.3, lua = [0.34, 0.38, 0.56], w = b - a, g = F.k * 1.45, sg = Math.sin(g) * w, cg = Math.cos(g) * w, cai = -0.35 * F.k, g2 = F.k * 1.0, sg2 = Math.sin(g2) * w, cg2 = Math.cos(g2) * w, cai2 = -0.95 * F.k, m = [0.5, 0.54, 0.72];
    for (const z of [a - 3 * wz, a - 2 * wz, a - wz, b, b + wz, b + 2 * wz]) C([x, 3.6, z], [0, 0, wz], [0, -3.6, 0], T.muro[((z / wz | 0) + 8) % 4], { m: lua }); C([x, 3.6, a], [0, 0, w], [0, h - 3.6, 0], [0.3, 0.31, 0.38], { m: [0.55, 0.6, 0.85] }); for (const z of [a, b]) C([x, h, z], [-0.3, 0, 0], [0, -h, 0], [0.2, 0.2, 0.26], { m: [1, 1, 1] });
    C([KG.lx, 0.005, a - 9], [12, 0, 0], [0, 0, w + 18], [0.075, 0.08, 0.115], {}); C([KG.lx + 1.7, 0.01, a - 9], [0.16, 0, 0], [0, 0, w + 18], [0.17, 0.17, 0.2], {});
    C([KG.lx, h, b], [sg, cai, -cg], [0, -h, 0], T.portao, { m, pts: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]] }); C([KG.lx + sg2, h + cai2, a + cg2], [-sg2, -cai2, -cg2], [0, -h, 0], T.portao, { m, pts: [[0.5, 0], [1, 0], [1, 1], [0.5, 1]] });
  };
  S.coisas = () => {
    const c = P.cam, C = P.chapa, A = KG.alto, v = KG.vaga, nv = Math.ceil(KG.lx / v); P.nevoa[0] = P.nevoa[1] = 0.012; P.nevoa[2] = 0.025; P.nevoa[3] = 0;
    for (let i = 0; i < nv; i++) { const x = i * v, w = Math.min(v, KG.lx - x), u = w / v, o = w < v ? { pts: [[0, 0], [u, 0], [u, 1], [0, 1]] } : {}; C([x, A, KG.lz], [v, 0, 0], [0, -A, 0], T.muro[i % 4], Object.assign({ um: 1, m: mm(x + w / 2, 1, KG.lz - 0.4) }, o)); C([x + w, A, 0], [-w, 0, 0], [0, -A, 0], T.muro[(i + 2) % 4], { um: 1, m: mm(x + w / 2, 1, 0.4) }); }
    for (let i = 0; i < LD; i++) { const z = i * wz, m = mm(0.4, 1, z + wz / 2, 0.8); C([0, A, z], [0, 0, wz], [0, -A, 0], i === 3 ? T.escada : T.ponta[i % 2], { um: 1, m }); const zm = z + wz / 2; if (zm < KG.portao[0] || zm > KG.portao[1]) C([KG.lx, A, z + wz], [0, 0, -wz], [0, -A, 0], T.ponta[(i + 1) % 2], { um: 1, m: mm(KG.lx - 0.4, 1, zm) }); }
    { const [a, b, h] = KG.portao, m = mm(KG.lx - 1, 1, 7), F = S.fora; if (F) praFora(F); else { C([KG.lx + 0.5, h, b], [0, 0, a - b], [0, -h, 0], T.rua, { um: 1, m: [1.1, 1.1, 1.1], e: 1 }); C([KG.lx, h, b], [0, 0, a - b], [0, -h, 0], T.portao, { m }); } C([KG.lx, A, b + 0.5], [0, 0, a - b - 1], [0, h - A, 0], [0.42, 0.41, 0.44], { um: 1, m }); for (const z of [b, a - 0.5]) C([KG.lx, h, z + 0.5], [0, 0, -0.5], [0, -h, 0], [0.4, 0.39, 0.42], { um: 1, m }); }
    if (S.porta < 0.9 || c.x > 0.3) { const [a, b, h] = KG.porta, g = S.porta * 3.0, m = mm(0.5, 1, 7, 0.9), w = b - a; C([0.01 + Math.sin(g) * w, h, a + Math.cos(g) * w], [-Math.sin(g) * w, 0, -Math.cos(g) * w], [0, -h, 0], T.folha, { m }); }   // a porta corta-fogo, dobradica em z menor
    for (const [x, z] of PILARES_G) { if (S.tira && Math.abs(x - S.tira.x) < 0.2 && Math.abs(z - S.tira.z) < 4) continue; const b = tapaPilar(c, x, z), h = b ? 0.95 : A; P.bloco(x - KG.pilar, 0, z - KG.pilar, x + KG.pilar, h, z + KG.pilar, b ? { x: T.pilarCorte, c: [0.2, 0.19, 0.22] } : { x: T.pilar }, mm(x, 1, z)); }
    for (const q of S.carros) { if (q.some) continue; if (q.gira !== undefined) { poeGira(T[q.arte], q.x, q.z, q.gira, mm(q.x, 0.8, q.z), q.roda || 0); continue; } const m = mm(q.x, 0.8, q.z + q.r * 0.6); poeVeic(T[q.arte], q.x, q.z, q.r, m); if (q.portas) q.portas.forEach((k, i) => k > 0.02 && portaAberta(q, i, k, m)); }
    if (S.extras) S.extras();
  };
  S.figuras = () => {
    const c = P.cam; for (const q of S.carros) if (q.urso && !q.some) {
      if (q.gira !== undefined) { const f0 = Math.sin(q.gira), f1 = Math.cos(q.gira); for (const s of [-1, 1]) { P.brilho(q.x + f1 * s * 0.68 - f0 * 1.98, 0.95, q.z - f0 * s * 0.68 - f1 * 1.98, 0.3, [1, 0.16, 0.1], 0.3); if ((c.x - q.x) * f0 + (c.z - q.z) * f1 > 0) P.brilho(q.x + f1 * s * 0.62 + f0 * 2.1, 0.66, q.z - f0 * s * 0.62 + f1 * 2.1, 0.9, [1, 0.95, 0.75], S.farol, !!S.fora); } continue; }
      if (P.A.garCadeirinha) P.poe('garCadeirinha', 0, q.x + 0.1, 0.62, q.z - q.r * 0.95, 24 * U, { sombra: 0, luz: 1.3 + 0.6 * (S.dentro || 0) });   // a luz de dentro acende com a chave, e a cadeirinha aparece
      const comp = 1.9; if (S.pisca > 0.02) for (const s of [-1, 1]) for (const e of [-1, 1]) P.brilho(q.x + s * 0.7, 0.72, q.z + q.r * e * comp, 0.75, [1, 0.6, 0.14], S.pisca * 0.9);
      if (S.farol > 0.02) for (const s of [-1, 1]) P.brilho(q.x + s * 0.62, 0.66, q.z + q.r * (comp + 0.3), 0.6, [1, 0.95, 0.75], S.farol);
    }
    if (S.lanterna > 0.05 && S.luzinha && Math.cos(P.C.a - S.luzinha.rumo) < 0.35) P.brilho(S.luzinha.x, S.luzinha.y, S.luzinha.z, 0.36, [0.9, 0.95, 1.1], 0.45 * S.lanterna);
    if (S.gente) S.gente();
  };
  S.zera = () => { S.pisca = S.clarao = S.porta = S.farol = 0; S.lanterna = 1; S.carros = []; S.quem = S.passo = S.extras = S.gente = S.luzinha = S.tira = S.interna = S.fora = null; S.dentro = 0; S.corta = false; }; S.zera();
  const todas = x => (Array.isArray(x) ? x.flatMap(todas) : x && x.d ? [x] : x && x.lado ? [...x.lado, ...x.topo.map(t => t[4]), x.frente, x.tras] : []), G3 = placa3d(); if (G3) { do { G3.lugarPronto(S); yield; } while (S.placa.falta && S.placa.falta.length); for (const t of Object.values(T).flatMap(todas).sort((a, b) => b.h - a.h)) { G3.guardaParede(t); yield; } }
  S.T = T; return S;
}
// a garagem aos poucos, durante a escada (motor/laco.js), pra entrar nela sem espera no preto. Trabalha ate o instante "ate"; true quando acabou
function adiantarGaragem3d(ate) {
  const P = pode3d() && palcoDoJogo(); if (!P || P.garagem3d) return true; const obra = P.obraGaragem || (P.obraGaragem = montarGaragem3d(P));
  try { do { const r = obra.next(); if (r.done) { P.garagem3d = r.value; P.obraGaragem = null; return true; } } while (performance.now() < ate); } catch (e) { P.obraGaragem = null; throw e; } return false;
}
