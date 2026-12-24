"""Bake the supplied mesh.blend armature with Blender 4.4 in background mode."""
import sys
from math import radians
from pathlib import Path
import bpy as b
from mathutils import Quaternion, Vector

rig = next(o for o in b.data.objects if o.type == 'ARMATURE')
# Omit the detached halo and origin marker.
for obj in list(b.data.objects):
    if obj.name in ('entry_002.041', 'entry_002.001'):
        b.data.objects.remove(obj, do_unlink=True)

scene = b.context.scene
scene.render.fps = 30
rig.animation_data_create()
bones = rig.pose.bones
boots = b.data.objects['entry_002.005']

def rot(axis, angle):
    return Quaternion(Vector("XYZ".index(axis) == i for i in range(3)), radians(angle))

# Retarget rest-relative rotations in world space, independent of local bone rolls.
before = set(b.data.objects)
b.ops.import_scene.fbx(filepath=sys.argv[sys.argv.index('--')+1])
source = next(o for o in set(b.data.objects)-before if o.type=='ARMATURE')
mapping = {2:'Hips',16:'Spine',17:'Spine2',46:'Neck',47:'Head'}
for side,hip,shoulder in [('Right',9,19),('Left',13,33)]:
    for index,name in zip([hip,hip+1,hip+2,shoulder-1,shoulder,shoulder+1,shoulder+2],
                          ['UpLeg','Leg','Foot','Shoulder','Arm','ForeArm','Hand']):
        mapping[index] = side+name
run = []
basis = source.matrix_world.to_quaternion()
for frame in range(1,21):
    scene.frame_set(frame)
    motion = {}
    for index,name in mapping.items():
        joint = source.pose.bones['mixamorig:'+name]
        rotation = joint.matrix.to_quaternion() @ joint.bone.matrix_local.to_quaternion().inverted()
        motion[index] = basis @ rotation @ basis.inverted()
    hip = source.matrix_world @ source.pose.bones['mixamorig:Hips'].head
    run.append((motion,hip))
for o in set(b.data.objects)-before:
    b.data.objects.remove(o,do_unlink=True)
for a in list(b.data.actions):
    if 'mixamo' in a.name:
        b.data.actions.remove(a)
scene.frame_set(0)

strikes = ('Punch','Uppercut','Kick','Sweep','Slam')

# Sample joint angles, not the skinned mesh. Frame 12 is the contact frame.
def track(frame, values):
    times = (0, 5, 9, 12, 14, 19, 24)
    for i, end in enumerate(times[1:]):
        if frame <= end:
            u = (frame-times[i])/(end-times[i])
            return values[i] + (values[i+1]-values[i])*u

def attack(frame, move):
    def key(*values):
        return track(frame,values)
    kick = move in ('Kick','Sweep')
    lead = -1 if move=='Sweep' else 1
    if kick:
        twist = lead*key(-6,-20,-8,24,31,8,-4)
        pitch = key(12,5,-7,-17,-15,0,12) if move=='Kick' else key(14,21,8,-6,-7,10,13)
    elif move=='Slam':
        twist,pitch = key(0,12,8,-6,-12,-6,0),key(9,-11,0,35,43,23,10)
    else:
        twist = key(0,27,16,-30,-36,-12,0)
        pitch = key(11,20,19,8,4,9,12) if move=='Uppercut' else key(12,11,17,25,27,16,12)
    result = {16:rot('X',pitch) @ rot('Z',twist),46:rot('X',4)}
    for side,hip,shoulder in [(-1,9,19),(1,13,33)]:
        # Plant the supporting leg. Fold the striking leg before extending it.
        thigh,shin = (-30,5) if side<0 else (12,32)
        ankle = 0
        fan = 0
        upper,lower,spread = -22,-133,73
        if kick:
            if side==lead:
                thigh = key(-20,-67,-109,-105,-96,-60,10)
                shin = key(24,48,4,-91,-86,24,36)
                ankle = key(4,25,-8,-59,-52,8,15)
                fan = key(0,12,15,0,-5,5,0)
                if move=='Sweep':
                    thigh = key(-16,-52,-72,-76,-68,-28,14)
                    shin = key(23,42,-19,-68,-59,24,39)
                    fan = -key(0,20,38,0,-13,-3,0)
                    ankle = shin*.55
                upper = key(-8,12,41,57,55,19,-15)
                lower = key(-109,-90,-48,2,6,-66,-120)
                spread = key(73,66,59,54,54,70,76)
            else:
                thigh = key(-23,-28,-12,3,4,-13,-27)
                shin = key(18,13,7,11,12,7,5)
                upper,lower,spread = -32,-126,67
        else:
            if move=='Uppercut':
                thigh += key(0,-28,-33,0,5,-7,0)
                shin += key(0,13,16,0,0,6,0)
            if move=='Slam':
                upper = key(-24,-133,-158,-54,-39,-12,-22)
                lower = key(-106,-218,-182,-72,-53,-90,-110)
                spread = key(74,81,88,99,98,78,74)
            elif side>0:
                upper = key(-12,33,6,-84,-81,-18,-15)
                lower = key(-114,-73,-88,-92,-93,-122,-111)
                spread = key(72,62,70,85,83,70,72)
                if move=='Uppercut':
                    upper = key(-9,26,0,-68,-87,-37,-13)
                    lower = key(-112,-62,-85,-149,-162,-139,-118)
            else:
                upper = key(-18,-29,-27,6,11,-7,-22)
                lower = key(-120,-138,-127,-113,-108,-113,-125)
        result[hip] = rot('Z',fan) @ rot('X',thigh) @ rot('Y',-side*5)
        result[hip+1] = rot('Z',fan) @ rot('X',shin) @ rot('Y',-side*5)
        result[hip+2] = rot('Z',fan) @ rot('X',ankle)
        result[shoulder] = rot('X',upper) @ rot('Y',side*spread)
        result[shoulder+1] = rot('X',lower) @ rot('Y',side*spread)
    return result

def pose(frame, move):
    turn,lean = {'Stand':(0,3),'Charge':(47,17),'Beam':(0,20)}.get(move,(0,0))
    torso = rot('X',lean) @ rot('Z',turn)
    delta = {16:torso, 46:rot('X',5)}
    for side, hip, shoulder in [(-1,9,19),(1,13,33)]:
        thigh, shin = (-36,-5) if side < 0 else (18,40)
        upper, lower, spread = 8,-112,76
        if move == 'Stand':
            thigh,shin,upper,lower = -5,5,4,-15
        elif move == 'Charge':
            upper,lower,spread = 22,-76,78
        elif move == 'Beam':
            upper,lower,spread = -86,-96,99
        delta[hip] = rot('X',thigh) @ rot('Y',-side*5)
        delta[hip+1] = rot('X',shin) @ rot('Y',-side*5)
        delta[hip+2] = rot('X',max(-12,shin*.64))
        delta[shoulder] = rot('X',upper) @ rot('Y',side*spread)
        delta[shoulder+1] = rot('X',lower) @ rot('Y',side*spread)
    if move=='Run':
        delta = run[frame][0].copy()
    elif move in strikes:
        delta = attack(frame,move)
    for shoulder,side in [(19,-1),(33,1)]:
        for finger in [shoulder+4,shoulder+6,shoulder+8,shoulder+10]:
            if move not in ('Charge','Beam'):
                palm = delta.get(shoulder+2,delta[shoulder+1])
                delta[finger] = palm @ rot('Y',side*75)
                delta[finger+1] = palm @ rot('Y',side*150)
    rotations = {}
    for bone in bones:
        parent = rotations.get(bone.parent.name if bone.parent else '',Quaternion())
        index = int(bone.name[-3:])
        rotations[bone.name] = delta.get(index,parent)
        if index not in delta and index not in mapping and not 22 <= index <= 45:
            continue
        rest = bone.bone.matrix_local.to_quaternion()
        q = rest.inverted() @ parent.inverted() @ rotations[bone.name] @ rest
        q.make_compatible(bone.rotation_quaternion)
        bone.rotation_mode = 'QUATERNION'
        bone.rotation_quaternion = q
        bone.keyframe_insert('rotation_quaternion', frame=frame)
    root = bones['bone_002']
    root.location.zero()
    b.context.view_layer.update()
    feet = boots.evaluated_get(b.context.evaluated_depsgraph_get())
    floor = min((feet.matrix_world @ v.co).z for v in feet.data.vertices)
    lift = max(0,run[frame][1].z-.962) if move == "Run" else 0
    root.location = root.bone.matrix_local.to_quaternion().inverted() @ Vector((0,0,lift-floor))
    root.keyframe_insert('location', frame=frame)

for move in ['Run','Charge','Beam','Punch','Kick','Uppercut','Sweep','Slam','Stand']:
    action = b.data.actions.new(move)
    action.use_fake_user = True
    rig.animation_data.action = action
    for frame in range(20 if move=='Run' else 25 if move in strikes else 2):
        pose(frame, move)
rig.animation_data.action = b.data.actions['Run']
scene.frame_start, scene.frame_end = 0,19
scene.frame_set(0)
b.ops.export_scene.gltf(filepath=str(Path.cwd()/'public'/'street-runner.glb'),
    export_format='GLB', export_animation_mode='ACTIONS', export_frame_range=False,
    export_force_sampling=True, export_optimize_animation_size=True, export_yup=True)
