// CENA 3 (Parte 3 do roteiro do LM): o apartamento de novo, agora com TV, cafe na mao e a Rilley saindo.
//   - TV do apartamento: movel + aparelho + tela (desligada, chuvisco ao ligar, "canal" qualquer, abertura provisoria) e a luz dela no comodo
//   - caneca na mao da Rilley (bebendo cafe, com fumaca)
//   - botao "Cena 3" da tela de teste
// Nada aqui e arte final: TV e caneca sao objetos desenhados em codigo. A abertura do "Chaves" e UM PLACEHOLDER
// (ceu, nuvem e uma bola pulando, sem personagem nem logo) e o som dela e um jingle generico NOSSO: nada do audio original
// (e protegido por direito autoral). Quando o LM decidir como mostrar a abertura, e so trocar aqui.

const TV_PADRAO = { x: 96 };   // meio do movel da TV (px do apartamento); o sofa fica em 124..188
const TV_LIGANDO_SEG = 0.55;   // chuvisco logo que liga, depois vira o "canal"

// estado da TV (nasce junto com a cena e some com ela, como o cena.c2)
function tvEstado() {
  if (!cena.tv) cena.tv = { modo: 'desligada', t: 0, v: 0, desde: 0 };
  return cena.tv;
}
function tvMudar(modo) {
  const T = tvEstado(); T.modo = modo; T.t = 0; T.desde = cena.t;
  evento('cena_tv', { cena: cena.id, modo });
}

const btCena3 = document.getElementById('btCena3');
if (btCena3) btCena3.addEventListener('click', ev => { ev.preventDefault(); comecarCena('apartamento3'); });

// ---------- acoes do roteiro ----------
// tv {estado: ligar | abertura | jornal | desligar, seg, mudo, instante}   ·   caneca {quem, estado: pegar | largar}
function acaoCena3(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem];
  if (a === 'tv') {
    if (p.estado === 'ligar') { tvMudar('ligando'); som('tv_liga'); }
    else if (p.estado === 'abertura') { tvMudar('abertura'); if (!p.mudo) som('tv_abertura'); if (p.instante) tvEstado().v = 1; }   // mudo: o seriado ja estava passando; instante: ja nasce ligada
    else if (p.estado === 'jornal' && p.instante) { tvMudar('jornal'); tvEstado().t = 9; tvEstado().v = 1; cena.jornal = { tela: 'vivo', t0: -9, corte: false }; }   // o plantao ja estava passando
    else if (p.estado === 'jornal') { tvMudar('jornal'); som('tv_corta'); jornalIniciar('vinheta', false); }   // corta o programa e entra o plantao
    else if (p.estado === 'desligar') { tvMudar('desligada'); som('tv_desliga'); }
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return true; }
    proximoPasso(); return true;
  }
  if (a === 'caneca' && at) {
    at.caneca = p.estado !== 'largar'; at.tCaneca = 0;
    if (at.caneca) som('caneca_pega', { quem: p.quem });
    proximoPasso(); return true;
  }
  return false;
}

function passoCena3(dt) {
  const T = cena.tv; if (!T) return;
  T.t += dt;
  if (T.modo === 'ligando' && T.t >= TV_LIGANDO_SEG) { T.modo = 'canal'; T.t = 0; T.desde = cena.t; }
  const alvo = T.modo === 'desligada' ? 0 : 1;
  T.v += (alvo - T.v) * Math.min(1, dt * (alvo ? 14 : 9));   // a luz sobe rapido e apaga devagar
  if (T.v < 0.01 && !alvo) T.v = 0;
  for (const k in cena.atores) { const at = cena.atores[k]; if (at.caneca) at.tCaneca = (at.tCaneca || 0) + dt; }
}

// ---------- TV ----------
// movel baixo + aparelho. x do meio = cfg.x. A tela acesa "pinta luz" no comodo e brilha (a luz so vale dentro do comodo).
function desenharTV(ox, chaoY, cfg) {
  cfg = cfg || TV_PADRAO;
  const T = cena.tv || { modo: 'desligada', t: 0, v: 0 };
  const x0 = ox + (cfg.x !== undefined ? cfg.x : TV_PADRAO.x) - 15;
  // movel: tampo, duas gavetas, pes
  px(ctx, x0 - 1, chaoY - 13, 32, 2, '#a67c52'); px(ctx, x0 - 1, chaoY - 13, 32, 1, '#c29a6a');
  px(ctx, x0, chaoY - 11, 30, 9, '#7a5a3a'); px(ctx, x0 + 1, chaoY - 10, 13, 7, '#6a4a2e'); px(ctx, x0 + 16, chaoY - 10, 13, 7, '#6a4a2e');
  px(ctx, x0 + 6, chaoY - 7, 2, 1, '#d8c27a'); px(ctx, x0 + 21, chaoY - 7, 2, 1, '#d8c27a');
  px(ctx, x0 + 1, chaoY - 2, 3, 2, '#2a2018'); px(ctx, x0 + 26, chaoY - 2, 3, 2, '#2a2018');
  // aparelho: moldura, pe, tela
  const ty = chaoY - 13 - 21;
  px(ctx, x0 + 1, ty, 28, 20, '#1d1d24'); px(ctx, x0 + 1, ty, 28, 1, '#34343e');
  px(ctx, x0 + 11, ty + 20, 8, 1, '#14141a');
  const sx = x0 + 3, sy = ty + 2, sw = 24, sh = 15;
  px(ctx, sx, sy, sw, sh, '#12141a');
  const t = T.t, tt = cena.t;
  cena.tvRect = { x: sx, y: sy, w: sw, h: sh };   // onde fica a tela (o zoom da cena 4 usa)
  if (T.modo === 'desligada') {
    px(ctx, sx + 2, sy + 2, 6, 1, '#1c2028'); px(ctx, sx + 2, sy + 3, 3, 1, '#1c2028');   // reflexo do vidro
    if (T.v > 0.02) { ctx.globalAlpha = T.v; px(ctx, sx, sy, sw, sh, '#cfd6e6'); ctx.globalAlpha = 1; }   // apagando: ultimo clarao
  } else if (T.modo === 'jornal' && t >= 0.3) {   // plantao (sistemas/cena4.js)
    ctx.drawImage(jornalNaTV(tt), 0, 0, 48, 30, sx, sy, sw, sh);
  } else if (T.modo === 'ligando' || T.modo === 'jornal') {   // chuvisco (e o corte seco entre o programa e o plantao)
    const q = Math.floor(tt * 28);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x += 2) { const n = hash(x + q * 7, y, 91); px(ctx, sx + x, sy + y, 2, 1, n < 0.4 ? '#e8ecf4' : n < 0.7 ? '#8a90a0' : '#3a3e4a'); }
  } else if (T.modo === 'canal') {   // um canal qualquer: degrade azul e uma faixa clara rolando
    for (let y = 0; y < sh; y++) px(ctx, sx, sy + y, sw, 1, misturar('#2a4a7a', '#7aa6d8', y / (sh - 1)));
    const faixa = Math.floor((tt * 5) % 22) - 4; px(ctx, sx, sy + faixa, sw, 2, '#a9c8ee');
    px(ctx, sx + 4, sy + 10, 16, 3, '#1f3a64'); px(ctx, sx + 6, sy + 11, 12, 1, '#dfe8f6');   // tarja generica de programa
  } else {   // abertura (PLACEHOLDER): ceu, nuvem, chao e uma bola pulando, tudo generico
    for (let y = 0; y < 11; y++) px(ctx, sx, sy + y, sw, 1, misturar('#4aa0ec', '#bfe4ff', y / 10));
    px(ctx, sx, sy + 11, sw, 4, '#4aa04a'); px(ctx, sx, sy + 11, sw, 1, '#6cc06c');
    const cx = Math.round(((tt * 6) % 34) - 6); px(ctx, sx + cx, sy + 3, 7, 2, '#ffffff'); px(ctx, sx + cx + 1, sy + 2, 4, 1, '#ffffff');
    const alt = Math.abs(Math.sin(t * 5)); const bx = sx + 12 + Math.round(Math.sin(t * 2.2) * 6), by = sy + 8 - Math.round(alt * 6);
    px(ctx, bx - 1, by, 5, 4, '#ffd23a'); px(ctx, bx, by - 1, 3, 6, '#ffd23a'); px(ctx, bx, by, 1, 1, '#fff4b0');
    px(ctx, bx, sy + 12 + 1, 3 - Math.round(alt * 2), 1, '#2f7a2f');   // sombra da bola
  }
  if (T.modo !== 'desligada') { for (let y = 0; y < sh; y += 2) { ctx.globalAlpha = 0.12; px(ctx, sx, sy + y, sw, 1, '#000000'); } ctx.globalAlpha = 1; }   // linhas da tela
  // luz: a tela e emissiva (clara mesmo no escuro) e joga cor no comodo, tremendo de leve
  const v = T.v;
  if (v > 0.02) {
    const pisca = 0.9 + 0.1 * Math.sin(tt * 23) + (T.modo === 'ligando' ? 0.15 * hash(Math.floor(tt * 30), 1, 92) : 0);
    const cor = T.modo === 'abertura' ? '#ffeab0' : T.modo === 'ligando' ? '#dfe6f4' : T.modo === 'jornal' ? '#b8d0ff' : '#9cc4ff';
    luzPintar(sx, sy, sw, sh, '#ffffff');
    luzPonto(sx + sw / 2, sy + sh / 2, (58 + 22 * v) * pisca, misturar(LUZ.ambiente, cor, 0.8 * Math.min(1, v)), 5, 0.8);
    brilhoPonto(sx + sw / 2, sy + sh / 2, 16, cor, 0.26 * v * pisca, 3);
  }
}

// ---------- caneca de cafe na mao (Rilley) ----------
function desenharCaneca(dx, dy, f, a) {
  const t = a.tCaneca || 0, ciclo = t % 3.6, gole = ciclo > 2.6 ? Math.sin((ciclo - 2.6) / 1.0 * Math.PI) : 0;   // de tempos em tempos leva ate a boca
  canecaPx(dx + (f > 0 ? 37 : QL - 1 - 37) - 2, dy + 48 - Math.round(gole * 20), f, t);
}
function canecaPx(x, y, f, t) {   // so a caneca, com a fumaca (tambem no telhado do sitio, sistemas/cena6.js)
  px(ctx, x, y, 6, 6, '#e9e4d8'); px(ctx, x, y, 6, 1, '#ffffff'); px(ctx, x + 1, y + 1, 4, 1, '#3a2216'); px(ctx, x, y + 5, 6, 1, '#c9c2b2');
  px(ctx, f > 0 ? x + 6 : x - 2, y + 1, 2, 3, '#e9e4d8'); px(ctx, f > 0 ? x + 7 : x - 2, y + 2, 1, 1, '#14141a');   // alca
  for (let k = 0; k < 2; k++) {   // fumaca
    const tt = (t * 0.8 + k * 0.5) % 1; ctx.globalAlpha = (1 - tt) * 0.5;
    px(ctx, x + 2 + Math.round(Math.sin(t * 3 + k * 2)), y - 2 - Math.round(tt * 8), 2, 2, '#f0f0f0');
  }
  ctx.globalAlpha = 1;
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena3(est) {
  if (cena.tv) est.tv = { estado: cena.tv.modo === 'desligada' ? 'desligada' : cena.tv.modo === 'ligando' ? 'ligando (chuvisco)' : cena.tv.modo === 'canal' ? 'ligada num canal qualquer' : cena.tv.modo === 'jornal' ? 'jornal (plantao: estado de emergencia; reporter e silhueta placeholder)' : 'abertura do seriado (placeholder, sem audio original)', brilho: +cena.tv.v.toFixed(2) };
  for (const k in cena.atores) if (cena.atores[k].caneca && est.atores[k]) est.atores[k].naMao = 'caneca de cafe';
}
