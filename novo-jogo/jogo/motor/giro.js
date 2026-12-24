/* ---------- sempre deitado ----------
   O jogo so tem o formato deitado. Num celular em pe (ou num app que nao gira, como o visor do Claude), a pagina
   inteira gira 90 graus por conta propria: e so virar o aparelho. No computador nao gira (ninguem vira o monitor). */
let girado = false;
const giroEl = document.getElementById('giro');
function larguraCss() { return girado ? window.innerHeight : window.innerWidth; }
function alturaCss() { return girado ? window.innerWidth : window.innerHeight; }
function ajustarGiro() {
  const dedo = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  girado = dedo && window.innerHeight > window.innerWidth;
  if (giroEl && giroEl.style) { giroEl.style.width = larguraCss() + 'px'; giroEl.style.height = alturaCss() + 'px'; }
  if (document.body && document.body.classList) document.body.classList.toggle('girado', girado);
}
// o toque e a caixa de um elemento nas coordenadas do jogo (desgiradas)
function pontoNoJogo(ev) { return girado ? { x: ev.clientY, y: window.innerWidth - ev.clientX } : { x: ev.clientX, y: ev.clientY }; }
function caixaNoJogo(alvo) {
  const r = alvo.getBoundingClientRect();
  if (!girado) return r;
  return { left: r.top, top: window.innerWidth - (r.left + r.width), width: r.height, height: r.width };
}
ajustarGiro();
window.addEventListener('resize', ajustarGiro);
