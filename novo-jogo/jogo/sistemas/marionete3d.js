// MARIONETE: o corpo e a cara de quem atua numa cutscene do palco, sem folha nova. Cada quadro e montado com os desenhos aprovados (corpo, pose, cara,
// careta, olhar, arma), do jeito que a propria cena de lado desenha, e fica guardado: o mesmo jeito nao e montado duas vezes.
//   const m = marionete3d(P, 'lm', ator);       ator: o de P.ator()
//   m.faz({emo: 'bravo', cabeca: [-2, 1]});     o corpo VAI pra la por molas: recua antes, passa um pouco do ponto e assenta. Cara, pose e olho trocam na hora
//   m.ja({...})                                 o mesmo, sem mola (comeco de plano)
// Jeitos (m.a): emo, boca (sozinha quando ele fala), olhar (0 fecha, 1 tras, 2 baixo, 3 cima), careta ([olhos 0 a 3 | null, boca 4 a 5 | null]), pose ('susto', 'boca', 'maos', 'agachado',
// 'sentada'), anda | corre | pega (quadro), folha ([nome, quadro]: folha de corpo inteiro com cara propria, como lmDor), vira, arma, mira, puxada, extra(dx, dy, f);
// e com mola: cabeca [pra frente, pra baixo], tronco (inclina pra frente), estica (peito: - encolhe), cano (graus pro chao), inclina (o corpo todo tomba pra frente: pixels na altura da cabeca). arma: true (escopeta) ou 'machado', com golpe (segundos do golpe, poseMachado de sistemas/cena6.js). treme: quanto o cano e a cabeca tremem. folego: respiracao por segundo
const MARIO_L = 100, MARIO_A = 80, MOLAS_M = ['cabX', 'cabY', 'tron', 'est', 'cano', 'inc'];
let marioTela = null;
const vivoMario = {};   // o canvas de montagem de cada um (sistemas/movimento.js)
function pintaMarionete(P, id, o) {
  const cv = marioTela || (marioTela = P.tela(MARIO_L, MARIO_A)), g = cv.getContext('2d', { willReadFrequently: true }), antes = [ctx, cena.atores, cena.t, tempo, olhos[id], cena.efeitos, cena.falando, cena.cel, cena.c2]; g.clearRect(0, 0, MARIO_L, MARIO_A); g.imageSmoothingEnabled = false;
  const viv = vivoMario[id] || (vivoMario[id] = novoViv(id)), f = o.vira ? -1 : 1, dy = o.pose ? ((((ATUA[id] || {})[o.pose] || {}).rosto || [[0, 0]])[0][1]) : 0, c = corpoDe(id), corpo = { cabeca: Math.min(c.cabeca + dy, 52), tronco: Math.max(c.tronco, c.cabeca + dy + 5), cauda: null };
  const est = Math.min(4, o.est + Math.max(0, -o.cabY)); if (c.caudaAlta) corpo.caudaAlta = c.caudaAlta;   // cabeca pra cima: quem sobe e o peito, pra nao abrir um vao no pescoco
  viv.inc = 0; viv.lurch = o.tron * f; viv.est = est;
  const a = { id, sprite: id, x: 0, dy: 0, olha: f, anim: o.corre !== undefined ? 'correr' : o.anda !== undefined ? 'andar' : o.pega !== undefined ? 'pegando' : 'parado', tPegar: (o.pega || 0) * 0.1 + 0.01, tParado: 0, quadro: o.corre || o.anda || 0, dist: 0, vel: 0, alvoX: null, emocao: o.emo || 'neutro', arma: o.arma === 'machado' ? 'machado' : !!o.arma, golpe: o.golpe, mirando: !!o.mira, treme: 0, cano: o.cano, bombeou: o.puxada ? false : undefined, pose: o.pose ? { nome: o.pose, t: o.tPose, seg: 0, ate: 0 } : null,
    viv, vivo: { cabX: o.cabX * f, cabY: Math.max(0, o.cabY) - est, tron: o.tron * f, est, rabo: [0, 0], corpo, v: viv, dor: !o.pose }, careta: o.careta, pata: o.pata };
  cena.efeitos = []; cena.falando = null; cena.cel = {}; cena.c2 = null; cena.atores = { [id]: a }; cena.t = 0; tempo = o.t; bocaFixa = o.boca || null; ctx = g;
  olhos[id] = { em: a.emocao, piscas: [], cara: 0, descanso: 0, vida: null, perto: false, preso: false, atras: false, forca: o.olhar !== undefined && o.olhar !== null, olhar: o.olhar === undefined ? null : o.olhar, ateOlhar: 1e12, proxOlhar: 1e12, proxPisca: 1e12 };
  try { comLuzMuda(() => {
    if (o.folha) { const im = (f < 0 ? espelho : imgs)[o.folha[0]]; if (im) g.drawImage(im, o.folha[1] * QL, 0, QL, QA, MARIO_L / 2 - QL / 2, MARIO_A - 4 - 63 + ((DADOS.pesPose || {})[o.folha[0]] || 0), QL, QA); return; }
    const r = desenharAtor(a, MARIO_L / 2, MARIO_A - 4); if (o.extra && r) o.extra(r.dx, r.dy, f, o); }); }
  finally { [ctx, cena.atores, cena.t, tempo, olhos[id], cena.efeitos, cena.falando, cena.cel, cena.c2] = antes; bocaFixa = undefined; }
  const d = g.getImageData(0, 0, MARIO_L, MARIO_A).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) d[i] = 0; if (o.inc) tombaMarionete(d, Math.round(o.inc * f)); return d;   // sem a sombra do 2D: a do palco e outra
}
// o corpo tomba inteiro em cima dos pes: cada linha anda um pouco, em pixel cheio
function tombaMarionete(d, inc) {
  const L = MARIO_L * 4; for (let y = 0; y < MARIO_A; y++) { const n = Math.round(inc * Math.max(0, MARIO_A - 8 - y) / 56) * 4; if (!n) continue; const o = y * L, l = d.slice(o, o + L); for (let i = 0; i < L; i++) { const k = i - n; d[o + i] = k >= 0 && k < L ? l[k] : 0; } }
}
// no fim da cena: larga os quadros montados
function limpaMarionetes(P) { if (P.marios) for (const n of P.marios.values()) delete P.A[n]; P.marios = null; }
function marionete3d(P, id, ator) {
  const guarda = P.marios || (P.marios = new Map()), a = { emo: 'neutro', vira: false, cabeca: [0, 0], tronco: 0, estica: 0, cano: 0, treme: 0, folego: 0.32 }, v = { t: Math.random() * 3, pisca: 1 + Math.random() * 2, tPose: 0, ult: -1 }; for (const k of MOLAS_M) v[k] = v[k + 'V'] = 0;
  const alvo = k => (k === 'cabX' ? a.cabeca[0] : k === 'cabY' ? a.cabeca[1] : k === 'tron' ? a.tronco : k === 'est' ? a.estica : k === 'inc' ? a.inclina || 0 : a.cano), m = { id, a, v, ator };
  m.faz = o => { if (o.pose !== undefined && o.pose !== a.pose) v.tPose = 0; if (o.vira !== undefined && o.vira !== a.vira) { v.cabX = -2.4; v.cabXV = 0; v.tron = -1; } Object.assign(a, o); return m; };   // virou: a cabeca chega atrasada e assenta
  m.ja = o => { m.faz(o); for (const k of MOLAS_M) { v[k] = alvo(k); v[k + 'V'] = 0; } return m; };
  m.limpa = () => { for (const k in a) delete a[k]; Object.assign(a, { emo: 'neutro', vira: false, cabeca: [0, 0], tronco: 0, estica: 0, cano: 0, treme: 0, folego: 0.32 }); return m; };
  m.tranco = (x = 0, y = 0, t = 0) => { v.cabXV += x * 14; v.cabYV += y * 14; v.tronV += t * 12; return m; };   // um soco, um susto, o coice
  m.passo = dt => { v.t += dt; v.tPose += dt; molaPx(v, 'cabX', alvo('cabX'), 120, 13, dt); molaPx(v, 'cabY', alvo('cabY'), 120, 13, dt); molaPx(v, 'tron', alvo('tron'), 90, 13, dt); molaPx(v, 'est', alvo('est'), 110, 14, dt); molaPx(v, 'cano', alvo('cano'), 70, 11, dt); molaPx(v, 'inc', alvo('inc'), 95, 13, dt); if (v.t > v.pisca + 0.12) v.pisca = v.t + 1.6 + Math.random() * 2.6; };
  m.gesto = fala => {
    const T = v.t, n = Math.round, res = Math.sin(T * a.folego * 6.283), tr = a.treme ? Math.sin(T * 41) + Math.sin(T * 67) : 0, piscando = T > v.pisca && a.pisca !== false && !a.careta && (a.olhar === undefined || a.olhar === null) && (a.emo === 'neutro' || a.emo === 'triste' || a.emo === 'bravo');
    const chora = a.emo === 'chorando' || a.emo === 'panico', o = Object.assign({}, a, {
      cabX: n(v.cabX) + (a.treme > 1 && tr > 1.1 ? 1 : 0), cabY: n(v.cabY) + (fala && P.tFala * 3 % 1 < 0.4 ? 1 : 0),   // falando, a cabeca marca o ritmo
      tron: n(v.tron), inc: n(v.inc), golpe: a.golpe === undefined ? undefined : n(a.golpe * 50) / 50, pata: a.pose === 'maos' && a.treme ? (tr > 0.5 ? 1 : tr < -0.5 ? -1 : 0) : 0, est: Math.max(-3, Math.min(3, n(v.est + 0.5 + 0.5 * res))), cano: n((v.cano + (a.treme ? (tr > 0.7 ? 5 : tr < -0.9 ? -5 : 0) : 0)) / 5) * 5,
      boca: a.boca !== undefined ? a.boca : fala ? ['meio', 'aberta', 'meio', null][Math.floor(P.tFala * 9) % 4] : null, olhar: piscando ? 0 : a.olhar, t: chora ? Math.floor(T * 7) % 21 / 7 : 0, tPose: a.pose ? (a.tPose !== undefined ? a.tPose : a.pose === 'susto' ? (v.tPose < 0.09 ? 0.05 : v.tPose < 0.5 ? 0.3 : 0.51 + Math.floor((v.tPose - 0.5) / 0.07) % 2 * 0.07) : Math.floor(v.tPose / 0.14) % 24 * 0.14 + 0.01) : 0 });
    if (a.folha) o.folha = [a.folha[0], typeof a.folha[1] === 'function' ? a.folha[1](v.tPose) : a.folha[1]]; for (const k of ['anda', 'corre', 'pega']) if (typeof a[k] === 'function') o[k] = a[k](v.tPose);
    const ch = [id, o.emo, o.boca, o.olhar, o.careta, o.pose, o.pose ? o.tPose.toFixed(2) : '', o.anda, o.corre, o.pega, o.folha, o.vira ? 1 : 0, o.arma || 0, o.golpe, o.inc, o.mira ? 1 : 0, o.puxada ? 1 : 0, o.arma ? o.cano : 0, o.cabX, o.cabY, o.tron, o.est, o.pata, chora ? o.t.toFixed(1) : 0, o.nome || ''].join('|');   // nome: diz qual e o extra
    let nome = guarda.get(ch); if (!nome) { nome = 'mario' + guarda.size; guarda.set(ch, nome); P.A[nome] = { d: pintaMarionete(P, id, o), w: MARIO_L, h: MARIO_A, fw: MARIO_L, n: 1, pe: 4 }; }
    return [nome, 0, false];
  };
  if (ator) ator.gesto = m.gesto; return m;
}
// de costas: a folha pronta (lmMira, chazCostas...) com a cabeca solta do corpo, pra ela respirar e virar um pouco. dx, dy em pixels; dy so pra baixo
const NUCA3D = { lmBackRun: 40, lmMira: 51, frankieCostas: 43, rilleyCostas: 36, chazCostas: 34, chazMochCostas: 34 };
function costasVivas3d(P, folha, q, dx, dy) {
  dx = Math.max(-2, Math.min(2, Math.round(dx))); dy = Math.max(0, Math.min(3, Math.round(dy))); if (!dx && !dy) return [folha, q, false];
  const nome = folha + '|' + q + '|' + dx + '|' + dy, A = P.A[folha], h = NUCA3D[folha]; if (P.A[nome] || !A) return [nome, 0, false];
  const w = A.fw, d = new Uint8ClampedArray(w * A.h * 4), de = (x, y) => (y * A.w + q * w + x) * 4;
  for (let y = 0; y < A.h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, cx = x - dx, cy = y - dy; let j = -1; if (cy >= 0 && cy < h && cx >= 0 && cx < w) { const k = de(cx, cy); if (A.d[k + 3] > 127) j = k; } if (j < 0 && y >= h) j = de(x, y); if (j >= 0) { d[i] = A.d[j]; d[i + 1] = A.d[j + 1]; d[i + 2] = A.d[j + 2]; d[i + 3] = A.d[j + 3]; } }
  P.A[nome] = { d, w, h: A.h, fw: w, n: 1, pe: A.pe }; return [nome, 0, false];
}
