// ARMA: as armas do jogo (dados/armas.json): tiro (chumbos, balas e virotes), golpe corpo a corpo, recarga, troca de arma,
// barulho que atrai zumbi, quebra, e a arma NA MAO (patas segurando, pose andando/correndo/mirando, recarga e golpe animados).
// O desenho de cada arma (pixel art) fica em sistemas/armas_arte.js.
// ARMA = os numeros da arma que esta na mao (mesmo objeto sempre; o conteudo muda quando troca). arma = o estado dela
// (cartuchos, espera, recarga, golpe). O grupo todo divide o mesmo armamento.

const ARMAS = DADOS.armas.armas;
const ARMAS_ORDEM = DADOS.armas.ordem.filter(id => ARMAS[id]);
const MAOS_ARMA = DADOS.armas.maos || {};
const ARMA = {};
const arma = { id: null, cartuchos: 0, reserva: null, durabilidade: null, espera: 0, bombeou: true, recarregando: false, tRecarga: 0, mostrar: 0, clarao: 0, ocioso: 0, golpe: null, golpeFim: 0,
  mira: 0, angulo: 0, segurando: false, fora: 0 };   // mira: segundos com a arma levantada depois do tiro | angulo: como a arma esta agora | segurando: botao de atirar apertado
  // fora: 0 = guardada (nas costas / na cintura) ... 1 = na pata. mostrar: segundos que ela ainda fica na pata sem usar
const ARMA_NA_PATA = 4;
// posicao na tela em pixel de TELA (fino(), motor/camera.js), pra arma nao tremer quando a camera anda
const finoArma = v => typeof fino === 'function' ? fino(v) : Math.round(v);
const maos = { tem: [] };   // armas que o grupo tem (na ordem de armas.json)
const guardadas = {};       // id -> { cartuchos, reserva, durabilidade } da arma que nao esta na mao
const chumbos = [];
const capsulas = [];        // cartuchos vazios caindo
const cravados = [];        // virotes presos na parede
const tiros = [];           // ultimos tiros e golpes pra IA
const ruidos = [];          // ultimos barulhos (tiro, golpe): o zumbi vai ver de onde veio
const totalTiros = { disparos: 0, chumbos: 0, chumbosAcertaram: 0, disparosQueAcertaram: 0, golpes: 0, golpesQueAcertaram: 0 };
let tiroN = 0, ruidoN = 0, tremor = 0;

function estadoNovo(id) { const d = ARMAS[id]; return { cartuchos: d.cartuchos || 0, reserva: d.reserva == null ? reservaInicial(id) : d.reserva, durabilidade: d.durabilidade === undefined ? null : d.durabilidade }; }
function guardarArma() { if (arma.id) guardadas[arma.id] = { cartuchos: arma.cartuchos, reserva: arma.reserva, durabilidade: arma.durabilidade }; }
function somArma(qual, padrao, dados) { const n = (ARMA.som && ARMA.som[qual]) || padrao; if (n) som(n, dados); }

// poe na mao uma arma que o grupo tem (silencioso = true so no comeco do jogo)
function equipar(id, silencioso) {
  if (!ARMAS[id] || !maos.tem.includes(id)) return false;
  if (arma.id === id) { arma.mostrar = ARMA_NA_PATA; return true; }
  guardarArma();
  for (const k in ARMA) delete ARMA[k];
  Object.assign(ARMA, ARMAS[id]);
  const g = guardadas[id] || (guardadas[id] = estadoNovo(id));
  Object.assign(arma, { id, cartuchos: g.cartuchos, reserva: g.reserva, durabilidade: g.durabilidade, espera: silencioso ? 0 : 0.25, bombeou: true,
    recarregando: false, tRecarga: 0, mostrar: silencioso ? 0 : ARMA_NA_PATA, clarao: 0, ocioso: 0, golpe: null, golpeFim: 0,
    mira: 0, angulo: (ARMA.pose || {}).solta || 0, segurando: false, fora: 0 });   // trocou: a arma nova sai das costas / da cintura
  if (!silencioso) { somArma('sacar', 'arma_troca', { arma: id }); evento('equipou_arma', { arma: id }); }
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

// de onde o tiro sai. x/y = a boca do cano desenhada; alturaTiro = altura que vale pro acerto (a de sempre, na linha
// entre o tronco e a cabeca do zumbi). desce = quanto o desenho da bala fica abaixo pra sair certinho do cano.
function bocaArma(e) {
  const b = ARMA.boca || [20, 22], alt = ARMA.alturaTiro || b[1];
  return { x: e.x + e.w / 2 + e.olha * b[0], y: e.y + e.h - b[1], alto: e.y + e.h - alt, desce: alt - b[1] };
}
// cartucho vazio pulando da arma e caindo no chao
function soltarCapsula(e, x, y, cor, pulo) {   // pulo: quanto sobe (ejetada pula; tirada do tambor so cai)
  capsulas.push({ x, y, vx: -e.olha * (18 + Math.random() * 30), vy: -(pulo === undefined ? 45 + Math.random() * 30 : pulo), chao: e.y + e.h - 1, cor: cor === 'vermelha' ? '#c0372e' : '#e2b045', base: cor === 'vermelha' ? '#e2b045' : '#8a611d', vida: 2.2, bateu: false });
  if (capsulas.length > 40) capsulas.shift();
}
function atirar() {
  if (!cenaAtiva() && apertarBote()) return;   // derrubado por um corredor: o botao serve pra se soltar
  if (dialogo.ativo || presoPorZumbi(pers[atual])) return;   // agarrado por zumbi ou morto: nao atira
  const sa = saude[pers[atual].id];
  if (sa && sa.semBraco && ARMA.guardada !== 'cintura' && ARMA.guardada !== 'bainha') return;   // um braco so: arma de duas maos nao sai
  pararCurativo(pers[atual], 'atacou');
  if (ARMA.tipo === 'corpo') { golpear(); return; }
  const e = pers[atual];
  if (arma.espera > 0 || arma.recarregando && (ARMA.recarga === 'pente' || arma.cartuchos === 0)) return;
  if (arma.cartuchos <= 0) { som('sem_municao'); comecarRecarga(); return; }
  arma.recarregando = false;
  arma.cartuchos--; arma.espera = ARMA.cadencia; arma.bombeou = !(ARMA.som && ARMA.som.bomba); arma.mostrar = ARMA_NA_PATA; arma.clarao = 0.07; arma.ocioso = 0;
  arma.mira = 1.4; arma.angulo = 0; arma.fora = 1;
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
    chumbos.push({ x: b.x, y: b.alto, desce: b.desce, vx: Math.cos(r) * v * e.olha, vy: Math.sin(r) * v, dist: 0, tiro: reg, px: b.x, py: b.alto, dano: ARMA.dano, alcance: ARMA.alcance, virote: ARMA.projetil === 'virote' });
  }
  // recuo
  e.vx -= e.olha * (e.noChao ? ARMA.recuoChao : ARMA.recuoAr);
  if (!e.noChao) e.vy = Math.min(e.vy, e.vy - 40);
  tremor = Math.max(tremor, ARMA.projetil === 'virote' ? 0 : 0.14 * Math.min(1.4, (ARMA.recuoChao || 100) / 110 + 0.3));
  if (ARMA.clarao) for (let i = 0; i < 2 + ARMA.clarao; i++) parts.push({ x: b.x, y: b.y, vx: e.olha * (20 + Math.random() * 25), vy: -8 - Math.random() * 14, vida: 0.3 + Math.random() * 0.2, cor: i % 2 ? '#d9d4cb' : '#b9b3aa', s: 2 });
  // automatica e pistola: a capsula pula na hora do tiro (escopeta: na bombeada; revolver e serrada: na recarga)
  if (ARMA.capsula && !(ARMA.som && ARMA.som.bomba) && ARMA.recargaAnim === 'pente') soltarCapsula(e, e.x + e.w / 2 + e.olha * 10, b.y - 1, ARMA.capsula);
  fazerRuido(b.x, ARMA.ruido, 'tiro');
  evento('atirou', { tiro: id, arma: arma.id, direcao: reg.direcao, naDirecaoDe: perto });
  somArma('tiro', 'tiro', { tiro: id });
}
function comecarRecarga() {
  if (ARMA.tipo !== 'fogo' || arma.cartuchos >= ARMA.cartuchos || arma.recarregando) return;
  if (arma.reserva !== null && arma.reserva <= 0) return;   // nao sobrou municao
  arma.recarregando = true; arma.mira = 0;
  arma.tRecarga = ARMA.recarga === 'pente' ? ARMA.recargaTotal : ARMA.recargaPorCartucho;
  if (ARMA.recarga === 'pente') somArma('recarga', 'recarga', { arma: arma.id });   // o som do pente e um so, longo: toca no comeco
  // revolver e cano serrado: abre e joga fora os cartuchos usados
  if (ARMA.capsula && (arma.id === 'revolver' || ARMA.recargaAnim === 'quebra')) {
    const e = pers[atual];
    for (let i = arma.cartuchos; i < ARMA.cartuchos; i++) soltarCapsula(e, e.x + e.w / 2 + e.olha * 8, e.y + e.h - 18, ARMA.capsula, Math.random() * 20);
  }
}

// ---------- golpe corpo a corpo ----------
function golpear() {
  const e = pers[atual];
  if (arma.espera > 0 || arma.golpe) return;
  arma.espera = ARMA.cadencia; arma.golpe = { t: 0, hit: false, dir: e.olha }; arma.mostrar = ARMA_NA_PATA; arma.ocioso = 0; arma.fora = Math.max(arma.fora, 0.7);
  e.vx += e.olha * (ARMA.avanco || 0);
  gastarFolego(e, FL.golpe[ARMA.estilo] || FL.golpe.golpe);   // sistemas/sobrevivencia.js
  totalTiros.golpes++;
  somArma('golpe', 'golpe', { arma: arma.id });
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
  let acertos = golpeNoChefe(caixa, dir, ARMA, reg) + golpeEmZumbis(caixa, dir, ARMA, reg);   // sistemas/zumbis.js
  for (const a of alvos) {
    if (a.caido && a.tipo !== 'lata') continue;
    if (a.x + a.w < caixa.x || a.x > caixa.x + caixa.w || a.y + a.h < caixa.y || a.y > caixa.y + caixa.h) continue;
    acertou(a, { tiro: reg, dist: 999, vx: dir * 120, x: dir > 0 ? a.x : a.x + a.w, y: a.y + a.h / 2, dano: { perto: ARMA.dano, longe: ARMA.dano, pertoPx: 1 } });
    acertos++;
  }
  if (acertos > 0) {
    totalTiros.golpesQueAcertaram++;
    somArma('acerta', 'golpe_acerta', { arma: arma.id });
    tremor = Math.max(tremor, ARMA.estilo === 'pesado' ? 0.18 : 0.1);
    if (arma.durabilidade !== null) { arma.durabilidade--; if (arma.durabilidade <= 0) quebrarArma(); }
  }
  evento('golpe_resultado', { arma: reg.arma, acertos });
}

function passoArma(dt) {
  arma.mostrar = Math.max(0, arma.mostrar - dt);
  arma.clarao = Math.max(0, arma.clarao - dt);
  arma.mira = Math.max(0, arma.mira - dt);
  tremor = Math.max(0, tremor - dt);
  if (arma.espera > 0) {
    arma.espera -= dt;
    if (!arma.bombeou && arma.espera < ARMA.cadencia * 0.45) {
      arma.bombeou = true; somArma('bomba', 'bomba');
      const e = pers[atual];
      if (ARMA.capsula) soltarCapsula(e, e.x + e.w / 2 + e.olha * 9, e.y + e.h - 24, ARMA.capsula);
    }
  }
  if (ARMA.automatica && arma.segurando && arma.espera <= 0 && !arma.recarregando && arma.cartuchos > 0 && !cenaAtiva()) atirar();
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
      arma.tRecarga -= dt * ritmoRecarga(pers[atual]);   // com dor recarrega mais devagar (sistemas/sofrer.js)
      if (arma.tRecarga <= 0) {
        if (ARMA.recarga === 'pente') {
          const falta = ARMA.cartuchos - arma.cartuchos, poe = arma.reserva === null ? falta : Math.min(falta, arma.reserva);
          arma.cartuchos += poe; if (arma.reserva !== null) arma.reserva -= poe;
          arma.recarregando = false; arma.mostrar = Math.max(arma.mostrar, 1.2); evento('recarregou', { arma: arma.id });
        } else if (arma.reserva !== null && arma.reserva <= 0) arma.recarregando = false;
        else {
          arma.cartuchos++; if (arma.reserva !== null) arma.reserva--;
          somArma('recarga', 'recarga', { cartuchos: arma.cartuchos });
          if (arma.cartuchos >= ARMA.cartuchos || (arma.reserva !== null && arma.reserva <= 0)) { arma.recarregando = false; arma.mostrar = Math.max(arma.mostrar, 1.2); evento('recarregou', { arma: arma.id }); }
          else arma.tRecarga = ARMA.recargaPorCartucho;
        }
      }
    }
  }
  // sacar e guardar
  const quer = querArmaNaPata(pers[atual]);
  arma.fora = Math.max(0, Math.min(1, arma.fora + (quer ? dt / 0.2 : -dt / 0.28)));
  // a arma vira devagar ate o angulo da pose (levantar, abaixar)
  arma.angulo += (anguloDescanso(pers[atual]) - arma.angulo) * (1 - Math.exp(-dt * 16));
  // cartuchos vazios caindo
  for (let i = capsulas.length - 1; i >= 0; i--) {
    const c = capsulas[i]; c.vida -= dt;
    if (c.vida <= 0) { capsulas.splice(i, 1); continue; }
    if (c.bateu && c.vy === 0) continue;
    c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.y >= c.chao) {
      c.y = c.chao;
      if (!c.bateu) { c.bateu = true; c.vy *= -0.35; c.vx *= 0.5; som('capsula'); } else { c.vy = 0; c.vx = 0; }
    }
  }
  for (let i = cravados.length - 1; i >= 0; i--) if ((cravados[i].vida -= dt) <= 0) cravados.splice(i, 1);
  // chumbos (2 subpassos pra nao atravessar a lata)
  for (let i = chumbos.length - 1; i >= 0; i--) {
    const c = chumbos[i]; let morreu = false;
    c.px = c.x; c.py = c.y;
    for (let k = 0; k < 2 && !morreu; k++) {
      const h = dt / 2;
      c.x += c.vx * h; c.y += c.vy * h; c.dist += Math.hypot(c.vx, c.vy) * h;
      const tx = Math.floor(c.x / T), ty = Math.floor(c.y / T);
      if (ty >= 0 && ty < LINS && tx >= 0 && tx < COLS && mapa[ty][tx] !== 0) {
        morreu = true;
        if (c.virote) { som('virote_bate'); cravados.push({ x: c.x, y: c.y + c.desce, f: Math.sign(c.vx) || 1, vida: 5 }); if (cravados.length > 12) cravados.shift(); break; }
        som('chumbo_parede', { bloco: mapa[ty][tx] });
        parts.push({ x: c.x - Math.sign(c.vx) * 1, y: c.y, vx: -Math.sign(c.vx) * 15, vy: -15, vida: 0.25, cor: mapa[ty][tx] === 3 ? '#e9d36a' : '#cbbca4', s: 1 });
        break;
      }
      for (const a of alvos) {
        if (a.caido && a.tipo !== 'lata') continue;
        if (c.x >= a.x && c.x < a.x + a.w && c.y >= a.y && c.y < a.y + a.h) { acertou(a, c); morreu = true; break; }
      }
      if (!morreu && (chumboNoChefe(c) || chumboEmZumbi(c))) morreu = true;   // sistemas/zumbis.js
      if (c.dist > c.alcance || c.x < 0 || c.x > LARG) morreu = true;
    }
    if (morreu) { chumbos.splice(i, 1); c.tiro.vivos--; if (c.tiro.vivos === 0) fecharTiro(c.tiro); }
  }
}
function fecharTiro(reg) {
  if (reg.acertos > 0) totalTiros.disparosQueAcertaram++;
  evento('tiro_resultado', { tiro: reg.id, arma: reg.arma, acertos: reg.acertos, de: reg.chumbos, alvos: reg.alvos });
}

// segurar o botao de atirar (armas automaticas)
{
  const solta = () => { arma.segurando = false; };
  const tecla = ev => ev.code === 'KeyJ' || ev.code === 'KeyX' || ev.code === 'KeyF';
  window.addEventListener('keydown', ev => { if (tecla(ev)) arma.segurando = true; });
  window.addEventListener('keyup', ev => { if (tecla(ev)) solta(); });
  window.addEventListener('blur', solta);
  const bt = document.getElementById('atirar');
  if (bt && bt.addEventListener) {
    bt.addEventListener('pointerdown', () => { arma.segurando = true; });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bt.addEventListener(n, solta);
  }
}

// ---------- na pata ou guardada ----------
// maos ocupadas ou caido: a arma fica no corpo
function patasOcupadas(e) {
  if (!e || dialogo.ativo || e.pegando || (e.acao && e.acao.trava) || guardaPraCuidar(e)) return true;   // curando, mancando, com dor ou exausto: guardada
  if (typeof poseAgarrao === 'function' && poseAgarrao(e)) return true;
  const s = typeof saude !== 'undefined' ? saude[e.id] : null;
  return !!(s && s.morto > 0);
}
function zumbiPerto(e) {
  return typeof zumbis !== 'undefined' && zumbis.some(z => z.estado !== 'morto' && Math.abs(z.x + z.w / 2 - e.x - e.w / 2) < 170 && Math.abs(z.y + z.h - e.y - e.h) < 48);
}
// na pata: acabou de usar ou trocar, recarregando, golpeando ou com zumbi por perto
function querArmaNaPata(e) { return !patasOcupadas(e) && (arma.mostrar > 0 || arma.recarregando || !!arma.golpe || arma.mira > 0 || zumbiPerto(e)); }

// onde cada arma fica guardada (olhando pra direita: x = px pra frente do meio, alt = px acima do pe, ang = graus)
// vira = a ponta vai pra tras; meio = por onde a arma passa no caminho ate a pata (por cima do ombro ou por baixo)
const GUARDAS = {
  costas: { x: -9, alt: 17, ang: -46, vira: true, meio: -70 },
  cintura: { x: 4, alt: 17, ang: 76, coldre: [4, 11] },
  bainha: { x: 2, alt: 15, ang: 28, vira: true, meio: 90, coldre: [5, 19] },
};
const guardaDaArma = () => GUARDAS[ARMA.guardada] || GUARDAS.costas;
const suaveArma = k => k * k * (3 - 2 * k);
const ATRAS = 0.25;   // ate aqui do caminho costas -> pata a arma ainda e desenhada atras do corpo
// entre guardada (k = 0) e na pose P (k = 1)
function entreGuardaEPata(P, k, olha) {
  const G = guardaDaArma(), s = suaveArma(k), Q = { x: misturarArma(G.x, P.x, s), alt: misturarArma(G.alt, P.alt, s), img: olha };
  if (!G.vira) Q.ang = misturarArma(G.ang, P.ang, s);
  else if (G.meio > 0) {   // bainha: passa por baixo
    if (s < 0.5) { Q.img = -olha; Q.ang = misturarArma(G.ang, G.meio, s * 2); } else Q.ang = misturarArma(G.meio, P.ang, s * 2 - 1);
  } else if (s < ATRAS) { Q.img = -olha; Q.ang = misturarArma(G.ang, G.meio, s / ATRAS); }   // das costas: levanta atras do ombro...
  else Q.ang = misturarArma(-50, P.ang, (s - ATRAS) / (1 - ATRAS));                          // ...e sai pela frente ja inclinada (nunca em pe na cara)
  if (G.vira && G.meio > 0) Q.alt += Math.sin(Math.PI * s) * 9;   // a lamina passa por baixo sem arrastar no chao
  return Q;
}

// ---------- a arma na mao ----------
// Coordenadas da pose, olhando pra direita: x = px pra frente do meio do personagem, alt = px acima do pe.
function anguloDescanso(e) {
  const p = ARMA.pose || {};
  if (ARMA.tipo === 'fogo') {
    if (arma.recarregando) return { cartucho: -22, pente: -18, quebra: 8, besta: 38 }[ARMA.recargaAnim] || 0;
    if (arma.mira > 0) return 0;
  }
  if (!e) return p.solta || 0;
  const base = e.anim === 'correr' ? p.correndo || 0 : p.solta || 0;
  return e.noChao ? base : base - Math.max(-12, Math.min(12, e.vy / 25));
}
// quanto o tronco do personagem saiu do lugar (respirar, andar, levar golpe): a arma vai junto
function deslocCorpo(e) {
  const V = typeof poseAcao === 'function' ? poseAcao(e) : null;
  if (V) return [V.tron || 0, -(V.est || 0) + (V.afunda || 0)];
  const v = e.viv;
  if (!v || e.anim === 'correr' || !e.noChao) return [0, 0];
  return [Math.round(v.inc * 0.5 + v.lurch), -Math.round(v.est)];
}
const misturarArma = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
// golpe: puxa pra tras por baixo ate o ombro, passa por cima, desce rapido, fica baixa um instante e volta
const GOLPES = {   // [angulo, x, alt] de cada momento
  golpe: { prepara: [-182, -2, 21], bate: [12, 10, 20], fim: [48, 9, 16] },
  pesado: { prepara: [-182, -2, 21], bate: [28, 8, 18], fim: [52, 7, 15] },
  estocada: { prepara: [0, 0, 19], bate: [0, 13, 21], fim: [6, 11, 20] },
};
function poseGolpe() {
  const p = ARMA.pose || {}, K = GOLPES[ARMA.estilo] || GOLPES.golpe, parado = [arma.angulo, p.x || 8, p.alt || 18];
  const mix = (a, b, k) => [0, 1, 2].map(i => misturarArma(a[i], b[i], k));
  const g = arma.golpe;
  if (!g) return { m: arma.golpeFim > 0 ? mix(parado, K.fim, arma.golpeFim / 0.14) : parado, rastro: null };
  const t1 = ARMA.golpeTempo * 0.65, t2 = ARMA.golpeTempo + 0.02, t = g.t;
  const puxa = K.prepara[0] < -90 ? [K.prepara[0] + 360, K.prepara[1], K.prepara[2]] : K.prepara;
  if (t < t1) return { m: mix([p.solta || 0, p.x || 8, p.alt || 18], puxa, Math.sin(t / t1 * Math.PI / 2)), rastro: null };
  if (t < t2) { const m = mix(K.prepara, K.bate, (t - t1) / (t2 - t1)); return { m, rastro: { de: K.prepara[0], ate: m[0], a: 0.75 } }; }
  const k = (t - t2) / 0.1;
  return { m: mix(K.bate, K.fim, k), rastro: t < t2 + 0.06 ? { de: misturarArma(K.prepara[0], K.bate[0], k + 0.3), ate: K.bate[0], a: 0.6 * (1 - (t - t2) / 0.06) } : null };
}

// ---------- patas e bracos ----------
// O personagem segura com o BRACO DELE: o corpo troca pra folha sem braco (nome + Arma1 / Arma2) e o braco vai do ombro
// ate o cabo (imagemBraco, sistemas/armas_arte.js). Ordem: braco de longe, corpo, arma, dedos de longe, braco de perto.
const COR_PATA_PADRAO = { cor: '#b9a48c', sombra: '#8f7c66', contorno: '#1b1310' };
function coresPata(quem) { return MAOS_ARMA[quem] || COR_PATA_PADRAO; }
// ombros em cada quadro (coluna, linha do quadro de 52x64): [perto x, perto y, longe x, longe y]. O corpo dos tres e o mesmo.
const OMBRO_PARADO = [21, 39, 32, 39];
const OMBROS = {
  andar: [[21, 40, 32, 40], [22, 41, 33, 41], [23, 40, 33, 40], OMBRO_PARADO, [23, 40, 33, 41], [23, 41, 33, 42], [23, 40, 33, 40], [23, 39, 33, 39]],
  correr: [[22, 40, 32, 40], [24, 39, 33, 40], [24, 38, 34, 38], [24, 39, 34, 39], [24, 40, 33, 40], [22, 40, 33, 40], [22, 39, 33, 39], [22, 38, 33, 38]],
  pulo: [[21, 42, 32, 42], [24, 38, 34, 38], [24, 38, 34, 38], [22, 41, 32, 41], [21, 41, 32, 41]],
};
const OMBRO_DE = { lm: [23, 41, 36, 41] };
// ator de cena andando ou correndo armado: quanto o tronco dele desce em cada quadro (px, contra o parado); a arma e os ombros vao junto
const BALANCO_ATOR = { lm: { andar: [1, 2, 1, 0, 1, 2, 1, 0], correr: [0, 0, 3, 2, 0, 0, 2, 2] } };
function folhaComArma(nome, duas) { const n = nome + (duas ? 'Arma2' : 'Arma1'); return imgs[n] ? n : null; }
function bracoArma(c, x0, y0, x1, y1, cor, contorno) {   // tira grossa (o couro do coldre e da bainha)
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const ponto = i => [x0 + Math.round((x1 - x0) * i / n), y0 + Math.round((y1 - y0) * i / n)];
  for (let i = 0; i <= n; i++) { const [x, y] = ponto(i); px(c, x - 2, y - 1, 5, 3, contorno); px(c, x - 1, y - 2, 3, 5, contorno); }
  for (let i = 0; i <= n; i++) { const [x, y] = ponto(i); px(c, x - 1, y - 1, 3, 3, cor); }
}
// cartucho (ou bala) na ponta dos dedos, pente, virote
function desenharMunicaoNaMao(c, x, y, tipo, f) {
  if (tipo === 'vermelha') { px(c, x - 2, y - 5, 4, 6, '#160f18'); px(c, x - 1, y - 4, 2, 3, '#e8695a'); px(c, x - 1, y - 1, 2, 1, '#e2b045'); }
  else if (tipo === 'latao') { px(c, x - 1, y - 5, 3, 5, '#160f18'); px(c, x, y - 4, 1, 3, '#e2b045'); }
  else if (tipo === 'pente') { px(c, x - 3, y - 7, 6, 8, '#160f18'); px(c, x - 2, y - 6, 4, 6, '#4d5564'); px(c, x - 2, y - 6, 1, 6, '#848fa1'); }
  else if (tipo === 'virote') { px(c, x - 7, y - 3, 15, 3, '#160f18'); px(c, x - 6, y - 2, 13, 1, '#725139'); px(c, f > 0 ? x + 6 : x - 7, y - 2, 2, 1, '#eef3fa'); px(c, f > 0 ? x - 6 : x + 5, y - 2, 2, 1, '#c0372e'); }
}
// fogo na boca do cano
function desenharClarao(c, x, y, f, tam) {
  const g = (dx, dy, w, h, cor) => px(c, f > 0 ? x + dx : x - dx - w, y + dy, w, h, cor);
  const L = 3 + tam * 3, H = 1 + tam;
  g(0, -H, 3, H * 2 + 1, '#ff9d2e'); g(1, -1, L, 3, '#ffb43c'); g(L + 1, 0, tam + 1, 1, '#ff9d2e');
  g(1, -H - 1, 1, 2, '#ffb43c'); g(1, H, 1, 2, '#ffb43c'); g(3, -H, 2, 1, '#ff9d2e'); g(3, H, 2, 1, '#ff9d2e');
  g(0, -Math.max(1, H - 1), 2 + tam, Math.max(1, H - 1) * 2 + 1, '#ffe27a'); g(2, 0, L - 2, 1, '#fff6cc'); g(0, -1, 2, 3, '#ffffff');
}
// rastro do golpe: um arco claro na ponta da arma
function desenharRastro(c, hx, hy, raio, f, R) {
  const n = Math.max(3, Math.round(Math.abs(R.ate - R.de) / 6));
  for (let i = 0; i <= n; i++) {
    const a = (R.de + (R.ate - R.de) * i / n) * Math.PI / 180, forca = R.a * (0.25 + 0.75 * i / n);
    for (let k = 0; k < 3; k++) {
      const r = raio - k * 2;
      px(c, hx + Math.round(f * Math.cos(a) * r), hy + Math.round(Math.sin(a) * r), 2, 2, 'rgba(255,255,255,' + (forca * (1 - k * 0.33)).toFixed(2) + ')');
    }
  }
}

// calcula onde vai cada coisa da arma "id" segurada por "quem": (cx, pes) = meio e pe do personagem na tela;
// P = { ang, x, alt, ...extras }; f = pra onde ele olha; P.img = pra onde a arma aponta (so difere sacando das costas)
// O = { perto: [x, y], longe: [x, y] (ombros na tela), semPerto (braco arrancado: segura com o de longe) }
const PEITO = 7;   // mao de longe ate aqui (px pra frente do meio) passa na frente do peito; mais longe, o ombro fica atras do corpo
function montarSegurada(id, quem, cx, pes, f, P, O) {
  const A = ARTE_ARMAS[ARMAS[id].visual], D = ARMAS[id], C = coresPata(quem), aj = C.ajuste || [0, 0], img = P.img || f;
  const X = v => cx + Math.round(v - cx), Y = v => pes + Math.round(v - pes);
  const h = [X(cx + f * (P.x + aj[0])), Y(pes - (P.alt + aj[1]))];
  const ponto = q => { const d = pontoArte(D.visual, q, P.ang, img); return [h[0] + d[0], h[1] + d[1]]; };
  const duas = !O.semPerto && (P.mao2 !== undefined ? P.mao2 !== null : !!(D.pose || {}).duas);
  let m2 = !duas ? null : P.mao2 ? [X(P.mao2[0]), Y(P.mao2[1])] : ponto(A.apoio);
  // arma levantada (ou saindo das costas): o que sobe do queixo passa atras da cabeca; puxada pra tras do lado do corpo, fica inteira na frente
  const praTras = P.ang > 105 || P.ang < -150, nuca = (D.tipo === 'corpo' || !!P.sacando) && (P.ang < -30 || praTras);
  if (m2 && nuca && !P.sacando) m2 = [h[0] + f * 4, Math.max(h[1] + 1, O.perto[1] + 2)];   // puxando o golpe: as duas patas juntas no cabo
  const k2 = P.pega2 === undefined ? 1 : P.pega2;   // sacando: a mao de longe sai do lado do corpo e vem pegar a arma
  if (m2 && k2 < 1) { const r = [O.longe[0] + f * 2, O.longe[1] + 6]; m2 = [Math.round(misturarArma(r[0], m2[0], k2)), Math.round(misturarArma(r[1], m2[1], k2))]; }
  // braco nao estica que nem elastico: esticando muito, o ombro vai junto (ate 3 px)
  const perto = O.perto.slice(), longe = O.longe.slice();
  const avanca = (s, m) => { const falta = Math.hypot(m[0] - s[0], m[1] - s[1]) - 12; if (falta > 0) s[0] += Math.sign(m[0] - s[0]) * Math.min(3, Math.round(falta / 2)); };
  avanca(perto, h); if (O.semPerto) avanca(longe, h); else if (m2) avanca(longe, m2);
  return { id, quem, D, A, C, P, f, img, h, m2, perto, longe, semPerto: !!O.semPerto, k2, pega: !!m2 && k2 >= 1 && !nuca && (!P.mao2 || !!P.telha), cx,
    nuca, praTras: nuca && praTras, queixo: O.perto[1] - 4, ponto };
}
const maoDeLonge = H => H.semPerto ? H.h : H.m2;
const longeAtras = H => { const m = maoDeLonge(H); return !!m && (m[0] - H.cx) * H.f > PEITO; };
function armaDaSegurada(c, H) { desenharArte(c, H.D.visual, H.h[0], H.h[1], H.img, H.P.ang, H.P.partes); }
// antes do corpo: o braco de longe (o ombro some atras do tronco) e a arma levantada atras da cabeca
function desenharSeguradaTras(c, H) {
  if (H.soBraco) return;
  const { P, D, A, h, img } = H;   // o rastro do golpe passa por tras da cabeca
  if (P.rastro && D.estilo !== 'estocada') desenharRastro(c, h[0], h[1], A.ponta - A.cabo[0], img, P.rastro);
  if (P.rastro && D.estilo === 'estocada') for (let i = 0; i < 3; i++) px(c, img > 0 ? h[0] - 8 - i : h[0] - 1 + i, h[1] - 4 + i * 4, 9, 1, 'rgba(255,255,255,' + (P.rastro.a * 0.8).toFixed(2) + ')');
  if (H.nuca && !H.praTras) armaDaSegurada(c, H);
  if (longeAtras(H)) desenharBraco(c, H.quem, H.C, true, H.longe, maoDeLonge(H), H.f);
}
// depois do corpo
function desenharSeguradaFrente(c, H) {
  const { P, D, A, C, f, img, h, m2 } = H;
  if (!H.soBraco) {
    if (maoDeLonge(H) && !longeAtras(H)) desenharBraco(c, H.quem, C, true, H.longe, maoDeLonge(H), f);
    if (H.nuca && !H.praTras) { c.save(); c.beginPath(); c.rect(h[0] - 60, H.queixo, 120, 80); c.clip(); armaDaSegurada(c, H); c.restore(); }   // o que passa do queixo fica atras da cabeca
    else armaDaSegurada(c, H);
    const d = H.pega ? m2 : H.semPerto ? h : null;
    if (d) { px(c, d[0] - 2, d[1], 5, 4, C.contorno); for (let i = -1; i <= 1; i++) px(c, d[0] + i, d[1] + 1, 1, 2, i ? C.sombra : C.cor); }   // os dedos de longe fechando por cima
    if (P.na2) desenharMunicaoNaMao(c, m2 ? m2[0] : h[0], m2 ? m2[1] : h[1], P.na2, f);
    if (P.caindo) desenharMunicaoNaMao(c, Math.round(P.caindo[0] - H.cx) + H.cx, P.caindo[1], 'pente', f);
  }
  if (!H.semPerto) desenharBraco(c, H.quem, C, false, H.perto, h, f, H.sujo);
  if (P.clarao && D.clarao && !H.soBraco) { const b = H.ponto(A.boca); desenharClarao(c, b[0], b[1], img, D.clarao); }
}

// a pose de agora (arma na mao do personagem jogado)
function poseArma(e, cx, pes) {
  const p = ARMA.pose || {}, f = e.olha, A = ARTE_ARMAS[ARMA.visual];
  if (ARMA.tipo === 'corpo') {
    const G = poseGolpe();
    return { ang: G.m[0], x: G.m[1], alt: G.m[2], rastro: G.rastro };
  }
  // fogo: a altura da mao sai da altura do tiro (o cano fica onde a bala nasce)
  const P = { ang: arma.angulo, x: p.x || 6, alt: ARMA.boca[1] + (A.boca[1] - A.cabo[1]), partes: null, clarao: arma.clarao > 0 };
  if (arma.mira > 0 && arma.espera > ARMA.cadencia - 0.08) { const coice = ARMA.clarao || 0; P.x -= coice; P.ang = -coice * (p.duas ? 2 : 7); }   // coice
  const ciclo = 1 - Math.max(0, arma.espera) / ARMA.cadencia;   // 0 logo depois do tiro, 1 pronta
  if (ARMA.som && ARMA.som.bomba && arma.espera > 0 && ciclo > 0.4 && ciclo < 0.7) {   // bombeando: a telha vai pra tras e a mao junto
    P.telha = true; P.partes = { bomba: [-4, 0] }; const d = pontoArte(ARMA.visual, [A.apoio[0] - 4, A.apoio[1]], P.ang, f);
    P.mao2 = [cx + f * (P.x + (coresPata(e.id).ajuste || [0])[0]) + d[0], pes - (P.alt + (coresPata(e.id).ajuste || [0, 0])[1]) + d[1]];
  }
  if (ARMA.recargaAnim === 'besta') P.partes = arma.cartuchos > 0 ? null : { cordaArmada: false, cordaSolta: true, virote: false };
  if (!arma.recarregando) return P;
  // ---- recarregando ----
  const total = ARMA.recarga === 'pente' ? ARMA.recargaTotal : ARMA.recargaPorCartucho, k = Math.max(0, Math.min(1, 1 - arma.tRecarga / total));
  const aj = coresPata(e.id).ajuste || [0, 0], hx = cx + f * (P.x + aj[0]), hy = pes - (P.alt + aj[1]);
  const porta = (() => { const d = pontoArte(ARMA.visual, ARMA.porta || A.apoio, P.ang, f); return [hx + d[0], hy + d[1]]; })();
  const cinto = [cx + f * 4, pes - 12 - aj[1]];   // de onde sai a municao
  const ir = (a, b, t) => [misturarArma(a[0], b[0], t), misturarArma(a[1], b[1], t)];
  if (ARMA.recargaAnim === 'cartucho') {
    P.mao2 = k < 0.7 ? ir(cinto, porta, k / 0.7) : ir(porta, cinto, (k - 0.7) / 0.6);
    P.na2 = k < 0.75 ? ARMA.capsula : null;
  } else if (ARMA.recargaAnim === 'pente') {
    if (k < 0.75) P.partes = { pente: false };
    if (k < 0.35) { P.caindo = [porta[0], porta[1] + (k * k) * 200]; if (P.caindo[1] > pes) P.caindo = [porta[0], pes]; }
    P.mao2 = k < 0.35 ? ir(porta, cinto, k / 0.3) : k < 0.75 ? ir(cinto, porta, (k - 0.4) / 0.3) : ir(porta, [porta[0] - f * 4, porta[1] - 4], Math.sin((k - 0.75) / 0.25 * Math.PI));
    P.na2 = k > 0.4 && k < 0.75 ? 'pente' : null;
  } else if (ARMA.recargaAnim === 'quebra') {
    const abre = k < 0.12 ? k / 0.12 : k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.1);
    P.partes = abre > 0.05 ? { cano: { graus: Math.round(abre * 8) * 5 } } : null;
    const poe = k > 0.25 && k < 0.75 ? (k - 0.25) * 4 % 1 : -1;   // dois cartuchos, um de cada vez
    P.mao2 = poe < 0 ? (k > 0.78 ? porta : cinto) : ir(cinto, porta, poe * 1.3);
    P.na2 = poe >= 0 && poe < 0.8 ? 'vermelha' : null;
  } else if (ARMA.recargaAnim === 'besta') {
    const puxa = [porta[0], porta[1]], frente = pontoArte(ARMA.visual, [22, 6], P.ang, f);
    if (k < 0.55) { P.mao2 = ir([hx + frente[0], hy + frente[1]], puxa, k / 0.5); P.partes = k < 0.45 ? { cordaArmada: false, cordaSolta: true, virote: false } : { virote: false }; }
    else if (k < 0.85) { P.mao2 = ir(cinto, [puxa[0] + f * 6, puxa[1]], (k - 0.55) / 0.3); P.na2 = 'virote'; P.partes = { virote: false }; }
    else P.partes = null;
  }
  return P;
}

// ---------- desenho ----------
// arma sozinha, com a boca do cano (ou a ponta) em (mx, my) e o angulo op.ang em graus. Espelha sozinho com f = -1.
function desenharArmaPeca(c, id, mx, my, f, op) {
  op = op || {};
  const A = ARTE_ARMAS[id]; if (!A) return;
  const ponta = A.boca || [A.ponta, A.cabo[1]], d = pontoArte(id, ponta, op.ang || 0, f);
  desenharArte(c, id, mx - d[0], my - d[1], f, op.ang || 0, op.partes || null);
  if (op.clarao) desenharClarao(c, mx, my, f, (ARMAS[id] && ARMAS[id].clarao) || 2);
}
// atores das cenas (sistemas/cena2.js e cena5.js): a escopeta nas maos deles. at.arma = 'machado' (ou outro id de dados/armas.json) troca a arma;
// arma de corpo vai um pouco mais alta que na fase (senao a lamina entra no chao) e op.pose = { ang, x, alt, rastro } manda no golpe.
function desenharArmaNoAtor(c, id, quem, cx, pes, f, op) {
  op = op || {};
  const at = cenaAtiva() && cena.atores[quem], v = at && at.viv;
  if (at && ARMAS[at.arma]) id = at.arma;
  const D = ARMAS[id], A = ARTE_ARMAS[D.visual], W = OMBRO_DE[quem] || OMBRO_PARADO, p = D.pose || {}, fria = D.tipo === 'corpo';
  const bal = at && !at.sentado && (BALANCO_ATOR[quem] || {})[at.anim]; if (bal) pes += bal[at.quadro % bal.length];
  const tron = v ? Math.round(v.inc * 0.5 + v.lurch) : 0, est = v ? Math.round(v.est) : 0;   // o ombro acompanha a respiracao
  const O = { perto: [cx + f * (W[0] - 26) + tron, pes - 63 + W[1] - est], longe: [cx + f * (W[2] - 26) + tron, pes - 63 + W[3] - est] };
  desenharSeguradaFrente(c, montarSegurada(id, quem, cx - f * (op.coice || 0), pes, f, Object.assign({ ang: fria ? Math.min(20, p.solta || 0) : op.ang || 0, x: p.x || 6, alt: fria ? (p.alt || 18) + 2 : D.boca[1] + (A.boca[1] - A.cabo[1]),
    partes: op.bombeou === false ? { bomba: [-4, 0] } : null, mao2: undefined, clarao: !!op.clarao }, op.pose), O));
}
// A arma na pata neste quadro (ou saindo do lugar onde estava guardada): null se esta guardada de vez ou as patas estao ocupadas.
// nome, q, tipo = quadro do sprite; (dx, ddy) = canto dele na tela; V = movimento das fatias (sistemas/movimento.js).
// Devolve o que desenharSeguradaTras / desenharSeguradaFrente precisam e .folha = a folha sem braco pro corpo usar.
function empunhar(e, nome, q, dy, tipo, dx, ddy, V) {
  if (!ARMA.visual || patasOcupadas(e) || arma.fora <= 0) return null;
  const f = e.olha, W = (OMBROS[tipo] || [])[q] || OMBRO_PARADO, s = saude[e.id], semPerto = !!(s && s.semBraco);
  const col = x => dx + (f > 0 ? x : QL - 1 - x) + (V ? V.tron : 0), lin = y => ddy + y - (V ? V.est : 0);
  const O = { perto: [col(W[0]), lin(W[1])], longe: [col(W[2]), lin(W[3])], semPerto };
  // a arma sobe, desce e vai pra frente junto com o corpo; atirando ela fica firme na altura de onde a bala sai
  const firme = arma.mira > 0 || !!arma.golpe, base = ddy + 63 - dy;
  const x = dx + QL / 2 + (V ? V.tron : 0) + (firme ? 0 : f * Math.round((W[0] - 21) / 2)), pes = base + (firme ? 0 : W[1] + dy - 40 - (V ? V.est : 0));
  let P = sofrerPose(e, poseArma(e, x, pes));
  const atras = guardaDaArma().vira && ARMA.guardada !== 'bainha' && suaveArma(arma.fora) < ATRAS;   // a arma ainda esta atras do corpo (desenharArmaCostas): so a pata indo buscar
  if (arma.fora < 1) {
    const Q = entreGuardaEPata(P, arma.fora, f), duas = P.mao2 !== undefined ? P.mao2 !== null : !!(ARMA.pose || {}).duas;
    Q.sacando = true;
    P = duas && arma.fora > 0.4 ? Object.assign(Q, { mao2: P.mao2, pega2: suaveArma((arma.fora - 0.4) / 0.6) }) : Object.assign(Q, { mao2: null });
  }
  const H = montarSegurada(arma.id, e.id, x, pes, f, P, O);
  H.soBraco = atras;
  H.sujo = sujeiraDoBraco(e);   // sangue e curativo no braco que segura (sistemas/sangue.js)
  H.folha = folhaComArma(nome, !!H.m2 || semPerto) || nome;
  return H;
}
// guardada no corpo: chamadas por motor/desenho.js no meio do desenho do personagem (dx, ddy = canto do quadro dele),
// entao ela acompanha quando ele agacha ou cai. desenharArmaCostas vem ANTES do sprite, desenharArmaNoCorpo depois.
const kGuardada = e => patasOcupadas(e) ? 0 : arma.fora;
function desenharArmaCostas(e, dx, ddy) {
  const G = guardaDaArma(), k = kGuardada(e);
  if (!ARMA.visual || ARMA.guardada === 'cintura' || ARMA.guardada === 'bainha' || suaveArma(k) >= ATRAS) return;
  const [ox, oy] = deslocCorpo(e), cx = dx + 26 + ox, pes = ddy + 63 + oy, aj = coresPata(e.id).ajuste || [0, 0];
  const A = ARTE_ARMAS[ARMA.visual], p = ARMA.pose || {};
  const Q = entreGuardaEPata({ x: p.x || 6, alt: ARMA.tipo === 'fogo' ? ARMA.boca[1] + (A.boca[1] - A.cabo[1]) : p.alt || 18, ang: p.solta || 0 }, k, e.olha);
  desenharArte(ctx, ARMA.visual, cx + Math.round(e.olha * (Q.x + aj[0])), pes - Math.round(Q.alt + aj[1]), Q.img, Q.ang, null);
}
function desenharArmaNoCorpo(e, dx, ddy) {
  if (!ARMA.visual) return;
  const G = guardaDaArma(), k = kGuardada(e), f = e.olha, C = coresPata(e.id), aj = C.ajuste || [0, 0];
  const [ox, oy] = deslocCorpo(e), cx = dx + 26 + ox, pes = ddy + 63 + oy;
  const cintura = ARMA.guardada === 'cintura' || ARMA.guardada === 'bainha';
  if (!cintura) {
    // a bandoleira cruzando o peito
    if (suaveArma(k) < ATRAS) for (let i = 0; i <= 10; i++) { const x = cx + f * (4 - i) - 1, y = pes - aj[1] - 23 + i; px(ctx, x, y - 1, 2, 1, '#160f18'); px(ctx, x, y, 2, 1, '#6b4128'); px(ctx, x, y + 1, 2, 1, '#160f18'); }
    return;
  }
  if (k > 0) return;   // saindo do coldre: desenharArma cuida
  const hx = cx + Math.round(f * (G.x + aj[0])), hy = pes - Math.round(G.alt + aj[1]), img = G.vira ? -f : f;
  desenharArte(ctx, ARMA.visual, hx, hy, img, G.ang, null);
  const A = ARTE_ARMAS[ARMA.visual], ate = d => { const q = pontoArte(ARMA.visual, [A.cabo[0] + d, A.cabo[1] + 1], G.ang, img); return [hx + q[0], hy + q[1]]; };
  const [a, b] = [ate(G.coldre[0]), ate(G.coldre[1])];
  bracoArma(ctx, a[0], a[1], b[0], b[1], '#6b4128', '#160f18');   // o coldre (ou a bainha) de couro
  px(ctx, a[0] - 1, a[1] - 1, 2, 1, '#a9784c');
}
// caido no chao: a arma fica largada do lado dele (nunca some)
function desenharArmaCaida(e, cx, cy) {
  if (!ARMA.visual || !e.noChao) return;
  desenharArteDeitada(ctx, ARMA.visual, finoArma(e.x + e.w / 2 - cx) + e.olha * 24, finoArma(e.y + e.h - cy) + 1);
}
// arma deitada no chao (item pra pegar): mx = meio, my = chao
function desenharArmaIcone(c, id, mx, my) { if (ARMAS[id]) desenharArteDeitada(c, ARMAS[id].visual, mx, my + 1); }
function desenharChumbos(cx, cy) {
  for (const v of cravados) { const x = finoArma(v.x - cx), y = finoArma(v.y - cy); px(ctx, v.f > 0 ? x - 7 : x, y, 8, 1, '#725139'); px(ctx, v.f > 0 ? x - 8 : x + 7, y - 1, 2, 3, '#c0372e'); }
  for (const c of capsulas) { const x = finoArma(c.x - cx), y = finoArma(c.y - cy); px(ctx, x, y - 1, 2, 2, c.cor); px(ctx, x + (c.vx < 0 ? 2 : -1), y - 1, 1, 2, c.base); }
  for (const c of chumbos) {
    if (c.virote) {
      const f = Math.sign(c.vx) || 1, x = finoArma(c.x - cx), y = finoArma(c.y + c.desce - cy);
      px(ctx, f > 0 ? x - 8 : x - 1, y - 1, 10, 3, '#160f18'); px(ctx, f > 0 ? x - 7 : x, y, 8, 1, '#a9784c');
      px(ctx, f > 0 ? x + 1 : x - 2, y, 2, 1, '#eef3fa'); px(ctx, f > 0 ? x - 8 : x + 7, y - 1, 2, 3, '#c0372e');
      continue;
    }
    px(ctx, finoArma(c.px - cx), finoArma(c.py + c.desce - cy), 1, 1, 'rgba(255,240,190,.5)');
    px(ctx, finoArma(c.x - cx), finoArma(c.y + c.desce - cy), 2, 1, '#fff3c4');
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
