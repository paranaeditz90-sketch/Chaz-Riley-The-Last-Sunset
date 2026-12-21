// ACOES: animacao de corpo por cima do sprite que ja existe (nao desenha quadro novo).
// Cada acao dura um tempo e devolve uma POSE: cabeca (cabX, cabY), tronco (tron) e altura do tronco (est: negativo encolhe).
// A pose usa as mesmas 3 fatias do movimento natural (sistemas/movimento.js), entao a cara acompanha a cabeca.
// cabX/tron sao em px "pra frente" (+) ou "pra tras" (-) em relacao a onde a acao veio (dir: -1 ou 1).
// Pra criar uma acao nova: uma linha em ACOES (dur em s e pose(k, t) com k de 0 a 1) e iniciarAcao(quem, 'nome', {dir}).

const sobeDesce = k => Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);   // 0 -> 1 -> 0
const ACOES = {
  // levou arranhao ou pancada: cabeca joga pro lado de la, tronco encolhe um pouco e volta
  golpe: { dur: 0.35, pose: k => ({ cabX: 3 * sobeDesce(k), cabY: 1 * sobeDesce(k), tron: 1 * sobeDesce(k), est: -2 * sobeDesce(k) }) },
  // mordida: a cabeca e jogada de lado e o corpo treme
  mordida: { dur: 0.7, pose: (k, t) => ({ cabX: 4 * sobeDesce(k * 0.8 + 0.1) + (Math.floor(t * 30) % 2 ? 1 : 0) * (1 - k), cabY: 2 * sobeDesce(k), tron: 2 * sobeDesce(k), est: -3 * sobeDesce(k) }) },
};

function iniciarAcao(e, tipo, opts) {
  if (!ACOES[tipo]) return;
  e.acao = Object.assign({ tipo, t: 0, dir: -e.olha }, opts);   // dir = pra onde o corpo e jogado
}
function passoAcao(e, dt) {
  const a = e.acao; if (!a) return;
  a.t += dt;
  if (a.t >= (ACOES[a.tipo] || { dur: 0 }).dur) e.acao = null;
}
// monta a pose no formato que o desenho fatiado entende (null = nada pra fazer)
// afunda: o corpo inteiro desce esse tanto e o que passa do chao e cortado (ajoelhando, sendo derrubado)
function montarPose(e, p) {
  const cab = Math.round(p.cabX || 0), cabY = Math.round(p.cabY || 0), tron = Math.round(p.tron || 0), est = Math.round(p.est || 0);
  const afunda = Math.round(p.afunda || 0);
  if (!cab && !cabY && !tron && !est && !afunda) return null;
  return { afunda, cabX: cab, cabY: cabY - est, tron, est, rabo: [0, 0], corpo: corpoDe(e.id), v: e.acaoCv || (e.acaoCv = {}) };
}
function poseAcao(e) {
  // no chao com zumbi em cima (sistemas/zumbis.js): vai afundando, tenta levantar uma vez e cai
  const s = typeof saude !== 'undefined' ? saude[e.id] : null, g = s && s.morto <= 0 ? s.agarrado : null;
  if (g && g.devorando) {
    const t = g.devorando.t, dura = DADOS.zumbis.agarrao.devorarDura;
    const tentaLevantar = t > dura * 0.45 && t < dura * 0.6;
    const fundo = tentaLevantar ? 2 : Math.min(7, 2 + t / dura * 8), treme = Math.floor(tempo * 22) % 2;
    const base = e.acao ? ACOES[e.acao.tipo].pose(e.acao.t / ACOES[e.acao.tipo].dur, e.acao.t) : {};
    return montarPose(e, { cabX: (base.cabX || 0) * (e.acao ? e.acao.dir : 1) + (treme ? 1 : -1), cabY: (tentaLevantar ? -1 : 1), tron: treme, est: -fundo, afunda: tentaLevantar ? 2 : Math.min(9, t / dura * 12) });
  }
  const a = e.acao; if (!a) return null;
  const d = ACOES[a.tipo], p = d.pose(a.t / d.dur, a.t);
  return montarPose(e, { cabX: (p.cabX || 0) * a.dir, cabY: p.cabY, tron: (p.tron || 0) * a.dir, est: p.est });
}
