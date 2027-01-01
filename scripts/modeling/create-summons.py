"""Original painted-wood miniature, authored parametrically in Blender.

Run blender -b -t 2 --python scripts/modeling/create-summons.py from repo root.
No downloaded mesh, texture, character design, or third-party asset is used.
All body parts have actual volume and painted/layered silhouette details.
The card illustration is the visual guide, not a texture projected onto a plane.
"""
import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
OUT=os.path.abspath('src/assets')
PREVIEW=os.environ.get('SUMMON_PREVIEW','/tmp/fox-render.png')
os.makedirs(OUT,exist_ok=True)

def mat(name,c,metal=0,rough=.52):
    # hex values are linearized for the exported material
    h=c.lstrip('#')
    a=[int(h[i:i+2],16)/255 for i in range(0,6,2)]
    a=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in a]
    m=bpy.data.materials.new(name);m.diffuse_color=(*a,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*a,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
orange=mat('Vermilion lacquer','#D86432'); scarlet=mat('Warm carved red','#A94320')
golden=mat('Ochre relief','#E89942')
cream=mat('Ivory painted fur','#F6E1AF'); ivory=mat('Ivory shaded relief','#D5B782')
ink=mat('Midnight ink','#172C2A'); dark=mat('Ear black lacquer','#102B27')
sepia=mat('Carved seam','#743323')
brass=mat('Hammered brass','#D6A648',.68,.34)
jade=mat('Jade bell','#327D55',.18,.26)
jade_l=mat('Jade inlay','#AAD076',.12,.28)
eye=mat('Amber lacquer eyes','#EBC14B',.18,.26)
glint=mat('Warm highlight','#FFF1CD',0,.26)
painted=mat('Hand-painted lacquer — relief pigment','#FFFFFF',0,.63)
nodes=painted.node_tree.nodes
vcol=nodes.new('ShaderNodeVertexColor')
vcol.layer_name='Pigment'
painted.node_tree.links.new(vcol.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])


def cube(name, loc, dims, material, bevel=.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object; o.name=name;o.scale=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Carved edge','BEVEL');mod.width=bevel;mod.segments=2
    o.data.materials.append(material);return o

def ell(name, center, scale, material, rot=(0,0,0), seg=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=center)
    o=bpy.context.object;o.name=name;o.scale=scale;o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    return o

def cat(p0,p1,p2,p3,t):
    return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)

def sweep(name, path, materials, paint=None, sides=18, sub=5, shape=1.0):
    """Spline-loft cross sections: (x,y,z, cross radius,vertical radius)."""
    pts=[Vector(p) for p in path]; frames=[]
    for i in range(len(pts)-1):
        for j in range(sub):
            frames.append(cat(pts[max(0,i-1)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)],j/sub))
    frames.append(pts[-1]);verts=[]; faces=[]
    for i,p in enumerate(frames):
        tang=Vector(frames[min(i+1,len(frames)-1)][:3])-Vector(frames[max(0,i-1)][:3])
        tang.normalize()
        ref=Vector((0,1,0))
        if abs(tang.dot(ref))>.92:ref=Vector((0,0,1))
        a=(ref-tang*tang.dot(ref)).normalized()
        b=tang.cross(a).normalized()
        cy,cz=max(.001,p[3]),max(.001,p[4])
        for j in range(sides):
            angle=2*pi*j/sides
            u=math.copysign(abs(cos(angle))**shape,cos(angle))
            v=math.copysign(abs(sin(angle))**shape,sin(angle))
            verts.append(tuple(Vector(p[:3])+a*cy*u+b*cz*v))
    for i in range(len(frames)-1):
        for j in range(sides):
            faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple((len(frames)-1)*sides+j for j in range(sides)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    if paint:
        mesh.materials.append(painted)
        colors=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for i,v in enumerate(verts):
            t=(i//sides)/(len(frames)-1)
            a=2*pi*(i%sides)/sides
            # Feather the edge like paint on a carved relief instead of assigning
            # different hard-colored quadrilateral faces. Subtle grain runs with the loft.
            rgb=[0.,0.,0.];total=0.
            for dt,wt in [(-.025,1),(0.,3),(.025,1)]:
                for da,wa in [(-.18,1),(0.,3),(.18,1)]:
                    m=materials[paint(max(0,min(1,t+dt)),a+da)]
                    for j in range(3):rgb[j]+=m.diffuse_color[j]*wt*wa
                    total+=wt*wa
            grain=1+.037*sin(28*t+6*sin(a*3))+.018*cos(a*9-65*t)
            colors.data[i].color=(*[max(0,min(1,x/total*grain)) for x in rgb],1)
    else:
        for m in materials:mesh.materials.append(m)
    for i,p in enumerate(mesh.polygons):
        p.use_smooth=True

    # normal consistency
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
    return obj

def tag(obj,part):
    obj['rig_part']=part
    return obj

def cord(name,points,r,material):
    return sweep(name,[(*p,r,r) for p in points],[material],sides=8,sub=3)

def fur(name, points, material, thickness=.11, side=.08):
    rr=len(points)
    return sweep(name,[(*p,max(.008,side*(1-(i/(rr-1))**1.6)),max(.008,thickness*(1-(i/(rr-1))**1.6))) for i,p in enumerate(points)],[material],sides=10,sub=4)

# Main sculpt: stretched chest, narrow waist, strong hindquarters with ivory ventral fur.
body=sweep('01 · carved torso',[
    (-.99,0,.99,.035,.07),(-.85,0,1.00,.28,.31),(-.48,0,.97,.31,.32),
    (-.04,0,.97,.24,.245),(.39,0,1.01,.30,.37),(.69,0,1.08,.27,.34),(.88,0,1.18,.20,.23),
    (.98,0,1.25,.05,.07)],[orange,cream,scarlet,golden],lambda t,a:1 if sin(a)<-.52+.13*sin(15*t) else (2 if sin(a)>.84 else 0),sides=24,sub=7,shape=.88)

# Tall neck with articulated brushed cream ruff and an orange ridge.
sweep('02 · neck',[(.35,0,.99,.18,.24),(.61,0,1.18,.28,.33),(.83,0,1.36,.23,.28),(1.03,0,1.43,.14,.16)],[orange,cream,golden],lambda t,a:1 if sin(a)<-.09 else 0,sides=24,sub=6,shape=.8)
# Four bent limbs ending in ink tips. Near and far profiles differ to read as a leap.
for i,(front,sy,points) in enumerate([
    (True,-1,[(.48,-.20,1.07,.18,.21),(.55,-.27,.76,.16,.16),(.80,-.31,.55,.105,.115),(1.18,-.31,.39,.092,.086),(1.43,-.30,.30,.092,.058),(1.54,-.30,.30,.04,.034)]),
    (True,1,[(.53,.20,1.01,.15,.18),(.72,.25,.74,.124,.149),(1.01,.26,.63,.087,.10),(1.27,.26,.55,.075,.069),(1.39,.25,.52,.035,.035)]),
    (False,-1,[(-.70,-.20,1.02,.19,.25),(-.52,-.26,.68,.19,.18),(-.84,-.29,.52,.12,.12),(-1.17,-.27,.49,.095,.083),(-1.38,-.27,.43,.08,.06),(-1.51,-.25,.44,.032,.03)]),
    (False,1,[(-.72,.19,1.02,.17,.20),(-.88,.23,.72,.15,.15),(-1.17,.25,.69,.10,.11),(-1.43,.27,.66,.072,.061),(-1.57,.25,.57,.035,.033)])
]):
    tag(sweep('Leg %s'%i,points,[orange,cream,ink,scarlet],lambda t,a:2 if t>.72 else(1 if t<.46 and sin(a)<-.6 else 0),sides=18,sub=5,shape=.88),'fox_leg_'+str(i))
    p=points[-2]
    for n in range(2):
        yy=p[1]+(.022 if n==0 else -.022)
        # shallow lines, stylized separation of toes at tips
        tag(cord('Paw relief',[ (p[0]-.035,yy,p[2]+.042),(p[0]+.055,yy,p[2]+.033)],.009,sepia),'fox_leg_'+str(i))

# Swept tapered brush tail, arched behind with a dipped ivory tip.
sweep('05 · brush tail',[
    (-.87,.02,1.11,.12,.14),(-1.28,.025,1.28,.235,.26),(-1.55,.01,1.59,.32,.34),
    (-1.64,-.03,1.91,.36,.37),(-1.37,-.08,2.20,.33,.36),(-.96,-.10,2.29,.23,.26),
    (-.64,-.10,2.17,.105,.13),(-.55,-.06,2.03,.008,.008)
],[orange,cream,scarlet,golden],lambda t,a: (1 if t>.64+.10*sin(3*a+2*t) else (2 if sin(a)>.88 else 0)),sides=26,sub=7,shape=.82)
# Raised grain curls, designed like a traditional relief carving.
for sy in (-1,1):
    for j,(x,z) in enumerate([(-1.51,1.65),(-1.42,1.84),(-1.23,2.03)]):
        fur('Tail grain %s'%j,[(x,sy*.27,z-.15),(x+.04,sy*.32,z+.06),(x+.20,sy*.25,z+.22)],golden,.035,.012)
    for j,(x,z) in enumerate([(-.50,1.25),(-.29,1.20),(.10,1.16)]):
        fur('Body carved strand',[(x,sy*.24,z),(x-.16,sy*.29,z-.12),(x-.31,sy*.23,z-.23)],scarlet,.022,.012)

# Face profile: broad angular brow tapering to pale pointed snout.
sweep('06 · foxy head',[
    (.67,0,1.4,.085,.13),(.76,0,1.51,.22,.28),(.96,0,1.59,.30,.31),
    (1.18,0,1.54,.275,.25),(1.39,0,1.41,.20,.17),(1.65,0,1.31,.133,.105),
    (1.82,0,1.28,.084,.075),(1.90,0,1.28,.04,.041)
],[orange,cream,scarlet,golden],lambda t,a:1 if sin(a)<(-.08+.20*sin(t*8)) else (2 if sin(a)>.88 else 0),sides=28,sub=7,shape=.8)
sweep('Black lacquer nose',[(1.78,0,1.32,.075,.061),(1.85,0,1.30,.10,.08),(1.92,0,1.285,.07,.05),(1.95,0,1.28,.008,.009)],[ink],sides=18,sub=4,shape=.8)
# Low pointed jaw split from cream snout, subtle mouth crease.
sweep('Lower jaw',[(1.06,0,1.30,.16,.10),(1.25,0,1.27,.155,.088),(1.57,0,1.23,.10,.055),(1.79,0,1.23,.035,.032)],[ivory],sides=18,sub=4,shape=.82)
for sy in (-1,1):
    cord('Mouth seam',[(1.27,sy*.165,1.29),(1.46,sy*.143,1.255),(1.7,sy*.085,1.248),(1.82,sy*.065,1.257)],.012,sepia)
    # cheek reliefs and a cream chest mane; tapered layers are individually carved forms.
    for j in range(3):
        c=(.97-j*.055,sy*(.22+j*.005),1.43-j*.10)
        fur('Ivory cheek tuft '+str(j),[c,(.78-j*.07,sy*.33,1.38-j*.095),(.54-j*.04,sy*.22,1.30-j*.14),(.43+j*.03,sy*.15,1.19-j*.09)],cream,.102,.075)
    for j in range(3):
        fur('Ruff strand',[(.64-j*.04,sy*.22,1.36-j*.11),(.44-j*.10,sy*.31,1.23-j*.10),(.14-j*.11,sy*.16,1.11-j*.11)],cream if j<2 else ivory,.10,.068)
    # Dark pointy ears shaped as a wide, curved closed wedge, not cones.
    ear_part='fox_ear_'+('l' if sy<0 else 'r')
    ear_before=set(bpy.context.scene.objects)
    sweep('Sculpted ear',[(.84,sy*.19,1.70,.10,.13),(.80,sy*.245,1.86,.12,.115),(.72,sy*.29,2.07,.073,.062),(.68,sy*.29,2.25,.007,.008)],[orange,ink],lambda t,a:1 if t>.60 else 0,sides=18,sub=5,shape=.82)
    # Dark inner inset wedge, near lateral face
    sweep('Ear inset',[(.86,sy*.265,1.76,.052,.08),(.80,sy*.321,1.88,.063,.10),(.74,sy*.338,2.04,.033,.05),(.70,sy*.314,2.19,.002,.003)],[ink],sides=14,sub=5,shape=.8)
    fur('Ear pale ridge',[(.79,sy*.29,1.79),(.76,sy*.35,1.96),(.70,sy*.319,2.11)],cream,.032,.024)
    for obj in set(bpy.context.scene.objects)-ear_before: tag(obj,ear_part)

    # Almond-shaped eye on lateral forward-sloping head plane.
    # A flattened lens mesh, layered outlines and a tilted vertical slit.
    # Symmetric geometric eye in XZ; near face y offset changes toward nose.
    def almond(name,center,w,h,thickness,material,roll=-.33):
        cx,cy,cz=center;V=[];F=[];n=22
        for ring in (0,1):
            for i in range(n):
                a=2*pi*i/n
                dx=w*cos(a); dz=h*sin(a)*(abs(sin(a))**.38)
                X=cos(roll)*dx-sin(roll)*dz; Z=sin(roll)*dx+cos(roll)*dz
                V.append((cx+X,cy+sy*thickness*ring-.28*sy*X,cz+Z))
        V.append((cx,cy+sy*thickness*1.7,cz));
        for i in range(n):
            j=(i+1)%n
            F.append((i,j,n+j,n+i));F.append((n+i,n+j,2*n))
        F.append(tuple(reversed(range(n))))
        m=bpy.data.meshes.new(name);m.from_pydata(V,[],F);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);m.materials.append(material)
        for p in m.polygons:p.use_smooth=True
        return o
    almond('Dark eye surround',(1.31,sy*.221,1.524),.132,.067,.018,ink)
    almond('Golden iris',(1.32,sy*.255,1.516),.079,.040,.006,eye)
    almond('Fox pupil',(1.338,sy*.269,1.516),.020,.035,.008,dark,roll=-.28)
    ell('Eye reflection',(1.31,sy*.283,1.539),(.012,.005,.012),glint,seg=10,rings=6)
    fur('Angular brow',[(1.11,sy*.24,1.613),(1.26,sy*.27,1.60),(1.44,sy*.20,1.52)],scarlet,.043,.019)

# Brass ring at chest, ink collar; jade bell at neck.
bpy.ops.mesh.primitive_torus_add(major_segments=28,minor_segments=10,location=(.75,0,1.19),rotation=(0,pi/2-.45,0),major_radius=.275,minor_radius=.04)
o=bpy.context.object;o.name='Lacquer collar';o.scale=(1,.94,1);o.data.materials.append(ink)
for p in o.data.polygons:p.use_smooth=True
bpy.ops.mesh.primitive_torus_add(major_segments=20,minor_segments=8,location=(.91,-.27,1.015),rotation=(pi/2,0,0),major_radius=.105,minor_radius=.026)
o=bpy.context.object;o.name='Brass bell ring';o.data.materials.append(brass)
for p in o.data.polygons:p.use_smooth=True
ell('Carved jade bell',(.934,-.29,.835),(.145,.132,.155),jade)
ell('Bell pale upper relief',(.934,-.394,.86),(.075,.035,.087),jade_l)
ell('Bell sound hole',(.95,-.416,.797),(.039,.015,.029),dark)
cord('Bell incised groove',[(.842,-.386,.807),(.93,-.416,.755),(1.012,-.378,.806)],.014,ink)
# true triangular little claws / facets on Bell clasp
ell('Bell clasp',(.93,-.29,.99),(.05,.05,.06),brass)

# A segmented articulation rig, not a flat prop. Keep one pigment mesh
# per named pivot, so idle/attack poses can move ears, tail, legs and bell
# independently without dozens of material draw calls.
def pivot(name,location,parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o.location=location;bpy.context.view_layer.update()
    if parent:
        world=o.matrix_world.copy();o.parent=parent;o.matrix_world=world
    return o
def parent_keep(obj,root):
    world=obj.matrix_world.copy();obj.parent=root;obj.matrix_world=world
    bpy.context.view_layer.update()
rig=pivot('fox_body',(0,0,1.0))
pivots={'fox_body':rig,'fox_tail':pivot('fox_tail',(-.87,.02,1.11),rig),
        'fox_ear_l':pivot('fox_ear_l',(.84,-.19,1.70),rig),
        'fox_ear_r':pivot('fox_ear_r',(.84,.19,1.70),rig),
        'fox_bell':pivot('fox_bell',(.91,-.27,1.015),rig)}
for i,pt in enumerate([(.48,-.20,1.07),(.53,.20,1.01),(-.70,-.20,1.02),(-.72,.19,1.02)]):
    pivots['fox_leg_'+str(i)]=pivot('fox_leg_'+str(i),pt,rig)
groups={name:[] for name in pivots}
for obj in list(bpy.context.scene.objects):
    if obj.type!='MESH':continue
    part=obj.get('rig_part','fox_body')
    if obj.name.startswith(('05 · brush tail','Tail grain')):part='fox_tail'
    if obj.name.startswith(('Brass bell ring','Carved jade bell','Bell pale','Bell sound','Bell incised','Bell clasp')):part='fox_bell'
    groups[part].append(obj)
    # Existing blended pigment remains; metal and relief parts keep their
    # individual colors embedded as vertices under the single toon material.
    attr=obj.data.color_attributes.get('Pigment')
    if not attr:
        color=tuple(obj.data.materials[0].diffuse_color) if obj.data.materials else (1,1,1,1)
        attr=obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for value in attr.data:value.color=color
    obj.data.materials.clear();obj.data.materials.append(painted)
    for poly in obj.data.polygons:poly.material_index=0
for part,objs in groups.items():
    if not objs:continue
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objs:obj.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    obj=bpy.context.object;obj.name=part+'_mesh'
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    parent_keep(obj,pivots[part])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'wild-ly.glb'),export_format='GLB',export_apply=True,use_selection=True,export_yup=True)
if os.environ.get('SKIP_PREVIEW')=='1':
    raise SystemExit
# Preview of the actual mesh, neutral floor; camera copied conceptually in engine.
world=bpy.data.worlds.new('Warm ambient');bpy.context.scene.world=world
world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.15,.22,.18,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.55
def area(name,loc,power,color,size,target):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(4,-6,7),730,(1,.84,.62),4,(0,0,1))
area('Fill',(-3,-4,4),510,(.65,.88,1),3,(0,0,1))
area('Rim',(0,4,4),850,(1,.83,.56),3,(0,0,1))
bpy.ops.object.camera_add(location=(3.8,-7.6,3.7))
cam=bpy.context.object;cam.rotation_euler=(Vector((.12,0,1.25))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=4.65
scene=bpy.context.scene;scene.camera=cam;scene.render.engine='BLENDER_EEVEE_NEXT'
scene.render.resolution_x=900;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True;scene.render.filepath=PREVIEW
scene.view_settings.view_transform='AgX'
bpy.ops.render.render(write_still=True)
