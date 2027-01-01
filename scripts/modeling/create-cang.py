"""Original Càng Kẹp Đồng sculpture made from editable Blender geometry.
Based on the game's own original mechanical-crab illustration. No imported mesh.
blender -b -t 2 --python scripts/modeling/create-cang.py
"""
import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)

def mat(name,h):
    a=[int(h[i:i+2],16)/255 for i in (0,2,4)];a=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in a]
    m=bpy.data.materials.new(name);m.diffuse_color=(*a,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*a,1);p.inputs['Roughness'].default_value=.8
    return m
copper=mat('Flame copper','D77B35');shadow=mat('Burnished red copper','9D4C2C');edge=mat('Hammered edge','F1B76B')
ink=mat('Ink iron','182E33');steel=mat('Steel patina','41606A');gold=mat('Bell brass','CD9A50')
sea=mat('Blue lens rim','148596');cyan=mat('Light cyan enamel','8DE8E4');glint=mat('Lens highlight','C9FFF4')

def ell(name,loc,scale,material,rot=None,seg=18,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc);o=bpy.context.object;o.name=name;o.scale=scale
    if rot:o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    return o

def loft(name,points,material,sides=14):
    # Beveled closed shell along articulated curve: (x,y,z,radius_Y,radius_Z).
    ps=[Vector(p) for p in points];V=[];F=[]
    for i,p in enumerate(ps):
        tang=Vector(ps[min(i+1,len(ps)-1)][:3])-Vector(ps[max(0,i-1)][:3]);tang.normalize()
        ref=Vector((0,0,1))
        if abs(tang.dot(ref))>.94:ref=Vector((0,1,0))
        u=(ref-tang*tang.dot(ref)).normalized();v=tang.cross(u).normalized()
        for j in range(sides):
            a=2*pi*j/sides
            V.append(tuple(Vector(p[:3])+u*p[4]*cos(a)+v*p[3]*sin(a)))
    for i in range(len(ps)-1):
        for j in range(sides):F.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    F.append(tuple(reversed(range(sides))));F.append(tuple((len(ps)-1)*sides+j for j in range(sides)))
    m=bpy.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);m.materials.append(material)
    for p in m.polygons:p.use_smooth=True
    return o

def cylinder(name,p1,p2,r,material,vertices=12):
    a,b=Vector(p1),Vector(p2);d=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d.length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    return o

def torus(name,loc,major,minor,material,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=20,minor_segments=8,location=loc,rotation=rot,major_radius=major,minor_radius=minor)
    o=bpy.context.object;o.name=name;o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    return o

def tag_since(before,name):
    for obj in set(bpy.context.scene.objects)-before:obj['rig_part']=name

# Dark underbody and stepped, rounded copper armor concentric like a ship's hull.
ell('Hull underside',(-.1,0,.76),(.77,1.02,.34),ink)
ell('Copper armored carapace',(-.07,0,1.0),(.80,1.02,.43),copper,seg=24,rings=14)
ell('Raised dorsal shield',(-.13,0,1.19),(.64,.88,.26),shadow,seg=24,rings=10)
ell('Dorsal copper dome',(-.13,0,1.26),(.57,.78,.24),copper,seg=24,rings=12)
# Segmented plating seams and thin brass ridges. The front jaw plate reads as a face.
for yy in [-.54,-.18,.18,.54]:
    verts=[(.52,yy,.99,.021,.021),(.4,yy,1.20,.021,.021),(.12,yy,1.41,.021,.021),(-.3,yy,1.43,.021,.021),(-.54,yy,1.28,.018,.018)]
    loft('Cut hull seam',verts,ink,8)
    ell('Brass front rivet',(.56,yy,1.02),(.035,.035,.035),gold,seg=10,rings=6)
ell('Bumper jaw',(.44,0,.72),(.32,.7,.20),shadow)
for j in range(-2,3):
    yy=j*.24
    loft('Jaw rib',[(.47,yy,.61,.035,.035),(.67,yy,.68,.055,.07),(.66,yy,.90,.04,.045)],edge,8)

for side in (-1,1):
    # Two independently layered teal optical discs, dark rim and brass collar.
    sy=side
    side_name='l' if side<0 else 'r'
    cylinder('Eye stalk',(.48,sy*.56,1.03),(.62,sy*.62,1.48),.11,ink)
    ell('Eye pivot',(.64,sy*.62,1.46),(.19,.19,.19),shadow)
    torus('Copper optical rim',(.80,sy*.62,1.51),.23,.055,copper,(0,pi/2,0))
    torus('Dark gasket',(.835,sy*.62,1.51),.175,.032,ink,(0,pi/2,0))
    ell('Raised teal lens',(.865,sy*.62,1.51),(.088,.155,.155),sea,seg=20,rings=10)
    ell('Pale central lens',(.920,sy*.62,1.51),(.045,.119,.119),cyan)
    ell('Lens reflection',(.950,sy*.58,1.56),(.015,.032,.032),glint,seg=10,rings=6)
    # Three articulated pincer-bearing mechanical legs on each flank.
    before_legs=set(bpy.context.scene.objects)
    for j,x in enumerate((.21,-.25,-.66)):
        root=(x,sy*.86,.87); knee=(x-.05-j*.13,sy*1.39,1.03-j*.055); ankle=(x-.12-j*.15,sy*1.77,.47);tip=(x+.03-j*.16,sy*1.91,.13)
        ell('Leg shoulder bearing',root,(.15,.15,.15),ink)
        cylinder('Leg actuator',root,knee,.09,steel)
        loft('Curved shoulder armor',[(*root,.15,.13),((root[0]+knee[0])*.5,(root[1]+knee[1])*.5,1.01,.22,.17),(*knee,.12,.10)],copper)
        ell('Leg elbow',knee,(.15,.15,.15),ink)
        loft('Angular shin shell',[(*knee,.14,.13),((knee[0]+ankle[0])*.5,(knee[1]+ankle[1])*.5,.75,.14,.13),(*ankle,.1,.075),(*tip,.025,.025)],copper,12)
        cylinder('Shin piston',knee,ankle,.045,edge,10)
        ell('Foot dark point',tip,(.05,.06,.045),ink,seg=8,rings=6)
    tag_since(before_legs,'crab_legs_'+side_name)
    # Hero claws with substantial curved shells and real open gaps.
    before_arm=set(bpy.context.scene.objects)
    amount=1.08 if side==-1 else .88
    root=(.44,sy*.68,.83);joint=(.95,sy*.91,.72);palm=(1.34,sy*1.02,.66)
    cylinder('Claw steel piston',root,joint,.15,ink)
    ell('Claw elbow',joint,(.23,.22,.22),shadow)
    loft('Forearm armor',[(*root,.22,.19),(.76,sy*.88,.87,.31,.25),(*joint,.21,.19),(*palm,.18,.16)],copper,16)
    ell('Closed pincer palm',palm,(.36*amount,.30*amount,.26*amount),copper)
    tag_since(before_arm,'crab_arm_'+side_name)
    # Two opposing fingers taper and curl into a visibly jagged open pincer's mouth.
    for finger in (-1,1):
        before_finger=set(bpy.context.scene.objects)
        cy=sy*1.02
        start=(1.38,cy+finger*.19,.67)
        loft('Pincer hook',[
            (*start,.22*amount,.20*amount),
            (1.64,cy+finger*.37*amount,.70,.26*amount,.20*amount),
            (1.94,cy+finger*.40*amount,.69,.21*amount,.17*amount),
            (2.17,cy+finger*.29*amount,.63,.14*amount,.12*amount),
            (2.29,cy+finger*.10*amount,.61,.018,.026)
        ],copper,18)
        loft('Dark serrated cutting edge',[
            (1.41,cy+finger*.06,.68,.045,.052),
            (1.67,cy+finger*.14*amount,.70,.07,.070),
            (1.92,cy+finger*.17*amount,.68,.065,.060),
            (2.10,cy+finger*.14*amount,.64,.035,.040),
            (2.29,cy+finger*.10*amount,.61,.014,.014),
        ],ink,10)
        for k in range(3):
            ell('Tiny cutting tooth',(1.76+k*.15,cy+finger*(.115+.013*k),.70),(.045,.042,.045),edge,seg=8,rings=6)
        tag_since(before_finger,'crab_finger_'+side_name+'_'+('a' if finger<0 else 'b'))
    before_rivets=set(bpy.context.scene.objects)
    for off in (-.14,.14):
        ell('Pincer plate rivet',(1.48,sy*1.02+off,.88),(.045,.046,.04),gold,seg=10,rings=6)
    cylinder('Claw axle',(1.12,sy*1.02,.42),(1.12,sy*1.02,.91),.12,ink)
    ell('Axle brass cap',(1.12,sy*1.02,.94),(.14,.14,.035),gold,seg=12,rings=6)
    tag_since(before_rivets,'crab_arm_'+side_name)

# Actual articulated claw/finger, leg and body pivots. Baked pigment bands
# keep each segment a single inexpensive mesh and preserve the copper palette.
def pivot(name,location,parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o.location=location;bpy.context.view_layer.update()
    if parent:
        world=o.matrix_world.copy();o.parent=parent;o.matrix_world=world
    return o
rig=pivot('crab_body',(0,0,.75))
pivots={'crab_body':rig}
for sy,sn in [(-1,'l'),(1,'r')]:
    pivots['crab_legs_'+sn]=pivot('crab_legs_'+sn,(0,sy*.86,.87),rig)
    arm=pivot('crab_arm_'+sn,(.44,sy*.68,.83),rig);pivots['crab_arm_'+sn]=arm
    for f,fn in [(-1,'a'),(1,'b')]:
        name='crab_finger_'+sn+'_'+fn
        pivots[name]=pivot(name,(1.38,sy*1.02+f*.19,.67),arm)
enamel=mat('Baked enamel pigment','FFFFFF')
nodes=enamel.node_tree.nodes;col=nodes.new('ShaderNodeVertexColor');col.layer_name='Pigment'
enamel.node_tree.links.new(col.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
groups={name:[] for name in pivots}
light=Vector((.55,-.55,.75)).normalized()
for obj in list(bpy.context.scene.objects):
    if obj.type!='MESH':continue
    part=obj.get('rig_part','crab_body')
    groups[part].append(obj)
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    base=tuple(obj.data.materials[0].diffuse_color) if obj.data.materials else (1,1,1,1)
    attr=obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for v in obj.data.vertices:
        d=v.normal.dot(light);factor=.50 if d<-.15 else .76 if d<.28 else 1.0
        attr.data[v.index].color=tuple(min(1,c*factor) for c in base[:3])+(1,)
    obj.data.materials.clear();obj.data.materials.append(enamel)
    for poly in obj.data.polygons:poly.material_index=0
for part,objs in groups.items():
    if not objs:continue
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objs:obj.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    obj=bpy.context.object;obj.name=part+'_mesh'
    world=obj.matrix_world.copy();obj.parent=pivots[part];obj.matrix_world=world
    bpy.context.view_layer.update()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath('src/assets/gear-cang.glb'),export_format='GLB',use_selection=True,export_yup=True)
