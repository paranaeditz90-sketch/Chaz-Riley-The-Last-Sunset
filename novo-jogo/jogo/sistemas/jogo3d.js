// JOGO 3D: andar em 2D com 3D dentro da historia (planos/capitulos.md). O mesmo jeito do Sitio 3D (sistemas/proto3d.js): direcional que nasce onde o
// dedo encosta, botao Correr, botao Visao (terceira pessoa inclinada ou primeira pessoa), agora sem arma e pra qualquer lugar do palco.
// Quem usa entrega o lugar e o que segura (bate), e diz quando o jogador esta no controle: ligaControle(E, true, 'Ir pra casa'). Exemplo: rua3d.js.
var jogo3d = null;   // o trecho que esta rolando (null fora dele)
const J3 = { cima: { inclina: 0.43, longe: P3.cima.longe, sobe: 0.7, troca: P3.cima.troca } };   // a distancia e a do Sitio (1 ponto do desenho = 1 ponto da tela); numa rua a camera olha mais pra frente, senao so se ve chao
// quem da pra controlar: as folhas de cada um, de maos vazias. lm e quem o jogador controla, seja quem for (o nome ficou do primeiro)
const CORPOS3D = {}; for (const id of ['lm', 'chaz']) CORPOS3D[id] = { vira: id + 'SoltoVira', tras: id === 'lm' ? 'lmBackRun' : id + 'Anda3d', corre: id + 'Correr', anda: id + 'Andar', caras: id + 'Caras', para: id + 'Parado' };
CORPOS3D.frankie = { vira: 'frankieSoltoVira', tras: 'frankieCostas', seis: true, corre: 'frankieCorrer', anda: 'frankieAndar', caras: 'frankieCaras', para: 'frankieParado' };   // seis: de costas so tem parado, 4 andando e olhando pra cima (ferramentas/desenhar_costas.py)
function novoJogo3d(P, op) {   // op: {quem, x, z, olha, bate(x, z, r), pisa(ator), cima: outros numeros da camera}. E.pose: [folha, quadro, virado?] que manda no corpo por um instante (pegar uma coisa)
  const E = { P, op, cima: Object.assign({}, J3.cima, op.cima), manda: false, yaw: op.olha, yawA: op.olha, pit: -0.02, pitA: -0.02, k: 1, vista: 1, stick: [0, 0], manche: [0, 0], tecla: {}, correndo: false, jaCorreu: false, tSolto: 0, dir: null, alvo: null, cara: '', andou: 0, pose: null, corpo: CORPOS3D[op.quem || 'lm'] };
  const lm = E.lm = P.ator(op.quem || 'lm', { x: op.x, z: op.z, rumo: op.olha, corre: false }); lm.gesto = fala => poseSolta3d(E, fala); return jogo3d = E;
}
// as folhas de maos vazias: de frente as da fase, de costas a da 8B (LM) ou a de ferramentas/desenhar_chaz_costas.py. As duas na ordem do costasLm3d (sistemas/palco.js)
async function folhasSoltas3d(P, quem = 'lm') {
  const c = CORPOS3D[quem]; await P.traz(quem === 'lm' ? DADOS.cut8b : c.seis ? DADOS.costas : DADOS.solto3d, [c.tras]); P.doJogo(c.para, c.anda, c.corre); if (!P.A[c.caras]) P.caras(quem, ['triste', 'surpreso', 'assustado', 'feliz']);
  if (!P.A[c.vira]) virando3d(P, c.vira, [[c.para, 0], [c.tras, c.seis ? 0 : 16]]);
}
function poseSolta3d(E, fala) {
  const lm = E.lm, P = E.P, C = E.corpo || CORPOS3D.lm, g = vista3d(E, lm, P.C.a), v = lm.vira, anda = lm.vel > 0.12; if (E.pose) return [E.pose[0], E.pose[1], E.pose[2] === undefined ? v : E.pose[2]]; if (g) return [C.vira, g[0] ? 1 : 0, g[0] ? false : g[1]];
  if (lm.tras) return [C.tras, C.seis ? (anda ? 1 + (lm.dist / (lm.corre ? 0.42 : 0.29) | 0) % 4 : 0) : costasLm3d(lm, anda, P.T), false]; if (anda) return [lm.corre ? C.corre : C.anda, lm.dist / (lm.corre ? 0.3 : 0.15) | 0, v];
  const S = P.A[C.caras]; return fala || E.cara ? [C.caras, Math.max(0, S.emo.indexOf(E.cara)) * 3 + (fala ? 1 + (P.T * 8 | 0) % 2 : 0), v] : [C.para, lm.t / 0.14 | 0, v];
}
// ---------- o jogador no controle ----------
function ligaControle(E, sim, objetivo, alvo) {   // objetivo: texto curto; alvo: [x, z] pra onde a setinha aponta
  E.manda = sim; E.alvo = alvo || null; soltaJogo3d(); if (!sim) { E.correndo = false; E.lm.corre = false; } document.body.classList.toggle('jogo3d', true); el3('').hidden = false; el3('carrega').hidden = true; el3('jogo').hidden = !sim; el3('obj').hidden = !objetivo; if (objetivo) el3('objTxt').textContent = objetivo; if (sim) { prepararHud3d(); hudDoJogo3d(E); }
}
function hudDoJogo3d(E) { const b = el3('correr'); b.classList.toggle('ligado', E.correndo); if (!hudNaTela) return; pintarNoCanvas(b.querySelector('.placa'), placaCorrer3d(E.correndo)); pintarIconeHud(el3('visao').querySelector('.ic'), E.vista ? 'olho3d' : 'cima3d'); }
function passoJogo3d(E, dt) {   // um quadro com o jogador andando
  const P = E.P, lm = E.lm, { cl } = P, tv = E.tecla, s = Math.min(1, dt * 26); E.yawA += ((tv.dir ? 1 : 0) - (tv.esq ? 1 : 0)) * dt * 2.3; E.yaw += (E.yawA - E.yaw) * (E.k > 0.02 && E.k < 0.98 ? Math.min(1, dt * 9) : s); E.pit += (E.pitA - E.pit) * s;
  if (E.k !== E.vista) { const n = dt / E.cima.troca; E.k = E.vista ? Math.min(1, E.k + n) : Math.max(0, E.k - n); }
  const qx = E.stick[0] + (tv.d ? 1 : 0) - (tv.a ? 1 : 0), qy = E.stick[1] + (tv.w ? 1 : 0) - (tv.s ? 1 : 0), sv = Math.min(1, dt * (qx || qy ? 16 : 30)), J = E.manche; J[0] += (qx - J[0]) * sv; J[1] += (qy - J[1]) * sv;
  let jx = J[0], jy = J[1], m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; m = 1; } if (m < 0.05 || (!qx && !qy)) m = 0;
  if (E.correndo) { if (qx || qy) { E.jaCorreu = true; E.tSolto = 0; } else if ((E.tSolto += dt) > (E.jaCorreu ? 0.18 : 2.5)) correrJogo3d(false); }   // parou: desliga sozinho, como no Sitio
  lm.corre = E.correndo && m > 0.3 && (jy > 0.1 * m || E.k > 0.5); const v = m ? (lm.corre ? P3.correr : P3.andar * (0.22 + 0.78 * m)) : 0; lm.vel += (v - lm.vel) * Math.min(1, dt * (m ? 9 : 14)); if (lm.vel < 0.05) lm.vel = 0;
  if (m) { const c = Math.cos(E.yaw), q = Math.sin(E.yaw); E.dir = [(jx * c + jy * q) / m, (jy * c - jx * q) / m]; if (E.k > 0.5) lm.rumo = vira3d(lm.rumo, Math.atan2(E.dir[0], E.dir[1]), Math.min(1, dt * 12)); } if (!E.vista && E.k < 0.02) lm.rumo = E.yaw;
  if (lm.vel && E.dir) { const n = andaJogo3d(E, lm, E.dir[0] * lm.vel * dt, E.dir[1] * lm.vel * dt); lm.dist += n; E.andou += n; if (n < lm.vel * dt * 0.1) lm.vel *= 0.5; }
  if (E.alvo) { const a = angulo3d(Math.atan2(E.alvo[0] - lm.x, E.alvo[1] - lm.z) - E.yaw), g = Math.round(a * 57.3 / 15) * 15; if (g !== E.setaG) { E.setaG = g; el3('objSeta').style.transform = 'rotate(' + g + 'deg)'; } }
  cameraJogo3d(E);
}
function andaJogo3d(E, a, dx, dz) { const b = E.op.bate, x = a.x, z = a.z, preso = b(x, z, 0.28); if (preso || !b(x + dx, z, 0.28)) a.x += dx; if (preso || !b(a.x, z + dz, 0.28)) a.z += dz; return Math.hypot(a.x - x, a.z - z); }
// onde a camera fica agora: atras e acima dele, ou nos olhos (E.k entre um e outro)
function lugarDaCamera3d(E) {
  const { P, lm } = E, { mix, sm } = P, k = sm(E.k), T = E.cima, v = Math.min(1, lm.vel / P3.andar) * (1 - k), c = lm.dist * (lm.corre ? 2.1 : 2.75), pit = mix(E.pit, -T.inclina, k), d = T.longe * k, cp = Math.cos(pit), sp = Math.sin(pit), s = Math.sin(E.yaw), q = Math.cos(E.yaw), sobe = T.sobe * k, base = mix(lm.y + P3.olho + Math.abs(Math.cos(c)) * 0.045 * v, lm.y, k);
  return { x: lm.x - s * cp * d - s * sp * sobe, y: base - sp * d + cp * sobe, z: lm.z - q * cp * d - q * sp * sobe, yaw: E.yaw, pit, rol: Math.sin(c) * 0.004 * v };
}
function cameraJogo3d(E) { const P = E.P, a = lugarDaCamera3d(E); P.corta(a); E.lm.alfa = P.cl((E.cima.longe * P.sm(E.k) - 1) / 1.4); }
function limpaJogo3d() { if (!jogo3d) return; jogo3d = null; soltaJogo3d(); document.body.classList.remove('jogo3d'); el3('').hidden = true; el3('obj').hidden = true; }

// ---------- entrada: as mesmas pecas do Sitio 3D, com os mesmos botoes na tela. Metade esquerda anda, metade direita gira a camera ----------
const dedosJ3 = new Map();
// o aviso que flutua em cima da coisa (P.aviso) fica por baixo da area de toque: o dedo que cai nele toca nele
function tocouAviso3d(E, ev) { if (!E.P.avisoAgora) return false; const r = el('plp').getBoundingClientRect(), f = 6; if (!r.width || ev.clientX < r.left - f || ev.clientX > r.right + f || ev.clientY < r.top - f || ev.clientY > r.bottom + f) return false; E.P.tocaAviso(); return true; }
function soltaJogo3d() { dedosJ3.clear(); if (jogo3d) { jogo3d.stick = [0, 0]; jogo3d.tecla = {}; } repouso3d(); }
function correrJogo3d(sim) { const E = jogo3d; if (!E || !E.manda) return; E.correndo = sim === undefined ? !E.correndo : sim; E.jaCorreu = false; E.tSolto = 0; hudDoJogo3d(E); }
function visaoJogo3d() { const E = jogo3d; if (!E || !E.manda) return; E.vista = E.vista ? 0 : 1; if (!E.vista) { E.yawA = E.yaw + angulo3d(E.lm.rumo - E.yaw); E.pitA = -0.02; } tocarSom('pano', { volume: 0.5, taxa: 1.3 }); hudDoJogo3d(E); }
{
  const t = el3('toque'), desce = ev => { const E = jogo3d; if (!E || !E.manda || arvoreAberta()) return; ev.preventDefault(); if (tocouAviso3d(E, ev)) return; const p = pontoNoJogo(ev), H = alturaCss(), anda = p.x < larguraCss() * 0.42; if (anda && [...dedosJ3.values()].some(d => d.anda)) return; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {} const d = { anda, x: p.x, y: p.y }; dedosJ3.set(ev.pointerId, d); if (anda) { d.x = Math.max(FOLGA3D, p.x); d.y = Math.min(H - FOLGA3D, Math.max(FOLGA3D, p.y)); mexeManche3d(E, d, p); } };
  const mexe = ev => { const E = jogo3d, d = dedosJ3.get(ev.pointerId); if (!E || !d) return; const p = pontoNoJogo(ev); if (d.anda) { mexeManche3d(E, d, p); return; } E.yawA += (p.x - d.x) * P3.sensivel; if (E.k < 0.5) E.pitA = E.P.cl(E.pitA - (p.y - d.y) * P3.sensivel * 0.8, -0.75, 0.6); d.x = p.x; d.y = p.y; };
  const sobe = ev => { const d = dedosJ3.get(ev.pointerId); if (!d) return; dedosJ3.delete(ev.pointerId); if (d.anda) { if (jogo3d) jogo3d.stick = [0, 0]; repouso3d(); } };
  t.addEventListener('pointerdown', desce); t.addEventListener('pointermove', mexe); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(n, sobe); el3('correr').addEventListener('pointerdown', () => correrJogo3d()); el3('visao').addEventListener('pointerdown', visaoJogo3d);
  const tecla = ev => {   // na captura, antes da cena: so vale com o jogador no controle
    const E = jogo3d; if (!E || !E.manda || arvoreAberta()) return; const d = ev.type === 'keydown', k = TECLA3D[ev.code]; if (k) { E.tecla[k] = d; ev.preventDefault(); ev.stopPropagation(); return; } if (!d || ev.repeat) return; if (ev.code === 'KeyV') visaoJogo3d(); else if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') correrJogo3d(); else return; ev.preventDefault(); ev.stopPropagation(); };
  window.addEventListener('keydown', tecla, true); window.addEventListener('keyup', tecla, true); window.addEventListener('blur', soltaJogo3d); window.addEventListener('resize', () => { if (jogo3d) repouso3d(); });
}
