// ZUMBIS: andar, ver, ouvir tiro, arranhar, agarrar e morder (estilo Guts and Blackpowder), levar tiro por parte e o gore.
// Numeros em dados/zumbis.json. Feridas do jogador: sistemas/ferimento.js. Dor na camera: sistemas/dor.js.
// Agarrao (como no GnB, sem barra): agarra se o jogador anda na direcao dele ou fica parado, senao arranha.
// A luta dura alguns segundos e o personagem empurra sozinho. UM zumbi sozinho nao morde, a nao ser que a pessoa esteja
// sem folego ou com ferida aberta no braco: ai o primeiro empurrao falha, ele morde uma vez e o seguinte funciona.
// O segundo da a volta, pega por tras e morde. Com 3 agarrando, derrubam o personagem e devoram.
// Sem os dois bracos o zumbi nao agarra, so morde de perto.

const ZB = ZD.zumbi, AG = ZD.agarrao, BOB = ZD.bob;
const zumbis = [], corpos = [], pedacos = [], gotas = [], pocas = [];
let zumbiN = 0, ultimoTiroOuvido = 0, tEmpurrao = 0;

// ---------- manchas de sangue que ficam no chao (uma camada do tamanho da fase) ----------
const manchas = novoCanvas(LARG, ALT), mctx = manchas.getContext('2d');
let manchaTopo = ALT;   // linha mais alta que ja tem sangue (pra nao compor a camada inteira vazia)
function pintarMancha(x, y, cor, w, h) { manchaTopo = Math.min(manchaTopo, Math.max(0, Math.round(y) - 1)); mctx.fillStyle = cor; mctx.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); }
const CORES_SANGUE = ['#8a1015', '#a8161c', '#c42a30', '#6e0b10'];
function jorrarSangue(x, y, n, dir, forca) {
  respingarPerto(x, y, n);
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
  const tipo = l.tipo || 'normal', v = Object.assign({}, ZB, ZD.tipos[tipo]);
  return { tipo, v, temMolotov: !!v.molotov, golpeT: 0, id: l.id + '_' + (++zumbiN), lugar: l.id, x: l.col * T + T / 2 - ZB.w / 2, y: l.chao * T - ZB.h, w: ZB.w, h: ZB.h, vx: 0, vy: 0, noChao: false,
    olha: l.olha || -1, cabeca: l.cabeca || 0, vida: v.vida, vidaCabeca: v.vidaCabeca,
    bracos: { frente: !v.semFalta && (semDois || (semUm && lado)) ? 0 : ZB.vidaBraco, tras: !v.semFalta && (semDois || (semUm && !lado)) ? 0 : ZB.vidaBraco },
    area: [l.area[0] * T, l.area[1] * T], estado: 'vagando', t: 0, alvoX: null, tGolpe: 0.5, preparo: 0, atordoado: 0,
    alvo: null, porTras: false, bote: 0, morde: 0, travado: 0, lunge: 0, recuo: 0, alerta: 0, tique: 0, fase: Math.random() * 6.28,
    quadro: 0, dist: 0, tGemido: 2 + Math.random() * 5, furos: [], boca: 0 };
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
// cai no chao e passa a se arrastar: fica baixo (da pra pular por cima), lento, e morde o pe
function cairZumbi(z) {
  if (z.rasteja || z.virou || z.estado === 'morto') return;
  z.rasteja = true; z.y += z.h - ZB.alturaRastejando; z.h = ZB.alturaRastejando; z.preparo = 0;
  if (z.estado === 'preparando') z.estado = 'perseguindo';
  poeira(centro(z), z.y + z.h, 6, 30);
  evento('zumbi_caiu', { zumbi: z.id });
}
function centro(e) { return e.x + e.w / 2; }

function passoZumbis(dt) {
  if (dialogo.ativo) return;
  tEmpurrao = Math.max(0, tEmpurrao - dt);
  passoGotas(dt);
  passoPedacos(dt);
  passoAgarrao(dt);
  passoPerigos(dt);
  passoBandos(dt);   // barulho, bandos e quem ainda vai chegar (sistemas/bando.js)
  // ouviu tiro: vai ate onde foi o tiro
  const ult = ruidos[ruidos.length - 1];   // tiro ou golpe: cada arma tem o seu alcance de barulho (sistemas/arma.js)
  if (ult && ult.id !== ultimoTiroOuvido) {
    ultimoTiroOuvido = ult.id;
    for (const z of zumbis) if (Math.abs(centro(z) - ult.x) < (ult.raio || ZB.ouveTiro) && z.estado === 'vagando') { z.estado = 'investigando'; z.alvoX = ult.x; evento('zumbi_ouviu_tiro', { zumbi: z.id }); }
  }
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;   // morreu nesse quadro (tiro): sai da lista logo abaixo
    if (z.estado === 'bote') continue;    // no meio do bote: quem manda nele e sistemas/bote.js
    const j = presaDe(z, dt), sj = saude[j.id] || { morto: 0, agarrado: null };   // em quem ele vai (sistemas/presa.js)
    z.t += dt; z.tGolpe -= dt; z.boca = Math.max(0, z.boca - dt);
    z.morde = Math.max(0, z.morde - dt); z.alerta = Math.max(0, z.alerta - dt); z.recuo = Math.max(0, z.recuo - dt * 3);
    z.tique = z.tique > 0 ? z.tique - dt : (Math.random() < dt * 0.25 ? 0.14 : 0);   // tranco de cabeca de vez em quando
    const dx = centro(j) - centro(z), mesmoNivel = Math.abs((j.y + j.h) - (z.y + z.h)) < 34;
    const borda = Math.max(0, Math.abs(dx) - (j.w + z.w) / 2);
    const vivo = sj.morto <= 0;
    if (passoEscalada(z, dt)) continue;   // subindo um degrau (sistemas/bando.js)
    cacar(z, j, dt, vivo);
    let quer = 0;   // pra onde quer andar
    if (z.atordoado > 0) {
      z.atordoado -= dt; if (z.atordoado <= 0) z.estado = 'perseguindo';
    } else if (z.estado === 'agarrando' || z.estado === 'comendo') {
      const vit = pers.find(q => q.id === z.alvo) || j, sv = saude[vit.id];
      if (z.estado === 'comendo' && !(sv && sv.morto > 0)) z.estado = 'vagando';
      else {
        z.olha = Math.sign(centro(vit) - centro(z)) || z.olha;
        const g = sv && sv.agarrado, comendo = z.estado === 'comendo' || !!(g && g.devorando);
        // o primeiro puxa a cabeca pro pescoco quando o personagem cede e volta quando e empurrado
        z.lunge += ((g && !g.empurrando && !z.porTras ? 1 : 0) - z.lunge) * Math.min(1, dt * 11);
        if (comendo ? Math.sin(tempo * 9 + z.fase) > 0 : Math.random() < dt * 3) z.boca = Math.max(z.boca, 0.12);
        // fica a um braco de distancia, com as maos no ombro; quando o personagem empurra, vai um pouco pra tras; derrubado, chega em cima
        const longe = comendo ? vit.w / 2 + 8 + (g && g.zumbis.indexOf(z) === 2 ? 6 : 0) : (vit.w + z.w) / 2 + AG.distancia - (z.porTras ? 1 : 0) + (g && g.empurrando && !z.porTras ? AG.recuoEmpurrao : 0);
        const lado = Math.sign(centro(z) - centro(vit)) || -z.olha;
        moverX(z, (centro(vit) + (z.lado || lado) * longe - centro(z)) * Math.min(1, dt * (g && !comendo ? 30 : 12)));
        z.olha = -(z.lado || lado);
      }
    } else if (z.estado === 'contornando') {
      // o segundo (ou terceiro) vem pelo outro lado e pega por tras
      const g = sj.agarrado;
      if (!g || !vivo || !mesmoNivel || !temBraco(z)) z.estado = 'perseguindo';
      else {
        const primeiro = g.zumbis[0], lado = g.zumbis.length === 1 ? -(primeiro.lado || 1) : (Math.sign(centro(z) - centro(j)) || 1);
        const d = centro(j) + lado * ((j.w + z.w) / 2 + AG.distancia - 3) - centro(z);
        if (Math.abs(d) < 3 && !(g.zumbis.length === 2 && tempo - g.tDois < DIF().esperaTerceiro)) agarrar(z, j);
        else if (g.zumbis.length === 2 && tempo - g.tDois < DIF().esperaTerceiro && Math.abs(d) < 14) z.olha = Math.sign(-lado);   // o terceiro ronda um instante antes de derrubar
        else if (z.travado > 0.35 && borda <= ZB.alcance + 6) agarrar(z, j);   // parede no caminho: pega de onde estiver
        else { quer = Math.sign(d); z.olha = Math.abs(dx) < 8 ? -lado : quer; }
      }
    } else if (z.estado === 'vomitando' || z.estado === 'atirando') {
      passoEspecial(z, j, dt);
    } else if (z.estado === 'armando' || z.estado === 'investindo') {
      passoInvestida(z, j, dx, borda, mesmoNivel, dt);   // sistemas/bando.js
    } else if (z.estado === 'preparando') {
      z.preparo -= dt;
      if (z.preparo <= 0) golpe(z, j, dx, borda, mesmoNivel);
    } else {
      // ve: pra frente longe, pra tras so encostando
      const ve = vivo && mesmoNivel && ((Math.sign(dx) === z.olha && Math.abs(dx) < z.v.visao) || Math.abs(dx) < ZB.visaoAtras + (j.w + z.w) / 2);
      if (ve && z.estado !== 'perseguindo') { z.estado = 'perseguindo'; z.alerta = 0.45; evento('zumbi_viu', { zumbi: z.id, quem: j.id }); som('zumbi_gemido'); }
      if (vivo && sj.agarrado && mesmoNivel && temBraco(z) && !z.v.naoAgarra && Math.abs(dx) < ZB.visao && z.estado !== 'atordoado') { z.estado = 'contornando'; z.travado = 0; }
      else if (z.estado === 'perseguindo') {
        if (!vivo || (!mesmoNivel && Math.abs(dx) > ZB.visao * 1.5) || Math.abs(dx) > z.v.visao * 2.2) { z.estado = 'vagando'; }
        else {
          z.olha = Math.sign(dx) || z.olha;
          if (j.pego) quer = borda > 4 ? z.olha : 0;   // um corredor derrubou: este vem pra cima (ai sim tem mordida)
          else if (ataqueEspecial(z, j, dx, borda, mesmoNivel)) { /* a variante fez o dela */ }
          else if (tentarInvestida(z, j, borda)) { /* encolheu pra se jogar */ }
          else if (borda <= ZB.alcance && mesmoNivel && z.tGolpe <= 0) { z.estado = 'preparando'; z.preparo = ZB.preparo; }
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
    const vel = z.rasteja ? ZB.velRastejar : z.estado === 'contornando' ? z.v.velPerseguir * 1.4 : z.estado === 'perseguindo' || z.estado === 'investigando' ? z.v.velPerseguir : z.v.velAndar;
    if (z.estado === 'investindo') z.vx = z.olha * ZD.investida.vel;
    else if (z.estado !== 'agarrando' && z.estado !== 'comendo') {
      const alvoV = quer * (z.alerta > 0.15 ? 0 : vel);   // acabou de ver: para um instante, levanta a cabeca e vem
      z.vx += (alvoV - z.vx) * Math.min(1, dt * (z.atordoado > 0 ? 3 : 6));
    } else z.vx = 0;
    z.vy = Math.min(FIS.quedaMax, z.vy + G * 1.6 * dt);
    const xAntes = z.x;
    moverX(z, z.vx * dt); moverY(z, z.vy * dt);
    if (quer && Math.abs(z.x - xAntes) < 0.01 && z.noChao && !comecarEscalada(z, quer) && z.estado !== 'perseguindo') z.alvoX = null;   // bateu na parede: escolhe outro lugar
    z.travado = z.estado === 'contornando' && quer && Math.abs(z.x - xAntes) < 0.01 ? z.travado + dt : 0;
    // nao deixa cair no buraco: para na beirada
    const pe = Math.floor((z.y + z.h + 2) / T), frenteX = Math.floor((centro(z) + z.olha * (z.w / 2 + 2)) / T);
    if (z.noChao && !solido(frenteX, pe) && !solido(frenteX, pe + 1) && !podeDescer(z, frenteX)) { z.x = xAntes; z.vx = 0; if (z.estado === 'vagando') z.alvoX = null; }
    // animacao do andar (8 quadros, pe nao escorrega)
    if (z.rasteja && Math.abs(z.vx) > 2 && Math.random() < dt * 9) pintarMancha(centro(z) - z.olha * 6 + (Math.random() - 0.5) * 8, z.y + z.h - 1, '#5a070c', 3, 1);   // rastro
    if (z.rasteja) z.arrasto = (z.arrasto || 0) + Math.abs(z.vx) * dt / 3.5;   // um quadro a cada 3,5 px arrastados
    if (Math.abs(z.vx) > 2) { z.dist += Math.abs(z.vx) * dt; while (z.dist >= (z.v.passoPx || 6)) { z.dist -= z.v.passoPx || 6; z.quadro = (z.quadro + 1) % 8; } }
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
  if (z.v.machado) { golpeMachado(z, j, dir, borda); return; }
  if (!temBraco(z)) {
    if (borda <= ZB.alcance - 3) {
      z.boca = 0.4; machucar(j, 'mordidaSemBraco', dir, z.rasteja ? { parte: 'perna' } : undefined);
      evento('zumbi_mordeu', { zumbi: z.id, quem: j.id, semBracos: true, rastejando: !!z.rasteja });
      if (!z.rasteja && Math.random() < ZB.chanceRastejar) cairZumbi(z);   // sem braco pra se equilibrar: desaba
    }
    return;
  }
  // como no GnB: indo na direcao dele ou parado = agarrao; fugindo = arranhao
  const parado = Math.abs(j.vx) < 15, indo = Math.sign(j.vx) === -dir && Math.abs(j.vx) >= 15;
  if (sj.agarrado) { z.estado = 'contornando'; z.travado = 0; }
  else if ((parado || indo) && j.noChao) agarrar(z, j);
  else { machucar(j, 'arranhao', dir); evento('zumbi_arranhou', { zumbi: z.id, quem: j.id }); }
}

function agarrar(z, j) {
  const s = saudeDe(j);
  z.estado = 'agarrando'; z.alvo = z.presa = j.id; z.lunge = 0; z.bote = 0;
  z.lado = Math.sign(centro(z) - centro(j)) || 1;
  som('zumbi_agarra');
  j.vx = 0;
  if (!s.agarrado) {
    z.porTras = false;
    j.olha = z.lado;
    s.agarrado = { t: 0, dur: temFerida(j, 'perna') ? AG.tempoLutaPerna : AG.tempoLuta, zumbis: [z], devorando: null };
    reagir(j, { agarrado: true });
    evento('agarrado', { quem: j.id, zumbi: z.id, luta: s.agarrado.dur });
    if (j === pers[atual]) dorGolpe(-z.lado, false); else if (companheiroAge()) gritar(j);   // voce sente; do amigo voce escuta
    return;
  }
  const g = s.agarrado;
  z.porTras = z.lado !== g.zumbis[0].lado;
  g.zumbis.push(z); g.tDois = tempo;
  z.bote = AG.botePorTras;   // da tempo de ver o bote antes da mordida
  g.t = Math.min(g.t, g.dur - AG.botePorTras - 1.2);
  evento(z.porTras ? 'agarrado_por_tras' : 'agarrado_junto', { quem: j.id, zumbi: z.id });
  if (g.zumbis.length >= AG.devorarCom && !g.devorando) {
    g.devorando = { t: 0, mordidas: 0 };
    evento('derrubado', { quem: j.id, zumbis: g.zumbis.length });
    gritar(j, true);
  }
}
function morderAgarrado(e, z, naoMata, porque) {
  z.boca = 0.6; z.morde = 0.55; z.bote = 0;
  const parte = sorteia(AG.partesMordida);
  evento('zumbi_mordeu', { zumbi: z.id, quem: e.id, parte, porTras: z.porTras, porque: porque || 'outro zumbi agarrou junto' });
  machucar(e, 'mordida', -z.lado, { parte, naoMata });
  // mordida por tras no braco pode levar o braco: o personagem se solta, mas nao para mais de sangrar (morre por isso)
  const s = saude[e.id];
  if (!naoMata && parte === 'braco' && z.porTras && s && s.morto <= 0 && !s.semBraco && Math.random() < AG.chanceArrancar * DIF().braco && s.agarrado) {
    s.agarrado.puxa = { z, t: AG.avisoBraco };   // primeiro puxa, com aviso na tela: tirar ele de cima salva o braco
    evento('puxando_braco', { quem: e.id, zumbi: z.id }); som('zumbi_agarra');
  }
}
// um amigo perto vem ajudar: corre ate o zumbi (de preferencia o das costas) e empurra pra longe. E so isso que se
// faz no agarrao (pedido do LM): cada amigo so ajuda de tempos em tempos, e quem ja caiu so se salva nos
// primeiros instantes (agarrao.socorroAte).
const AJUDA = { reage: 0.35, vel: 125, toca: 20, desiste: 3 };   // de quanto em quanto tempo e de que distancia: dificuldade (dados/zumbis.json)
function podeAjudar(f) {
  const s = saude[f.id];
  return f !== pers[atual] && !f.virou && !f.pego && !f.semAr && !f.curando && f.noChao && !presoPorZumbi(f) && (!s || s.vida > 35);
}
function passoAjuda(e, g, dt) {
  if (g.devorando && g.devorando.t > AG.socorroAte) { if (g.ajuda) { g.ajuda.quem.vx = 0; g.ajuda = null; } return; }
  let a = g.ajuda;
  if (!a) {
    const f = pers.find(p => p !== e && podeAjudar(p) && g.t >= AJUDA.reage * demoraAmigo(p, e) && !(p.ajudaEm > tempo) && Math.abs(centro(p) - centro(e)) < DIF().ajudaAlcance && Math.abs(p.y + p.h - e.y - e.h) < 8);
    if (!f) return;
    a = g.ajuda = { quem: f, t: 0 }; f.ajudaEm = tempo + DIF().ajudaDescanso * demoraAmigo(f, e);   // pouca amizade: demora mais (sistemas/companheiros.js)
    som('esforco_' + ((DADOS.personagens.vozDor || {})[f.id] || 'cachorro'), { quem: f.id });
  }
  const f = a.quem, z = g.zumbis.find(q => q.porTras) || g.zumbis[g.zumbis.length - 1];
  a.t += dt;
  if (a.t > AJUDA.desiste || !podeAjudar(f)) { g.ajuda = null; f.vx = 0; return; }
  const dx = centro(z) - centro(f);
  f.olha = Math.sign(dx) || f.olha;
  if (Math.abs(dx) > (f.w + z.w) / 2 + AJUDA.toca) { f.vx = f.olha * AJUDA.vel; return; }
  const lado = Math.sign(centro(z) - centro(e)) || f.olha;
  f.vx = 0; f.ajudando = tempo + 0.45; g.ajuda = null;
  tirarDeCima(z, lado);
  som('empurrao'); evento('amigo_ajudou', { quem: f.id, salvou: e.id }); if (e === pers[atual]) dorGolpe(lado, false, 0.3);
  if (g.devorando) levantarDoChao(e, g, f.id);   // ainda dava tempo
}
function passoAgarrao(dt) {
  for (const e of pers) {
    const s = saude[e.id]; if (!s) continue;
    if (s.empurrouT > 0) s.empurrouT -= dt;
    if (!s.agarrado) continue;
    const g = s.agarrado;
    g.zumbis = g.zumbis.filter(z => z.estado === 'agarrando');
    if (!g.zumbis.length) { soltarAgarrao(e, false); continue; }
    g.zumbis[0].porTras = false;   // quem era o primeiro morreu: o proximo vira o da frente
    g.t += dt; e.vx = 0;
    const eu = e === pers[atual], k = ritmoFatal(g, e);   // com um companheiro, o que mata anda mais devagar
    if (g.devorando && g.zumbis.length < AG.devorarCom && g.devorando.t <= AG.socorroAte) levantarDoChao(e, g, 'tiraram de cima');
    passoAjuda(e, g, dt);
    if (g.devorando) {   // no chao com os zumbis em cima: nao tem como sair
      const d = g.devorando; d.t += dt * (d.t < AG.socorroAte ? k : 1); g.empurrando = false;
      while (d.mordidas < AG.mordidasNoChao.length && d.t >= AG.mordidasNoChao[d.mordidas] && s.morto <= 0) {
        const z = g.zumbis[d.mordidas % g.zumbis.length]; morderAgarrado(e, z, true); d.mordidas++;
        if (d.mordidas === 2) arrancarBraco_pers(e, -z.lado);   // derrubado: arrancam o braco
      }
      if (d.t >= AG.devorarDura) { evento('devorado', { quem: e.id, zumbis: g.zumbis.length }); morrerPers(e, 'devorado'); }
      continue;
    }
    for (const z of g.zumbis) if (z.bote > 0) { z.bote -= dt * k; if (z.bote <= 0) morderAgarrado(e, z); }
    if (!s.agarrado) continue;   // morreu na mordida
    if (g.puxa) {   // puxando o braco: da tempo de ver e de um amigo tirar
      const p = g.puxa; p.t -= dt * k; g.t = Math.min(g.t, g.dur - 0.3); if (p.z.morde <= 0) p.z.morde = 0.2;
      if (p.z.estado !== 'agarrando') { g.puxa = null; evento('braco_salvo', { quem: e.id }); }
      else if (p.t <= 0) { arrancarBraco_pers(e, -p.z.lado); feridaEterna(s, 'mordida'); soltarAgarrao(e, true); continue; }
    }
    // a luta roda o ciclo desenhado (10 quadros, copiado do gif do LM); empurrando = o trecho em que a pata sobe na cara do zumbi
    const q = Math.floor(g.t * AG.cicloQps) % 10, empurra = q >= 2 && q <= 6, comecou = empurra && !g.empurrando;
    g.quadro = q; g.empurrando = empurra;
    if (comecou) {   // cada investida: tranco na camera, suor voando e baba do zumbi
        if (eu) dorGolpe(0, false, 0.15);
        const lado = g.zumbis[0].lado || e.olha;
        for (let i = 0; i < 4; i++) parts.push({ x: centro(e) - lado * 4 + (Math.random() - 0.5) * 10, y: e.y + e.h - 46 + Math.random() * 8, vx: -lado * (25 + Math.random() * 55), vy: -45 - Math.random() * 40, vida: 0.3 + Math.random() * 0.2, cor: '#bfe8ff', s: 1 });
        for (let i = 0; i < 2; i++) parts.push({ x: centro(e) + lado * 12, y: e.y + e.h - 30 + Math.random() * 6, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 30, vida: 0.25, cor: '#8a1015', s: 1 });
    }
    g.tVoz = (g.tVoz === undefined ? 0.25 : g.tVoz) - dt;   // rosnado de esforco
    if (g.tVoz <= 0) { g.tVoz = 0.8 + Math.random() * 0.6; som('esforco_' + ((DADOS.personagens.vozDor || {})[e.id] || 'cachorro'), { quem: e.id }); }
    const zdir = g.zumbis[0].lado || e.olha;
    const off = g.off || 0, novo = balancoDoPar(g, zdir);
    moverX(e, novo - off); g.off = novo;
    if (g.t < g.dur) continue;
    if (!g.falhou && fraco(e)) {   // sem forca: o empurrao falha uma vez e ele morde (sistemas/sobrevivencia.js)
      g.falhou = true; g.t = g.dur - AG.tentaDeNovo;
      evento('empurrao_falhou', { quem: e.id }); avisarEm(e, e.semAr ? 'sem fôlego' : 'o braço não aguenta');
      morderAgarrado(e, g.zumbis[0], false, 'sem forca pra empurrar');
    } else soltarAgarrao(e, true);
  }
}
// os dois balancam juntos, pouco (o desenho do ciclo ja se move uns 5 px), mais um tremor de forca
function balancoDoPar(g, zdir) {
  return zdir * (-Math.cos(Math.PI * 2 * (g.t * AG.cicloQps) / 10) * AG.balancoLuta + Math.sin(g.t * 34) * AG.tremorLuta);
}
// empurrou sozinho (fim da luta): os zumbis caem pra tras e ficam tontos
function soltarAgarrao(e, empurrou) {
  const s = saude[e.id]; if (!s || !s.agarrado) return;
  for (const z of s.agarrado.zumbis) {
    if (z.estado !== 'agarrando') continue;
    z.estado = 'atordoado'; z.atordoado = ZB.atordoaEmpurrao; z.vx = Math.sign(centro(z) - centro(e)) * AG.empurraLonge; z.tGolpe = ZB.esperaGolpe;
    z.recuo = 1; z.porTras = false; z.bote = 0; z.morde = 0;
  }
  s.agarrado = null;
  if (empurrou) s.empurrouT = 0.45;   // segura a pose do empurrao um pouco
  if (empurrou) { som('empurrao'); evento('soltou_do_agarrao', { quem: e.id }); if (s.morto <= 0) reagir(e, { escapou: true }); if (e === pers[atual]) dorGolpe(e.olha, false, 0.5); }
}

// empurrao fora do agarrao (botao Falar vira Empurrar quando tem zumbi colado): deixa tonto
// zumbi em cima, agarrando ou o personagem caido: nada de pegar item, abrir ou conversar
function emPerigo() {
  const j = pers[atual];
  return presoPorZumbi(j) || !!j.pego || zumbis.some(z => z.estado !== 'morto' && Math.abs(centro(z) - centro(j)) - (z.w + j.w) / 2 < 30 && Math.abs((z.y + z.h) - (j.y + j.h)) < 20);
}
function zumbiColado() {
  const j = pers[atual], doAmigo = emCimaDoAmigo(j); if (doAmigo) return doAmigo;   // primeiro quem esta em cima de um amigo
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
  pararCurativo(j, 'empurrou');
  if (j.semAr) { avisarEm(j, 'sem fôlego'); evento('empurrao_falhou', { quem: j.id }); return true; }   // true: o toque foi usado (nao abre armario nem conversa)
  gastarFolego(j, FL.empurrar);
  if (z.estado === 'agarrando' || z.salta) {   // tirou de cima do amigo
    const id = z.salta ? z.salta.vit : z.alvo, q = pers.find(p => p.id === id); j.ajudando = tempo + 0.45;
    if (z.salta) soltarBote(z, true); else tirarDeCima(z, Math.sign(centro(z) - centro(q)) || j.olha);
    som('empurrao'); evento('empurrou_zumbi', { zumbi: z.id }); evento('amigo_ajudou', { quem: j.id, salvou: id });
    return true;
  }
  z.estado = 'atordoado'; z.atordoado = ZB.atordoaEmpurrao * 0.6; z.vx = j.olha * AG.empurraLonge; z.tGolpe = ZB.esperaGolpe;
  som('empurrao'); evento('empurrou_zumbi', { zumbi: z.id });
  return true;
}

// ---------- tiro no zumbi: cabeca, braco ou tronco ----------
function chumboEmZumbi(c) {
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;
    const pes = z.y + z.h, alt = pes - c.y, rel = (c.x - centro(z)) * z.olha;
    if (z.rasteja) {
      if (alt < 0 || alt > 30 || rel < -16 || rel > 24) continue;
      acertouZumbi(z, c, rel > 0 ? 'cabeca' : 'tronco');
      return true;
    }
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
  efeitoAcerto(z, c, parte);
  if (!reg.corpo) { z.furos.push([Math.round((c.x - centro(z)) * z.olha), Math.round(c.y - (z.y + z.h))]); if (z.furos.length > 18) z.furos.shift(); }
  z.recuo = 1;   // tranco pra tras na hora do acerto
  if (z.salta) soltarBote(z, true);   // o parceiro acertou: ele sai de cima
  else if (z.estado === 'agarrando' && reg.corpo && companheiroAge()) tirarDeCima(z, dir);   // pancada de outro faz largar
  if (z.estado !== 'agarrando' && z.estado !== 'comendo') {
    z.vx += dir * (c.empurra || 22);
    const at = (c.atordoa || ZB.atordoaTiro) * (z.v.resiste || 1);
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
  if (partes.includes('tras')) g.drawImage(imgs[folhaZ(z, 'zumbiBracos')], (z.bracos.tras > 0 ? 1 : 3) * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('corpo')) g.drawImage(imgs[folhaZ(z, 'zumbiCorpo')], q * QL, 0, QL, QA, 0, 0, QL, QA);
  if (partes.includes('cabeca')) g.drawImage(imgs[folhaZ(z, 'zumbiCabecas')], z.cabeca * 2 * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('frente')) g.drawImage(imgs[folhaZ(z, 'zumbiBracos')], (z.bracos.frente > 0 ? 0 : 2) * QL, 0, QL, QA, 0, b, QL, QA);
  if (partes.includes('bracoSolto')) g.drawImage(imgs[folhaZ(z, 'zumbiBracos')], 0, 0, QL, QA, 0, b, QL, QA);
  return cv;
}
function arrancarBraco(z, lado, dir) {
  const ox = centro(z) - QL / 2, oy = z.y + z.h - 63;
  pedacos.push({ cv: compor(z, ['bracoSolto']), x: ox, y: oy, cx: 40, cy: 42, vx: dir * (60 + Math.random() * 60), vy: -150, giro: 0, vg: dir * 9, olha: z.olha, parado: false });
  z.bracos[lado] = 0;
  if (!temBraco(z) && Math.random() < ZB.chanceRastejar) cairZumbi(z);
  jorrarSangue(centro(z) + z.olha * 8, z.y + z.h - 22, 30, dir, 1.2);
  som('gore');
}
function estourarCabeca(z, dir) {
  const hx = centro(z) + z.olha * 3, hy = z.y + z.h - 44;
  jorrarSangue(hx, hy, 90, dir, 1.7);
  jorrarSangue(hx, hy, 30, -dir, 0.7);
  if (z.virou) return;   // quem era do grupo cai inteiro
  carne(hx, hy, 22, dir);
  z.semCabeca = true;
  evento('cabeca_estourou', { zumbi: z.id });
  som('gore');
}
function matarZumbi(z, c) {
  if (z.estado === 'morto') return;
  if (z.salta) fimBote(z);
  const dir = c ? Math.sign(c.vx) || 1 : -z.olha, pertinho = c && c.dist < 70;
  const ox = centro(z) - QL / 2, oy = z.y + z.h - 63;
  // tiro de perto: desmonta (cabeca e bracos voam)
  if (pertinho && !z.virou && !z.semCabeca && Math.random() < 0.6) {
    pedacos.push({ cv: compor(z, ['cabeca']), x: ox, y: oy, cx: 27, cy: 22, vx: dir * (70 + Math.random() * 50), vy: -200, giro: 0, vg: dir * 7, olha: z.olha, parado: false });
    z.semCabeca = true; carne(centro(z), z.y + z.h - 30, 8, dir);
  }
  if (pertinho && !z.virou && z.bracos.frente > 0) arrancarBraco(z, 'frente', dir);
  const partes = ['tras', 'corpo', 'frente']; if (!z.semCabeca) partes.push('cabeca');
  corpos.push({ cv: compor(z, partes), folha: z.virou ? folhaVerde(DEF_PERS[z.virou].folhaQueda) || folhaChao(z) : folhaChao(z), quadro: z.virou ? 2 : 0, semCabeca: !!z.semCabeca, x: centro(z), y: z.y + z.h, olha: z.olha, t: 0 });
  if (corpos.length > ZB.corposMax) corpos.shift();
  jorrarSangue(centro(z), z.y + z.h - 20, 40, dir, 1.3);
  poca(centro(z) + dir * 10, z.y + z.h, 18 + Math.random() * 10);
  z.estado = 'morto'; z.vida = 0;
  if (missaoAtiva()) missao.mortos++;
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
  desenharRecorte(manchas, cx, cy, manchaTopo);
  for (const p of pocas) {   // poca em camadas: borda escura, miolo vivo e brilho
    const w = Math.round(p.r * 2), x0 = fino(p.x - p.r - cx), y0 = fino(p.y - cy);
    px(ctx, x0, y0 - 1, w, 2, '#5a070c');
    if (w > 4) px(ctx, x0 + 1, y0 - 2, w - 2, 2, '#8a1015');
    if (w > 8) px(ctx, x0 + 3, y0 - 3, w - 6, 1, '#a8161c');
    if (w > 12) px(ctx, x0 + Math.round(w * 0.3), y0 - 3, 2, 1, '#d8585c');
  }
}
function desenharGirado(cv, x, y, ang, olha, ax, ay) {   // gira de 90 em 90 graus pra nao borrar o pixel
  const q = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
  ctx.save(); ctx.translate(fino(x + ax), fino(y + ay)); ctx.rotate(q); if (olha < 0) ctx.scale(-1, 1);
  ctx.drawImage(cv, -ax, -ay); ctx.restore();
}
// POSE do zumbi: deslocamentos em cima das camadas. x positivo = pra frente dele.
//   inc = tronco inclinado, desce = tronco abaixado, cab = cabeca, braco = os dois bracos, alterna = um sobe e o outro desce
const CINTURA = 50;   // linha do quadro do zumbi que separa o tronco das pernas
function poseZumbi(z) {
  const p = { inc: 0, desce: 0, cabX: 0, cabY: 0, bracoX: 0, bracoY: 0, alterna: 0 };
  const t = tempo * 2.1 + z.fase;
  if (z.estado === 'agarrando' || z.estado === 'comendo') {
    const s = saude[z.alvo], g = s && s.agarrado;
    if (z.estado === 'comendo' || (g && g.devorando)) {   // debrucado em cima, sacudindo
      const b = Math.sin(tempo * 9 + z.fase);
      p.inc = 4; p.desce = 8 + b; p.cabX = 3; p.cabY = 2 + b * 2; p.bracoY = 5 - b; p.bracoX = 1;
    } else if (z.porTras) {
      if (z.morde > 0) { p.inc = -1; p.desce = 4; p.cabX = -8; p.cabY = 9; p.bracoY = -2; }   // cravou os dentes
      else if (z.bote > 0) { p.inc = -2; p.cabX = -5; p.cabY = -1; p.bracoY = -5; }          // bote: levanta os bracos e a cabeca
      else { p.inc = 2; p.cabX = 2; p.cabY = 2; p.bracoY = -3; }
    } else {
      const k = z.lunge;   // investe no pescoco quando o personagem cede, volta quando e empurrado
      p.inc = Math.round(-2 + 4 * k); p.cabX = -2 + 7 * k; p.cabY = 4 * k; p.bracoY = 0; p.bracoX = 5 - p.inc;   // maos sempre no ombro
      if (z.morde > 0) { p.cabX = 6; p.cabY = 6; p.inc = 3; p.bracoX = 2; }
    }
    return p;
  }
  if (z.sobe) { p.inc = 2; p.bracoY = -7; p.bracoX = 2; p.cabY = -1; p.alterna = Math.sin(tempo * 16) * 3; return p; }   // escalando
  if (z.estado === 'armando') { p.inc = -3; p.desce = 4; p.cabX = -3 + Math.floor(tempo * 20) % 2; p.cabY = 1; p.bracoY = -6; p.bracoX = -2; return p; }   // encolhe
  if (z.estado === 'investindo') { p.inc = 6; p.desce = 1; p.cabX = 4; p.bracoY = -5; p.bracoX = 4; return p; }                 // e se joga
  const treme = Math.floor(tempo * 26) % 2;   // quem vai atacar treme: e o aviso, sem sinal nenhum na tela
  if (z.estado === 'preparando') {
    if (z.preparo > 0.14) { p.inc = -6; p.desce = 3; p.cabX = -5 + treme * 2; p.cabY = -1; p.bracoY = -10; p.bracoX = -2 + treme; }   // recua
    else { p.inc = 5; p.cabX = 4; p.cabY = 2; p.bracoY = -3; p.bracoX = 4; }                                                      // e da o bote
  } else if (z.estado === 'vomitando') {   // o enjoo sobe: tronco e cabeca pra tras, tremendo, mao na barriga; e despeja pra frente
    if (z.preparo > 0.16) { p.inc = -5; p.desce = 2 + treme; p.cabX = -5 + treme; p.cabY = -4; p.bracoY = 5; p.bracoX = -3; }
    else { p.inc = 6; p.desce = 3; p.cabX = 7; p.cabY = 4; p.bracoY = 3; }
  } else if (z.estado === 'atirando') {    // arma o braco com o molotov la atras, e arremessa
    if (z.preparo > 0.16) { p.inc = -5; p.cabX = -3; p.cabY = -1; p.bracoY = -7 + treme; p.bracoX = -6; }
    else { p.inc = 6; p.desce = 2; p.cabX = 4; p.bracoY = -4; p.bracoX = 7; }
  } else if (z.alerta > 0) { p.inc = -3; p.cabY = -1; p.cabX = -4; p.bracoY = -6; }   // te viu: se apruma num tranco
  else if (z.estado === 'atordoado') { p.inc = -3 * z.recuo; p.cabX = -3 * z.recuo; p.bracoY = 2 * z.recuo; p.desce = z.recuo; }
  else {
    const andando = Math.abs(z.vx) > 2, fome = z.estado === 'perseguindo' || z.estado === 'contornando';
    p.cabX = Math.sin(t) * 1.3 + (fome ? 1 : 0);
    p.inc = fome ? 2 : andando && z.quadro % 4 < 2 ? 1 : 0;   // anda cambaleando
    p.alterna = andando ? Math.sin(z.quadro * Math.PI / 4) * 2 : 0;
    p.bracoY = fome ? -2 : 0;
    if (z.tique > 0) { p.cabX += z.tique > 0.07 ? 2 : -1; p.cabY -= 1; }
  }
  return p;
}
function camadasZumbi(z, cx, cy) {
  const m = z.olha < 0, I = n => (m ? espelho : imgs)[folhaZ(z, n)];
  const sx = z.atordoado > 0 ? (Math.floor(tempo * 18) % 2 ? 1 : -1) : 0;
  const ag = z.estado === 'agarrando' || z.estado === 'comendo';
  const q = ag ? 0 : z.quadro, b = BOB[q] || 0, P = poseZumbi(z), R = v => Math.round(v);
  const dx = fino(centro(z) - cx) - QL / 2 + sx, dy = fino(z.y + z.h - cy) - 63;
  const desce = R(P.desce), inc = R(P.inc) * z.olha;
  return {
    I, q, b, dx, dy, desce, inc, ag,
    braco(frente) {
      if (frente) desenharNaMao(z, dx + inc + R(P.bracoX) * z.olha, dy + b + desce + R(P.bracoY + P.alterna));
      const vivo = frente ? z.bracos.frente > 0 : z.bracos.tras > 0, col = frente ? (vivo ? 0 : 2) : (vivo ? 1 : 3);
      ctx.drawImage(I('zumbiBracos'), col * QL, 0, QL, QA, dx + inc + R(P.bracoX) * z.olha, dy + b + desce + R(P.bracoY + (frente ? P.alterna : -P.alterna)), QL, QA);
    },
    corpo() {
      const img = I('zumbiCorpo');
      ctx.drawImage(img, q * QL, CINTURA - 2, QL, QA - CINTURA + 2, dx, dy + CINTURA - 2, QL, QA - CINTURA + 2);   // pernas ficam no chao (2 px por baixo do tronco, pra nao abrir fresta)
      ctx.drawImage(img, q * QL, 0, QL, CINTURA, dx + inc, dy + desce, QL, CINTURA);
    },
    cabeca() {
      if (z.semCabeca) return;
      ctx.drawImage(I('zumbiCabecas'), (z.cabeca * 2 + (z.boca > 0 || z.bote > 0 ? 1 : 0)) * QL, 0, QL, QA, dx + inc + R(P.cabX) * z.olha, dy + b + desce + R(P.cabY), QL, QA);
    },
  };
}
// quadros do chao (80x64, ferramentas/desenhar_chao.py): 0-3 se arrastando, 4 caindo morto, 5 morto, 6 morto sem cabeca
const folhaChao = z => folhaZ(z, 'zumbiChao') + (z.cabeca % 2 ? 'B' : '');
function desenharChao(folha, q, x, chao, olha, cx, cy) {
  const img = (olha < 0 ? espelho : imgs)[folha]; if (!img) return;
  ctx.drawImage(img, q * LQ, 0, LQ, QA, fino(x - cx) - LQ / 2, fino(chao - cy) - 62, LQ, QA);
}
function desenharRastejante(z, cx, cy) {
  const q = z.boca > 0 ? 2 : Math.floor(z.arrasto || 0) % 4;   // mordendo: cabeca levantada de boca aberta
  desenharChao(folhaChao(z), q, centro(z), z.y + z.h, z.olha, cx, cy);
}
// quando o braco do zumbi passa por BAIXO do personagem, pra nao tampar o que o desenho da luta mostra:
// o de tras, enquanto ele alcanca por cima do ombro ou da a cotovelada; o da frente, no empurrao no queixo e na mordida
function bracoPorBaixo(z) {
  const s = saude[z.alvo], g = s && s.agarrado;
  if (!g || g.devorando || z.estado !== 'agarrando') return false;
  const tras = g.zumbis.some(q => q.porTras), mordendo = g.zumbis.some(q => q.morde > 0);
  if (z.porTras) return !mordendo;
  return mordendo || (!tras && g.empurrando);
}
// quem esta debrucado em cima de alguem (ou mordendo) passa a cabeca e o braco por cima do personagem
function porCima(z) {
  if (z.estado === 'comendo') return true;   // corpo no chao: debrucado em cima
  return z.estado === 'agarrando' && z.morde > 0;   // derrubado mas vivo: so a cabeca de quem esta mordendo passa por cima (senao some o personagem)
}
function desenharZumbis(cx, cy) {
  desenharPerigosChao(cx, cy);
  for (const c of corpos) desenharChao(c.folha, c.quadro || (c.t < 0.22 ? 4 : c.semCabeca ? 6 : 5), c.x, c.y, c.olha, cx, cy);
  for (const z of zumbis) {
    if (z.salta) continue;   // desenhado junto com quem ele derrubou (sistemas/bote.js)
    if (z.virou) { desenharVirado(z, cx, cy); continue; }   // sistemas/sobrevivencia.js
    if (z.morador) { desenharVizinhoVirado(z, cx, cy); continue; }   // sistemas/mundo.js
    if (z.rasteja) { desenharRastejante(z, cx, cy); continue; }
    const c = camadasZumbi(z, cx, cy), cima = porCima(z);
    c.braco(false);
    c.corpo();
    if (!cima) c.cabeca();
    if (!c.ag || bracoPorBaixo(z)) c.braco(true);   // agarrando: a mao da frente vai por cima de quem foi agarrado (desenharMaosZumbis)
    for (const [fx, fy] of z.furos) px(ctx, fino(centro(z) + fx * z.olha - cx) + c.inc, fino(z.y + z.h + fy - cy) + c.desce, 1, 1, '#5c0a0f');
  }
}
// por cima do personagem: a mao no ombro dele e, na mordida, a cabeca do zumbi
function desenharMaosZumbis(cx, cy) {
  desenharPerigosFrente(cx, cy);
  desenharEfeitos(cx, cy);
  for (const z of zumbis) {
    if (z.virou || z.morador || (z.estado !== 'agarrando' && z.estado !== 'comendo')) continue;
    const c = camadasZumbi(z, cx, cy);
    if (porCima(z)) c.cabeca();
    if (!bracoPorBaixo(z)) c.braco(true);
  }
}
// pose de quem esta agarrado, com o proprio sprite (pedido do LM: nada de braco a mais):
// empurrando = braco esticado do pegar (quadro 4) no peito do zumbi; sendo puxado = braco dobrando (quadro 3).
// Quem nao tem folha de pegar (LM por enquanto) fica no parado, so com o cabo de guerra.
function poseAgarrao(e) {
  const s = saude[e.id], d = DEF_PERS[e.id];
  if (d && d.pegar && e.ajudando > tempo) return [d.pegar, 4, 1, 'pegar'];   // empurrando o zumbi de cima do amigo
  if (!s || s.morto > 0 || !d) return null;
  if (!d.pegar) return null;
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
  for (const g of gotas) px(ctx, fino(g.x - cx), fino(g.y - cy), g.s, g.s, g.cor);
}

function estadoZumbis() {
  const j = pers[atual];
  return zumbis.map(z => ({ id: z.id, estado: z.estado, x: Math.round(centro(z)), blocoX: Math.floor(centro(z) / T), olhandoPara: z.olha > 0 ? 'direita' : 'esquerda',
    distanciaBlocos: Math.round(Math.abs(centro(z) - centro(j)) / T * 10) / 10, vida: Math.max(0, z.vida), cabeca: z.semCabeca ? 'sem' : (z.vidaCabeca + '/' + ZB.vidaCabeca),
    bracos: (z.bracos.frente > 0 ? 1 : 0) + (z.bracos.tras > 0 ? 1 : 0), podeAgarrar: temBraco(z), naTela: caixaNaTela(z.x, z.y - 12, z.w, z.h + 12) }));
}

// acesso pra testes e pra IA (entra no window.jogo)
function apiZumbis() {
  return { zumbis, corpos, pedacos, gotas, pocas, saude, dor, LUGARES_Z, cairZumbi, apertarBote, acertouZumbi, perigos, chamarZumbi, machucar, reagir, agarrar, soltarAgarrao, empurrarZumbi, zumbiColado,
    chumboEmZumbi, matarZumbi, novoZumbi, morrerPers, ligarZumbis, estadoZumbis, estadoSaude, estadoDor, saudeDe, temFerida, multVel, presoPorZumbi };
}
