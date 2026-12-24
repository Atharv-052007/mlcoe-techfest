"""Export the embedded trophy meshes for the timeline from techzest-cup.blend."""
from pathlib import Path
import bpy

bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if len(obj.data.polygons) > 1000:
        simplify = obj.modifiers.new('Web silhouette', 'DECIMATE')
        simplify.ratio = .19 if obj.name.startswith('Torus') else .48
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)

for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        obj.select_set(True)
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.context.object.name = 'TechZest Cup'
for image in bpy.data.images:
    if image.packed_file and image.size[0] > 512:
        image.scale(512,round(512*image.size[1]/image.size[0]))
        image.pack()
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'public'/'shrine-cup.glb'),
    use_selection=True, export_animations=False, export_texcoords=True)
