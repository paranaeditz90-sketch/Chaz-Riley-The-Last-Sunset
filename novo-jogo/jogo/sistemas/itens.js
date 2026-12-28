// ITENS: coisas no chao que da pra pegar (dados/fase_teste.json, itens).
// Perto de um item, o botao Falar vira "Pegar ..." (tecla E). O personagem abaixa, pega e o item vai pro inventario dele.

const PEGAR = {
  porQuadro: 0.1,      // cada quadro da folha pegar (5 quadros)
  segura: 0.35,        // fica um tempo de pe mostrando o item na mao
  quadroNaMao: 2,      // a partir desse quadro o item sai do chao e vai pra mao
  mao: [[38, 50], [40, 54], [40, 53], [40, 49], [40, 42]],   // onde fica a mao em cada quadro (x, y no quadro de 52x64, olhando pra direita)
  alcance: 16          // distancia maxima da mao ate o item, em px
};
const novoItem = it => ({ id: it.id, nome: it.nome, arma: it.arma || null, tipo: it.tipo || (it.id.startsWith('refri') ? 'refri' : null), x0: it.col * T + T / 2, x: it.col * T + T / 2,
  chao: it.chao * T, volta: it.volta || 0, noChao: true, tVolta: 0, pegos: 0 });
const itens = (DADOS.fase.itens || []).map(novoItem);
const inventario = {};   // id do personagem -> lista de { id, nome, t }
let itemPerto = null;

function maoX(e) { return e.x + e.w / 2 + e.olha * 14; }
function calcularItemPerto() {
  const j = pers[atual];
  itemPerto = null;
  if (!j.noChao || j.pegando || dialogo.ativo) return;
  let md = 1e9;
  for (const it of itens) {
    if (!it.noChao || Math.abs(it.chao - (j.y + j.h)) > 4) continue;
    // alcanca dos dois lados (vira pro item na hora de pegar)
    const d = Math.min(Math.abs(it.x - (j.x + j.w / 2 + 14)), Math.abs(it.x - (j.x + j.w / 2 - 14)));
    if (d <= PEGAR.alcance && d < md) { md = d; itemPerto = it; }
  }
}
function pegarItem(it) {
  const j = pers[atual];
  if (!it || j.pegando || !j.noChao) return false;
  const cabe = it.arma ? mochilaCabe(it.arma, true) : it.tipo ? mochilaCabe(it.tipo) : true;
  if (!cabe) { avisar(mochila.tem ? 'Mochila cheia' : 'Sem espaço. Falta uma mochila.'); som('fala_fecha'); return false; }
  j.olha = it.x >= j.x + j.w / 2 ? 1 : -1;
  j.vx = 0;
  j.pegando = { t: 0, item: it.id, naMao: false };
  evento('pegando_item', { item: it.id });
  som('pegar', { item: it.id });
  return true;
}
function quadroPegar(e) { return Math.min(4, Math.floor(e.pegando.t / PEGAR.porQuadro)); }
function passoItens(dt) {
  passoInventario(dt);
  for (const it of itens) if (!it.noChao && it.volta && !pers.some(p => p.pegando && p.pegando.item === it.id)) {
    it.tVolta -= dt; if (it.tVolta <= 0) { it.noChao = true; it.x = it.x0; }   // fase de teste: o item volta pra poder pegar de novo
  }
  for (const e of pers) {
    if (!e.pegando) continue;
    const p = e.pegando, it = itens.find(i => i.id === p.item);
    p.t += dt / multPegar(e);   // braco ferido pega mais devagar (sistemas/ferimento.js)
    if (!p.naMao && quadroPegar(e) >= PEGAR.quadroNaMao) { p.naMao = true; if (it) { it.noChao = false; it.tVolta = it.volta; } }
    const sai = e === pers[atual] && querSair(p); if (sai && !p.naMao) { e.pegando = null; continue; }   // andou antes de encostar: o item fica
    if (p.t >= PEGAR.porQuadro * 5 + PEGAR.segura || sai) {
      e.pegando = null;
      if (it) {
        it.pegos++;
        (inventario[e.id] || (inventario[e.id] = [])).push({ id: it.id, nome: it.nome, t: +tempo.toFixed(2) });
        evento('pegou_item', { quem: e.id, item: it.id });
        comoSe(e, () => { if (it.arma) darArma(it.arma); else if (it.tipo) mochilaDa(it.tipo); });   // vai pra quem pegou, mesmo que voce tenha trocado no meio; arma vai pra mao (sistemas/arma.js)
      }
    }
  }
  calcularItemPerto();
}
// latinha de refri, desenhada pixel a pixel (x, y = ponto de baixo-meio da lata na tela)
function desenharLata(c, x, y) {
  const corpo = '#fac83c', brilho = '#fff0a0', borda = '#3c1e0a';
  const pts = [[0, -1, brilho], [1, -1, corpo], [-1, 0, corpo], [0, 0, corpo], [1, 0, corpo], [2, 0, corpo], [0, 1, corpo], [1, 1, corpo],
    [-1, -1, borda], [2, -1, borda], [-2, 0, borda], [3, 0, borda], [-1, 1, borda], [2, 1, borda], [0, 2, borda], [1, 2, borda], [0, -2, borda], [1, -2, borda]];
  for (const [a, b, cor] of pts) px(c, x + a, y + b - 2, 1, 1, cor);
}
function desenharItens(cx, cy) {
  for (const it of itens) if (it.noChao) {
    if (it.arma) desenharArmaIcone(ctx, it.arma, fino(it.x - cx), fino(it.chao - cy) - 1);
    else if (it.tipo && it.tipo !== 'refri') desenharIconeNoChao(it.tipo, fino(it.x - cx), fino(it.chao - cy));
    else desenharLata(ctx, fino(it.x - cx), fino(it.chao - cy) - 1);
  }
  // dica em cima do item quando da pra pegar
  if (itemPerto && Math.floor(tempo * 2.5) % 2 === 0) px(ctx, fino(itemPerto.x - cx), fino(itemPerto.chao - cy) - 9, 1, 2, '#fff0a0');
}
// item na mao durante a animacao de pegar (dx, ddy = onde o quadro do corpo foi desenhado na tela)
function desenharItemNaMao(e, dx, ddy) {
  if (!e.pegando || !e.pegando.naMao) return;
  const [hx, hy] = PEGAR.mao[quadroPegar(e)];
  desenharLata(ctx, dx + (e.olha < 0 ? QL - 1 - hx : hx), ddy + hy);
}
