// Fotografa a tela da arvore (motor/arvore.js) num celular em pe de mentira (412x915, DPR 2,6, toque). Uso: node ferramentas/ver_capitulos.js <pasta>
const { chromium } = require('playwright'), path = require('path'), pasta = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), cx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true }), p = await cx.newPage(), erros = [];
  p.on('pageerror', e => { erros.push(String(e)); console.log('ERRO', e.stack || String(e)); });
  await p.addInitScript(() => { window.placaDeTeste = true; }); await p.goto('file://' + path.join(__dirname, '..', 'saida', 'jogo.html'), { timeout: 180000 });
  await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none', null, { timeout: 180000 }); await p.evaluate(() => document.getElementById('btAviso18').click()); await p.waitForTimeout(900);
  const foto = n => p.screenshot({ path: path.join(pasta, n + '.png') }), espera = ms => p.waitForTimeout(ms);
  await p.evaluate(() => jogo.comecarHistoria('medio')); await espera(1500); await foto('arvore_0_botao');
  await p.evaluate(() => { jogo.pularCena(); jogo.pularCena(); }); await espera(900); await p.evaluate(() => jogo.arvore.abrir()); await espera(400); await foto('arvore_1_comeco');
  // arrastar com o dedo, com a pagina girada: pra esquerda na tela do jogo = pra cima no aparelho
  const antes = await p.evaluate(() => jogo.arvore.aberta.rola), c = await cx.newCDPSession(p), toque = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await toque('touchStart', 200, 700); for (let y = 690; y > 300; y -= 30) { await toque('touchMove', 200, y); await espera(16); } await espera(150); await toque('touchEnd'); await espera(300);
  console.log('arrastar rola:', antes, '->', await p.evaluate(() => jogo.arvore.aberta.rola)); await foto('arvore_2_trancado');
  await toque('touchStart', 200, 500); await toque('touchEnd'); await espera(150); console.log('tocar numa caixa mostra:', await p.evaluate(() => document.getElementById('avPe').textContent));
  // no meio: ate a avenida, com escolhas e amizade
  await p.evaluate(() => { const A = jogo.arvore; A.fechar(); for (const id of ['mosca', 'pao', 'elevador', 'onibus', 'apartamento', 'rua', 'mercado', 'bloco', 'chegada', 'chaves', 'porta', 'jornal', 'alerta', 'arma1', 'arma2', 'luta', 'depoisDaLuta', 'escada', 'urso', 'garagem', 'carro', 'avenida']) { if (!A.caminho.nos.includes(id)) A.caminho.nos.push(id); if (!jogo.veSalvo().arvore.vistos.includes(id)) jogo.veSalvo().arvore.vistos.push(id); }
    Object.assign(A.caminho.escolhas, { arma1: 'pegar', arma2: 'pegar', fugirOuBarrar: 'fugir', escada: 'abaixar' }); Object.assign(A.caminho.pontos, { porta: { 'frankie+rilley': 1 }, arma1: { 'frankie+lm': -1, 'lm+rilley': 1 }, arma2: { 'frankie+lm': -1 }, urso: { 'chaz+lm': 1, 'frankie+lm': 1 } }); A.abrir({ cap: 0, fim: true }); });
  await espera(300); await foto('arvore_6_fim'); for (const [n, x] of [['arvore_3_antes', 0], ['arvore_4_antes2', 780], ["arvore_5_durante", 1900], ["arvore_5b_durante2", 2620]]) { await p.evaluate(x => jogo.arvore.rolar(x), x); await espera(150); await foto(n); }
  await p.evaluate(() => { jogo.arvore.fechar(); }); await p.setViewportSize({ width: 1280, height: 800 }); await espera(300); await p.evaluate(() => jogo.arvore.abrir({ cap: 0, fim: true })); await espera(300); await foto('arvore_7_computador');
  console.log(erros.length ? 'COM ERROS: ' + erros.length : 'sem erros de pagina'); await b.close();
})();
