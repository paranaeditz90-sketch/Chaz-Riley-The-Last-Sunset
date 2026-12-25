// ROSTOS: emocao na cara (feliz, triste, bravo, assustado, surpreso, panico, chorando) e boca mexendo quando o personagem fala.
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
let bocaFixa;   // so enquanto fotosDoAtor() (sistemas/escada3d.js) monta uma folha: a boca que ela pediu, ou null
function bocaDe(id, retrato) {
  if (bocaFixa !== undefined) return bocaFixa;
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
  if ((o.em === 'assustado' || o.em === 'surpreso' || o.em === 'panico') && em !== o.em) duasVezes(tempo + 0.15);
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
  if (tipo === 'pose' && o.olhar !== null && tempo < o.ateOlhar) return o.olhar;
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

// panico nao pisca e o olho fica PARADO (iris tremendo parece vesgo): o queixo bate, a cabeca inteira treme e o suor escorre. Chorando: chora de olho aberto e fecha o olho no soluco.
const faseDe = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 97; return h / 97; };   // cada um no seu tempo
function solucando(id) { return (tempo / 3 + faseDe(id)) % 1 > 0.66; }
// o arrepio do panico: a cabeca toda vai 1 px pro lado e volta, em rajadas que nao se repetem iguais. 0 ou 1
function tremorPanico(id) {
  if (emocaoDe(id) !== 'panico') return 0;
  const f = faseDe(id) * 6.28, forte = Math.sin(tempo * 2.3 + f) + Math.sin(tempo * 3.7 + f * 2) > -0.55;
  return forte ? Math.floor(tempo / 0.075 + f) % 2 : 0;
}
// a gota de suor frio: nasce na testa, cresce, escorre pela tempora do lado de ca e pinga do queixo. X, Y = canto do quadro da cara
const GOTA = [[0, 0, 1], [0, 1, 1], [-1, 2, 3], [-1, 3, 3], [0, 4, 1]];
const suorEm = id => (tempo / 2.1 + faseDe(id)) % 1.25;
function suorFrio(c, id, X, Y, olha, ang) {
  const S = (ROSTOS.personagens[id] || {}).suor, t = suorEm(id); if (!S || t >= 1) return;
  const [x, de, ate] = S, cx = X + (olha < 0 ? QL - 1 - x : x), k = Math.max(0, (t - 0.22) / 0.78), y = Y + tortoEm(id, x, ang) + de + Math.floor(k * k * (ate - de)), n = t < 0.1 ? 2 : t < 0.2 ? 1 : 0;
  c.globalAlpha = t > 0.9 ? (1 - t) * 10 : 1;
  for (const [a, b, l] of GOTA.slice(n)) px(c, cx + a, y + b, l, 1, '#6ebeff');
  px(c, cx - (olha < 0 ? 0 : 1), y + 3, 1, 1, '#def4ff'); px(c, cx, y + 2, 1, 1, '#def4ff');
  c.globalAlpha = 1;
}
// que coluna da folha mostra a emocao neste instante. pisca = o terceiro numero de dados/rostos.json
function colunaEmocao(id, em, pisca) {
  const ie = ROSTOS.emocoes.indexOf(em);
  if (em === 'panico') return ie * 2 + (tremorPanico(id) ? 1 : 0);
  if (em === 'chorando') return ie * 2 + (pisca || solucando(id) ? 1 : 0);
  // quadro de piscar (feliz nao pisca): 1 = meio fechado (Chaz e LM: olho original), 2 = fechado (Rilley e Frankie, depois das bocas)
  return em === 'feliz' || !pisca ? ie * 2 : pisca === 2 ? ROSTOS.emocoes.length * 2 + ROSTOS.bocas.length + ie : ie * 2 + 1;
}
// a gota correndo pela lagrima desenhada, e pingando do queixo. X, Y = canto do quadro da cara
function lagrimasCorrendo(c, id, X, Y, olha, ang) {
  const L = (ROSTOS.personagens[id] || {}).lagrimas; if (!L) return;
  L.forEach(([x, de, ate], i) => {
    const t = (tempo / 0.9 + faseDe(id) + i * 0.45) % 1, col = olha < 0 ? QL - 1 - x : x, larga = i ? 1 : 2, y0 = Y + tortoEm(id, x, ang);
    if (t < 0.62) px(c, X + (olha < 0 ? col - larga + 1 : col), y0 + de + Math.floor(t / 0.62 * (ate - de)), larga, 2, '#ffffff');
    else { c.globalAlpha = 1 - (t - 0.62) / 0.38; px(c, X + col, y0 + ate + 1 + Math.round((t - 0.62) * (t - 0.62) * 90), 1, 2, '#bfe4ff'); c.globalAlpha = 1; }
  });
}
// cabeca inclinada (poses de sistemas/atuacao.js): cada coluna desce ou sobe pixels inteiros, igual o desenho da cabeca (desenhar_quedas.py, inclina)
const PESCOCO = { chaz: 26, rilley: 26, frankie: 27, lm: 28 }, folhasTortas = {};
const tortoEm = (id, x, ang) => ang ? Math.round((x - (PESCOCO[id] || 26)) * Math.tan(ang * Math.PI / 180)) : 0;
function folhaDaCara(id, nome, olha, ang) {
  const img = (olha < 0 ? espelho : imgs)[nome]; if (!img || !ang) return img;
  const k = nome + (olha < 0 ? '<' : '>') + ang; if (folhasTortas[k]) return folhasTortas[k];
  const cv = novoCanvas(img.width, QA), g = cv.getContext('2d');
  for (let i = 0; i < img.width / QL; i++) for (let x = 0; x < QL; x++) g.drawImage(img, i * QL + x, 0, 1, QA, i * QL + x, tortoEm(id, olha < 0 ? QL - 1 - x : x, ang), 1, QA);
  return (folhasTortas[k] = cv);
}

// desenha a cara por cima do quadro do corpo. x, y = onde o quadro do corpo foi desenhado na tela
function desenharRosto(c, id, tipo, q, x, y, olha) {
  const R = ROSTOS.personagens[id]; if (!R) return;
  const o = estadoOlhos(id);
  const em = emocaoDe(id) === 'neutro' && o && o.cara > tempo ? 'assustado' : emocaoDe(id);   // o susto passa na cara por um instante
  const boca = bocaDe(id) || bocaAgarrao(id) || bocaAcao(id);   // boca na luta do agarrao (sistemas/zumbis.js)
  const off = (R.quadros[tipo] || [])[q]; if (!off) return;
  const ang = off[3] || 0, folha = nome => folhaDaCara(id, nome, olha, ang);
  if (tipo === 'pose' && olhoApertado(id)) {   // o tranco do susto: os dois olhos apertados (coluna 2 das caretas)
    const cd = folha(id + 'Careta'); if (cd) { c.drawImage(cd, 2 * QL, 0, QL, QA, x + (olha < 0 ? -off[0] : off[0]), y + off[1], QL, QA); return; }
  }
  const olho = o && o.forca ? o.olhar : em === 'neutro' && !off[2] ? quadroOlhos(o, tipo) : -1;   // forca: quem atua no palco manda no olho (sistemas/marionete3d.js)
  const at = cenaAtiva() && cena.atores[id], doi = at && at.careta ? { olhos: at.careta[0], boca: at.careta[1] } : caraDeDor(id, em, olho === 0 || !!off[2]);   // com dor: a careta entra no lugar (sistemas/sofrer.js)
  if (doi) {
    const cd = folha(id + 'Careta'), X = x + (olha < 0 ? -off[0] : off[0]), Y = y + off[1];
    if (cd) {
      if (at && at.careta && doi.olhos === null && em !== 'neutro' && folha(R.folha)) c.drawImage(folha(R.folha), colunaEmocao(id, em, 0) * QL, 0, QL, QA, X, Y, QL, QA);   // so a boca e da careta: o olho e a sobrancelha sao da emocao
      if (doi.olhos !== null) c.drawImage(cd, doi.olhos * QL, 0, QL, QA, X, Y, QL, QA);
      else if (olho >= 0 && folha(id + 'Olhar')) c.drawImage(folha(id + 'Olhar'), olho * QL, 0, QL, QA, X, Y, QL, QA);
      const R1 = folha(R.folha);
      if (!boca) { if (doi.boca !== null) c.drawImage(cd, doi.boca * QL, 0, QL, QA, X, Y, QL, QA); }
      else if (R1) c.drawImage(R1, (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL, 0, QL, QA, X, Y, QL, QA);
      return;
    }
  }
  if (em === 'neutro' && !boca && olho < 0) return;
  const img = folha(R.folha); if (!img) return;
  const ox = olha < 0 ? -off[0] : off[0], oy = off[1];
  if (em !== 'neutro') c.drawImage(img, colunaEmocao(id, em, off[2]) * QL, 0, QL, QA, x + ox, y + oy, QL, QA);
  if (em === 'chorando') lagrimasCorrendo(c, id, x + ox, y + oy, olha, ang);
  if (em === 'panico') suorFrio(c, id, x + ox, y + oy, olha, ang);
  if (boca && !(em === 'panico' && boca === 'aberta')) c.drawImage(img, (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL, 0, QL, QA, x + ox, y + oy, QL, QA);   // no panico a boca ja esta aberta
  const folhaOlho = olho >= 0 && folha(id + 'Olhar');
  if (folhaOlho) c.drawImage(folhaOlho, olho * QL, 0, QL, QA, x + ox, y + oy, QL, QA);
}
// a mesma cara no retrato da caixa de fala (recorte da cabeca do parado quadro 0)
function desenharRostoRetrato(c, id, sx, sy, w, h, dx) {
  dx = dx || 0;
  const R = ROSTOS.personagens[id]; if (!R || !imgs[R.folha]) return;
  const em = emocaoDe(id), boca = bocaDe(id, true);
  if (em !== 'neutro') c.drawImage(imgs[R.folha], colunaEmocao(id, em, 0) * QL + sx, sy, w, h, dx, 0, w, h);
  if (em === 'panico') suorFrio(c, id, dx - sx, -sy, 1, 0);
  if (boca && !(em === 'panico' && boca === 'aberta')) c.drawImage(imgs[R.folha], (ROSTOS.emocoes.length * 2 + ROSTOS.bocas.indexOf(boca)) * QL + sx, sy, w, h, dx, 0, w, h);
}
