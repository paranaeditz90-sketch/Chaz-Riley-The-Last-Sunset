// Fotografa a cena da janela (sistemas/janela3d.js) sem navegador (ferramentas/foto_sem_navegador.js). Uso: NODE_PATH=... node ferramentas/ver_janela3d.js <pasta> [deu|ficou|tempo|ninguem] [passo em s]
const { abrir } = require('./foto_sem_navegador.js'), path = require('path'), pasta = process.argv[2], fez = process.argv[3] || 'deu', cada = +(process.argv[4] || 0.6);
(async () => {
  const S = await abrir(), J = S.J; J.comecarHistoria('medio'); J.comecarCena('apartamento4', true); const alvo = J.cena.def.passos.findIndex(p => p.acao === 'janela3d'); let n = 0;
  while (n++ < 200000 && J.cena.i < alvo) { if (J.dialogo.ativo) J.avancarFala(); J.atualizar(1 / 60); } for (let i = 0; i < 3000 && !(J.palco && J.palco.info); i++) { S.relogio += 1; await new Promise(r => setTimeout(r, 0)); }
  const P = J.palco, info = P.info, lista = []; let t = 0, ult = -9, veio = 0; const lm = P.atores.lm;
  for (let k = 0; k < 6000 && P.ativo; k++) {
    await S.passo(1); t += 0.033; if (S.dep) S.dep();
    if (info.parte === 'andar' && fez !== 'ninguem') { if (!veio) veio = t; if (t - veio > 2.2 && P.avisoAgora && !info.falou) P.tocaAviso(); else if (t - veio > 1.4 && !info.falou) { lm.x += (5.0 - lm.x) * 0.06; lm.z += (0.55 - lm.z) * 0.06; } if (info.falou) info.tempo = 99; }
    if (info.parte === 'andar' && fez === 'ninguem') info.tempo += 0.2;
    if (P.decidindo && fez !== 'tempo') { S.nd = (S.nd || 0) + 0.033; if (S.nd > 1.6) { S.els[fez === 'deu' ? 'plop1' : 'plop2'].onclick(); } }
    if (t - ult >= cada) { ult = t; const f = path.join(pasta, 'jan_' + fez + '_' + String(lista.length).padStart(3, '0') + '.png'); S.foto(f); lista.push([f, t.toFixed(1), info.parte, S.els.plleg.children.map(c => c.textContent).join(' ')]); }
  }
  console.log(lista.map(l => l.slice(1).join(' | ')).join('\n')); console.log('cena', J.cena.id, J.historia.janela, J.relacaoDe ? '' : '', JSON.stringify(J.arvore.caminho.escolhas)); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
