// BOTE DO CORREDOR (base: video do LM, Guts & Blackpowder): arranca e salta, os dois caem, ele fica por cima enquanto a
// pessoa segura e se debate. Pra se soltar: apertar Pular ou Atirar varias vezes, ou o parceiro acertar o corredor
// (trocar de personagem e atirar nele). Se ninguem tirar, ele morde o pescoco, mata e come. Numeros em dados/zumbis.json "bote".
// Quadros (80x64, ferramentas/): a pessoa em <id>_bote.png (0-1 caindo, 2-5 presa, 6 morta, 7-8 empurrando e sentando);
// o corredor em zumbi_corredor_bote.png (0-1 salto, 2 impacto, 3-6 por cima, 7 mordida final, 8-11 comendo).
// <id>_bote_frente.png: o braco de perto da pessoa, por cima do corredor (quadros 1-5).

const BT = ZD.bote;
const emBote = e => !!(e && e.pego);

// o corredor esta correndo e chegou perto: comeca o salto. true = assumiu
function tentarBote(z, j, borda) {
  if (!z.v.atropela || z.rasteja || z.tGolpe > 0 || Math.abs(z.vx) < BT.minVel || borda > BT.alcance || borda < 6) return false;
  if (emBote(j) || !j.noChao || j.acao && j.acao.trava || Math.abs((j.y + j.h) - (z.y + z.h)) >= 20) return false;
  const lado = Math.sign(centro(z) - centro(j)) || 1;   // de que lado da pessoa ele vem
  z.estado = 'bote'; z.vx = 0; z.alerta = 0;
  z.salta = { vit: j.id, fase: 'salto', t: 0, lado, de: centro(z), toques: 0, mordeu: 0 };
  som('zumbi_agarra'); som('zumbi_gemido', { zumbi: z.id });
  evento('bote_salto', { quem: j.id, zumbi: z.id });
  return true;
}
function soltarBote(z, salvo) {
  const B = z.salta; if (!B) return;
  const e = pers.find(q => q.id === B.vit);
  if (B.fase === 'preso' && e && !(saude[e.id] && saude[e.id].morto > 0)) {   // empurra ele de cima
    B.fase = 'solto'; B.t = 0; B.salvo = !!salvo; som('empurrao'); evento('bote_soltou', { quem: B.vit, por: salvo ? 'parceiro' : 'forca' }); return;
  }
  fimBote(z);
}
function fimBote(z) {
  const B = z.salta; if (!B) return;
  const e = pers.find(q => q.id === B.vit);
  if (e && e.pego === z) { e.pego = null; if (e.acao && e.acao.tipo === 'preso') e.acao = null; }
  z.salta = null;
  if (z.estado !== 'morto') { z.estado = 'atordoado'; z.atordoado = 1.6; z.tGolpe = BT.espera; moverX(z, B.lado * 14); z.olha = -B.lado; }
  if (dicaLutaEl && !lutaAtiva()) dicaLutaEl.classList.remove('on');
}
// um toque de Pular ou Atirar quando esta preso. true = o toque foi usado aqui
function apertarBote() {
  const e = pers[atual], z = e.pego; if (!z || !z.salta) return false;
  if (z.salta.fase === 'preso') { z.salta.toques += 1; tremer1(e); }
  return true;
}
function tremer1(e) { dor.trancoY -= 1.5; if (Math.random() < 0.3) som('passo', { personagem: e.id }); }

function passoBote(dt) {
  for (const e of pers) if (e.pego && (!zumbis.includes(e.pego) || !e.pego.salta)) { e.pego = null; if (e.acao && e.acao.tipo === 'preso') e.acao = null; if (dicaLutaEl && !lutaAtiva()) dicaLutaEl.classList.remove('on'); }   // o zumbi sumiu (lista limpa)
  for (const z of zumbis.slice()) {
    const B = z.salta; if (!B) continue;
    const e = pers.find(q => q.id === B.vit);
    if (!e || z.estado === 'morto') { fimBote(z); continue; }
    B.t += dt;
    const sv = saudeDe(e), eu = e === pers[atual];
    if (B.fase === 'salto') {
      const k = Math.min(1, B.t / BT.salto), alvo = centro(e) + B.lado * 6;
      z.x = B.de + (alvo - B.de) * k - z.w / 2; z.olha = -B.lado;
      if (k >= 1) {
        const longe = Math.abs((e.y + e.h) - (z.y + z.h)) > 22 || sv.morto > 0 || emBote(e);
        if (longe) { B.fase = 'errou'; fimBote(z); continue; }   // pulou a tempo: ele passa e se esborracha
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
    if (B.fase !== 'solto') { z.x = centro(e) - z.w / 2; z.y = e.y + e.h - z.h; }
    if (B.fase === 'impacto') { if (B.t >= BT.impacto) { B.fase = 'preso'; B.t = 0; } }
    else if (B.fase === 'preso') {
      if (eu) {
        if (ent.pedido) { ent.pedido = false; apertarBote(); }
        if (dicaLutaEl) { dicaLutaEl.textContent = 'SOLTA! Aperte Pular ou Atirar'; dicaLutaEl.classList.add('on'); }
        B.toques = Math.max(0, B.toques - BT.perdePorSegundo * dt);
      }
      if (B.toques >= BT.toques) { soltarBote(z, false); continue; }
      if (B.mordeu < BT.mordidas.length && B.t >= BT.mordidas[B.mordeu]) {
        B.mordeu++; z.boca = 0.3;
        machucar(e, 'mordida', -B.lado, { parte: B.mordeu === 1 ? 'ombro' : 'pescoco', naoMata: true, semAcao: true });
        if (eu) dorGolpe(-B.lado, true);
      }
      if (B.t >= BT.preso) {
        B.fase = 'estouro'; B.t = 0;
        jorrarSangue(centro(e) - B.lado * 8, e.y + e.h - 14, 60, 0, 1.7); som('gore'); if (eu) dorGolpe(0, true, 1.4);
        morrerPers(e, 'mordido ate morrer');
        if (dicaLutaEl) dicaLutaEl.classList.remove('on');
      }
    } else if (B.fase === 'estouro') { if (B.t >= BT.estouro) { B.fase = 'comendo'; B.t = 0; } }
    else if (B.fase === 'comendo') {
      if (sv.morto <= 0) { fimBote(z); z.estado = 'vagando'; z.atordoado = 0; continue; }
      if (Math.floor(B.t * 2.4) !== B.mastiga) { B.mastiga = Math.floor(B.t * 2.4); jorrarSangue(centro(e) - B.lado * 6, e.y + e.h - 10, 5, 0, 0.7); if (B.mastiga % 2) som('mordida', { parte: 'tronco' }); }
    } else if (B.fase === 'solto') { if (B.t >= BT.solta) fimBote(z); }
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
  return t < BT.solta * 0.5 ? [7, 4] : [8, 0];   // solto: empurra com os pes, depois senta zonzo
}
function desenharBotes(cx, cy) {
  for (const z of zumbis) {
    const B = z.salta; if (!B) continue;
    const e = pers.find(q => q.id === B.vit); if (!e) continue;
    const [qv, qc] = quadrosBote(B);
    const folhas = f => (B.lado < 0 ? espelho : imgs)[f];   // desenhado pra quem vem da direita
    const poe = (img, q, x, y) => { if (img && q !== null) ctx.drawImage(img, q * LQ, 0, LQ, QA, fino(x - cx) - LQ / 2, fino(y - cy) - 62, LQ, QA); };
    const zFolha = 'zumbiCorredorBote' + (z.cabeca % 2 ? 'B' : '');
    if (B.fase === 'salto') {   // no ar: arco de onde arrancou ate a pessoa
      const k = Math.min(1, B.t / BT.salto);
      sombraPe(fino(centro(z) - cx), fino(z.y + z.h - cy), 18, 0.25);
      poe(folhas(zFolha), qc, centro(z), z.y + z.h - Math.sin(k * Math.PI) * 6);
      continue;
    }
    sombraPe(fino(centro(e) - cx), fino(e.y + e.h - cy), 44, 0.3);
    const longe = B.fase === 'solto' ? B.lado * (18 + B.t * 34) : 0;   // empurrado pra tras, de onde veio
    poe(folhas(e.id + 'Bote'), qv, centro(e), e.y + e.h);
    poe(folhas(zFolha), qc, centro(e) + longe, e.y + e.h);
    if (B.fase !== 'solto') poe(folhas(e.id + 'BoteFrente'), qv, centro(e), e.y + e.h);   // o braco empurrando o focinho dele
    if (B.fase === 'preso' && e === pers[atual]) {   // forca pra soltar
      const x = fino(centro(e) - cx) - 17, y = fino(e.y + e.h - cy) - 62;
      px(ctx, x, y, 34, 5, '#1b1310'); px(ctx, x + 1, y + 1, Math.round(32 * Math.min(1, B.toques / BT.toques)), 3, '#f0c040');
      px(ctx, x, y + 6, 34, 2, '#1b1310'); px(ctx, x, y + 6, Math.round(34 * Math.max(0, 1 - B.t / BT.preso)), 2, '#e5484d');
    }
  }
}
