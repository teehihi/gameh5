# Studio Impact — one attack quality study
Presentation-only, based on gameh5 commit a88e208d935fff5d4eacd630c46f4ae300c5bd4f. The game rules, 44-card art, and production entry point are not modified. LP 4000→3950 is an illustrative stage cue, not an outcome passed through the game engine.

Build from repo root: `node labs/studio-impact/build.mjs /path/to/StudioImpact.html`. Open the HTML locally on a WebGL2-capable browser. It includes Three.js MIT license and all resources, with no external requests. Choose the fox then the crab (or the command button), or use the play control; scrub with the timeline; toggle motion, visual effects and audio separately. A/B/C compare curated sample mixes; B default. The native recording button is best-effort MediaRecorder, not a guarantee of real-time frame rate. Landscape preferred on phones.

## Authored cue sheet
* 0–0.135 s: anticipation and weight shift.
* 0.135–0.333: dash rooted in actual model path; short sampled tapered ribbon.
* Contact at 0.333333 s, exact authored paw frame. Directional slash, brief ivory flash, individually spaced sparks/metal flakes.
* 0.333–0.367: 33 ms visual hitstop, audio uninterrupted. Defender reacts using its authored Hit clip.
* 0.367–0.86: recovery spring/damp and return to origin; 1.04 s total.
* Audio B windup 0.036, acceleration 0.198–0.333, hit onset 0.333, acoustic peak 0.342, armor 0.340, aftermath 0.402. Single mix scheduled by Web Audio clock, not a collection of procedural oscillator beeps.

## Independent reference study
Only principles used; no third-party game code, art or music copied:
- [Effekseer hit marks](https://effekseer.github.io/Helps/15x/Tool/en/ToolTutorial/05.html): separate silhouette, spark trajectories and short flash lifetime.
- [Effekseer ribbons](https://effekseer.github.io/Help_Tool/en/ToolTutorial/10.html): emit on actual moving geometry, connect time-sampled nodes and taper.
- [Riot VFX education](https://www.riotgames.com/en/artedu/visual-effects): hierarchy, visual clarity and restraint.
- Public Yugi H5 screenshots studied for full-board readability and model/card anchoring, not copied as assets or a layout template.

## Assets
Original new Blender skinned fox and crab; see source/ASSETS.md for clip durations, exact bounds and SHA256, and Python generators for the geometry/rigging. Card art crops and cove background taken from this repository's original existing artwork. Audio uses existing independently verified CC0 *nonmusic* recordings, processed and curated in our original mixes. Exact sample names, license links, hashes, and processing are in audio/manifest.json; source/mix_audio.py documents processing. No music included.

This isolated study is explicitly not production gameplay or evidence of perceived quality. Physical phone performance and sound audition by human are not yet verified. No deployment or merge.
