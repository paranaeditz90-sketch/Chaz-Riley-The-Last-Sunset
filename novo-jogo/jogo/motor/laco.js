// LACO: o relogio do jogo. Atualiza a fisica em passos fixos, desenha, e liga tudo quando as imagens carregam.
// Tambem expoe window.jogo (pra testes e pra IA).

let tInterface = 0;
function atualizar(dt, meio) {   // meio: um passo no meio do quadro. A interface so se confere no ultimo, com o tempo que passou de verdade
  recalcEntrada(); conferirKit();
  tempo += dt;
  if (cenaAtiva()) { passoCena(dt); passoFala(dt); return; }   // cena com roteiro: a fase fica parada
  if (missaoParada() || chefeParado()) return;   // tela de fim da missao (sistemas/missao.js)
  if (passoDor(dt)) return;   // pausa de impacto quando o personagem leva um golpe (sistemas/dor.js)
  pers.forEach((p, i) => { if (!p.virou) passoPers(p, dt, i === atual); });
  passoNpcs(dt);
  passoItens(dt);
  passoCompanheiros(dt);   // quem voce nao controla (sistemas/companheiros.js)
  passoArma(dt);
  passoMunicao();
  passoAlvos(dt);
  passoBote(dt);
  passoChefe(dt);
  passoZumbis(dt);
  passoEfeitos(dt);
  passoFerimento(dt);
  passoMorte(dt);
  passoSobrevivencia(dt);
  passoMissao(dt);
  passoSofrer(dt);
  passoMundo(dt);   // sistemas/mundo.js
  if (!chefeAtivo() && !mundoAtivo()) passoAndy(dt);   // o Andy nunca entra em luta com chefe
  passoZoomBriga();
  passoFala(dt);
  calcularPerto();
  // npc olha pro jogador quando esta perto
  const j = pers[atual];
  pers.forEach((p, i) => {
    if (i === atual || p.anim !== 'parado' || olhandoAlvo(p) || (dialogo.ativo && dialogo.com === p.id)) return;
    const d = (j.x + j.w / 2) - (p.x + p.w / 2);
    if (Math.abs(d) < 200 && Math.abs(d) > 16 && Math.sign(d) !== p.olha && !(p.ia && (p.ia.indo || p.ia.calma < 0.3 || p.ia.viraEm > tempo))) { p.olha = Math.sign(d); if (p.ia) p.ia.viraEm = tempo + 1.4; }   // sem pressa: parou, ai vira, e nao fica virando a cada passo de quem joga
  });
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.vida -= dt; if (q.vida <= 0) { parts.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 40 * dt; q.vx *= 0.96;
  }
  alvoCamera(j, dt, false);
  listaVisiveis = verificarVistos();
  tInterface += dt; if (meio) return;
  uiBotoes(tInterface); tInterface = 0;
  uiPerigo();   // o que esta pra matar, em poucas palavras (sistemas/bando.js)
}

function trocar() {
  if (dialogo.ativo || cenaAtiva()) return;
  const prox = proximoJogavel(); if (prox >= 0) trocarPara(prox);   // quem virou zumbi fica de fora
}
function trocarPara(prox) {
  if (dialogo.ativo || cenaAtiva() || prox === atual || pers[prox].virou || (companheiroAge() && !vivoE(pers[prox])) || missaoParada()) return;
  atual = prox; conferirKit(); pers[atual].ia = null;   // a mochila e a arma passam a ser as dele (sistemas/grupo.js)
  ent.pedido = false;
  evento('trocou_personagem', { agora: pers[atual].nome });
  delete naTelaAntes[pers[atual].id];
  atualizarHud();
}

// ---------- laco ----------
let pronto = false, ultimo = 0, fpsN = 0, fpsT = 0, fpsAtual = 0, msSoma = 0, msAtual = 0;
const LENTO_MS = 18;   // quadro lento: motor/ritmo.js corta a nitidez se a maioria passar disso por 3 segundos
function laco(agora) {
  let dt = Math.min(0.1, Math.max(0, (agora - ultimo) / 1000)); ultimo = agora; medirFps(agora);
  if (arvoreAberta()) { requestAnimationFrame(laco); return; }   // a tela da arvore pausa a historia (motor/arvore.js)
  if (noMenu) { desenharInicio(dt); requestAnimationFrame(laco); return; }   // no menu o jogo fica parado (motor/menu.js)
  if (dt > 0.02 && cenaAtiva() && cena.t < 0.04 && (cena.fade > 0 || cena.funde)) dt = 1 / 60;   // o primeiro desenho de uma cena pesa (monta a arte), com a tela ainda preta: esse tempo nao come o clarear
  aplicarNitidez();
  const ini = performance.now();
  // passos de no maximo 1/120 s que somam exatamente o tempo do quadro. Com passo fixo sobrava resto, e em tela de
  // 90 ou 120 Hz havia quadros em que o jogo andava 2 passos e outros nenhum (engasgo).
  if (dt > 0) { const n = Math.ceil(dt / PASSO - 0.01) || 1; for (let i = 0; i < n; i++) atualizar(dt / n, i < n - 1); }
  desenhar();
  if (naHistoria && (cena.id === 'onibus' || cena.id === 'apartamento')) try { adiantarRua3d(performance.now() + 2.5); } catch (e) { console.error(e); }   // monta a rua em 3D aos poucos, antes dela (sistemas/rua3d_lugar.js)
  if (naHistoria && (cena.id === 'rua' || cena.id === 'rua3d')) try { adiantarMercado3d(performance.now() + (cena.id === 'rua3d' ? 1.2 : 2.5)); } catch (e) { console.error(e); }   // idem o mercado, com o LM na rua (sistemas/mercado3d_lugar.js)
  if (cena.id === 'escada6') try { prepararGaragem3d(performance.now() + 2.2); } catch (e) { console.error(e); }   // a garagem em 3D, durante a escada (sistemas/garagem3d.js)
  if (naHistoria && ['apartamento4', 'apartamento5', 'duto6', 'corredor6'].includes(cena.id)) try { adiantarLutaAp3d(performance.now() + 2.5); } catch (e) { console.error(e); }   // idem o AP em 3D, antes da porta cair (sistemas/apartamento3d.js)
  const gastou = performance.now() - ini; fpsN++; fpsT += dt; msSoma += gastou; medirNitidez(gastou, dt * 1000);
  if (fpsT >= 1) { fpsAtual = Math.round(fpsN / fpsT); msAtual = Math.round(msSoma / fpsN); fpsN = 0; fpsT = 0; msSoma = 0;
    segundoNitidez();
    atualizarHud(); }
  quadroN++;
  montarEstado();
  requestAnimationFrame(laco);
}
function iniciar() {
  for (const k in imgs) espelho[k] = espelhar(imgs[k], k);
  prepararFase();
  pronto = true;
  redimensionar();
  for (let i = 0; i < 3; i++) atualizar(PASSO);
  alvoCamera(pers[atual], 0, true);
  verificarVistos();
  montarEstado();
  atualizarHud();
  document.getElementById('carregando').style.display = 'none';
  if (CENAS.abrirAoIniciar && CENA_INICIO) comecarCena(CENA_INICIO);   // a cena de abertura roda quando o jogo abre
  abrirInicio();   // o menu vem por cima; 'Jogar' recomeca a cena
  ultimo = performance.now();
  requestAnimationFrame(laco);
}
let faltam = Object.keys(SPRITES).length;
for (const k in SPRITES) {
  const im = new Image();
  im.onload = () => { if (--faltam === 0) iniciar(); };
  im.onerror = () => { document.getElementById('carregando').textContent = 'erro ao carregar sprite ' + k; };
  im.src = SPRITES[k];
  imgs[k] = im;
}

porKits('fase');   // o que cada um carrega no comeco (dados/companheiros.json)

// acesso pra testes e pra IA
window.jogo = { FIS, G, V0, OFF, pers, ent, cam, mapa, T, atualizar, trocar, montarEstado, desenhar, recalcEntrada,
  DIALOGOS, FALANTES, npcs, alvos, ARMAS, ruidos, chumbos, equipar, proximaArma, equiparPosicao, darArma, golpear, quebrarArma, flags, conversas, escolhasFeitas,
  interagir, avancarFala, escolher, atirarNaLuta, apertarOkAlerta, tocarNoMundo, atirar, comecarRecarga, iniciarConversa, som, estadoSom,
  get dialogo() { return dialogo; }, get pertoDe() { return pertoDe; },
  itens, inventario, pegarItem, get itemPerto() { return itemPerto; }, mudarEmocao, emocaoDe, proximaEmocao, bocaDe, spritePers, ROSTOS,
  trocarPara, comecarCena, sairDaCena, historia, fazerAcaoCena, estadoCena, separarRubricas, cenaAtiva, orientarConversa, get cena() { return cena; },
  DADOS, get atual() { return atual; }, get tempo() { return tempo; } };
Object.defineProperties(window.jogo, { naHistoria: { get: () => naHistoria }, noMenu: { get: () => noMenu }, ARMA: { get: () => ARMA }, arma: { get: () => arma }, maos: { get: () => maos }, mochila: { get: () => mochila } });   // de quem esta sendo controlado
Object.assign(window.jogo, { kits, kitDe, comoSe, sanidade, mudarSanidade, ficouLouco, amigoPerto, darDaMochila, passarMunicao, ligarCompanheiros, companheiroAge, apuroDe, ladoDoApuro, cacadoresDe, contarMorte, estadoCompanheiros, demoraAmigo, balasEm });   // o grupo
Object.assign(window.jogo, { andy, mochilaEspacosLista, mochilaCabe, usarDaMochila, largarDaMochila, abrirMochila, abrirCorpo, fecharPaineis });
Object.assign(window.jogo, apiZumbis());   // zumbis, feridas e dor (sistemas/zumbis.js)
Object.defineProperties(window.jogo, Object.getOwnPropertyDescriptors(apiSobrevivencia()));   // folego, curativo, infeccao (sistemas/sobrevivencia.js)
Object.defineProperty(window.jogo, 'telhado', { get: () => cut8b });   // a cutscene da 8B, pra teste
window.jogo.papel = { vestirPapel, papelDe, nomes, preparaPapel, comPapel, CONCORDA, get atual() { return papelAtual; } };   // quem chega da roca (sistemas/papeis.js)
window.jogo.mov = { movimentoVivo, comporFatiado, desenharVivo, corpoDe, imgs, espelho, novoCanvas };   // movimento natural (sistemas/movimento.js), pra teste
window.jogo.acoes = { iniciarAcao, pousou, poseAcao, quadroAcao, alturaAbaixo, abrirMovel, moveis, QUEDA, get movelPerto() { return movelPerto; } };
window.jogo.segurar = { empunhar, OMBROS };   // arma na pata: corpo sem braco e os bracos (sistemas/arma.js), pra teste
window.jogo.corpo = { campoDe, ancoraFerida, projetarLinha, pontoLinha, quadroFerido, quadrosFeridos, nivelDor, sofrendo, fazerCareta, caraDeDor, curvarDeDor, ritmoRecarga, posFerida };   // feridas no corpo e a dor em toda acao, pra teste
window.jogo.hud = { sinaisHud, danosDe, pintarEstrago, HUD_ALVOS, humorHud, iconeEstado, cicatrizesHud };   // a interface machucada (motor/hud_ferido.js), pra teste
Object.assign(window.jogo, { terminarCutscene8b, decidiu8b, decidirEscada, passoDoCaminho, missao, comecarMissao, sairMissao, estadoMissao, diretor, chamarBando, contarMunicao, pegarMunicao, DIF, fazerRuido, solido });   // missao, bandos e municao contada
Object.assign(window.jogo, { chefe, esperto, poseDoRato, montarRato, rcCorpo, ondas: () => chefe.ondas, comecarChefe, sairChefe, estadoChefe, abrirValvula, valvulaPerto, CR, VALVULAS, ARENA, estadoSalvo, continuarHistoria, comecarHistoria, pularCena, comecarTeste, abrirInicio, limparSalvo, ligarBanco, relacoes, relacaoDe, ORDEM_HISTORIA, CAPITULOS, veSalvo: () => salvo, vista: () => ({ l: vistaL, a: vistaA, escala }) });   // chefe e save, pra teste
Object.defineProperty(window.jogo, 'palco', { get: () => palcoAtual });   // cenas do palco (sistemas/palco.js), pra teste
Object.assign(window.jogo, { mundo, comecarMundo, sairMundo, mundoTrocarTempo, estadoMundo, mundoInteragir, apiMundo: { muPessoa, muComecar, muPlanejar, muSentar, muPorPeca, muInfectado, muJogador, muFundos, muPreparar } });   // modo Mundo, pra teste
window.jogo.sitio3d = { atlas: () => placaUnica && [placaUnica.cheio(), placaUnica.zeradas], comecarProto3d, sairProto3d, atirarProto3d, recarregarProto3d, agirProto3d, trocarVista3d, correrProto3d, contraluz3d, passoProto3d, bate3d, tapado3d, naCasa3d, nasceInfectado3d, LUGARES3D, semWebgl2, get E() { return proto3d; } };
window.jogo.jogo3d = { get E() { return jogo3d; }, passoJogo3d, correrJogo3d, visaoJogo3d, bateRua, adiantarRua3d, bateMercado, adiantarMercado3d, tapadoHospital, ESCONDE_HP, PONTOS_HP, COBRE_HP, KM, ITENS_MERC, MOVEIS_MERC, lugarDaCamera3d, KR, PARADOS_R, LADO_R, FACHADAS_R };   // a rua em 3D (sistemas/rua3d.js), pra teste   // o sitio em 3D jogavel (sistemas/proto3d.js), pra teste
window.jogo.garagem3d = { get E() { return garagem3d; }, KG, GA, LUGARES_G, PARADOS_G, bateGaragem, caminhoG, tapadoG, apertaChaveG, portaDoCarro, adiantarGaragem3d };   // a garagem em 3D (sistemas/garagem3d.js), pra teste
window.jogo.ap3d = { bateAp, caminhoAp, novaLutaAp, adiantarLutaAp3d, preparaAp3d, ladoAp, KA, MOVEIS_AP, PORTA_AP, get E() { return proto3d && proto3d.L && proto3d.L.rota ? proto3d : null; } };   // a luta do AP em 3D (sistemas/apartamento3d.js), pra teste
window.jogo.arvore = { ver: verArvore, abrir: abrirArvore, fechar: fecharArvore, rolar: rolarArvore, get aberta() { return arvore; }, NOS, NO_DA_CENA, caminho, seguirHistoria, nosSeguintes, caminhoAte, forca3d, noAgora, vistosTodos };   // a arvore da historia (sistemas/capitulo.js, motor/arvore.js)
window.jogo.sentado = apiSentado();   // ator sentado (sistemas/sentado.js), pra teste
