
# ==========================================================
#  LITE CINEMAS  |  Part 4: Export web assets (GLB + seats.json)
#  cinema_shell.glb : hall + screen + box partitions (seats NOT included)
#  seat.glb         : one seat + one end-armrest  -> instanced on the web (1 draw call / material)
#  cinema_full.glb  : everything, for quick previews (e.g. gltf-viewer.donmccurdy.com)
# ==========================================================
import bpy, os, json
ROOT = os.path.join(os.path.expanduser("~"), "Downloads", "LiteCinemas-3D-Booking")
EXP = os.path.join(ROOT, "03_exports")
sc = bpy.context.scene

def select(objs):
    for o in sc.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

def export(path, objs):
    select(objs)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True,
                              export_apply=True, export_lights=False, export_cameras=False,
                              export_yup=True, export_extras=False,
                              export_image_format="JPEG", export_jpeg_quality=80)
    return round(os.path.getsize(path) / 1024, 1)

shell = [o for o in sc.objects if o.type == "MESH" and (o.name.startswith("SHELL_") or o.name in ("SCREEN", "BOX_PARTITIONS"))]
sizes = {"cinema_shell.glb": export(os.path.join(EXP, "cinema_shell.glb"), shell)}

# single seat at origin
tmp_c = bpy.data.collections.new("_EXPORT_TMP"); sc.collection.children.link(tmp_c)
s = bpy.data.objects.new("SEAT", bpy.data.meshes["SEAT_MESH"]); tmp_c.objects.link(s)
e = bpy.data.objects.new("SEAT_END", bpy.data.meshes["SEAT_END_MESH"]); tmp_c.objects.link(e); e.location = (-0.28, 0, 0)
sizes["seat.glb"] = export(os.path.join(EXP, "seat.glb"), [s, e])
bpy.data.objects.remove(s); bpy.data.objects.remove(e); bpy.data.collections.remove(tmp_c)

allm = [o for o in sc.objects if o.type == "MESH"]
sizes["cinema_full.glb"] = export(os.path.join(EXP, "cinema_full.glb"), allm)

# end-armrest positions for instancing + fix coordinate note
lay = json.loads(sc["SEAT_LAYOUT"])
lay["coords"] = ("glTF / three.js, Y-up, metres. The screen is at z~-1, the audience sits at z -4..-17, "
                 "so a seated viewer looks towards +Z. three = (blender.x, blender.z, -blender.y).")
lay["seatEnds"] = [[round(o.location.x, 3), round(o.location.z, 3), round(-o.location.y, 3)]
                   for o in bpy.data.collections["SEATS"].objects if o.name.startswith("SEAT_END")]
lay["assets"] = {"shell": "cinema_shell.glb", "seat": "seat.glb (node SEAT = seat, SEAT_END = end armrest)",
                 "screenMesh": "SCREEN (UV 0..1, u=0 on the viewer's left) - apply a VideoTexture here"}
json.dump(lay, open(os.path.join(EXP, "seats.json"), "w", encoding="utf-8"), indent=1)
sizes["seats.json"] = round(os.path.getsize(os.path.join(EXP, "seats.json")) / 1024, 1)

tris = sum(len(o.data.loop_triangles) if o.data.calc_loop_triangles() is None else 0 for o in shell)
bpy.ops.wm.save_mainfile()
result = {"sizes_kb": sizes, "shell_tris": tris, "seat_tris": len(bpy.data.meshes["SEAT_MESH"].loop_triangles)}