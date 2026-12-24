// CAMERA: segue o personagem, olha um pouco pra frente e nao sai da fase.
// caixaNaTela diz se algo esta aparecendo.

// ---------- camera e tela ----------
let escala = 3, vistaL = 320, vistaA = 200, padBaixo = 0, padFala = 0, larguraDisp = 0, alturaDisp = 0, telaW = 0, telaH = 0;
const cam = { x: 0, y: 0, alvoX: 0, alvoY: 0, frente: 0 };
// arredonda no pixel da TELA (1/escala do pixel do mundo), nao no pixel do mundo. Camera e quem se mexe usam isso: senao
// com zoom 4 tudo anda aos saltos de 4 px e o personagem treme enquanto a camera segue (parecia FPS baixo).
const fino = v => Math.round(v * escala) / escala;
// O jogo desenha com no maximo RENDER pixels do canvas por pixel do mundo e o navegador amplia (image-rendering: pixelated).
// Na resolucao cheia do celular eram ~2,6 milhoes de pixels por quadro em varias camadas: pesava quando tudo se mexia.
let RENDER = 2;   // cai pra 1 sozinho num aparelho que nao aguenta, e volta quando sobra tempo (motor/ritmo.js)
const porCss = () => (window.innerWidth && larguraDisp ? larguraDisp / larguraCss() : window.devicePixelRatio || 1);   // pixels do canvas por px de CSS
function alvoCamera(e, dt, imediato) {
  const conv = dialogo.ativo;
  const util = vistaA - Math.max(padBaixo, conv ? padFala : 0);
  const cx = e.x + e.w / 2, pes = e.y + e.h;
  const frenteMax = Math.min(36, vistaL * 0.1);
  cam.frente += (e.olha * frenteMax - cam.frente) * (imediato ? 1 : 1 - Math.exp(-dt * 2.5));
  const sB = typeof saude !== 'undefined' ? saude[e.id] : null, briga = sB && sB.agarrado;
  cam.alvoX = (briga ? cx + 10 * e.olha : cx + cam.frente) - vistaL / 2;   // na briga enquadra ele e quem agarrou
  if (conv) cam.alvoY = pes - util * 0.82;
  else if (e.noChao || imediato) cam.alvoY = pes - util * (e.tBeira > 0.7 ? 0.42 : 0.70);   // na beirada de um lugar alto a camera olha pra baixo
  else {
    const naTela = pes - cam.alvoY;
    if (naTela > util * 0.88) cam.alvoY = pes - util * 0.88;
    if (naTela < util * 0.30) cam.alvoY = pes - util * 0.30;
  }
  if (vistaL >= LARG) cam.alvoX = (LARG - vistaL) / 2;
  else cam.alvoX = Math.max(0, Math.min(LARG - vistaL, cam.alvoX));
  const maxY = ALT - util;
  if (chefeAtivo()) cameraDoChefe(e, util);   // sistemas/chefe_rato.js
  cam.alvoY = Math.min(maxY, Math.max(-vistaA, cam.alvoY));
  if (imediato) { cam.x = cam.alvoX; cam.y = cam.alvoY; }
  else {
    cam.x += (cam.alvoX - cam.x) * (1 - Math.exp(-dt * 7));
    cam.y += (cam.alvoY - cam.y) * (1 - Math.exp(-dt * 5));
    if (pes - cam.y > util * 0.9) cam.y = Math.min(maxY, pes - util * 0.9);   // queda livre: a camera nao deixa o personagem sair por baixo
  }
}

function caixaNaTela(x, y, w, h) {
  return x + w > cam.x && x < cam.x + vistaL && y + h > cam.y && y < cam.y + vistaA - padBaixo;
}
