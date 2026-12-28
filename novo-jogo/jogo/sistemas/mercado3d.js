// O MERCADO (Chaz) EM 2D COM 3D: o que se joga no lugar da cena 'mercado' (dados/cena2.json) quando ha placa de video. As falas sao lidas de la,
// palavra por palavra. ANTES: o preco do arroz. DURANTE: o jogador anda, o refri ja leva 10 reais e 1 dos 3 lugares, e sobram dois pra ele escolher;
// as prateleiras esvaziam sozinhas, porque os outros tambem compram. DEPOIS: o caixa, e a rua. O que ele leva fica em historia.compras e volta como
// opcao na fuga (planos/plano_mestre.md). O urso que fala do jornal e o mesmo da escada: fica olhando a prateleira vazia do leite em po.
const PASSOS_MERC = () => CENAS.mercado.passos, FALAS_MERC = () => PASSOS_MERC().filter(p => p.fala), CARTEIRA = 28, REFRI_CUSTA = 10, LEVA_ALEM = 2;
function acaoMercado3d(p) {
  if (p.acao !== 'mercado3d') return false; cena.esperando = { tipo: 'jogavel' }; const P = palcoDoJogo(), esta = cena; historia.compras = null; if (!P) { mercado2d(); return true; }
  P.rodar(roteiroMercado3d, () => { if (cena === esta) { cena.fade = 1; proximoPasso(); } }).catch(e => { console.error('mercado 3D:', e); if (cena === esta) mercado2d(); }); return true;
}
// a placa de video nao respondeu, ou caiu no meio: o mesmo trecho em 2D, do comeco
function mercado2d() { NOS.mercado.sem3d = true; historia.compras = null; limparPalco(); if (cena.ativa) comecarCena('mercado', true); }
function bateMercado(x, z, r) {
  if (x < 0.1 + r || x > KM.L - 0.1 - r || z > KM.F - r || z < 0.28 + r) return true; for (const k in MOVEIS_MERC) { const c = MOVEIS_MERC[k]; if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true; } if (z < 2.7 + r && x < 6.2) return true;   // atras do balcao so entra a caixa
  const S = palcoAtual && palcoAtual.mercado3d; if (S) for (const p of S.gente) { if (Math.hypot(p.x - x, p.z - z) < 0.26 + r) return true; if (p.carrinho && Math.hypot(p.x + Math.sin(p.rumo) * 0.72 - x, p.z + Math.cos(p.rumo) * 0.72 - z) < 0.3 + r) return true; } return false;
}
async function roteiroMercado3d(P, liga) {
  const semPlaca = forca3d.sim, { cl, mix, sm } = P, PI = Math.PI, F = FALAS_MERC(), toca = (s, volume = 1, taxa = 1) => { tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); };
  let ligado = false; P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); document.body.classList.add('jogo3d'); el3('').hidden = false; for (const n of ['jogo', 'obj', 'carrega', 'compras']) el3(n).hidden = true;
  P.aoParar = () => { P.vigia = null; P.aoPisar = null; limpaJogo3d(); document.body.classList.remove('jogo3d'); el3('').hidden = el3('compras').hidden = true; if (P.mercado3d) P.mercado3d.zera(); };
  const t0 = performance.now(), espera = setTimeout(() => { if (!ligado && palcoAtual === P && P.ativo) el3('carrega').hidden = false; }, 700), anda = [0, 1, 2, 3, 4, 5, 6, 7].map(q => [q, 'neutra']);
  await folhasSoltas3d(P, 'chaz'); P.doJogo('chazPegar', 'ursoParado', 'pandaParado');
  await folhasDaGente3d(P, [{ id: 'caixa', quadros: [[8, 'neutra'], [9, 'neutra'], [8, 'pisca'], [19, 'neutra'], [20, 'neutra']] }, { id: 'repositor', quadros: [[19, 'neutra'], [20, 'neutra'], [8, 'pisca'], [8, 'neutra']] }, { id: 'dona', quadros: anda.concat([[8, 'neutra'], [19, 'neutra']]) }, { id: 'estudante', quadros: anda.concat([[8, 'neutra'], [19, 'neutra']]) }, { id: 'escritorio', quadros: anda.concat([[8, 'neutra'], [19, 'neutra'], [8, 'pisca']]) }]);
  await P.fatias(() => adiantarMercado3d(performance.now() + 24)); const S = P.mercado3d; if (!S) throw new Error('o mercado nao montou'); S.zera();
  if (!semPlaca) await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  P.lugar = S; clearTimeout(espera); el3('carrega').hidden = true; const E = novoJogo3d(P, { quem: 'chaz', x: 1.5, z: 8.75, olha: -PI / 2, bate: bateMercado }), cz = E.lm, info = P.info = { parte: 'arroz', levou: [], refri: false, tempo: 0, conversa: false }; S.quem = cz;
  P.aoPisar = a => { if (a.id === 'chaz') toca('passo_madeira', 0.5 + (a.corre ? 0.3 : 0), 1.2); };

  // ---------- quem esta no mercado. Todos ja existem no modo Mundo, na mesma hora e no mesmo servico ----------
  const passo = p => 8 * p.dist / 1.15 & 7, gente = (id, o) => Object.assign({ id, folha: 'ruaGente_' + id, rumo: 0, dist: 0, vel: 0, q: () => 0 }, o), andando = (t, p) => (p.pega > 0 ? 9 : p.vel > 0.05 ? passo(p) : p.pisca && t % 3.7 < 0.14 ? 10 : 8);
  const caixa = gente('caixa', { x: KM.caixa[0], z: KM.caixa[1], rumo: 0.6, q: (t, p) => (p.passa ? 3 + ((t * 5 | 0) % 2) : t % 4.3 < 0.14 ? 2 : (t * 0.7 | 0) % 2) }), repositor = gente('repositor', { x: 11.95, z: 7.4, rumo: PI / 2, q: t => (t % 9 > 7.4 ? (t % 9 < 7.55 ? 2 : 3) : (t * 1.7 | 0) % 2) }), dona = gente('dona', { x: 2.2, z: 13.05, rumo: PI / 2, carrinho: true, carga: ['#e8c040', '#d8502a', '#ece6d6', '#4a8a4a'].map(rgb01), q: andando, vai: [1.7, 8.9], anda: 0.62 }), estudante = gente('estudante', { x: 7.6, z: 4.4, rumo: -PI / 2, carrinho: true, carga: ['#3a6ac0', '#d88a2a', '#9a4ac0'].map(rgb01), q: andando, vai: [1.6, 7.9], anda: 0.7 }), moco = gente('escritorio', { x: 5.78, z: 9.6, rumo: PI / 2, pisca: true, q: andando });
  const conversa = (id, folha, em, rumo) => gente(id, { folha, x: em[0], z: em[1], rumo, q: () => 0 }), urso = conversa('alguem', 'ursoParado', KM.urso, -1.95), panda = conversa('amigo', 'pandaParado', KM.panda, 1.2); urso.firme = panda.firme = true;   // na cena eles nao desbotam perto da camera
  S.gente = [caixa, repositor, dona, estudante, moco, urso, panda];
  const livre = (p, x, z) => { const f = p.carrinho ? 1.45 : 0.85, dx = cz.x - p.x, dz = cz.z - p.z, n = Math.hypot(x, z) || 1, k = (dx * x + dz * z) / n; return !(k > 0 && k < f && Math.abs(dx * z - dz * x) / n < 0.62); };   // ninguem atropela o Chaz: para e espera
  const vaiGente = (p, x, z, v, dt) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.04) { p.vel = 0; return true; } p.rumo = vira3d(p.rumo, Math.atan2(dx, dz), Math.min(1, dt * 7)); const quer = livre(p, dx, dz) ? v : 0; p.vel += (quer - p.vel) * Math.min(1, dt * 6); const n = Math.min(d, p.vel * dt); p.x += dx / d * n; p.z += dz / d * n; p.dist += n; return false; };
  const leva = id => { if (S.estoque[id] > 0) { S.estoque[id]--; evento('acabou', { item: id }); } };
  // cada um tem uma lista do que faz depois de tal tempo de loja; no resto, passeia de uma ponta a outra
  const folga = historia.sacola === 'conferiu' ? 20 : 0;   // quem assumiu o refri no elevador nao perdeu tempo discutindo no AP
  const plano = { estudante: { em: 50, p: estudante, passos: [[6.65, 4.4], [6.65, 3.62], 'pilha', [6.65, 4.4]] }, escritorio: { em: 85, p: moco, passos: [[4.86, 9.6], 'curativo', [5.78, 9.6]] } };
  function vidaDaLoja(dt) {
    for (const k in plano) { const q = plano[k]; if (info.tempo < q.em + folga || !q.passos.length) continue; const s = q.passos[0], p = q.p; if (typeof s === 'string') { if (!p.pega) { p.pega = 1; p.vel = 0; p.rumo = k === 'estudante' ? PI : -PI / 2; } p.pega -= dt / 1.1; if (p.pega <= 0) { p.pega = 0; leva(s); q.passos.shift(); } } else if (vaiGente(p, s[0], s[1], 0.8, dt)) q.passos.shift(); p.ocupado = q.passos.length > 0; if (!p.ocupado && p === moco) p.rumo = PI / 2; }
    for (const p of [dona, estudante]) if (!p.ocupado) { if (p.para > 0) { p.para -= dt; p.vel = 0; } else { const a = p.vai[p.ida ? 1 : 0]; if (vaiGente(p, a, p === dona ? 13.05 : 4.4, p.anda, dt)) { p.ida = !p.ida; p.para = 1.6 + Math.random() * 2; } } }
    for (const p of [urso, panda]) p.salta = P.falando === p.id && P.tFala < P.durFala && (P.T * 7 | 0) % 2 ? KM.U : 0;
  }
  let pisca = 3, semT = 0; S.passo = dt => {
    vidaDaLoja(dt); pisca -= dt; if (pisca < 0) pisca = 2.5 + Math.random() * 5; S.pisca = pisca < 0.5 && (pisca * 17 | 0) % 2 ? 0.25 : 1;
    const perto = cz.z < 1.9 && cz.x > 8 && !cz.oculto; S.abre = cl(S.abre + (perto || S.sai ? dt : -dt) * 2.2);
    if (!semPlaca) { semT = P.semPlaca ? semT + dt : 0; if (semT > 2.5) mercado2d(); }
  };
  // o movel entre a camera e o Chaz abaixa ate o rodape
  P.vigia = dt => {
    const c = P.cam, A = info.parte === 'andar' && E.k > 0.3; for (const k in MOVEIS_MERC) { const m = MOVEIS_MERC[k], f = 0.12; let a = 0, b = 1; if (A) { for (const [p, q, lo, hi] of [[cz.x, c.x, m[0] - f, m[2] + f], [cz.z, c.z, m[1] - f, m[3] + f]]) { const d = q - p; if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) b = -1; continue; } let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); } } const tapa = A && b > a && 0.25 + (c.y - 0.25) * a < m[4], quer = tapa ? Math.min(1, 0.26 / m[4]) : 1, t = S.corta[k] === undefined ? 1 : S.corta[k]; S.corta[k] = Math.abs(quer - t) < 0.01 ? quer : t + (quer - t) * Math.min(1, dt * 11); }
    if (E.k < 0.98 && cz.alfa < 0.04) cz.sombra = 0; else cz.sombra = undefined;
  };

  // ---------- a carteira e os 3 lugares ----------
  const LV = info.levou, caixas = [...el3('compras').querySelectorAll('canvas')], gasto = () => LV.reduce((s, k) => s + ITENS_MERC[k].preco, 0) + (info.refri ? REFRI_CUSTA : 0);
  function pintaCompras(novo) {
    el3('dinheiro').textContent = 'R$ ' + (CARTEIRA - (info.pago === undefined ? gasto() : info.pago)); ['refri', LV[0], LV[1]].forEach((id, i) => { const g = caixas[i].getContext('2d'), tem = id && (i || info.refri); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 40, 40); g.fillStyle = '#1a0e2a'; g.fillRect(2, 0, 36, 40); g.fillRect(0, 2, 40, 36); g.fillStyle = info.passou > i ? '#f5c451' : '#7a6995'; g.fillRect(2, 2, 36, 36); g.fillStyle = '#2c1f46'; g.fillRect(4, 4, 32, 32); if (id) { const a = ARTE_MERC[id]; g.globalAlpha = tem ? 1 : 0.32; pintaItemMerc(g, id, 20 - a[0].length, 20 - a.length, 2); g.globalAlpha = 1; } caixas[i].classList.toggle('entrou', novo === i); if (novo === i) { caixas[i].style.animation = 'none'; void caixas[i].offsetWidth; caixas[i].style.animation = ''; } });
  }
  let pegando = 0, some = null; const pega = (em, fn) => { pegando = 0.5; E.pose = ['chazPegar', 0]; cz.vel = 0; cz.rumo = Math.atan2(em[0] - cz.x, em[2] - cz.z); some = fn; toca('pano', 0.5, 1.25); };
  const devolve = id => { LV.splice(LV.indexOf(id), 1); S.estoque[id]++; };
  function tocaItem(id) {
    const it = ITENS_MERC[id]; if (LV.includes(id)) { pega(it.em, () => { devolve(id); evento('compra', { item: id, fez: 'devolveu' }); pintaCompras(); }); return; }
    pega(it.em, () => { if (S.estoque[id] <= 0) return; const sai = LV.length >= LEVA_ALEM ? LV[0] : null; if (sai) devolve(sai); S.estoque[id]--; LV.push(id); toca('mochila', 0.5, 1.2); evento('compra', { item: id, fez: sai ? 'trocou' : 'pegou', saiu: sai }); pintaCompras(LV.length); });
  }
  let quer = null;   // o que o jogador tocou e que para o jogo um instante: 'pao', 'refri', 'caixa'
  function avisoDaqui() {
    if (pegando > 0) { P.aviso(null); return; } let m = 1.25, a = null; const v = (d, x) => { const n = Math.hypot(d[0] - cz.x, d[1] - cz.z); if (n < m) { m = n; a = x; } };
    for (const id in ITENS_MERC) { const it = ITENS_MERC[id], tem = LV.includes(id), p = 'R$ ' + it.preco; v(it.de, tem ? { texto: 'Devolver ' + it.nome, em: it.em, f: () => tocaItem(id) } : S.estoque[id] <= 0 ? { texto: 'Acabou', em: it.em, f: null } : { texto: LV.length >= LEVA_ALEM ? 'Trocar ' + ITENS_MERC[LV[0]].nome + ' por ' + it.nome : 'Pegar ' + it.nome + ' ' + p, em: it.em, f: () => tocaItem(id) }); }
    if (!info.pao) v([9.7, 5.0], { texto: 'Olhar o pão', em: [9.7, 0.9, 4.5], f: () => { quer = 'pao'; } }); if (info.conversa && !info.refri) v([KM.refri + 0.8, 14.7], { texto: 'Pegar o refri R$ ' + REFRI_CUSTA, em: [KM.refri + 0.8, 1.15, 15.35], f: () => { quer = 'refri'; } }); if (info.refri) v([4.7, 3.2], { texto: 'Pagar R$ ' + gasto(), em: [4.5, 0.95, 2.5], f: () => { quer = 'caixa'; } });
    if (!a) { P.aviso(null); return; } const c = Math.cos(E.yaw), s = Math.sin(E.yaw), l = (a.em[0] - cz.x) * c - (a.em[2] - cz.z) * s, f = E.k > 0.5 && Math.abs(l) < 1.15 ? (l < -0.1 ? -1.15 : 1.15) - l : 0;   // visto de tras, a coisa fica na frente dele: o aviso vai pro lado, pra nao tapar a cabeca
    P.aviso({ id: a.texto, texto: a.texto, x: a.em[0] + c * f, y: a.em[1] + 0.3, z: a.em[2] - s * f, fazer: a.f || (() => {}) });
  }
  const jogar = async (objetivo, alvo, acaba) => {   // devolve quando acaba() ou quando o jogador tocou em algo que para o jogo
    info.parte = 'andar'; ligaControle(E, true, objetivo, alvo); el3('compras').hidden = false; quer = null;
    await P.ate(dt => { info.tempo += dt; if (pegando > 0) { pegando -= dt; E.pose[1] = Math.min(4, (0.5 - pegando) / 0.07 | 0); if (pegando < 0.2 && some) { const f = some; some = null; f(); } if (pegando <= 0) E.pose = null; cameraJogo3d(E); } else passoJogo3d(E, dt); avisoDaqui(); return pegando <= 0 && (quer || acaba()); }); P.aviso(null); ligaControle(E, false); info.parte = 'cena'; cz.vel = 0; const q = quer; quer = null; return q;
  };
  const doRoteiro = (f, o) => P.fala(f.fala, f.texto, Object.assign({ efeito: f.efeito }, o)), volta = async (yaw, seg) => { E.yaw = E.yawA = yaw; E.pit = E.pitA = -0.02; E.k = E.vista = 1; P.camera(() => lugarDaCamera3d(E), seg); await P.plano(seg + 0.1, (k, t) => { cz.alfa = 1; if (t > seg * 0.4) cz.rumo = vira3d(cz.rumo, yaw, 0.12); }); };

  // ---------- ANTES: o preco do arroz. A camera sai da etiqueta, desliza rente a prateleira e acha a cara dele ----------
  cz.rumo = PI + 0.55; const az = (KM.arroz[0] + KM.arroz[1]) / 2, abre = t => P.olhaPara(mix(1.3, 1.0, t), mix(0.6, 1.12, t), mix(az, 6.75, t), mix(0.55, 1.52, sm(t)), mix(0.46, 0.98, t), mix(az, 8.75, t)); let ta = 0;
  P.corta(() => abre(0)); P.camera(dt => { ta += dt || 0; return abre(sm(cl((ta - 1.7) / 1.9))); }, 0.3); P.escuro = 1; ligado = true; liga(); evento('olhou', { o: 'arroz' }); await P.plano(3.7); await doRoteiro(F[0]);
  // ---------- DURANTE: a loja e dele. Todo corredor da no fundo, e no fundo estao o urso e o panda ----------
  pintaCompras(); await volta(0, 0.9); evento('cena_jogavel', { quem: 'chaz', em: 'mercado3d' });
  const olhaPao = async () => { info.pao = true; const yaw = E.yaw; evento('olhou', { o: 'pao' }); cz.oculto = true; el3('compras').hidden = true; let t = 0; P.corta(() => P.olhaPara(9.9, 1.35, 5.5, 9.72, 0.72, 4.36)); P.camera(dt => { t += dt || 0; return P.olhaPara(9.9 - t * 0.05, 1.35 - t * 0.07, 5.5 - t * 0.12, 9.72, 0.74, 4.36); }, 0.1); toca('or_mosca', 0.6); await P.plano(2.6); cz.oculto = false; await volta(yaw, 0.35); };
  for (;;) { const q = await jogar('Pegar o refri', [KM.refri + 0.8, 15], () => cz.z > 12.35); if (q === 'pao') await olhaPao(); else if (!q) break; }
  // alguem fala alto atras dele
  info.parte = 'conversa'; el3('compras').hidden = true; if (dona.x > cz.x - 2.2) { dona.x = Math.min(1.7, cz.x - 2.5); dona.ida = false; dona.para = 6; } if (dona.x < 0.9) dona.x = 0.9;
  const mx = (urso.x + panda.x) / 2, mz = (urso.z + panda.z) / 2, al = Math.atan2(mx - cz.x, mz - cz.z), s = Math.sin(al), c = Math.cos(al), longe = Math.hypot(mx - cz.x, mz - cz.z);
  P.COR.alguem = '#d8a878'; P.COR.amigo = '#a9c4de'; cz.rumo = al + PI * 0.72; E.cara = 'surpreso'; toca('mu_urso', 0.5); { const f = Math.min(1.9, longe - 0.7), x = cz.x + s * f, z = cz.z + c * f; P.corta(P.olhaPara(x + c * 0.5, 1.15, z - s * 0.5, cz.x, 1.0, cz.z)); P.camera(P.olhaPara(x + c * 0.35, 1.13, z - s * 0.35, cz.x, 1.02, cz.z), 1.2); } await P.plano(1.25, (k, t) => { if (t > 0.5) cz.rumo = vira3d(cz.rumo, al, 0.14); });
  // os dois na frente da prateleira vazia, o urso de frente; depois chega mais perto do panda
  cz.oculto = Math.hypot(cz.x - 11, cz.z - 12.2) < 1.3; P.corta(P.olhaPara(11.5, 1.2, 11.5, 11.28, 0.98, 13.6)); P.camera(P.olhaPara(11.5, 1.17, 11.7, 11.3, 0.98, 13.6), 3); await P.plano(0.3); await doRoteiro(F[1]);
  P.corta(P.olhaPara(11.3, 1.18, 11.75, 10.95, 1.0, 13.4)); P.camera(P.olhaPara(11.25, 1.16, 11.9, 10.95, 1.0, 13.4), 3); await doRoteiro(F[2]); cz.oculto = false;
  urso.firme = panda.firme = false; info.conversa = true; E.cara = ''; urso.rumo = PI / 2;   // o panda ri; o urso volta a olhar pra prateleira do leite, vazia
  await volta(Math.abs(cz.x - KM.refri - 0.8) > 1.2 ? Math.atan2(KM.refri + 0.8 - cz.x, 14.6 - cz.z) : 0, 0.6);
  for (;;) { const q = await jogar('Pegar o refri', [KM.refri + 0.8, 15], () => false); if (q === 'pao') await olhaPao(); else if (q === 'refri') break; }
  // ---------- o refri: a etiqueta, a porta, e a cara dele vista de dentro da geladeira ----------
  info.parte = 'refri'; el3('compras').hidden = true; const gx = KM.refri + 0.85; { cz.oculto = true; const e = [KM.refri + 0.5, 0.57]; P.corta(P.olhaPara(e[0] + 0.32, 0.74, 14.3, e[0] + 0.24, e[1], 15.35)); P.camera(P.olhaPara(e[0] + 0.3, 0.7, 14.45, e[0] + 0.24, e[1], 15.35), 1.2); await P.plano(1.2); }
  if (Math.abs(dona.x - gx) < 3.4) { dona.x = 3.3; dona.ida = false; dona.para = 5; } cz.oculto = false; cz.x = gx; cz.z = 14.55; cz.rumo = 0.5; P.corta(P.olhaPara(gx + 1.75, 1.3, 13.35, gx + 0.05, 0.92, 14.95)); P.camera(P.olhaPara(gx + 1.6, 1.25, 13.5, gx + 0.05, 0.94, 14.95), 2.4); toca('vida_geladeira'); await P.plano(0.5, k => { S.gel = sm(k); }); E.pose = ['chazPegar', 0]; await P.plano(0.45, k => { E.pose[1] = Math.min(4, k * 5 | 0); }); toca('capsula', 0.4, 0.7); info.refri = true; await P.plano(0.25); evento('compra', { item: 'refri', fez: 'pegou' });
  E.pose = null; cz.rumo = 0.35; cz.z = 14.15; P.corta(P.olhaPara(gx - 0.35, 1.12, 15.95, gx, 0.86, 14.15)); P.camera(P.olhaPara(gx - 0.25, 1.1, 15.85, gx, 0.86, 14.15), 3); const lata = () => { if (info.parte === 'refri' && info.refri) P.poe('merc_lata', 0, cz.x + 0.27, 0.5, cz.z + 0.12, 6 * KM.U, { sombra: 0, frente: 0.4 }); }; S.maisFiguras = lata; await doRoteiro(F[3]);
  S.maisFiguras = null; panda.fora = true; S.gente = S.gente.filter(p => p !== panda); plano.escritorio.em = Math.min(plano.escritorio.em, info.tempo + 12); P.corta(P.olhaPara(gx + 1.75, 1.3, 13.35, gx + 0.05, 0.92, 14.95)); await P.plano(0.45, k => { S.gel = 1 - sm(k); cz.rumo = vira3d(cz.rumo, PI, 0.14); }); S.gel = 0;
  // ---------- DEPOIS: o caixa. No caminho ainda da pra mudar de ideia ----------
  pintaCompras(0); await volta(PI, 0.8); for (;;) { const q = await jogar('Passar no caixa', [4.7, 3.1], () => false); if (q === 'pao') await olhaPao(); else if (q === 'caixa') break; }
  info.parte = 'caixa'; S.gente = S.gente.filter(p => p !== urso); if (Math.hypot(estudante.x - 4.7, estudante.z - 3.6) < 2.6) { estudante.x = 7.9; estudante.ida = false; estudante.para = 30; } cz.x = 4.35; cz.z = 3.15; cz.rumo = PI + 0.42; caixa.rumo = 0.7;
  P.corta(P.olhaPara(6.0, 2.0, 0.85, 4.1, 0.98, 2.5)); P.camera(P.olhaPara(5.85, 1.92, 0.95, 4.08, 1.0, 2.5), 5); info.pago = 0; info.passou = 0; pintaCompras(); const conta = ['refri', ...LV], precoDe = id => (id === 'refri' ? REFRI_CUSTA : ITENS_MERC[id].preco); E.pose = ['chazPegar', 4]; await P.plano(0.45);
  for (let i = 0; i < conta.length; i++) S.esteira.push([conta[i], 5.75 + i * 0.32]); toca('pano', 0.5); await P.plano(0.3); E.pose = null; caixa.passa = true;
  for (let i = 0; i < conta.length; i++) { await P.ate(dt => { for (const e of S.esteira) e[1] -= dt * 1.3; return S.esteira[0][1] < 3.95; }); S.esteira.shift(); toca('vida_bip', 2); info.pago += precoDe(conta[i]); info.passou = i + 1; pintaCompras(i); await P.plano(0.3); }
  caixa.passa = false; historia.compras = LV.slice(); evento('compras', { levou: LV.slice(), pagou: info.pago }); await P.plano(0.9); el3('compras').hidden = true;
  // ele sai pela porta da rua; a caixa ja olha pro proximo
  P.corta(P.olhaPara(8.6, 1.45, 5.4, 9.75, 1.0, 0.6)); P.camera(P.olhaPara(8.8, 1.4, 5.0, 9.8, 1.0, 0), 3.4); cz.x = 8.4; cz.z = 2.5; cz.alfa = 1; S.sai = true; S.gente = S.gente.filter(p => Math.hypot(p.x - 9.2, p.z - 3) > 4); await P.ate(dt => P.vai(cz, 9.8, 1.25, P3.andar, dt)); P.escuroAlvo = 1; await P.ate((dt, t) => P.vai(cz, 9.8, -1.1, P3.andar, dt) || t > 1.6); await P.plano(0.35, k => { P.escuro = Math.max(P.escuro, k); });
}
const rgb01 = c => rgbDe(c).slice(0, 3).map(v => v / 255);
