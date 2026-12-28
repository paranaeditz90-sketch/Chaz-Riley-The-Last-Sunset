// A CONVERSA DA MOCHILA (roteiro "Sete minutos", parte 2; "Constroi as duas", LM, 25/12/2026): a Frankie pergunta o que mais tem na mochila, e a escopeta esta la.
// Contar ou mentir. Roda dentro da noite do AP (sistemas/janela3d.js, que passa os ajudantes dela em N) e le as falas de dados/cena4.json, palavra por palavra.
// ATUACAO: ninguem fica com uma cara so. Cada fala tem um quadro pra quem fala e outro pra quem ouve, com antecipacao antes e um tempo depois. Os quadros
// saem dos sprites aprovados (ferramentas/desenhar_mochila.py, assets/mochila). O que ele fez fica em historia.mochila: 'contou', 'mentiu', 'tempo' (nao respondeu)
// ou 'ninguem' (nem abriu a mochila), e volta no grito (passoDoCaminho), na amizade (relacaoDaArma) e na luta (empurraMochilaAp).
const ICONE_CONTAR = 'M9 11h22v14H19l-6 6v-6H9zM13 15h14v2H13zM13 19h10v2H13z', ICONE_MENTIR = 'M9 11h22v14H19l-6 6v-6H9zM14 14l12 8M26 14l-12 8';
const PULA_GRITO = true;   // quem ja contou nao ouve o "PORRA?? LM?" ate o "Pelo menos pra isso." (o LM disse "Ok" em 25/12/2026). false: a conversa volta em todos os caminhos
function respostaMochila(r) {   // vale pro 3D e pro 2D
  if (historia.mochila) return; historia.mochila = r;
  if (r === 'mentiu') mostrarRelacao({ entre: ['lm', 'chaz'], delta: 1 }); else mostrarRelacao({ entre: ['lm', 'frankie'], delta: -1 }); if (r === 'contou') mostrarRelacao({ entre: ['chaz', 'frankie'], delta: -1 });
}
// a primeira vez que a Frankie ve a arma. Mentiu: ela perde 2 em vez do que perderia. Contou: ja doeu na hora, nao doi de novo. Devolve o passo como ele fica, ou null
function relacaoDaArma(p) {
  const m = historia.mochila, primeira = !historia.armaVista; historia.armaVista = true; if (primeira && m === 'mentiu') return Object.assign({}, p, { delta: -2 }); if (primeira && m === 'contou') return null; return p.delta ? p : null;
}

const LACO = { mexe: [5.2, ['mexe0', 'mexe1', 'mexe2', 'mexe3']], corre: [12, ['corre0', 'corre1', 'corre2', 'corre3']] };   // o que roda sozinho: o Chaz mexendo a panela
const quadroMoc = (id, n) => { const i = Math.max(0, DADOS.mochila.nomes[id].indexOf(n)); return [id + 'Moc' + 'AB'[i / 70 | 0], i % 70]; };   // 70 quadros por folha
async function montarMochila3d(P) {
  const M = DADOS.mochila; await P.traz(M.folhas); await P.traz(DADOS.cut8b, ['lmPega']); P.moc = P.moc || { arte: P.tela(160, 90) };
  for (const n of ['lmPega', 'lmDentro']) { const A = P.A[n]; if (A.cv) continue; A.cv = P.tela(A.w, A.h); const g = A.cv.getContext('2d'), I = g.createImageData(A.w, A.h); I.data.set(A.d); g.putImageData(I, 0, 0); }
}

// ---------- de perto: a mochila por dentro, por cima e fechando. PROVISORIO, por codigo: 160 x 90 pontos, como a mao de Rilley ----------
function arteMochila(P, pinta) {   // devolve a funcao pro P.sobre
  const c = P.moc.arte, q = c.getContext('2d'), r = (x, y, w, h, cor) => { q.fillStyle = cor; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  return g => { q.clearRect(0, 0, 160, 90); q.imageSmoothingEnabled = false; pinta(q, r); g.save(); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 480, 270); g.restore(); };
}
const bracoMoc = (P, q, x, y, vira) => { const A = P.A.lmPega; q.save(); if (vira) { q.translate(x * 2, 0); q.scale(-1, 1); } q.drawImage(A.cv, 0, 0, 20, 96, Math.round(x - 20), Math.round(y - 188), 40, 192); q.restore(); };   // a pata termina em (x, y)
function dentroDaMochila(P, V) {   // olhando de dentro pra cima. V.abre 0..1: o ziper; V.x, V.y: a cabeca dele; V.pisca
  return arteMochila(P, (q, r) => {
    const abre = P.cl(V.abre), A = P.A.lmDentro; r(0, 0, 160, 90, '#e9c88e'); for (let i = 0; i < 6; i++) r(0, i * 15, 160, 7, '#f1d6a2'); r(98, 8, 30, 10, '#fff6d8'); r(102, 5, 22, 16, '#fff6d8');   // o teto da cozinha, com a lampada
    q.drawImage(A.cv, ((V.q || 0) * 2 + (V.pisca ? 1 : 0)) * 80, 0, 80, 64, Math.round(-16 + V.x), Math.round(-37 + V.y), 160, 128);
    for (let x = 0; x < 160; x++) {   // o pano por cima, com a boca do ziper aberta ate onde ele correu
      const k = P.cl((abre * 230 - x) / 70), s = Math.sqrt(Math.max(0, 1 - ((x - 80) / 86) ** 2)), h = Math.round(38 * s * k * (2 - k) + Math.sin(x * 0.3) * 1.2 * k), t = 45 - h, b = 45 + h, l = k > 0 ? 1 : 0;
      r(x, 0, 1, t, '#1b110b'); r(x, b, 1, 90 - b, '#1b110b'); if (h > 4) { r(x, t - 5, 1, 4, '#6a3e22'); r(x, b + 1, 1, 5, '#7a4a2a'); r(x, b + 6, 1, 2, '#3a2416'); } if (x % 4 < 2) { r(x, t - 1, 1, 3, l ? '#d8c08a' : '#4a3a28'); r(x, b - 2, 1, 3, l ? '#d8c08a' : '#4a3a28'); } else if (!l) r(x, 44, 1, 2, '#0e0806');
    }
    const luz = abre > 0.55; r(0, 82, 160, 8, '#100a07'); r(116, 66, 26, 24, '#0c0806'); r(118, 64, 22, 4, luz ? '#8f98ac' : '#0c0806'); r(118, 68, 2, 22, luz ? '#4c5a86' : '#0c0806'); r(0, 72, 42, 18, '#0c0806'); r(0, 70, 38, 3, luz ? '#7a5230' : '#0c0806');   // a lata e o pao, de baixo, em silhueta
  });
}
function porCimaDaMochila(P, V) {   // V: lata [x, y] (o fundo dela), pao (0 no lugar, 1 escorregou), cano 0..1 (quanto a luz pega nele), mao [x, y], outra [x, y]
  return arteMochila(P, (q, r) => {
    r(0, 0, 160, 90, '#7a4a2a'); for (let i = 0; i < 40; i++) r(hash(i, 1, 71) * 160, hash(i, 2, 71) * 90, 3, 1, i % 2 ? '#84532f' : '#6f4326');
    for (let y = 6; y < 86; y++) { const s = Math.sqrt(Math.max(0, 1 - ((y - 46) / 40) ** 2)), w = Math.round(74 * s); if (!w) continue; r(80 - w - 5, y, w * 2 + 10, 1, '#93603a'); r(80 - w - 2, y, w * 2 + 4, 1, '#3a2416'); r(80 - w, y, w * 2, 1, y < 24 ? '#100a07' : '#1c120c'); if (y % 4 < 2) { r(80 - w - 3, y, 3, 1, '#d8c08a'); r(80 + w, y, 3, 1, '#d8c08a'); } }
    const k = V.cano, mist = (a, b) => misturar(a, b, k); for (let x = 16; x < 146; x++) { const y = 54 - (x - 80) * 0.14, s = Math.sqrt(Math.max(0, 1 - ((y - 40) / 40) ** 2)); if (Math.abs(x - 80) > 73 * s) continue; const m = Math.round(y);   // o cano, atravessado la no fundo
      r(x, m - 1, 1, 1, '#0a0709'); r(x, m, 1, 2, mist('#1e1519', '#8b93a4')); r(x, m + 2, 1, 3, mist('#1a1214', '#565c6c')); r(x, m + 5, 1, 2, mist('#140d0f', '#2c303c')); r(x, m + 7, 1, 1, '#0a0709'); if (x > 26 && x < 104) { r(x, m + 8, 1, 3, mist('#1a1214', '#484e5e')); r(x, m + 11, 1, 1, '#0a0709'); } if (x > 58 && x < 88) { r(x, m + 8, 1, 6, mist('#1c1210', '#7a4a26')); r(x, m + 14, 1, 1, '#0a0709'); if (x % 5 === 0) r(x, m + 8, 1, 6, mist('#140c0a', '#4e2c14')); } }
    if (V.brilho > 0) { const x = 30 + V.brilho * 90, y = Math.round(54 - (x - 80) * 0.14); r(x, y, 9, 1, '#f2f6ff'); r(x + 3, y + 1, 4, 1, '#c8d2e6'); }
    const px = 82 + V.pao * 30, py = 58 - V.pao * 13; for (let y = -17; y <= 17; y++) { const w = Math.round(41 * Math.sqrt(1 - (y / 17.5) ** 2)); r(px - w - 1, py + y, w * 2 + 2, 1, '#2a160c'); r(px - w, py + y, w * 2, 1, y < -6 ? '#e2ae6a' : y < 3 ? '#cf944f' : y < 6 ? '#e58f9c' : y < 8 ? '#c96a7c' : '#b57a3e'); }   // o pao com mortadela, no plastico
    r(px - 41, py - 1, 82, 1, '#b57a3e'); for (let i = 0; i < 5; i++) { r(px - 26 + i * 12, py - 13 + (i % 2) * 3, 7, 1, '#fff4dc'); r(px - 22 + i * 12, py - 10 + (i % 2) * 3, 3, 1, '#f6dcae'); } r(px + 38, py - 6, 9, 12, '#d8d4cc'); r(px + 40, py - 4, 7, 2, '#ffffff'); r(px + 36, py - 2, 3, 5, '#c84a4a');
    const [lx, ly] = V.lata; if (ly > -4) { r(lx - 15, ly - 33, 30, 34, '#100a15'); r(lx - 14, ly - 32, 28, 32, '#5a6a8a'); r(lx - 14, ly - 27, 28, 21, '#e8ecf4'); r(lx - 14, ly - 23, 28, 12, '#3a5ab0'); r(lx - 6, ly - 25, 12, 15, '#f4f0e4'); r(lx - 4, ly - 22, 8, 9, '#d8dce8'); r(lx - 12, ly - 32, 3, 32, '#c8d0e0'); r(lx + 10, ly - 32, 4, 32, '#3a4666'); r(lx - 13, ly - 35, 26, 4, '#100a15'); r(lx - 12, ly - 34, 24, 3, '#aab4c8'); }
    if (V.tampa > 0) { const ate = Math.round(6 + 78 * V.tampa); for (let y = 2; y < ate; y++) { const w = Math.round(80 * Math.sqrt(Math.max(0, 1 - ((y - 46) / 46) ** 2))); r(80 - w, y, w * 2, 1, y > ate - 3 ? '#3a2416' : y > ate - 7 ? '#a8703f' : (y * 7 % 11) < 1 ? '#7f5230' : '#8a5a34'); if (y === ate - 5) for (let x = 80 - w; x < 80 + w; x += 4) r(x, y, 2, 1, '#d8c08a'); } if (V.tampa > 0.5) { r(64, ate - 26, 32, 14, '#6a3e22'); r(66, ate - 24, 28, 10, '#c9a26a'); r(70, ate - 21, 20, 4, '#8a6a3a'); } }
    if (V.outra) bracoMoc(P, q, V.outra[0], V.outra[1], true); if (V.mao) bracoMoc(P, q, V.mao[0], V.mao[1]);
  });
}
function abaAberta(P, V) {   // no pe do quadro, de costas pra camera: a aba da mochila que ele puxa, e a ponta do cano duplo aparecendo. V.k 0..1; V.brilho 0..1
  return arteMochila(P, (q, r) => {
    const k = V.k, topo = 84 - Math.round(8 * k), pt = Math.round(46 * k); for (let x = -6; x < pt; x++) {   // o cano duplo, em diagonal, com a telha de madeira embaixo
      const y = Math.round(87 - x * 0.6); const L = [['#0a0709', 1], ['#c2cad8', 1], ['#8a92a4', 2], ['#565c6c', 1], ['#14161c', 1], ['#9aa2b4', 1], ['#6c7384', 2], ['#3a3f4c', 1], ['#0a0709', 1]]; let j = y; for (const [c, h] of L) { r(x, j, 1, h, x > pt - 3 && c !== '#0a0709' ? '#0a0709' : c); j += h; } if (x < pt - 20) { r(x, j - 1, 1, 6, x % 5 ? '#7a4a26' : '#4e2c14'); r(x, j + 5, 1, 1, '#0a0709'); }
      if (V.brilho > 0 && Math.abs(x - V.brilho * 46) < 4) { r(x, y + 1, 1, 2, '#f8faff'); r(x, y + 6, 1, 1, '#e4eaf6'); }
    }
    for (let x = 0; x < 62; x++) { const y = topo + Math.round(2 * Math.sin(x * 0.09) + (x > 44 ? (x - 44) * 0.8 : 0)); r(x, y, 1, 90 - y, '#4a2c18'); r(x, y, 1, 2, '#7a4a2a'); r(x, y - 1, 1, 1, '#15100c'); if (x % 4 < 2) r(x, y + 3, 1, 2, '#b49a64'); }
  });
}
function ziperFechando(P, V) {   // V.k 0..1: ate onde fechou. Vista de frente, a pata leva o puxador
  return arteMochila(P, (q, r) => {
    r(0, 0, 160, 90, '#7a4a2a'); r(0, 0, 160, 30, '#93603a'); r(0, 29, 160, 1, '#5a3520'); for (let i = 0; i < 46; i++) r(hash(i, 3, 72) * 160, hash(i, 4, 72) * 90, 3, 1, i % 2 ? '#84532f' : '#6f4326'); r(34, 66, 92, 24, '#6a3e22'); r(34, 66, 92, 2, '#3a2416'); r(72, 72, 16, 8, '#c9a26a'); r(74, 74, 12, 4, '#8a6a3a');
    const zx = 14 + V.k * 190; for (let x = 0; x < 160; x++) { const d = Math.max(0, x - zx), h = Math.round(Math.min(11, d * 0.3)), y = 46; r(x, y - h - 4, 1, 3, '#5a3520'); r(x, y + h + 2, 1, 3, '#5a3520'); if (h > 0) { r(x, y - h, 1, h * 2 + 1, '#120b08'); if (V.cano && x > 30 && h > 5) for (const d of [-5, 1]) { r(x, y + d, 1, 1, '#aab2c4'); r(x, y + d + 1, 1, 2, '#6c7384'); r(x, y + d + 3, 1, 1, '#3a3f4c'); r(x, y + d + 4, 1, 1, '#0a0709'); } } if (x % 4 < 2) { r(x, y - h - 1, 1, 2, '#d8c08a'); r(x, y + h, 1, 2, '#c0a670'); } else if (!h) r(x, y - 1, 1, 3, '#8a7448'); }
    if (V.cano) { const w = 34; for (let x = 84; x < 84 + w * 2; x++) { if (x < zx) continue; const u = (x - 84 - w) / w, h = Math.min(9, Math.round(9 * Math.sqrt(1 - u * u))), a = Math.max(0, Math.min(h, Math.round((x - zx) * 0.3) - 1)); if (a > 0) { r(x, 46 - a, 1, a * 2, '#cf944f'); if (a > 3) r(x, 47, 1, 2, '#e58f9c'); r(x, 46 - a, 1, 1, '#e2ae6a'); } } }   // o pao por cima do cano
    r(zx - 4, 40, 9, 13, '#2a2a30'); r(zx - 3, 41, 7, 11, '#c8ccd6'); r(zx - 1, 52, 4, 12, '#2a2a30'); r(zx, 52, 2, 11, '#e4e8f0'); bracoMoc(P, q, zx + 7, 64 + (V.treme || 0));
  });
}

// ---------- a cena ----------
async function conversaMochila(P, N) {
  const { E, S, info, lm, ri, cz, fr, toca, diz, poeAtor, esta, raiz } = N, { cl, mix, sm } = P, PI = Math.PI, NOMES = DADOS.mochila.nomes; await montarMochila3d(P); evento('mochila_conversa', {});
  // cada um tem um "ato": um quadro parado, uma sequencia [nome, segundos] ou a boca mexendo. Todo quadro parado pisca (P), respira (R) e chega passando do ponto (X)
  const ato = {}, pegaQuadro = (id, fala) => {   // devolve [folha, quadro] (70 por folha), e [folha, quadro, false] pra quem esta de costas
    const a = ato[id], l = NOMES[id === 'chaz' ? 'chazPanela' : id]; let t = info.rel - a.t, n = a.n, s = t; if (a.seq) { n = a.seq[a.seq.length - 1][0]; for (const [q, d] of a.seq) { if (s < d) { n = q; break; } s -= d; } } a.agora = n; const tras = id === 'frankie' && NOMES.frankieAtras.includes(n), L = tras ? NOMES.frankieAtras : l;
    if (LACO[n]) n = LACO[n][1][(info.rel * LACO[n][0] | 0) % LACO[n][1].length];
    else if (a.fala && fala) n = a.fala[[1, 2, 1, 0][(P.T * 9 | 0) % 4]]; else if (!info.para) { const v = info.rel + a.sorte, tenta = q => { if (L.includes(n + q)) n += q; }; if (s < 0.1 && t > 0.02) tenta('X'); else if (v % 2.9 < 0.12) tenta('P'); else if (v % 1.7 > 0.95) tenta('R'); }   // chega passando do ponto e assenta; depois respira e pisca
    return tras ? ['frankieAtras', L.indexOf(n), false] : id === 'chaz' ? ['chazPanela', Math.max(0, L.indexOf(n)), false] : quadroMoc(id, n);
  };
  const faz = (id, n, o = {}) => { const seq = Array.isArray(n) ? n : null; ato[id] = Object.assign({ n: seq ? '' : n, seq, dura: seq ? seq.reduce((s, q) => s + q[1], 0) : 0, t: info.rel, sorte: ato[id] ? ato[id].sorte : Math.random() * 2.7 }, o); };
  const guarda = [lm, fr, cz].map(a => [a, a.gesto]); info.rel = info.rel || 0; info.moc = true;
  lm.gesto = fala => (ato.lm ? [...pegaQuadro('lm', fala), false] : null); cz.gesto = fala => pegaQuadro('chaz', fala);
  fr.gesto = fala => { if (fr.vel > 0.12 || fr.sai || !ato.frankie) return guarda[1][1](fala); const q = pegaQuadro('frankie', fala); return q.length > 2 ? q : [...q, true]; }; faz('chaz', 'mexe');
  const LUG = { moc: [6.75, -0.04], lm: [6.2, 0.02], fr: [8.12, 0.06], cz: JN.fogao }, arruma = () => { S.mochilaEm = LUG.moc; poeAtor(lm, ...LUG.lm, PI / 2); poeAtor(fr, ...LUG.fr, -PI / 2); poeAtor(cz, ...LUG.cz, 0); E.pose = null; lm.oculto = fr.oculto = cz.oculto = false; fr.frente = cz.frente = 0.4; ri.oculto = false; poeAtor(ri, 4.3, JN.rilley[1], 0, JN.sofa + 0.16); };
  const quieto = () => { P.sobre = null; N.mao(null); P.desfoca = 0; }, sobre = f => { N.mao(f); P.sobre = f; }, corta = (de, ate, seg) => { P.corta(P.olhaPara(...de)); if (ate) P.camera(P.olhaPara(...ate), seg); };
  const LADO = [7.17, 1.12, -2.5, 7.15, 0.88, 0.3], LADO2 = [7.15, 1.06, -2.2, 7.13, 0.88, 0.3], CARA = [7.14, 0.98, -1.05, 8.1, 1.06, 0.06], CARA2 = [7.26, 0.99, -0.92, 8.1, 1.08, 0.06], FOGAO = [7.72, 1.42, -0.95, 7.2, 1.16, 1.1], FOGAO2 = [7.66, 1.4, -0.72, 7.2, 1.17, 1.1];
  arruma(); lm.oculto = fr.oculto = cz.oculto = true; info.lataChao = [6.98, -0.3];

  // 1. de dentro da mochila, olhando pra cima: o ziper corre, entra a luz, ele aparece e procura
  const V = { abre: 0, x: 0, y: 26, pisca: false }; P.desfoca = 0; sobre(dentroDaMochila(P, V)); toca('mochila', 0.9, 0.85);
  await P.plano(2.3, (k, t) => { V.abre = sm((t - 0.15) / 0.7); V.y = Math.round(26 * (1 - sm((t - 0.35) / 0.5)) + (t > 1.45 ? 3 * sm((t - 1.45) / 0.15) : 0)); V.x = Math.round(t < 1.0 ? 0 : t < 1.38 ? mix(0, -9, sm((t - 1.0) / 0.12)) : t < 1.85 ? mix(-9, 6, sm((t - 1.38) / 0.16)) : 3); if (t > 1.0 && t < 1.7) V.y += t < 1.38 ? 1 : 2; V.q = t > 1.85 ? 1 : 0; V.pisca = V.q === 0 && ((t > 0.98 && t < 1.08) || (t > 1.4 && t < 1.49)); });
  // 2. bem de perto: a lata sai do quadro, a luz pega no cano que estava embaixo dela, e a pata que voltava pro pao para no ar. A pergunta cai ai, e ele puxa o pao por cima
  const B = { lata: [66, 52], pao: 0, cano: 0, brilho: 0, mao: [66, -6], outra: null }; sobre(porCimaDaMochila(P, B)); let pegou = 0;
  await P.plano(2.3, (k, t) => {
    if (t < 0.36) B.mao = [66, mix(-10, 30, sm(t / 0.3))]; else if (t < 0.92) { if (!pegou) { pegou = 1; toca('lata_pega', 0.7); P.trem = 0.4; } const a = sm((t - 0.36) / 0.12) * 3, s = sm((t - 0.48) / 0.36) ** 1.5; B.lata = [66 - 12 * s, 52 + a - 78 * s]; B.mao = [66 - 12 * s, 30 + a - 78 * s]; }   // aperta, puxa e leva embora
    else { const d = sm((t - 0.95) / 0.22), e = sm((t - 1.2) / 0.3), v = sm((t - 1.56) / 0.12), s = sm((t - 1.72) / 0.2); if (e > 0 && pegou === 1) { pegou = 2; toca('pano', 0.5, 0.8); } B.pao = e; B.mao = [mix(92, 78, d) + 30 * e - 4 * s, mix(-12, 46, d) - 13 * e - 5 * v - 7 * s]; }   // volta, empurra o pao pro lado, ve o cano, freia e recua
    B.cano = cl((t - 1.24) / 0.3); B.brilho = t > 1.5 && t < 2.0 ? (t - 1.5) / 0.5 : 0;
  });
  await diz('mocPergunta', { seg: 1.6, fn: (k, t) => { const s = sm((t - 0.55) / 0.16), v = sm((t - 0.8) / 0.34), tr = t < 0.55 ? [0, 1, 1, 0, -1][(t * 11 | 0) % 5] : 0; B.mao = [104 + tr + 4 * s - 30 * v, 21 + (t > 0.2 && t < 0.5 ? 1 : 0) + 12 * s + 13 * v + (t > 1.14 ? Math.round(Math.sin((t - 1.14) * 7)) : 0)]; B.pao = 1 - v; B.cano = 1 - v * 0.7; B.brilho = t < 0.45 ? 1 - t / 0.45 : 0; if (t > 0.8 && pegou === 2) { pegou = 3; toca('pano', 0.8, 1.1); } } });
  // 3. a Frankie de frente, esperando: ela espia, levanta os olhos pra ele, pende a cabeca
  quieto(); arruma(); lm.oculto = true; faz('frankie', [['espia', 0.35], ['espia2', 0.3], ['perg0', 0.4], ['pende', 9]]); corta(CARA, CARA2, 2.2); await P.plano(1.65);
  // e o quadro de lado: os tres. A escolha acontece aqui, com ele de pata na mochila
  // 21:44. Se a Frankie e a segunda pessoa, o celular toca bem aqui, na frente dela (sistemas/ligacao3d.js)
  let lig = null; if (segundaConversa('frankie')) {
    lig = await tocaLigacao(P, N, { reage: k => faz('frankie', k === 'toca' ? [['susto2', 0.3], ['perg0', 0.5], ['chazO', 9]] : k === 'atendeu' ? [['chazO', 0.25], ['espia', 0.6], ['espia2', 9]] : [['pende', 9]]) });
    if (lig === 'atendeu') { await P.plano(0.5); faz('frankie', [['espia2', 0.2], ['espia2P', 0.12], ['morre1', 0.5], ['ombro2', 9]]); await P.plano(1.0); lm.oculto = false; const g0 = lm.gesto; let foi = 0; ato.frankie = null; fr.gesto = null; fr.frenteA = 0; fr.rota = [[7.5, 0.82, 1.5]]; lm.gesto = () => foi ? ['lmFoneCostas', costasLm3d(lm, true, P.T), false] : atoLig(P, 'ouve', false, 0); corta([4.55, 1.35, -0.95, 6.75, 0.95, -0.05], [4.7, 1.34, -0.9, 6.95, 0.95, -0.1], 2.4); await P.plano(0.4); foi = 1; await P.plano(0.6, (k, t, dt) => { P.vai(lm, 8.0, -0.42, 1.5, dt); }); lm.gesto = g0; }
    else { faz('frankie', 'atende', { fala: ['atende', 'atende0', 'atende1'] }); await diz('ligAtendeF', { seg: 1.4 }); lm.oculto = false; fr.oculto = true; corta([7.0, 0.86, -1.1, 6.37, 0.76, 0.05], [6.93, 0.86, -1.0, 6.36, 0.76, 0.05], 2.2); faz('lm', [['mexe0', 0.4], ['engole', 0.25]]); await P.plano(0.55); faz('lm', 'conta', { fala: ['conta', 'conta0', 'conta1'] }); await diz('ligDepois', { seg: 1.35 }); N.parou(); fr.oculto = false; faz('frankie', [['atende', 0.3], ['espia', 0.5], ['pende', 9]]); }
  }
  if (lig !== 'atendeu') { faz('lm', [['mexe0', 0.3], ['ouve', 0.35], ['olha', 9]]); lm.oculto = false; corta(LADO, LADO2, 9); await P.plano(1.1);
  evento('cena_escolha', { cena: esta.id, id: 'mochila', opcoes: ['Contar', 'Mentir'], segundos: JN.escolha }); P.volume('amb_apartamento', 0.45, 0.3); toca('decide_abre'); raiz.classList.add('perto');
    // o mundo nao para (LM, 26/12/2026: "Faz os dois"): ela olha a mochila, olha ele, procura o Chaz; ele engole e quase abre a boca; a colher do Chaz vai parando
    faz('frankie', [['pende', 1.0], ['espia', 0.75], ['pende', 0.7], ['perg0', 0.55], ['espia2', 0.8], ['chazO', 0.8], ['pende2', 0.45], ['atende', 9]]); faz('lm', [['olha', 0.9], ['mexe0', 0.4], ['engole', 0.35], ['olha', 0.9], ['ouve', 0.8], ['mexe1', 0.35], ['engole', 0.3], ['olha', 9]]); faz('chaz', [['mexe', 2.3], ['para', 0.35], ['ergue', 0.6], ['ergue2', 0.5], ['quina', 0.8], ['ergue2', 0.25], ['para', 0.2], ['mexe', 9]]);
  } const cam0 = Object.assign({}, P.cam), cam1 = P.olhaPara(7.15, 0.98, -2.02, 7.13, 0.86, 0.3), chega = s => P.corta({ x: mix(cam0.x, cam1.x, s), y: mix(cam0.y, cam1.y, s), z: mix(cam0.z, cam1.z, s), yaw: mix(cam0.yaw, cam1.yaw, s), pit: mix(cam0.pit, cam1.pit, s), rol: 0 }); const r = lig === 'atendeu' ? 'ligou' : P.decidiu = await P.decide([{ id: 'contou', texto: 'CONTAR', icone: ICONE_CONTAR }, { id: 'mentiu', texto: 'MENTIR', icone: ICONE_MENTIR }], JN.escolha, k => chega(sm(k))); raiz.classList.remove('perto');
  if (r !== 'ligou') { faz('chaz', 'mexe'); P.volume('amb_apartamento', 1, 0.6); escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: 'lm', conversa: 'cena:' + esta.id, com: 'frankie', no: 'mochila', pergunta: '', escolha: r, marca: r, opcoes: [] }); evento('cena_escolheu', { cena: esta.id, id: 'mochila', escolha: r }); }

  if (r === 'ligou') respostaMochila('tempo');   // foi atender a mae: ela fica sem resposta
  else if (r === 'contou') {
    // por cima do ombro dela: ele engole seco e levanta o pao com mortadela. No "e uma escopeta" o olho dele desce, e a orelha dela levanta
    poeAtor(fr, 8.17, -0.12, -PI / 2); fr.frente = 0; faz('frankie', 'costas'); corta([7.97, 1.12, -1.72, 6.97, 0.86, 0.1], [7.83, 1.08, -1.55, 6.91, 0.84, 0.1], 3.8); faz('lm', [['engole', 0.3], ['olha', 0.25], ['paoS', 0.1], ['paoM', 0.09], ['pao', 9]]); await P.plano(0.8); faz('lm', 'pao', { fala: ['pao', 'pao0', 'pao1'] });
    await diz('mocConta', { seg: 3.1, fn: (k, t) => { if (t > 1.35 && ato.lm.n === 'pao') faz('lm', [['paoM', 0.09], ['paoS', 0.1], ['engole', 9]]); if (t > 1.8 && ato.lm.seq) faz('lm', 'conta', { fala: ['conta', 'conta0', 'conta1'] }); if (t > 2.1 && ato.frankie.n === 'costas') faz('frankie', [['ouve0', 0.1], ['ouviu', 0.16], ['ouviu2', 0.12], ['ouviu', 9]]); } });
    // o rosto dela, do riso ate o riso acabar. A camera nao sai dali: a aba da mochila abre no pe do quadro, o cano aparece, e o olho dela cai nele
    ri.oculto = false; poeAtor(fr, ...LUG.fr, -PI / 2); fr.frente = 0.4; lm.oculto = true; corta(CARA, CARA2, 4.2); faz('frankie', [['pende', 0.25], ['solta', 0.22], ['ri0', 0.14], ['ri1', 0.12], ['ri0', 0.12], ['ri1', 0.12], ['ri2', 0.14], ['ri1', 0.12], ['ri0', 0.13], ['ri2', 0.14], ['ri1', 0.2], ['rifim', 0.45], ['morre0', 0.45], ['ve', 0.3], ['susto', 0.55], ['susto2', 0.5], ['morre1', 9]]); let z = 0, rir = 0; const ABA = { k: 0, brilho: 0 };
    await P.plano(4.75, (k, t) => { if (t > 0.45 && t < 1.7 && t - rir > 0.24) { rir = t; toca('voz_frankie', 0.28, 1.5 + Math.random() * 0.25); } if (!z && t > 1.55) { z = 1; toca('mochila', 0.8, 0.9); sobre(abaAberta(P, ABA)); } if (z) { ABA.k = sm((t - 1.6) / 0.35) + 0.08 * Math.sin(cl((t - 1.9) / 0.3) * PI); ABA.brilho = t > 2.1 && t < 2.6 ? (t - 2.1) / 0.5 : 0; } }); quieto();
    // ele: o olho na mochila, engole, levanta no "minha mae", e o ombro cai antes do "Defesa pessoal". O Chaz continua no fogao, atras
    lm.oculto = false; fr.oculto = true; corta([7.11, 0.86, -1.22, 6.37, 0.74, 0.05], [6.97, 0.85, -1.05, 6.35, 0.75, 0.05], 3.6); faz('lm', [['mexe0', 0.35], ['engole', 0.35]]); await P.plano(0.65); faz('lm', 'mexe0', { fala: ['mexe0', 'mae0', 'mae1'] });
    await diz('mocMinha', { seg: 3.1, fn: (k, t) => { if (t > 0.55 && ato.lm.n === 'mexe0') faz('lm', 'mae', { fala: ['mae', 'mae2', 'mae3'] }); if (t > 1.5 && ato.lm.n === 'mae') faz('lm', [['ombros', 0.2], ['ombros2', 0.25]]); if (t > 1.95 && ato.lm.seq) faz('lm', 'defesa', { fala: ['defesa', 'defesa0', 'defesa1'] }); } });
    // ela procura o Chaz: o olho primeiro, a cabeca depois. As costas dele: a colher para, a cabeca sobe, e ele mexe mais rapido
    lm.oculto = true; fr.oculto = false; corta(CARA2); faz('frankie', [['morre1', 0.25], ['chazP', 0.1], ['chaz', 9]]); sobre(abaAberta(P, ABA)); ABA.brilho = 0; await P.plano(1.05, (k, t) => { ABA.k = 1 - sm((t - 0.1) / 0.4); if (t > 0.6 && P.sobre) quieto(); });
    fr.oculto = true; faz('chaz', [['mexe', 0.45], ['ergue', 0.14], ['ergue2', 0.12], ['para', 0.4], ['corre', 9]]); corta(FOGAO, FOGAO2, 2.2); await P.plano(2.0, (k, t) => { P.trem = t > 1.15 && (t * 6 | 0) % 2 ? 0.12 : 0; });
    // volta nela: os bracos fecham, o olho cai no "De novo."; ela fecha o olho, recolhe o corpo e vira as costas dentro do quadro. A orelha chega depois
    fr.oculto = false; faz('chaz', 'mexe'); corta([7.12, 0.98, -0.92, 7.98, 1.05, 0.06], [7.2, 0.98, -0.8, 7.98, 1.05, 0.06], 5); faz('frankie', [['chaz', 0.3], ['cruza', 0.45], ['fere', 0.2]]); await P.plano(0.9); faz('frankie', 'fere', { fala: ['fere', 'fere0', 'fere1'] });
    await diz('mocSabia', { seg: 3.0, fn: (k, t) => { if (t > 1.62 && ato.frankie.n === 'fere') faz('frankie', 'cruza', { fala: ['cruza', 'denovo0', 'denovo1'] }); } }); respostaMochila('contou');
    faz('frankie', [['junta0', 0.24], ['junta1', 0.2], ['junta2', 0.14], ['fina', 0.08], ['quarto', 0.1], ['quase', 0.09], ['costasX', 0.12], ['costasV', 0.14], ['costas', 0.12], ['baixa', 0.4], ['baixaR', 0.13], ['baixa', 0.12], ['baixaR', 0.15], ['baixa', 9]]); await P.plano(2.0, (k, t) => { if (t > 0.55 && t < 0.62) toca('pano', 0.25, 1.2); });
    // de lado: ela vai embora. Ele fica com a mochila aberta
    faz('lm', [['olha', 0.9], ['ombros', 0.2], ['ombros2', 9]]); lm.oculto = false; corta(LADO2, [7.1, 1.02, -2.0, 7.05, 0.85, 0.3], 1.2); ato.frankie = null; fr.frenteA = 0; fr.rota = [[8.0, 0.66, 1.0]]; await P.plano(0.95);
    corta([6.86, 0.74, -1.3, 6.42, 0.62, 0.0], [6.8, 0.75, -1.14, 6.42, 0.64, 0.0], 2.2); faz('lm', [['ombros2', 0.35], ['engole', 0.3], ['fecha0', 0.35], ['fecha1', 0.45], ['ombros', 0.25], ['ombros2', 9]]); let f = 0; await P.plano(1.9, (k, t) => { if (!f && t > 0.65) { f = 1; toca('mochila', 0.6, 1.15); } });
  } else if (r === 'mentiu') {
    // ele tampa a mochila com o braco. "Blusa." A Frankie olha pra mochila, nao pra ele
    const D = { lata: [0, -99], pao: 0.1, cano: 0.6, brilho: 0, mao: [80, 4], outra: null, tampa: 0 }; sobre(porCimaDaMochila(P, D)); let bateu = 0; await P.plano(0.75, (k, t) => { const s = sm((t - 0.14) / 0.22) ** 1.6; D.tampa = s - 0.06 * Math.sin(cl((t - 0.36) / 0.16) * PI); D.mao = [80, 6 + 74 * D.tampa - (t < 0.14 ? 4 * Math.sin(t / 0.14 * PI) : 0)]; if (s >= 1 && !bateu) { bateu = 1; toca('pano', 1, 0.7); P.trem = 0.8; } }); quieto();
    corta(LADO2, [7.05, 1.0, -1.6, 7.0, 0.88, 0.3], 3); faz('lm', 'tampa'); await P.plano(0.35); faz('lm', 'tampa', { fala: ['tampa', 'blusa0', 'blusa1'] }); await diz('mocBlusa', { seg: 1.15 }); faz('frankie', [['pende', 0.2], ['espia', 9]]); await P.plano(0.55);
    // as costas do Chaz: a colher para, a orelha levanta, e a cabeca balanca na fala, sem virar. No "nao trusse", o rosto do LM
    fr.oculto = lm.oculto = true; faz('chaz', [['mexe', 0.3], ['ergue', 0.14], ['ergue2', 0.12], ['para', 9]]); corta(FOGAO, FOGAO2, 2.6); await P.plano(0.6); faz('chaz', 'para', { fala: ['fala0', 'fala1', 'fala2'] }); let virou = false;
    await diz('mocUe', { seg: 2.5, fn: (k, t) => { if (t > 1.25 && !virou) { virou = true; lm.oculto = false; cz.oculto = true; faz('lm', [['fuzO', 0.12], ['vira', 0.6], ['fuzila', 9]]); corta([6.95, 0.86, -0.75, 6.42, 0.78, 0.03], [6.87, 0.86, -0.6, 6.42, 0.79, 0.03], 2); } } }); await P.plano(0.35);
    // ele, inteiro: olha a mochila por cima do ombro, pisca, olha pro LM, entende. "...Ah. A outra."
    lm.oculto = true; cz.oculto = false; faz('chaz', [['para', 0.25], ['ergue', 0.12], ['quina', 0.07], ['quina2', 0.08], ['olhaP', 0.08], ['olhaB', 0.55], ['olhaP', 0.1], ['olhaL', 0.5], ['entende', 0.3], ['entende2', 9]]); corta([7.5, 1.3, -0.62, 6.98, 1.2, 1.02], [7.38, 1.29, -0.42, 6.96, 1.2, 1.02], 4.4); toca('pano', 0.4, 1.1); await P.plano(2.0); faz('chaz', 'ah', { fala: ['ah', 'ah0', 'ah1'] });
    await diz('mocOutra', { seg: 2.4, fn: (k, t) => { if (t > 0.9 && ato.chaz.n === 'ah') faz('chaz', 'olhaP'); if (t > 1.05 && ato.chaz.n === 'olhaP') faz('chaz', 'outra', { fala: ['outra', 'outra0', 'outra1'] }); } }); faz('chaz', [['engoleC', 0.14], ['olhaP', 0.12], ['olhaB', 9]]); await P.plano(0.4); respostaMochila('mentiu');
    // a Frankie, de um pro outro, ate dar de ombros
    fr.oculto = false; corta(CARA, CARA2, 2.4); faz('frankie', [['espia', 0.45], ['espiaP', 0.12], ['chaz', 9]]); await P.plano(1.1); lm.oculto = false; corta([7.5, 1.02, -1.7, 7.62, 0.9, 0.1], [7.46, 1.02, -1.6, 7.62, 0.9, 0.1], 2); faz('frankie', [['pende2', 0.3], ['ombro', 0.6], ['ombro2', 9]]); faz('lm', [['olha', 0.5], ['tampa', 9]]); await P.plano(1.35);
    // tres cortes mudos: o olho dele, o do Chaz, o ziper
    fr.oculto = cz.oculto = true; lm.oculto = false; faz('lm', [['fuzB', 0.55], ['fuzO', 0.14], ['alivio', 9]]); corta([6.87, 0.86, -0.56, 6.55, 0.8, 0.02], [6.85, 0.86, -0.42, 6.54, 0.8, 0.02], 1.4); await P.plano(1.2);
    lm.oculto = true; cz.oculto = false; faz('chaz', [['olhaL', 0.45], ['olhaP', 0.12], ['olhaB', 0.35], ['quina2', 0.07], ['quina', 0.07], ['para', 9]]); corta([7.24, 1.28, -0.36, 6.94, 1.24, 1.02], [7.22, 1.27, -0.2, 6.94, 1.24, 1.02], 1.4); await P.plano(1.2);
    const F = { k: 0.05, cano: true }; sobre(ziperFechando(P, F)); toca('mochila', 1, 1.1); await P.plano(1.2, (k, t) => { F.k = mix(0.05, 1, sm((t - 0.15) / 0.6)); }); quieto();
  } else {   // o tempo acabou: ele fecha o ziper e levanta a lata. Ela nao insiste
    P.camera(P.olhaPara(7.25, 1.05, -2.15, 7.21, 0.86, 0.3), 4); faz('lm', [['engole', 0.45], ['fecha0', 0.3], ['fecha1', 0.45], ['mexe1', 0.14], ['mexe2', 0.2], ['lata', 9]]); let z = 0; await P.plano(1.95, (k, t) => { if (t > 1.54 && info.lataChao) { info.lataChao = null; toca('lata_pega', 0.6); } if (!z && t > 0.7) { z = 1; toca('mochila', 0.8, 1.15); } });
    faz('frankie', [['pendeP', 0.12], ['espia', 0.35], ['ombro', 9]]); await P.plano(1.0); respostaMochila('tempo'); ato.frankie = null; fr.frenteA = 0; fr.rota = [[8.28, 0.72, 1.3]]; await P.plano(1.1);
  }
  P.cala(); quieto(); info.moc = false; if (r !== 'ligou') info.lataChao = null; S.mochilaEm = null; for (const [a, g] of guarda) { a.gesto = g; a.oculto = false; a.rota = []; a.vel = 0; } if (r !== 'ligou') info.leite = Math.max(1, info.leite);   // foi atender: a lata ficou no chao, do lado da mochila
}
// ele nem abriu a mochila: a Frankie olha pra ela, olha pra ele, e desiste
async function desisteMochila(P, N) {
  const { lm, fr, poeAtor } = N, g = fr.gesto; poeAtor(fr, 7.25, 0.35, -Math.PI / 2); fr.frente = 0.4; lm.oculto = true; let n = 'espia'; fr.gesto = () => [...quadroMoc('frankie', n), true]; P.corta(P.olhaPara(6.3, 1.0, -1.5, 6.98, 0.84, 0.5)); P.camera(P.olhaPara(6.38, 1.0, -1.38, 6.98, 0.84, 0.5), 2.2);
  await P.plano(2.0, (k, t) => { n = t < 0.7 ? 'espia' : t < 0.8 ? 'espiaP' : t < 1.35 ? 'pende' : 'ombro'; }); mostrarRelacao({ entre: ['lm', 'frankie'], delta: -1 }); fr.gesto = g; lm.oculto = false;
}
// a chaleira: na pia, ou no fogo soltando vapor se o LM pos a agua do cafe
function chaleiraAp(P, t, jogou) {   // jogou: a agua ja foi (na luta)
  const U = P.PXU; if (!P.A.apChaleira) { const c = P.tela(16, 14), g = c.getContext('2d'), r = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); }; r(4, 0, 8, 1, '#15101c'); r(3, 1, 1, 4, '#15101c'); r(12, 1, 1, 4, '#15101c'); r(6, 3, 4, 2, '#15101c'); r(3, 5, 10, 8, '#15101c'); r(4, 5, 8, 7, '#3f6f63'); r(4, 5, 8, 2, '#5c9585'); r(5, 6, 1, 5, '#9ccabb'); r(10, 7, 2, 5, '#2c5148'); r(13, 5, 2, 2, '#15101c'); r(12, 7, 3, 3, '#3f6f63'); r(14, 4, 2, 2, '#5c9585'); r(3, 13, 10, 1, '#15101c'); P.folha('apChaleira', c); const v = P.tela(9, 9), h = v.getContext('2d'); h.fillStyle = '#d6dce4'; for (const [x, y, w, a] of [[2, 1, 5, 1], [1, 2, 7, 5], [2, 7, 5, 1]]) h.fillRect(x, y, w, a); P.folha('apVapor', v); }
  if (P.cam.z > KA.z1) return; const X = KA.p; if (!historia.agua) { P.poe('apChaleira', 0, X(306), X(28), 1.5, 14 * U, { sombra: 0 }); return; }
  if (jogou) { P.poe('apChaleira', 0, X(292), X(28), 1.42, 14 * U, { sombra: 0 }); return; }
  P.poe('apChaleira', 0, X(265), X(29), 1.5, 14 * U, { sombra: 0 }); P.brilho(X(265), X(29) + 0.02, 1.42, 0.22, [0.25, 0.45, 1], 0.7); for (let i = 0; i < 4; i++) { const k = (t * 0.55 + i / 4) % 1; P.poe('apVapor', 0, X(270) + Math.sin(k * 5 + i) * 0.05 + k * 0.08, X(29) + 0.2 + k * 0.62, 1.48, (4 + k * 7) * U, { sombra: 0, alfa: 0.55 * (1 - k), brilha: 0 }); }
}
// o banquinho do Chaz: sem ele a pata nao chega na panela. Ele sobe quando chega no fogao
const BANCO_AP = 9;
function bancoAp(P, cz) {
  if (!P.A.apBanco) { const c = P.tela(26, 9), g = c.getContext('2d'), r = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); }; r(0, 0, 26, 4, '#15101c'); r(1, 1, 24, 2, '#b98a54'); r(1, 1, 24, 1, '#d6a96c'); for (const x of [3, 19]) { r(x, 4, 4, 5, '#15101c'); r(x + 1, 4, 2, 4, '#8a5f36'); } r(7, 5, 12, 2, '#15101c'); r(7, 5, 12, 1, '#8a5f36'); P.folha('apBanco', c); }
  const [x, z] = JN.fogao, alt = BANCO_AP * P.PXU, d = Math.hypot(cz.x - x, cz.z - z), sobe = d < 0.16 ? alt : 0; cz.y = (cz.y || 0) + (sobe - (cz.y || 0)) * 0.35; if (Math.abs(cz.y - sobe) < 0.01) cz.y = sobe;
  if (P.cam.z < KA.z1) P.poe('apBanco', 0, x, 0, z + 0.03, alt, { sombra: 0.34 });
}
