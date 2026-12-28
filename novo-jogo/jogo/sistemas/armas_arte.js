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
    cabo: [4, 4], apoio: [12, 4], ponta: 27,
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
    cabo: [4, 6], apoio: [12, 6], ponta: 28,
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

// ---------- bracos: do ombro ate a arma ----------
// Com a arma na pata o corpo usa uma folha SEM braco (ferramentas/desenhar_sem_braco.py) e o braco e montado aqui, no
// jeito do sprite: gordinho, cor chapada, contorno de 1 px e a pata na ponta. Cada posicao (mao em relacao ao ombro)
// e montada uma vez so e fica guardada.
const BRACO = {
  perto: { osso: 6, ombro: 3.1, cotovelo: 2.7, punho: 2.5, pata: 3.3 },
  longe: { osso: 6, ombro: 2.6, cotovelo: 2.4, punho: 2.2, pata: 2.9 },
};
const cacheBraco = new Map();
// mx, my = mao em relacao ao ombro (olhando pra direita)
// sujo = { S, chave } do braco machucado (sistemas/sangue.js): a mesma pintura do corpo, seguindo o ombro, o cotovelo e a mao
function imagemBraco(quem, C, longe, mx, my, f, sujo) {
  const chave = quem + (longe ? 'L' : 'P') + f + ',' + mx + ',' + my + (sujo ? sujo.chave : '');
  let img = cacheBraco.get(chave);
  if (img) return img;
  const B = longe ? BRACO.longe : BRACO.perto, d = Math.hypot(mx, my) || 0.01;
  // cotovelo: dobra pra baixo quando a mao esta perto; esticado, so uma barriguinha
  const dobra = d < B.osso * 2 ? Math.min(4.5, Math.sqrt(B.osso * B.osso - d * d / 4)) : 0.6;
  const nx = -my / d, ny = mx / d, lado = ny > 0 || (ny === 0 && nx < 0) ? 1 : -1;
  const ex = mx / 2 + nx * lado * dobra, ey = my / 2 + ny * lado * dobra;
  const ossos = [[0, 0, ex, ey, B.ombro, B.cotovelo], [ex, ey, mx, my, B.cotovelo, B.punho]];
  const dentro = (x, y) => {
    if (Math.hypot(x - mx, (y - my) * 1.08) <= B.pata) return true;
    for (const [ax, ay, bx, by, ra, rb] of ossos) {
      const vx = bx - ax, vy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      if (Math.hypot(x - ax - vx * k, y - ay - vy * k) <= ra + (rb - ra) * k) return true;
    }
    return false;
  };
  const x0 = Math.floor(Math.min(0, ex, mx)) - 5, y0 = Math.floor(Math.min(0, ey, my)) - 5, w = Math.ceil(Math.max(0, ex, mx)) + 6 - x0, h = Math.ceil(Math.max(0, ey, my)) + 6 - y0;
  const cv = novoCanvas(w, h), g = cv.getContext('2d'), por = (x, y, cor) => { g.fillStyle = cor; g.fillRect(f > 0 ? x - x0 : w - 1 - (x - x0), y - y0, 1, 1); };
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (dentro(x, y)) por(x, y, longe ? C.sombra : C.cor);
    else if (dentro(x + 1, y) || dentro(x - 1, y) || dentro(x, y + 1) || dentro(x, y - 1)) {
      // no ombro nao tem linha entre o braco e o tronco: e o mesmo pelo
      if (longe ? x <= 0 && Math.hypot(x, y) < 4.5 : x >= -1 && Math.hypot(x, y) < 4.6 && Math.hypot(x - mx, y - my) > B.pata + 1.2) continue;
      por(x, y, C.contorno);
    }
  }
  if (!longe) { por(mx - 1, my + 1, C.sombra); por(mx - 1, my + 2, C.sombra); por(mx + 1, my + 1, C.sombra); por(mx + 1, my + 2, C.sombra); }   // dedos fechados
  if (sujo) {
    const m = new Uint8Array(w * h), desl = p => [p[0] - x0, p[1] - y0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x + x0, Y = y + y0;
      if (dentro(X, Y)) m[y * w + x] = 1; else if (dentro(X + 1, Y) || dentro(X - 1, Y) || dentro(X, Y + 1) || dentro(X, Y - 1)) m[y * w + x] = 2;
    }
    pintarNoCampo({ w, h, m, braco: medirLinha([desl([0, 0]), desl([ex, ey]), desl([mx, my])]), tronco: null, perna: null, cara: [], nariz: null }, sujo.S, quem, (x, y, cor) => por(x + x0, y + y0, cor), 'braco');
  }
  img = { cv, ox: f > 0 ? x0 : -(x0 + w - 1), oy: y0 };
  if (cacheBraco.size > 900) cacheBraco.clear();
  cacheBraco.set(chave, img);
  return img;
}
// braco do ombro O ate a mao M (pontos na tela)
function desenharBraco(c, quem, C, longe, O, M, f, sujo) {
  const img = imagemBraco(quem, C, longe, Math.round((M[0] - O[0]) * f), Math.round(M[1] - O[1]), f, sujo);
  c.drawImage(img.cv, O[0] + img.ox, O[1] + img.oy);
}
