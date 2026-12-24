# Onibus da Cena 1 montado em 3D (visto de lado, parede da frente cortada) e renderizado pra virar pixel art.
# Medidas em pixels do jogo (dados/cenas.json -> onibus): por dentro 330 x 84, porta 42-74, catraca 88, bancos 118..298.
# Rodar: venv bpy  onibus_blender.py SAIDA_DIR   -> fundo_cor/fundo_id, frente_cor/frente_id (4x) + meta.json
import bpy, math, sys, os, json
from mathutils import Vector
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
S = 4
L, HC = 330, 84              # comprimento e altura por dentro
PORTA = (42, 74); CATRACA = 88; BANCOS = [118, 154, 190, 226, 262, 298]
PROF = 64                    # profundidade do chao (corredor no meio)
PITCH = 11                   # camera um pouco de cima
MX, TOPO, BAIXO = 14, 14, 40 # margens da imagem (px)
W = L + 2*MX
def srgb2lin(c):
    c = c/255.0; return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def col(rgb): return tuple(srgb2lin(v) for v in rgb) + (1.0,)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01
sc.render.film_transparent = True
sc.render.dither_intensity = 0.0   # sem ruido de dither (estragava as cores de ID)
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.world = bpy.data.worlds.new('w')

# ---------- camera ortografica: 1 unidade = 1 px ----------
p = math.radians(PITCH)
# altura projetada: parede (HC+8 de teto) * cos + profundidade * sin + saia embaixo
alt_proj = (HC + 10)*math.cos(p) + PROF*math.sin(p) + 8 + 34
H = int(math.ceil(alt_proj + TOPO + BAIXO - 30))
sc.render.resolution_x = W*S; sc.render.resolution_y = H*S
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = max(W, H)
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.rotation_euler = (math.radians(90) - p, 0, 0)
fwd = Vector((0, math.cos(p), -math.sin(p)))
# centro da imagem: no meio do onibus, altura escolhida pro chao do corredor ficar a ~BAIXO px do pe da imagem
alvo = Vector((L/2, PROF/2, 22))
cam.location = alvo - fwd*600

LUZ = Vector((-0.35, -0.55, 0.76)).normalized()   # luz de cima, do lado da camera, vindo da frente do onibus
def mat_toon(nome, cores):     # cores = (claro, base, sombra)
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = LUZ
    g1 = nt.nodes.new('ShaderNodeMath'); g1.operation = 'GREATER_THAN'; g1.inputs[1].default_value = 0.62
    g2 = nt.nodes.new('ShaderNodeMath'); g2.operation = 'GREATER_THAN'; g2.inputs[1].default_value = 0.12
    m1 = nt.nodes.new('ShaderNodeMix'); m1.data_type = 'RGBA'
    m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'
    claro, base, sombra = [col(hexc(c)) for c in cores]
    m2.inputs[6].default_value = sombra; m2.inputs[7].default_value = base
    m1.inputs[7].default_value = claro
    nt.links.new(geo.outputs['Normal'], dot.inputs[0])
    nt.links.new(dot.outputs['Value'], g1.inputs[0]); nt.links.new(dot.outputs['Value'], g2.inputs[0])
    nt.links.new(g2.outputs[0], m2.inputs[0]); nt.links.new(m2.outputs[2], m1.inputs[6])
    nt.links.new(g1.outputs[0], m1.inputs[0]); nt.links.new(m1.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    return m
def mat_flat(nome, rgb):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = col(rgb); nt.links.new(em.outputs[0], out.inputs[0]); return m

# paleta: as mesmas cores do onibus provisorio do jogo (cenarios.js), com um claro e uma sombra
MAT = {
 'lataria':  mat_toon('lataria',  ('#f0c84a', '#d9a830', '#a87a22')),
 'teto':     mat_toon('teto',     ('#d9a830', '#c9962a', '#8a6a1e')),
 'parede':   mat_toon('parede',   ('#ddd2ba', '#cbbfa6', '#a8987a')),
 'rodape':   mat_toon('rodape',   ('#b8a888', '#a8987a', '#8a7a5e')),
 'chao':     mat_toon('chao',     ('#5a5652', '#4a4642', '#3a3632')),
 'banco':    mat_toon('banco',    ('#5a7aa0', '#3f5a7a', '#2f3f55')),
 'metal':    mat_toon('metal',    ('#e0e4e8', '#c3c8ce', '#8a8f96')),
 'escuro':   mat_toon('escuro',   ('#4a4440', '#3a3530', '#2a2420')),
 'catraca':  mat_toon('catraca',  ('#8a9099', '#6d737c', '#3e4148')),
 'pneu':     mat_toon('pneu',     ('#2e2824', '#1b1714', '#120f0d')),
 'aro':      mat_toon('aro',      ('#8a9099', '#6d737c', '#3a3d42')),
 'degrau':   mat_toon('degrau',   ('#6a6560', '#5a5550', '#3a3632')),
 'faixa':    mat_flat('faixa', hexc('#e0c040')),
 'luz':      mat_flat('luz', hexc('#7cf07c')),
}
partes = []     # (obj, camada, mat)
def caixa(nome, x0, x1, y0, y1, z0, z1, mat, camada='fundo'):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object; o.name = nome
    o.location = ((x0+x1)/2, (y0+y1)/2, (z0+z1)/2); o.scale = (x1-x0, y1-y0, z1-z0)
    o.data.materials.append(MAT[mat]); partes.append((o, camada, mat)); return o
def cilindro(nome, x, y, z, r, comp, mat, camada='fundo', eixo='y', v=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=comp)
    o = bpy.context.active_object; o.name = nome; o.location = (x, y, z)
    if eixo == 'y': o.rotation_euler = (math.radians(90), 0, 0)
    elif eixo == 'x': o.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(MAT[mat]); partes.append((o, camada, mat)); return o

FUNDO_Y = PROF            # parede do fundo comeca aqui
# ---------- chao (com o buraco da escada da porta, do lado de ca) ----------
ESC = 26                  # quanto o vao da escada entra no chao
caixa('chao_a', 0, PORTA[0], 0, PROF, -8, 0, 'chao')
caixa('chao_b', PORTA[1], L, 0, PROF, -8, 0, 'chao')
caixa('chao_porta', PORTA[0], PORTA[1], ESC, PROF, -8, 0, 'chao')
for k, x in enumerate(range(80, L-4, 8)):      # frisos do piso so no corredor
    caixa(f'friso{k}', x, x+4, 6, 24, 0, 0.4, 'escuro')
# escada: dois degraus descendo pro lado de ca, com faixa amarela na quina
for i, (z, y1) in enumerate(((-9, ESC), (-18, ESC*0.55))):
    caixa(f'degrau{i}', PORTA[0], PORTA[1], 0, y1, z-3, z, 'degrau')
    caixa(f'faixa{i}', PORTA[0], PORTA[1], 0, 1.2, z-0.6, z+0.4, 'faixa')
caixa('faixa_chao', PORTA[0], PORTA[1], ESC-1.2, ESC, -0.6, 0.4, 'faixa')
caixa('espelho0', PORTA[0], PORTA[1], ESC-0.5, ESC, -9, 0, 'degrau')          # espelhos dos degraus (fecha o vao)
caixa('espelho1', PORTA[0], PORTA[1], ESC*0.55, ESC, -21, -9, 'degrau')
caixa('poco', PORTA[0], PORTA[1], 2, ESC, -34, -21, 'escuro')
# ---------- parede do fundo com janelas vazadas (a paisagem do jogo aparece atras) ----------
JZ0, JZ1 = HC-8-30, HC-8      # janela: 30 de altura, 8 abaixo do teto
janelas = [x0 for x0 in range(84, L-4-30+1, 36)]
caixa('parede_baixo', 0, L, FUNDO_Y, FUNDO_Y+4, 0, JZ0, 'parede')
caixa('rodape', 0, L, FUNDO_Y-0.5, FUNDO_Y+0.5, 0, 30, 'rodape')
caixa('parede_cima', 0, L, FUNDO_Y, FUNDO_Y+4, JZ1, HC, 'parede')
xs = [0] + sum([[x0, x0+30] for x0 in janelas], []) + [L]
for k in range(0, len(xs), 2):
    a, b = xs[k], xs[k+1]
    if b - a > 0.1: caixa(f'pilar{k}', a, b, FUNDO_Y, FUNDO_Y+4, JZ0, JZ1, 'parede')
for k, x0 in enumerate(janelas):               # moldura escura das janelas
    caixa(f'mold_b{k}', x0-2, x0+32, FUNDO_Y-1.5, FUNDO_Y, JZ0-2, JZ0, 'escuro')
    caixa(f'mold_t{k}', x0-2, x0+32, FUNDO_Y-1.5, FUNDO_Y, JZ1, JZ1+2, 'escuro')
    caixa(f'mold_l{k}', x0-2, x0, FUNDO_Y-1.5, FUNDO_Y, JZ0, JZ1, 'escuro')
    caixa(f'mold_r{k}', x0+30, x0+32, FUNDO_Y-1.5, FUNDO_Y, JZ0, JZ1, 'escuro')
    caixa(f'mold_m{k}', x0+14, x0+16, FUNDO_Y-1.0, FUNDO_Y, JZ0, JZ1, 'escuro')   # divisao da janela
# porta do outro lado? nao: a porta do jogo e um vao no chao com escada; a parede atras dela mostra a rua
caixa('teto', -6, L+6, FUNDO_Y-10, FUNDO_Y+6, HC, HC+8, 'teto')
caixa('teto_borda', 0, L, FUNDO_Y-10.5, FUNDO_Y-10, HC-2, HC, 'parede')
# ---------- frente: para-brisa, painel, volante, banco do motorista ----------
PB0, PB1 = 34, HC-4                         # para-brisa vazado (a paisagem aparece)
caixa('frente_b', -6, 0, 0, FUNDO_Y+6, -8, PB0, 'lataria')
caixa('frente_t', -6, 0, 0, FUNDO_Y+6, PB1, HC+8, 'lataria')
caixa('frente_l', -6, 0, FUNDO_Y-4, FUNDO_Y+6, PB0, PB1, 'lataria')
caixa('pb_mold_b', -1, 0.5, 0, FUNDO_Y-4, PB0-1.5, PB0, 'escuro')
caixa('pb_mold_t', -1, 0.5, 0, FUNDO_Y-4, PB1, PB1+1.5, 'escuro')
caixa('retrovisor', 4, 9, 30, 36, HC-12, HC-9, 'escuro')
caixa('painel', 0, 16, 6, FUNDO_Y-6, 0, 30, 'escuro')
caixa('painel_topo', 0, 17, 6, FUNDO_Y-6, 30, 32, 'catraca')
cilindro('volante', 21, 30, 24, 6, 1.6, 'escuro', eixo='x')
cilindro('coluna', 19, 30, 18, 1.2, 10, 'escuro', eixo='z')
caixa('banco_mot_ass', 26, 40, 22, 40, 12, 17, 'banco')
caixa('banco_mot_enc', 36, 41, 22, 40, 14, 40, 'banco')
caixa('banco_mot_pe', 31, 35, 28, 34, 0, 12, 'escuro')
# ---------- catraca ----------
caixa('catraca_pe', CATRACA-2, CATRACA+3, 30, 36, 0, 34, 'catraca')
caixa('catraca_caixa', CATRACA-4, CATRACA+5, 28, 38, 33, 40, 'catraca')
caixa('catraca_luz', CATRACA-2, CATRACA+1, 27.5, 28, 36, 38, 'luz')
caixa('catraca_braco', CATRACA-1, CATRACA+2, 14, 33, 25, 27, 'metal')
# ---------- cano de segurar e alcas ----------
cilindro('cano', (76+L)/2, 16, HC-6, 1.1, L-80, 'metal', eixo='x', v=16)
for k, x in enumerate(range(90, L-6, 22)):
    cilindro(f'alca_fio{k}', x, 16, HC-9, 0.5, 6, 'metal', eixo='z', v=8)
    bpy.ops.mesh.primitive_torus_add(major_radius=2.2, minor_radius=0.7, major_segments=16, minor_segments=8)
    o = bpy.context.active_object; o.location = (x, 16, HC-14); o.rotation_euler = (math.radians(90), 0, 0)
    o.data.materials.append(MAT['metal']); partes.append((o, 'fundo', 'metal'))
cilindro('cano_porta', PORTA[1]+1, 4, HC/2, 1.0, HC, 'metal', eixo='z', v=12)
# ---------- bancos: fileira do fundo (atras de quem anda) e fileira de ca (na frente) ----------
# cada fileira = banco da janela + banco do corredor, encostados na parede do fundo; o corredor fica livre na frente.
# o assento do banco do corredor vai na camada da frente (cobre as pernas de quem senta, como no jogo hoje)
def banco(nome, b, y0, y1, cam_ass):
    caixa(nome+'_ass', b-12, b+8, y0, y1, 11, 16, 'banco', cam_ass)
    caixa(nome+'_enc', b+6, b+11, y0+0.5, y1-0.5, 13, 36, 'banco')
    caixa(nome+'_topo', b+5, b+12, y0+0.5, y1-0.5, 35, 37, 'banco')
    caixa(nome+'_pe', b-4, b, (y0+y1)/2-2, (y0+y1)/2+2, 0, 11, 'escuro')
    cilindro(nome+'_pega', b+8.5, (y0+y1)/2, 38, 1.0, (y1-y0)*0.6, 'metal', eixo='y', v=10)
for k, b in enumerate(BANCOS):
    banco(f'bj{k}', b, FUNDO_Y-18, FUNDO_Y-1, 'fundo')
    banco(f'bc{k}', b, FUNDO_Y-35, FUNDO_Y-18, 'assentos')
# ---------- lataria de ca embaixo do chao: saia amarela, faixa, rodas ----------
SAIA = 26
def saia(nome, x0, x1):
    caixa(nome, x0, x1, -3, 0, -8-SAIA, -8, 'lataria', 'frente')
    caixa(nome+'_f', x0, x1, -3.4, -3, -8-14, -8-11, 'escuro', 'frente')
saia('saia_a', -6, PORTA[0]); saia('saia_b', PORTA[1], L+6)
caixa('lat_atras', L, L+6, 0, FUNDO_Y+6, -8-SAIA, HC+8, 'lataria')
caixa('lat_frente_baixo', -6, 0, 0, FUNDO_Y+6, -8-SAIA, -8, 'lataria')
for k, rx in enumerate((22, L-60)):
    RR = 17; rz = -8-SAIA+RR-5                     # roda maior (antes r 12 ficava minuscula)
    cilindro(f'caixa_roda{k}', rx, -3.1, rz+1, RR+2.5, 0.4, 'escuro', 'frente', v=40)
    cilindro(f'pneu{k}', rx, -6, rz, RR, 6, 'pneu', 'frente', v=40)
    cilindro(f'aro{k}', rx, -9.2, rz, 7.5, 1, 'aro', 'frente')
    cilindro(f'cubo{k}', rx, -9.8, rz, 2.5, 0.6, 'escuro', 'frente', v=16)
    caixa(f'paralama{k}', rx-RR-4, rx+RR+5, -4.5, 0, rz+RR+2.5, rz+RR+5, 'teto', 'frente')

# ---------- render ----------
idmat = {}
def mat_id(i):
    if i not in idmat: v = i + 1; idmat[i] = mat_flat(f'id{i}', (v % 256, (v // 256) % 256, 77))
    return idmat[i]
from bpy_extras.object_utils import world_to_camera_view
def proj(pt):
    v = world_to_camera_view(sc, cam, Vector(pt)); return (v.x*W, (1-v.y)*H)
def render(camada, ids):
    for i, (o, c, m) in enumerate(partes):
        o.hide_render = (c != camada)
        o.data.materials[0] = mat_id(i) if ids else MAT[m]
    sc.render.filepath = f'{OUT}/{camada}_{"id" if ids else "cor"}.png'
    bpy.ops.render.render(write_still=True)
for camada in ('fundo', 'assentos', 'frente'):
    render(camada, False); render(camada, True)
meta = dict(W=W, H=H, L=L, ox=proj((0, 0, 0))[0],
            chao_corredor=proj((0, 14, 0))[1], chao_ca=proj((0, 0, 0))[1], chao_fundo=proj((0, FUNDO_Y, 0))[1],
            janelas=[[proj((x0, FUNDO_Y, JZ1)), proj((x0+30, FUNDO_Y, JZ0))] for x0 in janelas],
            bancos=BANCOS, porta=PORTA, catraca=CATRACA)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
print('feito', W, H)
