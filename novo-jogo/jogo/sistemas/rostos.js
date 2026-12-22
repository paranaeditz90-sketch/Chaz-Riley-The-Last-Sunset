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

// olhos vivos (folhas {id}_olhar: 0 fechado, 1 pra tras, 2 baixo, 3 cima). Parado, olha em volta, e de olho no zumbi
// que esta nas costas. Susto (apanhar, zumbi que aparece perto, se soltar, cara de susto do roteiro): pisca duas vezes.
const olhos = {};
function estadoOlhos(id) {
  const d = donoEmocao(id); if (!d) return null;
  const o = olhos[id] || (olhos[id] = { em: 'neutro', piscas: [], cara: 0, descanso: 0, vida: null, perto: false, preso: false, atras: false,
    olhar: null, ateOlhar: 0, proxOlhar: tempo + 2 + Math.random() * 6, proxPisca: tempo + 2 + Math.random() * 4 });
  // depois das duas piscadas ainda confere as costas por um instante
  const duasVezes = de => { o.piscas = [[de, de + 0.08], [de + 0.18, de + 0.26]]; o.olhar = 1; o.ateOlhar = de + 0.76; o.proxOlhar = de + 3; };
  const em = d.emocao || 'neutro';
  if ((o.em === 'assustado' || o.em === 'surpreso') && em !== o.em) duasVezes(tempo + 0.15);
  o.em = em;
  if (!cenaAtiva() && d.w) {   // so na fase (na cena quem manda e a emocao do roteiro)
    const s = saude[id], vida = s ? s.vida : 100, agarrado = !!(s && s.agarrado);   // quem nunca se machucou ainda nao tem ficha
    const cx = d.x + d.w / 2, z = zumbis.find(q => q.estado !== 'morto' && Math.abs(q.x + q.w / 2 - cx) < 100 && Math.abs(q.y + q.h - d.y - d.h) < 32);
    const susto = (o.vida !== null && vida < o.vida - 3) || (!!z && !o.perto && tempo > o.descanso);
    o.vida = vida; o.perto = !!z; o.atras = !!z && Math.sign(z.x + z.w / 2 - cx) !== Math.sign(d.olha);
    if (susto) { o.descanso = tempo + 6; o.cara = tempo + 0.7; duasVezes(tempo + 0.75); }
    if (o.preso && !agarrado) duasVezes(tempo + 0.3);
    o.preso = agarrado;
  }
  return o;
}
function quadroOlhos(o, tipo) {
  if (!o) return -1;
  if (o.piscas.some(([a, b]) => tempo >= a && tempo < b)) return 0;
  if (tipo !== 'parado') {   // o parado ja pisca no proprio desenho
    if (tempo >= o.proxPisca) { o.piscas = [[tempo, tempo + 0.1]]; o.proxPisca = tempo + 2.5 + Math.random() * 3.5; }
    return -1;
  }
  if (o.olhar !== null && tempo < o.ateOlhar) return o.olhar;
  o.olhar = null;
  if (o.atras && o.proxOlhar > tempo + 2) o.proxOlhar = tempo + 0.4;
  if (tempo >= o.proxOlhar && !dialogo.ativo) {
    o.olhar = o.atras ? 1 : 1 + Math.floor(Math.random() * 3); o.ateOlhar = tempo + 0.7 + Math.random() * 0.6;
    o.proxOlhar = o.ateOlhar + (o.atras ? 1.2 : 4) + Math.random() * 4;
    return o.olhar;
  }
  return -1;
}

// desenha a cara por cima do quadro do corpo. x, y = onde o quadro do corpo foi desenhado na tela
function desenharRosto(c, id, tipo, q, x, y, olha) {
  const R = ROSTOS.personagens[id]; if (!R) return;
  const o = estadoOlhos(id);
  const em = emocaoDe(id) === 'neutro' && o && o.cara > tempo ? 'assustado' : emocaoDe(id);   // o susto passa na cara por um instante
  const boca = bocaDe(id) || bocaAgarrao(id) || bocaAcao(id);   // boca na luta do agarrao (sistemas/zumbis.js)
  const off = (R.quadros[tipo] || [])[q]; if (!off) return;
  const olho = em === 'neutro' && !off[2] ? quadroOlhos(o, tipo) : -1;
  const doi = caraDeDor(id, em, olho === 0 || !!off[2]);   // com dor: a careta entra no lugar (sistemas/sofrer.js)
  if (doi) {
    const cd = (olha < 0 ? espelho : imgs)[id + 'Careta'], X = x + (olha < 0 ? -off[0] : off[0]), Y = y + off[1];
    if (cd) {
      if (doi.olhos !== null) c.drawImage(cd, doi.olhos * QL, 0, QL, QA, X, Y, QL, QA);
      else if (olho >= 0 && (olha < 0 ? espelho : imgs)[id + 'Olhar']) c.drawImage((olha < 0 ? espelho : imgs)[id + 'Olhar'], olho * QL, 0, QL, QA, X, Y, QL, QA);
      const R1 = (olha < 0 ? espelho : imgs)[R.folha];
      if (!boca) c.drawImage(cd, doi.boca * QL, 0, QL, QA, X, Y, QL, QA);
      else if (R1) c.drawImage(R1, (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL, 0, QL, QA, X, Y, QL, QA);
      return;
    }
  }
  if (em === 'neutro' && !boca && olho < 0) return;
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
  const folhaOlho = olho >= 0 && (olha < 0 ? espelho : imgs)[id + 'Olhar'];
  if (folhaOlho) c.drawImage(folhaOlho, olho * QL, 0, QL, QA, x + ox, y + oy, QL, QA);
}
// a mesma cara no retrato da caixa de fala (recorte da cabeca do parado quadro 0)
function desenharRostoRetrato(c, id, sx, sy, w, h, dx) {
  dx = dx || 0;
  const R = ROSTOS.personagens[id]; if (!R || !imgs[R.folha]) return;
  const em = emocaoDe(id), boca = bocaDe(id, true);
  if (em !== 'neutro') c.drawImage(imgs[R.folha], ROSTOS.emocoes.indexOf(em) * 2 * QL + sx, sy, w, h, dx, 0, w, h);
  if (boca) c.drawImage(imgs[R.folha], (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL + sx, sy, w, h, dx, 0, w, h);
}
