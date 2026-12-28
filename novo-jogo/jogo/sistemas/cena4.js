// CENA 4 (Parte 4 do roteiro do LM): a porta da Frankie, o ponto de amizade, o AP de novo e o jornal na TV com zoom.
//   - corredor do predio (portas, mat, lampada de sensor, elevador ao fundo) com a porta da Frankie que abre
//   - aviso de relacao estilo Detroit: Become Human ("Rilley e Frankie: Amizade ▲") e a conta de amizade que fica guardada
//   - bater na porta (3 batidas)
//   - TV do apartamento em modo "jornal" (cena3.js chama pintarJornal) e zoom da camera ate a tela da TV encher o quadro
// Nada aqui e arte final: o corredor, o jornal e o aviso sao desenhados em codigo. A reporter e uma SILHUETA placeholder
// (sem rosto) porque ainda nao existe sprite dela; quando o LM mandar, e so trocar em pintarJornal.
// cena2.js chama os ganchos daqui (acaoExtra -> acaoCena4, passoExtra -> passoCena4, estadoCenaExtra -> estadoCena4, aoSairDaCena -> aoSairDaCena4).

// letras que o jornal precisa e que a fonte 3x5 ainda nao tinha
Object.assign(FONTE, {
  'C': ['011', '100', '100', '100', '011'], 'F': ['111', '100', '110', '100', '100'], 'G': ['011', '100', '101', '101', '011'],
  'H': ['101', '101', '111', '101', '101'], 'N': ['1001', '1101', '1011', '1001', '1001'], 'P': ['111', '101', '111', '100', '100'],
  'Q': ['111', '101', '101', '111', '001'], 'U': ['101', '101', '101', '101', '111'], 'V': ['101', '101', '101', '101', '010'],
  'X': ['101', '101', '010', '101', '101']
});

const btCena4 = document.getElementById('btCena4');
if (btCena4) btCena4.addEventListener('click', ev => { ev.preventDefault(); comecarCena('corredor4'); });

// ---------- relacoes entre os personagens (ficam guardadas depois da cena) ----------
const relacoes = {};   // "frankie+rilley" -> { amizade: n }
const REL_PONTOS = 10; // quantos pontinhos cabem na barra
const relEl = document.getElementById('relacao');
const relRet = { a: document.getElementById('relRetA'), b: document.getElementById('relRetB') };
const relPips = document.getElementById('relPips');
let toastRel = null;   // { de, para, t, dur } enquanto o aviso esta na tela

function chaveRel(a, b) { return [a, b].sort().join('+'); }
function pintarCabecaRel(cv, personagem) {
  if (!cv || !cv.getContext) return;
  const c = cv.getContext('2d'), sprite = ((DEF_ATOR[personagem] || {}).parado) || (personagem + 'Parado');
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 24, 20);
  if (imgs[sprite]) c.drawImage(imgs[sprite], 2, 0, 48, 40, 0, 0, 24, 20);   // cabeca do sprite parado, na metade do tamanho
}
// os pontos vao de 0 a REL_PONTOS e podem subir ou descer. Todo par comeca em REL_INICIAL (dados/cena5.json, relacoes.inicial): ja sao amigos
const REL_INICIAL = (DADOS.relacoes || {}).inicial || 0;
const relFila = [];   // avisos esperando a vez (uma escolha muda varios pares de uma vez)
function relacaoDe(a, b) { const k = chaveRel(a, b); return relacoes[k] || (relacoes[k] = { amizade: REL_INICIAL }); }
function mostrarRelacao(p) {
  const [a, b] = p.entre, r = relacaoDe(a, b), delta = p.delta === undefined ? 1 : p.delta, de = r.amizade;
  r.amizade = Math.max(0, Math.min(REL_PONTOS, de + delta));   // o ponto vale na hora; o aviso pode esperar a vez
  evento('relacao_mudou', { entre: [a, b], rotulo: p.rotulo || 'Amizade', de, para: r.amizade });
  relFila.push({ de, para: r.amizade, sobe: delta >= 0, t: 0, dur: p.dur || 3.4, entre: [a, b], rotulo: p.rotulo || 'Amizade' });
  if (!toastRel) proximoAvisoRel(); else toastRel.dur = Math.min(toastRel.dur, 2);
}
function proximoAvisoRel() {
  const A = relFila.shift(); if (!A) { esconderRelacao(); return; }
  toastRel = A; if (relFila.length) A.dur = Math.min(A.dur, 2);
  const [a, b] = A.entre;
  if (relEl) {
    const nome = id => (FALANTES[id] && FALANTES[id].nome) || id;
    document.getElementById('relNomes').textContent = nome(a) + ' & ' + nome(b);
    document.getElementById('relRotulo').textContent = A.rotulo + (A.sobe ? ' \u25B2' : ' \u25BC');
    pintarCabecaRel(relRet.a, a); pintarCabecaRel(relRet.b, b);
    relPips.innerHTML = '';
    for (let i = 0; i < REL_PONTOS; i++) {
      const e = document.createElement('i');
      if (i < Math.min(A.de, A.para)) e.classList.add('cheio'); else if (i < A.para) e.classList.add('novo'); else if (i < A.de) e.classList.add('perdeu');
      relPips.appendChild(e);
    }
    relEl.classList.toggle('desce', !A.sobe); relEl.classList.add('on');
  }
  som(A.sobe ? 'relacao_sobe' : 'relacao_desce');
}
function esconderRelacao() { toastRel = null; relFila.length = 0; if (relEl) relEl.classList.remove('on'); }
// Rever uma cena nao pode somar ponto de novo: ao entrar numa cena pelo roteiro guarda como estavam os pontos; ao recomecar
// (botao, replay) volta pra essa foto (ou pro comeco, se nunca passou por ela).
const relFotos = {};
function relacoesAoComecar(id, continuar) {
  esconderRelacao();
  if (continuar) { relFotos[id] = JSON.stringify(relacoes); return; }
  for (const k in relacoes) delete relacoes[k];
  Object.assign(relacoes, JSON.parse(relFotos[id] || '{}'));
}

// ---------- acoes do roteiro ----------
// bater {quem, vezes}  ·  relacao {entre: [a, b], rotulo, delta, seg}  ·  zoomTV {estado: entrar | sair, seg}
function acaoCena4(p) {
  if (acaoPorta3d(p) || acaoElevador3d(p) || acaoOnibus3d(p) || acaoSunset(p)) return true;
  const a = p.acao, at = p.quem && cena.atores[p.quem];
  if (a === 'bater' && at) {
    const n = p.vezes || 3, passo = 0.24;
    cena.bater = { quem: p.quem, n, feitas: 0, t: 0, passo };
    cena.esperando = { tipo: 'tempo', seg: passo * (n - 1) + 0.5 }; return true;
  }
  if (a === 'relacao' && p.entre && p.entre.length === 2) {
    if (p.arma_vista) { p = relacaoDaArma(p); if (!p) { proximoPasso(); return true; } }   // a primeira vez que a Frankie ve a escopeta (sistemas/mochila3d.js)
    mostrarRelacao(p);
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return true; }
    proximoPasso(); return true;
  }
  if (a === 'jornal') {   // jornal {tela: vinheta | estudio | vivo, seg}
    jornalIniciar(p.tela || 'vivo', p.tela !== 'vinheta');
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return true; }
    proximoPasso(); return true;
  }
  if (a === 'zoomTV') {
    const Z = cena.zoomTV || (cena.zoomTV = { k: 0, alvo: 0, seg: 1 });
    Z.alvo = p.estado === 'sair' ? 0 : 1; Z.seg = Math.max(0.1, p.seg || 2);
    evento('cena_zoom_tv', { estado: p.estado === 'sair' ? 'saindo' : 'entrando' });
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: Z.seg }; return true; }
    proximoPasso(); return true;
  }
  return false;
}

function passoCena4(dt) {
  const B = cena.bater;
  if (B) {   // batidas na porta: um pulinho e um "toc" a cada batida
    B.t += dt;
    while (B.feitas < B.n && B.t >= B.feitas * B.passo) {
      const at = cena.atores[B.quem];
      if (at) { at.pulo = 0.1; at.puloSeg = 0.1; at.puloAlt = 1.5; }
      som('batida_porta', { quem: B.quem, n: B.feitas + 1 }); B.feitas++;
    }
    if (B.feitas >= B.n && B.t > B.n * B.passo + 0.2) cena.bater = null;
  }
  const Z = cena.zoomTV;
  if (Z && Z.k !== Z.alvo) { const d = Z.alvo - Z.k, s = dt / Z.seg; Z.k = Math.abs(d) <= s ? Z.alvo : Z.k + Math.sign(d) * s; }
  if (toastRel) { toastRel.t += dt; if (toastRel.t >= toastRel.dur) proximoAvisoRel(); }
}
function aoSairDaCena4() { esconderRelacao(); }

// ---------- o jornal (o que aparece na tela da TV) ----------
// W x H em px da tela do jornal; layout relativo, entao serve pra TV pequena (48x30) e pra tela cheia. mini = sem texto.
// cena.jornal = { tela: 'vinheta' | 'estudio' | 'vivo', t0 }: o que a emissora mostra agora. "tv jornal" comeca na vinheta;
// a acao "jornal {tela}" troca (vinheta -> estudio com os apresentadores -> ao vivo com a repórter).
function jornalTela() { return cena.jornal || (cena.jornal = { tela: 'vivo', t0: -9, corte: false }); }
// troca o que a emissora mostra; corte = com a faixa clara varrendo (so entre telas, nao na abertura)
function jornalIniciar(tela, corte) {
  cena.jornal = { tela, t0: cena.t, corte: !!corte };
  evento('jornal_tela', { tela });
  if (tela === 'vinheta') som('vinheta_plantao'); else som('jornal_corte');
}
function textoGrande(c, s, x, y, esc, cor, ate) {   // a fonte 3x5 aumentada (esc x), so as 'ate' primeiras letras
  let n = 0;
  for (const ch of s) {
    const g = FONTE[ch];
    if (n++ >= ate) break;
    if (g) for (let r = 0; r < 5; r++) for (let k = 0; k < g[r].length; k++) if (g[r][k] === '1') px(c, x + k * esc, y + r * esc, esc, esc, cor);
    x += ((g ? g[0].length : 3) + 1) * esc;
  }
}
function larguraGrande(s, esc) { return (larguraTexto(s) + 1) * esc; }
function pintarJornal(c, W, H, t) {
  const J = jornalTela(), tela = J.tela, tt = Math.max(0, cena.t - J.t0), mini = H < 40;
  if (tela === 'vinheta') jornalVinheta(c, W, H, t, tt, mini);
  else {
    if (tela === 'estudio') jornalEstudio(c, W, H, t, mini); else jornalVivo(c, W, H, t, mini);
    jornalMoldura(c, W, H, t, mini);
    if (J.corte && tt < 0.32) {   // corte com faixa: uma barra clara varre a tela da esquerda pra direita
      const k = tt / 0.32; c.globalAlpha = 0.8 * (1 - k); px(c, 0, 0, Math.round(W * (1 - k)), H, '#cfe0ff'); c.globalAlpha = 1;
    }
  }
  // linhas da tela, uma faixa de ruido descendo e quadros do chuvisco de leve
  for (let y = 0; y < H; y += 2) { c.globalAlpha = 0.1; px(c, 0, y, W, 1, '#000000'); }
  c.globalAlpha = 0.1; px(c, 0, Math.floor((t * 17) % (H + 30)) - 10, W, 1, '#ffffff'); c.globalAlpha = 1;
}
// abertura do plantao: raios girando, barra vermelha entrando e o nome em letras grandes (nosso, generico: nao imita vinheta de emissora nenhuma)
function jornalVinheta(c, W, H, t, tt, mini) {
  for (let y = 0; y < H; y++) px(c, 0, y, W, 1, misturar('#08102a', '#1d3a78', y / (H - 1)));
  const cx = W / 2, cy = H / 2;
  c.globalAlpha = 0.18;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + tt * 0.6;
    for (let r = 3; r < W * 0.62; r += mini ? 2 : 1) { const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.55); if (x >= 0 && x < W && y >= 0 && y < H) px(c, x, y, 1, 1, '#9fc4ff'); }
  }
  c.globalAlpha = 1;
  const k = Math.min(1, tt / 0.45), e = k * k * (3 - 2 * k);
  if (mini) {
    px(c, 0, cy - 4, Math.round(W * e), 8, '#c0202a'); px(c, 0, cy - 5, Math.round(W * e), 1, '#ffffff');
    if (tt > 0.4) for (let i = 0; i < 7; i++) px(c, 6 + i * 5, cy - 2, 3, 4, i < tt * 14 ? '#ffffff' : '#7a1018');
    return;
  }
  const esc = W >= 150 ? 3 : 2, nome = 'PLANTAO', lw = larguraGrande(nome, esc) - esc, alt = 5 * esc;
  const bh = alt + 8, by = Math.round(cy - bh / 2) + 2;
  px(c, 0, by, Math.round(W * e), bh, '#c0202a'); px(c, 0, by, Math.round(W * e), 1, '#ff7a7a'); px(c, 0, by + bh - 1, Math.round(W * e), 1, '#7a1018');
  const letras = Math.max(0, Math.floor((tt - 0.3) * 14));
  textoGrande(c, nome, Math.round(cx - lw / 2) + esc, by + 5, esc, '#2a0a0e', letras);   // sombra
  textoGrande(c, nome, Math.round(cx - lw / 2), by + 4, esc, '#ffffff', letras);
  const sob = 'TV NACIONAL'; if (tt > 0.5) escreverPx(c, sob, Math.round(cx - larguraTexto(sob) / 2), by - 8, '#cfe0ff');
  const ed = 'EDICAO EXTRA'; if (tt > 0.8) escreverPx(c, ed, Math.round(cx - larguraTexto(ed) / 2), by + bh + 3, '#ffd23a');
  const br = ((tt * 1.7) % 1.6) * (W + 40) - 20;   // brilho que cruza a barra
  c.globalAlpha = 0.35; px(c, Math.round(br), by, 6, bh, '#ffffff'); c.globalAlpha = 1;
}
// estudio: parede azul com telao de pontinhos, os dois apresentadores (NPCs ja aprovados: panda e onca) atras da bancada
function jornalEstudio(c, W, H, t, mini) {
  const barH = mini ? 3 : 9, mesaY = H - barH - (mini ? 4 : 10);
  for (let y = 0; y < H; y++) px(c, 0, y, W, 1, misturar('#0e1a3a', '#274680', y / (H - 1)));
  const largo = W >= 150;
  if (!mini) {   // telao do fundo: moldura escura, pontinhos piscando devagar e o alerta. Deitado: entre os dois; em pe: grande, em cima deles
    const sx0 = Math.round(W * (largo ? 0.4 : 0.09)), sw = Math.round(W * (largo ? 0.2 : 0.82));
    const sy0 = largo ? Math.round(H * 0.1) : 18, sh = largo ? Math.round(mesaY * 0.62) : Math.max(0, mesaY - 41 - 12 - sy0);
    if (sh > 12) {
      px(c, sx0 - 2, sy0 - 2, sw + 4, sh + 4, '#050c1c'); px(c, sx0 - 1, sy0 - 1, sw + 2, sh + 2, '#33508c'); px(c, sx0, sy0, sw, sh, '#0b2456');
      for (let yy = sy0 + 1; yy < sy0 + sh - 1; yy += 2) for (let xx = sx0 + 1; xx < sx0 + sw - 1; xx += 2) if (hash(xx, yy, 51) < 0.3 + 0.12 * Math.sin(t * 1.4 + xx * 0.25)) px(c, xx, yy, 1, 1, '#2f5fae');
      jornalAlerta(c, Math.round(sx0 + sw / 2), Math.round(sy0 + sh / 2 - 9), 18, t);
    }
  }
  const quem = cena.falando && dialogo.ativo && !textoCompleto() ? cena.falando.quem : null;
  const lugares = [{ id: 'apresentador', img: 'pandaParado', x: largo ? 0.29 : 0.27, mini: ['#f2f2f2', '#1a1a1a'] }, { id: 'apresentadora', img: 'oncaParado', x: largo ? 0.71 : 0.73, vira: true, lg: 39, mini: ['#e0a040', '#3a2208'] }];
  for (const L of lugares) {
    const bx = Math.round(W * L.x), bob = quem === L.id && Math.floor(t * 9) % 2 ? 1 : 0;
    if (mini) { px(c, bx - 4, mesaY - 9 + bob, 8, 7, L.mini[0]); px(c, bx - 4, mesaY - 9 + bob, 2, 2, L.mini[1]); px(c, bx + 2, mesaY - 9 + bob, 2, 2, L.mini[1]); px(c, bx - 5, mesaY - 3, 10, 3, '#1b2236'); continue; }
    let bh = 41, dy = mesaY - bh; if (dy < 0) { bh = mesaY; dy = 0; }
    const img = L.vira ? espelho[L.img] || imgs[L.img] : imgs[L.img];   // os dois virados pro meio do estudio
    const lg = L.lg || 52; if (img) c.drawImage(img, 0, 3, lg, bh, bx - 26, dy + bob, lg, bh);   // lg corta o rabo da onca, que sobrava solto do lado da bancada
    px(c, bx - 9, mesaY - 3, 18, 2, '#eceff6'); px(c, bx - 7, mesaY - 3, 6, 1, '#b8c0d4');   // folhas na bancada
  }
  px(c, 0, mesaY, W, H - mesaY - barH, '#161e36'); px(c, 0, mesaY, W, 1, '#6f86b8'); px(c, 0, mesaY + 1, W, 1, '#2c3a62');   // bancada
  if (!mini) { const nome = 'TV NACIONAL'; escreverPx(c, nome, Math.round(W / 2 - larguraTexto(nome) / 2), mesaY + 3, '#9fb8e8'); }
}
function jornalAlerta(c, tx, ty, tl, t) {   // triangulo de aviso piscando
  const pisca = Math.floor(t * 2) % 2, e = tl / 24, S = v => Math.max(1, Math.round(v * e));
  for (let r = 0; r < tl; r++) { const hw = Math.round(r * 0.55); px(c, tx - hw, ty + r, hw * 2 + 1, 1, '#8a1a1a'); if (hw > 1) px(c, tx - hw + 1, ty + r, hw * 2 - 1, 1, pisca ? '#ffd23a' : '#ff9a2a'); }
  px(c, tx, ty + S(8), S(2), S(8), '#2a1010'); px(c, tx, ty + S(18), S(2), S(2), '#2a1010');
}
// ao vivo na rua: a repórter (silhueta placeholder, sem sprite) com a cidade atras
function jornalVivo(c, W, H, t, mini) {
  const S = v => Math.max(1, Math.round(v * (mini ? 0.5 : 1)));
  const barH = mini ? 3 : 9, mesaY = H - barH - (mini ? 4 : 12);
  for (let y = 0; y < H; y++) px(c, 0, y, W, 1, misturar('#142347', '#2f4e8a', y / (H - 1)));
  // cidade atras (metade da direita)
  for (let k = 0, x = Math.floor(W * 0.42); x < W; k++) {
    const bw = S(6) + Math.floor(hash(k, 1, 41) * S(6)), bh = Math.floor(H * (0.2 + hash(k, 2, 41) * 0.28));
    px(c, x, mesaY - bh, bw, bh, '#0d1730');
    if (!mini) for (let wy = mesaY - bh + 2; wy < mesaY - 2; wy += 4) for (let wx = x + 1; wx < x + bw - 1; wx += 3) if (hash(wx, wy, 42) < 0.45) px(c, wx, wy, 1, 2, hash(wx, wy, 43) < 0.12 && Math.floor(t * 2) % 2 ? '#ff6a5a' : '#ffd27a');
    x += bw + 1;
  }
  px(c, 0, mesaY, W, H - mesaY, '#10141f'); px(c, 0, mesaY, W, 1, '#3a4660');   // bancada
  jornalAlerta(c, Math.round(W * 0.2), Math.round(H * 0.2), S(24), t);   // na esquerda
  // reporter: SILHUETA placeholder (sem rosto, sem sprite). Fica no meio-direita, de frente pra camera.
  const bx = Math.round(W * 0.68), ombro = mesaY - S(12);
  for (let r = 0; r < S(12); r++) { const inset = Math.max(0, S(4) - r); px(c, bx - S(14) + inset, ombro + r, S(28) - inset * 2, 1, '#232838'); }
  px(c, bx - S(3), ombro, S(6), S(5), '#c9ced8');   // gola
  px(c, bx - Math.ceil(S(5) / 2), ombro - S(3), S(5), S(3), '#33384a');   // pescoco
  const cy = ombro - S(10);
  for (let dy = -S(7); dy <= S(7); dy++) { const hw = Math.round(S(6) * Math.sqrt(Math.max(0, 1 - (dy / S(7)) * (dy / S(7))))); px(c, bx - hw, cy + dy, hw * 2, 1, '#3a4054'); }
  if (!mini) px(c, bx + 5, ombro + 3, 2, 2, '#9aa0ad');   // microfone de lapela
}
// etiquetas PLANTAO e AO VIVO e a manchete passando embaixo
function jornalMoldura(c, W, H, t, mini) {
  const barH = mini ? 3 : 9, pisca = Math.floor(t * 2) % 2;
  // etiqueta PLANTAO (canto de cima, esquerda) e AO VIVO (direita)
  if (mini) { px(c, 1, 1, 9, 2, '#c0202a'); if (pisca) px(c, W - 4, 1, 2, 2, '#ff4040'); }
  else {
    px(c, 2, 2, larguraTexto('PLANTAO') + 4, 9, '#c0202a'); escreverPx(c, 'PLANTAO', 4, 4, '#ffffff');
    const wv = larguraTexto('AO VIVO'); px(c, W - wv - 12, 2, wv + 10, 9, '#10141f'); escreverPx(c, 'AO VIVO', W - wv - 5, 4, '#ffffff'); if (pisca) px(c, W - wv - 10, 5, 3, 3, '#ff3030');
  }
  // faixa de baixo com a manchete passando
  px(c, 0, H - barH, W, barH, '#f2f2f2'); px(c, 0, H - barH, W, mini ? 1 : 2, '#c0202a');
  if (!mini) {
    const txt = 'ESTADO DE EMERGENCIA NA REGIAO CENTRAL  -  FIQUE EM CASA  -  ', tw = larguraTexto(txt) + 1;
    const off = Math.floor(t * 16) % tw;
    c.save(); c.beginPath(); c.rect(0, H - barH + 2, W, barH - 2); c.clip();
    for (let x = -off; x < W; x += tw) escreverPx(c, txt, x, H - barH + 3, '#a01820');
    c.restore();
  }
}
let jornalTV = null;   // 48x30, o que aparece na TV pequena
function jornalNaTV(t) {
  if (!jornalTV) jornalTV = novoCanvas(48, 30);
  pintarJornal(jornalTV.getContext('2d'), 48, 30, t);
  return jornalTV;
}
let jornalCheio = null;   // do tamanho da tela (so no zoom)

// ---------- zoom da camera ate a tela da TV ----------
// A cena desenha normal; aqui a gente copia o quadro pronto e redesenha so um pedaco dele aumentado (sem borrar: pixel puro).
// No fim do zoom a tela do jornal (desenhada em tamanho de tela) entra por cima e preenche a area de cima da caixa de fala.
let zoomBuf = null;
function aplicarZoomTV() {
  const Z = cena.zoomTV, R = cena.tvRect;
  if (!Z || Z.k <= 0.001 || !R) return;
  const cv = ctx.canvas; if (!cv || !cv.width || !cv.height) return;
  if (!zoomBuf || zoomBuf.width !== cv.width || zoomBuf.height !== cv.height) zoomBuf = novoCanvas(cv.width, cv.height);
  const W = cv.width, H = cv.height, dpr = porCss();
  const zc = zoomBuf.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); zc.setTransform(1, 0, 0, 1, 0, 0);
  zc.imageSmoothingEnabled = false; ctx.imageSmoothingEnabled = false;
  zc.clearRect(0, 0, W, H); zc.drawImage(cv, 0, 0);
  // area livre pro jornal: abaixo da barra do topo e acima da caixa de fala
  const topo = Math.ceil((W / dpr < 520 ? 92 : 46) * dpr),   // no celular em pe os botoes de cima quebram em 2 linhas
     baixo = Math.round((cena.reserva || padFala || 0) * escala);
  const dest = { x: 0, y: Math.min(topo, H * 0.3), w: W, h: Math.max(H * 0.3, H - Math.min(topo, H * 0.3) - baixo) };
  const tv = { x: R.x * escala, y: R.y * escala, w: R.w * escala, h: R.h * escala };
  const f = Math.min(dest.w / tv.w, dest.h / tv.h);   // a tela da TV cabe inteira na area do jornal
  const s1 = { w: W / f, h: H / f };
  s1.x = tv.x - (dest.x + (dest.w - tv.w * f) / 2) / f; s1.y = tv.y - (dest.y + (dest.h - tv.h * f) / 2) / f;
  const e = Z.k * Z.k * (3 - 2 * Z.k);   // entra e sai suave
  const c0 = { x: W / 2, y: H / 2 }, c1 = { x: s1.x + s1.w / 2, y: s1.y + s1.h / 2 };
  const razao = Math.pow(s1.w / W, e), w = W * razao, h = H * razao;   // aproxima de forma geometrica (a velocidade do zoom parece constante)
  const cx = c0.x + (c1.x - c0.x) * e, cy = c0.y + (c1.y - c0.y) * e;
  ctx.fillStyle = '#0a0a10'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(zoomBuf, cx - w / 2, cy - h / 2, w, h, 0, 0, W, H);
  // o jornal em tamanho de tela entra por cima no final do zoom
  const q = Math.max(0, (Z.k - 0.72) / 0.28);
  if (q > 0) {
    // tamanho do jornal em "pixels de TV": acompanha o formato da area (paisagem: 58 de altura; retrato: 96 de largura)
    const asp = dest.w / dest.h;
    let jw, jh;
    if (asp >= 96 / 58) { jh = 58; jw = Math.min(300, Math.round(jh * asp)); } else { jw = 96; jh = Math.min(200, Math.round(jw / asp)); }
    if (!jornalCheio || jornalCheio.width !== jw || jornalCheio.height !== jh) jornalCheio = novoCanvas(jw, jh);
    pintarJornal(jornalCheio.getContext('2d'), jw, jh, cena.t);
    const s = Math.min(dest.w / jw, dest.h / jh), dw = jw * s, dh = jh * s;
    ctx.globalAlpha = Math.min(1, q);
    ctx.fillStyle = '#0a0a10'; ctx.fillRect(dest.x, dest.y, dest.w, dest.h);
    ctx.drawImage(jornalCheio, 0, 0, jw, jh, dest.x + (dest.w - dw) / 2, dest.y + (dest.h - dh) / 2, dw, dh);
    // o jornal preenche a tela toda: acima dele continua o fundo azul e abaixo a faixa branca da manchete (fica por tras da caixa de fala)
    ctx.fillStyle = '#142347'; ctx.fillRect(0, 0, W, dest.y);
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(0, dest.y + dest.h, W, H - (dest.y + dest.h));
    ctx.globalAlpha = 1;
  }
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
}

// ---------- corredor do predio ----------
function desenharCorredor() {
  const cfg = cena.def.corredor || {}, LC = cena.def.luz || {};
  const L = cfg.largura || 800, Hc = cfg.altura || 88, parede = 6, teto = 6, piso = 8;
  const camX = atualizarCamX(-parede - 4, L + parede + 4);
  const oy = topoDoLugar(Hc + teto + piso);
  const ox = -camX, chaoY = oy + teto + Hc;
  const amb = LC.ambiente || '#3e3858';
  const pf = cfg.portaFrankie || 445, pg = cfg.portaGaroto || 335, ele = cfg.elevador || 225;
  const PF = cena.portas.frankie || { v: 1 }, aberta = 1 - PF.v;
  luzComecar(amb);
  camada('corredor', -parede - 4, L + parede + 4, ox, (ox, X, camX) => {   // sistemas/camadas.js
  // fora do corredor: o predio cortado (tijolo escuro)
  px(ctx, 0, 0, vistaL, vistaA, '#4a3640');
  for (let y = -12; y < vistaA; y += 6) {
    const lin = Math.floor((y - oy + 600) / 6);
    for (let x = (lin % 2) * 6 - ((camX % 12) + 12) % 12 - 12; x < vistaL; x += 12) px(ctx, x, y, 11, 5, hash(Math.round(x + camX), lin, 81) < 0.15 ? '#523a44' : '#553e48');
  }
  luzPintar(0, 0, vistaL, vistaA, LC.fachada || '#8c86b0');
  luzPintar(ox, oy + teto, L, Hc, amb);
  luzRecorte(ox, oy + teto, L, Hc);   // daqui pra baixo a luz e so do corredor
  // parede (papel verde-acinzentado), faixa do meio e lambri
  px(ctx, ox, oy + teto, L, Hc, '#b9bfa6');
  for (let x = 0; x < L; x += 10) px(ctx, ox + x, oy + teto, 2, Hc - 30, '#aeb59a');
  px(ctx, ox, chaoY - 30, L, 30, '#8a7a64'); px(ctx, ox, chaoY - 31, L, 2, '#a89878');
  for (let x = 0; x < L; x += 15) px(ctx, ox + x, chaoY - 28, 1, 24, '#7a6a56');
  px(ctx, ox, chaoY - 4, L, 4, '#5e4e3e');
  // porta do apartamento do LM e do Chaz (a mesma da cena 3) e a da Frankie (verde, mais nova)
  const porta = (cx, cor, corMol, corPlaca) => {
    const pw = 26, ph = 60, pdx = ox + cx - pw / 2, pdy = chaoY - ph;
    px(ctx, pdx - 3, pdy - 3, pw + 6, ph + 3, '#4a3424');
    return { pdx, pdy, pw, ph, cor, corMol, corPlaca };
  };
  const pgR = porta(pg);
  px(ctx, pgR.pdx, pgR.pdy, pgR.pw, pgR.ph, '#7a5232'); px(ctx, pgR.pdx + 3, pgR.pdy + 6, pgR.pw - 6, 20, '#6e4a2c'); px(ctx, pgR.pdx + 3, pgR.pdy + 32, pgR.pw - 6, 22, '#6e4a2c');
  px(ctx, pgR.pdx + pgR.pw - 5, pgR.pdy + 32, 2, 2, '#e0c27a'); px(ctx, pgR.pdx + 9, pgR.pdy + 4, 8, 4, '#2a2018'); px(ctx, pgR.pdx + 12, pgR.pdy + 5, 2, 2, '#9aa0a8');   // olho magico
  // capachos
  px(ctx, ox + pg - 14, chaoY - 2, 28, 2, '#6a3a3a'); px(ctx, ox + pg - 13, chaoY - 2, 26, 1, '#8a5050');
  // extintor e vaso de planta
  const ex0 = ox + pg - 46;
  px(ctx, ex0, chaoY - 44, 8, 14, '#b02a2a'); px(ctx, ex0, chaoY - 44, 8, 2, '#2a2a2a'); px(ctx, ex0 + 2, chaoY - 48, 4, 4, '#2a2a2a'); px(ctx, ex0 + 1, chaoY - 40, 6, 4, '#e8e2d0');
  const vx = ox + pf + 62;
  px(ctx, vx - 4, chaoY - 11, 9, 11, '#8a4a2a'); px(ctx, vx - 5, chaoY - 12, 11, 2, '#a85a32');
  for (let f = 0; f < 6; f++) px(ctx, vx - 6 + f * 2 + (f % 2), chaoY - 12 - (6 + (f * 3) % 9), 2, 6 + (f * 3) % 9, f % 2 ? '#3a6a3a' : '#4a8a44');
  // pro lado do elevador: uma janela pra rua e um quadro de avisos (o corredor segue ate la)
  { const wx = ox + 70, wy = chaoY - 72;
    px(ctx, wx - 2, wy - 2, 40, 40, '#4a3a2e'); px(ctx, wx, wy, 36, 36, '#16203c'); px(ctx, wx, wy, 36, 14, '#223058');
    for (const [dx, dy] of [[4, 18], [12, 24], [20, 16], [27, 22], [9, 31], [24, 30]]) px(ctx, wx + dx, wy + dy, 2, 2, '#f2c868');
    px(ctx, wx + 17, wy, 2, 36, '#4a3a2e'); px(ctx, wx, wy + 17, 36, 2, '#4a3a2e'); px(ctx, wx - 3, wy + 37, 42, 3, '#6a5a48');
    luzPonto(wx + 18, wy + 18, 46, '#6a86c8', 3, 0.25);
    const qx = ox + 150, qy = chaoY - 54;
    px(ctx, qx - 1, qy - 1, 30, 20, '#4a3a2e'); px(ctx, qx, qy, 28, 18, '#a8845a');
    px(ctx, qx + 3, qy + 3, 8, 10, '#f0ece0'); px(ctx, qx + 13, qy + 2, 9, 7, '#e8d890'); px(ctx, qx + 14, qy + 10, 10, 6, '#c8dcec'); }
  // o corredor continua pros dois lados: placa apontando pro elevador (a esquerda), portas dos vizinhos e a saida de emergencia (a direita)
  { const sx = ox + Math.round((ele + pg) / 2) - 24, sy = chaoY - 82;
    px(ctx, sx, sy, 49, 9, '#1c2c4a'); px(ctx, sx, sy, 49, 1, '#3a4e78');
    px(ctx, sx + 2, sy + 4, 1, 1, '#ffffff'); px(ctx, sx + 3, sy + 3, 1, 3, '#ffffff'); px(ctx, sx + 4, sy + 2, 1, 5, '#ffffff'); px(ctx, sx + 5, sy + 4, 4, 1, '#ffffff');
    escreverPx(ctx, 'ELEVADOR', sx + 12, sy + 2, '#ffffff'); }
  for (const [cx, cor, corMol, n] of [[pf + 130, '#5a6a86', '#4a5a76', 74], [pf + 230, '#7a3a4a', '#6a2e3e', 75]]) {
    const v = porta(cx), vx0 = v.pdx;
    px(ctx, vx0, v.pdy, v.pw, v.ph, cor); px(ctx, vx0 + 3, v.pdy + 6, v.pw - 6, 20, corMol); px(ctx, vx0 + 3, v.pdy + 32, v.pw - 6, 22, corMol);
    px(ctx, vx0 + v.pw - 5, v.pdy + 32, 2, 2, '#e0c27a'); px(ctx, vx0 + 9, v.pdy + 4, 8, 4, '#2a2018'); px(ctx, vx0 + 12, v.pdy + 5, 2, 2, '#9aa0a8');
    px(ctx, ox + cx - 14, chaoY - 2, 28, 2, '#4a4a52');
    px(ctx, vx0 + 8, v.pdy - 9, 11, 5, '#d8d2c0'); escreverPx(ctx, String(n), vx0 + 10, v.pdy - 8, '#3a3228'); }
  { const sx = ox + pf + 330, v = porta(sx - ox);   // saida de emergencia: porta de aco cinza e placa verde em cima
    px(ctx, v.pdx, v.pdy, v.pw, v.ph, '#7e868f'); px(ctx, v.pdx + 3, v.pdy + 6, v.pw - 6, 48, '#6e767f'); px(ctx, v.pdx + v.pw - 6, v.pdy + 30, 3, 2, '#c8c8c0');
    px(ctx, v.pdx + 1, v.pdy - 12, v.pw - 2, 8, '#1f7a46'); px(ctx, v.pdx + 1, v.pdy - 12, v.pw - 2, 1, '#3aa468'); escreverPx(ctx, 'SAIDA', v.pdx + 3, v.pdy - 10, '#ffffff');
    luzPonto(v.pdx + v.pw / 2, v.pdy - 8, 20, '#5aff9a', 2, 0.5); }
  // porta do elevador (aco escovado) e o botao de chamada
  const ex = ox + ele;
  px(ctx, ex - 15, chaoY - 62, 30, 62, '#4a4e56'); px(ctx, ex - 13, chaoY - 60, 26, 60, '#9aa0aa'); px(ctx, ex - 13, chaoY - 60, 26, 2, '#b8bec8'); px(ctx, ex, chaoY - 60, 1, 60, '#6a707a');
  px(ctx, ex - 4, chaoY - 68, 8, 5, '#1a1a1e'); px(ctx, ex - 2, chaoY - 67, 4, 3, '#ff7a3a');   // indicador do andar
  px(ctx, ex + 19, chaoY - 38, 4, 8, '#2a2a30'); px(ctx, ex + 20, chaoY - 36, 2, 2, '#c8c8a0');
  // lampadas de sensor no teto (acesas), uma a cada ~140 px
  luzPintar(ox, oy + teto, L, Hc, misturar(amb, LC.acesa || '#c8bca0', 0.85));
  for (let lxr = 60; lxr < L; lxr += 140) {
    const lx = ox + lxr;
    px(ctx, lx - 8, oy + teto, 17, 3, '#8a8478'); px(ctx, lx - 6, oy + teto + 3, 13, 3, '#fff2d0'); px(ctx, lx - 4, oy + teto + 6, 9, 1, '#ffffff');
    luzPonto(lx, oy + teto + 10, 120, misturar(amb, LC.lampada || '#fff0cf', 0.9), 5, 0.7);
    brilhoCone(lx, oy + teto + 7, chaoY, 7, 60, '#fff2d6', 0.05, 3);
    brilhoPonto(lx, oy + teto + 6, 10, '#fff0c0', 0.35, 3);
  }
  luzPonto(ex, oy + teto + 12, 34, '#ff9a5a', 3, 0.8);   // o indicador do elevador pinga um pouco de luz laranja
  });
  // a porta da Frankie abre: fica fora da camada, senao o corredor inteiro e pintado de novo a cada quadro dela
  const pfR = { pw: 26, ph: 60, pdx: ox + pf - 13, pdy: chaoY - 60 }; px(ctx, pfR.pdx - 3, pfR.pdy - 3, pfR.pw + 6, pfR.ph + 3, '#4a3424');
  // o que se ve pela porta aberta da Frankie: o AP dela aceso (so um pedaco: parede quente, rodape e uma luminaria)
  const pwv = Math.max(3, Math.round(pfR.pw * (1 - aberta * 0.85)));
  px(ctx, pfR.pdx, pfR.pdy, pfR.pw, pfR.ph, '#e8c890'); px(ctx, pfR.pdx, pfR.pdy + pfR.ph - 8, pfR.pw, 8, '#a88a60'); px(ctx, pfR.pdx, pfR.pdy, pfR.pw, 6, '#f4dca8');
  if (aberta > 0.3) { px(ctx, pfR.pdx + pfR.pw - 10, pfR.pdy + 28, 3, 20, '#4a3a2a'); px(ctx, pfR.pdx + pfR.pw - 13, pfR.pdy + 22, 9, 7, '#fff0c0'); }
  px(ctx, pfR.pdx, pfR.pdy, pwv, pfR.ph, '#4f8a78'); px(ctx, pfR.pdx + pwv - 1, pfR.pdy, 1, pfR.ph, '#2f5a4c');
  if (pwv > 10) { px(ctx, pfR.pdx + 3, pfR.pdy + 6, pwv - 6, 20, '#467a69'); px(ctx, pfR.pdx + 3, pfR.pdy + 32, pwv - 6, 22, '#467a69'); px(ctx, pfR.pdx + pwv - 5, pfR.pdy + 32, 2, 2, '#e0c27a'); px(ctx, pfR.pdx + 9, pfR.pdy + 4, 8, 4, '#2a2018'); px(ctx, pfR.pdx + 12, pfR.pdy + 5, 2, 2, '#9aa0a8'); }
  if (aberta > 0) {
    brilhoFeixe(pfR.pdx + pwv, pfR.pdy, pfR.pw - pwv, pfR.ph, 14, '#ffe2a8', 0.08 * aberta, 3);
  }
  px(ctx, ox + pf - 14, chaoY - 2, 28, 2, '#3a5a4a'); px(ctx, ox + pf - 13, chaoY - 2, 26, 1, '#5a7a68');
  luzSemRecorte();
  // atores (cortados no corredor)
  ctx.save(); ctx.beginPath(); ctx.rect(ox - parede, oy, L + parede * 2, teto + Hc + piso); ctx.clip();
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, chaoY);
  ctx.restore();
  // corte: teto, piso (ladrilho) e paredes do lado
  px(ctx, ox - parede, oy, L + parede * 2, teto, '#4a3a2e');
  camada('corte', -parede - 4, L + parede + 4, ox, ox => {
  px(ctx, ox - parede, chaoY, L + parede * 2, piso, '#a09a8c'); px(ctx, ox - parede, chaoY, L + parede * 2, 1, '#bcb6a8');
  for (let x = 0; x < L; x += 16) px(ctx, ox + x, chaoY + 1, 8, piso - 1, '#8e887a');
  });
  px(ctx, ox - parede, oy, parede, teto + Hc + piso, '#4a3a2e'); px(ctx, ox + L, oy, parede, teto + Hc + piso, '#4a3a2e');
  luzAplicar(0.6);
  cena.luzDoLugar = 'luz do corredor acesa (sensor)' + (aberta > 0 ? ' e a luz do AP da Frankie pela porta' : '');
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena4(est) {
  const r = {}; for (const k in relacoes) r[k] = { amizade: relacoes[k].amizade, de: REL_PONTOS };
  if (Object.keys(r).length) est.relacoes = r;
  if (toastRel) est.avisoDeRelacao = { entre: toastRel.entre, de: toastRel.de, para: toastRel.para };
  if (cena.zoomTV && cena.zoomTV.k > 0) est.zoomTV = { k: +cena.zoomTV.k.toFixed(2), alvo: cena.zoomTV.alvo ? 'entrando na tela da TV' : 'voltando pro quarto' };
  if (cena.def.cenario === 'corredor') {
    const P = cena.portas.frankie;
    est.corredor = { portaDaFrankie: !P ? 'sem porta' : P.v === 0 ? 'aberta' : P.v === 1 ? 'fechada' : 'abrindo/fechando' };
  }
}
