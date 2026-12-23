// CAIXA DE FALA: a caixa na tela (nome, cor, retrato, texto letra a letra, opcoes).
// A logica da conversa fica em dialogo.js; aqui so mostra.

// ---------- caixa de fala ----------
const falaEl = document.getElementById('fala'), falaNome = document.getElementById('falaNome'), falaTexto = document.getElementById('falaTexto');
const opcoesEl = document.getElementById('opcoes'), falaSeta = document.getElementById('falaSeta'), retratoEl = document.getElementById('retrato');
const rctx = retratoEl.getContext('2d');
function uiFala(abrir) {
  falaEl.classList.toggle('aberta', abrir);
  document.body.classList.toggle('conversando', abrir);
  if (!abrir) { padFala = 0; soltarTudo(); return; }
  medirFala();
}
function medirFala() {
  const r = caixaNoJogo(falaEl);
  padFala = Math.ceil(((alturaCss() - r.top) || 0) * porCss() / escala) + 4;
}
let retratoTmp = null, retratoTmpCtx = null;
function desenharRetrato(id, via) {
  const f = FALANTES[id] || FALANTES.narrador;
  rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.imageSmoothingEnabled = false;
  rctx.clearRect(0, 0, 48, 40);
  const r = f.retrato || {};
  // sprite: a cabeca do parado; duo: duas cabecas lado a lado (a de tras primeiro), cada uma com a propria emocao e boca
  const partes = r.duo || (r.sprite ? [{ id, sprite: r.sprite, dx: 0 }] : null);
  if (partes && partes.every(p => imgs[p.sprite])) {
    for (const p of partes) {
      if (p.esc) {   // cabeca menor (esc = 0.5: quatro cabecas numa grade 2x2, em dx/dy)
        if (!retratoTmp) { retratoTmp = novoCanvas(48, 40); retratoTmpCtx = retratoTmp.getContext('2d'); }
        retratoTmpCtx.setTransform(1, 0, 0, 1, 0, 0); retratoTmpCtx.imageSmoothingEnabled = false; retratoTmpCtx.clearRect(0, 0, 48, 40);
        retratoTmpCtx.drawImage(imgs[p.sprite], 2, 0, 48, 40, 0, 0, 48, 40); desenharRostoRetrato(retratoTmpCtx, p.id, 2, 0, 48, 40, 0);
        rctx.drawImage(retratoTmp, 0, 0, 48, 40, (p.dx || 0) - tremorPanico(p.id) * p.esc, p.dy || 0, 48 * p.esc, 40 * p.esc);
      } else { const x = p.dx - tremorPanico(p.id); rctx.drawImage(imgs[p.sprite], 2, 0, 48, 40, x, 0, 48, 40); desenharRostoRetrato(rctx, p.id, 2, 0, 48, 40, x); }   // retrato provisorio: cabeca do sprite, com a emocao e a boca
    }
  }
  else {
    const letra = r.letra || '';
    rctx.fillStyle = f.cor; rctx.fillRect(4, 4, 40, 32);       // retrato provisorio: letra do personagem
    rctx.fillStyle = '#f3ead8'; rctx.font = '700 ' + (letra.length > 1 ? 15 : 20) + 'px system-ui,sans-serif';
    rctx.textAlign = 'center'; rctx.textBaseline = 'middle'; rctx.fillText(letra || '...', via === 'telefone' || via === 'tv' ? 20 : 24, 21);
  }
  if (via === 'tv') {   // icone de TV no canto: a voz vem da televisao
    rctx.fillStyle = '#14100e'; rctx.fillRect(28, 20, 18, 16);
    rctx.fillStyle = '#2c3038'; rctx.fillRect(29, 21, 16, 12);
    rctx.fillStyle = '#9fd6ff'; rctx.fillRect(30, 22, 14, 10);
    rctx.fillStyle = '#c0202a'; rctx.fillRect(30, 29, 14, 3);
    rctx.fillStyle = '#6c727c'; rctx.fillRect(35, 34, 4, 1);
  }
  if (via === 'telefone') {   // icone de celular no canto: a voz vem do telefone
    rctx.fillStyle = '#14100e'; rctx.fillRect(33, 17, 12, 21);
    rctx.fillStyle = '#2c3038'; rctx.fillRect(34, 18, 10, 19);
    rctx.fillStyle = '#9fd6ff'; rctx.fillRect(35, 20, 8, 12);
    rctx.fillStyle = '#6c727c'; rctx.fillRect(37, 34, 4, 1);
  }
}
function uiFalaNo() {
  const f = FALANTES[dialogo.falante] || FALANTES.narrador;
  falaNome.textContent = (f.nome || '') + (dialogo.via === 'telefone' && f.nome ? ' · no telefone' : dialogo.via === 'tv' && f.nome ? ' · na TV' : '');
  falaNome.style.display = f.nome ? '' : 'none';
  falaNome.style.background = f.cor;
  if (falaEl.style.setProperty) falaEl.style.setProperty('--cor', f.cor);   // a moldura do retrato e a etiqueta usam a cor de quem fala (os testes usam um DOM de mentira sem setProperty)
  falaTexto.style.color = f.cor;
  falaTexto.style.fontStyle = dialogo.falante === 'narrador' ? 'italic' : 'normal';
  document.getElementById('retratoCx').style.display = f.retrato ? '' : 'none';
  desenharRetrato(dialogo.falante, dialogo.via); ultimoRetrato = '';
  falaTexto.classList.toggle('grito', dialogo.efeito === 'grito');
  document.getElementById('retratoCx').classList.remove('riso');
  opcoesEl.innerHTML = '';
  uiFalaTexto();
}
let ultimoRetrato = '';
function uiFalaTexto() {
  if (!dialogo.ativo) return;
  const rf = (FALANTES[dialogo.falante] || {}).retrato || {};
  const chaveRet = dialogo.falante + '|' + (rf.duo || [{ id: dialogo.falante }]).map(m => emocaoDe(m.id) + '.' + bocaDe(m.id, true) + (emocaoDe(m.id) === 'panico' ? tremorPanico(m.id) + '.' + Math.floor(suorEm(m.id) * 24) : '')).join('|');
  if (chaveRet !== ultimoRetrato) { ultimoRetrato = chaveRet; desenharRetrato(dialogo.falante, dialogo.via); }
  if (dialogo.cena) { uiFalaTextoCena(); return; }
  montarTextoFala(dialogo.texto, dialogo.mostrado, []);
  const pronto = textoCompleto();
  falaSeta.classList.toggle('on', pronto && !dialogo.opcoes.length);
  const fecha = pronto && !resolverProx(DIALOGOS[dialogo.conversa].nos[dialogo.no].prox, dialogo.conversa);
  falaSeta.textContent = fecha ? '\u25A0' : '\u25BC';   // seta: tem mais; quadrado: a conversa acaba aqui
  falaSeta.title = fecha ? 'toque pra fechar' : 'toque pra seguir';
  if (pronto) montarOpcoes();
  if (falaEl.classList.contains('aberta')) medirFala();
}
function montarOpcoes() {
  if (dialogo.opcoes.length && !opcoesEl.childElementCount) {
    dialogo.opcoes.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'opcao' + (i === dialogo.sel ? ' sel' : '');
      const n = document.createElement('b'); n.textContent = (i + 1) + '.';
      b.appendChild(n); b.appendChild(document.createTextNode(o.texto));
      b.addEventListener('pointerdown', ev => { ev.stopPropagation(); });
      b.addEventListener('click', ev => { ev.stopPropagation(); escolher(i); });
      opcoesEl.appendChild(b);
    });
  }
}
// fala de cena: o texto vai aparecendo e a rubrica (*...*) entra no lugar dela como indicacao, em letra menor
function uiFalaTextoCena() {
  montarTextoFala(dialogo.texto, dialogo.mostrado, dialogo.rubricas || []);
  const riso = (dialogo.rubricas || []).some(r => r.pos <= dialogo.mostrado && /risad|ri[sr]/i.test(r.texto));
  document.getElementById('retratoCx').classList.toggle('riso', riso && dialogo.efeito === 'riso');
  const pronto = textoCompleto();
  falaSeta.classList.toggle('on', pronto && !dialogo.opcoes.length);
  if (pronto) montarOpcoes();
  falaSeta.textContent = '\u25BC'; falaSeta.title = 'toque pra seguir';
  if (falaEl.classList.contains('aberta')) medirFala();
}
// escreve a fala letra a letra. O que ainda nao apareceu entra escondido (visibility:hidden, classe resto):
// a caixa ja nasce do tamanho final, a palavra nao pula de linha no meio e a camera nao balanca enquanto digita.
// As rubricas (*...*) entram no lugar delas como indicacao em letra menor, quando o texto chega nelas.
function montarTextoFala(T, M, rubricas) {
  falaTexto.textContent = '';
  let resto = null, de = 0;
  const alvo = () => resto || falaTexto;
  const esconder = () => { if (!resto) { resto = document.createElement('span'); resto.className = 'resto'; falaTexto.appendChild(resto); } };
  const trecho = ate => {
    const vis = Math.min(ate, M);
    if (vis > de) alvo().appendChild(document.createTextNode(T.slice(de, vis)));
    if (ate > Math.max(de, M)) { esconder(); resto.appendChild(document.createTextNode(T.slice(Math.max(de, M), ate))); }
  };
  for (const r of rubricas) {
    trecho(r.pos);
    if (r.pos > M) esconder();
    const sp = document.createElement('span'); sp.className = 'rubrica'; sp.textContent = '(' + r.texto + ')';
    if (r.pos > 0 && T[r.pos - 1] !== ' ') alvo().appendChild(document.createTextNode(' '));
    alvo().appendChild(sp);
    if (r.pos < T.length && T[r.pos] !== ' ') alvo().appendChild(document.createTextNode(' '));
    de = r.pos;
  }
  trecho(T.length);
}
function uiOpcoesSel() { [...opcoesEl.children].forEach((b, i) => b.classList.toggle('sel', i === dialogo.sel)); }
falaEl.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!dialogo.ativo) return; if (dialogo.opcoes.length && textoCompleto()) return; avancarFala(); });
