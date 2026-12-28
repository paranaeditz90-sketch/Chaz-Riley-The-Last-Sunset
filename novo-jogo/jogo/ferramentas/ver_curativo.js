// Fotografa a terceira saida da escada (jogar o curativo pro urso): com e sem o curativo comprado. Uso: node ferramentas/ver_curativo.js <pasta>
const { chromium } = require('playwright'), path = require('path'), pasta = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), cx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await cx.newPage();
  p.on('pageerror', e => { process.exitCode = 1; console.log('ERRO', e.stack || String(e)); }); await p.goto('file://' + path.join(__dirname, '..', 'saida', 'jogo.html'), { timeout: 180000 });
  await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none', null, { timeout: 180000 }); await p.evaluate(() => document.getElementById('btAviso18').click()); await p.waitForTimeout(500);
  const foto = n => p.screenshot({ path: path.join(pasta, n + '.png') });
  for (const tem of [false, true]) {
    await p.evaluate(tem => { const J = jogo; J.comecarHistoria('medio'); J.historia.compras = tem ? ['curativo'] : ['agua']; J.comecarCena('escada6', true); const alvo = J.cena.def.passos.findIndex(s => s.acao === 'decidirEscada'); const tecla = v => { for (const o of [window, document]) o.dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { key: 'ArrowRight', code: 'ArrowRight' })); }; let n = 0, ap = false; while (n++ < 40000 && J.cena.i < alvo) { const D = J.dialogo, a = !D.ativo; if (D.ativo) J.avancarFala(); if (a !== ap) tecla(ap = a); J.atualizar(1 / 60); } tecla(false); }, tem);
    await p.waitForFunction(() => jogo.palco && jogo.palco.decidindo, null, { timeout: 20000 }); await p.waitForTimeout(900); await foto(tem ? 'com_00' : 'sem_00');
    await p.evaluate(() => document.getElementById('plop3').click()); await p.waitForTimeout(120);
    if (!tem) { await foto('sem_01'); await p.evaluate(() => document.getElementById('plop1').click()); await p.waitForFunction(() => !jogo.palco.ativo, null, { timeout: 20000 }); console.log('sem', await p.evaluate(() => [jogo.historia.urso, !!jogo.cena.c6.curado])); continue; }
    for (let i = 1; i < 60; i++) { await foto('com_' + String(i).padStart(2, '0')); if (!await p.evaluate(() => jogo.palco.ativo)) { console.log('com', i, await p.evaluate(() => [jogo.historia.urso, jogo.cena.c6.curado])); for (let k = 0; k < 14; k++) { await p.waitForTimeout(450); await p.evaluate(() => jogo.dialogo.ativo && jogo.avancarFala()); await foto('depois_' + String(k).padStart(2, '0')); } break; } await p.waitForTimeout(90); }
  }
  await b.close();
})();
