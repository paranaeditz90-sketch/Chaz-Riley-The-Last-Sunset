// ESCOLHAS DENTRO DA CENA (LM, 26/12/2026: "Pode fazer os 3"; "as cutscenes nao sao intervalos entre partes jogaveis. Elas sao o proprio jogo").
// O mundo nao para: a camera continua, quem espera atua, e o personagem faz na tela o que foi escolhido. Nenhuma fala nova: cada caminho usa as que ja existem.
//   sacola (elevador, Chaz):  'conferiu' = olha a lista e ve que falta o refri; 'jurou' = "ta tudo aqui". Deixar o tempo passar vale como jurou.
//                             volta no AP (assume ou empurra pro LM), no mercado (quem assumiu desce antes: as prateleiras demoram mais pra esvaziar) e na nota fiscal
//   onibus (o ponto, LM):     'passou' = deixou o urso subir primeiro; 'primeiro' = subiu na frente (o tempo tambem). E o mesmo urso do mercado e da escada:
//                             quem deu passagem tem mais tempo na mira, e se o tempo acabar o LM abaixa a arma em vez de atirar
//   porta (Frankie, Rilley):  'perguntou' = quer saber quem falou que era amanha; 'deixou' = nao pergunta. Quem deixou passar chega no AP sem o grito
// Nos dados (sistemas/escada_decisao.js, passoDoCaminho): "so": {"sacola": "conferiu"} o passo so existe nesse caminho; "fora": {...} o passo some nele.
const ICONE_LISTA = 'M10 7h20v26H10zM13 12h3v3h-3zM18 12h9v3h-9zM13 18h3v3h-3zM18 18h9v3h-9zM13 24h3v3h-3zM18 24h9v3h-9z', ICONE_CERTO = 'M8 20l5-5 5 6L29 9l5 5-16 18z', ICONE_SOBE = 'M7 32v-7h7v-7h7v-7h12v21z', ICONE_PASSA = 'M8 16h14V9l12 11-12 11v-7H8z', ICONE_QUEM = 'M13 14a7 7 0 1 1 10 6v4h-6v-7c4 0 4-6 1-6-2 0-2 1-2 3zM17 27h6v6h-6z', ICONE_QUIETO = 'M9 17h22v6H9z';
const ESCOLHAS_CENA = {
  sacola: { quem: 'chaz', com: 'lm', padrao: 'jurou', ops: [{ id: 'conferiu', texto: 'CONFERIR A LISTA', icone: ICONE_LISTA }, { id: 'jurou', texto: 'DIZER QUE TÁ TUDO ALI', icone: ICONE_CERTO }] },
  onibus: { quem: 'lm', com: 'urso', padrao: 'primeiro', ops: [{ id: 'primeiro', texto: 'SUBIR', icone: ICONE_SOBE }, { id: 'passou', texto: 'DEIXAR O URSO PASSAR', icone: ICONE_PASSA }] },
  porta: { quem: 'rilley', com: 'frankie', padrao: 'perguntou', ops: [{ id: 'perguntou', texto: 'QUEM FALOU?', icone: ICONE_QUEM }, { id: 'deixou', texto: 'DEIXAR PRA LÁ', icone: ICONE_QUIETO }] },
};
const daHistoria = (c, k) => [].concat(c[k]).includes(historia[k] || (ESCOLHAS_CENA[k] || {}).padrao);   // quem pulou a cena, ou nao escolheu, segue o caminho de sempre
const passoCabe = p => !(p.so && !Object.keys(p.so).every(k => daHistoria(p.so, k))) && !(p.fora && Object.keys(p.fora).some(k => daHistoria(p.fora, k)));
async function decideNaCena(P, id, seg, fn) {
  const D = ESCOLHAS_CENA[id], c = cena.id; evento('cena_escolha', { cena: c, id, opcoes: D.ops.map(o => o.texto), segundos: seg }); P.cala(); let r = await P.decide(D.ops, seg, fn); const demorou = r === 'tempo'; if (demorou) r = D.padrao; P.decidiu = r;
  historia[id] = r; escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: D.quem, conversa: 'cena:' + c, com: D.com, no: id, pergunta: '', escolha: r, marca: r, demorou, opcoes: [] }); evento('cena_escolheu', { cena: c, id, escolha: r }); return r;
}
const desenhoDePerto = pinta => { const c = novoCanvas(160, 90), q = c.getContext('2d'), r = (x, y, w, h, cor) => { q.fillStyle = cor; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }; return g => { q.clearRect(0, 0, 160, 90); q.imageSmoothingEnabled = false; pinta(q, r); g.save(); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 480, 270); g.restore(); }; };
// a lista das compras na pata do Chaz. V.sobe 0..1; V.dedo 0..3: a linha em que ele esta. So o refri ficou sem risco
function listaDeCompras(V) {
  const CAFE = ['..kkkkkk..', '.kMmmmmMk.', '.kmmmmmmk.', '.kmwwwwmk.', '.kmwbbwmk.', '.kmwbbwmk.', '.kmwwwwmk.', '.kmmmmmmk.', '.kkkkkkkk.'], PAO = ['............', '..oooooooo..', '.oOOoOOoOOo.', 'oOooOooOooOo', 'oooooooooooo', '.oooooooooo.'], QUEIJO = ['.......yy.', '.....yyyy.', '...yyyyyy.', '.yyyyoyyy.', 'yyyyyyyyy.', 'yoyyyyyoy.', 'yyyyoyyyy.', 'yyyyyyyyy.'], C = coresPata('chaz');
  return desenhoDePerto((q, r) => {
    const y = 96 - 95 * V.sobe, x = 47, arte = (a, X, Y) => a.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (COR_MERC[l[i]]) r(X + i, Y + j, 1, 1, COR_MERC[l[i]]); });
    r(x - 1, y - 1, 66, 92, '#2a2230'); r(x, y, 64, 90, '#efe6cf'); r(x, y, 64, 2, '#fbf7ea'); r(x + 61, y, 3, 90, '#cfc2a4'); for (let i = 0; i < 4; i++) r(x + 4, y + 21 + i * 18, 54, 1, '#b8c4d4'); r(x + 31, y, 1, 90, '#ded2b6');
    [[CAFE, 8], [PAO, 7], [QUEIJO, 8]].forEach(([a, X], i) => { arte(a, x + X, y + 9 + i * 18); for (let k = 0; k < 5; k++) r(x + 38 + k, y + 13 + i * 18 + (k < 2 ? k : 4 - k), 2, 2, '#2e8a4a'); for (let k = 5; k < 10; k++) r(x + 38 + k, y + 12 + i * 18 - (k - 4) + 3, 2, 2, '#2e8a4a'); });
    pintaItemMerc(q, 'refri', x + 9, Math.round(y + 59)); r(x + 38, y + 61, 9, 9, '#8a7f6a'); r(x + 39, y + 62, 7, 7, '#efe6cf'); if (V.pisca) { r(x + 36, y + 59, 13, 1, '#d8382c'); r(x + 36, y + 71, 13, 1, '#d8382c'); r(x + 36, y + 59, 1, 13, '#d8382c'); r(x + 48, y + 59, 1, 13, '#d8382c'); }
    const dy = y + 11 + V.dedo * 18, m = 53;   // o dedo vem da direita e desce linha por linha
    for (let j = 0; j < 9; j++) { const l = j === 0 || j === 8 ? 3 : j === 1 || j === 7 ? 1 : 0; r(x + m + l - 1, dy + j - 1, 90, 1, C.contorno); if (j > 0 && j < 8) r(x + m + l + (j === 1 || j === 7 ? 1 : 0), dy + j - 1, 90, 1, j > 5 ? C.sombra : C.cor); } r(x + m + 26, dy + 7, 80, 60, C.contorno); r(x + m + 27, dy + 6, 80, 60, C.cor); r(x + m + 27, dy + 30, 80, 40, C.sombra); r(x + m + 28, dy + 16, 9, 1, C.contorno); r(x + m + 28, dy + 24, 8, 1, C.contorno);
  });
}
// na mira, o LM lembra de onde conhece aquela cara: o ponto, a porta amarela, o urso subindo na frente
function lembraDoPonto(V) {
  let f = null; return g => {
    if (!f) { f = novoCanvas(160, 90); const q = f.getContext('2d'), antes = ctx; ctx = q; q.imageSmoothingEnabled = false; try { vistaSo3d(() => paisagem(0, -10, 160, 74, 4, 0)); const A = arteOnibus(ONIBUS_GRANDE); q.save(); q.drawImage(A.cv, 62 - A.ax, 76 - A.ay); q.restore(); } finally { ctx = antes; } q.fillStyle = '#8e8478'; q.fillRect(0, 76, 160, 14); q.fillStyle = '#b0a698'; q.fillRect(0, 76, 160, 2);
      q.fillStyle = '#1a1418'; q.fillRect(105, 12, 28, 62); if (imgs.ursoParado) q.drawImage(imgs.ursoParado, 0, 0, 52, 64, 92, 18, 52, 64); if (imgs.lmParado) q.drawImage(imgs.lmParado, 0, 0, 52, 64, 40, 22, 52, 64); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#e8b888'; q.fillRect(0, 0, 160, 90); q.globalCompositeOperation = 'source-over'; }
    g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = V.a; const k = 1 + 0.05 * V.k; g.translate(240, 135); g.scale(k, k); g.drawImage(f, -240, -135, 480, 270); g.restore(); if (V.luz > 0) { g.save(); g.globalAlpha = V.luz; g.fillStyle = '#fff0d8'; g.fillRect(0, 0, 480, 270); g.restore(); }
  };
}
