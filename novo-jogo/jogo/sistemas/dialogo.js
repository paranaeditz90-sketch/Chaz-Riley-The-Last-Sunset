// DIALOGO: conversas com escolhas, marcadores (flags) e o que o jogador ja escolheu.
// O texto das falas fica em dados/dialogos.json; quem fala e a cor, em dados/falantes.json.

const FALANTES = DADOS.falantes;   // quem fala: nome, cor do texto, retrato
const DIALOGOS = DADOS.dialogos;   // conversas (formato explicado no topo de dados/dialogos.json)

const flags = {};
const conversas = {};    // id da conversa -> { vezes, ultimaVez, ultimoNo, terminou }
const escolhasFeitas = [];
const pistasVistas = {};
let dialogo = { ativo: false };

// a dupla de quem esta jogando (dados/personagens.json, campo dupla); sem dupla, o proximo da troca
function parceiro() {
  const d = DEF_PERS[pers[atual].id].dupla;
  return d ? pers.find(p => p.id === d) || null : null;
}
function falanteDe(id) {
  if (id === 'jogador') return pers[atual].id;
  if (id === 'outro') { const o = parceiro(); return (o || pers[(atual + 1) % pers.length]).id; }
  return id;
}
function condOk(c, convId) {
  if (!c) return true;
  const vezes = (conversas[convId] && conversas[convId].vezes) || 0;
  if (c.jogador && pers[atual].id !== c.jogador) return false;
  if (c.flag && !flags[c.flag]) return false;
  if (c.semFlag && flags[c.semFlag]) return false;
  if (c.vezes !== undefined && vezes !== c.vezes) return false;
  if (c.vezesMin !== undefined && vezes < c.vezesMin) return false;
  return true;
}
function resolverProx(p, convId) {
  if (!p) return null;
  if (typeof p === 'string') return p;
  for (const r of p) {
    if (typeof r === 'string') return r;
    if (condOk(r.se, convId)) return r.ir;
  }
  return null;
}
function iniciarConversa(convId, comQuem) {
  const conv = DIALOGOS[convId]; if (!conv) return;
  const no = resolverProx(conv.inicio, convId);
  if (!no) return;
  dialogo = { ativo: true, conversa: convId, com: comQuem, no: null, texto: '', mostrado: 0, acum: 0, opcoes: [], sel: 0, historico: [], emocoesAntes: pers.map(p => [p.id, p.emocao]) };
  evento('conversa_inicio', { conversa: convId, com: comQuem });
  som('fala_abre', { conversa: convId });
  irPara(no);
  uiFala(true);
}
function irPara(noId) {
  const conv = DIALOGOS[dialogo.conversa];
  const no = noId && conv.nos[noId];
  if (!no) { fecharConversa(); return; }
  if (no.marcar) Object.assign(flags, no.marcar);
  dialogo.no = noId;
  dialogo.falante = falanteDe(no.fala);
  // emocao: a de quem fala nessa fala; emocoes: de outros ({jogador|outro|id: emocao}). Volta ao que era quando a conversa fecha.
  if (no.emocao) mudarEmocao(dialogo.falante, no.emocao, 'fala');
  for (const k in no.emocoes || {}) mudarEmocao(falanteDe(k), no.emocoes[k], 'fala');
  dialogo.texto = no.texto;
  dialogo.mostrado = 0; dialogo.acum = 0;
  dialogo.opcoes = (no.escolhas || []).filter(e => condOk(e.se, dialogo.conversa));
  dialogo.sel = 0;
  dialogo.historico.push({ no: noId, falante: dialogo.falante, texto: no.texto });
  uiFalaNo();
  som('fala_nova', { falante: dialogo.falante });
}
function textoCompleto() { return dialogo.mostrado >= dialogo.texto.length; }
function avancarFala() {
  if (!dialogo.ativo) return;
  if (!textoCompleto()) { dialogo.mostrado = dialogo.texto.length; uiFalaTexto(); return; }  // pula a digitacao
  if (dialogo.opcoes.length) return;  // precisa escolher
  if (dialogo.cena) { som('fala_avanca'); cenaAvancouFala(); return; }   // fala de cena: o roteiro segue
  const no = DIALOGOS[dialogo.conversa].nos[dialogo.no];
  som('fala_avanca');
  const prox = resolverProx(no.prox, dialogo.conversa);
  if (prox) irPara(prox); else fecharConversa();
}
function escolher(i) {
  if (!dialogo.ativo || !textoCompleto()) return;
  const op = dialogo.opcoes[i]; if (!op) return;
  if (dialogo.cena) { escolherNaCena(i); return; }   // escolha do roteiro (sistemas/cena5.js)
  if (op.marcar) Object.assign(flags, op.marcar);
  const reg = { t: +tempo.toFixed(2), personagem: pers[atual].nome, conversa: dialogo.conversa, com: dialogo.com, no: dialogo.no,
    pergunta: dialogo.texto, escolha: op.texto, marca: op.marca, opcoes: dialogo.opcoes.map(o => ({ texto: o.texto, marca: o.marca })) };
  escolhasFeitas.push(reg);
  dialogo.historico.push({ escolha: op.texto, marca: op.marca });
  evento('escolheu', { conversa: dialogo.conversa, no: dialogo.no, marca: op.marca, escolha: op.texto });
  som('escolha', { marca: op.marca });
  const prox = resolverProx(op.prox, dialogo.conversa);
  if (prox) irPara(prox); else fecharConversa();
}
function fecharConversa() {
  const c = conversas[dialogo.conversa] || (conversas[dialogo.conversa] = { com: dialogo.com, vezes: 0 });
  c.vezes++; c.ultimaVez = +tempo.toFixed(2); c.ultimoNo = dialogo.no; c.terminou = true;
  evento('conversa_fim', { conversa: dialogo.conversa, com: dialogo.com, ultimoNo: dialogo.no });
  som('fala_fecha');
  const antes = dialogo.emocoesAntes || [];
  dialogo = { ativo: false };
  for (const [id, em] of antes) mudarEmocao(id, em || 'neutro', 'fim_da_conversa');
  uiFala(false);
}
function passoFala(dt) {
  if (!dialogo.ativo || textoCompleto()) return;
  const ch = dialogo.texto[Math.max(0, dialogo.mostrado - 1)] || '';
  let pausa = /[.!?]/.test(ch) ? 0.18 : ch === ',' ? 0.08 : 0;
  // fala de cena: segura um pouco onde entra a rubrica (*Dando uma leve risada*), pra ela ter tempo de aparecer
  if (dialogo.rubricas && dialogo.mostrado > 0 && dialogo.rubricas.some(r => r.pos === dialogo.mostrado)) pausa += 0.55;
  dialogo.acum += dt;
  const porLetra = 1 / 42;
  if (dialogo.acum >= porLetra + pausa) {
    dialogo.acum = 0; dialogo.mostrado++;
    const c2 = dialogo.texto[dialogo.mostrado - 1];
    if (c2 && c2 !== ' ' && dialogo.mostrado % 2 === 0) som('fala_letra', { falante: dialogo.falante });
    uiFalaTexto();
  }
}
