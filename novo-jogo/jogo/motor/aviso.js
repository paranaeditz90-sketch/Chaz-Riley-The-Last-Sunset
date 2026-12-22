/* ---------- aviso de classificacao (no estilo do brasileiro, antes do menu) ----------
   O jogo e privado: e um aviso do proprio jogo, nao a classificacao oficial do governo. */
const avisoEl = el('aviso18');
if (avisoEl) {
  const fechar = el('btAviso18');
  if (fechar) fechar.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); avisoEl.classList.add('fechado'); });
}
