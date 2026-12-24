from pathlib import Path
import bpy as b
from mathutils import Vector
root=Path(__file__).resolve().parent
s=b.context.scene
with b.data.libraries.load(str(root/'LanternTower.blend')) as (src,dst):
 dst.objects=src.objects
for o in dst.objects:
 s.collection.objects.link(o)
 o.location=(13,138,0)
 o.rotation_euler.z=-.19
cam=b.data.objects.new('Check',b.data.cameras.new('Check'));s.collection.objects.link(cam);s.camera=cam
cam.location=(-6.23,75.05,40.65)
cam.rotation_euler=(Vector((13,138,23))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=17.9
cam.data.clip_end=300
s.render.engine='BLENDER_WORKBENCH'
s.display.shading.color_type='MATERIAL'
s.display.shading.light='FLAT'
s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
s.render.filepath='//summit-check.png'
b.ops.render.render(write_still=True)
