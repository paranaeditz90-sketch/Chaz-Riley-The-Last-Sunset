// DESENHO: pinta a fase (blocos, grama, ceu, morros), os personagens e chama o desenho
// de cada sistema (alvos, NPCs, arma). Nao muda nada do jogo, so desenha.

// ---------- desenho ----------
const tela = document.getElementById('tela');
// O 2D inteiro e pintado na MEMORIA (willReadFrequently), e nao na placa de video: no celular do LM (24/12/2026) a fila da padaria, com 80 desenhos e
// 0,3 ms de codigo, rodava a 5 quadros por segundo, e o 3D, que so manda um quadro pronto pra placa, a 120. Sao centenas de folhas: folha na placa e
// tela na memoria (ou o contrario) obriga a copiar entre as duas todo quadro. TODA folha do 2D nasce daqui ou de novoCanvas(): nao misturar.
const NA_MEMORIA = { willReadFrequently: true };
let ctx = tela.getContext('2d', { alpha: false, willReadFrequently: true });   // let: sistemas/camadas.js troca por uma folha enquanto pinta nela. A tela nunca e transparente: o navegador compoe mais barato
const CHAO_BAIXO = Math.max(...DADOS.fase.terreno.filter(t => t.tipo === 'chao').map(t => t.linha));   // abaixo disso so tem terra: nao precisa pintar ceu nem morro
function novoCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', NA_MEMORIA); return c; }
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

let faseCanvas = null, morrosLonge = null, morrosPerto = null;
function px(c, x, y, w, h, cor) { c.fillStyle = cor; c.fillRect(x, y, w, h); }
// desenha de uma camada do tamanho da fase so o que a camera ve (nao manda a fase inteira pra placa todo quadro)
function desenharRecorte(img, cx, cy, topo) {
  const x0 = Math.max(0, Math.floor(cx)), y0 = Math.max(0, Math.floor(cy), topo || 0);
  const w = Math.min(img.width - x0, vistaL + 2), h = Math.min(img.height - y0, vistaA + 2);
  if (w > 0 && h > 0) ctx.drawImage(img, x0, y0, w, h, x0 - cx, y0 - cy, w, h);
}
function desenharBloco(c, tx, ty) {
  const t = mapa[ty][tx], X = tx * T, Y = ty * T;
    const cimaVazio = ty === 0 || mapa[ty - 1][tx] === 0;
  const esqVazio = tx > 0 && mapa[ty][tx - 1] === 0;
  const dirVazio = tx < COLS - 1 && mapa[ty][tx + 1] === 0;
  const baixoVazio = ty < LINS - 1 && mapa[ty + 1][tx] === 0;
  if (t === 1) {
    px(c, X, Y, T, T, '#7a5236');
    for (let i = 0; i < 7; i++) {
      const sx = Math.floor(hash(tx, ty, i) * 15), sy = Math.floor(hash(tx, ty, i + 20) * 15);
      px(c, X + sx, Y + sy, i % 3 === 0 ? 2 : 1, 1, i % 2 ? '#64412a' : '#8d6545');
    }
    if (esqVazio) px(c, X, Y, 1, T, '#4a301f');
    if (dirVazio) px(c, X + T - 1, Y, 1, T, '#4a301f');
    if (cimaVazio) {
      px(c, X, Y, T, 4, '#5a8f3c');
      px(c, X, Y, T, 1, '#86bd55');
      for (let i = 0; i < T; i++) {
        const r = hash(tx, ty, i + 50);
        if (r < 0.45) px(c, X + i, Y + 4, 1, 1, '#5a8f3c');
        if (r < 0.15) px(c, X + i, Y + 5, 1, 1, '#4d7d33');
        if (r > 0.8) px(c, X + i, Y + 1, 1, 1, '#a3d26e');
      }
      px(c, X, Y + 3, T, 1, '#4d7d33');
      if (esqVazio) px(c, X, Y, 1, 5, '#3d6b2a');
      if (dirVazio) px(c, X + T - 1, Y, 1, 5, '#3d6b2a');
    }
  } else if (t === 3) {   // feno (fundo do campo de tiro)
    px(c, X, Y, T, T, '#c9a24a');
    for (let i = 0; i < 10; i++) { const sx = Math.floor(hash(tx, ty, i) * 14), sy = Math.floor(hash(tx, ty, i + 30) * 15); px(c, X + sx, Y + sy, 3, 1, i % 2 ? '#a9832f' : '#e2c06a'); }
    px(c, X, Y + 7, T, 1, '#8f6c26');
    if (cimaVazio) { px(c, X, Y, T, 1, '#e9d07e'); }
    if (dirVazio) px(c, X + T - 1, Y, 1, T, '#7a5a1e');
  } else if (t === 2) {
    px(c, X, Y, T, T, '#8c919b');
    px(c, X, Y, T, 1, '#b4b9c2');
    px(c, X, Y + T - 1, T, 1, '#5c606a');
    px(c, X, Y + 7, T, 1, '#6e737c');
    px(c, X + (tx % 2 ? 4 : 11), Y + 1, 1, 6, '#6e737c');
    px(c, X + (tx % 2 ? 11 : 4), Y + 8, 1, 7, '#6e737c');
    for (let i = 0; i < 3; i++) px(c, X + Math.floor(hash(tx, ty, i + 9) * 14) + 1, Y + Math.floor(hash(tx, ty, i + 13) * 13) + 1, 1, 1, '#a1a6af');
    if (esqVazio || tx === 0 || mapa[ty][tx - 1] !== 2) px(c, X, Y, 1, T, '#3e4148');
    if (dirVazio || tx === COLS - 1 || mapa[ty][tx + 1] !== 2) px(c, X + T - 1, Y, 1, T, '#3e4148');
    if (cimaVazio) px(c, X, Y, T, 1, '#3e4148');
    if (baixoVazio) px(c, X, Y + T - 1, T, 1, '#3e4148');
  }
}
function prepararFase() {
  faseCanvas = novoCanvas(LARG, ALT);
  const c = faseCanvas.getContext('2d');
  // fundo escuro dentro dos buracos
  for (const [a, b] of buracos) {
    let sup = LINS;
    for (let y = 0; y < LINS; y++) if (mapa[y][a - 1] && mapa[y][b + 1]) { sup = y; break; }
    const y0 = sup * T, alt = ALT - y0;
    for (let y = y0; y < ALT; y += 2) {
      const k = (y - y0) / alt;
      c.fillStyle = 'rgba(27,19,16,' + Math.min(1, 0.2 + k * 1.1).toFixed(2) + ')';
      c.fillRect(a * T, y, (b - a + 1) * T, 2);
    }
  }
  for (let ty = 0; ty < LINS; ty++) for (let tx = 0; tx < COLS; tx++) if (mapa[ty][tx]) desenharBloco(c, tx, ty);
  // tufos de grama
  for (let tx = 0; tx < COLS; tx++) for (let ty = 1; ty < LINS; ty++) {
    if (mapa[ty][tx] === 1 && mapa[ty - 1][tx] === 0) {
      if (hash(tx, ty, 99) < 0.35) { const sx = tx * T + 3 + Math.floor(hash(tx, ty, 98) * 9); px(c, sx, ty * T - 2, 1, 2, '#5a8f3c'); px(c, sx + 2, ty * T - 3, 1, 3, '#6fa646'); px(c, sx + 4, ty * T - 1, 1, 1, '#5a8f3c'); }
      if (hash(tx, ty, 97) < 0.08) { const sx = tx * T + 6; px(c, sx, ty * T - 4, 1, 4, '#4d7d33'); px(c, sx - 1, ty * T - 6, 3, 2, '#e9d36a'); px(c, sx, ty * T - 5, 1, 1, '#b8862d'); }
      break;
    }
  }
  // morros do fundo (repetem a cada 640 px)
  morrosLonge = novoCanvas(640, 120); morrosPerto = novoCanvas(640, 120);
  const cl = morrosLonge.getContext('2d'), cp = morrosPerto.getContext('2d');
  for (let x = 0; x < 640; x++) {
    const a = 2 * Math.PI * x / 640;
    const hl = Math.round(58 + 20 * Math.sin(a * 2 + 1) + 9 * Math.sin(a * 5 + 0.3));
    const hp = Math.round(38 + 16 * Math.sin(a * 3 + 2.2) + 6 * Math.sin(a * 7 + 1));
    px(cl, x, 120 - hl, 1, hl, '#9cb9b4'); px(cl, x, 120 - hl, 1, 1, '#b2cbc6');
    px(cp, x, 120 - hp, 1, hp, '#7ea38a'); px(cp, x, 120 - hp, 1, 1, '#93b89d');
    if (hash(x, 1, 3) < 0.05) px(cp, x, 120 - hp + 2 + Math.floor(hash(x, 2, 3) * 8), 1, 2, '#6e937a');
  }
}

const imgs = {};
let espelho = {};  // versoes espelhadas
// caixa do "3" no peito de cada quadro: no espelhado o numero e desvirado pra nao virar "E"
const NUMERO3 = DADOS.numero3;   // calculado pelo construir.py
const LQ = 80;   // largura do quadro das folhas de queda (cabe o corpo deitado)
function espelhar(img, nome) {
  const c = novoCanvas(img.width, img.height), g = c.getContext('2d');
  const L = /(Queda|Luta|ChaoB?|Duto|Tombo|Agacha|Bote|BoteB|BoteFrente|BoteGolpe|ArremessoB?|Estrelas|ChazLm)$/.test(nome) ? LQ : QL, n = img.width / L;
  for (let i = 0; i < n; i++) { g.save(); g.translate(i * L + L, 0); g.scale(-1, 1); g.drawImage(img, i * L, 0, L, QA, 0, 0, L, QA); g.restore(); }
  const caixas = NUMERO3[nome] || [];
  for (let i = 0; i < n; i++) {
    const b = caixas[i]; if (!b) continue;
    const w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, dx = i * L + (L - 1 - b[2]);
    g.clearRect(dx, b[1], w, h);
    g.drawImage(img, i * L + b[0], b[1], w, h, dx, b[1], w, h);
  }
  return c;
}

// [folha, quadro, deslocamento y, tipo da folha]. O tipo serve pra achar onde a cara esta (dados/rostos.json).
const TEMPO_AGACHAR = 0.07, TEMPO_POUSO = 0.1;   // pulo: agacha um instante antes de subir e depois de pousar (so visual, nao atrasa o controle)
function spritePers(e) {
  const d = DEF_PERS[e.id];
  const ag = quadroAcao(e) || poseAgarrao(e); if (ag) return ag;   // agarrado por zumbi: empurra com o proprio braco (sistemas/zumbis.js)
  if (e.pegando && d.pegar) return [d.pegar, quadroPegar(e), 1, 'pegar'];
  const mal = poseCorpo(e); if (mal) return mal;   // mancando, com dor, exausto, fazendo curativo (sistemas/sobrevivencia.js)
  if (d.pulo) {   // folha de pulo: 0 agachar, 1 subir, 2 topo, 3 cair, 4 pousar
    if (e.anim === 'pulo') return e.tPulo < TEMPO_AGACHAR ? [d.pulo, 0, 1, 'pulo'] : [d.pulo, e.vy < -90 ? 1 : 2, 0, 'pulo'];
    if (e.anim === 'queda') return [d.pulo, e.vy < 90 ? 2 : 3, 0, 'pulo'];
    if (e.tPouso > 0 && e.anim !== 'correr') return [d.pulo, 4, 1, 'pulo'];
  }
  if (e.anim === 'andar') return [d.andar, e.quadro, 0, 'andar'];
  if (e.anim === 'correr') return d.correr ? [d.correr, e.quadro, 0, 'correr'] : [d.andar, e.quadro % d.quadrosAndar, 0, 'andar'];   // sem folha de correr: usa a de andar
  if (e.anim === 'pulo') return [d.andar, d.quadroPulo, 0, 'andar'];
  if (e.anim === 'queda') return [d.andar, d.quadroQueda, 0, 'andar'];
  // atrasoParado: em que quadro o loop parado comeca (o Rilley comeca no meio pra nao piscar junto com o Chaz)
  return [d.parado, (Math.floor(e.tParado / d.tempoQuadroParado) + d.atrasoParado) % d.quadrosParado, 1, 'parado'];
}

let mostrarCaixas = false;
const CEU_DIA = [[-9999, '#8dbcdc'], [-40, '#9ec7e2'], [60, '#b0d2e8'], [140, '#c3dcec'], [200, '#d4e6ef']];

function desenhar() {
  if (typeof cut8bAtivo === 'function' && cut8bAtivo()) return;   // a cutscene da 8B cobre a tela: nao gasta desenhando embaixo
  if (typeof palcoAtivo === 'function' && palcoAtivo() && !palcoAtual.mostra2d) return;   // idem pras cenas do palco (sistemas/palco.js)
  if (cenaAtiva()) { desenharCena(); return; }   // cena com roteiro desenha o lugar dela
  const tr = tremor > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  const dd = deslocDor();   // dor na camera: tranco, tremida, manco (sistemas/dor.js)
  const pj = pers[atual], meio = pj.x + pj.w / 2;
  const cx = fino(meio) - fino(meio - cam.x) + tr + dd.x, cy = fino(cam.y) + (tremor > 0 ? Math.round((Math.random() - 0.5) * 2) : 0) + dd.y;
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const noChefe = chefeAtivo(); if (noChefe) desenharEsgoto(cx, cy); else if (mundoAtivo()) desenharMundoAtras(cx, cy); else {   // o fundo da luta com o rato (sistemas/chefe_esgoto.js)
  // ceu em faixas
  const faixas = ceuDaMissao() || CEU_DIA;   // na missao o ceu escurece com o relogio (sistemas/missao.js)
  // so se pinta o que vai aparecer: o ceu para onde o morro de longe fica cheio, o morro de longe para onde o de
  // perto cobre, e tudo para no chao (antes eram umas 3 telas pintadas e escondidas todo quadro)
  const yChao = CHAO_BAIXO * T - cy;
  const yLonge = fino(230 - cy * 0.25 - 120), yPerto = fino(270 - cy * 0.5 - 120);
  const fimCeu = Math.min(vistaA, yLonge + 120, yChao), fimLonge = Math.min(vistaA, yPerto + 120, yChao), fimPerto = Math.min(vistaA, yChao);
  for (let i = 0; i < faixas.length; i++) {
    const y0 = fino(faixas[i][0] - cy * 0.3 + 40), y1 = i + 1 < faixas.length ? fino(faixas[i + 1][0] - cy * 0.3 + 40) : vistaA;
    const de = Math.max(0, y0), ate = Math.min(fimCeu, y1);
    if (ate > de) px(ctx, 0, de, vistaL, ate - de, faixas[i][1]);
  }
  // nuvens
  for (let i = 0; i < 6; i++) {
    const nx = ((i * 233 + tempo * (3 + i % 3)) - cx * 0.08) % (vistaL + 120);
    const x = Math.round(nx < -60 ? nx + vistaL + 120 : nx) - 60, y = fino(20 + (i * 37) % 70 - cy * 0.15);
    px(ctx, x, y, 34, 6, '#eef5f8'); px(ctx, x + 6, y - 4, 18, 4, '#eef5f8'); px(ctx, x + 4, y + 6, 26, 2, '#d9e7ee');
  }
  // morros
  const morro = (f, y, img, ate, cor) => {
    const ox = -fino(cx * f) % 640;
    if (y < fimPerto) for (let x = ox - 640; x < vistaL; x += 640) ctx.drawImage(img, x, y);
    if (ate > y + 120) px(ctx, 0, y + 120, vistaL, ate - y - 120, cor);
  };
  morro(0.25, yLonge, morrosLonge, fimLonge, '#9cb9b4');
  morro(0.5, yPerto, morrosPerto, fimPerto, '#7ea38a');
  // nos buracos o fundo do desenho da fase e meio transparente: pinta atras so ali
  for (const [a, b] of buracos) { const x = fino(a * T - cx), l = (b - a + 1) * T; if (x < vistaL && x + l > 0 && yChao < vistaA) px(ctx, x, Math.max(0, yChao), l, vistaA - Math.max(0, yChao), '#7ea38a'); }
  // fase
  desenharRecorte(faseCanvas, cx, cy);
  }
  desenharManchas(cx, cy);   // sangue no chao (sistemas/zumbis.js)
  if (!noChefe && !mundoAtivo()) {
  if (ALT - cy < vistaA) px(ctx, 0, ALT - cy, vistaL, vistaA - (ALT - cy), '#1b1310');
  // bandeira
  const bx = BANDEIRA_COL * T + 7 - cx, by = FASE.bandeira.chao * T - cy;
  px(ctx, bx, by - 46, 2, 46, '#d8d2c4'); px(ctx, bx - 1, by - 48, 4, 3, '#e9d36a');
  const onda = Math.floor(tempo * 4) % 2;
  px(ctx, bx + 2, by - 44, 12, 4, '#c8453a'); px(ctx, bx + 2, by - 40, onda ? 9 : 11, 3, '#c8453a'); px(ctx, bx + 2, by - 37, onda ? 5 : 6, 2, '#a3342c');
  }
  desenharAlvos(cx, cy);
  desenharNpcs(cx, cy);
  desenharMoveis(cx, cy);
  desenharItens(cx, cy);
  desenharCarroMissao(cx, cy);
  desenharZumbis(cx, cy);
  desenharChefeAtras(cx, cy);   // o rato (sistemas/chefe_rato.js)
  // personagens (npc primeiro)
  const ordem = pers.map((p, i) => i).sort((a, b) => (a === atual) - (b === atual));
  for (const i of ordem) {
    const e = pers[i];
    if (i === atual && !grupoNoCarro() && !noChefe) desenharAndy(cx, cy);   // pequeno: na frente dos parados, atras de quem se joga
    if (e.virou) continue;   // agora e um zumbi (sistemas/sobrevivencia.js)
    if (grupoNoCarro()) continue;
    if (e.pego) continue;   // no chao com o corredor em cima (sistemas/bote.js)
    if (e.semCorpo || desenharAmigoSalvando(e, cx, cy)) continue;
    if (e.pisca > 0 && Math.floor(e.pisca * 12) % 2 === 0) continue;
    const sai = companheiroAge() ? entrarComo(e) : () => {};   // companheiro: desenha com a arma e a mochila dele (sistemas/grupo.js)
    const [nome, q, dy, tipo] = poseInventario(e) || spritePers(e);   // comendo / mexendo na mochila (sistemas/inventario.js)
    const dx = fino(e.x + e.w / 2 - cx) - QL / 2 + tremelique(e);
    const ddy = fino(e.y + e.h - cy) - 63 + dy;
    const largo = tipo === 'queda' || tipo === 'luta';
    const caido = !largo && tombarMorto(e, dx, ddy);
    const V = largo ? null : curvarDeDor(e, poseAcao(e) || vivoPers(e, tipo), tipo, q);   // com dor fica curvado (sistemas/sofrer.js); movimento natural em cima do quadro (sistemas/movimento.js); null = quadro puro
    const H = i === atual && !largo ? empunhar(e, nome, q, dy, tipo, dx, ddy, V) : null;   // arma na pata: corpo sem braco + o braco segurando (sistemas/arma.js)
    const folha = H ? H.folha : nome; e.quadroAgora = [folha, q, dy, V];   // de onde pinga o sangue (posFerida)
    const afunda = (V && V.afunda) || 0;   // ajoelhando / derrubado: desce e corta no chao
    if (afunda) { ctx.save(); ctx.beginPath(); ctx.rect(dx - 20, ddy - 20, QL + 40, 20 + 63); ctx.clip(); ctx.translate(0, afunda); }
    if (i === atual) { if (tipo === 'queda') desenharArmaCaida(e, cx, cy); else if (!largo) desenharArmaCostas(e, dx, ddy); }   // arma nas costas (atras) ou no chao (sistemas/arma.js)
    if (H) desenharSeguradaTras(ctx, H);
    desenharCorpo(e, folha, q, dx, ddy, V, tipo);   // com o sangue dele (sistemas/sangue.js)
    if (i === atual && !largo) desenharArmaNoCorpo(e, dx, ddy);   // coldre, bandoleira
    if (H) desenharSeguradaFrente(ctx, H);
    desenharItemNaMao(e, dx, ddy);
    if (!largo) desenharInventarioNoCorpo(e, dx, ddy, i === atual);
    if (afunda) ctx.restore();
    if (caido) ctx.restore();
    desenharEfeitosAcao(e, dx, ddy);
    if (mostrarCaixas) { ctx.strokeStyle = i === atual ? '#ff0' : '#0ff'; ctx.lineWidth = 1 / escala * escala * 0.5; ctx.strokeRect(fino(e.x - cx) + 0.5, fino(e.y - cy) + 0.5, e.w - 1, e.h - 1); }
    sai();
  }
  desenharBotes(cx, cy);
  desenharChefeFrente(cx, cy);   // quem ele segura, a mao e o vapor
  desenharMaosZumbis(cx, cy);   // mao do zumbi por cima de quem ele agarrou
  desenharChumbos(cx, cy);
  desenharPedacos(cx, cy);
  // poeira, fumaca, faisca
  for (const q of parts) {
    const s = q.s ? (q.s > 1 && q.vida < 0.15 ? 1 : q.s) : (q.vida > 0.25 ? 2 : 1);
    px(ctx, fino(q.x - cx), fino(q.y - cy), s, s, q.cor || (q.vida > 0.2 ? '#e6dac6' : '#cbbca4'));
  }
  if (mundoAtivo()) desenharMundoFrente(cx, cy);   // sistemas/mundo.js
  desenharEscuro(cx, cy);        // a noite chegando (sistemas/missao.js)
  desenharChegando(cx, cy);      // olhos no escuro, ! da investida e de que lado vem (sistemas/bando.js)
  desenharAvisos(cx, cy);   // texto curto em cima da cabeca
  balaoConversa(cx, cy);
  desenharDor();
}
