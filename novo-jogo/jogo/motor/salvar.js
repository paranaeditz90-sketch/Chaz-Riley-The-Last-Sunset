// SALVAR: o progresso da historia por capitulo, as tentativas contra chefe e quem morreu no hardcore.
// Grava na hora no aparelho (localStorage) e, quando o jogo esta aberto como pagina do Claude, tambem no banco dela, um
// documento por pessoa. O banco pode demorar ou nao existir: o jogo nunca espera por ele. Regras: nada vai pro banco antes de
// uma leitura dele responder; uma escrita por vez; so quando muda; entre o aparelho e o banco vale o mais novo, parte por parte
// (historia e chefes); da arvore (o que ja foi visto) vale a soma dos dois. O que vem guardado e conferido campo por campo antes de usar.
const SALVO_CHAVE = 'chazRileySalvo', SALVO_VERSAO = 1;
const CHEFES_SALVOS = Object.keys(DADOS.chefes || {}).filter(k => k !== 'partes');
const DIFS = Object.keys(DADOS.zumbis.dificuldades);
const NOMES_DIF = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil', hardcore: 'Hardcore' };
const inteiro = (v, de, ate) => Number.isInteger(v) && v >= de && v <= ate;
const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const horaBoa = v => typeof v === 'number' && isFinite(v) && v > 0 && v < 1e14 ? v : 0;

// ---------- conferir o que veio de fora ----------
function limparMortos(l) { const ids = ['chaz', 'rilley', 'frankie', 'lm']; return Array.isArray(l) ? ids.filter(id => l.includes(id)) : []; }
function limparHistoria(h) {
  if (!objeto(h) || !horaBoa(h.quando) || !DIFS.includes(h.dif)) return null;
  if (h.cena === 'sitio9') h = Object.assign({}, h, { cena: 'cinema9' });   // salvo de antes de 23/12/2026: a Cena 9 antiga saiu da historia
  const cap = CAPITULOS.find(c => c.cenas.includes(h.cena)); if (!cap) return null;
  const e = objeto(h.estado) ? h.estado : {}, H = objeto(e.historia) ? e.historia : {}, R = objeto(e.relacoes) ? e.relacoes : {}, rel = {};
  const um = (v, l) => l.includes(v) ? v : null;
  for (const k of Object.keys(R).slice(0, 20)) if (/^[a-z]{2,10}\+[a-z]{2,10}$/.test(k) && objeto(R[k]) && inteiro(R[k].amizade, 0, 10)) rel[k] = { amizade: R[k].amizade };
  return { quando: h.quando, cena: h.cena, dif: h.dif, caminho: limparCaminho(h.caminho) || caminhoAte(h.cena, H), estado: { relacoes: rel, historia: {
    balas: inteiro(H.balas, 0, 6) ? H.balas : null, foto: um(H.foto, ['guardar', 'mostrar', 'jogar']), galoes: inteiro(H.galoes, 0, 20) ? H.galoes : null,
    quem: um(H.quem, ['lm', 'chaz', 'rilley', 'frankie']) || 'lm', protagonista: um(H.protagonista, ['lm', 'chaz', 'rilley', 'frankie']) || 'lm', frentista: um(H.frentista, ['puxou', 'tomou', 'deixou', 'travou']), machucado: inteiro(H.machucado, 0, 6) ? H.machucado : 0, urso: um(H.urso, ['morto', 'vivo']), janela: um(H.janela, ['deu', 'ficou', 'tempo', 'ninguem']), mochila: um(H.mochila, ['contou', 'mentiu', 'tempo', 'ninguem']), ligacao: um(H.ligacao, ['atendeu', 'deixou', 'tempo']), sacola: um(H.sacola, ['conferiu', 'jurou']), onibus: um(H.onibus, ['primeiro', 'passou']), porta: um(H.porta, ['perguntou', 'deixou']), brigadeiro: H.brigadeiro === true, barrou: H.barrou === true, agua: H.agua === true, armaVista: H.armaVista === true, compras: Array.isArray(H.compras) ? Object.keys(ITENS_MERC).filter(k => H.compras.includes(k)).slice(0, 2) : null, mortos: limparMortos(H.mortos) } } };
}
function limparChefes(c) {
  if (!objeto(c) || !horaBoa(c.quando)) return null;
  const r = { quando: c.quando };
  for (const k of CHEFES_SALVOS) { const x = objeto(c[k]) ? c[k] : {}; r[k] = { usadas: inteiro(x.usadas, 0, 99) ? x.usadas : 0, mortos: limparMortos(x.mortos), venceu: DIFS.filter(d => Array.isArray(x.venceu) && x.venceu.includes(d)) }; }
  return r;
}
function limparArvore(a) { return objeto(a) && horaBoa(a.quando) ? { quando: a.quando, vistos: limparNos(a.vistos) } : null; }
function limparSalvo(s) { return objeto(s) && s.v === SALVO_VERSAO ? { v: SALVO_VERSAO, historia: limparHistoria(s.historia), chefes: limparChefes(s.chefes), arvore: limparArvore(s.arvore) } : null; }

// ---------- no aparelho ----------
let salvo = { v: SALVO_VERSAO, historia: null, chefes: null, arvore: null };
try { salvo = limparSalvo(JSON.parse(window.localStorage.getItem(SALVO_CHAVE) || 'null')) || salvo; } catch (e) {}
function gravarNoAparelho() { try { window.localStorage.setItem(SALVO_CHAVE, JSON.stringify(salvo)); return true; } catch (e) { return false; } }
function gravar(parte) {   // parte: 'historia', 'chefes' ou 'arvore'
  salvo[parte].quando = Math.max(Date.now(), (salvo[parte].quando || 0) + 1);
  const ok = gravarNoAparelho(); banco.sujo = true; mandarProBanco(); if (typeof menuSalvo === 'function') menuSalvo();
  evento('salvou', { parte, noAparelho: ok });
}

// ---------- no banco da pagina ----------
const banco = { doc: null, leu: false, sujo: false, mandando: false, erro: '', falhas: 0 };
const maisNovo = (a, b) => !b ? a : !a || b.quando > a.quando ? b : a;
const somaArvore = (a, b) => !a || !b ? a || b : { quando: Math.max(a.quando, b.quando), vistos: limparNos(a.vistos.concat(b.vistos)) };
async function ligarBanco() {
  try {
    const usar = window.claude && typeof window.claude.use === 'function' ? n => window.claude.use(n) : null; if (!usar) return;
    const db = await usar('db'), user = await usar('user'); if (!db || !user) return;
    const uid = await user.id(); if (typeof uid !== 'string' || !uid) return;
    const doc = db.doc('data/users/' + uid + '/jogo'), snap = await doc.get();
    const la = snap && snap.exists ? limparSalvo(snap.data()) : null;
    banco.doc = doc; banco.leu = true; banco.erro = '';
    const antes = JSON.stringify(salvo);
    if (la) { for (const p of ['historia', 'chefes']) salvo[p] = maisNovo(salvo[p], la[p]); salvo.arvore = somaArvore(salvo.arvore, la.arvore); }
    if (JSON.stringify(salvo) !== antes) { gravarNoAparelho(); evento('salvo_do_banco', {}); }
    const igual = la && ['historia', 'chefes'].every(p => ((salvo[p] || {}).quando || 0) === ((la[p] || {}).quando || 0)) && ((salvo.arvore || {}).vistos || []).length === ((la.arvore || {}).vistos || []).length;
    banco.sujo = !igual && !!(salvo.historia || salvo.chefes || salvo.arvore);   // comeco vazio nunca vai pra la
    if (typeof menuSalvo === 'function') menuSalvo();
    mandarProBanco();
  } catch (e) { banco.erro = String(e && e.message || e); if (++banco.falhas < 5) setTimeout(ligarBanco, 15000 * banco.falhas); }
}
async function mandarProBanco() {
  if (!banco.leu || banco.mandando || !banco.sujo) return;
  banco.mandando = true;
  try { while (banco.sujo) { banco.sujo = false; await banco.doc.set(JSON.parse(JSON.stringify(salvo))); banco.erro = ''; banco.falhas = 0; } }
  catch (e) { banco.sujo = true; banco.erro = String(e && e.message || e); if (++banco.falhas < 6) setTimeout(mandarProBanco, 8000 * banco.falhas); }
  banco.mandando = false;
}
ligarBanco();

// ---------- a historia ----------
const daOrdem = id => { const n = noDaCena(id), k = PARTE_DA_HISTORIA[id] || id; return !ORDEM_HISTORIA.includes(k) && n && n.cena ? PARTE_DA_HISTORIA[n.cena] || n.cena : k; };   // a cena da ordem a que este pedaco pertence (a rua em 3D e a rua)
const capituloDe = cena_ => CAPITULOS.findIndex(c => c.cenas.includes(daOrdem(cena_)));
// o jogo grava nos pontos do capitulo (comeco do antes, do durante e do depois): o ultimo ponto antes desta cena, ou ela mesma
function pontoDe(id) { const i = ORDEM_HISTORIA.indexOf(daOrdem(id)); let p = null; if (i >= 0) for (const c of CAPITULOS) for (const q of c.pontos) if (ORDEM_HISTORIA.indexOf(q) <= i) p = q; return p; }
const temHistoriaSalva = () => !!salvo.historia;
function marcarCapitulo(id) {   // chamado quando uma cena da historia comeca (sistemas/cena.js)
  if (!naHistoria) return;
  if (noDaCena(id)) marcarNo(noDaCena(id).id);   // a arvore (sistemas/capitulo.js)
  const c = pontoDe(id); if (!c || c === pontoAtual) return;
  pontoAtual = c;
  salvo.historia = { quando: salvo.historia ? salvo.historia.quando : 0, cena: daOrdem(id), dif: dificuldade, caminho: JSON.parse(JSON.stringify(caminho)), estado: JSON.parse(JSON.stringify({ historia, relacoes })) };
  gravar('historia');
}
let pontoAtual = null;
function zerarHistoria() {
  Object.assign(historia, { balas: null, foto: null, galoes: null, quem: 'lm', protagonista: 'lm', frentista: null, machucado: 0, urso: null, compras: null, janela: null, mochila: null, ligacao: null, sacola: null, onibus: null, porta: null, brigadeiro: false, barrou: false, agua: false, armaVista: false }); historia.mortos.length = 0;
  for (const o of [relacoes, relFotos]) for (const k in o) delete o[k];
  pontoAtual = null; zerarCaminho();
}
function continuarHistoria() {
  const s = salvo.historia; if (!s) return false;
  sairMissao(); if (cena.ativa) sairDaCena(false); zerarHistoria(); mudarDificuldade(s.dif);
  const E = JSON.parse(JSON.stringify(s.estado)), mortos = E.historia.mortos; delete E.historia.mortos;
  Object.assign(historia, E.historia); vestirPapel(historia.protagonista || 'lm'); historia.mortos.push(...mortos); relFotos[s.cena] = JSON.stringify(E.relacoes);
  zerarCaminho(s.caminho); naHistoria = true; pontoAtual = pontoDe(s.cena); fecharInicio(); palcoDoJogo(); return comecarCena(s.cena);
}
function resumoSalvo() { const s = salvo.historia; if (!s) return ''; const c = capituloDe(s.cena), q = s.estado.historia.protagonista; return q && q !== 'lm' ? NOME_GENTE[q] + ' · Cap. ' + (c + 1) : 'Cap. ' + (c + 1) + ' · ' + NOMES_DIF[s.dif]; }

// ---------- chefes: tentativas e quem nao volta ----------
function chefeSalvo(k) { if (!salvo.chefes) salvo.chefes = { quando: 0 }; return salvo.chefes[k] || (salvo.chefes[k] = { usadas: 0, mortos: [], venceu: [] }); }
const maxTentativas = (k, d) => (DADOS.chefes[k].tentativas || {})[d] || 0;
function tentativasDe(k, d) { const max = maxTentativas(k, d); return { usadas: max ? chefeSalvo(k).usadas : 0, max }; }
function registrarTentativa(k, d) {
  const s = chefeSalvo(k), max = maxTentativas(k, d), plano = { tentativa: 1, mortos: [], aviso: '' };
  if (max) { if (s.usadas >= max) { s.usadas = 0; plano.aviso = 'Acabaram as tentativas: começo do capítulo'; } s.usadas++; plano.tentativa = s.usadas; }
  if (d === 'hardcore') { if (pers.every(p => s.mortos.includes(p.id))) s.mortos = []; plano.mortos = s.mortos.slice(); if (plano.mortos.length) plano.aviso = 'Quem morreu não volta'; }
  if (max || d === 'hardcore') gravar('chefes');
  return plano;
}
function registrarMorte(k, id, d) { if (d !== 'hardcore') return; const s = chefeSalvo(k); if (s.mortos.includes(id)) return; s.mortos.push(id); gravar('chefes'); }
function voltarAoComecoDoCapitulo(k) { chefeSalvo(k).usadas = 0; gravar('chefes'); }
function acabarCorrida(k) { chefeSalvo(k).mortos = []; gravar('chefes'); }
function guardarVitoria(k, d) { const s = chefeSalvo(k); if (maxTentativas(k, d)) s.usadas = 0; if (d === 'hardcore') s.mortos = []; if (!s.venceu.includes(d)) s.venceu.push(d); gravar('chefes'); }
function estadoSalvo() { return { historia: salvo.historia && { capitulo: capituloDe(salvo.historia.cena) + 1, cena: salvo.historia.cena, dificuldade: salvo.historia.dif }, chefes: salvo.chefes, banco: { ligado: banco.leu, pendente: banco.sujo || banco.mandando, erro: banco.erro } }; }
