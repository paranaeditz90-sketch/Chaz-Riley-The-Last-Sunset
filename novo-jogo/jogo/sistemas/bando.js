// BANDOS: o que faz os infectados darem medo sem virar esponja de tiro.
//   - DIF(): tudo que a dificuldade muda (dados/zumbis.json, dificuldades)
//   - barulho enche a "atencao"; cheia, vem um bando de fora da tela, dos dois lados quando da pra chegar
//   - quem esta cacando escala degrau, desce barranco e investe com aviso. Buraco eles nao passam: da pra respirar do outro lado
//   - aviso do que esta pra matar (uiPerigo) e de que lado estao vindo (desenharChegando)
// Roda na fase de teste e na missao; as cenas da historia tem os zumbis delas e nao passam por aqui.
const DIF = () => ZD.dificuldades[dificuldade];
const BA = ZD.bandos, BL = ZD.barulho, IV = ZD.investida;
const diretor = { atencao: 0, visto: 0, tRuido: -9, espera: 0, fila: [], bandos: 0, tOlha: 0, tInveste: 0 };
const sortearEntre = (a, b) => a + Math.random() * (b - a);
function zerarDiretor() { Object.assign(diretor, { atencao: 0, visto: ruidos.length ? ruidos[ruidos.length - 1].id : 0, espera: 0, fila: [], tOlha: 0, tInveste: 0 }); }

// ---------- por onde da pra chegar a pe ----------
function topoChao(col) {   // linha do chao da coluna (sem contar plataforma solta); null = buraco
  if (col < 0 || col >= COLS || !mapa[LINS - 1][col]) return null;
  let y = LINS - 1; while (y > 0 && mapa[y - 1][col]) y--;
  return y;
}
function caminhoLivre(de, ate) {
  let h = topoChao(de); const s = Math.sign(ate - de);
  for (let c = de; h !== null && c !== ate;) { c += s; const n = topoChao(c); if (n === null || h - n > BA.degrau) return false; h = n; }
  return h !== null;
}
function colunaDeNascer(lado) {   // fora da tela, com caminho ate quem joga; null = por ali nao da
  const j = pers[atual], aqui = Math.floor(centro(j) / T), beira = lado > 0 ? Math.ceil((cam.x + vistaL) / T) + 1 : Math.floor(cam.x / T) - 2;
  for (let k = 0; k < 4; k++) { const c = beira + lado * k; if (c > 0 && c < COLS - 1 && caminhoLivre(c, aqui)) return c; }
  return null;
}

// ---------- bandos ----------
// opc: n, tipos (variantes que vem junto), porque. Metade de cada lado, sempre pelo menos um por tras de quem olha pra frente
function chamarBando(opc) {
  opc = opc || {};
  const D = DIF(), j = pers[atual], n = opc.n || Math.round(sortearEntre(D.bando[0], D.bando[1])), tras = Math.max(1, Math.round(n / 3));
  let t = 0.4;
  for (let i = 0; i < n; i++) {
    t += sortearEntre(BA.intervalo[0], BA.intervalo[1]);
    diretor.fila.push({ t, lado: i % 3 === 1 && Math.floor(i / 3) < tras ? -j.olha : j.olha, tipo: (opc.tipos || [])[i] || 'normal', ritmo: sortearEntre(D.ritmo[0], D.ritmo[1]) });
  }
  diretor.bandos++;
  evento('bando_vindo', { quantos: n, porque: opc.porque || 'barulho' });
  tocarSom('zumbi_gemido', { taxa: 0.7, volume: 0.8 }); tocarSom('zumbi_gemido', { taxa: 0.85, volume: 0.6, atraso: 0.35 });
  return n;
}
const cacando = () => zumbis.reduce((s, z) => s + (z.cacando > 0 ? 1 : 0), 0);
function nascerFora(q) {
  let col = colunaDeNascer(q.lado); if (col === null) { q.lado = -q.lado; col = colunaDeNascer(q.lado); }
  if (col === null) return false;
  const chao = topoChao(col), z = novoZumbi({ id: 'bando', col, chao, cabeca: Math.random() < 0.5 ? 0 : 1, olha: -q.lado, area: [Math.max(0, col - 6), Math.min(COLS, col + 6)], tipo: q.tipo });
  if (q.tipo === 'normal') { z.v.velPerseguir *= q.ritmo; z.v.passoPx = 6 + Math.round(q.ritmo); }
  z.cacando = BA.cacam; z.tInveste = tempo + sortearEntre(0, 1.5); z.estado = 'investigando'; z.alvoX = centro(pers[atual]);
  zumbis.push(z);
  return true;
}
function passoBandos(dt) {
  const vale = zumbisLigados || missaoAtiva();
  diretor.tInveste -= dt;
  for (const r of ruidos) {
    if (r.id <= diretor.visto) continue;
    diretor.visto = r.id;
    if (!vale || r.raio < BL.minimo) continue;
    diretor.atencao += DIF().puxa * r.raio / BL.referencia * Math.min(1, Math.max(0.15, (tempo - diretor.tRuido) / BL.rajada)); diretor.tRuido = tempo;
  }
  if (!vale) { diretor.atencao = 0; diretor.fila.length = 0; return; }
  diretor.atencao = Math.max(0, Math.min(1.5, diretor.atencao - BL.esfria * dt)); diretor.espera -= dt;
  if (diretor.atencao >= 1 && diretor.espera <= 0) {
    diretor.atencao = 0; diretor.espera = BL.espera;
    chamarBando(); avisar('O barulho chamou mais deles');
  }
  let vivos = -1;
  for (let i = diretor.fila.length - 1; i >= 0; i--) {
    const q = diretor.fila[i]; q.t -= dt; if (q.t > 0) continue;
    if (vivos < 0) vivos = cacando();
    if (vivos < DIF().vivos && nascerFora(q)) { diretor.fila.splice(i, 1); vivos++; } else q.t = 1;
  }
  diretor.tOlha -= dt; if (diretor.tOlha > 0) return;
  diretor.tOlha = 0.5;
  // ficou longe demais ou preso do outro lado de um buraco: sai dali e entra de novo por perto (na fase de teste so some)
  const j = pers[atual], aqui = Math.floor(centro(j) / T);
  for (let i = zumbis.length - 1; i >= 0; i--) {
    const z = zumbis[i]; if (!(z.cacando > 0) || caixaNaTela(z.x - 20, z.y - 20, z.w + 40, z.h + 20) || z.salta || z.alvo && z.estado !== 'investigando' && z.estado !== 'perseguindo') continue;
    if (Math.abs(centro(z) - centro(j)) < BA.longe && caminhoLivre(Math.max(1, Math.min(COLS - 2, Math.floor(centro(z) / T))), aqui)) continue;
    zumbis.splice(i, 1);
    if (missaoAtiva()) diretor.fila.push({ t: 1.5, lado: Math.random() < 0.5 ? 1 : -1, tipo: z.tipo, ritmo: z.v.velPerseguir / ZB.velPerseguir });
  }
}
// quem veio num bando sabe onde o jogador esta: volta a ir atras em vez de vagar
function cacar(z, j, dt, vivo) {
  if (!(z.cacando > 0)) return;
  z.cacando -= dt;
  if (!vivo || (z.estado !== 'vagando' && z.estado !== 'investigando')) return;
  z.estado = 'investigando'; z.alvoX = centro(j) + (z.fase - 3) * 4;
}

// ---------- escalar degrau e descer barranco ----------
const indoAtras = z => z.estado === 'perseguindo' || z.estado === 'investigando' || z.estado === 'contornando';
function comecarEscalada(z, dir) {
  if (z.rasteja || z.sobe || !indoAtras(z)) return false;
  const tx = Math.floor((dir > 0 ? z.x + z.w + 2 : z.x - 2) / T), pe = Math.floor((z.y + z.h - 1) / T);
  let n = 0; while (n <= BA.degrau && solido(tx, pe - n)) n++;
  if (!n || n > BA.degrau || tx < 0 || tx >= COLS) return false;
  for (let k = 0; k < 3; k++) if (solido(tx, pe - n - k)) return false;
  z.sobe = { t: 0, dura: n * BA.subida, y0: z.y, y1: (pe - n + 1) * T - z.h, dir };
  return true;
}
function passoEscalada(z, dt) {
  const s = z.sobe; if (!s) return false;
  if (z.atordoado > 0 || !indoAtras(z)) { z.sobe = null; return false; }   // levou um tiro no meio: cai
  s.t += dt; const k = Math.min(1, s.t / s.dura);
  z.vx = z.vy = 0; z.olha = s.dir; z.y = s.y0 + (s.y1 - s.y0) * k;
  if (k >= 1) { z.y = s.y1 - 0.01; z.x += s.dir * 6; z.sobe = null; }
  return true;
}
function podeDescer(z, col) { return !z.rasteja && indoAtras(z) && topoChao(col) !== null; }

// ---------- investida do comum: encolhe (aviso), depois se joga ----------
function tentarInvestida(z, j, borda) {
  if (!z.v.investe || z.virou || z.rasteja || !temBraco(z) || !z.noChao || !j.noChao || borda < IV.de || borda > IV.ate) return false;
  if (z.tInveste > tempo || diretor.tInveste > 0 || Math.abs(j.y + j.h - z.y - z.h) > 6) return false;
  z.estado = 'armando'; z.preparo = DIF().aviso; diretor.tInveste = IV.entre + DIF().aviso; z.tInveste = tempo + IV.espera;
  som('investida', { zumbi: z.id }); evento('zumbi_armou', { zumbi: z.id });
  return true;
}
function passoInvestida(z, j, dx, borda, mesmoNivel, dt) {
  z.preparo -= dt; z.boca = Math.max(z.boca, 0.1);
  if (z.estado === 'armando') { if (z.preparo <= 0) { z.estado = 'investindo'; z.preparo = IV.dura; z.olha = Math.sign(dx) || z.olha; } return; }
  if (borda <= 3 && Math.abs(j.y + j.h - z.y - z.h) < 20) { golpe(z, j, dx, borda, mesmoNivel); return; }   // pegou: agarra ou arranha, como sempre
  if (z.preparo <= 0) { z.estado = 'atordoado'; z.atordoado = IV.errou; z.recuo = 0.5; evento('investida_errou', { zumbi: z.id }); }
}

// ---------- o que esta pra matar, em poucas palavras ----------
const perigoEl = document.getElementById('perigo'); let perigoAntes = '';
function textoPerigo() {
  const doRato = chefeAtivo() ? avisoDoChefe() : ''; if (doRato) return doRato;
  const j = pers[atual], s = saude[j.id];
  if (!s || s.morto > 0 || j.pego || dialogo.ativo) return '';   // no chao com o corredor: o aviso e o do bote
  const g = s.agarrado;
  if (g) {
    if (g.devorando) return g.devorando.t < AG.socorroAte ? 'Derrubado! Só um amigo te tira daí' : 'Estão te devorando';
    if (g.puxa) return 'Vão arrancar seu braço!';
    if (g.zumbis.some(z => z.porTras && z.bote > 0)) return 'Atrás de você!';
    if (g.zumbis.length >= 2) return 'Mais um e te derrubam';
    return '';
  }
  if (s.semBraco) return 'Sem o braço, o sangue não para';
  if (s.vida < ZD.dano.golpeFatal) return !sangrando(j) ? 'Mais um golpe e já era' : mochilaConta(j, 'curativo') ? 'Sangrando muito: faz um curativo' : 'Sangrando muito, sem curativo';
  return '';
}
function uiPerigo() {
  const t = textoPerigo(); if (t === perigoAntes || !perigoEl) return;
  perigoAntes = t; perigoEl.textContent = t; perigoEl.classList.toggle('on', !!t);
}
// olhos que brilham no escuro, o ! de quem vai se jogar e, na beira da tela, de que lado vem gente
function desenharChegando(cx, cy) {
  const noite = escuroDaMissao(), lados = { '-1': 0, 1: 0 };
  for (const z of zumbis) {
    const x = fino(centro(z) - cx), y = fino(z.y + z.h - cy);
    if (x < -10 || x > vistaL + 10) {
      const l = x < 0 ? -1 : 1, longe = l < 0 ? -x : x - vistaL;
      if (!(z.cacando > 0) || longe > 190 || lados[l] >= 3) continue;
      const pisca = Math.floor(tempo * (longe < 80 ? 8 : 4)) % 2, X = l < 0 ? 5 : vistaL - 13, Y = Math.max(70, Math.min(vistaA - 100, y - 40)) - lados[l]++ * 9;
      px(ctx, X - 1, Y - 1, 10, 5, '#1a0e2a'); px(ctx, X, Y, 3, 3, pisca ? '#ff5a4a' : '#8a1f24'); px(ctx, X + 5, Y, 3, 3, pisca ? '#ff5a4a' : '#8a1f24');
      continue;
    }
    if (noite > 0.45 && !z.semCabeca && !z.rasteja && !z.virou && !z.salta) { px(ctx, x + z.olha * 14 - 1, y - 37, 2, 2, '#ff6a4a'); px(ctx, x - z.olha - 1, y - 37, 2, 2, '#ff6a4a'); }
    if (z.estado === 'armando') { px(ctx, x - 2, y - 70, 5, 13, '#1a0e2a'); px(ctx, x - 1, y - 69, 3, 7, '#ff5a4a'); px(ctx, x - 1, y - 61, 3, 3, '#ff5a4a'); }
  }
}
