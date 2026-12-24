"""Run from the repo root with blender -b --factory-startup -P tools/trophy.py."""
import bpy as b
from math import pi, sin, cos
from mathutils import Vector
from pathlib import Path
import tempfile
import subprocess

b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples = 32
s.cycles.use_denoising = True
prefs = b.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    if any(d.use for d in prefs.devices):
        s.cycles.device = 'GPU'
except TypeError:
    pass
s.render.film_transparent = True
s.render.resolution_x = s.render.resolution_y = 1200
s.render.resolution_percentage = 100
s.world = b.data.worlds.new('Studio')
s.world.color = (.22,.16,.18)
s.view_settings.look = 'AgX - Medium High Contrast'

def finish(name, color, metal, rough):
    m = b.data.materials.new(name)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for key,val in [('Base Color', (*color,1)), ('Metallic',metal), ('Roughness',rough)]:
        shader.inputs[key].default_value = val
    return m

gold = finish('Champagne gold',(1,.51,.065),.91,.2)
light = finish('Polished trim',(1,.72,.24),.88,.16)
ink = finish('Midnight enamel',(.012,.008,.035),.48,.24)
black = finish('Lettering',(.006,.003,.01),.1,.5)

def detail(o,m,bevel=0):
    o.data.materials.append(m)
    if bevel:
        mod = o.modifiers.new('Edge glints','BEVEL')
        mod.width,mod.segments = bevel,4
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o

def mesh(name,v,f,m,bevel=0):
    data = b.data.meshes.new(name)
    data.from_pydata(v,[],f)
    o = b.data.objects.new(name,data)
    s.collection.objects.link(o)
    return detail(o,m,bevel)

def spin(name,profile,m):
    n = 192
    verts, faces = [],[]
    for j,row in enumerate(profile):
        for i in range(n):
            a = 2*pi*i/n
            r = row[0] + (row[2]*cos(16*a) if len(row)>2 else 0)
            verts.append((r*cos(a),r*sin(a),row[1]))
            if j:
                k = (j-1)*n+i
                l = (j-1)*n+(i+1)%n
                faces.append((k,l,l+n,k+n))
    o = mesh(name,verts,faces,m)
    for p in o.data.polygons:
        p.use_smooth = True

def box(loc,dims,m,edge):
    b.ops.mesh.primitive_cube_add(location=loc)
    o = b.context.object
    o.dimensions = dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    detail(o,m,edge)

def band(r,z,t,m=light):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=(0,0,z),major_segments=128,minor_segments=20)
    detail(b.context.object,m)
    b.ops.object.shade_smooth()

def relief(name,points,y,depth,m,edge):
    n = len(points)
    v = [(x,d,z) for d in (y,y+depth) for x,z in points]
    f = [tuple(range(n)),tuple(reversed(range(n,2*n)))]
    f += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    mesh(name,v,f,m,edge)

box((0,0,-.07),(2.4,1.58,.18),ink,.07)
box((0,0,.04),(2.34,1.52,.075),light,.022)
box((0,0,.4),(2.22,1.41,.68),ink,.055)
box((0,0,.76),(2.32,1.48,.09),gold,.03)
spin('Stem',[(.01,.8),(.74,.8),(.74,.88),(.64,.94),(.49,.98),(.32,1.13),(.23,1.33),(.23,1.54),(.32,1.76),(.5,1.88)],gold)
band(.71,.88,.042)
band(.28,1.34,.055)
band(.28,1.51,.052)
band(.255,1.426,.06,ink)
spin('Fluted chalice',[(.01,1.76),(.37,1.76),(.6,1.89,.018),(.87,2.12,.042),(1.05,2.42,.047),(1.17,2.8,.022),(1.23,3.22),(1.31,3.72),(1.41,4.04),(1.41,4.11),(1.31,4.11),(1.21,3.75),(1.12,3.2),(.98,2.65),(.84,2.37),(.57,2.12),(.01,2)],gold)
band(1.39,4.1,.075)
band(1.327,3.86,.065,ink)
band(1.354,3.94,.024)
band(1.309,3.78,.028)
band(.51,1.86,.055)
for sign in (-1,1):
    def wing(pts,y,d,m):
        relief('Phoenix wing',[(sign*x,z) for x,z in pts[::sign]],y,d,m,.034)
    wing([(.83,2.12),(1.45,2.32),(1.94,2.86),(2.35,4.16),(1.69,3.78),(1.19,3.68),(1.18,3.43),(1.95,3.66),(1.7,2.93),(1.34,2.53),(.93,2.35)],-.13,.26,gold)
    wing([(1.42,2.43),(2.16,2.91),(2.39,3.55),(1.79,3.02)],-.055,.16,light)
    wing([(1.03,2.17),(1.79,2.32),(2.14,2.71),(1.52,2.48)],-.05,.12,gold)
for r,y,m in [(.709,-1.19,gold),(.66,-1.27,light),(.606,-1.3,ink)]:
    b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=.13,location=(0,y,3.09),rotation=(pi/2,0,0))
    detail(b.context.object,m,.024)
def badge(name,path,width,y,z):
    mat = finish(name,(1,1,1),0,.52)
    nodes = mat.node_tree.nodes
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Specular IOR Level'].default_value = .08
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = b.data.images.load(str(path))
    tex.image.pack()
    for output,slot in [('Color','Base Color'),('Alpha','Alpha')]:
        mat.node_tree.links.new(tex.outputs[output],shader.inputs[slot])
    b.ops.mesh.primitive_plane_add(size=width,location=(0,y,z),rotation=(pi/2,0,0))
    b.context.object.scale.y = tex.image.size[1]/tex.image.size[0]
    detail(b.context.object,mat)

badge('MES crest',Path.cwd()/'public'/'mes-crest.png',.96,-1.369,3.13)
with tempfile.TemporaryDirectory() as folder:
    logo = Path(folder)/'techzest.png'
    subprocess.run(['node','-e',"require('sharp')('public/techzest-2027-v2.svg').resize(1400).toFile(process.argv[1])",str(logo)],check=True)
    badge('TechZest 2027',logo,1.85,-.71,.405)

def aim(o,pos):
    o.location = pos
    o.rotation_euler = (Vector((0,0,2.08))-o.location).to_track_quat('-Z','Y').to_euler()

for pos,w,h,power,col in [
    ((-4,-4,6),2,6,650,(1,.83,.56)),((4,-3,4),1,6,520,(1,.92,.78)),
    ((-2,3,5),3,4,950,(1,.48,.14)),((3,2,6),2,5,820,(.52,.69,1)),
    ((0,-4,7),4,1,350,(1,1,1)),((-1,-5,1),.45,3,125,(1,.64,.25))]:
    b.ops.object.light_add(type='AREA')
    o = b.context.object
    aim(o,pos)
    o.data.shape,o.data.size,o.data.size_y,o.data.energy,o.data.color = 'RECTANGLE',w,h,power,col
b.ops.object.camera_add()
s.camera = b.context.object
aim(s.camera,(2.35,-14,4.65))
s.camera.data.type = 'ORTHO'
s.camera.data.ortho_scale = 5.12
s.render.filepath = str(Path(tempfile.gettempdir())/'techzest-cup.png')
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'tools'/'techzest-cup.blend'),compress=True)
b.ops.render.render(write_still=True)
