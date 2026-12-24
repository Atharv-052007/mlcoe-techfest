import bpy
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj.name.startswith(('Night market','Market lane','Evening express','TechZest | street camera')):
        obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'avenue.glb'),use_selection=True,export_cameras=True,export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_force_sampling=True)
