// CONTROLES: teclado, direcional e botoes de toque (pular, correr, atirar, falar).
// Tudo vira o objeto ent, que a fisica le.

// ---------- entrada ----------
const ent = { esqT: false, dirT: false, puloT: false, padDir: 0, puloToque: false, pulo: false, pedido: false, dir: 0,
  correrT: false, correrToque: false, correr: false };   // correr: Shift segurado ou botao Correr ligado
function recalcEntrada() {
  let d = (ent.dirT ? 1 : 0) - (ent.esqT ? 1 : 0);
  if (d === 0) d = ent.padDir;
  ent.dir = d;
  const p = ent.puloT || ent.puloToque;
  if (p && !ent.pulo) ent.pedido = true;
  ent.pulo = p;
  ent.correr = ent.correrT || ent.correrToque;
}

// ---------- controles ----------
const teclas = {};
const TECLA = { ArrowLeft: 'e', KeyA: 'e', ArrowRight: 'd', KeyD: 'd', Space: 'p', ArrowUp: 'p', KeyW: 'p', KeyZ: 'p', KeyK: 'p', ShiftLeft: 'c', ShiftRight: 'c' };
window.addEventListener('keydown', ev => {
  if (cenaAtiva() && ev.code === 'Escape' && !ev.repeat) { ev.preventDefault(); sairDaCena(true); return; }   // Esc pula a cena
  if (cenaAtiva() && !dialogo.ativo) {
    if (TECLA[ev.code] || ev.code === 'Tab') ev.preventDefault();
    if (ev.code === 'KeyI' && !ev.repeat) alternarPainel();
    if (lutaAtiva() && ['KeyJ', 'KeyX', 'KeyF', 'Space', 'Enter'].includes(ev.code)) { ev.preventDefault(); if (!ev.repeat) atirarNaLuta(); return; }   // Cena 5
    if (alertaEsperaOk() && ['Space', 'Enter'].includes(ev.code)) { ev.preventDefault(); if (!ev.repeat) apertarOkAlerta(); return; }
    if (acaoCenaPronta() && ['KeyE', 'KeyJ', 'KeyX', 'Space', 'Enter'].includes(ev.code)) { ev.preventDefault(); if (!ev.repeat) fazerAcaoCena(); return; }   // desligar a sirene, encher galao (sistemas/cena7.js)
    const k = TECLA[ev.code];
    if (k && k !== 'p' && (jogavelAtivo() || lutaAtiva())) { teclas[k] = true; sincTeclas(); }   // trecho jogavel da cena 2: andar e correr (sem pular)
    return;
  }
  if (dialogo.ativo) {   // teclado na conversa
    const n = dialogo.opcoes.length;
    if (['Space', 'Enter', 'KeyE', 'KeyZ', 'KeyK', 'NumpadEnter'].includes(ev.code)) { ev.preventDefault(); if (ev.repeat) return; if (n && textoCompleto()) escolher(dialogo.sel); else avancarFala(); return; }
    if (n && ['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(ev.code)) { ev.preventDefault(); dialogo.sel = (dialogo.sel + (ev.code === 'ArrowUp' || ev.code === 'KeyW' ? n - 1 : 1)) % n; uiOpcoesSel(); return; }
    const d = ev.code.match(/^(?:Digit|Numpad)([1-9])$/); if (d && n) { ev.preventDefault(); escolher(+d[1] - 1); return; }
    if (ev.code === 'KeyI' && !ev.repeat) { alternarPainel(); return; }
    if (TECLA[ev.code]) ev.preventDefault();
    return;
  }
  if (ev.code === 'KeyT' || ev.code === 'Tab') { ev.preventDefault(); if (!ev.repeat) trocar(); return; }
  if (ev.code === 'KeyI' && !ev.repeat) { alternarPainel(); return; }
  if ((ev.code === 'KeyE' || ev.code === 'Enter') && !ev.repeat) { ev.preventDefault(); interagir(); return; }
  if ((ev.code === 'KeyJ' || ev.code === 'KeyX' || ev.code === 'KeyF') && !ev.repeat) { ev.preventDefault(); atirar(); return; }
  if (ev.code === 'KeyR' && !ev.repeat) { comecarRecarga(); return; }
  if (ev.code === 'KeyQ' && !ev.repeat) { proximaArma(1); return; }   // troca de arma (1 a 9 pula direto pra uma)
  const dg = ev.code.match(/^Digit([1-9])$/); if (dg && !ev.repeat) { equiparPosicao(+dg[1]); return; }
  if (ev.code === 'KeyH' && !ev.repeat) { mostrarCaixas = !mostrarCaixas; return; }
  if (ev.code === 'KeyM' && !ev.repeat) { proximaEmocao(); return; }   // muda a emocao de quem esta jogando (teste)
  const k = TECLA[ev.code]; if (!k) return;
  ev.preventDefault(); teclas[k] = true; sincTeclas();
});
window.addEventListener('keyup', ev => { const k = TECLA[ev.code]; if (!k) return; teclas[k] = false; sincTeclas(); });
function sincTeclas() { ent.esqT = !!teclas.e; ent.dirT = !!teclas.d; ent.puloT = !!teclas.p; ent.correrT = !!teclas.c; }

const pad = document.getElementById('direcional'), setaE = document.getElementById('setaE'), setaD = document.getElementById('setaD');
const dedosPad = new Map();
function ladoPad(ev) { const r = caixaNoJogo(pad); return pontoNoJogo(ev).x < r.left + r.width / 2 ? -1 : 1; }
function sincPad() {
  let d = 0; for (const v of dedosPad.values()) d = v;  // ultimo dedo manda
  ent.padDir = d;
  setaE.classList.toggle('on', d < 0); setaD.classList.toggle('on', d > 0);
}
pad.addEventListener('pointerdown', ev => { ev.preventDefault(); try { pad.setPointerCapture(ev.pointerId); } catch (e) {} dedosPad.set(ev.pointerId, ladoPad(ev)); sincPad(); });
pad.addEventListener('pointermove', ev => { if (dedosPad.has(ev.pointerId)) { dedosPad.set(ev.pointerId, ladoPad(ev)); sincPad(); } });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => pad.addEventListener(n, ev => { dedosPad.delete(ev.pointerId); sincPad(); }));

const btPulo = document.getElementById('pulo');
const dedosPulo = new Set();
function sincPulo() { ent.puloToque = dedosPulo.size > 0; btPulo.classList.toggle('on', ent.puloToque); }
btPulo.addEventListener('pointerdown', ev => { ev.preventDefault(); try { btPulo.setPointerCapture(ev.pointerId); } catch (e) {} dedosPulo.add(ev.pointerId); sincPulo(); recalcEntrada(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => btPulo.addEventListener(n, ev => { dedosPulo.delete(ev.pointerId); sincPulo(); }));

// correr no celular: o botao liga e desliga (fica ligado sem precisar segurar)
const btCorrer = document.getElementById('correr');
btCorrer.addEventListener('pointerdown', ev => { ev.preventDefault(); if (cenaAtiva() && !jogavelAtivo()) return; ent.correrToque = !ent.correrToque; btCorrer.classList.toggle('on', ent.correrToque); recalcEntrada(); });

// atirar e falar
const rotuloAtirarEl = document.getElementById('rotuloAtirar');
const btAtirar = document.getElementById('atirar'), btFalar = document.getElementById('falar'), municaoEl = document.getElementById('municao');
btAtirar.addEventListener('pointerdown', ev => { ev.preventDefault(); if (cenaAtiva()) { if (lutaAtiva()) { btAtirar.classList.add('on'); atirarNaLuta(); } return; } btAtirar.classList.add('on'); atirar(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => btAtirar.addEventListener(n, () => btAtirar.classList.remove('on')));
btFalar.addEventListener('click', ev => { ev.preventDefault(); if (!cenaAtiva()) interagir(); });
const btTrocarArma = document.getElementById('trocarArma');
btTrocarArma.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!cenaAtiva()) proximaArma(1); });
let ultimoBotoes = '';
function uiBotoes() {
  uiInterface(1 / 60);
  const perigo = !dialogo.ativo && !cenaAtiva() && emPerigo(), caido = presoPorZumbi(pers[atual]) || !!pers[atual].pego;
  const zc = perigo && !caido && zumbiColado();   // zumbi colado: o botao vira Empurrar
  const chave = (pertoDe && !dialogo.ativo ? pertoDe.id : '') + '|' + (itemPerto ? itemPerto.id : '') + (movelPerto ? movelPerto.id : '') + '|' + arma.id + '|' + arma.cartuchos + '|' + arma.reserva + '|' + arma.recarregando + '|' + maos.tem.length + '|' + !!zc + '|' + perigo + valvulaPerto() + mundoRotulo();
  if (chave === ultimoBotoes) return; ultimoBotoes = chave;
  if (valvulaPerto() >= 0) { btFalar.textContent = 'Abrir válvula'; btFalar.classList.add('on'); }
  else if (zc) { btFalar.textContent = 'Empurrar'; btFalar.classList.add('on'); }
  else if (perigo || chefeAtivo()) btFalar.classList.remove('on');
  else if (mundoRotulo()) { btFalar.textContent = mundoRotulo(); btFalar.classList.add('on'); }   // sistemas/mundo.js
  else if (itemPerto) { btFalar.textContent = 'Pegar ' + itemPerto.nome; btFalar.classList.add('on'); }
  else if (movelPerto && !pertoDe) { btFalar.textContent = 'Abrir ' + movelPerto.nome; btFalar.classList.add('on'); }
  else if (pertoDe && !dialogo.ativo) { btFalar.textContent = pertoDe.id === 'radio' ? 'Usar rádio' : 'Falar com ' + pertoDe.nome; btFalar.classList.add('on'); }
  else btFalar.classList.remove('on');
  rotuloAtirarEl.textContent = ARMA.tipo === 'corpo' ? 'Golpear' : 'Atirar';
  municaoEl.textContent = textoMunicao(); municaoEl.classList.toggle('longo', municaoEl.textContent.length > 11); iconeAtaque(ARMA.visual);   // o icone acompanha a arma da mao
  btAtirar.classList.toggle('vazio', ARMA.tipo !== 'corpo' && arma.cartuchos === 0 && (arma.reserva === null || arma.reserva === 0));
  btTrocarArma.textContent = ARMA.nome;
  btTrocarArma.classList.toggle('on', maos.tem.length > 1);
}

function soltarTudo() { for (const k in teclas) teclas[k] = false; sincTeclas(); dedosPad.clear(); sincPad(); dedosPulo.clear(); sincPulo(); }
window.addEventListener('blur', soltarTudo);
document.addEventListener('visibilitychange', () => { if (document.hidden) soltarTudo(); });
document.addEventListener('contextmenu', ev => ev.preventDefault());
