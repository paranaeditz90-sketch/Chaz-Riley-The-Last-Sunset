// CAMADAS: o que nao se mexe numa cena e pintado uma vez e guardado; por quadro so se pinta de novo o pedaco que se mexe.
// 1. fundoParado(chave, ambiente, pinta, luzes, vinheta): o lugar inteiro parado. Guarda duas folhas do tamanho da tela: "cru" (sem luz) e
//    "aceso" (com luz, brilho e vinheta). Enquanto a chave nao muda, o quadro comeca do "aceso" pronto e devolve true. A chave tem que
//    ter tudo que muda o desenho ou a luz. Camera andando muda a chave todo quadro: ai nao guarda nada e devolve false (desenha direto).
// 2. remendos(caixas): onde alguem se mexe, volta o "cru". Desenha a gente por cima e chama acenderRemendos(), que poe a luz so ali.
//    O que se mexe TEM que caber numa caixa, senao fica sem luz. Caixas em pixel do mundo.
// 3. o quadro de perto: com a camera de cinema aproximada, o lugar e pintado direto numa folha e so o pedaco que aparece vai pra tela
//    (antes pintava a tela toda, copiava ela inteira e pintava ela de novo). Com o fundo pronto, nem isso: o "aceso" vai direto pra tela
//    aproximado, e da folha so saem os remendos.
const telaCtx = ctx;
const FP = { chave: '', quer: '', cru: null, aceso: null, luz: null, brilho: null, temBrilho: false, vinheta: 0.5, caixas: [], finas: [], direto: false };
function folhaDaTela(c, w, h) { if (c && c.width === w && c.height === h) return c; const n = novoCanvas(w, h); n.getContext('2d').imageSmoothingEnabled = false; return n; }
// roda "faz" com o desenho indo pra outra folha (mesma escala da tela)
function desenharEm(cv, faz) {
  const antes = ctx; ctx = cv.getContext('2d'); ctx.setTransform(escala, 0, 0, escala, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  try { faz(); } finally { ctx = antes; }
}
function folhaInteira(cv) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, 0, 0); ctx.restore(); }
function fundoParado(chave, ambiente, pinta, luzes, vinheta, tudo) {   // tudo: neste quadro vai ter coisa pintada fora das caixas (titulo, tela preta)
  const W = telaCtx.canvas.width, H = telaCtx.canvas.height; chave = cena.def.cenario + '|' + W + '|' + H + '|' + escala + '|' + chave;
  if (FP.chave !== chave) {
    if (FP.quer !== chave) { FP.quer = chave; return false; }   // so guarda o que ficou igual por dois quadros
    FP.cru = folhaDaTela(FP.cru, W, H); FP.aceso = folhaDaTela(FP.aceso, W, H); FP.luz = folhaDaTela(FP.luz, vistaL, vistaA); FP.brilho = folhaDaTela(FP.brilho, vistaL, vistaA);
    luzComecar(ambiente); desenharEm(FP.cru, () => { ctx.clearRect(0, 0, vistaL, vistaA); pinta(); }); luzes();   // pintar tambem mexe na luz (o carro tapa a de tras)
    desenharEm(FP.aceso, () => { folhaInteira(FP.cru); luzAplicar(vinheta); });
    for (const [de, para] of [[luzCv, FP.luz], [brilhoCv, FP.brilho]]) { const g = para.getContext('2d'); g.clearRect(0, 0, vistaL, vistaA); g.drawImage(de, 0, 0); }
    FP.temBrilho = LUZ.brilhou; FP.vinheta = vinheta; FP.chave = chave;
  }
  LUZ.fontes = []; FP.direto = !!QP.jan && !tudo; if (!FP.direto) folhaInteira(FP.aceso); return true;
}
// junta as caixas que se encostam: a luz multiplica, entao nenhum ponto pode passar por ela duas vezes
function remendos(caixas, finas) {   // finas: onde passa nevoa por cima do que ja esta aceso (faixaAcesa)
  const R = [];
  for (const [x, y, w, h] of caixas) {
    let a = [Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y)), Math.min(vistaL, Math.ceil(x + w)), Math.min(vistaA, Math.ceil(y + h))]; if (a[2] <= a[0] || a[3] <= a[1]) continue;
    for (let i = 0; i < R.length; i++) { const b = R[i]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) { a = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; R.splice(i, 1); i = -1; } }
    R.push(a);
  }
  FP.finas = (finas || []).map(([x, y, w, h]) => [Math.max(0, x - 1), Math.max(0, y - 1), Math.min(vistaL, x + w + 1), Math.min(vistaA, y + h + 1)]).filter(a => a[2] > a[0] && a[3] > a[1]); FP.caixas = FP.finas;
  if (FP.direto) copiarCaixas(FP.aceso, escala);
  FP.caixas = R; copiarCaixas(FP.cru, escala);
}
// copia so as caixas de uma folha (k = pixels da folha por pixel do mundo)
function copiarCaixas(cv, k) { for (const [a, b, c, d] of FP.caixas) { const w = Math.min(c - a, cv.width / k - a), h = Math.min(d - b, cv.height / k - b); if (w > 0 && h > 0) ctx.drawImage(cv, a * k, b * k, w * k, h * k, a, b, w, h); } }
function acenderRemendos() {
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; copiarCaixas(FP.luz, 1);
  if (FP.temBrilho) { ctx.globalCompositeOperation = 'lighter'; copiarCaixas(FP.brilho, 1); }
  ctx.globalCompositeOperation = 'source-over';
  if (FP.vinheta !== false && vinhetaCv) { ctx.globalAlpha = Math.min(1, (FP.vinheta || 0.5) * 2); copiarCaixas(vinhetaCv, 1); ctx.globalAlpha = 1; }
}
// uma cor lisa ja com a luz do lugar, pra fumaca e nevoa que passam por cima de tudo sem abrir um remendo do tamanho da tela
const coresAcesas = {};
function faixaAcesa(nome, y, h, cor) {
  const F = coresAcesas[nome] || (coresAcesas[nome] = {}); if (F.chave === FP.chave) return F.cv;
  F.cv = folhaDaTela(F.cv, vistaL, h); F.chave = FP.chave; const g = F.cv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = cor; g.fillRect(0, 0, vistaL, h);
  g.globalCompositeOperation = 'multiply'; g.drawImage(FP.luz, 0, -y); if (FP.temBrilho) { g.globalCompositeOperation = 'lighter'; g.drawImage(FP.brilho, 0, -y); }
  g.globalCompositeOperation = 'source-over'; if (FP.vinheta !== false) { g.globalAlpha = Math.min(1, (FP.vinheta || 0.5) * 2); g.drawImage(vinhetaCv, 0, -y); }
  return F.cv;
}

// ---------- o quadro de perto ----------
const QP = { cv: null, cena: null, passo: null, ult: null, jan: null };
const PERTO_DIRETO = { sitio6: 1 };   // os lugares que ja pintam na folha
function comecarQuadroPerto() {   // antes de pintar o lugar. A janela e a do quadro anterior com folga: a camera anda devagar
  QP.jan = null; FP.direto = false;
  const D = cena.dir; if (!PERTO_DIRETO[cena.def.cenario] || !direcaoLigada || !D || !(D.z > 1.004) || QP.cena !== cena.def || !QP.ult || semDirecao()) return;
  const W = telaCtx.canvas.width, H = telaCtx.canvas.height, m = 12 * escala, [x, y, w, h] = QP.ult;
  QP.cv = folhaDaTela(QP.cv, W, H); QP.jan = [Math.max(0, Math.floor(x - m)), Math.max(0, Math.floor(y - m)), Math.min(W, Math.ceil(x + w + m)), Math.min(H, Math.ceil(y + h + m))];
  ctx = QP.cv.getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(QP.jan[0], QP.jan[1], QP.jan[2] - QP.jan[0], QP.jan[3] - QP.jan[1]); ctx.clip();
}
function soltarQuadroPerto() { if (ctx === telaCtx) return false; ctx.restore(); ctx = telaCtx; ctx.setTransform(escala, 0, 0, escala, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; return true; }
// a folha com o lugar, pra quadroPerto(): a de agora se a janela serve; se a camera pulou pra fora dela, pinta de novo, inteiro
function folhaDePerto(x, y, w, h) {
  const J = QP.jan, direto = soltarQuadroPerto(); QP.ult = [x, y, w, h]; QP.cena = cena.def;
  if (!direto) return fotografar(1);
  if (x < J[0] || y < J[1] || x + w > J[2] || y + h > J[3]) { QP.jan = null; FP.direto = false; desenharEm(QP.cv, desenharLugar); }
  return QP.cv;
}
// poe na tela o pedaco (x, y, w, h) da folha, do tamanho da tela. A borda de cada remendo e igual ao fundo aceso, entao a emenda nao aparece
function porDePerto(foto, x, y, w, h) {
  const W = ctx.canvas.width, H = ctx.canvas.height; ctx.drawImage(FP.direto ? FP.aceso : foto, x, y, w, h, 0, 0, W, H); if (!FP.direto) return;
  const kx = W / w, ky = H / h;   // na tela a caixa cai em pixel inteiro (o pedaco da folha e que fica quebrado): senao a beirada pega o ponto errado
  for (const R of [FP.finas, FP.caixas]) for (const c of R) {
    const a = Math.max(0, Math.ceil((c[0] * escala - x) * kx)), b = Math.max(0, Math.ceil((c[1] * escala - y) * ky)), l = Math.min(W, Math.floor((c[2] * escala - x) * kx)) - a, t = Math.min(H, Math.floor((c[3] * escala - y) * ky)) - b;
    if (l > 0 && t > 0) ctx.drawImage(foto, x + a / kx, y + b / ky, l / kx, t / ky, a, b, l, t);
  }
  FP.direto = false;
}
