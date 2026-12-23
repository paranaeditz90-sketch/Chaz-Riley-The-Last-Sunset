// PLACA 3D: os dois desenhistas em 3D (sistemas/cutscene8b.js e sistemas/palco.js) feitos pela placa de video (WebGL2), com a MESMA
// imagem de 480x270: mesmas texturas, mesma ordem, mesma profundidade, mesma revelacao em 26 tons. As contas sao as do desenho por
// codigo, passadas pra linguagem da placa; quem mudar uma tem que mudar a outra (ferramentas/comparar_placa.js mostra a diferenca).
// Sem WebGL2, com a placa perdida (o celular as vezes toma de volta) ou se algo falhar, placa3d() devolve null e vale o desenho por codigo.
//
// Como funciona: um quadro em luz (RGBA16F) e a distancia (0,05 / distancia, float; perto = maior). A linha 0 da textura e a de cima
// da tela, entao gl_FragCoord bate com o (x, y) do codigo. Tudo entra em fila na ordem em que o codigo desenharia, e a fila so vai pra
// placa quando muda o tipo de coisa. "quadro": pinta e confere distancia. "tinta": so pinta (e pode LER a distancia: sombra, brilho).
const PL_W = 480, PL_H = 270, PL_F = 300, PL_PERTO = 0.05;
let placaUnica = null, placaTentou = false;
function placa3d() {   // null: usar o desenho por codigo neste quadro
  if (!placaTentou) { placaTentou = true; try { placaUnica = criarPlaca3d(); } catch (e) { console.warn('sem placa 3D:', e); placaUnica = null; } }
  return placaUnica && placaUnica.pronta() ? placaUnica : null;
}
const PL_CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
`;
const PL_VCHEIA = PL_CAB + `void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const PL_DITO = `const float DIT[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);`;
const PL_FONTES = {
  // ---------- 8B: ceu, telhados e patio (mundo() e telhadoCorrida()) ----------
  // linhas: por linha, conta feita no codigo [dy, zr, tr, tg] [row, cr, cg, cb]. colunas: [az, fogo, 0, 0]
  fundo8: [PL_VCHEIA, PL_CAB + `
uniform sampler2D linhas, colunas, ruidos, patio; uniform usampler2D cidade;
uniform vec3 cam; uniform vec2 giro; uniform float li, neon, T, becoZ; uniform int corrida, nTel; uniform vec4 telA[10], telB[10]; uniform vec3 telC[10];
out vec4 cor;
const float RX = 15., RZ = 9.;
void sai(vec3 c, float z){ cor = vec4(c, 0.); gl_FragDepth = min(1., ${PL_PERTO} / z); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 l0 = texelFetch(linhas, ivec2(p.y, 0), 0), l1 = texelFetch(linhas, ivec2(p.y, 1), 0);
  float dy = l0.x, zr = l0.y, tr = l0.z, tg = l0.w, u = (float(p.x) + .5 - ${PL_W / 2}.) / ${PL_F}., wx = u * giro.x + zr * giro.y, wz = -u * giro.y + zr * giro.x;
  float X = cam.x + wx * tr, Q = cam.z + wz * tr; bool dentro = tr > 0. && X > -RX && X < RX && Q > 0. && Q < RZ;
  if (corrida == 1 && dy < -1e-4) {
    float t = dentro ? tr : 150.; int b = -1;
    for (int j = 0; j < nTel; j++) { vec4 A = telA[j]; float h = telB[j].x; if (cam.y <= h) continue; float k = (h - cam.y) / dy; if (k > 140. || k >= t) continue; float x = cam.x + wx * k, z = cam.z + wz * k; if (x >= A.x && x <= A.y && z >= A.z && z <= A.w) { t = k; b = j; } }
    if (b >= 0) {
      vec4 A = telA[b], P = telB[b]; float x = cam.x + wx * t, z = cam.z + wz * t; vec4 n4 = texelFetch(ruidos, ivec2(int(x * 16.) & 255, int(z * 16.) & 255), 0);
      float v = n4.x, po = n4.y, dx = x - P.y, dz = min(abs(z - P.z), abs(z - P.w)), lu = 1.5 / (1. + (dx * dx + dz * dz) * .07), n = neon / (1. + z * z * .012), f = 1. / (1. + t * t * .0009), bo = min(min(x - A.x, A.y - x), min(z - A.z, A.w - z)) < .28 ? 1.45 : 1.;
      vec3 c = v * vec3(.40 + .42 * n + .62 * lu, .46 + .1 * n + .52 * lu, .7 + .1 * n + .3 * lu) * telC[b] * bo;
      if (po > 0. && bo == 1.) { float w = .6 + .13 * sin(x * 5. + z * 9. + T * 5.) + .07 * sin(x * 13. - T * 8.); c += (vec3(.07 + (n * .5 + lu * .4) * w, .09 + (n * .08 + lu * .4) * w, .19 + (n * .12 + lu * .22) * w) - c) * po * .8; }
      vec3 nv = vec3(.13, .145, .26); sai(nv + (c - nv) * f + li * vec3(.22, .25, .32), t); return;
    }
  }
  if (dentro && tr < 200.) {
    vec4 n4 = texelFetch(ruidos, ivec2(int(X * 16.) & 255, int(Q * 16.) & 255), 0); float t = n4.x, po = n4.y, n = neon / (1. + Q * Q * .16), lu = 1. / (1. + ((X - 2.) * (X - 2.) + (Q - 7.) * (Q - 7.)) * .02);
    vec3 c = t * vec3(.42 + .5 * n + .12 * lu, .47 + .12 * n + .15 * lu, .7 + .12 * n + .22 * lu);
    float px = X - 1.1, pz = Q - 4.7, pd = px * px + pz * pz;
    if ((pd < 4.4 && (pd > 3.4 || (pd < 1.7 && pd > 1.1))) || (abs(px - pz) < .14 && pd > 3.4 && pd < 9.)) c += (vec3(.72, .34, .08) - c) * (n4.w > .3 ? .8 : .25);
    if (po > 0.) { float w = .55 + .25 * sin(X * 5. + Q * 9. + T * 5.) + .2 * sin(X * 13. - T * 8.); c += (vec3(.07 + n * .62 * w, .09 + n * .1 * w + lu * .05, .18 + n * .13 * w + lu * .1) - c) * po * .8; }
    sai(c + li * vec3(.22, .25, .32), tr); return;
  }
  vec3 fundo = l1.yzw;
  if (tg > 0. && tg < 60.) {
    X = cam.x + wx * tg; Q = cam.z + wz * tg;
    if (Q > -60. || corrida == 1) {
      vec3 g = texelFetch(patio, ivec2(int(X * 8.) & 255, int(Q * 8.) & 255), 0).rgb; float f = exp(-tg * .035), p1 = 1.7 / (1. + ((X - 3.) * (X - 3.) + (Q - 11.5) * (Q - 11.5)) * .035), p2 = .9 / (1. + ((X + 9.) * (X + 9.) + (Q - 17.) * (Q - 17.)) * .06), p3 = neon * .9 / (1. + ((Q + 3.) * (Q + 3.) + X * X * .05) * .08);
      float so = (Q > -.5 && Q < RZ + .4 && X > -RX && X < RX) ? .25 : 1., L = .16 * so + (corrida == 1 ? .8 / (1. + (Q - becoZ) * (Q - becoZ) * .08) : 0.);
      sai(fundo + (g * vec3(L + (p1 + p2) * .95 * so + p3, L * 1.1 + (p1 + p2) * .75 * so + p3 * .12, L * 1.7 + (p1 + p2) * .42 * so + p3 * .14) - fundo) * f + li * vec3(.12, .13, .17), tg); return;
    }
  }
  vec3 c = fundo; vec4 col = texelFetch(colunas, ivec2(p.x, 0), 0); int row = int(l1.x), az = int(col.x);
  if (row >= 0 && row < 150) {
    uvec2 s = texelFetch(cidade, ivec2(az, row), 0).rg;
    if (s.x > 0u) { c = (s.x == 1u ? vec3(.15, .165, .29) : vec3(.095, .105, .2)) + li * vec3(.12, .13, .17); if (s.y == 1u) c = vec3(.75, .56, .26); else if (s.y == 2u) c = vec3(.35, .5, .62); }
    c += col.y * clamp(1. - float(149 - row) / 70., 0., 1.) * vec3(1.5, .55, .1);
  } else if (row < 0) {
    int m = az - 520; if (m < 0) m += 1536; int yy = -row; float d = length(vec2(float(m - 60), float(yy - 34)));
    if (d < 11.) c = vec3(.82 - ((m * 7 + yy * 3) % 11 < 2 ? .12 : 0.)); else if (d < 34.) c += (1. - (d - 11.) / 23.) * .14 * vec3(1., 1., 1.2);
    float nv = texelFetch(ruidos, ivec2(int(float(az) + T * 3.) & 255, (yy * 2) & 255), 0).z; if (nv > .5) { float e = (nv - .5) * .84; c += (vec3(.13, .13, .2) + li * vec3(.5, .55, .7) - c) * e; }
  }
  cor = vec4(c, c.b < .3 ? 1. : 0.); gl_FragDepth = 0.;   // alfa 1: aqui cabe estrela
}`],
  // ---------- 8B: predios, caixas e placas chapadas (tri() e chapa()) ----------
  solido8: [PL_CAB + `layout(location=0) in vec3 p; layout(location=1) in vec3 c; layout(location=2) in vec4 q; flat out vec3 vc; flat out vec4 vq;
void main(){ vc = c; vq = q; gl_Position = vec4((p.x / ${PL_W / 2}. - 1.) * p.z, (p.y / ${PL_H / 2}. - 1.) * p.z, 0., p.z); }`, PL_CAB + `
uniform sampler2D ruidos; uniform usampler2D janelas; uniform vec3 cam; uniform vec4 C; uniform float luz, T, becoZ; flat in vec3 vc; flat in vec4 vq; out vec4 cor;
const float GY = -6.;
void main(){
  float d = 1. / gl_FragCoord.w; gl_FragDepth = min(1., ${PL_PERTO} * gl_FragCoord.w); vec3 c = vc; if (vq.x < 0.) { cor = vec4(c, 0.); return; }   // eixo -1: tri()
  // a distancia sai da conta do plano, nao do triangulo: o tampo de cada predio fica 0,001 abaixo do telhado e o arredondamento da placa nao ve isso
  float u = (gl_FragCoord.x - ${PL_W / 2}.) / ${PL_F}., vv = (${PL_H / 2}. - gl_FragCoord.y) / ${PL_F}., dy = C.w + vv * C.z, zr = C.z - vv * C.w, e = vq.w, pos = vq.z;
  d = vq.x < .5 ? (pos - cam.x) / (u * C.x + zr * C.y) : vq.x < 1.5 ? (pos - cam.z) / (-u * C.y + zr * C.x) : (pos - cam.y) / dy; if (d <= 0.) discard; gl_FragDepth = min(1., ${PL_PERTO} / d);
  float f = e > 0. ? 1. : 1. / (1. + d * d * .0009), l = luz * .33 * (1. - e);
  if (vq.y != 0.) {
    float al = vq.x < .5 ? cam.z + (-u * C.y + zr * C.x) * d : cam.x + (u * C.x + zr * C.y) * d, h = cam.y + dy * d;
    if (vq.y < 0.) c *= .72 + .2 * sin(al * 7. + T * 4. + pos) + .13 * sin(al * 17. - T * 3.) + .1 * sin(h * 3. + T * 5.);
    else {
      float ju = al * .45 + pos * .37, jv = (h + 20.) * .42, cu = floor(ju), cw = floor(jv), fu = ju - cu, fv = jv - cw, N = texelFetch(ruidos, ivec2(int(al * 22.) & 255, int(h * 22.) & 255), 0).w;
      c *= (.62 + .38 * clamp((h - GY) / 6., 0., 1.)) * (.75 + .5 * N);
      if (h > -5.2 && fu > .3 && fu < .72 && fv > .25 && fv < .75) {
        int b = int(vq.y) - 1; uint j = texelFetch(janelas, ivec2((b % 8) * 256 + (int(cu) & 255), (b / 8) * 16 + (int(cw) & 15)), 0).r;
        c = j == 1u ? vec3(.78, .55, .24) : j == 2u ? vec3(.3, .5, .6) : vec3(.05, .06, .12); if (fv < .3) c += vec3(.08, .09, .14);
      } else if (fv < .06) c *= .6;
      if (h < -1.) { float z = vq.x == 1. ? 0. : al - becoZ; c += .5 * clamp((-1. - h) / 5., 0., 1.) / (1. + z * z * .1) * vec3(.5, .36, .16); }
    }
  }
  vec3 nv = vec3(.13, .145, .26); cor = vec4(nv + (c - nv) * f + l * vec3(1., 1.08, 1.35), 0.);
}`],
  // ---------- palco: paredes, pisos e moveis com textura (chapa()) ----------
  chapa: [PL_CAB + `layout(location=0) in vec3 p; layout(location=1) in vec2 uv; layout(location=2) in vec4 r; layout(location=3) in vec3 m; layout(location=4) in vec3 x; out vec2 vuv; flat out vec4 vr; flat out vec3 vm, vx;
void main(){ vuv = uv; vr = r; vm = m; vx = x; gl_Position = vec4((p.x / ${PL_W / 2}. - 1.) * p.z, (p.y / ${PL_H / 2}. - 1.) * p.z, 0., p.z); }`, PL_CAB + `
uniform sampler2D paredes; uniform vec4 nevoa; in vec2 vuv; flat in vec4 vr; flat in vec3 vm, vx; out vec4 cor;
void main(){
  float d = 1. / gl_FragCoord.w; gl_FragDepth = min(1., ${PL_PERTO} * gl_FragCoord.w); vec3 c = vm; int fl = int(vx.z);   // fl: 1 repete, 2 sem nevoa, 4 luz somada
  if (vr.z > 0.) {
    ivec2 t = ivec2(vuv * vx.xy), n = ivec2(vr.zw); if ((fl & 1) != 0) { t = t % n; if (t.x < 0) t.x += n.x; if (t.y < 0) t.y += n.y; } else t = clamp(t, ivec2(0), n - 1);
    vec4 k = texelFetch(paredes, ivec2(vr.xy) + t, 0); if ((fl & 4) != 0) { cor = vec4(k.rgb * k.a * vm, 0.); return; } if (k.a < .5) discard; c = k.rgb * vm;
  }
  if ((fl & 2) == 0) c = nevoa.rgb + (c - nevoa.rgb) / (1. + d * d * nevoa.a); cor = vec4(c, 0.);
}`],
  // ---------- os bonecos 2D em pe no mundo (boneco() dos dois) ----------
  // a0: x0, y0, tamanho do pixel, distancia. a1: x e y da folha, largura e altura que vale. a2: luz, alfa. a3: soma, vento. a4: borda, marcas. a5: fase do vento, linha onde ele enfraquece, quanto, altura do quadro
  boneco: [PL_CAB + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4; layout(location=5) in vec4 a5;
flat out vec4 v0, v1, v2, v3, v4, v5;
void main(){ v0 = a0; v1 = a1; v2 = a2; v3 = a3; v4 = a4; v5 = a5; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), a = vec2(trunc(a0.x - 2.), trunc(a0.y)), b = ceil(a0.xy + vec2(a1.z * a0.z + 2., a5.w * a0.z)); vec2 p = mix(a, b, q); gl_Position = vec4(p.x / ${PL_W / 2}. - 1., p.y / ${PL_H / 2}. - 1., 0., 1.); }`, PL_CAB + `
uniform sampler2D folhas; flat in vec4 v0, v1, v2, v3, v4, v5; out vec4 cor;
void main(){
  gl_FragDepth = ${PL_PERTO} / max(v0.w, ${PL_PERTO}); int ty = int((gl_FragCoord.y - v0.y) / v0.z), fw = int(v1.z), fl = int(v4.w); if ((gl_FragCoord.y < v0.y && (fl & 16) == 0) || float(ty) >= v1.w || ty < 0) discard;   // marcas: 1 virado, 2 de ponta cabeca, 4 contorno amarelo da 8B, 8 sol na borda, 16 o jeito da 8B arredondar a primeira linha
  if ((fl & 2) != 0) ty = int(v5.w) - 1 - ty; float bal = v3.w == 0. ? 0. : sin(v5.x + float(ty) * .35) * v3.w * (float(ty) < v5.y ? 1. : v5.z);
  int tx = int(floor((gl_FragCoord.x - v0.x - bal) / v0.z)); if (tx < 0 || tx >= fw) discard; if ((fl & 1) != 0) tx = fw - 1 - tx;
  ivec2 o = ivec2(v1.xy) + ivec2(tx, ty); vec4 k = texelFetch(folhas, o, 0); int h = int(v5.w);
  if (k.a < .5) {
    if ((fl & 4) != 0 && ((tx > 0 && texelFetch(folhas, o - ivec2(1, 0), 0).a > .5) || (tx < fw - 1 && texelFetch(folhas, o + ivec2(1, 0), 0).a > .5) || (ty > 0 && texelFetch(folhas, o - ivec2(0, 1), 0).a > .5) || (ty < h - 1 && texelFetch(folhas, o + ivec2(0, 1), 0).a > .5))) { cor = vec4(3., 2., .1, 1.); return; }
    discard;
  }
  vec3 c = k.rgb * v2.rgb + v3.rgb;
  if ((fl & 8) != 0 && (ty == 0 || tx == 0 || tx == fw - 1 || texelFetch(folhas, o - ivec2(0, 1), 0).a < .5 || texelFetch(folhas, o - ivec2(1, 0), 0).a < .5 || texelFetch(folhas, o + ivec2(1, 0), 0).a < .5)) c += v4.rgb;
  cor = vec4(c * v2.a, v2.a);
}`],
  // ---------- sombra no chao: multiplica, so onde a distancia combina ----------
  // a0: centro, raios. a1: distancia, folga, quanto escurece no meio e na beira. a2: o mesmo por cor (azul escurece menos na 8B)
  sombra: [PL_CAB + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; flat out vec4 v0, v1, v2;
void main(){ v0 = a0; v1 = a1; v2 = a2; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = mix(floor(a0.xy - a0.zw) - 1., ceil(a0.xy + a0.zw) + 1., q); gl_Position = vec4(p.x / ${PL_W / 2}. - 1., p.y / ${PL_H / 2}. - 1., 0., 1.); }`, PL_CAB + `
uniform sampler2D distancia; flat in vec4 v0, v1, v2; out vec4 cor;
void main(){
  vec2 a = (floor(gl_FragCoord.xy) - v0.xy) / v0.zw; float s = dot(a, a); if (s >= 1.) discard; float z = ${PL_PERTO} / max(texelFetch(distancia, ivec2(gl_FragCoord.xy), 0).r, 1e-9);
  if (abs(z - v1.x) >= v1.y) discard; cor = vec4(s < .55 ? v2.rgb : vec3(1.) + (v2.rgb - 1.) * v1.z, 1.);
}`],
  // ---------- bolas de luz e de fumaca (clarao(), o bafo e o chao seco da 8B) ----------
  // a0: centro, raios. a1: cor, forca. a2: tipo (0 clarao somado, 1 bafo, 2 chao seco), distancia (some se tiver coisa na frente; -1 nunca), primeira e ultima linha que contam
  bola: [PL_CAB + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; uniform sampler2D distancia; flat out vec4 v0, v1, v2;
void main(){ v0 = a0; v1 = a1; v2 = a2; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = mix(floor(a0.xy - a0.zw) - 1., ceil(a0.xy + a0.zw) + 1., q);
  if (a2.y > 0.) { ivec2 c = clamp(ivec2(a0.xy), ivec2(0), ivec2(${PL_W - 1}, ${PL_H - 1})); if (float(c.y) >= a2.z && float(c.y) < a2.w && ${PL_PERTO} / max(texelFetch(distancia, c, 0).r, 1e-9) < a2.y) p = vec2(-9.); }
  gl_Position = vec4(p.x / ${PL_W / 2}. - 1., p.y / ${PL_H / 2}. - 1., 0., 1.); }`, PL_CAB + `
flat in vec4 v0, v1, v2; out vec4 cor;
void main(){ vec2 a = (floor(gl_FragCoord.xy) - v0.xy) / v0.zw; float s = dot(a, a); if (s >= 1.) discard;
  if (v2.x < .5) cor = vec4(v1.rgb * (1. - s) * (1. - s) * v1.a, 0.); else if (v2.x < 1.5) { float k = v1.a * (1. - s * .6); cor = vec4(v1.rgb * k, k); } else cor = vec4(v1.rgb * (s > .62 ? 1.4 : .45), 1.); }`],
  // ---------- pontos: chuva, pingos, estrelas, poeira. a0: x, y, tamanho, distancia. a1: cor, folga (acima de 0: so onde a distancia combina) ----------
  ponto: [PL_CAB + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; flat out vec4 v0, v1;
void main(){ v0 = a0; v1 = a1; vec2 p = a0.xy + vec2(gl_VertexID & 1, gl_VertexID >> 1) * a0.z; gl_Position = vec4(p.x / ${PL_W / 2}. - 1., p.y / ${PL_H / 2}. - 1., 0., 1.); }`, PL_CAB + `
uniform sampler2D distancia; uniform int le; flat in vec4 v0, v1; out vec4 cor;
void main(){ gl_FragDepth = min(1., ${PL_PERTO} / max(v0.w, 1e-6)); if (le == 1 && abs(${PL_PERTO} / max(texelFetch(distancia, ivec2(gl_FragCoord.xy), 0).r, 1e-9) - v0.w) >= v1.a) discard; cor = vec4(v1.rgb, 0.); }`],
  // ---------- desfoque de caixa, uma passada (borra()) ----------
  borra: [PL_VCHEIA, PL_CAB + `
uniform sampler2D quadro; uniform ivec2 eixo; uniform int raio; uniform float forca; out vec4 cor;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec3 s = vec3(0.); for (int i = -raio; i <= raio; i++) s += texelFetch(quadro, clamp(p + eixo * i, ivec2(0, 22), ivec2(${PL_W - 1}, ${PL_H - 23})), 0).rgb; cor = vec4(s / float(raio * 2 + 1) * forca, 0.); }`],
  // ---------- a revelacao (motor/revelar.js), com o papel e o vermelho da dor por baixo. Vai pra tela, de cabeca pra cima ----------
  revela: [PL_VCHEIA, PL_CAB + PL_DITO + `
uniform sampler2D quadro, papel; uniform float claro, corr, fator; uniform vec2 quente, dor; uniform vec3 rol; uniform int amarelo, temPapel, gira; out vec4 cor;
void main(){
  int x = int(gl_FragCoord.x), y = ${PL_H - 1} - int(gl_FragCoord.y); if (y < 22 || y >= ${PL_H - 22}) { cor = vec4(0., 0., 0., 1.); return; }
  ivec2 j = ivec2(x, y); if (gira == 1) { vec2 a = (vec2(j) - vec2(${PL_W / 2}., ${PL_H / 2}.)) * rol.z; j = clamp(ivec2(a.x * rol.x + a.y * rol.y + ${PL_W / 2}., a.y * rol.x - a.x * rol.y + ${PL_H / 2}.), ivec2(0), ivec2(${PL_W - 1}, ${PL_H - 1})); }
  vec3 c = texelFetch(quadro, j, 0).rgb; if (temPapel == 1) { vec4 k = texelFetch(papel, j, 0); if (k.a > 8.5 / 255.) c += (k.rgb * vec3(.92, .88, .86) - c) * k.a; }
  if (dor.x > 0. || dor.y > 0.) { vec2 q = vec2(float(j.x) / ${PL_W}. - .5, (float(j.y) / ${PL_H}. - .5) * 1.25); float e = dot(q, q) * 2.4, k = clamp(dor.x * (.2 + e) + dor.y * e * 1.5, 0., .66); c = vec3(c.r + (.62 - c.r) * k, c.g * (1. - k), c.b * (1. - k * .9)); }
  if (amarelo == 1 && c.r > 1.05 && c.b < .15) { cor = vec4(255., 200., 34., 255.) / 255.; return; }
  float m = dot(c, vec3(.35, .45, .2)), vx = float(x) / ${PL_W}. - .5, vy = float(y) / ${PL_H}. - .5, vg = (1. - (vx * vx * 1.5 + vy * vy * 1.3) * (1.15 + (1. - corr) * .5)) * claro; vec3 cinza = m * vec3(.84, .96, 1.34);
  c = (cinza + (c - cinza) * corr + vec3(quente, 0.)) * vg * fator; float d = (DIT[(y & 3) * 4 + (x & 3)] / 16. - .5) / 26.; vec3 v = floor((sqrt(clamp(c, 0., 1.)) + d) * 26. + .5) / 26.; cor = vec4(floor(min(v * v, 1.) * 255. + 1e-3) / 255., 1.);
}`],
};
// o resto do programa do ceu e do chao de cada lugar do palco (ceuEChao()): so entra onde nenhuma parede cobriu
const PL_LUGAR = `
out vec4 cor; void main(){ float v = (${PL_H / 2}. - gl_FragCoord.y) / ${PL_F}., dy = C.w + v * C.z, zr = C.z - v * C.w, t = dy < -1e-4 ? -cam.y / dy : 1e9, u = (gl_FragCoord.x - ${PL_W / 2}.) / ${PL_F}.;
  if (t > 0. && t < 400.) { cor = vec4(nevoa.rgb + (chao(cam.x + (u * C.x + zr * C.y) * t, cam.z + (zr * C.x - u * C.y) * t, t) - nevoa.rgb) / (1. + t * t * nevoa.a), 0.); gl_FragDepth = min(1., ${PL_PERTO} / t); }
  else { vec4 a = texelFetch(colunas, ivec2(int(gl_FragCoord.x), 0), 0); cor = vec4(ceu(a.x, dy / max(.05, abs(zr)) * a.y), 0.); gl_FragDepth = 0.; } }`;
// formato de cada fila: tamanho de cada atributo. inst: um boneco por linha (4 cantos); senao, triangulos
const PL_FILAS = {
  solido8: { prog: 'solido8', at: [3, 3, 4], max: 20000 }, chapa: { prog: 'chapa', at: [3, 2, 4, 3, 3], max: 12000 }, chapaSoma: { prog: 'chapa', at: [3, 2, 4, 3, 3], max: 1200 },
  boneco: { prog: 'boneco', at: [4, 4, 4, 4, 4, 4], inst: 1, max: 600 }, bonecoAlfa: { prog: 'boneco', at: [4, 4, 4, 4, 4, 4], inst: 1, max: 200 },
  sombra: { prog: 'sombra', at: [4, 4, 4], inst: 1, max: 200 }, bola: { prog: 'bola', at: [4, 4, 4], inst: 1, max: 100 },
  ponto: { prog: 'ponto', at: [4, 4], inst: 1, max: 400 }, pingo: { prog: 'ponto', at: [4, 4], inst: 1, max: 200 }, chuva: { prog: 'ponto', at: [4, 4], inst: 1, max: 6000 }, estrela: { prog: 'ponto', at: [4, 4], inst: 1, max: 200 },
};

function criarPlaca3d() {
  if (typeof WebGL2RenderingContext === 'undefined') return null;
  const W = PL_W, H = PL_H, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'tela3d';
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.placaDeTeste });   // sem placa de verdade, o desenho por codigo e mais rapido
  if (!gl || !(gl instanceof WebGL2RenderingContext)) return null;
  const pf = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!pf || pf.precision < 23) return null;
  let P = {}, F = {}, X = {}, fb = {}, vazio = null, perdida = false, quebrou = false, conferida = false, paralelo = null, vez = 0, filaAtual = null, nev = [0, 0, 0, 0], c8 = null, papelOk = false;
  const G = { cv, gl, usos: 0, chamadas: 0, zeradas: 0, cheio: () => [folhas.cheio(), paredes.cheio()] };
  // ---------- montar: programas (compilam sozinhos, em paralelo), texturas e quadros ----------
  function montar() {
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { quebrou = true; return; }
    paralelo = gl.getExtension('KHR_parallel_shader_compile'); P = {}; F = {}; X = {}; fb = {}; conferida = false; vez++; filaAtual = null;
    for (const n in PL_FONTES) P[n] = programa(PL_FONTES[n]);
    gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.clearDepth(0);
    X.quadro = textura(gl.RGBA16F, W, H); X.troca = textura(gl.RGBA16F, W, H); X.distancia = textura(gl.DEPTH32F_STENCIL8, W, H);
    const quadro = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, d, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) quebrou = true; return f; };
    fb.quadro = quadro(X.quadro, X.distancia); fb.tinta = quadro(X.quadro); fb.troca = quadro(X.troca);
    X.folhas = textura(gl.RGBA8, 2048, 2048); X.paredes = textura(gl.RGBA16F, 2048, 1536); X.papel = textura(gl.RGBA8, W, H); papelOk = false; folhas.zera(); paredes.zera();
    vazio = gl.createVertexArray();
    for (const n in PL_FILAS) { const f = PL_FILAS[n], v = gl.createVertexArray(), b = gl.createBuffer(), l = f.at.reduce((a, q) => a + q, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; f.at.forEach((q, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, l * 4, o * 4); if (f.inst) gl.vertexAttribDivisor(i, 1); o += q; }); F[n] = { nome: n, v, b, l, d: new Float32Array(l * f.max), n: 0, max: f.max, inst: !!f.inst, prog: f.prog }; }
    gl.bindVertexArray(null);
  }
  function programa(fontes) { const p = gl.createProgram(); fontes.forEach((f, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p); return { p, u: {} }; }
  function textura(fmt, w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  const manda = (t, x, y, w, h, fmt, tipo, d) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, fmt, tipo, d); };
  // canais: 1 = bytes (Uint8Array), 3 e 4 = Float32Array. texturaMais manda as linhas y ate y + l
  G.texturaDe = (w, h, canais, d) => { const t = textura(canais === 1 ? gl.R8 : canais === 3 ? gl.RGB32F : gl.RGBA32F, w, h); if (d) G.texturaMais(t, w, canais, d, 0, h); return t; };
  G.texturaMais = (t, w, canais, d, y, l) => manda(t, 0, y, w, l, canais === 1 ? gl.RED : canais === 3 ? gl.RGB : gl.RGBA, canais === 1 ? gl.UNSIGNED_BYTE : gl.FLOAT, d.subarray(y * w * canais, (y + l) * w * canais));
  // atlas: junta todas as folhas numa textura so, em prateleiras. A chave e o proprio vetor de pontos: folha nova (o LM arranhado) ganha lugar novo
  function atlas(nome, L, A, tipo) {
    let onde = new WeakMap(), prat = [], topo = 0;
    return { cheio: () => topo / A, zera() { onde = new WeakMap(); prat = []; topo = 0; }, de(chave, d, w, h) {
      let e = onde.get(chave); if (e) return e; let p = prat.find(q => q.h >= h && q.h <= h * 1.3 + 4 && L - q.x >= w);
      if (!p) { if (topo + h > A) { despeja(); this.zera(); G.zeradas++; if (h > A || w > L) throw new Error('folha grande demais'); } p = { y: topo, h, x: 0 }; prat.push(p); topo += h; }
      e = [p.x, p.y]; p.x += w; manda(X[nome], e[0], e[1], w, h, gl.RGBA, tipo, tipo === gl.UNSIGNED_BYTE ? new Uint8Array(d.buffer, d.byteOffset, d.length) : d); onde.set(chave, e); return e;
    } };
  }
  const folhas = atlas('folhas', 2048, 2048, gl.UNSIGNED_BYTE), paredes = atlas('paredes', 2048, 1536, gl.FLOAT);
  G.guardaParede = t => { if (!perdida && !quebrou) paredes.de(t, t.d, t.w, t.h); };   // manda antes da hora (cena9_lugar.js), pra nao pesar no primeiro quadro
  // ---------- usar ----------
  const u = (p, n) => (p.u[n] !== undefined ? p.u[n] : (p.u[n] = gl.getUniformLocation(p.p, n)));
  function usa(n) { const p = P[n]; gl.useProgram(p.p); return p; }
  const poeTex = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u(p, n), i); };
  const estado = (alvo, mistura, prof, escreve) => { gl.bindFramebuffer(gl.FRAMEBUFFER, alvo); if (mistura) { gl.enable(gl.BLEND); gl.blendFunc(mistura[0], mistura[1]); } else gl.disable(gl.BLEND); if (prof) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(prof); gl.depthMask(escreve); } else gl.disable(gl.DEPTH_TEST); };
  const ESTADO = {
    solido8: () => { const p = usa('solido8'); estado(fb.quadro, null, gl.GREATER, true); poeTex(p, 'ruidos', 0, X.ruidos8); poeTex(p, 'janelas', 1, X.janelas); gl.uniform3f(u(p, 'cam'), ...c8.cam); gl.uniform4f(u(p, 'C'), ...c8.C); gl.uniform1f(u(p, 'luz'), c8.luz); gl.uniform1f(u(p, 'T'), c8.T); gl.uniform1f(u(p, 'becoZ'), c8.becoZ); },
    chapa: () => { const p = usa('chapa'); estado(fb.quadro, null, gl.GREATER, true); poeTex(p, 'paredes', 0, X.paredes); gl.uniform4f(u(p, 'nevoa'), ...nev); },
    chapaSoma: () => { const p = usa('chapa'); estado(fb.quadro, [gl.ONE, gl.ONE], gl.GREATER, false); gl.disable(gl.STENCIL_TEST); poeTex(p, 'paredes', 0, X.paredes); gl.uniform4f(u(p, 'nevoa'), ...nev); },
    boneco: () => { const p = usa('boneco'); estado(fb.quadro, null, gl.GEQUAL, true); poeTex(p, 'folhas', 0, X.folhas); },
    bonecoAlfa: () => { const p = usa('boneco'); estado(fb.quadro, [gl.ONE, gl.ONE_MINUS_SRC_ALPHA], gl.GEQUAL, false); poeTex(p, 'folhas', 0, X.folhas); },
    sombra: () => { const p = usa('sombra'); estado(fb.tinta, [gl.ZERO, gl.SRC_COLOR]); poeTex(p, 'distancia', 0, X.distancia); },
    bola: () => { const p = usa('bola'); estado(fb.tinta, [gl.ONE, gl.ONE_MINUS_SRC_ALPHA]); poeTex(p, 'distancia', 0, X.distancia); },
    ponto: () => { const p = usa('ponto'); estado(fb.quadro, [gl.ONE, gl.ONE], gl.GREATER, false); gl.uniform1i(u(p, 'le'), 0); poeTex(p, 'distancia', 0, X.papel); },
    pingo: () => { const p = usa('ponto'); estado(fb.tinta, [gl.ONE, gl.ONE]); gl.uniform1i(u(p, 'le'), 1); poeTex(p, 'distancia', 0, X.distancia); },
    chuva: () => { const p = usa('ponto'); estado(fb.tinta, [gl.ONE, gl.ONE]); gl.uniform1i(u(p, 'le'), 0); poeTex(p, 'distancia', 0, X.papel); },
    estrela: () => { const p = usa('ponto'); estado(fb.tinta, [gl.DST_ALPHA, gl.ONE]); gl.uniform1i(u(p, 'le'), 0); poeTex(p, 'distancia', 0, X.papel); },
  };
  function despeja() {   // manda a fila de agora
    const f = filaAtual; if (!f || !f.n) return; ESTADO[f.nome](); gl.bindVertexArray(f.v); gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.bufferData(gl.ARRAY_BUFFER, f.d.subarray(0, f.n * f.l), gl.STREAM_DRAW);
    if (f.inst) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.n); else gl.drawArrays(gl.TRIANGLES, 0, f.n); f.n = 0; G.chamadas++;
  }
  function fila(n, q) { const f = F[n]; if (f !== filaAtual) { despeja(); filaAtual = f; } else if (f.n + q > f.max) despeja(); const o = f.n * f.l; f.n += q; return o; }   // onde escrever os proximos q
  G.despeja = despeja;
  const cheia = () => { gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLES, 0, 3); G.chamadas++; };
  // da pra usar agora? Enquanto os programas compilam, o desenho por codigo segura (a imagem e a mesma)
  G.pronta = () => {
    if (perdida || quebrou || gl.isContextLost()) return false; if (conferida) return true;
    for (const n in P) if (paralelo && !gl.getProgramParameter(P[n].p, paralelo.COMPLETION_STATUS_KHR)) return false;
    for (const n in P) if (!gl.getProgramParameter(P[n].p, gl.LINK_STATUS)) { if (!gl.isContextLost()) { quebrou = true; console.warn('placa 3D:', n, gl.getProgramInfoLog(P[n].p), gl.getAttachedShaders(P[n].p).map(s => gl.getShaderInfoLog(s)).join('\n')); } return false; }
    for (const n in P) conhece(P[n]); conferida = true; esquenta(); return true;
  };
  // perguntar o lugar de cada variavel faz o jogo esperar a placa. Pergunta tudo de uma vez, com a tela preta, e nao no meio da cena
  function conhece(p) { for (let i = 0, n = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(p.p, i).name.replace('[0]', ''); u(p, q); } }
  // a primeira vez que cada programa pinta tambem pesa (a placa termina de montar ele ali): pinta uma peca vazia de cada um
  function esquenta() { G.comeca(); for (const n of ['chapa', 'boneco', 'bonecoAlfa', 'sombra', 'bola', 'ponto', 'pingo', 'chuva', 'estrela']) { const o = fila(n, F[n].inst ? 1 : 3); F[n].d.fill(0, o, o + F[n].l * F[n].n); } G.borra(1, 1); G.revela({ claro: 0, cor: 1 }); }
  G.falhou = e => { quebrou = true; console.warn('placa 3D parou, segue o desenho por codigo:', e); };
  G.vez = () => vez;   // muda quando a placa volta de uma perda: o que foi guardado nela tem que ir de novo
  // liga a tela da placa no lugar da outra (as duas tem o mesmo tamanho na pagina)
  G.mostra = tela2d => { if (cv.previousSibling !== tela2d && tela2d.parentNode) tela2d.parentNode.insertBefore(cv, tela2d.nextSibling); if (cv.style.display !== 'block') cv.style.display = 'block'; if (tela2d.style.display !== 'none') tela2d.style.display = 'none'; };
  G.esconde = tela2d => { if (tela2d.style.display === 'none') { tela2d.style.display = ''; cv.style.display = 'none'; } };
  G.comeca = () => { G.chamadas = 0; G.usos++; filaAtual = null; for (const n in F) F[n].n = 0; gl.viewport(0, 0, W, H); gl.disable(gl.STENCIL_TEST); };
  // ---------- pecas da 8B ----------
  G.fundo8 = o => {   // o: o que muda no quadro, mais as tabelas fixas em o.fixo (vao uma vez)
    if (X.vez8 !== vez) {
      const f = o.fixo, r = new Float32Array(65536 * 4), c = new Uint8Array(1536 * 150 * 2); X.vez8 = vez; for (let i = 0; i < 65536; i++) { r[i * 4] = f.TF[i]; r[i * 4 + 1] = f.TP[i]; r[i * 4 + 2] = f.N1[i]; r[i * 4 + 3] = f.N3[i]; } for (let i = 0; i < 1536 * 150; i++) { c[i * 2] = f.SK[i]; c[i * 2 + 1] = f.SL[i]; }
      X.ruidos8 = G.texturaDe(256, 256, 4, r); X.patio = G.texturaDe(256, 256, 3, f.TG); X.cidade = textura(gl.RG8UI, 1536, 150); manda(X.cidade, 0, 0, 1536, 150, gl.RG_INTEGER, gl.UNSIGNED_BYTE, c);
      X.janelas = textura(gl.R8UI, 2048, 1024); janelas.clear(); X.linhas = textura(gl.RGBA32F, H, 2); X.colunas = textura(gl.RGBA32F, W, 1);
    }
    c8 = o; manda(X.linhas, 0, 0, H, 2, gl.RGBA, gl.FLOAT, o.linhas); manda(X.colunas, 0, 0, W, 1, gl.RGBA, gl.FLOAT, o.colunas);
    const p = usa('fundo8'); estado(fb.quadro, null, gl.ALWAYS, true); poeTex(p, 'linhas', 0, X.linhas); poeTex(p, 'colunas', 1, X.colunas); poeTex(p, 'ruidos', 2, X.ruidos8); poeTex(p, 'patio', 3, X.patio); poeTex(p, 'cidade', 4, X.cidade);
    gl.uniform3f(u(p, 'cam'), ...o.cam); gl.uniform2f(u(p, 'giro'), o.C[0], o.C[1]); gl.uniform1f(u(p, 'li'), o.luz); gl.uniform1f(u(p, 'neon'), o.neon); gl.uniform1f(u(p, 'T'), o.T); gl.uniform1f(u(p, 'becoZ'), o.becoZ); gl.uniform1i(u(p, 'corrida'), o.corrida ? 1 : 0);
    if (p.vezTel !== vez) { p.vezTel = vez; const t = o.fixo.TEL; gl.uniform1i(u(p, 'nTel'), t.length); gl.uniform4fv(u(p, 'telA'), t.flatMap(r => [r.x0, r.x1, r.z0, r.z1])); gl.uniform4fv(u(p, 'telB'), t.flatMap(r => [r.h, r.lx, r.lz, r.lz2])); gl.uniform3fv(u(p, 'telC'), t.flatMap(r => r.c)); }
    cheia();
  };
  // quais janelas estao acesas: o sorteio usa seno com numero grande, que cada placa arredonda de um jeito. Entao sai do codigo, uma tabela por parede
  const janelas = new Map();
  function tabelaJanelas(pos) {
    let b = janelas.get(pos); if (b !== undefined) return b; b = janelas.size % 512; janelas.set(pos, b); const d = new Uint8Array(4096);
    for (let w = 0; w < 16; w++) for (let i = 0; i < 256; i++) { const c = i + Math.round((pos * 0.37 - 30 - i) / 256) * 256, a = Math.sin(c * 12.9 + w * 78.2 + pos * 3.1) * 43758, j = a - Math.floor(a); d[w * 256 + i] = j < 0.12 ? 1 : j < 0.17 ? 2 : 0; }
    manda(X.janelas, (b % 8) * 256, (b >> 3) * 16, 256, 16, gl.RED_INTEGER, gl.UNSIGNED_BYTE, d); return b;
  }
  const v8 = (d, o, a, b, z, r, g, bl, e, t, p, q) => { d[o] = a; d[o + 1] = b; d[o + 2] = z; d[o + 3] = r; d[o + 4] = g; d[o + 5] = bl; d[o + 6] = e; d[o + 7] = t; d[o + 8] = p; d[o + 9] = q; };
  G.tri = (a, b, c, r, g, bl) => { let o = fila('solido8', 3); const d = F.solido8.d; for (const p of [a, b, c]) { v8(d, o, p[0], p[1], p[2], r, g, bl, -1, 0, 0, 0); o += 10; } };
  G.chapa8 = (tela, cam3, eixo, pos, r, g, b, tex, e) => {   // o contorno ja cortado: na tela e na camera
    const t = tex === 1 ? 1 + tabelaJanelas(pos) : tex ? -2 : 0, n = tela.length; let o = fila('solido8', (n - 2) * 3); const d = F.solido8.d;
    for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) { v8(d, o, tela[k][0], tela[k][1], cam3[k][2], r, g, b, eixo, t, pos, e ? 1 : 0); o += 10; }
  };
  // ---------- pecas do palco ----------
  G.nevoa = n => { if (n[0] !== nev[0] || n[1] !== nev[1] || n[2] !== nev[2] || n[3] !== nev[3]) { despeja(); nev = [n[0], n[1], n[2], n[3]]; } };
  G.limpaPalco = () => { estado(fb.quadro, null, gl.ALWAYS, true); gl.stencilMask(255); gl.clearStencil(0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); };
  G.chapa = (pts, tex, ru, rv, m, marcas) => {   // pts: [x, y na tela, distancia, u, v]. tex: cor [r, g, b] ou textura
    const cor = Array.isArray(tex), n = pts.length, e = cor ? null : paredes.de(tex, tex.d, tex.w, tex.h), nome = marcas & 4 ? 'chapaSoma' : 'chapa', mr = cor ? tex[0] * m[0] : m[0], mg = cor ? tex[1] * m[1] : m[1], mb = cor ? tex[2] * m[2] : m[2]; let o = fila(nome, (n - 2) * 3); const d = F[nome].d;
    for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) { const p = pts[k]; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = p[3]; d[o + 4] = p[4]; if (cor) d[o + 5] = d[o + 6] = d[o + 7] = d[o + 8] = 0; else { d[o + 5] = e[0]; d[o + 6] = e[1]; d[o + 7] = tex.w; d[o + 8] = tex.h; } d[o + 9] = mr; d[o + 10] = mg; d[o + 11] = mb; d[o + 12] = ru; d[o + 13] = rv; d[o + 14] = marcas; o += 15; }
  };
  // ceu e chao do lugar: L.placa = {glsl: as funcoes chao(X, Q, t) e ceu(az, el), texturas(): {nome: [w, h, canais, dados]}, valores(): {nome: numero ou lista}}
  // lugarPronto(L): manda o programa e as texturas dele (uma vez) e diz se ja da pra usar. Um quarto de textura por chamada, pra nao pesar: da pra ir chamando antes da cena
  G.lugarPronto = L => {
    const D = L.placa; if (!D) return false;
    if (D.vez !== vez) {
      const T = D.texturas(), nomes = Object.keys(T); D.vez = vez; D.conferido = false; D.tex = {}; D.falta = []; for (const n of nomes) { const [w, h, k, d] = T[n], y1 = Math.ceil(h / 4); for (let y = 0; y < h; y += y1) D.falta.push([n, w, h, k, d, y, Math.min(y1, h - y)]); } D.col = new Float32Array(W * 4); D.texCol = textura(gl.RGBA32F, W, 1);
      D.p = programa([PL_VCHEIA, PL_CAB + 'uniform sampler2D colunas; uniform vec4 nevoa, C; uniform vec3 cam;' + nomes.map(n => 'uniform sampler2D ' + n + ';').join('') + D.glsl + PL_LUGAR]);
    }
    if (D.falta.length) { const [n, w, h, k, d, y, l] = D.falta.shift(); if (!y) D.tex[n] = G.texturaDe(w, h, k); G.texturaMais(D.tex[n], w, k, d, y, l); if (D.falta.length) return false; }
    if (!D.conferido) { if (paralelo && !gl.getProgramParameter(D.p.p, paralelo.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(D.p.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return false; throw new Error('fundo do lugar: ' + gl.getAttachedShaders(D.p.p).map(q => gl.getShaderInfoLog(q)).join('\n')); } conhece(D.p); D.conferido = true; }
    return true;
  };
  G.fundoDoLugar = (L, cam, C, AT, CO) => {
    despeja(); filaAtual = null; const D = L.placa, p = D.p; for (let x = 0; x < W; x++) { D.col[x * 4] = C.a + AT[x]; D.col[x * 4 + 1] = CO[x]; } manda(D.texCol, 0, 0, W, 1, gl.RGBA, gl.FLOAT, D.col);
    gl.useProgram(p.p); estado(fb.quadro, null, gl.ALWAYS, true); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); poeTex(p, 'colunas', 0, D.texCol); let i = 1; for (const n in D.tex) poeTex(p, n, i++, D.tex[n]);
    gl.uniform4f(u(p, 'nevoa'), ...nev); gl.uniform4f(u(p, 'C'), C.c, C.s, C.cp, C.sp); gl.uniform3f(u(p, 'cam'), cam.x, cam.y, cam.z); const V = D.valores(); for (const n in V) { const v = V[n]; if (typeof v === 'number') gl.uniform1f(u(p, n), v); else gl['uniform' + v.length + 'f'](u(p, n), ...v); }
    cheia(); gl.disable(gl.STENCIL_TEST);
  };
  // ---------- pecas dos dois ----------
  // d: os pontos da folha (RGBA), w e h: a folha inteira
  G.boneco = (d, w, h, fr, fw, x0, y0, esc, dz, corta, mul, soma, al, marcas, borda, vento, fase, limite, fraco) => {
    const e = folhas.de(d, d, w, h), nome = al < 1 ? 'bonecoAlfa' : 'boneco', o = fila(nome, 1), q = F[nome].d;
    q[o] = x0; q[o + 1] = y0; q[o + 2] = esc; q[o + 3] = dz; q[o + 4] = e[0] + fr; q[o + 5] = e[1]; q[o + 6] = fw; q[o + 7] = corta; q[o + 8] = mul[0]; q[o + 9] = mul[1]; q[o + 10] = mul[2]; q[o + 11] = al; q[o + 12] = soma[0]; q[o + 13] = soma[1]; q[o + 14] = soma[2]; q[o + 15] = vento; q[o + 16] = borda[0]; q[o + 17] = borda[1]; q[o + 18] = borda[2]; q[o + 19] = marcas; q[o + 20] = fase; q[o + 21] = limite; q[o + 22] = fraco; q[o + 23] = h;
  };
  G.sombra = (x, y, w, h, d, folga, r, g, b, beira) => { const o = fila('sombra', 1), q = F.sombra.d; q[o] = x; q[o + 1] = y; q[o + 2] = w; q[o + 3] = h; q[o + 4] = d; q[o + 5] = folga; q[o + 6] = beira; q[o + 7] = 0; q[o + 8] = r; q[o + 9] = g; q[o + 10] = b; q[o + 11] = 0; };   // beira: quanto da sombra fica na borda (1 = igual ao meio)
  G.bola = (tipo, x, y, rx, ry, cor, f, some, l0, l1) => { const o = fila('bola', 1), q = F.bola.d; q[o] = x; q[o + 1] = y; q[o + 2] = rx; q[o + 3] = ry; q[o + 4] = cor[0]; q[o + 5] = cor[1]; q[o + 6] = cor[2]; q[o + 7] = f; q[o + 8] = tipo; q[o + 9] = some || -1; q[o + 10] = l0 || 0; q[o + 11] = l1 || H; };
  G.ponto = (nome, x, y, tam, d, r, g, b, folga) => { const o = fila(nome, 1), q = F[nome].d; q[o] = x; q[o + 1] = y; q[o + 2] = tam; q[o + 3] = d; q[o + 4] = r; q[o + 5] = g; q[o + 6] = b; q[o + 7] = folga || 0; };
  G.borra = (raio, forca) => { despeja(); filaAtual = null; const p = usa('borra'); gl.uniform1i(u(p, 'raio'), raio); gl.uniform1f(u(p, 'forca'), 1); estado(fb.troca, null); poeTex(p, 'quadro', 0, X.quadro); gl.uniform2i(u(p, 'eixo'), 1, 0); cheia(); estado(fb.tinta, null); poeTex(p, 'quadro', 0, X.troca); gl.uniform2i(u(p, 'eixo'), 0, 1); gl.uniform1f(u(p, 'forca'), forca); cheia(); };
  // o: o mesmo de revelar() (motor/revelar.js), mais papel (canvas 480x270 por cima) e dor [agora, sempre] da 8B
  G.revela = o => {
    despeja(); filaAtual = null; if (o.papel) { gl.bindTexture(gl.TEXTURE_2D, X.papel); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, o.papel); }
    const p = usa('revela'), rol = o.rol || 0, q = o.quente || 0; estado(null, null); poeTex(p, 'quadro', 0, X.quadro); poeTex(p, 'papel', 1, X.papel); gl.uniform1i(u(p, 'temPapel'), o.papel ? 1 : 0);
    gl.uniform1f(u(p, 'claro'), o.claro); gl.uniform1f(u(p, 'corr'), o.cor); gl.uniform1f(u(p, 'fator'), o.fator || 1); gl.uniform2f(u(p, 'quente'), q * 0.05, q * 0.022); gl.uniform2f(u(p, 'dor'), ...(o.dor || [0, 0])); gl.uniform1i(u(p, 'amarelo'), o.amarelo ? 1 : 0);
    gl.uniform1i(u(p, 'gira'), rol ? 1 : 0); gl.uniform3f(u(p, 'rol'), Math.cos(rol), Math.sin(rol), 1 / (1 + Math.abs(rol) * 0.62)); cheia();
  };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); perdida = true; });
  cv.addEventListener('webglcontextrestored', () => { perdida = false; quebrou = false; montar(); });
  montar(); return quebrou ? null : G;
}
