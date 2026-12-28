// Fotografa as COSTURAS do capitulo 1 (a hora em que a cena vira jogo, escolha ou outra cena) quadro a quadro, num celular em pe de mentira.
// Uma tira de fotos por costura, pra comparar com o Detroit (planos/estudo_detroit_zomboid.md).
// Uso: node ferramentas/ver_costuras.js <pasta> [escada] [garagem]   (sem nome: todas)
const { chromium } = require('playwright'), path = require('path'), pasta = process.argv[2] || '.', quais = process.argv.slice(3), quer = n => !quais.length || quais.includes(n);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), cx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await cx.newPage(), erros = [];
  p.on('pageerror', e => { erros.push(String(e)); console.log('ERRO', e.stack || String(e)); });
  await p.addInitScript(() => { window.placaDeTeste = true; }); await p.goto('file://' + path.join(__dirname, '..', 'saida', 'jogo.html'), { timeout: 180000 });
  await p.waitForFunction(() => window.jogo && document.getElementById('carregando').style.display === 'none', null, { timeout: 180000 }); await p.evaluate(() => document.getElementById('btAviso18').click()); await p.waitForTimeout(600);
  // roda a historia depressa ate o passo pedido da cena, respondendo o que aparecer
  const ate = (cena, acao, antes = 0) => p.evaluate(([cena, acao, antes]) => { const J = jogo; J.comecarHistoria('medio'); J.comecarCena(cena, true); const alvo = J.cena.def.passos.findIndex(s => s.acao === acao) - antes; let n = 0, ap = false; const tecla = v => { if (v === ap) return; ap = v; for (const o of [window, document]) o.dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { key: 'ArrowRight', code: 'ArrowRight' })); }; while (n++ < 40000 && J.cena.i < alvo) { const D = J.dialogo; if (D.ativo && D.escolha && D.t > 0.4) J.escolher(0); else if (D.ativo) J.avancarFala(); const anda = !D.ativo && J.cena.esperando && J.cena.esperando.tipo === 'jogavel', junta = J.cena.c6 && J.cena.c6.juntar; tecla(anda && !(junta && junta.x < J.cena.atores.lm.x)); J.atualizar(1 / 60); } tecla(false); return [J.cena.id, J.cena.i, alvo]; }, [cena, acao, antes]);
  const tira = async (nome, n, ms) => { for (let i = 0; i < n; i++) { await p.screenshot({ path: path.join(pasta, 'c_' + nome + '_' + String(i).padStart(2, '0') + '.png') }); await p.waitForTimeout(ms); } };
  const no3d = () => p.waitForFunction(() => jogo.palco && jogo.palco.ativo, null, { timeout: 9000 }).catch(() => console.log('nao entrou no palco'));
  if (quer('escada')) {   // cena 2D > por cima do ombro, tempo quase parado > de volta pra cena 2D
    console.log('escada', await ate('escada6', 'decidirEscada', 1)); await tira('escada_a', 14, 90); await no3d(); await tira('escada_b', 6, 60); await p.waitForFunction(() => jogo.palco.decidindo, null, { timeout: 9000 }); await tira('escada_c', 3, 700);
    await p.evaluate(() => document.getElementById('plop1').click()); await tira('escada_d', 16, 130);
  }
  if (quer('garagem')) { console.log('garagem', await ate('garagem6', 'arrancar')); await tira('garagem', 24, 260); }
  console.log(erros.length ? 'COM ERROS: ' + erros.length : 'sem erros de pagina'); await b.close();
})();
