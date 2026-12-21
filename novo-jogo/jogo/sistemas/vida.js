// VIDA: o que se mexe e faz barulho sozinho nos cenarios, e as coisas do AP que da pra tocar.
// Nada aqui muda o roteiro: e tudo enfeite. Depois do alerta (Cena 5) a noite la fora vira caos.
function vidaDaCena() {
  if (!cena.vida) cena.vida = { reacoes: {}, prox: {}, abajurApagado: false, heli: 0, tocadas: [] };
  return cena.vida;
}
function noiteDeCaos() { return !!(cena.ativa && cena.id === 'apartamento5' && cena.alerta); }
function reagindo(id) { const v = cena.vida; return v && v.reacoes[id] > 0 ? v.reacoes[id] : 0; }
function daVez(v, chave, min, max, dt) {   // true quando chegou a hora (intervalo sorteado)
  if (v.prox[chave] === undefined) v.prox[chave] = min * 0.5 + Math.random() * (max - min * 0.5);
  v.prox[chave] -= dt;
  if (v.prox[chave] > 0) return false;
  v.prox[chave] = min + Math.random() * (max - min);
  return true;
}
function passoVida(dt) {
  if (!cena.ativa || cena.fim) return;
  const v = vidaDaCena(), c = cena.def.cenario;
  for (const k in v.reacoes) { v.reacoes[k] -= dt; if (v.reacoes[k] <= 0) delete v.reacoes[k]; }
  v.heli = Math.max(0, v.heli - dt);
  if (c === 'apartamento') {
    if (daVez(v, 'pingo', 3.5, 8, dt)) tocarSom('vida_pingo');
    if (noiteDeCaos() && daVez(v, 'caos', 6, 13, dt)) {
      const lista = ['vida_sirene_longe', 'vida_helicoptero', 'tiro_fundo', 'vida_alarme_longe', 'latido_distante', 'grito_fora'];
      v.nCaos = (v.nCaos === undefined ? 0 : v.nCaos + 1);
      const qual = lista[v.nCaos % lista.length];
      tocarSom(qual, { volume: qual === 'grito_fora' ? 0.18 : 1 });
      if (qual === 'vida_helicoptero') v.heli = 7;
    }
  } else if (c === 'rua') {
    if (daVez(v, 'carro', 7, 15, dt)) { v.carro = { t: 0, lado: Math.random() < 0.5 ? 1 : -1, cor: ['#a83a3a', '#3a5a9a', '#4a7a5a', '#c8a050', '#6a6a7a'][Math.floor(Math.random() * 5)] }; tocarSom('vida_carro'); }
    if (v.carro) { v.carro.t += dt; if (v.carro.t > 3.2) v.carro = null; }
  }
}

// ---------- o predio em volta do apartamento (as janelas dos vizinhos) ----------
function vidaFachada(wx, wy, c, a, acesa) {
  const t = cena.t, caos = noiteDeCaos(), h = hash(c, a, 91);
  if (acesa) {
    if (hash(c, a, 92) < 0.55) {   // alguem passa na janela
      const vel = caos ? 26 : 7, ciclo = (t * vel + h * 300) % (caos ? 70 : 160);
      if (ciclo < 34) {
        const sx = Math.round(wx - 4 + ciclo), x0 = Math.max(wx + 6, sx), x1 = Math.min(wx + 30, sx + 8);
        if (x1 > x0) { px(ctx, x0, wy + 10, x1 - x0, 14, '#8a5a3a'); px(ctx, x0 + 1, wy + 6, Math.max(0, x1 - x0 - 2), 5, '#8a5a3a'); }
      }
    }
    if (hash(c, a, 93) < 0.3) { px(ctx, wx + 20, wy + 19, 8, 5, '#8a4a2a'); px(ctx, wx + 21, wy + 15, 2, 4, '#3a6a3a'); px(ctx, wx + 25, wy + 14, 2, 5, '#4a8a44'); }
  } else if (hash(c, a, 84) < 0.28) {   // TV ligada no escuro
    const f = Math.floor(t * 7 + h * 50), cor = caos && f % 9 < 4 ? '#c84a4a' : ['#5a7ad0', '#8ab0e8', '#4a5a9a'][Math.floor(hash(f, c, 94) * 3)];
    px(ctx, wx + 4, wy + 12, 8, 7, cor); luzPintar(wx + 4, wy + 12, 8, 7, '#ffffff'); luzPonto(wx + 8, wy + 16, 14, cor, 3, 1);
  } else if (caos && hash(c, a, 95) < 0.25 && Math.floor(t * 1.7 + h * 10) % 4 === 0) {   // uma luz acende e apaga, nervosa
    px(ctx, wx + 16, wy, 14, 24, '#e88a5a'); luzPintar(wx + 16, wy, 14, 24, '#ffffff');
  }
  if (hash(c, a, 83) < 0.3) {   // o ar-condicionado pinga
    const q = (t * 0.7 + h * 3) % 2.2; if (q < 0.6) px(ctx, wx + 39, wy + 19 + Math.round(q * q * 60), 1, 2, '#9ac8e8');
  }
}

// ---------- dentro do AP: desenhado depois dos moveis e antes da turma ----------
function vidaApartamento(ox, chaoY, oy, teto) {
  const t = cena.t, v = vidaDaCena();
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor);
  // vapor da panela (mais forte quando mexem nela)
  const forte = reagindo('panela') > 0, tampa = forte && Math.floor(t * 18) % 2;
  if (tampa) { r(263, 39, 10, 2, '#c05a50'); r(267, 41, 2, 2, '#2a2d33'); }
  ctx.save();
  for (let i = 0; i < (forte ? 7 : 3); i++) {
    const p = (t * (forte ? 0.9 : 0.45) + i / (forte ? 7 : 3)) % 1;
    ctx.globalAlpha = (1 - p) * (forte ? 0.7 : 0.4);
    r(Math.round(266 + Math.sin(t * 2 + i * 2.1) * 3 + (i % 3) - 1), Math.round(44 + p * (forte ? 24 : 16)), 2 + (p > 0.5 ? 1 : 0), 2, '#f4f4f0');
  }
  ctx.restore();
  // torneira: pinga; aberta, corre agua
  if (reagindo('pia')) { for (let y = 29; y < 37; y += 1) r(289 + (Math.floor(t * 20 + y) % 3 === 0 ? 1 : 0), y, 1, 1, '#9ac8e8'); r(286, 29, 9, 1, '#cfe6f2'); }
  else { const q = (t * 0.55) % 1; if (q < 0.25) r(289, Math.round(36 - q * q * 110), 1, 2, '#9ac8e8'); }
  // relogio: o ponteiro dos segundos anda
  const P = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]][Math.floor(t) % 8];
  px(ctx, ox + 247 + P[0], chaoY - 94 + P[1], 1, 1, '#c03a3a');
  // geladeira aberta: a porta de baixo abre e acende
  if (reagindo('geladeira')) {
    r(238, 51, 18, 49, '#f4fbff'); for (const y of [38, 24, 11]) r(238, y, 18, 1, '#b8ccd8');
    r(240, 50, 4, 11, '#3a2418'); r(241, 52, 2, 2, '#c0392b'); r(246, 45, 6, 6, '#5aa070'); r(240, 33, 7, 8, '#e8d8a0'); r(249, 31, 5, 6, '#c86a3a'); r(241, 20, 10, 8, '#d8d8d8'); r(243, 8, 8, 6, '#8ab050');
    r(256, 52, 6, 51, '#d8d8d2'); r(256, 52, 1, 51, '#ffffff'); r(257, 46, 1, 14, '#8a8a84');
    luzPintar(ox + 238, chaoY - 51, 24, 49, '#ffffff'); luzPonto(ox + 247, chaoY - 24, 46, '#dff0ff', 3, 0.8); brilhoPonto(ox + 247, chaoY - 28, 18, '#eaf6ff', 0.2, 3);
  }
  // descarga: a agua rodando no vaso
  if (reagindo('descarga')) { const f = Math.floor(t * 14); for (let k = 0; k < 4; k++) r(345 + (f + k * 2) % 8, 22 + k % 2, 2, 1, '#9ac8e8'); r(346, 33 + (f % 2), 6, 1, '#cfe6f2'); }
  // computador: o texto sobe na tela
  const alto = reagindo('pc') > 0;
  r(447, 44, 18, 11, alto ? '#1a3a2a' : '#16263e');
  for (let k = 0; k < 5; k++) { const n = Math.floor(t * (alto ? 9 : 1.6)) + k; r(449, 43 - k * 2, 3 + Math.floor(hash(n, 3, 96) * 12), 1, alto ? '#6ae08a' : (hash(n, 4, 96) < 0.2 ? '#c86a5a' : '#4a8ad0')); }
  if (Math.floor(t * 2) % 2) r(463, 35, 1, 1, '#ffffff');
  // a janela da sala: luzinhas da cidade, a barra da cortina balancando, um morcego
  for (let k = 0; k < 4; k++) { const n = Math.floor(t * 0.8 + k * 3.7); if (hash(n, k, 97) < 0.5) r(154 + Math.floor(hash(n, k, 98) * 40), 56 + Math.floor(hash(n, k, 99) * 10), 1, 1, '#ffe8a8'); }
  for (const [x, s] of [[144, 1], [198, -1]]) { const d = Math.round(Math.sin(t * 1.3 + x) * 1.5); r(x + d, 48, 6, 6, '#8a3a3a'); r(x + d + (s > 0 ? 2 : 3), 48, 1, 5, '#6a2a2a'); }
  const bat = reagindo('janela');
  if (bat) {
    const u = 1 - bat / 2.2, bx = 148 + u * 56, by = 76 + Math.sin(u * 9) * 6, asa = Math.floor(t * 12) % 2;
    if (bx > 151 && bx < 195) { r(Math.round(bx), Math.round(by), 3, 3, '#0c0a14'); r(Math.round(bx) - 3, Math.round(by) + (asa ? 1 : -1), 3, 2, '#0c0a14'); r(Math.round(bx) + 3, Math.round(by) + (asa ? 1 : -1), 3, 2, '#0c0a14'); }
  }
  // depois do alerta: giroflex vermelho e azul batendo nas janelas
  if (noiteDeCaos()) {
    const f = Math.floor(t * 3) % 2, cor = f ? '#ff4050' : '#4070ff';
    if (Math.sin(t * 0.5) > -0.2) {
      ctx.save(); ctx.globalAlpha = 0.35; r(150, 90, 48, 40, cor); r(441, 94, 30, 28, cor); ctx.restore();
      brilhoPonto(ox + 174, chaoY - 62, 34, cor, 0.16, 3); luzPonto(ox + 174, chaoY - 60, 56, cor, 3, 0.9);
    }
  }
  if (v.heli > 0) {   // o farol do helicoptero varre o quarto e a sala
    const u = 1 - v.heli / 7, hx = 520 - u * 460;
    for (const [jx, larg, base] of [[441, 30, 94], [150, 48, 90]]) {
      const d = Math.abs(hx - (jx + larg / 2)); if (d > 90) continue;
      const forca = 1 - d / 90, desvio = Math.round((jx + larg / 2 - hx) * 0.6);
      brilhoFeixe(ox + jx, chaoY - base, larg, base, desvio, '#e8f0ff', 0.16 * forca, 3); luzFeixe(ox + jx, chaoY - base, larg, base, desvio, '#c8d4f0', 3);
    }
  }
  if (v.abajurApagado) { r(368, 45, 6, 6, '#6a5a48'); }
  // cintilar de dica: mostra que da pra tocar
  const A = ALVOS_TOQUE[Math.floor(t / 4.5) % ALVOS_TOQUE.length], q = (t % 4.5);
  if (q < 0.7 && !(typeof lutaAtiva === 'function' && lutaAtiva())) {
    const x = Math.round((A.x0 + A.x1) / 2) + 4, y = A.h1 - 3, s = q < 0.2 || q > 0.5 ? 1 : 2;
    r(x, y + s, 1, s * 2 + 1, '#fff8d8'); r(x - s, y, s * 2 + 1, 1, '#fff8d8'); luzPintar(ox + x - s, chaoY - y - s, s * 2 + 1, s * 2 + 1, '#ffffff');
  }
}
// na frente da turma: a mariposa na lampada da sala
function vidaApartamentoFrente(ox, chaoY, oy, teto) {
  const t = cena.t, aceso = !cena.luzes.teto || cena.luzes.teto.v > 0.5;
  if (!aceso) return;
  const agitada = reagindo('lampada') > 0, k = agitada ? 3 : 1;
  const mx = ox + 112 + Math.round(Math.sin(t * 2.3 * k) * (agitada ? 24 : 13) + Math.sin(t * 5.9) * 3);
  const my = oy + teto + 14 + Math.round(Math.cos(t * 3.1 * k) * (agitada ? 12 : 6) + Math.sin(t * 7.3) * 2);
  px(ctx, mx, my, 1, 1, '#4a3a2a');
  const asa = Math.floor(t * 16) % 2; px(ctx, mx - 1, my - asa, 1, 1, '#e8dcc0'); px(ctx, mx + 1, my - asa, 1, 1, '#e8dcc0');
  if (agitada && Math.floor(t * 20) % 3 === 0) { px(ctx, ox + 106, oy + teto + 8, 13, 5, '#8a7a58'); }   // a lampada pisca
}

// ---------- a rua: um carro passando de vez em quando ----------
function vidaRua(estrada, meioFio) {
  const C = cena.vida && cena.vida.carro; if (!C) return;
  const u = C.t / 3.2, x = Math.round(C.lado > 0 ? -100 + u * (vistaL + 200) : vistaL + 100 - u * (vistaL + 200)), y = meioFio - 6, f = C.lado;
  const r = (dx, dy, w, h, cor) => px(ctx, f > 0 ? x + dx : x - dx - w, y + dy, w, h, cor);
  r(-40, -19, 80, 15, C.cor); r(-22, -32, 44, 14, C.cor); r(-18, -29, 17, 10, '#2a3450'); r(3, -29, 17, 10, '#2a3450'); r(-18, -29, 17, 2, '#4a5a80'); r(3, -29, 17, 2, '#4a5a80');
  r(-40, -19, 80, 1, '#ffffff33'); r(-40, -7, 80, 3, '#1a1620'); r(-4, -16, 5, 2, '#d8d8d8');
  for (const dx of [-30, 17]) { r(dx - 1, -11, 15, 15, '#1a1620'); r(dx, -10, 13, 13, '#0c0a12'); r(dx + 4, -6, 5, 5, '#8a8a94'); }
  r(37, -15, 4, 5, '#fff6c0'); r(-41, -15, 3, 5, '#ff4040');
  const fx = f > 0 ? x + 41 : x - 41 - 52;
  luzPintar(f > 0 ? x + 37 : x - 41, y - 15, 4, 5, '#ffffff'); luzFeixe(fx, y - 15, 52, 17, 0, '#d8c890', 3); brilhoPonto(x + f * 40, y - 13, 10, '#fff6c0', 0.4, 3);
}

// ---------- tocar nas coisas do AP ----------
// x e altura medidos no mundo do apartamento (x do roteiro; altura a partir do chao)
const ALVOS_TOQUE = [
  { id: 'panela', x0: 259, x1: 282, h0: 24, h1: 56, som: 'vida_panela', dur: 1.6 },
  { id: 'geladeira', x0: 236, x1: 258, h0: 2, h1: 80, som: 'vida_geladeira', dur: 2.2 },
  { id: 'pia', x0: 283, x1: 313, h0: 20, h1: 50, som: 'vida_agua', dur: 1.8 },
  { id: 'descarga', x0: 342, x1: 358, h0: 6, h1: 40, som: 'vida_descarga', dur: 3.2 },
  { id: 'abajur', x0: 362, x1: 382, h0: 30, h1: 54, som: 'interruptor', dur: 0.2 },
  { id: 'pc', x0: 442, x1: 470, h0: 26, h1: 54, som: 'vida_bip', dur: 2.5 },
  { id: 'janela', x0: 146, x1: 202, h0: 50, h1: 92, som: 'vida_asa', dur: 2.2 },
  { id: 'lampada', x0: 98, x1: 126, h0: 82, h1: 108, som: 'interruptor', dur: 1.5 }
];
function tocarNoMundo(x, alt) {   // true = reagiu (e o toque nao avanca a fala)
  if (!cena.ativa || cena.def.cenario !== 'apartamento' || cena.fim) return false;
  if ((typeof lutaAtiva === 'function' && lutaAtiva()) || (cena.zoom && cena.zoom.v > 0.01)) return false;
  for (const k in cena.atores) { const a = cena.atores[k]; if (!a.oculto && Math.abs(a.x - x) < 20 && alt < 66) return false; }   // a turma na frente: o toque e da conversa
  const A = ALVOS_TOQUE.find(o => x >= o.x0 && x <= o.x1 && alt >= o.h0 && alt <= o.h1);
  if (!A) return false;
  const v = vidaDaCena(); v.tocadas.push(A.id); if (v.tocadas.length > 8) v.tocadas.shift();
  v.reacoes[A.id] = A.dur;
  if (A.id === 'abajur') v.abajurApagado = !v.abajurApagado;
  tocarSom(A.som);
  return true;
}
function tocarNoCenario(ev) {
  const o = cena.vidaOrigem; if (!o || !cena.ativa) return false;
  const b = tela.getBoundingClientRect(), k = tela.width / b.width / escala;
  return tocarNoMundo((ev.clientX - b.left) * k - o.ox, o.chaoY - (ev.clientY - b.top) * k);
}
