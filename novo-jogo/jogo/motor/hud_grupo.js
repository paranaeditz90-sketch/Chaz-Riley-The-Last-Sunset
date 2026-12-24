// O GRUPO NA TELA: uma plaquinha por companheiro embaixo do botao Trocar (retrato, vida e um icone do que ele tem). Tocar nela
// troca pra ele. Fora da tela e em apuros, o retrato aparece na beira, do lado em que ele esta (como os olhos vermelhos).
// Quem decide o estado e apuroDe (sistemas/presa.js). Infeccao nunca aparece aqui.

const ICONE_APURO = { morto: 'caveira', agarrado: 'garra', curando: 'faixa', sangrando: 'gota', fraco: 'fraco', ferido: 'ferida', bem: 'bem' };
const TITULO_APURO = { morto: 'fora de combate', agarrado: 'com infectado em cima', curando: 'fazendo curativo', sangrando: 'sangrando', fraco: 'com pouca vida', ferido: 'com ferida aberta', bem: 'bem' };
const placasGrupo = {}; let contaGrupo = 0;
function placaDoGrupo(e) {
  if (placasGrupo[e.id]) return placasGrupo[e.id];
  const b = document.createElement('button'), rosto = document.createElement('canvas'), txt = document.createElement('span'), nome = document.createElement('b'), barra = document.createElement('span'), vida = document.createElement('i'), ic = document.createElement('canvas');
  b.className = 'amigo'; nome.textContent = e.nome; barra.className = 'folego'; vida.className = 'vida'; barra.appendChild(vida);
  txt.appendChild(nome); txt.appendChild(barra); for (const q of [rosto, txt, ic]) b.appendChild(q);
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); trocarPara(pers.indexOf(e)); });
  document.getElementById('grupoHud').appendChild(b);
  return (placasGrupo[e.id] = { b, rosto, vida, ic, chave: '', cara: '' });
}
function uiGrupo() {
  if (!hudNaTela || ++contaGrupo % 6) return;
  document.getElementById('grupoHud').classList.toggle('on', companheiroAge());
  for (const e of pers) {
    const p = placaDoGrupo(e), S = sinaisHud(e), a = apuroDe(e), vi = a === 'morto' ? 0 : Math.ceil(saude[e.id] ? saude[e.id].vida : 100), chave = [a, vi, e === pers[atual]].join();
    const h = a === 'agarrado' ? 'dor' : humorHud(e, S), cara = [h, S.nivel, S.sangue > 0].join();
    if (cara !== p.cara) { p.cara = cara; retratoEm(p.rosto, e, S, h); }
    if (chave === p.chave) continue; p.chave = chave;
    p.b.style.display = e === pers[atual] ? 'none' : '';
    p.vida.style.width = vi + '%'; p.vida.classList.toggle('pouca', vi < 40);
    pintarIconeHud(p.ic, ICONE_APURO[a]);
    p.b.classList.toggle('apuro', a === 'agarrado'); p.b.classList.toggle('morto', a === 'morto');
    p.b.title = 'Trocar pra ' + e.nome + ' (' + TITULO_APURO[a] + ')';
  }
}
// em apuros e fora da tela: -1 esquerda, 1 direita, 0 nao precisa avisar
function ladoDoApuro(e) {
  const a = apuroDe(e);
  if (e === pers[atual] || !companheiroAge() || !(a === 'agarrado' || (a === 'sangrando' && saude[e.id].vida < 40))) return 0;
  const x = centro(e) - cam.x; return x < -4 ? -1 : x > vistaL + 4 ? 1 : 0;
}
function desenharApuros(cx, cy) {
  if (!companheiroAge()) return;
  const n = { '-1': 0, 1: 0 }, css = porCss() / escala;   // lugar livre da tela: na esquerda entre as plaquinhas e as setas, na direita em cima dos botoes
  for (const e of pers) {
    const l = ladoDoApuro(e); if (!l) continue;
    const i0 = n[l]++, X = l < 0 ? 5 + i0 * 35 : vistaL - 31, Y = l < 0 ? fino(220 * css) : fino(vistaA - 246 * css) - 24 - i0 * 27, pisca = Math.floor(tempo * 5) % 2, cor = pisca ? '#ff5a4a' : '#8a1f24';
    px(ctx, X - 1, Y - 1, 28, 24, '#1a0e2a'); px(ctx, X, Y, 26, 22, cor);
    for (let i = 0; i < 4; i++) px(ctx, l < 0 ? X - 2 - i : X + 27 + i, Y + 7 + i, 1, 8 - i * 2, cor);   // a pontinha diz pra que lado
    const p = placasGrupo[e.id]; if (p && p.rosto.width) ctx.drawImage(p.rosto, X + 1, Y + 1, 24, 20);
  }
}
