"""Original Càng Kẹp Đồng guardian — matte ancient bronze and sea-green cast-plate rig."""
import bpy, os, math
from mathutils import Vector, Quaternion
from math import sin,cos,pi
D=os.path.dirname(os.path.abspath(__file__)); V=Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;S.render.fps=30
def clamp(x):return max(0,min(1,x))
def rgb(h):
    a=[int(h[i:i+2],16)/255 for i in [0,2,4]];return V([v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in a])
bronze=rgb('A96B43'); edge=rgb('C29762'); patina=rgb('315F62'); deep=rgb('243638'); glint=rgb('8ADDD4'); dark=rgb('171E24')
M=bpy.data.materials.new('Matte hand-painted antiqued bronze');M.use_nodes=True
P=M.node_tree.nodes.get('Principled BSDF');P.inputs['Roughness'].default_value=.97;P.inputs['Specular IOR Level'].default_value=.07
N=M.node_tree.nodes.new('ShaderNodeVertexColor');N.layer_name='Pigment';M.node_tree.links.new(N.outputs['Color'],P.inputs['Base Color'])
pieces=[];rest={}
def bone(name,a,b):rest[name]=(V(a),V(b));return name
def mesh(name,verts,faces,base,bone,bevel=0,smooth=False):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    if bevel:
      mod=o.modifiers.new('Edge chamfer','BEVEL');mod.width=bevel;mod.segments=1;bpy.ops.object.modifier_apply(modifier=mod.name)
    for f in m.polygons:f.use_smooth=smooth
    m.materials.append(M);p=m.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for v in m.vertices:
        x,y,z=v.co;grain=.035*sin(29*x+9*z)*cos(18*y-17*z)+.02*sin(53*z+35*x)
        c=base*(.87+.13*max(0,v.normal.z)+grain)
        # subtle patina in copper creases rather than toy sheen
        if base==bronze:c=c.lerp(patina,.12*max(0,-v.normal.z))
        p.data[v.index].color=(*[clamp(a) for a in c],1)
    g=o.vertex_groups.new(name=bone);g.add(list(range(len(m.vertices))),1,'REPLACE');pieces.append(o);o.select_set(False);return o
def loft(name,path,col,bone,sides=8):
    verts=[];faces=[];ps=[V(p) for p in path]
    for i,p in enumerate(ps):
      t=(V(ps[min(i+1,len(ps)-1)][:3])-V(ps[max(0,i-1)][:3])).normalized();r=V((0,0,1));r=V((0,1,0)) if abs(t.dot(r))>.94 else r
      a=(r-t*r.dot(t)).normalized();b=t.cross(a).normalized()
      for j in range(sides):
        q=(j+.5)*2*pi/sides;verts.append(tuple(V(p[:3])+a*p[4]*cos(q)+b*p[3]*sin(q)))
    for i in range(len(ps)-1):
      for j in range(sides):faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    faces.extend((tuple(reversed(range(sides))),tuple((len(ps)-1)*sides+i for i in range(sides))))
    return mesh(name,verts,faces,col,bone,.014)
def shell(name,ringdefs,col,bone,n=10):
    # low stepped cast shell, angular dorsal body planes and real thickness
    verts=[]
    for x,y,z,rx,ry in ringdefs:
      for i in range(n):
        a=2*pi*i/n;verts.append((x+rx*cos(a),y+ry*sin(a),z))
    faces=[]
    for k in range(len(ringdefs)-1):
      for i in range(n):faces.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    faces.extend((tuple(reversed(range(n))),tuple((len(ringdefs)-1)*n+i for i in range(n))))
    return mesh(name,verts,faces,col,bone,.017)
bone('core',(-.4,0,.73),(.48,0,.73))
shell('Wedge undercarriage',[(0,0,.42,.57,.79),(0,0,.62,.78,1.02),(0,0,.84,.75,.97)],dark,'core')
shell('Forged crab hull',[(0,0,.73,.76,.98),(-.04,0,1.00,.83,1.04),(-.13,0,1.25,.64,.81),(-.22,0,1.34,.35,.50)],bronze,'core',12)
shell('Blue steel dorsal guard',[(-.13,0,1.18,.62,.80),(-.18,0,1.29,.55,.72),(-.25,0,1.44,.32,.38),(-.3,0,1.45,.23,.29)],patina,'core',10)
# Three asymmetrical scalloped shell ridges, no stacked dome spheres.
for yy in [-.50,0,.50]:
    loft('Rib seam',[(-.7,yy,.98,.023,.025),(-.50,yy,1.28,.036,.035),(-.16,yy*.8,1.39,.04,.035),(.28,yy*.9,1.24,.035,.035),(.61,yy,1.04,.018,.018)],edge,'core',6)
# A narrow recessed eye slit like a submarine viewport; harsh dark brow.
loft('Optical mask',[(.60,-.64,.97,.09,.11),(.78,-.34,1.05,.15,.15),(.82,0,1.06,.15,.15),(.77,.33,1.05,.15,.15),(.6,.64,.97,.09,.11)],dark,'core',8)
loft('Optical inset',[(.85,-.49,1.04,.036,.040),(1.01,-.17,1.06,.035,.045),(1.02,.17,1.06,.035,.045),(.85,.49,1.04,.034,.04)],glint,'core',6)
loft('Armored brow',[(.63,-.65,1.12,.04,.035),(.80,-.33,1.17,.09,.065),(.85,0,1.19,.11,.065),(.80,.33,1.17,.09,.065),(.63,.65,1.12,.04,.035)],bronze,'core',6)
# Raised copper brow fins and incised dorsal glyph accents, visibly cast not glossy.
for side in [-1,1]:
    loft('Dorsal guard trim',[(-.62,side*.35,1.18,.027,.023),(-.46,side*.55,1.31,.034,.027),(-.19,side*.67,1.34,.038,.03),(.21,side*.51,1.29,.032,.024),(.38,side*.32,1.22,.015,.019)],edge,'core',6)
    loft('Sea glass inset',[(.49,side*.62,.95,.034,.037),(.63,side*.57,1.06,.04,.035),(.66,side*.51,1.09,.01,.012)],glint,'core',6)
# engraved angular jaw triangles, purposeful articulations
loft('Mandible guard',[(.47,-.61,.73,.06,.09),(.73,-.3,.67,.13,.13),(.79,.0,.65,.13,.15),(.73,.3,.67,.13,.13),(.47,.61,.73,.06,.09)],patina,'core',6)
legs={};arms={}
for side in [-1,1]:
    suf='L' if side<0 else 'R'
    for j,x in enumerate([.24,-.20,-.58]):
      n=suf+str(j);h=V((x,side*.74,.78));k=V((x-.12,side*1.28,.90-j*.045));f=V((x-.21-j*.08,side*1.64,.085))
      legs[n]=(h,k,f);bone('leg'+n+'a',h,k);bone('leg'+n+'b',k,f)
      loft('Shoulder strut',[(*h,.16,.14),((h.x+k.x)/2,(h.y+k.y)/2,(h.z+k.z)/2+.10,.21,.15),(*k,.145,.13)],bronze,'leg'+n+'a')
      loft('Leg angular blade',[(*k,.145,.13),(k.x-.09,side*1.48,.51,.15,.12),(*f,.07,.07),(f.x+.09,f.y,f.z-.035,.06,.03)],patina,'leg'+n+'b')
      loft('Leg brass ridge',[(k.x+.04,k.y,k.z+.08,.035,.035),(k.x-.03,side*1.48,.58,.035,.035),(f.x+.04,f.y,f.z+.07,.015,.018)],edge,'leg'+n+'b',6)
    h=V((.43,side*.67,.78)); e=V((.91,side*.98,.78)); p=V((1.31,side*1.02,.69));size=1.14 if side<0 else .93
    bone('arm'+suf,h,p);arms[suf]=(h,p)
    loft('Steel elbow', [(*h,.13,.14),(*e,.15,.16),(*p,.20,.18)],patina,'arm'+suf,10)
    loft('Forged asymmetrical gauntlet',[(.94,side*.99,.72,.22*size,.18*size),(1.22,side*1.02,.73,.34*size,.29*size),(1.51,side*1.02,.72,.35*size,.28*size),(1.71,side*1.02,.68,.25*size,.18*size)],bronze,'arm'+suf,10)
    loft('Gauntlet ridge',[(1.02,side*1.02,.91,.07,.035),(1.27,side*1.02,.99,.17,.035),(1.56,side*1.02,.93,.16,.034)],edge,'arm'+suf,6)
    for finger in [-1,1]:
      fn='jaw'+suf+('1' if finger<0 else '2');start=V((1.49,side*1.02+finger*.19,.69));end=V((2.24,side*1.02+finger*.22,.62));bone(fn,start,end)
      loft('Forged open sickle',[
        (*start,.21*size,.18*size),(1.78,side*1.02+finger*.34*size,.70,.27*size,.19*size),(2.04,side*1.02+finger*.27*size,.66,.17*size,.15*size),(*end,.035,.025)
      ],bronze,fn,10)
      loft('Pincer cutting edge',[(1.63,side*1.02+finger*.14,.79,.08,.045),(1.97,side*1.02+finger*.16,.76,.06,.042),(2.25,side*1.02+finger*.22,.64,.018,.018)],edge,fn,6)
      for i in range(2):
        x=1.72+i*.19;y=side*1.02+finger*(.17-i*.03)
        loft('Inner tooth',[(x,y,.67,.056,.057),(x+.055,y-finger*.09,.655,.008,.012)],dark,fn,6)
# Rig and join into a single mesh with one painted material.
A=bpy.data.armatures.new('Cast plate structure');R=bpy.data.objects.new('Cang rig',A);bpy.context.collection.objects.link(R)
bpy.ops.object.select_all(action='DESELECT');R.select_set(True);bpy.context.view_layer.objects.active=R;bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b) in rest.items():
    e=A.edit_bones.new(name);e.head=a;e.tail=b
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.object.select_all(action='DESELECT')
for o in pieces:o.select_set(True)
bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join();body=bpy.context.object;body.name='Ancient copper guardian';m=body.modifiers.new('Rigid skeletal plates','ARMATURE');m.object=R;body.parent=R
def setbone(n,a,b):
    olda,oldb=rest[n];a=V(a);b=V(b);q=(oldb-olda).normalized().rotation_difference((b-a).normalized());matrix=q.to_matrix().to_4x4()@A.bones[n].matrix_local;matrix.translation=a
    p=R.pose.bones[n];p.rotation_mode='QUATERNION';p.matrix=matrix
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def cv(k,t):
    if t<=k[0][0]:return k[0][1]
    for (a,u),(b,v) in zip(k,k[1:]):
      if t<=b:return u+(v-u)*smooth((t-a)/(b-a))
    return k[-1][1]
def solve(h,target,h0,k0,a0):
    d=target-h;l1=(h0-k0).length;l2=(a0-k0).length;dd=min(d.length,l1+l2-.004);d.normalize();u=(l1*l1-l2*l2+dd*dd)/(2*dd);p=k0-h0;p-=d*p.dot(d);p.normalize();return h+d*u+p*math.sqrt(max(0,l1*l1-u*u)),h+d*dd
def pose(clip,t):
    if clip=='Idle':dx=0;dz=.023*sin(2*pi*t/2.4);pitch=.018*sin(2*pi*t/2.4)
    elif clip=='Hit':
      dx=cv([(0,0),(.067,-.20),(.17,-.32),(.29,-.18),(.6,-.03),(.733,0)],t);dz=cv([(0,0),(.067,.05),(.17,-.16),(.38,-.12),(.733,0)],t);pitch=cv([(0,0),(.067,.34),(.17,.24),(.4,-.13),(.733,0)],t)
    elif clip=='Attack':
      dx=cv([(0,0),(.133,-.10),(.333,.22),(.58,.07),(.93,0)],t);dz=cv([(0,0),(.133,-.12),(.333,.14),(.49,-.08),(.93,0)],t);pitch=cv([(0,0),(.15,.08),(.333,-.14),(.93,0)],t)
    else:dx=0;dz=cv([(0,-.33),(.27,-.18),(.55,.05),(.8,0)],t);pitch=0
    q=Quaternion((0,1,0),pitch);pivot=V((0,0,.76));offset=V((dx,0,dz))
    def bodyp(p):return pivot+q@(V(p)-pivot)+offset
    a,b=rest['core'];setbone('core',bodyp(a),bodyp(b))
    for n,(h,k,f) in legs.items():
      hh=bodyp(h);ff=f.copy()
      if clip=='Hit':
         ff.x+=cv([(0,0),(.14,-.14 if n.endswith('0') else -.07),(.36,-.09),(.73,0)],t)
         ff.z+=cv([(0,0),(.13,.08 if n.endswith('0') else .02),(.30,0)],t)
      elif clip=='Attack':
         ff.x+=cv([(0,0),(.133,0),(.333,.12 if n.endswith('0') else -.08),(.66,0)],t)
      kk,ff=solve(hh,ff,h,k,f)
      setbone('leg'+n+'a',hh,kk);setbone('leg'+n+'b',kk,ff)
    for suf,(h,p) in arms.items():
      if clip=='Idle':rot=.06*sin(2*pi*t/2.4+(.8 if suf=='R' else 0));open=.09*sin(4*pi*t/2.4)
      elif clip=='Hit':
        rot=cv([(0,0),(.067,-.48),(.20,-.31),(.5,.08),(.73,0)],t);open=cv([(0,0),(.09,-.22),(.25,.25),(.73,0)],t)
      elif clip=='Attack':
        rot=cv([(0,0),(.133,-.48),(.333,.19),(.53,.12),(.93,0)],t);open=cv([(0,0),(.133,-.24),(.333,.43),(.54,.06),(.93,0)],t)
      else:rot=-.38*(1-clamp(t/.8));open=.25*(1-clamp(t/.8))
      ar=Quaternion((0,1,0),rot);hh=bodyp(h);pp=hh+ar@(q@(p-h));setbone('arm'+suf,hh,pp)
      for i in [1,2]:
        n='jaw'+suf+str(i);a,b=rest[n];aa=hh+ar@(q@(a-h));d=ar@(q@(b-a));d=Quaternion((0,0,1),open*(1 if i==1 else -1))@d;setbone(n,aa,aa+d)
for clip,dur in [('Idle',2.4),('Attack',1),('Hit',.733333),('Summon',.8)]:
    act=bpy.data.actions.new(clip);R.animation_data_create();R.animation_data.action=act
    for f in range(0,round(dur*30)+1):
      pose(clip,f/30)
      for p in R.pose.bones:
        for prop in ('location','rotation_quaternion','scale'):p.keyframe_insert(data_path=prop,frame=f,group=p.name)
    act.use_fake_user=True;tr=R.animation_data.nla_tracks.new();tr.name=clip;tr.strips.new(clip,0,act);tr.mute=True
R.animation_data.action=bpy.data.actions['Idle'];S.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');R.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=R
bpy.ops.export_scene.gltf(filepath=D+'/gear-cang-studio.glb',export_format='GLB',use_selection=True,export_animation_mode='NLA_TRACKS',export_animations=True,export_yup=True)
bpy.ops.object.camera_add(location=(5.3,-7.1,4.2));C=bpy.context.object;C.rotation_euler=(V((.3,0,.70))-C.location).to_track_quat('-Z','Y').to_euler();C.data.type='ORTHO';C.data.ortho_scale=4.8;S.camera=C
for pos,power,color in [((2,-4,5),440,(1,.85,.70)),((-3,3,4),190,(.65,.85,1))]:
   bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=color;o.data.size=5;o.rotation_euler=(V((0,0,.7))-o.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='BLENDER_EEVEE_NEXT';S.eevee.taa_render_samples=24;S.world.color=(.26,.28,.29);S.view_settings.view_transform='Standard';S.render.resolution_x=800;S.render.resolution_y=520;S.render.film_transparent=True
bpy.ops.wm.save_as_mainfile(filepath=D+'/gear-cang-studio.blend')
if not os.environ.get('SKIP_RENDER'):
    for clip,frames in [('Idle',[0,18]),('Hit',[0,2,5,11,22]),('Attack',[0,4,10,16,30])]:
        R.animation_data.action=bpy.data.actions[clip]
        for f in frames:S.frame_set(f);S.render.filepath=D+'/crab-'+clip.lower()+'-%02d.png'%f;bpy.ops.render.render(write_still=True)
print('CRAB',len(body.data.vertices),'vertices',len(body.data.polygons),'faces',len(rest),'bones')
