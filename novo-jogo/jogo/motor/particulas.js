// PARTICULAS: poeira dos passos, fumaca e faisca do tiro.

// ---------- particulas ----------
const parts = [];
function poeira(x, y, n, forca) {
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1 || 1)) - 0.5;
    parts.push({ x: x + a * 14, y: y - 1, vx: a * forca * 2 + (Math.random() - 0.5) * 10, vy: -12 - Math.random() * 18, vida: 0.35 + Math.random() * 0.15, v0: 0.5 });
  }
}
