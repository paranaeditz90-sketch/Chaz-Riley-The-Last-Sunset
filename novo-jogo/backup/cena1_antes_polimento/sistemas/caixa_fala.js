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
  const r = falaEl.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  padFala = Math.ceil(((window.innerHeight - r.top) || 0) * dpr / escala) + 4;
}
function desenharRetrato(id, via) {
  const f = FALANTES[id] || FALANTES.narrador;
  rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.imageSmoothingEnabled = false;
  rctx.clearRect(0, 0, 48, 40);
  const r = f.retrato || {};
  if (r.sprite && imgs[r.sprite]) { rctx.drawImage(imgs[r.sprite], 2, 0, 48, 40, 0, 0, 48, 40); desenharRostoRetrato(rctx, id, 2, 0, 48, 40); }   // retrato provisorio: cabeca do sprite, com a emocao e a boca
  else {
    const letra = r.letra || '';
    rctx.fillStyle = f.cor; rctx.fillRect(4, 4, 40, 32);       // retrato provisorio: letra do personagem
    rctx.fillStyle = '#f3ead8'; rctx.font = '700 ' + (letra.length > 1 ? 15 : 20) + 'px system-ui,sans-serif';
    rctx.textAlign = 'center'; rctx.textBaseline = 'middle'; rctx.fillText(letra || '...', via === 'telefone' ? 20 : 24, 21);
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
  falaNome.textContent = (f.nome || '') + (dialogo.via === 'telefone' && f.nome ? ' · no telefone' : '');
  falaNome.style.display = f.nome ? '' : 'none';
  falaNome.style.background = f.cor;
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
  const chaveRet = dialogo.falante + '|' + emocaoDe(dialogo.falante) + '|' + bocaDe(dialogo.falante, true);
  if (chaveRet !== ultimoRetrato) { ultimoRetrato = chaveRet; desenharRetrato(dialogo.falante, dialogo.via); }
  if (dialogo.cena) { uiFalaTextoCena(); return; }
  falaTexto.textContent = dialogo.texto.slice(0, dialogo.mostrado);
  const pronto = textoCompleto();
  falaSeta.classList.toggle('on', pronto && !dialogo.opcoes.length);
  falaSeta.innerHTML = '&#9660; ' + (pronto && !resolverProx(DIALOGOS[dialogo.conversa].nos[dialogo.no].prox, dialogo.conversa) ? 'toque pra fechar' : 'toque pra seguir');
  if (pronto && dialogo.opcoes.length && !opcoesEl.childElementCount) {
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
  if (falaEl.classList.contains('aberta')) medirFala();
}
// fala de cena: o texto vai aparecendo e a rubrica (*...*) entra no lugar dela como indicacao, em letra menor
function uiFalaTextoCena() {
  falaTexto.textContent = '';
  let de = 0, riso = false;
  for (const r of dialogo.rubricas || []) {
    if (r.pos > dialogo.mostrado) break;
    falaTexto.appendChild(document.createTextNode(dialogo.texto.slice(de, r.pos)));
    const sp = document.createElement('span'); sp.className = 'rubrica'; sp.textContent = '(' + r.texto + ')';
    if (r.pos > 0 && dialogo.texto[r.pos - 1] !== ' ') falaTexto.appendChild(document.createTextNode(' '));
    falaTexto.appendChild(sp);
    if (r.pos < dialogo.texto.length && dialogo.texto[r.pos] !== ' ') falaTexto.appendChild(document.createTextNode(' '));
    de = r.pos;
    if (/risad|ri[sr]/i.test(r.texto)) riso = true;
  }
  falaTexto.appendChild(document.createTextNode(dialogo.texto.slice(de, dialogo.mostrado)));
  document.getElementById('retratoCx').classList.toggle('riso', riso && dialogo.efeito === 'riso');
  const pronto = textoCompleto();
  falaSeta.classList.toggle('on', pronto);
  falaSeta.innerHTML = '&#9660; toque pra seguir';
  if (falaEl.classList.contains('aberta')) medirFala();
}
function uiOpcoesSel() { [...opcoesEl.children].forEach((b, i) => b.classList.toggle('sel', i === dialogo.sel)); }
falaEl.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!dialogo.ativo) return; if (dialogo.opcoes.length && textoCompleto()) return; avancarFala(); });
