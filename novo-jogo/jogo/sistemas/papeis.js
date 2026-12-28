// PAPEIS: quem chega da roca. O LM: "A historia e a mesma, muda o personagem" (26/12/2026). As cenas continuam escritas por PAPEL ('lm' = quem vem da
// roca e joga; 'chaz', 'rilley', 'frankie' = quem mora no predio). Escolheu Rilley: Rilley veste o papel 'lm' inteiro, e o LM fica no lugar de Rilley.
// Nada na cena muda de nome por dentro: aqui trocam as folhas, as cores, as vozes, as medidas do corpo e o nome escrito nas falas.
// As poses que so um deles tinha vem de assets/papeis (ferramentas/papel_costas.py, papel_frente.py, papel_atuacao.py e papel_telhado.py).
// papelDe(papel) = quem esta de verdade ali. vestirPapel('lm') desfaz tudo; o menu sempre desfaz (motor/menu.js).
const PAPEIS = DADOS.papeis || {}, GENTE = ['lm', 'chaz', 'rilley', 'frankie'], NOME_GENTE = { lm: 'LM', chaz: 'Chaz', rilley: 'Rilley', frankie: 'Frankie' };
let papelAtual = 'lm', desfazPapel = [];
const papelDe = id => (papelAtual === 'lm' ? id : id === 'lm' ? papelAtual : id === papelAtual ? 'lm' : id);

// ---------- o nome escrito ----------
// so muda quando alguem e citado: o artigo acompanha (o LM -> a Frankie, da Frankie -> do LM) e, na linha toda em maiuscula, o nome tambem
const ARTIGO = { o: 'a', do: 'da', no: 'na', pro: 'pra', ao: 'à', os: 'as' }, ARTIGO_M = { a: 'o', da: 'do', na: 'no', pra: 'pro', 'à': 'ao' }, CITA = /(?:(^|[^A-Za-zÀ-ú])(o|a|do|da|no|na|pro|pra|ao|à|O|A|Do|Da|No|Na|Pro|Pra|Ao|À|DO|DA|NO|NA|PRO|PRA|AO)\s+)?(?<![A-Za-zÀ-ú_])(LM|Chaz|CHAZ|Rilley|RILLEY|rilley|Frankie|FRANKIE)(?![A-Za-zÀ-ú_])/g;
// linhas em que a concordancia muda junto, so quando a Frankie esta no meio. Chave: a linha como o LM escreveu
const CONCORDA = {
  'Puta que pariu. O LM tá trazendo só coisa de roça. Ele mora em roça. Não em cidade CHAZ!': 'Puta que pariu. A Frankie tá trazendo só coisa de roça. Ela mora em roça. Não em cidade CHAZ!',
  '*assustado* CARACA! EAE IRMÃO!! *Eles se aproximam, se abraçam*': '*assustado* CARACA! EAE IRMÃ!! *Eles se aproximam, se abraçam*',
  'Enfim, bem vindo cara. Tava com mó saudade de tu.': 'Enfim, bem vinda cara. Tava com mó saudade de tu.',
  '... Irmão..': '... Irmã..',
  'Tá, ok, vou ir na Frankie ver porque ela tá demorando, fiquem aí. *Saindo pela porta*': 'Tá, ok, vou ir no LM ver porque ele tá demorando, fiquem aí. *Saindo pela porta*',
  'Frankie? Tá viva? Os meninos já tão lá na festa do pijama...': 'LM? Tá vivo? Os meninos já tão lá na festa do pijama...',
  'Odeio ficar em casa sozinha...': 'Odeio ficar em casa sozinho...',
  'Filho, tu viu a TV?': 'Filha, tu viu a TV?',
  'Filho, tu esqueceu a blusa.': 'Filha, tu esqueceu a blusa.',
  'Frankie, ele mesmo disse. É para uso de defesa pessoal. Eles ARROMBARAM a porta do meu AP.': 'LM, ela mesma disse. É para uso de defesa pessoal. Eles ARROMBARAM a porta do meu AP.',
  'Cadê ele?': 'Cadê ela?',
  'O que ele tá fazendo?': 'O que ela tá fazendo?',
  'Pergunta pro LM. Ele viu tudo.': 'Pergunta pra Frankie. Ela viu tudo.',
  'Eu tô todo arrebentado, mano.': 'Eu tô toda arrebentada, mano.',
};
function nomes(t) {
  if (papelAtual === 'lm' || typeof t !== 'string' || !t) return t;
  if (GENTE.includes(t)) return t;   // e o nome de dentro, nao fala
  if (papelAtual === 'frankie' && CONCORDA[t] !== undefined) return CONCORDA[t];
  if (papelAtual === 'rilley' && t === 'O que Rilley faz?') return 'O que o LM faz?';
  const resto = t.replace(/\*[^*]*\*/g, '').replace(CITA, ''), grita = !/[a-zà-ú]/.test(resto) && /[A-ZÀ-Ú]{2}/.test(resto);
  return t.replace(CITA, (tudo, antes, art, nome) => {
    const de = nome.toLowerCase(), para = papelDe(de); if (para === de) return tudo;
    let a = art; if (art) { const m = art.toLowerCase(), T = para === 'frankie' ? ARTIGO[m] : de === 'frankie' || m === 'pra' ? ARTIGO_M[m] : null; if (T) a = art[0] === art[0].toLowerCase() ? T : art.length > 1 && art === art.toUpperCase() ? T.toUpperCase() : T[0].toUpperCase() + T.slice(1); }
    return (art ? antes + a + ' ' : '') + (grita || (nome !== 'LM' && nome === nome.toUpperCase()) ? NOME_GENTE[para].toUpperCase() : NOME_GENTE[para]);
  });
}

// ---------- as folhas ----------
const papelImgs = {};   // quem -> { imagem do jogo: Image }, ja abertas
const camelo = n => n.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
// nome do arquivo -> em que papel e com que nome ele entra. null: nao serve pra esta troca
function lugarDaFolha(n, quem, X) {
  if (quem !== 'lm') return camelo(n);   // assets/papeis/<X>: as folhas do papel 'lm'
  if (n === 'lm_costas') return X + 'Costas'; if (n === 'lm_pegar') return X + 'Pegar'; if (n === 'chazCostasAnda') return X === 'chaz' ? 'chazAnda3d' : null;
  if (/^(ch[A-Z]|briga$|pLongo$|pDentro$)/.test(n)) return X === 'chaz' ? n : null;   // o telhado: quem fica pendurado e sempre o papel do Chaz
  return n.startsWith(X) && /[A-Z]/.test(n[X.length] || '') ? n : null;
}
const CAIXAS_B64 = () => [DADOS.cut8b, DADOS.cena9, DADOS.escada6, DADOS.janela, (DADOS.mochila || {}).folhas, (DADOS.ligacao || {}).folhas, ((DADOS.proto3d || {}).folhas), DADOS.costas, DADOS.solto3d].filter(Boolean);
const LARGURA_PAPEL = { chazAnda3d: 64 };
function listaDoPapel(X) {   // [nome no jogo, arquivo, virado?]
  const l = []; for (const quem of [X, 'lm']) for (const n in PAPEIS.folhas ? PAPEIS.folhas[quem] || {} : {}) { const vir = /_v$|EsperaV$|FoneV$/.test(n), base = vir ? n.replace(/_v$|V$/, '') : n, k = lugarDaFolha(base, quem, X); if (k) l.push([k, PAPEIS.folhas[quem][n], vir]); }
  return l;
}
// abre antes da hora as imagens que o jogo usa direto. Devolve null se ja da pra trocar; senao a promessa
const papelAbrindo = {};
function preparaPapel(X) {
  if (X === 'lm' || !PAPEIS.folhas || papelImgs[X]) return null; if (papelAbrindo[X]) return papelAbrindo[X];
  const cx = CAIXAS_B64(), R = {}, l = listaDoPapel(X).filter(([k, , v]) => !v && (!cx.some(c => c[k]) || k === 'rilleyCostas'));
  return (papelAbrindo[X] = Promise.all(l.map(([k, b]) => new Promise(ok => { const im = new Image(); im.onload = () => { R[k] = im; ok(); }; im.onerror = () => { console.warn('papel: folha', k); ok(); }; im.src = 'data:image/png;base64,' + b; }))).then(() => { papelImgs[X] = R; }));
}
// faz fn com X no papel de quem chega; espera as imagens so se ainda nao abriram
function comPapel(X, fn) { const p = preparaPapel(X); if (p) return p.then(() => { vestirPapel(X); return fn(); }); vestirPapel(X); return fn(); }

// ---------- a troca ----------
const poeP = (o, k, v) => { const tinha = Object.prototype.hasOwnProperty.call(o, k), antes = o[k]; desfazPapel.push(() => { if (tinha) o[k] = antes; else delete o[k]; }); if (v === undefined) delete o[k]; else o[k] = v; };
const trocaP = (o, a, b) => { if (!o || (o[a] === undefined && o[b] === undefined)) return; const x = o[a], y = o[b]; poeP(o, a, y); poeP(o, b, x); };
function trocaPrefixo(o, X) {   // lmParado <-> chazParado, em qualquer tabela que tem o nome da folha por chave
  const re = new RegExp('^(lm|' + X + ')(?=[A-Z])'), novo = {}; for (const k of Object.keys(o)) if (re.test(k)) novo[k.replace(re, p => (p === 'lm' ? X : 'lm'))] = o[k];
  for (const k of Object.keys(o)) if (re.test(k) && !(k in novo)) poeP(o, k, undefined); for (const k in novo) poeP(o, k, novo[k]);
}
function trocaTextos(o) { for (const k in o) { const v = o[k]; if (typeof v === 'string') { const n = nomes(v); if (n !== v) poeP(o, k, n); } else if (v && typeof v === 'object') trocaTextos(v); } }
// onde o rosto cai em cada quadro das poses: sai da folha de quem veste o papel, nao da folha antiga dele
const rostoDasPoses = id => { const R = ROSTOS.personagens[id], l = []; for (const n in ATUA[id]) ATUA[id][n].rosto.forEach((r, k) => { l[ATUA[id][n].i + k] = [r[0], r[1], 0, r[2]]; }); poeP(ROSTOS.personagens, id, Object.assign({}, R, { quadros: Object.assign({}, R.quadros, { pose: l }) })); };
function vestirPapel(X) {
  if (!GENTE.includes(X) || !PAPEIS.folhas) X = 'lm'; if (X === papelAtual) return;
  while (desfazPapel.length) desfazPapel.pop()(); papelAtual = X;
  if (X !== 'lm') {
    const D = DADOS, A = PAPEIS.atuacao || {};
    for (const o of [imgs, espelho, NUMERO3, D.pesPose || {}, (D.corpoMapa || {}).folhas || {}]) trocaPrefixo(o, X);
    for (const o of [D.personagens.corpo, D.personagens.sentado, D.personagens.vozDor, ROSTOS.personagens, D.armas.maos, OMBRO_DE, BALANCO_ATOR, TOM_SANGUE, PESCOCO, COSTAS3D]) trocaP(o, 'lm', X);
    for (const id of ['lm', X]) { const R = Object.assign({}, ROSTOS.personagens[id]); R.folha = id + 'Rostos'; poeP(ROSTOS.personagens, id, R); poeP(DEF_ATOR[id], 'nome', NOME_GENTE[papelDe(id)]); }
    for (const k of ['pulo', 'folhaQueda', 'folhaLuta']) if (DEF_PERS[X][k]) poeP(DEF_PERS[X], k, undefined);
    for (const k of ['nome', 'cor']) { const a = FALANTES.lm[k], b = FALANTES[X][k]; poeP(FALANTES.lm, k, b); poeP(FALANTES[X], k, a); }
    trocaP(SONS, 'voz_lm', 'voz_' + X);
    if (A[X]) { poeP(ATUA, 'lm', A[X].lm); poeP(ATUA, X, A.lm[X]); if (A[X].abraco) poeP(D.atuacao, 'abraco', A[X].abraco); for (const id of ['lm', X]) rostoDasPoses(id); }
    const cx = CAIXAS_B64();
    for (const [k, b, vir] of listaDoPapel(X)) for (const c of cx) if (c[k]) { const f = c[k].slice(); if (LARGURA_PAPEL[k]) f[0] = LARGURA_PAPEL[k]; if (!vir) f[1] = b; else f[2] = b; poeP(c, k, f); }
    for (const k in papelImgs[X] || {}) { poeP(NUMERO3, k, ((PAPEIS.numero3 || {})[X] || {})[k] || []); poeP(imgs, k, papelImgs[X][k]); poeP(espelho, k, espelhar(papelImgs[X][k], k)); }
    trocaTextos(CENAS); trocaTextos(CAPITULOS); for (const k in FALANTES) if (!GENTE.includes(k)) trocaTextos(FALANTES[k]);
  }
  esqueceArte();
}
// tudo o que foi montado com o rosto de antes: monta de novo quando precisar
function esqueceArte() {
  for (const o of [sentAnalise, sentCacheParams, folhasTortas, cacheReflexo, cacheBorda, folhas9, celArte, vivoMario, olhos]) for (const k in o) delete o[k];
  quadrosFeridos.clear(); cacheBraco.clear(); FIGLUZ.f.clear(); FIGLUZ.area = 0; jornalTV = jornalCheio = null;
  if (palcoUnico) { const P = palcoUnico; if (P.ativo) P.parar(); for (const k in P.A) delete P.A[k]; P.atores = {}; P.marios = null; P.lugar = null; for (const k of Object.keys(P)) if (!P.nascida.has(k)) delete P[k]; }
  if (cut8b && cut8b.refaz) cut8b.refaz();
}
