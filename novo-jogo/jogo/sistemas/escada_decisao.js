// A ESCOLHA NA ESCADA (Cena 6, caminho fugir; pedida e aprovada pelo LM em 23/12/2026): atirar ou nao no vizinho.
// Filmada no palco (sistemas/palco.js), por cima do ombro do LM, com o tempo quase parado e os mesmos dois botoes da 8B.
// Quem decide ATIRAR, ou deixa o tempo acabar, segue o roteiro de antes: o urso sobe um degrau e o LM atira.
// Quem ABAIXA A ARMA segue pro caminho novo. Quem comprou CURATIVO no mercado tem uma terceira saida: jogar pro urso. Ele tira o pano e o corte e reto,
// de vidro, nao e mordida (ideia aprovada pelo LM em 24/12/2026; a fala do braco, tambem dele). Quem nao comprou ve um cadeado. O que muda no resto da historia vem de historia.urso ('morto' ou 'vivo'):
// nos dados, "urso_vivo": false pula o passo se ele esta vivo, "urso_vivo": {...} troca campos do passo, "so_urso_vivo": true e so do caminho novo.
// Quem jogou o curativo esta no caminho do urso vivo; "com_curativo": {...} ou false troca ou pula por cima dele (C.curado).

// o passo do roteiro como ele fica neste caminho da historia (null = este passo nao acontece). Quem chama: proximoPasso (sistemas/cena.js)
function passoDoCaminho(p) {
  if (!passoCabe(p)) return null;   // as escolhas de antes (sistemas/escolhas_cena.js)
  if (historia.janela === 'deu') { if (p.balas_dadas === false) return null; if (p.balas_dadas) p = Object.assign({}, p, p.balas_dadas); }   // Rilley ficou com as balas (sistemas/janela3d.js)
  if (p.so_contou && !(PULA_GRITO && historia.mochila === 'contou')) return null; if (p.contou === false && PULA_GRITO && historia.mochila === 'contou') return null;   // a Frankie ja sabia da escopeta (sistemas/mochila3d.js)
  const vivo = historia.urso === 'vivo';
  if (vivo ? p.urso_vivo === false : p.so_urso_vivo) return null;
  const q = vivo && p.urso_vivo ? Object.assign({}, p, p.urso_vivo) : p;
  if (cena.c6 && cena.c6.curado) { if (q.com_curativo === false) return null; if (q.com_curativo) return Object.assign({}, q, q.com_curativo); }
  return q;
}

const ESCADA_SEG = 6;   // o mesmo tempo da escolha do telhado
const ICONE_MIRA = 'M18 7h4v7h-4zM18 26h4v7h-4zM7 18h7v4H7zM26 18h7v4h-7zM18 18h4v4h-4z', ICONE_BAIXA = 'M20 32l9-11h-6V10h-6v11h-6z', ICONE_CRUZ = 'M17 9h6v8h8v6h-8v8h-6v-8H9v-6h8z', ICONE_CADEADO = 'M11 18h2v-4a7 7 0 0 1 14 0v4h2v13H11zM17 18h6v-4a3 3 0 0 0-6 0zM18.5 22v5h3v-5z';
const temCurativo = () => !!historia.compras && historia.compras.includes('curativo');
function escolherNaEscada(p) {   // a acao "decidirEscada"
  const C = c6(), esta = cena; C.decidindo = true; cena.esperando = { tipo: 'jogavel' };
  evento('cena_escolha', { cena: cena.id, id: 'escada', opcoes: ['Abaixar a arma', 'Atirar'].concat(temCurativo() ? ['Jogar o curativo'] : []), segundos: ESCADA_SEG });
  const P = palcoDoJogo(); if (!P) return true;   // nos testes quem responde e jogo.decidirEscada
  P.rodar(roteiroEscada, () => { if (cena === esta) decidirEscada(P.decidiu); });
  return true;
}
function decidirEscada(r) {   // r: 'abaixar', 'atirar', 'curativo' ou 'tempo'
  const C = cena.c6; if (!C || !C.decidindo) return;
  if (r === 'curativo' && !temCurativo()) r = 'tempo';
  if (r === 'tempo' && historia.onibus === 'passou') r = 'abaixar';   // o urso do ponto de onibus: sem apertar nada, ele abaixa
  const poupou = r === 'abaixar' || r === 'curativo'; C.decidindo = false; historia.urso = poupou ? 'vivo' : 'morto'; C.curado = r === 'curativo';
  if (!poupou && C.urso) { C.urso.x -= 16; C.urso.q = 5; }   // o degrau que ele subiu
  escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: 'lm', conversa: 'cena:' + cena.id, com: 'urso', no: 'escada', pergunta: '', escolha: r, marca: C.curado ? 'curativo' : poupou ? 'abaixou' : 'atirou', opcoes: [] });
  evento('cena_escolheu', { cena: cena.id, id: 'escada', escolha: r });
  irPraRotulo(poupou ? 'abaixou' : 'atirou');
}

// ---------- o lugar: o patamar, os degraus descendo, a parede do 2 ----------
// x -1,7 a 2,1; z cresce descendo a escada. O patamar do LM e y = 0
const ES6 = { z0: 0.75, passo: 0.46, alto: 0.27, n: 10, x0: -1.75, x1: 2.15, fundo: 6.1 };
const degrauEs6 = z => (z < ES6.z0 ? 0 : -Math.min(ES6.n, Math.floor((z - ES6.z0) / ES6.passo) + 1) * ES6.alto);
function montarEscada3D(P) {
  const { TX, cl, sm } = P, S = { tv: 0, t: 0, treme: 0 }, L3 = [0, 0, 0], piso = -ES6.n * ES6.alto, h2 = (i, k) => hash(i, k, 91);
  // a lanterna do celular do Chaz vem de tras do LM e pega o urso; o resto e o breu da escada, com um azul da TV la em cima
  const O = [-1.0, 1.5, -2.6], A = [0.9, 0.4, 1.6], D = [A[0] - O[0], A[1] - O[1], A[2] - O[2]], n = Math.hypot(...D);
  const luz = S.luz = (x, y, z) => {
    const a = x - O[0], b = y - O[1], c = z - O[2], d = Math.hypot(a, b, c), cs = (a * D[0] + b * D[1] + c * D[2]) / (d * n || 1), k = sm((cs - 0.9) / 0.085) * 1.75 / (1 + d * d * 0.045), tv = 0.5 / (1 + ((x - 1.9) ** 2 + (y - 1.3) ** 2 + (z + 2.4) ** 2) * 0.3);
    L3[0] = 0.13 + k * 0.96 + tv * 0.35; L3[1] = 0.14 + k * 0.97 + tv * 0.5; L3[2] = 0.215 + k + tv * 0.95; return L3;
  };
  const T = {}, W = ES6.x1 - ES6.x0, comp = ES6.fundo + 4, TETO = 4.6, alt = TETO - piso;
  const reboco = (r, w, h, s) => { r(0, h, w, h, '#4c4a58'); for (let y = 0; y < h; y += 12) r(0, y, w, 1, '#413f4c'); for (let i = 0; i < 160; i++) r(h2(i, s) * w, h2(i, s + 1) * h, 2 + i % 3, 1, i % 3 ? '#454350' : '#555362'); };
  const lado = (x, vira) => P.textura(comp * TX, alt * TX, (r, g, w, h) => {
    reboco(r, w, h, vira ? 1 : 5); const X = z => (vira ? (z + 4) : comp - (z + 4)) * TX;
    for (let z = -4; z < ES6.fundo; z += 0.1) { const y = (degrauEs6(z) - piso) * TX, a = X(z); r(a - 4, y + 30, 5, 26, '#3a3846'); r(a - 4, y + 31, 5, 2, '#6a5a3a'); }   // barrado gasto acompanhando os degraus
    if (vira) { g.save(); g.translate(X(3.5), h - (0.75 - piso) * TX); g.scale(-1, 1); g.fillStyle = '#a8a08a'; g.font = '700 62px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('2', 0, 0); g.restore(); }
  }, (u, v) => luz(x, TETO - v * alt, vira ? u * comp - 4 : ES6.fundo - u * comp));
  T.dir = lado(ES6.x1, true); T.esq = lado(ES6.x0, false);
  T.fundo = P.textura(W * TX, alt * TX, (r, g, w, h) => { reboco(r, w, h, 9); const a = 26; r(a - 4, 82, 48, 82, '#4a3a2a'); r(a, 78, 40, 78, '#0b0c12'); r(36, 98, 20, 9, '#20303a'); r(38, 96, 16, 5, '#c85a3a'); }, (u, v) => { const l = luz(ES6.x0 + u * W, TETO - v * alt, ES6.fundo), e = 0.55 / (1 + ((u * W - 1.28) ** 2 + (TETO - v * alt - (piso + 2.6)) ** 2) * 1.4); l[0] += e; l[1] += e * 0.4; l[2] += e * 0.25; return l; });
  const pedra = (r, w, h, s) => { r(0, h, w, h, '#5c5964'); for (let i = 0; i < w * h / 60; i++) r(h2(i, s) * w, h2(i, s + 1) * h, 2, 1, i % 2 ? '#53505b' : '#66636f'); };
  T.patamar = P.textura(W * TX, (4 + ES6.z0) * TX, (r, g, w, h) => { pedra(r, w, h, 13); r(0, h, w, 3, '#8a8692'); }, (u, v) => luz(ES6.x0 + u * W, 0.02, ES6.z0 - v * (4 + ES6.z0)));
  T.pisa = []; T.espelho = [];
  for (let i = 0; i < ES6.n; i++) {
    const y = -(i + 1) * ES6.alto, z = ES6.z0 + i * ES6.passo, f = i === ES6.n - 1 ? ES6.fundo - z : ES6.passo;
    T.pisa[i] = [P.textura(W * TX, f * TX, (r, g, w, h) => { pedra(r, w, h, 20 + i); r(0, h, w, 2, '#928e9a'); r(0, 2, w, 2, '#3a3842'); }, (u, v) => luz(ES6.x0 + u * W, y, z + f - v * f)), y, z, f];
  }
  P.folha('urso', imgs.ursoEscada, 80);
  { const c = document.createElement('canvas'); c.width = 16; c.height = 13; const g = c.getContext('2d'); g.fillStyle = '#100a15'; g.fillRect(0, 0, 16, 13); pintaItemMerc(g, 'curativo', 1, 1); P.folha('caixinha', c); }
  S.coisas = () => {
    const m = [1, 1, 1 + S.tv * 0.14];
    P.chapa([ES6.x0, 0, ES6.z0], [W, 0, 0], [0, 0, -4 - ES6.z0], T.patamar, { m });
    for (const [t, y, z, f] of T.pisa) P.chapa([ES6.x0, y, z + f], [W, 0, 0], [0, 0, -f], t, { m });
    if (!S.semDir) P.chapa([ES6.x1, TETO, -4], [0, 0, comp], [0, -alt, 0], T.dir, { m }); P.chapa([ES6.x0, TETO, ES6.fundo], [0, 0, -comp], [0, -alt, 0], T.esq, { m }); P.chapa([ES6.x0, TETO, ES6.fundo], [W, 0, 0], [0, -alt, 0], T.fundo, { m });
    // corrimao dos dois lados, descendo junto
    const c = ES6.n * ES6.passo, q = -ES6.n * ES6.alto;
    for (const [x, k] of [[ES6.x0 + 0.1, 1], [ES6.x1 - 0.1, 0.8]]) {
      if (S.semDir && x > 0) continue;   // filmado de fora da parede da direita (sistemas/escada3d.js)
      const l = luz(x, 0.4, 1.6), cor = [0.34 * l[0] * k * 1.5, 0.25 * l[1] * k * 1.5, 0.18 * l[2] * k * 1.5]; P.chapa([x, 0.95, -4], [0, 0, 4 + ES6.z0], [0, -0.07, 0], cor); P.chapa([x, 0.95, ES6.z0], [0, q, c], [0, -0.07, 0], cor);
      for (let z = -1.4; z < 5.2; z += 0.92) { const y = z < ES6.z0 ? 0 : (z - ES6.z0) * q / c; P.chapa([x, y + 0.92, z], [0, 0, 0.05], [0, -0.95, 0], [cor[0] * 0.7, cor[1] * 0.7, cor[2] * 0.7]); }
    }
  };
  S.chao = (x, z, t, o) => { o[0] = o[1] = 0.02; o[2] = 0.03; }; S.ceu = (a, e, o) => { o[0] = 0.02; o[1] = 0.02; o[2] = 0.035; };
  S.placa = { texturas: () => ({}), valores: () => ({}), glsl: 'vec3 chao(float X, float Q, float t){ return vec3(.02, .02, .03); } vec3 ceu(float az, float el){ return vec3(.02, .02, .035); }' };   // o mesmo, na placa de video (motor/placa3d.js)
  S.passo = dt => { S.t += dt; const f = Math.abs(Math.sin(S.t * 5.3) * Math.sin(S.t * 1.7)); S.tv += (f - S.tv) * Math.min(1, dt * 14); };
  return S;
}

// ---------- o roteiro ----------
async function roteiroEscada(P, liga) {
  const { mix, sm, cl, PXU } = P; P.decidiu = null; P.cheio = P.emPe = true; P.cabe();
  await P.traz(DADOS.escada6);
  const S = P.lugar = P.escada6 || (P.escada6 = montarEscada3D(P));
  const lm = P.ator('lm', { x: -0.62, z: 0, sombra: 0, vira: false, luz: 0.72 }), U = { z: 1.5, q: 5, dy: 0 }, B = { lenta: 0, arma: 0, k: 0, olha: 0, voo: null };   // lenta: o relogio do mundo la dentro
  lm.gesto = () => ['lmMira', B.arma, false]; folhasMachado3d(P); lm.extra = a => machadoNasCostas(P, a);
  S.figuras = () => { const a = P.A.urso, y = degrauEs6(U.z) + U.dy; P.poe('urso', U.q, 0.95, y - a.pe * PXU, U.z, 64 * PXU, { sombra: 0, luz: 1.08 });
    if (B.voo) P.poe('caixinha', 0, B.voo[0], B.voo[1], B.voo[2], 9 * PXU, { sombra: 0, luz: 0.85 });
    for (let i = 0; i < 26; i++) { const t = B.lenta * 0.12 + i * 0.37, x = -0.6 + hash(i, 1, 17) * 2.4 + Math.sin(t + i) * 0.12, z = 0.4 + hash(i, 2, 17) * 2.6, yy = -0.2 + (hash(i, 3, 17) * 1.9 + t * 0.1) % 1.9, l = S.luz(x, yy, z); if (l[0] > 0.6) P.ponto(x, yy, z, [0.16, 0.17, 0.19], 0.012); } };   // poeira na luz da lanterna
  const cam = () => { const k = sm(B.k); return { x: mix(0.4, 0.5, k), y: mix(1.78, 1.62, k), z: mix(-2.45, -1.98, k), yaw: mix(0.085, 0.105, k), pit: mix(-0.225, -0.2, k), rol: 0.012 * Math.sin(B.lenta * 0.7) }; };
  const vive = (dt, vel) => { B.lenta += dt * vel; U.q = B.lenta % 1.5 < 0.9 ? 5 : 4; U.dy = Math.sin(B.lenta * 5) * 0.008; if (B.arma < 2) B.arma = Math.sin(B.lenta * 9) + Math.sin(B.lenta * 5.3) > 0.55 ? 1 : 0; };   // ele ofega; a arma treme
  P.corta(cam); P.escuro = P.escuroAlvo = 0; liga();
  somAmbiente([{ som: 'amb_elevador', vol: 0.2 }]);
  await P.plano(0.95, (k, t, dt) => vive(dt, 1));
  // o tempo quase para: so o coracao, a respiracao e o relogio
  const conhece = historia.onibus === 'passou', SEG = conhece ? ESCADA_SEG + 3 : ESCADA_SEG;
  if (conhece) { const V = { a: 0, k: 0, luz: 0 }, f = lembraDoPonto(V, P); P.sobre = f; tocarSom('onibus_freio', { volume: 0.35, taxa: 0.8 }); await P.plano(1.7, (k, t, dt) => { vive(dt, 0.3); V.k = k; V.t = t; V.a = t < 0.12 ? 0 : t < 1.42 ? 1 : 1 - (t - 1.42) / 0.28; V.luz = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.2) * 0.9; }); P.sobre = null; }   // ele ja viu essa cara hoje
  P.corAlvo = 0.42; P.camera(cam, 0.5); P.volume('amb_elevador', 0.05, 0.3); tocarSom('decide_abre', {}); let bate = 0;
  let r = await P.decide([{ id: 'abaixar', texto: 'ABAIXAR A ARMA', icone: ICONE_BAIXA }, { id: 'atirar', texto: 'ATIRAR', icone: ICONE_MIRA }, temCurativo() ? { id: 'curativo', texto: 'JOGAR O CURATIVO', icone: ICONE_CRUZ } : { id: 'nada', trancada: true, icone: ICONE_CADEADO }], SEG, (k, t, dt) => {
    B.k = k; vive(dt, 0.13); if (conhece && t < SEG - 3.4) { U.q = t % 1.9 < 1.2 ? 0 : 1; U.dy = Math.sin(t * 2.2) * 0.006; B.arma = t > 1.6 && t < 3.6 ? 2 : B.arma === 2 ? 0 : B.arma; }   /* o urso tambem conhece ele: as patas baixam, e o cano baixa um pouco e volta */ bate -= dt; if (bate < 0) { bate = mix(0.95, 0.42, k); tocarSom('coracao', { volume: mix(0.7, 1.15, k) }); P.trem = mix(0.5, 1.6, k); P.escuro = 0.1; }
  }); if (r === 'tempo' && conhece) r = 'abaixar'; P.decidiu = r;   // em quem ele deu passagem o dedo nao aperta sozinho
  P.corAlvo = 1;
  if (r === 'abaixar') {   // solta o ar: a arma desce devagar, a cor volta
    P.volume('amb_elevador', 0.3, 0.6); tocarSom('ofegar_cachorro_grande', { volume: 0.7 }); P.camera({ x: 0.34, y: 1.74, z: -2.5, yaw: 0.075, pit: -0.215 }, 1.1);
    await P.plano(1.75, (k, t, dt) => { vive(dt, 0.8); B.arma = t < 0.28 ? 0 : t < 0.62 ? 2 : 3; if (t > 0.75) U.q = t % 0.9 < 0.6 ? 0 : 1; });
  } else if (r === 'curativo') {   // a arma desce, a pata livre joga a caixinha, a camera vai atras dela e para no braco do urso
    const pata = [-1.12, 1.2, 0.1], pega = [0.5, degrauEs6(U.z) + 0.62, U.z - 0.05], fica = (dt, q) => { B.lenta += dt; U.q = q; U.dy = Math.sin(B.lenta * 5) * 0.005; };
    P.volume('amb_elevador', 0.3, 0.6); P.camera({ x: 0.12, y: 1.72, z: -2.7, yaw: 0.03, pit: -0.2 }, 0.5); tocarSom('mochila', { volume: 0.8 });
    await P.plano(0.85, (k, t, dt) => { vive(dt, 0.6); B.arma = t < 0.16 ? 2 : t < 0.42 ? 3 : 4; });
    await P.plano(0.22, (k, t, dt) => { vive(dt, 0.6); B.arma = 5; });
    B.arma = 6; tocarSom('machado_vento', { volume: 0.35, taxa: 1.5 }); P.camera({ x: 0.5, y: 0.95, z: -1.05, yaw: 0.13, pit: -0.17 }, 0.6);
    await P.plano(0.5, (k, t, dt) => { fica(dt, 4); lm.x = -0.62 - 0.6 * sm(k); B.voo = [mix(pata[0], pega[0], k), mix(pata[1], pega[1], k) + Math.sin(k * Math.PI) * 0.42, mix(pata[2], pega[2], k)]; });
    B.voo = null; tocarSom('lata_pega', { volume: 0.5, taxa: 0.8 }); await P.plano(0.95, (k, t, dt) => fica(dt, 8));
    P.camera({ x: 0.62, y: 0.42, z: -0.35, yaw: 0.1, pit: -0.13 }, 0.9); tocarSom('pano', { volume: 1.2, taxa: 0.8 }); tocarSom('ofegar_cachorro_grande', { volume: 0.6 });
    await P.plano(0.75, (k, t, dt) => fica(dt, 9)); await P.plano(0.45, (k, t, dt) => fica(dt, 10));   // um corte reto. Nenhuma mordida
    { const f = CENAS.escada6.passos.find(p => p.acao === 'decidirEscada').falaDoBraco; await P.fala(f.quem, f.texto, { seg: 2.3, fn: (k, t, dt) => fica(dt, 10) }); }
    P.camera({ x: 0.45, y: 0.95, z: -1.0, yaw: 0.13, pit: -0.17 }, 0.45); tocarSom('pano', { volume: 0.9, taxa: 1.2 }); await P.plano(1.15, (k, t, dt) => fica(dt, 11));
  } else {   // ele sobe um degrau. O dedo do LM. Quem mostra o tiro e a Frankie (a acao tiro6 corta pra ela)
    B.arma = 1; P.camera({ x: 0.58, y: 1.5, z: -1.75, yaw: 0.12, pit: -0.15 }, 0.3);
    await P.plano(0.4, (k, t, dt) => { B.lenta += dt; U.q = 5; const a = sm(k * 1.25); U.z = mix(1.5, 1.05, a); U.dy = degrauEs6(1.5) + ES6.alto * a - degrauEs6(U.z); });
  }
}
