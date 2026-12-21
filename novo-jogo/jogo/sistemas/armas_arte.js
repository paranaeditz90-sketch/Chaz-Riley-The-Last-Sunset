// ARTE DAS ARMAS: o pixel art de cada arma, desenhado por codigo (letra = cor), e o giro em qualquer angulo.
// Cada arma e desenhada DEITADA, apontando pra direita, SEM contorno: o contorno escuro e posto sozinho depois de
// girar, entao fica certo em qualquer angulo. O giro e feito pixel a pixel (amplia 4x com Scale2x, gira e amostra),
// pra continuar no mesmo tamanho de pixel do resto do jogo. O resultado fica guardado (cache).
//
// cabo  = onde a mao segura (o giro e em volta dele)
// apoio = onde vai a segunda mao (armas de duas maos)
// boca  = ponta do cano (arma de fogo) | ponta = alcance do desenho (arma de golpe, pro rastro do golpe)
// pecas = partes que mudam (bomba da escopeta, pente, canos da serrada, corda e virote da besta)

const COR_ARTE = {
  k: '#272b36', m: '#4d5564', l: '#848fa1', h: '#d5dde8',             // metal: escuro, medio, claro, brilho
  d: '#667080', s: '#aab4c2', S: '#eef3fa',                           // lamina: sombra, aco, fio
  D: '#4c2a16', W: '#7e4a25', L: '#b37339',                           // madeira: sombra, media, clara
  p: '#1f2129', q: '#3a3f4d', Q: '#5a6172',                           // polimero/preto fosco
  R: '#7c201c', r: '#c0372e', e: '#e8695a',                           // vermelho
  B: '#8a611d', b: '#e2b045',                                         // latao
  w: '#3b2a21', v: '#725139', t: '#d8cfb9',                           // couro, fita
  u: '#9a5530', G: '#56663f', g: '#7f9458',                           // ferrugem, verde-oliva
};
const COR_CONTORNO = '#160f18';

function discoArte(r, cores) {   // linhas de um disco (a frigideira): cores(distancia 0..1, dx, dy) -> letra
  const linhas = [];
  for (let y = -r; y <= r; y++) {
    let l = '';
    for (let x = -r; x <= r; x++) { const d = Math.sqrt(x * x + y * y) / (r + 0.4); l += d <= 1 ? cores(d, x, y) : '.'; }
    linhas.push(l);
  }
  return linhas;
}

const ARTE_ARMAS = {
  // ---------- de fogo ----------
  escopeta: {
    cabo: [10, 5], apoio: [25, 5], boca: [36, 2],
    base: [
      '.................................h..',
      '...........llllllllllllllllllllllll.',
      '...LLLLLLLLmmmmmmmmmmmmmmmmmmmmmmmmm',
      '.LLWWWWWWWWmmkkkmmmkkkkkkkkkkkkkkkkk',
      'wWWWWWWWWDDmmmmmmmmlllllllllllll....',
      'wWWWWDD..DWkkkkkkkkkkkkkkkkkkkkk....',
      'wWDD.....WD..k..k...................',
      'wD.......DD..kkkk...................',
    ],
    pecas: { bomba: { x: 21, y: 3, linhas: ['LLLLLLLLLL', 'WDWDWDWDWW', 'WDWDWDWDWW', 'DDDDDDDDDD'] } },
  },
  pistola: {
    cabo: [2, 5], apoio: [4, 6], boca: [15, 2],
    base: [
      '.k..........h..',
      'hhhhhhhhhhhhhhh',
      'llklklllllllllk',
      'mmkmkmmmmmmmmmk',
      '.qqqqqqqqqqq...',
      '.qQqq.k...k....',
      'qQqp..kkkkk....',
      'qqpp...........',
      'qqp............',
      'pppp...........',
    ],
    pecas: { pente: { x: 0, y: 8, linhas: ['.lm', 'lmk', 'kkkk'] } },
  },
  revolver: {
    cabo: [3, 6], apoio: [5, 7], boca: [19, 2],
    base: [
      '.kk...............h',
      '..kllllllhhhhhhhhhh',
      '...mhhhmlmmmmmmmmmm',
      '...mllllmkkkkkkkkkk',
      '..LmmmmmmmmkkkkkkQ.',
      '.LWWkkkkk..........',
      '.LWWD.k.k..........',
      'LWWD..kkk..........',
      'LWWD...............',
      'WWDD...............',
    ],
    pecas: {},
  },
  submetralhadora: {
    cabo: [8, 6], apoio: [16, 8], boca: [29, 3],
    base: [
      '........k................h...',
      '.......lllllllllllll.....k...',
      '......hhhhhhhhhhhhhhhhhhhhh..',
      'kkkkkkmmmmmmmmmmmmmmlkmkmkmkk',
      'kk....mmkkkkmmmmmmmmmmmmmmmkk',
      'k.....qqqqqqqqqqqqqq.........',
      'k......qqk..k................',
      'kkk...qQp.kkk................',
      '.kkkkkqqp....................',
      '......ppp....................',
    ],
    pecas: { pente: { x: 15, y: 6, linhas: ['lmmk', 'lmmk', 'lmmk', 'lmmk', 'lmmk', 'lmmk', 'lmmk', 'kkkk'] } },
  },
  fuzil: {
    cabo: [12, 6], apoio: [26, 5], boca: [41, 3],
    base: [
      '..............kk..................k......',
      '............QQQQQQQQQQ............k......',
      'qqqqqqq....QqqqqqqqqqqQQQQQQQQQQQ.k...kkk',
      'qQQQQQQqmmmmqqqqqqqqqqqpqpqpqpqpqmmmmmkhk',
      'qqqqqqqqkkkkqqqkkkqqqqqpqpqpqpqpqkkkk.kkk',
      'pqqqpp.....pppppppppppppppppppppp........',
      'ppqp.......qqp.k.........................',
      'ppp.......qQp.kk.........................',
      'ppp.......qqp............................',
      '..........pp.............................',
    ],
    pecas: { pente: { x: 18, y: 6, linhas: ['lmmk.', 'lmmk.', '.lmmk', '.lmmk', '..kkkk'] } },
  },
  serrada: {
    cabo: [4, 6], apoio: [16, 7], boca: [27, 3],
    base: [
      '..........kk....',
      '.........kll....',
      '......LLLmhhm...',
      '....LLWWWmllm...',
      '..LLWWWWWmmmm...',
      '.LWWWDWDWkmmm...',
      'LWWWDD..k..k....',
      'LWWD....kkkk....',
      'WDD.............',
    ],
    pecas: {
      cano: { x: 13, y: 1, pivo: [13, 6], linhas: [
        '.............h',
        'hhhhhhhhhhhhhh',
        'mmmmmmmmmmmmmk',
        'kkkkkkkkkkkkkk',
        'llllllllllllll',
        'mmmmmmmmmmmmmk',
        'LLLLLLLL......',
        'WWWWWWWD......',
        '.DDDDDD.......',
      ] },
    },
  },
  besta: {
    cabo: [8, 10], apoio: [19, 9], boca: [31, 6],
    base: [
      '......................gg........',
      '.......................gg.......',
      '........................gg......',
      '.........................gG.....',
      '.........................gG.....',
      '..........................gG....',
      '............kkkkkkkkkkkkkkkGkk..',
      'LLLLLLLLLLLLllllllllllllllgGmmk.',
      'wWWWWWWWWWWWWWWWWWWWWWWWWDgGkk..',
      'wWWWWWWDDDDDDDDDDDDD......gG....',
      'wWWD..DWW.k.k............gG.....',
      'wDD..DWW..kk.............gG.....',
      '.....DDD................gG......',
      '.......................GG.......',
      '......................GG........',
    ],
    pecas: {
      cordaArmada: { x: 0, y: 0, linhas: [
        '......................h', '.....................h.', '...................hh..', '..................h....', '................hh.....', '...............h.......',
        '..............h........', '.......................', '..............h........', '...............h.......', '................hh.....', '..................h....', '...................hh..', '.....................h.', '......................h'] },
      cordaSolta: { x: 22, y: 0, linhas: ['h', 'h', 'h', 'h', 'h', 'h', '.', '.', '.', 'h', 'h', 'h', 'h', 'h', 'h'] },
      virote: { x: 13, y: 5, linhas: ['rr...................', '.rr................h.', 'vvvvvvvvvvvvvvvvvvhhS'] },
    },
  },
  // ---------- de golpe ----------
  taco: {
    cabo: [4, 4], apoio: [9, 4], ponta: 26,
    base: [
      '....................LLLLLLL..',
      '...............LLLLLLLLLLLLL.',
      'vw.......LLLLLLLLLWWWWWWWWWWL',
      'vwtwtwtWWWWWWWWWWWWWWWWWWWWWW',
      'vwwtwtwDDDDDDDWWWWWWWWWWWWWWD',
      'vw.............DDDDDDWWWWWDD.',
      '....................DDDDDDD..',
    ],
    pecas: {},
  },
  taco_pregos: {
    cabo: [4, 5], apoio: [9, 5], ponta: 26,
    base: [
      '..................h....h.....',
      '..................l.LLLlLh..',
      '...............LLLLLLLLLLLl..',
      'vw.......LLLLLLLLLWWWuWWWWWWL',
      'vwtwtwtWWWWWWWWWWWWWWWWWuWWlh',
      'vwwtwtwDDDDDDDWWWuWWWWWWWWWWD',
      'vw.............DDDDDDWWWWWDD.',
      '...............l....lDDDDlD..',
      '...............h....h....h...',
    ],
    pecas: {},
  },
  pe_de_cabra: {
    cabo: [6, 6], apoio: [11, 6], ponta: 26,
    base: [
      '.....................rrrrr..',
      '....................rreerrr.',
      '...................hr....err',
      '..................hh......rr',
      '...........................r',
      '..eeeeeeeeeeeeeeeeeeeeeeeeer',
      'hlrrrrrrrrrrrrrrrrrrrrrrrrr.',
      'hlRRRRRRRRRRRRRRRRRRRRRRRR..',
      'h...........................',
    ],
    pecas: {},
  },
  machado: {
    cabo: [4, 4], apoio: [11, 4], ponta: 27,
    base: [
      '.......................k.....',
      '......................rrr....',
      '......................rrrr...',
      'wLLLLLLLLLLLLLLLLLLLLeeeeel..',
      'wWWWWWWWWWWWWWWWWWWWWrrrrrl..',
      'wDDDDDDDDDDDDDDDDDDDDRRRRRl..',
      '.....................rrrrr...',
      '....................rrrrrrr..',
      '...................errrrrrrr.',
      '...................srrrrrrss.',
      '...................SSssssSSS.',
      '....................SSSSSSS..',
    ],
    pecas: {},
  },
  facao: {
    cabo: [3, 4], apoio: [5, 4], ponta: 27,
    base: [
      '.....................dddddd...',
      '..............ddddddddssssssd.',
      'LLLLLLLkddddddsssssssssssssssd',
      'WtWWtWWkssssssssssssssssssssS.',
      'WWWWWWWkssssssssssssSSSSSSSS..',
      'DDDDDDDkSSSSSSSSSSSSSSSSSS....',
      '..............SSSSSSSSS.......',
    ],
    pecas: {},
  },
  marreta: {
    cabo: [4, 6], apoio: [13, 6], ponta: 28,
    base: [
      '......................hhhhhhh',
      '.....................hlllllllm',
      '.....................lllllllmm',
      '.....................mllllmmmk',
      '.....................kkkkkkkkk',
      'wLLLLLLLLLLLLLLLLLLLLmmmmmmmmk',
      'wWWWWWWWWWWWWWWWWWWWWmmmmmmmmk',
      'wDDDDDDDDDDDDDDDDDDDDkkkkkkkkk',
      '.....................mmmmmmmmk',
      '.....................mmmmmmmkk',
      '.....................kmmmmkkkk',
      '......................kkkkkkk.',
    ],
    pecas: {},
  },
  frigideira: {
    cabo: [4, 8], apoio: [7, 8], ponta: 24,
    base: [],
    pecas: {
      empunha: { x: 0, y: 7, linhas: ['qqqqqqqqqqqqq', 'q.qqppppppppp', 'pppppppp.....'] },
      prato: { x: 11, y: 1, linhas: discoArte(7, (d, x, y) => d > 0.82 ? (y < -1 ? 'h' : y > 2 ? 'k' : 'l') : d > 0.66 ? 'm' : x + y < -4 ? 'm' : (x === -2 && y === -2) || (x === -3 && y === -1) ? 'l' : 'k') },
    },
  },
  faca: {
    cabo: [3, 3], apoio: [5, 3], ponta: 16,
    base: [
      '......l..........',
      '......lsssssss...',
      'wvwwvwlssssssss..',
      'wwvwwvlddddddddhh',
      'wvwwvwlSSSSSSSSh.',
      '......lSSSSSS....',
      '......l..........',
    ],
    pecas: {},
  },
};

// ---------- montar, girar, contornar ----------
// pixels da arma: Map 'x,y' -> letra. partes = { nomeDaPeca: false (sem ela) | [dx, dy] (deslocada) | { graus } (dobrada no pivo) }
function pixelsArte(id, partes) {
  const A = ARTE_ARMAS[id], m = new Map();
  const por = (linhas, x0, y0) => linhas.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.' && l[x] !== ' ') m.set((x0 + x) + ',' + (y0 + y), l[x]); });
  por(A.base, 0, 0);
  for (const nome in A.pecas) {
    const P = A.pecas[nome]; let op = partes ? partes[nome] : undefined;
    if (op === undefined) op = nome !== 'cordaSolta';   // parado: tudo no lugar (menos a corda solta)
    if (!op) continue;
    if (op.graus) {   // peca que dobra em volta de um pivo (os canos da serrada abrindo)
      const tmp = new Map();
      P.linhas.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') tmp.set((P.x + x) + ',' + (P.y + y), l[x]); });
      const [px0, py0] = P.pivo, a = op.graus * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
      for (let y = py0 - 20; y <= py0 + 20; y++) for (let x = px0 - 20; x <= px0 + 20; x++) {
        const ux = x + 0.5 - px0, uy = y + 0.5 - py0, k = Math.floor(px0 + ux * cos + uy * sin) + ',' + Math.floor(py0 - ux * sin + uy * cos);
        if (tmp.has(k)) m.set(x + ',' + y, tmp.get(k));
      }
    } else por(P.linhas, P.x + (Array.isArray(op) ? op[0] : 0), P.y + (Array.isArray(op) ? op[1] : 0));
  }
  return m;
}
// Scale2x: amplia sem borrar, arredondando as quinas (usado so pra girar)
function scale2x(m) {
  const r = new Map(), pontos = new Set();
  for (const k of m.keys()) {
    const [x, y] = k.split(',').map(Number);
    pontos.add(k); pontos.add((x + 1) + ',' + y); pontos.add((x - 1) + ',' + y); pontos.add(x + ',' + (y + 1)); pontos.add(x + ',' + (y - 1));
  }
  for (const k of pontos) {
    const [x, y] = k.split(',').map(Number), P = m.get(k);
    const A = m.get(x + ',' + (y - 1)), B = m.get((x + 1) + ',' + y), C = m.get((x - 1) + ',' + y), D = m.get(x + ',' + (y + 1));
    const q = [C === A && C !== D && A !== B ? A : P, A === B && A !== C && B !== D ? B : P, D === C && D !== B && C !== A ? C : P, B === D && B !== A && D !== C ? D : P];
    for (let i = 0; i < 4; i++) if (q[i] !== undefined) r.set((x * 2 + (i & 1)) + ',' + (y * 2 + (i >> 1)), q[i]);
  }
  return r;
}
// gira "graus" (positivo = ponta pra baixo) em volta do cabo. Devolve Map em coordenadas relativas ao cabo.
function girarArte(m, cabo, graus) {
  const r = new Map();
  if (!m.size) return r;
  if (graus === 0) { for (const [k, v] of m) { const [x, y] = k.split(',').map(Number); r.set((x - cabo[0]) + ',' + (y - cabo[1]), v); } return r; }
  let raio = 0;
  for (const k of m.keys()) { const [x, y] = k.split(',').map(Number); raio = Math.max(raio, Math.hypot(x - cabo[0], y - cabo[1])); }
  raio = Math.ceil(raio) + 2;
  const grande = scale2x(scale2x(m));
  const a = graus * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  for (let y = -raio; y <= raio; y++) for (let x = -raio; x <= raio; x++) {
    // centro do pixel de destino, girado de volta (o cabo fica no meio do pixel dele)
    const u = x * cos + y * sin + cabo[0] + 0.5, v = -x * sin + y * cos + cabo[1] + 0.5;
    const c = grande.get(Math.floor(u * 4) + ',' + Math.floor(v * 4));
    if (c !== undefined) r.set(x + ',' + y, c);
  }
  return r;
}
const cacheArte = new Map();
// imagem pronta: { cv, ox, oy, w, h } (ox, oy = canto em relacao ao cabo). f = -1 espelha. O angulo anda de 5 em 5 graus.
function imagemArma(id, graus, f, partes) {
  graus = Math.round(graus / 5) * 5;
  const chave = id + '|' + graus + '|' + f + '|' + (partes ? JSON.stringify(partes) : '');
  let img = cacheArte.get(chave);
  if (img) return img;
  const m = girarArte(pixelsArte(id, partes), ARTE_ARMAS[id].cabo, graus);
  const pix = new Map();
  for (const [k, v] of m) { const [x, y] = k.split(',').map(Number); pix.set((f < 0 ? -x : x) + ',' + y, COR_ARTE[v] || '#ff00ff'); }
  const borda = [];
  for (const k of pix.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (!pix.has(n)) borda.push(n); }
  }
  for (const k of borda) pix.set(k, COR_CONTORNO);
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  for (const k of pix.keys()) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cv = novoCanvas(x1 - x0 + 1, y1 - y0 + 1), g = cv.getContext('2d');
  for (const [k, cor] of pix) { const [x, y] = k.split(',').map(Number); g.fillStyle = cor; g.fillRect(x - x0, y - y0, 1, 1); }
  img = { cv, ox: x0, oy: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  if (cacheArte.size > 600) cacheArte.clear();
  cacheArte.set(chave, img);
  return img;
}
// desenha a arma com o cabo em (hx, hy)
function desenharArte(c, id, hx, hy, f, graus, partes) {
  const img = imagemArma(id, graus, f, partes);
  c.drawImage(img.cv, Math.round(hx) + img.ox, Math.round(hy) + img.oy);
}
// onde cai um ponto do desenho (boca, apoio...) com a arma girada: devolve [dx, dy] a partir do cabo
function pontoArte(id, ponto, graus, f) {
  const A = ARTE_ARMAS[id], a = Math.round(graus / 5) * 5 * Math.PI / 180;
  const x = ponto[0] - A.cabo[0], y = ponto[1] - A.cabo[1];
  return [Math.round(f * (x * Math.cos(a) - y * Math.sin(a))), Math.round(x * Math.sin(a) + y * Math.cos(a))];
}
// deitada no chao (item) ou no icone: mx = meio, chao = linha de baixo
function desenharArteDeitada(c, id, mx, chao) {
  const img = imagemArma(id, 0, 1, null);
  c.drawImage(img.cv, Math.round(mx - img.w / 2), Math.round(chao - img.h + 1));
}
