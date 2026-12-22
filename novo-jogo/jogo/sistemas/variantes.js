// VARIANTES de zumbi (dados/zumbis.json "tipos"): corredor (corre e derruba), vomitador (jato que enjoa e infecta, deixa poca),
// sapador (machado, capacete, nao agarra) e incendiario (joga UM molotov, depois vira zumbi comum).
// A maquina de estados e a do zumbi normal (sistemas/zumbis.js); aqui ficam os ataques proprios e os perigos no chao.

const perigos = { tiros: [], fogos: [], pocas: [] };   // tiros = o que esta voando (molotov, vomito)
const MAO_VARIANTE = { sapador: [43, 43], incendiario: [45, 42] };   // onde fica a mao da frente no quadro (olhando pra direita)
const PEGADA = [[6, 27], [4, 18], [6, 5], [16, 17], [16, 17]];   // onde se segura em cada quadro de zumbi_props (machado 0-2, molotov 3-4)

// nome da folha (imgs) de uma parte do zumbi, pela variante
function folhaZ(z, base) {
  if (!z.tipo || z.tipo === 'normal') return base;   // os zumbis das cenas nao tem tipo
  const nome = 'zumbi' + z.tipo[0].toUpperCase() + z.tipo.slice(1) + base.slice(5);
  return imgs[nome] ? nome : base;
}
function prop(q, x, y, olha, giro) {   // um quadro de 32x32 preso no ponto de pegada
  const img = imgs.zumbiProps; if (!img) return;
  const g = PEGADA[q] || [16, 16];
  ctx.save(); ctx.translate(fino(x), fino(y)); if (olha < 0) ctx.scale(-1, 1);
  if (giro) ctx.rotate(Math.round(giro / (Math.PI / 4)) * (Math.PI / 4));
  ctx.drawImage(img, q * 32, 0, 32, 32, -g[0], -g[1], 32, 32);
  ctx.restore();
}
// o que a variante carrega, desenhado antes do braco da frente (a mao cobre o cabo). dx, dy = canto do quadro na tela
function desenharNaMao(z, dx, dy) {
  const M = MAO_VARIANTE[z.tipo]; if (!M) return;
  const x = dx + (z.olha < 0 ? QL - 1 - M[0] : M[0]), y = dy + M[1];
  if (z.tipo === 'sapador') prop(z.estado === 'preparando' ? 0 : z.golpeT > 0 ? 2 : 1, x, y, z.olha);
  else if (z.temMolotov) prop(3 + Math.floor(tempo * 9) % 2, x, y - (z.estado === 'atirando' ? 14 : 0), z.olha);
}

// chamado quando o zumbi esta perseguindo: comeca o ataque proprio se for a hora. true = assumiu
function ataqueEspecial(z, j, dx, borda, mesmoNivel) {
  if (!mesmoNivel) return false;
  const d = Math.abs(dx), s = saude[j.id];
  if (s && (s.morto > 0 || s.agarrado)) return false;
  const vom = z.v.vomito, mol = z.v.molotov, A = z.v.atropela;
  // corredor embalado: em vez de parar pra agarrar, tromba
  if (A && !z.rasteja && z.tGolpe <= 0 && Math.abs(z.vx) >= A.minVel && borda <= ZB.alcance + 1 && j.noChao && !(j.acao && j.acao.trava) && Math.abs((j.y + j.h) - (z.y + z.h)) < 24) { atropelar(z, j); return true; }
  if (vom && z.tGolpe <= 0 && d >= vom.de && d <= vom.ate) { z.estado = 'vomitando'; z.preparo = vom.preparo; som('zumbi_gemido', { zumbi: z.id }); return true; }
  if (mol && z.temMolotov && d >= mol.de && d <= mol.ate) { z.estado = 'atirando'; z.preparo = mol.preparo; evento('zumbi_vai_atirar_fogo', { zumbi: z.id }); return true; }
  if (z.v.machado && z.tGolpe <= 0 && borda <= z.v.machado.alcance) { z.estado = 'preparando'; z.preparo = z.v.machado.preparo; z.levantou = true; return true; }
  return false;
}
function passoEspecial(z, j, dt) {
  const dx = centro(j) - centro(z);
  z.olha = Math.sign(dx) || z.olha;
  z.preparo -= dt;
  z.boca = Math.max(z.boca, z.estado === 'vomitando' && z.preparo < 0.35 ? 0.2 : 0);
  if (z.preparo > 0) return;
  if (z.estado === 'vomitando') {
    z.boca = 0.6; som('vomito');
    const boca = { x: centro(z) + z.olha * 16, y: z.y + z.h - 28 }, d = Math.min(Math.abs(dx), z.v.vomito.ate);
    for (let i = 0; i < 5; i++) perigos.tiros.push({ tipo: 'vomito', x: boca.x, y: boca.y, vx: z.olha * d * (1.5 + i * 0.16), vy: -45 - i * 9, t: 0, dono: z });
    z.tGolpe = z.v.vomito.espera;
  } else {
    z.temMolotov = false;
    const voo = 0.8, x0 = centro(z) + z.olha * 10, y0 = z.y + z.h - 36;
    perigos.tiros.push({ tipo: 'molotov', x: x0, y: y0, vx: (centro(j) - x0) / voo, vy: (j.y + j.h - y0) / voo - 0.5 * 420 * voo, t: 0, dono: z });
    z.tGolpe = 1.2;
    evento('zumbi_atirou_fogo', { zumbi: z.id });
  }
  z.estado = 'perseguindo';
}
// corredor: trombou correndo, derruba o personagem
function atropelar(z, j) {
  const A = z.v.atropela, dir = Math.sign(centro(j) - centro(z)) || 1;
  z.tGolpe = A.espera; z.vx = -dir * 30;
  j.vx = dir * 130; j.olha = -dir; j.vy = -90; j.noChao = false;
  som('empurrao');
  machucar(j, 'atropelo', dir);
  if (!(saude[j.id] && saude[j.id].morto > 0)) iniciarAcao(j, 'derrubado', { dir });
  dorGolpe(dir, true);
  evento('atropelado', { quem: j.id, zumbi: z.id });
}
// sapador: o golpe de machado (depois do aviso com o machado levantado). Nao agarra.
function golpeMachado(z, j, dir, borda) {
  const M = z.v.machado;
  z.tGolpe = M.espera; z.golpeT = 0.35; z.estado = 'perseguindo';
  som('machado_vento');
  if (borda > M.alcance + 3 || Math.abs((j.y + j.h) - (z.y + z.h)) > 30) return;   // saiu de perto a tempo: o machado passa no vazio
  const f = machucar(j, 'machado', dir);
  const s = saude[j.id];
  j.vx = dir * 90;
  som('acerta_machado');
  if (s && s.agarrado) soltarAgarrao(j, false);
  if (f && f.parte === 'braco' && s && s.morto <= 0 && !s.semBraco && Math.random() < M.arrancaBraco) {
    arrancarBraco_pers(j, dir);   // como na mordida por tras: sem o braco, sangra ate morrer
    s.feridas.push({ parte: 'ombro', tipo: 'machado', t: 0, cura: 1e9, dps: AG.sangriaSemBraco, ate: 1e9, ox: -4, oy: 0 });
  }
  evento('zumbi_machadada', { zumbi: z.id, quem: j.id });
}

function acenderFogo(x, y) {
  perigos.fogos.push({ x, y, t: 0, dura: (ZD.tipos.incendiario.molotov || {}).fogo || 7, tDano: 0 });
  som('vidro_quebra'); som('fogo');
}
function passoPerigos(dt) {
  const j = pers[atual], vivo = !(saude[j.id] && saude[j.id].morto > 0);
  for (const z of zumbis) {
    z.golpeT = Math.max(0, z.golpeT - dt);
  }
  for (let i = perigos.tiros.length - 1; i >= 0; i--) {
    const p = perigos.tiros[i];
    p.t += dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const bateu = vivo && p.x > j.x - 3 && p.x < j.x + j.w + 3 && p.y > j.y - 4 && p.y < j.y + j.h;
    const chao = solido(Math.floor(p.x / T), Math.floor(p.y / T));
    if (p.tipo === 'vomito' && bateu) {
      const s = saudeDe(j), V = ZD.tipos.vomitador.vomito;
      if (!(s.enjoado > 0)) { s.infectado = true; evento('vomitado', { quem: j.id }); gritar(j); iniciarAcao(j, 'golpe', { dir: Math.sign(p.vx) }); }
      s.enjoado = V.enjoo; perigos.tiros.splice(i, 1); continue;
    }
    if (p.tipo === 'molotov' && (bateu || chao)) { acenderFogo(p.x, chao ? Math.floor(p.y / T) * T : j.y + j.h); perigos.tiros.splice(i, 1); continue; }
    if (chao) {
      if (p.tipo === 'vomito' && !perigos.pocas.some(q => Math.abs(q.x - p.x) < 14 && Math.abs(q.y - Math.floor(p.y / T) * T) < 4)) perigos.pocas.push({ x: p.x, y: Math.floor(p.y / T) * T, t: 0, dura: ZD.tipos.vomitador.vomito.poca });
      perigos.tiros.splice(i, 1); continue;
    }
    if (p.t > 3) perigos.tiros.splice(i, 1);
  }
  for (let i = perigos.pocas.length - 1; i >= 0; i--) {
    const q = perigos.pocas[i]; q.t += dt;
    if (q.t > q.dura) { perigos.pocas.splice(i, 1); continue; }
    if (vivo && j.noChao && Math.abs(j.x + j.w / 2 - q.x) < 12 && Math.abs(j.y + j.h - q.y) < 4) { const s = saudeDe(j); s.enjoado = Math.max(s.enjoado || 0, 0.6); }
  }
  for (let i = perigos.fogos.length - 1; i >= 0; i--) {
    const f = perigos.fogos[i]; f.t += dt; f.tDano -= dt;
    if (f.t > f.dura) { perigos.fogos.splice(i, 1); continue; }
    if (f.tDano > 0) continue;
    f.tDano = 0.6;
    if (vivo && Math.abs(j.x + j.w / 2 - f.x) < 22 && Math.abs(j.y + j.h - f.y) < 10) { machucar(j, 'queimadura', Math.sign(j.x - f.x) || 1); gritar(j); }
    for (const z of zumbis) if (z.estado !== 'morto' && Math.abs(centro(z) - f.x) < 22 && Math.abs(z.y + z.h - f.y) < 10) { z.vida -= 2; z.recuo = 1; }
  }
}
function desenharPerigosChao(cx, cy) {
  const img = imgs.zumbiProps; if (!img) return;
  for (const q of perigos.pocas) {
    ctx.globalAlpha = Math.min(1, (q.dura - q.t) / 1.5);
    ctx.drawImage(img, (12 + Math.floor((q.t * 3 + q.x) % 2)) * 32, 0, 32, 32, fino(q.x - 16 - cx), fino(q.y - 31 - cy), 32, 32);
    ctx.globalAlpha = 1;
  }
}
// fogo, vomito e molotov no ar passam na frente de todo mundo
function desenharPerigosFrente(cx, cy) {
  const img = imgs.zumbiProps; if (!img) return;
  for (const f of perigos.fogos) {
    ctx.globalAlpha = Math.min(1, (f.dura - f.t) / 1.2);
    for (let k = -1; k <= 1; k++) ctx.drawImage(img, (6 + (Math.floor(tempo * 10) + k + 4) % 4) * 32, 0, 32, 32, fino(f.x - 16 + k * 13 - cx), fino(f.y - 31 - cy) + (k ? 1 : 0), 32, 32);
    ctx.globalAlpha = 0.16; px(ctx, fino(f.x - 24 - cx), fino(f.y - 3 - cy), 48, 3, '#ff9a20'); ctx.globalAlpha = 1;
  }
  for (const p of perigos.tiros) {
    if (p.tipo === 'molotov') prop(5, p.x - cx, p.y - cy, p.vx < 0 ? -1 : 1, p.t * 11);
    else ctx.drawImage(img, (10 + Math.floor(p.t * 10) % 2) * 32, 0, 32, 32, fino(p.x - 16 - cx), fino(p.y - 16 - cy), 32, 32);
  }
}
// botao "Zumbi" da fase de teste: chama a proxima variante 6 blocos a frente do jogador
const ORDEM_CHAMAR = ['corredor', 'vomitador', 'sapador', 'incendiario', 'normal'];
let chamadas = 0;
function chamarZumbi(tipo) {
  if (cenaAtiva()) return null;
  const j = pers[atual], t = tipo || ORDEM_CHAMAR[chamadas++ % ORDEM_CHAMAR.length];
  let col = Math.floor(centro(j) / T) + j.olha * 7;
  col = Math.max(1, Math.min(COLS - 2, col));
  let chao = Math.floor((j.y + j.h) / T);
  while (chao > 1 && solido(col, chao - 1)) chao--;
  const z = novoZumbi({ id: 'chamado', col, chao, cabeca: chamadas % 2, olha: -j.olha, area: [Math.max(0, col - 4), col + 4], tipo: t });
  zumbis.push(z);
  evento('zumbi_chamado', { tipo: t });
  atualizarHud();
  return z;
}
const btZumbi = document.getElementById('btZumbi');
if (btZumbi) btZumbi.addEventListener('click', ev => { ev.preventDefault(); const z = chamarZumbi(); if (z) btZumbi.textContent = 'Zumbi: ' + z.v.nome; });
