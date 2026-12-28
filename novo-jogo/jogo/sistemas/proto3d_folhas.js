// SITIO 3D, AS FOLHAS: monta, uma vez, os quadros que o sitio jogavel (sistemas/proto3d.js) usa. Nada de desenho novo aqui: o LM e os amigos
// armados saem das folhas "sem braco" e dos bracos de sempre (sistemas/arma.js), e o infectado das mesmas camadas da fase (sistemas/zumbis.js).
// O que e novo vem pronto de assets/proto3d (ferramentas/desenhar_patas_3d.py e desenhar_lm_costas.py).

// uma tira de quadros. pinta(g, x do meio, pe, lado, quadro). espelha: faz tambem a versao virada certa (a marca no peito nao fica ao contrario);
// sem ela a placa vira na hora, e a folha ocupa metade (a textura das folhas, motor/placa3d.js, e uma so pra tudo: estourou, comeca a engasgar)
// fila: em vez de montar agora, guarda a folha em passos de 2 quadros (uma folha grande de uma vez da um engasgo na cena que esta passando)
function tira3d(P, nome, larg, alt, pes, n, pinta, espelha = true, fila = null) {
  const faz = f => { const c = P.tela(larg * n, alt), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return { c, vai: (a, b) => { for (let q = a; q < b; q++) pinta(g, larg * q + larg / 2, pes, f, q); } }; }, lados = [faz(1), espelha ? faz(-1) : null], fecha = () => { P.folha(nome, lados[0].c, larg, espelha ? lados[1].c : null); };
  if (!fila) { for (const l of lados) if (l) l.vai(0, n); fecha(); return; }
  for (const l of lados) if (l) for (let q = 0; q < n; q += 2) fila.push(() => l.vai(q, Math.min(n, q + 2))); fila.push(fecha);
}
const LARG3D = 76, ALT3D = 72, PES3D = 68, ARMA_DE3D = { chaz: 'escopeta', rilley: 'pistola', frankie: 'pistola' };
const nome3d = id => 'p3' + id[0].toUpperCase() + id.slice(1);   // chaz -> p3Chaz (Para, Anda, Corre, Mira, Costas, Vira)
// quem anda armado: o corpo "sem braco" da fase (nome + Arma1 / Arma2) e os bracos e a arma de sistemas/arma.js. Devolve o pintor de um quadro
function pintorArmado3d(id, arma) {
  const D = ARMAS[arma], A = ARTE_ARMAS[D.visual], aj = coresPata(id).ajuste || [0, 0], suf = D.pose.duas ? 'Arma2' : 'Arma1', base = { x: D.pose.x, alt: D.boca ? D.boca[1] + A.boca[1] - A.cabo[1] : D.pose.alt }, fixo = OMBRO_DE[id];
  return (g, X, pes, f, ciclo, q, op) => {   // ciclo: Parado, Andar, Correr
    const k = ciclo.toLowerCase(), W = fixo || (OMBROS[k] ? OMBROS[k][q] : OMBRO_PARADO), y = pes + (fixo ? (BALANCO_ATOR[id][k] || [])[q] || 0 : W[1] - OMBRO_PARADO[1]), oy = fixo ? y : pes, coice = op.coice || 0, p = Object.assign({}, base, op);
    const O = { perto: [X + f * (W[0] - 26), oy - 63 + W[1]], longe: [X + f * (W[2] - 26), oy - 63 + W[3]] };
    if (op.cartucho !== undefined) {   // a mesma recarga da fase: a pata busca o cartucho no cinto e leva ate a janela
      const h = [X + f * (p.x + aj[0]), y - (p.alt + aj[1])], d = pontoArte(D.visual, D.porta, p.ang, f), porta = [h[0] + d[0], h[1] + d[1]], cinto = [X + f * 4, y - 12 - aj[1]], c = op.cartucho;
      p.mao2 = [cinto[0] + (porta[0] - cinto[0]) * c, cinto[1] + (porta[1] - cinto[1]) * c]; p.na2 = op.leva ? D.capsula : null;
    }
    const H = montarSegurada(arma, id, X - f * coice, y, f, p, O);
    desenharSeguradaTras(g, H); g.drawImage((f > 0 ? imgs : espelho)[id + ciclo + suf], q * 52, 0, 52, 64, X - 26, pes - 63, 52, 64); desenharSeguradaFrente(g, H);
  };
}
// a folha de parado repete desenhos (a respiracao vai e volta): so os diferentes vao pra placa. ordem[quadro da fase] = qual deles
function quadrosDiferentes3d(P, nome) {
  const im = imgs[nome], n = im.width / 52 | 0, c = P.tela(im.width, 64), g = c.getContext('2d'), vistos = [], so = [], ordem = []; g.drawImage(im, 0, 0);
  for (let q = 0; q < n; q++) { const d = new Uint32Array(g.getImageData(q * 52, 0, 52, 64).data.buffer); let k = vistos.findIndex(v => v.every((x, i) => x === d[i])); if (k < 0) { k = vistos.length; vistos.push(d); so.push(q); } ordem.push(k); }
  return { so, ordem };
}
function folhasArmadas3d(P, id, arma, angulos, bombeia, fila) {   // fila: em vez de montar tudo agora, guarda cada folha como um passo (quem chama monta uma por vez)
  const N = nome3d(id), D = ARMAS[arma], com = pintorArmado3d(id, arma), faz = f => { if (fila) fila.push(f); else f(); }, T = (nome, n, pinta) => tira3d(P, N + nome, LARG3D, ALT3D, PES3D, n, pinta, (NUMERO3[id + 'Parado'] || []).some(Boolean), fila), solta = D.pose.solta, m = bombeia ? 3 : 2;
  let O; faz(() => { O = quadrosDiferentes3d(P, id + 'Parado' + (D.pose.duas ? 'Arma2' : 'Arma1')); }); faz(() => { tira3d(P, N + 'Para', LARG3D, ALT3D, PES3D, O.so.length, (g, X, p, f, q) => com(g, X, p, f, 'Parado', O.so[q], { ang: solta }), (NUMERO3[id + 'Parado'] || []).some(Boolean)); P.A[N + 'Para'].ordem = O.ordem; });
  T('Anda', 8, (g, X, p, f, q) => com(g, X, p, f, 'Andar', q, { ang: solta }));
  T('Corre', 8, (g, X, p, f, q) => com(g, X, p, f, 'Correr', q, { ang: D.pose.correndo }));
  T('Mira', angulos.length * m, (g, X, p, f, q) => { const a = angulos[q / m | 0], v = q % m; com(g, X, p, f, 'Parado', 0, v === 1 ? { ang: a - 5, coice: 2, clarao: true } : { ang: a, partes: v === 2 ? { bomba: [-4, 0] } : null }); });   // por angulo: mirando, fogo (e bombeando)
  return { T, com, solta };
}
const MIRAS3D = [-30, -15, 0, 15, 30], MIRAS_AMIGO3D = [-18, 0, 18];
function folhasDoLm3d(P, fila) {
  if (P.A.p3LmVira) return; const { T, com, solta } = folhasArmadas3d(P, 'lm', 'escopeta', MIRAS3D, true, fila);
  T('Recarga', 4, (g, X, p, f, q) => com(g, X, p, f, 'Parado', 0, { ang: solta, cartucho: [0, 0.5, 1, 0.5][q], leva: q < 3 }));
  T('AndaMira', 8, (g, X, p, f, q) => com(g, X, p, f, 'Andar', q, { ang: 0 }));   // anda pra um lado com a arma apontada pro outro
  const vira = () => virando3d(P, 'p3LmVira', [['p3LmPara', 0], ['lmCostasArma', 0]]); if (fila) fila.push(vira); else vira();
}
// Chaz, Rilley e Frankie armados. De frente sai das folhas da fase; DE COSTAS (nao tinha) sai de <nome>_costas.png: o braco direito do desenho
// sai, e entra o braco e a arma da fase, no mesmo jeito do LM de costas (lmCostasArma). Quadros: 0 parado, 1 a 4 andando, 5 mirando, 6 fogo
const COSTAS3D = {   // corta: [x0, y0, x1, y1] do braco solto; ombro; mao abaixada e mirando (no quadro de 64)
  chaz: { corta: [41, 39, 48, 51], ombro: [40, 42], baixa: [44, 46], mira: [45, 43], apoio: true },
  rilley: { corta: [40, 38, 46, 49], ombro: [39, 42], baixa: [47, 50], mira: [49, 41] },
  frankie: { corta: [39, 43, 45, 50], ombro: [38, 43], baixa: [46, 50], mira: [48, 42] },
  lm: { corta: [39, 37, 46, 50], ombro: [38, 41], baixa: [44, 47], mira: [46, 42], apoio: true },   // no lugar de outro (sistemas/papeis.js)
};
function costasArmadas3d(P, id) {
  const K = COSTAS3D[id], S = P.A[id + 'Costas'], arma = ARMA_DE3D[id], D = ARMAS[arma], A = ARTE_ARMAS[D.visual], C = coresPata(id), fonte = P.tela(S.w, S.h), fg = fonte.getContext('2d'), I = fg.createImageData(S.w, S.h); I.data.set(S.d);
  const [x0, y0, x1, y1] = K.corta, cor = [1, 3, 5].map(i => parseInt(C.contorno.slice(i, i + 2), 16));
  for (let q = 0; q < 5; q++) { const b = q === 2 || q === 4 ? -1 : 0; for (let y = y0 + b; y <= y1 + b; y++) for (let x = x0; x <= x1; x++) { const i = (y * S.w + q * 64 + x) * 4; if (x === x0) { if (I.data[i + 3]) { I.data[i] = cor[0]; I.data[i + 1] = cor[1]; I.data[i + 2] = cor[2]; } } else if (!(papelDe(id) === 'frankie' && I.data[i] > I.data[i + 2] * 2 + 60)) I.data[i + 3] = 0; } }
  fg.putImageData(I, 0, 0);
  tira3d(P, nome3d(id) + 'Costas', LARG3D, ALT3D, PES3D, 7, (g, X, pes, f, q) => {
    const mira = q > 4, qf = mira ? 0 : q, b = qf === 2 || qf === 4 ? -1 : 0, px_ = X - 32, py_ = pes - 62, tranco = q === 6 ? 1 : 0, m = mira ? K.mira : K.baixa, ang = mira ? -25 - tranco * 8 : K.apoio ? 35 : 40, h = [px_ + m[0] - tranco, py_ + m[1] + b], O = [px_ + K.ombro[0], py_ + K.ombro[1] + b], ponto = p => { const d = pontoArte(D.visual, p, ang, 1); return [h[0] + d[0], h[1] + d[1]]; };
    g.drawImage(fonte, qf * 64, 0, 64, 64, px_, py_, 64, 64);
    if (K.apoio) { const a = ponto(A.apoio); desenharBraco(g, id, C, true, [O[0] + 3, O[1] + 1], [a[0], a[1] + 2], 1); }   // a pata esquerda segurando a telha aparece por baixo do cano
    desenharArte(g, D.visual, h[0], h[1], 1, ang, null); desenharBraco(g, id, C, false, O, h, 1);
    if (q === 6) { const c = ponto(A.boca); desenharClarao(g, c[0], c[1], 1, 1); }
  }, false);
}
function folhasDosAmigos3d(P, id) {
  if (P.A[nome3d(id) + 'Vira']) return; folhasArmadas3d(P, id, ARMA_DE3D[id], MIRAS_AMIGO3D, false); costasArmadas3d(P, id); virando3d(P, nome3d(id) + 'Vira', [[nome3d(id) + 'Para', 0], [nome3d(id) + 'Costas', 0]]);
}
// O QUADRO DE VIRAR: o mesmo desenho mais fino (somem colunas do miolo, o contorno fica), o corpo passando de perfil. Vai entre uma vista e outra
function virando3d(P, nome, de) {
  const faz = v => {
    const c = P.tela(LARG3D * de.length, ALT3D), g = c.getContext('2d'), I = g.createImageData(c.width, ALT3D), o = I.data;
    de.forEach(([n, q], k) => {
      const S = P.A[n], d = v && S.v ? S.v : S.d, vira = v && !S.v, le = (x, y) => (y * S.w + q * S.fw + (vira ? S.fw - 1 - x : x)) * 4; let a = S.fw, b = 0;
      for (let y = 0; y < S.h; y++) for (let x = 0; x < S.fw; x++) if (d[le(x, y) + 3] > 127) { a = Math.min(a, x); b = Math.max(b, x); }
      const L = b - a + 1, fino = Math.max(3, Math.round(L * 0.76)), meio = Math.round((a + b) / 2 - S.fw / 2), x0 = Math.round(LARG3D / 2 + meio * 0.76 - fino / 2), y0 = PES3D - (S.h - 1 - S.pe), tem = (x, y) => x >= 0 && x < fino && y >= 0 && y < S.h && d[le(a + Math.round(x * (L - 1) / (fino - 1)), y) + 3] > 127;
      for (let y = 0; y < S.h; y++) for (let x = 0; x < fino; x++) { const X = x0 + x, Y = y + y0; if (!tem(x, y) || X < 0 || X >= LARG3D || Y < 0 || Y >= ALT3D) continue; const i = le(a + Math.round(x * (L - 1) / (fino - 1)), y), j = (Y * c.width + k * LARG3D + X) * 4, beira = !tem(x - 1, y) || !tem(x + 1, y) || !tem(x, y - 1) || !tem(x, y + 1), e = beira ? 0.35 : 1; for (let m = 0; m < 3; m++) o[j + m] = d[i] + d[i + 1] + d[i + 2] < 110 ? d[i + m] : d[i + m] * e; o[j + 3] = 255; }
    });
    g.putImageData(I, 0, 0); return c;
  };
  P.folha(nome, faz(false), LARG3D, de.some(([n]) => P.A[n].v) ? faz(true) : null);
}

// quadros: 0 a 7 mancando, 8 a 15 atras de alguem (bracos esticados), 16 e 17 armando o bote, 18 o bote, 19 levou chumbo
function folhasDoInfectado3d(P) {
  if (P.A.p3Zumbi0) return;
  const pose = q => (q < 8 ? { inc: q % 4 < 2 ? 2 : 0, cabX: Math.round(Math.sin(q * 0.8) * 1.3), alt: Math.round(Math.sin(q * Math.PI / 4) * 2) } : q < 16 ? { inc: 2, cabX: 1, bracoY: -2, alt: Math.round(Math.sin(q * Math.PI / 4) * 2) } : q < 18 ? { inc: -6, desce: 3, cabX: -5 + (q - 16) * 2, cabY: -1, bracoY: -10, bracoX: q - 18 } : q === 18 ? { inc: 5, cabX: 4, cabY: 2, bracoY: -3, bracoX: 4, boca: 1 } : { inc: -3, desce: 1, cabX: -3, bracoY: 2 });
  for (let cab = 0; cab < 2; cab++) tira3d(P, 'p3Zumbi' + cab, 76, 72, 70, 20, (g, X, pes, f, q) => {
    const k = Object.assign({ inc: 0, desce: 0, cabX: 0, cabY: 0, bracoX: 0, bracoY: 0, alt: 0, boca: 0 }, pose(q)), I = f > 0 ? imgs : espelho, c = q < 16 ? q % 8 : 0, b = BOB[c] || 0, x = X - 26, y = pes - 63, i = k.inc * f;
    const peca = (folha, col, px_, py_) => g.drawImage(I[folha], col * 52, 0, 52, 64, x + px_, y + py_, 52, 64);
    peca('zumbiBracos', 1, i + k.bracoX * f, b + k.desce + k.bracoY - k.alt);
    g.drawImage(I.zumbiCorpo, c * 52, CINTURA - 2, 52, 64 - CINTURA + 2, x, y + CINTURA - 2, 52, 64 - CINTURA + 2); g.drawImage(I.zumbiCorpo, c * 52, 0, 52, CINTURA, x + i, y + k.desce, 52, CINTURA);
    peca('zumbiCabecas', cab * 2 + k.boca, i + k.cabX * f, b + k.desce + k.cabY); peca('zumbiBracos', 0, i + k.bracoX * f, b + k.desce + k.bracoY + k.alt);
  }, false);
  P.folha('p3Chao0', imgs.zumbiChao, 80); P.folha('p3Chao1', imgs.zumbiChaoB, 80); virando3d(P, 'p3ZumbiVira', [['p3Zumbi0', 3], ['p3Zumbi1', 3]]);   // o infectado nao tem marca no peito: a placa vira a folha na hora
}
// coisas pequenas: gota de sangue, faisca do chumbo, a seta de "da pra mexer" e os itens da mochila
function folhasPequenas3d(P) {
  if (P.A.p3Gota) return;
  const c = P.tela(12, 3), g = c.getContext('2d'); CORES_SANGUE.forEach((cor, i) => { g.fillStyle = cor; g.fillRect(i * 3, i % 2, 3 - i % 2, 2); g.fillRect(i * 3 + 1, 0, 1, 3); }); P.folha('p3Gota', c, 3);
  const po = P.tela(8, 4), q = po.getContext('2d'); [['#c8a882', 4], ['#a8865e', 2]].forEach(([cor, n], i) => { q.fillStyle = cor; q.fillRect(i * 4 + (4 - n) / 2, (4 - n) / 2, n, n); }); P.folha('p3Po', po, 4);
  const s = P.tela(11, 7), h = s.getContext('2d'); ['ooooooooooo', 'oyyyyyyyyyo', '.oyyyyyyyo.', '..oyyyyyo..', '...oyyyo...', '....oyo....', '.....o.....'].forEach((l, y) => [...l].forEach((k, x) => { if (k !== '.') { h.fillStyle = k === 'o' ? '#0e0814' : '#ffd23e'; h.fillRect(x, y, 1, 1); } })); P.folha('p3Seta', s, 11);
  const al = P.tela(11, 9), m = al.getContext('2d'); ['ooooooooooo', 'orrrrrrrrro', 'orpppprrrRo', '.orpprrrRo.', '..orrrrRo..', '...orrRo...', '....oRo....', '.....o.....'].forEach((l, y) => [...l].forEach((k, x) => { if (k !== '.') { m.fillStyle = { o: '#2a0a1c', r: '#ff3d4f', p: '#ffb3b3', R: '#b3152c' }[k]; m.fillRect(x, y, 1, 1); } })); P.folha('p3Alvo', al, 11);   // quem vai levar o tiro (visto de cima)
  for (const n of ['comida', 'municao', 'curativo', 'refri']) { const t = P.tela(12, 12); pintarIcone(t.getContext('2d'), n, 0, 0); P.folha('p3_' + n, t, 12); }
}
