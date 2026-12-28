// CENA 8B (o frentista): montar -> cutscene -> seguir. Tudo o que se ve (a chegada, a corrida pelos telhados e a cutscene que
// o LM aprovou) esta em sistemas/cutscene8b.js. Aqui fica o que e do jogo: quem cai e o que muda na historia depois da
// escolha. Ninguem morre na 8B; quando uma cena matar, e historia.mortos (mortosSomem, se_vivo).

const PAR8B = { lm: 'chaz', chaz: 'lm', rilley: 'frankie', frankie: 'rilley' };
const c8b = () => cena.c8b || (cena.c8b = {});
let cut8b = null;
{
  const b = document.getElementById('btCena8b');
  if (b) b.addEventListener('click', ev => { ev.preventDefault(); comecarCena('telhado8b'); });
}
function cut8bAtivo() { return !!(cut8b && cut8b.ativo); }
function limparCena8b() {
  const C = cena.c8b; if (C && C.naCutscene && C.decidiu) { C.naCutscene = false; resultado8b({ escolha: C.decidiu, toma: false, machucado: C.machucado }); }   // pulou depois de escolher: a escolha vale
  if (cut8bAtivo()) cut8b.parar();
}
// quem fica pendurado: o par do jogador; se o par ja morreu, quem sobrou com mais amizade
function quemCai8b(quem) {
  const vivo = id => id !== quem && historia.mortos.indexOf(id) < 0;
  if (vivo(PAR8B[quem])) return PAR8B[quem];
  return ['chaz', 'rilley', 'frankie', 'lm'].filter(vivo)[0];
}

// ---------- acoes do roteiro ----------
function acaoCena8b(p) {
  const a = p.acao, C = c8b();
  if (a === 'montar8b') {
    historia.frentista = null; historia.machucado = 0; C.decidiu = null;
    C.quem = historia.quem || 'lm'; C.cai = quemCai8b(C.quem);
    proximoPasso(); return true;
  }
  if (a === 'cutscene8b') {   // a cutscene toma a tela; o fim dela chama terminarCutscene8b
    C.naCutscene = true;
    // a chuva e da cutscene; por baixo dela, o vento e a cidade tomada, com as gravacoes do jogo
    somAmbiente([{ som: 'amb_vento', vol: 0.55 }, { pontual: 'zumbi_gemido', cada: [4, 10], vol: 0.6 }, { pontual: 'latido_distante', cada: [13, 25], vol: 0.45 }, { pontual: 'vida_sirene_longe', cada: [16, 34], vol: 0.6 }]);
    cena.esperando = { tipo: 'jogavel' };
    const tela = document.getElementById('c8c'), g = tela && tela.getContext && tela.getContext('2d');
    if (g && typeof g.createImageData === 'function' && g.createImageData(1, 1)) { cut8b = cut8b || criarCutscene8b(terminarCutscene8b, decidiu8b, folga8b); cut8b.iniciar(); }
    evento('cena_cutscene', { cena: cena.id });
    return true;
  }
  if (a === 'seguir8b') {
    const para = historia.foto === 'jogar' ? 'fotoChao8' : 'cinema9';
    cena.cortePara = para; cena.fadeAlvo = 1;
    const reg = cenasVistas[cena.id]; if (reg) reg.terminou = true;
    evento('cena_corte', { de: cena.id, para }); cena.esperando = { tipo: 'corte' }; return true;
  }
  return false;
}
// r: {escolha: 'atras' | 'puxar' | 'tempo', toma (se foi atras: ficou com o galao), machucado (avisos perdidos na corrida)}. Ninguem morre aqui (LM, 22/12): sem ajuda o
// amigo sempre sobe sozinho, e a confianca dele cai muito
const PERDE_CONFIANCA8B = 3;   // o LM disse "muita"; 3 dos 10 pontos foi a sugestao do Claude do chat
// na hora da escolha (ou quando o tempo acaba): a amizade muda e o aviso aparece ali mesmo, por cima da cutscene, e fica uns 3 s e meio.
// Antes ele so vinha no fim, junto com o corte pra outra cena, e sumia numa fracao de segundo (LM, 23/12/2026)
function decidiu8b(escolha, machucado) {
  const C = cena.c8b; if (!C || C.decidiu) return;
  C.decidiu = escolha; C.machucado = machucado || 0;
  if (C.quem !== C.cai) mostrarRelacao({ entre: [C.quem, C.cai], delta: escolha === 'puxar' ? 1 : -PERDE_CONFIANCA8B, dur: 3.6 });
}
// depois da escolha, o tempo que sobra em cada quadro (ate a proxima vez que a tela atualiza) ja vai montando o sitio da Cena 9
function folga8b(inicio) {
  if (!cena.c8b || !cena.c8b.decidiu) return;
  const t = performance.now(), usado = t - inicio, q = 1000 / 60, sobra = Math.ceil(usado / q) * q - usado - 4;
  try { adiantarSitio9(t + sobra); } catch (e) { console.error(e); }
}
function terminarCutscene8b(r) {
  const C = cena.c8b; if (!C || !C.naCutscene || !r) return;
  C.naCutscene = false; decidiu8b(r.escolha, r.machucado);
  resultado8b(r);
  evento('cena_escolheu', { cena: cena.id, id: 'telhado', escolha: r.escolha });
  somAmbiente(cena.def.somAmbiente || []);
  proximoPasso();
}
function resultado8b(r) {   // o que fica pro resto da historia
  historia.machucado = r.machucado || 0;
  const perde = () => { if (historia.galoes !== null) historia.galoes = Math.max(0, historia.galoes - 1); };
  if (r.escolha === 'puxar') { historia.frentista = 'puxou'; perde(); }
  else if (r.escolha === 'atras') { historia.frentista = r.toma ? 'tomou' : 'deixou'; if (!r.toma) perde(); }
  else { historia.frentista = 'travou'; perde(); }
}

// a cutscene cobre a tela; embaixo dela fica tudo preto
function desenharTelhado8b() {
  px(ctx, 0, 0, vistaL, vistaA, '#000');
  cena.luzDoLugar = 'posto de estrada, de noite, chovendo';
}

// ---------- o que a IA (e os testes) enxergam ----------
function estadoCena8b(est) {
  const C = cena.c8b; if (!C || cena.def.cenario !== 'telhado8b') return;
  est.frentista = { plano: C.naCutscene ? 'cutscene' : 'fora dela', quemPodeCair: C.cai };
  if (C.naCutscene && cut8bAtivo()) {
    est.frentista.tempoCutscene = +cut8b.T.toFixed(2);
    if (cut8b.corrida) est.frentista.corrida = cut8b.corrida;   // aviso: o que responder agora (PULA!, ABAIXA! ou rota)
  }
  if (historia.mortos.length) est.mortos = historia.mortos.slice();
}
