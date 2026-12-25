// Fotografa a conversa da mochila (sistemas/mochila3d.js) sem navegador. Uso: NODE_PATH=... node ferramentas/ver_mochila3d.js <pasta> [contou|mentiu|tempo|ninguem] [passo em s] [desde s] [ate s]
const { abrir } = require('./foto_sem_navegador.js'), path = require('path'), [, , pasta, fez = 'contou', cada = '0.4', desde = '0', ate = '99'] = process.argv;
(async () => {
  const S = await abrir(), J = S.J; J.comecarHistoria('medio'); J.comecarCena('apartamento4', true); const alvo = J.cena.def.passos.findIndex(p => p.acao === 'janela3d'); let n = 0;
  while (n++ < 200000 && J.cena.i < alvo) { if (J.dialogo.ativo) J.avancarFala(); J.atualizar(1 / 60); } for (let i = 0; i < 3000 && !(J.palco && J.palco.info); i++) { S.relogio += 1; await new Promise(r => setTimeout(r, 0)); }
  const P = J.palco, info = P.info, lm = P.atores.lm, lista = []; let t = -1, ult = -9, dec = 0, mudo = S.passo;
  for (let k = 0; k < 9000 && P.ativo; k++) {
    const ve = t >= +desde - 0.1; if (!ve) { P.salta = 400; } else P.salta = 0; await S.passo(1); if (info.moc || t >= 0) t = Math.max(t, 0) + 0.033;
    if (info.parte === 'andar' && fez !== 'ninguem' && !J.historia.mochila) { lm.x = 6.0; lm.z = 0.6; if (P.avisoAgora && P.avisoAgora.texto === 'Abrir a mochila') P.tocaAviso(); } else if (info.parte === 'andar') info.tempo = 99;
    if (P.decidindo && fez !== 'tempo') { dec += 0.033; if (dec > 1.4) S.els[fez === 'contou' ? 'plop1' : 'plop2'].onclick(); }
    if (t >= +desde && t <= +ate && t - ult >= +cada) { ult = t; const f = path.join(pasta, 'moc_' + fez + '_' + String(Math.round(t * 100)).padStart(4, '0') + '.png'); S.foto(f); lista.push([t.toFixed(2), info.parte, S.els.plleg.children.map(c => c.textContent).join(' ')]); }
    if (t > +ate) break;
  }
  console.log(lista.map(l => l.join(' | ')).join('\n')); console.log('cena', J.cena.id, J.historia.janela, J.historia.mochila, JSON.stringify(J.arvore.caminho.escolhas)); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
