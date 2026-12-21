// ARMA: escopeta de teste (tiro, chumbos, recarga, recuo) e o desenho dela.
// Os numeros da arma ficam em dados/arma.json.

const ARMA = DADOS.arma;

const arma = { cartuchos: ARMA.cartuchos, espera: 0, bombeou: true, recarregando: false, tRecarga: 0, mostrar: 0, clarao: 0, ocioso: 0 };
const chumbos = [];
const tiros = [];         // ultimos tiros pra IA
const totalTiros = { disparos: 0, chumbos: 0, chumbosAcertaram: 0, disparosQueAcertaram: 0 };
let tiroN = 0, tremor = 0;

function bocaArma(e) {
  return { x: e.x + e.w / 2 + e.olha * 20, y: e.y + e.h - 25 };
}
function atirar() {
  if (dialogo.ativo || presoPorZumbi(pers[atual])) return;   // agarrado por zumbi ou morto: nao atira
  const e = pers[atual];
  if (arma.espera > 0 || arma.recarregando && arma.cartuchos === 0) return;
  if (arma.cartuchos <= 0) { som('sem_municao'); comecarRecarga(); return; }
  arma.recarregando = false;
  arma.cartuchos--; arma.espera = ARMA.cadencia; arma.bombeou = false; arma.mostrar = 1.6; arma.clarao = 0.06; arma.ocioso = 0;
  const b = bocaArma(e), id = ++tiroN;
  const perto = [];
  for (const n of alvosConversa()) {
    const dx = (n.x + n.w / 2) - b.x;
    if (Math.sign(dx) === e.olha && Math.abs(dx) < 160 && Math.abs((n.y + n.h / 2) - b.y) < 40) perto.push(n.id);
  }
  const reg = { id, t: +tempo.toFixed(2), personagem: e.nome, direcao: e.olha > 0 ? 'direita' : 'esquerda', x: Math.round(b.x), y: Math.round(b.y),
    noChao: e.noChao, chumbos: ARMA.chumbos, acertos: 0, alvos: {}, naDirecaoDe: perto, vivos: ARMA.chumbos };
  tiros.push(reg); if (tiros.length > 10) tiros.shift();
  totalTiros.disparos++; totalTiros.chumbos += ARMA.chumbos;
  for (let i = 0; i < ARMA.chumbos; i++) {
    const ang = ((i / (ARMA.chumbos - 1)) - 0.5) * 2 * ARMA.abertura + (Math.random() - 0.5) * 2 * (2 + tremidaMira(e));   // braco ferido: mira treme
    const r = ang * Math.PI / 180, v = ARMA.velChumbo * (0.92 + Math.random() * 0.16);
    chumbos.push({ x: b.x, y: b.y, vx: Math.cos(r) * v * e.olha, vy: Math.sin(r) * v, dist: 0, tiro: reg, px: b.x, py: b.y });
  }
  // recuo
  e.vx -= e.olha * (e.noChao ? ARMA.recuoChao : ARMA.recuoAr);
  if (!e.noChao) e.vy = Math.min(e.vy, e.vy - 40);
  tremor = 0.14;
  for (let i = 0; i < 4; i++) parts.push({ x: b.x, y: b.y, vx: e.olha * (20 + Math.random() * 25), vy: -8 - Math.random() * 14, vida: 0.4 + Math.random() * 0.2, cor: '#d9d4cb', s: 2 });
  evento('atirou', { tiro: id, direcao: reg.direcao, naDirecaoDe: perto });
  som('tiro', { tiro: id });
}
function comecarRecarga() {
  if (arma.cartuchos >= ARMA.cartuchos || arma.recarregando) return;
  arma.recarregando = true; arma.tRecarga = ARMA.recargaPorCartucho;
}
function passoArma(dt) {
  arma.mostrar = Math.max(0, arma.mostrar - dt);
  arma.clarao = Math.max(0, arma.clarao - dt);
  tremor = Math.max(0, tremor - dt);
  if (arma.espera > 0) {
    arma.espera -= dt;
    if (!arma.bombeou && arma.espera < ARMA.cadencia * 0.45) { arma.bombeou = true; som('bomba'); }
  }
  arma.ocioso += dt;
  if (arma.cartuchos === 0 && !arma.recarregando && arma.espera <= 0) comecarRecarga();
  if (arma.ocioso > 2.5 && arma.cartuchos < ARMA.cartuchos && !arma.recarregando) comecarRecarga();
  if (arma.recarregando) {
    arma.tRecarga -= dt;
    if (arma.tRecarga <= 0) {
      arma.cartuchos++; som('recarga', { cartuchos: arma.cartuchos });
      if (arma.cartuchos >= ARMA.cartuchos) { arma.recarregando = false; evento('recarregou', {}); }
      else arma.tRecarga = ARMA.recargaPorCartucho;
    }
  }
  // chumbos (2 subpassos pra nao atravessar a lata)
  for (let i = chumbos.length - 1; i >= 0; i--) {
    const c = chumbos[i]; let morreu = false;
    c.px = c.x; c.py = c.y;
    for (let k = 0; k < 2 && !morreu; k++) {
      const h = dt / 2;
      c.x += c.vx * h; c.y += c.vy * h; c.dist += Math.hypot(c.vx, c.vy) * h;
      const tx = Math.floor(c.x / T), ty = Math.floor(c.y / T);
      if (ty >= 0 && ty < LINS && tx >= 0 && tx < COLS && mapa[ty][tx] !== 0) {
        morreu = true; som('chumbo_parede', { bloco: mapa[ty][tx] });
        parts.push({ x: c.x - Math.sign(c.vx) * 1, y: c.y, vx: -Math.sign(c.vx) * 15, vy: -15, vida: 0.25, cor: mapa[ty][tx] === 3 ? '#e9d36a' : '#cbbca4', s: 1 });
        break;
      }
      for (const a of alvos) {
        if (a.caido && a.tipo !== 'lata') continue;
        if (c.x >= a.x && c.x < a.x + a.w && c.y >= a.y && c.y < a.y + a.h) { acertou(a, c); morreu = true; break; }
      }
      if (!morreu && chumboEmZumbi(c)) morreu = true;   // sistemas/zumbis.js
      if (c.dist > ARMA.alcance || c.x < 0 || c.x > LARG) morreu = true;
    }
    if (morreu) { chumbos.splice(i, 1); c.tiro.vivos--; if (c.tiro.vivos === 0) fecharTiro(c.tiro); }
  }
}
function fecharTiro(reg) {
  if (reg.acertos > 0) totalTiros.disparosQueAcertaram++;
  evento('tiro_resultado', { tiro: reg.id, acertos: reg.acertos, de: reg.chumbos, alvos: reg.alvos });
}

function desenharArma(e, cx, cy) {
  if (arma.mostrar <= 0 || dialogo.ativo) return;
  // placeholder assumido da escopeta: cano + coronha em retangulos
  const b = bocaArma(e), f = e.olha;
  const bx = Math.round(b.x - cx), by = Math.round(b.y - cy);
  const recuo = arma.espera > ARMA.cadencia - 0.1 ? 2 : 0;
  const x0 = f > 0 ? bx - 22 - recuo : bx + recuo;
  px(ctx, x0, by - 1, 22, 3, '#2a1d16');                         // corpo
  px(ctx, f > 0 ? x0 + 8 : x0, by, 14, 1, '#4b4f57');            // brilho do cano
  px(ctx, f > 0 ? x0 - 4 : x0 + 18, by - 1, 8, 4, '#6b4a31');    // coronha
  const pb = arma.bombeou ? 0 : 3;                                // bomba puxada pra tras
  px(ctx, f > 0 ? x0 + 12 - pb : x0 + 5 + pb, by + 2, 5, 2, '#8d6545');
  if (arma.clarao > 0) { const fx = f > 0 ? x0 + 22 : x0 - 6; px(ctx, fx, by - 3, 6, 7, '#ffe9a6'); px(ctx, fx + (f > 0 ? 1 : 2), by - 1, 3, 3, '#ffffff'); }
}
function desenharChumbos(cx, cy) {
  for (const c of chumbos) {
    px(ctx, Math.round(c.px - cx), Math.round(c.py - cy), 1, 1, 'rgba(255,240,190,.5)');
    px(ctx, Math.round(c.x - cx), Math.round(c.y - cy), 2, 1, '#fff3c4');
  }
}
