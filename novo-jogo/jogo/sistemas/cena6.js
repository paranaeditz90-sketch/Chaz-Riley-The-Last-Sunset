// CENA 6 (Parte 6 do roteiro do LM, caminho FICAR): a barricada, a contagem da comida, o duto de ar, o corredor com o
// machado de emergencia e a fogueira cinco anos depois. O roteiro fica em dados/cena6.json.
// Usa o que as outras cenas ja tem: escolha (cena5.js), trecho jogavel (cena2.js) e a luta (cena5.js, agora com machado).

const btCena6 = document.getElementById('btCena6');
if (btCena6) btCena6.addEventListener('click', ev => { ev.preventDefault(); comecarCena('apartamento6'); });
const historia = { balas: null, foto: null, galoes: null, quem: null, frentista: null, machucado: 0, urso: null, compras: null, janela: null, mochila: null, ligacao: null, sacola: null, onibus: null, porta: null, brigadeiro: false, barrou: false, agua: false, armaVista: false, mortos: [] };   // janela: o que o LM fez com as balas quando Rilley pediu (sistemas/janela3d.js)
//   // compras: o que o Chaz levou do mercado alem do refri (ate 2 de ITENS_MERC, sistemas/mercado3d_lugar.js); null = passou pelo mercado em 2D ou save antigo
    // urso: 'morto' ou 'vivo' (a escolha na escada)   // machucado: quantas vezes o LM se feriu na corrida da 8B (0 a 6)   // mortos: quem a historia ja perdeu (cena 8B em diante)   // foto (guardar, mostrar, jogar) e galoes que sobraram: Cena 8, usados no Ato 2. balas: o que uma cena deixa pra outra: quantas balas sobraram na escopeta no fim da luta da Cena 5
const NUM_BALAS = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis'];
function textoDaHistoria(t) { return t.indexOf('{balas}') < 0 ? t : t.replace('{balas}', NUM_BALAS[Math.max(0, Math.min(6, historia.balas === null ? 1 : historia.balas))]); }

const c6 = () => cena.c6 || (cena.c6 = {});
const entre = (a, b, k) => a + (b - a) * k;

// o que ficou no apartamento depois da luta: porta no chao, cinco corpos e sangue
function montarRestos() {
  if (cena.lutaAntes) {   // veio direto da luta da Cena 5: os corpos e o sangue sao os dela
    cena.luta = Object.assign(cena.lutaAntes, { ativa: false, z: [], preso: 0, clarao: 0, recuo: 0 });
    cena.portaQuebrada = 1; c6().verPorta = true; return;
  }
  const L = cena.luta = { ativa: false, quem: 'lm', total: 5, mortos: 5, nasceram: 5, t: 0, fimT: 0, prox: 9, z: [], corpos: [], gotas: [], manchas: [], pocas: [], cart: 0, clarao: 0, recuo: 0, preso: 0, tiros: 0 };
  [[44, 0, 1, false], [66, 1, 1, true], [88, 0, -1, false], [54, 1, -1, false], [100, 0, 1, true]].forEach(([x, cabeca, olha, semCabeca], i) => {
    L.corpos.push({ folha: folhaChao({ cabeca }), x, olha, semCabeca, t: 9, vx: 0, n: i });
    L.pocas.push({ x: x + (semCabeca ? 16 * olha : 6), r: 7 + i, max: 9 + i });
  });
  for (let i = 0; i < 150; i++) {
    const chao = hash(i, 3, 61) < 0.6, x = Math.round(16 + hash(i, 1, 61) * (chao ? 140 : 80));
    L.manchas.push({ x, y: chao ? Math.floor(hash(i, 2, 61) * 3) : -Math.round(6 + hash(i, 2, 61) * 44), w: 1 + (hash(i, 4, 61) < 0.3 ? 1 : 0), cor: CORES_SANGUE[i % 4], chao });
  }
  cena.portaQuebrada = 1; c6().verPorta = true;   // a camera abre mostrando a porta e os corpos, ate a barricada
}

// ---------- as acoes novas ----------
function acaoCena6(p) {
  if (acaoEscada3d(p) || acaoBarricada3d(p)) return true;   // sistemas/escada3d.js
  const a = p.acao, at = p.quem && cena.atores[p.quem], C = c6();
  const dura = () => { cena.esperando = { tipo: 'tempo', seg: p.seg || 1 }; return true; };
  if (a === 'restos') { montarRestos(); proximoPasso(); return true; }
  if (a === 'barricada') {
    const cfg = cena.def.apartamento || {};
    C.bar = { t: 0, seg: p.seg || 4, sofa0: cfg.sofa || 156, som: 0 };
    cena.sofaX = C.bar.sofa0; cena.gelX = 237; C.verPorta = false;
    for (const k of ['lm', 'chaz', 'rilley', 'frankie']) { const q = cena.atores[k]; if (q) { q.olha = -1; q.arma = false; q.alvoX = null; } }
    evento('cena_barricada', {}); return dura();
  }
  if (a === 'saco' && at) { at.saco = true; som('mochila', { quem: p.quem }); proximoPasso(); return true; }
  if (a === 'comida') { if (at) at.saco = false; C.comida = p.x || 186; som('mochila', {}); proximoPasso(); return true; }
  if (a === 'contar') { C.conta = { t: 0, quem: p.quem, seg: p.seg || 2 }; if (at) at.olha = 1; return dura(); }
  if (a === 'montarDuto') { C.rasto = 0; C.gemidos = 0; proximoPasso(); return true; }
  if (a === 'rastejar' && at) {   // o jogador segura a direcao pra ele se arrastar
    c2().jog = { quem: p.quem, ate: p.ate, de: 20, dica: true, x0: at.x, andou: false, t: 0 };
    at.controlado = true; at.alvoX = null; at.vel = 0; ent.pedido = false;
    cena.esperando = { tipo: 'jogavel' }; return true;
  }
  if (a === 'agachar') { C.agacha = { t: 0 }; if (at) { at.anim = 'parado'; at.vel = 0; } return dura(); }
  if (a === 'ceder') { C.ceder = { t: 0 }; som('porta_arromba'); tremer(4); if (at) at.oculto = true; return dura(); }
  if (a === 'montarCorredor') {
    C.vidro = false; C.tombo = null;
    cena.luta = { ativa: false, quem: 'lm', total: 3, mortos: 0, nasceram: 3, t: 0, fimT: 0, prox: 9, z: [], corpos: [], gotas: [], manchas: [], pocas: [], cart: 0, clarao: 0, recuo: 0, preso: 0, tiros: 0, lado: -1, arma: 'machado' };
    [[316, 0], [346, 1], [374, 0]].forEach(([x, cabeca], i) => cena.luta.z.push({ id: 'co' + i, x, vx: 0, olha: -1, cabeca, bracos: { frente: 1, tras: 1 }, vida: LUTA.vidaZ, vel: LUTA.velZ[0] + i * 5, quadro: i * 3, dist: 0, tonto: 0, preparo: 0, boca: 0, agarrando: false, furos: [], surge: 1 }));
    proximoPasso(); return true;
  }
  if (a === 'tombo' && at) { C.tombo = { t: 0, quem: p.quem }; at.oculto = true; return dura(); }
  if (a === 'quebrarVidro' && at) { C.quebra = { t: 0, quem: p.quem, feito: false }; at.olha = 1; return dura(); }
  if (a === 'escada') { C.saiu = { t: 0 }; som('porta_abre'); if (at) at.oculto = true; return dura(); }
  if (a === 'montarFogueira') { C.pan = null; C.titulo = null; C.faiscas = []; C.estalo = 0; proximoPasso(); return true; }
  if (a === 'titulo') { C.titulo = { t: 0, seg: p.seg || 3, texto: p.texto }; evento('cena_titulo', { texto: p.texto }); return dura(); }
  if (a === 'panorama') { C.pan = { t: 0, seg: p.seg || 6 }; return dura(); }
  return acaoFuga6(p);
}

// ---------- passo ----------
function passoCena6(dt) {
  const C = cena.c6; if (!C) return;
  passoFuga6(dt);
  const B = C.bar;
  if (B) {   // empurrando: o sofa e a geladeira vao ate a porta, dois atras de cada um
    B.t += dt;
    const k = suave(Math.min(1, B.t / B.seg)), k2 = suave(Math.min(1, Math.max(0, B.t - 0.5) / (B.seg - 0.5)));
    cena.sofaX = Math.round(entre(B.sofa0, 42, k)); cena.gelX = Math.round(entre(237, 20, k2));
    const lugar = { lm: cena.sofaX + 44, chaz: cena.sofaX + 62, rilley: cena.gelX + 62, frankie: cena.gelX + 80 };
    const final = { lm: 90, chaz: 158, rilley: 124, frankie: 194 };
    for (const nome in lugar) {
      const q = cena.atores[nome]; if (!q) continue;
      const alvo = B.t >= B.seg ? final[nome] : Math.max(lugar[nome], final[nome]);
      const d = alvo - q.x, anda = Math.min(Math.abs(d), 70 * dt); q.x += Math.sign(d) * anda; q.olha = -1;
      if (anda > 0.05) { q.anim = 'andar'; q.dist += anda; while (q.dist >= FIS.pxPorQuadro) { q.dist -= FIS.pxPorQuadro; q.quadro = (q.quadro + 1) % 8; } }
    }
    B.som -= dt;
    if (B.som <= 0 && B.t < B.seg) { B.som = 0.22; som('arrasta'); tremer(0.7); }
    if (B.t >= B.seg + 0.4) { C.bar = null; som('porta_pancada', { forca: 1 }); const l = cena.atores.lm; if (l) l.arma = true; }
  }
  if (C.conta) { C.conta.t += dt; if (C.conta.t >= C.conta.seg) C.conta = null; }
  const lm = cena.atores.lm;
  if (cena.def.cenario === 'duto' && lm) {   // o LM no duto
    C.rasto += Math.abs(lm.x - (C.ultX === undefined ? lm.x : C.ultX)); C.ultX = lm.x;
    const G = (cena.def.duto || {}).grade || 300;
    if (C.gemidos < 3 && lm.x > G - 90 + C.gemidos * 34) { C.gemidos++; som('zumbi_gemido', { zumbi: 'duto' + C.gemidos }); }
    if (Math.floor(C.rasto / 22) !== C.batida) { C.batida = Math.floor(C.rasto / 22); if (C.rasto > 2) som('metal'); }
    if (C.agacha) C.agacha.t += dt;
    if (C.ceder) C.ceder.t += dt;
  }
  const T = C.tombo;
  if (T) {
    const antes = T.t; T.t += dt;
    if (antes < 0.5 && T.t >= 0.5) { som('aterrissar'); som('metal'); tremer(5); evento('cena_tombo', { quem: T.quem }); }
    if (T.t >= 2.3) { const q = cena.atores[T.quem]; if (q) { q.oculto = false; q.tParado = 0; } C.tombo = null; }
  }
  const Q = C.quebra;
  if (Q) {
    Q.t += dt;
    const q = cena.atores[Q.quem];
    if (!Q.feito && Q.t >= 0.35) {
      Q.feito = true; C.vidro = true; som('vidro_quebra'); tremer(3); if (q) q.pulo = 0.18;
      for (let i = 0; i < 26; i++) (cena.lascas || (cena.lascas = [])).push({ x: 160 + Math.random() * 18, y: -30 - Math.random() * 26, vx: (Math.random() - 0.6) * 90, vy: -Math.random() * 70, t: 0, cor: ['#dff4ff', '#a8d8ee', '#ffffff'][i % 3], w: 1 + (i % 2) });
      if (cena.luta) for (let i = 0; i < 9; i++) cena.luta.gotas.push({ x: 164, y: -34, vx: -10 - Math.random() * 40, vy: -Math.random() * 40, s: 1, cor: CORES_SANGUE[i % 4], t: 0, para: 9 });
    }
    if (Q.feito && Q.t >= 0.8 && q && q.arma !== 'machado') { q.arma = 'machado'; som('sacar_corpo'); }
    if (Q.t >= 1.3) C.quebra = null;
  }
  if (C.saiu) C.saiu.t += dt;
  if (C.titulo) C.titulo.t += dt;
  if (C.pan) C.pan.t += dt;
  if (cena.def.cenario === 'fogueira' && C.faiscas && (!C.titulo || C.titulo.t > C.titulo.seg - 0.8)) {
    C.estalo -= dt;
    if (C.estalo <= 0) {
      C.estalo = 0.08 + Math.random() * 0.5; som('estalo');
      if (Math.random() < 0.6) C.faiscas.push({ x: (Math.random() - 0.5) * 10, y: -12, vx: (Math.random() - 0.5) * 10, t: 0, v: 14 + Math.random() * 20 });
    }
    for (const f of C.faiscas) { f.t += dt; f.y -= f.v * dt; f.x += (f.vx + Math.sin(f.t * 6) * 8) * dt; }
    C.faiscas = C.faiscas.filter(f => f.t < 2.2);
  }
}

// ---------- desenho ----------
// o que os atores carregam: o saco de arroz e o machado
function extraCena6(a, dx, dy) {
  if (a.saco) {
    const x = dx + (a.olha > 0 ? 28 : 8), y = dy + 36;
    px(ctx, x, y, 17, 19, '#1b1310'); px(ctx, x + 1, y + 1, 15, 17, '#e8e2cc'); px(ctx, x + 1, y + 6, 15, 7, '#c8453a'); px(ctx, x + 4, y + 8, 9, 3, '#fff3d0'); px(ctx, x + 5, y - 2, 7, 3, '#cfc6a8');
  }
}
// angulo, x e altura do machado: parado, e o golpe (puxa atras da cabeca e desce)
function poseMachado(t) {
  const P = [33, 5, 18], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k)));
  if (t === null || t === undefined) return { ang: P[0], x: P[1], alt: P[2] };
  let m, rastro = null;
  if (t < 0.17) m = mix(P, [178, -2, 21], Math.sin(t / 0.17 * Math.PI / 2));
  else if (t < 0.26) { m = mix([-182, -2, 21], [28, 8, 18], (t - 0.17) / 0.09); rastro = { de: -182, ate: m[0], a: 0.75 }; }
  else if (t < 0.34) m = mix([28, 8, 18], [52, 7, 15], (t - 0.26) / 0.08);
  else m = mix([52, 7, 15], P, (t - 0.34) / 0.14);
  return { ang: Math.round(m[0]), x: Math.round(m[1]), alt: Math.round(m[2]), rastro };
}
function seguradaMachado(a, cx, pes, f) {
  const L = cena.luta, W = OMBRO_DE[a.sprite] || OMBRO_PARADO;
  const t = a.golpe !== undefined ? a.golpe : L && L.ativa && L.golpe !== undefined ? L.golpe : null,   // a.golpe: a marionete do palco (sistemas/marionete3d.js) marca o tempo do golpe
     P = Object.assign(poseMachado(t), { partes: null, clarao: false });
  const O = { perto: [cx + f * (W[0] - 26), pes - 63 + W[1]], longe: [cx + f * (W[2] - 26), pes - 63 + W[3]] };
  return montarSegurada('machado', a.sprite, cx, pes, f, P, O);
}
function pesAndando(a, dy) {   // o tronco sobe e desce andando: o machado vai junto
  const bal = !a.sentado && (BALANCO_ATOR[a.sprite] || {})[a.anim]; return dy + 63 + (bal ? bal[a.quadro % bal.length] : 0);
}
function machadoAtras(a, dx, dy) { desenharSeguradaTras(ctx, seguradaMachado(a, dx + QL / 2, pesAndando(a, dy), a.olha)); }
function machadoFrente(a, dx, dy) { desenharSeguradaFrente(ctx, seguradaMachado(a, dx + QL / 2, pesAndando(a, dy), a.olha)); }

function cena6NoApartamento(ox, chaoY) {   // por cima dos atores: comida no chao e a contagem
  const C = cena.c6; if (!C) return;
  if (C.comida) {
    const x = ox + C.comida, lata = (dx, dy, cor) => { px(ctx, x + dx, chaoY - 8 - dy, 7, 8, '#1b1310'); px(ctx, x + dx + 1, chaoY - 7 - dy, 5, 6, '#c2c8cc'); px(ctx, x + dx + 1, chaoY - 5 - dy, 5, 3, cor); };
    px(ctx, x - 16, chaoY - 17, 15, 17, '#1b1310'); px(ctx, x - 15, chaoY - 16, 13, 15, '#e8e2cc'); px(ctx, x - 15, chaoY - 11, 13, 6, '#c8453a');
    lata(0, 0, '#3a7ad0'); lata(8, 0, '#c8453a'); lata(16, 0, '#4aa05a'); lata(4, 8, '#d8a030');
  }
  if (C.juntar) {   // o ponto pra onde andar
    const x = ox + C.juntar.x, y = chaoY - 72 - Math.round(Math.abs(Math.sin(cena.t * 4)) * 4);
    px(ctx, x - 4, y - 10, 9, 14, '#1b1310'); px(ctx, x - 1, y - 8, 3, 7, '#f0c040'); px(ctx, x - 1, y + 1, 3, 2, '#f0c040');
  }
  const tv = cena.tvRect;
  if (C.canal && tv) { const cor = P6_CANAL[Math.floor(C.canal.t / 0.6) % P6_CANAL.length]; px(ctx, tv.x, tv.y, tv.w, tv.h, cor); for (let i = 0; i < 30; i++) px(ctx, tv.x + Math.floor(hash(i, Math.floor(cena.t * 20), 68) * tv.w), tv.y + Math.floor(hash(i, 7, Math.floor(cena.t * 20)) * tv.h), 1, 1, '#f0f0f0'); luzPonto(tv.x + 12, tv.y + 8, 40, cor, 3, 0.8); }
  const K = C.conta;
  if (K) {
    const q = cena.atores[K.quem]; if (!q) return;
    const n = Math.min(4, 1 + Math.floor(K.t / (K.seg / 4.5))), x = ox + Math.round(q.x), y = chaoY - 74 - Math.round(Math.sin(cena.t * 6));
    px(ctx, x - 8, y - 9, 17, 13, '#1b1310'); px(ctx, x - 7, y - 8, 15, 11, '#f3ead8');
    ctx.fillStyle = '#2a1d16'; ctx.font = '700 9px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x + 0.5, y - 2); ctx.textAlign = 'left';
  }
}

function desenharDuto() {
  const cfg = cena.def.duto || {}, W = cfg.largura || 440, G = cfg.grade || 300, C = c6();
  const lm = cena.atores.lm, camX = atualizarCamX(-10, W), ox = -camX;
  const chaoY = topoDoLugar(96) + 66, teto = chaoY - 46;
  luzComecar('#4c5470');
  camada('duto', -10, W, ox, (ox, X, camX) => {   // sistemas/camadas.js
  px(ctx, 0, 0, vistaL, vistaA, '#0a0a10');
  // concreto em volta, com canos e fios
  for (let y = 0; y < vistaA; y += 9) for (let x = -(((camX % 18) + 18) % 18) - (Math.floor(y / 9) % 2) * 9; x < vistaL; x += 18) px(ctx, x, y, 17, 8, hash(Math.round(x + camX), y, 62) < 0.2 ? '#17161e' : '#131219');
  px(ctx, 0, teto - 20, vistaL, 5, '#3a2e2a'); px(ctx, 0, teto - 20, vistaL, 1, '#5a4840'); px(ctx, 0, chaoY + 22, vistaL, 3, '#24303a');
  // o duto: chapa, emendas rebitadas
  px(ctx, 0, teto - 6, vistaL, 58, '#4a5058'); px(ctx, 0, teto, vistaL, 46, '#2b313a'); px(ctx, 0, teto, vistaL, 2, '#1a1e25'); px(ctx, 0, chaoY, vistaL, 1, '#6a747e'); px(ctx, 0, teto - 6, vistaL, 1, '#6c757e');
  for (let x = -40; x < W + 120; x += 56) {
    const sx = ox + x; if (sx < -8 || sx > vistaL + 8) continue;
    px(ctx, sx, teto - 6, 4, 58, '#58606a'); px(ctx, sx + 4, teto, 1, 46, '#1f242c');
    for (let k = 0; k < 6; k++) px(ctx, sx + 1, teto - 3 + k * 10, 2, 2, '#8a949e');
  }
  });
  // a saida de ventilacao no piso, com a luz la de baixo e sombra passando
  const gx = ox + G;
  if (!C.ceder) {
    px(ctx, gx - 14, chaoY, 30, 6, '#c8d8a0'); for (let k = 0; k < 8; k++) px(ctx, gx - 13 + k * 4, chaoY, 1, 6, '#2b313a');
    const s = Math.round(Math.sin(cena.t * 1.3) * 9); px(ctx, gx + s - 4, chaoY + 2, 9, 4, 'rgba(20,30,14,.8)');
  } else px(ctx, gx - 16, chaoY - 1, 34, 8, '#d8e4b0');
  brilhoFeixe(gx - 14, teto, 30, chaoY - teto, 0, '#cfe0a0', 0.12, 3);
  // o LM se arrastando
  const A = C.agacha, queda = C.ceder ? Math.round(C.ceder.t * C.ceder.t * 190) : 0;
  const folha = A ? 'lmAgacha' : 'lmDuto';   // se arrasta; na saida de ventilacao se agacha pra espiar, e a grade cede
  const q = C.ceder ? 5 : A ? (A.t < 0.25 ? 1 : A.t < 0.5 ? 2 : 3 + (Math.floor(A.t * 1.6) % 2)) : Math.floor(C.rasto / 2) % 6;   // 2 px por quadro: a pata nao escorrega
  const img = (lm.olha < 0 ? espelho : imgs)[folha];
  if (img) ctx.drawImage(img, q * 80, 0, 80, QA, fino(ox + lm.x) - 40, chaoY - 62 + queda, 80, QA);
  if (C.ceder) for (let i = 0; i < 16; i++) { const t = C.ceder.t; px(ctx, gx - 14 + (i * 13) % 34 + Math.round((i % 5 - 2) * 14 * t), chaoY + Math.round(t * (20 + i * 9) + t * t * 80), 3, 1, '#8a949e'); }
  luzPonto(ox + lm.x + lm.olha * 14, chaoY - 16, 74, '#e8ecff', 4, 0.7);
  luzPonto(gx, chaoY, 56, '#e0f0b0', 4, 0.75);
  brilhoPonto(gx, chaoY + 2, 18, '#d8f0a0', 0.4, 3);
  luzAplicar(0.45);
  cena.luzDoLugar = 'duto escuro, so a luz que vem da saida de ventilacao';
}

function desenharCorredor6() {
  const cfg = cena.def.corredor6 || {}, L = cfg.largura || 430, Hc = 106, C = c6();
  const camX = atualizarCamX(-10, L + 10), ox = -camX, chaoY = topoDoLugar(Hc + 14) + 6 + Hc;
  const pisca = Math.sin(cena.t * 23) + Math.sin(cena.t * 7.7) > 1.4 ? 0.45 : 1;
  luzComecar('#8a8ca0');
  const ex = ox + 405;
  camada('corredor6', -10, L + 10, ox, ox => {   // sistemas/camadas.js
  px(ctx, 0, 0, vistaL, vistaA, '#17121a');
  px(ctx, ox, chaoY - Hc, L, Hc, '#b9b4a2'); px(ctx, ox, chaoY - 40, L, 40, '#7f8a7e'); px(ctx, ox, chaoY - 42, L, 2, '#5e685e'); px(ctx, ox, chaoY - Hc, L, 5, '#6e6a5c');
  for (let i = 0; i < 70; i++) px(ctx, ox + Math.floor(hash(i, 1, 63) * L), chaoY - 4 - Math.floor(hash(i, 2, 63) * (Hc - 12)), 1 + (i % 3), 1, 'rgba(60,54,44,.45)');
  // portas dos vizinhos
  for (const [x, n] of [[104, '41'], [240, '43']]) {
    px(ctx, ox + x - 18, chaoY - 80, 36, 80, '#4a3a2a'); px(ctx, ox + x - 15, chaoY - 77, 30, 77, '#7a5232'); px(ctx, ox + x - 11, chaoY - 70, 22, 28, '#6e4a2c'); px(ctx, ox + x - 11, chaoY - 36, 22, 30, '#6e4a2c'); px(ctx, ox + x + 9, chaoY - 38, 2, 3, '#e0c27a');
    ctx.fillStyle = '#f0ead8'; ctx.font = '700 7px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, ox + x, chaoY - 63); ctx.textAlign = 'left';
  }
  // o armario do machado de emergencia
  const ax = ox + 168;
  px(ctx, ax - 14, chaoY - 66, 28, 40, '#8a1f1f'); px(ctx, ax - 11, chaoY - 63, 22, 34, C.vidro ? '#2a1a1a' : '#9fc4d8');
  if (!C.vidro || !(cena.atores.lm || {}).arma) { px(ctx, ax - 2, chaoY - 58, 3, 26, '#a5763f'); px(ctx, ax - 8, chaoY - 58, 9, 7, '#c8453a'); px(ctx, ax - 9, chaoY - 57, 2, 6, '#e8ecf0'); }
  if (!C.vidro) { px(ctx, ax - 9, chaoY - 61, 2, 14, 'rgba(255,255,255,.55)'); px(ctx, ax - 5, chaoY - 61, 1, 9, 'rgba(255,255,255,.4)'); }
  else for (const [x, y] of [[-11, -63], [-8, -63], [-11, -59], [9, -63], [9, -31], [-11, -31], [-7, -30]]) px(ctx, ax + x, chaoY + y, 2, 3, '#cfe8f4');
  // porta da escada de emergencia, com a placa verde
  const ex = ox + 405;
  px(ctx, ex - 19, chaoY - 82, 38, 82, '#3a3e44'); px(ctx, ex - 16, chaoY - 79, 32, 79, C.saiu ? '#0a0a0e' : '#8a9096'); if (!C.saiu) { px(ctx, ex - 12, chaoY - 40, 24, 3, '#c8ccd0'); px(ctx, ex - 8, chaoY - 68, 16, 12, '#2a3038'); }
  px(ctx, ex - 14, chaoY - 96, 28, 10, '#1f7a44'); ctx.fillStyle = '#eafff0'; ctx.font = '700 6px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ESCADA', ex, chaoY - 91); ctx.textAlign = 'left';
  brilhoPonto(ex, chaoY - 91, 18, '#60e090', 0.35, 3);
  // o buraco do duto no teto, com a tampa pendurada
  px(ctx, ox + 56, chaoY - Hc, 34, 6, '#08080c'); px(ctx, ox + 88, chaoY - Hc + 4, 4, 18, '#8a949e'); for (let k = 0; k < 4; k++) px(ctx, ox + 88, chaoY - Hc + 7 + k * 4, 4, 1, '#3a4048');
  });
  // lampadas
  for (const x of [130, 300]) { px(ctx, ox + x - 14, chaoY - Hc + 5, 28, 3, pisca > 0.6 || x > 200 ? '#fff6dc' : '#6a6450'); luzPonto(ox + x, chaoY - Hc + 12, 110, '#e8e4cc', 5, 0.8); }
  luzPonto(ex, chaoY - 80, 60, '#80d0a0', 3, 1);
  cena.vidaOrigem = { ox, chaoY };
  // chao
  px(ctx, ox - 10, chaoY, L + 20, 14, '#5a4a42'); px(ctx, ox - 10, chaoY, L + 20, 1, '#8a7264'); for (let x = 0; x < L; x += 22) px(ctx, ox + x, chaoY + 1, 1, 13, '#463832');
  lutaNoFundo(ox, chaoY);
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, chaoY);
  lutaNaFrente(ox, chaoY);
  lutaNoChao(ox, chaoY);
  const T = C.tombo;
  if (T) {   // caindo do duto de cara no chao
    const t = T.t, q = t < 0.27 ? 0 : t < 0.5 ? 1 : t < 0.68 ? 2 : t < 1.45 ? 3 : t < 1.9 ? 4 : 5;
    const k = Math.min(1, t / 0.5), dy = Math.round(-(Hc - 40) * (1 - k * k)), img = imgs.lmTombo, a = cena.atores[T.quem];
    sombraPe(ox + a.x, chaoY, 14 + Math.round(16 * k), 0.3);
    if (img) ctx.drawImage(img, q * 80, 0, 80, QA, fino(ox + a.x) - 40, chaoY - 62 + dy, 80, QA);
  }
  luzAplicar(0.4);
  cena.luzDoLugar = 'corredor do predio com lampada piscando';
}

function desenharFogueira() {
  const C = c6(), W = vistaL, H = vistaA, meio = Math.round(W / 2);
  const P = C.pan, k = P ? suave(Math.min(1, Math.max(0, P.t - 1.6) / (P.seg - 2.4))) : 0;   // 0 = so ceu, 1 = a camera chegou no chao
  const chao0 = topoDoLugar(130) + 100, desce = Math.round((1 - k) * (H * 0.95)), chaoY = chao0 + desce;
  luzComecar('#6a76a8');
  // ceu estrelado
  const faixas = ['#060a1e', '#0a1028', '#0e1634', '#131e42', '#1a2850', '#22345e'];
  for (let i = 0; i < faixas.length; i++) px(ctx, 0, Math.floor(H * i / faixas.length), W, Math.ceil(H / faixas.length), faixas[i]);
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(hash(i, 1, 64) * W), y = Math.floor(hash(i, 2, 64) * H * 1.5 - H * 0.5 + desce * 0.25);
    if (y < -1 || y > H) continue;
    const t = Math.sin(cena.t * (1 + hash(i, 3, 64) * 2) + i);
    px(ctx, x, y, 1, 1, t > 0.3 ? '#fff6d8' : '#8a9ad0'); if (i % 17 === 0 && t > 0.6) { px(ctx, x - 1, y, 3, 1, '#c8d0f0'); px(ctx, x, y - 1, 1, 3, '#c8d0f0'); }
  }
  const ly = Math.round(30 + desce * 0.35);   // lua
  for (let r = 7; r > 0; r--) px(ctx, W - 36 - r, ly - Math.round(Math.sqrt(49 - (r - 1) * (r - 1))), r * 2, Math.round(Math.sqrt(49 - (r - 1) * (r - 1))) * 2, '#eceac8');
  brilhoPonto(W - 36, ly, 22, '#c8d0ff', 0.2, 4);
  camadaDaTela('clareira', () => {   // sistemas/camadas.js
  // morros e pinheiros
  for (let x = 0; x < W; x++) { const h = Math.round(34 + Math.sin(x * 0.045 + 1) * 10 + Math.sin(x * 0.13) * 3); px(ctx, x, chaoY - h, 1, h, '#0d1a26'); }
  for (let i = 0; i < 16; i++) { const x = Math.floor(hash(i, 5, 64) * (W + 40)) - 20, h = 26 + Math.floor(hash(i, 6, 64) * 26); if (Math.abs(x - meio) < 30) continue; for (let y = 0; y < h; y += 3) { const w = Math.round((y / h) * 9) + 1; px(ctx, x - w, chaoY - h + y, w * 2, 3, '#081018'); } }
  px(ctx, 0, chaoY, W, H - chaoY + 2, '#1d2a20'); px(ctx, 0, chaoY, W, 1, '#35503a');
  for (let i = 0; i < 60; i++) { const x = Math.floor(hash(i, 7, 64) * W); px(ctx, x, chaoY - 2, 1, 2, '#2c4432'); px(ctx, x + 2, chaoY + 3 + Math.floor(hash(i, 8, 64) * 18), 2, 1, '#2a3a2a'); }
  // troncos onde eles sentam
  for (const x of [-70, -34, 34, 70]) { px(ctx, meio + x - 11, chaoY - 10, 22, 10, '#4a3020'); px(ctx, meio + x - 10, chaoY - 10, 20, 2, '#6a4a30'); px(ctx, meio + x - 11, chaoY - 8, 3, 6, '#8a6a48'); }
  });
  cena.vidaOrigem = { ox: meio, chaoY };
  for (const a of atoresEmOrdem()) desenharAtor(a, meio + a.x, chaoY);
  // os espetos com a carne
  for (const a of atoresEmOrdem()) {
    const f = a.olha, x0 = meio + a.x + f * 9, x1 = meio - f * 5, y0 = chaoY - 24, y1 = chaoY - 17 + Math.round(Math.sin(cena.t * 1.4 + a.x));
    const n = Math.max(1, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++) px(ctx, x0 + Math.sign(x1 - x0) * i, Math.round(y0 + (y1 - y0) * i / n), 1, 1, '#8a6a40');
    px(ctx, x1 - 3, y1 - 2, 6, 5, '#1b1310'); px(ctx, x1 - 2, y1 - 1, 4, 3, '#8a3a24'); px(ctx, x1 - 1, y1 - 1, 2, 1, '#c86a3a');
  }
  // a fogueira
  px(ctx, meio - 13, chaoY - 3, 26, 3, '#3a2416'); px(ctx, meio - 9, chaoY - 5, 18, 2, '#4a2c18'); for (const x of [-15, -10, 8, 13]) px(ctx, meio + x, chaoY - 2, 4, 3, '#4a4e58');
  for (const [larg, alto, cor, fase] of [[9, 17, '#c8361c', 0], [7, 13, '#f07820', 1.7], [4, 8, '#ffd040', 3.1], [2, 4, '#fff6c0', 4.4]]) {
    for (let x = -larg; x <= larg; x++) { const h = Math.max(0, Math.round(alto * (1 - Math.abs(x) / (larg + 1)) * (0.75 + 0.25 * Math.sin(cena.t * 9 + x * 1.3 + fase)) + Math.sin(cena.t * 13 + x * 2.1) * 1.5)); if (h) px(ctx, meio + x, chaoY - 4 - h, 1, h, cor); }
  }
  for (const f of C.faiscas || []) px(ctx, meio + Math.round(f.x), chaoY + Math.round(f.y), 1, 1, f.t < 1.1 ? '#ffc050' : '#c85a20');
  const t = 1 + Math.sin(cena.t * 11) * 0.05 + Math.sin(cena.t * 4.3) * 0.04;
  luzPonto(meio, chaoY - 14, Math.round(105 * t), '#ffb060', 6, 0.75);
  brilhoPonto(meio, chaoY - 12, Math.round(34 * t), '#ff9a40', 0.35, 4);
  luzPintar(0, 0, W, Math.max(0, chaoY - 70), '#c8d0ff');   // o ceu nao escurece com a luz do chao
  luzAplicar(0.4);
  // titulo sobre o preto, e o preto indo embora devagar
  const T = C.titulo, preto = P ? 1 - Math.min(1, P.t / 2.6) : 1;
  if (preto > 0) { ctx.globalAlpha = preto; px(ctx, 0, 0, W, H, '#000000'); ctx.globalAlpha = 1; }
  if (T && (!P || P.t < 1.2)) {
    const a = Math.min(1, T.t / 0.8) * (P ? 1 - P.t / 1.2 : 1);
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = '#f3ead8'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(T.texto, W / 2, H * 0.4); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  cena.luzDoLugar = 'noite estrelada com a fogueira';
}

function estadoCena6(est) {
  if (!cena.c6) return;
  if (cena.def.cenario === 'duto') est.duto = { rastejou: Math.round(cena.c6.rasto || 0) };
  if (cena.c6.titulo) est.titulo = cena.c6.titulo.texto;
}

// ---------- caminho FUGIR: o apartamento, a escada, o carro e o sitio tres anos depois ----------
const P6_CANAL = ['#8a2a2a', '#2a6a8a', '#d8d8d8', '#3a8a3a', '#1c2028', '#c8a030'];
function acaoFuga6(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem], C = c6();
  const dura = () => { cena.esperando = { tipo: 'tempo', seg: p.seg || 1 }; return true; };
  const segue = () => { proximoPasso(); return true; };
  if (a === 'chao' && at) { at.fixo = [p.folha, p.quadro]; at.anim = 'parado'; return segue(); }
  if (a === 'levantar' && at) { at.fixo = null; at.pose = null; return segue(); }
  if (a === 'juntar' && at) {   // o jogador anda ate o ponto marcado; chegando, a conversa de la comeca
    C.juntar = { quem: p.quem, x: p.ponto, ir: p.ir };
    at.controlado = true; at.arma = false; at.alvoX = null; at.vel = 0; at.sentado = false;
    c2().jog = { quem: p.quem, ate: 1e9, de: 60, dica: true, x0: at.x, andou: false, t: 0, velMax: abalado(at) ? 58 : undefined }; ent.pedido = false;   // abalado: anda devagar (sistemas/atuacao.js)
    cena.esperando = { tipo: 'jogavel' }; return true;
  }
  if (a === 'canal') { C.canal = { t: 0, seg: p.seg || 3, n: -1 }; return dura(); }
  if (a === 'montarEscada') { adiantaEscada3d(); C.seguem = ['chaz', 'rilley', 'frankie']; C.urso = null; C.objs = []; C.camY = 0; C.tiro = null; C.pegou = false; return segue(); }
  if (a === 'descer' && at) {
    c2().jog = { quem: p.quem, ate: p.ate, de: 60, dica: true, x0: at.x, andou: false, t: 0 };
    at.controlado = true; at.alvoX = null; at.vel = 0; ent.pedido = false;
    cena.esperando = { tipo: 'jogavel' }; return true;
  }
  if (a === 'ursoSobe') { C.seguem = null; C.urso = { x: 440, de: 440, ate: p.ate, t: 0, seg: p.seg || 3, q: 0, estado: 'sobe' }; som('passo', {}); return dura(); }
  if (a === 'urso') { if (C.urso) { C.urso.estado = 'fixo'; C.urso.q = p.estado; } return segue(); }
  if (a === 'decidirEscada') return escolherNaEscada(p);   // sistemas/escada_decisao.js
  if (a === 'ursoCorre') {   // ele passa por todo mundo, sobe correndo, e a chave cai do bolso
    C.seguem = null; if (C.urso) { C.urso.estado = 'corre'; C.urso.t = 0; C.urso.de = C.urso.x; C.urso.ate = p.ate; C.urso.seg = p.seg || 2.6; C.urso.n = 0; C.objs = [{ q: 5, x: C.urso.x - 8, vx: 34, t: -0.35, rola: true, chave: true }]; }
    return dura();
  }
  if (a === 'mirar' && at && p.baixar) { at.mirando = false; return segue(); }
  if (a === 'mirar' && at) { at.mirando = true; at.arma = true; at.olha = 1; som('bomba'); return segue(); }
  if (a === 'ursoPasso') { if (C.urso) { C.urso.estado = 'passo'; C.urso.q = 5; C.urso.de = C.urso.x; C.urso.ate = C.urso.x - 16; C.urso.t = 0; C.urso.seg = 0.5; } som('passo', {}); return dura(); }
  if (a === 'tiro6') {   // a camera nao mostra ele: mostra a Frankie
    C.tiro = { t: 0 }; som('tiro', { tiro: 'cena6' }); tremer(5);
    if (C.urso) { C.urso.estado = 'fixo'; C.urso.q = 6; }
    for (const k of ['frankie', 'rilley', 'chaz']) { mudarEmocao(k, 'panico', 'cena'); porPose(k, 'susto'); }   // o corpo encolhe (sistemas/atuacao.js)
    const l = cena.atores.lm; if (l) l.treme = 1;
    return dura();
  }
  if (a === 'cair') {
    C.tiro = null; porPose('rilley', null); if (C.urso) { C.urso.q = 7; C.urso.estado = 'fixo'; }
    const x = C.urso ? C.urso.x : 300;
    C.objs = [{ q: 1, x: x - 10, vx: 26, t: 0 }, { q: 3, x: x - 4, vx: 40, t: 0, rola: true }, { q: 4, x: x - 14, vx: 44, t: 0.15, rola: true }];
    som('aterrissar'); som('mochila', {}); return dura();
  }
  if (a === 'pegaChave') { C.pegou = true; porPose('chaz', null); som('chave'); return segue(); }
  if (a === 'olharCarro') { C.olhaCarro = { t: 0, seg: p.seg || 4 }; const l = cena.atores.lm; if (l) l.olha = 1; return dura(); }   // 3 anos depois: o LM olha o carro no quintal
  if (a === 'semBala' && at) { at.mirando = false; at.treme = 0; som('sem_municao'); return dura(); }
  if (a === 'montarCarro') { C.radio = null; C.arranca = null; return segue(); }
  if (a === 'radio') { C.radio = { t: 0, prox: 0.5 }; som('porta_fecha', {}); return dura(); }
  if (a === 'desligarRadio') { C.radio = null; som('chave'); if (at) at.pulo = 0.2; return dura(); }
  if (a === 'arrancar' && typeof saida3d === 'function' && saida3d(() => { C.arranca = { t: 0, bateu: false }; som('pneu_cantando'); dura(); })) return true;   // por fora, na garagem 3D (sistemas/garagem3d.js)
  if (a === 'arrancar') { C.arranca = { t: 0, bateu: false }; som('pneu_cantando'); return dura(); }
  if (a === 'montarSitio') { if (cena.atores.lm) cena.atores.lm.dy = -SITIO_TELHADO; C.titulo = null; C.preto = false; C.caneca = null; C.armaColo = true; C.seguraCano = false; C.encara = null; C.olhaCarro = null; return segue(); }
  if (a === 'escalar' && at) { C.subida = { quem: p.quem, escada: p.escada, ate: p.ate, fase: 0 }; at.alvoX = null; cena.esperando = { tipo: 'subida' }; return true; }
  if (a === 'caneca') { C.caneca = { t: 0 }; return dura(); }
  if (a === 'pegaArma' && at) { C.armaColo = false; C.seguraCano = true; at.olha = 1; som('recarga', { cartuchos: 1 }); return dura(); }
  if (a === 'encarar') { C.encara = { t: 0 }; const l = cena.atores.lm, r = cena.atores.rilley; if (l && r) { l.olha = r.x > l.x ? 1 : -1; r.olha = -l.olha; } return dura(); }
  if (a === 'preto') { C.preto = true; som('fala_fecha'); return dura(); }
  return false;
}
const dyEscada = x => x < 150 ? 0 : x < 230 ? (x - 150) * 0.7 : x < 330 ? 56 : x < 410 ? 56 + (x - 330) * 0.7 : 112;
function passoFuga6(dt) {
  const C = cena.c6; if (!C) return;
  const J = C.juntar, lm = cena.atores.lm;
  if (J) {
    const q = cena.atores[J.quem];
    if (q && Math.abs(q.x - J.x) < 14 && !dialogo.ativo) {
      C.juntar = null; c2().jog = null; q.controlado = false; q.vel = 0; q.anim = 'parado'; q.tParado = 0; som('mochila', {}); irPraRotulo(J.ir);
    }
  }
  if (C.canal) {
    C.canal.t += dt; const n = Math.floor(C.canal.t / 0.6);
    if (n !== C.canal.n) { C.canal.n = n; som('botao', {}); }
    if (C.canal.t >= C.canal.seg) { C.canal = null; C.tvApagada = true; }
  }
  if (cena.def.cenario === 'escada6') {
    if (C.seguem) C.seguem.forEach((nome, i) => {   // os outros vem atras, na fila
      const q = cena.atores[nome]; if (!q || !lm) return;
      const d = lm.x - 30 * (i + 1) - q.x;
      if (d > 1) { const anda = Math.min(d, 75 * dt); q.x += anda; q.olha = 1; q.anim = 'andar'; q.dist += anda; while (q.dist >= FIS.pxPorQuadro) { q.dist -= FIS.pxPorQuadro; q.quadro = (q.quadro + 1) % 8; } }
      else if (q.alvoX === null) q.anim = 'parado';
    });
    const U = C.urso;
    if (U && U.estado === 'corre') {   // arranca, e quem esta na escada vira a cabeca pra ver ele passar
      U.t += dt; const k = Math.min(1, U.t / U.seg); U.x = entre(U.de, U.ate, k < 0.18 ? k * k / 0.36 : 0.09 + (k - 0.18) * 0.91 / 0.82); U.q = Math.floor(U.t * 11) % 4 + (C.curado ? 12 : 0);
      if (Math.floor(U.t * 5.5) !== U.n) { U.n = Math.floor(U.t * 5.5); som('passo', {}); }
      for (const nome in cena.atores) { const q = cena.atores[nome]; if (q.alvoX === null && !q.pose && Math.abs(q.x - U.x) > 8) q.olha = U.x < q.x ? -1 : 1; }
      if (k >= 1) C.urso = null;
    }
    if (U && (U.estado === 'sobe' || U.estado === 'passo')) {
      U.t += dt; const k = Math.min(1, U.t / U.seg); U.x = entre(U.de, U.ate, k);
      if (U.estado === 'sobe') { U.q = Math.floor(U.t * 6) % 4; if (Math.floor(U.t * 3) !== U.n) { U.n = Math.floor(U.t * 3); som('passo', {}); } if (k >= 1) { U.estado = 'fixo'; U.q = 0; } }
    }
    for (const nome in cena.atores) { const q = cena.atores[nome]; q.dy = dyEscada(q.x); }
    if (lm) C.camY += (dyEscada(lm.x) - C.camY) * Math.min(1, dt * 3);
    if (C.tiro) { const antes = C.tiro.t; C.tiro.t += dt; if (antes < 1.15 && C.tiro.t >= 1.15) porPose('frankie', 'boca'); }   // ela entende o que viu: as patas vao pra boca
    for (const o of C.objs || []) { o.t += dt; if (o.t > 0 && Math.abs(o.vx) > 1) { o.x += o.vx * dt; o.vx *= Math.pow(o.rola ? 0.5 : 0.15, dt); if (o.chave) { if (!o.n) { o.n = 1; som('chave'); } } else if (o.rola && Math.floor(o.t * 5) !== o.n) { o.n = Math.floor(o.t * 5); if (o.t < 1.6) som('metal'); } } }
  }
  const R = C.radio;
  if (R) { R.t += dt; R.prox -= dt; if (R.prox <= 0) { R.prox = 1.42; som('pagode'); }
    if (C.atrasDeles > 0) { const n = Math.floor((R.t - 2.4) / Math.max(0.9, 2.6 - C.atrasDeles * 0.4)); if (n >= 0 && n !== R.nBate) { R.nBate = n; som('golpe_pesado'); som('metal'); tremer(2.5); } } }   // quem a buzina chamou na garagem bate na lataria (sistemas/garagem3d.js)
  const A = C.arranca;
  if (A) { A.t += dt; if (!A.bateu && A.t >= 1.5) { A.bateu = true; A.tb = 0; som('porta_arromba'); tremer(7); } if (A.bateu) A.tb += dt; }
  const S = C.subida;
  if (S) {
    const q = cena.atores[S.quem];
    const anda = alvo => { const d = alvo - q.x, v = Math.min(Math.abs(d), 46 * dt); q.x += Math.sign(d) * v; if (d) q.olha = Math.sign(d); q.anim = v > 0.01 ? 'andar' : 'parado'; q.dist += v; while (q.dist >= FIS.pxPorQuadro) { q.dist -= FIS.pxPorQuadro; q.quadro = (q.quadro + 1) % 8; } return Math.abs(alvo - q.x) < 0.5; };
    if (S.fase === 0) { if (anda(S.escada)) S.fase = 1; }
    else if (S.fase === 1) { q.anim = 'andar'; q.dist += 30 * dt; while (q.dist >= FIS.pxPorQuadro) { q.dist -= FIS.pxPorQuadro; q.quadro = (q.quadro + 1) % 8; som('passo', {}); } q.dy = Math.max(-SITIO_TELHADO, q.dy - 40 * dt); if (q.dy <= -SITIO_TELHADO) S.fase = 2; }
    else if (anda(S.ate)) { q.anim = 'parado'; q.olha = -1; q.sentado = true; C.subida = null; if (cena.esperando && cena.esperando.tipo === 'subida') proximoPasso(); }
  }
  if (C.caneca) C.caneca.t += dt;
  if (C.olhaCarro) C.olhaCarro.t += dt;
}
const SITIO_TELHADO = 56;

// ---------- desenho ----------
function objeto6(q, x, y) { const img = imgs.objetosEscada; if (img) ctx.drawImage(img, q * 32, 0, 32, 32, fino(x) - 16, fino(y) - 30, 32, 32); }
// a chave do carro do urso: o controle preto, a lamina e a carinha amarela de chaveiro. x = meio, y = chao
function chave6(x, y) {
  const r = (a, b, w, h, c) => px(ctx, fino(x) + a, fino(y) + b, w, h, c);
  r(-3, -8, 8, 7, '#12131a'); r(4, -7, 9, 4, '#12131a'); r(-8, -6, 6, 7, '#12131a');
  r(-2, -7, 6, 5, '#343946'); r(-2, -7, 6, 1, '#5a6172'); r(-1, -5, 2, 2, '#f2efe6'); r(2, -5, 1, 1, '#c0372e');
  r(4, -6, 8, 2, '#c8ccd6'); r(4, -6, 8, 1, '#eef3fa'); r(6, -4, 1, 1, '#c8ccd6'); r(9, -4, 1, 1, '#c8ccd6'); r(-4, -6, 2, 1, '#aab4c2'); r(-7, -5, 4, 5, '#e2b045'); r(-6, -4, 1, 1, '#4c2a16'); r(-4, -4, 1, 1, '#4c2a16');
}
function desenharEscada6() {
  const C = c6(), lm = cena.atores.lm, U = C.urso, L = 460;
  const camX = atualizarCamX(-40, L), ox = -camX, base = topoDoLugar(150) + 92;
  const t = C.tiro, fk = cena.atores.frankie, oy = base - Math.round(t && fk ? fk.dy + 14 : C.camY || 0);   // no tiro a camera corta pra Frankie (o plano perto e do sistemas/direcao.js)
  ctx.save();
  luzComecar('#4a4c66');
  camada('parede', -40, L, ox, ox => {   // sistemas/camadas.js
  px(ctx, -200, -200, vistaL + 400, vistaA + 400, '#2b2a33');
  for (let y = -40; y < vistaA + 60; y += 12) px(ctx, -100, y + ((Math.round(-C.camY) % 12) + 12) % 12, vistaL + 200, 1, '#24232c');
  for (let i = 0; i < 60; i++) px(ctx, ox + Math.floor(hash(i, 1, 66) * (L + 80)) - 40, oy - 100 + Math.floor(hash(i, 2, 66) * 220), 2 + (i % 3), 1, '#211f28');
  });
  // porta aberta do 3o andar: a TV azul, a mesa com o prato ainda soltando vapor
  const dx = ox + 96;
  px(ctx, dx - 24, oy - 80, 48, 80, '#4a3a2a'); px(ctx, dx - 20, oy - 76, 40, 76, '#10131f');
  const pisca = 0.5 + 0.5 * Math.abs(Math.sin(cena.t * 5.3) * Math.sin(cena.t * 1.7));
  px(ctx, dx - 16, oy - 52, 14, 10, pisca > 0.6 ? '#8fb0ff' : '#5a76c8'); px(ctx, dx - 16, oy - 42, 14, 2, '#1c1c24');
  px(ctx, dx - 2, oy - 22, 20, 2, '#8a6a4a'); px(ctx, dx, oy - 20, 2, 20, '#6a4a2e'); px(ctx, dx + 14, oy - 20, 2, 20, '#6a4a2e');
  px(ctx, dx + 3, oy - 25, 12, 3, '#e8e8e2'); px(ctx, dx + 5, oy - 27, 8, 2, '#c8803a');
  for (let i = 0; i < 3; i++) { const k = (cena.t * 0.5 + i * 0.33) % 1; ctx.globalAlpha = 0.5 * (1 - k); px(ctx, dx + 6 + i * 3 + Math.round(Math.sin(k * 6 + i) * 2), oy - 30 - Math.round(k * 14), 1, 3, '#e8e8f0'); ctx.globalAlpha = 1; }
  px(ctx, dx + 20, oy - 78, 9, 78, '#7a5232');
  ctx.fillStyle = '#c8c0a8'; ctx.font = '700 18px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('3', ox + 40, oy - 70); ctx.fillText('2', ox + 282, oy - 14); ctx.textAlign = 'left';
  camada('degraus', -40, L, ox, ox => {
  // chao e degraus
  for (let x = -60; x < L + 60; x += 4) {
    const h = Math.round(dyEscada(x) / 8) * 8;
    px(ctx, ox + x, oy + h, 4, 160, '#3d3a44'); px(ctx, ox + x, oy + h, 4, 2, '#77737f');
  }
  for (let x = -40; x < L + 40; x += 2) { const y = oy + Math.round(dyEscada(x)) - 34; px(ctx, ox + x, y, 2, 2, '#5a4632'); if (x % 24 === 0) px(ctx, ox + x, y + 2, 2, 32, '#3a2e24'); }
  });
  cena.vidaOrigem = { ox, chaoY: oy };
  if (U) {   // o urso vem de baixo
    const img = U.olhaDir ? espelho.ursoEscada : imgs.ursoEscada, pe = oy + dyEscada(U.x); U.telaX = ox + U.x; U.telaY = pe;
    if (img) ctx.drawImage(img, U.q * 80, 0, 80, QA, fino(ox + U.x) - 40, fino(pe) - 62, 80, QA);
  }
  const naPata = cena.atores.chaz && cena.atores.chaz.pose && cena.atores.chaz.pose.nome === 'agachado';
  for (const o of C.objs || []) if (o.t > 0 && !(o.chave && (naPata || C.pegou))) { const pulo = o.rola && o.t < 1.4 ? Math.abs(Math.sin(o.t * 9)) * 7 * (1 - o.t / 1.4) : 0; if (o.chave) chave6(ox + o.x, oy + dyEscada(o.x) + 1 - pulo); else objeto6(o.q, ox + o.x, oy + dyEscada(o.x) - pulo); }
  for (const a of atoresEmOrdem()) desenharAtor(a, ox + a.x, oy);
  const chv = cena.atores.chaz;
  if (chv && chv.pose && chv.pose.nome === 'agachado') { luzPonto(ox + chv.x + chv.olha * 14, oy + chv.dy - 18, 30, '#e8eeff', 3, 1); chave6(ox + chv.x + chv.olha * 23, oy + chv.dy - 2); }   // a chave na pata
  // a lanterna do celular do Chaz
  const ch = cena.atores.chaz;
  if (ch && !ch.pose) {
    const x = ox + ch.x + ch.olha * 14, y = oy + ch.dy - 22;
    px(ctx, x - 2, y - 4, 4, 7, '#14161c'); px(ctx, x - 1, y - 3, 2, 3, '#f4f8ff');
    luzPonto(x + ch.olha * 46, y + 8, 78, '#e8eeff', 5, 0.7); brilhoFeixe(x + ch.olha * 2, y - 8, ch.olha * 80, 34, ch.olha * 14, '#cfd8ff', 0.07, 3);
  }
  if (lm) luzPonto(ox + lm.x + 20, oy + lm.dy - 24, 58, '#c8d0ee', 4, 0.8);
  if (U) luzPonto(ox + U.x, oy + dyEscada(U.x) - 26, 52, '#d8ccb8', 4, 0.8);
  if (t && fk) luzPonto(ox + fk.x + 8, oy + fk.dy - 36, 46, t.t < 0.22 ? '#fff0c0' : '#a4a8cc', 3, 1);   // o clarao do tiro no rosto dela, e depois so o que sobra
  const fc = !t && cena.atores[focoDaCena()]; if (fc) luzPonto(ox + fc.x + fc.olha * 6, oy + fc.dy - 34, 44, '#a4a8cc', 3, 0.9);   // no silencio a luz fica em quem a camera mostra
  luzPonto(dx - 6, oy - 30, Math.round(44 + 14 * pisca), '#7090ff', 4, 0.9);
  luzAplicar(0.55);
  ctx.restore();
  if (t && t.t < 0.12) { ctx.globalAlpha = 0.9 * (1 - t.t / 0.12); px(ctx, 0, 0, vistaL, vistaA, '#fff2c0'); ctx.globalAlpha = 1; }
  cena.luzDoLugar = 'escada no escuro: a lanterna do celular e a TV de uma porta aberta';
}
function desenharGaragem6() {
  const C = c6(), meio = Math.round(vistaL / 2) - 4, chaoY = topoDoLugar(146) + 114, A = C.arranca;
  luzComecar('#3c3e52');
  px(ctx, 0, 0, vistaL, vistaA, '#1c1b22');
  for (let x = -10; x < vistaL; x += 46) { px(ctx, x, chaoY - 100, 10, 100, '#2a2933'); px(ctx, x, chaoY - 26, 10, 3, '#8a7a2a'); }
  px(ctx, 0, chaoY, vistaL, vistaA - chaoY, '#2c2b30'); px(ctx, 0, chaoY, vistaL, 1, '#55525a');
  if (A) {   // de fora: o carro arranca e leva o portao
    const gx = Math.round(vistaL * 0.72), k = Math.min(1, A.t / 1.5), x = entre(-70, gx - 40, k * k) + (A.bateu ? A.tb * 260 : 0);
    px(ctx, gx + 24, chaoY - 78, 6, 78, '#4a4c56');
    if (!A.bateu) for (let i = 0; i < 6; i++) { px(ctx, gx + i * 4, chaoY - 70, 2, 70, '#8a8e98'); if (i === 0) { px(ctx, gx, chaoY - 62, 22, 2, '#8a8e98'); px(ctx, gx, chaoY - 24, 22, 2, '#8a8e98'); } }
    else for (let i = 0; i < 9; i++) { const t = A.tb, bx = gx + i * 3 + t * (60 + i * 22), by = chaoY - 8 - (i % 4) * 18 - t * (90 - i * 12) + t * t * 220; if (by < chaoY) px(ctx, Math.round(bx), Math.round(by), 2, 14, '#8a8e98'); else px(ctx, Math.round(bx), chaoY - 2, 14, 2, '#6a6e78'); }
    desenharCarroV(Math.round(x), chaoY, 1, COR_CARRO, A.t * 14);
    luzPonto(Math.round(x) + 60, chaoY - 14, 60, '#ffe9a8', 4, 0.6);
    luzAplicar(0.5); return;
  }
  carroAberto6(meio, chaoY, C, { farol: C.radio || C.saida3d || cena.i > 5 ? 0.55 : 0 });   // o farol acende quando o carro liga
  luzAplicar(0.5);
  cena.luzDoLugar = 'dentro do carro, na garagem escura';
}
// dentro do carro, na garagem e nas Cenas 7 e 8: o mesmo hatch vermelho de fora, aberto (sistemas/veiculos.js, desenharCarroAberto).
// op: atras (o que vai entre os bancos e as pessoas), dentro (o que vai na frente delas, mas atras da porta), giro das rodas, farol (0 a 1), freia
function carroAberto6(meio, chaoY, C, op) {
  const o = op || {}, V = ABERTO.volante, P = ABERTO.painel, r = (x, y, w, h, cor) => px(ctx, meio + x, chaoY - y, w, h, cor);
  cena.vidaOrigem = { ox: meio, chaoY };
  desenharCarroAberto(meio, chaoY, COR_CARRO, o.giro || 0, () => {
    const cad = imgs.cadeirinha; if (cad) ctx.drawImage(cad, meio + ABERTO.cadeirinha[0], chaoY + ABERTO.cadeirinha[1]);
    if (o.atras) o.atras();
    // de tras pra frente: quem esta mais a frente no carro e desenhado antes, senao a cabeca dele tapa a cara de quem vem atras. Andando, cada um balanca no seu tempo
    for (const a of atoresEmOrdem().sort((m, n) => n.x - m.x)) desenharAtor(a, meio + a.x, chaoY + (o.vel > 4 && Math.sin(cena.t * 6.3 + a.x * 0.11) + Math.sin(cena.t * 9.7 + a.x * 0.31) > 1.25 ? 1 : 0));
    // o radio aceso no painel; o volante de lado, e a pata de quem dirige nele
    if (C.radio) { const on = Math.floor(cena.t * 6) % 2; r(P[0] - 3, 59, 8, 4, '#10141a'); r(P[0] - 2, 58, 6, 2, on ? '#70ffb0' : '#30c880'); }
    const fr = cena.atores.frankie, vira = o.vel > 4 ? Math.round(Math.sin(cena.t * 1.3) + Math.sin(cena.t * 0.47)) : 0, vx = meio + V[0], vy = chaoY + V[1];
    for (let i = 0; i < 17; i++) { px(ctx, vx - 5 + Math.round(i * 0.55), vy + 8 - i, 3, 1, '#0e0c13'); if (i > 1 && i < 15) px(ctx, vx - 4 + Math.round(i * 0.55), vy + 8 - i, 1, 1, '#4a4456'); }
    if (fr && !fr.oculto && fr.x > 20) desenharBraco(ctx, 'frankie', coresPata('frankie'), false, [meio + fr.x + 3, chaoY - 41], [vx + 4, vy + 4 + vira], 1);
    if (o.dentro) o.dentro();
  }, { farol: o.farol, freia: o.freia });
  if (C.radio) {
    ctx.fillStyle = '#e8ffe8'; ctx.font = '700 11px system-ui,sans-serif';
    for (let i = 0; i < 4; i++) { const k = (C.radio.t * 0.9 + i * 0.25) % 1; ctx.globalAlpha = 1 - k; ctx.fillText(i % 2 ? '\u266a' : '\u266b', meio + 72 + i * 5 + k * 12, chaoY - 72 - k * 30); }
    ctx.globalAlpha = 1;
  }
  luzPonto(meio - 14, chaoY - 72, 118, '#d8c8b0', 5, 0.62);   // a luzinha do teto
  if (C.radio) luzPonto(meio + P[0], chaoY - 58, 40, '#60ffa0', 3, 1);
}
// O telhado da casa da roca, visto de frente e com caimento: 7 fiadas de telha da cumeeira ate o beiral. Quem senta nele fica no meio da agua, com telha
// atras das costas e embaixo dos pes (antes era so uma tira fina, e o LM parecia voando por cima dela). Pintado uma vez so.
let telhadoRoca = null;
function telhadoDaRoca() {
  if (telhadoRoca) return telhadoRoca; const W = 138, A = 40, c = novoCanvas(W, A), g = c.getContext('2d'), p = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  for (let k = 0; k < 7; k++) {   // de cima pra baixo: cada fiada cobre a debaixo, mais larga e mais clara perto do beiral
    const y = 4 + k * 5, rec = Math.round((6 - k) * 1.7), x0 = 2 + rec, x1 = W - 2 - rec; p(x0 - 1, y, x1 - x0 + 2, 6, '#4a2018');
    for (let x = x0 + (k % 2 ? -3 : 0); x < x1; x += 7) { const a = Math.max(x0, x), b = Math.min(x1, x + 6), n = hash(x, k, 611), cor = n < 0.14 ? '#74382a' : n < 0.4 ? '#8a4a32' : n < 0.86 ? '#a05a3c' : '#b06a46'; if (b <= a) continue; p(a, y, b - a, 5, cor); p(a, y, b - a, 1, misturar(cor, '#f0b080', 0.32)); if (b - a > 3) { p(a, y + 1, 1, 4, misturar(cor, '#f0b080', 0.16)); p(b - 1, y + 1, 1, 4, misturar(cor, '#3a1820', 0.35)); p(a + 1, y + 5, b - a - 2, 1, misturar(cor, '#3a1820', 0.45)); } }
  }
  for (let x = 12; x < W - 12; x += 9) { p(x, 1, 9, 5, '#4a2018'); p(x, 1, 8, 4, '#8a4a32'); p(x, 1, 8, 1, '#c88058'); }   // a cumeeira
  p(0, A - 2, W, 2, '#3a2018'); for (let x = 5; x < W; x += 16) p(x, A - 3, 4, 3, '#5a3c24');   // o beiral e as pontas dos caibros
  for (let i = 0; i < 16; i++) { const y = 8 + Math.floor(hash(i, 1, 612) * 26), x = 14 + Math.floor(hash(i, 2, 612) * (W - 28)); p(x, y, 2 + Math.floor(hash(i, 3, 612) * 4), 1, i % 3 ? '#6a6a3c' : '#5c3426'); }   // limo e telha velha
  return telhadoRoca = c;
}
function sombraNaTelha(x, y, olha, sentado, fim) {   // fim: onde o telhado acaba (a sombra nao cai no ceu)
  const px = (c, a, b, w, h, cor) => { w = Math.min(a + w, fim) - a; if (w > 0) { c.fillStyle = cor; c.fillRect(a, b, w, h); } };
    // onde o corpo encosta: escura e curta embaixo do quadril, e uma lasca embaixo do pe
  x = Math.round(x); ctx.globalAlpha = 0.5; if (sentado) { px(ctx, x - 13, y - 3, 25, 3, '#2a0f16'); px(ctx, x - 10, y, 21, 1, '#2a0f16'); px(ctx, olha > 0 ? x + 8 : x - 18, y - 1, 11, 3, '#2a0f16'); } else px(ctx, x - 11, y - 2, 22, 3, '#2a0f16'); ctx.globalAlpha = 0.22; px(ctx, x - 17, y - 6, 33, 5, '#2a0f16'); ctx.globalAlpha = 1;
}
// O trigo balanca um ponto pra cada lado. Fica numa folha pequena, e so os pes que mudaram de lado sao pintados de novo.
const TRIGO6 = { cv: null, v: null };
function trigo6() {
  const T = TRIGO6, N = 28, muda = []; if (!T.cv) { T.cv = novoCanvas(92, 40); T.v = new Int8Array(N * 3).fill(9); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const v = Math.round(Math.sin(cena.t * 1.3 + i * 0.35 + j) * 1.2), k = j * N + i; if (v !== T.v[k]) { T.v[k] = v; muda.push(i); } }
  if (!muda.length) return T.cv;
  const g = T.cv.getContext('2d'); muda.sort((a, b) => a - b);
  for (let m = 0; m < muda.length;) {   // trechos seguidos de uma vez so
    const de = muda[m]; let ate = de; while (m < muda.length && muda[m] <= ate + 3) ate = muda[m++];
    const x0 = Math.max(0, de * 3 - 1), l = (ate - de) * 3 + 9; g.save(); g.beginPath(); g.rect(x0, 0, l, 40); g.clip(); g.clearRect(x0, 0, l, 40);
    for (let j = 0; j < 3; j++) for (let i = Math.max(0, de - 3); i < Math.min(N, ate + 4); i++) {
      const x = 2 + i * 3 + j % 2 + Math.floor(hash(i, j, 59) * 2), y = 32 + j * 3, h = 15 + Math.floor(hash(i, j + 4, 59) * 6), v = T.v[j * N + i];
      px(g, x, y - h, 1, h, (i + j) % 3 ? '#a8843c' : '#8a7638'); px(g, x + (v > 0 ? 0 : -1) + v, y - h - 5, 2, 6, (i + j) % 2 ? '#dcb65c' : '#c99f46'); px(g, x + v, y - h - 6, 1, 2, '#efd68a');
    }
    g.restore();
  }
  return T.cv;
}
// Rilley leva duas canecas (a mesma da Parte 3), uma em cada pata, do chao ate o telhado; o LM pega a da frente
function canecasDaRilley(D, C, lm, passando) {
  const a = cena.atores.rilley, f = a.olha, X = x => f > 0 ? D.dx + x : D.dx + QL - 6 - x, anda = a.anim === 'andar' ? a.quadro % 4 < 2 ? 1 : 0 : 0, deu = lm && lm.caneca || passando;
  canecaPx(X(16), D.dy + 47 + anda, -f, cena.t + 1.7);
  if (!deu && !C.seguraCano) canecaPx(X(35), D.dy + 48 - anda, f, cena.t);
}
// subindo a escada: de costas, as patas nos degraus, e as canecas pela alca na pata de fora. So vira de lado quando ja pisou na telha
const naEscada = a => { const S = cena.c6 && cena.c6.subida; return !!S && cena.atores[S.quem] === a && !!imgs.rilleyCostas && (S.fase === 1 || (S.fase === 2 && a.x > 35)); };
function subindoEscada6(a, sx, chaoY) {
  const y = Math.round(chaoY + a.dy), x = fino(sx) - 32, q = 1 + (Math.floor(-a.dy / 7) & 3); a.telaX = sx; a.telaY = y;
  ctx.drawImage(imgs.rilleyCostas, q * 64, 0, 64, QA, x, y - 63, 64, QA);
  canecaPx(x + 44, y - 21 - (q & 1), 1, cena.t); canecaPx(x + 49, y - 18 - (q & 1), 1, cena.t + 1.7);
}
function desenharSitio6() {
  const C = c6(), W = vistaL, H = vistaA;
  if (C.preto) { px(ctx, 0, 0, W, H, '#000000'); desenharTitulo6(C); cena.luzDoLugar = 'amanhecer no sitio'; return; }   // acabou: nao pinta o sitio embaixo do preto
  const camX = atualizarCamX(-96, 172), ox = -camX, chaoY = topoDoLugar(150) + 118, sol = Math.round(W * 0.76), nG = historia.galoes || 0, vinheta = 0.25;
  const r = (x, y, w, h, cor) => px(ctx, ox + x, chaoY - y, w, h, cor);
  const escada = () => { for (const x of [38, 50]) r(x, 62, 2, 62, '#8a6238'); for (let y = 8; y < 62; y += 8) r(38, y, 14, 2, '#a87a48'); };
  const ambiente = '#d8c8c0', luzes = () => { luzPonto(sol, chaoY - 40, 120, '#ffc070', 5, 0.8); };
  C.carroTela = { x: ox + 228, y: chaoY }; cena.vidaOrigem = { ox, chaoY };
  const pronto = fundoParado([camX, chaoY, nG].join(), ambiente, () => fundoSitio6(ox, chaoY, camX, sol, nG, r, escada), luzes, vinheta, C.titulo && C.titulo.t <= C.titulo.seg + 1.6);   // sistemas/camadas.js
  const at = cena.atores, lm = at.lm, ri = at.rilley, fr = at.frankie, vento = [];
  for (let i = 0; i < 5; i++) vento.push([Math.round(((cena.t * (3 + i) + i * 90) % (W + 120)) - 60), i * 3]);
  if (pronto) {
    const caixas = [[ox - 195, chaoY - 40, 92, 42], [ox - 24, chaoY - 31, 48, 34]];   // o trigo e a galinha
    for (const k in at) { const a = at[k]; if (!a.oculto) caixas.push([ox + a.x - 44, chaoY + a.dy - 82, 88, 88]); }
    remendos(caixas, vento.map(([x, y]) => [x, chaoY - 12 + y, 56, 3]));
  } else { luzComecar(ambiente); fundoSitio6(ox, chaoY, camX, sol, nG, r, escada); }
  ctx.drawImage(trigo6(), ox - 194, chaoY - 40);
  let pisa = false; for (const a of [lm, ri]) if (a && a.dy < -44 && !naEscada(a)) { sombraNaTelha(ox + a.x, chaoY + a.dy, a.olha, a.sentado, ox + 46); pisa = true; }
  if (pisa) escada();   // a sombra passa por tras da escada
  // banco e tabua da mandioca
  if (fr) r(fr.x - 12, 11, 24, 11, '#6a4a2e');
  if (!lm || !lm.caneca) C.tPassa = null; else if (C.tPassa == null) C.tPassa = cena.t;
  const kPassa = lm && lm.caneca ? (cena.t - C.tPassa) / 0.6 : 1, passa = kPassa >= 0 && kPassa < 1 ? kPassa : null; if (passa !== null) lm.caneca = false;   // no meio do caminho entre os dois
  for (const a of atoresEmOrdem()) if (naEscada(a)) subindoEscada6(a, ox + a.x, chaoY); else { const D = desenharAtor(a, ox + a.x, chaoY); if (a === ri && D) canecasDaRilley(D, C, lm, passa !== null); }
  if (passa !== null) { lm.caneca = true; if (ri) { const k = suave(passa); canecaPx(Math.round(ox + entre(ri.x - 14, lm.x + 9, k)), Math.round(chaoY + lm.dy - 15 - Math.sin(k * Math.PI) * 5), 1, cena.t); } }
  if (fr) {   // tabua, mandioca e a faca subindo e descendo
    r(fr.x + 10, 15, 20, 3, '#c8a070'); r(fr.x + 12, 19, 12, 4, '#6a3a2a'); r(fr.x + 22, 19, 5, 4, '#f0e8d0');
    const corta = Math.abs(Math.sin(cena.t * 4)); r(fr.x + 20, 22 + Math.round(corta * 6), 8, 2, '#d8dce4'); r(fr.x + 16, 22 + Math.round(corta * 6), 4, 3, '#3a2a1e');
    r(fr.x + 11, 12, 2, 12, '#7a5a3a'); r(fr.x + 27, 12, 2, 12, '#7a5a3a');
  }
  // a galinha magra, ciscando
  const g = imgs.galinha, ciclo = (cena.t * 0.45) % 3, gq = ciclo < 1 ? Math.floor(cena.t * 2) % 2 : ciclo < 2 ? 2 + Math.floor(cena.t * 5) % 2 : 4 + Math.floor(cena.t * 6) % 2;
  if (g) ctx.drawImage(g, gq * 32, 0, 32, 32, fino(ox + 10 - (ciclo > 2 ? (ciclo - 2) * 14 : 0)) - 16, chaoY - 30, 32, 32);
  // LM e Rilley no telhado: a escopeta, e a pata dela no cano
  if (lm && C.armaColo) desenharArmaPeca(ctx, 'escopeta', ox + lm.x + 6, chaoY + lm.dy - 14, lm.olha, { ang: 0 });
  else if (lm) { desenharArmaPeca(ctx, 'escopeta', ox + lm.x + lm.olha * 16, chaoY + lm.dy - 24, lm.olha, { ang: -20 }); }
  if (lm && ri && ri.sentado) {
    if (C.seguraCano) { const x = ox + lm.x + lm.olha * 24; px(ctx, x - 3, chaoY + lm.dy - 30, 7, 6, '#1b1310'); px(ctx, x - 2, chaoY + lm.dy - 29, 5, 4, '#7a1424'); }
  }
  // nevoa baixa da manha: com o fundo pronto ela passa por cima ja com a luz do lugar
  const nevoa = pinta => { ctx.globalAlpha = 0.16; for (const [x, y] of vento) pinta(x, y); ctx.globalAlpha = 1; };
  if (pronto) {
    acenderRemendos(); const F = faixaAcesa('nevoa6', chaoY - 12, 15, '#f0e8ff');
    nevoa((x, y) => { const a = Math.max(0, x), b = Math.min(W, x + 56); if (b > a) ctx.drawImage(F, a, y, b - a, 3, a, chaoY - 12 + y, b - a, 3); });
  } else { nevoa((x, y) => px(ctx, x, chaoY - 12 + y, 56, 3, '#f0e8ff')); luzes(); luzAplicar(vinheta); }
  desenharTitulo6(C);
  cena.luzDoLugar = 'amanhecer no sitio';
}
function fundoSitio6(ox, chaoY, camX, sol, nG, r, escada) {   // tudo que nao se mexe: ceu, morro, chao, cerca, casa, telhado, escada, balde, galoes e o carro
  const W = vistaL, H = vistaA, ceu = ['#3a4a7a', '#5a5e8e', '#8a6c94', '#c07c80', '#e8966a', '#f8b868'];
  for (let i = 0; i < ceu.length; i++) px(ctx, 0, Math.floor((chaoY - 30) * i / ceu.length), W, Math.ceil((chaoY - 30) / ceu.length) + 1, ceu[i]);
  for (let y = -9; y <= 0; y++) { const w = Math.round(Math.sqrt(81 - y * y)); px(ctx, sol - w, chaoY - 40 + y, w * 2, 1, '#ffe8a0'); }
  for (let x = 0; x < W; x++) { const wx = x + camX * 0.3; px(ctx, x, chaoY - 40 - Math.round(Math.sin(wx * 0.03) * 8 + Math.sin(wx * 0.11) * 3), 1, 50, '#4a5a48'); }
  px(ctx, 0, chaoY - 8, W, H - chaoY + 8, '#8a6a48'); px(ctx, 0, chaoY - 8, W, 1, '#a88a60'); px(ctx, 0, chaoY, W, 1, '#7a5a3c');
  for (let i = 0; i < 50; i++) { const x = ox + Math.floor(hash(i, 1, 67) * 320) - 110; px(ctx, x, chaoY - 6 + Math.floor(hash(i, 2, 67) * 26), 2, 1, i % 3 ? '#6a7a3a' : '#a89070'); }
  // cerca remendada
  for (let x = -100; x < 200; x += 16) { const torto = Math.round(hash(x, 3, 67) * 3); px(ctx, ox + x, chaoY - 26 + torto, 3, 20 - torto, '#6a4a30'); }
  px(ctx, ox - 100, chaoY - 22, 300, 2, '#7a5a3a'); px(ctx, ox - 100, chaoY - 14, 300, 2, '#7a5a3a'); px(ctx, ox + 132, chaoY - 24, 18, 14, '#5a6a72'); px(ctx, ox + 134, chaoY - 22, 14, 1, '#8a9aa2');
  // o canteiro do trigo, do lado da casa: a familia do LM sempre plantou e moeu ali mesmo (o mesmo da Cena 9, sistemas/cena9_lugar.js)
  px(ctx, ox - 194, chaoY - 9, 88, 9, '#7a5c3a');
  // a casa: parede de barro, janela, porta e o telhado onde o LM fica
  r(-74, 50, 110, 50, '#c8a882'); r(-74, 50, 110, 2, '#8a6a4a'); for (let i = 0; i < 18; i++) r(-70 + Math.floor(hash(i, 4, 67) * 100), 6 + Math.floor(hash(i, 5, 67) * 40), 4, 2, '#b89470');
  r(-60, 32, 22, 18, '#4a3424'); r(-58, 30, 18, 14, '#2a2430'); r(-50, 30, 2, 14, '#4a3424'); r(-12, 36, 22, 36, '#5a3c24'); r(-9, 33, 16, 33, '#6e4a2c'); r(5, 18, 2, 3, '#e0c27a');
  ctx.drawImage(telhadoDaRoca(), ox - 88, chaoY - 88);
  escada();
  // o balde
  r(62, 12, 12, 12, '#7a828c'); r(61, 13, 14, 2, '#a8b0ba'); r(63, 16, 10, 1, '#5a626c');
  for (let i = 0; i < nG; i++) desenharGalao(ox + 82 + i * 13, chaoY - 1, true);   // a gasolina que sobrou do posto (Cena 8)
  // o carro do urso, parado desde aquela noite: poeira na lataria, mato crescendo em volta das rodas
  { const cx = ox + 228;
    if (cx > -80 && cx < vistaL + 80) {
      desenharCarroV(cx, chaoY + 2, -1, COR_CARRO, 0, { vazio: true, apagado: true });
      ctx.globalAlpha = 0.2; for (let i = 0; i < 46; i++) px(ctx, cx - 54 + Math.floor(hash(i, 1, 58) * 106), chaoY - 9 - Math.floor(hash(i, 2, 58) * 20), 2 + i % 3, 1, '#d8b890'); ctx.globalAlpha = 1;
      for (let i = 0; i < 26; i++) { const mx = cx - 58 + Math.floor(hash(i, 3, 58) * 118), h = 3 + Math.floor(hash(i, 4, 58) * 8) * (Math.abs(Math.abs(mx - cx) - 37) < 13 ? 1 : 0.4); px(ctx, mx, chaoY + 3 - h, 1, h + 1, i % 3 ? '#5a6a34' : '#8a8a4a'); } } }
}
function desenharTitulo6(C) {   // titulo sobre o preto, que depois vai embora
  const T = C.titulo; if (!T || T.t > T.seg + 1.6) return;
  const preto = T.t < T.seg ? 1 : 1 - (T.t - T.seg) / 1.6;
  ctx.globalAlpha = Math.max(0, preto); px(ctx, 0, 0, vistaL, vistaA, '#000000');
  ctx.globalAlpha = Math.max(0, Math.min(1, T.t / 0.8) * preto); ctx.fillStyle = '#f3ead8'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(T.texto, vistaL / 2, vistaA * 0.4); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
}
