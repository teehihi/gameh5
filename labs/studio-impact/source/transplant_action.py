import bpy,os
D=os.path.dirname(os.path.abspath(__file__))
old=bpy.data.actions['Attack'];old.name='Attack previous'
with bpy.data.libraries.load(D+'/generated-rake.blend',link=False) as (src,dst):
    dst.actions=['Attack']
new=dst.actions[0];assert new is not None
rig=bpy.data.objects['Fox rig']
for track in rig.animation_data.nla_tracks:
    if track.name=='Attack':
       for strip in track.strips:
          if strip.action==old:strip.action=new
bpy.data.actions.remove(old);new.name='Attack';new.use_fake_user=True
rig.animation_data.action=bpy.data.actions['Idle'];bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=D+'/wild-ly-studio.blend')
print('Exact approved Blender mesh and armature retained, new Attack action only')
