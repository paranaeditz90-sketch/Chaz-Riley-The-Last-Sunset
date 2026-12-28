// Confere se a placa de video (motor/placa3d.js) pinta igual ao desenho por codigo. Roda a mesma cena nos dois jeitos, com o relogio e
// o sorteio presos, e compara ponto por ponto. Quem mexer no desenho da 8B ou do palco tem que rodar isto.
// Uso: node ferramentas/comparar_placa.js <c8b | c9 | id da cena> [quadros] [ms por quadro] [a cada quantos compara] [pasta pra guardar os piores]
// Precisa de playwright. A placa aqui e a de mentira do navegador (SwiftShader): serve pra imagem, nao pra velocidade.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [cena = 'c8b', nQ = 600, ms = 33, cada = 20, pasta] = process.argv.slice(2), HTML = path.join(__dirname, '..', 'saida', 'jogo.html');
const PRESO = ([placa, cada]) => {
  try { for (const k of ['AudioContext', 'webkitAudioContext']) Object.defineProperty(window, k, { value: undefined }); } catch (e) {}
  if (placa) window.placaDeTeste = true; else delete window.WebGL2RenderingContext;
  const V = window.__V = { on: false, t: 0, raf: [], tm: new Map(), id: 1e6, k: 0, q: [] }, rn = performance.now.bind(performance), dn = Date.now, w = {}, rr = Math.random; let s = 12345;
  for (const n of ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval']) w[n] = window[n].bind(window);
  performance.now = () => (V.on ? V.t : rn()); Date.now = () => (V.on ? 1.7e12 + V.t : dn()); Math.random = () => (V.on ? (s = s * 16807 % 2147483647) / 2147483647 : rr());
  window.requestAnimationFrame = cb => { if (V.on) { V.raf.push([++V.id, cb]); return V.id; } return w.requestAnimationFrame(ts => { if (V.on) V.raf.push([++V.id, cb]); else cb(ts); }); };
  window.cancelAnimationFrame = i => { V.raf = V.raf.filter(r => r[0] !== i); w.cancelAnimationFrame(i); };
  window.setTimeout = (f, d = 0, ...a) => { if (!V.on) return w.setTimeout(f, d, ...a); V.tm.set(++V.id, { f, a, at: V.t + (+d || 0) }); return V.id; };
  window.setInterval = (f, d, ...a) => { if (!V.on) return w.setInterval(f, d, ...a); V.tm.set(++V.id, { f, a, at: V.t + d, iv: d }); return V.id; };
  window.clearTimeout = window.clearInterval = i => { if (!V.tm.delete(i)) w.clearTimeout(i); };
  const solta = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }), p0 = CanvasRenderingContext2D.prototype.putImageData;
  CanvasRenderingContext2D.prototype.putImageData = function (im, ...a) { if (/^(c8c|plc)$/.test(this.canvas.id) && im.width === 480) V.ult = im; return p0.call(this, im, ...a); };
  const pega = () => {
    const c = [...document.querySelectorAll('.tela3d')].find(c => c.style.display === 'block' && c.offsetParent !== null); let u = V.ult && V.ult.data;
    if (c) { const gl = c.getContext('webgl2'), b = new Uint8Array(518400); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 480, 270, gl.RGBA, gl.UNSIGNED_BYTE, b); u = new Uint8Array(518400); for (let y = 0; y < 270; y++) u.set(b.subarray(y * 1920, y * 1920 + 1920), (269 - y) * 1920); }
    if (!u) return; let t = ''; for (let i = 0; i < u.length; i += 8190) t += String.fromCharCode.apply(null, u.subarray(i, i + 8190)); V.q.push([V.k, !!c, btoa(t)]);
  };
  V.roda = async (n, dt) => { for (let k = 0; k < n; k++) {
    V.t += dt; for (const [i, t] of [...V.tm].sort((a, b) => a[1].at - b[1].at)) if (t.at <= V.t && V.tm.has(i)) { if (t.iv) t.at += Math.max(1, t.iv); else V.tm.delete(i); t.f(...t.a); }
    const q = V.raf; V.raf = []; for (const [, cb] of q) cb(V.t); if (++V.k % cada === 0) pega(); await solta(); await solta(); } };
};
const JOGA = () => {   // quem joga: responde os avisos, anda e escolhe sempre a primeira
  const $ = i => document.getElementById(i), ev = (id, t) => $(id).dispatchEvent(new PointerEvent(t, { pointerId: 7, bubbles: true, cancelable: true })); let t8 = 0, tA = 0, anda = false;
  setInterval(() => {
    const t = performance.now(), P = jogo.palco;
    if (P && P.ativo) { const a = P.avisoAgora, quer = !a && !$('pldir').hidden; if (quer !== anda) { ev('pldir', quer ? 'pointerdown' : 'pointerup'); anda = quer; } if (!a) tA = 0; else if (!tA) tA = t; else if (t - tA > 700) { tA = 0; $('plp').click(); } return; }
    const b = $('c8p'), r = $('c8r1'), quer = (!b.hidden && !/certo|errou/.test(b.className)) || !r.hidden; if (!quer) t8 = 0; else if (!t8) t8 = t; else if (t - t8 > 600) { t8 = 0; if (!r.hidden) r.click(); else ev('cut8b', 'pointerdown'); }
  }, 50);
};
async function roda(placa) {
  const b = await chromium.launch({ args: placa ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] }), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })).newPage(), Q = new Map(); let pela = 0;
  p.on('pageerror', e => console.log('ERRO', String(e))); p.on('console', m => /placa/.test(m.text()) && console.log(m.text().slice(0, 1500)));
  await p.addInitScript(PRESO, [placa, +cada]); await p.goto('file://' + HTML, { timeout: 180000 }); await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none', null, { timeout: 180000 });
  await p.evaluate(() => document.getElementById('btAviso18').click()); await p.waitForTimeout(1500);
  await p.evaluate(c => { const V = __V; V.t = 100000; V.on = true; jogo.comecarHistoria('medio'); jogo.comecarCena({ c8b: 'telhado8b', c9: 'cinema9' }[c] || c, true); }, cena); await p.waitForTimeout(1500); await p.evaluate(JOGA);
  await p.evaluate(d => __V.roda(3, d), +ms); await p.waitForTimeout(placa ? 6000 : 300);   // os programas da placa compilam em tempo de verdade
  for (let k = 0; k < +nQ; k += 100) { await p.evaluate(d => __V.roda(100, d), +ms); for (const [n, g, t] of await p.evaluate(() => __V.q.splice(0))) { Q.set(n, Buffer.from(t, 'base64')); if (g) pela++; } }
  await b.close(); return { Q, pela };
}
(async () => {
  const [A, B] = await Promise.all([roda(false), roda(true)]), R = [];
  for (const [n, a] of A.Q) { const b = B.Q.get(n); if (!b) continue; let algum = 0, forte = 0; for (let i = 22 * 1920; i < 248 * 1920; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) algum++; if (d > 30) forte++; } R.push({ n, algum: algum / 1084.8, forte: forte / 1084.8 }); }
  R.sort((x, y) => x.forte - y.forte); const meio = R[R.length >> 1], pior = R[R.length - 1];
  console.log(cena + ':', R.length, 'quadros comparados,', B.pela, 'pela placa. Pontos com mais de um tom de diferenca: no meio ' + meio.forte.toFixed(3) + '%, pior ' + pior.forte.toFixed(2) + '% (quadro ' + pior.n + '). Com qualquer diferenca: no meio ' + meio.algum.toFixed(2) + '%');
  if (pasta) for (const r of R.slice(-4)) for (const [t, Q] of [['codigo', A.Q], ['placa', B.Q]]) { const q = Q.get(r.n), s = Buffer.alloc(480 * 270 * 3); for (let i = 0, j = 0; i < q.length; i += 4) { s[j++] = q[i]; s[j++] = q[i + 1]; s[j++] = q[i + 2]; } fs.writeFileSync(path.join(pasta, cena + '_' + r.n + '_' + t + '.ppm'), Buffer.concat([Buffer.from('P6 480 270 255\n'), s])); }
  if (!B.pela) { console.log('FALHA a placa nao pintou nenhum quadro'); process.exit(1); } if (pior.forte > 5) { console.log('FALHA diferenca grande demais'); process.exit(1); }
})();
