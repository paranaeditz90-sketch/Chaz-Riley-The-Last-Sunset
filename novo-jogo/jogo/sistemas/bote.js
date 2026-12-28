// BOTE DO CORREDOR (base: video do LM, Guts & Blackpowder): arranca e salta, os dois caem, ele fica por cima enquanto a
// pessoa segura e se debate. Regra do LM: um zumbi sozinho nao morde (so quem esta sem folego ou com ferida aberta no braco leva UMA mordida). Depois de um instante (ou antes, apertando Pular ou
// Atirar) a pessoa manda um socao ou um chute que joga o corredor longe. So se um SEGUNDO zumbi alcancar quem esta no chao
// e que vem a mordida: ai da pra morrer, e o corredor come. Numeros em dados/zumbis.json "bote".
// Quadros (80x64, ferramentas/): a pessoa em <id>_bote.png (0-1 caindo, 2-5 presa, 6 morta, 7-8 empurrando e sentando);
// o corredor em zumbi_corredor_bote.png (0-1 salto, 2 impacto, 3-6 por cima, 7 mordida final, 8-11 comendo).
// <id>_bote_frente.png: o braco de perto da pessoa, por cima do corredor (quadros 1-5).
// O golpe: <id>_bote_golpe.png (0-2 chute, 3-5 soco) e zumbi_corredor_arremesso.png (0 apanhando, 1-2 voando, 3 cai, 4 zonzo, 5-6 levanta).

const BT = ZD.bote;
const emBote = e => !!(e && e.pego);

// o corredor esta correndo e chegou perto: comeca o salto. true = assumiu
function tentarBote(z, j, borda) {
  if (!z.v.atropela || z.rasteja || z.tGolpe > 0 || Math.abs(z.vx) < BT.minVel || borda > BT.alcance || borda < 6) return false;
  if (emBote(j) || !j.noChao || j.acao && j.acao.trava || Math.abs((j.y + j.h) - (z.y + z.h)) >= 20) return false;
  const lado = Math.sign(centro(z) - centro(j)) || 1;   // de que lado da pessoa ele vem
  z.estado = 'bote'; z.presa = j.id; z.vx = 0; z.alerta = 0;
  z.salta = { vit: j.id, fase: 'salto', t: 0, lado, de: centro(z), toques: 0, mordeu: 0 };
  som('zumbi_agarra'); som('zumbi_gemido', { zumbi: z.id });
  evento('bote_salto', { quem: j.id, zumbi: z.id });
  return true;
}
// da o golpe: chute ou socao (sorteado), e o corredor sai voando
function soltarBote(z, salvo) {
  const B = z.salta; if (!B) return;
  if (B.fase === 'preso' || B.fase === 'impacto') {
    B.fase = 'golpe'; B.t = 0; B.salvo = !!salvo; B.tipo = Math.random() < 0.5 ? 'chute' : 'soco'; B.bateu = false;
    som('golpe_leve'); evento('bote_soltou', { quem: B.vit, por: salvo ? 'parceiro' : 'propria forca', golpe: B.tipo });
    if (dicaLutaEl && !lutaAtiva() && B.vit === pers[atual].id) dicaLutaEl.classList.remove('on');
    return;
  }
  if (B.fase === 'salto') fimBote(z);
}
// tem outro zumbi em cima de quem esta no chao?
function outroNoAlvo(z, e) {
  return zumbis.some(o => o !== z && !o.salta && o.estado !== 'morto' && Math.abs(centro(o) - centro(e)) < (o.w + e.w) / 2 + 8 && Math.abs((e.y + e.h) - (o.y + o.h)) < 24);
}
function arremessar(z, e) {
  const B = z.salta;
  B.chao = e.y + e.h; B.vx = B.lado * BT.arremesso[0]; B.vy = -BT.arremesso[1];
  som('empurrao'); som('porta_pancada', { forca: 1 }); jorrarSangue(centro(e) + B.lado * 14, e.y + e.h - 24, 10, B.lado, 1);
  if (e === pers[atual]) dorGolpe(B.lado, true, 0.7);
}
function fimBote(z) {
  const B = z.salta; if (!B) return;
  const e = pers.find(q => q.id === B.vit);
  if (e && e.pego === z) { e.pego = null; if (e.acao && e.acao.tipo === 'preso') e.acao = null; }
  z.salta = null;
  if (z.estado !== 'morto') { z.estado = 'atordoado'; z.atordoado = 0.8; z.tGolpe = BT.espera; z.olha = -B.lado; }
  if (dicaLutaEl && !lutaAtiva()) dicaLutaEl.classList.remove('on');
}
// derrubado e com outro chegando: um amigo perto (o mesmo descanso do agarrao, sistemas/zumbis.js) corre e tira o corredor
function socorroNoBote(B, e, dt) {
  if (!B.ajuda) {
    const f = pers.find(p => p !== e && podeAjudar(p) && B.tGrupo >= AJUDA.reage * demoraAmigo(p, e) && !(p.ajudaEm > tempo) && Math.abs(centro(p) - centro(e)) < DIF().ajudaAlcance && Math.abs(p.y + p.h - e.y - e.h) < 8);
    if (!f) return false;
    B.ajuda = { quem: f }; f.ajudaEm = tempo + DIF().ajudaDescanso * demoraAmigo(f, e); som('esforco_' + vozBicho(f), { quem: f.id });
  }
  const f = B.ajuda.quem, dx = centro(e) - centro(f);
  if (!podeAjudar(f)) { B.ajuda = null; return false; }
  f.olha = Math.sign(dx) || f.olha;
  if (Math.abs(dx) > 40) { f.vx = f.olha * AJUDA.vel; return false; }
  f.vx = 0; f.ajudando = tempo + 0.45; evento('amigo_ajudou', { quem: f.id, salvou: e.id });
  return true;
}
// um toque de Pular ou Atirar quando esta preso. true = o toque foi usado aqui
function apertarBote() {
  if (apertarChefe()) return true;   // o rato segurando (sistemas/chefe_rato.js)
  const e = pers[atual], z = e.pego; if (!z || !z.salta) return false;
  if (z.salta.fase === 'preso') { z.salta.toques += 1; tremer1(e); }
  return true;
}
function tremer1(e) { dor.trancoY -= 1.5; if (Math.random() < 0.3) som('passo', { personagem: e.id }); }

function passoBote(dt) {
  for (const e of pers) if (e.pego && !e.pego.chefe && (!zumbis.includes(e.pego) || !e.pego.salta)) { e.pego = null; if (e.acao && e.acao.tipo === 'preso') e.acao = null; if (dicaLutaEl && !lutaAtiva()) dicaLutaEl.classList.remove('on'); }   // o zumbi sumiu (lista limpa)
  for (const z of zumbis.slice()) {
    const B = z.salta; if (!B) continue;
    const e = pers.find(q => q.id === B.vit);
    if (z.estado === 'morto') { fimBote(z); continue; }
    B.t += dt;
    if (B.fase === 'voo') {   // voando pra longe
      B.vy += 520 * dt; moverX(z, B.vx * dt); z.y += B.vy * dt;
      if (z.y + z.h >= B.chao && B.vy > 0) { z.y = B.chao - z.h; B.fase = 'caido'; B.t = 0; som('aterrissar'); evento('bote_caiu_longe', { zumbi: z.id }); }
      continue;
    }
    if (B.fase === 'caido') { if (B.t >= BT.caido) fimBote(z); continue; }
    if (!e) { fimBote(z); continue; }
    const sv = saudeDe(e), eu = e === pers[atual], k = ritmoFatal(B, e);   // sistemas/presa.js
    if (B.fase === 'salto') {
      const q = Math.min(1, B.t / BT.salto), alvo = centro(e) + B.lado * 6;
      z.x = B.de + (alvo - B.de) * q - z.w / 2; z.olha = -B.lado;
      if (q >= 1) {
        const longe = Math.abs((e.y + e.h) - (z.y + z.h)) > 22 || sv.morto > 0 || emBote(e);
        if (longe) { fimBote(z); continue; }   // pulou a tempo: ele passa
        B.fase = 'impacto'; B.t = 0;
        e.pego = z; e.olha = B.lado; e.vx = 0; e.vy = 0;
        iniciarAcao(e, 'preso', { dir: -B.lado });
        moverX(e, -B.lado * 8);
        machucar(e, 'atropelo', -B.lado, { semAcao: true });
        if (eu) dorGolpe(-B.lado, true);
        som('aterrissar'); gritar(e);
        evento('derrubado', { quem: e.id, por: 'bote' });
      }
      continue;
    }
    if (B.fase !== 'golpe') { z.x = centro(e) - z.w / 2; z.y = e.y + e.h - z.h; }
    if (B.fase === 'impacto') { if (B.t >= BT.impacto) { B.fase = 'preso'; B.t = 0; } }
    else if (B.fase === 'preso') {
      const grupo = outroNoAlvo(z, e);
      if (eu) {
        if (ent.pedido) { ent.pedido = false; apertarBote(); }
        if (dicaLutaEl) { dicaLutaEl.textContent = grupo ? 'SOLTA! Vem mais um!' : 'Aperte Pular ou Atirar'; dicaLutaEl.classList.add('on'); }
        B.toques = Math.max(0, B.toques - BT.perdePorSegundo * dt);
      } else if (companheiroAge() && !e.semAr) B.toques += PR.toquesPorSegundo * dt;   // o companheiro se debate sozinho
      if (B.toques >= BT.toques || (!grupo && B.t >= BT.preso)) {
        if (!B.falhou && fraco(e)) {   // sem forca: uma mordida antes do golpe (sistemas/sobrevivencia.js)
          B.falhou = true; B.toques = 0; B.t = Math.min(B.t, BT.preso - AG.tentaDeNovo); z.boca = 0.3;
          evento('empurrao_falhou', { quem: e.id }); avisarEm(e, e.semAr ? 'sem fôlego' : 'o braço não aguenta');
          machucar(e, 'mordida', -B.lado, { parte: 'ombro', naoMata: true, semAcao: true });
        } else soltarBote(z, false);
        continue;
      }
      if (!grupo) { B.tGrupo = 0; B.mordeu = 0; continue; }   // sozinho ele nao morde: a pessoa se solta
      B.tGrupo = (B.tGrupo || 0) + dt * k;
      if (socorroNoBote(B, e, dt)) { soltarBote(z, true); continue; }
      if (B.mordeu < BT.mordidas.length && B.tGrupo >= BT.mordidas[B.mordeu]) {
        B.mordeu++; z.boca = 0.3;
        machucar(e, 'mordida', -B.lado, { parte: B.mordeu === 1 ? 'ombro' : 'pescoco', naoMata: true, semAcao: true });
        if (eu) dorGolpe(-B.lado, true);
      }
      if (B.tGrupo >= BT.grupoMata) {
        B.fase = 'estouro'; B.t = 0;
        jorrarSangue(centro(e) - B.lado * 8, e.y + e.h - 14, 60, 0, 1.7); som('gore'); if (eu) dorGolpe(0, true, 1.4);
        morrerPers(e, 'mordido ate morrer');
        if (dicaLutaEl) dicaLutaEl.classList.remove('on');
      }
    } else if (B.fase === 'golpe') {
      if (!B.bateu && B.t >= BT.golpeAcerta) { B.bateu = true; arremessar(z, e); }
      if (B.t >= BT.golpeSolta) {   // o pe (ou o punho) ainda esta nele ate aqui; depois ele voa
        if (!B.voando) { B.voando = true; moverX(z, B.lado * 18); }
        B.vy += 520 * dt; moverX(z, B.vx * dt); z.y = Math.min(B.chao - z.h, z.y + B.vy * dt);
      }
      if (B.t >= BT.golpe) {   // a pessoa ja levantou; o corredor segue no ar
        if (e.pego === z) { e.pego = null; if (e.acao && e.acao.tipo === 'preso') e.acao = null; }
        B.fase = 'voo'; B.t = 0;
      }
    } else if (B.fase === 'estouro') { if (B.t >= BT.estouro) { B.fase = 'comendo'; B.t = 0; } }
    else if (B.fase === 'comendo') {
      if (sv.morto <= 0) { fimBote(z); z.estado = 'vagando'; z.atordoado = 0; continue; }
      if (Math.floor(B.t * 2.4) !== B.mastiga) { B.mastiga = Math.floor(B.t * 2.4); jorrarSangue(centro(e) - B.lado * 6, e.y + e.h - 10, 5, 0, 0.7); if (B.mastiga % 2) som('mordida', { parte: 'tronco' }); }
    }
  }
}

// ---------- desenho ----------
// o par e desenhado junto, no mesmo ponto: primeiro quem esta embaixo, depois o corredor
function quadrosBote(B) {
  const t = B.t, ciclo = Math.floor(t * (B.toques > BT.toques * 0.5 ? 11 : 8));
  if (B.fase === 'salto') return [null, t < 0.09 ? 0 : 1];
  if (B.fase === 'impacto') return [t < BT.impacto * 0.45 ? 0 : 1, 2];
  if (B.fase === 'preso') { const i = ciclo % 4; return [2 + i, 3 + i]; }
  if (B.fase === 'estouro') return [4, 7];   // a mordida que estoura
  if (B.fase === 'comendo') return [6, 8 + Math.floor(t * 4.5) % 4];
  const base = B.tipo === 'chute' ? 0 : 3;   // golpe: puxa, acerta, segue
  return [base + (t < BT.golpeAcerta ? 0 : t < BT.golpeSolta ? 1 : 2), null];
}
function desenharBotes(cx, cy) {
  for (const z of zumbis) {
    const B = z.salta; if (!B) continue;
    const e = pers.find(q => q.id === B.vit); if (!e) continue;
    const [qv, qc] = quadrosBote(B);
    const folhas = f => (B.lado < 0 ? espelho : imgs)[f];   // desenhado pra quem vem da direita
    const poeCorpo = (nome, q) => { if (q === null || !imgs[nome]) return; const [img, i] = folhaDoCorpo(e, nome, q, B.lado < 0 ? -1 : 1); poe(img, i, centro(e), e.y + e.h); };   // com as feridas dele (sistemas/sangue.js)
    const poe = (img, q, x, y) => { if (img && q !== null) ctx.drawImage(img, q * LQ, 0, LQ, QA, fino(x - cx) - LQ / 2, fino(y - cy) - 62, LQ, QA); };
    const letra = z.cabeca % 2 ? 'B' : '', zFolha = 'zumbiCorredorBote' + letra, zVoo = 'zumbiCorredorArremesso' + letra;
    if (B.fase === 'salto') {   // no ar: arco de onde arrancou ate a pessoa
      const k = Math.min(1, B.t / BT.salto);
      sombraPe(fino(centro(z) - cx), fino(z.y + z.h - cy), 18, 0.25);
      poe(folhas(zFolha), qc, centro(z), z.y + z.h - Math.sin(k * Math.PI) * 6);
      continue;
    }
    if (B.fase === 'voo' || B.fase === 'caido') {
      sombraPe(fino(centro(z) - cx), fino(B.chao - cy), 26, 0.25);
      poe(folhas(zVoo), B.fase === 'voo' ? 1 + Math.floor(B.t * 9) % 2 : B.t < 0.18 ? 3 : B.t < BT.caido * 0.62 ? 4 : B.t < BT.caido * 0.82 ? 5 : 6, centro(z), z.y + z.h);
      continue;
    }
    sombraPe(fino(centro(e) - cx), fino(e.y + e.h - cy), 44, 0.3);
    if (B.fase === 'golpe') {
      const sentado = B.t >= BT.golpeSenta, pessoa = () => poeCorpo(e.id + (sentado ? 'Bote' : 'BoteGolpe'), sentado ? 8 : qv);
      if (B.t < BT.golpeAcerta) { pessoa(); poe(folhas(zFolha), 4, centro(e), e.y + e.h); }
      else if (B.t < BT.golpeSolta) { poe(folhas(zVoo), 0, centro(e), e.y + e.h); pessoa(); }   // no contato a pessoa vai POR CIMA: senao a cabeca dele esconde o punho e o pe
      else { poe(folhas(zVoo), 1, centro(z), z.y + z.h); pessoa(); }
      continue;
    }
    poeCorpo(e.id + 'Bote', qv);
    poe(folhas(zFolha), qc, centro(e), e.y + e.h);
    poeCorpo(e.id + 'BoteFrente', qv);   // o braco empurrando o focinho dele
    if (B.fase === 'preso' && e === pers[atual]) {   // forca pra soltar
      const x = fino(centro(e) - cx) - 17, y = fino(e.y + e.h - cy) - 62;
      px(ctx, x, y, 34, 5, '#1b1310'); px(ctx, x + 1, y + 1, Math.round(32 * Math.min(1, B.toques / BT.toques)), 3, '#f0c040');
      if (B.tGrupo > 0) { px(ctx, x, y + 6, 34, 2, '#1b1310'); px(ctx, x, y + 6, Math.round(34 * Math.max(0, 1 - B.tGrupo / BT.grupoMata)), 2, '#e5484d'); }   // o tempo so corre se chegou outro
    }
  }
}
