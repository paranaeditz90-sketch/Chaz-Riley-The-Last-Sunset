// TELA: tamanho da tela/zoom, nome no topo, painel de estado e tela cheia.

// ---------- tamanho da tela ----------
const controles = document.getElementById('controles');
let zoomBriga = false;
// agarrado por zumbi: a camera fecha um degrau de zoom (soltou, volta)
function passoZoomBriga() {
  const s = saude[pers[atual].id], on = !!(s && s.agarrado && s.morto <= 0);
  if (on === zoomBriga) return;
  zoomBriga = on; calcularVista();
  alvoCamera(pers[atual], 0, true);
}
function redimensionar() {
  const dpr = window.devicePixelRatio || 1;
  const cw = window.innerWidth, ch = window.innerHeight;
  larguraDisp = Math.round(cw * dpr); alturaDisp = Math.round(ch * dpr);
  tela.width = larguraDisp; tela.height = alturaDisp;
  tela.style.width = cw + 'px'; tela.style.height = ch + 'px';
  calcularVista();
  if (pronto) { if (dialogo.ativo) medirFala(); alvoCamera(pers[atual], 0, true); }
}
// quanto do mundo cabe na tela (o zoom); nao mexe no tamanho do canvas
function calcularVista() {
  const dpr = window.devicePixelRatio || 1, cw = window.innerWidth, ch = window.innerHeight;
  escala = escalaDaCena(Math.max(1, Math.floor(Math.min(larguraDisp / 240, alturaDisp / 200)))) + (zoomBriga ? 1 : 0);   // dentro do AP a camera chega mais perto (sistemas/apartamento.js)
  vistaL = Math.ceil(larguraDisp / escala); vistaA = Math.ceil(alturaDisp / escala);
  const retrato = ch > cw;
  const hc = retrato ? (controles.getBoundingClientRect().height || 0) : 0;
  padBaixo = Math.ceil(hc * dpr / escala);
}
window.addEventListener('resize', redimensionar);
window.addEventListener('orientationchange', () => setTimeout(redimensionar, 200));

const nomeEl = document.getElementById('nome'), btTrocar = document.getElementById('btTrocar');
function atualizarHud() {
  const em = pers[atual].emocao || 'neutro';
  nomeEl.textContent = pers[atual].nome + (em !== 'neutro' ? ' · ' + em : '') + (fpsAtual ? ' · ' + fpsAtual + ' fps' : '');   // fase de teste: quadros por segundo de verdade
  btTrocar.textContent = 'Trocar pra ' + pers[(atual + 1) % pers.length].nome;
}
btTrocar.addEventListener('click', () => trocar());
document.getElementById('btEmocao').addEventListener('click', () => proximaEmocao());   // teste: troca a cara de quem esta jogando

const painel = document.getElementById('painel'), jsonEl = document.getElementById('json');
let timerPainel = null;
function alternarPainel(forcar) {
  const abrir = forcar === undefined ? !painel.classList.contains('aberto') : forcar;
  painel.classList.toggle('aberto', abrir);
  clearInterval(timerPainel);
  if (abrir) { const f = () => { jsonEl.textContent = JSON.stringify(window.estadoJogo || {}, null, 2); }; f(); timerPainel = setInterval(f, 200); }
}
document.getElementById('btEstado').addEventListener('click', () => alternarPainel());
document.getElementById('btFechar').addEventListener('click', () => alternarPainel(false));
document.getElementById('btCopiar').addEventListener('click', ev => {
  const txt = JSON.stringify(window.estadoJogo || {}, null, 2), b = ev.currentTarget;
  const ok = () => { b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1200); };
  const reserva = () => { try { const r = document.createRange(); r.selectNodeContents(jsonEl); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); ok(); } catch (e) {} };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, reserva); else reserva();
});
const btCheia = document.getElementById('btCheia');
if (!document.documentElement.requestFullscreen) btCheia.style.display = 'none';
btCheia.addEventListener('click', () => {
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  document.documentElement.requestFullscreen().then(() => {
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  }).catch(() => {});
});
