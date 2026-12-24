# Chaz 3D simples + andar de 8 quadros, renderizado em 2 passes (cor toon e ID de parte).
# Rodar: python3.11 (venv com pip bpy) chaz_blender.py SAIDA_DIR
import bpy, math, sys, os
from mathutils import Vector, Matrix, Euler
OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
S = 4                     # supersample: render 4x e reduz depois
MISTO = os.environ.get('MISTO') == '1'   # misto: so corpo/bracos/pernas (cabeca e rabo vem do v10)
W, H = 52, 64
YAW = -30                 # corpo virado pra direita, 3/4 pra camera
HEAD_YAW = -28            # cabeca vira um pouco mais pra camera
CAM_PITCH = 8

def srgb2lin(c):
    c = c/255.0
    return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def col(rgb): return tuple(srgb2lin(v) for v in rgb) + (1.0,)

PAL = dict(azul=(40,48,218), sombra=(26,28,150), contorno=(14,10,34),
           iris=(131,80,232), branco=(242,226,232), creme=(238,232,200))
L = Vector((-0.45, -0.75, 0.7)).normalized()   # luz: cima, frente, esquerda

# ---------- cena ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 1; sc.cycles.use_denoising = False
sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01
sc.render.film_transparent = True
sc.render.resolution_x = W*S; sc.render.resolution_y = H*S
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.world = bpy.data.worlds.new('w')

cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = H
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
p = math.radians(CAM_PITCH)
cam.location = (0, -200*math.cos(p), 30 + 200*math.sin(p))
cam.rotation_euler = (math.radians(90) - p, 0, 0)

# ---------- materiais ----------
def mat_toon(name, base, shade):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = L
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.05
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = col(shade); mix.inputs[7].default_value = col(base)
    nt.links.new(geo.outputs['Normal'], dot.inputs[0])
    nt.links.new(dot.outputs['Value'], gt.inputs[0])
    nt.links.new(gt.outputs[0], mix.inputs[0])
    nt.links.new(mix.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    return m
def mat_flat(name, rgb):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = col(rgb); nt.links.new(em.outputs[0], out.inputs[0])
    return m
M_PELO = mat_toon('pelo', PAL['azul'], PAL['sombra'])
M_LONGE = mat_flat('longe', PAL['sombra'])        # membros do lado de la: sempre sombra
M_BRANCO = mat_flat('branco', PAL['branco'])
M_IRIS = mat_flat('iris', PAL['iris'])
M_ESCURO = mat_flat('escuro', PAL['contorno'])

# grupos de parte (ordem = prioridade de profundidade p/ linha interna)
GRUPOS = ['orelha_longe','braco_longe','perna_longe','rabo','corpo','perna_perto','braco_perto','cabeca','orelha_perto']
ID_MATS = {}
for i, g in enumerate(GRUPOS):
    v = (i+1)*25
    ID_MATS[g] = mat_flat('id_'+g, (v, v, v))

root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
root.rotation_euler = (0, 0, math.radians(YAW))
partes = []   # (obj, grupo, material_cor)
def esfera(nome, grupo, mat, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1)
    o = bpy.context.active_object; o.name = nome
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    o.parent = parent or root
    partes.append((o, grupo, mat)); return o
def cone(nome, grupo, mat, parent):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1, depth=2)
    o = bpy.context.active_object; o.name = nome
    o.data.materials.append(mat); o.parent = parent
    partes.append((o, grupo, mat)); return o

# ---------- modelo ----------
cabeca_piv = bpy.data.objects.new('cabeca_piv', None); sc.collection.objects.link(cabeca_piv); cabeca_piv.parent = root
cab = esfera('cabeca', 'cabeca', M_PELO, cabeca_piv); cab.scale = (16, 16.5, 13)
HR = Vector((16, 16.5, 13))
def ponto_cabeca(az, el):
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.cos(e)*math.cos(a), math.cos(e)*math.sin(a), math.sin(e)))
    pnt = Vector((d.x*HR.x, d.y*HR.y, d.z*HR.z))
    n = Vector((pnt.x/HR.x**2, pnt.y/HR.y**2, pnt.z/HR.z**2)).normalized()
    return pnt, n
def no_rosto(obj, az, el, afunda, escala, desloc=Vector()):
    pnt, n = ponto_cabeca(az, el)
    obj.location = pnt - n*afunda + desloc
    obj.rotation_euler = n.to_track_quat('X', 'Z').to_euler()
    obj.scale = escala
# olhos (az positivo = lado de la)
for lado, az in (('perto', -22), ('longe', 30)):
    b = esfera('olho_'+lado, 'cabeca', M_BRANCO, cabeca_piv); no_rosto(b, az, -5, 0.9, (1.2, 3.6, 4.4))
    i = esfera('iris_'+lado, 'cabeca', M_IRIS, cabeca_piv); no_rosto(i, az+10, -5, 0.75, (1.2, 2.3, 3.8))
    pl = esfera('palpebra_'+lado, 'cabeca', M_ESCURO, cabeca_piv); no_rosto(pl, az+1, 10, 0.95, (1.2, 3.9, 1.0))
nariz = esfera('nariz', 'cabeca', M_ESCURO, cabeca_piv); no_rosto(nariz, 4, -16, 0.6, (1, 0.8, 0.8))
# topete
for k, (dx, dz, rx, s) in enumerate(((-2, 12, -25, 3.4), (2.5, 11.5, -10, 2.6))):
    t = cone('topete%d' % k, 'cabeca', M_PELO, cabeca_piv)
    t.location = (dx, 0, dz); t.rotation_euler = (0, math.radians(rx), 0); t.scale = (s, s*0.8, 3.2)
# franja (tufos caindo na testa)
for k, (az, el) in enumerate(()):
    f = esfera('franja%d' % k, 'cabeca', M_PELO, cabeca_piv)
    pnt, n = ponto_cabeca(az, el); f.location = pnt - n*0.5; f.scale = (2.2, 3.2, 3.6)
    f.rotation_euler = n.to_track_quat('X', 'Z').to_euler()
# orelhas caidas
orelhas = {}
for lado, y in (('longe', 1), ('perto', -1)):
    piv = bpy.data.objects.new('orelha_piv_'+lado, None); sc.collection.objects.link(piv); piv.parent = cabeca_piv
    piv.location = (-4, y*15, 5)
    o = esfera('orelha_'+lado, 'orelha_'+lado, M_PELO, piv); o.location = (-1, y*2.6, -9); o.scale = (4.6, 2.4, 9.0)
    orelhas[lado] = piv
# corpo
corpo = esfera('corpo', 'corpo', M_PELO); corpo.scale = (7.2, 7.0, 8.5)
# rabo: cadeia de esferas
rabo = []
for k in range(14):
    rabo.append(esfera('rabo%d' % k, 'rabo', M_PELO))
# membros
def membro(nome, grupo, mat): return esfera(nome, grupo, mat)
pernas = {}
for lado in ('perto', 'longe'):
    mat = M_PELO if lado == 'perto' else M_LONGE
    pernas[lado] = dict(coxa=membro('coxa_'+lado, 'perna_'+lado, mat),
                        canela=membro('canela_'+lado, 'perna_'+lado, mat),
                        pe=membro('pe_'+lado, 'perna_'+lado, mat))
bracos = {lado: membro('braco_'+lado, 'braco_'+lado, M_PELO if lado == 'perto' else M_LONGE) for lado in ('perto', 'longe')}
maos = {lado: membro('mao_'+lado, 'braco_'+lado, M_PELO if lado == 'perto' else M_LONGE) for lado in ('perto', 'longe')}

def segmento(o, a, b, r):
    a, b = Vector(a), Vector(b); d = b - a
    o.location = (a+b)/2
    o.rotation_euler = d.to_track_quat('Z', 'X').to_euler()
    o.scale = (r, r, d.length/2 + r*0.55)

def ik2(hip, foot, l1, l2):
    # perna no plano XZ local, joelho pra frente (+X)
    hx, hz = hip; fx, fz = foot
    dx, dz = fx-hx, fz-hz; d = min(math.hypot(dx, dz), l1+l2-0.05)
    a = (l1*l1 - l2*l2 + d*d)/(2*d); h = math.sqrt(max(l1*l1 - a*a, 0))
    ux, uz = dx/d, dz/d
    mx, mz = hx + ux*a, hz + uz*a
    k1 = (mx - uz*h, mz + ux*h); k2 = (mx + uz*h, mz - ux*h)
    return k1 if k1[0] > k2[0] else k2

STRIDE, LIFT, BOB = 4.6, 3.2, 1.0
L1, L2 = 6.8, 6.8
CZ, CS, HIPZ, OMBRO = 21, (7.2, 7.0, 8.5), 13.0, 26.0
if MISTO:
    STRIDE, LIFT = 5.2, 3.0
    L1, L2 = 5.4, 5.4
    CZ, CS, HIPZ, OMBRO = 17.5, (8.6, 8.0, 8.0), 10.5, 22.0
    PERNA_R, PE_S, BRACO_Y, BRACO_R = 3.6, (5.6, 3.6, 2.7), 9.0, 2.3
else:
    PERNA_R, PE_S, BRACO_Y, BRACO_R = 3.1, (4.6, 3.2, 2.4), 7.0, 2.7
def pe_pos(fase):
    fase %= 1.0
    if fase < 0.5:   # apoio: pe preso no chao, desliza pra tras (personagem anda no lugar)
        t = fase/0.5; return STRIDE - 2*STRIDE*t, 0.0
    t = (fase-0.5)/0.5
    x = -STRIDE + 2*STRIDE*(0.5 - 0.5*math.cos(math.pi*t))
    return x, LIFT*math.sin(math.pi*t)

def pose(f):
    p = f/8.0
    bob = BOB*(1 - math.cos(4*math.pi*p))/2          # baixo no contato, alto na passagem
    swing = math.sin(2*math.pi*p)
    hipz = HIPZ + bob
    corpo.scale = CS
    corpo.location = (0, 0, CZ + bob); corpo.rotation_euler = (math.radians(2*swing), math.radians(4), 0)
    # pernas: perto = fase p, longe = p+0.5
    for lado, ph, y in (('perto', p, -4.0), ('longe', p+0.5, 4.0)):
        fx, fz = pe_pos(ph)
        ank = (fx, fz + 2.2)
        hip = (0.0, hipz)
        kx, kz = ik2(hip, ank, L1, L2)
        g = pernas[lado]
        segmento(g['coxa'], (0, y, hipz), (kx, y, kz), PERNA_R)
        segmento(g['canela'], (kx, y, kz), (ank[0], y, ank[1]), PERNA_R-0.2)
        g['pe'].location = (ank[0]+1.4, y*1.05, ank[1]-0.4); g['pe'].scale = PE_S
        g['pe'].rotation_euler = (0, math.radians(-12*math.sin(math.pi*min(1, max(0, (ph % 1 - 0.5)/0.5)))), 0)
    # bracos opostos as pernas
    for lado, s, y in (('perto', -1, -BRACO_Y), ('longe', 1, BRACO_Y)):
        ang = math.radians((48 if MISTO else 28)*s*swing)
        sh = Vector((2.0 if MISTO else 1.0, y*1.1, OMBRO + bob))
        AL = 7.5 if MISTO else 6.5
        hand = sh + Vector((math.sin(ang)*AL, 0, -math.cos(ang)*AL))
        segmento(bracos[lado], sh, hand, BRACO_R)
        maos[lado].location = hand; r = BRACO_R*1.25 if MISTO else 0.01; maos[lado].scale = (r, r, r)
    # cabeca: atraso leve no sobe-desce
    bob_c = BOB*(1 - math.cos(4*math.pi*(p - 0.06)))/2
    cabeca_piv.location = (1.0, 0, 40.5 + bob_c)
    cabeca_piv.rotation_euler = (math.radians(1.5*swing), math.radians(-2), math.radians(HEAD_YAW))
    for lado, sgn in (('perto', -1), ('longe', 1)):
        lag = math.cos(4*math.pi*(p - 0.12))
        orelhas[lado].rotation_euler = (math.radians(sgn*(-8 - 4*lag)), math.radians(6 + 5*lag), 0)
    # rabo: sai de tras do quadril, curva pra tras e pra cima, balanca
    base = Vector((-5.0, 0.5, 15.5 + bob))
    for k, o in enumerate(rabo):
        t = k/(len(rabo)-1)
        onda = math.sin(2*math.pi*(p - 0.2*t))
        x = -14*t
        z = 3*t + 7*t**3 + 1.6*onda*t
        o.location = base + Vector((x, 1.2*math.sin(2*math.pi*p)*t, z)); s = 3.3 - 1.2*t; o.scale = (s, s, s)

def render(path, ids):
    for o, g, m in partes:
        o.data.materials[0] = ID_MATS[g] if ids else m
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

if MISTO:
    for o, g, m in partes:
        if g in ('cabeca', 'orelha_perto', 'orelha_longe', 'rabo'): o.hide_render = True
from bpy_extras.object_utils import world_to_camera_view
import json
peito = []
juntas = []
for f in range(8):
    pose(f)
    bpy.context.view_layer.update()
    render(f'{OUT}/cor_{f}.png', False)
    render(f'{OUT}/id_{f}.png', True)
    # ponto do "3" no peito (superficie da frente do corpo)
    mw = corpo.matrix_world
    pt = mw @ Vector((0.9, -0.38, 0.45 if MISTO else 0.15))
    v = world_to_camera_view(sc, cam, pt)
    peito.append((v.x*W, (1-v.y)*H))
    def pj(pt):
        v = world_to_camera_view(sc, cam, Vector(pt)); return (v.x*W, (1-v.y)*H)
    pts = {}
    p = f/8.0; bob = BOB*(1 - math.cos(4*math.pi*p))/2
    for lado, ph, y in (('perto', p, -4.0), ('longe', p+0.5, 4.0)):
        fx, fz = pe_pos(ph)
        pts['quadril_'+lado] = pj((0.0, y, HIPZ + bob))
        pts['pe_'+lado] = pj((fx + 1.4, y*1.05, fz))          # sola, centro do pe
    for lado in ('perto', 'longe'):
        pts['mao_'+lado] = pj(tuple(maos[lado].location))
    pts['corpo'] = pj((0.0, 0.0, CZ + bob))
    juntas.append(pts)
json.dump(dict(peito=peito, grupos=GRUPOS, juntas=juntas), open(f'{OUT}/meta.json', 'w'))
print('feito')
