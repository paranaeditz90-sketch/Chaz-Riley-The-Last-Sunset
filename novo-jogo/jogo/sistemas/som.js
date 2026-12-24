// SOM: ponto unico pros sons. O jogo chama som('tiro') e aqui decide o que tocar.
// Quais arquivos tocam em cada evento: dados/sons.json (arquivos da pasta sons/ do projeto).

// ---------- ponto unico pra sons ----------
// eventos: passo, pulo, aterrissar, fala_abre, fala_nova, fala_letra, fala_avanca, fala_fecha, escolha,
//          tiro, bomba, recarga, sem_municao, acerto_alvo, alvo_caiu, lata, chumbo_parede, npc_tosse,
//          e das cenas: celular_toque, celular_atende, celular_desliga, elevador_parte, elevador_chega,
//          porta_abre, porta_fecha, chave, catraca, sentar, grito, onibus_chega, onibus_freio, onibus_parte
// fala_nova: toda fala nova (de cena ou de conversa) manda { falante, efeito }; e aqui que o Chaz/LM latem
//            e a Rilley mia (quem fala com que som: campo "voz" do falante em dados/falantes.json)
// pra ligar sons de fora: window.aoSom = (evento, dados) => { ... }
const ultimosSons = [];
function som(evento, dados) {
  ultimosSons.push({ t: +tempo.toFixed(2), evento });
  if (ultimosSons.length > 12) ultimosSons.shift();
  if (evento === 'passo' && cenaAtiva() && cena.def.passoSom) tocarSom(dados && dados.personagem === 'lm' && cena.c9 && cena.c9.telhado ? 'telha' : cena.def.passoSom);   // cada chao com o seu som (Cena 9)
  else tocarSom(evento);
  if (evento === 'fala_nova') vozDaFala(dados || {});
  if (typeof window.aoSom === 'function') { try { window.aoSom(evento, dados || {}); } catch (e) {} }
}

// ---------- tocar os arquivos (Web Audio) ----------
// Os sons vem embutidos no HTML (base64). Aqui viram audio decodificado e tocam pelo Web Audio,
// que funciona dentro da pagina publicada (o <audio> com data: pode ser bloqueado).
// Celular so libera som depois de um toque: o primeiro toque/tecla liga o audio (ligarAudio).
//
// Tudo passa por 3 canais que somam no master: sfx (efeitos), amb (ambiente) e voz (latidos e miados).
// O botao "Som" no topo troca o modo: tudo / sem voz / mudo. O ambiente abaixa sozinho quando alguem fala.
const SONS = DADOS.sons;   // evento -> { arquivos: [data URI...], volume, canal, variacao, loop, loopIni }
for (const k in SONS) if (SONS[k].arquivos) SONS[k].arquivos = SONS[k].arquivos.map(a => (typeof a === 'number' ? DADOS.arquivosSom[a] : a));   // no arquivo vem so o numero: o audio fica guardado uma vez
const TEM_SONS = Object.keys(SONS).some(k => (SONS[k].arquivos && SONS[k].arquivos.length) || SONS[k].sintese);
let audioCtx = null, audioErro = '';
const buffers = new Map();   // data URI -> AudioBuffer (ou null enquanto decodifica)
let master = null; const canais = {};
const MODOS_SOM = ['Som: tudo', 'Som: sem bichos', 'Som: mudo'];
let modoSom = 0;
try { const m = parseInt(window.localStorage && window.localStorage.getItem('modoSom'), 10); if (m >= 0 && m <= 2) modoSom = m; } catch (e) {}

function avisoSom(texto) {
  const el = document.getElementById('avisoSom'); if (!el) return;
  el.textContent = texto || '';
  el.style.display = texto ? '' : 'none';
}
function base64ParaBytes(uri) {
  const bin = atob(uri.slice(uri.indexOf(',') + 1));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
function decodificarTudo() {
  for (const k in SONS) for (const uri of SONS[k].arquivos) {
    if (buffers.has(uri)) continue;
    buffers.set(uri, null);
    try {
      audioCtx.decodeAudioData(base64ParaBytes(uri),
        b => buffers.set(uri, b),
        e => { audioErro = 'nao consegui ler o som de ' + k; console.warn('[som] falha ao decodificar', k, e); avisoSom('Erro no som (' + k + ')'); });
    } catch (e) { console.warn('[som] falha ao decodificar', k, e); avisoSom('Erro no som (' + k + ')'); }
  }
}
function montarCanais() {
  master = audioCtx.createGain(); master.connect(audioCtx.destination);
  for (const c of ['sfx', 'amb', 'voz']) { canais[c] = audioCtx.createGain(); canais[c].connect(master); }
  aplicarModoSom();
}
function aplicarModoSom() {
  const bt = document.getElementById('btSom');
  if (bt) bt.textContent = MODOS_SOM[modoSom];
  if (!master) return;
  const t = audioCtx.currentTime;
  master.gain.setTargetAtTime(modoSom === 2 ? 0 : 1, t, 0.03);
  canais.voz.gain.setTargetAtTime(modoSom === 0 ? 1 : 0, t, 0.03);
}
{
  const bt = document.getElementById('btSom');
  if (bt && typeof bt.addEventListener === 'function') {
    bt.textContent = MODOS_SOM[modoSom];
    bt.addEventListener('click', () => {
      modoSom = (modoSom + 1) % 3;
      try { window.localStorage.setItem('modoSom', String(modoSom)); } catch (e) {}
      aplicarModoSom();
    });
  }
}
function ligarAudio() {
  if (!TEM_SONS) return;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { audioErro = 'navegador sem Web Audio'; console.warn('[som] navegador sem Web Audio'); avisoSom('Este navegador nao toca som'); return; }
    try { audioCtx = new AC(); } catch (e) { audioErro = String(e); console.warn('[som] nao criou o AudioContext', e); avisoSom('Som bloqueado'); return; }
    montarCanais();
    decodificarTudo();
    setInterval(reconciliarAmbiente, 250);   // ambiente: liga/desliga os loops e dispara os sons de vez em quando
  }
  if (arvoreAberta() && !arvore.fim) return;   // a arvore pausou a historia, e o som com ela (motor/arvore.js)
  if (audioCtx.state !== 'running') {
    audioCtx.resume().then(() => { if (audioCtx.state === 'running') avisoSom(''); })
      .catch(e => { audioErro = String(e); console.warn('[som] navegador nao liberou o som', e); });
  } else avisoSom('');
}
// eventos que o navegador aceita como "o jogador tocou" pra liberar som
for (const ev of ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'])
  window.addEventListener(ev, ligarAudio, true);
if (TEM_SONS) avisoSom('Toque na tela pra ligar o som');

function audioPronto() { return !!audioCtx && audioCtx.state === 'running'; }
function destinoDe(s) { return (audioCtx && canais[s.canal || 'sfx']) || audioCtx.destination; }

// som sintetizado provisorio (toque de celular, ding do elevador...): notas [freq, segundos] em sequencia
function tocarSintese(sn) {
  try {
    let t = audioCtx.currentTime + 0.01;
    for (const [f, d] of sn.notas || []) {
      if (f > 0) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = sn.onda || 'square'; o.frequency.value = f;
        const v = sn.volume == null ? 0.1 : sn.volume;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005);
        g.gain.setValueAtTime(v, t + Math.max(0.006, d - 0.015)); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g); g.connect(canais.sfx || audioCtx.destination); o.start(t); o.stop(t + d + 0.02);
      }
      t += d;
    }
  } catch (e) { console.warn('[som] falha na sintese', e); }
}
// toca um evento uma vez. opc: { volume (multiplica), taxa (multiplica a velocidade/tom), atraso (s) }
// devolve { fonte, ganho } (ou null) pra quem quiser calar o som antes do fim
function tocarSom(evento, opc) {
  opc = opc || {};
  const s = SONS[evento];
  if (s && s.sintese && (!s.arquivos || !s.arquivos.length)) {
    if (!audioPronto()) { if (!audioErro) avisoSom('Toque na tela pra ligar o som'); return null; }
    tocarSintese(s.sintese); return null;
  }
  if (!s || !s.arquivos || !s.arquivos.length) return null;
  if (!audioPronto()) { if (!audioErro) avisoSom('Toque na tela pra ligar o som'); return null; }
  const b = buffers.get(s.arquivos[Math.floor(Math.random() * s.arquivos.length)]);
  if (!b) return null;   // ainda decodificando
  try {
    const fonte = audioCtx.createBufferSource(), ganho = audioCtx.createGain();
    // variacao: cada vez sai um pouco mais agudo ou grave (nao repete igualzinho)
    fonte.buffer = b; fonte.playbackRate.value = (s.taxa || 1) * (opc.taxa || 1) * (1 + (Math.random() * 2 - 1) * (s.variacao || 0));
    ganho.gain.value = (s.volume == null ? 1 : s.volume) * (opc.volume == null ? 1 : opc.volume);
    fonte.connect(ganho);
    if (s.filtro) {   // som abafado (atras da parede, longe): corta os agudos acima de "filtro" Hz
      const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = s.filtro; f.Q.value = 0.4;
      ganho.connect(f); f.connect(destinoDe(s));
    } else ganho.connect(destinoDe(s));
    fonte.start(audioCtx.currentTime + (opc.atraso || 0));
    return { fonte, ganho };
  } catch (e) { console.warn('[som] falha ao tocar', evento, e); return null; }
}
function calarSom(t) {
  if (!t) return;
  try { const a = audioCtx.currentTime; t.ganho.gain.setTargetAtTime(0, a, 0.015); t.fonte.stop(a + 0.1); } catch (e) {}
}

// ---------- voz de quem fala: um latido ou miado a cada fala nova ----------
// o falante diz qual evento toca em "voz" (dados/falantes.json): um evento, ou uma lista (a dupla Rilley + Chaz)
let vozAtual = [];
function vozDaFala(d) {
  const f = FALANTES[d.falante], v = f && f.voz;
  if (!v || modoSom !== 0 || !audioPronto()) return;
  vozAtual.forEach(calarSom);   // uma fala nova corta a voz da anterior, nao empilha
  const grito = d.efeito === 'grito';
  vozAtual = (Array.isArray(v) ? v : [v]).map((ev, i) => tocarSom(ev, { atraso: i * 0.17, volume: grito ? 1.4 : 1, taxa: grito ? 1.12 : 1 }));
}

// ---------- ambiente: loops por cena + sons de vez em quando ----------
// cada cena diz o que quer em "somAmbiente": [{ som: 'amb_rua_transito', vol: 0.8 },
//   { pontual: 'latido_distante', cada: [20, 45], vol: 0.3 }]. Trocar de cena troca os loops com fade.
// Ainda sem som ligado (nenhum toque): fica anotado e comeca assim que o audio liberar.
const AMBIENTE_FASE = (DADOS.fase && DADOS.fase.somAmbiente) || [];   // quando nao tem cena: o da fase de teste
let ambDesejado = AMBIENTE_FASE.slice();
const ambTocando = new Map();   // evento -> { fonte, ganho, vol }
const ambProximo = new Map();   // chave do pontual -> quando toca (ms)
function somAmbiente(lista) {   // lista = o da cena; null = volta pro da fase de teste
  ambDesejado = (lista || AMBIENTE_FASE).filter(a => a && (a.som || a.pontual));
  reconciliarAmbiente();
}
// um loop sem emenda: o arquivo leva uma margem de cada lado (loopIni) e o miolo ("loop" segundos) repete
function abrirLoop(evento, opc) {
  const s = SONS[evento]; if (!s || !s.arquivos || !s.arquivos.length || !s.loop || !audioPronto()) return null;
  const b = buffers.get(s.arquivos[0]); if (!b) return null;
  opc = opc || {};
  try {
    const ini = s.loopIni || 0, fonte = audioCtx.createBufferSource(), ganho = audioCtx.createGain();
    fonte.buffer = b; fonte.loop = true; fonte.loopStart = ini; fonte.loopEnd = ini + s.loop;
    ganho.gain.value = 0;
    fonte.connect(ganho);
    let saida = ganho, filtro = null;
    if (opc.filtro) { filtro = audioCtx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 6000; ganho.connect(filtro); saida = filtro; }
    saida.connect(opc.canal ? canais[opc.canal] : destinoDe(s));
    fonte.start(0, ini + Math.random() * s.loop);   // cada visita comeca num ponto diferente do loop
    ganho.gain.setTargetAtTime((s.volume == null ? 1 : s.volume) * (opc.vol == null ? 1 : opc.vol), audioCtx.currentTime, opc.entra || 0.6);
    return { fonte, ganho, filtro, vol: opc.vol };
  } catch (e) { console.warn('[som] falha ao abrir loop', evento, e); return null; }
}
function fecharLoop(l, tau) {
  try { const a = audioCtx.currentTime; l.ganho.gain.setTargetAtTime(0, a, tau); l.fonte.stop(a + tau * 6 + 0.1); } catch (e) {}
}
function reconciliarAmbiente() {
  if (!audioPronto()) return;
  const quer = new Map();
  for (const a of ambDesejado) if (a.som) quer.set(a.som, a);
  for (const [ev, l] of ambTocando) if (!quer.has(ev)) { fecharLoop(l, 0.5); ambTocando.delete(ev); }
  for (const [ev, a] of quer) {
    if (ambTocando.has(ev)) continue;
    const l = abrirLoop(ev, { vol: a.vol, canal: 'amb' });
    if (l) ambTocando.set(ev, l);
  }
  // sons de vez em quando (um latido ao longe, uma buzina): sorteia o intervalo dentro de "cada" [min, max] segundos
  const agora = Date.now(), chaves = new Set();
  for (const a of ambDesejado) {
    if (!a.pontual) continue;
    const k = a.pontual; chaves.add(k);
    const [mn, mx] = a.cada || [20, 40];
    if (!ambProximo.has(k)) { ambProximo.set(k, agora + (mn * 0.4 + Math.random() * (mx - mn * 0.4)) * 1000); continue; }
    if (agora >= ambProximo.get(k)) { tocarSom(k, { volume: a.vol == null ? 1 : a.vol }); ambProximo.set(k, agora + (mn + Math.random() * (mx - mn)) * 1000); }
  }
  for (const k of [...ambProximo.keys()]) if (!chaves.has(k)) ambProximo.delete(k);
  // quem fala fica na frente: o ambiente abaixa enquanto a caixa de fala esta aberta
  if (canais.amb) canais.amb.gain.setTargetAtTime(dialogo && dialogo.ativo ? 0.5 : 1, audioCtx.currentTime, 0.25);
}
function estadoSom() {
  let prontos = 0; for (const b of buffers.values()) if (b) prontos++;
  return { temSons: TEM_SONS, audio: audioCtx ? audioCtx.state : 'desligado', arquivosProntos: prontos, arquivos: buffers.size, erro: audioErro,
    modo: MODOS_SOM[modoSom], ambiente: ambDesejado.map(a => a.som || ('~' + a.pontual)), ambienteTocando: [...ambTocando.keys()] };
}
