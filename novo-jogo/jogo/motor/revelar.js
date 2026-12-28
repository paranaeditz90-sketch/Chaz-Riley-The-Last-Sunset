// REVELACAO: a ultima conta de cada ponto dos dois desenhistas em 3D (sistemas/cutscene8b.js e sistemas/palco.js): vinheta,
// cor (cinza ou quente), a camera torta e o granulado em 26 tons. Era um quarto do tempo do quadro por causa de 3 raizes por
// ponto; agora o tom sai de uma tabela. O resultado e IGUAL, ponto por ponto: a tabela diz o tom de cada fatia de brilho e,
// na fatia onde o tom muda no meio, faz a conta de verdade (cerca de 1 ponto em 50).
const REV_TONS = 26, REV_FATIAS = 4096, REV_MUDA = 2;   // REV_MUDA: 2 nunca sai como tom, entao marca "faz a conta"
const REV_DIT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) / REV_TONS);
function revTom(x, d) { const v = ((Math.sqrt(x) + d) * REV_TONS + 0.5 | 0) / REV_TONS, q = v * v; return (q > 1 ? 1 : q) * 255 | 0; }   // x de 0 a 1 (negativo pequeno: da 0)
let revTab = null;
function revTabela() {
  revTab = new Uint8Array(16 * (REV_FATIAS + 1));
  for (let c = 0, i = 0; c < 16; c++) { const d = REV_DIT[c]; for (let k = 0; k <= REV_FATIAS; k++, i++) { const a = revTom(k / REV_FATIAS, d); revTab[i] = k === REV_FATIAS || a === revTom((k + 1) / REV_FATIAS, d) ? a : REV_MUDA; } }
  return revTab;
}
const revX = new Float64Array(4096), revC = new Float64Array(4096), revS = new Float64Array(4096);
// saida: Uint32Array do ImageData. R, G, B: o quadro em luz. o: {W, H, BAR, claro, cor, quente, rol, fator, amarelo}
// amarelo: o contorno da 8B (vermelho estourado sem azul) sai sempre do mesmo amarelo, sem vinheta
function revelar(saida, R, G, B, o) {
  const T = revTab || revTabela(), W = o.W, H = o.H, BAR = o.BAR, claro = o.claro, cor = o.cor, qr = (o.quente || 0) * 0.05, qg = (o.quente || 0) * 0.022, rol = o.rol, fator = o.fator || 1, amarelo = !!o.amarelo, passo = REV_FATIAS + 1;
  const forca = 1.15 + (1 - cor) * 0.5, reta = !rol && cor === 1 && !qr && !qg, rc = Math.cos(rol), rs = Math.sin(rol), rz = 1 / (1 + Math.abs(rol) * 0.62), mW = W / 2, mH = H / 2;
  for (let x = 0; x < W; x++) { const v = x / W - 0.5, X = (x - mW) * rz; revX[x] = v * v * 1.5; revC[x] = X * rc; revS[x] = X * rs; }
  saida.fill(0xff000000, 0, BAR * W); saida.fill(0xff000000, (H - BAR) * W, H * W);
  for (let y = BAR; y < H - BAR; y++) {
    const v = y / H - 0.5, vy = v * v * 1.3, l = (y & 3) * 4, Y = (y - mH) * rz, Ys = Y * rs, Yc = Y * rc;
    let i = y * W;
    if (reta) for (let x = 0; x < W; x++, i++) {
      let r = R[i], q = G[i], b = B[i]; if (amarelo && r > 1.05 && b < 0.15) { saida[i] = 0xff22c8ff; continue; }
      const vg = (1 - (revX[x] + vy) * forca) * claro, c = l + (x & 3), t = c * passo;
      r = r * vg * fator; q = q * vg * fator; b = b * vg * fator;
      let a = r * REV_FATIAS | 0, e = q * REV_FATIAS | 0, z = b * REV_FATIAS | 0;
      if (a >>> 0 > REV_FATIAS) a = a < 0 ? 0 : REV_FATIAS; if (e >>> 0 > REV_FATIAS) e = e < 0 ? 0 : REV_FATIAS; if (z >>> 0 > REV_FATIAS) z = z < 0 ? 0 : REV_FATIAS;   // passou do branco, ou ficou negativo
      a = T[t + a]; e = T[t + e]; z = T[t + z];
      if (a === REV_MUDA) a = revTom(r, REV_DIT[c]); if (e === REV_MUDA) e = revTom(q, REV_DIT[c]); if (z === REV_MUDA) z = revTom(b, REV_DIT[c]);
      saida[i] = 0xff000000 | z << 16 | e << 8 | a;
    } else for (let x = 0; x < W; x++, i++) {
      let j = i; if (rol) { let u = revC[x] + Ys + mW | 0, w = Yc - revS[x] + mH | 0; u = u < 0 ? 0 : u > W - 1 ? W - 1 : u; w = w < 0 ? 0 : w > H - 1 ? H - 1 : w; j = w * W + u; }
      let r = R[j], q = G[j], b = B[j]; if (amarelo && r > 1.05 && b < 0.15) { saida[i] = 0xff22c8ff; continue; }
      const m = r * 0.35 + q * 0.45 + b * 0.2, vg = (1 - (revX[x] + vy) * forca) * claro, c = l + (x & 3), t = c * passo;
      r = (m * 0.84 + (r - m * 0.84) * cor + qr) * vg * fator; q = (m * 0.96 + (q - m * 0.96) * cor + qg) * vg * fator; b = (m * 1.34 + (b - m * 1.34) * cor) * vg * fator;
      let a = r * REV_FATIAS | 0, e = q * REV_FATIAS | 0, z = b * REV_FATIAS | 0;
      if (a >>> 0 > REV_FATIAS) a = a < 0 ? 0 : REV_FATIAS; if (e >>> 0 > REV_FATIAS) e = e < 0 ? 0 : REV_FATIAS; if (z >>> 0 > REV_FATIAS) z = z < 0 ? 0 : REV_FATIAS;   // passou do branco, ou ficou negativo
      a = T[t + a]; e = T[t + e]; z = T[t + z];
      if (a === REV_MUDA) a = revTom(r, REV_DIT[c]); if (e === REV_MUDA) e = revTom(q, REV_DIT[c]); if (z === REV_MUDA) z = revTom(b, REV_DIT[c]);
      saida[i] = 0xff000000 | z << 16 | e << 8 | a;
    }
  }
}
