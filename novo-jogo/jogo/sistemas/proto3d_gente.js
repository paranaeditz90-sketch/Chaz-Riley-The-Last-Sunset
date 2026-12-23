// SITIO 3D, QUEM ANDA: por onde da pra passar, os tres amigos que seguem o LM e o infectado que vem mancando (sistemas/proto3d.js chama).
// E = proto3d (o estado do modo). Tudo aqui e conta: quem desenha e o palco.

// ---------- onde nao da pra passar ----------
const PORTAS3D = [{ id: 'portaA', x: -6.9, x0: -7.6, x1: -6.2 }, { id: 'portaC', x: 7.3, x0: 6.6, x1: 8 }];
const CAIXAS3D = (() => {   // [x0, z0, x1, z1]: as mesmas paredes e moveis de batida9c (sistemas/cena9_lugar.js)
  const [a, b] = K9.vao, l = [[-9.1, 0, -7.6, 0.2], [-6.2, 0, 6.6, 0.2], [8, 0, 9.1, 0.2], [-9.1, 6.5, 9.1, 6.8], [-9.1, 0, -8.9, 6.6], [8.9, 0, 9.1, 6.6]];
  for (const x of K9.div) l.push([x - 0.12, 0, x + 0.12, a], [x - 0.12, b, x + 0.12, 6.6]);
  l.push([-8.7, 5.4, -6.8, 6.6], [-4.78, 5.72, -3.83, 6.5], [-2.76, 4.86, -0.5, 6.5], [1.1, 5.72, 2.3, 6.5], [6, 5.72, 7.1, 6.5], [7.55, 5.72, 8.4, 6.5], [K9.mesa[0], K9.mesa[1], K9.mesa[2], K9.mesa[3]], K9.galinheiro.slice(0, 4), [5.6, -1.35, 5.9, -1.05]);
  for (const x of POSTES9) l.push([x - 0.06, -1.66, x + 0.06, -1.54]);
  return l;
})();
const ARVORES3D = [[-15, -4], [-13, 9], [18.5, 6], [21, -4], [-19, -16], [-4, 13], [8, 14]], LIMITE3D = [-27, -46, 27, 9.1];
const naCasa3d = (x, z) => x > -9 && x < 9 && z > 0.1 && z < 6.6;
function bate3d(E, x, z, r) {
  if (x < LIMITE3D[0] || x > LIMITE3D[2] || z < LIMITE3D[1] || z > LIMITE3D[3]) return true;
  for (const c of CAIXAS3D) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true;
  for (const p of PORTAS3D) if (E.S[p.id] < 0.5 && x > p.x0 - r && x < p.x1 + r && z > -r && z < 0.2 + r) return true;
  if (E.carro) { const c = E.carro; if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true; }
  for (const [a, b] of ARVORES3D) if ((x - a) ** 2 + (z - b) ** 2 < (0.4 + r) ** 2) return true;
  return z < -12.9 && Math.abs(Math.abs(x - estrada9c(z)) - 2.3) < r * 0.6;   // a cerca dos dois lados da estrada
}
// anda escorregando pelas paredes. Devolve quanto andou de verdade. Quem ja esta dentro de alguma coisa pode sair
function anda3d(E, a, dx, dz, r) {
  const x = a.x, z = a.z, preso = bate3d(E, x, z, r);
  if (preso || !bate3d(E, x + dx, z, r)) a.x += dx; if (preso || !bate3d(E, a.x, z + dz, r)) a.z += dz;
  return Math.hypot(a.x - x, a.z - z);
}
// tem parede (ou porta fechada) entre os dois?
function tapado3d(E, x0, z0, x1, z1) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12);
  for (let i = 1; i < n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; for (let j = 0; j < 10; j++) { const c = CAIXAS3D[j]; if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) return true; } for (const p of PORTAS3D) if (E.S[p.id] < 0.5 && x > p.x0 && x < p.x1 && z > 0 && z < 0.2) return true; }
  return false;
}
const vira3d = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;   // gira pelo lado mais curto
const longe3d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- os amigos ----------
// Seguem o rastro do LM (por isso nunca atravessam parede), cada um numa distancia. Com infectado perto, ficam atras dele e encaram
function passoAmigos3d(E, dt) {
  const lm = E.lm, R = E.rastro, u = R[R.length - 1]; if (!u || longe3d(u, lm) > 0.22) { R.push({ x: lm.x, z: lm.z }); if (R.length > 60) R.shift(); }
  const perigo = E.infectados.filter(z => !z.morto && longe3d(z, lm) < 9).sort((a, b) => longe3d(a, lm) - longe3d(b, lm))[0];
  E.amigos.forEach((a, i) => {
    a.alfa = E.k < 0.5 ? E.P.cl((longe3d(a, lm) - 0.55) / 0.5) : 1;   // em primeira pessoa, quem encosta na cara some, em vez de tampar tudo
    a.t3 = (a.t3 || 0) + dt; if (E.esperam) { if (longe3d(lm, E.pousou || lm) > 2.2 || perigo) E.esperam = false; else { a.vel = 0; a.indo = false; return; } } const passos = Math.round((2.5 + i * 0.9) / 0.22), alvo = R[Math.max(0, R.length - 1 - passos)], d = longe3d(a, lm), lado = (i - 1) * 1.1;
    let tx = alvo.x, tz = alvo.z; if (!naCasa3d(a.x, a.z) && !naCasa3d(tx, tz)) { const r = Math.atan2(lm.x - tx, lm.z - tz); tx += Math.cos(r) * lado; tz -= Math.sin(r) * lado; }   // la fora andam espalhados, nao em fila
    if (perigo) { const r = Math.atan2(lm.x - perigo.x, lm.z - perigo.z) + (i - 1) * 0.5; if (!naCasa3d(lm.x, lm.z) && !naCasa3d(a.x, a.z)) { tx = lm.x + Math.sin(r) * (2.2 + i * 0.3); tz = lm.z + Math.cos(r) * (2.2 + i * 0.3); } }
    const falta = Math.hypot(tx - a.x, tz - a.z); a.indo = falta > (a.indo ? 0.25 : 1.1) || (perigo && falta > 0.7);
    if (d < (E.k < 0.5 ? 1.9 : 1.25)) { const r = Math.atan2(a.x - lm.x, a.z - lm.z) || 0.3; anda3d(E, a, Math.sin(r) * 1.8 * dt, Math.cos(r) * 1.8 * dt, 0.22); }   // da licenca
    a.corre = a.indo && (falta > 3 || (perigo && falta > 1.2)); const v = a.indo ? (a.corre ? 4.3 : 2.3) : 0; a.vel += (v - a.vel) * Math.min(1, dt * 8);
    if (a.indo && falta > 0.01) {
      const n = anda3d(E, a, (tx - a.x) / falta * Math.min(falta, a.vel * dt), (tz - a.z) / falta * Math.min(falta, a.vel * dt), 0.2); a.dist += n; a.rumo = vira3d(a.rumo, Math.atan2(tx - a.x, tz - a.z), Math.min(1, dt * 9)); a.preso = n < a.vel * dt * 0.2 ? (a.preso || 0) + dt : 0;
      if ((a.preso > 1.2 && d > 3) || d > 13) { const p = R[Math.max(0, R.length - 1 - passos)]; if (!bate3d(E, p.x, p.z, 0.2)) { a.x = p.x; a.z = p.z; a.preso = 0; } }   // ficou pra tras numa quina: volta pro rastro
    } else { a.vel = 0; const olha = perigo || (a.t3 % 9 < 5 ? lm : { x: estrada9c(-20), z: -20 }); a.rumo = vira3d(a.rumo, Math.atan2(olha.x - a.x, olha.z - a.z), Math.min(1, dt * 5)); }
    for (const b of E.amigos) if (b !== a && longe3d(a, b) < 0.95) anda3d(E, a, (a.x - b.x + 0.02 * (i - 1)) * dt * 2.2, (a.z - b.z) * dt * 2.2, 0.2);
  });
}

// ---------- o infectado ----------
function nasceInfectado3d(E) {
  const D = P3.infectado, n = E.nasceram++, x = estrada9c(D.nasceZ) + (n % 3 - 1) * 0.8; const z = { n, cab: n % 2, x, z: D.nasceZ, vida: D.vida, t: Math.random() * 3, ciclo: 0, estado: 'manca', tEst: 0, espera: 0, vira: false, geme: 1 + Math.random() * 3, pancada: 0, morto: false, avisou: false };
  E.infectados.push(z); if (E.infectados.length > 6) E.infectados.splice(E.infectados.findIndex(q => q.morto), 1); return z;
}
// pra onde ele vai agora: o LM, ou a porta mais perto quando um esta dentro e o outro fora
const naEstrada3d = q => q.z < -12.3 && Math.abs(q.x - estrada9c(q.z)) < 2.4;   // no corredor entre as duas cercas: so se entra e sai pela boca dele, no quintal
function rumoDoInfectado3d(E, z) {
  const lm = E.lm, dl = naCasa3d(lm.x, lm.z), dz = naCasa3d(z.x, z.z);
  const ez = naEstrada3d(z), el_ = naEstrada3d(lm);
  if (ez && !(el_ && longe3d(z, lm) < 3)) { const sobe = !el_ || lm.z > z.z, a = Math.min(-11.6, z.z + (sobe ? 2.2 : -2.2)); return { x: estrada9c(a), z: a }; }   // segue a curva da estrada
  if (el_ && !ez) { const boca = { x: estrada9c(-11.8), z: -11.6 }; return z.z < -12.3 && Math.abs(z.x - boca.x) > 1 ? { x: z.x + Math.sign(z.x - estrada9c(z.z)) * 0.3, z: z.z + 2 } : (z.z > -11.2 || Math.abs(z.x - boca.x) > 1.3) ? boca : { x: estrada9c(-13.5), z: -13.5 }; }
  if (!el_ && lm.z < -12.3) { const m = estrada9c(-12.6), s = Math.sign(lm.x - estrada9c(lm.z)); if ((z.x - m - s * 2.8) * s < 0) return { x: m + s * 3.5, z: -11.9 }; }   // o LM no campo: da a volta na ponta da cerca
  if (dl === dz) { const parede = dl && K9.div.find(x => (z.x - x) * (lm.x - x) < 0); if (parede !== undefined && parede !== false && (z.z < 2.3 || z.z > 4.9)) return { x: z.x, z: 3.6 }; return lm; }
  const p = PORTAS3D.map(p => [Math.hypot(p.x - z.x, z.z) + Math.hypot(p.x - lm.x, lm.z) + (E.S[p.id] < 0.5 ? 4 : 0), p]).sort((a, b) => a[0] - b[0])[0][1], fora = dz ? 0.95 : -0.62;
  if (Math.abs(z.x - p.x) > 0.3 || Math.abs(z.z - fora) > 0.5 && (z.z - fora) * (dz ? 1 : -1) > 0) return { x: p.x, z: fora };
  return { x: p.x, z: dz ? -0.9 : 1.1, porta: p };
}
function passoInfectados3d(E, dt) {
  const D = P3.infectado, lm = E.lm, vivos = E.infectados.filter(z => !z.morto).length;
  E.tProximo -= dt; if (E.tProximo <= 0 && vivos < D.juntos && !E.caiu) { nasceInfectado3d(E); E.tProximo = 1e9; }
  for (const z of E.infectados) {
    z.t += dt; z.tEst += dt; if (z.morto) { z.poca = Math.min(1, (z.poca || 0) + dt * 0.35); continue; }
    const d = longe3d(z, lm), viu = d < D.ve; z.espera -= dt; z.geme -= dt;
    if (z.geme <= 0) { z.geme = 4 + Math.random() * 4; E.toca('zumbi_gemido', 1.9 / (1 + d * 0.13), 0.9 + z.cab * 0.12); }
    if (!z.avisou && z.z > -30 && d < 24) { z.avisou = true; const c = E.amigos[z.n % 2 ? 2 : 0]; E.toca(c.id === 'chaz' ? 'voz_chaz' : 'voz_frankie', 1.1); setTimeout(() => proto3d === E && E.toca(c.id === 'chaz' ? 'voz_chaz' : 'voz_frankie', 1), 420); }   // quem percebe primeiro late
    if (z.estado === 'tonto') { if (z.tEst < 0.12) anda3d(E, z, z.ex * dt * 3.4, z.ez * dt * 3.4, 0.25); if (z.tEst > 0.5) { z.estado = 'manca'; z.tEst = 0; } continue; }
    if (z.estado === 'arma') { if (z.tEst > D.preparo) { z.estado = 'bote'; z.tEst = 0; if (d < D.alcance * 1.3 && !tapado3d(E, z.x, z.z, lm.x, lm.z)) mordeu3d(E, z); } continue; }
    if (z.estado === 'bote') { if (z.tEst > 0.3) { z.estado = 'manca'; z.tEst = 0; z.espera = D.espera; } continue; }
    if (d < D.alcance && !E.caiu && !tapado3d(E, z.x, z.z, lm.x, lm.z)) { if (z.espera <= 0) { z.estado = 'arma'; z.tEst = 0; } z.anda = false; continue; }
    const a = rumoDoInfectado3d(E, z), r = Math.atan2(a.x - z.x, a.z - z.z); z.segue = viu;
    if (a.porta && E.S[a.porta.id] < 0.5) {   // porta fechada: bate ate abrir
      if (z.espera <= 0) { z.espera = 1.1; z.pancada++; z.estado = 'bote'; z.tEst = 0; const abriu = z.pancada >= D.pancadas; E.toca(abriu ? 'porta_arromba' : 'porta_pancada', 1.5 / (1 + d * 0.08)); if (d < 6) E.P.trem = Math.max(E.P.trem, abriu ? 4 : 1.6); if (abriu) { E.portas[a.porta.id] = 1; z.pancada = 0; } }
      z.anda = false; continue;
    }
    const passo = (z.ciclo % 4) < 2 ? 0.45 : 1.55, v = (viu ? D.persegue : D.manca) * passo;   // mancando: uma perna arrasta, a outra puxa
    const n = anda3d(E, z, Math.sin(r) * v * dt, Math.cos(r) * v * dt, 0.25); z.ciclo += dt * (viu ? 6.4 : 4.6) * (passo < 1 ? 0.8 : 1.2); z.anda = n > 0.0005; z.rumo = r;
    if (n < v * dt * 0.25) anda3d(E, z, Math.cos(r) * (z.n % 2 ? 1 : -1) * v * dt, -Math.sin(r) * (z.n % 2 ? 1 : -1) * v * dt, 0.25);   // travou numa quina: contorna
    for (const b of E.infectados) if (b !== z && !b.morto && longe3d(z, b) < 0.7) anda3d(E, z, (z.x - b.x) * dt, (z.z - b.z) * dt, 0.25);
  }
}
function mordeu3d(E, z) {
  const D = P3.infectado, r = Math.atan2(E.lm.x - z.x, E.lm.z - z.z); E.vida = Math.max(0, E.vida - D.mordida); E.dorT = 1; E.P.trem = 6; E.curva = (Math.random() < 0.5 ? -1 : 1) * 0.12; anda3d(E, E.lm, Math.sin(r) * 0.35, Math.cos(r) * 0.35, 0.28);
  sangra3d(E, E.lm.x - Math.sin(r) * 0.3, 0.95, E.lm.z - Math.cos(r) * 0.3, 6); E.recarga = null; E.alcanca = 0;
  if (E.vida <= 0) { E.caiu = 0.001; E.toca('grito_morte_cachorro_grande', 1); } else E.toca('grito_dor_cachorro_grande', 1);
  evento('proto3d_mordida', { vida: E.vida });
}
function sangra3d(E, x, y, z, n, dx = 0, dz = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * 1.4; E.gotas.push({ x, y, z, vx: Math.cos(a) * v + dx * (1 + Math.random() * 2), vy: 0.8 + Math.random() * 2.2, vz: Math.sin(a) * v + dz * (1 + Math.random() * 2), q: Math.random() * 4 | 0, t: 0, folha: 'p3Gota' }); } if (E.gotas.length > 90) E.gotas.splice(0, E.gotas.length - 90); }
// n chumbos entraram nele, vindos da direcao (dx, dz)
function acertaInfectado3d(E, z, dano, dx, dz) {
  if (z.morto) return; z.vida -= dano; z.ex = dx; z.ez = dz; z.estado = 'tonto'; z.tEst = 0; sangra3d(E, z.x, 0.95, z.z, Math.min(22, 5 + dano * 2), dx, dz); E.toca('acerto_alvo', 1.3 / (1 + longe3d(z, E.lm) * 0.06));
  if (z.vida > 0) return;
  z.morto = true; z.tEst = 0; z.poca = 0; E.abatidos++; E.toca('zumbi_gemido', 1.6 / (1 + longe3d(z, E.lm) * 0.1), 0.72); const [a, b] = P3.infectado.proximo; E.tProximo = Math.min(E.tProximo, a + Math.random() * (b - a)); evento('proto3d_abateu', { total: E.abatidos });
}
