// MAPA: monta a grade de blocos da fase a partir de dados/fase_teste.json.
// solido(coluna, linha) diz se tem chao ali.

// ---------- fase ----------
const FASE = DADOS.fase;
const OFF = FASE.percursoComeca;      // o percurso de plataforma comeca nessa coluna
const COLS = FASE.colunas, LINS = FASE.linhas;
const mapa = [];
for (let y = 0; y < LINS; y++) mapa.push(new Array(COLS).fill(0)); // 0 vazio, 1 terra, 2 pedra, 3 feno (para chumbo)
const buracos = [];
function chao(x0, x1, sup) { for (let x = x0; x <= x1; x++) for (let y = sup; y < LINS; y++) mapa[y][x] = 1; }
function pedra(x0, x1, y) { for (let x = x0; x <= x1; x++) mapa[y][x] = 2; }
function feno(x0, x1, y0, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) mapa[y][x] = 3; }
for (const t of FASE.terreno) {
  if (t.tipo === 'chao') chao(t.de, t.ate, t.linha);
  else if (t.tipo === 'pedra') pedra(t.de, t.ate, t.linha);
  else if (t.tipo === 'feno') feno(t.de, t.ate, t.linhaDe, t.linhaAte);
  else if (t.tipo === 'buraco') buracos.push([t.de, t.ate]);
}
const LARG = COLS * T, ALT = LINS * T;
const BANDEIRA_COL = FASE.bandeira.col;

// coisas da fase que a IA pode saber se o jogador ja viu (dados em blocos, aqui viram px)
const PONTOS = FASE.pontos.map(p => ({ id: p.id, nome: p.nome, tipo: p.tipo, x: p.col * T, y: p.lin * T, w: p.larg * T, h: p.alt * T }));
function solido(tx, ty) {
  if (tx < 0 || tx >= COLS) return true;
  if (ty < 0 || ty >= LINS) return false;
  return mapa[ty][tx] !== 0;
}
