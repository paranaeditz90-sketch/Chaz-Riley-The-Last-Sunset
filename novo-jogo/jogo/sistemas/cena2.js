// CENA 2: o que a Cena 2 do roteiro precisa alem do que ja tinha em cena.js e cenarios.js.
//   - trecho jogavel dentro de uma cena (o jogador anda com o LM na rua e com o Chaz no mercado)
//   - rua 18:00 (onibus indo embora, ambulancia passando com sirene) e mercado (carrinhos, geladeira)
//   - zoom de camera, o Chaz pegando a lata, abraco provisorio, escopeta na mao, cafe no apartamento
// O roteiro em si fica em dados/cena2.json (palavra por palavra do LM). Aqui so tem o "como".
// cena.js chama os ganchos daqui: acaoExtra, passoExtra, estadoCenaExtra, aoSairDaCena.

// letras e simbolos a mais pra placa do arroz, da geladeira e do relogio do celular
Object.assign(FONTE, {
  ':': ['000', '010', '000', '010', '000'], '.': ['000', '000', '000', '000', '010'], ',': ['000', '000', '000', '010', '100'],
  '-': ['000', '000', '111', '000', '000'], '$': ['011', '110', '010', '011', '110'],
  'A': ['010', '101', '111', '101', '101'], 'B': ['110', '101', '110', '101', '110'], 'D': ['110', '101', '101', '101', '110'],
  'E': ['111', '100', '110', '100', '111'], 'I': ['111', '010', '010', '010', '111'], 'O': ['111', '101', '101', '101', '111'],
  'R': ['110', '101', '110', '101', '101'], 'S': ['011', '100', '010', '001', '110'], 'Z': ['111', '001', '010', '100', '111']
});

const CEU_FRIO = ['#1c2142', '#262c58', '#363a6c', '#4e4a80', '#76588e', '#a8689a', '#d98aa0'];   // 18:00, frio, o sol ja baixou

// tudo que a cena 2 guarda fica em cena.c2 (nasce junto com a cena e some com ela)
function c2() {
  if (!cena.c2) {
    const cfg = (cena.def && cena.def.rua) || {};
    cena.c2 = {
      jog: null,                                        // trecho jogavel: { quem, ate, de, dica, x0, andou }
      zoom: { z: 1, de: 1, para: 1, t: 0, seg: 0, x: 0, y: 0 },
      bus: { x: cfg.onibusX || 0, vel: 0, estado: 'parado', acel: 0 },   // onibus da rua
      amb: null, pegar: null, abraco: null, gel: 0, latasTiradas: 0, respiro: 1.2
    };
  }
  return cena.c2;
}
// botao da tela de teste: entra direto na Cena 2 (a Cena 1 ja corta pra ela sozinha no fim)
const btCena2 = document.getElementById('btCena2');
btCena2.addEventListener('click', ev => { ev.preventDefault(); comecarCena('rua'); });
function jogavelAtivo() { return !!(cena.ativa && cena.c2 && cena.c2.jog); }
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- acoes novas do roteiro ----------
function definirZoom(C, para, x, y, seg) {
  const Z = C.zoom; Z.de = Z.z; Z.para = para; Z.t = 0; Z.seg = seg || 0;
  if (x !== undefined) Z.x = x;
  if (y !== undefined) Z.y = y;
  if (!Z.seg) Z.z = para;
}
function acaoExtra(p) {
  const a = p.acao, at = p.quem && cena.atores[p.quem], C = c2();
  if (a === 'jogavel') {
    if (!at) { proximoPasso(); return true; }
    at.controlado = true; at.alvoX = null; at.aoChegar = null; at.sentado = false; at.vel = 0; at.anim = 'parado'; at.tParado = 0;
    C.jog = { quem: p.quem, ate: p.ate, de: p.de !== undefined ? p.de : -1e9, dica: !!p.dica, x0: at.x, andou: false, t: 0 };
    ent.pedido = false;
    evento('cena_jogavel', { quem: p.quem, de: Math.round(at.x), ate: p.ate });
    cena.esperando = { tipo: 'jogavel' }; return true;
  }
  if (a === 'onibus2') {   // o onibus da rua vai embora (pra esquerda, a frente dele)
    C.bus.estado = 'partindo'; C.bus.acel = 270 / Math.max(0.5, p.seg || 3);
    som('onibus_parte'); evento('onibus', { estado: 'partindo' });
    proximoPasso(); return true;
  }
  if (a === 'ambulancia') {
    // nasce um pouco depois da borda da direita: a sirene chega antes dela aparecer
    C.amb = { x: (cena.camX || 0) + vistaL + 140 + 390, vel: -430, estado: 'vindo', t: 0, assustou: false, olhou: false, fimT: 0 };
    som('sirene'); evento('ambulancia', { estado: 'vindo' });
    cena.esperando = { tipo: 'ambulancia' }; return true;
  }
  if (a === 'zoom') {
    definirZoom(C, p.para || 1, p.x, p.y, p.seg);
    evento('cena_zoom', { para: p.para || 1 });
    if (p.seg) { cena.esperando = { tipo: 'tempo', seg: p.seg }; return true; }
    proximoPasso(); return true;
  }
  if (a === 'pegar' && at) {
    const gx = (cena.def.mercado || {}).geladeira || 822;
    at.olha = 1; at.alvoX = null; at.anim = 'parado'; at.tParado = 0;
    C.pegar = { quem: p.quem, t: 0, gx, item: p.item || 'lata' };
    evento('cena_pegar', { quem: p.quem, item: p.item || 'lata', onde: p.onde || 'geladeira' });
    cena.esperando = { tipo: 'pegar' }; return true;
  }
  if (a === 'abraco') {
    // provisorio: ainda nao tem sprite de abraco. Os dois ficam colados, felizes, com pulinho e coracao.
    const A = cena.atores[p.a], B = cena.atores[p.b];
    if (!A || !B) { proximoPasso(); return true; }
    A.olha = B.x >= A.x ? 1 : -1; B.olha = -A.olha;
    for (const q of [A, B]) { q.pulo = 0.22; q.abraco = 0.9; mudarEmocao(q.id, 'feliz', 'cena'); cena.efeitos.push({ tipo: 'coracao', quem: q.id, t: 0 }); }
    C.abraco = { t: 0, a: p.a, b: p.b };
    som('abraco'); evento('cena_abraco', { a: p.a, b: p.b, provisorio: 'sem sprite de abraco' });
    cena.esperando = { tipo: 'tempo', seg: 0.9 }; return true;
  }
  if (a === 'escopeta' && at) {
    at.arma = true; at.mochila = false;
    som('recarga'); evento('cena_escopeta', { quem: p.quem });
    cena.esperando = { tipo: 'tempo', seg: p.seg || 0.4 }; return true;
  }
  if (a === 'cafe') { proximoPasso(); return true; }   // o cafe ja fica pingando no apartamento da cena (cafe: true)
  if (typeof acaoCena3 === 'function' && acaoCena3(p)) return true;   // tv, caneca (sistemas/cena3.js)
  if (typeof acaoCena4 === 'function' && acaoCena4(p)) return true;   // bater, relacao, zoomTV (sistemas/cena4.js)
  return typeof acaoCena5 === 'function' ? acaoCena5(p) : false;       // escolha, alertaCel, luta... (sistemas/cena5.js)
}

// ---------- o que acontece a cada passo de tempo ----------
function passoExtra(dt) {
  const C = c2();
  document.body.classList.toggle('cenaJogavel', !!C.jog);
  passoZoom(dt, C); passoJogavel(dt, C); passoPatrulhas(dt);
  passoOnibus2(dt, C); passoAmbulancia(dt, C); passoPegar(dt, C); passoAbraco(dt, C);
  // fala cortada (o "e-" do Chaz): depois do texto aparecer inteiro, o roteiro segue sozinho
  if (cena.falando && cena.falando.cortada && dialogo.ativo && dialogo.cena && textoCompleto()) {
    cena.cortadaT = (cena.cortadaT || 0) + dt;
    if (cena.cortadaT >= 0.9) { cena.falando.cortada = false; avancarFala(); }
  }
  // fôlego de frio do LM na rua
  if (cena.def.cenario === 'rua') {
    C.respiro -= dt;
    const lm = cena.atores.lm;
    if (C.respiro <= 0 && lm && !lm.oculto) { cena.efeitos.push({ tipo: 'suspiro', quem: 'lm', t: 0 }); C.respiro = 2.6; }
  }
  sireneAtualizar(C);
  if (typeof passoCena3 === 'function') passoCena3(dt);   // TV e caneca (sistemas/cena3.js)
  if (typeof passoCena4 === 'function') passoCena4(dt);   // batidas, aviso de amizade e zoom da TV (sistemas/cena4.js)
  if (typeof passoCena5 === 'function') passoCena5(dt);   // alerta, tiros, porta e luta (sistemas/cena5.js)
}
function passoZoom(dt, C) {
  const Z = C.zoom;
  if (Z.seg > 0 && Z.z !== Z.para) { Z.t += dt; Z.z = Z.t >= Z.seg ? Z.para : Z.de + (Z.para - Z.de) * suave(Z.t / Z.seg); }
}
function passoJogavel(dt, C) {
  const J = C.jog; if (!J) return;
  const a = cena.atores[J.quem]; if (!a) { C.jog = null; return; }
  J.t += dt;
  const d = DEF_ATOR[a.sprite] || {};
  const dir = dialogo.ativo ? 0 : ent.dir;
  const correr = dir !== 0 && ent.correr && !!d.correr;
  a.vel += (dir * (correr ? FIS.velCorrer : FIS.velMax) - a.vel) * Math.min(1, dt * 12);
  if (dir === 0 && Math.abs(a.vel) < 2) a.vel = 0;
  a.x = Math.max(J.de, a.x + a.vel * dt);
  if (a.x <= J.de && a.vel < 0) a.vel = 0;
  if (dir !== 0) a.olha = dir;
  if (Math.abs(a.x - J.x0) > 24) J.andou = true;
  const antes = a.anim, mexe = Math.abs(a.vel) > 8;
  a.anim = !mexe ? 'parado' : Math.abs(a.vel) > FIS.velMax * 1.15 ? 'correr' : 'andar';
  if (mexe) {
    if (antes === 'parado') { a.quadro = 1; a.dist = FIS.pxPorQuadro * 0.5; }
    const corre = a.anim === 'correr', ppq = corre ? FIS.pxPorQuadroCorrer : FIS.pxPorQuadro;
    const nq = corre && d.correr ? (d.quadrosCorrer || 8) : (d.quadrosAndar || 8);
    a.dist += Math.abs(a.vel) * dt;
    while (a.dist >= ppq) {
      a.dist -= ppq; a.quadro = (a.quadro + 1) % nq;
      if (a.quadro === 1 || a.quadro === 5) som('passo', { personagem: a.id });
    }
  } else { if (antes !== 'parado') a.tParado = 0; a.tParado += dt; }
  a.pulo = Math.max(0, a.pulo - dt);
  if (a.x >= J.ate) {
    a.vel = 0; a.anim = 'parado'; a.tParado = 0; a.controlado = false; C.jog = null;
    evento('cena_jogavel_fim', { quem: a.id, x: Math.round(a.x) });
    proximoPasso();
  }
}
// NPCs que andam de um lado pro outro sozinhos (carrinho de compras), param um instante nas pontas
function passoPatrulhas(dt) {
  for (const k in cena.atores) {
    const a = cena.atores[k], P = a.patrulha; if (!P) continue;
    if (P.dir === undefined) { P.dir = a.olha >= 0 ? 1 : -1; P.espera = 0; }
    if (P.espera > 0) { P.espera -= dt; a.anim = 'parado'; a.tParado += dt; continue; }
    a.x += P.dir * P.vel * dt; a.olha = P.dir; a.anim = 'andar'; a.quadro = 0;
    if (a.x >= P.ate) { a.x = P.ate; P.dir = -1; P.espera = 1.1 + hash(a.id.length, Math.round(P.ate), 5) * 1.4; }
    else if (a.x <= P.de) { a.x = P.de; P.dir = 1; P.espera = 1.1 + hash(a.id.length, Math.round(P.de), 6) * 1.4; }
  }
}
function passoOnibus2(dt, C) {
  const B = C.bus;
  if (B.estado === 'partindo') { B.vel = Math.max(-270, B.vel - B.acel * dt); B.x += B.vel * dt; if (B.x < -900) B.estado = 'foi'; }
}
function passoAmbulancia(dt, C) {
  const A = C.amb; if (!A) return;
  A.t += dt; A.x += A.vel * dt;
  const lm = cena.atores.lm;
  if (lm && A.estado === 'vindo') {
    if (!A.assustou && A.x - lm.x < vistaL * 0.55) { A.assustou = true; lm.pulo = 0.18; }   // o susto: a sirene ja esta em cima
    if (!A.olhou && A.x < lm.x - 6) { A.olhou = true; lm.olha = -1; }                       // passou: LM vira e acompanha
  }
  if (A.estado === 'vindo' && A.x < (cena.camX || 0) - 260) A.estado = 'foi';
  if (A.estado === 'foi') {
    A.fimT += dt;
    if (A.fimT >= 0.7 && cena.esperando && cena.esperando.tipo === 'ambulancia') { sirenePara(); proximoPasso(); }
  }
}
function passoPegar(dt, C) {
  const P = C.pegar; if (!P) return;
  const at = cena.atores[P.quem]; if (!at) { C.pegar = null; return; }
  P.t += dt; const t = P.t;
  if (!P.zin) { P.zin = true; definirZoom(C, 2.3, P.gx - 4, -22, 0.5); }
  if (!P.somGel && t >= 0.2) { P.somGel = true; som('geladeira'); }
  C.gel = t < 1.6 ? limitar((t - 0.2) / 0.3, 0, 1) : limitar(1 - (t - 1.6) / 0.3, 0, 1);
  if (t >= 0.5 && !P.fimPegar) { at.anim = 'pegando'; at.tPegar = t - 0.5; }
  if (at.anim === 'pegando' && at.tPegar >= 0.3 && !P.somLata) { P.somLata = true; C.latasTiradas = 1; som('lata_pega'); }
  if (t >= 1.6 && !P.zout) {
    P.zout = true; P.fimPegar = true; definirZoom(C, 1, undefined, undefined, 0.5);
    at.anim = 'parado'; at.tParado = 0; at.lata = true;
  }
  if (t >= 2.2) { C.pegar = null; C.gel = 0; proximoPasso(); }
}
function passoAbraco(dt, C) {
  const B = C.abraco; if (!B) return;
  B.t += dt;
  for (const k of [B.a, B.b]) { const q = cena.atores[k]; if (q) { q.abraco = Math.max(0, q.abraco - dt); if (!B.quica && B.t >= 0.45) q.pulo = 0.22; } }
  if (B.t >= 0.45) B.quica = true;
  if (B.t >= 1) C.abraco = null;
}
function aoSairDaCena() {
  sirenePara();
  if (typeof aoSairDaCena4 === 'function') aoSairDaCena4();   // esconde o aviso de amizade (sistemas/cena4.js)
  if (typeof aoSairDaCena5 === 'function') aoSairDaCena5();   // fecha o celular e a luta (sistemas/cena5.js)
  document.body.classList.remove('cenaJogavel');
}

// ---------- sirene da ambulancia ----------
// toca a gravacao real em loop (sons/ambulancia/sirene_loop.mp3, CC0); o doppler e o volume por distancia vem do jogo.
// Se a gravacao ainda nao decodificou, cai na sirene sintetizada (so um quebra-galho).
let sirene = null;
function sireneLigar() {
  const l = abrirLoop('sirene_loop', { vol: 0, filtro: true, entra: 0.05 });
  if (l) { sirene = { loop: l }; return; }
  try {
    const o = audioCtx.createOscillator(), lfo = audioCtx.createOscillator(), lg = audioCtx.createGain();
    const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 950;
    lfo.type = 'sine'; lfo.frequency.value = 1.1; lg.gain.value = 320;   // sobe e desce entre ~630 e ~1270 Hz
    f.type = 'lowpass'; f.frequency.value = 2400; f.Q.value = 0.7;
    g.gain.value = 0;
    lfo.connect(lg); lg.connect(o.frequency);
    o.connect(f); f.connect(g); g.connect(canais.sfx || audioCtx.destination);
    o.start(); lfo.start();
    sirene = { o, lfo, g };
  } catch (e) { sirene = null; }
}
function sirenePara() {
  if (!sirene) return;
  try {
    if (sirene.loop) fecharLoop(sirene.loop, 0.1);
    else { const t = audioCtx.currentTime; sirene.g.gain.setTargetAtTime(0, t, 0.05); sirene.o.stop(t + 0.3); sirene.lfo.stop(t + 0.3); }
  } catch (e) {}
  sirene = null;
}
// efeito doppler de mentirinha: mais agudo vindo, mais grave indo; mais alta e mais clara quanto mais perto do LM
function sireneAtualizar(C) {
  const A = C.amb;
  if (!A || A.estado === 'foi') return;
  if (!audioPronto()) return;
  if (!sirene) sireneLigar();
  if (!sirene) return;
  const lm = cena.atores.lm, dx = A.x - (lm ? lm.x : 0), t = audioCtx.currentTime;
  const perto = 1 / (1 + (dx / 160) * (dx / 160)), cents = 190 * Math.tanh(dx / 70);
  try {
    if (sirene.loop) {
      const l = sirene.loop;
      l.ganho.gain.setTargetAtTime((SONS.sirene_loop.volume == null ? 1 : SONS.sirene_loop.volume) * perto, t, 0.05);
      l.fonte.playbackRate.setTargetAtTime(Math.pow(2, cents / 1200), t, 0.04);
      if (l.filtro) l.filtro.frequency.setTargetAtTime(1400 + 5000 * perto, t, 0.05);
    } else {
      sirene.g.gain.setTargetAtTime(0.17 * perto, t, 0.05);
      sirene.o.detune.setTargetAtTime(cents, t, 0.04);
    }
  } catch (e) {}
}

// ---------- camera da cena 2: segue quem o jogador controla (ou o "foco" da cena) ----------
function camera2(esq, dir, padrao) {
  if (cena.camT === cena.t && cena.camX !== null) return Math.round(cena.camX);
  const dtCam = cena.camT === undefined || cena.camT === null ? 0 : Math.max(0, Math.min(1, cena.t - cena.camT));
  cena.camT = cena.t;
  const cfg = cena.def[cena.def.cenario] || {}, J = c2().jog;
  let a = J ? cena.atores[J.quem] : cfg.foco && cena.atores[cfg.foco];
  if (a && a.oculto) a = null;
  const foco = a ? a.x + a.olha * (J ? 22 : 0) : padrao;   // olha um pouco pra frente de quem anda
  const largura = dir - esq;
  const alvo = largura <= vistaL ? esq - (vistaL - largura) / 2 : limitar(foco - vistaL / 2, esq, dir - vistaL);
  if (cena.camX === null || Math.abs(alvo - cena.camX) > 400) cena.camX = alvo;
  else cena.camX += (alvo - cena.camX) * (1 - Math.exp(-3.7 * dtCam));
  return Math.round(cena.camX);
}
function aplicarZoom(X, pes) {
  const Z = c2().zoom;
  if (Z.z > 1.001) aproximar(Z.z, X(Z.x), pes + Z.y);
}

// ---------- coisas pequenas, desenhadas em pixel ----------
function rodaPeq(cx, cy, r, giro) {
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(ctx, cx - w, cy + dy, w * 2 + 1, 1, '#17130f'); }
  const r2 = Math.max(1, r - 3);
  for (let dy = -r2; dy <= r2; dy++) { const w = Math.round(Math.sqrt(r2 * r2 - dy * dy)); px(ctx, cx - w, cy + dy, w * 2 + 1, 1, '#6d737c'); }
  px(ctx, cx + Math.round(Math.cos(giro) * (r2 - 1)), cy + Math.round(Math.sin(giro) * (r2 - 1)), 1, 1, '#2e3035');
  px(ctx, cx, cy, 1, 1, '#3a3d42');
}
function desenharLataVermelha(x, y) {   // lata de refri generica (o roteiro diz coca-cola; sem logo ate o LM aprovar)
  px(ctx, x - 1, y - 7, 4, 7, '#2a0c0a');
  px(ctx, x, y - 6, 2, 5, '#d8382c'); px(ctx, x, y - 6, 1, 5, '#f27a68');
  px(ctx, x, y - 8, 2, 1, '#c8c8cc'); px(ctx, x, y - 1, 2, 1, '#9a9aa2');
}
function desenharCoracao(x, y, cor) {
  px(ctx, x + 1, y, 1, 1, cor); px(ctx, x + 3, y, 1, 1, cor);
  px(ctx, x, y + 1, 5, 1, cor); px(ctx, x + 1, y + 2, 3, 1, cor); px(ctx, x + 2, y + 3, 1, 1, cor);
}
function desenharCarrinho(dx, dy, f, a) {
  const pe = dy + 63, cx = dx + QL / 2 + f * 31, x0 = cx - 11;
  px(ctx, Math.min(cx - f * 21, cx - f * 11), pe - 26, 10, 2, '#8a9098');                                  // cabo, onde o NPC segura
  px(ctx, x0, pe - 22, 22, 1, '#9aa0a8'); px(ctx, x0 + 3, pe - 10, 17, 1, '#7a8088');
  for (let k = 0; k <= 22; k += 3) px(ctx, x0 + k, pe - 22, 1, 12, '#7a8088');                              // grade da cesta
  px(ctx, x0, pe - 22, 1, 12, '#aab0b8'); px(ctx, x0 + 21, pe - 22, 1, 12, '#aab0b8');
  px(ctx, cx - 7, pe - 10, 2, 6, '#6a7078'); px(ctx, cx + 6, pe - 10, 2, 6, '#6a7078');                      // pernas
  px(ctx, cx - 9, pe - 4, 6, 4, '#2a2a30'); px(ctx, cx + 5, pe - 4, 6, 4, '#2a2a30');                        // rodinhas
  const cores = ['#d8502a', '#e8c040', '#4a8a4a', '#3a6ac0', '#ece6d6', '#9a4ac0'];
  let gx = x0 + 2;
  for (let k = 0; k < 4; k++) {
    const w = 4 + Math.floor(hash(a.id.length + k, 1, 75) * 3), h = 4 + Math.floor(hash(a.id.length, k, 76) * 6), cor = cores[Math.floor(hash(k, a.id.length, 77) * cores.length)];
    if (gx + w > x0 + 21) break;
    px(ctx, gx, pe - 10 - h, w, h, cor); px(ctx, gx, pe - 10 - h, w, 1, '#ffffff55'); gx += w + 1;
  }
}
function desenharCelularOlhando(dx, dy, f) {
  const x = f > 0 ? dx + 35 : dx + QL - 35 - 6, y = dy + 36;
  px(ctx, x - 1, y - 1, 8, 12, '#1b1310'); px(ctx, x, y, 6, 10, '#2c3038'); px(ctx, x + 1, y + 1, 4, 7, '#9fd6ff');
  px(ctx, x + 2, y + 9, 2, 1, '#6c727c');
  brilhoPonto(x + 3, y + 4, 9, '#9fd6ff', 0.2, 2);
  // a hora no alto da tela (provisorio: o jogo nao tem zoom no celular)
  const hora = (cena.def.rua || {}).hora || '18:00', w = larguraTexto(hora) + 6, ey = y - 4, ex = f > 0 ? x + 12 : x - 6 - w - 4;
  px(ctx, f > 0 ? x + 8 : x + 6, ey + 5, 4, 2, '#1b1310');                       // pontinha apontando pro celular
  px(ctx, ex - 1, ey - 1, w + 2, 10, '#1b1310'); px(ctx, ex, ey, w, 8, '#14202a'); escreverPx(ctx, hora, ex + 3, ey + 2, '#9fd6ff');
}
function desenharEscopetaNaMao(dx, dy, f) {   // segurada na diagonal (cano pra cima e pra frente), a escopeta de teste do jogo
  const hx = f > 0 ? dx + 37 : dx + QL - 1 - 37, hy = dy + 46;
  for (let i = 0; i <= 28; i++) {
    const x = hx + f * (i - 7), y = Math.round(hy + 4 - i * 0.62);
    const cor = i < 8 ? '#6b4a31' : i >= 13 && i <= 18 ? '#8d6545' : '#2a1d16';
    px(ctx, f > 0 ? x : x - 1, y, 2, 2, cor);
    if (i >= 8 && i !== 14 && i !== 15) px(ctx, f > 0 ? x : x - 1, y, 1, 1, '#4b4f57');
  }
}
function desenharSetinha(x, y, f) {
  const y0 = y + Math.round(Math.sin(cena.t * 6) * 1.5);
  for (let k = 0; k < 4; k++) px(ctx, f > 0 ? x + k : x - k, y0 + k, 1, 7 - k * 2, '#f3ead8');
  px(ctx, f > 0 ? x - 5 : x + 5, y0 + 2, 5, 3, '#f3ead8');
}

// cada ator ganha o que a cena 2 coloca nele: carrinho, lata, escopeta, celular com a hora, setinha de "anda ai"
function desenharExtraAtor(a, dx, dy, q) {
  const f = a.olha < 0 ? -1 : 1, C = cena.c2;
  if (a.carrinho) desenharCarrinho(dx, dy, f, a);
  if (a.anim === 'pegando' && C && C.pegar) {
    if ((a.tPegar || 0) >= PEGAR.porQuadro * PEGAR.quadroNaMao) { const [hx, hy] = PEGAR.mao[q] || PEGAR.mao[0]; desenharLataVermelha(dx + (f < 0 ? QL - 1 - hx : hx), dy + hy); }
  } else if (a.lata) desenharLataVermelha(dx + (f > 0 ? 37 : QL - 1 - 37), dy + 48);
  if (a.arma && !(typeof desenharMira === 'function' && desenharMira(a, dx, dy, f))) desenharEscopetaNaMao(dx, dy, f);   // na luta ele aponta (sistemas/cena5.js)
  if (typeof desenharAlertaNaMao === 'function') desenharAlertaNaMao(a, dx, dy, f);
  if (a.caneca) desenharCaneca(dx, dy, f, a);
  if (cena.cel.quem === a.id && cena.cel.estado === 'olhando') desenharCelularOlhando(dx, dy, f);
  const J = C && C.jog;
  if (J && J.quem === a.id && J.dica && !J.andou && Math.floor(cena.t * 2.5) % 2 === 0) desenharSetinha(dx + QL / 2 + f * 22, dy + 16, f);
  for (const e of cena.efeitos) if (e.tipo === 'coracao' && e.quem === a.id && e.t < 1.5) {
    ctx.globalAlpha = 1 - e.t / 1.5;
    desenharCoracao(dx + QL / 2 - 2 + (a.olha > 0 ? -5 : 5), dy - 2 - Math.round(e.t * 12), '#ff6a8a');
    ctx.globalAlpha = 1;
  }
}

// ---------- a RUA (18:00, frio) ----------
function ceuFaixasPaleta(pal, w, hz, altura) {
  const nb = pal.length, topo = hz - altura;
  if (topo > 0) px(ctx, 0, 0, w, topo, pal[0]);
  for (let i = 0; i < nb; i++) {
    const y0 = Math.round(topo + altura * i / nb), y1 = Math.round(topo + altura * (i + 1) / nb);
    px(ctx, 0, Math.max(0, y0), w, y1 - Math.max(0, y0), pal[i]);
    if (i + 1 < nb) for (let xx = (y1 & 1); xx < w; xx += 2) px(ctx, xx, y1 - 1, 1, 1, pal[i + 1]);
  }
}
const LOJAS_COR = ['#4a3a4e', '#3e3a54', '#54404a', '#3a4658', '#4e4458', '#44404c'];
const LETREIRO_COR = ['#c8504a', '#3a8a6a', '#d8a830', '#4a6ac8', '#9a4ac0'];

function desenharOnibusRua(bx, by, t, B) {
  const L = 170, top = by - 44, aberta = 1 - cena.porta.v;
  ctx.globalAlpha = 0.35; px(ctx, bx - 4, by - 1, L + 8, 3, '#0c0814'); ctx.globalAlpha = 1;
  px(ctx, bx, top, L, 36, '#d9a830'); px(ctx, bx, top, L, 2, '#f0c84a');
  px(ctx, bx, by - 20, L, 5, '#b8462e'); px(ctx, bx, by - 20, L, 1, '#d8664a');
  px(ctx, bx, by - 10, L, 4, '#5a4a3a');
  px(ctx, bx, by - 9, L, 1, '#3a2e24');
  // letreiro da linha (frente na esquerda) e para-brisa
  px(ctx, bx + 4, top - 1, 24, 8, '#1a1614'); escreverPx(ctx, '17', bx + 6, top + 1, '#ffb347'); escreverPx(ctx, 'T', bx + 21, top + 1, '#ffb347');
  px(ctx, bx, top + 9, 4, 22, '#2a2622'); px(ctx, bx + 1, top + 10, 2, 20, '#4a3a5a');
  // janelas acesas por dentro (fim de tarde): motorista, passageiros
  const vidro = (x, w, aceso) => {
    px(ctx, x - 1, top + 7, w + 2, 15, '#2a2622'); px(ctx, x, top + 8, w, 13, aceso ? '#e8c27a' : '#2c3044');
    if (aceso) px(ctx, x, top + 8, w, 3, '#f4d898');
  };
  vidro(bx + 8, 28, true);
  px(ctx, bx + 14, top + 12, 7, 9, '#2a2622'); px(ctx, bx + 15, top + 10, 5, 4, '#3a2a22');   // motorista
  for (let k = 0; k < 4; k++) {
    const wx = bx + 80 + k * 21; vidro(wx, 17, true);
    if (hash(k, 9, 74) < 0.7) { px(ctx, wx + 5, top + 14, 6, 7, '#2a2622'); px(ctx, wx + 6, top + 11, 4, 4, '#3a2a22'); }   // passageiro de costas
  }
  // porta dobravel: aberta mostra o degrau aceso
  const pa = bx + 44, pw = 28, pt = top + 7, ph = by - 8 - pt;
  px(ctx, pa - 1, pt - 1, pw + 2, ph + 2, '#2a2622');
  px(ctx, pa, pt, pw, ph, aberta > 0.02 ? '#c2a874' : '#2a2622');
  if (aberta > 0.02) { px(ctx, pa, pt, pw, 6, '#d8c490'); px(ctx, pa + 3, pt + 4, 2, ph - 4, '#c3c8ce'); px(ctx, pa, by - 12, pw, 2, '#5a5550'); px(ctx, pa, by - 12, pw, 1, '#e0c040'); }
  const fw = Math.max(1, Math.round(pw / 2 * cena.porta.v));
  for (const x1 of [pa, pa + pw - fw]) { px(ctx, x1, pt, fw, ph, '#2a2622'); if (fw > 5) px(ctx, x1 + 2, pt + 2, fw - 4, 14, '#4a5470'); }
  // farol (esquerda) e lanterna (direita)
  px(ctx, bx - 1, by - 14, 3, 4, '#fff3c0'); px(ctx, bx + L - 2, by - 14, 3, 4, B.estado === 'partindo' ? '#ff3a30' : '#a82a22');
  // rodas
  const giro = -B.x / 5;
  rodaPeq(bx + 24, by - 7, 7, giro); rodaPeq(bx + 130, by - 7, 7, giro);
  px(ctx, bx + 16, by - 15, 17, 2, '#8a6a1e'); px(ctx, bx + 122, by - 15, 17, 2, '#8a6a1e');
  // luz: a porta aberta joga luz na calcada; o farol aceso quando anda
  if (aberta > 0.02) luzPonto(pa + pw / 2, by + 6, 34 * aberta + 4, '#ffd890', 3, 0.5);
  luzPonto(bx + 20, top + 15, 26, '#ffd890', 3, 0.7);
  if (B.estado === 'partindo') { luzPonto(bx - 6, by - 12, 34, '#fff0b0', 3, 0.5); brilhoPonto(bx - 1, by - 12, 10, '#fff0b0', 0.35, 3); }
  brilhoPonto(bx + L, by - 12, 8, '#ff3020', B.estado === 'partindo' ? 0.4 : 0.15, 3);
}

function desenharAmbulancia(bx, by, t) {
  const L = 100, H = 36, top = by - H, fase = Math.floor(t * 9) % 2;
  // rastro de velocidade (ela passa muito rapido): riscos atras, do lado direito
  for (let k = 0; k < 6; k++) { ctx.globalAlpha = 0.28; px(ctx, bx + L + 6 + k * 9, top + 8 + k * 4, 26 + (k % 3) * 10, 1, '#d8d4ea'); }
  ctx.globalAlpha = 1;
  ctx.globalAlpha = 0.4; px(ctx, bx - 2, by - 1, L + 4, 3, '#0c0814'); ctx.globalAlpha = 1;
  px(ctx, bx + 28, top, L - 28, H - 6, '#ecebe6'); px(ctx, bx + 28, top, L - 28, 2, '#ffffff');       // baú
  px(ctx, bx, top + 10, 30, H - 16, '#e4e3de');                                                       // cabine
  px(ctx, bx + 2, top + 6, 24, 5, '#e4e3de');
  px(ctx, bx + 3, top + 8, 10, 8, '#4a5a7a'); px(ctx, bx + 3, top + 8, 10, 2, '#7a8ab0');             // para-brisa
  px(ctx, bx + 15, top + 12, 11, 7, '#4a5a7a');                                                       // janela da porta
  px(ctx, bx, by - 14, L, 4, '#9a98a0');                                                              // para-choques / saia
  px(ctx, bx, top + 20, L, 4, '#d8302a');                                                             // faixa vermelha
  px(ctx, bx + 54, top + 5, 12, 12, '#d8302a'); px(ctx, bx + 59, top + 7, 2, 8, '#ffffff'); px(ctx, bx + 56, top + 10, 8, 2, '#ffffff');   // cruz
  px(ctx, bx + 28, top, 1, H - 6, '#b8b6b0');
  // barra de luz no teto: esquerda vermelha, direita azul, piscando
  px(ctx, bx + 10, top + 2, 18, 4, '#2a2a30');
  px(ctx, bx + 11, top, 8, 3, fase ? '#ff4a3a' : '#7a1e1a'); px(ctx, bx + 19, top, 8, 3, fase ? '#1e2a7a' : '#5a8aff');
  px(ctx, bx - 1, by - 22, 2, 4, '#fff3c0');                                                          // farol
  px(ctx, bx + L - 1, by - 22, 2, 5, '#ff3a30');
  const giro = -bx / 4;
  rodaPeq(bx + 20, by - 7, 7, giro); rodaPeq(bx + 80, by - 7, 7, giro);
  // as luzes vermelha e azul pintam tudo em volta, alternando (a borda dos personagens acompanha)
  const cor = fase ? '#ff4a3a' : '#4a7aff', cx = bx + (fase ? 15 : 23);
  luzPonto(cx, top + 2, 130, cor, 5, 0.75);
  luzPonto(cx, by + 8, 70, cor, 3, 0.35);
  brilhoPonto(cx, top + 2, 20, cor, 0.5, 3);
  luzPonto(bx - 8, by - 20, 40, '#fff0b0', 3, 0.5);
}

function desenharRua() {
  const cfg = cena.def.rua || {}, LC = cena.def.luz || {}, C = c2(), t = cena.t, B = C.bus;
  const ini = cfg.inicio !== undefined ? cfg.inicio : -30, fim = cfg.fim || 1330, esq = cfg.esquina || 1150, pontoX = cfg.ponto || 168;
  const camX = camera2(ini, fim, (cfg.onibusX || 0) + 58);
  const X = wx => Math.round(wx - camX);
  const oy = topoDoLugar(130);
  const hz = oy + 54, calcFundo = oy + 60, estrada = oy + 66, meioFio = oy + 93, pes = oy + 112, baseVia = oy + 90;
  luzComecar(LC.ambiente || '#7d7296');
  LUZ.borda = { lado: -1, cor: '#8a7ab8', forca: 0.4 };   // luz fria do ceu bate de cima dos dois lados
  // ceu e predios longe (andam devagar: ficam mais longe)
  px(ctx, 0, 0, vistaL, vistaA, '#1a1830');
  luzPintar(0, 0, vistaL, hz + 6, LC.ceu || '#a49ac8');
  ceuFaixasPaleta(CEU_FRIO, vistaL, hz, 120);
  for (let b = Math.floor(camX * 0.55 / 34) - 1, fimB = b + Math.ceil(vistaL / 34) + 3; b <= fimB; b++) {
    const sx = Math.round(b * 34 - camX * 0.55), w = 24 + Math.floor(hash(b, 1, 73) * 12), h = 22 + Math.floor(hash(b, 2, 73) * 50);
    px(ctx, sx, hz - h, w, h + 8, b % 2 ? '#2a2646' : '#322c50'); px(ctx, sx, hz - h, w, 1, '#4a4272');
    for (let jy = hz - h + 4; jy < hz - 4; jy += 5) for (let jx = 3; jx < w - 3; jx += 5) if (hash(b * 13 + jx, jy - hz, 78) < 0.16) px(ctx, sx + jx, jy, 2, 2, '#e8b86a');
  }
  // lojas do outro lado da rua (andam junto com a calcada). A esquina abre uma rua transversal.
  let wx = -90;
  for (let i = 0; wx < fim + 220; i++) {
    let w = 52 + Math.floor(hash(i, 1, 71) * 40);
    if (wx < esq + 56 && wx + w > esq) { if (wx < esq - 22) w = esq - 2 - wx; else { wx = esq + 56; continue; } }
    const sx = X(wx);
    if (sx < vistaL + 4 && sx + w > -4) {
      const h = 36 + Math.floor(hash(i, 2, 71) * 22), top = calcFundo - h, loja = 26, vy = calcFundo - loja;
      const cor = LOJAS_COR[Math.floor(hash(i, 3, 71) * LOJAS_COR.length)];
      px(ctx, sx, top, w, h, cor); px(ctx, sx, top, w, 2, '#6a5a80'); px(ctx, sx - 1, top - 2, w + 2, 2, '#2a2438');
      for (let r = 0, y = top + 6; y + 8 < vy - 4; r++, y += 12) for (let c = 0, x = sx + 6; x + 7 < sx + w - 3; c++, x += 12) {
        const acesa = hash(i * 7 + c, r, 72) < 0.32;
        px(ctx, x - 1, y - 1, 9, 10, '#2a2234'); px(ctx, x, y, 7, 8, acesa ? '#ffcf7a' : '#2a2844');
        if (acesa) { luzPintar(x, y, 7, 8, '#ffffff'); }
      }
      const acesa = hash(i, 4, 71) < 0.72, ly = LETREIRO_COR[Math.floor(hash(i, 5, 71) * LETREIRO_COR.length)];
      px(ctx, sx + 6, vy - 5, w - 12, 4, ly);
      px(ctx, sx + 4, vy, w - 8, 3, '#e8e0d4'); for (let k = 0; k < w - 8; k += 6) px(ctx, sx + 4 + k, vy, 3, 3, '#c8504a');   // toldo
      px(ctx, sx + 4, vy + 4, w - 20, 16, '#2a2234'); px(ctx, sx + 5, vy + 5, w - 22, 14, acesa ? '#ffcf7a' : '#252238');
      if (acesa) { px(ctx, sx + 5, vy + 11, w - 22, 1, '#c8903a'); px(ctx, sx + 5, vy + 5, w - 22, 3, '#ffe6a8'); }
      px(ctx, sx + w - 14, vy + 4, 9, loja - 4, '#1c1626'); px(ctx, sx + w - 13, vy + 5, 7, loja - 6, hash(i, 6, 71) < 0.5 ? '#3a2a3a' : '#2a2a40');
      if (acesa) {
        luzPintar(sx + 5, vy + 5, w - 22, 14, '#ffffff');
        luzPonto(sx + w / 2, calcFundo + 2, 34, LC.loja || '#ffcf7a', 3, 0.22);
        brilhoPonto(sx + w / 2 - 6, vy + 9, 16, '#ffcf7a', 0.1, 2);
      }
      if (i % 7 === 3) { const cxm = sx + w / 2; px(ctx, cxm - 3, top + 3, 7, 7, '#0d2416'); px(ctx, cxm - 1, top + 2, 3, 9, '#0d2416'); px(ctx, cxm - 2, top + 5, 5, 3, '#3ce07a'); px(ctx, cxm, top + 4, 1, 5, '#3ce07a'); brilhoPonto(cxm, top + 6, 8, '#3ce07a', 0.2, 2); }   // farmacia
    }
    wx += w + 2 + Math.floor(hash(i, 7, 71) * 5);
  }
  // rua transversal na esquina: ao fundo, ceu escuro e luzes de longe
  { const sx = X(esq), w = 56;
    if (sx < vistaL && sx + w > 0) {
      px(ctx, sx, calcFundo - 50, w, 50, '#242040');
      for (let k = 0; k < 7; k++) if (hash(k, 1, 79) < 0.7) px(ctx, sx + 4 + k * 7, calcFundo - 18 - Math.floor(hash(k, 2, 79) * 22), 2, 2, '#e8b86a');
      px(ctx, sx, calcFundo - 10, w, 10, '#2a2636');
    } }
  // calcada do outro lado, rua, faixa tracejada, meio-fio
  px(ctx, 0, calcFundo, vistaL, estrada - calcFundo, '#6a6070'); px(ctx, 0, calcFundo, vistaL, 1, '#8a8090');
  px(ctx, 0, estrada, vistaL, meioFio - estrada, '#2c2834');
  for (let y = estrada + 1; y < meioFio; y += 6) for (let x = ((y * 7 + Math.round(camX)) % 11 + 11) % 11; x < vistaL; x += 11) if (hash(x + Math.round(camX), y, 80) < 0.3) px(ctx, x, y, 2, 1, '#38323f');
  for (let k = Math.floor((camX - 20) / 34) * 34; k < camX + vistaL + 34; k += 34) px(ctx, X(k), estrada + 13, 16, 2, '#d8c27a');
  px(ctx, 0, meioFio - 1, vistaL, 1, '#1a1722');
  { const sx = X(esq);   // faixa de pedestres atravessando a rua
    for (let k = 0; k < 6; k++) { const x = sx + 2 + k * 9; if (x < vistaL && x + 5 > 0) px(ctx, x, estrada + 1, 5, meioFio - estrada - 2, '#cfcad8'); } }
  if (typeof vidaRua === 'function') vidaRua(estrada, meioFio);   // um carro passando (sistemas/vida.js)
  // poste de luz, pontos e coisas da calcada (ficam atras de quem anda)
  const baseCalc = oy + 104;
  for (let k = 0; ; k++) {
    const lx = X(210 + k * 270); if (lx > vistaL + 20) break; if (lx < -30) continue;
    px(ctx, lx, baseCalc - 92, 3, 92, '#2a2628'); px(ctx, lx, baseCalc - 92, 14, 2, '#2a2628'); px(ctx, lx - 2, baseCalc - 2, 7, 2, '#1c1a1c');
    px(ctx, lx + 9, baseCalc - 90, 8, 3, '#ffe9b0');
    luzPonto(lx + 13, baseCalc - 86, 96, LC.poste || '#ffd890', 6, 0.85);
    luzPonto(lx + 13, baseCalc + 4, 46, LC.poste || '#ffd890', 3, 0.28);
    brilhoCone(lx + 13, baseCalc - 88, baseCalc, 2, 22, '#ffd890', 0.07, 3);
    brilhoPonto(lx + 13, baseCalc - 88, 9, '#fff0c0', 0.4, 3);
  }
  { const sx = X(esq - 12);   // semaforo de pedestres na esquina
    px(ctx, sx, baseCalc - 66, 2, 66, '#2a2628'); px(ctx, sx - 3, baseCalc - 72, 8, 12, '#1a1618');
    const vermelho = Math.floor(t * 0.6) % 2 === 0;
    px(ctx, sx - 1, baseCalc - 70, 4, 4, vermelho ? '#ff4a3a' : '#5a1e1a'); px(ctx, sx - 1, baseCalc - 65, 4, 4, vermelho ? '#1e4a2a' : '#3ce07a');
    brilhoPonto(sx + 1, baseCalc - (vermelho ? 68 : 63), 10, vermelho ? '#ff4a3a' : '#3ce07a', 0.3, 3); }
  { const sx = X(pontoX);   // placa do ponto de onibus
    px(ctx, sx, baseCalc - 62, 2, 62, '#4a4e54');
    px(ctx, sx - 7, baseCalc - 74, 16, 12, '#1e3a8a'); px(ctx, sx - 6, baseCalc - 73, 14, 10, '#2e5ac0');
    px(ctx, sx - 3, baseCalc - 71, 8, 4, '#f3ead8'); px(ctx, sx - 3, baseCalc - 67, 2, 2, '#f3ead8'); px(ctx, sx + 3, baseCalc - 67, 2, 2, '#f3ead8');
    const bx = sx + 20;   // banco: encosto de ripas, assento, pes
    px(ctx, bx + 1, baseCalc - 24, 2, 12, '#3a2a1e'); px(ctx, bx + 25, baseCalc - 24, 2, 12, '#3a2a1e');
    for (let k = 0; k < 3; k++) { px(ctx, bx, baseCalc - 25 + k * 4, 28, 3, '#7a5a3a'); px(ctx, bx, baseCalc - 25 + k * 4, 28, 1, '#9a7a52'); }
    px(ctx, bx, baseCalc - 13, 28, 3, '#6a4a2e'); px(ctx, bx, baseCalc - 13, 28, 1, '#8a6a42');
    px(ctx, bx + 3, baseCalc - 10, 2, 10, '#2a2020'); px(ctx, bx + 23, baseCalc - 10, 2, 10, '#2a2020'); }
  // onibus (faixa de tras da rua) e ambulancia
  if (B.estado !== 'foi') { const bx = X(B.x); if (bx < vistaL + 10 && bx + 170 > -10) desenharOnibusRua(bx, baseVia, t, B); }
  const A = C.amb;
  if (A && A.estado !== 'foi') { const ax = X(A.x); if (ax < vistaL + 20 && ax + 130 > -10) desenharAmbulancia(ax, baseVia - 1, cena.t); }
  // calcada de perto (onde o pessoal anda): meio-fio, chao com juntas
  px(ctx, 0, meioFio, vistaL, 3, '#8e8696'); px(ctx, 0, meioFio + 3, vistaL, 4, '#6a6270');
  px(ctx, 0, meioFio + 7, vistaL, vistaA, '#7c7482');
  for (let k = -(Math.round(camX) % 14 + 14) % 14; k < vistaL; k += 14) px(ctx, k, meioFio + 7, 1, vistaA, '#6e6674');
  px(ctx, 0, meioFio + 21, vistaL, 1, '#6e6674');
  for (const a of atoresEmOrdem()) desenharAtor(a, X(a.x), pes);
  luzAplicar(0.55);
  aplicarZoom(X, pes);
  cena.luzDoLugar = A && A.estado === 'vindo' ? 'rua a noite chegando, luzes vermelha e azul da ambulancia piscando em tudo' : 'rua as 18:00, ceu frio de fim de tarde, postes e lojas acesas';
}

// ---------- o MERCADO ----------
function desenharMercado() {
  const cfg = cena.def.mercado || {}, LC = cena.def.luz || {}, C = c2(), t = cena.t;
  const ini = cfg.inicio !== undefined ? cfg.inicio : -24, fim = cfg.fim || 900, arrozX = cfg.arroz || 74, gelX = cfg.geladeira || 822;
  const camX = camera2(ini, fim, 52);
  const X = wx => Math.round(wx - camX);
  const oy = topoDoLugar(130), pes = oy + 112, chaoFundo = oy + 100;
  luzComecar(LC.ambiente || '#c4bcc8');
  px(ctx, 0, 0, vistaL, vistaA, '#1a1618');
  // parede do fundo, faixa decorativa e piso
  px(ctx, 0, oy + 8, vistaL, chaoFundo - oy - 8, '#d8d2c4');
  px(ctx, 0, oy + 14, vistaL, 3, '#c84a3a'); px(ctx, 0, oy + 17, vistaL, 1, '#a83a2e');
  px(ctx, 0, chaoFundo - 18, vistaL, 18, '#aaa498');
  px(ctx, 0, chaoFundo, vistaL, vistaA, '#9c978f');
  for (let y = chaoFundo, k = 0; y < vistaA; y += 6 + k * 2, k++) px(ctx, 0, y, vistaL, 1, '#8a857e');
  for (let x = -((Math.round(camX) % 20) + 20) % 20; x < vistaL; x += 20) px(ctx, x, chaoFundo, 1, vistaA, '#948f88');
  // teto com os tubos de luz (um deles pisca)
  px(ctx, 0, 0, vistaL, oy + 8, '#3c3846'); px(ctx, 0, 0, vistaL, Math.max(0, oy - 14), '#322e3c'); px(ctx, 0, oy - 4, vistaL, 1, '#4a4656'); px(ctx, 0, oy + 8, vistaL, 1, '#2a2632');
  const tubos = [];
  for (let k = Math.floor((camX - 60) / 130); k <= Math.ceil((camX + vistaL) / 130); k++) {
    const x = X(k * 130 + 60), v = k === 3 ? (hash(Math.floor(t * 14), 3, 5) < 0.16 ? 0.35 : 1) : 1;
    px(ctx, x - 22, oy + 4, 44, 3, v > 0.5 ? '#f4fbff' : '#8a949c'); px(ctx, x - 24, oy + 3, 48, 1, '#5a5e66');
    tubos.push([x, v]);
  }
  // gondolas e produtos (fundo): placa de categoria no topo, prateleiras com trilho de preco e produtos agrupados (caixa, lata, saco, garrafa)
  const produtos = ['#d8502a', '#e8c040', '#4a8a4a', '#3a6ac0', '#ece6d6', '#9a4ac0', '#d88a2a'];
  const placas = ['#c84a3a', '#2e8a5a', '#d8a830', '#3a6ac0', '#9a4ac0'];
  const produto = (tipo, x, y, w, h, cor) => {   // y = onde ele pisa na prateleira
    if (tipo === 1) {            // lata: corpo curto, tampa e fundo prateados
      px(ctx, x, y - h, w, h, cor); px(ctx, x, y - h, w, 1, '#d8dce4'); px(ctx, x, y - 1, w, 1, '#9aa0aa'); px(ctx, x + 1, y - h + 1, 1, h - 2, '#ffffff55');
      px(ctx, x + 1, y - h + 3, w - 2, 2, '#f4f0e0'); return;
    }
    if (tipo === 3) {            // garrafa: gargalo fino e tampa
      px(ctx, x, y - h + 3, w, h - 3, cor); px(ctx, x + Math.floor(w / 2) - 1, y - h, 2, 3, cor); px(ctx, x + Math.floor(w / 2) - 1, y - h, 2, 1, '#f4f0e0'); px(ctx, x + 1, y - h + 3, 1, h - 4, '#ffffff55');
      px(ctx, x, y - Math.floor(h / 2) - 1, w, 3, '#f4f0e0'); return;
    }
    px(ctx, x, y - h, w, h, cor); px(ctx, x, y - h, w, 1, '#ffffff66'); px(ctx, x, y - h, 1, h, '#ffffff33'); px(ctx, x + w - 1, y - h, 1, h, '#00000033');
    px(ctx, x + 1, y - h + 3, w - 2, Math.max(3, h - 7), tipo === 2 ? '#e8dcc0' : '#f4f0e0');   // faixa do rotulo
    px(ctx, x + 2, y - h + 4, Math.max(1, w - 4), 2, cor);
  };
  for (let g = Math.floor((camX - 10) / 64) - 1; g <= Math.ceil((camX + vistaL) / 64); g++) {
    const gx = g * 64 + 4, sx = X(gx);
    const ehArroz = gx + 60 > arrozX - 70 && gx < arrozX + 70, ehGel = gx + 64 > gelX - 30 && gx < gelX + 30;
    if (ehGel || (g >= 5 && g <= 5)) continue;             // vao da geladeira e uma passagem
    if (gx + 64 < ini - 10 || gx > fim + 10) continue;
    px(ctx, sx, oy + 22, 60, chaoFundo - oy - 22, '#5a5a66'); px(ctx, sx + 1, oy + 23, 58, chaoFundo - oy - 24, '#7a7a86');
    px(ctx, sx + 1, oy + 23, 58, 6, placas[Math.floor(hash(g, 7, 90) * placas.length)]); px(ctx, sx + 1, oy + 28, 58, 1, '#00000044');   // placa da categoria
    for (let n = 0; n < 4; n++) {   // 4 prateleiras
      const y = oy + 40 + n * 17;
      px(ctx, sx, y, 60, 2, '#b8b8c2'); px(ctx, sx, y + 2, 60, 2, '#e8c040'); px(ctx, sx, y + 4, 60, 1, '#4a4a54');   // borda da prateleira + trilho amarelo de preco
      for (let k = 0; k < 5; k++) px(ctx, sx + 4 + k * 11, y + 2, 5, 2, '#f4f0e0');                                    // etiquetinhas
      if (ehArroz && (n === 1 || n === 2)) continue;   // o arroz e desenhado por cima
      let xx = sx + 2, grp = 0;
      while (xx < sx + 56) {   // produtos agrupados: 2 a 4 iguais lado a lado, como numa gondola de verdade
        const tipo = Math.floor(hash(g * 11 + grp, n, 91) * 4), cor = produtos[Math.floor(hash(g + grp, n * 3, 93) * produtos.length)];
        const w = tipo === 1 ? 5 : tipo === 3 ? 5 : 7 + Math.floor(hash(grp, g + n, 97) * 3), h = tipo === 1 ? 8 : tipo === 3 ? 13 : 10 + Math.floor(hash(g, grp + n, 92) * 4);
        const q = 2 + Math.floor(hash(g + n, grp, 98) * 3);
        for (let i = 0; i < q && xx + w <= sx + 58; i++) { produto(tipo, xx, y, w, h, cor); xx += w + 1; }
        xx += 2; grp++;
      }
    }
    px(ctx, sx, chaoFundo - 6, 60, 6, '#4a4a54'); px(ctx, sx, chaoFundo - 6, 60, 1, '#6a6a76');   // rodape da gondola
  }
  // secao do arroz: sacos grandes na prateleira do meio, etiqueta com o preco, placa
  { const sx = X(arrozX - 66), y = oy + 72;   // prateleira do meio; a etiqueta fica logo embaixo (a camera aproxima nela)
    px(ctx, sx - 2, oy + 20, 136, 12, '#1e3a8a'); px(ctx, sx - 1, oy + 21, 134, 10, '#2e5ac0'); escreverPx(ctx, 'ARROZ', sx + 55, oy + 24, '#f3ead8');
    for (let k = 0; k < 7; k++) {
      const bx = sx + 4 + k * 19;
      px(ctx, bx, y - 21, 17, 21, '#e8dcc0'); px(ctx, bx, y - 21, 17, 2, '#f4ecd8'); px(ctx, bx, y - 9, 17, 6, '#3a7a4a'); px(ctx, bx + 4, y - 7, 9, 2, '#e8dcc0');
      px(ctx, bx, y - 21, 1, 21, '#c8bc9c'); px(ctx, bx + 16, y - 21, 1, 21, '#c8bc9c');
    }
    px(ctx, sx - 2, y, 136, 2, '#a0a0aa');
    const tx = X(arrozX), tw = larguraTexto('R$ 29,90') + 6;   // etiqueta de preco (preco inventado, esperando o OK do LM)
    px(ctx, tx - Math.floor(tw / 2) - 1, y + 2, tw + 2, 11, '#2a2a30'); px(ctx, tx - Math.floor(tw / 2), y + 3, tw, 9, '#f4f0e0');
    escreverPx(ctx, 'R$ 29,90', tx - Math.floor(tw / 2) + 3, y + 5, '#c8302a'); }
  // geladeira de bebidas (porta de vidro, luz fria de dentro; abre quando o Chaz pega a lata)
  { const gx = X(gelX), gw = 44, gt = oy + 22, gh = chaoFundo - gt + 1, gel = C.gel;
    px(ctx, gx - 24, oy + 18, 48, 8, '#1e3a8a'); escreverPx(ctx, 'BEBIDAS', gx - 14, oy + 20, '#f3ead8');
    px(ctx, gx - gw / 2 - 2, gt, gw + 4, gh, '#bcbcb4'); px(ctx, gx - gw / 2 - 2, gt, gw + 4, 2, '#e8e8e2');
    px(ctx, gx - gw / 2, gt + 3, gw, gh - 4, '#bfe8ff'); px(ctx, gx - gw / 2, gt + 3, gw, 8, '#e4f6ff');
    for (let n = 0; n < 4; n++) {   // prateleiras: latas e garrafas
      const y = gt + 16 + n * 15;
      px(ctx, gx - gw / 2, y, gw, 2, '#8aa6b0');
      for (let k = 0; k < 9; k++) {
        const cor = n === 3 ? '#d8382c' : produtos[Math.floor(hash(k, n, 94) * produtos.length)], h = n === 3 ? 8 : 9 + Math.floor(hash(k, n, 95) * 3);
        if (n === 3 && k === 0 && C.latasTiradas) continue;   // a lata que o Chaz pegou
        px(ctx, gx - gw / 2 + 2 + k * 5, y - h, 4, h, cor); px(ctx, gx - gw / 2 + 2 + k * 5, y - h, 1, h, '#ffffff66');
      }
    }
    const tw = larguraTexto('R$ 10,00') + 6, ty = gt + 16 + 3 * 15 + 3;   // preco da lata
    px(ctx, gx - Math.floor(tw / 2) - 1, ty, tw + 2, 11, '#2a2a30'); px(ctx, gx - Math.floor(tw / 2), ty + 1, tw, 9, '#f4f0e0');
    escreverPx(ctx, 'R$ 10,00', gx - Math.floor(tw / 2) + 3, ty + 3, '#c8302a');
    // porta de vidro: fechada cobre tudo; aberta (gel) encolhe pro lado esquerdo
    const pw = Math.max(5, Math.round((gw - 2) * (1 - gel * 0.88)));
    ctx.globalAlpha = 0.28; px(ctx, gx - gw / 2, gt + 3, pw, gh - 4, '#dff4ff'); ctx.globalAlpha = 1;
    px(ctx, gx - gw / 2, gt + 3, pw, 1, '#f4fbff'); px(ctx, gx - gw / 2 + pw - 1, gt + 3, 1, gh - 4, '#8aa6b0'); px(ctx, gx - gw / 2 + pw - 3, gt + 34, 1, 14, '#6a7078');
    luzPonto(gx, gt + 30, 60 + 24 * gel, LC.geladeira || '#bfe8ff', 4, 1);
    if (gel > 0.05) { brilhoPonto(gx, gt + 40, 30, '#bfe8ff', 0.18 * gel, 3); for (let k = 0; k < 5; k++) { ctx.globalAlpha = 0.2 * gel; px(ctx, gx - 22 + Math.round(hash(k, 1, 96) * 36) + Math.round(Math.sin(t * 1.4 + k) * 3), chaoFundo - 6 - Math.round(((t * 7 + k * 5) % 22)), 7, 2, '#f4fbff'); } ctx.globalAlpha = 1; } }
  // luz dos tubos
  for (const [x, v] of tubos) { luzPonto(x, oy + 8, 74, misturar(LC.ambiente || '#c4bcc8', LC.tubo || '#eaf4ff', 0.8 * v), 5, 0.7); brilhoPonto(x, oy + 8, 22, '#f4fbff', 0.1 * v, 2); }
  luzPintar(0, oy + 8, vistaL, chaoFundo - oy - 8, misturar(LC.ambiente || '#c4bcc8', LC.tubo || '#eaf4ff', 0.22));
  // gente: faixa de tras primeiro (carrinhos), depois a da frente
  const lista = Object.keys(cena.atores).map(k => cena.atores[k]).sort((p, q) => p.dy - q.dy);
  let veu = C.zoom.z > 1.5 || !lista.some(a => !a.oculto && a.dy < 0);   // sem veu no zoom (a faixa de tras nem aparece) nem quando ninguem anda atras
  for (const a of lista) {
    if (!veu && a.dy >= 0) { ctx.globalAlpha = 0.2; px(ctx, 0, oy + 8, vistaL, vistaA, '#a8a29a'); ctx.globalAlpha = 1; veu = true; }   // a faixa de tras fica mais apagada: separa quem anda atras de quem esta na frente
    desenharAtor(a, X(a.x), pes);
  }
  luzAplicar(0.4);
  aplicarZoom(X, pes);
  cena.luzDoLugar = 'mercado com luz de tubo fluorescente (um pisca), geladeira de bebidas com luz fria' + (C.gel > 0 ? ' aberta' : '');
}

// ---------- apartamento: cafe pingando e a mochila no chao (chamado por desenharApartamento) ----------
function extrasCenario(lugar, ox, oy, chaoY) {
  if (lugar !== 'apartamento') return;
  const mo = cena.objetos.mochila;
  if (mo && mo.onde === 'chao') desenharMochilaLargada(ox + mo.x, chaoY - 1);
  if (!cena.def.cafe) return;
  const t = cena.t, cx = ox + 222, by = chaoY - 28;
  px(ctx, cx + 11, by - 26, 2, 26, '#6a4a2e'); px(ctx, cx - 1, by - 26, 14, 2, '#6a4a2e');                                      // suporte
  px(ctx, cx, by - 24, 10, 2, '#4a3220');
  px(ctx, cx + 1, by - 22, 8, 8, '#e8dcc0'); px(ctx, cx + 2, by - 14, 6, 2, '#e8dcc0'); px(ctx, cx + 3, by - 12, 4, 1, '#e8dcc0');   // coador de pano
  px(ctx, cx + 2, by - 17, 6, 4, '#8a5a34'); px(ctx, cx + 3, by - 13, 4, 2, '#6a3e22');                                         // pano manchado
  px(ctx, cx + 1, by - 10, 8, 10, '#9fb0b8'); px(ctx, cx + 2, by - 9, 6, 9, '#c8d6dc');                                           // jarra
  const nivel = 2 + Math.min(4, Math.floor(t * 0.35)); px(ctx, cx + 2, by - nivel, 6, nivel, '#3a2216');
  const gota = (t * 2.2) % 1; if (gota < 0.6) px(ctx, cx + 4, by - 11 + Math.round(gota * 8), 1, 2, '#6a3e22');
  for (let k = 0; k < 3; k++) {   // fumaca subindo
    const tt = (t * 0.7 + k * 0.33) % 1; ctx.globalAlpha = (1 - tt) * 0.55;
    px(ctx, cx + 3 + Math.round(Math.sin(t * 2 + k * 2) * 2), by - 28 - Math.round(tt * 12), 3, 2, '#f0f0f0'); ctx.globalAlpha = 1;
  }
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCenaExtra(est) {
  const C = c2();
  for (const k in est.atores) {
    const a = cena.atores[k], o = est.atores[k];
    if (a.controlado) o.controladoPeloJogador = true;
    if (a.carrinho) o.carrinho = true;
    if (a.patrulha) o.vaiEVem = 'sozinho, de ' + a.patrulha.de + ' a ' + a.patrulha.ate;
    if (a.lata) o.naMao = 'lata de refri (vermelha, generica)';
    if (a.arma) o.naMao = 'escopeta';
    if (a.anim === 'pegando') o.animacao = 'pegando';
    o.x = Math.round(a.x);
  }
  if (C.jog) {
    const a = cena.atores[C.jog.quem];
    est.jogavel = { quem: C.jog.quem, x: Math.round(a.x), ate: C.jog.ate, faltam: Math.max(0, Math.round(C.jog.ate - a.x)), correndo: a.anim === 'correr',
      setaPiscando: C.jog.dica && !C.jog.andou, controles: 'setas ou A/D andam, Shift corre; no celular: direcional e botao Correr' };
  }
  if (cena.def.cenario === 'rua') {
    est.rua = { hora: (cena.def.rua || {}).hora || '18:00', onibus: C.bus.estado === 'parado' ? 'parado no ponto' : C.bus.estado === 'partindo' ? 'indo embora' : 'foi embora' };
    if (C.amb) est.rua.ambulancia = C.amb.estado === 'vindo' ? 'passando (sirene)' : 'ja passou';
  }
  if (cena.def.cenario === 'mercado') est.mercado = { geladeira: C.gel > 0.5 ? 'aberta' : C.gel > 0 ? 'abrindo/fechando' : 'fechada', latasTiradas: C.latasTiradas };
  if (typeof estadoCena3 === 'function') estadoCena3(est);
  if (typeof estadoCena4 === 'function') estadoCena4(est);
  if (typeof estadoCena5 === 'function') estadoCena5(est);
  if (C.zoom.z > 1.001) est.zoom = { fator: +C.zoom.z.toFixed(2), em: { x: C.zoom.x, y: C.zoom.y } };
}
