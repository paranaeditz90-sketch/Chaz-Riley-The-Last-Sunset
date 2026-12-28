// RITMO: quanto tempo cada quadro leva, e o que o jogo faz com isso.
// 1. "Mostrar FPS" (Opcoes, fica guardado): quadros por segundo e o pior quadro, na tela, em qualquer parte do jogo.
// 2. Graficos leves: se o aparelho nao da conta por um bom tempo, corta a nitidez; quando sobra tempo de novo, volta. Um engasgo
//    sozinho (abrir uma cena, o celular recebendo mensagem) nao corta nada. Voltou e nao aguentou: espera o dobro antes de tentar outra vez.

// ---------- o mostrador ----------
let mostraFps = false;
try { mostraFps = window.localStorage.getItem('mostrarFps') === '1'; } catch (e) {}
const fpsEl = document.getElementById('fps'), MF = { antes: 0, n: 0, t: 0, pior: 0, piores: [], codigo: 0, nc: 0 };
function opcaoFps() {
  for (const [id, rotulo] of [['btFps', 'FPS: '], ['btFpsJogo', 'Mostrar FPS: ']]) { const b = document.getElementById(id); if (b) b.textContent = rotulo + (mostraFps ? 'sim' : 'não'); }
  if (fpsEl) { fpsEl.hidden = !mostraFps; if (!mostraFps) fpsEl.textContent = ''; } MF.antes = 0; MF.n = MF.t = MF.pior = 0; MF.piores = [];
}
{
  for (const id of ['btFps', 'btFpsJogo']) { const b = document.getElementById(id);
    if (b) b.addEventListener('click', ev => { ev.preventDefault(); mostraFps = !mostraFps; try { window.localStorage.setItem('mostrarFps', mostraFps ? '1' : '0'); } catch (e) {} opcaoFps(); som('botao'); }); }
}
opcaoFps();
document.addEventListener('visibilitychange', () => { MF.antes = 0; });   // o tempo fora do jogo nao e quadro lento
// chamada uma vez por quadro (motor/laco.js), inclusive por baixo da 8B e do palco: mede o intervalo de verdade entre dois quadros
function medirFps(agora) {
  if (!mostraFps || !fpsEl) return;
  const d = agora - MF.antes; if (!MF.antes || d <= 0) { MF.antes = agora; return; }
  MF.antes = agora; MF.n++; MF.t += d; if (d > MF.pior) MF.pior = d;
  if (MF.t < 500) return;
  MF.piores.push(MF.pior); if (MF.piores.length > 6) MF.piores.shift();   // o pior dos ultimos 3 segundos: da tempo de ler
  fpsEl.textContent = Math.round(MF.n * 1000 / MF.t) + ' fps\npior ' + Math.round(Math.max(...MF.piores)) + ' ms' + (MF.nc > 2 ? '\ncódigo ' + (MF.codigo / MF.nc).toFixed(1) + ' ms' : '') + (RENDER === 1 || linhasLeves() ? '\nleve' : '') + (ritmos3d.some(r => r.ligado()) ? (placaUnica && placaUnica.usos !== MF.placa ? '\nplaca de vídeo' : '\nsem placa') : '');
  MF.placa = placaUnica ? placaUnica.usos : 0;   // se a placa pintou algum quadro desde a ultima vez
  MF.n = 0; MF.t = 0; MF.pior = 0; MF.codigo = 0; MF.nc = 0;
}
const ritmos3d = [];
function linhasLeves() { return ritmos3d.some(r => r.leve && r.ligado()); }

// ---------- 8B e palco: desenhar linha sim, linha nao ----------
// ritmo.mede(ms do quadro, dt): atualiza ritmo.leve (0 ou 1). ligado(): se esse desenhista esta na tela
const LEVE = { liga: 24, por: 1, desliga: 13, teto: 60 };
function criarRitmo3d(ligado) {
  const r = { leve: 0, gasto: 0, n: 0, t: 0, espera: 3, volta: 99, ligado,
    zera() { r.leve = 0; r.gasto = 0; r.n = 0; r.t = 0; r.espera = 3; r.volta = 99; },
    mede(ms, dt) {
      r.gasto += (Math.min(ms, LEVE.teto) - r.gasto) * (r.n++ < 20 ? 0.3 : 0.05); r.volta += dt;
      const passou = r.n > 40 && (r.leve ? r.gasto < LEVE.desliga : r.gasto > LEVE.liga); r.t = passou ? r.t + dt : 0;
      if (!r.leve && r.t > LEVE.por) { r.leve = 1; r.t = 0; if (r.volta < 20) r.espera = Math.min(60, r.espera * 2); }
      else if (r.leve && r.t > r.espera) { r.leve = 0; r.t = 0; r.volta = 0; r.gasto *= 1.7; }   // todas as linhas de novo: custa perto disso
    } };
  ritmos3d.push(r); return r;
}

// ---------- o resto do jogo: pixels do canvas por pixel do mundo (RENDER, motor/camera.js) ----------
const QN = { n: 0, lentos: 0, medios: 0, seg: 0, folga: 0, espera: 8, desde: 0, volta: 99, lugar: '', novo: 0 };
function lugarDoRitmo() { return cenaAtiva() ? cena.id : mundoAtivo() ? 'mundo' : chefeAtivo() ? 'chefe' : 'fase'; }
function mudarNitidez(v) { QN.novo = v; QN.seg = QN.folga = 0; if (v === 1) { QN.desde = 0; if (QN.volta < 20) QN.espera = Math.min(120, QN.espera * 2); } else QN.volta = 0; }
const ARRASTA_MS = 40;   // o quadro demorou isso pra voltar, mesmo com o codigo rapido: quem esta atrasando e a pintura. (Celular preso em 30 por segundo da 33: nao conta)
function medirNitidez(codigo, inteiro) {   // uma vez por quadro. codigo: quanto o jogo gastou; inteiro: de um quadro ao outro. So o codigo nao basta: a 5 por segundo ele dizia 0,3 ms
  const ms = inteiro > ARRASTA_MS ? Math.max(codigo, inteiro) : codigo; MF.codigo += codigo; MF.nc++; QN.n++; if (ms > LENTO_MS) QN.lentos++; if (ms > LENTO_MS * 0.6) QN.medios++;
}
function segundoNitidez() {   // uma vez por segundo. Conta quadros, nao a media: um quadro de meio segundo e um quadro lento so
  if (QN.n) { QN.seg = QN.lentos > QN.n * 0.6 ? QN.seg + 1 : 0; QN.folga = QN.medios < QN.n * 0.1 ? QN.folga + 1 : 0; }
  QN.n = QN.lentos = QN.medios = 0; QN.desde++; QN.volta++;
  const l = lugarDoRitmo(), mudou = l !== QN.lugar; QN.lugar = l;
  if (RENDER > 1) { if (QN.seg >= 3) { mudarNitidez(1); evento('graficos_leves', { ms: msAtual }); } }
  else if (QN.desde >= QN.espera && (mudou || QN.folga >= 4)) { mudarNitidez(2); evento('graficos_nitidos', { ms: msAtual }); }
}
function aplicarNitidez() {   // no comeco do quadro: trocar o tamanho do canvas apaga o que estava pintado
  if (!QN.novo) return; RENDER = QN.novo; QN.novo = 0; calcularVista();
}
