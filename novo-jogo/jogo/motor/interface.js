// INTERFACE: o cartao do personagem (rosto, folego, como ele ta), os atalhos da mochila, o menu, a mochila aberta e
// o avaliador do corpo. Os icones em pixel ficam em sistemas/inventario.js; o folego e as feridas em sistemas/sobrevivencia.js.

const el = id => document.getElementById(id);
const hudNome = el('hudNome'), hudFolego = el('hudFolego'), hudEstado = el('hudEstado'), atalhosEl = el('atalhos');
const menuEl = el('menu'), mochilaEl = el('mochilaPainel'), corpoEl = el('corpoPainel'), btCurativo = el('curativo'), toastEl = el('toast');

// cada canvas com data-ic vira um icone
function prepararIcones(raiz) {
  const lista = raiz.querySelectorAll ? raiz.querySelectorAll('canvas[data-ic]') : [];
  for (const cv of lista) desenharNoCanvas(cv, cv.dataset.ic, cv.dataset.esp === '1');
}
function desenharNoCanvas(cv, nome, esp) {
  cv.width = 12; cv.height = 12; const g = cv.getContext('2d'); g.clearRect(0, 0, 12, 12); pintarIcone(g, nome, 0, 0, esp);
}
function iconeDaCoisa(cv, id, ehArma) {
  if (!ehArma) { desenharNoCanvas(cv, id); return; }
  const im = imagemArma(ARMAS[id].visual, -35, 1, null), lado = Math.max(12, im.w, im.h);
  cv.width = lado; cv.height = lado; const g = cv.getContext('2d'); g.clearRect(0, 0, lado, lado);
  g.drawImage(im.cv, Math.round((lado - im.w) / 2), Math.round((lado - im.h) / 2));
}

let tAviso = 0, textoAviso = '';
function avisar(texto) {
  textoAviso = texto; tAviso = 2.2; evento('aviso', { texto });
  if (toastEl) { toastEl.textContent = texto; toastEl.classList.add('on'); }
}

// como o personagem esta, em poucas palavras (sem numero de vida: no sobrevivencia quem avisa e o corpo)
function resumoCorpo(e) {
  if (typeof estadoCorpo === 'function') return estadoCorpo(e);
  const s = saude[e.id], fer = s ? s.feridas : [];
  return { folego: e.folego === undefined ? 100 : e.folego, folegoMax: 100, semAr: false, curando: null,
    resumo: s && s.morto > 0 ? 'Morto' : fer.length ? 'Ferido' : 'Bem', feridas: fer.map(f => ({ parte: f.parte, tipo: f.tipo, sangrando: f.t < f.ate, curativo: !!f.curativo })) };
}

let iconeAtual = '', chaveHud = '', chaveAtalhos = '', tHud = 0;
function uiInterface(dt) {
  if (tAviso > 0) { tAviso -= dt; if (tAviso <= 0 && toastEl) toastEl.classList.remove('on'); }
  if (!hudNome || cenaAtiva()) return;
  const e = pers[atual], C = resumoCorpo(e);
  uiHud(e);   // a interface se machuca junto (motor/hud_ferido.js)
  uiGrupo();  // os companheiros (motor/hud_grupo.js)
  const vi = Math.ceil(Math.max(0, saude[e.id] ? saude[e.id].vida : 100)), fo = Math.min(100, Math.round(100 * Math.max(0, C.folego) / Math.max(1, C.folegoMax))), k = [vi, presoPorZumbi(e) || !!e.pego, e.id, fo, C.semAr, C.resumo, C.curando === null ? '' : Math.round(C.curando * 20), mochila.itens.curativo].join('|');
  if (k !== chaveHud) {
    chaveHud = k;
    hudNome.textContent = e.nome;
    const barraVida = el('hudVida');
    if (barraVida) { barraVida.style.width = vi + '%'; barraVida.classList.toggle('pouca', vi < 40); }
    const linha = el('hudFolegoLinha'); if (linha) linha.style.visibility = fo >= 100 && !C.semAr ? 'hidden' : '';   // o folego so aparece quando gasta
    hudEstado.textContent = C.curando !== null && C.curando !== undefined ? 'Enfaixando ' + Math.round(C.curando * 100) + '%' : fraseCurta(C.resumo);
    const ic = iconeEstado(C), cvIc = el('hudIcone');
    if (cvIc && ic !== iconeAtual) { iconeAtual = ic; pintarIconeHud(cvIc, ic); }
    hudEstado.className = 'e-' + ic;
    if (hudFolego) { hudFolego.style.width = fo + '%'; hudFolego.classList.toggle('vazio', !!C.semAr || fo < 25); }
    // botao de curativo: aparece quando ha ferida
    if (btCurativo) {
      const ferido = !presoPorZumbi(e) && !e.pego && C.feridas.some(f => !f.curativo), n = mochila.itens.curativo || 0;
      btCurativo.classList.toggle('on', ferido); btCurativo.classList.toggle('vazio', n === 0);
      el('curativoN').textContent = n ? '×' + n : 'acabou';
    }
    if (corpoEl && corpoEl.classList.contains('aberto')) pintarCorpo();
  }
  const am = mochilaAberta ? amigoPerto() : null, chave = e.id + (am ? am.id : '') + '|' + (mochilaAberta && arma.reserva) + '|' + arma.id + '|' + mochila.tem + '|' + maos.tem.join() + '|' + JSON.stringify(mochila.itens);
  if (chave !== chaveAtalhos) { chaveAtalhos = chave; pintarAtalhos(); if (mochilaEl && mochilaEl.classList.contains('aberto')) pintarMochila(); }
}

// os 3 atalhos no canto de cima: os tres primeiros espacos da mochila
function pintarAtalhos() {
  if (!atalhosEl) return;
  atalhosEl.innerHTML = '';
  mochilaEspacosLista().slice(0, 3).forEach((s, i) => atalhosEl.appendChild(botaoEspaco(s, () => { if (s) usarDaMochila(s.id, s.arma); else abrirMochila(); }, 'atalho')));
  const n = el('mochilaN'); if (n) n.textContent = mochilaUsados() + '/' + mochilaEspacos();
}
function botaoEspaco(s, aoTocar, classe) {
  const b = document.createElement('button'); b.className = 'espaco ' + (classe || '') + (s && s.naMao ? ' namao' : '') + (s ? '' : ' livre');
  if (s) {
    const cv = document.createElement('canvas'); iconeDaCoisa(cv, s.id, s.arma); b.appendChild(cv);
    if (!s.arma) { const q = document.createElement('small'); q.className = 'selo'; q.textContent = s.qtd; b.appendChild(q); }
    b.title = s.nome;
  }
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); aoTocar(); });
  return b;
}

// ---------- a mochila aberta (o jogo nao para: o personagem agacha e mexe nela) ----------
let escolhido = 0;
function abrirMochila() {
  if ((cenaAtiva() && !proto3dAtivo()) || dialogo.ativo) return;
  fecharPaineis(); escolhido = 0; mochilaAberta = true; soltarTudo(); ent.correrToque = false;
  mochilaEl.classList.add('aberto'); som('mochila', { quem: pers[atual].id }); evento('abriu_mochila', {}); pintarMochila();
}
function pintarMochila() {
  const grade = el('mochilaGrade'); if (!grade) return;
  const lista = mochilaEspacosLista(), e = pers[atual], q = proto3dAtivo() ? null : amigoPerto();
  el('mochilaTitulo').textContent = (proto3dAtivo() ? nomes('LM') : e.nome) + ' · ' + (mochila.tem ? 'Mochila' : 'Bolsos') + '  ' + mochilaUsados() + '/' + mochilaEspacos();
  grade.innerHTML = '';
  lista.forEach((s, i) => grade.appendChild(botaoEspaco(s, () => { escolhido = i; pintarMochila(); }, i === escolhido ? 'sel' : '')));
  const s = lista[escolhido];
  el('mochilaNome').textContent = s ? s.nome + (s.arma ? (s.naMao ? ' (na pata)' : '') : ' ×' + s.qtd) : mochila.tem ? 'Vazio' : 'Sem mochila só cabem 3 coisas';
  el('mochilaUsar').textContent = s && s.arma ? 'Equipar' : 'Usar';
  el('mochilaUsar').disabled = !s; el('mochilaLargar').disabled = !s;
  // dar pro companheiro do lado; a municao so aparece quando ela e contada
  const dar = el('mochilaDar'), bala = el('mochilaDarMunicao');
  dar.style.display = q ? '' : 'none'; dar.disabled = !s; if (q) dar.textContent = 'Dar pra ' + q.nome;
  bala.style.display = q && municaoContada && s && s.arma && ARMAS[s.id].tipo === 'fogo' ? '' : 'none';
}
function acaoMochila(largar) {
  const s = mochilaEspacosLista()[escolhido]; if (!s) return;
  if (largar) largarDaMochila(s.id, s.arma);
  else { fecharPaineis(); usarDaMochila(s.id, s.arma); return; }
  pintarMochila();
}

function acaoDar(municao) {
  const s = mochilaEspacosLista()[escolhido]; if (!s) return;
  darDaMochila(s.id, municao ? 'municao' : s.arma ? 'arma' : 'coisa'); pintarMochila();
}

// ---------- o avaliador do corpo ----------
const NOME_PARTE = { braco: 'Braço', ombro: 'Ombro', pescoco: 'Pescoço', tronco: 'Tronco', perna: 'Perna' };
const NOME_TIPO = { arranhao: 'arranhão', mordida: 'mordida', mordidaSemBraco: 'mordida', machado: 'corte fundo', atropelo: 'pancada', pancada: 'pancada', queimadura: 'queimadura', chumbo_amigo: 'chumbo' };
function abrirCorpo() { if (cenaAtiva() || dialogo.ativo) return; fecharPaineis(); corpoEl.classList.add('aberto'); evento('abriu_corpo', {}); pintarCorpo(); }
function pintarCorpo() {
  const e = pers[atual], C = resumoCorpo(e), cv = el('corpoDesenho'), lista = el('corpoLista'); if (!cv || !lista) return;
  cv.width = 52; cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 52, 64);
  const img = imgs[DEF_PERS[e.id].parado]; if (img) g.drawImage(img, 0, 0, 52, 64, 0, 0, 52, 64);
  for (const f of C.feridas) {
    const p = POS_PARTE[f.parte]; if (!p) continue;
    g.fillStyle = f.curativo ? '#f3ead8' : f.sangrando ? '#ff3b30' : '#ffa030';
    g.fillRect(p[0] - 3, p[1] - 1, 6, 3);
  }
  el('corpoTitulo').textContent = e.nome + ' · ' + C.resumo;
  lista.innerHTML = '';
  if (!C.feridas.length) { const li = document.createElement('li'); li.textContent = 'Nenhum ferimento.'; lista.appendChild(li); }
  for (const f of C.feridas) {
    const li = document.createElement('li');
    li.textContent = (NOME_PARTE[f.parte] || f.parte) + ': ' + (NOME_TIPO[f.tipo] || f.tipo) + (f.curativo ? ' · com curativo' : f.sangrando ? ' · sangrando' : ' · sem tratar');
    li.className = f.curativo ? 'ok' : f.sangrando ? 'sangra' : 'aberta';
    lista.appendChild(li);
  }
  el('corpoCurar').disabled = !C.feridas.some(f => !f.curativo) || !mochila.itens.curativo;
  el('corpoCurar').textContent = 'Fazer curativo (×' + (mochila.itens.curativo || 0) + ')';
}
function fazerCurativo() {
  const e = pers[atual];
  if (!(mochila.itens.curativo > 0)) { avisar('Sem curativo'); return; }
  if (!podeCurar(e)) { avisar('Nenhuma ferida pra tratar'); return; }
  fecharPaineis();
  curarAtual();   // se nao der agora (andando, no ar), diz o motivo em cima da cabeca
}

function fecharPaineis() {
  mochilaAberta = false;
  for (const p of [menuEl, mochilaEl, corpoEl]) if (p) p.classList.remove('aberto');
}
function ligar(id, fn) { const b = el(id); if (b) b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); fn(); }); }
ligar('btMenu', () => { const abrir = !menuEl.classList.contains('aberto'); fecharPaineis(); menuEl.classList.toggle('aberto', abrir); });
ligar('btMochila', () => { if (mochilaEl.classList.contains('aberto')) fecharPaineis(); else abrirMochila(); });
ligar('btCorpo', () => { if (corpoEl.classList.contains('aberto')) fecharPaineis(); else abrirCorpo(); });
ligar('mochilaUsar', () => acaoMochila(false));
ligar('mochilaLargar', () => acaoMochila(true));
ligar('mochilaDar', () => acaoDar(false));
ligar('mochilaDarMunicao', () => acaoDar(true));
ligar('corpoCurar', fazerCurativo);
ligar('curativo', fazerCurativo);
for (const id of ['mochilaFechar', 'corpoFechar', 'menuFechar']) ligar(id, fecharPaineis);
if (menuEl) menuEl.addEventListener('click', ev => { if (ev.target && ev.target.tagName === 'BUTTON' && ev.target.id !== 'btSom' && ev.target.id !== 'btRato') fecharPaineis(); });
window.addEventListener('keydown', ev => {
  if (cenaAtiva() || dialogo.ativo || ev.repeat) return;
  if (ev.code === 'KeyB') { if (mochilaEl.classList.contains('aberto')) fecharPaineis(); else abrirMochila(); }
  else if (ev.code === 'Escape') fecharPaineis();
  else if (ev.code === 'KeyC') fazerCurativo();
});
prepararIcones(document);
