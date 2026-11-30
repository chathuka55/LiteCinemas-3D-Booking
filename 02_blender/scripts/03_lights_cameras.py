
# ==========================================================
#  LITE CINEMAS - 3D HALL BUILD  |  Part 3: Lights, cameras, render setup, save
# ==========================================================
import bpy, math, os, json
from mathutils import Vector

ROOT = os.path.join(os.path.expanduser("~"), "Downloads", "LiteCinemas-3D-Booking")
H = json.loads(bpy.context.scene["HALL"])
sc = bpy.context.scene
HW, L, CEIL = H["half_w"], H["length"], H["ceil"]

for cname in ("LIGHTS", "CAMERAS"):
    c = bpy.data.collections.get(cname)
    if c:
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
def coll(name):
    c = bpy.data.collections.new(name); sc.collection.children.link(c); return c
lc, cc = coll("LIGHTS"), coll("CAMERAS")

def light(name, kind, loc, energy, color, rot=(0, 0, 0), size=None, spot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy; ld.color = color
    if size and kind == "AREA":
        ld.shape = "RECTANGLE"; ld.size, ld.size_y = size
    if spot and kind == "SPOT":
        ld.spot_size = math.radians(spot); ld.spot_blend = 0.6
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc; ob.rotation_euler = rot
    lc.objects.link(ob)
    return ob

# blue ceiling wash (the hall reads blue in every photo)
for i, y in enumerate((3.0, 7.5, 12.0, 15.5, 18.4)):
    light(f"L_CeilWash_{i}", "AREA", (0, y, CEIL - 0.6), 260, (0.45, 0.6, 1.0), rot=(math.pi, 0, 0), size=(11, 3.2))
    light(f"L_CeilBounce_{i}", "AREA", (0, y, CEIL - 0.8), 90, (0.55, 0.7, 1.0), rot=(0, 0, 0), size=(11, 3.2))
# warm downlights under the ledge on every pillar
for s in (-1, 1):
    for i, py in enumerate(H["pillars"]):
        light(f"L_Pillar_{'R' if s < 0 else 'L'}{i}", "SPOT", (s * (HW - 0.34), py, 2.75), 90, (1.0, 0.88, 0.72),
              rot=(0, 0, 0), spot=75)
    # red glow spill from the LED band
    light(f"L_RedSpill_{s}", "AREA", (s * (HW - 0.5), L / 2, 3.55), 120, (1.0, 0.05, 0.03),
          rot=(0, s * math.radians(90), 0), size=(0.4, L))
# screen spill
light("L_Corridor", "POINT", (-0.88, L + 1.6, H["door"]["sill"] + 2.2), 25, (1.0, 0.85, 0.65))
light("L_BoothBeam", "SPOT", (-0.5, L + 0.2, 5.8), 40, (0.85, 0.9, 1.0), rot=(math.radians(-90), 0, 0), spot=20)
light("L_ScreenSpill", "AREA", (0, 2.2, 4.1), 900, (0.7, 0.8, 1.0), rot=(math.radians(-90), 0, 0), size=(12, 5))

sc.world = sc.world or bpy.data.worlds.new("World")
sc.world.use_nodes = True
bg = sc.world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.004, 0.006, 0.012, 1); bg.inputs[1].default_value = 1.0

def cam(name, loc, target, lens):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.sensor_width = 36
    ob = bpy.data.objects.new(name, cd); ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cc.objects.link(ob); return ob

SCREEN_C = (0, 1.1, 4.1)
cams = {
    "CAM_Photo1_BackCentre": cam("CAM_Photo1_BackCentre", (-0.6, 13.8, 2.9), (0, 1.0, 2.9), 18),   # like photos 1 & 7
    "CAM_Photo6_FrontLookBack": cam("CAM_Photo6_FrontLookBack", (0.3, 2.6, 1.6), (-0.3, 17, 2.3), 16),
    "CAM_Photo4_FrontSide": cam("CAM_Photo4_FrontSide", (-6.6, 3.0, 1.7), (0.0, 16.0, 1.2), 18),
    "CAM_Photo2_BoxLookFront": cam("CAM_Photo2_BoxLookFront", (-2.8, 16.6, 3.6), (4.0, 1.5, 3.4), 16),
    "CAM_SeatCloseup": cam("CAM_SeatCloseup", (-2.9, 7.25, 1.55), (-2.0, 9.2, 0.75), 35),
    "CAM_Entrance": cam("CAM_Entrance", (-3.2, 14.0, 3.6), (-0.9, 19.2, 2.0), 22),
    "CAM_Photo7_FrontLookBack2": cam("CAM_Photo7_FrontLookBack2", (-0.8, 3.2, 1.5), (-0.6, 17, 3.4), 18),
    "CAM_POV_F8": cam("CAM_POV_F8", (-1.76, 10.07, 1.82), SCREEN_C, 24),
}
sc.camera = cams["CAM_Photo1_BackCentre"]

# render settings
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        sc.render.engine = eng; break
    except Exception:
        pass
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.resolution_percentage = 100
try:
    sc.eevee.taa_render_samples = 48
    sc.eevee.use_raytracing = True
    sc.eevee.use_shadows = True
except Exception as e:
    print(e)
sc.view_settings.view_transform = "Khronos PBR Neutral"
try:
    sc.view_settings.look = "None"
except Exception:
    pass
sc.view_settings.exposure = 0.0

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "02_blender", "cinema_hall.blend"))
result = {"engine": sc.render.engine, "cams": list(cams), "lights": len(lc.objects), "saved": bpy.data.filepath}
