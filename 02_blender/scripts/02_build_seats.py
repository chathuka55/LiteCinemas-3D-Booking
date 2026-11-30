
# ==========================================================
#  LITE CINEMAS - 3D HALL BUILD v2 |  Part 2: Detailed seats, couple boxes, viewpoints
#  Seat: rounded velvet backrest with stitched V-panel + piping, padded cushion with
#  number plaque, black armrests with cup holders. Velvet uses sheen (glTF KHR_materials_sheen).
# ==========================================================
import bpy, bmesh, math, os, json
from mathutils import Matrix, Vector
import numpy as np

ROOT = os.path.join(os.path.expanduser("~"), "Downloads", "LiteCinemas-3D-Booking")
TEX = os.path.join(ROOT, "02_blender", "textures")
H = json.loads(bpy.context.scene["HALL"])

for cname in ("SEATS", "BOXES", "VIEWPOINTS"):
    c = bpy.data.collections.get(cname)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
for mn in ("SEAT_MESH", "SEAT_END_MESH", "BOX_PARTITIONS", "tmp_"):
    for me in [m for m in bpy.data.meshes if m.name.startswith(mn)]:
        bpy.data.meshes.remove(me)
def coll(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c

# ---------- velvet textures ----------
N = 512
kf = np.fft.fftfreq(N); K2 = kf[:, None] ** 2 + kf[None, :] ** 2
def noise(s, seed):
    r = np.random.default_rng(seed).normal(size=(N, N))
    o = np.real(np.fft.ifft2(np.fft.fft2(r) * np.exp(-2 * np.pi ** 2 * s ** 2 * K2)))
    return (o - o.mean()) / (o.std() + 1e-9)
def nmap(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * s
    l = np.sqrt(dx * dx + dy * dy + 1); return np.dstack([-dx / l, -dy / l, 1 / l]) * 0.5 + 0.5
def save(name, rgb, data=False):
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, w, h, alpha=False, is_data=data)
    im.pixels.foreach_set(np.concatenate([np.clip(rgb, 0, 1), np.ones((h, w, 1))], 2).astype(np.float32).ravel())
    if data: im.colorspace_settings.name = "Non-Color"
    im.filepath_raw = os.path.join(TEX, name + ".png"); im.file_format = "PNG"; im.save(); return im
def tint(g, c): return np.dstack([g * c[0], g * c[1], g * c[2]])
U, V = np.meshgrid(np.linspace(0, 1, N, endpoint=False), np.linspace(0, 1, N, endpoint=False))
crush, grain, pile = noise(10, 11), noise(0.8, 12), noise(3, 13)
RED = (0.50, 0.035, 0.06)                     # sRGB velvet red
def segd(a, b):
    px, py = U - a[0], V - a[1]; dx, dy = b[0] - a[0], b[1] - a[1]
    t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(px - t * dx, py - t * dy)
def stitches(us, v0, v1, freq=70):
    s = np.zeros_like(U)
    for u in us:
        s += np.exp(-((U - u) / 0.0022) ** 2) * (np.sin(2 * np.pi * freq * V) > 0) * (V > v0) * (V < v1)
    return s
velvet_h = 0.45 * crush + 0.08 * grain + 0.2 * pile
velvet_c = 1 + 0.16 * crush + 0.05 * grain
T_vel = save("velvet_red", tint(velvet_c, RED)); N_vel = save("velvet_n", nmap(velvet_h, 0.6), True)
# backrest inner panel: V seams + vertical stitching (UV 0..1 over the panel)
d = np.minimum(np.minimum(segd((0.05, 0.98), (0.25, 0.44)), segd((0.95, 0.98), (0.75, 0.44))), segd((0.25, 0.44), (0.75, 0.44)))
groove = np.exp(-(d / 0.007) ** 2)
st = stitches([0.40, 0.47, 0.53, 0.60], 0.05, 0.42)
puff = np.sin(np.pi * U) ** 0.5 * np.sin(np.pi * V) ** 0.5
T_back = save("seat_back_panel", tint(velvet_c * (1 - 0.55 * groove) + 0.10 * st, RED))
N_back = save("seat_back_panel_n", nmap(velvet_h - 2.2 * groove + 0.35 * st + 6 * puff, 0.7), True)
# cushion top: vertical stitch lines + front seam
fs = np.exp(-((V - 0.10) / 0.006) ** 2)
st2 = stitches([0.30, 0.40, 0.50, 0.60, 0.70], 0.14, 0.92, 60)
T_cush = save("seat_cushion", tint(velvet_c * (1 - 0.5 * fs) + 0.09 * st2, RED))
N_cush = save("seat_cushion_n", nmap(velvet_h - 2 * fs + 0.3 * st2, 0.7), True)
# box partition tag (yellow plastic)
# ---------- materials ----------
def pbr(name, col, tex=None, nrm=None, nstr=1.0, rough=0.6, metal=0.0, sheen=0.0, sheen_tint=(1, 1, 1), sheen_rough=0.35, coat=0.0):
    m = bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*col, 1)
    p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    if sheen:
        p.inputs["Sheen Weight"].default_value = sheen
        p.inputs["Sheen Tint"].default_value = (*sheen_tint, 1)
        p.inputs["Sheen Roughness"].default_value = sheen_rough
    if coat: p.inputs["Coat Weight"].default_value = coat
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = tex; t.location = (-500, 250)
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    if nrm:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = nrm; t.location = (-700, -250)
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.location = (-350, -250); nm.inputs["Strength"].default_value = nstr
        nt.links.new(t.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    m.diffuse_color = (*col, 1); return m
SHEEN = (1.0, 0.25, 0.55)                     # pink-magenta velvet rim, as in the photo
M_SEAT = [
    pbr("M_Velvet", (0.3, 0.01, 0.02), T_vel, N_vel, 0.8, 0.85, sheen=1.0, sheen_tint=SHEEN),
    pbr("M_VelvetBackPanel", (0.3, 0.01, 0.02), T_back, N_back, 1.0, 0.85, sheen=1.0, sheen_tint=SHEEN),
    pbr("M_VelvetCushion", (0.3, 0.01, 0.02), T_cush, N_cush, 1.0, 0.85, sheen=1.0, sheen_tint=SHEEN),
    pbr("M_VelvetPiping", (0.32, 0.015, 0.09), T_vel, N_vel, 0.5, 0.7, sheen=1.0, sheen_tint=(1.0, 0.35, 0.75)),
    pbr("M_SeatBlack", (0.012, 0.012, 0.014), rough=0.35, coat=0.3),
    pbr("M_SeatPlaque", (0.85, 0.85, 0.82), rough=0.3, metal=0.4),
]
M_PART = pbr("M_BoxPartition", (0.08, 0.082, 0.09), bpy.data.images.get("box_partition"), bpy.data.images.get("wall_plaster_n"), 0.4, 0.75)
M_TAG = pbr("M_BoxTag", (0.9, 0.62, 0.02), rough=0.35)
M_TAGTXT = pbr("M_BoxTagText", (0.01, 0.01, 0.01), rough=0.5)

# ---------- geometry helpers ----------
def merge(dst, src, mi):
    uvd = dst.loops.layers.uv.verify(); uvs = src.loops.layers.uv.active
    vm = {v: dst.verts.new(v.co) for v in src.verts}
    for f in src.faces:
        try: nf = dst.faces.new([vm[v] for v in f.verts])
        except ValueError: continue
        nf.material_index = mi if isinstance(mi, int) else mi[f.material_index]
        nf.smooth = f.smooth
        if uvs:
            for a, b in zip(f.loops, nf.loops): b[uvd].uv = a[uvs].uv
    src.free()
def box_uv(bm, scale, faces=None):
    uv = bm.loops.layers.uv.verify()
    for f in (faces or bm.faces):
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = (c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)
            l[uv].uv = (u / scale, v / scale)
def planar_uv(bm, f, axes):
    uv = bm.loops.layers.uv.verify()
    cs = [[l.vert.co[a] for l in f.loops] for a in axes]
    mn = [min(c) for c in cs]; mx = [max(c) for c in cs]
    for l in f.loops:
        l[uv].uv = tuple((l.vert.co[a] - mn[i]) / max(1e-6, mx[i] - mn[i]) for i, a in enumerate(axes))
def rrect(w, h, rt, rb, seg=7):
    pts = []; hw = w / 2
    def arc(cx, cz, r, a0, a1):
        for i in range(seg + 1):
            a = math.radians(a0 + (a1 - a0) * i / seg); pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    arc(hw - rb, rb, rb, -90, 0); arc(hw - rt, h - rt, rt, 0, 90); arc(-hw + rt, h - rt, rt, 90, 180); arc(-hw + rb, rb, rb, 180, 270)
    return pts
def slab(pts, plane, a0, a1, off, bevel, bseg=3):
    """extrude a 2D profile. plane 'XZ' -> extrude along Y from a0..a1; 'XY' -> along Z."""
    bm = bmesh.new()
    if plane == "XZ": vs = [bm.verts.new((p[0] + off[0], a0, p[1] + off[2])) for p in pts]
    else:             vs = [bm.verts.new((p[0] + off[0], p[1] + off[1], a0)) for p in pts]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)]:
        if plane == "XZ": v.co.y = a1
        else: v.co.z = a1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=bseg, profile=0.5, affect="EDGES", clamp_overlap=True)
    for fc in bm.faces: fc.smooth = True
    bm.normal_update()
    return bm
def cube_bm(x0, x1, y0, y1, z0, z1, bevel=0.0, bseg=2):
    bm = bmesh.new()
    for v in bmesh.ops.create_cube(bm, size=1.0)["verts"]:
        v.co = Vector((x0 + (v.co.x + .5) * (x1 - x0), y0 + (v.co.y + .5) * (y1 - y0), z0 + (v.co.z + .5) * (z1 - z0)))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=bseg, profile=0.5, affect="EDGES", clamp_overlap=True)
    for fc in bm.faces: fc.smooth = True
    bm.normal_update(); return bm
def cylinder_bm(cx, cy, z0, z1, r, seg=20, hole=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=z1 - z0,
                          matrix=Matrix.Translation((cx, cy, (z0 + z1) / 2)))
    if hole:
        top = max(bm.faces, key=lambda f: f.calc_center_median().z)
        ins = bmesh.ops.inset_region(bm, faces=[top], thickness=r - hole[0], depth=0)
        r2 = bmesh.ops.extrude_face_region(bm, geom=[top])
        bmesh.ops.translate(bm, verts=[e for e in r2["geom"] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, -hole[1]))
        bmesh.ops.delete(bm, geom=[top], context="FACES_ONLY") if False else None
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for fc in bm.faces: fc.smooth = len(fc.verts) == 4
    bm.normal_update(); return bm
def tube_bm(path, r, ring=6):
    bm = bmesh.new(); rings = []
    for i, p in enumerate(path):
        p = Vector(p); a = Vector(path[max(0, i - 1)]); b = Vector(path[min(len(path) - 1, i + 1)])
        t = (b - a).normalized(); n1 = t.cross(Vector((0, 1, 0))).normalized(); n2 = t.cross(n1).normalized()
        rings.append([bm.verts.new(p + r * (math.cos(2 * math.pi * j / ring) * n1 + math.sin(2 * math.pi * j / ring) * n2)) for j in range(ring)])
    for i in range(len(rings) - 1):
        for j in range(ring):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % ring], rings[i + 1][(j + 1) % ring], rings[i + 1][j])); f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def tilt(bm, deg, piv):
    bmesh.ops.rotate(bm, verts=bm.verts[:], cent=Vector(piv), matrix=Matrix.Rotation(math.radians(deg), 3, "X"))

# ---------- the seat (front faces -Y, origin on the floor under the cushion) ----------
def arm_unit(seat, xc):
    # black side standard + armrest + cup holder, centred at x = xc
    p = cube_bm(xc - 0.022, xc + 0.022, -0.22, 0.30, 0.06, 0.60, 0.008); box_uv(p, 0.3); merge(seat, p, 4)
    p = cube_bm(xc - 0.035, xc + 0.035, -0.18, 0.26, 0.0, 0.06, 0.01); box_uv(p, 0.3); merge(seat, p, 4)
    p = slab(rrect(0.07, 0.58, 0.03, 0.03, 4), "XY", 0.60, 0.655, (xc, -0.31, 0), 0.012, 2)
    box_uv(p, 0.3); merge(seat, p, 4)
    p = cylinder_bm(xc, -0.355, 0.535, 0.645, 0.044, 20, hole=(0.036, 0.085)); box_uv(p, 0.3); merge(seat, p, 4)
    p = cube_bm(xc - 0.018, xc + 0.018, -0.33, -0.27, 0.585, 0.63, 0.005); box_uv(p, 0.3); merge(seat, p, 4)

def build_seat():
    seat = bmesh.new()
    # backrest: rounded-top velvet slab, inset stitched panel, tilted back 12 deg
    BW, BH, BZ, Y0, Y1 = 0.50, 0.60, 0.44, 0.17, 0.30
    p = slab(rrect(BW, BH, 0.11, 0.04), "XZ", Y0, Y1, (0, 0, BZ), 0.028, 3)
    box_uv(p, 0.35)
    front = max([f for f in p.faces if f.normal.y < -0.95], key=lambda f: f.calc_area())
    bmesh.ops.inset_region(p, faces=[front], thickness=0.045, depth=-0.012)
    front.material_index = 1; planar_uv(p, front, (0, 2))
    tilt(p, -12, (0, 0.235, BZ)); merge(seat, p, [0, 1])
    # piping along the top + sides of the backrest front edge
    prof = rrect(BW - 0.022, BH - 0.022, 0.10, 0.03, 9)
    path = [(x, Y0 + 0.012, z + BZ + 0.011) for (x, z) in prof if z > 0.18]
    i0 = min(range(len(prof)), key=lambda i: (prof[i][0] < 0, -prof[i][1]))
    path = [(x, Y0 + 0.012, z + BZ + 0.011) for (x, z) in (prof[len(prof)//4 - 3:] + prof[:0]) ][:0] or path
    pts = [(x, z) for (x, z) in prof]
    # ordered path: right side going up, over the top, down the left side
    right = [q for q in pts if q[0] > 0 and q[1] > 0.18]
    top = [q for q in pts if q[1] > BH - 0.2]
    ordered = sorted([q for q in pts if q[1] > 0.18], key=lambda q: math.atan2(q[1] - 0.18, q[0]))
    path = [(x, Y0 + 0.01, z + BZ + 0.011) for (x, z) in ordered]
    pb = tube_bm(path, 0.011); box_uv(pb, 0.35); tilt(pb, -12, (0, 0.235, BZ)); merge(seat, pb, 3)
    # rear shell of the backrest (slightly darker velvet, same material)
    # cushion: rounded pad, stitched inset top, plaque, tilted 4 deg (front up)
    p = slab(rrect(0.47, 0.48, 0.07, 0.05), "XY", 0.385, 0.52, (0, -0.06 - 0.24, 0), 0.034, 3)
    for v in p.verts: v.co.y = v.co.y  # profile already placed: y from -0.30 to 0.18
    box_uv(p, 0.35)
    topf = max([f for f in p.faces if f.normal.z > 0.95], key=lambda f: f.calc_area())
    bmesh.ops.inset_region(p, faces=[topf], thickness=0.04, depth=-0.006)
    topf.material_index = 2; planar_uv(p, topf, (0, 1))
    pq = bmesh.new()
    bmesh.ops.create_circle(pq, cap_ends=True, segments=16, radius=1.0)
    for v in pq.verts: v.co = Vector((v.co.x * 0.03, v.co.y * 0.012 - 0.272, 0.5215))
    for f in pq.faces: f.normal_update()
    merge(p, pq, 5)
    tilt(p, -4, (0, 0, 0.45)); merge(seat, p, [0, 1, 2, 3, 4, 5])
    # under-seat shell
    p = cube_bm(-0.225, 0.225, -0.24, 0.16, 0.30, 0.39, 0.02); box_uv(p, 0.3); tilt(p, -4, (0, 0, 0.45)); merge(seat, p, 4)
    # back of the backrest hinge plate
    p = cube_bm(-0.2, 0.2, 0.25, 0.30, 0.36, 0.46, 0.01); box_uv(p, 0.3); merge(seat, p, 4)
    arm_unit(seat, 0.28)
    return seat

def to_mesh(bm, name, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    # weighted normals keep flat panels flat while bevels stay soft
    ob = bpy.data.objects.new("tmp_wn", me); bpy.context.scene.collection.objects.link(ob)
    md = ob.modifiers.new("wn", "WEIGHTED_NORMAL"); md.keep_sharp = True; md.weight = 50
    me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    me2.name = name
    return me2

SEAT_ME = to_mesh(build_seat(), "SEAT_MESH", M_SEAT)
e = bmesh.new(); arm_unit(e, 0.0)
END_ME = to_mesh(e, "SEAT_END_MESH", M_SEAT)

# ---------- place seats ----------
seats_c = coll("SEATS"); box_c = coll("BOXES"); vp_c = coll("VIEWPOINTS")
pitch = H["seat_pitch"]; au0, au1 = H["aisle_u"]; sc = H["screen"]
SCREEN_CENTER = Vector((0.0, sc["y"] + 0.1, sc["z0"] + sc["h"] / 2)); EYE_H = 1.15
def to_three(v): return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]
seats = []
def place_seat(label, row, num, typ, u, y, z, extra=None):
    x = -u
    ob = bpy.data.objects.new("SEAT_" + label, SEAT_ME); ob.location = (x, y, z); seats_c.objects.link(ob)
    eye = Vector((x, y + 0.05, z + EYE_H))
    e = bpy.data.objects.new("VIEW_" + label, None); e.empty_display_type = "SINGLE_ARROW"; e.empty_display_size = 0.25
    e.location = eye; e.rotation_euler = (SCREEN_CENTER - eye).to_track_quat("-Z", "Y").to_euler(); vp_c.objects.link(e)
    rec = dict(id=label, row=row, number=num, type=typ, position=to_three(Vector((x, y, z))), eye=to_three(eye),
               lookAt=to_three(SCREEN_CENTER), mapSide="left" if u > au0 else "right")
    if extra: rec.update(extra)
    seats.append(rec); return x
for i, row in enumerate(H["odc_rows"]):
    y = H["odc_front_y"] + i * H["row_pitch"] + 0.52; z = i * H["rise"]
    n_max = 21 if row in ("C", "G") else 20; xs = []
    for k in range(1, 9):  xs.append(place_seat(f"{row}{k}", row, k, "ODC", au1 + 0.28 + (8 - k) * pitch, y, z))
    for k in range(9, n_max + 1): xs.append(place_seat(f"{row}{k}", row, k, "ODC", au0 - 0.28 - (k - 9) * pitch, y, z))
    for xe in (min(xs[:8]) - 0.28, min(xs[8:]) - 0.28):
        o = bpy.data.objects.new(f"SEAT_END_{row}_{len(seats_c.objects)}", END_ME); o.location = (xe, y, z); seats_c.objects.link(o)

# ---------- couple boxes: partitions, cap rails, yellow number tags ----------
def text_mesh(body, size):
    cu = bpy.data.curves.new("tmp_txt", "FONT"); cu.body = body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.0006
    ob = bpy.data.objects.new("tmp_txt", cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); return me
pbm = bmesh.new()
for row, b in H["box_rows"].items():
    y0, y1, z = b["y0"] + 0.05, b["y1"] - 0.05, b["z"]
    groups = [((5, 6), au1 + 0.75), ((3, 4), au1 + 2.25), ((1, 2), au1 + 3.75),
              ((7, 8), au0 - 0.75), ((9, 10), au0 - 2.25), ((11, 12), au0 - 3.75), ((13, 14), au0 - 5.25)]
    for (a, bn), uc in groups:
        pair = f"{row}{a}-{row}{bn}"; sy = y0 + 0.75
        place_seat(f"{row}{a}", row, a, "BOX", uc + 0.29, sy, z, {"pairId": pair})
        place_seat(f"{row}{bn}", row, bn, "BOX", uc - 0.29, sy, z, {"pairId": pair})
        xc = -uc
        for side in (-1, 1):
            xp = xc + side * 0.74
            p = cube_bm(xp - 0.025, xp + 0.025, y0, y1, z, z + 1.05, 0.008); box_uv(p, 1.0); merge(pbm, p, 0)
            p = cube_bm(xp - 0.035, xp + 0.035, y0 - 0.01, y1 + 0.01, z + 1.05, z + 1.08, 0.01); box_uv(p, 1.0); merge(pbm, p, 2)
        p = cube_bm(xc - 0.74, xc + 0.74, y0, y0 + 0.05, z, z + 0.85, 0.008); box_uv(p, 1.0); merge(pbm, p, 0)
        p = cube_bm(xc - 0.75, xc + 0.75, y0 - 0.01, y0 + 0.06, z + 0.85, z + 0.88, 0.01); box_uv(p, 1.0); merge(pbm, p, 2)
        p = cube_bm(xc - 0.13, xc + 0.13, y0 + 0.05, y0 + 0.056, z + 0.74, z + 0.83, 0.003); box_uv(p, 1.0); merge(pbm, p, 1)
        tm = text_mesh(f"{row}{bn}-{row}{a}", 0.05); tb = bmesh.new(); tb.from_mesh(tm); bpy.data.meshes.remove(tm)
        bmesh.ops.transform(tb, verts=tb.verts, matrix=Matrix.Translation((xc, y0 + 0.0575, z + 0.785)) @ Matrix.Rotation(math.radians(180), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X"))
        merge(pbm, tb, 3)
        o = bpy.data.objects.new(f"SEAT_END_{row}_{a}", END_ME); o.location = (xc + 0.58, y0 + 0.75, z); seats_c.objects.link(o)
PART_ME = bpy.data.meshes.new("BOX_PARTITIONS"); pbm.to_mesh(PART_ME); pbm.free()
for m in (M_PART, M_TAG, M_SEAT[4], M_TAGTXT): PART_ME.materials.append(m)
po = bpy.data.objects.new("BOX_PARTITIONS", PART_ME); box_c.objects.link(po)

layout = dict(hall="Lite Cinemas - Hall 1", units="metres",
    coords="glTF / three.js, Y-up, metres. Screen at z~-1, audience z -4..-17, a seated viewer looks towards +Z. three = (blender.x, blender.z, -blender.y).",
    screen=dict(center=to_three(SCREEN_CENTER), width=sc["w"], height=sc["h"], meshName="SCREEN"),
    projectorLens=to_three(Vector(json.loads(bpy.context.scene["PROJECTOR_LENS"]))),
    entrance=dict(door=to_three(Vector(((H["door"]["x0"] + H["door"]["x1"]) / 2, H["length"], H["door"]["sill"]))), steps=H["stair"]["n"]),
    categories={"BOX": {"label": "3D Box (couple)", "price": 900, "currency": "LKR"},
                "ODC": {"label": "3D ODC", "price": 800, "halfPrice": 400, "currency": "LKR"}},
    rowOrderBackToFront=["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"], seats=seats)
bpy.context.scene["SEAT_LAYOUT"] = json.dumps(layout)
json.dump(layout, open(os.path.join(ROOT, "03_exports", "seats.json"), "w", encoding="utf-8"), indent=1)
SEAT_ME.calc_loop_triangles(); END_ME.calc_loop_triangles()
result = {"seats": len(seats), "seat_tris": len(SEAT_ME.loop_triangles), "end_tris": len(END_ME.loop_triangles)}
