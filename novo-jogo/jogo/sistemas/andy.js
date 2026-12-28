/* ---------- Andy: o primo pequeno do Chaz, vai atras dele na fase de teste ----------
   Nao e alvo de zumbi, nao fala e nao disputa botao. Ele pisa no rastro que o Chaz deixou, por isso sobe degrau e
   passa buraco sem fisica propria. Parado: senta, depois dorme. Com zumbi perto: se encolhe. */
const andy = { x: null, y: 0, olha: 1, noChao: true, anim: 'parado', t: 0, parado: 0, dist: 0, trilha: [] };
const ANDY = { atras: 26, andar: 64, correr: 138, longe: 62, teleporte: 90, medo: 84, senta: 7, dorme: 22, passo: 6 };
function passoAndy(dt) {
  const c = pers[0], alvo = { x: c.x + c.w / 2, y: c.y + c.h, chao: c.noChao };
  andy.t += dt;
  if (andy.x === null) { andy.x = alvo.x - c.olha * ANDY.atras; andy.y = alvo.y; andy.olha = c.olha; andy.trilha = []; }
  if (c.virou) { andy.anim = 'chorando'; andy.trilha = []; return; }   // o primo virou zumbi
  const ult = andy.trilha[andy.trilha.length - 1] || andy, d = Math.hypot(alvo.x - ult.x, alvo.y - ult.y);
  if (d > ANDY.teleporte) { andy.x = alvo.x - c.olha * ANDY.atras; andy.y = alvo.y; andy.noChao = true; andy.trilha = []; }   // o Chaz reapareceu longe
  else if (d > 2) andy.trilha.push(alvo);
  let falta = 0, px = andy.x, py = andy.y;
  for (const p of andy.trilha) { falta += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; }
  if (andy.noChao && c.noChao && Math.abs(alvo.y - andy.y) < 2 && Math.abs(alvo.x - andy.x) <= ANDY.atras + 4) { andy.trilha = []; falta = 0; }
  const vel = falta > ANDY.longe ? ANDY.correr : ANDY.andar;
  let anda = falta > ANDY.atras || !andy.noChao ? vel * dt : 0, andou = 0;
  while (anda > 0 && andy.trilha.length) {   // nao para no meio do ar: segue ate um ponto no chao
    const p = andy.trilha[0], resto = Math.hypot(p.x - andy.x, p.y - andy.y);
    if (Math.abs(p.x - andy.x) > 0.3) andy.olha = Math.sign(p.x - andy.x);
    if (resto <= anda) { andy.x = p.x; andy.y = p.y; andy.noChao = p.chao; andy.trilha.shift(); anda -= resto; andou += resto; }
    else { andy.x += (p.x - andy.x) / resto * anda; andy.y += (p.y - andy.y) / resto * anda; andy.noChao = p.chao && andy.noChao; andou += anda; anda = 0; }
  }
  if (andou > 0.05) { andy.parado = 0; andy.dist += andou; andy.anim = vel === ANDY.correr ? 'correr' : 'andar'; return; }
  const z = zumbis.find(q => Math.abs(q.x + (q.w || 0) / 2 - andy.x) < ANDY.medo && Math.abs(q.y + (q.h || 0) - andy.y) < 40);
  if (z) { andy.olha = Math.sign(z.x + (z.w || 0) / 2 - andy.x) || andy.olha; andy.parado = 0; andy.anim = 'assustado'; return; }
  andy.parado += dt;
  andy.anim = andy.parado > ANDY.dorme ? 'dormindo' : andy.parado > ANDY.senta ? 'sentado' : 'parado';
}
const ANDY_EXTRA = { assustado: 0, chorando: 1, sentado: 2, dormindo: 3 };
function desenharAndy(cx, cy) {
  if (andy.x === null) return;
  let folha = 'andyExtra', q = ANDY_EXTRA[andy.anim];
  if (andy.anim === 'andar' || andy.anim === 'correr') { folha = andy.anim === 'andar' ? 'andyAndar' : 'andyCorrer'; q = Math.floor(andy.dist / ANDY.passo) % 8; }
  else if (andy.anim === 'parado') { folha = 'andyParado'; q = Math.floor(andy.t / DEF_PERS.chaz.tempoQuadroParado) % 16; }
  const img = (andy.olha < 0 ? espelho : imgs)[folha]; if (!img) return;
  ctx.drawImage(img, q * 52, 0, 52, 64, fino(andy.x - cx) - 26, fino(andy.y - cy) - 62, 52, 64);
}
