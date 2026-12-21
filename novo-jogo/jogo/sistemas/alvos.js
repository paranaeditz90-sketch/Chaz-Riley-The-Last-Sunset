// ALVOS: placas e lata do campo de tiro (levar dano, cair, voltar) e o desenho deles.
// Onde ficam: dados/fase_teste.json (alvos).

// placa: leva dano e cai, volta depois de 3 s | lata: voa quando acerta
const alvos = DADOS.fase.alvos.map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo, x: a.col * T + a.dx, y: a.chao * T + a.dy, w: a.w, h: a.h }));
const PLACA_TIRO = DADOS.fase.placaLinhaDeTiro;

for (const a of alvos) Object.assign(a, { x0: a.x, y0: a.y, vida: a.tipo === 'lata' ? 1 : 10, vidaMax: a.tipo === 'lata' ? 1 : 10, caido: false, tCaido: 0, treme: 0, furos: [], acertos: 0, derrubado: 0, vx: 0, vy: 0, girando: 0 });
function acertou(a, c) {
  const reg = c.tiro;
  reg.acertos++; reg.alvos[a.id] = (reg.alvos[a.id] || 0) + 1;
  if (!reg.corpo) totalTiros.chumbosAcertaram++;
  a.acertos++;
  const dano = danoDoChumbo(c);
  if (a.tipo === 'lata') {
    a.vx = Math.sign(c.vx) * (60 + Math.random() * 40); a.vy = -150 - Math.random() * 40; a.girando = 1;
    if (!a.caido) { a.caido = true; a.tCaido = 0; a.derrubado++; evento('derrubou', { alvo: a.id }); }
    som('lata');
    return;
  }
  a.furos.push([Math.round(c.x - a.x), Math.round(c.y - a.y)]); if (a.furos.length > 14) a.furos.shift();
  a.treme = 0.18;
  a.vida -= dano;
  som('acerto_alvo', { alvo: a.id });
  parts.push({ x: c.x, y: c.y, vx: Math.sign(c.vx) * 12, vy: -12, vida: 0.3, cor: '#c9a46a', s: 1 });
  if (a.vida <= 0 && !a.caido) { a.caido = true; a.tCaido = 0; a.derrubado++; evento('derrubou', { alvo: a.id }); som('alvo_caiu', { alvo: a.id }); }
}
function passoAlvos(dt) {
  for (const a of alvos) {
    a.treme = Math.max(0, a.treme - dt);
    if (!a.caido) continue;
    a.tCaido += dt;
    if (a.tipo === 'lata') {
      a.vy += 500 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
      const ty = Math.floor((a.y + a.h) / T), tx = Math.floor((a.x + a.w / 2) / T);
      if (a.vy > 0 && tx >= 0 && tx < COLS && ty >= 0 && ty < LINS && mapa[ty][tx]) { a.y = ty * T - a.h; a.vy *= -0.3; a.vx *= 0.6; if (Math.abs(a.vy) < 20) { a.vy = 0; a.girando = 0; } }
      if (a.tCaido > 4) { a.caido = false; a.x = a.x0; a.y = a.y0; a.vx = a.vy = 0; a.girando = 0; }
    } else if (a.tCaido > 3) { a.caido = false; a.vida = a.vidaMax; a.furos = []; }
  }
}

function desenharAlvos(cx, cy) {
  // placa de linha de tiro
  const lx = PLACA_TIRO.col * T - cx, ly = PLACA_TIRO.chao * T - cy;
  px(ctx, lx + 6, ly - 14, 2, 14, '#5a3b25'); px(ctx, lx, ly - 20, 14, 8, '#8d6545'); px(ctx, lx, ly - 20, 14, 1, '#a57a55'); px(ctx, lx + 2, ly - 17, 10, 2, '#f3ead8');
  for (const a of alvos) {
    if (a.tipo === 'lata') {
      const x = Math.round(a.x - cx), y = Math.round(a.y - cy);
      if (a.girando && Math.floor(tempo * 20) % 2) { px(ctx, x - 1, y + 1, 6, 4, '#9aa0a8'); px(ctx, x - 1, y + 1, 1, 4, '#c8453a'); }
      else { px(ctx, x, y, 4, 6, '#9aa0a8'); px(ctx, x, y + 2, 4, 2, '#c8453a'); px(ctx, x, y, 4, 1, '#d7dbe0'); }
      continue;
    }
    const sx = a.treme > 0 ? (Math.floor(tempo * 60) % 2 ? 1 : -1) : 0;
    const x = Math.round(a.x - cx) + sx, y = Math.round(a.y - cy);
    const chao = Math.round(a.y0 + 26 - cy);
    px(ctx, Math.round(a.x0 - cx) + 5, y + 16, 2, chao - y - 16, '#5a3b25');   // poste
    if (a.caido) { px(ctx, x - 4, chao - 4, 20, 4, '#d8c8a8'); px(ctx, x - 4, chao - 4, 20, 1, '#f0e4c8'); px(ctx, x + 4, chao - 3, 4, 2, '#c8453a'); continue; }
    px(ctx, x, y, a.w, a.h, '#2a1d16');
    px(ctx, x + 1, y + 1, a.w - 2, a.h - 2, '#f0e4c8');
    px(ctx, x + 3, y + 5, 6, 8, '#c8453a'); px(ctx, x + 4, y + 7, 4, 4, '#f0e4c8'); px(ctx, x + 5, y + 8, 2, 2, '#c8453a');
    for (const [fx, fy] of a.furos) px(ctx, x + fx, y + fy, 1, 1, '#2a1d16');
    if (a.treme > 0.1) px(ctx, x, y, a.w, a.h, 'rgba(255,255,255,.45)');
  }
}
