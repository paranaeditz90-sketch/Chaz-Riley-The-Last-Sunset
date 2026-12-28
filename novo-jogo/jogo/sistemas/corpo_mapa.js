// MAPA DO CORPO: onde fica o braco, o tronco, a perna e o pescoco em cada quadro de cada folha (dados/corpo_mapa.json, gerado por
// ferramentas/mapear_corpo.py). E o que deixa sangue e curativo grudados no membro em qualquer pose. Tudo olhando pra direita.
// Um CAMPO = { w, h, m (codigo por pixel), braco, tronco, perna (linhas com medida), cara, nariz }.
// Codigos: 1 pelo do braco, 2 contorno do braco, 3 pelo do tronco e da perna, 4 contorno dele, 5 resto do pelo (membro de longe, rabo).

const MAPA_CORPO = DADOS.corpoMapa || { folhas: {}, quadros: [] };
const COD_CORPO = { a: 1, A: 2, c: 3, C: 4, l: 5 };
const camposProntos = [];

// linha de pontos com o comprimento acumulado
function medirLinha(pts) {
  if (!pts || pts.length < 2) return null;
  const ac = [0];
  for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, ac, len: ac[ac.length - 1] };
}
// ponto da linha a s px do comeco, com lat px pro lado (positivo = pra frente de quem olha pra direita, com o membro caido)
function pontoLinha(L, s, lat) {
  s = Math.max(0, Math.min(L.len, s));
  let i = 1; while (i < L.pts.length - 1 && L.ac[i] < s) i++;
  const a = L.pts[i - 1], b = L.pts[i], n = L.ac[i] - L.ac[i - 1] || 1, k = (s - L.ac[i - 1]) / n, dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n;
  return [a[0] + (b[0] - a[0]) * k + dy * (lat || 0), a[1] + (b[1] - a[1]) * k - dx * (lat || 0)];
}
// o contrario: [s, lat, distancia] do ponto da linha mais perto de (x, y)
function projetarLinha(L, x, y) {
  let r = null, md = 1e9;
  for (let i = 1; i < L.pts.length; i++) {
    const a = L.pts[i - 1], b = L.pts[i], vx = b[0] - a[0], vy = b[1] - a[1], q = vx * vx + vy * vy || 1;
    let k = ((x - a[0]) * vx + (y - a[1]) * vy) / q; k = Math.max(0, Math.min(1, k));
    const px_ = x - a[0] - vx * k, py = y - a[1] - vy * k, d = Math.hypot(px_, py);
    if (d < md - 1e-6) { md = d; const n = Math.sqrt(q); r = [L.ac[i - 1] + k * n, (px_ * vy - py * vx) / n, d]; }
  }
  return r;
}
function campoDe(folha, q) {
  const l = MAPA_CORPO.folhas[folha]; if (!l) return null;
  const i = l[q % l.length]; if (camposProntos[i]) return camposProntos[i];
  const Q = MAPA_CORPO.quadros[i], w = /(Queda|Luta|Bote|BoteFrente|BoteGolpe)$/.test(folha) ? LQ : QL, m = new Uint8Array(w * QA);
  let p = 0;
  for (const [, n, c] of Q.m.matchAll(/(\d*)([.aAcCl])/g)) { const k = +n || 1; if (c !== '.') m.fill(COD_CORPO[c], p, p + k); p += k; }
  return camposProntos[i] = { w, h: QA, m, braco: medirLinha(Q.b), tronco: medirLinha(Q.t), perna: Q.t && Q.p && Q.p.length ? medirLinha([Q.t[Q.t.length - 1], ...Q.p]) : null, cara: Q.c || [], nariz: Q.n || null };
}
const noCampo = (C, x, y) => x < 0 || y < 0 || x >= C.w || y >= C.h ? 0 : C.m[y * C.w + x];

// onde fica cada ferida: linha do corpo, quanto dela (0 a 1), pro lado, e que pixels ela pode sujar
const LUGAR_FERIDA = {
  braco: { linha: 'braco', u: 0.55, lat: 0, pega: 1 },
  ombro: { linha: 'braco', u: 0.08, lat: 0, pega: 1 },
  pescoco: { linha: 'tronco', u: 0.26, lat: 1, pega: 3 },
  tronco: { linha: 'tronco', u: 0.72, lat: 1.5, pega: 3 },
  perna: { linha: 'perna', u: 0.3, lat: 0.5, pega: 3 },
};
// pixel do corpo onde a ferida f esta neste campo (null = nao aparece nesta pose)
function ancoraFerida(C, f) {
  const G = LUGAR_FERIDA[f.parte] || LUGAR_FERIDA.tronco, L = C[G.linha]; if (!L) return null;
  const [ax, ay] = pontoLinha(L, L.len * G.u + (f.oy || 0) * 0.7, G.lat + (f.ox || 0) * 0.7);
  let r = null, md = 36;
  for (let y = Math.floor(ay) - 5; y <= ay + 6; y++) for (let x = Math.floor(ax) - 5; x <= ax + 6; x++) {
    if (noCampo(C, x, y) !== G.pega) continue;
    const d = (x - ax) * (x - ax) + (y - ay) * (y - ay); if (d < md) { md = d; r = [x, y]; }
  }
  return r;
}
