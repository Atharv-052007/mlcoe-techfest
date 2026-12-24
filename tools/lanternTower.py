"""Build the summit, forest and keep together in local coordinates."""
import bpy as b
from math import sin,cos,pi,atan2,hypot
from pathlib import Path
from random import Random
from mathutils import Vector
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
rng=Random(27)
def material(name,c,power=0):
    m=b.data.materials.new(name);m.use_nodes=True
    rgb=tuple((i/255)**2.2 for i in c)+(1,)
    m.diffuse_color=rgb
    n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    n.inputs['Base Color'].default_value=rgb
    n.inputs['Emission Color'].default_value=rgb
    n.inputs['Emission Strength'].default_value=power
    return m

tile=material('Indigo tile',(39,43,77),.38)
wood=material('Cedar',(141,42,40),.48)
dark=material('Charcoal',(22,20,43),.32)
brass=material('Bronze',(184,108,48),.66)
gold=material('Lanterns',(255,155,46),2)
light=material('Rice paper',(255,199,114),1.85)
wall=material('Lime plaster',(232,207,183),.58)
stone=material('Granite',(76,69,95),.45)
slate=material('Rock shadows',(41,40,72),.42)
moss=material('Forest floor',(40,64,78),.41)
pine=material('Cedar needles',(21,40,53),.37)
jade=material('Pine tips',(47,89,91),.4)
ochre=material('Roof ridges',(90,80,108),.38)
verts=[];faces=[];materials=[]
def poly(points,indices,m):
    n=len(verts);verts.extend(points)
    for face in indices:
        faces.append(tuple(n+j for j in face));materials.append(m)
def finish(name):
    mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces)
    keys=list(dict.fromkeys(materials))
    for mat in keys:mesh.materials.append(mat)
    for face,mat in zip(mesh.polygons,materials):face.material_index=keys.index(mat)
    mesh.update()
    obj=b.data.objects.new(name,mesh);s.collection.objects.link(obj)
    verts.clear();faces.clear();materials.clear()
def box(x,y,z,w,d,h,m,angle=0):
    poly([(x+a*cos(angle)-v*sin(angle),y+a*sin(angle)+v*cos(angle),z+u)
          for u in [-h/2,h/2] for v in [-d/2,d/2] for a in [-w/2,w/2]],
          [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
def cone(x,y,z,r,t,h,m,n=8):
    poly([(x+radius*cos(i*2*pi/n),y+radius*sin(i*2*pi/n),v)
          for radius,v in [(r,z),(t,z+h)] for i in range(n)],
         [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n,n*2))],m)
# The front of the hill follows the same grade as the stairway.
def path_x(z):
    return 5.5*sin((25-z)*pi/12.5)
def path_y(z):
    return -10.45-(25-z)*.94
def slope(a,z):
    u=max(0,min(1,(25-z)/25))
    r=10.5+u**1.35*(22+4*sin(3*a)+3*cos(5*a)+2*sin(13*a))+u*sin(8*a+z*.48)*1.5
    if sin(a)<-.65:
        d=path_y(z)/sin(a)
        fade=max(0,min(1,(abs(d*cos(a)-path_x(z))-2.5)/4))
        r=d*(1-fade)+r*fade
    return r
def rod(a,b,r,m,n=6):
    a,b=Vector(a),Vector(b)
    rotation=(b-a).to_track_quat('Z','Y')
    poly([p+rotation@Vector((r*cos(k*2*pi/n),r*sin(k*2*pi/n),0))
          for p in (a,b) for k in range(n)],
         [(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]+[tuple(range(n,n*2))],m)

for j in range(28):
    z=j-3
    def rock(i,h):
        a=i*pi/72
        r=slope(a,h)
        return r*cos(a),r*sin(a),h
    for i in range(144):
        p=[rock(i,z),rock(i+1,z),rock(i+1,z+1),rock(i,z+1)]
        poly(p,[(0,1,2),(0,2,3)],rng.choice([slate,stone,slate,moss]) if j>=13 else rng.choice([moss,slate,moss]))
cone(0,0,24.85,10.6,10.6,.2,moss,48)
finish('Folded mountain')

# Broad masses of pink flowers, each lit more brightly on its upper surface.
rose=material('Plum shadows',(151,53,99),.52)
pink=material('Cherry blossom',(241,117,163),.59)
blush=material('Petal tips',(255,195,217),.78)
def crown(x,y,z,r):
    n=8
    rings=[]
    for j,(width,height) in enumerate([(.32,-.64),(.91,-.26),(1,.09),(.66,.53),(.21,.7)]):
        for k in range(n):
            a=(k+j*.37)*pi/4
            w=r*width*rng.uniform(.82,1.16)
            rings.append((x+w*cos(a),y+w*sin(a),z+r*(height+rng.uniform(-.09,.09))))
    for j,m in enumerate([rose,pink,pink,blush]):
        for k in range(n):
            i=j*n+k;l=j*n+(k+1)%n
            poly([rings[i],rings[l],rings[l+n],rings[i+n]],[(0,1,2),(0,2,3)],m)
    poly(rings[-n:],[tuple(range(n))],blush)
    poly(rings[:n],[tuple(reversed(range(n)))],rose)
def sakura(x,y,z,h):
    fork=(x+.23,y,z+h*.54)
    rod((x,y,z-.53),fork,h*.063,dark)
    for k in range(5):
        a=k*2.4+.4; spread=h*(.39 if k else .09)
        top=(x+spread*cos(a),y+spread*sin(a),z+h*(1.24 if not k else rng.uniform(.8,1.07)))
        joint=(top[0]*.68+x*.32,top[1]*.68+y*.32,z+h*.68)
        rod(fork,joint,.105,dark)
        rod(joint,top,.073,dark)
        crown(*top,h*rng.uniform(.35,.54))
for i in range(300):
    a=rng.uniform(-pi,pi);z=rng.uniform(1,24.4)
    r=slope(a,z)-.05
    x,y=r*cos(a),r*sin(a)
    if y<0 and abs(x-path_x(z))<8:continue
    h=rng.uniform(1.5,4.8)*(1-.36*z/25)
    for j in range(3):
        cone(x,y,z-.56+h*.27*j,h*(.32-.055*j),.02,h*.74,pine if j==0 else jade,7)
finish('Cedar slopes')
for i in range(19):
    z=2+i*1.2
    side=1 if i%2 else -1
    x=path_x(z)+side*(4.45+rng.uniform(0,1.2))
    a=atan2(path_y(z),x)
    r=slope(a,z)
    sakura(r*cos(a),r*sin(a),z,rng.uniform(2.35,3.45))
for i in range(32):
    a=i*2.4
    z=rng.uniform(8,23.5)
    r=slope(a,z)
    if sin(a)<0 and abs(r*cos(a)-path_x(z))<7:continue
    sakura(r*cos(a),r*sin(a),z,rng.uniform(2.9,4.1))
for side in [-1,1]:
    sakura(6.65*side,-6.6,25,3.3)
    sakura(9.1*side,-3.9,25,2.7)
finish('Sakura groves')

tread=material('Pale stone',(154,146,168),.53)
def edge(i,side):
    z=i*.25
    return Vector((path_x(z)+side*1.58,path_y(z)-.46,z+.1))
for i in range(100):
    a,b0=edge(i,-1),edge(i,1)
    c,d=edge(i+1,1),edge(i+1,-1)
    # Each riser starts exactly at the end of the previous tread.
    v=[(p.x,p.y,a.z) for p in (a,b0,c,d)]
    poly(v,[(0,1,2,3)],stone if i%4==0 else tread)
    poly([v[3],v[2],c,d],[(0,1,2,3)],slate)
    for side in [-1,1]:
        p,q=edge(i,side),edge(i+1,side)
        below=Vector((0,0,-1.2))
        poly([p,q,q+below,p+below],[(0,1,2,3) if side==-1 else (3,2,1,0)],slate)
        for height,radius,m in [(.15,.15,stone),(.6,.046,wood),(1.01,.086,wood)]:
            lift=Vector((0,0,height))
            rod(p+lift,q+lift,radius,m)
        if i%4==0:
            box(p.x,p.y,p.z+.58,.19,.19,1.14,wood)
            box(p.x,p.y,p.z+1.18,.24,.24,.1,brass)
        if i%8==0:
            box(p.x,p.y,p.z+1.22,.36,.36,.12,dark)
            box(p.x,p.y,p.z+1.55,.38,.38,.56,light)
            cone(p.x,p.y,p.z+1.83,.49,.09,.32,tile,4)
            cone(p.x,p.y,p.z+2.16,.09,0,.2,gold)
finish('Lantern staircase')

def roof(cx,cy,z,r):
    # Each pitched face has upturned corners and raised tile seams.
    def point(side,t,q,h,lift):
        a=side*pi/2
        x=t*q*r;y=-q*r
        return (cx+x*cos(a)-y*sin(a),cy+x*sin(a)+y*cos(a),z+r*(h+lift*t**4))
    layers=[(1,-.034,.139),(1,0,.139),(.76,.044,.062),(.49,.16,.02),(.22,.29,0)]
    for side in range(4):
        for j in range(4):
            v=[point(side,k/8-1,*layer) for layer in layers[j:j+2] for k in range(17)]
            poly(v,[(i,i+1,i+18,i+17) for i in range(16)],brass if j==0 else tile)
        for k in range(-6,7):
            t=k/6
            for j in range(1,4):
                v=[point(side,t+offset,q,h+.005,lift) for q,h,lift in layers[j:j+2] for offset in [-.007,.007]]
                poly(v,[(0,1,3,2)],ochre if abs(k)!=6 else brass)
        x,y,h=point(side,-1,1,0,.139)
        cone(x,y,h,.032*r,.006*r,.112*r,brass)
    box(cx,cy,z+.27*r,.45*r,.45*r,.06*r,tile)

def keep(cx,cy,z,r,count):
    for level in range(count):
        width=r*1.1;h=r*.48
        box(cx,cy,z+h/2,width,width,h,wall)
        for side in range(4):
            a=side*pi/2
            def beam(x,y,alt,w,d,height,m):
                box(cx+x*cos(a)-y*sin(a),cy+x*sin(a)+y*cos(a),z+alt,w,d,height,m,a)
            for j in range(-3,4):
                u=j*width/8
                beam(u,-width*.504,h*.54,width*.092,.06,h*.51,dark)
                beam(u,-width*.51,h*.54,width*.066,.07,h*.39,light if (j+level)%4 else wood)
                beam(u,-width*.523,h*.54,.045,.07,h*.45,wood)
            for j in range(-4,5):
                beam(j*width/8,-width*.515,h*.14,.06,.06,h*.29,wood)
            for k in [-1,1]:
                beam(k*width*.49,-width*.51,h*.5,.18,.18,h,wood)
                beam(k*width*.59,-width*.585,h*.43,.12*r,.07*r,.11*r,gold)
            beam(0,-width*.55,h*.26,width*1.16,.13,.12,wood)
            beam(0,-width*.5,h*.9,width*1.26,.24,.21,wood)
        box(cx,cy,z,width*1.26,width*1.26,.22,dark)
        roof(cx,cy,z+h,r)
        z+=h+r*.208
        r*=.82
    cone(cx,cy,z,r*.11,.02,r*1.38,brass,12)
    for k in range(7):
        cone(cx,cy,z+r*(.16+.14*k),r*(.29-.027*k),r*.05,.12,gold)
    cone(cx,cy,z+r*1.36,.14,.015,.44,gold)
for k in range(5):
    w=13-k*.46
    box(0,0,25.3+k*.52,w,w,.54,stone if k%2 else slate)
keep(0,0,27.6,8.25,5)
finish('Summit keep')
for x in [-8.3,8.3]:
    box(x,0,25.5,4.35,4.35,1.15,stone)
    keep(x,0,26.08,3.4,2)
for j in range(10):
    box(0,-10.76+j*.36,25.05+j*.045,3.17,.38,.15,tread)
for x in [-5,5]:
    box(x,-5.4,26,5,1,2.18,wall)
    box(x,-5.4,27.12,5.3,1.48,.29,tile)
    for j in range(6):box(x+j*.84-2.1,-5.93,26.36,.21,.15,.52,dark)
box(0,-6.52,26.55,4.4,1.71,3.2,wood)
box(0,-7.4,26.35,2.65,.11,2.65,dark)
roof(0,-6.35,28,3.23)
for x in [-1.72,1.72]:
    box(x,-7.5,27,.4,.41,.83,gold)
finish('Gatehouse and watchtowers')
s.render.resolution_x=3840;s.render.resolution_y=2160
b.ops.wm.save_as_mainfile(filepath=str(root/'LanternTower.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'summit.glb'),export_animations=False)
