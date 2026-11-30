
# ==========================================================
#  LITE CINEMAS - 3D HALL BUILD v2 |  Part 1: Hall shell
#  Run inside Blender (Scripting tab -> Run). Rebuilds the whole scene,
#  so run 02, 03, 04 afterwards.
#  Units: metres. Blender Z-up. Audience faces -Y (screen at y~1).
#  "u" = viewer-right coordinate when seated facing the screen; x = -u
# ==========================================================
import bpy, bmesh, math, os, json
from mathutils import Matrix, Vector
import numpy as np

ROOT = os.path.join(os.path.expanduser("~"), "Downloads", "LiteCinemas-3D-Booking")
TEX = os.path.join(ROOT, "02_blender", "textures"); os.makedirs(TEX, exist_ok=True)

H = dict(
    half_w=7.3, length=19.2, ceil=7.5,   # back wall pushed back: landing + entrance stairs behind row A
    stage=dict(y0=0.0, y1=2.0, h=0.45),
    screen=dict(w=12.6, h=5.3, z0=1.45, y=1.0, sag=0.45),
    odc_front_y=4.5, row_pitch=1.0, rise=0.14,
    odc_rows=["K","J","I","H","G","F","E","D","C"],
    box_rows=dict(B=dict(y0=13.9, y1=15.4, z=1.52), A=dict(y0=15.4, y1=17.0, z=1.92)),
    aisle_u=(0.28, 1.48), seat_pitch=0.56,
    pillars=[2.4, 5.6, 8.8, 12.0, 15.2, 18.0],
    door=dict(x0=-1.42, x1=-0.34, h=2.15), stair=dict(n=5, rise=0.18, tread=0.28),
    projector=dict(x0=-0.9, x1=-0.1, z0=5.55, z1=6.05),
)
# entrance is LOWER than the back (box) row: enter, then climb n steps up to row A
H["door"]["sill"] = H["box_rows"]["A"]["z"] - H["stair"]["n"] * H["stair"]["rise"]
bpy.context.scene["HALL"] = json.dumps(H)

# ---------- reset ----------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)
for blocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras):
    for b in list(blocks):
        if b.users == 0:
            blocks.remove(b)

def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c

# ---------- procedural texture toolkit (tileable) ----------
N = 512
k = np.fft.fftfreq(N)
K2 = k[:, None] ** 2 + k[None, :] ** 2
def noise(s, seed):
    r = np.random.default_rng(seed).normal(size=(N, N))
    o = np.real(np.fft.ifft2(np.fft.fft2(r) * np.exp(-2 * np.pi ** 2 * s ** 2 * K2)))
    return (o - o.mean()) / (o.std() + 1e-9)
def nmap(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * s
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * s
    l = np.sqrt(dx * dx + dy * dy + 1)
    return np.dstack([-dx / l, -dy / l, 1 / l]) * 0.5 + 0.5
def save(name, rgb, data=False):
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, w, h, alpha=False, is_data=data)
    im.pixels.foreach_set(np.concatenate([np.clip(rgb, 0, 1), np.ones((h, w, 1))], 2).astype(np.float32).ravel())
    if data: im.colorspace_settings.name = "Non-Color"
    im.filepath_raw = os.path.join(TEX, name + ".png"); im.file_format = "PNG"; im.save()
    return im
def tint(g, c): return np.dstack([g * c[0], g * c[1], g * c[2]])
U, V = np.meshgrid(np.linspace(0, 1, N, endpoint=False), np.linspace(0, 1, N, endpoint=False))
grain, fine, blot = noise(0.7, 1), noise(2.0, 2), noise(14, 3)

# ceiling tile: 1 tile = 0.6 m, perforations + edge groove
du, dv = (U * 24) % 1 - 0.5, (V * 24) % 1 - 0.5
dots = np.exp(-(du ** 2 + dv ** 2) / 0.012)
e = np.minimum(np.minimum(U, 1 - U), np.minimum(V, 1 - V))
groove = np.exp(-(e / 0.007) ** 2)
g = 0.86 - 0.07 * dots - 0.40 * groove + 0.012 * blot + 0.01 * grain
T_ceil = save("ceiling_tile", tint(g, (1, 1, 1.03)))
N_ceil = save("ceiling_tile_n", nmap(-0.6 * dots - 2.0 * groove + 0.05 * grain, 2.0), True)
# carpets: 1 tile = 1 m
g = 0.20 + 0.025 * blot + 0.035 * grain + 0.02 * fine
T_carp = save("carpet_grey", tint(g, (1, 1, 1.1)))
T_carpR = save("carpet_red", tint(1 + 0.10 * blot + 0.09 * grain, (0.42, 0.045, 0.065)))
T_stage = save("carpet_stage", tint(0.06 + 0.01 * blot + 0.012 * grain, (1, 1, 1.1)))
N_carp = save("carpet_n", nmap(grain * 0.5 + fine * 0.6, 0.6), True)
# acoustic fabric: 1 tile = 0.5 m, woven
weave = np.sin(2 * np.pi * 128 * U) * np.sin(2 * np.pi * 128 * V)
T_fab = save("acoustic_fabric", tint(0.05 * (1 + 0.12 * weave + 0.12 * blot + 0.06 * grain), (1, 1, 1.15)))
N_fab = save("acoustic_fabric_n", nmap(0.5 * weave + 0.2 * fine, 0.8), True)
# wall paint / plaster: 1 tile = 1.5 m
T_wall = save("wall_plaster", tint(1 + 0.035 * blot + 0.02 * grain + 0.02 * fine, (0.56, 0.67, 0.78)))
N_wall = save("wall_plaster_n", nmap(0.6 * fine + 0.25 * grain, 0.35), True)
T_part = save("box_partition", tint(1 + 0.04 * blot + 0.03 * grain, (0.19, 0.20, 0.22)))
# red LED diffuser (emissive), 1 tile = 0.55 m = band height
prof = 0.45 + 0.55 * np.sin(np.pi * V) ** 0.6
hot = 1 + 0.10 * np.cos(2 * np.pi * U * 12)
T_led = save("led_diffuser", tint(prof * hot, (1.0, 0.035, 0.02)))
# AC unit front: 1 tile = 0.3 m
slots = ((V < 0.28) & (np.sin(2 * np.pi * 9 * V) > 0.2)).astype(float)
T_ac = save("ac_unit", tint(0.84 - 0.45 * slots + 0.01 * grain, (1, 1, 1.02)))
# padded cinema door (diamond tufting): 1 tile = 0.5 m
a, b = (U + V) * 3, (U - V) * 3
fa, fb = a % 1 - 0.5, b % 1 - 0.5
pillow = np.cos(np.pi * fa) * np.cos(np.pi * fb)
T_door = save("door_padded", tint(0.75 + 0.35 * pillow + 0.05 * grain, (0.16, 0.035, 0.045)))
N_door = save("door_padded_n", nmap(2.5 * pillow + 0.1 * grain, 1.0), True)

# ---------- materials ----------
def pbr(name, col=(1, 1, 1), tex=None, nrm=None, nstr=1.0, rough=0.7, metal=0.0, emit=None, etex=None, strength=0.0):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*col, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = tex; t.location = (-500, 250)
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    if nrm:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = nrm; t.location = (-700, -250)
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.location = (-350, -250); nm.inputs["Strength"].default_value = nstr
        nt.links.new(t.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if emit or etex:
        p.inputs["Emission Color"].default_value = (*(emit or (1, 1, 1)), 1)
        p.inputs["Emission Strength"].default_value = strength
        if etex:
            t = nt.nodes.new("ShaderNodeTexImage"); t.image = etex; t.location = (-500, -600)
            nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
    m.diffuse_color = (*col, 1)
    return m

MATS = {
    "WallPaint":   pbr("M_WallPaint", (0.3, 0.42, 0.55), T_wall, N_wall, 0.6, 0.85),
    "Acoustic":    pbr("M_Acoustic", (0.03, 0.03, 0.035), T_fab, N_fab, 0.8, 0.95),
    "RedLED":      pbr("M_RedLED", (0.6, 0.02, 0.01), None, None, 1, 0.4, etex=T_led, strength=2.4),
    "Carpet":      pbr("M_CarpetGrey", (0.04, 0.04, 0.045), T_carp, N_carp, 0.7, 0.97),
    "CarpetRed":   pbr("M_CarpetRed", (0.16, 0.01, 0.015), T_carpR, N_carp, 0.7, 0.95),
    "StageCarpet": pbr("M_StageCarpet", (0.01, 0.01, 0.012), T_stage, N_carp, 0.6, 0.95),
    "Ceiling":     pbr("M_CeilingTile", (0.72, 0.74, 0.78), T_ceil, N_ceil, 0.8, 0.9),
    "Black":       pbr("M_MattBlack", (0.008, 0.008, 0.01), rough=0.9),
    "Fixture":     pbr("M_FixtureBlack", (0.015, 0.015, 0.017), rough=0.45, metal=0.3),
    "Steel":       pbr("M_BrushedSteel", (0.62, 0.63, 0.66), rough=0.3, metal=1.0),
    "ACWhite":     pbr("M_ACWhite", (0.75, 0.76, 0.78), T_ac, rough=0.4),
    "Glass":       pbr("M_BoothGlass", (0.05, 0.06, 0.08), rough=0.1, emit=(0.5, 0.6, 0.85), strength=0.8),
    "LensGlow":    pbr("M_LensGlow", (1, 1, 1), rough=0.2, emit=(0.85, 0.92, 1.0), strength=30.0),
    "Lamp":        pbr("M_LampWarm", (1, 0.9, 0.75), rough=0.3, emit=(1.0, 0.88, 0.7), strength=12.0),
    "StepLED":     pbr("M_StepLED", (1, 0.6, 0.2), rough=0.3, emit=(1.0, 0.55, 0.15), strength=5.0),
    "ExitGreen":   pbr("M_ExitGreen", (0.02, 0.6, 0.15), rough=0.3, emit=(0.05, 1.0, 0.3), strength=2.5),
    "ExitText":    pbr("M_ExitText", (1, 1, 1), rough=0.3, emit=(1, 1, 1), strength=4.0),
    "Corridor":    pbr("M_CorridorGlow", (1, 0.9, 0.75), rough=0.5, emit=(1.0, 0.85, 0.65), strength=0.35),
    "Door":        pbr("M_DoorPadded", (0.16, 0.035, 0.045), T_door, N_door, 1.0, 0.7),
    "Lectern":     pbr("M_Lectern", (0.25, 0.02, 0.03), rough=0.5),
    "Brass":       pbr("M_Brass", (0.6, 0.45, 0.15), rough=0.3, metal=1.0),
}
UVS = {"Ceiling": 0.6, "Carpet": 1.0, "CarpetRed": 1.0, "StageCarpet": 1.0, "Acoustic": 0.5,
       "WallPaint": 1.5, "RedLED": 0.55, "ACWhite": 0.3, "Door": 0.5}

# ---------- batched geometry: one mesh per material ----------
BMS = {}
def add_box(group, x0, x1, y0, y1, z0, z1, rot=None, pivot=None):
    bm = BMS.setdefault(group, bmesh.new())
    vs = bmesh.ops.create_cube(bm, size=1.0)["verts"]
    x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1)); z0, z1 = sorted((z0, z1))
    for v in vs:
        v.co = Vector((x0 + (v.co.x + .5) * (x1 - x0), y0 + (v.co.y + .5) * (y1 - y0), z0 + (v.co.z + .5) * (z1 - z0)))
    if rot is not None:
        bmesh.ops.rotate(bm, verts=vs, cent=Vector(pivot), matrix=rot)
    return vs

def add_mesh(group, me, mat4):
    bm = BMS.setdefault(group, bmesh.new())
    tmp = bmesh.new(); tmp.from_mesh(me)
    bmesh.ops.transform(tmp, matrix=mat4, verts=tmp.verts)
    vm = {v: bm.verts.new(v.co) for v in tmp.verts}
    for f in tmp.faces:
        try: bm.faces.new([vm[v] for v in f.verts])
        except ValueError: pass
    tmp.free()

def text_mesh(body, size, extrude=0.002):
    cu = bpy.data.curves.new("tmp_txt", "FONT"); cu.body = body; cu.size = size
    cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = extrude
    ob = bpy.data.objects.new("tmp_txt", cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    return me

def box_uv(bm, scale=1.0):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = (c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)
            l[uv].uv = (u / scale, v / scale)

def finalize(prefix, col):
    out = []
    for grp, bm in BMS.items():
        bm.normal_update(); box_uv(bm, UVS.get(grp, 1.0))
        me = bpy.data.meshes.new(prefix + grp); bm.to_mesh(me); bm.free()
        me.materials.append(MATS[grp])
        ob = bpy.data.objects.new(prefix + grp, me); col.objects.link(ob); out.append(ob.name)
    BMS.clear()
    return out

HW, L, CEIL = H["half_w"], H["length"], H["ceil"]
shell = coll("HALL_SHELL")
au0, au1 = H["aisle_u"]; ax0, ax1 = -au1, -au0          # aisle in x: -1.48 .. -0.28

# ---------- floor, stadium tiers, aisle steps + step lights ----------
def step_led(y, ztop):
    for xa in (ax0 + 0.08, ax1 - 0.20):
        add_box("StepLED", xa, xa + 0.12, y - 0.006, y + 0.001, ztop - 0.065, ztop - 0.04)
add_box("Carpet", -HW, HW, 0, H["odc_front_y"], -0.2, 0.0)
add_box("CarpetRed", ax0, ax1, H["stage"]["y1"], H["odc_front_y"], 0.0, 0.004)
for i, row in enumerate(H["odc_rows"]):
    y0 = H["odc_front_y"] + i * H["row_pitch"]
    y1 = y0 + H["row_pitch"] + (0.4 if row == "C" else 0.0)
    z = i * H["rise"]
    add_box("Carpet", -HW, ax0, y0, y1, -0.2, z); add_box("Carpet", ax1, HW, y0, y1, -0.2, z)
    add_box("CarpetRed", ax0, ax1, y0, y1, -0.2, z + 0.004)
    add_box("Fixture", ax0, ax1, y0 - 0.005, y0 + 0.035, z - 0.01, z + 0.007)       # step nosing
    if i > 0: step_led(y0, z)
WELL_Y = L - H["stair"]["n"] * H["stair"]["tread"]          # sunken stair well in the aisle behind row A
for name, b in H["box_rows"].items():
    add_box("Carpet", -HW, ax0, b["y0"], b["y1"], -0.2, b["z"]); add_box("Carpet", ax1, HW, b["y0"], b["y1"], -0.2, b["z"])
    add_box("CarpetRed", ax0, ax1, b["y0"], b["y1"], -0.2, b["z"] + 0.004)
# intermediate aisle steps so every riser is ~0.2 m
for (yf, ztop) in ((13.62, 1.32), (13.9, 1.52), (15.12, 1.72), (15.4, 1.92)):
    add_box("CarpetRed", ax0, ax1, yf, yf + 0.28, -0.2, ztop + 0.004)
    add_box("Fixture", ax0, ax1, yf - 0.005, yf + 0.035, ztop - 0.01, ztop + 0.007)
    step_led(yf, ztop)

# ---------- ENTRANCE: door in the back wall, behind row A. Climb n steps UP to a landing level with row A ----------
st, dr = H["stair"], H["door"]
zA = H["box_rows"]["A"]["z"]; sill = dr["sill"]; dtop = sill + dr["h"]; n, R, TR = st["n"], st["rise"], st["tread"]
y_plat0 = H["box_rows"]["A"]["y1"]            # back edge of row A
y_well = L - n * TR                           # where the stairs arrive on the landing
# landing behind row A, same level as row A (full width); red runner on the aisle line
add_box("Carpet", -HW, ax0, y_plat0, y_well, -0.2, zA); add_box("Carpet", ax1, HW, y_plat0, y_well, -0.2, zA)
add_box("CarpetRed", ax0, ax1, y_plat0, y_well, -0.2, zA + 0.004)
# raised floor either side of the stair well
add_box("Carpet", -HW, ax0, y_well, L, -0.2, zA); add_box("Carpet", ax1, HW, y_well, L, -0.2, zA)
# the stair well: landing inside the door (k=0) + steps 1..n-1; step n is the landing above
for k in range(0, n):
    top = sill + k * R; yb = L - k * TR; yf = yb - TR
    add_box("CarpetRed", ax0, ax1, yf, yb, -0.2, top + 0.004)
for k in range(1, n + 1):                      # nosing + riser lights facing the door
    top = sill + k * R; yb = L - k * TR
    add_box("Fixture", ax0, ax1, yb - 0.035, yb + 0.005, top - 0.01, top + 0.007)
    for xa in (ax0 + 0.08, ax1 - 0.20):
        add_box("StepLED", xa, xa + 0.12, yb - 0.001, yb + 0.006, top - 0.065, top - 0.04)
# guard rails around the well on the landing level
for xg in (ax0 - 0.04, ax1 + 0.04):
    add_box("Steel", xg - 0.02, xg + 0.02, y_well + 0.05, L - 0.1, zA + 0.98, zA + 1.02)
    yy = y_well + 0.08
    while yy < L - 0.1:
        add_box("Steel", xg - 0.015, xg + 0.015, yy - 0.015, yy + 0.015, zA, zA + 1.0); yy += 0.6
# handrails (brushed steel) rising from the door up to row A
y_s, y_e = L - n * TR - 0.05, L - 0.08
z_s, z_e = zA + 0.9, sill + 0.9
ang = math.atan2(z_e - z_s, y_e - y_s); ln = math.hypot(y_e - y_s, z_e - z_s)
for xr in (ax0 + 0.05, ax1 - 0.05):
    yc, zc = (y_s + y_e) / 2, (z_s + z_e) / 2
    add_box("Steel", xr - 0.02, xr + 0.02, yc - ln / 2, yc + ln / 2, zc - 0.02, zc + 0.02,
            rot=Matrix.Rotation(ang, 3, "X"), pivot=(xr, yc, zc))
    for tt in (0.06, 0.5, 0.94):
        py = y_s + (y_e - y_s) * tt; pz = z_s + (z_e - z_s) * tt
        k = min(n, max(0, int((L - py) / TR)))
        floor = zA if k >= n else sill + k * R
        add_box("Steel", xr - 0.015, xr + 0.015, py - 0.015, py + 0.015, floor, pz)
# back wall with the door opening
x0, x1 = dr["x0"], dr["x1"]
add_box("WallPaint", -HW, x0, L, L + 0.15, -0.2, CEIL)
add_box("WallPaint", x1, HW, L, L + 0.15, -0.2, CEIL)
add_box("WallPaint", x0, x1, L, L + 0.15, dtop, CEIL)
add_box("WallPaint", x0, x1, L, L + 0.15, -0.2, sill)
# steel door frame
add_box("Steel", x0 - 0.08, x0, L - 0.04, L + 0.15, sill, dtop + 0.08)
add_box("Steel", x1, x1 + 0.08, L - 0.04, L + 0.15, sill, dtop + 0.08)
add_box("Steel", x0 - 0.08, x1 + 0.08, L - 0.04, L + 0.15, dtop, dtop + 0.08)
# corridor behind (dimly lit lobby passage) + opened padded doors
cx0, cx1, cy1 = x0 - 1.1, x1 + 1.1, L + 3.2
add_box("Carpet", cx0, cx1, L + 0.15, cy1, sill - 0.2, sill)
add_box("Black", cx0 - 0.1, cx0, L + 0.15, cy1, sill, sill + 2.8)
add_box("Black", cx1, cx1 + 0.1, L + 0.15, cy1, sill, sill + 2.8)
add_box("Black", cx0, cx1, L + 0.15, cy1, sill + 2.8, sill + 2.9)
add_box("Corridor", cx0, cx1, cy1, cy1 + 0.1, sill, sill + 2.8)
leaf = (x1 - x0) / 2
add_box("Door", x0 - 0.06, x0, L + 0.17, L + 0.17 + leaf, sill + 0.01, dtop - 0.02)
add_box("Door", x1, x1 + 0.06, L + 0.17, L + 0.17 + leaf, sill + 0.01, dtop - 0.02)
add_box("Brass", x0 + 0.0, x0 + 0.02, L + 0.17 + leaf - 0.15, L + 0.17 + leaf - 0.12, sill + 0.9, sill + 1.3)
add_box("Brass", x1 - 0.02, x1, L + 0.17 + leaf - 0.15, L + 0.17 + leaf - 0.12, sill + 0.9, sill + 1.3)
# EXIT sign above the door
xm = (x0 + x1) / 2
add_box("ExitGreen", xm - 0.22, xm + 0.22, L - 0.07, L, dtop + 0.16, dtop + 0.34)
add_mesh("ExitText", text_mesh("EXIT", 0.13), Matrix.Translation((xm, L - 0.072, dtop + 0.25)) @ Matrix.Rotation(math.radians(90), 4, "X"))

# ---------- ceiling ----------
add_box("Ceiling", -HW, HW, 0, L, CEIL, CEIL + 0.1)

# ---------- front wall, stage, podium, oil-lamp stand ----------
add_box("Black", -HW, HW, -0.15, 0.0, 0, CEIL)
sg = H["stage"]
add_box("StageCarpet", -HW + 0.4, HW - 0.4, sg["y0"], sg["y1"], 0, sg["h"])
add_box("Fixture", -HW + 0.4, HW - 0.4, sg["y1"] - 0.02, sg["y1"] + 0.02, sg["h"] - 0.05, sg["h"])
add_box("StageCarpet", -0.9, 0.9, sg["y1"], sg["y1"] + 0.35, 0, 0.22)
add_box("Lectern", -5.0, -4.45, 1.0, 1.45, sg["h"], sg["h"] + 1.15)
add_box("Brass", -5.05, -4.40, 0.95, 1.50, sg["h"] + 1.15, sg["h"] + 1.19)
add_box("Brass", 4.55, 4.65, 1.2, 1.3, sg["h"], sg["h"] + 1.4)
add_box("Brass", 4.35, 4.85, 1.0, 1.5, sg["h"] + 1.4, sg["h"] + 1.45)
add_box("Brass", 4.45, 4.75, 1.1, 1.4, sg["h"], sg["h"] + 0.03)

# ---------- side walls ----------
pil = H["pillars"]; PW, PD = 0.45, 0.32
bays = [0.0] + pil + [L]
for s in (-1, 1):
    wx = s * HW
    inward = lambda d: (wx, wx - s * d)
    add_box("WallPaint", wx, wx + s * 0.15, 0, L, -0.2, CEIL)
    add_box("WallPaint", *inward(0.40), 0, L, 2.95, 3.30)
    add_box("WallPaint", *inward(0.12), 0, L, 3.85, 4.00)
    for kk in range(len(bays) - 1):
        ya = bays[kk] + (PW / 2 if kk > 0 else 0.0)
        yb = bays[kk + 1] - (PW / 2 if kk < len(bays) - 2 else 0.0)
        add_box("Acoustic", *inward(0.06), ya + 0.12, yb - 0.12, 0.45, 2.85)
        add_box("Fixture", *inward(0.02), ya + 0.08, yb - 0.08, 0.41, 2.89)          # panel frame shadow line
        add_box("RedLED", *inward(0.03), ya, yb, 3.30, 3.85)
        add_box("Acoustic", *inward(0.06), ya + 0.15, yb - 0.15, 4.15, CEIL - 0.3)
        add_box("Fixture", *inward(0.02), ya + 0.11, yb - 0.11, 4.11, CEIL - 0.26)
        if kk in (1, 3):
            ym = (ya + yb) / 2
            add_box("ACWhite", *inward(0.30), ym - 0.5, ym + 0.5, 3.32, 3.62)
            add_box("Fixture", *inward(0.31), ym - 0.45, ym + 0.45, 3.33, 3.36)
    for py in pil:
        add_box("WallPaint", *inward(PD), py - PW / 2, py + PW / 2, -0.2, CEIL)
        add_box("Fixture", *inward(0.36), py - 0.08, py + 0.08, 2.80, 2.95)
        add_box("Lamp",    *inward(0.34), py - 0.06, py + 0.06, 2.78, 2.80)
        fx = wx - s * (PD + 0.12)
        add_box("Fixture", fx - 0.12, fx + 0.12, py - 0.12, py + 0.12, 5.05, 5.35)
        add_box("Fixture", wx - s * PD, fx, py - 0.04, py + 0.04, 5.15, 5.25)        # fan bracket
        for bl in range(3):
            rot = Matrix.Rotation(math.radians(90 + bl * 120), 3, "X")
            add_box("Fixture", fx - s * 0.16, fx - s * 0.18, py - 0.06, py + 0.06, 5.2, 5.2 + 0.55, rot=rot, pivot=(fx - s * 0.17, py, 5.2))
        add_box("Fixture", *inward(PD + 0.30), py + PW / 2 + 0.05, py + PW / 2 + 0.40, 4.35, 4.90)

# ---------- back wall: acoustic panels, booth ledge, projector port ----------
add_box("Acoustic", -HW + 0.3, x0 - 0.25, L - 0.06, L, 2.1, 5.0)
add_box("Acoustic", x1 + 0.25, HW - 0.3, L - 0.06, L, 2.1, 5.0)
add_box("WallPaint", -HW, HW, L - 0.45, L, 5.05, 5.3)                    # booth ledge
add_box("Acoustic", -HW + 0.3, HW - 0.3, L - 0.06, L, 5.3, CEIL - 0.3)
pj = H["projector"]
add_box("Fixture", pj["x0"] - 0.08, pj["x1"] + 0.08, L - 0.08, L - 0.02, pj["z0"] - 0.08, pj["z1"] + 0.08)
add_box("Glass", pj["x0"], pj["x1"], L - 0.09, L - 0.03, pj["z0"], pj["z1"])
pxm, pzm = (pj["x0"] + pj["x1"]) / 2, (pj["z0"] + pj["z1"]) / 2
add_box("LensGlow", pxm - 0.07, pxm + 0.07, L - 0.10, L - 0.09, pzm - 0.07, pzm + 0.07)
add_box("Fixture", 1.35, 1.95, L - 0.08, L - 0.02, 5.55, 6.0)
add_box("Glass", 1.4, 1.9, L - 0.09, L - 0.03, 5.6, 5.95)
bpy.context.scene["PROJECTOR_LENS"] = json.dumps([pxm, L - 0.1, pzm])

shell_objs = finalize("SHELL_", shell)

# ---------- curved screen ----------
sc = H["screen"]; seg = 48; half = sc["w"] / 2
me = bpy.data.meshes.new("SCREEN"); bm = bmesh.new(); uvl = bm.loops.layers.uv.verify()
cols = []
for i in range(seg + 1):
    x = -half + sc["w"] * i / seg; y = sc["y"] + sc["sag"] * (x / half) ** 2
    cols.append((bm.verts.new((x, y, sc["z0"])), bm.verts.new((x, y, sc["z0"] + sc["h"]))))
for i in range(seg):
    (b0, t0), (b1, t1) = cols[i], cols[i + 1]
    f = bm.faces.new((b0, t0, t1, b1))
    for l in f.loops:
        l[uvl].uv = ((half - l.vert.co.x) / sc["w"], (l.vert.co.z - sc["z0"]) / sc["h"])
bm.to_mesh(me); bm.free()
me.materials.append(pbr("M_Screen", (0.85, 0.86, 0.9), rough=0.5, emit=(0.75, 0.82, 1.0), strength=1.2))
scr = bpy.data.objects.new("SCREEN", me); shell.objects.link(scr)
add_box("Black", -half - 0.4, half + 0.4, sc["y"] + sc["sag"] + 0.05, sc["y"] + sc["sag"] + 0.15, 0, sc["z0"] - 0.02)
finalize("SHELL_ScreenMask_", shell)
result = {"shell": shell_objs + ["SCREEN"], "door_sill": sill}
