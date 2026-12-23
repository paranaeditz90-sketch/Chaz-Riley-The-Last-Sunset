// DIRECAO: a camera das cenas de historia, pra elas parecerem filme (regua do LM: a cutscene da 8B).
//   - o enquadramento segue a conversa: quem fala com quem ouve, chega perto no grito e no silencio, abre quando ninguem fala;
//   - as barras pretas entram enquanto a historia conduz e saem quando o jogador anda ou luta;
//   - o corte entre dois lugares e uma fusao; a tela preta fica pros cortes que o roteiro pede ("modo": "preto").
// Nao mexe no roteiro nem na posicao de ninguem: aproxima o quadro pronto (aproximar, sistemas/cenarios.js).
// O tom de cada lugar fica em dados/direcao.json. Quem ja tem camera propria (TV, 8B, roca) fica de fora.

const DC = DADOS.direcao || {};
const semDirecao = () => {
  const D = cena.def, L = (DC.lugares || {})[D.cenario] || {};
  if (L.fora || D.semDirecao) return true;
  if (cena.zoomTV && cena.zoomTV.k > 0.001) return true;
  const Z = cena.c2 && cena.c2.zoom; if (Z && (Z.z > 1.02 || Z.para > 1.02)) return true;   // o roteiro ja mandou aproximar
  if (cena.def.cenario === 'onibus' && cena.vista !== 'dentro') return true;
  return false;
};
// onde cada um apareceu na tela neste quadro (desenharAtor guarda telaX/telaY); o urso da escada nao e um ator
function quemNaTela(id) {
  if (id === 'urso' && cena.c6 && cena.c6.urso && cena.c6.urso.telaX !== undefined) return cena.c6.urso;
  const a = cena.atores[id]; return a && !a.oculto && a.telaX !== undefined ? a : null;
}
const rostoSentado = a => Math.max(30, alturaAssento(a) + 14);   // a que altura do chao fica o rosto de quem esta sentado (no carro o banco e alto)
const FALA_JUNTO = p => { const f = FALANTES[p]; const duo = f && f.retrato && f.retrato.duo; return duo ? duo.map(m => m.id) : [p]; };

// que plano pede este instante: { x, y, z, rapidez }. x, y = o ponto que fica no meio da area livre
function planoDaCena() {
  const L = (DC.lugares || {})[cena.def.cenario] || {}, P = DC.planos || {}, base = L.aberto || 1;
  const aberto = r => ({ x: null, y: null, z: base, rapidez: r || 0.9, nome: 'aberto' });
  const C = cena.c2, joga = (C && C.jog) || (cena.luta && cena.luta.ativa);
  if (joga) {
    const q = C && C.jog && quemNaTela(C.jog.quem);
    return L.jogando && q ? { x: q.telaX + (q.olha || 1) * 16, y: q.telaY - 34, z: L.jogando, rapidez: 1.6, nome: 'jogando' } : aberto(1.6);
  }
  if (cena.c6 && cena.c6.tiro) { const q = quemNaTela('frankie'); if (q) return { x: q.telaX + 8, y: q.telaY - 34, z: base * 1.9, rapidez: 60, nome: 'tiro' }; }   // o LM pediu: a camera mostra a Frankie
  if (cena.c6 && cena.c6.olhaCarro) {   // 3 anos depois: o rosto dele, e o que ele esta olhando
    const q = quemNaTela('lm'), K = cena.c6.carroTela, t = cena.c6.olhaCarro.t;
    if (q && K) return t < 1.5 ? { x: q.telaX + 12, y: q.telaY - rostoSentado(q), z: base * 2, rapidez: 1.6, nome: 'olha' } : { x: K.x, y: K.y - 26, z: base * 2.1, rapidez: 1.1, nome: 'carro' };
  }
  if (cena.c6 && cena.c6.urso && cena.c6.urso.estado === 'corre') { const q = quemNaTela('urso'); if (q) return { x: q.telaX - 10, y: q.telaY - 30, z: base * 1.12, rapidez: 2.6, nome: 'corre' }; }   // a camera vai atras dele escada acima
  if (dialogo.ativo && dialogo.escolha) {   // a escolha: a camera vai chegando no LM enquanto ele pensa
    const q = quemNaTela('lm'); if (q) return { x: q.telaX, y: q.telaY - 40, z: base * (P.escolha || 1.5), rapidez: 0.45, nome: 'escolha' };
  }
  if (C && C.abraco) { const p = quemNaTela(C.abraco.a), q = quemNaTela(C.abraco.b); if (p && q) return { x: (p.telaX + q.telaX) / 2, y: p.telaY - 34, z: base * (P.abraco || 1.7), rapidez: 2.2, nome: 'abraco' }; }
  const foco = focoDaCena(), qf = foco && quemNaTela(foco);   // no silencio a camera escolhe um rosto (sistemas/atuacao.js)
  if (qf) return { x: qf.telaX + (qf.olha || 1) * 8, y: qf.telaY - (qf.sentado ? rostoSentado(qf) : 34), z: Math.min(base * (P.foco || 1.7), L.max || 9), rapidez: 0.7, nome: 'foco', linha: 'foco' + cena.i + foco, so: true };
  const F = cena.falando;
  if (F && dialogo.ativo) {
    const falam = FALA_JUNTO(F.quem).map(quemNaTela).filter(Boolean);
    if (!falam.length) return cena.dir && cena.dir.alvo ? cena.dir.alvo : aberto();   // voz de fora: ninguem se mexe
    const calado = /^[\s.…]*$/.test(dialogo.texto || ''), a = cena.atores[F.quem], emo = a && a.emocao;
    let z = L.fala || P.fala || 1.25, rapidez = P.rapidez || 1.5, nome = 'fala';
    if (F.efeito === 'grito') { z = P.grito || 1.5; rapidez = 6; nome = 'grito'; }
    else if (calado) { z = P.silencio || 1.55; rapidez = 0.55; nome = 'silencio'; }
    else if (['triste', 'assustado', 'panico', 'chorando'].includes(emo)) { z = P.pesado || 1.42; rapidez = 0.8; nome = 'pesado'; }
    else if (emo === 'bravo') { z = P.bravo || 1.36; rapidez = 2.4; nome = 'bravo'; }
    // quem ouve entra no quadro: o que falou antes, ou o mais perto na direcao do olhar
    const q = falam[0], outros = Object.keys(cena.atores).filter(id => !falam.includes(cena.atores[id])).map(quemNaTela).filter(Boolean);
    if (cena.dir && cena.dir.falou && cena.dir.falou !== F.quem) cena.dir.ouve = cena.dir.falou;
    if (cena.dir) cena.dir.falou = F.quem;
    let ouve = cena.dir && cena.dir.ouve && cena.dir.ouve !== F.quem ? quemNaTela(cena.dir.ouve) : null;
    if (!ouve || Math.abs(ouve.telaX - q.telaX) > vistaL * 0.6) ouve = outros.filter(o => (o.telaX - q.telaX) * (q.olha || 1) > 0).sort((m, n) => Math.abs(m.telaX - q.telaX) - Math.abs(n.telaX - q.telaX))[0] || null;
    // variedade: silencio, grito, fala comprida e uma a cada tres ficam so em quem fala; as outras mostram os dois
    const n = cena.falasVistas.length, longa = (dialogo.texto || '').length > 78;
    const xs = falam.map(o => o.telaX), sozinho = nome === 'silencio' || nome === 'grito' || longa || n % 3 === 2;
    if (nome === 'fala' && sozinho) { z = P.sozinho || 1.5; if (longa) { z = P.pesado || 1.42; rapidez = 0.7; } }
    if (ouve && !sozinho) xs.push(ouve.telaX);
    const lo = Math.min(...xs), hi = Math.max(...xs);
    z = Math.min(base * z, Math.max(base, vistaL * 0.92 / (hi - lo + 84)));   // os dois cabem inteiros
    // um em cima (telhado, escada) e outro embaixo: a altura dos dois tambem tem que caber
    const juntos = L.todos ? outros.concat(falam) : ouve && !sozinho ? falam.concat(ouve) : falam, livre = vistaA - (padFala || 0);
    const alto = Math.min(...juntos.map(o => o.telaY - 64)), baixo = Math.max(...juntos.map(o => o.telaY));
    let yy = q.telaY - (q.sentado ? rostoSentado(q) : 36);
    if (baixo - alto > 90) { z = Math.max(1, Math.min(z, livre * 0.94 / (baixo - alto + 12))); yy = (alto + baixo) / 2; }
    if (L.max) z = Math.min(z, L.max);
    const meioFala = falam.reduce((s, o) => s + o.telaX, 0) / falam.length, meio = (lo + hi) / 2;
    return { x: sozinho ? meioFala + (falam.length > 1 ? 0 : (q.olha || 1) * 12) : meioFala * 0.4 + meio * 0.6, y: yy, z, rapidez, nome, linha: n, so: sozinho };
  }
  // sem fala: segura o ultimo plano um instante (o silencio depois da fala), depois abre
  const D = cena.dir, w = cena.esperando;
  if (D && D.alvo && D.alvo.x !== null && D.alvo.nome !== 'tiro' && cena.t - (D.tFala || 0) < (P.segura || 1.6) && !(w && w.tipo === 'andar')) return D.alvo;
  if (w && w.tipo === 'andar') { const q = quemNaTela(w.quem); if (q) return { x: q.telaX + (q.olha || 1) * 22, y: q.telaY - 34, z: base * (P.andando || 1.08), rapidez: 1.1, nome: 'andando' }; }
  return aberto();
}
function enquadrarCena() {
  if (!cena.ativa || !cena.def) { soltarQuadroPerto(); return; }
  const D = cena.dir || (cena.dir = { z: 0, x: vistaL / 2, y: vistaA / 2, barras: cena.fade > 0 || cena.funde ? 1 : 0, t: cena.t, alvo: null, tFala: -9 });
  const dt = Math.max(0, Math.min(0.1, cena.t - D.t)); D.t = cena.t;
  const L = (DC.lugares || {})[cena.def.cenario] || {}, joga = (cena.c2 && cena.c2.jog) || (cena.luta && cena.luta.ativa);
  if (direcaoLigada && !semDirecao()) {
    if (dialogo.ativo) D.tFala = cena.t;
    const A = planoDaCena(), livre = vistaA - (padFala || 0);   // a area que a caixa de fala deixa
    const ax = A.x === null ? vistaL / 2 : A.x, ay = A.y === null ? vistaA / 2 : A.y;
    if (!D.z) { D.z = A.z; D.x = ax; D.y = ay; }   // a cena ja comeca enquadrada
    // campo e contracampo: de um rosto pro outro a camera corta seco, em vez de varrer a sala
    if (A.linha !== undefined && A.linha !== D.linha) { if (A.so && D.so && Math.abs(ax - D.x) > 46) { D.z = A.z * 0.96; D.x = ax; D.y = ay; } D.linha = A.linha; D.so = A.so; }
    if (D.alvo && D.alvo.nome === 'tiro' && A.nome !== 'tiro') { D.x = ax; D.y = ay; D.z = A.z; }   // e corta de volta
    const vira = D.alvo && D.alvo.nome === A.nome && Math.abs(ax - D.x) < 7 && Math.abs(A.z - D.z) < 0.03;
    const k = vira ? 0 : 1 - Math.exp(-A.rapidez * dt);
    D.x += (ax - D.x) * k; D.y += (ay - D.y) * k; D.z += (A.z - D.z) * k; D.alvo = A;
    if (D.z > 1.004) quadroPerto(D.z, D.x, D.y, A.y === null ? vistaA / 2 : livre * 0.54);
  } else D.alvo = null;
  if (soltarQuadroPerto()) desenharLugar();   // a camera abriu neste quadro: o lugar vai pra tela mesmo
  if (!L.semBarras) {
    D.barras += ((joga || (dialogo.ativo && dialogo.escolha) || !direcaoLigada ? 0 : 1) - D.barras) * (1 - Math.exp(-3.2 * dt));
    if (D.barras > 0.02) { const h = Math.round(vistaA * 0.085 * suave(Math.min(1, D.barras))); if (h > 0) { px(ctx, 0, 0, vistaL, h, '#000000'); px(ctx, 0, vistaA - h, vistaL, h + 1, '#000000'); } }
  }
}
// como o aproximar(), mas o ponto (cx, cy) cai na altura "alvoY" da tela (acima da caixa de fala) e nunca mostra fora do quadro
function quadroPerto(z, cx, cy, alvoY) {
  const W = telaCtx.canvas.width, H = telaCtx.canvas.height, sw = W / z, sh = H / z;
  const sx = Math.max(0, Math.min(W - sw, cx * escala - sw / 2)), sy = Math.max(0, Math.min(H - sh, cy * escala - alvoY * escala / z));
  const foto = folhaDePerto(sx, sy, sw, sh);   // sistemas/camadas.js
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(foto, sx, sy, sw, sh, 0, 0, W, H); ctx.restore();
}

// ---------- fusao entre dois lugares ----------
let fotoFusao = null;
function guardarFusao(seg) {   // o ultimo quadro da cena que acabou, por cima da que comeca
  const c = ctx.canvas; if (!c || !c.width) return null;
  if (!fotoFusao || fotoFusao.width !== c.width || fotoFusao.height !== c.height) fotoFusao = novoCanvas(c.width, c.height);
  const g = fotoFusao.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(c, 0, 0);
  return { t: 0, seg: seg || 0.9, l: c.width, a: c.height };
}
function desenharFusao() {
  const F = cena.funde; if (!F || !fotoFusao) return;
  F.t = cena.t; if (F.t >= F.seg) { cena.funde = null; return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1 - suave(F.t / F.seg);
  ctx.drawImage(fotoFusao, 0, 0, fotoFusao.width, fotoFusao.height, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
}

// ---------- opcoes: camera de cinema e falas em legenda ----------
let direcaoLigada = true, falaLegenda = false;
try { direcaoLigada = window.localStorage.getItem('cameraCinema') !== '0'; falaLegenda = window.localStorage.getItem('falaLegenda') === '1'; } catch (e) {}
function opcoesDeCinema() {
  document.body.classList.toggle('falaLegenda', falaLegenda);
  const a = document.getElementById('btCamera'), b = document.getElementById('btLegenda');
  if (a) a.textContent = 'Câmera: ' + (direcaoLigada ? 'cinema' : 'parada');
  if (b) b.textContent = 'Falas: ' + (falaLegenda ? 'legenda' : 'caixa');
}
for (const [id, muda] of [['btCamera', () => { direcaoLigada = !direcaoLigada; try { window.localStorage.setItem('cameraCinema', direcaoLigada ? '1' : '0'); } catch (e) {} }],
  ['btLegenda', () => { falaLegenda = !falaLegenda; try { window.localStorage.setItem('falaLegenda', falaLegenda ? '1' : '0'); } catch (e) {} if (dialogo.ativo) medirFala(); }]]) {
  const b = document.getElementById(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); muda(); opcoesDeCinema(); som('botao'); });
}
opcoesDeCinema();
