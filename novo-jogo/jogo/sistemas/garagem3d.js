// A GARAGEM (Frankie) EM 2D COM 3D: o que se joga entre a escada e o carro do urso (Cena 6, caminho fugir). O LM disse "Pode sim" em 24/12/2026 a pergunta
// da garagem jogavel: escuro, chave na mao; tu aperta, o carro certo pisca e buzina, e a buzina chama quem mais esta la embaixo. Nenhuma fala.
// Quem pegou a chave na escada foi a Frankie, entao e ela que se controla; os outros tres esperam na porta, com a lanterna do Chaz.
//   - apertar: o carro responde. Por um instante da pra ver tudo, e todo infectado anda pra ele.
//   - nao apertar: da pra achar no olho (a cadeirinha no vidro de tras) e sair sem barulho nenhum.
//   - bater na lataria de outro carro: o barulho muda de lugar, e eles tambem.
//   - se um deles agarra a Frankie: com o urso vivo sobrou uma bala na escopeta, e o LM usa, uma vez; com o urso morto ela esta vazia, e o trecho volta pro comeco.
// O lugar e garagem3d_lugar.js, o andar e jogo3d.js. Sem placa de video a cena 6 segue em 2D, como era.
const GA = { sai: 4.7, ouve: 0.95, segue: 1.72, ronda: 0.5, vePerto: 2.7, veCorrendo: 6.4, agarra: 0.72, esquece: 2.4, espera: 1.7, fora: [['chaz', 0.85, 8.35], ['lm', 1.05, 5.75], ['rilley', 0.7, 9.1]], quantos: { facil: 4, medio: 5, dificil: 6, hardcore: 6 },
  // onde eles comecam: os dois primeiros estao de pe no meio do caminho; os outros, virados pra parede, so acordam com barulho
  nasce: [[9.6, 8.3, 1.2], [15.9, 5.7, -1.4], [21.7, 8.9, 0], [8.8, 12.4, 3.1], [5.9, 1.3, 0], [20.9, 9.5, 2.6]],
  barulho: [18.8, 8.1, -1.2] };   // quem barrou a porta fez barulho: tem um a mais, acordado (sistemas/barricada3d.js)
let semGaragem3d = false, garagem3d = null;   // semGaragem3d: a placa caiu no meio, desta vez vai em 2D. garagem3d: o trecho que esta rolando
function acaoGaragem3d(p) {
  if (p.acao !== 'garagem3d') return false; const P = !semGaragem3d && pode3d() ? palcoDoJogo() : null, esta = cena; if (!P) { semGaragem3d = false; proximoPasso(); return true; }
  cena.esperando = { tipo: 'jogavel' }; cena.fade = cena.fadeAlvo = 1;   // ate a primeira imagem, preto: nada da cena do carro aparece antes da hora
  const segue = () => { if (cena !== esta) return; cena.fade = cena.fadeAlvo = 0; cena.esperando = null; proximoPasso(); desenhar(); };   // desenhar: o corte e seco, sem um quadro preto velho no meio
  // a chave, a garagem, dentro do carro e a saida, no mesmo palco: um corte seco entre cada parte. No fim, direto pra estrada
  const pula = () => { if (cena !== esta) return; const n = esta.def.passos.map(q => q.acao).lastIndexOf('corte'); cena.i = n - 1; segue(); };
  P.rodar(async (P, liga) => { await roteiroGaragem3d(P, liga); const de = (esta.c6 || {}).saida3d; const f = P.aoParar; P.aoParar = null; if (f) f(); P.emPe = P.cheio = P.soPlaca = true; if (forca3d.sim) return; if (cena === esta) cena.fade = cena.fadeAlvo = 0; await roteiroDentro3d(P, de); await roteiroSaida3d(P, () => {}, de); esta.direto = true; }, () => (esta.direto ? pula() : segue())).catch(e => { console.error('garagem 3D:', e); garagem2d(esta); }); return true;
}
function garagem2d(esta) { limparPalco(); if (cena === esta && cena.ativa && cena.esperando && cena.esperando.tipo === 'jogavel') { cena.fade = cena.fadeAlvo = 0; cena.esperando = null; proximoPasso(); } }

// ---------- por onde da pra passar, e o que tapa a vista ----------
const bateCarroG = (q, x, z, r) => Math.abs(x - q.x) < 0.84 + r && Math.abs(z - q.z) < 1.92 + r;
function bateGaragem(E, x, z, r) {
  if (x < r + 0.1 || x > KG.lx - r || z < r || z > KG.lz - r) return true; for (const q of E.S.carros) if (bateCarroG(q, x, z, r)) return true;
  for (const [a, b] of PILARES_G) if (Math.abs(x - a) < KG.pilar + r && Math.abs(z - b) < KG.pilar + r) return true; return false;
}
function tapadoG(E, a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.18); for (let i = 1; i < n; i++) if (bateGaragem(E, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 0.02)) return true; return false; }
// de uma vaga pra outra sempre se passa pelo corredor do meio
function caminhoG(E, z, alvo) {
  if (!tapadoG(E, z, alvo)) return alvo; const meio = z.z > KG.corredor[0] && z.z < KG.corredor[1], lado = a => (a.z < 7 ? 5.35 : 8.65); if (!meio) return { x: z.x, z: lado(z) }; return Math.abs(alvo.x - z.x) > 0.25 ? { x: alvo.x, z: lado(alvo) } : alvo;
}
const portaDoCarro = q => ({ x: q.x - q.r * 1.32, z: q.z + q.r * 0.15 });   // do lado de quem dirige
const frenteDoCarro = q => ({ x: q.x, z: q.r > 0 ? 5.3 : 8.7 });

// ---------- comecar (e recomecar) o trecho ----------
function montaTrechoG(E, lugar) {
  const { S, lm } = E; S.carros = PARADOS_G.map(([v, f, tipo, cor]) => ({ x: KG.vagaX(v), z: KG.fila[f], r: f ? -1 : 1, arte: tipo + cor })); const [v, f] = LUGARES_G[lugar]; E.lugar = lugar; E.carro = { x: KG.vagaX(v), z: KG.fila[f], r: f ? -1 : 1, arte: 'urso', urso: true }; S.carros.push(E.carro);
  const nasce = GA.nasce.slice(0, GA.quantos[dificuldade] || 5), acordados = historia.barrou ? 3 : 2; if (historia.barrou) nasce.splice(2, 0, GA.barulho);
  E.inf = nasce.map(([x, z, rumo], n) => ({ n, cab: n % 2, x, z, rumo, estado: n < acordados ? 'quieto' : 'dorme', t: Math.random() * 3, ciclo: Math.random() * 8, geme: 2 + Math.random() * 5, semVer: 0, vira: false, tVira: -9, morto: false }));
  for (const z of E.inf) for (let k = 0; k < 12 && bateGaragem(E, z.x, z.z, 0.28); k++) { z.x += k % 2 ? 0.35 : 0; z.z += z.z < 7 ? 0.35 : -0.35; }
  Object.assign(E, { apertou: 0, espera: 0, piscaT: 0, mostra: 0, dentro: 0, preso: null, tPreso: 0, livre: 0, fim: null, bateu: 0 }); Object.assign(lm, { x: GA.sai, z: 7, rumo: Math.PI / 2, vel: 0, dist: lm.dist, oculto: false }); for (const a of E.amigos || []) if (a.xFim !== undefined) { a.x = a.xFim; a.z = a.zFim; a.rumo = Math.PI / 2; } E.yaw = E.yawA = Math.PI / 2; E.correndo = lm.corre = false; S.pisca = S.clarao = 0;
}
function barulhoG(E, x, z, alvo, raio, acorda) {   // quem ouve larga o que estava fazendo e vai ver. acorda: quantos dos que dormem levantam
  let n = acorda || 0; const perto = E.inf.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  for (const q of perto) { if (q.morto || q.estado === 'segura' || q.estado === 'persegue' || Math.hypot(q.x - x, q.z - z) > raio) continue; if (q.estado === 'dorme') { if (n <= 0) continue; n--; } q.estado = 'vai'; q.demora = 0.25 + Math.random() * 0.7; q.alvo = { x: alvo.x + (q.n % 3 - 1) * 0.75, z: alvo.z + (q.n % 2 ? 0.35 : -0.1) }; }
}
function apertaChaveG(E) {
  if (!E || !E.manda || E.espera > 0 || E.preso || E.mostra) return; const c = E.carro; E.apertou++; E.espera = GA.espera; E.piscaT = 1.25; E.S.piscaX = c.x; E.S.piscaZ = c.z + c.r * 0.8; E.toca('chave', 0.9); const v = 2.6 / (1 + Math.hypot(c.x - E.lm.x, c.z - E.lm.z) * 0.07);
  E.toca('buzina_distante', v, 1.25, 0.12); E.toca('buzina_distante', v, 1.25, 0.62); setTimeout(() => garagem3d === E && barulhoG(E, c.x, c.z, frenteDoCarro(c), 99, E.apertou === 1 ? 1 : 2), 260); E.dentro = 4; evento('cena_chave', { vezes: E.apertou });
  if (E.apertou === 1 && !forca3d.sim) mostraRespostaG(E);
}
// a primeira vez: corta pro carro que respondeu, depois pra quem ouviu, e volta seco pras costas dela. O mundo nao para; ela sim
function mostraRespostaG(E) {
  const { P } = E, c = E.carro, s = -c.r, quem = E.inf.filter(z => z.estado === 'quieto').sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; E.mostra = quem ? 1.75 : 0.9; E.mostraFim = quem ? 0.85 : 0; E.quemOuviu = quem; soltaJogo3d(); document.body.classList.add('naMostra'); P.aviso(null);
  P.corta(P.olhaPara(c.x + s * 2.7, 1.25, 7 - c.r * 0.1, c.x + s * 0.2, 0.75, c.z + c.r * 1.3)); P.camera(P.olhaPara(c.x + s * 2.45, 1.2, 7 - c.r * 0.35, c.x + s * 0.2, 0.75, c.z + c.r * 1.3), 1.2);
}
function passoMostraG(E, dt) {   // o pisca do carro bate na cara dele
  const { P } = E, z = E.quemOuviu, antes = E.mostra; E.lm.vel = 0; E.mostra = Math.max(0, E.mostra - dt);
  if (antes > E.mostraFim && E.mostra <= E.mostraFim && z && E.mostra > 0) { z.demora = 1.2; z.susto = 0; const a = Math.atan2(E.carro.x - z.x, E.carro.z - z.z), l = a + 0.55; z.rumo = a + 2.4; z.viraPro = a; z.vira = Math.sin(z.rumo - l - Math.PI) < 0; z.tVira = -9; const p = P.olhaPara(z.x + Math.sin(l) * 2.1, 1.15, z.z + Math.cos(l) * 2.1, z.x, 1.12, z.z); P.corta(p); P.camera(p, 1); }
  if (z && z.viraPro !== undefined && E.mostra < E.mostraFim - 0.3) z.rumo = vira3d(z.rumo, z.viraPro, Math.min(1, dt * 14));
  if (z && E.mostra > 0 && E.mostra <= E.mostraFim) { const a = z.viraPro; E.S.clarao = 0.26 + 0.2 * E.S.pisca; E.S.claraoX = z.x + Math.sin(a) * 1.6; E.S.claraoZ = z.z + Math.cos(a) * 1.6; }   // o pisca do carro bate na cara dele
  if (E.mostra <= 0) { if (z) delete z.viraPro; document.body.classList.remove('naMostra'); E.k = E.vista; cameraJogo3d(E); }
}
function bateNaLataG(E, q) {
  E.bateu = 1.6; E.toca('golpe_pesado', 1, 1.5); E.toca('metal', 1.3, 0.8); E.P.trem = 1.4; E.lm.rumo = Math.atan2(q.x - E.lm.x, q.z - E.lm.z); barulhoG(E, q.x, q.z, frenteDoCarro(q), 11, 0); evento('cena_bateu_no_carro', {});
}

// ---------- um quadro ----------
function passoInfectadosG(E, dt) {
  const { P, S, lm } = E;
  for (const z of E.inf) {
    z.t += dt; if (z.morto) { z.tMorto += dt; continue; } const d = Math.hypot(z.x - lm.x, z.z - lm.z); z.geme -= dt; if (z.geme <= 0) { z.geme = 4 + Math.random() * 5; E.toca('zumbi_gemido', (z.estado === 'persegue' ? 1.9 : 1.1) / (1 + d * 0.16), 0.85 + z.cab * 0.12); }
    if (z.estado === 'segura') { z.anda = false; continue; }
    const longe = (lm.corre && lm.vel > 2.6 ? GA.veCorrendo : lm.vel > 0.2 ? (z.estado === 'quieto' && Math.cos(z.rumo - Math.atan2(lm.x - z.x, lm.z - z.z)) < 0 ? 1.7 : GA.vePerto) : 1.7) * (S.pisca > 0.4 ? 1.35 : 1), ve = E.manda && !E.mostra && z.estado !== 'dorme' && d < longe && !tapadoG(E, z, lm);
    if (ve) { if (z.estado !== 'persegue') { E.toca('zumbi_gemido', 1.7 / (1 + d * 0.1), 1.25); z.susto = 0.3; } z.estado = 'persegue'; z.semVer = 0; z.alvo = { x: lm.x, z: lm.z }; }
    let v = 0, a = null; z.susto = Math.max(0, (z.susto || 0) - dt);
    if (z.estado === 'persegue') { if (!ve && (z.semVer += dt) > GA.esquece) { z.estado = 'ronda'; z.muda = 1.5; z.casa = { x: z.x, z: z.z }; } a = z.alvo; v = z.susto > 0 ? 0 : GA.segue; if (E.manda && !E.preso && E.livre <= 0 && d < GA.agarra) { agarraG(E, z); continue; } }
    else if (z.estado === 'vai') { if ((z.demora -= dt) > 0) continue; a = z.alvo; v = GA.ouve; if (Math.hypot(a.x - z.x, a.z - z.z) < 0.4) { z.estado = 'ronda'; z.muda = 2 + Math.random() * 3; z.casa = { x: z.x, z: z.z }; } }
    else if (z.estado === 'ronda') { if ((z.muda -= dt) <= 0) { z.muda = 2.4 + Math.random() * 3; const b = { x: z.casa.x + (Math.random() - 0.5) * 3.2, z: P.cl((z.casa.z - KG.corredor[0]) / 4.5) * 4.1 + 4.95 + (Math.random() - 0.5) * 1.2 }; z.alvo = bateGaragem(E, b.x, b.z, 0.3) ? null : b; } a = z.alvo; v = a && Math.hypot(a.x - z.x, a.z - z.z) > 0.25 ? GA.ronda : 0; }
    z.anda = false; if (!v || !a) continue; const w = caminhoG(E, z, a), r = Math.atan2(w.x - z.x, w.z - z.z), puxa = (z.ciclo % 4) < 2 ? 0.5 : 1.5, n = v * puxa * dt; z.rumo = vira3d(z.rumo, r, Math.min(1, dt * 7));
    const x0 = z.x, z0 = z.z, dx = Math.sin(r) * n, dz = Math.cos(r) * n; if (!bateGaragem(E, z.x + dx, z.z, 0.26)) z.x += dx; if (!bateGaragem(E, z.x, z.z + dz, 0.26)) z.z += dz; const foi = Math.hypot(z.x - x0, z.z - z0); z.anda = true; z.ciclo += dt * (v > 1.2 ? 6.4 : v > 0.7 ? 4.8 : 3) * (puxa < 1 ? 0.8 : 1.2);
    if (foi < n * 0.3) { const s = z.n % 2 ? 1 : -1, ex = Math.cos(r) * s * v * dt, ez = -Math.sin(r) * s * v * dt; if (!bateGaragem(E, z.x + ex, z.z + ez, 0.24)) { z.x += ex; z.z += ez; } }
    for (const b of E.inf) { const k = Math.hypot(z.x - b.x, z.z - b.z); if (b !== z && !b.morto && k < 0.72 && k > 0.01 && !bateGaragem(E, z.x + (z.x - b.x) / k * dt, z.z + (z.z - b.z) / k * dt, 0.24)) { z.x += (z.x - b.x) / k * dt; z.z += (z.z - b.z) / k * dt; } }
  }
}
function agarraG(E, z) {
  const { P, lm } = E; E.preso = z; E.tPreso = 0; E.mira = false; z.estado = 'segura'; lm.vel = 0; lm.rumo = Math.atan2(z.x - lm.x, z.z - lm.z); P.trem = 4; E.toca('zumbi_agarra', 1.3); E.toca('zumbi_gemido', 1.8, 1.4); E.cara = 'assustado'; E.P.dor = [0.1, 0.22]; evento('cena_agarrado', { quem: 'frankie', bala: E.bala, machado: E.machado });
  z.rumo = Math.atan2(lm.x - z.x, lm.z - z.z); document.body.classList.add('naMostra'); const mx = (z.x + lm.x) / 2, mz = (z.z + lm.z) / 2, a = lm.rumo; let melhor = null;   // de lado: da pra ver os dois
  for (const g of [0.4, 0.75, 0]) for (const s of [1, -1]) { const w = a + s * (Math.PI / 2 - g), x = mx + Math.sin(w) * 2.5, q = mz + Math.cos(w) * 2.5; if (!melhor && x > 0.4 && x < KG.lx - 0.4 && q > 0.4 && q < KG.lz - 0.4 && !tapadoG(E, { x, z: q }, { x: mx, z: mz })) melhor = [x, q]; }
  E.camPresa = melhor && !forca3d.sim ? P.olhaPara(melhor[0], 1.15, melhor[1], mx, 0.95, mz) : null; if (E.camPresa) { P.corta(E.camPresa); const nx = lm.x + Math.sin(lm.rumo) * 1.28, nz = lm.z + Math.cos(lm.rumo) * 1.28; if (!bateGaragem(E, nx, nz, 0.1)) { const f = 0.4, dx = mx - E.camPresa.x, dz = mz - E.camPresa.z, n = Math.hypot(dx, dz) || 1; z.x = nx + dx / n * f; z.z = nz + dz / n * f; } lm.tras = false; lm.vira = Math.sin(lm.rumo - E.camPresa.yaw) < 0; lm.tVira = -9; }
}
function soltaG(E) { const l = E.amigos && E.amigos.find(q => q.id === 'lm'); if (l) { l.borda = null; l.luz = undefined; } E.preso = null; E.camPresa = null; document.body.classList.remove('naMostra'); }
function passoPresaG(E, dt) {   // a bala que sobrou da escada, ou nada
  const { P, S, lm } = E, z = E.preso; E.tPreso += dt; const d = Math.hypot(z.x - lm.x, z.z - lm.z) || 1; if (d > (E.camPresa ? 1.4 : 0.6) && !z.morto) { z.x += (lm.x - z.x) / d * dt * 3; z.z += (lm.z - z.z) / d * dt * 3; }
  const a = E.amigos.find(q => q.id === 'lm'); const salva = E.machado > 0 || E.bala > 0; if (salva && E.tPreso > 0.55 && !E.mira) {   // ele veio atras dela: corta pras costas dele, com os dois na mira
    E.mira = true; const alvo = { x: (z.x + lm.x) / 2, z: (z.z + lm.z) / 2 }; let melhor = null, nota = -9; const dx = (z.x - lm.x) / d, dz = (z.z - lm.z) / d, lado = E.camPresa && -(dx * Math.cos(E.camPresa.yaw) - dz * Math.sin(E.camPresa.yaw)) > 0 ? -1 : 1;   // lado: quem fica a esquerda no agarrao continua a esquerda aqui
    for (let i = 0; i < 16; i++) { const h = i * Math.PI / 8, f0 = Math.sin(h), f1 = Math.cos(h), r0 = f1, r1 = -f0, k = dx * r0 + dz * r1, x = alvo.x - f0 * 3, q = alvo.z - f1 * 3, cx = alvo.x - f0 * 4.5 + r0 * 1.35 * lado, cz = alvo.z - f1 * 4.5 + r1 * 1.35 * lado; if (k * lado > nota && !bateGaragem(E, x, q, 0.3) && !bateGaragem(E, cx, cz, 0.12) && !tapadoG(E, { x: cx, z: cz }, alvo) && !tapadoG(E, { x, z: q }, alvo)) { nota = k * lado; melhor = [x, q, cx, cz]; } }
    if (melhor) { a.x = melhor[0]; a.z = melhor[1]; a.vel = 0; a.alfa = 1; if (E.machado > 0) { a.borda = [0.2, 0.25, 0.42]; a.luz = 1.35; } a.rumo = Math.atan2(z.x - a.x, z.z - a.z); a.tras = true; if (E.camPresa) { E.P.dor = [0, 0]; P.corta(P.olhaPara(melhor[2], 1.55, melhor[3], alvo.x, 1.0, alvo.z)); } }
  }
  if (E.machado > 0 && E.tPreso > 0.9) {   // quem barrou desceu com o machado: vai ele primeiro, e em silencio (ninguem mais acorda)
    E.machado = 0; a.tTiro = P.T - 0.02; a.xJoga = a.x; a.zJoga = a.z; E.voa = { t: 0, a: { x: a.x + Math.sin(a.rumo) * 0.4, z: a.z + Math.cos(a.rumo) * 0.4 }, z }; E.toca('golpe', 1.2, 0.8); return;
  }
  if (E.voa && E.voa.t < 1) { E.voa.t += dt / 0.26; const q = Math.sin(Math.min(1, E.voa.t * 1.4) * Math.PI) * 0.34; a.x = a.xJoga + Math.sin(a.rumo) * q; a.z = a.zJoga + Math.cos(a.rumo) * q;   // o corpo vai junto com o braco
     if (E.voa.t < 1) return; E.voa.t = 1; P.trem = 5; E.toca('acerta_machado', 1.6); E.toca('golpe_pesado', 0.8, 0.6, 0.05); z.morto = true; z.tMorto = 0; E.P.dor = [0, 0]; E.cara = 'assustado'; evento('cena_machado_voou', { quem: 'lm' }); return; }
  if (E.bala > 0 && !z.morto && E.tPreso > 0.9) {
    E.bala = 0; a.tTiro = P.T; S.clarao = 1; S.claraoX = a.x + Math.sin(a.rumo) * 0.8; S.claraoZ = a.z + Math.cos(a.rumo) * 0.8; P.trem = 6; E.toca('tiro', 1.2); E.toca('golpe_pesado', 0.9, 0.7, 0.05); z.morto = true; z.tMorto = 0; E.P.dor = [0, 0]; E.cara = 'assustado'; evento('cena_tiro', { quem: 'lm', acertou: 1, cartuchos: 0 });
    barulhoG(E, lm.x, lm.z, { x: P.cl(lm.x, 2, 21), z: lm.z < 7 ? 5.6 : 8.4 }, 99, 2); return;
  }
  if (z.morto) { const n = Math.max(0, 0.4 - z.tMorto) * 7 * dt, x = z.x + (z.x - lm.x) / d * n, q = z.z + (z.z - lm.z) / d * n; if (!bateGaragem(E, x, q, 0.2)) { z.x = x; z.z = q; } if (E.tPreso > 1.5) { soltaG(E); E.livre = 1.6; } return; }
  if (!salva && E.tPreso > 0.95) E.fim = 'pegou';
}
function avisosG(E) {
  const { P, lm } = E; if (E.preso || E.mostra) { P.aviso(null); return; } const p = portaDoCarro(E.carro), d = Math.hypot(p.x - lm.x, p.z - lm.z);
  if (d < 1.05) { P.aviso({ id: 'entrar', texto: 'Entrar no carro', x: p.x + E.carro.r * 0.35, y: 1.15, z: p.z, fazer: () => { E.fim = 'entrou'; } }); return; }
  let m = null, md = 0.62; if (E.bateu <= 0 && !E.inf.some(z => z.estado === 'persegue')) for (const q of E.S.carros) { if (q.urso) continue; const f = Math.hypot(Math.max(0, Math.abs(q.x - lm.x) - 0.84), Math.max(0, Math.abs(q.z - lm.z) - 1.92)); if (f < md) { md = f; m = q; } }
  P.aviso(m ? { id: 'bate' + m.x + m.z, texto: 'Bater no carro', x: P.mix(lm.x, m.x, 0.55), y: 1.25, z: P.mix(lm.z, m.z, 0.3), fazer: () => bateNaLataG(E, m) } : null);
}
function vidaG(E, dt) {   // o que anda sozinho, com ou sem o jogador
  const { S, P } = E; E.espera = Math.max(0, E.espera - dt); E.bateu = Math.max(0, E.bateu - dt); E.livre = Math.max(0, E.livre - dt); S.clarao = Math.max(E.cabine || 0, S.clarao - dt * 7); if (E.cabine && S.clarao <= E.cabine) { S.claraoX = E.carro.x; S.claraoZ = E.carro.z + E.carro.r * 1.2; }   // cabine: a luz de dentro do carro, com as portas abrindo
  E.piscaT = Math.max(0, E.piscaT - dt); const t = 1.25 - E.piscaT; S.pisca = E.piscaT > 0 && t > 0.1 ? Math.max(0, 1 - Math.abs(((t - 0.1) % 0.5) - 0.16) / 0.24) : 0; E.dentro = Math.max(0, E.dentro - dt); S.dentro = P.cl(E.dentro); const cz = E.amigos.find(a => a.id === 'chaz'); S.luzinha = cz && !cz.oculto && P.info.parte !== 'entra' ? { x: cz.x + Math.sin(cz.rumo) * 0.3 + Math.cos(cz.rumo) * 0.2, y: 0.78, z: cz.z + Math.cos(cz.rumo) * 0.3 - Math.sin(cz.rumo) * 0.2, rumo: cz.rumo } : null; E.lamp = P.cl((E.lamp || 0) + (S.luzinha ? dt * 1.3 : -dt * 4)); S.lanterna = E.lamp * (0.94 + 0.06 * Math.sin(P.T * 9) * Math.sin(P.T * 2.3)); passoInfectadosG(E, dt);
}

// ---------- desenho de quem esta la ----------
function genteG(E) {
  const P = E.P, U = P.PXU; if (E.voa) { const v = E.voa, k = v.t; if (k < 1) P.poe('machGira', (P.T * 34 | 0) % 8, P.mix(v.a.x, v.z.x, k), P.mix(1.5, 1.2, k) + Math.sin(k * Math.PI) * 0.55, P.mix(v.a.z, v.z.z, k), 48 * U, { meio: 1, sombra: 0.2, frente: 0.3 }); else if (v.z.morto) P.poe('machGira', 8, v.z.x, (v.z.tMorto > 0.3 ? 25 : v.z.tMorto > 0.12 ? 30 : 38) * U, v.z.z, 48 * U, { meio: 1, sombra: 0, frente: 0.12 }); }   // e fica cravado no corpo
  for (const z of E.inf) {
    if (z.some) continue; const l = Math.sin(z.rumo - P.C.a), T = P.T; if (!z.morto && Math.abs(l) > 0.3 && l < 0 !== z.vira && T - z.tVira > 0.6) { z.vira = l < 0; z.tVira = T; } const o = { flip: z.vira, sombra: 0.5, piso: 0 };
    if (z.morto && z.tMorto > 0.12) { const n = 'p3Chao' + z.cab; P.poe(n, z.tMorto < 0.3 ? 4 : 5, z.x, -P.A[n].pe * U, z.z, 64 * U, Object.assign(o, { sombra: 0.8 })); continue; }
    if (T - z.tVira < 0.07) { P.poe('p3ZumbiVira', z.cab, z.x, -2 * U, z.z, ALT3D * U, o); continue; }
    const q = z.morto || z.susto > 0 ? 19 : z.estado === 'segura' ? 18 : (z.estado === 'persegue' ? 8 : 0) + (z.anda ? z.ciclo | 0 : 3) % 8; P.poe('p3Zumbi' + z.cab, q, z.x, -2 * U - (z.anda && z.ciclo % 4 < 2 ? U : 0) + (z.anda ? 0 : Math.sin(z.t * 1.3) * U * 0.6), z.z, 72 * U, o);
  }
}
function poseEsperaG(E, a) {
  const { P } = E, id = a.id, g = vista3d(E, a, P.C.a), anda = a.vel > 0.12, v = a.vira;
  if (id === 'lm') { const t = P.T - (a.tTiro === undefined ? -9 : a.tTiro); if (g && t > 0.4) return ['p3LmVira', g[0] ? 1 : 0, g[1]]; if (a.tras) return anda ? ['lmCostasArmaCorre', a.dist / 0.3 | 0, false] : ['lmCostasArma', t < 0.1 ? 10 : t < 0.5 ? 11 : 9, v]; if (anda) return ['p3LmCorre', a.dist / 0.3 | 0, v]; return ['p3LmMira', t < 0.1 ? 7 : 6, v]; }
  if (g) return [id + 'SoltoVira', g[0] ? 1 : 0, g[0] ? false : g[1]]; if (a.tras) return [id + 'Costas', anda ? 1 + (a.dist / 0.42 | 0) % 4 : 0, false]; return anda ? [id + 'Correr', a.dist / 0.3 | 0, v] : [id + 'Parado', a.t / 0.14 | 0, v];
}
async function folhasGaragem3d(P) {
  folhasMachado3d(P);  const folga = () => new Promise(ok => setTimeout(ok)); await P.traz(P3.folhas); await P.traz(DADOS.costas); await folhasSoltas3d(P, 'frankie'); await folga(); for (const id of ['chaz', 'rilley']) { P.doJogo(id + 'Parado', id + 'Correr'); if (!P.A[id + 'SoltoVira']) virando3d(P, id + 'SoltoVira', [[id + 'Parado', 0], [id + 'Costas', 0]]); await folga(); }
  const fila = []; folhasDoLm3d(P, fila); for (const f of fila) { f(); await folga(); } folhasDoInfectado3d(P); await folga();
}
// durante a escada (motor/laco.js): o lugar primeiro, as folhas depois
function prepararGaragem3d(ate) { const P = pode3d() && !forca3d.sim ? palcoDoJogo() : null; if (!P || !adiantarGaragem3d(ate)) return; if (!P.garFolhas) P.garFolhas = folhasGaragem3d(P).catch(e => { P.garFolhas = null; console.error(e); }); }
// a chave na mao, de perto: a mesma da escada (chave6, sistemas/cena6.js), pendurada no chaveiro amarelo. giro: balanca
function chaveNaMao(g, x, y, k, giro) {
  const R = [[-3, -8, 8, 7, '#12131a'], [4, -7, 9, 4, '#12131a'], [-8, -6, 6, 7, '#12131a'], [-2, -7, 6, 5, '#343946'], [-2, -7, 6, 1, '#5a6172'], [-1, -5, 2, 2, '#f2efe6'], [2, -5, 1, 1, '#c0372e'], [4, -6, 8, 2, '#c8ccd6'], [4, -6, 8, 1, '#eef3fa'], [6, -4, 1, 1, '#c8ccd6'], [9, -4, 1, 1, '#c8ccd6'], [-4, -6, 2, 1, '#aab4c2'], [-7, -5, 4, 5, '#e2b045'], [-6, -4, 1, 1, '#4c2a16'], [-4, -4, 1, 1, '#4c2a16']];
  for (const [a, b, w, h, c] of R) { g.fillStyle = c; g.fillRect(Math.round(x + (a + Math.round(giro * (b + 4) * 0.25)) * k), Math.round(y + (b + Math.round(giro * a * 0.18)) * k), Math.round(w * k), Math.round(h * k)); }
}

async function roteiroGaragem3d(P, liga) {
  const semPlaca = forca3d.sim, { cl, mix, sm } = P, PI = Math.PI, toca = (s, volume = 1, taxa = 1, em = 0) => { const f = () => { if (palcoAtual !== P || !P.ativo) return; tocarSom(s, { volume, taxa }); if (typeof window.aoSom === 'function') window.aoSom(s, {}); }; if (em) setTimeout(f, em * 1000); else f(); };
  let ligado = false, E = null, semT = 0; P.soPlaca = !semPlaca; P.emPe = P.cheio = true; P.cabe(); document.body.classList.add('jogo3d', 'naGaragem'); el3('').hidden = false; for (const n of ['jogo', 'obj', 'carrega']) el3(n).hidden = true;
  const tecla = ev => { if (!E || !E.manda || arvoreAberta() || ev.repeat || P.avisoAgora || !['Space', 'KeyE', 'KeyQ', 'Enter'].includes(ev.code)) return; ev.preventDefault(); apertaChaveG(E); }, botao = ev => { ev.preventDefault(); apertaChaveG(E); }; window.addEventListener('keydown', tecla); el3('chave').onpointerdown = botao;
  P.aoParar = () => { window.removeEventListener('keydown', tecla); el3('chave').onpointerdown = null; garagem3d = null; P.vigia = P.aoPisar = P.sobre = null; P.dor = null; limpaJogo3d(); document.body.classList.remove('jogo3d', 'naGaragem', 'naMostra'); el3('').hidden = true; if (P.garagem3d) P.garagem3d.zera(); };
  const t0 = performance.now(), espera = setTimeout(() => { if (!ligado && palcoAtual === P && P.ativo) el3('carrega').hidden = false; }, 700);
  await (P.garFolhas || folhasGaragem3d(P)); await P.fatias(() => adiantarGaragem3d(performance.now() + 24)); const S = P.garagem3d; if (!S) throw new Error('a garagem nao montou'); S.zera();
  if (!semPlaca) await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 20000) throw new Error('sem placa'); return false; });
  P.lugar = S; clearTimeout(espera); el3('carrega').hidden = true; const esta = cena, vivo = historia.urso === 'vivo';
  E = garagem3d = novoJogo3d(P, { quem: 'frankie', x: GA.sai, z: 7, olha: PI / 2, bate: (x, z, r) => bateGaragem(garagem3d, x, z, r) }); const lm = E.lm; Object.assign(E, { S, toca, bala: vivo ? 1 : 0, machado: historia.barrou ? 1 : 0, voa: null, cara: vivo ? '' : 'triste', caraDela: vivo ? '' : 'triste' }); montaTrechoG(E, Math.floor(Math.random() * LUGARES_G.length));
  E.amigos = GA.fora.map(([id, x, z]) => { const a = P.ator(id, { x, z, rumo: PI / 2, corre: true }); a.gesto = () => poseEsperaG(E, a); if (id === 'lm') a.extra = q => { if (E.machado && q.tras) machadoNasCostas(P, q); }; return a; }); S.quem = lm; S.gente = () => genteG(E); P.info = { parte: 'chega' }; P.nevoa[3] = 0;
  P.aoPisar = a => toca('passo', (a.id === 'frankie' ? 0.9 : 0.5) * (a.corre && a.vel > 2.6 ? 1.3 : 1), 0.92);
  S.passo = dt => { vidaG(E, dt); if (!semPlaca) { semT = P.semPlaca ? semT + dt : 0; if (semT > 2.5) garagem2d(esta); } };
  S.corta = false; P.vigia = () => { S.corta = P.info.parte === 'andar' && !E.mostra && !E.preso && E.k > 0.5; lm.sombra = E.k < 0.98 && lm.alfa < 0.04 ? 0 : undefined; const p = P.proj(lm.x, 0.8, lm.z); for (const a of E.amigos) { if (a.oculto) continue; const q = P.proj(a.x, 0.8, a.z), tapa = P.info.parte === 'andar' && q[2] < p[2] && Math.abs(q[0] - p[0]) < 60; a.alfa = (a.alfa === undefined ? 1 : a.alfa) + ((tapa ? 0.25 : 1) - (a.alfa === undefined ? 1 : a.alfa)) * 0.15; } };

  // ---------- 1. a chave, a porta, e a camera ja nas costas dela ----------
  let ch = { k: 1, t: 0, preto: 1 }; const chave = dt => { ch.t += dt; }; P.sobre = g => { if (ch.k <= 0) return; if (ch.preto > 0) { g.globalAlpha = ch.preto; g.fillStyle = '#000'; g.fillRect(0, 0, 480, 270); g.globalAlpha = 1; } chaveNaMao(g, 228, mix(300, 152, ch.k), 7, Math.sin(ch.t * 5) * Math.exp(-ch.t * 1.1) * 1.6); };
  for (const a of E.amigos.concat([lm])) { a.xFim = a.x; a.zFim = a.z; a.x = -1.2 - (a === lm ? 0 : 0.8); a.z = 7; a.oculto = true; } S.porta = 0; P.corta(P.olhaPara(4.9, 1.05, 7.9, 0.3, 1.0, 7)); P.escuro = P.escuroAlvo = 0; ligado = true; liga(); toca('chave', 1.2); await P.plano(0.75, (k, t, dt) => chave(dt));
  toca('porta_abre', 1, 0.7); for (const a of [lm, ...E.amigos]) a.oculto = false; let entra = 0; const vai = [[lm, 0], [E.amigos[0], 0.45], [E.amigos[1], 0.7], [E.amigos[2], 1.05]];
  P.camera(dt => { entra = Math.min(1, entra + (dt || 0) / 3); return P.olhaPara(mix(4.9, 4.2, entra), 1.05, mix(7.9, 7.7, entra), 0.4, 1.0, 7); }, 0.3);
  await P.plano(2.35, (k, t, dt) => { chave(dt); ch.preto = cl(1 - t / 0.5); ch.k = 1 - sm((t - 0.25) / 0.4); S.porta = sm(t / 0.9) * 0.62; for (const [a, e] of vai) if (t > e) { const x = a.x < 0.3 ? 0.45 : a.xFim, z = a.x < 0.3 ? 7 : a.zFim; if (P.vai(a, x, z, 1.9, dt) && a.x > 0.4) a.rumo = vira3d(a.rumo, PI / 2, 0.15); } });
  P.sobre = null; for (const a of E.amigos.concat([lm])) { a.x = a.xFim; a.z = a.zFim; a.vel = 0; a.rumo = PI / 2; } lm.x = 2.7; lm.vel = 1.5; lm.corre = false; S.porta = 1; E.yaw = E.yawA = PI / 2; E.k = E.vista = 1;
  P.corta({ x: 1.3, y: 1.62, z: 6.45, yaw: PI / 2 - 0.12, pit: -0.13, rol: 0 }); P.camera(() => lugarDaCamera3d(E), 0.75); await P.plano(1.6, (k, t, dt) => { if (P.vai(lm, GA.sai, 7, 1.6, dt)) lm.rumo = PI / 2; });   // por cima do ombro, e recua sem corte ate a camera do jogo

  // ---------- 2. com o jogador ----------
  const joga = () => { P.info.parte = 'andar'; ligaControle(E, true, 'Achar o carro'); el3('objSeta').style.display = 'none'; el3('chave').hidden = false; }, para = () => { ligaControle(E, false); el3('chave').hidden = true; P.aviso(null); E.lm.vel = 0; E.mostra = 0; soltaG(E); };
  evento('cena_jogavel', { quem: 'frankie', em: 'garagem3d' });
  for (;;) {
    joga(); await P.ate(dt => { if (E.mostra) passoMostraG(E, dt); else if (E.preso) { lm.vel = 0; passoPresaG(E, dt); if (!E.camPresa) cameraJogo3d(E); } else passoJogo3d(E, dt); avisosG(E); el3('chave').classList.toggle('espera', E.espera > 0); return E.fim; });
    if (E.fim === 'entrou') break; const lugar = E.lugar; para(); P.info.parte = 'pegou'; toca('grito_dor_cachorro_grande', 0.8, 1.35); P.escuroAlvo = 1; await P.plano(0.5, k => { P.escuro = Math.max(P.escuro, k); }); P.dor = null; E.k = E.vista = 1; montaTrechoG(E, lugar); E.cara = E.caraDela; await P.plano(0.45, () => { P.escuro = 1; cameraJogo3d(E); }); P.escuroAlvo = 0; evento('cena_voltou_trecho', { em: 'garagem3d' });   // volta pro comeco do trecho, com o carro na mesma vaga
  }
  // ---------- 3. ela abre, os tres correm, a chave gira: corta pra dentro do carro ----------
  para(); P.info.parte = 'entra'; const marca = E.apertou ? 'buzina' : 'silencio', c = E.carro, porta = portaDoCarro(c); evento('cena_jogavel_fim', { quem: 'frankie', em: 'garagem3d' });
  escolhasFeitas.push({ t: +tempo.toFixed(2), personagem: 'frankie', conversa: 'cena:' + cena.id, com: 'carro', no: 'garagem', pergunta: '', escolha: marca, marca, opcoes: [] }); evento('cena_escolheu', { cena: cena.id, id: 'garagem', escolha: marca }); if (cena.c6) cena.c6.atrasDeles = E.inf.filter(z => !z.morto && z.estado !== 'dorme' && z.estado !== 'quieto').length;
  const s = -c.r, ld = c.x + s * 1.34; E.cara = E.apertou ? 'assustado' : E.caraDela; lm.alfa = 1; lm.corre = true; c.portas = [0, 0]; E.cabine = 0.2; toca('porta_abre', 1, 1.3);   // s: o lado de quem dirige, que e o lado da camera
  S.tira = { x: c.x + s * 1.45, z: c.z };   // o pilar do lado da porta sai do plano
  P.corta(P.olhaPara(c.x + s * 1.95, 1.4, c.z + c.r * 4.5, c.x + s * 0.7, 0.85, c.z + c.r * 0.5)); P.camera(P.olhaPara(c.x + s * 1.85, 1.3, c.z + c.r * 4.2, c.x + s * 0.65, 0.85, c.z + c.r * 0.5), 1.8);
  E.inf.filter(z => !z.morto && z.x > c.x - 5.5).forEach((z, i) => { z.x = c.x - 8 - i * 1.1; z.z = 6 + i % 3 * 1.1; }); for (const z of E.inf) if (z.morto) z.some = true;   // ninguem nasce dentro do quadro
  const atras = E.inf.filter(z => !z.morto && z.estado !== 'dorme' && z.estado !== 'quieto');   // quem a buzina chamou: chega na lataria na hora em que o motor pega
  lm.x = ld + s * 0.3; lm.z = c.z + c.r * 1.25; const lugares = [[ld, -0.75, 1], [c.x - s * 1.3, 0.3], [c.x - s * 1.3, -0.65]]; E.amigos.forEach((a, i) => { a.x = c.x - s * [3.4, 1.7, 3.0][i]; a.z = c.z + c.r * [2.4, 2.3, 2.1][i]; a.alfa = 1; a.vel = 3.6; a.passo = 0; });   // o LM e o Rilley dao a volta por fora do quadro
  let dentro = 0, fechou = [0, 0]; const vaiPorta = (i, alvo, dt) => { c.portas[i] += (alvo - c.portas[i]) * Math.min(1, dt * 11); };
  await P.ate((dt, t) => {
    vaiPorta(0, lm.oculto && t > fechou[0] ? 0 : t > 0.12 ? 1 : 0, dt); const cz = E.amigos.find(a => a.id === 'chaz'); vaiPorta(1, cz.oculto && t > fechou[1] ? 0 : cz.passo ? 1 : 0, dt);
    if (!lm.oculto && t > 0.25 && P.vai(lm, c.x + s * 1.28, c.z + c.r * 0.12, 2.6, dt)) { lm.oculto = true; fechou[0] = t + 0.12; dentro++; toca('porta_fecha', 0.8, 1.35, 0.2); S.farol = 0.15; }
    E.amigos.forEach((a, i) => { if (a.oculto) return; const [x, dz, perto] = lugares[i]; if (t < [0.4, 0, 0.25][i]) return; const bico = perto ? { x: ld + s * 0.1, z: c.z + c.r * 2.3 } : { x: c.x - s * 1.35, z: c.z + c.r * 2.0 }; if (a.passo === 0) { if (P.vai(a, bico.x, bico.z, 4.6, dt)) { a.passo = 1; a.vel = 3.4; } } else if (P.vai(a, perto ? c.x + s * 1.28 : x, c.z + c.r * dz, 4, dt)) { a.oculto = true; if (perto) fechou[1] = t + 0.12; dentro++; toca('porta_fecha', 0.9, 1.15 + i * 0.1, perto ? 0.2 : 0); P.trem = 1; } }); return dentro >= 4 && c.portas[0] + c.portas[1] < 0.06 || t > 4.8; });
  c.portas = null; if (cena.c6) cena.c6.saida3d = { carro: { x: c.x, z: c.z, r: c.r }, buzina: marca === 'buzina' };
  P.camera(P.olhaPara(c.x + s * 1.3, 0.95, c.z + c.r * 3.9, c.x, 0.8, c.z), 0.35); toca('motor_falha', 1); atras.slice(0, 2).forEach((z, i) => { z.x0 = c.x - s * (3.6 + i * 0.6); z.x = z.x0; z.z = c.z + c.r * (2.3 + i * 0.5); z.z0 = z.z; z.some = false; z.estado = 'vai'; z.demora = 99; z.rumo = Math.atan2(s, 0); }); if (atras.length) { toca('golpe_pesado', 1, 1.2, 0.35); toca('metal', 1.1, 0.9, 0.35); }
  await P.plano(0.62, (k, t, dt) => { atras.slice(0, 2).forEach((z, i) => { const u = P.sm(P.cl(k * 1.15 - i * 0.2)); z.x = P.mix(z.x0, c.x - s * (i ? 1.95 : 1.45), u); z.z = P.mix(z.z0, c.z + c.r * (i ? 2.5 : 1.55), u); z.anda = true; z.ciclo += dt * 9; }); S.farol = t % 0.2 < 0.1 ? 0.35 : 0.08; }); S.farol = 0.6; toca('motor_pega', 1); await P.plano(0.3);
}


// ---------- a saida: ela nao espera ninguem segurar. Por fora: o farol na cara, corta pra tras do carro, e o portao. O corte pra estrada cai na batida ----------
function saida3d(aoFim) {   // devolve false quando nao da (sem placa, ou o lugar nao montou): ai a cena segue em 2D
  const P = !forca3d.sim && pode3d() ? palcoDoJogo() : null, esta = cena; if (!P || !P.garagem3d || !P.garFolhas) return false; const c6 = cena.c6 || {}, volta2d = () => { limparPalco(); if (cena === esta && cena.ativa && cena.esperando && cena.esperando.tipo === 'jogavel') { cena.esperando = null; aoFim(); } };
  cena.esperando = { tipo: 'jogavel' }; P.rodar((P, liga) => roteiroSaida3d(P, liga, c6.saida3d || {}), () => { if (cena === esta) { cena.esperando = null; proximoPasso(); desenhar(); } }).catch(e => { console.error('saida 3D:', e); volta2d(); }); return true;
}
async function roteiroSaida3d(P, liga, de) {
  const { cl, sm, mix } = P, PI = Math.PI, S = P.garagem3d, toca = (s, volume = 1, taxa = 1) => tocarSom(s, { volume, taxa }); P.soPlaca = P.emPe = P.cheio = true; P.cabe(); await P.garFolhas; S.zera();
  const t0 = performance.now(); await P.fatias(() => { const G = placa3d(); if (G) { P.lugar = S; if (G.lugarPronto(S)) return true; } if (!placaUnica || performance.now() - t0 > 6000) throw new Error('sem placa'); return false; });
  const [v, f] = LUGARES_G[0], c = Object.assign({ x: KG.vagaX(v), z: KG.fila[f], r: f ? -1 : 1 }, de.carro, { arte: 'urso', urso: true }), s = -c.r, z0 = c.z; S.carros = PARADOS_G.map(([v, f, tipo, cor]) => ({ x: KG.vagaX(v), z: KG.fila[f], r: f ? -1 : 1, arte: tipo + cor })).concat([c]);
  const inf = (de.buzina ? [[c.x + 1.95, c.z + c.r * 1.9], [c.x - 1.95, c.z + c.r * 1.5], [c.x - s * 3.6, c.z + c.r * 2.9]] : [[c.x + 3.6, 7.2]]).map(([x, z], n) => ({ n, cab: n % 2, x, z, rumo: Math.atan2(c.x - x, c.z - z), estado: 'vai', t: n, ciclo: n * 2.3, vira: false, tVira: -9, anda: true, morto: false, tMorto: 0 })), E = { P, S, inf };
  P.info = { parte: 'sai' }; P.nevoa[3] = 0; P.lugar = S; S.quem = c; S.porta = 1; S.lanterna = 0; S.farol = 0.5; S.gente = () => genteG(E); let anda = 0.6;
  S.passo = dt => { S.claraoX = c.gira === undefined ? c.x : c.x + 4.2; S.claraoZ = c.gira === undefined ? c.z + c.r * 3.6 : c.z; S.clarao = 0.62; for (const z of inf) { z.t += dt; if (z.morto) { z.tMorto += dt; z.x += z.vx * dt; z.z = cl(z.z + z.vz * dt, 5.1, 8.9); z.vx *= Math.pow(0.2, dt); z.vz *= Math.pow(0.1, dt); continue; } z.ciclo += dt * 4.6; z.x += Math.sin(z.rumo) * anda * dt; z.z += Math.cos(z.rumo) * anda * dt; } };
  // 1. de frente, na altura do farol
  P.corta(P.olhaPara(c.x + s * 1.15, 0.62, z0 + c.r * 6.1, c.x + s * 0.1, 0.85, z0)); P.escuro = P.escuroAlvo = 0; liga(); P.trem = 2;
  await P.plano(0.72, (k, t) => { c.z = z0 + c.r * 2.4 * k * k; P.trem = Math.max(P.trem, 1.2 * k); });
  // 2. atras do carro, ja no corredor
  const vagaX = c.x; c.gira = PI / 2; c.x = vagaX - 3.2; c.z = 6.85; anda = 1.3; const novos = (de.buzina ? [[4.6, 7.5], [5.4, 5.4], [6.4, 8.5], [7.2, 6.3]] : [[5.0, 7.4], [6.6, 5.4]]).map(([x, z]) => [Math.min(21, c.x + x), z]); inf.length = 0; novos.forEach(([x, z], n) => inf.push({ n, cab: n % 2, x, z, rumo: Math.atan2(-6, 6.85 - z), estado: 'vai', t: n, ciclo: n * 2.3, vira: false, tVira: -9, anda: true, morto: false, tMorto: 0 }));
  let camX = c.x - 3.9; const fim = KG.lx - 5.2; P.corta(() => ({ x: camX, y: 1.62, z: 7.5, yaw: PI / 2 + 0.07, pit: -0.13, rol: Math.sin(P.T * 21) * 0.008 })); let vel = 4.5;
  await P.ate(dt => { vel += dt * 8; c.x += vel * dt; c.roda = 0; c.z = 6.85 + Math.sin(c.x * 0.7) * 0.1; camX = c.x - 3.9 - (vel - 4.5) * 0.05; P.trem = Math.max(P.trem, 0.8);
    for (const z of inf) if (!z.morto && Math.abs(z.z - c.z) < 1.05 && z.x - c.x < 2.2 && z.x > c.x) { z.morto = true; z.tMorto = 0; z.vx = vel * 0.75; z.vz = (z.z > c.z ? 1 : -1) * 3.4; toca('golpe_pesado', 1.2, 0.8); P.trem = 4; } return c.x >= fim; });
  // 3. do lado de fora, baixo, na rua: a luz do farol cresce atras da grade, o portao arrebenta e o carro passa rente a camera
  const lx = KG.lx, solta = []; inf.length = 0; S.fora = { k: 0 }; c.x = lx - 7.5; c.z = 6.9; vel = 13; S.farol = 0.5; P.corta(P.olhaPara(lx + 5.4, 0.62, 9.0, lx - 0.4, 1.15, 6.9));
  S.gente = () => { for (const f of solta) if (f.t < f.v) P.brilho(f.x, f.y, f.z, 0.1, [1, 0.75, 0.35], 1 - f.t / f.v); }; let bateu = 0;
  await P.ate(dt => { c.x += vel * dt; c.roda = 0; S.farol = bateu ? Math.max(0.45, S.farol - dt * 5) : 0.5 + 0.5 * cl((c.x - lx + 7.5) / 5.5); P.trem = Math.max(P.trem, bateu ? 2 : 1); S.claraoX = Math.min(c.x + 3, lx + 3); S.claraoZ = c.z;
    if (!bateu && c.x + 1.95 >= lx) { bateu = 0.001; vel = 8.5; P.trem = 9; toca('porta_arromba', 1.2); toca('metal', 1.2, 0.7); for (let n = 0; n < 16; n++) solta.push({ x: lx + 0.1, y: 0.5 + Math.random() * 1.2, z: 6 + Math.random() * 1.9, vx: 3 + Math.random() * 6, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 7, t: 0, v: 0.3 + Math.random() * 0.4 }); }
    if (bateu) { bateu += dt; S.fora.k = 1 - Math.exp(-bateu * 9); for (const f of solta) { f.t += dt; f.x += f.vx * dt; f.y = Math.max(0.05, f.y + f.vy * dt); f.z += f.vz * dt; f.vy -= 11 * dt; } } return c.x > lx + 6; });
  S.fora = null; P.escuro = P.escuroAlvo = 1; await P.plano(0.16); evento('cena_saiu_da_garagem', {});
}
