// ZUMBIS: andar, ver, ouvir tiro, arranhar, agarrar e morder (estilo Guts and Blackpowder), levar tiro por parte e o gore.
// Numeros em dados/zumbis.json. Feridas do jogador: sistemas/ferimento.js. Dor na camera: sistemas/dor.js.
// Agarrao (como no GnB, sem barra): agarra se o jogador anda na direcao dele ou fica parado, senao arranha.
// A luta dura alguns segundos e o personagem empurra sozinho. Morde se outro zumbi agarra junto ou no 3o agarrao seguido.
// Com 4 agarrando, o jogador e devorado. Sem os dois bracos o zumbi nao agarra, so morde de perto.

const ZB = ZD.zumbi, AG = ZD.agarrao, BOB = ZD.bob;
const zumbis = [], corpos = [], pedacos = [], gotas = [], pocas = [];
let zumbiN = 0, ultimoTiroOuvido = 0, tEmpurrao = 0;

// ---------- manchas de sangue que ficam no chao (uma camada do tamanho da fase) ----------
const manchas = novoCanvas(LARG, ALT), mctx = manchas.getContext('2d');
function pintarMancha(x, y, cor, w, h) { mctx.fillStyle = cor; mctx.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); }
const CORES_SANGUE = ['#8a1015', '#a8161c', '#c42a30', '#6e0b10'];
function jorrarSangue(x, y, n, dir, forca) {
  for (let i = 0; i < n; i++) {
    const v = (40 + Math.random() * 110) * (forca || 1);
    gotas.push({ x, y, vx: dir * v * (0.4 + Math.random()) + (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 120 * (forca || 1),
      s: Math.random() < 0.3 ? 2 : 1, cor: CORES_SANGUE[i % 4], vida: 2.5 });
  }
}
function pingarSangue(x, y) { gotas.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: 10, s: 1, cor: '#8a1015', vida: 2 }); }
function poca(x, yChao, max) { pocas.push({ x, y: yChao, r: 2, max: max || 16 }); if (pocas.length > 30) pocas.shift(); }
function carne(x, y, n, dir) {   // pedacinhos de carne e osso
  for (let i = 0; i < n; i++) gotas.push({ x, y, vx: dir * (30 + Math.random() * 120) + (Math.random() - 0.5) * 60, vy: -80 - Math.random() * 140,
    s: 2, cor: ['#7d1f22', '#c45a58', '#e2dcc4', '#5c0a0f'][i % 4], vida: 4, gruda: true });
}
function passoGotas(dt) {
  for (let i = gotas.length - 1; i >= 0; i--) {
    const g = gotas[i];
    g.vida -= dt; g.vy += 520 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 0.99;
    const tx = Math.floor(g.x / T), ty = Math.floor(g.y / T);
    if (solido(tx, ty) && ty >= 0) {
      // grudou: pinta no chao (ou na parede) e some
      const yc = g.vy > 0 ? ty * T : g.y;
      pintarMancha(g.x, yc, g.cor, g.s + 1 + (g.gruda ? 1 : 0), g.vy > 0 ? 2 : g.s + 1);
      if (g.vy > 0 && Math.random() < 0.35) pintarMancha(g.x + (Math.random() < 0.5 ? -1 : g.s + 1), yc, '#6e0b10', 1, 1);
      if (g.gruda) pintarMancha(g.x, yc - 1, g.cor, 2, 1);
      gotas.splice(i, 1); continue;
    }
    if (g.vida <= 0 || g.y > ALT) gotas.splice(i, 1);
  }
  for (const p of pocas) if (p.r < p.max) p.r = Math.min(p.max, p.r + dt * 5);
  if (gotas.length > 600) gotas.splice(0, gotas.length - 600);
}

// ---------- zumbis ----------
function novoZumbi(l) {
  const r = Math.random();
  const semDois = r < ZB.faltaDoisBracos, semUm = !semDois && r < ZB.faltaDoisBracos + ZB.faltaBraco;
  const lado = Math.random() < 0.5;
  return { id: l.id + '_' + (++zumbiN), lugar: l.id, x: l.col * T + T / 2 - ZB.w / 2, y: l.chao * T - ZB.h, w: ZB.w, h: ZB.h, vx: 0, vy: 0, noChao: false,
    olha: l.olha || -1, cabeca: l.cabeca || 0, vida: ZB.vida, vidaCabeca: ZB.vidaCabeca,
    bracos: { frente: semDois || (semUm && lado) ? 0 : ZB.vidaBraco, tras: semDois || (semUm && !lado) ? 0 : ZB.vidaBraco },
    area: [l.area[0] * T, l.area[1] * T], estado: 'vagando', t: 0, alvoX: null, tGolpe: 0.5, preparo: 0, atordoado: 0,
    quadro: 0, dist: 0, tGemido: 2 + Math.random() * 5, seguidos: [], furos: [], boca: 0, mordeu: false };
}
const LUGARES_Z = ZD.lugares.map(l => Object.assign({}, l, { tVolta: 0 }));
function nascerZumbis() { for (const l of LUGARES_Z) zumbis.push(novoZumbi(l)); }
let zumbisLigados = true;
// liga/desliga os zumbis da fase de teste (os testes de fisica desligam pra nao atrapalhar o percurso)
function ligarZumbis(v) {
  zumbisLigados = !!v;
  if (!v) { zumbis.length = 0; for (const e of pers) { const s = saude[e.id]; if (s) s.agarrado = null; } }
  else for (const l of LUGARES_Z) l.tVolta = l.volta + 1;
}
nascerZumbis();

function temBraco(z) { return z.bracos.frente > 0 || z.bracos.tras > 0; }
function centro(e) { return e.x + e.w / 2; }

function passoZumbis(dt) {
  if (dialogo.ativo) return;
  tEmpurrao = Math.max(0, tEmpurrao - dt);
  passoGotas(dt);
  passoPedacos(dt);
  passoAgarrao(dt);
  const j = pers[atual], sj = saude[j.id] || { morto: 0, agarrado: null };
  // ouviu tiro: vai ate onde foi o tiro
  const ult = ruidos[ruidos.length - 1];   // tiro ou golpe: cada arma tem o seu alcance de barulho (sistemas/arma.js)
  if (ult && ult.id !== ultimoTiroOuvido) {
    ultimoTiroOuvido = ult.id;
    for (const z of zumbis) if (Math.abs(centro(z) - ult.x) < (ult.raio || ZB.ouveTiro) && z.estado === 'vagando') { z.estado = 'investigando'; z.alvoX = ult.x; evento('zumbi_ouviu_tiro', { zumbi: z.id }); }
  }
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;   // morreu nesse quadro (tiro): sai da lista logo abaixo
    z.t += dt; z.tGolpe -= dt; z.boca = Math.max(0, z.boca - dt);
    const dx = centro(j) - centro(z), mesmoNivel = Math.abs((j.y + j.h) - (z.y + z.h)) < 34;
    const borda = Math.max(0, Math.abs(dx) - (j.w + z.w) / 2);
    const vivo = sj.morto <= 0;
    let quer = 0;   // pra onde quer andar
    if (z.atordoado > 0) {
      z.atordoado -= dt; if (z.atordoado <= 0) z.estado = 'perseguindo';
    } else if (z.estado === 'agarrando') {
      z.olha = Math.sign(dx) || z.olha;
      if (Math.random() < dt * 3) z.boca = 0.25;   // tentando morder
      // fica a um braco de distancia, com as maos no ombro; quando o personagem empurra, vai um pouco pra tras
      const g = sj.agarrado, longe = (j.w + z.w) / 2 + AG.distancia + (g && g.empurrando ? AG.recuoEmpurrao : 0);
      const alvo = centro(j) - z.olha * longe;
      moverX(z, (alvo - centro(z)) * Math.min(1, dt * 12));
    } else if (z.estado === 'preparando') {
      z.preparo -= dt;
      if (z.preparo <= 0) golpe(z, j, dx, borda, mesmoNivel);
    } else {
      // ve: pra frente longe, pra tras so encostando
      const ve = vivo && mesmoNivel && ((Math.sign(dx) === z.olha && Math.abs(dx) < ZB.visao) || Math.abs(dx) < ZB.visaoAtras + (j.w + z.w) / 2);
      if (ve && z.estado !== 'perseguindo') { z.estado = 'perseguindo'; evento('zumbi_viu', { zumbi: z.id, quem: j.id }); som('zumbi_gemido'); }
      if (z.estado === 'perseguindo') {
        if (!vivo || (!mesmoNivel && Math.abs(dx) > ZB.visao * 1.5) || Math.abs(dx) > ZB.visao * 2.2) { z.estado = 'vagando'; }
        else {
          z.olha = Math.sign(dx) || z.olha;
          if (borda <= ZB.alcance && mesmoNivel && z.tGolpe <= 0) { z.estado = 'preparando'; z.preparo = ZB.preparo; }
          else if (borda > 1) quer = z.olha;
        }
      } else if (z.estado === 'investigando') {
        const d = z.alvoX - centro(z);
        if (Math.abs(d) < 8) { z.estado = 'vagando'; z.alvoX = null; } else { z.olha = Math.sign(d); quer = z.olha; }
      } else {   // vagando: anda devagar de um lado pro outro na area
        if (z.alvoX === null || Math.abs(z.alvoX - centro(z)) < 6) { z.alvoX = z.area[0] + Math.random() * (z.area[1] - z.area[0]); z.t = -Math.random() * 3; }
        if (z.t > 0) { z.olha = Math.sign(z.alvoX - centro(z)) || z.olha; quer = z.olha; }
      }
    }
    const vel = z.estado === 'perseguindo' || z.estado === 'investigando' ? ZB.velPerseguir : ZB.velAndar;
    if (z.estado !== 'agarrando') {
      const alvoV = quer * vel;
      z.vx += (alvoV - z.vx) * Math.min(1, dt * (z.atordoado > 0 ? 3 : 6));
    } else z.vx = 0;
    z.vy = Math.min(FIS.quedaMax, z.vy + G * 1.6 * dt);
    const xAntes = z.x;
    moverX(z, z.vx * dt); moverY(z, z.vy * dt);
    if (quer && Math.abs(z.x - xAntes) < 0.01 && z.noChao && z.estado !== 'perseguindo') z.alvoX = null;   // bateu na parede: escolhe outro lugar
    // nao deixa cair no buraco: para na beirada
    const pe = Math.floor((z.y + z.h + 2) / T), frenteX = Math.floor((centro(z) + z.olha * (z.w / 2 + 2)) / T);
    if (z.noChao && !solido(frenteX, pe) && !solido(frenteX, pe + 1)) { z.x = xAntes; z.vx = 0; if (z.estado === 'vagando') z.alvoX = null; }
    // animacao do andar (8 quadros, pe nao escorrega)
    if (Math.abs(z.vx) > 2) { z.dist += Math.abs(z.vx) * dt; while (z.dist >= 6) { z.dist -= 6; z.quadro = (z.quadro + 1) % 8; } }
    z.tGemido -= dt;
    if (z.tGemido <= 0) { z.tGemido = 4 + Math.random() * 6; if (caixaNaTela(z.x, z.y, z.w, z.h)) som('zumbi_gemido', { zumbi: z.id }); }
    if (z.y > ALT + 60) z.vida = -1;
  }
  for (let i = zumbis.length - 1; i >= 0; i--) if (zumbis[i].vida <= 0 && zumbis[i].estado !== 'morto') matarZumbi(zumbis[i], null);
  for (let i = zumbis.length - 1; i >= 0; i--) if (zumbis[i].estado === 'morto') zumbis.splice(i, 1);
  // fase de teste: zumbi volta depois de um tempo
  if (zumbisLigados) for (const l of LUGARES_Z) {
    if (zumbis.some(z => z.lugar === l.id)) continue;
    l.tVolta += dt;
    if (l.tVolta > l.volta && !caixaNaTela(l.col * T - 20, (l.chao - 4) * T, 56, 64)) { l.tVolta = 0; zumbis.push(novoZumbi(l)); }
  }
}

// fim do preparo: agarra, arranha ou morde (sem bracos)
function golpe(z, j, dx, borda, mesmoNivel) {
  z.tGolpe = ZB.esperaGolpe;
  z.estado = 'perseguindo';
  const sj = saudeDe(j);
  if (!mesmoNivel || borda > ZB.alcance + 4 || sj.morto > 0) return;
  const dir = Math.sign(centro(j) - centro(z)) || 1;   // lado em que o jogador esta, visto do zumbi
  if (!temBraco(z)) {
    if (borda <= ZB.alcance - 3) { z.boca = 0.4; machucar(j, 'mordidaSemBraco', dir); evento('zumbi_mordeu', { zumbi: z.id, semBracos: true }); }
    return;
  }
  // como no GnB: indo na direcao dele ou parado = agarrao; fugindo = arranhao
  const parado = Math.abs(j.vx) < 15, indo = Math.sign(j.vx) === -dir && Math.abs(j.vx) >= 15;
  if ((parado || indo || sj.agarrado) && j.noChao) agarrar(z, j);
  else { machucar(j, 'arranhao', dir); evento('zumbi_arranhou', { zumbi: z.id }); }
}

function agarrar(z, j) {
  const s = saudeDe(j);
  z.estado = 'agarrando';
  z.seguidos = z.seguidos.filter(t => t > tempo - AG.janelaSeguidos); z.seguidos.push(tempo);
  som('zumbi_agarra');
  j.olha = Math.sign(centro(z) - centro(j)) || j.olha; j.vx = 0;
  if (!s.agarrado) {
    s.agarrado = { t: 0, dur: temFerida(j, 'perna') ? AG.tempoLutaPerna : AG.tempoLuta, zumbis: [z], mordido: false };
    reagir(j, { agarrado: true });
    evento('agarrado', { quem: j.id, zumbi: z.id, luta: s.agarrado.dur });
    dorGolpe(Math.sign(centro(j) - centro(z)), false);
  } else s.agarrado.zumbis.push(z);
  const g = s.agarrado;
  if (g.zumbis.length >= AG.devorarCom) { evento('devorado', { quem: j.id, zumbis: g.zumbis.length }); morrerPers(j, 'devorado'); return; }
  // morde: segundo zumbi agarrando junto, ou terceiro agarrao seguido do mesmo
  if (g.zumbis.length >= 2 || z.seguidos.length >= AG.terceiroSeguido) {
    z.boca = 0.6; g.mordido = true; z.seguidos = [];
    machucar(j, 'mordida', Math.sign(centro(j) - centro(z)));
    evento('zumbi_mordeu', { zumbi: z.id, porque: g.zumbis.length >= 2 ? 'outro zumbi agarrou junto' : 'terceiro agarrao seguido' });
    g.t = Math.min(g.t, g.dur - 1.6);   // depois da mordida ainda luta um pouco
  }
}
function passoAgarrao(dt) {
  for (const e of pers) {
    const s = saude[e.id]; if (!s) continue;
    if (s.empurrouT > 0) s.empurrouT -= dt;
    if (!s.agarrado) continue;
    const g = s.agarrado;
    g.zumbis = g.zumbis.filter(z => z.estado === 'agarrando');
    if (!g.zumbis.length) { soltarAgarrao(e, false); continue; }
    g.t += dt; e.vx = 0;
    // cabo de guerra em ritmo irregular: empurra (vai pra tras, braco esticado no peito do zumbi) / e puxado (vai pro zumbi)
    g.tLuta = (g.tLuta || 0) - dt;
    if (g.tLuta <= 0) {
      g.empurrando = !g.empurrando;
      g.tLuta = g.empurrando ? 0.25 + Math.random() * 0.2 : 0.3 + Math.random() * 0.35;
      if (g.empurrando) dorGolpe(0, false, 0.12);   // cada empurrao da um tranquinho na camera
    }
    const zdir = Math.sign(centro(g.zumbis[0]) - centro(e)) || e.olha;
    const alvoOff = (g.empurrando ? -1 : 1) * zdir * AG.balancoLuta;
    const off = g.off || 0, novo = off + (alvoOff - off) * Math.min(1, dt * 16);
    moverX(e, novo - off); g.off = novo;
    if (g.t >= g.dur) soltarAgarrao(e, true);
  }
}
// empurrou sozinho (fim da luta): os zumbis caem pra tras e ficam tontos
function soltarAgarrao(e, empurrou) {
  const s = saude[e.id]; if (!s || !s.agarrado) return;
  for (const z of s.agarrado.zumbis) {
    if (z.estado !== 'agarrando') continue;
    z.estado = 'atordoado'; z.atordoado = ZB.atordoaEmpurrao; z.vx = Math.sign(centro(z) - centro(e)) * AG.empurraLonge; z.tGolpe = ZB.esperaGolpe;
  }
  s.agarrado = null;
  if (empurrou) s.empurrouT = 0.45;   // segura a pose do empurrao um pouco
  if (empurrou) { som('empurrao'); evento('soltou_do_agarrao', { quem: e.id }); if (s.morto <= 0) reagir(e, { escapou: true }); dorGolpe(e.olha, false, 0.5); }
}

// empurrao fora do agarrao (botao Falar vira Empurrar quando tem zumbi colado): deixa tonto
function zumbiColado() {
  const j = pers[atual];
  let melhor = null, md = 18;
  for (const z of zumbis) {
    if (z.estado === 'agarrando' || z.estado === 'morto') continue;
    const d = Math.max(0, Math.abs(centro(z) - centro(j)) - (z.w + j.w) / 2);
    if (d < md && Math.abs((z.y + z.h) - (j.y + j.h)) < 20) { md = d; melhor = z; }
  }
  return melhor;
}
function empurrarZumbi() {
  const j = pers[atual], z = zumbiColado();
  if (!z || tEmpurrao > 0 || presoPorZumbi(j) || cenaAtiva()) return false;
  tEmpurrao = 1.2;
  j.olha = Math.sign(centro(z) - centro(j)) || j.olha;
  z.estado = 'atordoado'; z.atordoado = ZB.atordoaEmpurrao * 0.6; z.vx = j.olha * AG.empurraLonge; z.tGolpe = ZB.esperaGolpe;
  som('empurrao'); evento('empurrou_zumbi', { zumbi: z.id });
  return true;
}

// ---------- tiro no zumbi: cabeca, braco ou tronco ----------
function chumboEmZumbi(c) {
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;
    const pes = z.y + z.h, alt = pes - c.y, rel = (c.x - centro(z)) * z.olha;
    if (alt < 0 || alt > 58) continue;
    let parte = null;
    if (alt > 26) { if (Math.abs(c.x - centro(z)) < 17) parte = 'cabeca'; }
    else if (alt >= 18 && rel > 6 && rel < 24 && z.bracos.frente > 0) parte = 'frente';
    else if (Math.abs(c.x - centro(z)) < z.w / 2 + 2) parte = 'tronco';
    if (!parte) continue;
    acertouZumbi(z, c, parte);
    return true;
  }
  return false;
}
function acertouZumbi(z, c, parte) {
  const reg = c.tiro; reg.acertos++; reg.alvos[z.id] = (reg.alvos[z.id] || 0) + 1; if (!reg.corpo) totalTiros.chumbosAcertaram++;
  const dano = danoDoChumbo(c), dir = Math.sign(c.vx) || 1;   // golpe: c.empurra e c.atordoa vem da arma (sistemas/arma.js)
  jorrarSangue(c.x, c.y, 5, dir, 0.8);
  if (!reg.corpo) { z.furos.push([Math.round((c.x - centro(z)) * z.olha), Math.round(c.y - (z.y + z.h))]); if (z.furos.length > 18) z.furos.shift(); }
  if (z.estado !== 'agarrando') {
    z.vx += dir * (c.empurra || 22);
    const at = c.atordoa || ZB.atordoaTiro;
    if (z.atordoado <= 0) { z.atordoado = at; z.estado = 'atordoado'; } else z.atordoado = Math.max(z.atordoado, at);
  }
  if (z.estado === 'vagando' || z.estado === 'investigando') z.olha = -dir;
  if (parte === 'cabeca') {
    z.vidaCabeca -= dano;
    if (z.vidaCabeca <= 0) { estourarCabeca(z, dir); matarZumbi(z, c); }
    return;
  }
  if (parte === 'frente') {
    z.bracos.frente -= dano;
    if (z.bracos.frente <= 0) { arrancarBraco(z, 'frente', dir); evento('arrancou_braco', { zumbi: z.id }); }
    return;
  }
  z.vida -= dano;
  if (z.vida <= 0) matarZumbi(z, c);
}

// ---------- golpe de arma corpo a corpo: acerta os zumbis da frente (os mais perto primeiro) ----------
// caixa = onde o golpe alcanca; A = a arma (dados/armas.json); reg = registro do golpe. Devolve quantos acertou.
function golpeEmZumbis(caixa, dir, A, reg) {
  const dentro = zumbis.filter(z => z.estado !== 'morto' && !(z.x + z.w < caixa.x || z.x > caixa.x + caixa.w || z.y + z.h < caixa.y || z.y > caixa.y + caixa.h));
  dentro.sort((a, b) => Math.abs(centro(a) - (caixa.x + (dir > 0 ? 0 : caixa.w))) - Math.abs(centro(b) - (caixa.x + (dir > 0 ? 0 : caixa.w))));
  let n = 0;
  for (const z of dentro.slice(0, A.atinge || 1)) {
    const r = Math.random();
    let parte = 'tronco';
    if (r < A.cabeca) parte = 'cabeca';
    else if (r < A.cabeca + (A.braco || 0) && z.bracos.frente > 0) parte = 'frente';
    const c = { x: dir > 0 ? z.x : z.x + z.w, y: z.y + z.h - (parte === 'cabeca' ? 38 : parte === 'frente' ? 22 : 20), vx: dir * 120, dist: 999, tiro: reg,
      dano: { perto: A.dano, longe: A.dano, pertoPx: 1 }, empurra: A.empurra, atordoa: A.atordoa };
    acertouZumbi(z, c, parte); n++;
  }
  return n;
}

// ---------- gore: pedacos que voam e ficam no chao ----------
function compor(z, partes) {   // monta o zumbi (ou so uma parte dele) num canvas de 52x64 olhando pra direita
  const cv = novoCanvas(QL, QA), g = cv.getContext('2d');
  const q = z.quadro, b = BOB[q] || 0;
  if (partes.includes('tras')) g.drawImage(imgs.zumbiBracos, (z.bracos.tras > 0 ? 1 : 3) * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('corpo')) g.drawImage(imgs.zumbiCorpo, q * QL, 0, QL, QA, 0, 0, QL, QA);
  if (partes.includes('cabeca')) g.drawImage(imgs.zumbiCabecas, z.cabeca * 2 * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('frente')) g.drawImage(imgs.zumbiBracos, (z.bracos.frente > 0 ? 0 : 2) * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('bracoSolto')) g.drawImage(imgs.zumbiBracos, 0, 0, QL, QA, 0, b, QL, QA);
  return cv;
}
function arrancarBraco(z, lado, dir) {
  const ox = centro(z) - QL / 2, oy = z.y + z.h - 63;
  pedacos.push({ cv: compor(z, ['bracoSolto']), x: ox, y: oy, cx: 40, cy: 42, vx: dir * (60 + Math.random() * 60), vy: -150, giro: 0, vg: dir * 9, olha: z.olha, parado: false });
  z.bracos[lado] = 0;
  jorrarSangue(centro(z) + z.olha * 8, z.y + z.h - 22, 30, dir, 1.2);
  som('gore');
}
function estourarCabeca(z, dir) {
  const hx = centro(z) + z.olha * 3, hy = z.y + z.h - 44;
  jorrarSangue(hx, hy, 90, dir, 1.7);
  jorrarSangue(hx, hy, 30, -dir, 0.7);
  carne(hx, hy, 22, dir);
  z.semCabeca = true;
  evento('cabeca_estourou', { zumbi: z.id });
  som('gore');
}
function matarZumbi(z, c) {
  if (z.estado === 'morto') return;
  const dir = c ? Math.sign(c.vx) || 1 : -z.olha, pertinho = c && c.dist < 70;
  const ox = centro(z) - QL / 2, oy = z.y + z.h - 63;
  // tiro de perto: desmonta (cabeca e bracos voam)
  if (pertinho && !z.semCabeca && Math.random() < 0.6) {
    pedacos.push({ cv: compor(z, ['cabeca']), x: ox, y: oy, cx: 27, cy: 22, vx: dir * (70 + Math.random() * 50), vy: -200, giro: 0, vg: dir * 7, olha: z.olha, parado: false });
    z.semCabeca = true; carne(centro(z), z.y + z.h - 30, 8, dir);
  }
  if (pertinho && z.bracos.frente > 0) arrancarBraco(z, 'frente', dir);
  const partes = ['tras', 'corpo', 'frente']; if (!z.semCabeca) partes.push('cabeca');
  corpos.push({ cv: compor(z, partes), x: centro(z), y: z.y + z.h, olha: z.olha, cai: dir, t: 0 });
  if (corpos.length > ZB.corposMax) corpos.shift();
  jorrarSangue(centro(z), z.y + z.h - 20, 40, dir, 1.3);
  poca(centro(z) + dir * 10, z.y + z.h, 18 + Math.random() * 10);
  z.estado = 'morto'; z.vida = 0;
  // solta quem estava agarrado por ele
  for (const e of pers) { const s = saude[e.id]; if (s && s.agarrado) s.agarrado.zumbis = s.agarrado.zumbis.filter(q => q !== z); }
  evento('zumbi_morreu', { zumbi: z.id, semCabeca: !!z.semCabeca });
  som('gore');
}
function passoPedacos(dt) {
  for (const p of pedacos) {
    if (p.parado) continue;
    p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vg * dt;
    if (Math.random() < dt * 20) gotas.push({ x: p.x + p.cx, y: p.y + p.cy, vx: 0, vy: 0, s: 1, cor: '#8a1015', vida: 2 });
    const tx = Math.floor((p.x + p.cx) / T), ty = Math.floor((p.y + p.cy + 4) / T);
    if (p.vy > 0 && solido(tx, ty)) {
      p.y = ty * T - p.cy - 4; p.vy *= -0.25; p.vx *= 0.5; p.vg *= 0.5;
      if (Math.abs(p.vy) < 30) { p.parado = true; p.giro = Math.round(p.giro / (Math.PI / 2)) * (Math.PI / 2); poca(p.x + p.cx, ty * T, 6); }
    }
    if (p.y > ALT + 100) p.parado = true;
  }
  if (pedacos.length > 24) pedacos.shift();
  for (const c of corpos) c.t += dt;
}

// ---------- desenho ----------
function desenharManchas(cx, cy) {
  ctx.drawImage(manchas, -cx, -cy);
  for (const p of pocas) {   // poca em camadas: borda escura, miolo vivo e brilho
    const w = Math.round(p.r * 2), x0 = Math.round(p.x - p.r - cx), y0 = Math.round(p.y - cy);
    px(ctx, x0, y0 - 1, w, 2, '#5a070c');
    if (w > 4) px(ctx, x0 + 1, y0 - 2, w - 2, 2, '#8a1015');
    if (w > 8) px(ctx, x0 + 3, y0 - 3, w - 6, 1, '#a8161c');
    if (w > 12) px(ctx, x0 + Math.round(w * 0.3), y0 - 3, 2, 1, '#d8585c');
  }
}
function desenharGirado(cv, x, y, ang, olha, ax, ay) {   // gira de 90 em 90 graus pra nao borrar o pixel
  const q = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
  ctx.save(); ctx.translate(Math.round(x + ax), Math.round(y + ay)); ctx.rotate(q); if (olha < 0) ctx.scale(-1, 1);
  ctx.drawImage(cv, -ax, -ay); ctx.restore();
}
function desenharZumbis(cx, cy) {
  for (const c of corpos) {   // corpo caido: tomba pro lado do tiro
    const k = Math.min(1, c.t / 0.25), ang = c.cai * (Math.PI / 2) * (k < 1 ? 0.5 : 1);
    desenharGirado(c.cv, c.x - QL / 2 - cx, c.y - 63 - cy + (k < 1 ? -10 : -16), ang, c.olha, QL / 2, 58);   // deitado: o pivo fica ~21 px acima do chao (meia grossura do cabecao)
  }
  for (const z of zumbis) {
    const sx = z.atordoado > 0 ? (Math.floor(tempo * 18) % 2 ? 1 : -1) : 0;
    const dx = Math.round(centro(z) - cx) - QL / 2 + sx, dy = Math.round(z.y + z.h - cy) - 63;
    const ag = z.estado === 'agarrando';
    const q = ag ? 0 : z.quadro, b = BOB[q] || 0;   // agarrando: pernas firmes (antes andava no lugar)
    const ergue = ag ? -4 : z.estado === 'preparando' ? -2 : 0;   // agarrando: maos no ombro
    const m = z.olha < 0, I = n => (m ? espelho[n] : imgs[n]);
    ctx.drawImage(I('zumbiBracos'), (z.bracos.tras > 0 ? 1 : 3) * QL, 0, QL, QA, dx, dy + b + ergue, QL, QA);
    ctx.drawImage(I('zumbiCorpo'), q * QL, 0, QL, QA, dx, dy, QL, QA);
    if (!z.semCabeca) ctx.drawImage(I('zumbiCabecas'), (z.cabeca * 2 + (z.boca > 0 ? 1 : 0)) * QL, 0, QL, QA, dx, dy + b + (ag && z.boca > 0 ? 1 : 0), QL, QA);
    if (!ag) ctx.drawImage(I('zumbiBracos'), (z.bracos.frente > 0 ? 0 : 2) * QL, 0, QL, QA, dx, dy + b + ergue, QL, QA);   // agarrando: a mao da frente vai por cima de quem foi agarrado (desenharMaosZumbis)
    for (const [fx, fy] of z.furos) px(ctx, Math.round(centro(z) + fx * z.olha - cx), Math.round(z.y + z.h + fy - cy), 1, 1, '#5c0a0f');
  }
}
// braco da frente de quem esta agarrando: por cima do personagem (a mao segura o ombro dele)
function desenharMaosZumbis(cx, cy) {
  for (const z of zumbis) {
    if (z.estado !== 'agarrando') continue;
    const dx = Math.round(centro(z) - cx) - QL / 2, dy = Math.round(z.y + z.h - cy) - 63 + (BOB[0] || 0) - 4;
    ctx.drawImage(z.olha < 0 ? espelho.zumbiBracos : imgs.zumbiBracos, (z.bracos.frente > 0 ? 0 : 2) * QL, 0, QL, QA, dx, dy, QL, QA);
  }
}
// pose de quem esta agarrado, com o proprio sprite (pedido do LM: nada de braco a mais):
// empurrando = braco esticado do pegar (quadro 4) no peito do zumbi; sendo puxado = braco dobrando (quadro 3).
// Quem nao tem folha de pegar (LM por enquanto) fica no parado, so com o cabo de guerra.
function poseAgarrao(e) {
  const s = saude[e.id], d = DEF_PERS[e.id];
  if (!s || s.morto > 0 || !d || !d.pegar) return null;
  if (s.agarrado) return [d.pegar, s.agarrado.empurrando ? 4 : 3, 1, 'pegar'];
  if (s.empurrouT > 0) return [d.pegar, 4, 1, 'pegar'];
  return null;
}
// boca na luta: aberta no esforco do empurrao, meio aberta sendo puxado
function bocaAgarrao(id) {
  const s = saude[id];
  if (!s || s.morto > 0) return null;
  if (s.agarrado) return s.agarrado.empurrando ? 'aberta' : 'meio';
  return s.empurrouT > 0 ? 'aberta' : null;
}
function desenharPedacos(cx, cy) {
  for (const p of pedacos) desenharGirado(p.cv, p.x - cx, p.y - cy, p.giro, p.olha, p.cx, p.cy);
  for (const g of gotas) px(ctx, Math.round(g.x - cx), Math.round(g.y - cy), g.s, g.s, g.cor);
}

function estadoZumbis() {
  const j = pers[atual];
  return zumbis.map(z => ({ id: z.id, estado: z.estado, x: Math.round(centro(z)), blocoX: Math.floor(centro(z) / T), olhandoPara: z.olha > 0 ? 'direita' : 'esquerda',
    distanciaBlocos: Math.round(Math.abs(centro(z) - centro(j)) / T * 10) / 10, vida: Math.max(0, z.vida), cabeca: z.semCabeca ? 'sem' : (z.vidaCabeca + '/' + ZB.vidaCabeca),
    bracos: (z.bracos.frente > 0 ? 1 : 0) + (z.bracos.tras > 0 ? 1 : 0), podeAgarrar: temBraco(z), naTela: caixaNaTela(z.x, z.y - 12, z.w, z.h + 12) }));
}

// acesso pra testes e pra IA (entra no window.jogo)
function apiZumbis() {
  return { zumbis, corpos, pedacos, gotas, pocas, saude, dor, LUGARES_Z, machucar, reagir, agarrar, soltarAgarrao, empurrarZumbi, zumbiColado,
    chumboEmZumbi, matarZumbi, novoZumbi, morrerPers, ligarZumbis, estadoZumbis, estadoSaude, estadoDor, saudeDe, temFerida, multVel, presoPorZumbi };
}
