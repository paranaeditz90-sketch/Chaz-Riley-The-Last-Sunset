// PERSONAGENS: cria os jogaveis (Chaz, Rilley...) na posicao inicial da fase.
// Quem existe e onde nasce: dados/personagens.json e dados/fase_teste.json.

// ---------- personagens ----------
const DEF_PERS = DADOS.personagens.jogaveis;   // id -> folhas de sprite e animacao
const W = DADOS.personagens.colisao.largura, H = DADOS.personagens.colisao.altura;  // caixa de colisao
function novoPers(id, nome, col, linhaChao) {
  const x = col * T + T / 2 - W / 2, y = linhaChao * T - H;
  return { id, nome, x, y, w: W, h: H, vx: 0, vy: 0, noChao: false, olha: 1, coyote: 0, buffer: 0,
    anim: 'parado', quadro: 0, dist: 0, tParado: 0, seguro: { x, y }, pisca: 0,
    emocao: 'neutro', tPulo: 9, tPouso: 0, pegando: null };   // emocao: sistemas/rostos.js; pegando: sistemas/itens.js
}
const pers = DADOS.fase.jogaveis.map(j => { const p = novoPers(j.id, DEF_PERS[j.id].nome, j.col, j.chao); p.olha = j.olha; return p; });
let atual = 0;
