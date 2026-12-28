// Fotografa a ligacao da mae (sistemas/ligacao3d.js) sem navegador. Uso: NODE_PATH=... node ferramentas/ver_ligacao3d.js <pasta> <frankie|rilley|sozinho> <atende|deixa|tempo> [passo] [desde] [ate] [leite]
// quem = a SEGUNDA pessoa, a que espera quando o celular toca. O tempo conta do comeco da segunda conversa
const { abrir } = require('./foto_sem_navegador.js'), path = require('path'), [, , pasta, quem = 'frankie', fez = 'atende', cada = '0.4', desde = '0', ate = '99', leite = ''] = process.argv;
(async () => {
  const S = await abrir(), J = S.J; J.comecarHistoria('medio'); J.comecarCena('apartamento4', true); const alvo = J.cena.def.passos.findIndex(p => p.acao === 'janela3d'); let n = 0;
  while (n++ < 200000 && J.cena.i < alvo) { if (J.dialogo.ativo) J.avancarFala(); J.atualizar(1 / 60); } for (let i = 0; i < 3000 && !(J.palco && J.palco.info); i++) { S.relogio += 1; await new Promise(r => setTimeout(r, 0)); }
  const P = J.palco, H = J.historia, info = P.info, lm = P.atores.lm, lista = []; let t = -1, ult = -9, dec = 0, nEsc = 0, antes = false;
  const toca = nome => { if (P.avisoAgora && P.avisoAgora.texto === nome) { P.tocaAviso(); return true; } return false; };
  for (let k = 0; k < 16000 && P.ativo; k++) {
    P.salta = t >= +desde - 0.1 ? 0 : 400; await S.passo(1); if (t >= 0) t += 0.033;
    if (info.parte === 'andar') {
      if (leite && info.lataChao) { lm.x = info.lataChao[0] - 0.3; lm.z = info.lataChao[1]; toca('Pegar o leite condensado'); }
      else if (leite && info.leite === 1) { lm.x = 6.9; lm.z = 0.2; toca('Entregar pro Chaz'); }
      else if (quem === 'sozinho') { if (H.ligacao) info.tempo = 99; else { info.tempo = Math.max(info.tempo, 45.5); if (t < 0) t = 0; } }
      else if (quem === 'frankie' ? !H.janela : H.mochila && !H.janela) { if (quem === 'rilley' && t < 0) t = 0; lm.x = 4.75; lm.z = 0.62; toca('Falar com Rilley'); }
      else if (!H.mochila) { if (quem === 'frankie' && t < 0) t = 0; lm.x = 6.0; lm.z = 0.6; toca('Abrir a mochila'); }
      else info.tempo = 99;
    }
    if (info.parte === 'ligacao') { toca('Ir pro quarto'); if (lm.x < 9.4) { const E = J.palco && J.jogo3d; lm.vel = 1.0; lm.dist += 0.033; lm.x += 0.033; lm.z += (-0.3 - lm.z) * 0.1; } }
    if (P.decidindo) { dec += 0.033; const b = S.els.plop1.children, lig = nomeDe(S) === 'lig'; if (lig ? fez !== 'tempo' && dec > 2.2 : dec > 1.2) { S.els[lig ? (fez === 'atende' ? 'plop2' : 'plop1') : 'plop1'].onclick(); dec = 0; } } else dec = 0;
    if (t >= +desde && t <= +ate && t - ult >= +cada) { ult = t; const f = path.join(pasta, 'lig_' + quem + '_' + fez + '_' + String(Math.round(t * 100)).padStart(4, '0') + '.png'); S.foto(f); lista.push([t.toFixed(2), info.parte, S.els.plleg.children.map(c => c.textContent).join(' ').slice(-46)]); }
    if (t > +ate) break;
  }
  console.log(lista.map(l => l.join(' | ')).join('\n')); console.log('cena', J.cena.id, H.janela, H.mochila, H.ligacao, H.brigadeiro, JSON.stringify(J.arvore.caminho.escolhas)); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
function nomeDe(S) { const f = S.els.plop1.filho; return f && f.textContent === 'DEIXAR TOCAR' ? 'lig' : ''; }
