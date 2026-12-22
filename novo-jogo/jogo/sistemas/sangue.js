// SANGUE E CURATIVO NO CORPO: pintados nos pixels do proprio personagem, no membro certo de cada quadro (sistemas/corpo_mapa.js).
// Cada quadro machucado e montado uma vez so e guardado; as fatias do movimento, a cara e a arma funcionam em cima dele como no
// quadro normal, entao tudo anda junto. O braco que segura a arma (sistemas/armas_arte.js) usa a mesma pintura.
// Arranhao = tres cortes; mordida = carne aberta encharcando; tiro = furo; pancada = roxo; vida baixa = manchas e sangue no nariz;
// perto de zumbi estourado = respingos; braco arrancado = toco. Com curativo: faixa dando a volta no membro, com volume e mancha.

const SG = { vivo: '#f0242c', meio: '#b0141c', escuro: '#5c0a0f', borda: '#2e0306', carne: '#d8655c', osso: '#efe6d0' };
// tons por pelo (no vermelho do Rilley o sangue precisa ser mais claro no fio e mais escuro na mancha) e a costura = sombra da faixa no pelo
const TOM_SANGUE = {
  chaz: { vivo: '#e8202a', meio: '#a5121c', escuro: '#5e0a1c', costura: '#12105a' },
  rilley: { vivo: '#ff4038', meio: '#d01a20', escuro: '#35040a', costura: '#30060e' },
  frankie: { vivo: '#e0242c', meio: '#b0141c', escuro: '#7a0d14', costura: '#77695f' },
  lm: { vivo: '#f0303a', meio: '#b51822', escuro: '#690b14', costura: '#0c070d' },
};
const FAIXA_COR = { claro: '#f6f4f1', dobra: '#b9c0d0', sombra: '#d3d6df', fundo: '#8f95a8' };
const semente = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// sangue que espirra perto suja quem esta do lado (zumbi.js chama junto com o jorro)
function respingarPerto(x, y, n) {
  if (n < 20) return;
  for (const p of pers) if (Math.abs(p.x + p.w / 2 - x) < 34 && Math.abs(p.y + p.h / 2 - y) < 40) p.respingo = Math.min(1, (p.respingo || 0) + n / 160);
}
function temSangue(e) {
  const s = saude[e.id];
  return !!(e.respingo > 0 || (s && (s.feridas.length || s.semBraco || s.vida < 45 || s.morto > 0)));
}

// ---------- o que muda o desenho, em degraus (e a chave do quadro guardado) ----------
const degrauFerida = f => f.t < 0.6 ? 0 : f.t < 2 ? 1 : f.t < 5 ? 2 : 3;
const degrauFaixa = f => { const k = (f.tCura || 0) / f.cura; return f.dps > 0 || f.tipo === 'chumbo_amigo' ? k < 0.35 ? 2 : k < 0.7 ? 1 : 0 : 0; };
const chaveFerida = f => f.parte + f.tipo + f.ox + f.oy + (f.curativo ? 'c' + degrauFaixa(f) : 'a' + degrauFerida(f) + (sangrandoF(f) ? 's' : ''));
const DO_BRACO = { braco: 1, ombro: 1 };
function sujeira(e) {
  const s = saude[e.id];
  return { fs: s ? s.feridas : [], mal: !s ? 0 : s.morto > 0 ? 4 : Math.ceil(Math.max(0, (45 - s.vida) / 45) * 4), resp: Math.ceil((e.respingo || 0) * 5), semBraco: !!(s && s.semBraco) };
}

// ---------- pintura: por(x, y, cor) ja vem no quadro virado pra direita ----------
// fio de sangue descendo pela forma do corpo: segue o pelo, contorna a beirada e pula a linha de dentro (joelho, pe)
function escorrerNoCampo(C, x, y, n, por, cor, corPonta) {
  const cod = noCampo(C, x, y), pelo = v => v === 1 || v === 3;
  for (let i = 0; i < n; i++) {
    y++;
    let v = noCampo(C, x, y);
    if (!pelo(v)) {
      const l = [1, -1].find(d => pelo(noCampo(C, x + d, y)) && noCampo(C, x + d, y) === cod);
      if (l) x += l;
      else if (cod === 3 && noCampo(C, x, y + 1) === 3) continue;   // linha do pe
      else return;
    }
    if (noCampo(C, x, y) !== cod) return;   // do braco nao passa pro tronco
    por(x, y, i >= n - 2 ? corPonta : cor);
  }
}
function pintarAberta(C, f, T, por) {
  const a = ancoraFerida(C, f); if (!a) return;
  const [cx, cy] = a, g = degrauFerida(f), nova = sangrandoF(f), cod = noCampo(C, cx, cy);
  const pelo = (x, y) => { const v = noCampo(C, x, y); return f.parte === 'ombro' || f.parte === 'pescoco' ? v === 1 || v === 3 : v === cod; };
  const P = (dx, dy, cor) => { if (pelo(cx + dx, cy + dy)) por(cx + dx, cy + dy, cor); };
  const linhas = (l, cores) => l.forEach((ln, j) => [...ln].forEach((ch, i) => { if (cores[ch]) P(i - (ln.length >> 1), j - (l.length >> 1), cores[ch]); }));
  if (f.tipo === 'pancada' || f.tipo === 'atropelo') { linhas(['.rrr.', 'rppRr', 'rRppr', '.rrr.'], f.tipo === 'pancada' ? { r: '#4a1d5c', p: '#7a3a8a', R: '#2e1038' } : { r: '#4a1d5c', p: '#5c2a70', R: '#4a1d5c' }); return; }
  if (f.tipo === 'queimadura') { linhas(['.kkk.', 'kbkkk', 'kkbok', '.kkk.'], { k: '#1c0f0a', b: '#8a3a14', o: '#e07a22' }); return; }
  // mancha encharcando o pelo: mais escura na beirada e do lado da sombra (embaixo e atras)
  const fundo = f.tipo === 'arranhao' ? 1.6 + g * 0.35 : f.tipo === 'chumbo_amigo' ? 2 + g * 0.35 : 2.3 + g * 0.45, R = Math.ceil(fundo) + 1;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy * 0.85) / fundo; if (d > 1 + (semente(dx + f.ox * 7, dy + f.oy * 3) - 0.6) * 0.7) continue;
    const sombra = noCampo(C, cx + dx, cy + dy + 1) !== cod || noCampo(C, cx + dx - 1, cy + dy) !== cod;
    P(dx, dy, sombra || (d > 0.7 && dx - dy < 1) ? T.escuro : T.meio);
  }
  const L = [2, 4, 8, 12][g] * (nova ? 1 : 0.7);
  if (f.tipo === 'machado') { for (let i = -3; i <= 3; i++) { P(i, Math.round(i * 0.7) - 1, SG.borda); P(i, Math.round(i * 0.7), i % 2 ? SG.carne : T.vivo); P(i, Math.round(i * 0.7) + 1, SG.borda); } }
  else if (f.tipo === 'arranhao') for (const k of [-2, 0, 2]) for (let i = -1; i <= 2; i++) P(k + i - (i > 1 ? 1 : 0), i - (k ? 0 : 1), i === 0 || i === 1 ? T.vivo : SG.borda);
  else if (f.tipo === 'chumbo_amigo') linhas(['.b.', 'bkb', '.b.'], { b: SG.borda, k: '#000' });
  else linhas(['.b.b.', 'bvvvb', 'vkcvb', '.bvb.'], { b: SG.borda, v: T.vivo, c: SG.carne, k: SG.borda });   // mordida: marca dos dentes e carne
  if (f.tipo !== 'arranhao' || g > 0) escorrerNoCampo(C, cx, cy + 1, f.tipo === 'arranhao' ? L * 0.5 : L, por, T.meio, T.vivo);
  if (f.tipo !== 'arranhao' && f.tipo !== 'chumbo_amigo' && g > 1) { escorrerNoCampo(C, cx + 2, cy + 1, L * 0.55, por, T.meio, T.vivo); if (g > 2) escorrerNoCampo(C, cx - 2, cy + 1, L * 0.35, por, T.escuro, T.meio); }
}

// a faixa: as voltas seguem o eixo do membro (de s0 a s1), ela passa 1 px da silhueta (volume) e ganha contorno novo
const FAIXA_ONDE = {   // linha, centro (0 a 1), meia largura em px, codigos do pelo e do contorno
  braco: ['braco', 0.56, 2.5, 1, 2], ombro: ['braco', 0.16, 2.2, 1, 2], pescoco: ['tronco', 0, 3.4, 3, 4], tronco: ['tronco', 0.74, 2.6, 3, 4], perna: ['perna', 0.3, 2.3, 3, 4],
};
// na perna e no tronco: se o braco ou a outra perna cobre aquele pedaco nesta pose, a faixa aparece um pouco adiante
function alturaFaixa(C, L, u, meia, linha) {
  if (linha === 'braco') return u;
  const outra = linha === 'perna' ? C.tronco : C.perna, tenta = linha === 'perna' ? [u, u + 0.12, u + 0.24] : [u, u - 0.14, u - 0.28], conta = [0, 0, 0];
  for (let y = 0; y < C.h; y++) for (let x = 0; x < C.w; x++) {
    if (C.m[y * C.w + x] !== 3) continue;
    const [s, , d] = projetarLinha(L, x, y); if (d > 7.5 || (outra && projetarLinha(outra, x, y)[2] < d - 0.5)) continue;
    tenta.forEach((t, i) => { if (Math.abs(s - L.len * t) <= meia) conta[i]++; });
  }
  const i = conta.findIndex(n => n >= 22); return tenta[i >= 0 ? i : conta.indexOf(Math.max(...conta))];
}
function pintarFaixa(C, parte, mancha, T, contorno, por) {
  const [linha, u, meia, cPelo, cBorda] = FAIXA_ONDE[parte] || FAIXA_ONDE.tronco, L = C[linha], pele = [];
  const tala = (x, y, s, lat, borda) => {
    const k = Math.floor(s * 0.9 + lat * 0.45 + 40) % 3;
    por(x, y, borda ? FAIXA_COR.fundo : k === 0 ? FAIXA_COR.dobra : lat < -1.2 ? FAIXA_COR.sombra : FAIXA_COR.claro);
  };
  if (L) {
    const naFaixa = new Set(), costura = [], c0 = Math.max(meia - 0.4, Math.min(L.len - meia, L.len * (parte === 'pescoco' ? u : alturaFaixa(C, L, u, meia, linha)))), s0 = c0 - meia, s1 = c0 + meia, fora = [];
    const xs = L.pts.map(p => p[0]), ys = L.pts.map(p => p[1]), M = 9;
    for (let y = Math.floor(Math.min(...ys) - M); y <= Math.max(...ys) + M; y++) for (let x = Math.floor(Math.min(...xs) - M); x <= Math.max(...xs) + M; x++) {
      const v = noCampo(C, x, y); if (v !== cPelo && v !== cBorda) continue;
      const [s, lat, d] = projetarLinha(L, x, y); if (d > 7.5) continue;
      if (linha === 'tronco' && C.perna && projetarLinha(C.perna, x, y)[2] < d - 0.5) continue;
      if (linha === 'perna' && C.tronco && projetarLinha(C.tronco, x, y)[2] < d - 0.5) continue;
      const dentro = s >= s0 && s <= s1 && !(s >= L.len - 0.01) && !(s <= 0.01 && s0 > 0.3);
      if (v === cPelo) { if (dentro) { tala(x, y, s, lat); naFaixa.add(y * 999 + x); pele.push([x, y, Math.hypot(s - c0, lat - 0.5)]); } else costura.push([x, y]); }
      else if (dentro && parte !== 'pescoco') {   // contorno: do lado de fora a faixa engorda 1 px; linha de dentro fica
        const [px_, py] = pontoLinha(L, s, 0), n = Math.hypot(x - px_, y - py) || 1, ox = Math.round((x - px_) / n), oy = Math.round((y - py) / n), w = noCampo(C, x + ox, y + oy);
        if ((ox || oy) && (w === 0 || w === 5) && noCampo(C, x - ox, y - oy) === cPelo) { tala(x, y, s, lat, lat < 0); fora.push([x + ox, y + oy]); }
      }
    }
    for (const [x, y] of fora) por(x, y, contorno);
    for (const [x, y] of costura) if (naFaixa.has((y - 1) * 999 + x) || naFaixa.has((y + 1) * 999 + x) || naFaixa.has(y * 999 + x - 1) || naFaixa.has(y * 999 + x + 1)) por(x, y, T.costura);   // a beirada aperta o pelo
  }
  if (parte === 'ombro' && C.tronco) {   // a tira que segura a do ombro: atravessa o peito e some debaixo do braco de longe
    const b = pontoLinha(C.tronco, C.tronco.len * 0.62, 5), a = pontoLinha(C.tronco, C.tronco.len * 0.08, -6), t = medirLinha([a, b]);
    for (let y = Math.floor(a[1]) - 4; y <= b[1] + 5; y++) for (let x = Math.floor(Math.min(a[0], b[0])) - 4; x <= Math.max(a[0], b[0]) + 5; x++) {
      if (noCampo(C, x, y) !== 3) continue;
      const [s, lat, d] = projetarLinha(t, x, y); if (d > 2.3) continue;
      por(x, y, d > 1.3 ? T.costura : Math.floor(s) % 4 === 0 ? FAIXA_COR.dobra : lat < 0 ? FAIXA_COR.sombra : FAIXA_COR.claro);
    }
  }
  // o sangue que passou pro pano: vai secando
  if (mancha) for (const [x, y, d] of pele) if (d < (mancha > 1 ? 1.9 : 1.1)) por(x, y, mancha < 2 ? '#c08a84' : d < 1.1 ? '#c4202c' : '#e58f8c');
}

// manchas de quem ta mal e respingos: presos no corpo (parte, altura, lado), nao na tela
function pintarManchas(C, n, sal, T, por) {
  for (let i = 0; i < n; i++) {
    const L = [C.tronco, C.perna, C.braco || C.tronco, C.tronco][i % 4]; if (!L) continue;
    const p = pontoLinha(L, L.len * semente(i, sal), semente(i, sal + 1) * 8 - 4), x = Math.round(p[0]), y = Math.round(p[1]), cor = semente(i, sal + 2) < 0.55 ? T.escuro : T.meio;
    for (const [a, b] of semente(i, sal + 3) < 0.45 ? [[0, 0], [1, 0], [0, 1]] : [[0, 0]]) { const v = noCampo(C, x + a, y + b); if (v === 1 || v === 3) por(x + a, y + b, cor); }
  }
}
// tudo num campo. so = 'braco': o braco solto que segura a arma
function pintarNoCampo(C, S, id, por, so) {
  const T = TOM_SANGUE[id] || TOM_SANGUE.chaz, contorno = coresPata(id).contorno, faixas = {};
  if (!so) {
    pintarManchas(C, S.mal * 5, 1, T, por); pintarManchas(C, S.resp * 4, 11, T, por);
    for (let i = 0; i < Math.min(C.cara.length, S.resp * 3); i++) { const [x, y] = C.cara[(i * 5) % C.cara.length]; por(x, y, i % 2 ? T.escuro : T.meio); }
  }
  const vale = f => !(S.semBraco && f.parte === 'braco') && !f.eterna && (!so || DO_BRACO[f.parte]);
  for (const f of S.fs) if (f.curativo && vale(f)) faixas[f.parte] = Math.max(faixas[f.parte] || 0, degrauFaixa(f));
  for (const p in faixas) pintarFaixa(C, p, faixas[p], T, contorno, por);
  for (const f of S.fs) if (!f.curativo && vale(f)) pintarAberta(C, f, T, por);
}

// ---------- quadro machucado, montado e guardado ----------
const quadrosFeridos = new Map();
const OMBRO_TOCO = (folha, q) => { const t = (/(Andar|Correr|Pulo)/.exec(folha) || [''])[0].toLowerCase(); return (OMBROS[t] || [])[q] || OMBRO_PARADO; };
function chaveSujeira(S) { let k = S.mal + '|' + S.resp + '|' + (S.semBraco ? 'b' : ''); for (const f of S.fs) k += '|' + chaveFerida(f); return k; }
function quadroFerido(e, folha, q, olha, treme) {
  const S = sujeira(e), comBraco = folha;
  if (S.semBraco && folhaComArma(folha, false)) folha = folha + 'Arma1';
  const C = campoDe(folha, q), lista = olha < 0 ? espelho : imgs, img = lista[folha]; if (!C || !img) return null;
  const gota = S.semBraco ? Math.floor(tempo * 3) % 3 : 0, chave = folha + '|' + q + '|' + olha + '|' + (treme ? 1 : 0) + gota + '|' + chaveSujeira(S);
  let cv = quadrosFeridos.get(chave); if (cv) return cv;
  if (quadrosFeridos.size > 260) quadrosFeridos.clear();
  cv = novoCanvas(C.w, C.h); const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(img, q * C.w, 0, C.w, C.h, 0, 0, C.w, C.h);
  const por = (x, y, cor) => { if (x < 0 || y < 0 || x >= C.w || y >= C.h) return; g.fillStyle = cor; g.fillRect(olha < 0 ? C.w - 1 - x : x, y, 1, 1); };
  if (S.semBraco && folha === comBraco && C.braco) tirarBraco(C, e.id, g, por, olha);   // folha sem versao sem braco
  pintarNoCampo(C, S, e.id, por);
  if (S.semBraco && !/Queda$/.test(folha)) {
    const o = C.braco ? C.braco.pts[0] : OMBRO_TOCO(folha, q), B = (dx, dy, w, h, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) por(Math.round(o[0]) + dx + x, Math.round(o[1]) + dy + y, c); };
    B(-3, -1, 5, 6, SG.borda); B(-2, 0, 3, 4, SG.meio); B(-2, 1, 2, 2, SG.osso); B(0, 0, 1, 4, SG.vivo); B(-1, 4, 1, 3 + gota, SG.vivo); B(1, 4, 1, 3, SG.meio);
  }
  if (treme && C.braco) {   // o braco machucado treme: so ele desce 1 px
    const t = novoCanvas(C.w, C.h), h = t.getContext('2d'); h.drawImage(cv, 0, 0);
    for (let y = 0; y < C.h - 1; y++) for (let x = 0; x < C.w; x++) {
      let n = 0; while (x + n < C.w && (C.m[y * C.w + x + n] === 1 || C.m[y * C.w + x + n] === 2)) n++;
      if (n) { const X = olha < 0 ? C.w - x - n : x; h.drawImage(cv, X, y, n, 1, X, y + 1, n, 1); x += n; }
    }
    cv = t;
  }
  quadrosFeridos.set(chave, cv);
  return cv;
}
function tirarBraco(C, id, g, por, olha) {
  const c = coresPata(id);
  for (let y = 0; y < C.h; y++) for (let x = 0; x < C.w; x++) {
    const v = noCampo(C, x, y); if (v !== 1 && v !== 2) continue;
    const d = C.tronco ? projetarLinha(C.tronco, x, y)[2] : 9;
    if (d <= 5) por(x, y, c.cor); else if (d <= 6) por(x, y, c.contorno); else g.clearRect(olha < 0 ? C.w - 1 - x : x, y, 1, 1);
  }
}
// folha e quadro prontos pra desenhar: machucado se tiver mapa, senao o normal. Devolve [imagem, quadro]
function folhaDoCorpo(e, folha, q, olha, treme) {
  const cv = temSangue(e) ? quadroFerido(e, folha, q, olha, treme) : null;
  return cv ? [cv, 0] : [(olha < 0 ? espelho : imgs)[folha], q];
}

// desenha o personagem com o sangue dele. Sem sangue nenhum, e o desenho normal (sem custo extra).
function desenharCorpo(e, folha, q, dx, ddy, V, tipo) {
  const largo = tipo === 'queda' || tipo === 'luta', [img, i] = folhaDoCorpo(e, folha, q, e.olha, tremeBraco(e));   // largo: quadros de 80 px
  if (largo) { dx -= (LQ - QL) / 2; ctx.drawImage(img, i * LQ, 0, LQ, QA, dx, ddy, LQ, QA); }
  else {
    desenharVivo(ctx, img, i, dx, ddy, V, e.olha);
    desenharRosto(ctx, e.id, tipo, q, dx + (V ? V.cabX : 0), ddy + (V ? V.cabY : 0), e.olha);
  }
  const s = saude[e.id]; if (!s || s.vida >= 30 || s.morto > 0) return;   // quase morrendo: sangue saindo do nariz
  const C = campoDe(folha, q); if (!C || !C.nariz) return;
  const T = TOM_SANGUE[e.id] || TOM_SANGUE.chaz, n = 2 + Math.floor(tempo * 1.5 % 3), X = x => dx + (V ? V.cabX : 0) + (e.olha < 0 ? C.w - 1 - x : x), y = ddy + (V ? V.cabY : 0) + C.nariz[1];
  px(ctx, X(C.nariz[0]), y - 2, 1, n, T.vivo); px(ctx, X(C.nariz[0] + 1), y - 2, 1, 1, T.meio);
}

// o braco solto da arma: C = campo dele, em volta do ombro (sistemas/armas_arte.js). Chave vazia = braco limpo
function sujeiraDoBraco(e) {
  const s = saude[e.id]; if (!s) return null;
  const fs = s.feridas.filter(f => DO_BRACO[f.parte] && !f.eterna); if (!fs.length) return null;
  const S = { fs, mal: 0, resp: 0, semBraco: false };
  return { S, chave: chaveSujeira(S) };
}

// o braco arrancado voa e fica no chao (usa o mesmo sistema de pedacos dos zumbis)
const BRACO_FRENTE = { x0: 15, x1: 22, y0: 38, y1: 44, ombro: [22, 40] };   // o braco no quadro parado
function arrancarBraco_pers(e, dir) {
  const s = saudeDe(e); if (s.semBraco) return;
  s.semBraco = true;
  const d = DEF_PERS[e.id], cv = novoCanvas(QL, QA), g = cv.getContext('2d'), A = BRACO_FRENTE;
  g.drawImage(imgs[d.parado], A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0 + 3, A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0 + 3);
  g.fillStyle = SG.meio; g.fillRect(A.x1 - 3, A.y0, 3, 3); g.fillStyle = SG.osso; g.fillRect(A.x1 - 2, A.y0 + 1, 2, 1);
  const cx = 17, cy = 44;
  pedacos.push({ cv, x: e.x + e.w / 2 - QL / 2, y: e.y + e.h - 63, cx, cy, vx: dir * (70 + Math.random() * 50), vy: -190, giro: 0, vg: dir * 8, olha: e.olha, parado: false });
  const ox = e.x + e.w / 2 + e.olha * (A.ombro[0] - QL / 2), oy = e.y + e.h - 63 + A.ombro[1];
  jorrarSangue(ox, oy, 60, dir, 1.3);
  som('gore');
  evento('braco_arrancado', { quem: e.id });
}
