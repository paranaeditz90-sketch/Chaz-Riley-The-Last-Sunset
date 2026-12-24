// SITIO 3D, QUEM ANDA: por onde da pra passar, os tres amigos que seguem o LM e o infectado que vem mancando (sistemas/proto3d.js chama).
// E = proto3d (o estado do modo). Tudo aqui e conta: quem desenha e o palco.

// ---------- onde nao da pra passar ----------
const PORTAS3D = [{ id: 'portaA', x: -6.9, x0: -7.6, x1: -6.2 }, { id: 'portaC', x: 7.3, x0: 6.6, x1: 8 }];
const CAIXAS3D = (() => {   // [x0, z0, x1, z1]: as mesmas paredes e moveis de batida9c (sistemas/cena9_lugar.js)
  const [a, b] = K9.vao, l = [[-9.1, 0, -7.6, 0.2], [-6.2, 0, 6.6, 0.2], [8, 0, 9.1, 0.2], [-9.1, 6.5, 9.1, 6.8], [-9.1, 0, -8.9, 6.6], [8.9, 0, 9.1, 6.6]];
  for (const x of K9.div) l.push([x - 0.12, 0, x + 0.12, a], [x - 0.12, b, x + 0.12, 6.6]);
  l.push([-8.7, 5.4, -6.8, 6.6], [-4.78, 5.72, -3.83, 6.5], [-2.76, 4.86, -0.5, 6.5], [1.1, 5.72, 2.3, 6.5], [6, 5.72, 7.1, 6.5], [7.55, 5.72, 8.4, 6.5], [K9.mesa[0], K9.mesa[1], K9.mesa[2], K9.mesa[3]], K9.galinheiro.slice(0, 4), [5.6, -1.35, 5.9, -1.05]);
  for (const x of POSTES9) l.push([x - 0.06, -1.66, x + 0.06, -1.54]);
  return l;
})();
const PAREDES3D = CAIXAS3D.slice(0, 10), paredes3d = E => (E.L ? E.L.paredes() : PAREDES3D);   // as que seguram tiro e vista
const ARVORES3D = [[-15, -4], [-13, 9], [18.5, 6], [21, -4], [-19, -16], [-4, 13], [8, 14]], LIMITE3D = [-27, -46, 27, 9.1];
const naCasa3d = (x, z) => x > -9 && x < 9 && z > 0.1 && z < 6.6;
function bate3d(E, x, z, r, quem) {
  if (E.L) return E.L.bate(x, z, r, quem);
  if (x < LIMITE3D[0] || x > LIMITE3D[2] || z < LIMITE3D[1] || z > LIMITE3D[3]) return true;
  for (const c of CAIXAS3D) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
  for (const p of PORTAS3D) if (E.S[p.id] < 0.5 && x > p.x0 - r && x < p.x1 + r && z > -r && z < 0.2 + r) return true;
  if (E.carro) { const c = E.carro; if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true; }
  for (const [a, b] of ARVORES3D) if ((x - a) ** 2 + (z - b) ** 2 < (0.4 + r) ** 2) return true;
  return z < -12.9 && Math.abs(Math.abs(x - estrada9c(z)) - 2.3) < r * 0.6;   // a cerca dos dois lados da estrada
}
// anda escorregando pelas paredes. Devolve quanto andou de verdade. Quem ja esta dentro de alguma coisa pode sair
function anda3d(E, a, dx, dz, r) {
  const x = a.x, z = a.z, preso = bate3d(E, x, z, r, a);
  if (preso || !bate3d(E, x + dx, z, r, a)) a.x += dx; if (preso || !bate3d(E, a.x, z + dz, r, a)) a.z += dz;
  return Math.hypot(a.x - x, a.z - z);
}
// tem parede (ou porta fechada) entre os dois?
function tapado3d(E, x0, z0, x1, z1) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12), l = paredes3d(E);
  for (let i = 1; i < n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; for (const c of l) if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) return true; if (!E.L) for (const p of PORTAS3D) if (E.S[p.id] < 0.5 && x > p.x0 && x < p.x1 && z > 0 && z < 0.2) return true; }
  return false;
}
const vira3d = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;   // gira pelo lado mais curto
const longe3d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- pra que lado o desenho esta virado ----------
// So existem duas vistas (de frente em tres quartos e de costas). Troca com FOLGA (o angulo tem que passar bem do ponto) e nunca duas vezes
// seguidas; no meio da troca entra o quadro de virar (virando3d, em proto3d_folhas.js). az: a direcao em que a camera enxerga o boneco
const VIRA3D = 0.12;
function vista3d(E, a, az) {
  const r = a.rumo - az, f = Math.cos(r), l = Math.sin(r), T = E.P.T, tras = a.tras ? f > 0.5 : f > 0.76, vira = Math.abs(l) > 0.32 ? l < 0 : !!a.vira;
  a.donoDaVista = true; if (a.tras === undefined) { a.tras = tras; a.vira = vira; a.tVira = -9; }
  if ((tras !== a.tras || vira !== a.vira) && T - a.tVira > 0.32) { if (tras !== a.tras || !tras) { a.antes = [a.tras, a.vira]; a.tVira = T; } a.tras = tras; a.vira = vira; }
  const t = T - a.tVira; return t < VIRA3D ? (t < VIRA3D / 2 ? a.antes : [a.tras, a.vira]) : null;   // no meio da virada: qual dos dois lados mostrar fino
}
// em primeira pessoa vale a linha da camera ate o boneco, nao pra onde a cabeca do LM aponta: so girar a cabeca nao pode virar ninguem
const azimute3d = (E, a) => (E.k < 0.5 ? Math.atan2(a.x - E.P.cam.x, a.z - E.P.cam.z) : E.P.C.a);
const parado3d = (E, N, t) => { const o = E.P.A[N + 'Para'].ordem; return o[(t / 0.14 | 0) % o.length]; };
function poseAmigo3d(E, a) {
  const N = nome3d(a.id), g = vista3d(E, a, azimute3d(E, a)), anda = a.vel > 0.12, t = a.tTiro, mira = a.mirando && !anda; if (g) return [N + 'Vira', g[0] ? 1 : 0, g[0] ? false : g[1]];
  if (a.tras) return [N + 'Costas', anda ? 1 + (a.dist / 0.29 | 0) % 4 : t < 0.09 ? 6 : mira ? 5 : 0, false];
  if (anda) return [N + (a.corre ? 'Corre' : 'Anda'), a.dist / (a.corre ? 0.3 : 0.15) | 0, a.vira];
  return mira || t < 0.09 ? [N + 'Mira', (a.alvoTela < -9 ? 0 : a.alvoTela > 9 ? 2 : 1) * 2 + (t < 0.09 ? 1 : 0), a.vira] : [N + 'Para', parado3d(E, N, a.t), a.vira];
}

// ---------- os amigos ----------
// Cada um tem o SEU LUGAR e fica nele, virado pro mesmo lado, ate ter motivo pra sair: o LM foi longe, o LM chegou perto demais, ele esta na
// frente da camera, tem infectado perto. Lugar: la fora, no rastro do LM (longe em primeira pessoa, senao vira gigante na tela); com o LM dentro
// de casa, um entra e fica num canto, os outros dois guardam a porta do lado de fora. Os numeros estao em dados/proto3d.json ("amigo")
const CANTOS3D = [[-8.4, 0.9], [-3.7, 0.9], [-8.3, 4.7], [-5.6, 5.9], [-2.3, 0.9], [2.3, 0.9], [0.4, 5.9], [3.7, 0.9], [3.7, 5.8], [8.4, 4.9]];
const GUARDA3D = { portaA: [[-8.7, -2.9], [-5, -3.1]], portaC: [[5.3, -3], [9.4, -3]] };
const naPorta3d = a => PORTAS3D.some(p => a.x > p.x0 - 0.6 && a.x < p.x1 + 0.6 && a.z > -1 && a.z < 1.1);   // ninguem para no vao da porta
const comodo3d = x => (x < K9.div[0] ? 0 : x < K9.div[1] ? 1 : 2);
const angulo3d = a => Math.atan2(Math.sin(a), Math.cos(a));
function manda3d(a, x, z, fim) { a.modo = 'anda'; a.vai = { x, z }; a.fim = fim === undefined ? null : fim; }
// O LUGAR BOM de um amigo e o que o LM ve bem: ninguem na linha da mira, na cara da camera, na frente de quem anda, nem um na frente do outro NA TELA
// (dois longe um do outro no chao ainda se empilham quando estao na mesma linha do olhar). Tudo vira uma nota so: 0 e perfeito, e cada passo a andar custa um pouco
const LARGO3D = 0.55, FOLGA_MIRA3D = 0.3;   // meia largura do desenho, e quanto sobra de cada lado da mira
const vaiPra3d = b => (b.modo === 'anda' && b.vai ? b.vai : b);
function estorva3d(E, a, x, z, N, perigo) {
  const lm = E.lm, dx = x - lm.x, dz = z - lm.z, d = Math.hypot(dx, dz) || 0.01, prim = E.k < 0.5, c = Math.cos(E.yaw), s = Math.sin(E.yaw), l = dx * c - dz * s, f = dx * s + dz * c, ang = Math.atan2(l, f); let n = d < N.perto + 0.2 ? 4 + (N.perto + 0.2 - d) * 6 : 0;
  if (prim) { const falta = (LARGO3D + FOLGA_MIRA3D) - Math.abs(l); if (f > 0 && falta > 0 && d < N.mira + 4) n += (3 + falta * 4) * (perigo || d < N.mira ? 1 : (N.mira + 4 - d) / 4); if (f > 0 && Math.abs(ang) < 0.75 && d < N.segue[0]) n += (N.segue[0] - d) * 1.8; }   // de longe incomoda cada vez menos. E dentro da tela, de perto, ele fica gigante mesmo fora da mira
  else { if (f < 0 && f > -2.4 && Math.abs(l) < 1) n += 4; if (f < -2.4) n += (-2.4 - f) * 2.5; }   // de cima: entre a camera e o LM, ou debaixo da camera
  if (lm.vel > 0.5 && E.dir && d < 5.5) { const g = dx * E.dir[0] + dz * E.dir[1], q = Math.abs(dx * E.dir[1] - dz * E.dir[0]); if (g > 0 && q < 1.3) n += 3 + (1.3 - q) * 2; if (g > 0) n += 0.9; }   // no caminho de quem anda
  if (perigo) { const px = perigo.x - lm.x, pz = perigo.z - lm.z, L = Math.hypot(px, pz) || 1, g = (dx * px + dz * pz) / L, q = Math.abs(dx * pz - dz * px) / L; if (g > 0 && q < 1.2) n += 6; const e = Math.hypot(x - perigo.x, z - perigo.z); if (e < 2.6) n += (2.6 - e) * 5; }
  for (const o of E.amigos) if (o !== a) {
    const p = vaiPra3d(o), ox = p.x - lm.x, oz = p.z - lm.z, e = Math.hypot(p.x - x, p.z - z); if (e < 1.4) n += 3 + (1.4 - e) * 6;
    const ol = ox * c - oz * s, of = ox * s + oz * c; if (prim) { if (f > 0.5 && of > 0.5) { const g = (LARGO3D / f + LARGO3D / of) - Math.abs(l / f - ol / of); if (g > 0) n += 1.5 + g * f * 3; } } else if (Math.abs(l - ol) < 0.95 && Math.abs(f - of) < 1.7) n += 2.5;
  }
  return n;
}
function lugarBom3d(E, a, N, perigo) {   // procura em volta dele mesmo (um passo pro lado resolve quase tudo) e em volta do LM (quando nao cabe perto)
  const lm = E.lm, i = E.amigos.indexOf(a), da = Math.atan2(a.x - lm.x, a.z - lm.z), longe = N.segue[i] + N.solta; let melhor = null, nota = estorva3d(E, a, a.x, a.z, N, perigo) * (1 + (a.tRuim || 0) * 0.6) - 0.4;   // quanto mais tempo na frente, mais longe ele aceita ir
  const tenta = (x, z) => {
    const anda = Math.hypot(x - a.x, z - a.z), d = Math.hypot(x - lm.x, z - lm.z); let n = anda * 0.45 + Math.max(0, d - longe) * 1.5; if (n >= nota || naCasa3d(x, z) || naPorta3d({ x, z }) || (a.evita && E.P.T < a.evita.ate && Math.hypot(a.evita.x - x, a.evita.z - z) < 1)) return; n += estorva3d(E, a, x, z, N, perigo); if (n >= nota) return;
    if (E.k < 0.5) { const p = angulo3d(da - E.yaw), q = angulo3d(Math.atan2(x - lm.x, z - lm.z) - E.yaw); if (p * q < 0 && Math.abs(p) + Math.abs(q) < 2.2 && Math.abs(p) > 0.05) n += 1.5; }   // atravessar a tela pela frente e pior que ficar do mesmo lado
    for (const o of [lm, ...E.amigos]) if (o !== a && n < nota) { const px = x - a.x, pz = z - a.z, L = Math.hypot(px, pz) || 1, g = ((o.x - a.x) * px + (o.z - a.z) * pz) / L, q = Math.abs((o.x - a.x) * pz - (o.z - a.z) * px) / L; if (g > 0 && g < L && q < 1) n += 2.5; }   // tem gente no meio do caminho
    if (n >= nota || bate3d(E, x, z, 0.3, a) || tapado3d(E, a.x, a.z, x, z) || !retoLivre3d(E, a, { x, z })) return; nota = n; melhor = [x, z];
  };
  for (const r of [0.8, 1.3, 2, 3, 4.2]) for (let k = 0; k < 12; k++) tenta(a.x + Math.sin(k * 0.5236 + r) * r, a.z + Math.cos(k * 0.5236 + r) * r);
  for (const r of [N.segue[0], N.segue[2], N.perto + 0.4]) for (let k = -5; k < 7; k++) { const g = E.yaw + k * 0.5236; tenta(lm.x + Math.sin(g) * r, lm.z + Math.cos(g) * r); }
  return melhor;
}
function cantoLivre3d(E, a, N) {   // um canto da casa longe do LM, no comodo dele ou no do lado, fora do meio da tela
  const lm = E.lm, c = comodo3d(lm.x); let melhor = null, n = -99;
  for (const [x, z] of CANTOS3D) { const d = Math.hypot(x - lm.x, z - lm.z), k = Math.abs(comodo3d(x) - c); if (d < N.perto || k > 1) continue; const frente = Math.abs(angulo3d(Math.atan2(x - lm.x, z - lm.z) - E.yaw)), nota = -Math.abs(d - N.perto - 1) - k * 1.5 - (frente < 0.6 && E.k < 0.5 ? 3 : 0) - Math.hypot(x - a.x, z - a.z) * 0.15; if (nota > n) { n = nota; melhor = [x, z]; } }
  return melhor;
}
// decide pra onde este amigo vai agora (ou que fica quieto). Quem ja esta andando so muda de ideia por motivo mais forte
function rastro3d(R, d) { let i = R.length - 1; for (; i > 0 && d > 0; i--) d -= longe3d(R[i], R[i - 1]); return R[Math.max(0, i)]; }   // o ponto do rastro a "d" passos do LM
function decideAmigo3d(E, a, i, dt, perigo, N) {
  const lm = E.lm, d = longe3d(a, lm), casaLm = naCasa3d(lm.x, lm.z), casa = naCasa3d(a.x, a.z), frente = Math.abs(angulo3d(Math.atan2(a.x - lm.x, a.z - lm.z) - E.yaw));
  const vem = lm.vel > 0.8 && E.dir && ((a.x - lm.x) * E.dir[0] + (a.z - lm.z) * E.dir[1]) / (d || 1) > 0.6;   // o LM vem andando na direcao dele: sai mais cedo
  a.tPerto = d < N.perto + (vem ? 1.2 : 0) && !(casa !== casaLm) ? (a.tPerto || 0) + dt : 0;
  a.tFrente = E.k < 0.5 && frente < 0.34 && d < N.frente && !tapado3d(E, a.x, a.z, lm.x, lm.z) ? (a.tFrente || 0) + dt : 0;   // so dentro de casa: la fora quem manda e a nota
  const incomoda = a.tPerto > (vem ? 0.12 : 0.3) || a.tFrente > 0.5;
  if (!casa && !casaLm) {   // la fora: se o lugar dele (ou aquele pra onde ele vai) atrapalha, acha outro
    const q = vaiPra3d(a), ruim = estorva3d(E, a, q.x, q.z, N, perigo); a.tRuim = ruim > 1 ? (a.tRuim || 0) + dt * (ruim > 5 ? 2 : 1) : 0;
    if (a.tRuim > (a.modo === 'anda' ? 0.25 : 0.4) && !(a.tBusca > E.P.T)) { a.tBusca = E.P.T + 0.3; const c = lugarBom3d(E, a, N, perigo); if (c) { manda3d(a, c[0], c[1], perigo ? undefined : Math.atan2(lm.x - c[0], lm.z - c[1])); a.porque = 'lado'; a.tRuim = 0; a.preso = 0; a.tLado = a.tAvanco = E.P.T; a.falta = 1e9; return; } }
    if (a.modo === 'anda' && a.porque === 'lado' && !(a.preso > 0.6) && E.P.T - a.tLado < 3 && d < N.segue[i] + N.solta + 1.5) return;   // chegou, demorou ou o LM foi embora: volta ao normal
  }
  if (perigo && !casaLm && !casa) {   // luta: abre pros lados do LM, um pouco atras, com a linha de tiro livre
    const r = Math.atan2(lm.x - perigo.x, lm.z - perigo.z) + [1.2, 0.5, -1.2][i], R = N.luta[i], x = lm.x + Math.sin(r) * R, z = lm.z + Math.cos(r) * R, falta = Math.hypot(x - a.x, z - a.z);
    if (longe3d(a, perigo) < 1.9) { const q = Math.atan2(a.x - perigo.x, a.z - perigo.z); manda3d(a, a.x + Math.sin(q) * 2, a.z + Math.cos(q) * 2); a.porque = 'foge'; return; }
    if (falta > (a.porque === 'luta' && a.modo === 'anda' ? 0.4 : 1.7) && !bate3d(E, x, z, 0.3)) { manda3d(a, x, z); a.porque = 'luta'; return; } if (a.porque === 'luta' || a.porque === 'foge') a.modo = 'quieto'; if (d < N.segue[i] + N.solta) return;
  }
  if (casaLm) {
    if (E.entra === undefined) { const q = E.amigos.map((b, k) => [naCasa3d(b.x, b.z) ? k - 9 : k, k]).sort((x, y) => x[0] - y[0]); E.entra = q[0][1]; const p = PORTAS3D.slice().sort((x, y) => Math.abs(x.x - lm.x) - Math.abs(y.x - lm.x))[0]; E.guarda = GUARDA3D[p.id]; }
    if (i === E.entra) {
      const longe = !casa || d > 8 || Math.abs(comodo3d(a.x) - comodo3d(lm.x)) > 1; if ((!longe && !incomoda) || (a.modo === 'anda' && a.porque === 'canto' && a.tPerto < 0.6)) return;
      const c = cantoLivre3d(E, a, N); if (c && Math.hypot(c[0] - a.x, c[1] - a.z) > 0.5) { manda3d(a, c[0], c[1], Math.atan2(lm.x - c[0], lm.z - c[1])); a.porque = 'canto'; a.tFrente = a.tPerto = 0; } return;
    }
    const g = E.guarda[(i - E.entra + 3) % 3 - 1]; if (a.porque !== 'guarda' || (a.modo === 'quieto' && Math.hypot(g[0] - a.x, g[1] - a.z) > 1.6)) { manda3d(a, g[0], g[1], Math.atan2(estrada9c(-20) - g[0], -20 - g[1])); a.porque = 'guarda'; } return;
  }
  E.entra = undefined;
  if (d > N.segue[i] + N.solta || casa || naPorta3d(a) || (a.modo === 'anda' && a.porque === 'segue')) {   // vai no rastro do LM, espalhados, nao em fila
    const R = E.rastro, p = rastro3d(R, N.segue[i]), q = R[Math.max(0, R.length - 8)]; let r = Math.atan2(lm.x - q.x, lm.z - q.z), x = p.x + Math.cos(r) * (i - 1) * 1.5, z = p.z - Math.sin(r) * (i - 1) * 1.5;
    if (naCasa3d(p.x, p.z) || naPorta3d(p)) { if (!casa && !naPorta3d(a)) { if (a.porque === 'segue') a.modo = 'quieto'; if (d < N.segue[i] + N.solta + 2) return; } const l = lm.z < -2 ? [lm.x + (i - 1) * 1.6, lm.z + 2.4] : [lm.x + [3.6, -3.6, 5][i], -3.6]; x = l[0]; z = l[1]; } else if (naCasa3d(x, z) || bate3d(E, x, z, 0.3)) { x = p.x; z = p.z; }
    manda3d(a, x, z); a.porque = 'segue';
  }
}
// quem travou numa quina ou ficou pra tras nao pula de lugar (o LM viu e achou estranho): volta A PE pelo rastro do LM, que sempre da passagem
function retoLivre3d(E, a, p) { const d = longe3d(a, p), n = Math.ceil(d / 0.12); for (let i = 1; i <= n; i++) if (bate3d(E, a.x + (p.x - a.x) * i / n, a.z + (p.z - a.z) * i / n, 0.2)) return false; return true; }
function pelaTrilha3d(E, a, segue) {
  const R = E.rastro, fim = Math.max(0, R.indexOf(rastro3d(R, segue))); let j = a.pt ? R.indexOf(a.pt) : -1;
  if (j < 0) { if (a.tTrilha > E.P.T) return null; for (let i = fim; i >= 0; i -= 2) if (longe3d(a, R[i]) < 14 && retoLivre3d(E, a, R[i])) { j = i; break; } if (j < 0) { a.tTrilha = E.P.T + 0.5; return null; } }   // o ponto mais adiante a que se chega em linha reta
  while (j < fim && longe3d(a, R[j]) < 0.45) j++; a.pt = R[j]; return a.pt;
}
// com quanta folga da pra dar a volta no LM: larga no quintal; justa entre as cercas da estrada, na porta e dentro de casa (senao ele recuava na frente do LM, sem nunca passar)
function raioDaVolta3d(E, a, ux, uz, r) { if (naPorta3d(a) || naCasa3d(a.x, a.z)) return Math.min(r, 1.15); const lm = E.lm, cabe = q => { for (const m of [0.6, 1]) if (bate3d(E, lm.x + uz * r * m * q, lm.z - ux * r * m * q, 0.2)) return false; return true; }; return cabe(1) || cabe(-1) ? r : Math.min(r, 1.15); }
function passoAmigos3d(E, dt) {
  const lm = E.lm, R = E.rastro, u = R[R.length - 1], N = P3.amigo[E.k < 0.5 ? 'primeira' : 'cima']; if (!u || longe3d(u, lm) > 0.22) { R.push({ x: lm.x, z: lm.z }); if (R.length > 170) R.shift(); }
  let perigo = null, pd = 1e9; for (const z of E.infectados) { if (z.morto) continue; const d = longe3d(z, lm); if (d < (z === E.perigo ? 10.5 : 9) && d < pd) { pd = d; perigo = z; } } E.perigo = perigo; E.tAmigos -= dt;
  E.amigos.forEach((a, i) => {
    const d = longe3d(a, lm); a.alfa = E.k < 0.5 ? E.P.cl((d - 0.9) / 0.8) : 1; a.tTiro += dt; const ct = contraluz3d(E, a.x, a.z); a.luz = 1 - 0.36 * ct; a.borda = ct > 0.05 ? fioDeSol3d(ct * 0.7) : undefined;   // em primeira pessoa, quem fica na cara some, em vez de tampar tudo
    decideAmigo3d(E, a, i, dt, perigo, N);
    const vai = a.modo === 'anda' && a.tTiro > 0.35 ? a.vai : null; if (!vai || a.porque !== 'segue' || d < N.segue[i] + 0.8) a.trilha = false; else if (!a.trilha && (a.preso > 0.9 || d > 11)) { a.trilha = true; a.pt = null; a.preso = 0; }
    const passo = vai && ((a.trilha && pelaTrilha3d(E, a, N.segue[i])) || (a.porque === 'lado' ? vai : caminho3d(E, a, vai))), falta = vai ? Math.hypot(vai.x - a.x, vai.z - a.z) : 0; let andou = false;
    if (vai && falta < 0.22) { a.modo = 'quieto'; if (a.fim !== null) a.olha = a.fim; else a.olha = a.rumo; a.preso = 0; }
    else if (vai && !(passo.porta && E.S[passo.porta.id] < 0.5)) {
      a.corre = falta > (a.corre ? 1.6 : 3.2) || (a.porque === 'luta' && falta > 2.2) || (a.porque === 'lado' && lm.vel > 0.8); const v = (a.corre ? (d > 8 ? 5.4 : 4.4) : 2.3) * Math.min(1, 0.35 + falta * 0.8); a.vel += (v - a.vel) * Math.min(1, dt * 7);
      let vx = passo.x - a.x, vz = passo.z - a.z, m = Math.hypot(vx, vz) || 1; vx /= m; vz /= m;
      const ux = (lm.x - a.x) / (d || 1), uz = (lm.z - a.z) / (d || 1), q = vx * ux + vz * uz, raio = d < N.perto * 0.85 ? raioDaVolta3d(E, a, ux, uz, N.perto * 0.85) : 0; if (d < raio && q > -0.1) { vx -= ux * (q + (raio - d) * 0.6); vz -= uz * (q + (raio - d) * 0.6); if (Math.hypot(vx, vz) < 0.25) { vx = uz; vz = -ux; } m = Math.hypot(vx, vz); vx /= m; vz /= m; }   // da a volta no LM, nunca passa por cima dele
      for (const o of E.amigos) if (o !== a) { const ox = o.x - a.x, oz = o.z - a.z, e = Math.hypot(ox, oz) || 1, g = (vx * ox + vz * oz) / e; if (e < 1.5 && g > 0.5 && e < falta) { const f = (1.5 - e) * (ox * vz - oz * vx > 0 ? -1.6 : 1.6), nx = vx + vz * f, nz = vz - vx * f; m = Math.hypot(nx, nz) || 1; vx = nx / m; vz = nz / m; } }   // e desvia de outro amigo parado no caminho
      const n = anda3d(E, a, vx * Math.min(a.vel * dt, m), vz * Math.min(a.vel * dt, m), 0.2); a.dist += n; a.rumo = vira3d(a.rumo, Math.atan2(vx, vz), Math.min(1, dt * 8)); andou = true;
      a.preso = n < a.vel * dt * 0.3 ? (a.preso || 0) + dt : 0; if (a.preso > 0.3) anda3d(E, a, vz * a.vel * dt * (i % 2 ? 1 : -1), -vx * a.vel * dt * (i % 2 ? 1 : -1), 0.2);   // travou numa quina: contorna
            if (a.trilha && a.preso > 1.2) { a.pt = null; a.tTrilha = 0; a.preso = 0.3; a.voltas = (a.voltas || 0) + 1; if (a.voltas > 4) { a.voltas = 0; a.trilha = false; a.modo = 'quieto'; a.olha = a.rumo; a.porque = ''; } } else if (!a.trilha && a.preso > 2.5) { a.modo = 'quieto'; a.olha = a.rumo; a.preso = 0; a.porque = ''; }   // travou ate na trilha: procura outro ponto dela; se nao tem, espera
    }
    if (a.modo === 'anda' && a.porque === 'lado') { if (falta < a.falta - 0.15) { a.falta = falta; a.tAvanco = E.P.T; } else if (E.P.T - a.tAvanco > 0.7) { a.evita = { x: a.vai.x, z: a.vai.z, ate: E.P.T + 4 }; a.modo = 'quieto'; a.olha = a.rumo; a.porque = ''; a.tRuim = 0.3; } }   // nao chega la (tem gente ou cerca no meio): esquece esse lugar e procura outro
    if (!andou) { a.vel = 0; a.corre = false; const olha = perigo ? Math.atan2(perigo.x - a.x, perigo.z - a.z) : a.olha; if (olha !== undefined && Math.abs(angulo3d(olha - a.rumo)) > 0.02) a.rumo = vira3d(a.rumo, olha, Math.min(1, dt * 6)); if (perigo) a.olha = a.rumo; }   // parado: sempre pro mesmo lado, a nao ser que venha infectado
    lutaAmigo3d(E, a, i, dt, perigo);
    for (const b of E.amigos) if (b !== a && (a.vel || !b.vel)) { const e = longe3d(a, b); if (e < 1.05) { const m = (1.05 - e) * dt * 5 / (e + 0.05); anda3d(E, a, (a.x - b.x + 0.02 * (i - 1)) * m, (a.z - b.z) * m, 0.2); } }   // corpo a corpo, nunca um dentro do outro
  });
}
// atiram so com infectado perto, parados e virados pra ele, um de cada vez, devagar e fraco: quem resolve a luta e o LM
function lutaAmigo3d(E, a, i, dt, z) {
  const A = P3.amigo.arma, dz = z ? longe3d(a, z) : 99, perto = z && (dz < A.perto || longe3d(z, E.lm) < A.pertoDoLm) && dz < A.alcance; a.espera = Math.max(0, (a.espera || 0) - dt);
  if (!perto || a.vel > 0.15 || E.caiu) { a.mirando = false; a.espera = Math.max(a.espera, A.reage + i * 0.35); return; }
  const r = Math.atan2(z.x - a.x, z.z - a.z), livre = linhaLivre3d(E, a, z); a.mirando = livre && Math.abs(angulo3d(r - a.rumo)) < 0.35; if (!a.mirando) return;
  const p = E.P.proj(a.x, 0.8, a.z), q = E.P.proj(z.x, 0.8, z.z); a.alvoTela = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0]) + 1) * 57.3;
  if (a.espera > 0 || E.tAmigos > 0) return; const D = A[ARMA_DE3D[a.id]]; a.espera = D.cadencia * (0.85 + Math.random() * 0.4); E.tAmigos = A.intervalo; a.tTiro = 0;
  const v = 1 / (1 + longe3d(a, E.lm) * 0.12); E.toca(D.som, 0.75 * v); if (D.bomba) E.toca('bomba', 0.5 * v, 1, 0.4); E.toca('capsula', 0.4 * v, 1, 0.6);
  if (Math.random() < A.acerta) acertaInfectado3d(E, z, D.dano, Math.sin(r), Math.cos(r), true); else { const e = r + (Math.random() < 0.5 ? -1 : 1) * 0.1; for (let n = 0; n < 4; n++) E.gotas.push({ x: a.x + Math.sin(e) * (dz + 0.7), y: 0.06, z: a.z + Math.cos(e) * (dz + 0.7), vx: (Math.random() - 0.5) * 1.2, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 1.2, q: n % 2, t: 0, folha: 'p3Po', tam: 1.5 }); }
  evento('proto3d_tiro_amigo', { quem: a.id });
}
// ninguem na linha: nem parede, nem o LM, nem outro amigo
function linhaLivre3d(E, a, z) {
  if (tapado3d(E, a.x, a.z, z.x, z.z)) return false; const dx = z.x - a.x, dz = z.z - a.z, L = Math.hypot(dx, dz) || 1;
  const tapa = b => { if (b === a) return false; const k = ((b.x - a.x) * dx + (b.z - a.z) * dz) / L, f = Math.abs((b.x - a.x) * dz - (b.z - a.z) * dx) / L; return k > -0.2 && k < L + 0.2 && f < (b === E.lm ? 0.75 : 0.5); }; return !tapa(E.lm) && !E.amigos.some(tapa);
}

// ---------- o infectado ----------
function nasceInfectado3d(E) {
  const D = P3.infectado, n = E.nasceram++, x = estrada9c(D.nasceZ) + (n % 3 - 1) * 0.8; const z = { n, cab: n % 2, x, z: D.nasceZ, vida: D.vida, t: Math.random() * 3, ciclo: 0, estado: 'manca', tEst: 0, espera: 0, vira: false, geme: 1 + Math.random() * 3, pancada: 0, morto: false, avisou: false };
  E.infectados.push(z); if (E.infectados.length > 6) E.infectados.splice(E.infectados.findIndex(q => q.morto), 1); return z;
}
// de um comodo pro outro so pelo vao da parede do meio
function vaoAte3d(z, x) { const p = K9.div.filter(d => (z.x - d) * (x - d) < 0).sort((a, b) => Math.abs(z.x - a) - Math.abs(z.x - b))[0]; return p === undefined ? null : z.z < 2.3 || z.z > 4.9 ? { x: z.x, z: 3.6 } : { x: p + Math.sign(x - z.x) * 0.45, z: Math.max(2.5, Math.min(4.7, z.z)) }; }
// o proximo ponto do caminho: o destino, ou a porta mais perto quando um esta dentro e o outro fora. Serve pro infectado e pros amigos
const naEstrada3d = q => q.z < -12.3 && Math.abs(q.x - estrada9c(q.z)) < 2.4;   // no corredor entre as duas cercas: so se entra e sai pela boca dele, no quintal
function caminho3d(E, z, lm) {   // z: quem anda; lm: aonde quer chegar ({x, z})
  if (E.L) return E.L.caminho(z, lm);
  const dl = naCasa3d(lm.x, lm.z), dz = naCasa3d(z.x, z.z);
  const ez = naEstrada3d(z), el_ = naEstrada3d(lm);
  if (ez && !(el_ && longe3d(z, lm) < 3)) { const sobe = !el_ || lm.z > z.z, a = Math.min(-11.6, z.z + (sobe ? 2.2 : -2.2)); return { x: estrada9c(a), z: a }; }   // segue a curva da estrada
  if (el_ && !ez) { const boca = { x: estrada9c(-11.8), z: -11.6 }; return z.z < -12.3 && Math.abs(z.x - boca.x) > 1 ? { x: z.x + Math.sign(z.x - estrada9c(z.z)) * 0.3, z: z.z + 2 } : (z.z > -11.2 || Math.abs(z.x - boca.x) > 1.3) ? boca : { x: estrada9c(-13.5), z: -13.5 }; }
  if (!el_ && lm.z < -12.3) { const m = estrada9c(-12.6), s = Math.sign(lm.x - estrada9c(lm.z)); if ((z.x - m - s * 2.8) * s < 0) return { x: m + s * 3.5, z: -11.9 }; }   // o LM no campo: da a volta na ponta da cerca
  if (dl === dz) return (dl && vaoAte3d(z, lm.x)) || lm;
  const p = PORTAS3D.map(p => [Math.hypot(p.x - z.x, z.z) + Math.hypot(p.x - lm.x, lm.z) + (E.S[p.id] < 0.5 ? 4 : 0), p]).sort((a, b) => a[0] - b[0])[0][1], fora = dz ? 0.95 : -0.62;
  const vao = dz && vaoAte3d(z, p.x); if (vao) return vao;
  if (Math.abs(z.x - p.x) > 0.3 || Math.abs(z.z - fora) > 0.5 && (z.z - fora) * (dz ? 1 : -1) > 0) return { x: p.x, z: fora };
  return { x: p.x, z: dz ? -0.9 : 1.1, porta: p };
}
function passoInfectados3d(E, dt) {
  const D = E.D, vivos = E.infectados.filter(z => !z.morto).length;
  E.tProximo -= dt; if (!E.L && E.tProximo <= 0 && vivos < D.juntos && !E.caiu) { nasceInfectado3d(E); E.tProximo = 1e9; }
  for (const z of E.infectados) {
    z.t += dt; z.tEst += dt; z.susto = Math.max(0, (z.susto || 0) - dt); if (z.morto) { z.poca = Math.min(1, (z.poca || 0) + dt * 0.35); continue; }
    const lm = E.L ? E.L.alvo(z) : E.lm, d = longe3d(z, lm), viu = d < D.ve; z.espera -= dt; if (z.estado === 'segura') { z.anda = false; continue; } z.geme -= dt;
    if (z.geme <= 0) { z.geme = 4 + Math.random() * 4; E.toca('zumbi_gemido', 1.9 / (1 + d * 0.13), 0.9 + z.cab * 0.12); }
    if (!E.L && !z.avisou && z.z > -30 && d < 24) { z.avisou = true; const c = E.amigos[z.n % 2 ? 2 : 0]; E.toca(c.id === 'chaz' ? 'voz_chaz' : 'voz_frankie', 1.1); setTimeout(() => proto3d === E && E.toca(c.id === 'chaz' ? 'voz_chaz' : 'voz_frankie', 1), 420); }   // quem percebe primeiro late
    if (z.estado === 'tonto') { if (z.tEst < 0.12) anda3d(E, z, z.ex * dt * 3.4, z.ez * dt * 3.4, 0.25); if (z.tEst > 0.5) { z.estado = 'manca'; z.tEst = 0; } continue; }
    if (z.estado === 'arma') { if (z.tEst > D.preparo) { z.estado = 'bote'; z.tEst = 0; if (d < D.alcance * 1.3 && !tapado3d(E, z.x, z.z, lm.x, lm.z)) { if (E.L) E.L.agarrou(z, lm); else mordeu3d(E, z); } } continue; }
    if (z.estado === 'bote') { if (z.tEst > 0.3) { z.estado = 'manca'; z.tEst = 0; z.espera = D.espera; } continue; }
    if (d < D.alcance && !E.caiu && !tapado3d(E, z.x, z.z, lm.x, lm.z)) { if (z.espera <= 0) { z.estado = 'arma'; z.tEst = 0; } z.anda = false; continue; }
    const a = caminho3d(E, z, lm), r = Math.atan2(a.x - z.x, a.z - z.z); z.segue = viu;
    if (a.porta && E.S[a.porta.id] < 0.5) {   // porta fechada: bate ate abrir
      if (z.espera <= 0) { z.espera = 1.1; z.pancada++; z.estado = 'bote'; z.tEst = 0; const abriu = z.pancada >= D.pancadas; E.toca(abriu ? 'porta_arromba' : 'porta_pancada', 1.5 / (1 + d * 0.08)); if (d < 6) E.P.trem = Math.max(E.P.trem, abriu ? 4 : 1.6); if (abriu) { E.portas[a.porta.id] = 1; z.pancada = 0; } }
      z.anda = false; continue;
    }
    const passo = (z.ciclo % 4) < 2 ? 0.45 : 1.55, v = (viu ? D.persegue : D.manca) * passo;   // mancando: uma perna arrasta, a outra puxa
    const n = anda3d(E, z, Math.sin(r) * v * dt, Math.cos(r) * v * dt, 0.25); z.ciclo += dt * (viu ? 6.4 : 4.6) * (passo < 1 ? 0.8 : 1.2); z.anda = n > 0.0005; z.rumo = r;
    if (n < v * dt * 0.25) anda3d(E, z, Math.cos(r) * (z.n % 2 ? 1 : -1) * v * dt, -Math.sin(r) * (z.n % 2 ? 1 : -1) * v * dt, 0.25);   // travou numa quina: contorna
    for (const b of E.infectados) if (b !== z && !b.morto && longe3d(z, b) < 0.7) anda3d(E, z, (z.x - b.x) * dt, (z.z - b.z) * dt, 0.25);
  }
}
function mordeu3d(E, z) {
  const D = P3.infectado, r = Math.atan2(E.lm.x - z.x, E.lm.z - z.z); E.vida = Math.max(0, E.vida - D.mordida); E.dorT = 1; E.P.trem = 6; E.curva = (Math.random() < 0.5 ? -1 : 1) * 0.12; anda3d(E, E.lm, Math.sin(r) * 0.35, Math.cos(r) * 0.35, 0.28);
  sangra3d(E, E.lm.x - Math.sin(r) * 0.3, 0.95, E.lm.z - Math.cos(r) * 0.3, 6); E.recarga = null; E.alcanca = 0;
  if (E.vida <= 0) { E.caiu = 0.001; E.toca('grito_morte_cachorro_grande', 1); } else E.toca('grito_dor_cachorro_grande', 1);
  evento('proto3d_mordida', { vida: E.vida });
}
function sangra3d(E, x, y, z, n, dx = 0, dz = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * 1.4; E.gotas.push({ x, y, z, vx: Math.cos(a) * v + dx * (1 + Math.random() * 2), vy: 0.8 + Math.random() * 2.2, vz: Math.sin(a) * v + dz * (1 + Math.random() * 2), q: Math.random() * 4 | 0, t: 0, folha: 'p3Gota' }); } if (E.gotas.length > 90) E.gotas.splice(0, E.gotas.length - 90); }
// n chumbos entraram nele, vindos da direcao (dx, dz). deAmigo: so o susto, ele nao para de vir (quem segura ele e o tiro do LM)
function acertaInfectado3d(E, z, dano, dx, dz, deAmigo) {
  if (z.morto) return; z.vida -= dano; z.ex = dx; z.ez = dz; if (deAmigo) z.susto = 0.13; else { z.estado = 'tonto'; z.tEst = 0; } sangra3d(E, z.x, 0.95, z.z, Math.min(22, 5 + dano * 2), dx, dz); E.toca('acerto_alvo', 1.3 / (1 + longe3d(z, E.lm) * 0.06));
  if (z.vida > 0) return;
  z.morto = true; z.tEst = 0; z.poca = 0; E.abatidos++; E.toca('zumbi_gemido', 1.6 / (1 + longe3d(z, E.lm) * 0.1), 0.72); const [a, b] = P3.infectado.proximo; E.tProximo = Math.min(E.tProximo, a + Math.random() * (b - a)); evento('proto3d_abateu', { total: E.abatidos }); if (E.L) E.L.morreu(z, dx, dz);
}
