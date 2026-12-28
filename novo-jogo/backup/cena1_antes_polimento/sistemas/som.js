// SOM: ponto unico pros sons. O jogo chama som('tiro') e aqui decide o que tocar.
// Quais arquivos tocam em cada evento: dados/sons.json (arquivos da pasta sons/ do projeto).

// ---------- ponto unico pra sons (os sons entram depois) ----------
// eventos: passo, pulo, aterrissar, fala_abre, fala_letra, fala_avanca, fala_fecha, escolha,
//          tiro, bomba, recarga, sem_municao, acerto_alvo, alvo_caiu, lata, chumbo_parede, npc_tosse,
//          e das cenas: celular_toque, celular_atende, celular_desliga, elevador_parte, elevador_chega,
//          porta_abre, porta_fecha, chave, catraca, sentar, grito
// pra ligar sons depois: window.aoSom = (evento, dados) => { ... tocar o arquivo ... }
const ultimosSons = [];
function som(evento, dados) {
  ultimosSons.push({ t: +tempo.toFixed(2), evento });
  if (ultimosSons.length > 12) ultimosSons.shift();
  tocarSom(evento);
  if (typeof window.aoSom === 'function') { try { window.aoSom(evento, dados || {}); } catch (e) {} }
}

// ---------- tocar os arquivos (Web Audio) ----------
// Os sons vem embutidos no HTML (base64). Aqui viram audio decodificado e tocam pelo Web Audio,
// que funciona dentro da pagina publicada (o <audio> com data: pode ser bloqueado).
// Celular so libera som depois de um toque: o primeiro toque/tecla liga o audio (ligarAudio).
const SONS = DADOS.sons;   // evento -> { arquivos: [data URI...], volume }
const TEM_SONS = Object.keys(SONS).some(k => (SONS[k].arquivos && SONS[k].arquivos.length) || SONS[k].sintese);
let audioCtx = null, audioErro = '';
const buffers = new Map();   // data URI -> AudioBuffer (ou null enquanto decodifica)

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
function ligarAudio() {
  if (!TEM_SONS) return;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { audioErro = 'navegador sem Web Audio'; console.warn('[som] navegador sem Web Audio'); avisoSom('Este navegador nao toca som'); return; }
    try { audioCtx = new AC(); } catch (e) { audioErro = String(e); console.warn('[som] nao criou o AudioContext', e); avisoSom('Som bloqueado'); return; }
    decodificarTudo();
  }
  if (audioCtx.state !== 'running') {
    audioCtx.resume().then(() => { if (audioCtx.state === 'running') avisoSom(''); })
      .catch(e => { audioErro = String(e); console.warn('[som] navegador nao liberou o som', e); });
  } else avisoSom('');
}
// eventos que o navegador aceita como "o jogador tocou" pra liberar som
for (const ev of ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'])
  window.addEventListener(ev, ligarAudio, true);
if (TEM_SONS) avisoSom('Toque na tela pra ligar o som');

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
        o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + d + 0.02);
      }
      t += d;
    }
  } catch (e) { console.warn('[som] falha na sintese', e); }
}
function tocarSom(evento) {
  const s = SONS[evento];
  if (s && s.sintese && (!s.arquivos || !s.arquivos.length)) {
    if (!audioCtx || audioCtx.state !== 'running') { if (!audioErro) avisoSom('Toque na tela pra ligar o som'); return; }
    tocarSintese(s.sintese); return;
  }
  if (!s || !s.arquivos || !s.arquivos.length) return;
  if (!audioCtx || audioCtx.state !== 'running') { if (!audioErro) avisoSom('Toque na tela pra ligar o som'); return; }
  const b = buffers.get(s.arquivos[Math.floor(Math.random() * s.arquivos.length)]);
  if (!b) return;   // ainda decodificando
  try {
    const fonte = audioCtx.createBufferSource(), volume = audioCtx.createGain();
    fonte.buffer = b; volume.gain.value = s.volume == null ? 1 : s.volume;
    fonte.connect(volume); volume.connect(audioCtx.destination);
    fonte.start();
  } catch (e) { console.warn('[som] falha ao tocar', evento, e); }
}
function estadoSom() {
  let prontos = 0; for (const b of buffers.values()) if (b) prontos++;
  return { temSons: TEM_SONS, audio: audioCtx ? audioCtx.state : 'desligado', arquivosProntos: prontos, arquivos: buffers.size, erro: audioErro };
}
