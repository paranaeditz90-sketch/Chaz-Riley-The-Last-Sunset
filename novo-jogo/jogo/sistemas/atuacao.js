// ATUACAO: o corpo dos personagens nas cenas de historia (susto, patas na boca, a pata tremendo, agachado, sentada, o abraco).
// As poses sao folhas desenhadas (ferramentas/desenhar_atuacao.py): o corpo com a cara neutra, e por cima vai a cara de sempre
// (emocao, boca falando, lagrima: sistemas/rostos.js), que segue a cabeca de cada quadro. Tudo aqui e encenacao: nao mexe em fala.
//
// Passos do roteiro (dados/cena*.json):
//   {"acao": "pose", "quem": "frankie" | ["chaz", "rilley"] | "todos", "pose": "boca", "seg": 2}   seg: quanto dura (sem seg: ate andar ou outra pose)
//   {"acao": "pose", "quem": "frankie"}                       volta a ficar de pe
//   {"acao": "recuar", "quem": "chaz", "ate": 200}            da uns passos pra tras sem virar as costas
//   {"acao": "olhos", "quem": "lm", "para": "baixo", "seg": 0.6}   tras, baixo, cima ou fecha: so o olho mexe
//   {"acao": "esperar", "seg": 2, "foco": "frankie"}          no silencio a camera mostra alguem (sistemas/direcao.js); foco pode ser uma
//                                                             lista [["frankie", 1.2], ["lm", 1]]: corta de um rosto pro outro
// Numa fala: "pose": "susto" (de quem fala) e "poses": {"rilley": "susto"} (dos outros).

const ATUA = (DADOS.atuacao || {}).personagens || {};
// a cara acha a cabeca destes quadros do mesmo jeito que nas outras folhas: [dx, dy, pisca, inclinacao]
for (const id in ATUA) if (ROSTOS.personagens[id]) {
  const lista = ROSTOS.personagens[id].quadros.pose = [];
  for (const nome in ATUA[id]) ATUA[id][nome].rosto.forEach((r, k) => { lista[ATUA[id][nome].i + k] = [r[0], r[1], 0, r[2]]; });
}
const temPose = a => !!(a.pose && a.recuo == null && !a.sentado && !a.oculto && ATUA[a.sprite || a.id] && ATUA[a.sprite || a.id][a.pose.nome] && imgs[a.id + 'Atuacao']);

function porPose(id, nome, seg) {
  const a = cena.atores[id]; if (!a) return;
  if (!nome) { a.pose = null; return; }
  if (!ATUA[id] || !ATUA[id][nome] || a.sentado || a.controlado) return;   // sem essa pose (ou sentado, ou na mao do jogador): fica como esta
  if (a.pose && a.pose.nome === nome) { a.pose.seg = seg || 0; if (nome !== 'susto') { a.pose.ate = a.pose.t + (seg || 0); return; } }
  a.pose = { nome, t: 0, seg: seg || 0, ate: seg || 0 }; a.fixo = null; a.alvoX = null; a.anim = 'parado'; a.tParado = 0;
}
// que quadro da folha vai agora
function quadroPose(a) {
  const P = ATUA[a.sprite || a.id][a.pose.nome], t = a.pose.t, n = P.rosto.length;
  let k = 0;
  if (a.pose.nome === 'susto') k = t < 0.09 ? 0 : t < 0.5 ? 1 : 2 + Math.floor((t - 0.5) / (t < 1.6 ? 0.07 : 0.16)) % 2;   // o tranco, encolhe, e fica tremendo
  else if (a.pose.nome === 'boca') k = (solucando(a.id) ? 2 : 0) + Math.floor(t / 0.14) % 2;
  else if (a.pose.nome === 'maos') k = Math.floor(t / 0.075) % n;
  else if (a.pose.nome === 'agachado') k = Math.floor(t / 0.55) % n;
  else k = Math.floor(t / 0.24) % n;
  return P.i + Math.min(n - 1, k);
}
// no tranco do susto o olho fecha com forca
const olhoApertado = id => { const a = cenaAtiva() && cena.atores[id]; return !!(a && a.pose && a.pose.nome === 'susto' && a.pose.t < 0.5 && temPose(a)); };

function acaoAtuacao(p) {
  const a = p.acao;
  if (a === 'pose') {
    for (const id of p.quem === 'todos' ? presentes().map(q => q.id) : [].concat(p.quem || [])) porPose(id, p.pose, p.seg);
    if (p.pose) evento('cena_pose', { quem: p.quem, pose: p.pose });
    proximoPasso(); return true;
  }
  if (a === 'recuar') { const q = cena.atores[p.quem]; if (q && !q.sentado) { q.recuo = p.ate; q.pose = null; } proximoPasso(); return true; }
  if (a === 'olhos') { olharCena(p.quem, p.para, p.seg); proximoPasso(); return true; }
  return false;
}
// quem sai abalado de um momento pesado continua com a cara e anda mais devagar quando o jogador volta a mandar nele
const abalado = a => ['triste', 'chorando', 'panico'].includes(a.emocao);
const OLHO = { fecha: 0, tras: 1, baixo: 2, cima: 3 };
function olharCena(id, para, seg) {
  const o = estadoOlhos(id); if (!o || OLHO[para] === undefined) return;
  o.olhar = OLHO[para]; o.ateOlhar = tempo + (seg || 0.6); o.proxOlhar = o.ateOlhar + 2;
}
function posesDaFala(p) {
  if (p.pose !== undefined) porPose(p.fala, p.pose, p.segPose);
  for (const id in p.poses || {}) porPose(id, p.poses[id]);
  // o olho mostra o pensamento: numa fala que e so silencio, quem esta quieto baixa o olho e pisca antes de voltar
  if (/^[\s.…]+$/.test(p.texto || '') && emocaoDe(p.fala) === 'neutro') {
    const o = estadoOlhos(p.fala); if (!o) return;
    o.olhar = 2; o.ateOlhar = tempo + 0.85; o.proxOlhar = tempo + 3; o.piscas = [[tempo + 0.85, tempo + 0.95], [tempo + 1.7, tempo + 1.8]];
  }
}
function passoAtuacao(dt) {
  for (const id in cena.atores) {
    const a = cena.atores[id];
    if (a.pose) {
      a.pose.t += dt;
      if ((a.pose.ate && a.pose.t >= a.pose.ate) || a.alvoX !== null || a.controlado || a.sentado || a.oculto) a.pose = null;
    }
    if (a.recuo !== undefined && a.recuo !== null) {   // passos pra tras, mais curtos, sem virar
      const d = a.recuo - a.x, anda = Math.min(Math.abs(d), 40 * dt);
      if (a.alvoX !== null || a.controlado || Math.abs(d) < 0.2) { a.recuo = null; a.anim = a.alvoX !== null ? a.anim : 'parado'; continue; }
      a.x += Math.sign(d) * anda; a.anim = 'andar'; a.tParado = 0; a.dist += anda;
      while (a.dist >= FIS.pxPorQuadro) { a.dist -= FIS.pxPorQuadro; a.quadro = (a.quadro + 7) % 8; if (a.quadro === 1 || a.quadro === 5) som('passo', { personagem: id }); }
    }
  }
}
// depois do tiro da escada a arma treme na mao dele (a.treme)
function tremorDaArma(a, ang) {
  const t = a.treme ? Math.sin(cena.t * 41) + Math.sin(cena.t * 67) : 0;
  return { ang: ang + (a.cano || 0) + (t > 0.7 ? 5 : t < -0.9 ? -5 : 0), coice: t > 1.2 ? 1 : 0, bombeou: a.bombeou };   // cano: quanto ele aponta pro chao; bombeou false: a telha puxada (fotosDoAtor, sistemas/escada3d.js)
}
// em quem a camera fica no silencio: "foco" do passo de esperar
function focoDaCena() {
  const p = cena.def && cena.def.passos[cena.i]; if (!p || p.acao !== 'esperar' || !p.foco) return null;
  if (!Array.isArray(p.foco)) return p.foco;
  let t = cena.tPasso; for (const [id, seg] of p.foco) { if (t < seg) return id; t -= seg; }
  return p.foco[p.foco.length - 1][0];
}
// a arma abaixada na pata de perto, na pose de olhar a propria mao; os bracos que passam na frente da cara
function frenteDaPose(a, dx, dy, q) {
  const f = a.olha < 0 ? -1 : 1;
  if (a.pose.nome === 'maos' && a.arma === true) {
    const treme = Math.floor(a.pose.t / 0.075) % 4 === 1 ? 1 : 0, X = x => f > 0 ? dx + x : dx + QL - 1 - x;
    desenharArte(ctx, 'escopeta', X(27), dy + 52 + treme, f, 15, null);
  }
  const img = (f < 0 ? espelho : imgs)[a.id + 'AtuacaoFrente'];
  if (img) ctx.drawImage(img, q * QL, 0, QL, QA, dx, dy, QL, QA);
}

// ---------- o abraco do Chaz e do LM (Cena 2) ----------
const ABRACO_SEG = 2.3;
function quadroAbraco(t) { return t < 0.2 ? 0 : t < 0.42 ? 1 : 2 + Math.floor((t - 0.42) / 0.19) % 4; }
function abracando(a) { const B = cena.c2 && cena.c2.abraco; return B && (a.id === B.a || a.id === B.b) && imgs.abracoChazLm ? B : null; }
function desenharAbraco(a, sx, yPe) {
  const B = cena.c2.abraco, A = cena.atores[B.a], outro = cena.atores[B.b];
  if (a !== A) return;   // os dois sao um desenho so: quem desenha e o primeiro
  const meio = fino(sx + (outro.x - A.x) / 2), f = A.olha < 0 ? -1 : 1;
  sombraPe(meio, yPe, 40, 0.3);
  ctx.drawImage((f < 0 ? espelho : imgs).abracoChazLm, quadroAbraco(B.t) * LQ, 0, LQ, QA, meio - LQ / 2, yPe - 62, LQ, QA);
  const M = (DADOS.atuacao.abraco || [])[quadroAbraco(B.t)];   // a mochila continua nas costas do LM
  if (M && outro.mochila) { const x = meio - LQ / 2 + (f > 0 ? M[0] : LQ - QL - M[0]); desenharMochila(x, yPe - 62 + M[1], -f); }
  for (const e of cena.efeitos) if (e.tipo === 'coracao' && e.quem === A.id && e.t < 1.5) { ctx.globalAlpha = 1 - e.t / 1.5; desenharCoracao(meio - 3, yPe - 70 - Math.round(e.t * 12), '#ff6a8a'); ctx.globalAlpha = 1; }
}
