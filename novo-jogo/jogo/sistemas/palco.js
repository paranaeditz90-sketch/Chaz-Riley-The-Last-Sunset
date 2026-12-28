// O PALCO: o jeito de filmar da cutscene da 8B (sistemas/cutscene8b.js), em pecas que qualquer cena do capitulo pode usar.
// A 8B continua com o codigo dela, sem mudar nada. Aqui ficam: a tela 480x270 com as barras de cinema, a camera (com mola: anda
// de um enquadramento pro outro sem corte), paredes, pisos e moveis em perspectiva com textura e luz assada, atores 2D que escolhem
// o desenho pela camera (de lado ou de costas), falas, sons, musica, primeiro plano desfocado e trechos jogaveis.
// Quem usa entrega um "lugar": {luz(x,y,z), fundo(), coisas(), atores(dt)} e um roteiro async. Exemplo: sistemas/cena9_cinema.js.
//
// Medidas: x pra direita, y pra cima, z pra longe (yaw 0 olha pra +z; yaw PI olha pra -z). Personagem = 64 px = 1,75. TX px = 1.
let palcoAtual = null, palcoUnico = null;
function palcoDoJogo() {   // um palco so pra todas as cenas (a tela e os botoes sao os mesmos). null: sem canvas de verdade (os testes)
  const t = document.getElementById('plc'), g = t && t.getContext && t.getContext('2d');
  if (!g || typeof g.createImageData !== 'function' || !g.createImageData(1, 1)) return null;
  return palcoUnico || (palcoUnico = criarPalco());
}
// o LM de costas (assets/cutscene8b/lmBackRun.png, ferramentas/lm_costas.py): 0 a 7 correndo, 8 a 15 andando, 16 a 23 parado, respirando e balancando o rabo
const costasLm3d = (a, anda, T) => anda ? (a.corre ? (a.dist / 0.3 | 0) % 8 : 8 + (a.dist / 0.17 | 0) % 8) : 16 + (T / 0.24 | 0) % 8;
function palcoAtivo() { return !!(palcoAtual && palcoAtual.ativo); }
function limparPalco() { if (palcoAtivo()) palcoAtual.parar(); }

function criarPalco() {
  const W = 480, H = 270, F = 300, BAR = 22, TX = 36, PXU = 1.75 / 64;
  const $ = i => document.getElementById('pl' + i), raiz = document.getElementById('palco');
  const tela2 = $('c'), g2 = tela2.getContext('2d'), quadroIm = g2.createImageData(W, H), saida = new Uint32Array(quadroIm.data.buffer);
  const R = new Float32Array(W * H), G = new Float32Array(W * H), B = new Float32Array(W * H), Z = new Float32Array(W * H);
  const calmo = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  // ---------- contas ----------
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, sm = k => { k = cl(k); return k * k * (3 - 2 * k); };
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function ruido(n, cel) {
    const a = new Float32Array(cel * cel).map(rnd), o = new Float32Array(n * n), p = (i, j) => a[(j % cel) * cel + i % cel];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / n * cel, fy = y / n * cel, ix = fx | 0, iy = fy | 0, u = sm(fx - ix), v = sm(fy - iy); o[y * n + x] = mix(mix(p(ix, iy), p(ix + 1, iy), u), mix(p(ix, iy + 1), p(ix + 1, iy + 1), u), v); }
    return o;
  }
  const N1 = ruido(256, 8), N2 = ruido(256, 32), N3 = ruido(256, 96);
  // ---------- estado ----------
  const P = { W, H, F, TX, PXU, BAR, R, G, B, Z, N1, N2, N3, cl, mix, sm, rnd, T: 0, ativo: false, lugar: null, atores: {}, nevoa: [0.3, 0.3, 0.4, 0.0004], cor: 1, corAlvo: 1, escuro: 1, escuroAlvo: 0, quente: 0, desfoca: 0, sobre: null, trem: 0, ms: 0, salta: 0 };   // salta: so pro teste, pinta 1 quadro a cada n
  // ---------- camera ----------
  const cam = P.cam = { x: 0, y: 1.4, z: 0, yaw: 0, pit: 0, rol: 0 }, vCam = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, rol: 0 };
  let alvoCam = null, tempoCam = 0.6, C = { c: 1, s: 0, cp: 1, sp: 0 }; P.C = C;
  // P.camera(alvo, tempo): alvo e {x,y,z,yaw,pit,rol} ou uma funcao que devolve isso. A mola leva a camera ate la em mais ou menos "tempo" s
  P.camera = (alvo, tempo = 0.9) => { alvoCam = typeof alvo === 'function' ? alvo : () => alvo; tempoCam = tempo; };
  P.corta = alvo => { P.camera(alvo, 0.5); const a = alvoCam(); for (const k in cam) { cam[k] = a[k] || 0; vCam[k] = 0; } };
  P.olhaPara = (x, y, z, ax, ay, az, dy = 0) => ({ x, y, z, yaw: Math.atan2(ax - x, az - z) + dy, pit: Math.atan2(ay - y, Math.hypot(ax - x, az - z)) });
  function moveCam(dt) {
    if (!alvoCam || dt <= 0) return;
    const a = alvoCam(dt), w = 2 / Math.max(0.05, tempoCam), e = w * dt, q = 1 / (1 + e + 0.48 * e * e + 0.235 * e * e * e);
    for (const k in cam) { const alvo = a[k] || 0, d = cam[k] - alvo, t = (vCam[k] + w * d) * dt; vCam[k] = (vCam[k] - w * t) * q; cam[k] = alvo + (d + t) * q; }
  }
  function prep() {
    const tr = calmo ? 0 : P.trem, mao = calmo ? 0 : 1;   // a camera na mao: respira um pouco, nunca fica morta
    const a = cam.yaw + Math.sin(P.T * 61) * tr * 0.004 + (Math.sin(P.T * 0.9) + Math.sin(P.T * 0.53 + 2)) * 0.0022 * mao, b = cam.pit + Math.cos(P.T * 47) * tr * 0.004 + Math.sin(P.T * 0.7 + 1) * 0.002 * mao;
    C.c = Math.cos(a); C.s = Math.sin(a); C.cp = Math.cos(b); C.sp = Math.sin(b); C.a = a; C.b = b;
  }
  const proj = P.proj = (x, y, z) => { const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, xr = dx * C.c - dz * C.s, zr = dx * C.s + dz * C.c, yr = dy * C.cp - zr * C.sp, d = dy * C.sp + zr * C.cp; return [W / 2 + F * xr / d, H / 2 - F * yr / d, d]; };
  // ---------- texturas ----------
  const tela = P.tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); c.getContext('2d', NA_MEMORIA); return c; };
  // pinta(r, g, w, h): r(x, y, w, h, cor) com y contado de baixo pra cima, como nos cenarios do jogo. luz(u, v) opcional devolve [r,g,b] que multiplica (luz assada)
  // depois (opcional): lista que recebe a conta da luz em faixas {h, faixa(y0, y1)}, pra quem monta o lugar aos poucos (cena9_lugar.js)
  P.textura = (w, h, pinta, luz, depois) => {
    w |= 0; h |= 0; const c = tela(w, h), g = c.getContext('2d', { willReadFrequently: true });
    pinta((x, y, a, b, cor) => { g.fillStyle = cor; g.fillRect(Math.round(x), Math.round(h - y), Math.round(a), Math.round(b)); }, g, w, h);
    const im = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 4), L = [1, 1, 1];
    const faixa = (y0, y1) => { for (let y = y0, i = y0 * w * 4; y < y1; y++) for (let x = 0; x < w; x++, i += 4) { const l = luz && im[i + 3] ? luz((x + 0.5) / w, (y + 0.5) / h) : L; for (let k = 0; k < 3; k++) { const v = im[i + k] / 255; d[i + k] = v * l[k]; } d[i + 3] = im[i + 3] / 255; } };
    if (depois) depois.push({ h, faixa }); else faixa(0, h);
    return { d, w, h };
  };
  // ---------- paredes, pisos, telhado: um plano com textura ----------
  // canto = de cima na esquerda (de quem olha), U = pra direita, V = pra baixo. o: {m: [r,g,b] multiplica, um: so de um lado, soma: luz somada (feixe),
  // pts: outro contorno em (u, v), rep: [nu, nv] repete a textura, e: 1 nao pega nevoa}. tex pode ser uma cor [r,g,b]
  let leve = 0; const clipA = [], clipB = [];
  const paraCam = (x, y, z) => { const zr = x * C.s + z * C.c; return [x * C.c - z * C.s, y * C.cp - zr * C.sp, y * C.sp + zr * C.cp]; };
  const QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]], UM3 = [1, 1, 1];
  let placa = null;   // a placa de video, so enquanto pintaPlaca() trabalha (motor/placa3d.js): as pecas vao pra ela em vez dos vetores R, G, B e Z
  function chapaNaPlaca(a0, a1, a2, tex, o) {   // o mesmo corte perto da camera, levando junto o ponto da textura
    const pts = o.pts || QUAD, PERTO = 0.06, A = [], Q = []; for (const [u, v] of pts) A.push([a0[0] + a1[0] * u + a2[0] * v, a0[1] + a1[1] * u + a2[1] * v, a0[2] + a1[2] * u + a2[2] * v, u, v]);
    const poe = (x, y, d, u, v) => Q.push([W / 2 + F * x / d, H / 2 - F * y / d, d, u, v]);
    for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length]; if (p[2] > PERTO) poe(p[0], p[1], p[2], p[3], p[4]); if ((p[2] > PERTO) !== (q[2] > PERTO)) { const k = (PERTO - p[2]) / (q[2] - p[2]); poe(mix(p[0], q[0], k), mix(p[1], q[1], k), PERTO, mix(p[3], q[3], k), mix(p[4], q[4], k)); } }
    if (Q.length < 3) return; const cor = Array.isArray(tex), s = o.soma || 0, m = o.m || UM3;
    placa.nevoa(P.nevoa); placa.chapa(Q, tex, (o.rep ? o.rep[0] : 1) * (cor ? 1 : tex.w), (o.rep ? o.rep[1] : 1) * (cor ? 1 : tex.h), s ? [m[0] * s, m[1] * s, m[2] * s] : m, (o.rep ? 1 : 0) | (o.e || !P.nevoa[3] ? 2 : 0) | (s ? 4 : 0));
  }
  function chapa(canto, U, V, tex, o = {}) {
    const a0 = paraCam(canto[0] - cam.x, canto[1] - cam.y, canto[2] - cam.z), a1 = paraCam(U[0], U[1], U[2]), a2 = paraCam(V[0], V[1], V[2]);
    const nx = a1[1] * a2[2] - a1[2] * a2[1], ny = a1[2] * a2[0] - a1[0] * a2[2], nz = a1[0] * a2[1] - a1[1] * a2[0], K = nx * a0[0] + ny * a0[1] + nz * a0[2];
    if (Math.abs(K) < 1e-7 || (o.um && K > 0)) return;
    if (placa) { chapaNaPlaca(a0, a1, a2, tex, o); return; }
    const pts = o.pts || QUAD, PERTO = 0.06, A = clipA, Q = clipB; A.length = Q.length = 0;
    for (const [u, v] of pts) A.push([a0[0] + a1[0] * u + a2[0] * v, a0[1] + a1[1] * u + a2[1] * v, a0[2] + a1[2] * u + a2[2] * v]);
    for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length]; if (p[2] > PERTO) Q.push([W / 2 + F * p[0] / p[2], H / 2 - F * p[1] / p[2]]); if ((p[2] > PERTO) !== (q[2] > PERTO)) { const k = (PERTO - p[2]) / (q[2] - p[2]); Q.push([W / 2 + F * mix(p[0], q[0], k) / PERTO, H / 2 - F * mix(p[1], q[1], k) / PERTO]); } }
    if (Q.length < 3) return;
    let y0 = 1e9, y1 = -1e9, mx = 1e9, Mx = -1e9; for (const p of Q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); mx = Math.min(mx, p[0]); Mx = Math.max(Mx, p[0]); }
    const folga = cam.rol ? 8 : 0; y0 = Math.max(BAR - folga, Math.ceil(y0 - 0.5)); y1 = Math.min(H - BAR - 1 + folga, Math.floor(y1 - 0.5)); if (y0 > y1 || Mx < 0 || mx > W) return;
    // u e v do ponto: base dual do plano
    const bx = a2[1] * nz - a2[2] * ny, by = a2[2] * nx - a2[0] * nz, bz = a2[0] * ny - a2[1] * nx, bd = 1 / (a1[0] * bx + a1[1] * by + a1[2] * bz);
    const ex = ny * a1[2] - nz * a1[1], ey = nz * a1[0] - nx * a1[2], ez = nx * a1[1] - ny * a1[0], ed = 1 / (a2[0] * ex + a2[1] * ey + a2[2] * ez);
    const cor = Array.isArray(tex), tw = cor ? 1 : tex.w, th = cor ? 1 : tex.h, td = cor ? null : tex.d, ru = (o.rep ? o.rep[0] : 1) * tw, rv = (o.rep ? o.rep[1] : 1) * th, rep = !!o.rep;
    const cu = (a0[0] * bx + a0[1] * by + a0[2] * bz) * bd, cv = (a0[0] * ex + a0[1] * ey + a0[2] * ez) * ed;
    const m = o.m || UM3, mr = m[0], mg = m[1], mb = m[2], nv = P.nevoa, nk = o.e ? 0 : nv[3], soma = o.soma || 0, kx = nx / F / K, ux = bx * bd / F, vx = ex * ed / F;
    for (let y = y0; y <= y1; y++) {
      if (leve && y & 1) continue;
      const Y = y + 0.5; let xa = 1e9, xb = -1e9;
      for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[1] <= Y) !== (q[1] <= Y)) { const x = p[0] + (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]); if (x < xa) xa = x; if (x > xb) xb = x; } }
      const x0 = Math.max(0, Math.ceil(xa - 0.5)), x1 = Math.min(W - 1, Math.floor(xb - 0.5)); if (x0 > x1) continue;
      const rx = (x0 + 0.5 - W / 2) / F, ry = (H / 2 - Y) / F; let id = (nx * rx + ny * ry + nz) / K, un = (bx * rx + by * ry + bz) * bd, vn = (ex * rx + ey * ry + ez) * ed;
      for (let x = x0, i = y * W + x0; x <= x1; x++, i++, id += kx, un += ux, vn += vx) {
        const d = 1 / id; if (d >= Z[i] || d <= 0) continue;
        let r, q, b;
        if (cor) { r = tex[0]; q = tex[1]; b = tex[2]; }
        else {
          let tx = (un * d - cu) * ru | 0, ty = (vn * d - cv) * rv | 0;
          if (rep) { tx %= tw; ty %= th; if (tx < 0) tx += tw; if (ty < 0) ty += th; } else { if (tx < 0) tx = 0; else if (tx >= tw) tx = tw - 1; if (ty < 0) ty = 0; else if (ty >= th) ty = th - 1; }
          const j = (ty * tw + tx) * 4, al = td[j + 3];
          if (soma) { const k = al * soma; R[i] += td[j] * k * mr; G[i] += td[j + 1] * k * mg; B[i] += td[j + 2] * k * mb; continue; }
          if (al < 0.5) continue; r = td[j]; q = td[j + 1]; b = td[j + 2];
        }
        Z[i] = d; r *= mr; q *= mg; b *= mb;
        if (nk) { const f = 1 / (1 + d * d * nk); r = nv[0] + (r - nv[0]) * f; q = nv[1] + (q - nv[1]) * f; b = nv[2] + (b - nv[2]) * f; }
        R[i] = r; G[i] = q; B[i] = b;
      }
    }
  }
  P.chapa = chapa;
  // caixa reta. t: {f: frente (-z), t: tras (+z), e: lado -x, d: lado +x, c: em cima, b: embaixo}: textura ou cor; t.x serve pra quem faltar
  P.bloco = (x0, y0, z0, x1, y1, z1, t, m) => {
    const w = x1 - x0, h = y1 - y0, p = z1 - z0, cor = Array.isArray(t), l = (k, s) => { const c = cor ? t : t[k] || t.x; return c && Array.isArray(c) ? [c[0] * s, c[1] * s, c[2] * s] : c; }, o = { m, um: 1 };
    if (cam.z < z0) { const c = l('f', 1); c && chapa([x0, y1, z0], [w, 0, 0], [0, -h, 0], c, o); } else if (cam.z > z1) { const c = l('t', 0.75); c && chapa([x1, y1, z1], [-w, 0, 0], [0, -h, 0], c, o); }
    if (cam.x < x0) { const c = l('e', 0.7); c && chapa([x0, y1, z1], [0, 0, -p], [0, -h, 0], c, o); } else if (cam.x > x1) { const c = l('d', 0.62); c && chapa([x1, y1, z0], [0, 0, p], [0, -h, 0], c, o); }
    if (cam.y > y1) { const c = l('c', 1.2); c && chapa([x0, y1, z1], [w, 0, 0], [0, 0, -p], c, o); } else if (cam.y < y0) { const c = l('b', 0.4); c && chapa([x0, y0, z0], [w, 0, 0], [0, 0, p], c, o); }
  };
  // ---------- ceu e chao: um raio por pixel, so onde nenhuma parede cobriu ----------
  const pix = P.pix = new Float32Array(3), AT = new Float32Array(W).map((_, x) => Math.atan((x + 0.5 - W / 2) / F)), CO = new Float32Array(W).map((_, x) => Math.cos(Math.atan((x + 0.5 - W / 2) / F)));
  function ceuEChao(L) {
    const nv = P.nevoa;
    const folga = cam.rol ? 8 : 0;   // camera reta: nada aparece debaixo das barras
    for (let y = BAR - folga; y < H - BAR + folga; y++) {
      if (leve && y & 1) continue;
      const v = (H / 2 - y - 0.5) / F, dy = C.sp + v * C.cp, zr = C.cp - v * C.sp, o = y * W, t = dy < -1e-4 ? -cam.y / dy : 1e9;
      for (let x = 0; x < W; x++) {
        const i = o + x; if (Z[i] < 1e8) continue;
        const u = (x + 0.5 - W / 2) / F;
        if (t > 0 && t < 400) { const X = cam.x + (u * C.c + zr * C.s) * t, Q = cam.z + (zr * C.c - u * C.s) * t; L.chao(X, Q, t, pix); const f = 1 / (1 + t * t * nv[3]); Z[i] = t; R[i] = nv[0] + (pix[0] - nv[0]) * f; G[i] = nv[1] + (pix[1] - nv[1]) * f; B[i] = nv[2] + (pix[2] - nv[2]) * f; }
        else { L.ceu(C.a + AT[x], dy / Math.max(0.05, Math.abs(zr)) * CO[x], pix); R[i] = pix[0]; G[i] = pix[1]; B[i] = pix[2]; }
      }
    }
    if (leve) for (let y = 1; y < H; y += 2) for (const a of [R, G, B, Z]) a.copyWithin(y * W, (y - 1) * W, y * W);
  }
  // ---------- folhas de sprite ----------
  const A = P.A = {};
  const dadosDe = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
  // folha(nome, imagem, largura do quadro, espelho): espelho = a mesma folha virada com o "3" certo (o jogo ja tem em "espelho"); sem ela, vira na hora
  P.folha = (nome, im, fw, vir) => { const c = tela(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); const a = A[nome] = { d: dadosDe(c), w: c.width, h: c.height, fw: fw || c.width, n: fw ? Math.max(1, c.width / fw | 0) : 1 }; if (vir) { const v = tela(im.width, im.height); v.getContext('2d').drawImage(vir, 0, 0); a.v = dadosDe(v); }
    a.pe = 0; for (let y = a.h - 1, vazio = true; y > a.h / 2 && vazio; y--) { for (let i = y * a.w * 4 + 3, f = i + a.w * 4; i < f; i += 4) if (a.d[i] > 127) { vazio = false; break; } if (vazio) a.pe++; } return a; };   // pe: linhas vazias embaixo, pro pe encostar no chao
  P.doJogo = (...nomes) => { for (const n of nomes) if (!A[n] && imgs[n]) P.folha(n, imgs[n], /Estrelas$|Agacha$|Tombo$/.test(n) ? 80 : 52, espelho[n]); };
  // folhas em base64: {nome: [largura do quadro, png, png virado (opcional)]}, como DADOS.cut8b (da 8B) e DADOS.cena9
  const abre = b => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b; });
  P.traz = (dados, nomes) => Promise.all((nomes || Object.keys(dados)).filter(n => !A[n]).map(async n => { const [fw, b, v] = dados[n]; P.folha(n, await abre(b), fw, v ? await abre(v) : null); }));
  // caras: emocao x boca (0 fechada, 1 e 2 falando) em cima do desenho parado, com as folhas de rosto do jogo
  P.caras = (id, emocoes, nome = id + 'Caras') => {
    const c = tela(52 * 3 * (emocoes.length + 1), 64), x = c.getContext('2d'), v = tela(c.width, 64), y = v.getContext('2d'), Ro = ROSTOS.personagens[id], cx = (NUMERO3[id + 'Parado'] || [])[0];
    [null, ...emocoes].forEach((e, k) => { for (let b = 0; b < 3; b++) { const i = k * 3 + b, X = i * 52; x.drawImage(imgs[id + 'Parado'], 0, 0, 52, 64, X, 0, 52, 64); if (e) x.drawImage(imgs[Ro.folha], ROSTOS.emocoes.indexOf(e) * 104, 0, 52, 64, X, 0, 52, 64); if (b) x.drawImage(imgs[Ro.folha], (ROSTOS.emocoes.length * 2 + b - 1) * 52, 0, 52, 64, X, 0, 52, 64);
      y.save(); y.translate(X + 52, 0); y.scale(-1, 1); y.drawImage(c, X, 0, 52, 64, 0, 0, 52, 64); y.restore();
      if (cx) { const w = cx[2] - cx[0] + 1, h = cx[3] - cx[1] + 1, d = X + 51 - cx[2]; y.clearRect(d, cx[1], w, h); y.drawImage(c, X + cx[0], cx[1], w, h, d, cx[1], w, h); } } });
    P.folha(nome, c, 52, v); A[nome].emo = ['', ...emocoes];
  };
  // ---------- boneco 2D no mundo ----------
  let lista = []; const D255 = new Float64Array(256).map((_, v) => v / 255), TX_ = new Int32Array(W), ZERO3 = [0, 0, 0];
  function boneco(n, q, x, y, z, alt, o) {
    const a = A[n]; if (!a) return; const p = proj(x, y + (o.meio ? 0 : alt / 2), z); if (p[2] < 0.22) return;
    const e = F * alt / p[2], esc = e / a.h, w = a.fw * esc, x0 = p[0] - w / 2, y0 = p[1] - e / 2, dz = (o.prof === undefined ? p[2] : proj(x, o.prof, z)[2]) - (o.frente || 0), al = o.alfa === undefined ? 1 : o.alfa;
    const l = o.brilha ? UM3 : P.lugar && P.lugar.luz ? P.lugar.luz(x, y + (o.meio ? 0 : alt * 0.5), z) : UM3, k0 = o.luz || 1, nv = P.nevoa, f = 1 / (1 + p[2] * p[2] * nv[3]), lr = l[0] * k0 * f, lg = l[1] * k0 * f, lb = l[2] * k0 * f, nr = nv[0] * (1 - f), ng = nv[1] * (1 - f), nb = nv[2] * (1 - f);
    const fr = ((q | 0) % a.n + a.n) % a.n * a.fw, d = o.flip && a.v ? a.v : a.d, vira = o.flip && !a.v, borda = o.borda, corta = o.corta ? a.h * (1 - o.corta) : a.h, aw = a.w, fw = a.fw, folga = cam.rol ? 8 : 0, s0 = Math.max(0, Math.ceil(x0 - 2)), s1 = Math.min(W, x0 + w + 2), y9 = Math.min(H - BAR + folga, y0 + e), reto = !o.vento;
    if (placa) { placa.boneco(d, a.w, a.h, fr, fw, x0, y0, esc, dz, corta, [lr, lg, lb], [nr, ng, nb], al, (vira ? 1 : 0) | (borda ? 8 : 0), borda || ZERO3, o.vento ? o.vento * esc : 0, P.T * 3, a.h * 0.45, 0.2); return; }
    if (reto) for (let sx = s0; sx < s1; sx++) TX_[sx] = Math.floor((sx + 0.5 - x0) / esc);   // sem vento a coluna do desenho e a mesma em toda linha
    for (let sy = Math.max(BAR - folga, Math.ceil(y0 - 0.5)); sy < y9; sy++) {
      const ty = (sy + 0.5 - y0) / esc | 0; if (ty < 0 || ty >= corta) continue; const bal = o.vento ? Math.sin(P.T * 3 + ty * 0.35) * o.vento * (ty < a.h * 0.45 ? 1 : 0.2) * esc : 0;
      for (let sx = s0; sx < s1; sx++) {
        let tx = reto ? TX_[sx] : Math.floor((sx + 0.5 - x0 - bal) / esc); if (tx < 0 || tx >= fw) continue; if (vira) tx = fw - 1 - tx;
        const j = (ty * aw + fr + tx) * 4; if (d[j + 3] < 128) continue; const i = sy * W + sx; if (dz > Z[i]) continue;
        let r = D255[d[j]] * lr + nr, g = D255[d[j + 1]] * lg + ng, b = D255[d[j + 2]] * lb + nb;
        if (borda && (ty === 0 || d[j - aw * 4 + 3] < 128 || tx === 0 || d[j - 1] < 128 || tx === fw - 1 || d[j + 7] < 128)) { r += borda[0]; g += borda[1]; b += borda[2]; }   // o sol na beirada do pelo
        if (al < 1) { R[i] = mix(R[i], r, al); G[i] = mix(G[i], g, al); B[i] = mix(B[i], b, al); } else { Z[i] = dz; R[i] = r; G[i] = g; B[i] = b; }
      }
    }
  }
  const sombra = P.sombra = (x, z, r, y = 0, f = 0.5) => { const p = proj(x, y + 0.01, z); if (p[2] < 0.3) return; const w = F * r / p[2], h = Math.max(1, w * cl(Math.abs(cam.y - y) / p[2], 0.08, 1)); if (placa) { placa.sombra(p[0], p[1], w, h, p[2], 0.7 + r, f, f, f, 0.55); return; } for (let sy = Math.max(0, p[1] - h | 0); sy < Math.min(H, p[1] + h); sy++) for (let q = Math.max(0, p[0] - w | 0); q < Math.min(W, p[0] + w); q++) { const a = (q - p[0]) / w, b = (sy - p[1]) / h, s = a * a + b * b; if (s < 1) { const i = sy * W + q; if (Math.abs(Z[i] - p[2]) < 0.7 + r) { const k = s < 0.55 ? f : f + (1 - f) * 0.45; R[i] *= k; G[i] *= k; B[i] *= k; } } } };
  // poe na fila (de longe pra perto). o: {flip, frente, luz, meio, alfa, vento, borda, corta, brilha, prof: a altura que vale pra decidir quem esta na frente (as pecas do mesmo corpo usam a mesma), sombra: raio (0 = sem), piso: altura do chao}
  // P.emPe (sitio jogavel, sistemas/proto3d.js): a camera olha pra baixo e o boneco continua de frente pra ela, com o pe no lugar certo do chao. Fora da tela nem entra na fila
  const poeEmPe = (n, q, x, y, z, alt, o) => {
    const p = proj(x, y, z), d = p[2]; if (d < 0.22) return; const e = F * alt / d; if (p[0] < -e || p[0] > W + e || p[1] - e * 1.2 > H || p[1] < -e * 0.6) return;
    if (o.sombra !== 0 && !o.meio && !(o.alfa < 0.5)) lista.push([d + 50, () => sombra(x, z, o.sombra || alt * 0.22, o.piso === undefined ? y : o.piso)]);
    if (o.meio) { lista.push([d - (o.frente || 0), () => boneco(n, q, x, y, z, alt, o)]); return; }
    const m = alt / 2, k = -C.sp * m; o.prof = undefined; lista.push([d - (o.frente || 0), () => boneco(n, q, x + k * C.s, y + C.cp * m - m, z + k * C.c, alt, o)]);
  };
  P.poe = (n, q, x, y, z, alt, o = {}) => { if (P.emPe) { poeEmPe(n, q, x, y, z, alt, o); return; } const p = proj(x, y, z); if (p[2] < 0.1) return; if (o.sombra !== 0 && !o.meio && !(o.alfa < 0.5)) lista.push([p[2] + 50, () => sombra(x, z, o.sombra || alt * 0.27, o.piso === undefined ? y : o.piso)]); lista.push([(o.prof === undefined ? p[2] : proj(x, o.prof, z)[2]) - (o.frente || 0), () => boneco(n, q, x, y, z, alt, o)]); };
  // brilho somado (lampada, sol, farol). prof: some se tiver coisa na frente
  P.brilho = (x, y, z, raio, cor, f = 1, sempre = false) => lista.push([0.01, () => { const p = proj(x, y, z); if (p[2] < 0.2) return; if (placa) { const r = F * raio / p[2], g = cam.rol ? 8 : 0; placa.bola(0, p[0], p[1], r, r, cor, f, !sempre && p[0] > -40 && p[0] < W + 40 ? p[2] - 0.35 : -1, BAR - g, H - BAR + g); return; } const cx = cl(p[0] | 0, 0, W - 1), cy = cl(p[1] | 0, 0, H - 1); if (!sempre && p[0] > -40 && p[0] < W + 40 && Z[cy * W + cx] < p[2] - 0.35) return; P.clarao(p[0], p[1], F * raio / p[2], cor, f); }]);
  P.clarao = (cx, cy, r, cor, f) => { if (placa) { placa.bola(0, cx, cy, r, r, cor, f); return; } for (let y = Math.max(0, cy - r | 0); y < Math.min(H, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(W, cx + r); x++) { const s = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (s < 1) { const k = (1 - s) ** 2 * f, i = y * W + x; R[i] += cor[0] * k; G[i] += cor[1] * k; B[i] += cor[2] * k; } } };
  P.ponto = (x, y, z, cor, tam = 0.02) => lista.push([proj(x, y, z)[2], () => { const p = proj(x, y, z); if (p[2] < 0.2) return; const n = Math.max(1, Math.round(F * tam / p[2])); if (placa) { placa.ponto('ponto', p[0] | 0, p[1] | 0, n, p[2], cor[0], cor[1], cor[2]); return; } for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const X = (p[0] | 0) + k, Y = (p[1] | 0) + j; if (X >= 0 && X < W && Y >= 0 && Y < H && Z[Y * W + X] > p[2]) { const i = Y * W + X; R[i] += cor[0]; G[i] += cor[1]; B[i] += cor[2]; } } }]);
  P.depois = (d, f) => lista.push([d, f]);
  // ---------- atores ----------
  // {id, x, y, z, rumo: pra onde olha no mundo (angulo, igual yaw), cara, costas: folha de costas, manca, gesto: [folha, quadro] ou funcao(falando) que devolve isso, extra: funcao que desenha o que vai junto}
  P.ator = (id, o) => (P.atores[id] = Object.assign({ id, x: 0, y: 0, z: 0, rumo: Math.PI / 2, vel: 0, dist: 0, t: Math.random() * 3, cara: '', deCostas: false, vira: false, corre: false, oculto: false }, o));
  P.vai = (a, x, z, vel, dt) => {   // anda ate (x, z); devolve true quando chega
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < 0.03) { a.vel = 0; return true; }
    a.rumo = Math.atan2(dx, dz); a.vel += (vel - a.vel) * Math.min(1, dt * 7); const n = Math.min(d, a.vel * dt); a.x += dx / d * n; a.z += dz / d * n; a.dist += n; if (n >= d - 0.001) { a.vel = 0; return true; } return false;
  };
  const passoDe = a => { const n = Math.floor(a.dist / (a.corre ? 0.8 : 0.58)); if (n !== a.nPasso) { a.nPasso = n; if (a.vel > 0.1 && !a.oculto && P.aoPisar) P.aoPisar(a); } };
  function desenhaAtor(a) {
    if (a.oculto || a.alfa < 0.04) return;   // alfa: some aos poucos quando a camera entra nos olhos dele
    const r = a.rumo - C.a, lado = Math.sin(r), fundo = Math.cos(r);   // o desenho certo pra camera de agora; com folga, pra nao piscar de um pro outro
    if (a.costas) { if (fundo > 0.78) a.deCostas = true; else if (fundo < 0.6) a.deCostas = false; } if (Math.abs(lado) > 0.18 && !a.donoDaVista) a.vira = lado < 0;   // donoDaVista: quem ja decide pra que lado vira com folga (vista3d). Os dois juntos brigavam, e o boneco se virava do nada
    const andando = a.vel > 0.12, L = { flip: a.vira, piso: a.y, borda: a.borda, frente: a.frente || 0, luz: a.luz, alfa: a.alfa, prof: a.y + 0.9, sombra: a.sombra };
    const fala = P.falando === a.id && P.tFala < P.durFala, solta = (n, q, y = 0, alt = 0) => { const S = A[n]; if (S) P.poe(n, q, a.x, a.y + y - S.pe * PXU, a.z, alt || S.h * PXU, L); };   // do mesmo tamanho de pixel, com o pe no chao
    const G_ = typeof a.gesto === 'function' ? a.gesto(fala) : a.gesto;   // [folha, quadro, virado?]: uma pose que manda no corpo
    if (G_) { if (G_[2] !== undefined) L.flip = G_[2]; solta(G_[0], G_[1]); }
    else if (a.costas && a.deCostas) { const n = (A[a.costas] || {}).n, q = n === 24 ? costasLm3d(a, andando, a.t + P.T) : n === 6 ? (andando ? 1 + (a.dist / 0.29 | 0) % 4 : a.olhaCima ? 5 : 0) : andando ? (a.dist / (a.corre ? 0.3 : 0.17) | 0) % 8 : 0;   // 6 quadros: <nome>_costas.png (parado, 4 andando, olhando pra cima)
      L.flip = false; solta(a.costas, q, a.manca && andando && q % 8 < 4 ? -0.07 : 0); }
    else if (andando) solta(a.id + (a.manca && A[a.id + 'Manca'] ? 'Manca' : a.corre && A[a.id + 'Correr'] ? 'Correr' : 'Andar'), a.dist / (a.corre ? 0.3 : 0.15) | 0);
    else { const S = A[a.id + 'Caras']; if (S && (a.cara || fala)) solta(a.id + 'Caras', Math.max(0, S.emo.indexOf(a.cara)) * 3 + (fala ? 1 + (P.T * 8 | 0) % 2 : 0)); else solta(a.id + 'Parado', a.t / 0.14 | 0); }
    if (a.extra) a.extra(a, L);
  }
  // ---------- pinta o quadro ----------
  let cvSobre = null, gSobre = null; const tmp = new Float32Array(W * H);
  function borra(raio) {   // desfoque de caixa, duas passadas: o fundo sai de foco quando tem coisa em primeiro plano
    const n = raio * 2 + 1;
    for (const a of [R, G, B]) {
      for (let y = BAR; y < H - BAR; y++) { const o = y * W; let s = a[o] * raio; for (let x = 0; x <= raio; x++) s += a[o + x]; for (let x = 0; x < W; x++) { tmp[o + x] = s / n; s += a[o + Math.min(W - 1, x + raio + 1)] - a[o + Math.max(0, x - raio)]; } }
      for (let x = 0; x < W; x++) { let s = tmp[BAR * W + x] * raio; for (let y = 0; y <= raio; y++) s += tmp[(BAR + y) * W + x]; for (let y = BAR; y < H - BAR; y++) { a[y * W + x] = s / n; s += tmp[Math.min(H - BAR - 1, y + raio + 1) * W + x] - tmp[Math.max(BAR, y - raio) * W + x]; } }
    }
  }
  const REV = { W, H, BAR, claro: 1, cor: 1, quente: 0, rol: 0 };
  // o mesmo quadro pela placa: as mesmas pecas, na mesma ordem do pinta() de baixo
  function pintaPlaca(G3, L) {
    placa = G3; G3.comeca(); prep(); lista = []; G3.limpaPalco(); L.coisas(); G3.nevoa(P.nevoa); G3.fundoDoLugar(L, cam, C, AT, CO);
    for (const k in P.atores) desenhaAtor(P.atores[k]);
    if (L.figuras) L.figuras();
    lista.sort((a, b) => b[0] - a[0]).forEach(l => l[1]());
    if (L.luzes) L.luzes();
    const df = Math.round(P.desfoca * 4); if (df > 0) G3.borra(df, 1 - 0.55 * P.desfoca);
    let papel = null; if (P.sobre) { if (!cvSobre) { cvSobre = tela(W, H); gSobre = cvSobre.getContext('2d', { willReadFrequently: true }); } gSobre.clearRect(0, 0, W, H); P.sobre(gSobre); papel = cvSobre; }
    REV.claro = (1 - P.escuro) * 1.12; REV.cor = P.cor; REV.quente = P.quente; REV.rol = cam.rol; REV.papel = papel; REV.dor = P.dor; G3.revela(REV);
  }
  function pinta() {
    const G3 = P.lugar && P.lugar.placa && placa3d(); if (G3) try { if (G3.lugarPronto(P.lugar)) { pintaPlaca(G3, P.lugar); placa = null; P.semPlaca = false; G3.mostra(tela2); return; } } catch (e) { placa = null; G3.falhou(e); } if (P.soPlaca) { P.semPlaca = true; return; } if (placaUnica) placaUnica.esconde(tela2);   // soPlaca: modo que so roda na placa de video. Quem ligou avisa na tela
    prep(); lista = []; Z.fill(1e9); const L = P.lugar; if (!L) return;
    L.coisas(); ceuEChao(L);
    for (const k in P.atores) desenhaAtor(P.atores[k]);
    if (L.figuras) L.figuras();
    lista.sort((a, b) => b[0] - a[0]).forEach(l => l[1]());
    if (L.luzes) L.luzes();
    const df = Math.round(P.desfoca * 4); if (df > 0) { borra(df); const k = 1 - 0.55 * P.desfoca; for (let i = 0; i < R.length; i++) { R[i] *= k; G[i] *= k; B[i] *= k; } }
    if (P.sobre) { if (!cvSobre) { cvSobre = tela(W, H); gSobre = cvSobre.getContext('2d', { willReadFrequently: true }); } gSobre.clearRect(0, 0, W, H); P.sobre(gSobre); const d = gSobre.getImageData(0, 0, W, H).data; for (let i = BAR * W; i < (H - BAR) * W; i++) { const a = d[i * 4 + 3]; if (a > 8) { const k = a / 255, l = 1 / 255; R[i] += (d[i * 4] * l * 0.92 - R[i]) * k; G[i] += (d[i * 4 + 1] * l * 0.88 - G[i]) * k; B[i] += (d[i * 4 + 2] * l * 0.86 - B[i]) * k; } } }
    REV.claro = (1 - P.escuro) * 1.12; REV.cor = P.cor; REV.quente = P.quente; REV.rol = cam.rol; revelar(saida, R, G, B, REV);   // a mesma revelacao da 8B: vinheta, cor, granulado em 26 tons (motor/revelar.js)
    g2.putImageData(quadroIm, 0, 0);
  }
  // ---------- falas (as mesmas legendas da 8B) ----------
  P.falando = null; P.tFala = 9; P.durFala = 0; P.ditas = [];
  P.legenda = t => { $('leg').textContent = t || ''; P.falando = null; };
  P.cala = () => P.legenda('');
  // texto como esta no roteiro: a *rubrica* nao vai pra legenda, ela se ve
  P.diz = (quem, texto, efeito) => {
    const f = FALANTES[quem] || { nome: quem, cor: '#f2efe6' }, clara = h => { const c = rgbDe(h).slice(0, 3), b = Math.max(...c, 1), k = Math.max(1, 175 / b); return `rgb(${c.map(v => Math.min(255, v * k) | 0)})`; }, t = separarRubricas(texto).falado, leg = $('leg'); leg.textContent = '';
    const b = document.createElement('b'); b.textContent = f.nome + ':'; b.style.color = P.COR[papelDe(quem)] || clara(f.cor); leg.appendChild(b); leg.appendChild(document.createTextNode(t));
    P.falando = quem; P.tFala = 0; P.durFala = 0.35 + t.length * 0.055; P.ditas.push(texto); som('fala_nova', { falante: quem, efeito }); evento('cena_fala', { quem, texto });
  };
  P.COR = { urso: '#e0a066', lm: '#c9a4d6', chaz: '#7f8cff', frankie: '#ff9166', rilley: '#e0566a' };
  // ---------- som ----------
  P.volume = (ev, v, tau = 0.8) => { const l = ambTocando.get(ev), s = SONS[ev]; if (l && audioCtx) l.ganho.gain.setTargetAtTime((s.volume == null ? 1 : s.volume) * v, audioCtx.currentTime, tau); const d = ambDesejado.find(a => a.som === ev); if (d) d.vol = v; };
  // P.musica('evento', volume): toca um trecho de musica (um de cada vez; o novo abafa o velho). P.musica(null) cala
  let tocando = null; P.musica = (ev, volume = 1) => { calaMusica(0.35); if (ev) { tocando = tocarSom(ev, { volume }); if (typeof window.aoSom === 'function') window.aoSom(ev, {}); } };
  const calaMusica = tau => { const t = tocando; tocando = null; if (t) try { const a = audioCtx.currentTime; t.ganho.gain.setTargetAtTime(0, a, tau); t.fonte.stop(a + tau * 6); } catch (e) {} };
  // ---------- tempo e controles ----------
  let passoFn = null, rodada = 0; const vivo = r => { if (r !== rodada) throw 'fim'; };
  // plano(seg, fn): roda fn(k de 0 a 1, t, dt) por "seg" segundos. ate(fn): roda fn(dt, t) ate ela devolver algo verdadeiro (trecho jogavel, andar ate ali)
  P.ate = fn => new Promise((ok, nao) => { const r = rodada; let t = 0; passoFn = dt => { if (r !== rodada) { passoFn = null; return nao('fim'); } t += dt; const v = fn(dt, t); if (v) { passoFn = null; ok(v); } }; });
  P.plano = (seg, fn) => P.ate((dt, t) => { fn && fn(cl(t / seg), t, dt); return t >= seg; });
  P.fala = (quem, texto, o = {}) => { P.diz(quem, texto, o.efeito); const seg = o.seg || Math.max(1.7, 1 + separarRubricas(texto).falado.length * 0.062); return P.plano(seg, o.fn).then(() => { if (!o.fica) P.cala(); }); };
  // andar: dois botoes de segurar (ou setas / A D / W S). P.dir = -1, 0 ou 1
  const seg = { esq: false, dir: false }; let acao = null; P.dir = 0;
  const recalc = () => { P.dir = (seg.dir ? 1 : 0) - (seg.esq ? 1 : 0); };
  P.controles = modo => { const on = !!modo; $('esq').hidden = $('dir').hidden = !on; $('s').classList.toggle('frente', modo === 'frente'); if (!on) { seg.esq = seg.dir = false; recalc(); } };   // 'lados' ou 'frente'
  for (const [k, id] of [['esq', 'esq'], ['dir', 'dir']]) { const b = $(id), poe = v => e => { if (e.preventDefault) e.preventDefault(); if (v && b.setPointerCapture && e.pointerId !== undefined) try { b.setPointerCapture(e.pointerId); } catch (x) {} seg[k] = v; b.classList.toggle('on', v); recalc(); }; b.addEventListener('pointerdown', poe(true)); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, poe(false)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  // aviso solto no mundo, em cima do que da pra tocar: P.aviso({texto, x, y, z, fazer}) ou P.aviso(null)
  P.aviso = a => { if (acao === a || (acao && a && acao.id === a.id && a.id)) return; acao = a; const b = $('p'); b.hidden = !a; if (a) b.querySelector('span').textContent = a.texto; };
  P.tocaAviso = () => { const a = acao; if (!a) return; P.aviso(null); a.fazer(); };
  Object.defineProperty(P, 'avisoAgora', { get: () => acao });
  $('p').onclick = () => P.tocaAviso();
  const poeAviso = () => { if (!acao) return; const p = acao.tela ? [acao.tela[0] / 2, acao.tela[1] / 2] : proj(acao.x, acao.y, acao.z), b = $('p').style; b.left = cl(p[0] * 2, 130, 830) + 'px'; b.top = cl(p[1] * 2, 120, 390) + 'px'; };
  const tecla = v => e => {
    const esq = e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.code === 'KeyA' || e.code === 'KeyS', dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.code === 'KeyD' || e.code === 'KeyW';
    if (esq || dir) { if (v && opcoes) { if (!e.repeat) escolhe(opcoes[2] && /ArrowUp|ArrowDown|KeyW|KeyS/.test(e.code || e.key) ? 2 : esq ? 0 : 1); return; } if (v && $('esq').hidden) return; seg[esq ? 'esq' : 'dir'] = v; recalc(); if (e.preventDefault) e.preventDefault(); }
    else if (v && !e.repeat && (e.code === 'Space' || e.key === 'Enter' || e.code === 'KeyE') && acao) { if (e.preventDefault) e.preventDefault(); P.tocaAviso(); }
  };
  const desce = tecla(true), sobe = tecla(false);
  // ---------- escolha com tempo ----------
  // await P.decide([{id, texto, icone}, {id, texto, icone}], segundos, fn(k, t, dt)): os dois botoes da 8B, o anel fecha e o numero desce.
  // Devolve o id escolhido, ou 'tempo' se ninguem escolheu. Tambem vale seta pra esquerda e pra direita
  // Uma terceira opcao, se tiver, fica embaixo no meio (seta pra cima ou pra baixo). trancada: true = aparece so um cadeado, sem dizer o que era, e nao da pra escolher
  let opcoes = null, escolhida = null; const BOT = () => [$('op1'), $('op2'), $('op3')], TRAVA = 0.4;   // trava: quem estava tocando pra passar a fala nao escolhe sem querer
  const escolhe = i => {
    if (!opcoes || opcoes.t <= TRAVA || escolhida) return;
    if (opcoes[i].trancada) { const b = BOT()[i]; b.classList.remove('nega'); void b.offsetWidth; b.classList.add('nega'); tocarSom('metal', { volume: 0.5, taxa: 1.5 }); return; }
    escolhida = opcoes[i].id;
  };
  const fechaOpcoes = () => { opcoes = null; for (const b of BOT()) b.hidden = true; $('ch').hidden = true; };
  P.decide = (ops, segundos, fn) => {
    opcoes = ops; opcoes.t = 0; escolhida = null; let ult = 99; P.aviso(null); P.controles(null);
    BOT().forEach((b, i) => { b.hidden = true; if (!ops[i]) return; b.classList.toggle('trancada', !!ops[i].trancada); b.classList.remove('nega'); b.setAttribute('aria-label', ops[i].trancada ? 'Trancada' : ops[i].texto); b.querySelector('span').textContent = ops[i].trancada ? '' : ops[i].texto; b.querySelector('.ic').setAttribute('d', ops[i].icone); b.hidden = false; b.onclick = () => escolhe(i); });
    $('pc').textContent = segundos; $('ch').hidden = false;
    return P.ate((dt, t) => {
      const k = cl(t / segundos), s = Math.max(1, Math.ceil(segundos - t)); opcoes.t = t; if (s !== ult) { ult = s; $('pc').textContent = s; tocarSom('decide_tique', { taxa: s < 3 ? 1.4 : 1 }); }
      for (const b of BOT()) { const r = b.querySelector('.r'); r.setAttribute('stroke-dashoffset', Math.round(k * 48) / 48 * 100); r.setAttribute('stroke', k > 0.66 ? '#ff4a3d' : '#ffd23e'); }
      if (fn) fn(k, t, dt); return escolhida || (k >= 1 ? 'tempo' : 0);
    }).then(r => { fechaOpcoes(); return r; });
  };
  Object.defineProperty(P, 'decidindo', { get: () => !!opcoes });
  // ---------- laco ----------
  const cabe = P.cabe = () => { const k = P.cheio ? Math.max(larguraCss() / 960, alturaCss() / (2 * (H - 2 * BAR))) : Math.min(larguraCss() / 960, alturaCss() / 540); P.zoom = k; $('s').style.transform = `scale(${k}) translate(-50%,-50%)`;
    raiz.classList.toggle('cheio', !!P.cheio); const st = $('s').style, f = (n, v) => st.setProperty && st.setProperty(n, (P.cheio ? Math.max(0, Math.round(v)) : 0) + 'px'); f('--sobraX', 480 - larguraCss() / k / 2); f('--sobraY', 270 - alturaCss() / k / 2);   // cheio: quanto a tela corta de cada lado, pros botoes nao sairem dela
    };
  let antes = 0, raf = 0, nQ = 0; const ritmo = criarRitmo3d(() => P.ativo);
  // erro no meio de um quadro: a cena acaba com o erro e quem chamou decide (quase sempre a versao 2D), em vez de a tela congelar
  function laco(n) { try { quadro(n); } catch (e) { if (P.falhou) P.falhou(e); else throw e; } }
  function quadro(n) {
    if (!P.ativo) return; if (arvoreAberta() || noMenu) { antes = n; raf = requestAnimationFrame(laco); return; }   // a tela da arvore pausa (motor/arvore.js); no menu tambem: a cena de abertura fica ligada por tras dele
    const dt = Math.min(0.05, Math.max(0, (n - antes) / 1000) || 0), t0 = performance.now(); antes = n; P.T += dt; P.tFala += dt;
    P.cor += (P.corAlvo - P.cor) * Math.min(1, dt * 4); P.escuro += (P.escuroAlvo - P.escuro) * Math.min(1, dt * 2.2); P.trem *= Math.pow(0.02, dt);
    if (passoFn) passoFn(dt); for (const k in P.atores) { const a = P.atores[k]; a.t += dt; passoDe(a); }
    if (P.lugar && P.lugar.passo) P.lugar.passo(dt); moveCam(dt); if (P.vigia) P.vigia(dt);
    if (!P.salta || nQ % P.salta === 0) pinta(); poeAviso(); nQ++; ritmo.mede(performance.now() - t0, dt); leve = ritmo.leve; P.ms = ritmo.gasto; raf = requestAnimationFrame(laco);
  }
  // rodar(roteiro, aoFim): liga a tela, toca o roteiro (funcao async) e chama aoFim com o que ele devolver. Sair no meio nao chama aoFim
  P.rodar = async (roteiro, aoFim) => {
    P.parar(); const r = ++rodada; palcoAtual = P; P.ativo = true; P.atores = {}; P.ditas = []; P.sobre = null; P.desfoca = 0; P.cor = P.corAlvo = 1; P.escuro = 1; P.escuroAlvo = 0; P.trem = 0; P.quente = 0; P.emPe = P.soPlaca = P.semPlaca = P.cheio = false; P.dor = null; leve = 0;   // cheio: a imagem cobre a tela toda, sem barras (sistemas/proto3d.js)
     ritmo.zera(); nQ = 0; P.T = 0; cam.rol = 0;
    raiz.classList.add('on'); cabe(); addEventListener('resize', cabe); addEventListener('keydown', desce); addEventListener('keyup', sobe);
    const falha = new Promise((_, nao) => { P.falhou = nao; });
    try { await Promise.race([falha, roteiro(P, () => { vivo(r); antes = performance.now(); raf = requestAnimationFrame(laco); })]); vivo(r); P.parar(); aoFim && aoFim(); } catch (e) { if (e !== 'fim') { P.parar(); throw e; } }
  };
  // P.fatias(passo): repete passo() ate ele devolver algo verdadeiro, soltando o navegador entre uma vez e outra (a tela ainda esta preta)
  P.fatias = async passo => { const r = rodada; while (!passo()) { await new Promise(ok => setTimeout(ok)); vivo(r); } };
  P.parar = () => { const f = P.aoParar; P.aoParar = null; if (f) f(); rodada++; const p = passoFn; passoFn = null; if (p) try { p(0); } catch (e) {} P.ativo = false; cancelAnimationFrame(raf); removeEventListener('resize', cabe); removeEventListener('keydown', desce); removeEventListener('keyup', sobe); calaMusica(0.1); fechaOpcoes(); P.aviso(null); P.controles(null); P.cala(); raiz.classList.remove('on'); };
  P.nascida = new Set(Object.keys(P)); P.nascida.add('nascida');   // o que ja nasceu com ele; o resto (lugares e folhas montadas) sai quando troca quem joga (sistemas/papeis.js)
  return P;
}
