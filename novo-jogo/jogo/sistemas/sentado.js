// SENTADO: o ator sentado de verdade (sofa do apartamento, banco do onibus), montado por codigo a partir dos quadros de pe.
// NAO existe folha de sprite de sentado (o pedido pro Gemini esta em novo-jogo/planos/pedido_sprite_sentado.md); isto e a solucao provisoria.
// Em cima do quadro PARADO que ja e desenhado (cabeca, tronco, bracos, camisa, rabo, tudo igual) faz:
//   - cabeca + tronco (linha 0 ate o quadril): ficam inteiros, so sobem pra o quadril cair em cima da almofada;
//   - rabo: o mesmo pedaco do quadro, mais baixo (caido em cima do assento, nao solto no ar);
//   - pernas: desenhadas de verdade (SENT_PERNA): anca redonda, coxa, joelho, canela e pe, a de longe mais escura atras. As cores (contorno, perna,
//     sombra) sao lidas do proprio sprite. Se o assento e alto a canela cresce uns px; o que sobrar e o pe balancando no ar (com sombra no chao).
//   - o encosto do movel fica ATRAS (e desenhado antes dos atores) e a frente da almofada nao cobre mais ninguem.
// A respiracao e o rabo vem do loop parado do proprio sprite; sprite de um quadro so (NPC) ganha 1 px de respiracao.
// Funciona pra qualquer ator com sprite (Chaz, Rilley, LM, Frankie e os NPCs): os numeros de cada um ficam em dados/personagens.json, "sentado".
// Quem chama: cenarios.js (desenharAtor). O LM pulando no sofa (cena.js, pular com sentar: true) desce ja na pose nova e termina sem salto.
// Tudo e so visual (nada aqui mexe em fisica, roteiro ou posicao do ator).

const SENT_PAD = 16;   // folga em volta do quadro no canvas de montagem
const SENT_PADRAO = { coxaAlta: 6, coxaX: -5, longe: 5, estica: 5, afunda: 1, dedos: false, rabo: { desce: 2, recua: 0 } };
// Uma perna sentada, de lado, olhando pra direita: anca redonda, coxa que afina ate o joelho, canela e pe apontando pra frente.
// O = contorno, B = cor da perna, C = brilho, S = sombra, D = risco dos dedos (so quem tem dedos), . = vazio. A linha marcada em SENT_CANELA repete pra canela crescer.
const SENT_PERNA = [
  '...OOOOOOO...........',
  '.OOBCCCCCCOOOO.......',
  'OBBCBBBBBBCCCCOO.....',
  'OBBBBBBBBBBBBBCBO....',
  'OBBBBBBBBBBBBBBBBO...',
  'OSBBBBBBBBBBBBBBBO...',
  '.OSSSBBBBBBBBBBBBO...',
  '..OOOSSSSSBBBBBBBO...',
  '.....OOOOOSBBBBBO....',
  '.........OSBBBBBO....',
  '.........OSBBBBBO....',
  '.........OSBBBBBOO...',
  '.........OBBBBBBCBO..',
  '........OBBBBBBBBBBO.',
  '........OBBBBBDBBDBO.',
  '........OSSBBSDSSDSO.',
  '.........OOOOOOOOOO..'
];
const SENT_CANELA = 10;
const SENT_ASSENTO_PADRAO = 16;   // altura do assento (px acima do chao) quando o cenario nao diz
const sentAnalise = {};           // nome da folha -> medidas e cores tiradas do proprio sprite (uma vez)

function sentDadosGerais() { return (DADOS.personagens || {}).sentado || {}; }
// numeros do sentado de quem tem esse sprite (id do sprite, nao do ator: a fila do onibus usa urso, onca e panda)
const sentCacheParams = {};
function sentParams(sprite) {
  if (sentCacheParams[sprite]) return sentCacheParams[sprite];
  const G = sentDadosGerais(), c = corpoDe(sprite), o = G[sprite] || {};
  const p = Object.assign({}, SENT_PADRAO, G.padrao || {}, o);
  p.rabo = Object.assign({}, SENT_PADRAO.rabo, (G.padrao || {}).rabo || {}, o.rabo || {});
  p.quadril = o.quadril !== undefined ? o.quadril : c.tronco;     // linha onde o tronco acaba e as pernas comecam
  p.cabeca = c.cabeca;
  p.cauda = o.cauda !== undefined ? o.cauda : (c.cauda || null);  // [de, ate, linha de, linha ate]; null = sem rabo pra mover
  return (sentCacheParams[sprite] = p);
}
// onde o assento fica (px acima do chao): do ator, senao do cenario, senao o padrao
function alturaAssento(a) {
  if (a.assento !== undefined) return a.assento;
  const t = sentDadosGerais().assento || {}, c = cena.def && cena.def.cenario;
  return t[c] !== undefined ? t[c] : SENT_ASSENTO_PADRAO;
}

const sentHex = (r, g, b) => 'rgb(' + r + ',' + g + ',' + b + ')';
const sentLum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
// le o quadro q da folha (so funciona num navegador de verdade; sem leitura de pixel devolve null e valem os numeros padrao)
function sentPixels(img, q) {
  try {
    const cv = novoCanvas(QL, QA), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, q * QL, 0, QL, QA, 0, 0, QL, QA);
    const d = g.getImageData(0, 0, QL, QA);
    return d && d.data && d.data.length === QL * QA * 4 ? d.data : null;
  } catch (e) { return null; }
}
// mede o sprite de pe: onde ficam as pernas (colunas), onde o quadril esta (coluna do meio) e as cores da perna
function sentAnalisar(nome, img, P) {
  if (sentAnalise[nome]) return sentAnalise[nome];
  const H = P.quadril, cauda = P.cauda;
  const A = { px0: 14, px1: 36, cx: 26, fim: QA - 2, cores: { contorno: '#17110e', corpo: '#6a6a6a', claro: '#7c7c7c', sombra: '#4a4a4a' }, lido: false };
  const d = img ? sentPixels(img, 0) : null;
  if (d) {
    const op = (x, y) => d[(y * QL + x) * 4 + 3] > 200;
    const cx0 = cauda && cauda[3] >= H ? cauda[1] + 1 : 0;   // sem o rabo, que as vezes desce ate a linha do quadril
    let x0 = QL, x1 = -1;
    for (let y = H + 2; y < QA; y++) for (let x = cx0; x < QL; x++) if (op(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (x1 >= 0) { A.px0 = x0; A.px1 = x1; A.lido = true; }
    for (let y = QA - 1; y > H; y--) { let t = false; for (let x = 0; x < QL && !t; x++) t = op(x, y); if (t) { A.fim = y + 1; break; } }   // onde o pe acaba (o quadro tem uns px vazios embaixo)
    let a0 = QL, a1 = -1;
    for (let y = H - 3; y < H; y++) for (let x = cx0; x < QL; x++) if (op(x, y)) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); }
    if (a1 >= 0) A.cx = Math.round((a0 + a1) / 2);
    // cores da perna: contorno = a mais escura; cor da perna = a mais comum depois dela; sombra = a segunda
    const cont = {};
    for (let y = H + 1; y < QA; y++) for (let x = A.px0; x <= A.px1; x++) {
      const i = (y * QL + x) * 4; if (d[i + 3] <= 200) continue;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; cont[k] = (cont[k] || 0) + 1;
    }
    const cs = Object.keys(cont).map(k => { k = +k; const r = k >> 16, g = (k >> 8) & 255, b = k & 255; return { r, g, b, n: cont[k], l: sentLum(r, g, b) }; });
    if (cs.length) {
      cs.sort((m, n) => m.l - n.l);
      const escura = cs.filter(c => c.n >= 2)[0] || cs[0];
      const resto = cs.filter(c => c.l > escura.l + 10).sort((m, n) => n.n - m.n);
      A.cores.contorno = sentHex(escura.r, escura.g, escura.b);
      if (resto.length) {
        const c1 = resto[0], c2 = resto.find(c => c !== c1 && Math.abs(c.l - c1.l) > 8);
        const clara = c2 && c2.l > c1.l ? c2 : c1, fundo = c2 ? (c2.l > c1.l ? c1 : c2) : null;
        A.cores.corpo = sentHex(clara.r, clara.g, clara.b);
        A.cores.claro = sentHex(Math.min(255, clara.r + 22), Math.min(255, clara.g + 22), Math.min(255, clara.b + 22));
        A.cores.sombra = fundo ? sentHex(fundo.r, fundo.g, fundo.b) : sentHex(clara.r * 0.78 | 0, clara.g * 0.78 | 0, clara.b * 0.78 | 0);
      }
    }
  }
  // fundo = sombra da perna de longe
  if (P.cores) Object.assign(A.cores, P.cores);   // cor da perna que o sprite nao deixa a analise achar sozinha (ex.: onca, de pernas laranja com dedos claros)
  { const m = /(\d+),(\d+),(\d+)/.exec(A.cores.sombra); const v = m ? [+m[1], +m[2], +m[3]] : corRGB(A.cores.sombra); A.cores.fundo = sentHex(...v.map(n => Math.round(n * 0.8))); }
  return (sentAnalise[nome] = A);
}

// ---------- quando e como fica sentado ----------
// o pulo que termina sentado (cena.js, pular + sentar): a primeira metade ainda e de pe, a descida ja e com as pernas dobradas
function sentFracaoPulo(a) { return a.pulo > 0 ? Math.max(0, Math.min(1, 1 - a.pulo / (a.puloSeg || 0.22))) : 1; }
function poseSentada(a) {
  if (a.oculto || a.silhueta) return false;
  if (a.sentado) return true;
  return a.pulo > 0 && !!a.puloSentar && sentFracaoPulo(a) >= 0.5;
}
const sentSuave = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
// quanto o quadro (cabeca e tronco) sobe quando o quadril passa da altura de pe pra a do assento (px, positivo = sobe)
function sentSubida(a, d, dyAnim) {
  const P = sentParams(a.sprite || a.id);
  return alturaAssento(a) - P.afunda - (63 - dyAnim - P.quadril);
}
// 0..1: quanto o quadro ja subiu pro assento. Sentar sem pulo (o LM no onibus) sobe em 0,16 s e levantar desce em 0,16 s, em vez de dar um tranco de uns px;
// no pulo que termina sentado ele sobe aos poucos (o chao do pulo vira o assento), sem salto no pouso
function sentFator(a) {
  const est = a.sentado ? 'sentado' : (a.pulo > 0 && a.puloSentar ? 'pulo' : 'em pe');
  const v = a.sentV || (a.sentV = { est, t0: -99 });
  if (est !== v.est) { v.t0 = est === 'pulo' ? -99 : cena.t; v.ant = v.est; v.est = est; }
  const dt = cena.t - v.t0, k = dt < 0 ? 1 : sentSuave(dt / 0.16);   // (dt < 0: o relogio da cena recomecou, a troca ja acabou)
  if (est === 'pulo') return sentSuave(sentFracaoPulo(a));
  if (est === 'sentado') return v.ant === 'em pe' ? k : 1;   // vindo do pulo ou ja sentado desde o comeco: de uma vez
  return v.ant === 'sentado' ? 1 - k : 0;                    // levantou: desce em 0,16 s
}
// somado ao dy do quadro em desenharAtor: sentado = quadro mais alto (o quadril fica em cima da almofada)
function ajusteSentado(a, d, dyAnim) {
  if (a.silhueta || a.oculto) return 0;
  const f = sentFator(a);
  return f > 0 ? -sentSubida(a, d, dyAnim) * f : 0;
}

// ---------- montagem ----------
// compoe a pose no canvas cv (QL+2*PAD x QA+2*PAD) a partir de "fonte" (a folha do sprite, ou da borda de luz). O quadro de pe
// fica em (PAD, PAD); tudo que e frente/costas e escrito pra direita e espelhado em X() quando o ator olha pra esquerda.
// E = { ext (px que a canina estica), resp (0/1: 1 px de respiracao), pisoY (linha do chao no quadro, pra o pe nao passar) , cores: nao (borda: sem barra) }
function sentMontar(cv, fonte, q, olha, P, A, E) {
  const g = cv.getContext('2d'), p = SENT_PAD, H = P.quadril, Hc = P.cabeca, sx = q * QL;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cv.width, cv.height);
  const X = (x, w) => olha < 0 ? QL - x - w : x;   // x de um retangulo (escrito de frente, pra direita) no quadro virado
  const bloco = (x, w, y, h, cor) => { g.fillStyle = cor; g.fillRect(p + X(x, w), p + y, w, h); };
  const resp = E.resp || 0;
  // 1. cabeca e tronco (o quadro de pe ate o quadril); respirando, a cabeca sobe 1 px e o tronco estica
  g.drawImage(fonte, sx, 0, QL, Hc, p, p - resp, QL, Hc);
  g.drawImage(fonte, sx, Hc, QL, H - Hc, p, p + Hc - resp, QL, H - Hc + resp);
  // 2. rabo: sai de onde estava (em pe) e volta mais baixo, caido em cima do assento. rabo.vira: de cabeca pra baixo em volta da linha rabo.eixo
  // (o rabo que subia pra cima passa a cair pra baixo, preso no mesmo lugar do quadril)
  const c = P.cauda;
  if (c) {
    const w = c[1] - c[0] + 1, h = c[3] - c[2] + 1, y0 = Math.min(c[2], H - 1), R = P.rabo;
    g.clearRect(p + X(c[0], w), p + y0 - resp, w, Math.min(h, H - y0) + resp);
    const rx = olha < 0 ? R.recua : -R.recua;   // recuar = pra tras (pro lado contrario de quem olha)
    if (R.vira) {
      g.save(); g.setTransform(1, 0, 0, -1, 0, 2 * (p + R.eixo) + 1 + R.desce);
      g.drawImage(fonte, sx + X(c[0], w), c[2], w, h, p + X(c[0], w) + rx, p + c[2], w, h);
      g.restore();
    } else g.drawImage(fonte, sx + X(c[0], w), c[2], w, h, p + X(c[0], w) + rx, p + c[2] + R.desce, w, h);
  }
  // 3. pernas dobradas: a de longe (mais escura, um pouco a frente) atras de tudo e a de perto por cima do quadril
  const y0 = H - P.coxaAlta - (E.sobe || 0), xPerna = A.cx + P.coxaX;
  if (!E.soFatias) {   // a borda de luz fica so na cabeca e no tronco
    const k = A.cores;
    g.globalCompositeOperation = 'destination-over';
    sentPerna(bloco, xPerna + P.longe, y0 - 1, E.ext, { O: k.contorno, B: k.sombra, C: k.sombra, S: k.fundo, D: P.dedos ? k.contorno : k.sombra });
    g.globalCompositeOperation = 'source-over';
    sentPerna(bloco, xPerna, y0, E.ext, { O: k.contorno, B: k.corpo, C: k.claro, S: k.sombra, D: P.dedos ? k.contorno : k.corpo });
  }
  return y0 + SENT_PERNA.length + E.ext;   // linha (do quadro) onde o pe termina
}
function sentPerna(bloco, x, y, ext, cores) {
  let yy = y;
  SENT_PERNA.forEach((lin, i) => {
    for (let n = i === SENT_CANELA ? 1 + ext : 1; n > 0; n--, yy++)
      for (let k = 0; k < lin.length;) {   // trechos da mesma cor viram um retangulo so
        const ch = lin[k]; let w = 1; while (lin[k + w] === ch) w++;
        if (ch !== '.') bloco(x + k, w, yy, 1, cores[ch]);
        k += w;
      }
  });
}
function sentCanvas(a, chave) {
  const k = 'sent' + chave;
  if (!a[k]) a[k] = novoCanvas(QL + SENT_PAD * 2, QA + SENT_PAD * 2);
  return a[k];
}
// medidas da pose: quanto a canela estica, 1 px de respiracao e a que altura o pe fica do chao (em px). Nao depende do pulo:
// com o quadril no assento, o chao fica sempre a (63 - dyAnim + subida) linhas abaixo do topo do quadro (subida inteira; na troca de pe/sentado, a parte ja subida)
function sentEstado(a, d, dyAnim, P, A) {
    const pisoY = 63 - dyAnim + sentSubida(a, d, dyAnim) * sentFator(a);   // linha do chao dentro do quadro
  const fimSemExt = P.quadril - P.coxaAlta + SENT_PERNA.length;                     // onde o pe terminaria sem esticar
  const sobe = Math.max(0, fimSemExt - pisoY);    // assento baixo: a canela sobe uns px (o pe nao fura o chao)
  const folga = pisoY - (fimSemExt - sobe);
  const ext = Math.max(0, Math.min(P.estica, folga));   // assento alto: a canela estica ate perto do chao
  const resp = d.quadrosParado === 1 && Math.sin(cena.t * 2.3 + (a.x || 0) * 0.13) > 0.35 ? 1 : 0;   // so quem tem um quadro so (no resto o loop ja respira)
  return { ext, sobe, resp, pisoY, pe: pisoY - (fimSemExt - sobe + ext) };
}
// desenha o ator sentado (sombra no chao se o pe balanca, sprite e borda de luz). Devolve false se ele nao esta sentado (desenharAtor segue como sempre).
function desenharSentado(c, a, d, nome, q, dx, dy, yPe, dyAnim, sx) {
  if (!poseSentada(a)) return false;
  const img = a.olha < 0 ? espelho[nome] : imgs[nome]; if (!img) return false;
  const P = sentParams(a.sprite || a.id), A = sentAnalisar(nome, imgs[nome], P);
  const E = sentEstado(a, d, dyAnim, P, A);
  if (E.pe > 1) sombraPe(fino(sx) + (a.olha < 0 ? -1 : 1) * Math.round(A.cx + P.coxaX + 15 - QL / 2), yPe, 16, 0.26);   // o pe balanca: sombra no chao embaixo dele
  // sombra da coxa na almofada / no banco (so um pouco: o corpo fica "assentado" e nao colado na frente do movel)
  const cx0 = dx + (a.olha < 0 ? QL - 1 - A.cx : A.cx), yS = dy + P.quadril + 2;
  c.globalAlpha = 0.22; px(c, cx0 - (a.olha < 0 ? 16 : 8), yS, 24, 2, '#10101c'); c.globalAlpha = 1;
  const cv = sentCanvas(a, '');
  if (!mesmaPose(cv, img, q + '|' + a.olha + '|' + nome + '|' + E.ext + '|' + E.sobe + '|' + E.resp)) sentMontar(cv, img, q, a.olha, P, A, E);
  c.drawImage(cv, dx - SENT_PAD, dy - SENT_PAD);
  a.sentEstado = E;
  return true;
}
// a borda de luz (sistemas/luz.js) passa pelas mesmas fatias; a coxa nao tem borda
function desenharBordaSentado(a, img, nome, q, dx, dy, sx, sy, dyAnim, d) {
  if (!poseSentada(a) || (!LUZ.fontes.length && !LUZ.borda)) return;
  const L = luzMaisForte(sx, sy); if (!L || L.forca < 0.08) return;
  const f = folhaBorda(img, nome + (a.olha < 0 ? '<' : '>'), L.lado, L.cor); if (!f) return;
  const P = sentParams(a.sprite || a.id), A = sentAnalisar(nome, imgs[nome], P), E = Object.assign({}, a.sentEstado || sentEstado(a, d, dyAnim, P, A), { soFatias: true });
  const cv = sentCanvas(a, 'B');
  if (!mesmaPose(cv, f, q + '|' + a.olha + '|' + nome + '|' + E.ext + '|' + E.sobe + '|' + E.resp)) sentMontar(cv, f, q, a.olha, P, A, E);
  ctx.globalAlpha = L.forca; ctx.drawImage(cv, dx - SENT_PAD, dy - SENT_PAD); ctx.globalAlpha = 1;
}

// pra teste e pra IA (window.jogo.sentado, ligado em motor/laco.js)
function apiSentado() { return { params: sentParams, analisar: sentAnalisar, montar: sentMontar, estado: sentEstado, canvas: novoCanvas, alturaAssento, poseSentada, ajusteSentado, subida: sentSubida, PAD: SENT_PAD }; }
