// ROSTOS: emocao na cara (feliz, triste, bravo, assustado, surpreso) e boca mexendo quando o personagem fala.
// A cara e uma camada por cima do sprite, que segue a cabeca em cada quadro.
// Folhas: assets/sprites/{id}_rostos.png. Posicoes: dados/rostos.json (os dois gerados por emocoes/gerador/exportar.py).
// A emocao fica no proprio personagem (pers na fase, ator na cena): campo emocao.

const ROSTOS = DADOS.rostos || { emocoes: [], bocas: [], personagens: {} };
const EMOCOES = ['neutro'].concat(ROSTOS.emocoes);

// de quem e a emocao: na cena e o ator, na fase e o personagem
function donoEmocao(id) {
  if (cenaAtiva()) return cena.atores[id] || null;
  return pers.find(p => p.id === id) || null;
}
function emocaoDe(id) { const d = donoEmocao(id); return (d && d.emocao) || 'neutro'; }
function mudarEmocao(id, em, origem) {
  const d = donoEmocao(id);
  if (!d || !ROSTOS.personagens[id] || !EMOCOES.includes(em)) return false;
  const antes = d.emocao || 'neutro';
  if (antes === em) return true;
  d.emocao = em;
  evento('emocao', { quem: id, emocao: em, antes, origem: origem || 'jogo' });
  if (!cenaAtiva()) atualizarHud();
  return true;
}
// botao Emocao / tecla M: passa pra proxima emocao de quem esta jogando
function proximaEmocao() {
  if (cenaAtiva()) return;
  const j = pers[atual];
  mudarEmocao(j.id, EMOCOES[(EMOCOES.indexOf(j.emocao || 'neutro') + 1) % EMOCOES.length], 'botao');
}

// boca de quem esta falando: mexe enquanto as letras aparecem, fecha no espaco e na pontuacao
const CICLO_BOCA = ['meio', 'aberta', 'meio', null];
function bocaDe(id, retrato) {
  if (!dialogo.ativo || textoCompleto()) return null;
  if (dialogo.falante !== id) {   // fala em dupla (retrato.duo): os dois mexem a boca juntos
    const duo = ((FALANTES[dialogo.falante] || {}).retrato || {}).duo;
    if (!duo || !duo.some(m => m.id === id)) return null;
  }
  if (dialogo.via === 'telefone' && !retrato) return null;   // a voz vem do celular, nao da boca de quem esta na tela
  const c = dialogo.texto[dialogo.mostrado - 1] || ' ';
  if (/[\s.,!?:;…\-]/.test(c)) return null;
  return CICLO_BOCA[Math.floor(dialogo.mostrado / 4) % CICLO_BOCA.length];
}

// desenha a cara por cima do quadro do corpo. x, y = onde o quadro do corpo foi desenhado na tela
function desenharRosto(c, id, tipo, q, x, y, olha) {
  const R = ROSTOS.personagens[id]; if (!R) return;
  const em = emocaoDe(id), boca = bocaDe(id) || bocaAgarrao(id) || bocaAcao(id);   // boca na luta do agarrao (sistemas/zumbis.js)
  if (em === 'neutro' && !boca) return;
  const off = (R.quadros[tipo] || [])[q]; if (!off) return;
  const img = olha < 0 ? espelho[R.folha] : imgs[R.folha]; if (!img) return;
  const ox = olha < 0 ? -off[0] : off[0], oy = off[1];
  if (em !== 'neutro') {
    const ie = ROSTOS.emocoes.indexOf(em);
    // quadro de piscar (feliz nao pisca): 1 = meio fechado (Chaz e LM: olho original), 2 = fechado (Rilley e Frankie, depois das bocas)
    const col = em === 'feliz' || !off[2] ? ie * 2
      : off[2] === 2 ? ROSTOS.emocoes.length * 2 + ROSTOS.bocas.length + ie
      : ie * 2 + 1;
    c.drawImage(img, col * QL, 0, QL, QA, x + ox, y + oy, QL, QA);
  }
  if (boca) c.drawImage(img, (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL, 0, QL, QA, x + ox, y + oy, QL, QA);
}
// a mesma cara no retrato da caixa de fala (recorte da cabeca do parado quadro 0)
function desenharRostoRetrato(c, id, sx, sy, w, h, dx) {
  dx = dx || 0;
  const R = ROSTOS.personagens[id]; if (!R || !imgs[R.folha]) return;
  const em = emocaoDe(id), boca = bocaDe(id, true);
  if (em !== 'neutro') c.drawImage(imgs[R.folha], ROSTOS.emocoes.indexOf(em) * 2 * QL + sx, sy, w, h, dx, 0, w, h);
  if (boca) c.drawImage(imgs[R.folha], (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL + sx, sy, w, h, dx, 0, w, h);
}
