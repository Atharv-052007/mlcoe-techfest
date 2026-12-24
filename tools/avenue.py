import bpy as b, json, math, random
from mathutils import Vector, Matrix
from pathlib import Path
root=Path(__file__).resolve().parent
data=json.loads((root/'avenue.json').read_text())
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage=3840,2160,100
s.render.fps=30
s.frame_end=301
random.seed(7)
def matrix(v):return Matrix([v[i:i+4] for i in range(0,16,4)]).transposed()
def xyz(v):return Vector((v[0],-v[2],v[1]))
def obj(name,d):
 o=b.data.objects.new(name,d);s.collection.objects.link(o);return o
palette={}
def mat(hex):
 if hex in palette:return palette[hex]
 m=b.data.materials.new(hex);m.use_nodes=True
 rgb=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 m.diffuse_color=rgb
 p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 p.inputs['Base Color'].default_value=rgb
 if hex in ['ffab58','ffdf9c','ff767e','83d8ef','ff683f','ffd77e','fff1cf','ff567e'] or (hex.startswith('f') and int(hex[2:4],16)>=60 and int(hex[4:],16)<100):
  p.inputs['Emission Color'].default_value=rgb;p.inputs['Emission Strength'].default_value=1.15
 palette[hex]=m
 return m
verts=[];faces=[];colors=[]
def poly(points,indices,col):
 n=len(verts);verts.extend(points)
 for f in indices:faces.append(tuple(n+i for i in f));colors.append(col)
def flush(name):
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces)
 keys=list(dict.fromkeys(colors))
 for k in keys:mesh.materials.append(mat(k))
 for p,c in zip(mesh.polygons,colors):p.material_index=keys.index(c)
 mesh.update();verts.clear();faces.clear();colors.clear()
 return obj(name,mesh)
corners=[Vector((x,y,z))*.5 for z in [-1,1] for y in [-1,1] for x in [-1,1]]
def cube(M,c):
 poly([xyz(M@v) for v in corners],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],c)
def box(x,y,z,w,h,d,c):
 cube(F@Matrix.Translation((x,y,z))@Matrix.Diagonal((w,h,d,1)),c)
for m,c in data['city']:cube(matrix(m),c)
base=flush('Market lane | storefronts and gates')
apartments=[]
def apartment(x,h,style):
 body=['39395a','464561','413958','4e4059'][style]
 box(x,h/2,0,6,h,6.7,body)
 # Recessed light wells, stacked balconies and dark balcony rails.
 for level in range(1,int(h/2.65)):
  k=level*2.65
  for side in [-1,1]:
   for j in [-1.86,0,1.86]:
    pane=random.choice(['ffd77e','22213b','30314f','ffdf9c','83d8ef','272b47'])
    box(x+j,k,side*3.365,1.18,1.16,.055,pane)
    box(x+side*3.015,k,j,.05,1.17,1.2,pane)
   box(x,k-.81,side*3.54,5.93,.15,.54,'251f39')
   box(x,k-.25,side*3.78,5.93,.07,.075,'827492')
   for j in (-2.8,0,2.8):box(x+j,k-.52,side*3.78,.08,.58,.08,'24223d')
   box(x+side*3.08,k-.82,0,.19,.16,6.7,'24223d')
 # Parapets, rooftop access, ventilator grilles and a beacon.
 for side in (-1,1):
  box(x+side*2.94,h+.19,0,.13,.4,6.7,'817893')
  box(x,h+.19,side*3.29,6,.4,.13,'817893')
 box(x-.83,h+.88,-.8,2.7,1.76,2.85,'24223d')
 box(x-.83,h+1.8,-.8,2.95,.15,3.1,'827492')
 for j in (-1,1):
  box(x+1.57,h+.41,j*1.21,1.4,.82,1.6,'646080')
  for v in range(-2,3):box(x+1.57,h+.84,j*1.21+v*.23,1,.05,.13,'24223d')
 if style%2:
  box(x-1,h+3,0,.09,4,.09,'24223d')
  box(x-1,h+4.2,0,2,.08,.08,'827492')
  box(x-1,h+5,0,.2,.22,.2,'ff567e')

for i,f in enumerate(data['frames'][:18]):
 F=matrix(f)
 for a in (-1,1):
  if i in [6,7]:continue
  # Skip sites where the inner radius of the bend compresses adjacent lots.
  centre=F@Vector((17*a,0,0))
  if (centre-Vector((13,0,-138))).length>36 and all((centre-v).length>6.6 for v in apartments):
   apartments.append(centre)
   apartment(17*a,random.uniform(15,30),i%4)
  floors=2+((i*3+(2 if a==1 else 0))*7%5)
  for side in [-1,1]:
   box(9*a,floors*2.9+.13,side*3.32,6,.28,.16,'817893')
   for floor in range(1,floors):
    for j in (-1.7,0,1.7):
     box(9*a+j,1.5+floor*2.9,side*3.46,1.07,1.2,.06,random.choice(['ffd77e','24223d','565780']))
    box(9*a,floor*2.9,side*3.49,6,.16,.23,'24223d')
   box(10.7*a,floors*2.9+.36,side*1.6,1.18,.72,1.3,'646080')
   box(10.7*a,floors*2.9+.74,side*1.6,.8,.06,.83,'24223d')
  for j in range(13):
   box(5.32*a,2.86,j*.5-3,1.45,.12,.48,'bf3944' if (j+i)%2 else 'fff0c2')
  for j in (-1,1):
   box(5.53*a,.51,j*2.9,.65,1,.45,'422639')
   box(5.18*a,.55,j*2.9,.06,.77,.38,'ffdf9c')
  for level in (3.12,):
   box(5.31*a,level,0,.12,.1,6.45,'201e39')
   box(5.31*a,level+.68,0,.09,.07,6.45,'201e39')
   for j in range(-6,7):box(5.31*a,level+.34,j*.5,.045,.68,.045,'201e39')
details=flush('Night market | balconies and skyline')
# The browser instances the same shade separately for dynamic lighting.
for i in range(0,len(data['lanterns']),3):
 x,y,z=data['lanterns'][i:i+3]
 for (r,h,c),(rr,hh,cc) in zip(data['profile'],data['profile'][1:]):
  ring=[xyz((x+rad*math.sin(k*math.pi/10),y+height,z+rad*math.cos(k*math.pi/10))) for rad,height in [(r,h),(rr,hh)] for k in range(20)]
  poly(ring,[(k,(k+1)%20,(k+1)%20+20,k+20) for k in range(20)],format(c,'06x'))
flush('Paper lanterns')
b.ops.object.select_all(action='DESELECT')
details.select_set(True)

# Vehicle coordinates: X along the viaduct, Y across the track, Z above the axles.
def metro():
    shell='e4e0db';ink='151c34';glass='244464';steel='697492';red='d53245'
    def panel(x,y,z,w,d,h,c):
        cube(Matrix.Translation((x,z,-y))@Matrix.Diagonal((w,h,d,1)),c)
    def axle(x,y,z,r,d,c):
        v=[(x+r*math.cos(i*math.pi/8),y+offset,z+r*math.sin(i*math.pi/8))
           for offset in [-d/2,d/2] for i in range(16)]
        poly(v,[(i,i+16,(i+1)%16+16,(i+1)%16) for i in range(16)]
             +[tuple(range(16)),tuple(reversed(range(16,32)))],c)
    # Rounded shoulders and raked windscreens on both driving trailers.
    shape=[(-.98,-1.0),(.98,-1.0),(1.21,-.72),(1.21,1.14),(1.14,1.37),
           (.94,1.5),(.54,1.57),(-.54,1.57),(-.94,1.5),(-1.14,1.37),(-1.21,1.14),(-1.21,-.72)]
    for car in [-1,0,1]:
        x=car*12
        def ring(offset):
            tip=(car*offset>5)
            return [(x+offset-car*max(0,z+.28)*.48*tip,y*(.91 if tip else 1),z) for y,z in shape]
        rings=[ring(k) for k in [-5.87,-4.92,4.92,5.87]]
        for a,b in zip(rings,rings[1:]):
            for k in range(12):
                j=(k+1)%12
                poly([a[k],a[j],b[j],b[k]],[(0,1,2,3)],steel if 4<=k<=8 or k==0 else shell)
        poly(rings[0],[tuple(reversed(range(12)))],shell)
        poly(rings[-1],[tuple(range(12))],shell)
        if car:
            def front(bottom,top,width,c,depth):
                v=[(x+car*(5.87-max(0,z+.28)*.48+depth),y,z)
                   for z in [bottom,top] for y in [-width,width]]
                poly(v,[(0,1,3,2) if car==1 else (0,2,3,1)],c)
            front(-.39,1.21,1.05,ink,.015)
            front(.04,.99,.93,glass,.035)
            front(-.61,-.4,1.04,red,.04)
            front(1.02,1.17,.51,'ffd77e',.035)
            front(.01,1.0,.045,ink,.06)
            for side in [-1,1]:
                panel(x+5.83*car,side*.74,-.22,.16,.43,.16,'fff1cf' if car>0 else 'ff567e')
        for end in [-1,1]:
            panel(x+end*2.7,0,1.68,2.25,1.55,.27,steel)
            for k in range(-4,5):panel(x+end*2.7+k*.215,0,1.83,.095,1.19,.06,ink)
            for shift in [-.61,.61]:
                pos=x+end*3.68+shift
                axle(pos,0,-1.04,.38,1.97,ink)
                for side in [-1,1]:axle(pos,side*1.01,-1.04,.19,.1,steel)
            panel(x+end*3.68,0,-1.08,2.1,1.86,.19,ink)
        panel(x,0,-1.14,4,1.84,.43,steel)
        for side in [-1,1]:
            def detail(u,h,w,height,c,depth=0):
                panel(x+u,side*(1.22+depth),h,w,.035,height,c)
            detail(0,.52,9.88,1.19,ink)
            detail(0,-.45,9.9,.34,red)
            detail(0,-.69,9.89,.06,'ffab58')
            detail(0,1.16,9.88,.07,red)
            for j,u in enumerate([-4.33,-1.53,0,1.53,4.33]):
                detail(u,.55,1.12,.89,glass if j==0 and car==-1 or j==4 and car==1 else 'ffdf9c',.025)
                detail(u,.94,1.12,.07,'fff1cf',.047)
                detail(u,.55,.05,.93,ink,.055)
                if j in [1,3]:
                    axle(x+u-.26,side*1.275,.43,.14,.03,ink)
                    detail(u-.26,.21,.32,.22,ink,.058)
            for u in [-2.96,2.96]:
                detail(u,.12,1.41,2.02,ink,.03)
                for half in [-.34,.34]:
                    detail(u+half,.12,.625,1.95,shell,.052)
                    detail(u+half,.55,.45,.83,glass,.073)
                    detail(u+half,-.45,.63,.31,red,.072)
                detail(u,1.19,.45,.08,'ffd77e',.04)
            for k in range(6):detail(-1.4+k*.56,-1.15,.29,.055,ink)
    for x in [-6,6]:
        panel(x,0,.15,.3,2.04,2.25,ink)
        for k in [-1,0,1]:panel(x+k*.1,0,.15,.05,2.23,2.42,steel)
    # Folded current collector on the powered centre car.
    for y in [-.46,.46]:
        for n in [-1,1]:
            cube(Matrix.Translation((0,2.22+n*.26,-y))@Matrix.Rotation(n*.37,4,'Z')@
                 Matrix.Diagonal((1.52,.07,.07,1)),ink)
    panel(-.69,0,2.76,.19,1.68,.09,ink)
metro()
train=flush('Evening express')
bridge=matrix(data['bridge'])
train.rotation_euler.z=math.atan2(-bridge[2][0],bridge[0][0])
for i in range(0,len(data['wires']),6):
 w=data['wires'][i:i+6];a=xyz(w[:3]);d=xyz(w[3:])-a
 x=d.normalized().cross(Vector((0,0,1)))*.016;y=d.normalized().cross(x)
 poly([a+t+v for t in (Vector(),d) for v in (x,y,-x,-y)],[(j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4)],'19182e')
flush('Overhead lines')
for pos,r,i in data['signs']:
 font=b.data.curves.new('Marquee','FONT');font.body='\n'.join(['RAMEN','TECHZEST','CAFE','ARCADE'][i]);font.size=.49;font.align_x='CENTER';font.align_y='CENTER';font.extrude=.012
 o=obj('Lightbox',font);o.location=xyz(pos);o.rotation_euler=(math.pi/2,0,r);font.materials.append(mat('fff1cf'))
 F=Matrix.Translation(pos)@Matrix.Rotation(r,4,'Y')
 box(0,0,-.08,.88,4.3,.14,['a42c40','203759','bc6330','66318a'][i])
flush('Signboards')
cam=obj('TechZest | street camera',b.data.cameras.new('Avenue'));s.camera=cam;cam.data.lens=23
for j,(a,t) in enumerate(data['path']):
 frame=j+1
 cam.location=xyz(a);cam.rotation_euler=(xyz(t)-xyz(a)).to_track_quat('-Z','Y').to_euler()
 for prop in ('location','rotation_euler'):cam.keyframe_insert(prop,frame=frame)
 train.location=xyz(bridge@Vector(((j/300*92-34)*2.1,8.35,0)));train.keyframe_insert('location',frame=frame)
s.world=b.data.worlds.new('Twilight');s.world.use_nodes=True
bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND')
sun=obj('Sunset',b.data.lights.new('Sunset','SUN'));sun.rotation_euler=(.65,-.4,-.4)
for f,c,p in [(1,(1,.44,.25,1),3),(100,(1,.35,.21,1),2.4),(205,(.065,.06,.23,1),.65),(301,(.045,.055,.19,1),.55)]:
 bg.inputs[0].default_value=c;bg.inputs[0].keyframe_insert('default_value',frame=f)
 sun.data.energy=p;sun.data.keyframe_insert('energy',frame=f)
for f,label in [(1,'Market'),(105,'Express'),(146,'Underpass'),(260,'Night stalls')]:s.timeline_markers.new(label,frame=f)
s.frame_set(105)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL'
b.ops.wm.save_as_mainfile(filepath=str(root/'TechZest-Avenue.blend'),compress=True)
