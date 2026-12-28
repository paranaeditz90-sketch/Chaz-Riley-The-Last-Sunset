# Onibus da Cena 1 visto DE FORA, pequeno, chegando e freando (frente pra esquerda).
# Renderiza cada quadro (giro das rodas, mergulho do nariz na freada, porta abrindo) a 4x, cor + id.
# Rodar: venv bpy onibus_fora_blender.py SAIDA_DIR  (le SAIDA_DIR/linha_tempo.json)
import bpy, math, sys, os, json
from mathutils import Vector
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
TL = json.load(open(f'{OUT}/linha_tempo.json'))
S = 4
L, AC, PR = 124, 50, 36       # comprimento, altura da caixa, largura (fundo)
CHAO = 7                       # vao livre embaixo
RR, RX = 10, (24, 100)         # raio e x das rodas (frente na esquerda)
PITCH = 7
W, H = 150, 84
def srgb2lin(c):
    c = c/255.0; return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def col(rgb): return tuple(srgb2lin(v) for v in rgb) + (1.0,)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01
sc.render.film_transparent = True; sc.render.dither_intensity = 0.0
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.world = bpy.data.worlds.new('w')
sc.render.resolution_x = W*S; sc.render.resolution_y = H*S
p = math.radians(PITCH)
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = W
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.rotation_euler = (math.radians(90) - p, 0, 0)
fwd = Vector((0, math.cos(p), -math.sin(p)))
alvo = Vector((L/2, PR/2, 30)); cam.location = alvo - fwd*500

LUZ = Vector((0.45, -0.55, 0.70)).normalized()   # sol baixo vindo de tras/direita
def mat_toon(nome, cores, t1=0.62, t2=0.12):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = LUZ
    g1 = nt.nodes.new('ShaderNodeMath'); g1.operation = 'GREATER_THAN'; g1.inputs[1].default_value = t1
    g2 = nt.nodes.new('ShaderNodeMath'); g2.operation = 'GREATER_THAN'; g2.inputs[1].default_value = t2
    m1 = nt.nodes.new('ShaderNodeMix'); m1.data_type = 'RGBA'; m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'
    claro, base, sombra = [col(hexc(c)) for c in cores]
    m2.inputs[6].default_value = sombra; m2.inputs[7].default_value = base; m1.inputs[7].default_value = claro
    nt.links.new(geo.outputs['Normal'], dot.inputs[0])
    nt.links.new(dot.outputs['Value'], g1.inputs[0]); nt.links.new(dot.outputs['Value'], g2.inputs[0])
    nt.links.new(g2.outputs[0], m2.inputs[0]); nt.links.new(m2.outputs[2], m1.inputs[6])
    nt.links.new(g1.outputs[0], m1.inputs[0]); nt.links.new(m1.outputs[2], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
    return m
def mat_flat(nome, rgb):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = col(rgb); nt.links.new(em.outputs[0], out.inputs[0]); return m
MAT = {
 'lataria': mat_toon('lataria', ('#f6d258', '#d9a830', '#a87a22'), 0.55, 0.05),
 'teto':    mat_toon('teto', ('#e6b83a', '#c9962a', '#8a6a1e')),
 'faixa':   mat_toon('faixa', ('#6a4a2a', '#4a3424', '#33241a')),
 'vidro':   mat_toon('vidro', ('#b06a7a', '#3a2a48', '#2b2350'), 0.85, 0.05),
 'escuro':  mat_toon('escuro', ('#4a4440', '#3a3530', '#2a2420')),
 'pneu':    mat_toon('pneu', ('#3a332e', '#1b1714', '#120f0d')),
 'aro':     mat_toon('aro', ('#c3c8ce', '#8a9099', '#5a5f66')),
 'farol':   mat_flat('farol', hexc('#fff3c8')),
 'lanterna':mat_flat('lanterna', hexc('#e0402a')),
 'letreiro':mat_flat('letreiro', hexc('#ffb030')),
 'dentro':  mat_flat('dentro', hexc('#2a2420')),
}
partes = []
def add(o, mat, pai=None):
    o.data.materials.append(MAT[mat]); partes.append((o, mat))
    if pai: o.parent = pai
    return o
def caixa(nome, x0, x1, y0, y1, z0, z1, mat, pai=None, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.name = nome
    o.location = ((x0+x1)/2, (y0+y1)/2, (z0+z1)/2); o.scale = (x1-x0, y1-y0, z1-z0)
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3   # chanfro facetado (sombra em degraus, bom pra pixel)
    return add(o, mat, pai)
def cilindro(nome, x, y, z, r, comp, mat, pai=None, v=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=comp)
    o = bpy.context.active_object; o.name = nome; o.location = (x, y, z); o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth(); return add(o, mat, pai)

# o corpo todo pendurado num "pivo" no eixo de tras: girar o pivo = mergulho do nariz na freada
piv = bpy.data.objects.new('pivo', None); sc.collection.objects.link(piv); piv.location = (RX[1], PR/2, CHAO+RR*0.6)
def C(nome, *a, **k): return caixa(nome, *a, pai=piv, **k)
Z0, Z1 = CHAO + 4, CHAO + 4 + AC
corpo = C('caixa', 0, L, 0, PR, Z0, Z1, 'lataria', bevel=5)
RZ = RR                                   # centro das rodas
for k, rx in enumerate(RX):               # arco da roda recortado na lataria
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=RR+2.2, depth=PR+6, location=(rx, PR/2, RZ+1), rotation=(math.radians(90), 0, 0))
    cut = bpy.context.active_object; cut.hide_render = True; cut.hide_viewport = True
    bo = corpo.modifiers.new(f'arco{k}', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cut
C('teto', 3, L-3, 3, PR-3, Z1-1, Z1+2.5, 'teto', bevel=2.5)
C('ar_cond', L*0.45, L*0.72, 8, PR-8, Z1+2, Z1+5, 'teto', bevel=1.5)
C('faixa', 1.2, L-1.2, -0.4, 1, Z0+10, Z0+13, 'faixa')
C('saia', 4, L-4, 3, PR-3, CHAO+2, Z0+1, 'escuro')
# janelas do lado (vidro escuro com reflexo do por do sol), depois da porta
JZ0, JZ1 = Z0+22, Z1-6
C('vidro_lado', 56, L-6, -0.3, 1, JZ0, JZ1, 'vidro')
for k, x in enumerate(range(56, L-5, 13)):
    C(f'coluna{k}', x-1, x+1, -0.6, 1, JZ0-0.5, JZ1+0.5, 'escuro')
C('moldura_b', 55, L-5, -0.6, 1, JZ0-1.5, JZ0, 'escuro'); C('moldura_t', 55, L-5, -0.6, 1, JZ1, JZ1+1.5, 'escuro')
# vidro do motorista e para-brisa (a frente arredondada aparece de leve)
C('vidro_mot', 6, 35, -0.3, 1, JZ0, JZ1, 'vidro'); C('mold_mot', 5, 36, -0.6, 1, JZ1, JZ1+1.5, 'escuro')
C('parabrisa', -0.4, 1, 4, PR-4, JZ0-4, JZ1+1, 'vidro')
# porta (2 folhas) logo atras da roda da frente
PX0, PX1 = 39, 53
C('vao_porta', PX0, PX1, -0.3, 0.3, CHAO+1, Z1-5, 'dentro')
C('degrau_porta', PX0+1, PX1-1, -0.4, -0.3, CHAO+5, CHAO+6, 'aro')
folhas = [C('folha_a', PX0, (PX0+PX1)/2, -0.8, -0.5, CHAO+2, Z1-6, 'vidro'),
          C('folha_b', (PX0+PX1)/2, PX1, -0.8, -0.5, CHAO+2, Z1-6, 'vidro')]
C('mold_porta', PX0-1, PX1+1, -1.0, 0.4, Z1-6, Z1-4.5, 'escuro')
# letreiro, farois, lanternas, para-choques, retrovisor
C('letreiro_frente', -0.5, 1, 6, PR-6, Z1-5, Z1-1.5, 'letreiro')
C('letreiro_lado', 8, 28, -0.5, 1, Z1-5, Z1-1.5, 'letreiro')
C('farol', -0.6, 2, 2, 7, Z0+3, Z0+7, 'farol')
C('lanterna', L-2, L+0.6, 2, 6, Z0+3, Z0+9, 'lanterna')
C('parachoque_f', -1.5, 3, 0, PR, CHAO+1, Z0+2.5, 'escuro', bevel=1)
C('parachoque_t', L-3, L+1.5, 0, PR, CHAO+1, Z0+2.5, 'escuro', bevel=1)
C('retrovisor_haste', -3, 0, 1, 2, JZ1-2, JZ1, 'escuro'); C('retrovisor', -4.5, -2.5, 0, 3, JZ1-9, JZ1-1, 'escuro', bevel=0.6)
# caixas das rodas (arco escuro) presas no corpo
for k, rx in enumerate(RX):     # fundo escuro da caixa de roda (tampa o buraco do arco)
    cilindro(f'poco{k}', rx, 9, RZ+1, RR+2.4, 2, 'escuro', pai=piv, v=40)
# rodas (nao mergulham, so giram)
rodas = []
for k, rx in enumerate(RX):
    rz = RZ
    pneu = cilindro(f'pneu{k}', rx, 4, rz, RR, 7, 'pneu', v=48)
    aro = cilindro(f'aro{k}', rx, 0.2, rz, RR*0.5, 1, 'aro', v=24)
    cubo = cilindro(f'cubo{k}', rx, -0.5, rz, 1.6, 0.6, 'escuro', v=12)
    giro = bpy.data.objects.new(f'giro{k}', None); sc.collection.objects.link(giro); giro.location = (rx, 0, rz)
    for j in range(5):   # parafusos: mostram o giro
        a = j*2*math.pi/5
        b = cilindro(f'paraf{k}{j}', rx + math.cos(a)*RR*0.32, -0.6, rz + math.sin(a)*RR*0.32, 0.9, 0.5, 'escuro', v=8)
        b.parent = giro; b.matrix_parent_inverse = giro.matrix_world.inverted()
    rodas.append(giro)
for o, m in partes:
    if o.parent == piv: o.matrix_parent_inverse = piv.matrix_world.inverted()
# a parte de baixo do corpo comeca acima das rodas: o pivo fica no eixo de tras
idmat = {}
def mat_id(i):
    if i not in idmat: v = (i + 1) * 3; idmat[i] = mat_flat(f'id{i}', (v % 256, (v // 256) % 256, 77))
    return idmat[i]
from bpy_extras.object_utils import world_to_camera_view
def proj(pt):
    v = world_to_camera_view(sc, cam, Vector(pt)); return (v.x*W, (1-v.y)*H)
base_f = [(f.location.x, f.scale.x) for f in folhas]
P0 = piv.location.copy()
for q in TL['quadros']:
    # freada em pixel: em vez de girar (fica serrilhado), a caixa escorrega pra frente e abaixa em px inteiros
    f = q['mergulho']/1.8
    piv.location = (P0.x - round(2*f), P0.y, P0.z - round(1.5*f))
    for g in rodas: g.rotation_euler = (0, q['giro'], 0)
    ab = q['porta']                                             # 0 fechada .. 1 aberta: folhas encolhem pros lados
    for f, (x, sx), lado in zip(folhas, base_f, (-1, 1)):
        f.scale.x = sx * (1 - 0.85*ab); f.location.x = x + lado * sx * 0.85*ab/2
    for ids in (False, True):
        for i, (o, m) in enumerate(partes): o.data.materials[0] = mat_id(i) if ids else MAT[m]
        sc.render.filepath = f'{OUT}/q{q["i"]:03d}_{"id" if ids else "cor"}.png'
        bpy.ops.render.render(write_still=True)
json.dump(dict(W=W, H=H, chao=proj((0, PR/2, 0))[1], chao_frente=proj((0, 0, 0))[1], frente_x=proj((0, 0, 0))[0]),
          open(f'{OUT}/meta_fora.json', 'w'), indent=1)
print('feito', len(TL['quadros']))
