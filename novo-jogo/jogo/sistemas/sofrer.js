// SOFRER: a dor nao some quando o personagem faz outra coisa (pedido do LM). Enquanto a ferida nao foi cuidada ou a vida ta baixa,
// ele recarrega, mira, bate, pega item, mexe na mochila, pula e espera COM DOR: careta, corpo curvado, braco tremendo, recarga sofrida.
// Com curativo doi menos: a cara volta quase ao normal e so aperta de vez em quando. Sem ferida nada daqui aparece.
// Caras: assets/sprites/<id>_careta.png (ferramentas/desenhar_caretas.py), os mesmos olhos e bocas das folhas de ferido.
// Numeros em dados/zumbis.json (sobrevivencia.sofrer). So na fase: as cenas com roteiro nao passam por aqui.

const SF = ZD.sobrevivencia.sofrer;
const CARETA = { dor: 0, pisca: 1, fechado: 2, mole: 3, torta: 4, dente: 5 };   // colunas da folha

// 0 nada, 1 ja cuidado, 2 com dor, 3 com muita dor
function nivelDor(e) {
  const s = saude[e.id]; if (!s || s.morto > 0 || cenaAtiva()) return 0;
  let n = s.semBraco || s.vida < SF.vidaMuita ? 3 : s.vida < ZD.sobrevivencia.vidaDor ? 2 : 0;
  for (const f of s.feridas) n = Math.max(n, f.curativo ? 1 : sangrandoF(f) && f.dps >= SF.dpsMuita ? 3 : 2);
  return n;
}
const bracoDoi = e => { const s = saude[e.id]; return !!s && !cenaAtiva() && s.feridas.some(f => !f.curativo && DO_BRACO[f.parte]); };
function sofrendo(e) { return e.sofre || (e.sofre = { nivel: 0, careta: 0, treme: 0, prox: 0, cartuchos: 0, golpe: null, pegando: null, ar: false, meio: false }); }
// aperta os olhos e os dentes por um instante
function fazerCareta(e, dur) { const d = sofrendo(e); d.careta = Math.max(d.careta, dur || SF.careta); d.treme = Math.max(d.treme, (dur || SF.careta) + 0.25); }

function passoSofrer(dt) {
  for (const e of pers) {
    if (e.virou) continue;
    const d = sofrendo(e), n = d.nivel = nivelDor(e);
    d.careta = Math.max(0, d.careta - dt); d.treme = Math.max(0, d.treme - dt);
    if (!n) { d.careta = d.treme = 0; d.prox = 0; continue; }
    if (dialogo.ativo) continue;
    if (d.prox <= 0) d.prox = SF.cada[n - 1] * (0.4 + Math.random() * 0.6);
    d.prox -= dt; if (d.prox <= 0) fazerCareta(e);   // a pontada que vem sozinha
    const s = saude[e.id], braco = s.feridas.some(f => DO_BRACO[f.parte]), perna = temFerida(e, 'perna'), forte = n >= 2;
    if (e === pers[atual] && (braco || forte)) {   // o que faz forca com o braco
      if (arma.golpe && arma.golpe !== d.golpe) fazerCareta(e, 0.4);
      if (arma.espera > 0 && arma.cartuchos < d.cartuchos) fazerCareta(e, 0.3);   // o coice
      if (arma.recarregando) {   // uma pontada no meio de cada cartucho (ou duas no pente)
        const total = ARMA.recarga === 'pente' ? ARMA.recargaTotal / 2 : ARMA.recargaPorCartucho, meio = arma.tRecarga % total < total * 0.5;
        if (meio && !d.meio && (n > 1 || Math.random() < 0.35)) fazerCareta(e, n > 1 ? SF.caretaRecarga : 0.2);
        d.meio = meio;
      } else d.meio = false;
      d.golpe = arma.golpe; d.cartuchos = arma.cartuchos;
    }
    if (e.pegando && e.pegando !== d.pegando && (braco || forte)) fazerCareta(e, 0.45);
    d.pegando = e.pegando;
    if (d.ar !== !e.noChao) { if (perna || forte) fazerCareta(e, d.ar ? 0.45 : 0.2); d.ar = !e.noChao; }   // pular e cair em cima da perna
  }
}
// braco machucado recarrega devagar, e para no susto da pontada
function ritmoRecarga(e) {
  const d = e.sofre, n = d ? d.nivel : 0; if (!n) return 1;
  const s = saude[e.id], braco = !!s && s.feridas.some(f => DO_BRACO[f.parte]);
  if (n === 1) return braco ? 1 / SF.recargaCuidado : 1;
  return (d.careta > 0 ? SF.ritmoNaPontada : 1) / (bracoDoi(e) ? SF.recargaBraco : SF.recargaDor);
}
function tremeBraco(e) { return !!e.sofre && e.sofre.treme > 0 && bracoDoi(e) && Math.floor(tempo * 15) % 2 === 1; }

// ---------- cara ----------
// null = cara de sempre; senao { olhos (coluna ou null: os olhos dele mesmo), boca }
function caraDeDor(id, emocao, piscando) {
  if (cenaAtiva()) return null;
  const e = pers.find(p => p.id === id), d = e && e.sofre; if (!d || !d.nivel) return null;
  if (d.careta > 0) return { olhos: d.nivel > 2 ? CARETA.fechado : CARETA.pisca, boca: CARETA.dente };
  if (emocao === 'bravo' || emocao === 'assustado' || emocao === 'surpreso') return null;   // a reacao do golpe aparece inteira
  if (d.nivel === 1) return emocao === 'neutro' ? { olhos: null, boca: CARETA.torta } : null;
  return { olhos: piscando ? CARETA.mole : CARETA.dor, boca: d.nivel > 2 && Math.floor(tempo * 0.7) % 2 ? CARETA.dente : CARETA.torta };
}

// ---------- corpo ----------
// soma a postura de dor ao movimento V do quadro (null = quadro puro). Correndo, pulando e pegando so a cabeca abaixa: o corte da
// cabeca desce junto com a folha, senao a fatia passa no meio do rosto
function curvarDeDor(e, V, tipo, q) {
  const d = e.sofre; if (!d || !d.nivel || cenaAtiva() || POSES_MAL[tipo] || tipo === 'queda' || tipo === 'luta') return V;
  const n = d.nivel, aperta = d.careta > 0, so = tipo !== 'parado' && tipo !== 'andar';
  const arfa = n > 1 && Math.sin(tempo * (n > 2 ? 7 : 5)) > 0.2 ? 1 : 0;
  let cabX = n > 1 ? 1 : 0, cabY = [0, 0, 1, 2][n] + arfa + (aperta ? 1 : 0), est = 0;
  if (!so) {
    est = n > 1 ? -1 : 0;
    if (tipo === 'andar' && temFerida(e, 'perna') && (q === 0 || q === 1 || q === 7)) { est -= semCuidado(e, 'perna') ? 2 : 1; cabX += 1; }   // mancando de arma na pata
  }
  if (aperta && Math.floor(tempo * 22) % 2) cabX -= 1;
  if (!V) { if (!cabX && !cabY && !est) return null; V = { afunda: 0, cabX: 0, cabY: 0, tron: 0, est: 0, rabo: [0, 0], corpo: corpoDe(e.id), v: e.acaoCv || (e.acaoCv = {}) }; }
  const R = Object.assign({}, V); R.dor = true; est = Math.max(-3, V.est + est) - V.est;
  R.cabX = V.cabX + cabX * e.olha; R.est = V.est + est; R.cabY = Math.min(6, V.cabY + cabY - est);
  if (so) {
    const off = ((ROSTOS.personagens[e.id] || {}).quadros[tipo] || [])[q];
    if (off && off[1]) R.corpo = Object.assign({}, V.corpo, { cabeca: Math.min(V.corpo.tronco - 2, V.corpo.cabeca + off[1]) });
  }
  return R;
}
// a arma pesa no braco machucado: cai um pouco, treme, e da um tranco na pontada
function sofrerPose(e, P) {
  const d = e.sofre; if (!d || d.nivel < 1) return P;
  const doi = bracoDoi(e), t = tremeBraco(e) ? 1 : 0, livre = !(arma.mira > 0 || arma.golpe);
  if (!doi && !(d.nivel > 1)) return P;
  if (livre) { P.alt -= doi ? 2 : 1; if (P.ang > -30 && P.ang < 60) P.ang += doi ? 6 : 3; }
  P.alt -= t;
  if (d.careta > 0 && livre) { P.x -= 1; if (P.mao2) P.mao2 = [P.mao2[0] - e.olha * 2, P.mao2[1] + 1 + t]; }
  return P;
}
