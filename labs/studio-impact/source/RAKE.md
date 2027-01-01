# Original claw-rake animation only
Final files:
- wild-ly-studio.glb (approved original geometry, materials, skin, nodes and nonattack animation byte-exact; only Attack clip replaced)
- wild-ly-studio.blend (exact approved editable Blender scene with newly transplanted Attack action)
- sculpt_fox.py (new pose curves; geometry generation source), transplant_attack.py and transplant_action.py (retain approved original asset)
- claw-tip-trajectory.json (actual sampled Three.js AnimationMixer trajectory from **final transplanted GLB**)
- claw-rake-contact-strip.jpg / claw-rake-motion-proof.mp4 (final Blender proof, no effects or sound)

Reference: official Garena Liliana hero page, https://lienquan.garena.vn/hoc-vien/tuong-skin/d/liliana/ — generic fast magical fox pounce/rake feel only. Original single rake, no copied character/animation/art/moveset.

Timing: 0–.133 crouch, .200–.266 paw lift outside shoulder and claw flex, .300 release, .333 contact, .366–.400 cross-body downward rake, .467 landing, ~.7 settle, 1.0 complete. Contact is unchanged. No movement of outer model root baked. Left front paw FL_paw is the near-camera rake limb, shoulder and torso counter-rotate and claw wrist pronates/flexes through the strike.

In Three: clone with SkeletonUtils, set mixer time, update matrix world (true), then bone.localToWorld(claw-tip vector). Three claw local offsets and all 31 sampled times are in JSON. The exact contact center tip is about (1.7431,0.7225,0.2698); leading tip max X 1.7641, same practical reach as previous.
