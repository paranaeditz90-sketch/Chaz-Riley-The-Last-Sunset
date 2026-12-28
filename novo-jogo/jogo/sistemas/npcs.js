// NPCS: personagens e objetos com quem da pra conversar, quem esta perto, e o desenho deles.
// Onde ficam e com qual conversa: dados/fase_teste.json (npcs).

// tipo 'placeholder' = forma simples (sem sprite ainda); 'objeto' = coisa (radio...)
const npcs = DADOS.fase.npcs.map(n => Object.assign({ id: n.id, nome: n.nome, tipo: n.tipo, conversa: n.conversa,
  x: n.col * T + T / 2 - n.w / 2, y: n.chao * T - n.h, w: n.w, h: n.h, olha: n.olha }, n.extra));

// quem esta perto pra conversar
function alvosConversa() {
  if (missaoAtiva() || mundoAtivo()) return [];   // na missao ninguem para pra conversar
  const lista = npcs.map(n => ({ id: n.id, nome: n.nome, conversa: n.conversa, x: n.x, y: n.y, w: n.w, h: n.h }));
  // conversa "companheiro" so com a dupla de quem esta jogando (Chaz <-> Rilley); quem nao tem dupla nao puxa conversa
  const outro = parceiro();
  if (outro) lista.push({ id: outro.id, nome: outro.nome, conversa: 'companheiro', x: outro.x, y: outro.y, w: outro.w, h: outro.h });
  return lista;
}
let pertoDe = null;
function calcularPerto() {
  const j = pers[atual];
  let melhor = null, md = 1e9;
  if (j.noChao) for (const n of alvosConversa()) {
    const gap = Math.max(0, n.x - (j.x + j.w), j.x - (n.x + n.w));
    const dy = Math.abs((n.y + n.h) - (j.y + j.h));
    // companheiro anda sempre do lado: morador, radio e armario vem antes dele, e na briga ele nao puxa conversa
    const amigo = companheirosLigados && pers.some(p => p.id === n.id), vez = gap + (amigo ? 100 : 0);
    if (amigo && (movelPerto || zumbis.some(z => percebeu(z) && distancia(z, j) < IA.ve))) continue;
    if (gap <= 22 && dy <= 20 && vez < md) { md = vez; melhor = n; }
  }
  pertoDe = melhor;
}
function interagir() {
  if (dialogo.ativo) { avancarFala(); return; }
  if (pers[atual].pegando) return;
  if (abrirValvula() || chefeAtivo()) return;   // sistemas/chefe_rato.js
  if (empurrarZumbi()) return;   // zumbi colado: o botao vira Empurrar (sistemas/zumbis.js)
  if (emPerigo()) return;   // no meio do aperto nao se pega item sem querer
  if (mundoInteragir()) return;   // modo Mundo (sistemas/mundo.js)
  if (itemPerto) { pegarItem(itemPerto); return; }
  if (movelPerto && !pertoDe) { abrirMovel(movelPerto); return; }   // armario do lado: abre (sistemas/acoes.js)   // item no chao do lado: pega (sistemas/itens.js)
  if (!pertoDe) return;
  const j = pers[atual];
  const ncx = pertoDe.x + pertoDe.w / 2;
  j.olha = ncx > j.x + j.w / 2 ? 1 : -1; j.vx = 0;
  const npc = npcs.find(n => n.id === pertoDe.id) || pers.find(p => p.id === pertoDe.id);
  if (npc && npc.olha !== undefined && pertoDe.id !== 'radio') npc.olha = -j.olha;
  iniciarConversa(pertoDe.conversa, pertoDe.id);
}

function passoNpcs(dt) {
  for (const n of npcs) {
    if (!n.pistas) continue;
    n.tosse = Math.max(0, n.tosse - dt);
    n.proxTosse -= dt;
    if (n.proxTosse <= 0 && !(dialogo.ativo && dialogo.com === n.id)) {
      n.proxTosse = n.pistas[0].a_cada + Math.random() * 3;
      n.tosse = 0.9;
      som('npc_tosse', { npc: n.id });
      for (let i = 0; i < 2; i++) parts.push({ x: n.x + n.w / 2 + n.olha * 8, y: n.y + 10, vx: n.olha * (10 + i * 6), vy: -10 - i * 5, vida: 0.6, cor: '#e6e0d4', s: 2 });
      if (caixaNaTela(n.x, n.y, n.w, n.h)) {
        for (const p of n.pistas) {
          const r = pistasVistas[n.id + ':' + p.id];
          if (!r) { pistasVistas[n.id + ':' + p.id] = { npc: n.nome, pista: p.id, sugere: p.sugere, primeiraVez: +tempo.toFixed(2), vezes: 1, vistoPor: pers[atual].nome }; evento('viu_pista', { npc: n.id, pista: p.id }); }
          else r.vezes++;
        }
      }
    }
    // olha pro jogador quando perto (e nao tossindo)
    const j = pers[atual], d = (j.x + j.w / 2) - (n.x + n.w / 2);
    if (n.tosse <= 0 && Math.abs(d) < 120 && Math.abs(d) > 4) n.olha = Math.sign(d);
  }
}

function desenharNpcs(cx, cy) {
  for (const n of npcs) {
    const x = fino(n.x - cx), y = fino(n.y - cy);
    if (n.id === 'radio') {   // placeholder do radio
      px(ctx, x - 3, y + 5, 16, 4, '#6b4a31'); px(ctx, x - 3, y + 5, 16, 1, '#8d6545');   // caixote
      px(ctx, x, y - 1, 10, 7, '#3d4148'); px(ctx, x + 1, y, 5, 4, '#9aa0a8'); px(ctx, x + 7, y + 1, 2, 2, '#c8453a');
      px(ctx, x + 8, y - 8, 1, 7, '#2a1d16');
      continue;
    }
    // placeholder assumido do NPC (sem sprite ainda): corpo + cabeca + "?"
    const tos = n.tosse > 0 ? (Math.floor(tempo * 16) % 2) : 0;
    const f = n.olha;
    px(ctx, x + 1, y + 12 + tos, n.w - 2, n.h - 12 - tos, '#2a1d16');
    px(ctx, x + 2, y + 13 + tos, n.w - 4, n.h - 14 - tos, '#8a7a66');
    px(ctx, x + 3, y + 1 + tos, 12, 12, '#2a1d16');
    px(ctx, x + 4, y + 2 + tos, 10, 10, '#a8977f');
    px(ctx, x + 9 + f * 3, y + 6 + tos, 1, 2, '#2a1d16');
    px(ctx, x + 2, y + 1 + tos, 14, 3, '#4a3a2c');            // boina
    px(ctx, x + 7, y + 20, 4, 6, '#6f6252');
    px(ctx, x + 8, y + 21, 2, 4, '#e6e0d4');                   // "?"
  }
}
function balaoConversa(cx, cy) {
  if (!pertoDe || dialogo.ativo) return;
  const x = fino(pertoDe.x + pertoDe.w / 2 - cx) - 6, y = fino(pertoDe.y - cy) - (pertoDe.id === 'radio' ? 16 : 14) - (Math.floor(tempo * 3) % 2);
  px(ctx, x, y, 13, 8, '#2a1d16'); px(ctx, x + 1, y + 1, 11, 6, '#f3ead8'); px(ctx, x + 5, y + 8, 3, 2, '#2a1d16');
  px(ctx, x + 3, y + 4, 1, 1, '#2a1d16'); px(ctx, x + 6, y + 4, 1, 1, '#2a1d16'); px(ctx, x + 9, y + 4, 1, 1, '#2a1d16');
}
