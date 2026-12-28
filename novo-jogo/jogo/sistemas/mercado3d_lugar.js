// O MERCADO SANTO ANTONIO EM 3D, pro palco (sistemas/palco.js): o lugar da cena 'mercado' (cena2.js), com as mesmas gondolas, o arroz a R$ 29,90, a
// geladeira de bebidas e o refri a R$ 10,00, agora com corredor, caixa e porta pra rua. So desenha pela placa de video (motor/placa3d.js).
// x pra direita, z pra dentro da loja; a porta da rua fica em z 0. 1 px do desenho = 1,75/64 (o ponto do personagem), como no AP em 3D.
// A gondola que fica entre a camera e quem joga abaixa ate o rodape (S.corta), do jeito das divisorias do AP.
const KM = { U: 1.75 / 64, L: 13, F: 16, alto: 3.4, porta: [8.7, 10.9, 2.35], gelX: [3.2, 9.6], refri: 6.4, gz: [5.2, 12], leite: [12.5, 14.9], arroz: [6.4, 9.6], urso: [11.72, 13.75], panda: [10.72, 13.35], caixa: [3.45, 1.35] };
// tudo que tem corpo: [x0, z0, x1, z1, altura]. Serve pro desenho e pra onde nao da pra passar
const MOVEIS_MERC = { esq: [0, 0.5, 0.55, 15.3, 2.1], dir: [12.45, 3.4, 13, 15.3, 2.1], g1: [3.15, 5.2, 4.05, 12, 1.6], g2: [6.25, 5.2, 7.15, 12, 1.6], g3: [9.35, 5.2, 10.25, 12, 1.6], gel: [3.2, 15.35, 9.6, 16, 2.3], balcao: [2.5, 2.05, 6.1, 2.7, 0.95], rack: [6.3, 2.1, 7, 2.62, 1.36], pao: [8.95, 4.0, 10.45, 4.72, 0.86], agua: [1.3, 14.3, 2.6, 15.3, 0.8] };
// o que da pra levar: preco, onde esta exposto (x, y, z) e de que lado se pega. Quem leva o que vira opcao na fuga: planos/plano_mestre.md
const ITENS_MERC = {
  pilha: { nome: 'pilha', preco: 8, em: [6.65, 0.74, 2.68], de: [6.65, 3.4] }, chocolate: { nome: 'chocolate', preco: 6, em: [6.65, 0.25, 2.68], de: [6.65, 3.4] },
  curativo: { nome: 'curativo', preco: 7, em: [4.12, 0.88, 9.6], de: [4.75, 9.6] }, fita: { nome: 'fita', preco: 9, em: [10.32, 0.88, 8.4], de: [10.95, 8.4] }, agua: { nome: 'água', preco: 4, em: [1.95, 0.82, 14.36], de: [1.95, 13.6] },
};
const ARTE_MERC = {   // 1 letra = 1 px; as cores em COR_MERC
  pilha: ['wwwwwwwwwwww', 'waaaaaaaaaaw', 'wayyyyyyyyaw', 'waaaaaaaaaaw', 'w..........w', 'w..ll..ll..w', 'w.oooooooo.w', 'w.oOoooOoo.w', 'w.kkkkkkkk.w', 'w.kKkkkKkk.w', 'w.kKkkkKkk.w', 'w.kkkkkkkk.w', 'w..........w', 'wwwwwwwwwwww'],
  fita: ['....ssssss...', '..ssSSSSSsss.', '.sSSssssssSs.', '.sSs.kkk.sSss', 'sSs.kbbbk.sSs', 'sSs.kb.bk.sSs', 'sSs.kb.bk.sSs', 'sSs.kbbbk.sSs', '.sSs.kkk.sSss', '.sSSsssssSSs.', '..ssSSSSSss..', '....sssss....'],
  curativo: ['wwwwwwwwwwwwww', 'wWWWWWWWWWWWWw', 'wWWWWWrrWWWWWw', 'wWWWWWrrWWWWWw', 'wWWWrrrrrrWWWw', 'wWWWrrrrrrWWWw', 'wWWWWWrrWWWWWw', 'wWWWWWrrWWWWWw', 'wrrrrrrrrrrrrw', 'wWWWWWWWWWWWWw', 'wwwwwwwwwwwwww'],
  agua: ['..bb...', '..aa...', '.cccc..', '.cCcc..', 'cCccccc', 'cCccccc', 'aaaaaaa', 'aWWaWWa', 'aaaaaaa', 'cCccccc', 'cCccccc', 'cCccccc', 'cCccccc', 'cCccccc', '.ccccc.'],
  chocolate: ['mmmmmmmm', 'mMmmMmmm', 'mmmmmmmm', 'ssssssss', 'pppppppp', 'pPyyyypp', 'pPyppypp', 'pPyyyypp', 'pPpppppp', 'pPyyyypp', 'pPpppppp', 'pppppppp', 'ssssssss'],
  lata: ['.sss.', 'rrrrr', 'rwwRr', 'rrwwr', 'rrrrr', '.sss.'],
  refri: ['.ssssss.', 'sSSssSSs', 'rRrrrrrr', 'rRrrrrrr', 'rRrwwrrr', 'rRwwwwrr', 'rRrwwwwr', 'rRrrwwrr', 'rRrrrrrr', 'rRrrrrrr', 'rRrrrrrr', '.ssssss.'],
};
const COR_MERC = { w: '#e8e0cc', W: '#fbf7ea', a: '#2e5ac0', y: '#f2d04a', l: '#d8dce4', o: '#d88a2a', O: '#f2b45a', k: '#2a2a34', K: '#4e4e5c', s: '#a8aeba', S: '#d8dce4', b: '#7a5a3a', r: '#d8382c', R: '#f0705a', c: '#a8dcee', C: '#e4f8ff', m: '#4a2a1a', M: '#6e4228', p: '#7a2a8a', P: '#a04ab4' };
function pintaItemMerc(g, id, x, y, k = 1) { ARTE_MERC[id].forEach((l, j) => { for (let i = 0; i < l.length; i++) { const c = COR_MERC[l[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i * k, y + j * k, k, k); } } }); }

function* montarMercado3d(P) {
  const { cl, mix, N1, N2, N3 } = P, U = KM.U, T = {}, S = { gel: 0, pisca: 1, abre: 0, estoque: {}, gente: [], corta: {}, quem: null, esteira: [] }, faixas = [], h2 = (i, k) => hash(i, k, 83), cor3 = c => rgbDe(c).slice(0, 3).map(v => v / 255), px_ = v => Math.round(v / U), M = MOVEIS_MERC;
  function* folga() { while (faixas.length) { const t = faixas.shift(); for (let y = 0; y < t.h; y += 16) { t.faixa(y, Math.min(t.h, y + 16)); yield; } } yield; }
  // ---------- a luz: tubos frios no teto, em tres filas; a geladeira azula o fundo, a porta traz o roxo do fim de tarde ----------
  const TUBOS = []; for (const x of [1.85, 5.15, 8.25, 11.35]) for (const z of [2.4, 6.4, 10.4, 14]) TUBOS.push([x, z]); const MAU = [8.25, 10.4], F3 = [0, 0, 0];
  const luzFixa = (x, y, z, o) => { let k = 0; for (const t of TUBOS) k += 1 / (1 + (x - t[0]) ** 2 * 0.55 + (z - t[1]) ** 2 * 0.22 + (3.3 - y) ** 2 * 0.12); k = 0.62 + 0.2 * Math.min(2.2, k); const g = 0.3 / (1 + (z - 15.2) ** 2 * 0.5 + Math.max(0, Math.abs(x - 6.4) - 3) ** 2), p = 0.3 / (1 + z * z * 0.7 + Math.max(0, Math.abs(x - 9.8) - 1.1) ** 2 * 0.8); o[0] = k * 0.96 + g * 0.55 + p * 1.0; o[1] = k * 0.97 + g * 0.85 + p * 0.55; o[2] = k * 1.0 + g * 1.05 + p * 0.85; return o; };
  S.luz = (x, y, z) => { luzFixa(x, y, z, F3); const d = (1 - S.pisca) * 0.3 / (1 + ((x - MAU[0]) ** 2 + (z - MAU[1]) ** 2) * 0.3); F3[0] -= d; F3[1] -= d; F3[2] -= d; return F3; };
  const O3 = [0, 0, 0], assa = (x0, dx, z0, dz, h, ch = 1) => (u, v) => { const y = (1 - v) * h, l = luzFixa(x0 + dx * u, y, z0 + dz * u, O3), a = ch * (0.82 + 0.18 * cl(y / 0.5)); l[0] *= a; l[1] *= a; l[2] *= a; return l; };
  const txt = (g, s, x, y, c, k = 1) => letreiro(g, s, x, y, k, c), lt = (s, k = 1) => s.length * 6 * k;
  // ---------- paredes ----------
  const parede = (r, w, h) => { r(0, h, w, h, '#d8d2c4'); r(0, h - 26, w, 8, '#c84a3a'); r(0, h - 34, w, 2, '#a83a2e'); r(0, 18, w, 18, '#aaa498'); r(0, 18, w, 1, '#8a857a'); for (let i = 0; i < w * 0.5; i++) r(h2(i, 1) * w, h - 40 - h2(i, 2) * (h - 60), 2, 1, '#cfc8b8'); }, A = KM.alto, HP = px_(A);
  T.fundo = P.textura(px_(KM.L), HP, (r, g, w, h) => { parede(r, w, h); r(px_(10.3), 80, 50, 80, '#5a4a40'); r(px_(10.3) + 2, 78, 46, 78, '#7a8a92'); r(px_(10.3) + 2, 78, 46, 2, '#9aaab2'); r(px_(10.3) + 14, 62, 22, 14, '#dff0f4'); r(px_(10.3) + 40, 40, 3, 5, '#3a3a40'); }, assa(0, KM.L, KM.F, 0, A), faixas); yield* folga();
  T.esqP = P.textura(px_(KM.F), HP, (r, g, w, h) => parede(r, w, h), assa(0, 0, 0, KM.F, A), faixas); T.dirP = P.textura(px_(KM.F), HP, (r, g, w, h) => parede(r, w, h), assa(KM.L, 0, KM.F, -KM.F, A), faixas); yield* folga();
  const fur = (g, w, h, x0, x1, y0, y1) => g.clearRect(w - px_(x1), h - px_(y1), px_(x1 - x0), px_(y1 - y0)), JAN = [[0.9, 4.1], [4.6, 7.9]];
  T.frente = P.textura(px_(KM.L), HP, (r, g, w, h) => {   // vista de dentro: x ao contrario. As vitrines e a porta sao buracos: atras delas esta a rua
    parede(r, w, h); for (const [a, b] of JAN) { r(w - px_(b) - 3, px_(2.35) + 3, px_(b - a) + 6, px_(1.5) + 6, '#4a4e58'); fur(g, w, h, a, b, 0.85, 2.35); r(w - px_((a + b) / 2) - 1, px_(2.35), 3, px_(1.5), '#4a4e58'); for (let i = 0; i < 3; i++) { const x = w - px_(b) + 8 + i * 30; r(x, px_(1.5), 20, 22, ['#f2d04a', '#f4ecdc', '#f2d04a'][i]); r(x + 2, px_(1.5) - 2, 16, 8, '#c8402f'); r(x + 4, px_(1.5) - 13, 12, 4, '#b83a2c'); } }
    const [a, b, H] = KM.porta; r(w - px_(b) - 4, px_(H) + 4, px_(b - a) + 8, px_(H) + 4, '#4a4e58'); fur(g, w, h, a, b, 0, H); r(w - px_(b) + 18, px_(H) + 14, 44, 9, '#1e5a3a'); txt(g, 'SAIDA', w - px_(b) + 25, h - px_(H) - 13, '#d8ffe4');
  }, assa(KM.L, -KM.L, 0, 0, A), faixas); yield* folga();
  T.rua = P.textura(330, 110, (r, g, w, h) => {   // o que se ve pela vitrine: 18:05, o ceu acabando, janela acesa do outro lado da rua
    const c = ['#2e2450', '#3e2c62', '#5a3670', '#7e4272', '#b05868', '#d87a5a']; c.forEach((k, i) => r(0, h - i * 11, w, 12, k)); for (let i = 0; i < 9; i++) { const x = i * 38 - 4, a = 48 + h2(i, 3) * 34, l = 34; r(x, a, l, a, i % 2 ? '#241c38' : '#2c2242'); for (let y = 10; y < a - 8; y += 11) for (let q = 5; q < l - 5; q += 9) if (h2(i * 9 + q, y) < 0.34) r(x + q, y + 5, 4, 5, h2(q, y + i) < 0.7 ? '#e8b060' : '#8ab0c8'); } r(0, 12, w, 12, '#1c1628'); for (const x of [70, 215]) { r(x, 62, 2, 62, '#141020'); r(x - 1, 63, 12, 2, '#141020'); r(x + 7, 61, 5, 2, '#ffe0a0'); }
  });
  T.teto = P.textura(120, 148, (r, g, w, h) => { r(0, h, w, h, '#8a8694'); for (let x = 0; x < w; x += 12) r(x, h, 1, h, '#7a7684'); for (let y = 0; y < h; y += 12) r(0, y, w, 1, '#7a7684'); });
  // ---------- prateleiras: caixa, lata, saco, garrafa, em grupos iguais, como na loja 2D ----------
  const COR_P = ['#d8502a', '#e8c040', '#4a8a4a', '#3a6ac0', '#ece6d6', '#9a4ac0', '#d88a2a'];
  function produto(r, t, x, y, w, h, c) {   // y = onde pisa
    if (t === 1) { r(x, y + h, w, h, c); r(x, y + h, w, 1, '#d8dce4'); r(x, y + 1, w, 1, '#9aa0aa'); r(x + 1, y + h - 3, w - 2, 2, '#f4f0e0'); return; }
    if (t === 3) { r(x, y + h - 3, w, h - 3, c); r(x + (w >> 1) - 1, y + h, 2, 3, c); r(x + (w >> 1) - 1, y + h, 2, 1, '#f4f0e0'); r(x, y + (h >> 1) + 1, w, 3, '#f4f0e0'); return; }
    r(x, y + h, w, h, c); r(x, y + h, w, 1, '#ffffff66'); r(x, y + h, 1, h, '#ffffff33'); r(x + w - 1, y + h, 1, h, '#00000033'); r(x + 1, y + h - 3, w - 2, Math.max(3, h - 7), t === 2 ? '#e8dcc0' : '#f4f0e0'); r(x + 2, y + h - 4, Math.max(1, w - 4), 2, c);
  }
  // face de gondola: w x h px, n prateleiras; placas: [de, ate, cor, texto] em px; buracos: [de, ate, prateleira (-1 todas)] sem produto; so: [de, ate] onde nao desenha nada (arroz)
  function face(w, h, semente, n, placas, buracos = []) {
    return (r, g) => {
      r(0, h, w, h, '#5a5a66'); r(1, h - 1, w - 2, h - 2, '#6e6e7a'); const topo = 10, passo = (h - topo - 5) / n;
      for (let i = 0; i < w; i += 64) r(i, h, 2, h, '#4e4e5a');
      for (let q = 0; q < n; q++) {
        const y = Math.round(5 + q * passo), cabe = Math.floor(passo) - 3; r(0, y, w, 2, '#b8b8c2'); r(0, y - 2, w, 2, '#e8c040'); r(0, y - 4, w, 1, '#4a4a54'); for (let k = 5; k < w - 6; k += 12) r(k, y - 2, 5, 2, '#f4f0e0');
        r(1, y + cabe + 2, w - 2, 3, '#52525e'); let x = 2, grp = 0;
        while (x < w - 7) { const t = Math.floor(h2(semente * 31 + grp, q + 5) * 4), c = COR_P[Math.floor(h2(semente * 17 + grp, q * 3 + 9) * 7)], l = t === 1 || t === 3 ? 5 : 7 + Math.floor(h2(grp, semente + q) * 3), a = Math.min(cabe, t === 1 ? 7 : t === 3 ? 12 : 8 + Math.floor(h2(semente, grp + q) * 4)), m = 2 + Math.floor(h2(semente + q, grp + 40) * 4);
          for (let i = 0; i < m && x + l <= w - 2; i++) { if (!buracos.some(b => x + l > b[0] && x < b[1] && (b[2] < 0 || b[2] === q)) && h2(x, semente * 7 + q) > 0.05) produto(r, t, x, y, l, a, c); x += l + 1; } x += 2; grp++; }
      }
      for (const [a, b, c, s] of placas) { r(a, h, b - a, 10, c); r(a, h, b - a, 1, '#ffffff55'); r(a, h - 9, b - a, 1, '#00000055'); if (s) txt(g, s, Math.round((a + b - lt(s)) / 2), 2, '#fbf4e0'); } r(0, 3, w, 3, '#3e3e48');
    };
  }
  const L6 = px_(6.8), HG = px_(1.6), corr = ['#c84a3a', '#2e8a5a', '#3a6ac0', '#9a4ac0', '#b8862a', '#2e7a8a'], GX = { g1: 0, g2: 1, g3: 2 }, zE = z => px_(12 - z), zD = z => px_(z - 5.2);   // e: visto da esquerda (z diminui pra direita); d: visto da direita
  const PLACAS = { g1e: 'MASSAS', g1d: 'HIGIENE', g2e: 'BISCOITOS', g2d: 'LIMPEZA', g3e: 'ENLATADOS', g3d: 'UTILIDADES' };
  for (const k of ['g1', 'g2', 'g3']) { const f = M[k]; for (const l of ['e', 'd']) { const n = k + l, i = GX[k] * 2 + (l === 'd' ? 1 : 0), bur = n === 'g1d' ? [[zD(9.6) - 13, zD(9.6) + 13, 2]] : n === 'g3d' ? [[zD(8.4) - 13, zD(8.4) + 13, 2]] : []; T[n] = P.textura(L6, HG, face(L6, HG, 3 + i, 4, [[0, L6, corr[i], null], ...[0.17, 0.5, 0.83].map(q => { const m = Math.round(L6 * q), s = PLACAS[n]; return [m - lt(s) / 2 - 5, m + lt(s) / 2 + 5, corr[i], s]; })], bur), l === 'e' ? assa(f[0], 0, 12, -6.8, 1.6, 0.98) : assa(f[2], 0, 5.2, 6.8, 1.6, 0.98), faixas); } yield* folga(); }
  T.ponta = [0, 1].map(i => P.textura(px_(0.9), HG, face(px_(0.9), HG, 21 + i, 4, [[0, px_(0.9), '#e8b83a', null]]), assa(6, 0, 5, 0, 1.6, 0.95)));
  const LE = px_(14.8), HW = px_(2.1), ze = z => px_(z - 0.5), arA = ze(KM.arroz[0]), arB = ze(KM.arroz[1]);   // parede da esquerda, vista da loja: z cresce pra direita
  T.esq = P.textura(LE, HW, (r, g, w, h) => {
    face(w, h, 12, 4, [[0, w, '#c84a3a', null], [arA - 4, arB + 4, '#1e3a8a', 'ARROZ']], [[arA, arB, 1], [arA, arB, 2]])(r, g); const y = Math.round(5 + (h - 15) / 4); r(arA, y + 32, arB - arA, 32, '#5e5e6a');
    for (let k = 0, x = arA + 2; x + 17 < arB; k++, x += 19) { r(x, y + 22, 17, 22, '#e8dcc0'); r(x, y + 22, 17, 2, '#f4ecd8'); r(x, y + 10, 17, 6, '#3a7a4a'); r(x + 4, y + 8, 9, 2, '#e8dcc0'); r(x, y + 22, 1, 22, '#c8bc9c'); r(x + 16, y + 22, 1, 22, '#b8ac8c'); }
    r(arA, y, arB - arA, 2, '#a0a0aa'); const s = 'R$ 29,90', l = larguraTexto(s) + 6, x = ((arA + arB) >> 1) - (l >> 1); r(x - 1, y - 1, l + 2, 11, '#2a2a30'); r(x, y - 2, l, 9, '#f4f0e0'); escreverPx(g, s, x + 3, h - y + 4, '#c8302a');
  }, assa(0.55, 0, 0.5, 14.8, 2.1), faixas); yield* folga();
  const LD = px_(11.9), zd = z => px_(15.3 - z), leA = zd(KM.leite[1]), leB = zd(KM.leite[0]);   // parede da direita: z diminui pra direita
  T.dir = P.textura(LD, HW, (r, g, w, h) => {   // a prateleira do leite em po, vazia. Ninguem fala dela
    face(w, h, 15, 4, [[0, w, '#2e8a5a', null], [leA, leB, '#2e5ac0', 'LEITE EM PO']], [[leA, leB, -1]])(r, g); r(leA + 7, 5 + 11, 7, 9, '#e8c040'); r(leA + 7, 5 + 9, 7, 4, '#f4f0e0');   // sobrou uma lata, amassada, no chao da prateleira de baixo
    const x = ((leA + leB) >> 1) - 27, y = h - 31; g.fillStyle = '#f6f0de'; g.fillRect(x, y, 54, 15); g.fillStyle = '#cfc6ac'; g.fillRect(x, y + 14, 54, 1); g.fillStyle = '#c8b070'; g.fillRect(x + 4, y - 2, 6, 4); g.fillRect(x + 44, y - 2, 6, 4); txt(g, 'ACABOU', x + 9, y + 4, '#b83a2c');
  }, assa(12.45, 0, 15.3, -11.9, 2.1), faixas); yield* folga();
  // ---------- geladeira ----------
  const LG = px_(6.4), HGe = px_(2.3), pw = LG / 4;
  T.gel = P.textura(LG, HGe, (r, g, w, h) => {
    r(0, h, w, h, '#bcbcb4'); r(0, h, w, 12, '#1e3a8a'); for (const q of [0.25, 0.75]) txt(g, 'BEBIDAS', Math.round(w * q - 21), 3, '#f3ead8'); r(0, 6, w, 6, '#8a8a86');
    for (let d = 0; d < 4; d++) { const x0 = Math.round(d * pw) + 3, l = Math.round(pw) - 6; r(x0, h - 14, l, h - 22, '#bfe8ff'); r(x0, h - 14, l, 8, '#e4f6ff');
      for (let n = 0; n < 4; n++) { const y = 12 + n * 14; r(x0, y, l, 2, '#8aa6b0'); for (let k = 0; k * 6 < l - 5; k++) { const coca = n === 1, c = coca ? '#d8382c' : COR_P[Math.floor(h2(d * 20 + (k >> 1), n + 60) * 7)], a = coca ? 9 : 10; if (coca && d === 2 && k === 0) continue; r(x0 + 1 + k * 6, y + a, 5, a, c); r(x0 + 1 + k * 6, y + a, 1, a, '#ffffff66'); if (coca) r(x0 + 2 + k * 6, y + 6, 3, 2, '#f4f0e0'); } }
      if (d !== 2) { r(x0 - 1, h - 13, 2, h - 21, '#8aa6b0'); r(x0 + l - 1, h - 13, 2, h - 21, '#8aa6b0'); r(x0 + l - 4, 44, 2, 16, '#6a7078'); for (let i = 0; i < 26; i++) r(x0 + 8 + i, 26 + i * 1.4, 2, 1, '#eafaff'); } }
    const s = 'R$ 10,00', l = larguraTexto(s) + 6, x = Math.round(pw * 2) + 8; r(x - 1, 26, l + 2, 11, '#2a2a30'); r(x, 25, l, 9, '#f4f0e0'); escreverPx(g, s, x + 3, h - 23, '#c8302a');
  }, (u, v) => { const k = 0.98 + 0.14 * (1 - v); O3[0] = k * 0.94; O3[1] = k; O3[2] = k * 1.03; return O3; }, faixas); yield* folga();
  T.vidro = P.textura(Math.round(pw) - 6, HGe - 22, (r, g, w, h) => { r(0, h, w, h, '#8aa6b0'); g.clearRect(2, 2, w - 4, h - 4); r(3, 44, 2, 16, '#5a6068'); for (let i = 0; i < 26; i++) r(8 + i, 20 + i * 1.4, 2, 1, '#eafaff'); });
  // ---------- caixa, expositor, pao, agua, carrinho ----------
  T.balF = P.textura(px_(3.6), px_(0.95), (r, g, w, h) => { r(0, h, w, h, '#c8402f'); r(0, h, w, 4, '#e8dcc4'); r(0, h - 4, w, 1, '#8a2a24'); r(0, 5, w, 5, '#3e3e48'); r(0, 14, w, 3, '#e8b83a'); txt(g, 'CAIXA 1', w - 60, 12, '#fbf4e0'); }, assa(6.1, -3.6, 2.7, 0, 0.95));
  T.balC = P.textura(px_(3.6), px_(0.65), (r, g, w, h) => { r(0, h, w, h, '#cfc6b4'); r(34, h - 3, w - 60, h - 6, '#2a2a30'); for (let x = 36; x < w - 28; x += 6) r(x, h - 4, 1, h - 8, '#3e3e48'); r(16, h - 5, 14, h - 10, '#4a5a66'); r(18, h - 8, 10, 2, '#d8382c'); });
  T.rackF = P.textura(px_(0.7), px_(1.36), (r, g, w, h) => { r(0, h, w, h, '#4a4a56'); r(0, h, w, 8, '#e8b83a'); txt(g, 'PILHA', 0 | (w - 30) / 2, 1, '#5a1418'); r(1, 29, w - 2, 1, '#8a8a96'); r(1, 11, w - 2, 1, '#8a8a96'); for (const y of [27, 9]) { r(0, y, w, 2, '#e8c040'); r(5, y, 6, 2, '#f4f0e0'); r(15, y, 6, 2, '#f4f0e0'); } r(1, 7, w - 2, 6, '#383842'); }, assa(6.5, 0, 2.62, 0, 1.36));
  T.paoF = P.textura(px_(1.5), px_(0.86), (r, g, w, h) => { r(0, h, w, h, '#8a5a34'); for (let y = 4; y < h; y += 7) r(0, y, w, 1, '#6a4226'); r(0, h, w, 2, '#a87444'); r(8, h - 6, w - 16, 12, '#f4ecdc'); txt(g, 'PAO DO DIA', Math.round((w - 60) / 2) + 2, 8, '#7a4a2a'); }, assa(9.7, 0, 4.72, 0, 0.86));
  T.paoC = P.textura(px_(1.5) * 2, px_(0.72) * 2, (r, g, w, h) => {   // o cesto visto de cima, no dobro de pontos: e a unica coisa que a camera olha de perto
    r(0, h, w, h, '#7a4e2c'); r(0, h, w, 2, '#a87444'); r(4, h - 4, w - 8, h - 8, '#3e2414'); r(6, h - 6, w - 12, h - 12, '#ece2cc'); for (let x = 6; x < w - 6; x += 6) r(x, h - 6, 1, h - 12, '#d6cab0');   // pano de prato no fundo
    const pao = (x, y, v) => { const L = 19; for (let j = -5; j <= 5; j++) for (let i = -9; i <= 9; i++) { const e = (i / 9.6) ** 2 + (j / 5.2) ** 2; if (e > 1) continue; const cort = Math.abs(((i + j * 0.6 + 60 + v) % 6) - 3) < 0.7 && Math.abs(j) < 3; r(x + i, y - j, 1, 1, e > 0.82 ? '#7e4a1c' : cort ? '#f6dca4' : j < -2 ? '#eab062' : j < 1 ? '#d08c3c' : '#ac6a28'); } };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) if (h2(i, j + 70) > 0.1) { const x = 17 + i * 18 + (j % 2) * 5, y = h - 13 - j * 9; if (x < w - 14) pao(x + Math.round(h2(i, j + 5) * 3), y, j + i * 2); }
  });
  T.aguaF = P.textura(px_(1.3), px_(0.8), (r, g, w, h) => { r(0, h, w, h, '#7ab8d0'); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const x = i * 8, y = j * 15; r(x, y + 15, 8, 15, '#8accde'); r(x + 1, y + 14, 5, 12, '#c8eefa'); r(x + 1, y + 8, 6, 4, '#2e5ac0'); r(x + 2, y + 15, 3, 1, '#2e5ac0'); } r(0, 16, w, 1, '#5a98b0'); }, assa(2, 0, 14.3, 0, 0.8)); T.aguaC = P.textura(px_(1.3), px_(1), (r, g, w, h) => { r(0, h, w, h, '#7ab8d0'); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { r(x + 2, y + 6, 4, 4, '#c8eefa'); r(x + 3, y + 5, 2, 2, '#2e5ac0'); } });
  T.cart = P.textura(26, 18, (r, g, w, h) => { r(0, h, w, 2, '#d8402f'); for (let x = 0; x < w; x += 4) r(x, h, 1, h, '#b4b8c4'); for (let y = 1; y < h; y += 4) r(0, y, w, 1, '#b4b8c4'); }); T.cartP = P.textura(16, 18, (r, g, w, h) => { r(0, h, w, 2, '#d8402f'); for (let x = 0; x < w; x += 4) r(x, h, 1, h, '#b4b8c4'); for (let y = 1; y < h; y += 4) r(0, y, w, 1, '#b4b8c4'); });
  T.mad = P.textura(30, 20, (r, g, w, h) => { r(0, h, w, h, '#a89a84'); for (let i = 0; i < 9; i++) r(h2(i, 31) * w, h2(i, 32) * h, 8, 1, i % 2 ? '#b8aa94' : '#988a74'); }); yield* folga();
  for (const id in ARTE_MERC) { const a = ARTE_MERC[id], c = P.tela(a[0].length, a.length); pintaItemMerc(c.getContext('2d'), id, 0, 0); P.folha('merc_' + id, c, a[0].length); }
  { const c = P.tela(4, 3), g = c.getContext('2d'); g.fillStyle = '#1a1420'; g.fillRect(1, 1, 2, 2); g.fillStyle = '#8a8aa8'; g.fillRect(0, 0, 1, 1); g.fillRect(3, 0, 1, 1); P.folha('merc_mosca', c, 4); const k = P.tela(24, 22), q = k.getContext('2d'); const r = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(x, y, w, h); }; r(2, 4, 16, 12, '#3a3e48'); r(3, 5, 14, 7, '#0e2418'); r(4, 7, 9, 2, '#6aff9a'); r(4, 16, 19, 6, '#4e525e'); for (let i = 0; i < 6; i++) r(6 + i * 3, 18, 2, 2, '#c8ccd8'); P.folha('merc_registro', k, 24); yield; }
  // ---------- o chao: piso claro, com a luz dos tubos refletida e a sombra encostada nos moveis ----------
  const MX = 1, MZ = 4, MW = px_(15), MH = px_(21), mapa = new Float32Array(MW * MH * 3), VAZIO = [0.055, 0.045, 0.078], c1 = cor3('#aca69c'), c2 = cor3('#a29c92'), cj = cor3('#8a857e'), cal = cor3('#5a5468'), calj = cor3('#4a4458'), tap = cor3('#5a3a3a'), tap2 = cor3('#6e4a48'), LZ = [0, 0, 0], VM = Object.values(M);
  for (let j = 0; j < MH; j++) {
    if (j % 6 === 5) yield; const z = (j + 0.5) * U - MZ, zi = Math.floor(z / U + 1000 * 24);
    for (let i = 0; i < MW; i++) {
      const x = (i + 0.5) * U - MX, a = (j * MW + i) * 3, xi = Math.floor(x / U + 1000 * 24), n = N2[((j * 3) & 255) * 256 + ((i * 3) & 255)], n1 = N1[((j) & 255) * 256 + ((i) & 255)]; let c = VAZIO, k = 1, s = 1;
      if (x > 0 && x < KM.L && z > 0 && z < KM.F) {
        const jx = xi % 24, jz = zi % 24; c = jx === 0 || jz === 0 ? cj : ((xi / 24 | 0) + (zi / 24 | 0)) % 2 ? c1 : c2; k = 0.96 + (n - 0.5) * 0.08 + (n1 - 0.5) * 0.06; if (jx === 1 || jz === 23) k *= 1.05;
        if (x > 8.9 && x < 10.7 && z < 1.3 && z > 0.12) { c = (xi + zi) % 3 ? tap : tap2; k = 1; }
        for (const m of VM) { const e = Math.max(m[0] - x, x - m[2], m[1] - z, z - m[3], 0); if (e < 0.34) s = Math.min(s, 0.66 + e); } const b = Math.min(x, KM.L - x, z, KM.F - z); if (b < 0.2) s *= 0.8 + b;
        let br = 0; for (const t of TUBOS) { const dx = Math.abs(x - t[0]), dz = Math.max(0, Math.abs(z - t[1]) - 0.7); br += 0.16 / (1 + dx * dx * 26 + dz * dz * 14); } br += 0.2 / (1 + (z - 15.1) ** 2 * 3) * (x > 3 && x < 9.8 ? 1 : 0); luzFixa(x, 0, z, LZ); mapa[a] = (c[0] * k * LZ[0] + br * 0.8) * s; mapa[a + 1] = (c[1] * k * LZ[1] + br * 0.9) * s; mapa[a + 2] = (c[2] * k * LZ[2] + br) * s; continue;
      }
      if (z <= 0 && z > -3) { c = xi % 30 === 0 || zi % 30 === 0 ? calj : cal; const d = Math.max(0, Math.abs(x - 9.8) - 1.1), l = 0.7 + 1.1 / (1 + d * d * 1.5 + z * z * 0.5); mapa[a] = c[0] * l; mapa[a + 1] = c[1] * l * 0.94; mapa[a + 2] = c[2] * l * 0.96; continue; }
      mapa[a] = c[0]; mapa[a + 1] = c[1]; mapa[a + 2] = c[2];
    }
  }
  S.mapa = { d: mapa, w: MW, h: MH, x: MX, z: MZ };
  S.chao = (x, z, d, o) => { const i = (x + MX) / U | 0, j = (z + MZ) / U | 0; if (x < -MX || z < -MZ || i >= MW || j >= MH) { o[0] = VAZIO[0]; o[1] = VAZIO[1]; o[2] = VAZIO[2]; return; } const a = (j * MW + i) * 3; o[0] = mapa[a]; o[1] = mapa[a + 1]; o[2] = mapa[a + 2]; }; S.ceu = (az, el, o) => { o[0] = 0.18; o[1] = 0.14; o[2] = 0.3; };
  S.placa = { texturas: () => ({ mapa: [MW, MH, 3, mapa] }), valores: () => ({ mau: [MAU[0], MAU[1], 1 - S.pisca], gel: [KM.refri + 0.8, S.gel] }), glsl: `
uniform vec3 mau; uniform vec2 gel;
vec3 ceu(float az, float el){ return vec3(.18, .14, .3); }
vec3 chao(float X, float Q, float d){ int x = int((X + ${MX.toFixed(4)}) / ${U}), y = int((Q + ${MZ.toFixed(4)}) / ${U}); if (X < -${MX.toFixed(4)} || Q < -${MZ.toFixed(4)} || x >= ${MW} || y >= ${MH}) return vec3(${VAZIO.join(',')});
  vec3 c = texelFetch(mapa, ivec2(x, y), 0).rgb; if (mau.z > 0. && Q > 0.) { float a = X - mau.x, b = Q - mau.y; c *= 1. - mau.z * .34 / (1. + (a * a + b * b) * .3); }
  if (gel.y > 0. && Q > 11.) { float a = X - gel.x, b = Q - 15.2; c += vec3(.1, .17, .22) * gel.y / (1. + a * a * .8 + b * b * .5); } return c; }` };
  // ---------- monta o quadro ----------
  const C_ = P.chapa, COR = { metal: cor3('#6a6a76'), topo: cor3('#8e8e9a'), corte: cor3('#4a4a58'), gel: cor3('#a8a8a2'), bal: cor3('#a83628'), balT: cor3('#7a2c24'), rack: cor3('#3e3e4a'), pao: cor3('#6a4226'), agua: cor3('#6aaac2'), borda: cor3('#3c3846'), tubo: [1.15, 1.2, 1.25], tuboL: cor3('#5a5e66'), roda: cor3('#2a2a30'), pega: cor3('#d8402f') }, mult = {};
  const luzDe = id => { const f = M[id], m = mult[id] || (mult[id] = [1, 1, 1]), d = (1 - S.pisca) * 0.22 / (1 + (((f[0] + f[2]) / 2 - MAU[0]) ** 2 + ((f[1] + f[3]) / 2 - MAU[1]) ** 2) * 0.08); m[0] = m[1] = m[2] = 1 - d; return m; };
  // caixa que pode abaixar: k = 1 inteira, 0,16 = so o rodape. A textura nao espreme: some de cima pra baixo
  function caixa(id, t, k = 1) {
    const [x0, z0, x1, z1, h] = M[id], c = P.cam, w = x1 - x0, p = z1 - z0, m = luzDe(id), y = h * k, o = { um: 1, m, pts: k < 1 ? [[0, 1 - k], [1, 1 - k], [1, 1], [0, 1]] : null }, l = (q, s) => { const v = t[q] || t.x; return Array.isArray(v) ? [v[0] * s, v[1] * s, v[2] * s] : v; };
    if (c.z < z0) C_([x0, h, z0], [w, 0, 0], [0, -h, 0], l('f', 1), o); else if (c.z > z1) C_([x1, h, z1], [-w, 0, 0], [0, -h, 0], l('t', 0.9), o);
    if (c.x < x0) C_([x0, h, z1], [0, 0, -p], [0, -h, 0], l('e', 0.8), o); else if (c.x > x1) C_([x1, h, z0], [0, 0, p], [0, -h, 0], l('d', 0.75), o);
    if (c.y > y) C_([x0, y, z1], [w, 0, 0], [0, 0, -p], k < 1 ? COR.corte : l('c', 1.1), { um: 1, m });
  }
  S.coisas = () => {
    const c = P.cam, dentro = c.y < A - 0.02, L = KM.L, F = KM.F, B = P.bloco, K = S.corta; P.nevoa[3] = 0;
    if (c.z > 0) { C_([L + 2, 5.2, -6.5], [-(L + 4), 0, 0], [0, -5.4, 0], T.rua, { um: 1 }); C_([L, A, 0], [-L, 0, 0], [0, -A, 0], T.frente, { um: 1 }); }
    if (c.z < F) C_([0, A, F], [L, 0, 0], [0, -A, 0], T.fundo, { um: 1 }); if (c.x > 0) C_([0, A, 0], [0, 0, F], [0, -A, 0], T.esqP, { um: 1 }); if (c.x < L) C_([L, A, F], [0, 0, -F], [0, -A, 0], T.dirP, { um: 1 });
    if (dentro) { C_([0, A, 0], [L, 0, 0], [0, 0, F], T.teto, { um: 1, m: [0.72, 0.72, 0.78], rep: [1, 1] }); for (const t of TUBOS) { const v = t[0] === MAU[0] && t[1] === MAU[1] ? S.pisca : 1; C_([t[0] - 0.16, A - 0.06, t[1] - 0.75], [0.32, 0, 0], [0, 0, 1.5], COR.tuboL); C_([t[0] - 0.09, A - 0.09, t[1] - 0.7], [0.18, 0, 0], [0, 0, 1.4], [COR.tubo[0] * v, COR.tubo[1] * v, COR.tubo[2] * v]); } }
    else { const e = 0.16, tampa = (x0, z0, x1, z1) => C_([x0, A, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], COR.borda); if (c.z < F) tampa(-e, F, L + e, F + e); if (c.x > 0) tampa(-e, 0, 0, F); if (c.x < L) tampa(L, 0, L + e, F); if (c.z > 0) tampa(-e, -e, L + e, 0); }
    // a porta de vidro da rua: duas folhas que correm pros lados
    if (c.z > 0) { const [a, b, H] = KM.porta, m = (a + b) / 2, d = S.abre * (m - a) * 0.92, f = cor3('#5a5e68'); for (const [x0, x1] of [[a - d, m - d], [m + d, b + d]]) { const v0 = Math.max(a, x0), v1 = Math.min(b, x1); if (v1 - v0 < 0.02) continue; for (const [p, q] of [[v0, Math.min(v1, v0 + 0.07)], [Math.max(v0, v1 - 0.07), v1]]) C_([q, H, 0.03], [p - q, 0, 0], [0, -H, 0], f, { um: 1 }); C_([v1, H, 0.03], [v0 - v1, 0, 0], [0, -0.08, 0], f, { um: 1 }); C_([v1, 0.12, 0.03], [v0 - v1, 0, 0], [0, -0.12, 0], f, { um: 1 }); } }
    caixa('esq', { d: T.esq, c: COR.topo, x: COR.metal }, K.esq); caixa('dir', { e: T.dir, c: COR.topo, x: COR.metal }, K.dir); for (const k of ['g1', 'g2', 'g3']) caixa(k, { e: T[k + 'e'], d: T[k + 'd'], f: T.ponta[0], t: T.ponta[1], c: COR.topo }, K[k]);
    caixa('gel', { f: T.gel, c: COR.topo, x: COR.gel }, K.gel);
    if (c.z < 15.35) { const w = pw * U, x0 = KM.gelX[0] + 2 * w + 3 * U, l = T.vidro.w * U, h = T.vidro.h * U, y = h + 8 * U, a = S.gel * 1.8; C_([x0, y, 15.34], [Math.cos(a) * l, 0, -Math.sin(a) * l], [0, -h, 0], T.vidro, {}); }
    caixa('balcao', { t: T.balF, c: T.balC, f: COR.bal, x: COR.balT }, K.balcao); caixa('rack', { t: T.rackF, c: COR.topo, x: COR.rack }, K.rack); caixa('pao', { t: T.paoF, f: T.paoF, c: T.paoC, x: COR.pao }, K.pao); caixa('agua', { f: T.aguaF, c: T.aguaC, x: COR.agua }, K.agua);
    for (const p of S.gente) if (p.carrinho) {   // o carrinho vai na frente de quem empurra
      const s = Math.sin(p.rumo), q = Math.cos(p.rumo), o = [p.x + s * 0.72, p.z + q * 0.72], ponto = (a, l, y) => [o[0] + s * a + q * l, y, o[1] + q * a - s * l], w = 0.23, d = 0.36, y0 = 0.42, y1 = 0.92, H = [0, y0 - y1, 0], f = (a, b, t) => C_(a, [b[0] - a[0], 0, b[2] - a[2]], H, t, {}), l = S.luz(o[0], 0.5, o[1]), m = [l[0], l[1], l[2]];
      const A1 = ponto(-d, -w, y1), A2 = ponto(d, -w, y1), A3 = ponto(d, w, y1), A4 = ponto(-d, w, y1); f(A1, A2, T.cart); f(A2, A3, T.cartP); f(A3, A4, T.cart); f(A4, A1, T.cartP); C_(ponto(-d, -w, y0), [A2[0] - A1[0], 0, A2[2] - A1[2]], [A4[0] - A1[0], 0, A4[2] - A1[2]], COR.metal, { m });
      p.carga.forEach((cor, i) => { const b = ponto(-0.2 + (i % 3) * 0.2, i % 2 ? 0.09 : -0.09, 0), h = 0.2 + (i * 7 % 5) * 0.05; B(b[0] - 0.08, y0 + 0.01, b[2] - 0.08, b[0] + 0.08, y0 + h, b[2] + 0.08, cor, m); }); for (const [a, e] of [[-d, -w], [d, -w], [d, w], [-d, w]]) { const b = ponto(a, e, 0); B(b[0] - 0.03, 0, b[2] - 0.03, b[0] + 0.03, y0, b[2] + 0.03, COR.tuboL, m); }
    }
    if (S.extras) S.extras();
  };
  S.figuras = () => {
    const c = P.cam, Q = U, E = S.estoque, K = S.corta, alto = (id, y) => (K[id] === undefined ? 1 : K[id]) * M[id][4] > y, poe = (id, x, y, z) => P.poe('merc_' + id, 0, x, y, z, ARTE_MERC[id].length * Q, { sombra: 0, frente: 0.3 });
    if (alto('rack', 1.1)) { if (E.pilha > 0) poe('pilha', ...ITENS_MERC.pilha.em); for (let i = 0; i < Math.min(2, E.chocolate); i++) poe('chocolate', 6.65 + (i ? 0.17 : -0.1), 0.25, 2.68); }
    if (alto('g1', 1.3) && c.x > 4) for (let i = 0; i < E.curativo; i++) poe('curativo', ITENS_MERC.curativo.em[0], ITENS_MERC.curativo.em[1], 9.6 + i * 0.4); if (alto('g3', 1.3) && c.x > 10.2) for (let i = 0; i < E.fita; i++) poe('fita', ITENS_MERC.fita.em[0], ITENS_MERC.fita.em[1], 8.4 + i * 0.4);
    if (E.agua > 0) for (let i = 0; i < Math.min(3, E.agua); i++) poe('agua', 1.62 + i * 0.32, 0.8, 14.55); P.poe('merc_registro', 0, 3.3, 0.95, 2.35, 22 * Q, { sombra: 0, flip: true }); for (const [id, x] of S.esteira) P.poe('merc_' + (id === 'refri' ? 'lata' : id), 0, x, 0.95, 2.4, ARTE_MERC[id === 'refri' ? 'lata' : id].length * Q * (id === 'refri' ? 1 : 0.62), { sombra: 0, frente: 0.05 });
    if (!S.sai) for (let i = 0; i < 3; i++) { const t = P.T * (1.9 + i * 0.6) + i * 2.1, pousa = Math.sin(P.T * 0.7 + i * 2) > 0.2; P.poe('merc_mosca', 0, 9.5 + i * 0.3 + (pousa ? 0 : Math.sin(t * 2) * 0.24), pousa ? 0.92 : 1.1 + Math.sin(t * 3.1) * 0.13, 4.36 + (pousa ? 0 : Math.cos(t * 1.7) * 0.2), 1.5 * Q, { meio: 1, sombra: 0, frente: 0.3 }); }
    for (const p of S.gente) { const s = Math.sin(p.rumo - P.C.a); if (Math.abs(s) > 0.25) p.vira = s < 0; const d = Math.hypot(p.x - c.x, p.z - c.z), f = P.A[p.folha]; if (f) P.poe(p.folha, p.q(P.T, p), p.x, (p.salta || 0) - f.pe * Q, p.z, 64 * Q, { flip: p.vira, sombra: 0.36, piso: 0, alfa: !p.firme && d < 1.7 ? cl((d - 0.8) / 0.9) * 0.99 : undefined }); }
    if (S.maisFiguras) S.maisFiguras();
    if (c.z < 15.4) { P.brilho(6.4, 1.3, 15.2, 2.6, [0.3, 0.42, 0.5], 0.2 + S.gel * 0.35); for (let i = 0; i < 5 && S.gel > 0.05; i++) { const k = (P.T * 0.5 + i * 0.2) % 1; P.brilho(KM.refri + 0.5 + h2(i, 5) * 1.1, 0.9 - k * 0.8, 15.1 - k * 0.6, 0.35, [0.5, 0.6, 0.66], 0.3 * S.gel * (1 - k)); } }   // o ar gelado caindo da porta aberta
    if (c.y < A) for (const t of TUBOS) if (Math.abs(t[1] - c.z) < 9) P.brilho(t[0], A - 0.12, t[1], 0.8, [0.6, 0.66, 0.74], 0.3 * (t[0] === MAU[0] && t[1] === MAU[1] ? S.pisca : 1));
  };
  S.zera = () => { S.gel = S.abre = 0; S.pisca = 1; S.estoque = { pilha: 1, fita: 1, curativo: 1, agua: 5, chocolate: 4 }; S.gente = []; S.corta = {}; S.esteira = []; S.passo = S.extras = S.maisFiguras = S.quem = null; S.sai = false; }; S.zera();
  const G3 = placa3d(); if (G3) { do { G3.lugarPronto(S); yield; } while (S.placa.falta && S.placa.falta.length); for (const t of Object.values(T).flat().filter(t => t && t.d).sort((a, b) => b.h - a.h)) { G3.guardaParede(t); yield; } }
  S.T = T; return S;
}
// o mercado aos poucos, antes dele (motor/laco.js). Trabalha ate o instante "ate"; true quando acabou
function adiantarMercado3d(ate) {
  const P = pode3d() && palcoDoJogo(); if (!P || P.mercado3d) return true; const obra = P.obraMerc || (P.obraMerc = montarMercado3d(P));
  try { do { const r = obra.next(); if (r.done) { P.mercado3d = r.value; P.obraMerc = null; return true; } } while (performance.now() < ate); } catch (e) { P.obraMerc = null; throw e; } return false;
}
