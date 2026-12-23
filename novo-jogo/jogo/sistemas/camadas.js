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
function comecarQuadroPerto() {   // antes de pintar o lugar. A janela e a do quadro anterior com folga: a camera anda devagar
  QP.jan = null; FP.direto = false;
  const D = cena.dir; if (!direcaoLigada || !D || !(D.z > 1.004) || QP.cena !== cena.def || !QP.ult || semDirecao()) return;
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

// ---------- camadas: um pedaco parado do lugar, guardado numa folha comprida que anda com a camera ----------
// camada(nome, ini, fim, ox, pinta): "pinta(ox, X, camX)" e o codigo de desenho de sempre, com o lugar todo a partir de ox. A folha vai de ini a fim
// (mais uma tela pra cada lado), entao a camera pode andar sem repintar. Ninguem precisa dizer quando mudou: todo quadro o "pinta" roda contra uma lista
// (VERI) que so confere se os desenhos sao os mesmos da folha, sem tocar em canvas nenhum. Mudou (porta abrindo): desenha direto ate parar de mudar.
// A luz pedida la dentro sai todo quadro (NADA: desenho que nao desenha). Posicao tem que ser em pixel inteiro do mundo em relacao a ox.
const CAMADAS = { cena: null, f: {} };
const VAZIO = () => {}, METODOS = ['save', 'restore', 'beginPath', 'closePath', 'rect', 'clip', 'translate', 'scale', 'rotate', 'transform', 'setTransform', 'moveTo', 'lineTo', 'arc', 'ellipse', 'quadraticCurveTo', 'fill', 'stroke', 'strokeRect', 'clearRect'];
const NADA = { fillRect: VAZIO, drawImage: VAZIO, fillText: VAZIO, strokeText: VAZIO }; for (const m of METODOS) NADA[m] = VAZIO;
const VERI = { l: null, n: 0, igual: true, fillStyle: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '',
  fillRect(x, y, w, h) { const l = this.l, n = this.n; if (l[n] !== this.fillStyle || l[n + 1] !== x || l[n + 2] !== y || l[n + 3] !== w || l[n + 4] !== h || l[n + 5] !== this.globalAlpha) { l[n] = this.fillStyle; l[n + 1] = x; l[n + 2] = y; l[n + 3] = w; l[n + 4] = h; l[n + 5] = this.globalAlpha; this.igual = false; } this.n = n + 6; },
  outro(nome, a) { const l = this.l; let n = this.n; const v = [nome, this.fillStyle, this.globalAlpha, this.globalCompositeOperation, this.font, ...a]; for (const q of v) { if (l[n] !== q) { l[n] = q; this.igual = false; } n++; } this.n = n; } };
for (const m of METODOS.concat(['drawImage', 'fillText', 'strokeText'])) VERI[m] = function (...a) { this.outro(m, a); };
function comLuzMuda(faz) {   // pra pintar a folha sem encomendar luz duas vezes
  const g = [FILAL.tem, FILAB.tem, LUZ.fontes, LUZ.recorte, LUZ.poeira, LUZ.brilhou]; FILAL.tem = []; FILAB.tem = []; LUZ.fontes = []; LUZ.recorte = []; LUZ.poeira = [];
  try { faz(); } finally { [FILAL.tem, FILAB.tem, LUZ.fontes, LUZ.recorte, LUZ.poeira, LUZ.brilhou] = g; }
}
function camada(nome, ini, fim, ox, pinta, margem) {
  if (CAMADAS.cena !== cena.def) { CAMADAS.cena = cena.def; CAMADAS.f = {}; }
  const tela1 = vistaL, m = margem === undefined ? tela1 : margem, X0 = Math.floor(ini) - m, larg = Math.ceil(fim - ini) + m * 2, H = vistaA, antes = ctx;
  let K = CAMADAS.f[nome]; const nova = !K || K.X0 !== X0 || K.larg !== larg || K.H !== H; if (nova) K = CAMADAS.f[nome] = { X0, larg, H, l: [], cv: null, pronta: false };
  const naFolha = c => { ctx = c; vistaL = larg; try { comLuzMuda(() => pinta(-X0, wx => Math.round(wx - X0), X0)); } finally { vistaL = tela1; ctx = antes; } };
  VERI.l = K.l; VERI.n = 0; VERI.igual = true; VERI.globalAlpha = 1; VERI.globalCompositeOperation = 'source-over'; naFolha(VERI);
  const igual = VERI.igual && VERI.n === K.l.length; K.l.length = VERI.n;
  if (!igual) K.pronta = false;
  if (!igual && !nova) { pinta(ox, wx => fino(wx + ox), -ox); return; }
  if (!K.pronta) { K.cv = folhaDaTela(K.cv, larg, H); const g = K.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, larg, H); naFolha(g); K.pronta = true; }
  ctx = NADA; try { pinta(ox, wx => fino(wx + ox), -ox); } finally { ctx = antes; }
  const x = X0 + ox, a = Math.max(0, Math.floor(-x)), l = Math.min(larg - a, vistaL + 2); if (l > 0) ctx.drawImage(K.cv, a, 0, l, H, x + a, 0, l, H);
}
// o mesmo, pro que fica preso na tela (ceu, chao liso) e nao anda com a camera
function camadaDaTela(nome, pinta) { camada(nome, 0, vistaL, 0, pinta, 0); }
