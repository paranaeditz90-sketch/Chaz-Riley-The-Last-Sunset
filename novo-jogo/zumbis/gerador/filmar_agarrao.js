// Filma uma cena dos zumbis direto do jogo montado (saida/jogo.html), com canvas de verdade (@napi-rs/canvas).
// Uso: NODE_PATH=/opt/node-tools/node_modules node filmar.js <pasta_saida>   -> quadros PNG
const fs = require('fs'), vm = require('vm'), path = require('path');
const { createCanvas, Image } = require('@napi-rs/canvas');
const SAIDA = process.argv[2] || '/tmp/quadros';
fs.mkdirSync(SAIDA, { recursive: true });
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'jogo', 'saida', 'jogo.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
function el(id) {
  return { id, style: {}, textContent: '', children: [], getContext: () => createCanvas(1, 1).getContext('2d'), width: 0, height: 0, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 0 }), setPointerCapture: noop,
    appendChild(c) { this.children.push(c); }, set innerHTML(v) {}, get innerHTML() { return ''; } };
}
const tela = createCanvas(10, 10); tela.style = {}; tela.addEventListener = noop; tela.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 });
const els = { tela };
const canvasNovo = () => { const c = createCanvas(1, 1); c.style = {}; return c; };
const sandbox = { console, Math, JSON, Date, Object, Array, Map, Set, Proxy, setTimeout, clearInterval, setInterval,
  document: { getElementById: id => els[id] || (els[id] = el(id)), createElement: t => t === 'canvas' ? canvasNovo() : el(t), createTextNode: t => ({ t }), addEventListener: noop, documentElement: {}, body: el('body') },
  navigator: {}, screen: {}, performance: { now: () => 0 }, requestAnimationFrame: noop, Image };
sandbox.window = sandbox; sandbox.innerWidth = 300; sandbox.innerHeight = 200; sandbox.devicePixelRatio = 3; sandbox.addEventListener = noop;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
// Filma so o agarrao de perto: zumbi chega, agarra, o personagem luta e empurra; depois dois zumbis e a mordida.
setTimeout(() => {
  const J = sandbox.jogo, P = J.pers, dt = 1 / 120;
  let n = 0, quadro = 0;
  const foto = () => fs.writeFileSync(path.join(SAIDA, String(n++).padStart(4, '0') + '.png'), tela.toBuffer('image/png'));
  const step = (k) => { for (let i = 0; i < k; i++) { J.atualizar(dt); if (++quadro % 6 === 0) { J.desenhar(); foto(); } } };
  const seg = s => Math.round(s * 120);
  J.desenhar();
  if (J.cenaAtiva()) J.sairDaCena(true);
  J.ligarZumbis(false);
  const c = P[0];
  const por = (e, col) => { e.x = col * 16 + 8 - e.w / 2; e.y = 16 * 16 - e.h; e.vx = e.vy = 0; };
  const novo = (col, olha, id, cab) => { const z = J.novoZumbi({ id, col, chao: 16, cabeca: cab || 0, olha, area: [col - 2, col + 2] }); z.bracos.frente = z.bracos.tras = 3; J.zumbis.push(z); return z; };
  por(c, 62); c.olha = 1; for (const o of P.slice(1)) por(o, 44 - P.indexOf(o) * 2); step(seg(0.4));
  novo(65, -1, 'a', 0);
  step(seg(6.2));
  novo(65, -1, 'b', 2); novo(59, 1, 'c', 0);
  step(seg(5));
  console.log('quadros', n, 'eventos', JSON.stringify(J.montarEstado().eventos.slice(-12).map(e => e.tipo)));
}, 100);
