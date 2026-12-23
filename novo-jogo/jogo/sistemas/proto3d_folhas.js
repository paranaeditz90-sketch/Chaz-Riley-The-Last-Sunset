// SITIO 3D, AS FOLHAS: monta, uma vez, os quadros que o sitio jogavel (sistemas/proto3d.js) usa. Nada de desenho novo aqui: o LM com a
// escopeta sai das folhas "sem braco" e dos bracos de sempre (sistemas/arma.js), e o infectado das mesmas camadas da fase (sistemas/zumbis.js).
// O que e novo vem pronto de assets/proto3d (ferramentas/desenhar_patas_3d.py e desenhar_lm_3d.py).

// uma tira de quadros com a versao virada certa (a marca no peito do LM nao fica espelhada). pinta(g, x do meio, pe, lado, quadro)
function tira3d(P, nome, larg, alt, pes, n, pinta) {
  const faz = f => { const c = P.tela(larg * n, alt), g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (let q = 0; q < n; q++) pinta(g, larg * q + larg / 2, pes, f, q); return c; };
  P.folha(nome, faz(1), larg, faz(-1));
}
function folhasDoLm3d(P) {
  if (P.A.p3Mira) return;
  const D = ARMAS.escopeta, A = ARTE_ARMAS[D.visual], W = OMBRO_DE.lm, aj = coresPata('lm').ajuste || [0, 0], base = { x: D.pose.x, alt: D.boca[1] + A.boca[1] - A.cabo[1] };
  const com = (g, X, pes, f, folha, q, bal, op) => {
    const y = pes + bal, coice = op.coice || 0, O = { perto: [X + f * (W[0] - 26), y - 63 + W[1]], longe: [X + f * (W[2] - 26), y - 63 + W[3]] }, p = Object.assign({ ang: 0 }, base, op);
    if (op.cartucho !== undefined) {   // a mesma recarga da fase: a pata busca o cartucho no cinto e leva ate a janela
      const h = [X + f * (p.x + aj[0]), y - (p.alt + aj[1])], d = pontoArte(D.visual, D.porta, p.ang, f), porta = [h[0] + d[0], h[1] + d[1]], cinto = [X + f * 4, y - 12 - aj[1]], k = op.cartucho;
      p.mao2 = [cinto[0] + (porta[0] - cinto[0]) * k, cinto[1] + (porta[1] - cinto[1]) * k]; p.na2 = op.leva ? D.capsula : null;
    }
    const H = montarSegurada('escopeta', 'lm', X - f * coice, y, f, p, O);
    desenharSeguradaTras(g, H); g.drawImage((f > 0 ? imgs : espelho)[folha], q * 52, 0, 52, 64, X - 26, pes - 63, 52, 64); desenharSeguradaFrente(g, H);
  };
  const T = (nome, n, pinta) => tira3d(P, nome, 100, 84, 80, n, pinta), solta = D.pose.solta;
  T('p3Para', 16, (g, X, p, f, q) => com(g, X, p, f, 'lmParadoArma2', q, 0, { ang: solta }));
  T('p3Anda', 8, (g, X, p, f, q) => com(g, X, p, f, 'lmAndarArma2', q, BALANCO_ATOR.lm.andar[q], { ang: solta }));
  T('p3Corre', 8, (g, X, p, f, q) => com(g, X, p, f, 'lmCorrerArma2', q, BALANCO_ATOR.lm.correr[q], { ang: D.pose.correndo }));
  T('p3Mira', 15, (g, X, p, f, q) => { const a = MIRAS3D[q / 3 | 0], m = q % 3; com(g, X, p, f, 'lmParadoArma2', 0, 0, m === 1 ? { ang: a - 5, coice: 2, clarao: true } : { ang: a, partes: m === 2 ? { bomba: [-4, 0] } : null }); });   // de 3 em 3: mirando, fogo, bombeando
  T('p3Recarga', 4, (g, X, p, f, q) => com(g, X, p, f, 'lmParadoArma2', 0, 0, { ang: solta, cartucho: [0, 0.5, 1, 0.5][q], leva: q < 3 }));
}
const MIRAS3D = [-30, -15, 0, 15, 30];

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
  });
  P.folha('p3Chao0', imgs.zumbiChao, 80, espelho.zumbiChao); P.folha('p3Chao1', imgs.zumbiChaoB, 80, espelho.zumbiChaoB);
}
// coisas pequenas: gota de sangue, faisca do chumbo, a seta de "da pra mexer" e os itens da mochila
function folhasPequenas3d(P) {
  if (P.A.p3Gota) return;
  const c = P.tela(12, 3), g = c.getContext('2d'); CORES_SANGUE.forEach((cor, i) => { g.fillStyle = cor; g.fillRect(i * 3, i % 2, 3 - i % 2, 2); g.fillRect(i * 3 + 1, 0, 1, 3); }); P.folha('p3Gota', c, 3);
  const po = P.tela(8, 4), q = po.getContext('2d'); [['#c8a882', 4], ['#a8865e', 2]].forEach(([cor, n], i) => { q.fillStyle = cor; q.fillRect(i * 4 + (4 - n) / 2, (4 - n) / 2, n, n); }); P.folha('p3Po', po, 4);
  const s = P.tela(11, 7), h = s.getContext('2d'); ['ooooooooooo', 'oyyyyyyyyyo', '.oyyyyyyyo.', '..oyyyyyo..', '...oyyyo...', '....oyo....', '.....o.....'].forEach((l, y) => [...l].forEach((k, x) => { if (k !== '.') { h.fillStyle = k === 'o' ? '#0e0814' : '#ffd23e'; h.fillRect(x, y, 1, 1); } })); P.folha('p3Seta', s, 11);
  for (const n of ['comida', 'municao', 'curativo', 'refri']) { const t = P.tela(12, 12); pintarIcone(t.getContext('2d'), n, 0, 0); P.folha('p3_' + n, t, 12); }
}
