"""GameH5 original painted forest spirit, unified voxel sculpture and skinned pose clips.
No borrowed asset. Blender 4.x script. Authoring axis +X, ground Z=0."""
import bpy, os, math
from mathutils import Vector, Matrix, Quaternion
from math import sin,cos,pi
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
V=Vector
def clamp(x,a=0,b=1):return max(a,min(b,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def rgb(hex): 
    rgb=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
    return V([v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb])
paint=bpy.data.materials.new('Matte mineral pigment');paint.use_nodes=True
bs=paint.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.96
bs.inputs['Specular IOR Level'].default_value=.08
vc=paint.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Pigment'
paint.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
def solid(name,h):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb(h),1);p.inputs['Roughness'].default_value=.9;p.inputs['Specular IOR Level'].default_value=.12
    m.diffuse_color=(*rgb(h),1);return m
ink=solid('Charcoal','231B1E');eye=solid('Golden eye','ECC168');cream=solid('Bone white','E6D7AC')
jade=solid('Patinated green bell','407B65');gold=solid('Weathered brass','B99550');red=solid('Silk ribbon','9C3D32')
parts=[]
def loft(name,path,mat=None,sides=16,sub=3,union=True,sharp=1):
    ps=[V(p) for p in path];P=[]
    for i in range(len(ps)-1):
      a,b,c,d=ps[max(0,i-1)],ps[i],ps[i+1],ps[min(len(ps)-1,i+2)]
      for k in range(sub):
        t=k/sub;P.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    P.append(ps[-1]);verts=[];faces=[]
    for i,p in enumerate(P):
      t=(V(P[min(i+1,len(P)-1)][:3])-V(P[max(0,i-1)][:3])).normalized()
      a=V((0,1,0))
      if abs(t.dot(a))>.9:a=V((0,0,1))
      u=(a-t*t.dot(a)).normalized();v=t.cross(u).normalized()
      for k in range(sides):
        q=2*pi*k/sides;verts.append(tuple(V(p[:3])+u*max(.002,p[3])*math.copysign(abs(cos(q))**sharp,cos(q))+v*max(.002,p[4])*math.copysign(abs(sin(q))**sharp,sin(q))))
    for i in range(len(P)-1):
      for j in range(sides):faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    faces.extend((tuple(reversed(range(sides))),tuple((len(P)-1)*sides+j for j in range(sides))))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    if mat:mesh.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True
    bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(False)
    if union:parts.append(ob)
    return ob
def ell(name,pos,scale,mat,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,location=pos);o=bpy.context.object;o.name=name;o.scale=scale;o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    o.select_set(False);return o
# Unified anatomy, intentionally elongated heroic silhouette.
loft('torso',[(-.87,0,.93,.09,.13),(-.65,0,.96,.32,.36),(-.18,0,1.01,.24,.25),(.32,0,1.10,.35,.42),(.62,0,1.16,.31,.42),(.95,0,1.30,.11,.16)])
loft('neck',[(-.03,0,1.00,.23,.25),(.38,0,1.18,.34,.43),(.71,0,1.39,.28,.30),(.94,0,1.43,.20,.16)])
loft('skull + angular muzzle',[(.62,0,1.32,.08,.12),(.83,0,1.44,.33,.31),(1.06,0,1.44,.27,.26),(1.26,0,1.35,.17,.17),(1.51,0,1.28,.095,.080),(1.59,0,1.27,.065,.045)],sharp=.72)
# Thick mane, long sweeping pointed whorls; fused at roots.
for side in (-1,1):
  for i,(x,z,dy) in enumerate([(.79,1.47,.24),(.67,1.37,.32),(.51,1.24,.34),(.36,1.10,.31),(.22,.97,.23)]):
    loft('mane blade',[(x,side*dy*.75,z,.14,.13),(x-.13,side*(dy+.10),z-.025,.18,.13),(x-.36,side*(dy+.17),z+.015,.10,.08),(x-.58,side*(dy+.17),z+.10,.006,.008)],sides=12,sharp=.63)
  loft('tall angular ear',[(.89,side*.20,1.56,.15,.12),(.92,side*.25,1.75,.18,.11),(.88,side*.31,1.96,.11,.07),(.74,side*.37,2.19,.008,.008)],sides=12,sharp=.66)
# Tail has single organic curve like a brush, no toy cylinders near the tail base.
loft('storm plume',[(-.74,0,1.02,.16,.18),(-1.03,0,1.10,.22,.23),(-1.37,0,1.37,.34,.33),(-1.59,0,1.81,.43,.39),(-1.28,.04,2.06,.36,.32),(-.91,.12,2.11,.23,.23),(-.62,.17,1.97,.07,.12),(-.61,.20,1.77,.006,.009)],sides=24,sub=4)
# Feet have low wedge pads, shoulders/thighs smoothly fused into torso.
leg_data={}
for side in (-1,1):
 for front in (True,False):
    name=('F' if front else 'H')+('L' if side<0 else 'R')
    if front:
      hip=V((.44,side*.27,1.08));knee=V((.40,side*.31,.59));ankle=V((.58,side*.30,.145));toe=V((.75,side*.30,.08))
      pts=[(*hip,.23,.24),(.40,side*.29,.83,.18,.19),(*knee,.12,.12),(.45,side*.31,.37,.09,.09),(*ankle,.10,.10),(*toe,.12,.072),(.82,side*.30,.065,.025,.015)]
    else:
      hip=V((-.60,side*.26,1.01));knee=V((-.29,side*.32,.60));ankle=V((-.64,side*.31,.17));toe=V((-.43,side*.31,.07))
      pts=[(*hip,.28,.27),(-.48,side*.31,.80,.24,.24),(*knee,.13,.13),(-.47,side*.31,.39,.105,.10),(*ankle,.10,.10),(*toe,.13,.075),(-.34,side*.31,.065,.02,.02)]
    loft(name,pts,sides=15,sub=4,sharp=.76);leg_data[name]=(hip,knee,ankle,toe)
# Fuse the silhouette and reduce triangles but keep sharp brush-tip profile.
bpy.ops.object.select_all(action='DESELECT')
for ob in parts:ob.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();body=bpy.context.object;body.name='Fox — continuous skin'
mod=body.modifiers.new('Watertight sculpt union','REMESH');mod.mode='VOXEL';mod.voxel_size=.032;mod.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=mod.name)
mod=body.modifiers.new('Relax volume','SMOOTH');mod.factor=.42;mod.iterations=3;bpy.ops.object.modifier_apply(modifier=mod.name)
mod=body.modifiers.new('Game silhouette topology','DECIMATE');mod.ratio=.56;mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
for p in body.data.polygons:p.use_smooth=True
body.data.materials.append(paint)
# Matte brush pigments in surface coordinates, not metallic sphere highlights.
rust=rgb('B54D35');light=rgb('DB7847');deep=rgb('763A30');white=rgb('F0DAB0');darks=rgb('30252A')
p_col=body.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
def cblend(a,b,t):return a.lerp(b,clamp(t))
def sdf_line(p,a,b):
    d=b-a;t=clamp((p-a).dot(d)/d.length_squared);return (p-(a+d*t)).length,t
for v in body.data.vertices:
    x,y,z=v.co; ay=abs(y);n=v.normal
    brush=sin(29*x + 10*sin(z*4)+8*sin(y*9))*.035+sin(43*z+14*x+5*cos(y*13))*.022
    upper=clamp((z-.18)/1.8)
    color=cblend(deep,light, .27+.55*upper+.13*n.z+brush)
    # bristly boundary separating chest/cheek mane and creamy lower muzzle.
    strand=.016*sin(38*x+8*z)+.010*sin(78*x+19*y)
    mane_edge=(-.08<x<.97 and ay>.33+strand and z>.88)
    cheek=(x>.88 and z<1.38+.11*(x-1.1)+strand and ay>.09)
    chest=(.00<x<.68 and z<1.10-.18*abs(x-.35)+strand and ay<.42)
    under=z<.86 and abs(x)<.75 and ay<.20
    tail_tip=(z>1.97+.15*(-x-1)+strand and x<-.70)
    paws=z<.23+strand
    if mane_edge or cheek or chest or under or tail_tip or paws:
       color=cblend(rgb('A9947A'),white,.62+.24*n.z+brush*2)
    if (z>1.83+.18*sin(4*y) and x>.59 and ay>.1) or z<.075+strand*.3:
       color=cblend(darks,rgb('5C3732'),.32+n.z*.18)
    # Dark contour beneath folded surfaces and elongated paint stripes on back/tail.
    if abs(y)>.17 and z>.85 and sin(12*x+5*z+3*y)>.99:
       color=cblend(color,deep,.26)
    if .99<x<1.16 and z>1.58 and abs(y)<.08+abs(x-1.07)*.25:color=cblend(color,rgb('953E29'),.65)
    light_dot=n.dot(V((.20,-.60,.77)).normalized())
    # Broad, restrained matte shaping, no tiny noisy highlight flecks.
    band=.79 if light_dot<-.22 else .94 if light_dot<.35 else 1.05
    if .10<x<.74 and z<1.03 and abs(y)<.20:band*=.76
    if z<.42 and abs(y)>.24:band*=.91
    shadow=band
    color*=shadow*(1+brush)
    p_col.data[v.index].color=(*[clamp(a) for a in color],1)
# Rig in world rest positions, continuous skin with calculated normalized weights.
rest={}
def bone(n,a,b):rest[n]=(V(a),V(b))
bone('body',(-.64,0,1.02),(.47,0,1.10))
bone('chest',(.27,0,1.11),(.86,0,1.42))
bone('head',(.80,0,1.43),(1.54,0,1.28))
for j,(a,b) in enumerate(zip([(-.70,0,1.02),(-1.36,0,1.35),(-1.40,0,1.94)],[(-1.36,0,1.35),(-1.40,0,1.94),(-.65,.17,1.83)])):bone('tail'+str(j),a,b)
for side in (-1,1):bone('ear'+('L' if side<0 else 'R'),(.91,side*.20,1.58),(.74,side*.37,2.17))
for name,(h,k,a,t) in leg_data.items():
  bone(name+'_upper',h,k);bone(name+'_lower',k,a);bone(name+'_paw',a,t)
bone('bell',(.66,0,1.06),(.74,0,.59))
armdata=bpy.data.armatures.new('Fox anatomy');arm=bpy.data.objects.new('Fox rig',armdata);bpy.context.collection.objects.link(arm)
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b) in rest.items():
  p=armdata.edit_bones.new(name);p.head=a;p.tail=b
bpy.ops.object.mode_set(mode='OBJECT')
for name in rest:body.vertex_groups.new(name=name)
for v in body.data.vertices:
    p=v.co;x,y,z=p;ay=abs(y)
    # Restrict anatomical domains so nearest weights never cross into the far leg.
    candidates=['body','chest','head']
    if x<-.69:candidates+=['tail0','tail1','tail2']
    if x<-.94 or (x<-.52 and z>1.5):candidates=['tail0','tail1','tail2']
    elif x>.53 and z>1.60:candidates=['head','earL' if y<0 else 'earR']
    elif z<1.05 and ay>.13:
      s='L' if y<0 else 'R';f='F' if x>-.03 else 'H';candidates+= [f+s+'_upper',f+s+'_lower',f+s+'_paw']
      if z<.66:candidates=[f+s+'_upper',f+s+'_lower',f+s+'_paw']
    scores=[]
    for name in candidates:
      d,t=sdf_line(p,*rest[name]);d=max(.04,d)
      score=1/(d+.065)**5
      if name=='body' and x>.5:score*=.12
      if name=='head' and x<.55:score*=.12
      if name.endswith('_paw') and z>.30:score*=.05
      scores.append((score,name))
    scores=sorted(scores,reverse=True)[:4];total=sum(s for s,n in scores)
    for s,n in scores:body.vertex_groups[n].add([v.index],s/total,'REPLACE')
# Relax weights across connected surface to remove abrupt region transitions.
adj=[[] for v in body.data.vertices]
for e in body.data.edges:
    a,b=e.vertices;adj[a].append(b);adj[b].append(a)
weights=[{g.group:g.weight for g in v.groups} for v in body.data.vertices]
for repeat in range(5):
    nxt=[]
    for i,w in enumerate(weights):
      d={k:v*.55 for k,v in w.items()}
      for j in adj[i]:
        for k,v in weights[j].items():d[k]=d.get(k,0)+.45*v/max(1,len(adj[i]))
      pairs=sorted(d.items(),key=lambda p:p[1],reverse=True)[:4]
      total=sum(v for k,v in pairs);nxt.append({k:v/total for k,v in pairs})
    weights=nxt
for v,w in zip(body.data.vertices,weights):
    for g in list(v.groups):body.vertex_groups[g.group].remove([v.index])
    for k,value in w.items():body.vertex_groups[k].add([v.index],value,'REPLACE')
def attach(ob, bone):
  col=ob.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
  for value in col.data:value.color=(1,1,1,1)
  ob.vertex_groups.new(name=bone).add(list(range(len(ob.data.vertices))),1,'REPLACE')
  m=ob.modifiers.new('Bone skin','ARMATURE');m.object=arm;ob.parent=arm
m=body.modifiers.new('Continuous skin','ARMATURE');m.object=arm;body.parent=arm
# Graphic eyes: stretched angular charcoal brow, gold almond, narrow pupils.
for side in (-1,1):
  # Eye plane aligns to sloping muzzle at both sides.
  for name,pos,scale,mat in [
      ('Ink eye socket',(1.115,side*.233,1.453),(.152,.025,.051),ink),
      ('Amber iris',(1.139,side*.250,1.448),(.080,.016,.035),eye),
      ('Vertical pupil',(1.17,side*.266,1.447),(.019,.011,.033),ink),
      ('Pinpoint',(1.154,side*.275,1.460),(.012,.006,.011),cream)]:
    attach(ell(name,pos,scale,mat,rot=(0,-.43,side*-.16)),'head')
  attach(loft('ink brow',[(.97,side*.23,1.54,.008,.008),(1.13,side*.245,1.49,.029,.016),(1.28,side*.17,1.46,.003,.006)],ink,10,4,False),'head')
  attach(loft('mouth pen line',[(1.56,side*.045,1.236,.011,.009),(1.40,side*.102,1.212,.012,.012),(1.25,side*.152,1.225,.012,.009),(1.19,side*.171,1.25,.002,.002)],ink,8,3,False),'head')
attach(ell('Dark wedge nose',(1.575,0,1.273),(.075,.079,.042),ink),'head')
# Brass collar and cast jade bell, curved bell lip and inset dark underside.
bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,location=(.62,0,1.21),rotation=(0,pi/2-.25,0),major_radius=.342,minor_radius=.036)
o=bpy.context.object;o.name='Antique collar';o.scale=(1,1,.76);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.data.materials.append(gold);attach(o,'chest')
attach(loft('bell body',[(.77,0,.99,.045,.045),(.77,0,.92,.115,.115),(.77,0,.78,.14,.14),(.77,0,.68,.22,.20),(.77,0,.64,.20,.18)],jade,22,3,False),'bell')
attach(ell('Bell opening',(.77,0,.63),(.16,.19,.025),ink),'bell')
attach(ell('Bell striker',(.77,0,.60),(.04,.04,.055),gold),'bell')
# Separate sharp claw tips skinned to paw joints.
for n,(h,k,a,t) in leg_data.items():
  for dy in [-.055,0,.055]:
    p=t+V((.015,dy,-.004));attach(loft('claw',[(p.x,p.y,p.z,.03,.035),(p.x+.08,p.y,p.z-.016,.02,.02),(p.x+.12,p.y,p.z-.048,.003,.002)],ink,8,3,False),n+'_paw')
bpy.ops.object.select_all(action='DESELECT')
for ob in arm.children:
    if ob.type=='MESH':ob.select_set(True)
bpy.context.view_layer.objects.active=body;bpy.ops.object.join();body.name='Fox all skinned pigments'
# Animation. Armature poses baked at 30 Hz with analytic two-segment foot plant.
# Rotation maps original bone direction to actual segment. No moving complete GLB root.
def posebone(n,a,b,twist=0):
  pa,pb=rest[n];a=V(a);b=V(b)
  rd=(pb-pa).normalized().rotation_difference((b-a).normalized())
  if twist:rd=Quaternion((b-a).normalized(),twist)@rd
  mat=rd.to_matrix().to_4x4() @ armdata.bones[n].matrix_local
  mat.translation=a
  p=arm.pose.bones[n];p.rotation_mode='QUATERNION';p.matrix=mat
  # preserve rest segment length: IK uses exact lengths.
def mix(a,b,t):return a+(b-a)*t
def curve(keys,t):
  if t<=keys[0][0]:return keys[0][1]
  for (a,u),(b,v) in zip(keys,keys[1:]):
    if t<=b:return mix(u,v,smooth((t-a)/(b-a)))
  return keys[-1][1]
def solve(h,target,oldh,oldk,olda):
  # 3D two-link analytic IK using the original knee plane.
  d=target-h;dist=d.length;d.normalize();l1=(oldh-oldk).length;l2=(oldk-olda).length
  dd=clamp(dist,.04,l1+l2-.004);a=(l1*l1-l2*l2+dd*dd)/(2*dd)
  plane=oldk-oldh;plane-=d*plane.dot(d);plane.normalize()
  knee=h+d*a+plane*math.sqrt(max(0,l1*l1-a*a));actual=h+d*dd
  return knee,actual
def pose(clip,t):
    # attack timing: crouch 0–.133, launch .133–.300, contact .333, hitstop separate,
    # forepaw sweep, settle by .93. Root offsets are local anatomy lean, not lane travel.
    if clip=='Idle':
      dz=.021*sin(t*2*pi/2.4);dx=.013*sin(t*2*pi/2.4);pitch=.018*sin(t*2*pi/2.4)
    elif clip=='Attack':
      dz=curve([(0,0),(.133,-.31),(.205,.27),(.266,.36),(.333,.26),(.47,-.12),(.67,-.10),(.93,0),(1,0)],t)
      dx=curve([(0,0),(.133,-.24),(.205,.05),(.266,.17),(.333,.24),(.47,.18),(.67,.01),(.93,0),(1,0)],t)
      pitch=curve([(0,0),(.133,-.23),(.205,.31),(.266,.20),(.333,-.17),(.47,-.27),(.67,-.05),(.93,0)],t)
    elif clip=='Hit':
      dz=curve([(0,0),(.08,-.12),(.18,-.18),(.38,-.06),(.72,0)],t);dx=curve([(0,0),(.08,-.23),(.20,-.27),(.46,-.06),(.72,0)],t);pitch=curve([(0,0),(.08,.22),(.22,.1),(.72,0)],t)
    else:dz=curve([(0,-.38),(.24,-.29),(.50,.08),(.80,0)],t);dx=0;pitch=curve([(0,-.18),(.36,.10),(.8,0)],t)
    # Counter-rotate torso around the chest to load the rake, then whip
    # shoulder and hips across. Root-facing and all other clips remain unchanged.
    yaw=curve([(0,0),(.133,-.10),(.233,-.20),(.266,-.25),(.300,-.16),(.333,.03),(.366,.18),(.42,.24),(.60,-.07),(.93,0)],t) if clip=='Attack' else 0
    roll=curve([(0,0),(.133,.11),(.233,-.10),(.266,-.16),(.300,-.12),(.333,.08),(.366,.18),(.42,.08),(.67,0)],t) if clip=='Attack' else 0
    q=Quaternion((0,0,1),yaw)@Quaternion((0,1,0),-pitch)@Quaternion((1,0,0),roll);pivot=V((-.15,0,1.02));shift=V((dx,0,dz))
    def bodyp(p):return pivot+q@(V(p)-pivot)+shift
    for name in ('body','chest','head'):
      a,b=rest[name];aa=bodyp(a);bb=bodyp(b)
      if name=='chest' and clip=='Attack':
        # Chest leads the shoulder whip by about a single animation frame.
        twist=curve([(0,0),(.133,-.04),(.266,-.07),(.30,.03),(.333,.10),(.366,.12),(.48,0)],t)
        bb=aa+Quaternion((0,0,1),twist)@(bb-aa)
      if name=='head' and clip=='Attack':
        turn=curve([(0,0),(.133,-.12),(.21,-.22),(.30,.26),(.333,.48),(.48,.32),(.82,0)],t)
        aa=aa+V((curve([(0,0),(.13,0),(.25,-.08),(.333,-.13),(.56,0)],t),0,0));bb=aa+Quaternion((0,1,0),turn)@(bb-bodyp(rest[name][0]))
      posebone(name,aa,bb)
    for name,(h,k,a,to) in leg_data.items():
      front=name.startswith('F');lead=name.endswith('L');hip=bodyp(h)
      # Rear legs remain planted for anticipation. Both push off, then front
      # lead paw reaches first while other folds under chest, and lands heel-first.
      px=pz=py=0
      if clip=='Attack':
        if front and lead:
          # Raise the claw outside the shoulder, then draw the paw across
          # the victim on a diagonal: high/outside -> forward/inside -> low.
          px=curve([(0,0),(.13,0),(.205,-.10),(.233,.16),(.266,.36),(.300,.72),(.333,.99),(.366,.83),(.400,.57),(.475,.20),(.62,.02),(.9,0)],t)
          pz=curve([(0,0),(.15,0),(.205,.60),(.233,1.05),(.266,1.28),(.300,1.08),(.333,.85),(.366,.60),(.400,.40),(.475,.09),(.58,0),(.90,0)],t)
          py=curve([(0,0),(.15,0),(.205,-.30),(.233,-.47),(.266,-.55),(.300,-.39),(.333,-.02),(.366,.39),(.400,.48),(.475,.23),(.60,0)],t)
        elif front:
          px=curve([(0,0),(.15,0),(.205,-.28),(.266,-.28),(.333,-.12),(.400,.02),(.52,.26),(.68,0)],t)
          pz=curve([(0,0),(.16,0),(.205,.26),(.266,.40),(.333,.33),(.50,0)],t)
          py=curve([(0,0),(.205,.045),(.266,.10),(.333,.15),(.42,.08),(.58,0)],t)
        else:
          px=curve([(0,0),(.13,0),(.205,-.22),(.266,-.36),(.333,-.40),(.48,.06),(.62,0)],t)
          pz=curve([(0,0),(.17,0),(.205,.12),(.266,.16),(.333,.19),(.48,0)],t)
      elif clip=='Summon':
        px=curve([(0,.09 if front else -.07),(.8,0)],t)
      desired=a+V((px,py,pz));knee,ankle=solve(hip,desired,h,k,a)
      posebone(name+'_upper',hip,knee);posebone(name+'_lower',knee,ankle)
      foot_dir=to-a
      twist=0
      if clip=='Attack':
        if front and lead:
          # Wrist curls back during windup, pronates rapidly through strike,
          # claws turn toward slash direction; then fingers fold on follow-through.
          flex=curve([(0,0),(.133,0),(.233,-.72),(.266,-.91),(.300,-.30),(.333,.62),(.366,1.06),(.400,.93),(.475,.36),(.65,0)],t)
          rake=curve([(0,0),(.205,-.62),(.266,-.82),(.300,-.46),(.333,.28),(.366,.86),(.400,.98),(.475,.40),(.65,0)],t)
          twist=curve([(0,0),(.205,-.30),(.266,-.46),(.300,-.13),(.333,.45),(.366,.74),(.400,.58),(.475,.23),(.65,0)],t)
          foot_dir=Quaternion((0,0,1),rake)@Quaternion((0,1,0),flex)@foot_dir
        else:foot_dir=Quaternion((0,1,0),.55*clamp(pz/.45))@foot_dir
      posebone(name+'_paw',ankle,ankle+foot_dir,twist)
    # Tail chain accumulates an organic follow-through wave.
    ae=bodyp(rest['tail0'][0])
    for j in range(3):
      name='tail'+str(j);a,b=rest[name];d=q@(b-a)
      if clip=='Idle':sw=.11*sin(2*pi*t/2.4-j*.5);bend=.055*sin(2*pi*t/2.4-j*.7)
      elif clip=='Attack':
        sw=curve([(0,0),(.13,-.13),(.29,.22),(.40,.38),(.62,-.13),(.91,0)],max(0,t-j*.035))
        bend=curve([(0,0),(.133,.43),(.205,-.22),(.266,-.63),(.333,-.67),(.44,-.30),(.56,.16),(.89,0)],max(0,t-j*.04))
      elif clip=='Hit':sw=curve([(0,0),(.12,.23),(.29,-.13),(.69,0)],t);bend=-sw
      else:sw=.16*(1-clamp(t/.8));bend=.29*(1-clamp(t/.8))
      be=ae+Quaternion((0,0,1),sw)@ (Quaternion((0,1,0),bend)@d)
      posebone(name,ae,be);ae=be
    for i,name in enumerate(('earL','earR')):
      a,b=rest[name];a=bodyp(a);d=q@(b-rest[name][0])
      flick=.06*sin(2*pi*t/2.4+i*.9) if clip=='Idle' else curve([(0,0),(.133,-.35),(.333,.18),(.52,-.10),(.92,0)],t) if clip=='Attack' else -.11*sin(pi*clamp(t/.8))
      posebone(name,a,a+Quaternion((0,1,0),flick)@d)
    a,b=rest['bell'];aa=bodyp(a);bend=.09*sin(2*pi*t/2.4) if clip=='Idle' else curve([(0,0),(.13,.24),(.31,-.7),(.49,.42),(.64,-.14),(.91,0)],t) if clip=='Attack' else .17*sin(pi*clamp(t/.8))
    posebone('bell',aa,aa+Quaternion((0,1,0),bend)@(b-a))
for clip,duration in [('Idle',2.4),('Attack',1.0),('Hit',.73),('Summon',.8)]:
    action=bpy.data.actions.new(clip);arm.animation_data_create();arm.animation_data.action=action
    for f in range(0,round(duration*30)+1):
      pose(clip,f/30)
      for p in arm.pose.bones:
        p.keyframe_insert(data_path='location',frame=f,group=p.name);p.keyframe_insert(data_path='rotation_quaternion',frame=f,group=p.name);p.keyframe_insert(data_path='scale',frame=f,group=p.name)
    action.use_fake_user=True
    track=arm.animation_data.nla_tracks.new();track.name=clip;track.strips.new(clip,0,action);track.mute=True
arm.animation_data.action=bpy.data.actions['Idle']
scene.frame_set(0)
# save source before camera; all source anatomy editable.
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True)
for ob in arm.children:ob.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=OUT+'/wild-ly-studio.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_yup=True,export_apply=False)
# Studio proof lighting, pale grey-green matte board. No VFX or cosmetics added.
for t in arm.animation_data.nla_tracks:t.mute=True
arm.animation_data.action=bpy.data.actions['Idle']
bpy.ops.object.camera_add(location=(4.8,-8.0,4.3));cam=bpy.context.object;cam.rotation_euler=(V((0,0,1.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=4.8;scene.camera=cam
def light(name,pos,power,color,size):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(V((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(1,-4,6),420,(1,.84,.70),5)
light('Cool fill',(-3,3,4),190,(.64,.85,1),4)
scene.render.engine='BLENDER_EEVEE_NEXT';scene.world.color=(.25,.27,.25)
scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [x.name for x in scene.view_settings.bl_rna.properties['look'].enum_items] else 'None'
scene.eevee.taa_render_samples=12
scene.render.resolution_x=600;scene.render.resolution_y=390;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/wild-ly-studio.blend')
if not os.environ.get('SKIP_RENDER'):
 for clip,frames in [('Attack',[0,4,6,7,8,9,10,11,12,14,21,30])]:
    arm.animation_data.action=bpy.data.actions[clip]
    for f in frames:
       scene.frame_set(f);scene.render.filepath=OUT+'/'+clip.lower()+'-%02d.png'%f;bpy.ops.render.render(write_still=True)
print('FOX',len(body.data.vertices),'vertices',len(body.data.polygons),'faces',len(rest),'bones')
