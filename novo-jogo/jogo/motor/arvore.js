// ARVORE: a tela do capitulo, no jeito do fluxograma do Detroit (pedido do LM; planos/capitulos.md). Caixas ligadas por linhas na ordem do tempo,
// separadas em ANTES, DURANTE e DEPOIS. Visto = nome e hora; nao visto = cadeado e ???. O caminho desta historia fica dourado; o fio vermelho liga
// causa e consequencia do surto. Abre no fim do capitulo e pelo botao "Historia" durante as cenas (a historia pausa enquanto ela esta aberta).
// Os nos vem de dados/capitulos.json; por onde a historia passou, de sistemas/capitulo.js. 1 pixel de arte = 2 px, como o resto da interface.
const avEl = n => el('av' + n), AV = { x: 196, y: 63, w: 170, h: 50, x0: 24, y0: 50, op: 23 };   // passo entre caixas, tamanho da caixa, margem, altura de uma opcao
let arvore = null;   // {cap, fim, aoFechar, rola, vel, no, u}
function arvoreAberta() { return !!arvore; }
const FASES = [['antes', 'Antes'], ['durante', 'Durante'], ['depois', 'Depois']], AV_ICONE = { cena: 'claquete', jogo: 'pegada', escolha: 'bifurca' };
Object.assign(IC_HUD, {
  cadeado: ['...vvv...', '..v...v..', '..v...v..', '.lllllll.', '.lllmlll.', '.lllmlll.', '.vvvvvvv.'],
  claquete: ['ll.ll.ll.', '.ll.ll.ll', 'lllllllll', 'lvvvvvvvl', 'lvvvvvvvl', 'lvvvvvvvl', 'lllllllll'],
  pegada: ['..c...c..', '..c...c..', 'c..ccc..c', 'c.ccccc.c', '..ccccc..', '..CCCCC..', '...C.C...'],
  bifurca: ['yyy...yyy', 'yy.....yy', 'y.y...y.y', '...y.y...', '....y....', '....y....', '....y....'],
  coracao: ['.rr.rr.', 'rprrrrr', 'rrrrrrr', '.rrrrR.', '..rrR..', '...R...'],
  partido: ['.mm.mm.', 'mvm.mmm', 'mmmm.mm', '.mm.mm.', '..m.m..', '...m...'],
  historia: ['llll.......', 'llll.......', 'llll...yyyy', '..l....yyyy', '..lvvvvyyyy', '..v........', '..v....llll', '..vvvvvllll', '.......llll'],
});

// ---------- o que se sabe de cada no ----------
function vistosTodos() { const h = salvo.historia, s = new Set((salvo.arvore || {}).vistos || []); for (const l of [caminho.nos, h && h.caminho && h.caminho.nos]) if (l) l.forEach(id => s.add(id)); return s; }
function horaDoNo(n) { return n.quando || (n.certa ? '' : '~') + n.hora; }
const nomeDe = id => (FALANTES[id] && FALANTES[id].nome) || id;
// o caminho que a tela mostra: o desta historia; no menu (sem historia rolando), o do jogo salvo
function caminhoNaTela() { return caminho.nos.length ? caminho : (salvo.historia && salvo.historia.caminho) || caminho; }
// retrato da arvore de um capitulo, sem desenhar: a tela e os testes usam o mesmo
function verArvore(cap) {
  const C = CAPITULOS[cap], V = vistosTodos(), K = caminhoNaTela(), agora = K.nos[K.nos.length - 1];
  const nos = C.nos.map(n => {
    const visto = V.has(n.id), passou = K.nos.includes(n.id), pontos = passou && K.pontos[n.id] || {}, m = passou && n.escolha ? K.escolhas[n.escolha] : null;
    return { id: n.id, no: n, visto, passou, agora: n.id === agora, nome: visto ? n.nome : '???', hora: visto ? horaDoNo(n) : '', pontos, soma: Object.values(pontos).reduce((a, b) => a + b, 0), opcoes: n.escolha ? n.opcoes.map(o => ({ marca: o.marca, tomada: o.marca === m, nome: o.marca === m ? o.nome : '???' })) : null };
  });
  const por = {}; nos.forEach(q => { por[q.id] = q; });
  const linhas = [], fios = []; for (const n of C.nos) { for (const p of n.liga || n.prox || []) if (por[p]) linhas.push({ de: n.id, ate: p, passou: por[n.id].passou && por[p].passou, visto: por[n.id].visto && por[p].visto }); if (n.surto && n.causa && por[n.causa] && por[n.id].visto && por[n.causa].visto) fios.push({ de: n.causa, ate: n.id }); }
  return { capitulo: cap, nome: nos.some(q => q.visto) ? C.nome : '???', fases: FASES.filter(([f]) => C.nos.some(n => n.fase === f)).map(([f, nome]) => ({ fase: f, nome, cols: C.nos.filter(n => n.fase === f).reduce((a, n) => [Math.min(a[0], n.col), Math.max(a[1], n.col)], [99, 0]) })), nos, linhas, fios };
}

// ---------- abrir e fechar ----------
function abrirArvore(op) {
  if (arvore) return; const o = Object.assign({ fim: false, aoFechar: null }, op), K = caminhoNaTela(), n = NOS[K.nos[K.nos.length - 1]]; if (o.cap === undefined) o.cap = n ? n.cap : 0;
  arvore = Object.assign(o, { rola: 0, vel: 0, no: null, u: 1 }); soltarTudo(); if (!o.fim) calaTudo(true); else if (audioPronto()) som('relacao_sobe');
  avEl('Fechar').textContent = o.fim ? 'Continuar' : 'Voltar'; el('arvore').hidden = false; document.body.classList.add('naArvore'); montarArvore(o.cap); evento('arvore_abriu', { capitulo: o.cap + 1, fim: !!o.fim });
}
function fecharArvore() {
  const A = arvore; if (!A) return; arvore = null; el('arvore').hidden = true; document.body.classList.remove('naArvore'); if (!A.fim) calaTudo(false); evento('arvore_fechou', {}); if (A.aoFechar) A.aoFechar();
}
// a historia pausa inteira: o som tambem (os sons ja marcados pra daqui a pouco esperam junto)
function calaTudo(sim) { try { if (audioCtx && audioCtx.state !== 'closed') { if (sim) audioCtx.suspend(); else audioCtx.resume(); } } catch (e) {} }
// acabou a historia por este lado (a fogueira, o sitio): a arvore vem depois do "continua..."
function arvoreNoFim() { if (!naHistoria) return; const esta = cena, c = capDaCena(cena.id); if (c < 0) return; setTimeout(() => { if (cena === esta && cena.fim && !arvore && !noMenu) abrirArvore({ cap: c, fim: true }); }, 2600); }

// ---------- montar ----------
const avX = n => AV.x0 + n.col * AV.x, avY = n => AV.y0 + n.lin * AV.y;
function montarArvore(cap) {
  const A = arvore, R = verArvore(cap), cx = avEl('Nos'); A.cap = cap; A.R = R; A.no = null; cx.innerHTML = '';
  avEl('Titulo').textContent = 'Capítulo ' + (cap + 1) + ' · ' + R.nome;
  const abas = avEl('Caps'); abas.innerHTML = ''; CAPITULOS.forEach((c, i) => { const b = document.createElement('button'), tem = verArvore(i).nos.some(q => q.visto); b.className = 'bt' + (i === cap ? ' on' : ''); b.textContent = i + 1; b.disabled = !tem; b.addEventListener('click', ev => { ev.preventDefault(); if (i !== arvore.cap) montarArvore(i); }); abas.appendChild(b); });
  const novo = (cls, txt) => { const d = document.createElement('div'); d.className = cls; if (txt !== undefined) d.textContent = txt; return d; }, poe = (d, x, y, w, h) => { d.style.left = x + 'px'; d.style.top = y + 'px'; if (w) d.style.width = w + 'px'; if (h) d.style.height = h + 'px'; cx.appendChild(d); return d; };
  const icone = nome => { const c = document.createElement('canvas'); if (hudNaTela) pintarIconeHud(c, nome); return c; };
  A.larg = AV.x0 * 2 + (Math.max(...R.nos.map(q => q.no.col)) * AV.x) + AV.w;
  for (const f of R.fases) { const x0 = AV.x0 + f.cols[0] * AV.x - 12, x1 = AV.x0 + f.cols[1] * AV.x + AV.w + 12; const d = poe(novo('avFase ' + f.fase), x0, 0, x1 - x0); f.x0 = x0; f.x1 = x1; f.el = novo('avFaseNome', f.nome); d.appendChild(f.el); }
  for (const q of R.nos) {
    const n = q.no, d = novo('avNo ' + n.tipo + (q.visto ? '' : ' trancado') + (q.passou ? ' passou' : '') + (q.agora ? ' agora' : '') + (n.opcional ? ' opcional' : '')); d.appendChild(icone(q.visto ? AV_ICONE[n.tipo] : 'cadeado'));
    const t = novo('avTxt'); if (q.hora) t.appendChild(novo('avHora', q.hora)); t.appendChild(novo('avNome', q.nome)); d.appendChild(t);
    if (q.soma || Object.keys(q.pontos).length) { const s = novo('avPontos' + (q.soma < 0 ? ' cai' : '')); s.appendChild(icone(q.soma < 0 ? 'partido' : 'coracao')); const v = Object.values(q.pontos), mais = v.filter(x => x > 0).reduce((a, b) => a + b, 0), menos = v.filter(x => x < 0).reduce((a, b) => a + b, 0); s.appendChild(novo('', [mais && '+' + mais, menos].filter(Boolean).join(' '))); d.appendChild(s); }
    d.qualNo = q.id; poe(d, avX(n), avY(n), AV.w, AV.h); q.el = d;
    if (q.opcoes && q.visto) q.opcoes.forEach((o, i) => { const p = novo('avOp' + (o.tomada ? ' tomada' : '')); if (!o.tomada) p.appendChild(icone('cadeado')); p.appendChild(novo('', o.nome)); p.qualNo = q.id; poe(p, avX(n) + 12, avY(n) + AV.h + 3 + i * AV.op, AV.w - 12, AV.op - 3); });
  }
  medirArvore(); linhasDaArvore(); const aqui = R.nos.filter(q => q.passou).pop() || R.nos.find(q => q.visto) || R.nos[0]; escolherNo(aqui.id); rolarArvore(avX(aqui.no) + AV.w / 2 - A.vistaL / 2);
}
function medirArvore() {   // a tela alta (computador, tablet) aumenta tudo junto; no celular vale 1
  const A = arvore; if (!A) return; const H = alturaCss(), W = larguraCss(); A.u = Math.max(0.8, Math.min(1.7, (H - 98) / 314)); A.vistaL = W / A.u; avEl('Mapa').style.width = A.larg + 'px'; rolarArvore(A.rola);
}
function rolarArvore(x) { const A = arvore, max = A.larg - A.vistaL; A.rola = max <= 0 ? max / 2 : Math.max(0, Math.min(max, x)); avEl('Mapa').style.transform = 'scale(' + A.u + ') translateX(' + (-Math.round(A.rola * 2) / 2) + 'px)'; for (const f of A.R.fases) f.el.style.transform = 'translateX(' + Math.max(0, Math.min(f.x1 - f.x0 - 110, Math.round(A.rola - f.x0))) + 'px)'; }   // o nome da fase acompanha a tela
function linhasDaArvore() {
  const A = arvore, R = A.R, cv = avEl('Linhas'), w = Math.ceil(A.larg / 2), h = 156; cv.width = w; cv.height = h; cv.style.width = w * 2 + 'px'; cv.style.height = h * 2 + 'px'; const g = cv.getContext('2d'); g.clearRect(0, 0, w, h);
  const no = id => R.nos.find(q => q.id === id), px2 = (x, y, l, a, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), l, a); };
  const traco = (pts, cor, larg, falha) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0); for (let k = 0; k <= n; k++) if (!falha || (k % 6 < 3)) px2(x0 + dx * k, y0 + dy * k, larg, larg, cor); } };
  const cam = (a, b) => { const x0 = (avX(a.no) + AV.w) / 2, y0 = (avY(a.no) + AV.h / 2) / 2, x1 = avX(b.no) / 2, y1 = (avY(b.no) + AV.h / 2) / 2; if (a.no.col === b.no.col) { const x = avX(a.no) / 2 + 3; return [[x, (avY(a.no) + AV.h) / 2], [x, avY(b.no) / 2]]; } const xm = b.no.col - a.no.col > 1 && a.no.lin !== b.no.lin ? x0 + 6 : x1 - 6; return [[x0, y0], [xm, y0], [xm, y1], [x1, y1]].map(p => p.map(Math.round)); };
  const ordem = R.linhas.slice().sort((a, b) => a.passou - b.passou);
  for (const l of ordem) { const p = cam(no(l.de), no(l.ate)); traco(p.map(([x, y]) => [x - 1, y - 1]), '#150a22', 4); traco(p, l.passou ? '#f5c451' : l.visto ? '#8d7da6' : '#54447a', 2, !l.visto); }
  R.fios.forEach((f, i) => {   // o fio vermelho: sai de cima da causa, corre pelo alto e desce na consequencia
    const a = no(f.de), b = no(f.ate), xa = (avX(a.no) + AV.w * 0.62) / 2, xb = (avX(b.no) + AV.w * 0.3) / 2, alto = 14 + (i % 3) * 3, p = [[xa, avY(a.no) / 2], [xa, alto], [xb, alto], [xb, avY(b.no) / 2 - 3]].map(q => q.map(Math.round));
    traco(p.map(([x, y]) => [x - 1, y - 1]), '#150a22', 3); traco(p, '#e0394c', 1, true); for (let k = 0; k < 3; k++) px2(Math.round(xb) - 2 + k, avY(b.no) / 2 - 4 + k, 5 - k * 2, 1, '#e0394c');
  });
}
function escolherNo(id) {
  const A = arvore, q = A.R.nos.find(x => x.id === id); if (!q) return; if (A.no) A.no.el.classList.remove('foco'); A.no = q; q.el.classList.add('foco'); const pe = avEl('Pe'); pe.innerHTML = '';
  const s = (cls, t) => { const e = document.createElement('span'); e.className = cls; e.textContent = t; pe.appendChild(e); }; if (!q.visto) { s('nome', '???'); s('', q.no.opcional ? 'Opcional' : 'Ainda não aconteceu'); return; }
  s('hora', q.hora); s('nome', q.nome); const c = q.no.causa && NOS[q.no.causa]; if (c) s('causa' + (q.no.surto && c.surto ? ' surto' : ''), 'Por causa de: ' + (vistosTodos().has(c.id) ? c.nome : '???'));
  const t = q.opcoes && q.opcoes.find(o => o.tomada); if (t) s('tomada', t.nome); for (const k in q.pontos) s('ponto' + (q.pontos[k] < 0 ? ' cai' : ''), k.split('+').map(nomeDe).join(' e ') + ' ' + (q.pontos[k] > 0 ? '+' : '') + q.pontos[k]);
}

// ---------- toque: arrastar rola (a pagina pode estar girada, entao a conta e nossa), tocar numa caixa mostra o que ela e ----------
{
  const T = avEl('Tela'); let d = null;
  const solta = ev => {
    if (!d || !arvore || ev.pointerId !== d.id) return; const D = d; d = null; if (D.andou < 9) { let e = D.alvo; while (e && !e.qualNo) e = e.parentNode; if (e) escolherNo(e.qualNo); return; }
    let v = performance.now() - D.t < 90 ? D.v : 0, antes = performance.now(); const desliza = n => { if (d || !arvore || Math.abs(v) < 12) return; const dt = Math.min(0.05, (n - antes) / 1000); antes = n; rolarArvore(arvore.rola - v * dt / arvore.u); v *= Math.pow(0.04, dt); requestAnimationFrame(desliza); }; requestAnimationFrame(desliza);
  };
  T.addEventListener('pointerdown', ev => { if (!arvore) return; ev.preventDefault(); const p = pontoNoJogo(ev); d = { id: ev.pointerId, x: p.x, andou: 0, v: 0, t: performance.now(), alvo: ev.target }; try { T.setPointerCapture(ev.pointerId); } catch (e) {} });
  T.addEventListener('pointermove', ev => { if (!d || !arvore || ev.pointerId !== d.id) return; const p = pontoNoJogo(ev), n = performance.now(), dx = p.x - d.x; d.x = p.x; d.andou += Math.abs(dx); d.v = d.v * 0.4 + dx / Math.max(0.004, (n - d.t) / 1000) * 0.6; d.t = n; if (d.andou >= 9) rolarArvore(arvore.rola - dx / arvore.u); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) T.addEventListener(n, solta);
  T.addEventListener('wheel', ev => { if (arvore) { ev.preventDefault(); rolarArvore(arvore.rola + (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY)); } }, { passive: false });
  window.addEventListener('resize', () => { if (arvore) medirArvore(); });
  window.addEventListener('keydown', ev => {   // na captura: com a arvore aberta nenhuma tecla vale pra cena de baixo
    if (!arvore) return; ev.stopPropagation(); if (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight') { ev.preventDefault(); const l = arvore.R.nos.slice().sort((a, b) => a.no.col - b.no.col || a.no.lin - b.no.lin), i = l.indexOf(arvore.no) + (ev.code === 'ArrowRight' ? 1 : -1), q = l[Math.max(0, Math.min(l.length - 1, i))]; escolherNo(q.id); rolarArvore(avX(q.no) + AV.w / 2 - arvore.vistaL / 2); }
    else if ((ev.code === 'Escape' || ev.code === 'Enter' || ev.code === 'Space') && !ev.repeat) { ev.preventDefault(); fecharArvore(); }
  }, true);
  clique('avFechar', fecharArvore); clique('btArvore', () => abrirArvore()); clique('btFimArvore', () => abrirArvore({ cap: Math.max(0, capDaCena(cena.id)), fim: true }));
  clique('avMenu', () => { const A = arvore; if (A) A.aoFechar = null; fecharArvore(); calaTudo(false); if (cena.ativa) sairDaCena(false); abrirInicio(); });
  if (hudNaTela) pintarIconeHud(el('btArvore').querySelector('canvas'), 'historia');
}
