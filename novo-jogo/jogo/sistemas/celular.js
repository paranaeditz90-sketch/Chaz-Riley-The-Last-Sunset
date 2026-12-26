// O CELULAR NA TELA: quando alguem olha a hora numa cena, o proprio celular sobe na pata, a tela acende e, guardado, ele desce (ideia do LM,
// 23/12/2026: "colocar um celular na tela, mostrando a hora ao inves de so o numero"). Vale pra qualquer cena: basta a acao
// {"acao": "celular", "quem": "lm", "estado": "olhando"} e a hora em def.rua.hora ou no passo ("hora": "18:00"). Nada de texto novo: so a hora.
// O desenho e pintado uma vez (apagado e aceso) e guardado; por quadro sao 2 ou 3 drawImage. O tempo e o da cena (cena.cel.t), nao o numero de quadros.
const CEL_W = 70, CEL_A = 138, CEL_TUDO = 250, celArte = {};   // CEL_TUDO: com a pata e o pulso, que passam da borda de baixo
function celularArte(quem, hora) {
  const k = quem + hora; if (celArte[k]) return celArte[k]; const P = coresPata(quem), pinta = aceso => {
    const c = novoCanvas(CEL_W + 24, CEL_TUDO), g = c.getContext('2d'), r = (x, y, w, h, cor) => px(g, x + 12, y, w, h, cor), K = '#100c16';
    for (let y = 92; y < CEL_TUDO; y++) { const k = Math.min(1, (y - 92) / 26), m = Math.round(26 + 13 * Math.sqrt(k) - Math.max(0, y - 150) * 0.16 * (y < 200 ? 1 : 0) - (y >= 200 ? 8 : 0)); r(CEL_W / 2 - m - 1, y, m * 2 + 2, 1, P.contorno); r(CEL_W / 2 - m, y, m * 2, 1, P.cor); r(CEL_W / 2 + m - 12, y, 12, 1, P.sombra); }   // a palma e o pulso, atras do aparelho
    r(-1, CEL_A + 1, CEL_W + 2, 4, P.sombra);   // a sombra dele na pata
    r(2, 0, CEL_W - 4, CEL_A, K); r(1, 1, CEL_W - 2, CEL_A, K); r(0, 2, CEL_W, CEL_A - 2, K); r(2, 1, CEL_W - 4, CEL_A - 1, '#3a3e4c'); r(1, 2, CEL_W - 2, CEL_A - 3, '#3a3e4c'); r(2, 1, CEL_W - 4, 1, '#7c8294'); r(1, 3, 1, CEL_A - 5, '#5c6274'); r(CEL_W - 2, 3, 1, CEL_A - 5, '#262a36');   // a moldura
    r(4, 4, CEL_W - 8, CEL_A - 8, K); r(CEL_W / 2 - 7, 6, 11, 2, '#2a2e3a'); r(CEL_W / 2 + 7, 6, 2, 2, '#3c5a7a'); r(CEL_W, 30, 1, 12, '#5c6274');   // alto-falante, camera, botao
    const x0 = 5, y0 = 11, w = CEL_W - 10, h = CEL_A - 22;
    if (!aceso) { r(x0, y0, w, h, '#14141e'); for (let i = 0; i < 26; i++) r(x0 + 30 + (i >> 1), y0 + 34 - i, 7, 1, '#1c1d2a'); for (let i = 0; i < 40; i++) r(x0 + 8 + (i >> 1), y0 + 50 - i, 3, 1, '#1c1d2a'); }
    else {
      const ceu = ['#27305c', '#3c3a72', '#5c4682', '#8a5488', '#bc6880', '#e08a72', '#f4b070']; for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 1) { const f = Math.min(ceu.length - 1.01, y / 86 * (ceu.length - 1)), n = Math.floor(f + bayer(x, y) * 0.98); r(x0 + x, y0 + y, 1, 1, ceu[Math.min(ceu.length - 1, n)]); }   // o fundo de tela: um por do sol
      for (let y = -11; y <= 0; y++) { const m = Math.round(Math.sqrt(121 - y * y)); if (y > -6 && y % 3 === 0) continue; r(x0 + w / 2 - m, y0 + 82 + y, m * 2, 1, '#ffe2a0'); } for (let x = 0; x < w; x++) { const a = 9 + Math.round(3 * Math.sin(x * 0.17) + 2 * Math.sin(x * 0.41 + 1)); r(x0 + x, y0 + 91 - a, 1, h - 91 + a, '#2a2348'); }
      for (let i = 0; i < 4; i++) r(x0 + 4 + i * 3, y0 + 7 - i, 2, 1 + i, '#f6f0ff'); r(x0 + w - 13, y0 + 3, 9, 5, '#f6f0ff'); r(x0 + w - 12, y0 + 4, 7, 3, '#27305c'); r(x0 + w - 12, y0 + 4, 5, 3, '#8ee08a'); r(x0 + w - 4, y0 + 4, 1, 3, '#f6f0ff');   // sinal e bateria
      const e = 3; let x = x0 + Math.round((w - larguraTexto(hora) * e) / 2); for (const ch of hora) { const G = FONTE[ch]; if (!G) continue; for (const [dx, dy, cor] of [[1, 1, '#1c1f44'], [0, 0, '#fff8ea']]) G.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] === '1') r(x + i * e + dx, y0 + 21 + j * e + dy, e, e, cor); }); x += (G[0].length + 1) * e; }
      for (let i = 0; i < 20; i++) { g.globalAlpha = 0.1; r(x0 + 40 + (i >> 1), y0 + 22 - i, 6, 1, '#ffffff'); g.globalAlpha = 1; }
    }
    // a pata que segura: o polegar de um lado, os dedos do outro
    const dedo = (x, y, l, vira) => { r(x, y, l, 11, P.contorno); r(x + 1, y + 1, l - 2, 9, P.cor); r(x + 1, y + 7, l - 2, 3, P.sombra); r(vira ? x + 1 : x + l - 3, y + 3, 2, 5, misturar(P.cor, '#ffffff', 0.16)); };
    for (let i = 0; i < 4; i++) dedo(CEL_W - 9 + (i === 0 || i === 3 ? 2 : 0), 78 + i * 12, 18 - (i === 3 ? 3 : 0), true); dedo(-9, 88, 18, false); r(-7, 99, 9, 24, P.contorno); r(-6, 98, 7, 24, P.cor); return c;
  }, brilho = novoCanvas(190, 170), b = brilho.getContext('2d'); b.fillStyle = 'rgba(150,120,170,0.22)'; for (let y = 0; y < 170; y++) for (let x = 0; x < 190; x++) { const f = 1 - Math.hypot((x - 95) / 95, (y - 85) / 85); if (f > 0 && f * 1.1 > bayer(x, y) + 0.02) b.fillRect(x, y, 1, 1); }   // a luz da tela no escuro, em pontinhos
  return celArte[k] = { off: pinta(false), on: pinta(true), brilho };
}
function prepararCelular(def) {   // pinta no comeco da cena, com a tela ainda preta: na hora nao engasga
  for (const p of def.passos || []) if (p.acao === 'celular' && p.estado === 'olhando') celularArte(p.quem || 'lm', p.hora || (def.rua || {}).hora || '18:00');
}
function desenharCelularNaTela() {   // chamado no fim de desenharCena
  const C = cena.cel; if (!C || !(C.estado === 'olhando' || (C.estado === 'guardado' && C.olhou))) return; const quem = C.quem || 'lm', A0 = celularArte(quem, C.hora || (cena.def.rua || {}).hora || '18:00'), A = C.tela ? { off: A0.off, on: telaCel(C.tela, C.tela === 'chama' ? 3 : 0), brilho: A0.brilho } : A0, t = C.t, sai = C.estado === 'guardado';
  const sobe = sai ? 1 - Math.min(1, t / 0.26) : Math.min(1, t / 0.42), k = sai ? sobe * sobe : 1 - Math.pow(1 - sobe, 3) + Math.sin(sobe * Math.PI) * 0.05, luz = sai ? 0 : Math.max(0, Math.min(1, (t - 0.5) / 0.22)); if (sai && t >= 0.26) return;
  const f = cena.atores[quem] && cena.atores[quem].olha < 0 ? -1 : 1, x = Math.round(vistaL * (f > 0 ? 0.7 : 0.3) - A.off.width / 2), topo = Math.max(26, Math.round(vistaA * 0.13)), y = Math.round(topo + (vistaA - topo + 6) * (1 - k) + (sai ? 0 : Math.sin(cena.t * 1.7) * 0.8));
  ctx.setTransform(escala, 0, 0, escala, 0, 0); if (luz > 0) { ctx.globalAlpha = Math.round(luz * 4) / 4; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(A.brilho, x + A.off.width / 2 - 95, y - 34); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  ctx.drawImage(A.off, x, y); if (luz > 0) { ctx.globalAlpha = Math.round(luz * 4) / 4; ctx.drawImage(A.on, x, y); ctx.globalAlpha = 1; }   // a tela acende em 4 degraus
}
