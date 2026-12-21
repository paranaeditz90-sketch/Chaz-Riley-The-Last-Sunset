// ARMA: as armas do jogo (dados/armas.json): tiro (chumbos e balas), golpe corpo a corpo, recarga, troca de arma,
// barulho que atrai zumbi, quebra e o desenho de cada uma. Escopeta, pistola, fuzil, taco, pe de cabra, frigideira e faca.
// ARMA = os numeros da arma que esta na mao (mesmo objeto sempre; o conteudo muda quando troca). arma = o estado dela
// (cartuchos, espera, recarga, golpe). O grupo todo divide o mesmo armamento.

const ARMAS = DADOS.armas.armas;
const ARMAS_ORDEM = DADOS.armas.ordem.filter(id => ARMAS[id]);
const ARMA = {};
const arma = { id: null, cartuchos: 0, reserva: null, durabilidade: null, espera: 0, bombeou: true, recarregando: false, tRecarga: 0, mostrar: 0, clarao: 0, ocioso: 0, golpe: null, golpeFim: 0 };
const maos = { tem: [] };   // armas que o grupo tem (na ordem de armas.json)
const guardadas = {};       // id -> { cartuchos, reserva, durabilidade } da arma que nao esta na mao
const chumbos = [];
const tiros = [];           // ultimos tiros e golpes pra IA
const ruidos = [];          // ultimos barulhos (tiro, golpe): o zumbi vai ver de onde veio
const totalTiros = { disparos: 0, chumbos: 0, chumbosAcertaram: 0, disparosQueAcertaram: 0, golpes: 0, golpesQueAcertaram: 0 };
let tiroN = 0, ruidoN = 0, tremor = 0;

function estadoNovo(id) { const d = ARMAS[id]; return { cartuchos: d.cartuchos || 0, reserva: d.reserva === undefined ? null : d.reserva, durabilidade: d.durabilidade === undefined ? null : d.durabilidade }; }
function guardarArma() { if (arma.id) guardadas[arma.id] = { cartuchos: arma.cartuchos, reserva: arma.reserva, durabilidade: arma.durabilidade }; }

// poe na mao uma arma que o grupo tem (silencioso = true so no comeco do jogo)
function equipar(id, silencioso) {
  if (!ARMAS[id] || !maos.tem.includes(id)) return false;
  if (arma.id === id) { arma.mostrar = 1.6; return true; }
  guardarArma();
  for (const k in ARMA) delete ARMA[k];
  Object.assign(ARMA, ARMAS[id]);
  const g = guardadas[id] || (guardadas[id] = estadoNovo(id));
  Object.assign(arma, { id, cartuchos: g.cartuchos, reserva: g.reserva, durabilidade: g.durabilidade, espera: silencioso ? 0 : 0.25, bombeou: true,
    recarregando: false, tRecarga: 0, mostrar: silencioso ? 0 : 1.6, clarao: 0, ocioso: 0, golpe: null, golpeFim: 0 });
  if (!silencioso) { som('arma_troca', { arma: id }); evento('equipou_arma', { arma: id }); }
  return true;
}
function proximaArma(dir) {
  if (maos.tem.length < 2 || dialogo.ativo) return false;
  const i = maos.tem.indexOf(arma.id), n = maos.tem.length;
  return equipar(maos.tem[(i + (dir || 1) + n) % n]);
}
function equiparPosicao(n) { return !dialogo.ativo && maos.tem[n - 1] ? equipar(maos.tem[n - 1]) : false; }
// pegou uma arma (item do chao): entra no armamento e vai pra mao. Se ja tinha e e de fogo com reserva contada, ganha uma recarga.
function darArma(id) {
  if (!ARMAS[id]) return false;
  const tinha = maos.tem.includes(id);
  if (!tinha) { maos.tem.push(id); maos.tem.sort((a, b) => ARMAS_ORDEM.indexOf(a) - ARMAS_ORDEM.indexOf(b)); guardadas[id] = estadoNovo(id); }
  else {
    const g = arma.id === id ? arma : guardadas[id];
    if (ARMAS[id].tipo === 'fogo' && g.reserva !== null) g.reserva += ARMAS[id].cartuchos;
    if (ARMAS[id].tipo === 'corpo' && g.durabilidade !== null) g.durabilidade = ARMAS[id].durabilidade;   // pegou outra igual: vale como nova
  }
  evento('pegou_arma', { arma: id, jaTinha: tinha });
  equipar(id);
  return true;
}
// a arma quebrou (so corpo a corpo): sai do armamento e a proxima vem pra mao
function quebrarArma() {
  const id = arma.id, i = maos.tem.indexOf(id);
  maos.tem.splice(i, 1); delete guardadas[id];
  som('arma_quebra', { arma: id }); evento('arma_quebrou', { arma: id });
  arma.id = null;
  equipar(maos.tem[Math.max(0, i - 1)] || ARMAS_ORDEM[0]);
}

// barulho: o zumbi ouve ate raio px (sistemas/zumbis.js)
function fazerRuido(x, raio, origem) {
  const r = { id: ++ruidoN, x: Math.round(x), raio, origem, t: +tempo.toFixed(2) };
  ruidos.push(r); if (ruidos.length > 8) ruidos.shift();
  return r;
}
// dano de um chumbo (ou golpe) conforme a distancia que ele andou
function danoDoChumbo(c) { const d = c.dano || { perto: 2, longe: 1, pertoPx: 80 }; return c.dist < d.pertoPx ? d.perto : d.longe; }

function bocaArma(e) {
  const b = ARMA.boca || [20, 25];
  return { x: e.x + e.w / 2 + e.olha * b[0], y: e.y + e.h - b[1] };
}
function atirar() {
  if (dialogo.ativo || presoPorZumbi(pers[atual])) return;   // agarrado por zumbi ou morto: nao atira
  if (ARMA.tipo === 'corpo') { golpear(); return; }
  const e = pers[atual];
  if (arma.espera > 0 || arma.recarregando && (ARMA.recarga === 'pente' || arma.cartuchos === 0)) return;
  if (arma.cartuchos <= 0) { som('sem_municao'); comecarRecarga(); return; }
  arma.recarregando = false;
  arma.cartuchos--; arma.espera = ARMA.cadencia; arma.bombeou = !ARMA.som.bomba; arma.mostrar = 1.6; arma.clarao = 0.06; arma.ocioso = 0;
  const b = bocaArma(e), id = ++tiroN;
  const perto = [];
  for (const n of alvosConversa()) {
    const dx = (n.x + n.w / 2) - b.x;
    if (Math.sign(dx) === e.olha && Math.abs(dx) < 160 && Math.abs((n.y + n.h / 2) - b.y) < 40) perto.push(n.id);
  }
  const reg = { id, t: +tempo.toFixed(2), personagem: e.nome, arma: arma.id, direcao: e.olha > 0 ? 'direita' : 'esquerda', x: Math.round(b.x), y: Math.round(b.y),
    noChao: e.noChao, chumbos: ARMA.chumbos, acertos: 0, alvos: {}, naDirecaoDe: perto, vivos: ARMA.chumbos, ruido: ARMA.ruido };
  tiros.push(reg); if (tiros.length > 10) tiros.shift();
  totalTiros.disparos++; totalTiros.chumbos += ARMA.chumbos;
  const n = ARMA.chumbos, tremida = tremidaMira(e);   // braco ferido: mira treme
  for (let i = 0; i < n; i++) {
    const ang = (n > 1 ? ((i / (n - 1)) - 0.5) * 2 * ARMA.abertura + (Math.random() - 0.5) * 2 * (2 + tremida) : (Math.random() - 0.5) * 2 * (ARMA.abertura + tremida));
    const r = ang * Math.PI / 180, v = ARMA.velChumbo * (0.92 + Math.random() * 0.16);
    chumbos.push({ x: b.x, y: b.y, vx: Math.cos(r) * v * e.olha, vy: Math.sin(r) * v, dist: 0, tiro: reg, px: b.x, py: b.y, dano: ARMA.dano, alcance: ARMA.alcance });
  }
  // recuo
  e.vx -= e.olha * (e.noChao ? ARMA.recuoChao : ARMA.recuoAr);
  if (!e.noChao) e.vy = Math.min(e.vy, e.vy - 40);
  tremor = 0.14 * Math.min(1.4, (ARMA.recuoChao || 100) / 110 + 0.3);
  for (let i = 0; i < 4; i++) parts.push({ x: b.x, y: b.y, vx: e.olha * (20 + Math.random() * 25), vy: -8 - Math.random() * 14, vida: 0.4 + Math.random() * 0.2, cor: '#d9d4cb', s: 2 });
  fazerRuido(b.x, ARMA.ruido, 'tiro');
  evento('atirou', { tiro: id, arma: arma.id, direcao: reg.direcao, naDirecaoDe: perto });
  som(ARMA.som.tiro || 'tiro', { tiro: id });
}
function comecarRecarga() {
  if (ARMA.tipo !== 'fogo' || arma.cartuchos >= ARMA.cartuchos || arma.recarregando) return;
  if (arma.reserva !== null && arma.reserva <= 0) return;   // nao sobrou municao
  arma.recarregando = true;
  arma.tRecarga = ARMA.recarga === 'pente' ? ARMA.recargaTotal : ARMA.recargaPorCartucho;
  if (ARMA.recarga === 'pente') som(ARMA.som.recarga || 'recarga', { arma: arma.id });   // o som do pente e um so, longo: toca no comeco
}

// ---------- golpe corpo a corpo ----------
function golpear() {
  const e = pers[atual];
  if (arma.espera > 0 || arma.golpe) return;
  arma.espera = ARMA.cadencia; arma.golpe = { t: 0, hit: false, dir: e.olha }; arma.mostrar = 1.6; arma.ocioso = 0;
  e.vx += e.olha * (ARMA.avanco || 0);
  totalTiros.golpes++;
  som('golpe', { arma: arma.id });
  fazerRuido(e.x + e.w / 2, ARMA.ruido, 'golpe');
  evento('golpeou', { arma: arma.id, direcao: e.olha > 0 ? 'direita' : 'esquerda' });
}
function resolverGolpe(g) {
  const e = pers[atual], dir = g.dir, cx = e.x + e.w / 2;
  const x0 = cx + dir * (e.w / 2 - 4), x1 = cx + dir * (e.w / 2 + ARMA.alcance);
  const caixa = { x: Math.min(x0, x1), w: Math.abs(x1 - x0), y: e.y + e.h - 44, h: 44 };
  const reg = { id: ++tiroN, t: +tempo.toFixed(2), personagem: e.nome, arma: arma.id, corpo: true, direcao: dir > 0 ? 'direita' : 'esquerda', x: Math.round(cx), y: Math.round(e.y + e.h - 20),
    noChao: e.noChao, chumbos: 0, acertos: 0, alvos: {}, naDirecaoDe: [], vivos: 0, ruido: ARMA.ruido };
  tiros.push(reg); if (tiros.length > 10) tiros.shift();
  let acertos = golpeEmZumbis(caixa, dir, ARMA, reg);   // sistemas/zumbis.js
  for (const a of alvos) {
    if (a.caido && a.tipo !== 'lata') continue;
    if (a.x + a.w < caixa.x || a.x > caixa.x + caixa.w || a.y + a.h < caixa.y || a.y > caixa.y + caixa.h) continue;
    acertou(a, { tiro: reg, dist: 999, vx: dir * 120, x: dir > 0 ? a.x : a.x + a.w, y: a.y + a.h / 2, dano: { perto: ARMA.dano, longe: ARMA.dano, pertoPx: 1 } });
    acertos++;
  }
  if (acertos > 0) {
    totalTiros.golpesQueAcertaram++;
    som((ARMA.som && ARMA.som.acerta) || 'golpe_acerta', { arma: arma.id });
    tremor = Math.max(tremor, 0.1);
    if (arma.durabilidade !== null) { arma.durabilidade--; if (arma.durabilidade <= 0) quebrarArma(); }
  }
  evento('golpe_resultado', { arma: reg.arma, acertos });
}

function passoArma(dt) {
  arma.mostrar = Math.max(0, arma.mostrar - dt);
  arma.clarao = Math.max(0, arma.clarao - dt);
  tremor = Math.max(0, tremor - dt);
  if (arma.espera > 0) {
    arma.espera -= dt;
    if (!arma.bombeou && arma.espera < ARMA.cadencia * 0.45) { arma.bombeou = true; som(ARMA.som.bomba); }
  }
  arma.ocioso += dt;
  arma.golpeFim = Math.max(0, arma.golpeFim - dt);
  if (arma.golpe) {   // o golpe acerta um pouquinho depois de comecar (a arma precisa chegar la)
    const g = arma.golpe; g.t += dt;
    if (!g.hit && g.t >= ARMA.golpeTempo) { g.hit = true; resolverGolpe(g); }   // se a arma quebrar aqui, a proxima ja veio pra mao (arma.golpe zerou)
    if (arma.golpe === g && g.t >= ARMA.golpeTempo + 0.18) { arma.golpe = null; arma.golpeFim = 0.14; }
  }
  if (ARMA.tipo === 'fogo') {
    if (arma.cartuchos === 0 && !arma.recarregando && arma.espera <= 0) comecarRecarga();
    if (arma.ocioso > 2.5 && arma.cartuchos < ARMA.cartuchos && !arma.recarregando) comecarRecarga();
    if (arma.recarregando) {
      arma.tRecarga -= dt;
      if (arma.tRecarga <= 0) {
        if (ARMA.recarga === 'pente') {
          const falta = ARMA.cartuchos - arma.cartuchos, poe = arma.reserva === null ? falta : Math.min(falta, arma.reserva);
          arma.cartuchos += poe; if (arma.reserva !== null) arma.reserva -= poe;
          arma.recarregando = false; evento('recarregou', { arma: arma.id });
        } else if (arma.reserva !== null && arma.reserva <= 0) arma.recarregando = false;
        else {
          arma.cartuchos++; if (arma.reserva !== null) arma.reserva--;
          som(ARMA.som.recarga || 'recarga', { cartuchos: arma.cartuchos });
          if (arma.cartuchos >= ARMA.cartuchos || (arma.reserva !== null && arma.reserva <= 0)) { arma.recarregando = false; evento('recarregou', { arma: arma.id }); }
          else arma.tRecarga = ARMA.recargaPorCartucho;
        }
      }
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
      if (c.dist > c.alcance || c.x < 0 || c.x > LARG) morreu = true;
    }
    if (morreu) { chumbos.splice(i, 1); c.tiro.vivos--; if (c.tiro.vivos === 0) fecharTiro(c.tiro); }
  }
}
function fecharTiro(reg) {
  if (reg.acertos > 0) totalTiros.disparosQueAcertaram++;
  evento('tiro_resultado', { tiro: reg.id, arma: reg.arma, acertos: reg.acertos, de: reg.chumbos, alvos: reg.alvos });
}

// ---------- desenho ----------
// (g = retangulo em "espaco da arma": origem na boca do cano ou no ponto de empunhar, +x pra frente, y pra baixo; espelha sozinho pra esquerda)
function desenharArmaPeca(c, id, mx, my, f, op) {
  op = op || {};
  const g = (dx, dy, w, h, cor) => px(c, f > 0 ? Math.round(mx + dx) : Math.round(mx - dx - w), Math.round(my + dy), w, h, cor);
  if (id === 'escopeta') {
    const pb = op.bombeou === false ? 3 : 0;
    g(-22, -1, 22, 3, '#2a1d16'); g(-14, 0, 14, 1, '#4b4f57'); g(-26, -1, 8, 4, '#6b4a31'); g(-10 - pb, 2, 5, 2, '#8d6545');
  } else if (id === 'pistola') {
    g(-9, -1, 9, 3, '#2b2f36'); g(-8, -1, 7, 1, '#5a6270'); g(-12, 0, 3, 2, '#2b2f36'); g(-6, 2, 3, 5, '#3a2a20'); g(-3, 2, 2, 1, '#2b2f36');
  } else if (id === 'fuzil') {
    g(-9, 0, 9, 1, '#2a2d33'); g(-19, -1, 11, 3, '#2b2f36'); g(-25, -2, 8, 4, '#3a3f48'); g(-24, -3, 4, 1, '#2a2d33');
    g(-18, 2, 3, 6, '#22252a'); g(-23, 2, 3, 5, '#3a2a20'); g(-33, -1, 9, 4, '#2b2f36'); g(-18, -1, 10, 1, '#5a6270');
  } else if (id === 'taco' || id === 'pe_de_cabra' || id === 'frigideira' || id === 'faca') {
    desenharCorpoACorpo(c, id, mx, my, f, op.ang || 0);
    return;
  }
  if (op.clarao) { g(0, -3, 6, 7, '#ffe9a6'); g(1, -1, 3, 3, '#ffffff'); }
}
// arma de golpe: mao em (hx, hy), ang em radianos (0 = pra frente, negativo = pra cima)
function desenharCorpoACorpo(c, id, hx, hy, f, ang) {
  const cos = Math.cos(ang) * f, sin = Math.sin(ang);
  const ponto = (t, cor, w, h) => px(c, Math.round(hx + cos * t - (w || 1) / 2), Math.round(hy + sin * t - (h || 1) / 2), w || 1, h || 1, cor);
  if (id === 'taco') {
    for (let t = -2; t < 8; t++) ponto(t, '#6b4a31');
    for (let t = 8; t < 22; t++) { const gr = t > 14 ? 3 : 2; ponto(t, '#8d6545', gr, gr); ponto(t, '#a57a55', 1, 1); }
    ponto(21, '#5a3b25', 3, 3);
  } else if (id === 'pe_de_cabra') {
    for (let t = -2; t < 19; t++) ponto(t, '#4b4f57', 2, 2);
    for (let t = 1; t < 18; t++) ponto(t, '#6a707a', 1, 1);
    ponto(19, '#4b4f57', 2, 2); ponto(20, '#4b4f57', 2, 2); ponto(21, '#4b4f57', 2, 3); ponto(21, '#c8453a', 1, 1);   // gancho com a ponta vermelha
  } else if (id === 'frigideira') {
    for (let t = -2; t < 9; t++) ponto(t, '#2a2a30');
    const pcx = hx + cos * 13, pcy = hy + sin * 13;   // o fundo da frigideira (disco)
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (dx * dx + dy * dy <= 17) px(c, Math.round(pcx + dx), Math.round(pcy + dy), 1, 1, dx * dx + dy * dy <= 8 ? '#3a3f48' : '#2a2d33');
  } else if (id === 'faca') {
    for (let t = -3; t < 2; t++) ponto(t, '#3a2a20', 2, 2);
    for (let t = 2; t < 11; t++) ponto(t, '#c9ced6', 1, 2);
    ponto(11, '#e8ecf2', 1, 1); ponto(3, '#8a8f98', 1, 1);
  }
}
function desenharArma(e, cx, cy) {
  if (arma.mostrar <= 0 || dialogo.ativo || !ARMA.visual) return;
  const f = e.olha;
  if (ARMA.tipo === 'corpo') {
    // pronta: apoiada no ombro (pra cima e pra frente); no golpe: levanta, desce rapido e fica baixa um instante
    let ang = -1.15;
    if (arma.golpe) {
      const g = arma.golpe, k = Math.min(1, g.t / (ARMA.golpeTempo + 0.1));
      ang = k < 0.3 ? -1.15 - 0.35 * (k / 0.3) : -1.5 + 2.2 * ((k - 0.3) / 0.7);
    } else if (arma.golpeFim > 0) ang = 0.7;
    const hx = Math.round(e.x + e.w / 2 + f * 14 - cx), hy = Math.round(e.y + e.h - 30 - cy);
    desenharCorpoACorpo(ctx, ARMA.visual, hx, hy, f, ang);
    return;
  }
  const b = bocaArma(e), bx = Math.round(b.x - cx), by = Math.round(b.y - cy);
  const recuo = arma.espera > ARMA.cadencia - 0.1 ? 2 : 0;
  desenharArmaPeca(ctx, ARMA.visual, bx - f * recuo, by, f, { bombeou: arma.bombeou, clarao: arma.clarao > 0 });
}
// arma deitada no chao (item pra pegar) e no icone da tela: mx = meio da arma
function desenharArmaIcone(c, id, mx, my) {
  const comp = { escopeta: 26, pistola: 12, fuzil: 33, taco: 22, pe_de_cabra: 22, frigideira: 18, faca: 14 }[id] || 16;
  if (ARMAS[id] && ARMAS[id].tipo === 'corpo') desenharCorpoACorpo(c, ARMAS[id].visual, mx - Math.round(comp / 2), my - 2, 1, 0);
  else desenharArmaPeca(c, ARMAS[id].visual, mx + Math.round(comp / 2), my - 7, 1, {});
}
function desenharChumbos(cx, cy) {
  for (const c of chumbos) {
    px(ctx, Math.round(c.px - cx), Math.round(c.py - cy), 1, 1, 'rgba(255,240,190,.5)');
    px(ctx, Math.round(c.x - cx), Math.round(c.y - cy), 2, 1, '#fff3c4');
  }
}
// texto curto pro botao e pro estado: "12/12", "recarregando 3" ou o nome do golpe
function textoMunicao() {
  if (ARMA.tipo === 'corpo') return ARMA.nome;
  const r = arma.reserva === null ? '' : ' +' + arma.reserva;
  return arma.recarregando && arma.cartuchos < ARMA.cartuchos ? 'recarregando' : arma.cartuchos + '/' + ARMA.cartuchos + r;
}

maos.tem = [DADOS.armas.padrao];
equipar(DADOS.armas.padrao, true);
