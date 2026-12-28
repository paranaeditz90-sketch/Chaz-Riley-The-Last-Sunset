// Fotografa a porta da Frankie (corredor4) filmada no palco. Uso: node ferramentas/ver_porta3d.js <pasta>
const { chromium } = require('playwright'), path = require('path'); const pasta = process.argv[2];
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
 p.on('pageerror', e => console.log('ERRO', e.message)); p.on('console', m => m.type() === 'error' && console.log('erro:', m.text())); await p.addInitScript(() => { window.placaDeTeste = true; });
 await p.goto('file://' + path.join(__dirname, '..', 'saida', 'jogo.html')); await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none'); await p.evaluate(() => document.getElementById('btAviso18').click()); await p.waitForTimeout(300);
 await p.evaluate(() => { const J = jogo; J.comecarHistoria('medio'); J.comecarCena('corredor4', true); });
 for (let i = 0; i < 340; i++) { await p.screenshot({ path: `${pasta}/e_${String(i).padStart(3, '0')}.png` }); const e = await p.evaluate(() => jogo.cena.id); if (e !== 'corredor4') break; await p.waitForTimeout(90); }
 console.log(await p.evaluate(() => jogo.cena.id)); await b.close(); })();
