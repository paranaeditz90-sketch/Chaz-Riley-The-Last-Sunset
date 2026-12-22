/* ---------- menu inicial: os quatro em volta da fogueira, olhando as estrelas ----------
   Tela propria (#inicio), desenhada em baixa resolucao e ampliada pelo CSS: pixel de verdade e barato de desenhar.
   O jogo fica parado enquanto ele esta aberto (motor/laco.js). */
const inicioEl = el('inicio'), inicioTela = el('inicioTela');
let noMenu = false, menuT = 0, fundoMenu = null, medidaMenu = '', faiscas = [], loopMusica = null, loopFogueira = null;
const PAGINAS = ['pgMenu', 'pgPersonagem', 'pgDificuldade', 'pgCreditos'];
const RODA = [   // quem, distancia do fogo, altura em relacao ao chao, virado pra esquerda, atraso do ciclo. Os de tras primeiro
  ['rilley', -43, -11, false, 1.7], ['lm', 43, -11, true, 0.6], ['chaz', -87, 4, false, 0], ['frankie', 90, 4, true, 2.9]];
const CICLO = [[0, 1.1], [1, 0.45], [2, 0.8], [3, 0.8], [4, 0.14], [3, 0.5], [5, 0.45]];   // quadros de *_estrelas: 4 e o piscar
const sombraMenu = novoCanvas(80, 64), sm = sombraMenu.getContext('2d');
const contornoMenu = novoCanvas(80, 64), cm = contornoMenu.getContext('2d');
// a silhueta de um quadro numa cor so, pra fazer o filete de luz em volta
function silhueta(img, q, cor) {
  cm.globalCompositeOperation = 'source-over'; cm.clearRect(0, 0, 80, 64); cm.drawImage(img, q * 80, 0, 80, 64, 0, 0, 80, 64);
  cm.globalCompositeOperation = 'source-in'; cm.fillStyle = cor; cm.fillRect(0, 0, 80, 64);
  return contornoMenu;
}

function quadroCiclo(t) {
  let x = t % CICLO.reduce((s, c) => s + c[1], 0);
  for (const [q, d] of CICLO) { if (x < d) return q; x -= d; }
  return 0;
}
function medirMenu() {
  const dpr = window.devicePixelRatio || 1, cw = window.innerWidth, ch = window.innerHeight;
  const esc = Math.max(2, Math.floor(Math.min(cw * dpr / 250, ch * dpr / 200)));
  const w = Math.ceil(cw * dpr / esc), h = Math.ceil(ch * dpr / esc), chave = w + 'x' + h + 'x' + esc;
  if (chave === medidaMenu) return;
  medidaMenu = chave;
  inicioTela.width = w; inicioTela.height = h;
  inicioTela.style.width = (w * esc / dpr) + 'px'; inicioTela.style.height = (h * esc / dpr) + 'px';
  const gy = h > w ? Math.round(h * 0.64) : h - 70;
  fundoMenu = { w, h, gy, cx: Math.round(w / 2), img: pintarFundoMenu(w, h, gy), pisca: [] };
  for (let i = 0; i < Math.round(w * gy / 900); i++)
    fundoMenu.pisca.push({ x: Math.floor(hash(i, 3, 11) * w), y: Math.floor(hash(i, 5, 17) * (gy - 50)), v: 0.6 + hash(i, 7, 2) * 2.2, f: hash(i, 9, 4) * 6, grande: hash(i, 1, 8) > 0.86 });
}
// tudo que nao se mexe: ceu em faixas, via lactea, lua, morros, pinheiros e o chao
function pintarFundoMenu(w, h, gy) {
  const c = novoCanvas(w, h), g = c.getContext('2d');
  const CEU = ['#0a0e26', '#0e1332', '#13183f', '#1a1e4a', '#222253', '#2d285a', '#3a2d5f', '#493362'];
  for (let i = 0; i < CEU.length; i++) {
    const y0 = Math.floor(gy * i / CEU.length), y1 = Math.floor(gy * (i + 1) / CEU.length);
    g.fillStyle = CEU[i]; g.fillRect(0, y0, w, y1 - y0);
    if (i + 1 < CEU.length) { g.fillStyle = CEU[i + 1]; for (let x = 0; x < w; x += 2) { g.fillRect(x, y1 - 1, 1, 1); g.fillRect(x + 1, y1 - 3, 1, 1); } }
  }
  for (let i = 0; i < w * 3; i++) {   // via lactea: poeira numa faixa inclinada
    const u = hash(i, 2, 21), d = (hash(i, 4, 23) + hash(i, 6, 29) - 1) * gy * 0.16;
    g.fillStyle = hash(i, 8, 31) > 0.85 ? 'rgba(214,208,255,.45)' : 'rgba(150,140,220,.2)';
    g.fillRect(Math.floor(u * w), Math.floor(gy * (0.62 - u * 0.48) + d), 1, 1);
  }
  for (let i = 0; i < Math.round(w * gy / 260); i++) {
    g.fillStyle = hash(i, 11, 5) > 0.8 ? 'rgba(255,240,214,.75)' : 'rgba(196,204,255,.55)';
    g.fillRect(Math.floor(hash(i, 13, 7) * w), Math.floor(hash(i, 17, 9) * (gy - 30)), 1, 1);
  }
  const lx = Math.round(w * 0.82), ly = Math.round(gy * (h > w ? 0.33 : 0.24));   // lua minguante
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++)
    if (x * x + y * y <= 81 && (x + 5) * (x + 5) + (y + 3) * (y + 3) > 70) { g.fillStyle = x * x + y * y > 56 ? '#cfc9a8' : '#efe9c6'; g.fillRect(lx + x, ly + y, 1, 1); }
  for (let x = 0; x < w; x++) {
    let y = gy - 36 - Math.round(10 * Math.sin(x * 0.021 + 1) + 6 * Math.sin(x * 0.057));
    g.fillStyle = '#1c1a3c'; g.fillRect(x, y, 1, gy - y);
    y = gy - 17 - Math.round(7 * Math.sin(x * 0.033 + 4) + 4 * Math.sin(x * 0.09));
    g.fillStyle = '#12132b'; g.fillRect(x, y, 1, gy - y);
  }
  const pinheiro = (x, base, alt, cor) => {
    g.fillStyle = cor;
    for (let r = 0; r < alt; r++) { const meia = Math.round((r / alt) * alt * 0.2 + (r % 9) * 0.8); g.fillRect(x - meia, base - alt + r, meia * 2 + 1, 1); }
    g.fillRect(x - 2, base, 4, 4);
  };
  const cx = w / 2;
  for (let i = 0; i < w / 14; i++) { const x = Math.floor(hash(i, 19, 41) * w); if (Math.abs(x - cx) > 62) pinheiro(x, gy - 2, 22 + Math.floor(hash(i, 23, 43) * 22), '#0c0f23'); }
  for (const [x, alt] of [[6, 84], [24, 58], [w - 7, 92], [w - 27, 60]]) pinheiro(x, gy + 1, alt, '#070a17');
  g.fillStyle = '#141d1b'; g.fillRect(0, gy, w, h - gy);
  g.fillStyle = '#101716'; g.fillRect(0, gy + 16, w, h - gy - 16);
  for (let i = 0; i < w; i++) {
    g.fillStyle = '#26361f'; if (hash(i, 29, 3) > 0.55) g.fillRect(i, gy - (hash(i, 31, 5) > 0.8 ? 2 : 1), 1, 3);
    g.fillStyle = '#1b2620'; g.fillRect(Math.floor(hash(i, 37, 7) * w), gy + 4 + Math.floor(hash(i, 41, 11) * (h - gy - 4)), 2, 1);
  }
  return c;
}
// um dos quatro: azulado pela noite e com a luz laranja do lado do fogo
function sentadoNoFogo(img, q, ladoFogo) {
  sm.globalCompositeOperation = 'source-over'; sm.clearRect(0, 0, 80, 64);
  sm.drawImage(img, q * 80, 0, 80, 64, 0, 0, 80, 64);
  sm.globalCompositeOperation = 'source-atop';
  sm.fillStyle = 'rgba(22,24,78,.17)'; sm.fillRect(0, 0, 80, 64);
  const luz = sm.createLinearGradient(ladoFogo > 0 ? 74 : 6, 0, ladoFogo > 0 ? 18 : 62, 0);
  luz.addColorStop(0, 'rgba(255,146,54,.40)'); luz.addColorStop(1, 'rgba(255,146,54,0)');
  sm.fillStyle = luz; sm.fillRect(0, 0, 80, 64);
  sm.globalCompositeOperation = 'destination-over';   // filete: laranja do lado do fogo, azul da lua por cima
  sm.drawImage(silhueta(img, q, '#d9772f'), ladoFogo, 0);
  sm.drawImage(silhueta(img, q, '#7180c8'), -ladoFogo, -1);
  sm.globalCompositeOperation = 'source-over';
  return sombraMenu;
}
function pintarFogueira(g, cx, base, t) {
  for (let i = -3; i <= 3; i++) { g.fillStyle = i % 2 ? '#47434f' : '#5d5764'; g.fillRect(cx + i * 5 - 2, base - 2 + (Math.abs(i) > 2 ? -1 : 1), 4, 3); }
  for (let k = 0; k < 14; k++) { g.fillStyle = k % 5 ? '#43271a' : '#6b3f24'; g.fillRect(cx - 12 + k, base - 3 - Math.floor(k / 3), 3, 3); g.fillRect(cx + 10 - k, base - 3 - Math.floor(k / 3), 3, 3); }
  for (const [cor, meia, alt] of [['#b8361a', 13, 34], ['#f0831f', 9, 25], ['#ffd45e', 5, 16], ['#fff3c2', 2, 8]]) {
    g.fillStyle = cor;
    for (let x = -meia; x <= meia; x++) {
      const onda = Math.sin(t * 9 + x * 0.9 + meia) * 0.18 + Math.sin(t * 13.7 - x * 1.7) * 0.14 + Math.sin(t * 4.3 + x * 0.3) * 0.1;
      const alto = Math.max(1, Math.round(alt * (1 - x * x / (meia * meia + 5)) * (1 + onda)));
      g.fillRect(cx + x, base - 5 - alto, 1, alto);
    }
  }
}
function desenharInicio(dt) {
  medirMenu(); menuT += dt;
  if (audioPronto()) {
    if (!loopMusica) loopMusica = abrirLoop('musica_menu', { canal: 'amb', entra: 1.4 });
    if (!loopFogueira) loopFogueira = abrirLoop('amb_fogueira', { canal: 'amb', entra: 0.7 });
  }
  el('inicioSom').style.display = audioPronto() ? 'none' : 'block';
  if (ambDesejado.length) somAmbiente([]);   // o fundo do jogo fica quieto no menu
  const t = menuT, { w, h, gy, cx, img, pisca } = fundoMenu, g = inicioTela.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  for (const s of pisca) {
    const a = 0.5 + 0.5 * Math.sin(t * s.v + s.f); if (a < 0.45) continue;
    g.fillStyle = 'rgba(240,238,255,' + a.toFixed(2) + ')'; g.fillRect(s.x, s.y, 1, 1);
    if (s.grande && a > 0.75) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
  }
  const volta = t % 9, n = Math.floor(t / 9);   // estrela cadente de vez em quando
  if (volta < 0.7) {
    const x0 = w * (0.2 + hash(n, 3, 3) * 0.6), y0 = gy * (0.1 + hash(n, 5, 5) * 0.3);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,250,225,' + ((1 - i / 14) * (1 - volta)).toFixed(2) + ')'; g.fillRect(Math.round(x0 + volta * 120 - i * 2), Math.round(y0 + volta * 56 - i), 2, 1); }
  }
  const tremor = 1 + Math.sin(t * 11) * 0.07 + Math.sin(t * 5.3) * 0.05, fogoY = gy + 6;
  g.globalCompositeOperation = 'lighter';
  const brilho = g.createRadialGradient(cx, fogoY - 10, 4, cx, fogoY - 10, 120 * tremor);
  brilho.addColorStop(0, 'rgba(255,136,44,.34)'); brilho.addColorStop(0.45, 'rgba(200,90,40,.12)'); brilho.addColorStop(1, 'rgba(160,70,40,0)');
  g.fillStyle = brilho; g.fillRect(cx - 130, fogoY - 140, 260, 200);
  g.globalCompositeOperation = 'source-over';
  let fogoPronto = false;
  for (const [quem, dx, dy, esquerda, atraso] of RODA) {
    if (dy > 0 && !fogoPronto) { pintarFogueira(g, cx, fogoY, t); fogoPronto = true; }
    const folha = (esquerda ? espelho : imgs)[quem + 'Estrelas']; if (!folha) continue;
    const x = cx + dx - 40, y = gy + dy - 62;
    g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(cx + dx - 26, gy + dy - 1, 52, 2); g.fillRect(cx + dx - 20, gy + dy + 1, 40, 1);
    g.drawImage(sentadoNoFogo(folha, quadroCiclo(t + atraso), dx < 0 ? 1 : -1), Math.round(x), Math.round(y));
  }
  if (faiscas.length < 16 && Math.random() < dt * 9) faiscas.push({ x: cx + (Math.random() - 0.5) * 12, y: fogoY - 20, vx: (Math.random() - 0.5) * 9, vy: -14 - Math.random() * 20, vida: 1 });
  for (const f of faiscas) { f.x += f.vx * dt + Math.sin(t * 3 + f.y * 0.1) * dt * 6; f.y += f.vy * dt; f.vida -= dt * 0.55; if (f.vida > 0) { g.fillStyle = f.vida > 0.55 ? '#ffd45e' : '#e0601f'; g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); } }
  faiscas = faiscas.filter(f => f.vida > 0);
  for (let i = 0; i < 4; i++) {   // fumaca
    const u = (t * 0.17 + i / 4) % 1;
    g.fillStyle = 'rgba(170,160,190,' + (0.14 * (1 - u)).toFixed(3) + ')';
    const lado = 3 + Math.round(u * 6); g.fillRect(Math.round(cx + Math.sin(t * 0.8 + i * 2) * u * 12 - lado / 2), Math.round(fogoY - 30 - u * 70), lado, lado);
  }
  for (let i = 0; i < 7; i++) {   // vagalumes
    const a = Math.sin(t * (0.7 + i * 0.13) + i * 4); if (a < 0.2) continue;
    g.fillStyle = 'rgba(206,255,140,' + (a * 0.85).toFixed(2) + ')';
    g.fillRect(Math.round((hash(i, 43, 2) * w + Math.sin(t * 0.3 + i) * 18) % w), Math.round(gy - 14 - hash(i, 47, 3) * 40 + Math.cos(t * 0.5 + i) * 6), 1, 1);
  }
}

function paginaInicio(nome) { for (const id of PAGINAS) el(id).classList.toggle('ativa', id === nome); }
function abrirInicio() {
  noMenu = true; faiscas = [];
  inicioEl.classList.add('aberto'); document.body.classList.add('noMenu');
  fecharPaineis(); paginaInicio('pgMenu'); soltarTudo();
}
function fecharInicio() {
  noMenu = false;
  inicioEl.classList.remove('aberto'); document.body.classList.remove('noMenu');
  for (const l of [loopMusica, loopFogueira]) if (l) { try { const a = audioCtx.currentTime; l.ganho.gain.setTargetAtTime(0, a, 0.35); l.fonte.stop(a + 1.6); } catch (e) {} }
  loopMusica = loopFogueira = null;
}
function paginaPersonagem() {
  for (const q of ['lm', 'chaz', 'rilley', 'frankie']) {
    const c = el('carta_' + q), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 52, 64);
    if (imgs[q + 'Parado']) g.drawImage(imgs[q + 'Parado'], 0, 0, 52, 64, 0, 0, 52, 64);
  }
  paginaInicio('pgPersonagem');
}
function paginaDificuldade() {
  const chance = SV.infeccao.chance;
  for (const d of ['facil', 'medio', 'dificil', 'hardcore']) el('chance_' + d).textContent = 'infecção por mordida: ' + Math.round(chance[d] * 100) + '%';
  paginaInicio('pgDificuldade');
}
function comecarHistoria(d) {
  mudarDificuldade(d); fecharInicio();
  if (cena.ativa) sairDaCena(false);
  comecarCena(CENA_INICIO);
}
function comecarTeste() { fecharInicio(); if (cena.ativa) sairDaCena(false); somAmbiente(null); }

function clique(id, fn) { const b = el(id); if (b) b.addEventListener('click', ev => { ev.preventDefault(); fn(); }); }
clique('btJogar', paginaPersonagem);
clique('btTeste', comecarTeste);
clique('btCreditos', () => paginaInicio('pgCreditos'));
clique('btSomInicio', () => { el('btSom').click(); el('btSomInicio').textContent = el('btSom').textContent; });
clique('persLm', paginaDificuldade);
for (const d of ['facil', 'medio', 'dificil', 'hardcore']) clique('df_' + d, () => comecarHistoria(d));
clique('voltarPers', () => paginaInicio('pgMenu'));
clique('voltarDif', paginaPersonagem);
clique('voltarCred', () => paginaInicio('pgMenu'));
clique('btInicio', () => { if (cena.ativa) sairDaCena(false); abrirInicio(); });
