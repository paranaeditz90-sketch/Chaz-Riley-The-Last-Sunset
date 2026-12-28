// A AVENIDA DE NOITE VISTA DE DENTRO DO CARRO (Cena 7, carro7): o carro fica parado no zero e a rua corre por ele. x: pro lado (direita de quem dirige), z: pra frente.
// Quase tudo apagado: predios escuros com uma janela ou outra, portas de aco, postes a cada 18 m (um em cada tres apagado) que varrem os bancos com luz laranja.
// S.corre: quanto ja andou (m). S.trava: a que distancia esta o congestionamento parado (null: rua livre). So desenha pela placa de video.
const KE = { esq: -8.2, dir: 5.6, pista: [-5.4, 3.2], poste: 18, bloco: 9, alto: 7.5, parados: [[-3.6, 9, 0.12, 'seda', '#4a5a78'], [-3.3, 40, -0.3, 'hatch', '#7a6a4a'], [-3.8, 67, 0.05, 'seda', '#3e5a4c']],
  // o que trava a avenida: [x, z alem de S.trava, giro, modelo, cor]. A ambulancia atravessada no meio e a da cena seguinte
trava: [[0.5, 6.2, -1.42, 'amb', ''], [2.5, 2.6, -0.35, 'hatch', '#5a4664'], [-3.9, 3.2, 0.5, 'seda', '#7a6a4a'], [-4.3, 9.4, -0.2, 'seda', '#3e5a4c'], [3.0, 9.8, 0.25, 'hatch', '#4a5a78'], [-1.8, 12, 0.6, 'seda', '#6a6e78'], [1.6, 15, -0.4, 'seda', '#8a8e96']] };
function* montarEstrada3d(P) {
  const { cl, sm } = P, U = 1.75 / 64, PI = Math.PI, T = {}, faixas = [], S = { corre: 0, tS: 0, trava: null, varre: 0 }, h2 = (i, k) => hash(i, k, 71), px_ = v => Math.round(v / U / 1.5);
  function* folga() { while (faixas.length) { const t = faixas.shift(); for (let y = 0; y < t.h; y += 12) { t.faixa(y, Math.min(t.h, y + 12)); yield; } } yield; }
  const { veic, poeGira, caro } = oficina3d(P, T, folga, faixas), aceso = k => ((k % 3) + 3) % 3 !== 0, XP = [KE.pista[1] + 0.35, KE.pista[0] - 0.35];   // postes: um lado e o outro, alternados
  // ---------- a luz: a noite, o farol na frente, e cada poste que passa ----------
  const L3 = [0, 0, 0]; S.luz = (x, y, z) => {
    let r = 0.085, g = 0.1, b = 0.185; const c0 = Math.floor((z + S.corre) / KE.poste); for (let k = c0 - 1; k <= c0 + 2; k++) if (aceso(k)) { const dx = x - XP[k & 1] * 0.75, dz = z - (k * KE.poste - S.corre), dy = y - 4.6, h = 2.7 / (1 + (dx * dx + dz * dz) * 0.16 + dy * dy * 0.05); r += h * 0.62; g += h * 0.4; b += h * 0.17; }
    if (z > 1.5) { const d = z - 1.5, e = x * x, h = 1.3 / (1 + e * 0.14 + d * d * 0.012) * cl(d / 2.5) * (y < 2.2 ? 1 : cl(1.8 - y * 0.35)); r += h; g += h * 0.92; b += h * 0.72; } if (S.trava !== null) { const A = KE.trava[0], q = (x - A[0]) ** 2 + (z - S.trava - A[1]) ** 2, h = S.sirene() * 3.2 / (1 + q * (z < 3 ? 0.014 : 0.05)); r += h; g += h * 0.14; b += h * 0.12; } L3[0] = r; L3[1] = g; L3[2] = b; if (S.interna && z > -2.2 && z < 3.2 && Math.abs(x) < 1.5) S.interna(x, y, z, L3); return L3;
  };
  S.sirene = () => Math.max(0, Math.sin((S.tS - 0.75) * 5.6 + PI / 2)) ** 2 * Math.max(0.34, 1 - S.tS * 0.13) * (0.8 + 0.2 * Math.sin(S.tS * 23));   // morrendo: falha de vez em quando
  // ---------- predios: 4 fachadas de 9 m ----------
  const canto = (u, v) => { const k = 0.8 + 0.2 * cl(v * 1.6); L3[0] = L3[1] = L3[2] = k; return L3; }, W = px_(KE.bloco), H = px_(KE.alto), janela = (r, x, y, w, h, i, luz) => { const on = h2(i, luz) < 0.13; r(x - 2, y + 2, w + 4, h + 4, '#1c1a28'); r(x, y, w, h, on ? '#e0a850' : '#2c3048'); if (on) { r(x, y, w, 3, '#ffd890'); r(x, y, 3, h, '#a8703a'); r(x + w - 3, y, 3, h, '#a8703a'); } else for (let k = 0; k < 6; k++) r(x + 2 + k, y - 2 - k, 3, 1, '#424868'); r(x + w / 2, y, 1, h, '#1c1a28'); };
  const porta = (r, x, w, h, c) => { r(x - 2, h + 2, w + 4, h + 2, '#1a1824'); r(x, h, w, h, c); for (let y = 3; y < h; y += 4) r(x, y, w, 1, '#23222e'); r(x + w / 2 - 4, 6, 8, 2, '#14131c'); };   // porta de aco abaixada
  T.predio = ['#5c5468', '#4e5a6c', '#6a5650', '#4c5450'].map((c, i) => P.textura(W, H, (r, g, w, h) => {
    r(0, h, w, h, c); for (let k = 0; k < 90; k++) r(h2(k, i * 5) * w, h2(k, i * 5 + 1) * h, 3 + k % 4, 1, k % 2 ? misturar(c, '#000000', 0.14) : misturar(c, '#ffffff', 0.06)); r(0, h, w, 5, misturar(c, '#ffffff', 0.12)); r(0, h * 0.44, w, 3, misturar(c, '#000000', 0.35)); r(0, 6, w, 6, misturar(c, '#000000', 0.4)); r(w - 2, h, 2, h, '#17151f');
    if (i === 0) { porta(r, 14, 74, 58, '#6e6c7a'); porta(r, 104, 66, 58, '#62606e'); r(14, 74, 156, 11, '#7a3a30'); r(22, 71, 40, 4, '#c89a80'); } if (i === 1) { porta(r, 20, 60, 54, '#5a6a72'); r(100, 58, 30, 58, '#1c1a28'); r(103, 55, 24, 55, '#4a3a34'); r(140, 48, 44, 26, '#1c1a28'); r(142, 46, 40, 22, '#2c3048'); }
    if (i === 2) { r(0, 40, w, 40, '#4a4650'); for (let x = 4; x < w; x += 7) r(x, 52, 2, 40, '#2a2834'); r(0, 50, w, 2, '#2a2834'); r(118, 60, 44, 58, '#6a5a54'); r(136, 34, 8, 34, '#2a2230'); } if (i === 3) { porta(r, 40, 110, 64, '#7a7468'); r(40, 82, 110, 13, '#2c4a5a'); r(50, 78, 60, 5, '#8ab0b8'); }
    if (i !== 2) for (let y = h - 14, n = 0; y > h * 0.52; y -= 34) for (let x = 14; x < w - 24; x += 42) janela(r, x, y, 24, 20, n++ + i * 13, 9 + i); else for (let x = 20; x < 100; x += 44) janela(r, x, h * 0.4, 24, 20, x + i, 14);
  }, canto, faixas)); yield* folga();
  yield* veic('amb', arteAmbulancia(), Object.assign(ambulancia3d(), { quadros: 1 })); for (const [, , , tipo, c] of [...KE.parados, ...KE.trava]) if (!T[tipo + c]) yield* veic(tipo + c, arteCarro(tipo, c, true), caro(c, tipo));
  if (imgs.cadeirinha && !P.A.garCadeirinha) P.folha('garCadeirinha', imgs.cadeirinha, 32);
  S.placa = { texturas: () => ({}), valores: () => ({ corre: S.corre % (KE.poste * 6), sirene: S.trava === null ? [0, 0, 0] : [KE.trava[0][0], S.trava + KE.trava[0][1], S.sirene()] }), glsl: `
uniform float corre; uniform vec3 sirene;
float hx(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
vec3 ceu(float az, float el){ float p = .05 + .075 * hx(vec2(az * 9., 3.)) + .03 * hx(vec2(az * 23., 8.)); if (el < p) return vec3(.03, .036, .066); vec3 c = mix(vec3(.075, .07, .135), vec3(.016, .02, .05), clamp(el * 1.5, 0., 1.)); if (hx(vec2(az * 150., el * 150.)) > .994) c += vec3(.22, .24, .34) * hx(vec2(az * 150. + 7., el * 150.)); return c; }
vec3 chao(float X, float Q, float t){ float z = Q + corre; vec2 p = vec2(X, z) / ${U.toFixed(6)}; float n = hx(p / 2.), m = hx(p / 11.); vec3 c = vec3(.21, .205, .24) * (.82 + .2 * n + .14 * m);
  if (X > ${KE.pista[1].toFixed(2)} || X < ${KE.pista[0].toFixed(2)}) { c = vec3(.34, .33, .37) * (.86 + .16 * n); if (fract(z / 1.6) < .03) c *= .7; float b = X > 0. ? X - ${KE.pista[1].toFixed(2)} : ${KE.pista[0].toFixed(2)} - X; if (b < .14) c = vec3(.5, .49, .52); }
  else { if (abs(X + 1.55) < .07 && mod(z, 6.) < 2.8 && n > .15) c = vec3(.62, .6, .56); if (abs(abs(X + 1.1) - 4.0) < .05 && n > .2) c = vec3(.5, .49, .47); if (m > .93) c *= .72; }
  vec3 l = vec3(.085, .1, .185); float k0 = floor(z / ${KE.poste}.); for (float i = -1.; i < 3.; i += 1.) { float k = k0 + i; if (mod(k, 3.) < .5) continue; float xp = mod(k, 2.) < .5 ? ${XP[0].toFixed(2)} : ${XP[1].toFixed(2)}; vec2 d = vec2(X - xp * .75, z - k * ${KE.poste}.); l += 1.5 / (1. + dot(d, d) * .16) * vec3(.62, .4, .17); }
  if (Q > 1.5) { float d = Q - 1.5; l += 1.3 / (1. + X * X * .14 + d * d * .012) * clamp(d / 2.5, 0., 1.) * vec3(1., .92, .72); } if (sirene.z > 0.) { vec2 d = vec2(X, Q) - sirene.xy; l += sirene.z * 3.2 / (1. + dot(d, d) * .05) * vec3(1., .14, .12); } return c * l; }` };
  // ---------- monta o quadro ----------
  S.coisas = () => {
    const C = P.chapa, B = KE.bloco; P.nevoa[0] = 0.03; P.nevoa[1] = 0.034; P.nevoa[2] = 0.066; P.nevoa[3] = 0.0011; const i0 = Math.floor(S.corre / B), limite = 62;
    for (let i = i0 - 3; i * B - S.corre < limite; i++) { const z = i * B - S.corre, y = KE.alto * (0.8 + 0.35 * h2(i, 3)); for (const [x, k] of [[KE.dir, 0], [KE.esq, 2]]) { const m = S.luz(x - Math.sign(x) * 1.2, 1.8, z + B / 2), t = T.predio[(h2(i, 5 + k) * 4) | 0]; if (x > 0) C([x, y, z + B], [0, 0, -B], [0, -y, 0], t, { m }); else C([x, y, z], [0, 0, B], [0, -y, 0], t, { m }); } }
    const c0 = Math.floor(S.corre / KE.poste); for (let k = c0 - 1; k * KE.poste - S.corre < limite; k++) { const x = XP[k & 1], z = k * KE.poste - S.corre, m = [0.35, 0.36, 0.5]; P.bloco(x - 0.07, 0, z - 0.07, x + 0.07, 5.1, z + 0.07, [0.24, 0.24, 0.3], m); const q = x - Math.sign(x) * 1.0; P.bloco(Math.min(x, q), 5.02, z - 0.04, Math.max(x, q), 5.12, z + 0.04, [0.24, 0.24, 0.3], m); }
    for (const [x, z0, g, tipo, c] of KE.parados) { const n = 90, z = ((z0 - S.corre) % n + n) % n - 8; if (z < limite && (S.trava === null || z < S.trava)) poeGira(T[tipo + c], x, z, g, S.luz(x, 0.8, z).slice()); }
    if (S.trava !== null) for (const [x, dz, g, tipo, c] of KE.trava) { const z = S.trava + dz; if (z < limite) poeGira(T[tipo + c], x, z, g, S.luz(x, 0.8, z).slice()); }
    if (S.extras) S.extras();
  };
  S.figuras = () => {
    const c0 = Math.floor(S.corre / KE.poste); for (let k = c0 - 1; k * KE.poste - S.corre < 60; k++) if (aceso(k)) { const x = XP[k & 1]; P.brilho(x - Math.sign(x) * 1.0, 5.0, k * KE.poste - S.corre, 0.55, [1, 0.72, 0.36], 0.85); }
    if (S.trava !== null) { const A = KE.trava[0]; P.brilho(A[0] - 0.9, 2.36, S.trava + A[1], 1.0, [1, 0.16, 0.12], S.sirene()); }
    if (S.gente) S.gente();
  };
  S.zera = () => { S.corre = 7; S.trava = null; S.tS = 0; S.passo = S.extras = S.gente = S.interna = null; }; S.zera();
  const todas = x => (Array.isArray(x) ? x.flatMap(todas) : x && x.d ? [x] : x && x.lado ? [...x.lado, ...x.topo.map(t => t[4]), x.frente, x.tras] : []), G3 = placa3d(); if (G3) { do { G3.lugarPronto(S); yield; } while (S.placa.falta && S.placa.falta.length); for (const t of Object.values(T).flatMap(todas).sort((a, b) => b.h - a.h)) { G3.guardaParede(t); yield; } }
  S.T = T; return S;
}
function adiantarEstrada3d(ate) {
  const P = pode3d() && palcoDoJogo(); if (!P || P.estrada3d) return true; const obra = P.obraEstrada || (P.obraEstrada = montarEstrada3d(P));
  try { do { const r = obra.next(); if (r.done) { P.estrada3d = r.value; P.obraEstrada = null; return true; } } while (performance.now() < ate); } catch (e) { P.obraEstrada = null; throw e; } return false;
}
