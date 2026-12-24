// Mede as cenas 2D: quanto cada quadro manda desenhar (copias, retangulos e milhoes de pontos), e compara a imagem de duas versoes do jogo.
// Vale mais que o tempo do computador: no celular cada operacao custa caro. Sai mais ou menos a mesma conta em qualquer maquina.
// Uso: node ferramentas/medir_cenas2d.js conta saida/jogo.html [cena,cena]
//      node ferramentas/medir_cenas2d.js compara antigo.html saida/jogo.html [cena,cena]   (guarda os quadros diferentes em PASTA)
// NQ = quadros por cena, CADA = compara um a cada tantos, PAR = quantas cenas ao mesmo tempo. Precisa de playwright.
// O relogio e o sorteio ficam presos, mas piscada, tremida e a altura da caixa de fala ainda podem dar um quadro ou outro diferente.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const PRESO = conta => {
  try { for (const k of ['AudioContext', 'webkitAudioContext']) Object.defineProperty(window, k, { value: undefined }); } catch (e) {}
  delete window.WebGL2RenderingContext;
  const V = window.__V = { on: false, t: 0, raf: [], tm: new Map(), id: 1e6, k: 0 }, rn = performance.now.bind(performance), dn = Date.now, w = {}, rr = Math.random; let s = 12345;
  for (const n of ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval']) w[n] = window[n].bind(window);
  performance.now = () => (V.on ? V.t : rn()); Date.now = () => (V.on ? 1.7e12 + V.t : dn()); Math.random = () => (V.on ? (s = s * 16807 % 2147483647) / 2147483647 : rr());
  V.semente = v => { s = v % 2147483646 + 1; for (let i = 0; i < 3; i++) s = s * 16807 % 2147483647; };
  window.requestAnimationFrame = cb => { if (V.on) { V.raf.push([++V.id, cb]); return V.id; } return w.requestAnimationFrame(ts => { if (V.on) V.raf.push([++V.id, cb]); else cb(ts); }); };
  window.cancelAnimationFrame = i => { V.raf = V.raf.filter(r => r[0] !== i); w.cancelAnimationFrame(i); };
  window.setTimeout = (f, d = 0, ...a) => { if (!V.on) return w.setTimeout(f, d, ...a); V.tm.set(++V.id, { f, a, at: V.t + (+d || 0) }); return V.id; };
  window.setInterval = (f, d, ...a) => { if (!V.on) return w.setInterval(f, d, ...a); V.tm.set(++V.id, { f, a, at: V.t + d, iv: d }); return V.id; };
  window.clearTimeout = window.clearInterval = i => { if (!V.tm.delete(i)) w.clearTimeout(i); };
  V.quadro = dt => {
    V.t += dt; for (const [i, t] of [...V.tm].sort((a, b) => a[1].at - b[1].at)) if (t.at <= V.t && V.tm.has(i)) { if (t.iv) t.at += Math.max(1, t.iv); else V.tm.delete(i); t.f(...t.a); }
    V.k++; V.semente(V.k * 7919 + 17); const q = V.raf; V.raf = []; for (const [, cb] of q) cb(V.t);
  };
  // ---- contador ----
  const N = window.__N = { on: false, zera() { Object.assign(N, { di: 0, diMp: 0, fr: 0, frMp: 0, odi: 0, odiMp: 0, ofr: 0, ofrMp: 0, tr: 0, ult: null, out: 0, mul: 0 }); } }; N.zera();
  if (!conta) return;
  const P = CanvasRenderingContext2D.prototype, E = new WeakMap(), est = c => { let e = E.get(c); if (!e || e.w !== c.canvas.width || e.h !== c.canvas.height) { e = { w: c.canvas.width, h: c.canvas.height, clip: null, pilha: [], cam: null }; E.set(c, e); } return e; };
  const caixa = (c, x, y, w, h) => { const m = c.getTransform(), X = [x, x + w, x, x + w].map((a, i) => m.a * a + m.c * (i < 2 ? y : y + h) + m.e), Y = [x, x + w, x, x + w].map((a, i) => m.b * a + m.d * (i < 2 ? y : y + h) + m.f); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
  const inter = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  const area = (c, x, y, w, h) => { const e = est(c); let b = inter(caixa(c, x, y, w, h), [0, 0, e.w, e.h]); if (e.clip) b = inter(b, e.clip); return Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]); };
  const som = (c, tipo, a) => { if (!N.on) return; const t = c.canvas.id === 'tela' || c.canvas.__tela; if (N.ult !== c) { N.tr++; N.ult = c; } if (tipo === 'fr') { if (t) { N.fr++; N.frMp += a; } else { N.ofr++; N.ofrMp += a; } } else if (tipo === 'di') { if (t) { N.di++; N.diMp += a; } else { N.odi++; N.odiMp += a; } if (c.globalCompositeOperation !== 'source-over') N.mul += a; } else N.out++; };
  const o = {}; for (const k of ['fillRect', 'clearRect', 'drawImage', 'save', 'restore', 'beginPath', 'rect', 'clip', 'fill', 'stroke', 'fillText', 'getImageData', 'putImageData']) o[k] = P[k];
  P.fillRect = function (x, y, w, h) { som(this, 'fr', N.on ? area(this, x, y, w, h) : 0); return o.fillRect.call(this, x, y, w, h); };
  P.clearRect = function (x, y, w, h) { som(this, 'fr', N.on ? area(this, x, y, w, h) : 0); return o.clearRect.call(this, x, y, w, h); };
  P.drawImage = function (im, ...a) { let r = a.length === 8 ? a.slice(4) : a.length === 4 ? a : [a[0], a[1], im.width, im.height]; som(this, 'di', N.on ? area(this, ...r) : 0); return o.drawImage.call(this, im, ...a); };
  P.save = function () { const e = est(this); e.pilha.push(e.clip); return o.save.call(this); };
  P.restore = function () { const e = est(this); if (e.pilha.length) e.clip = e.pilha.pop(); return o.restore.call(this); };
  P.beginPath = function () { est(this).cam = null; return o.beginPath.call(this); };
  P.rect = function (x, y, w, h) { const e = est(this), b = caixa(this, x, y, w, h); e.cam = e.cam ? [Math.min(b[0], e.cam[0]), Math.min(b[1], e.cam[1]), Math.max(b[2], e.cam[2]), Math.max(b[3], e.cam[3])] : b; return o.rect.call(this, x, y, w, h); };
  P.clip = function (...a) { const e = est(this); if (e.cam) e.clip = e.clip ? inter(e.clip, e.cam) : e.cam; return o.clip.apply(this, a); };
  for (const k of ['fill', 'stroke', 'fillText', 'getImageData', 'putImageData']) P[k] = function (...a) { som(this, 'o', 0); return o[k].apply(this, a); };
};
// robo de dentro da pagina: um quadro
const ROBO = () => {
  let k = 0; const R = window.__R = { op: { arma1: 0, arma2: 0, fugirOuBarrar: 1 } }, J = window.jogo, E = J.ent;
  R.passo = () => {
    const c = J.cena; k++; if (!c.ativa) { E.dirT = E.esqT = false; return; } const d = J.dialogo, K = c.c7 || {}, joga = !d.ativo && c.esperando && c.esperando.tipo === 'jogavel'; let dir = 0;
    if (d.escolha) { if (d.t > 0.6) J.escolher(R.op[d.escolha] || 0); }
    else if (d.ativo && d.mostrado >= d.texto.length && k % 45 === 0) J.avancarFala();
    if (c.luta && c.luta.ativa && k % 12 === 0) J.atirarNaLuta();
    if (joga) { dir = 1; if (c.c6 && c.c6.juntar) dir = Math.sign(c.c6.juntar.x - c.atores.lm.x); const t = K.acao && K.acao.texto; if (c.id === 'avenida7' && t === 'Empurrar') J.fazerAcaoCena();
      if (c.id === 'posto8') { const G = K.posto, lm = c.atores.lm, cfg = c.def.posto8, p = cfg.pontos.find(p => !G.pegos[p.id]); const alvo = p ? p.x : G.cheios && (G.cheios >= 2 || !G.vazios) ? cfg.carro : G.entregues >= 3 ? cfg.carro : cfg.caminhao; if (t && (t === 'Procurar' || t === 'Encher galão' && alvo === cfg.caminhao || t === 'Empurrar' || /^Ir/.test(t) && G.entregues >= 3)) J.fazerAcaoCena(); dir = Math.abs(alvo - lm.x) < 8 ? 0 : Math.sign(alvo - lm.x); } }
    if (c.c6 && c.c6.decidindo && c.tPasso > 0.5) J.decidirEscada('tempo');
    E.dirT = dir > 0; E.esqT = dir < 0;
  };
};
async function abrir(html, conta, op = {}) {
  const b = await chromium.launch({ args: op.args || [] }), p = await (await b.newContext({ viewport: { width: 412, height: 830 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => console.log('ERRO', html.split('/').pop(), String(e).slice(0, 300)));
  await p.addInitScript(PRESO, conta); await p.goto('file://' + html, { timeout: 180000 });
  await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none', null, { timeout: 180000 });
  await p.evaluate(() => { const b = document.getElementById('btAviso18'); b && b.click(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { document.getElementById('tela').__tela = true; const V = __V; V.t = 100000; V.on = true; V.fotoG = Object.assign(document.createElement('canvas'), {}).getContext('2d', { willReadFrequently: true }); });
  for (let i = 0; i < 200 && !(await p.evaluate(() => __V.raf.length)); i++) await new Promise(r => setTimeout(r, 50)); await p.evaluate(ROBO); return { b, p };
}
const [modo, ...r] = process.argv.slice(2).map((a, i) => (i && /\.html$/.test(a) ? path.resolve(a) : a));
const TODAS = 'origem elevador onibus apartamento rua mercado bloco apartamento2 apartamento3 corredor4 apartamento4 apartamento5 apartamento6 escada6 garagem6 carro7 avenida7 carro8 posto8 foto8 sitio6 duto6 corredor6 fogueira6 mundo'.split(' ');
const NQ = +(process.env.NQ || 900), CADA = +(process.env.CADA || 30), PAR = +(process.env.PAR || 4), RND = process.env.LEVE;
async function comeca(p, c) { await p.evaluate(c => { const V = __V; V.k = 0; V.t = 100000 + 1e6; V.semente(99); if (c === 'mundo') jogo.comecarMundo(); else { jogo.comecarHistoria('medio'); if (jogo.historia) jogo.historia.galoes = 2; jogo.comecarCena(c, true); } for (let i = 0; i < 3; i++) { __V.quadro(1000 / 60); } }, c); }
(async () => {
  if (modo === 'conta') {
    const html = r[0], cenas = r[1] ? r[1].split(',') : TODAS, fila = [...cenas], out = {};
    await Promise.all(Array.from({ length: PAR }, async () => { while (fila.length) { const c = fila.shift(), { b, p } = await abrir(html, true); await comeca(p, c);
      out[c] = await p.evaluate(([NQ, c]) => { const N = __N, S = [], fim = {}; for (let k = 0; k < NQ; k++) { if (c !== 'mundo' && (!jogo.cena.ativa || jogo.cena.id !== c)) break; __R.passo(); N.zera(); N.on = true; __V.quadro(1000 / 60); N.on = false; if (k > 60) S.push({ ...N, ult: 0 }); }
        const m = {}; for (const k of ['di', 'diMp', 'fr', 'frMp', 'odi', 'odiMp', 'ofr', 'ofrMp', 'tr', 'mul', 'out']) m[k] = S.reduce((a, s) => a + s[k], 0) / Math.max(1, S.length); const T = S.map(s => (s.diMp + s.frMp + s.odiMp + s.ofrMp) / 1e6).sort((a, b) => a - b), F = S.map(s => s.di + s.fr + s.odi + s.ofr).sort((a, b) => a - b); m.n = S.length; m.p95mp = T[Math.floor(T.length * .95)]; m.p95op = F[Math.floor(F.length * .95)]; return m; }, [NQ, c]); await b.close(); } }));
    console.log('cena           quadros | tela: img   Mpx   ret   Mpx | fora: img   Mpx   ret   Mpx | trocas mistura | TOTAL ops  Mpx  (p95 ops Mpx)');
    for (const c of cenas) { const m = out[c]; if (!m || !m.n) { console.log(c, 'sem quadros'); continue; } const f = (v, n, d = 0) => v.toFixed(d).padStart(n); console.log(c.padEnd(14), f(m.n, 6), ' |', f(m.di, 9), f(m.diMp / 1e6, 6, 2), f(m.fr, 5), f(m.frMp / 1e6, 5, 2), '|', f(m.odi, 9), f(m.odiMp / 1e6, 5, 2), f(m.ofr, 5), f(m.ofrMp / 1e6, 5, 2), '|', f(m.tr, 5), f(m.mul / 1e6, 6, 2), ' |', f(m.di + m.fr + m.odi + m.ofr, 7), f((m.diMp + m.frMp + m.odiMp + m.ofrMp) / 1e6, 6, 2), f(m.p95op || 0, 7), f(m.p95mp || 0, 5, 2)); }
    if (process.env.SAI) fs.writeFileSync(process.env.SAI, JSON.stringify(out));
  } else {
    const [A, B, cs] = r, cenas = cs ? cs.split(',') : TODAS, fila = [...cenas], pasta = process.env.PASTA || path.join(require('os').tmpdir(), 'cenas2d'); fs.mkdirSync(pasta, { recursive: true }); const out = {};
    await Promise.all(Array.from({ length: PAR }, async () => { while (fila.length) { const c = fila.shift(), X = await Promise.all([abrir(A, false), abrir(B, false)]); for (const x of X) await comeca(x.p, c);
      if (process.env.OP) for (const x of X) await x.p.evaluate(o => Object.assign(__R.op, o), JSON.parse(process.env.OP));
      const res = []; for (let k = 0; k < NQ; k += CADA) {
        const F = await Promise.all(X.map(x => x.p.evaluate(([CADA, c]) => { for (let i = 0; i < CADA; i++) { if (c !== 'mundo' && (!jogo.cena.ativa || jogo.cena.id !== c)) return null; __R.passo(); __V.quadro(1000 / 60); } const t = document.getElementById('tela'), g = __V.fotoG; if (g.canvas.width !== t.width || g.canvas.height !== t.height) { g.canvas.width = t.width; g.canvas.height = t.height; } g.drawImage(t, 0, 0); return { u: g.canvas.toDataURL('image/png'), w: t.width, h: t.height }; }, [CADA, c])));
        if (!F[0] || !F[1]) { if (!!F[0] !== !!F[1]) res.push({ k, sai: true }); break; }
        const d = await X[0].p.evaluate(async ([a, b]) => { const L = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); }; const A = await L(a), B = await L(b); if (A.width !== B.width) return { tam: true }; const x = A.data, y = B.data; let n1 = 0, n4 = 0, n16 = 0, mx = 0; const cx = [1e9, 1e9, -1, -1]; for (let i = 0; i < x.length; i += 4) { const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])); if (d) n1++; if (d > 4) n4++; if (d > 16) { n16++; const px = i / 4 % A.width, py = Math.floor(i / 4 / A.width); cx[0] = Math.min(cx[0], px); cx[1] = Math.min(cx[1], py); cx[2] = Math.max(cx[2], px); cx[3] = Math.max(cx[3], py); } if (d > mx) mx = d; } const t = x.length / 400; return { n1: n1 / t, n4: n4 / t, n16: n16 / t, mx, cx }; }, [F[0].u, F[1].u]);
        res.push({ k: k + CADA, ...d }); if (d.n4 > 0.02 || d.tam) { const b = f => Buffer.from(f.u.split(',')[1], 'base64'); fs.writeFileSync(`${pasta}/${c}_${k + CADA}_a.png`, b(F[0])); fs.writeFileSync(`${pasta}/${c}_${k + CADA}_b.png`, b(F[1])); }
      }
      out[c] = res; for (const x of X) await x.b.close(); const P = [...res].sort((a, b) => (b.n4 || 0) - (a.n4 || 0))[0] || {}; console.log(c.padEnd(14), String(res.length).padStart(3), 'comparados | pior: quadro', P.k, ' >0:', (P.n1 || 0).toFixed(2) + '%', ' >4:', (P.n4 || 0).toFixed(3) + '%', ' >16:', (P.n16 || 0).toFixed(3) + '%', 'max', Math.max(...res.map(r => r.mx || 0)), P.cx && P.cx[2] >= 0 ? 'caixa ' + P.cx.join() : '', '| com >4 em', res.filter(r => r.n4 > 0.02).length, res.some(r => r.sai) ? 'SAIU EM TEMPO DIFERENTE' : '', res.some(r => r.tam) ? 'TAMANHO' : ''); } }));
  }
})().catch(e => { console.error(e); process.exit(1); });
