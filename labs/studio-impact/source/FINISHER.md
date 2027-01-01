# Original three-rake Finisher (no rule changes)

Asset wild-ly-studio.glb: prior approved GLB from alternate2 kept exact binary prefix and same materials, meshes, skin, nodes and four prior animations. Only a new 30 Hz / 1.333333-second Finisher animation is appended. wild-ly-studio.blend is the original approved Blender scene and original rig, with newly authored Finisher action. finisher.py builds this from the prior .blend, append_finisher.py appends only the new animation data to original GLB.

Hit 1 (left quick rake): frame 9 = 0.300s, FL_paw.
Hit 2 (right counter-rake): frame 16 = 0.533333s, FR_paw.
Hit 3 (higher, heavier left rake): frame 24 = 0.800s, FL_paw.
Landing/recover frames 29–39, rest 40 = 1.333333s.
Every stroke has distinct raised paw, lateral/wrist flexion, torso rotation/retraction and follow-through. Existing blocked/guard Attack is exactly unchanged.

Actual Three.js GLTFLoader and AnimationMixer validation of final animated model sampled all vertices each frame: finite spatial bounds, no gross distortion or root-travel animation. Exact sampled claw tips for both paws all 41 frames available in finisher-claw-trajectory.json. Bone local offsets mapped via actual loaded matrix; use SkeletonUtils.clone, then model.updateMatrixWorld(true), and paw.localToWorld(tip). Contact x reach approximately 1.768,1.736,1.797. Final render proof finisher-contact-strip-mobile.jpg.

Effects/sounds/victim destruction and hitstop are intentionally separate, integrated by the arena runtime. Authored pose proof is not evidence of actual in-game performance.
