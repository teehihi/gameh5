"""Original three-contact fox Finisher. Uses exact approved alternate2 skin/model."""
import bpy,math,os
from mathutils import Vector as V,Quaternion
from math import pi,sin
D=os.path.dirname(os.path.abspath(__file__))
arm=bpy.data.objects['Fox rig'];data=arm.data;scene=bpy.context.scene;scene.render.fps=30
rest={p.name:(p.head_local.copy(),p.tail_local.copy()) for p in data.bones}
legs={n:(rest[n+'_upper'][0],rest[n+'_upper'][1],rest[n+'_lower'][1],rest[n+'_paw'][1]) for n in ('FL','FR','HL','HR')}
def clamp(x,a=0,b=1):return max(a,min(b,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def cv(keys,t):
    if t<=keys[0][0]:return keys[0][1]
    for (a,u),(b,v) in zip(keys,keys[1:]):
      if t<=b:return u+(v-u)*smooth((t-a)/(b-a))
    return keys[-1][1]
def pb(n,a,b,twist=0):
    oa,ob=rest[n];a=V(a);b=V(b);q=(ob-oa).normalized().rotation_difference((b-a).normalized())
    if twist:q=Quaternion((b-a).normalized(),twist)@q
    m=q.to_matrix().to_4x4()@data.bones[n].matrix_local;m.translation=a
    p=arm.pose.bones[n];p.rotation_mode='QUATERNION';p.matrix=m
def ik(h,target,oh,ok,oa):
    d=target-h;ds=d.length;d.normalize();l1=(ok-oh).length;l2=(oa-ok).length
    dd=clamp(ds,.04,l1+l2-.004);a=(l1*l1-l2*l2+dd*dd)/(2*dd)
    n=ok-oh;n-=d*n.dot(d);n.normalize()
    return h+d*a+n*math.sqrt(max(0,l1*l1-a*a)),h+d*dd
# Contact timeline: exact frame 9=.300, frame16=.533333, frame24=.800.
# Two alternating quick strokes, then a bigger re-load and descending final rake.
# Bone motion is local to model, outer lane travel is intentionally not baked.
def pose(t):
    dx=cv([(0,0),(.133,-.23),(.20,.04),(.30,.22),(.366,.08),(.433,.04),(.533,.22),(.60,.05),(.667,-.08),(.733,.14),(.800,.30),(.867,.18),(1.0,.04),(1.2,0),(4/3,0)],t)
    dz=cv([(0,0),(.133,-.28),(.20,.20),(.266,.30),(.30,.22),(.366,.06),(.433,.24),(.533,.15),(.60,.02),(.667,-.14),(.733,.34),(.800,.29),(.867,.03),(.967,-.14),(1.2,0),(4/3,0)],t)
    pitch=cv([(0,0),(.133,-.22),(.20,.27),(.266,.13),(.30,-.18),(.366,-.11),(.433,.17),(.533,-.13),(.60,-.08),(.667,-.18),(.733,.33),(.800,-.24),(.867,-.29),(.967,-.08),(1.2,0)],t)
    yaw=cv([(0,0),(.133,-.11),(.233,-.23),(.30,.07),(.366,.25),(.433,.26),(.50,.02),(.533,-.11),(.60,-.24),(.667,-.18),(.733,-.27),(.800,.13),(.867,.26),(1.05,-.05),(1.2,0)],t)
    roll=cv([(0,0),(.133,.09),(.233,-.15),(.30,.09),(.366,.18),(.433,.14),(.533,-.10),(.60,-.18),(.667,.08),(.733,-.18),(.800,.12),(.867,.20),(1.05,-.04),(1.2,0)],t)
    q=Quaternion((0,0,1),yaw)@Quaternion((0,1,0),-pitch)@Quaternion((1,0,0),roll);pivot=V((-.15,0,1.02));shift=V((dx,0,dz))
    def bodyp(p):return pivot+q@(p-pivot)+shift
    for n in ('body','chest','head'):
      a,b=rest[n];aa=bodyp(a);bb=bodyp(b)
      if n=='chest':
         r=cv([(0,0),(.233,-.11),(.30,.13),(.366,.12),(.433,.10),(.533,-.13),(.60,-.10),(.733,-.14),(.800,.18),(.867,.13),(1.09,0)],t)
         bb=aa+Quaternion((0,0,1),r)@(bb-aa)
      if n=='head':
         r=cv([(0,0),(.233,-.23),(.30,.48),(.366,.20),(.433,-.16),(.533,.42),(.60,.22),(.733,-.25),(.800,.57),(.867,.31),(1.10,0)],t)
         retract=cv([(0,0),(.233,-.06),(.30,-.13),(.366,-.05),(.433,-.08),(.533,-.13),(.60,-.04),(.733,-.08),(.800,-.18),(.867,-.09),(1.07,0)],t)
         aa=aa+V((retract,0,0));bb=aa+Quaternion((0,1,0),r)@(bb-bodyp(a))
      pb(n,aa,bb)
    for n,(h,k,a,to) in legs.items():
      front=n[0]=='F';left=n[1]=='L';hh=bodyp(h);px=py=pz=0;twist=0
      if front and left:
        # First fast near-side slash, retract into chest during far-side slash,
        # then load the near paw far above the shoulder for a heavier finisher.
        px=cv([(0,0),(.133,0),(.20,.10),(.233,.42),(.266,.78),(.30,1.00),(.333,.83),(.366,.54),(.40,.11),(.433,-.19),(.50,-.11),(.533,-.12),(.60,.06),(.667,.10),(.70,.24),(.733,.48),(.766,.82),(.800,1.07),(.833,.84),(.867,.52),(.933,.10),(1.02,0),(1.2,0)],t)
        pz=cv([(0,0),(.133,0),(.20,.67),(.233,1.19),(.266,1.03),(.30,.85),(.333,.64),(.366,.39),(.40,.48),(.433,.40),(.50,.28),(.533,.22),(.60,.16),(.667,.18),(.70,.70),(.733,1.42),(.766,1.16),(.800,.76),(.833,.47),(.867,.23),(.933,.02),(1.05,0)],t)
        py=cv([(0,0),(.133,0),(.20,-.30),(.233,-.54),(.266,-.37),(.30,-.02),(.333,.34),(.366,.47),(.40,.13),(.433,-.03),(.533,-.05),(.60,0),(.667,-.02),(.70,-.32),(.733,-.65),(.766,-.38),(.800,.06),(.833,.41),(.867,.50),(.933,.12),(1.03,0)],t)
        flex=cv([(0,0),(.20,-.54),(.233,-.90),(.266,-.30),(.30,.65),(.333,1.0),(.366,.86),(.40,.38),(.433,.23),(.533,.15),(.60,0),(.70,-.54),(.733,-1.03),(.766,-.27),(.800,.82),(.833,1.13),(.867,.94),(.933,.35),(1.06,0)],t)
        rake=cv([(0,0),(.20,-.55),(.233,-.82),(.266,-.42),(.30,.28),(.333,.80),(.366,.95),(.40,.31),(.433,.03),(.533,0),(.60,0),(.70,-.45),(.733,-.90),(.766,-.40),(.800,.44),(.833,1.03),(.867,1.02),(.933,.28),(1.06,0)],t)
        twist=cv([(0,0),(.20,-.30),(.233,-.44),(.266,-.14),(.30,.45),(.333,.71),(.366,.57),(.40,.20),(.433,0),(.60,0),(.70,-.20),(.733,-.48),(.766,-.13),(.800,.56),(.833,.80),(.867,.60),(.933,.18),(1.06,0)],t)
      elif front:
        # Far-side counter-cut: opposite lateral sweep, not the same pose mirrored
        # in screen space. It is deliberately faster and lower than final left cut.
        px=cv([(0,0),(.133,0),(.20,-.28),(.266,-.26),(.30,-.10),(.366,.10),(.40,.28),(.433,.45),(.466,.68),(.50,.88),(.533,.98),(.566,.75),(.60,.47),(.633,.20),(.667,-.04),(.733,-.18),(.800,-.05),(.867,.14),(.967,.05),(1.06,0)],t)
        pz=cv([(0,0),(.133,0),(.20,.20),(.266,.38),(.30,.26),(.366,.46),(.40,.89),(.433,1.04),(.466,.98),(.50,.90),(.533,.70),(.566,.44),(.60,.24),(.633,.10),(.667,0),(.733,.39),(.800,.34),(.867,.08),(.967,0)],t)
        py=cv([(0,0),(.20,.06),(.266,.10),(.30,.13),(.366,.20),(.40,.48),(.433,.52),(.466,.40),(.50,.20),(.533,.02),(.566,-.30),(.60,-.42),(.633,-.11),(.667,0),(.733,.14),(.800,.15),(.867,.02),(1.02,0)],t)
        flex=cv([(0,0),(.20,.22),(.30,.18),(.366,-.24),(.40,-.59),(.433,-.79),(.466,-.34),(.50,.18),(.533,.68),(.566,.99),(.60,.72),(.633,.25),(.667,0),(.733,.32),(.800,.36),(.867,.09),(1.06,0)],t)
        rake=cv([(0,0),(.30,0),(.366,.23),(.40,.64),(.433,.75),(.466,.45),(.50,.10),(.533,-.36),(.566,-.83),(.60,-.91),(.633,-.32),(.667,0),(1.06,0)],t)
        twist=cv([(0,0),(.30,0),(.366,.20),(.40,.30),(.433,.38),(.466,.12),(.50,-.16),(.533,-.44),(.566,-.70),(.60,-.51),(.633,-.18),(.667,0),(1.06,0)],t)
      else:
        # Rear paws push drive initially; then alternating step/brace between
        # strikes and one strongest push before final leap. Grounded at end.
        px=cv([(0,0),(.133,0),(.20,-.23),(.30,-.38),(.366,-.14),(.433,-.18),(.533,-.29),(.60,-.11),(.667,0),(.733,-.29),(.800,-.48),(.867,-.21),(.967,0),(1.10,0)],t)
        pz=cv([(0,0),(.133,0),(.20,.11),(.30,.18),(.366,.01),(.433,.11 if left else .05),(.533,.11 if left else .18),(.60,0),(.667,0),(.733,.16),(.800,.22),(.867,.03),(.967,0)],t)
        py=0;flex=.42*clamp(pz/.36);rake=0
      target=a+V((px,py,pz));kk,aa=ik(hh,target,h,k,a)
      pb(n+'_upper',hh,kk);pb(n+'_lower',kk,aa)
      foot_dir=Quaternion((0,0,1),rake)@Quaternion((0,1,0),flex)@(to-a)
      pb(n+'_paw',aa,aa+foot_dir,twist)
    tail=bodyp(rest['tail0'][0])
    for i in range(3):
      n='tail'+str(i);a,b=rest[n];delay=max(0,t-i*.035)
      sw=cv([(0,0),(.133,-.18),(.233,.20),(.30,.38),(.366,.18),(.433,-.23),(.533,-.38),(.60,-.18),(.667,.08),(.733,.21),(.800,.46),(.867,.30),(1.05,-.12),(1.20,0)],delay)
      bend=cv([(0,0),(.133,.41),(.233,-.63),(.30,-.67),(.366,-.20),(.433,-.47),(.533,-.51),(.60,-.10),(.667,.33),(.733,-.73),(.800,-.79),(.867,-.21),(.967,.19),(1.15,0)],delay)
      end=tail+Quaternion((0,0,1),sw)@(Quaternion((0,1,0),bend)@(q@(b-a)));pb(n,tail,end);tail=end
    for i,n in enumerate(('earL','earR')):
      a,b=rest[n];aa=bodyp(a);d=q@(b-a)
      flick=cv([(0,0),(.133,-.36),(.233,.17),(.30,-.09),(.366,.04),(.433,.19),(.533,-.14),(.60,.06),(.667,-.29),(.733,.18),(.800,-.22),(.867,.07),(1.12,0)],max(0,t-i*.016))
      pb(n,aa,aa+Quaternion((0,1,0),flick)@d)
    a,b=rest['bell'];aa=bodyp(a);bend=cv([(0,0),(.133,.24),(.233,-.61),(.30,.42),(.366,.62),(.433,-.52),(.533,.51),(.60,.43),(.667,.17),(.733,-.71),(.800,.68),(.867,.40),(.967,-.25),(1.16,0)],t)
    pb('bell',aa,aa+Quaternion((0,1,0),bend)@(b-a))
# Record actual pose at every frame, keep prior actions and NLA tracks unchanged.
scene.frame_set(0)
action=bpy.data.actions.new('Finisher');arm.animation_data.action=action
for f in range(41):
 pose(f/30)
 for p in arm.pose.bones:
    for prop in ('location','rotation_quaternion','scale'):p.keyframe_insert(data_path=prop,frame=f,group=p.name)
action.use_fake_user=True
track=arm.animation_data.nla_tracks.new();track.name='Finisher';track.strips.new('Finisher',0,action);track.mute=True
arm.animation_data.action=bpy.data.actions['Idle'];scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True)
for ob in arm.children:ob.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=D+'/generated-finisher.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_yup=True,export_apply=False)
bpy.ops.wm.save_as_mainfile(filepath=D+'/wild-ly-studio.blend')
# Key pose proof at a fixed camera, no effects.
if not os.environ.get('SKIP_RENDER'):
 arm.animation_data.action=action;scene.eevee.taa_render_samples=10;scene.render.resolution_x=600;scene.render.resolution_y=390
 for f in [0,4,7,9,11,13,16,18,20,22,24,26,29,36,40]:
    scene.frame_set(f);scene.render.filepath=D+'/finisher-%02d.png'%f;bpy.ops.render.render(write_still=True)
