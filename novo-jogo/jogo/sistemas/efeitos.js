// EFEITOS nos inimigos: o acerto, o aviso antes do ataque, a marca de cada variante e o golpe que pegou em voce.
// Nao mexe em regra nenhuma: le o estado dos zumbis e os eventos a cada quadro (e o ponto do impacto, por efeitoAcerto).
// Tudo e quadradinho (px), sem suavizar, no mesmo pixel do resto.

const fx = [];                    // { tipo, x, y, vx, vy, g, t, dura, ... } em coordenadas do mundo
const fxZumbi = new WeakMap();    // zumbi -> o que se viu dele no quadro anterior
const fxEventos = new WeakSet();  // eventos ja mostrados
const FX_AVISA = { preparando: 1, vomitando: 1, atirando: 1, bote: 1 };

function fxNovo(o) {
  fx.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0 }, o));
  if (fx.length > 240) fx.splice(0, fx.length - 240);
}
function fxSalpico(x, y, n, cores, vel, dir, g, tam) {
  for (let i = 0; i < n; i++) {
    const a = (Math.random() - 0.5) * 2.2, v = vel * (0.4 + Math.random() * 0.8);
    fxNovo({ tipo: 'p', x, y, vx: Math.cos(a) * v * (dir || (i % 2 ? 1 : -1)), vy: Math.sin(a) * v - vel * 0.25, g, dura: 0.18 + Math.random() * 0.22, cor: cores[i % cores.length], tam: tam || 1 });
  }
}
// o chumbo (ou a arma na mao) acertou: estrela no ponto do impacto. A serrada solta varios chumbos juntos: uma estrela so
function efeitoAcerto(z, c, parte) {
  const dir = Math.sign(c.vx) || 1, cabeca = parte === 'cabeca';
  if (fx.some(f => f.tipo === 'estrela' && f.t < 0.05 && Math.abs(f.x - c.x) < 9 && Math.abs(f.y - c.y) < 9)) return;
  fxNovo({ tipo: 'estrela', x: c.x, y: c.y, dura: cabeca ? 0.18 : 0.12, r: cabeca ? 9 : 6 });
  fxSalpico(c.x, c.y, cabeca ? 10 : 5, ['#c42a30', '#8a1015', '#5f7048'], cabeca ? 150 : 100, dir, 380, 2);
}
function fxAlturaCabeca(z) { return z.y + z.h - (z.rasteja ? 24 : 62); }

function fxDoZumbi(z, dt) {
  let m = fxZumbi.get(z);
  if (!m) { m = { estado: z.estado, tic: Math.random() }; fxZumbi.set(z, m); }
  const antes = m.estado; m.estado = z.estado;
  const x = centro(z), pe = z.y + z.h, olha = z.olha || 1;
  if (z.estado === 'morto') { if (antes !== 'morto') m.cai = 0.3; if (m.cai > 0) { m.cai -= dt; if (m.cai <= 0) poeira(x, pe, 9, 34); } return; }
  // te viu: "!" amarelo. Vai atacar: "!" vermelho piscando, o tempo do preparo
  const viu = z.alerta > 0 && !(m.alerta > 0); m.alerta = z.alerta;
  if (viu) fxNovo({ tipo: 'aviso', z, x, y: 0, dura: 0.7, cor: '#ffd23a' });
  if (FX_AVISA[z.estado] && antes !== z.estado) for (let i = fx.length - 1; i >= 0; i--) if (fx[i].tipo === 'aviso' && fx[i].z === z) fx.splice(i, 1);   // um aviso so por vez
  if (FX_AVISA[z.estado] && antes !== z.estado) fxNovo({ tipo: 'aviso', z, x, y: 0, dura: Math.max(0.45, (z.preparo || 0) + 0.1), cor: '#ff3b30', pisca: true, grande: true });
  if (z.estado === 'atordoado' && antes !== 'atordoado') m.gira = 0;
  if (z.estado === 'atordoado') { m.gira = (m.gira || 0) + dt; }
  m.tic -= dt;
  const t = z.tipo;
  if (t === 'vomitador') {
    const prep = z.estado === 'vomitando';
    if (m.tic <= 0) { m.tic = prep ? 0.05 : 0.3; fxNovo({ tipo: 'p', x: x + olha * 13 + Math.random() * 6 - 3, y: pe - 28, vx: olha * (prep ? 14 : 3), vy: prep ? -20 - Math.random() * 25 : 8, g: prep ? -10 : 160, dura: prep ? 0.45 : 0.4, cor: Math.random() < 0.5 ? '#9ccc3c' : '#6f9a22', tam: prep ? 3 : 2 }); }
  } else if (t === 'incendiario' && z.temMolotov) {
    const mx = x + olha * 17, my = pe - (z.estado === 'atirando' ? 36 : 22);
    if (m.tic <= 0) { m.tic = z.estado === 'atirando' ? 0.04 : 0.12; fxNovo({ tipo: 'p', x: mx + Math.random() * 4 - 2, y: my - 6, vx: Math.random() * 12 - 6, vy: -22 - Math.random() * 22, g: -20, dura: 0.5, cor: ['#ffdf6a', '#ff9a20', '#e8501c'][Math.floor(Math.random() * 3)], tam: 2 }); }
    m.luz = [mx, my - 2];
  } else if (t === 'sapador') {
    const prep = z.estado === 'preparando';
    if (m.tic <= 0 || (prep && antes !== 'preparando')) { m.tic = prep ? 0.18 : 1.6 + Math.random(); fxNovo({ tipo: 'brilho', x: x + olha * (prep ? 10 : 6), y: pe - (prep ? 46 : 55), dura: 0.22 }); }
  } else if (t === 'corredor') {
    if (m.tic <= 0 && Math.abs(z.vx) > 30) { m.tic = 0.07; fxSalpico(x - Math.sign(z.vx) * 10, pe - 3, 3, ['#d8c4a0', '#a8906c', '#8a7458'], 55, -Math.sign(z.vx), 60, 3); }
  }
  if (!z.temMolotov) m.luz = null;
}
// o golpe do inimigo que pegou: riscos de garra, mordida ou o arco do machado em cima de quem levou
function fxDosEventos() {
  for (const ev of eventos) {
    if (fxEventos.has(ev)) continue;
    fxEventos.add(ev);
    if (tempo - ev.t > 0.5) continue;
    const tipo = { zumbi_arranhou: 'garras', zumbi_mordeu: 'dentes', zumbi_machadada: 'arco' }[ev.tipo];
    if (!tipo) continue;
    const p = pers.find(q => q.id === ev.quem) || pers[atual];
    fxNovo({ tipo, alvo: p, x: 0, y: 0, dura: tipo === 'dentes' ? 0.4 : 0.28 });
    fxSalpico(p.x + p.w / 2, p.y + p.h - 26, 7, ['#c42a30', '#ff6a5a'], 110, 0, 300, 2);
  }
}
function fxDosPerigos(dt) {
  for (const f of perigos.fogos) {
    f.fxTic = (f.fxTic || 0) - dt;
    if (f.fxTic <= 0 && f.t < f.dura - 0.6) { f.fxTic = 0.07; fxNovo({ tipo: 'p', x: f.x + Math.random() * 36 - 18, y: f.y - 8, vx: Math.random() * 16 - 8, vy: -30 - Math.random() * 35, g: -15, dura: 0.55 + Math.random() * 0.3, cor: Math.random() < 0.6 ? '#ff9a20' : '#ffdf6a', tam: Math.random() < 0.3 ? 3 : 2 }); }
  }
  for (const q of perigos.pocas) {
    q.fxTic = (q.fxTic || Math.random()) - dt;
    if (q.fxTic <= 0) { q.fxTic = 0.35 + Math.random() * 0.4; fxNovo({ tipo: 'p', x: q.x + Math.random() * 18 - 9, y: q.y - 2, vy: -14, dura: 0.3, cor: '#b6e04a', tam: 2 }); }
  }
}
function passoEfeitos(dt) {
  for (const z of zumbis) fxDoZumbi(z, dt);
  fxDosEventos();
  fxDosPerigos(dt);
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt;
    if (f.t >= f.dura) { fx.splice(i, 1); continue; }
    f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt;
  }
}

// um quadradinho com contorno escuro, pra ler em cima de qualquer fundo
function fxPonto(x, y, w, h, cor) { px(ctx, x - 1, y - 1, w + 2, h + 2, '#140d14'); px(ctx, x, y, w, h, cor); }
function desenharEfeitos(cx, cy) {
  for (const z of zumbis) {
    const m = fxZumbi.get(z); if (!m || z.estado === 'morto') continue;
    if (m.luz) {   // o pavio aceso ilumina em volta
      const x = fino(m.luz[0] - cx), y = fino(m.luz[1] - cy), treme = 0.04 * Math.sin(tempo * 23);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [r, a] of [[15, 0.06], [10, 0.09], [5, 0.16]]) { ctx.globalAlpha = a + treme; px(ctx, x - r, y - r + 3, r * 2, r * 2 - 6, '#ff8a1c'); px(ctx, x - r + 3, y - r, r * 2 - 6, r * 2, '#ff8a1c'); }
      ctx.restore();
    }
    if (z.estado === 'atordoado' && !z.rasteja) {   // tonto: tres estrelinhas rodando na cabeca (e a hora de ir pra cima)
      const x = centro(z) - cx, y = fxAlturaCabeca(z) - cy + 2;
      for (let k = 0; k < 3; k++) { const a = (m.gira || 0) * 7 + k * 2.09; const sx = fino(x + Math.cos(a) * 13), sy = fino(y + Math.sin(a) * 4); fxPonto(sx - 3, sy, 7, 1, '#ffe680'); fxPonto(sx, sy - 3, 1, 7, '#ffe680'); px(ctx, sx - 1, sy - 1, 3, 3, '#ffffff'); }
    }
  }
  for (const f of fx) {
    const k = f.t / f.dura;
    if (f.tipo === 'p') { const s = k > 0.7 ? Math.max(1, f.tam - 1) : f.tam; px(ctx, fino(f.x - cx), fino(f.y - cy), s, s, f.cor); continue; }
    if (f.tipo === 'estrela') {
      const x = fino(f.x - cx), y = fino(f.y - cy), r = Math.max(2, Math.round(f.r * (0.6 + k * 0.7))), cor = k < 0.4 ? '#ffffff' : '#ffd23a';
      fxPonto(x - r, y - 1, r * 2, 2, cor); fxPonto(x - 1, y - r, 2, r * 2, cor);
      for (let d = 2; d < r * 0.7; d += 2) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) px(ctx, x + sx * d - 1, y + sy * d - 1, 2, 2, cor);
      if (k < 0.5) px(ctx, x - 2, y - 2, 4, 4, '#ffffff');
      continue;
    }
    if (f.tipo === 'brilho') {
      const x = fino(f.x - cx), y = fino(f.y - cy), r = Math.round(5 * Math.sin(Math.PI * k)) + 1;
      px(ctx, x - r, y, r * 2 + 1, 1, '#fff6c8'); px(ctx, x, y - r, 1, r * 2 + 1, '#fff6c8'); px(ctx, x - 1, y - 1, 3, 3, '#ffffff');
      continue;
    }
    if (f.tipo === 'aviso') {
      if (f.z.estado === 'morto' || (f.pisca && !FX_AVISA[f.z.estado])) { f.t = f.dura; continue; }   // morreu ou levou tiro: o ataque foi cortado
      if (f.pisca && Math.floor(f.t * 9) % 2) continue;
      const sobe = k < 0.15 ? (0.15 - k) * 30 : 0, x = fino(centro(f.z) - cx), y = fino(fxAlturaCabeca(f.z) - cy - 8 + sobe), w = f.grande ? 4 : 3, h = f.grande ? 10 : 7;
      fxPonto(x - (w >> 1), y - h, w, h - 1, f.cor); fxPonto(x - (w >> 1), y + 2, w, 3, f.cor);
      continue;
    }
    const p = f.alvo, x = fino(p.x + p.w / 2 - cx), y = fino(p.y + p.h - 28 - cy);
    if (f.tipo === 'garras') {   // tres riscos descendo
      const n = Math.min(16, Math.round(k * 34));
      for (let r = -1; r <= 1; r++) for (let i = 0; i < n; i++) px(ctx, x + r * 7 + 7 - i, y - 9 + i + r * 2, 3, 2, i > n - 4 ? '#ffffff' : '#ff4438');
    } else if (f.tipo === 'dentes') {   // as duas arcadas fechando
      const abre = Math.max(0, Math.round(13 * (1 - k * 2.4)));
      for (const borda of [1, 0]) for (let i = -3; i <= 3; i++) {   // primeiro todo o contorno, depois o dente por cima
        const curva = Math.abs(i) * Math.abs(i) * 0.5, alto = Math.abs(i) === 2 ? 7 : 5;
        for (let l = 0; l < alto; l++) {   // presa: larga na gengiva, ponta fina
          const larg = l < 2 ? 3 : l < alto - 1 ? 2 : 1, tx = x + i * 4 - (larg >> 1);
          for (const ty of [Math.round(y - 3 - abre - alto + curva) + l, Math.round(y + 3 + abre - curva) + alto - 1 - l])
            if (borda) px(ctx, tx - 1, ty - 1, larg + 2, 3, '#140d14'); else px(ctx, tx, ty, larg, 1, '#f4ecd8');
        }
      }
    } else if (f.tipo === 'arco') {   // o corte do machado
      const ate = Math.min(1, k * 2.2);
      for (let a = -1.3; a <= -1.3 + 2.6 * ate; a += 0.11) px(ctx, x + Math.round(Math.cos(a) * 20) - 1, y + Math.round(Math.sin(a) * 22) - 1, 3, 3, k < 0.45 ? '#ffffff' : '#ffb03a');
    }
  }
}
