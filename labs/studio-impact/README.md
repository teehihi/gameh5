# Studio Linh Trảo — magical claw refinement

Review-only follow-up to the approved isolated Studio Impact commit ad8978a85663a2a011ebe342e658bba57981f022. No gameplay rules, 44-card artwork or production entry point changed. LP 4000→3950 remains illustrative, not an outcome passed through the game engine.

Build from repo root: `node labs/studio-impact/build.mjs /path/to/StudioImpact.html`. Open the HTML locally on a WebGL2-capable browser. All resources and Three.js MIT license are embedded. Choose the fox then the crab, or play; scrub using the timeline; toggle motion, visual effects and audio separately. A is restrained, B is default fuller magical combat mix. Landscape preferred on phones.

## Event timing / original effect
* 0–.135 s: anticipation. Root travel follows .135–.333 s.
* .23–.266: near-side paw lifts high and outside. .30–.40 s: actual authored descending/inward claw rake.
* .333333 s is the exact contact in the bone animation and audio-master onset. 33ms visual hit-stop; audio uninterrupted, defender uses original Hit clip.
* Actual FL_paw tips sampled at startup at 120Hz, bone-local tip coordinates documented. The three rendered wakes preserve physical contact and direction while artistically extending the arc and spacing for legibility. No long sword slash. Actual Three.js point light tracks the center claw, plus a contact-local soft gradient and isolated brief flash; 13 finite-lived directional motes. No global postprocessing or bloom.
* .37–.535: short dissipating claw trails; recovery through .86, ends 1.04s.
* New audio B onset .333, peak .3487, total .86 s; A peak .3509. Uses one Web Audio buffer scheduled from attack start, not stacked beeps. Exact processing and sample timing in audio/manifest.json.

## Provenance
- Existing approved fox geometry, materials, skin, and Idle/Hit/Summon preserved byte-for-byte, only its Attack clip replaced. Original new animation details and measured trajectories: source/RAKE.md and source/claw-tip-trajectory.json. Source sculpt/generator and transplant scripts are included, original approved crab untouched.
- Source of all five new **CC0 nonmusic** recordings: user-provided combat-sample folder, independently checked official Freesound license pages, exact URLs/IDs/hashes and processing in audio/manifest.json; source/mix_audio.py implements mix. No Sonniss, commercial game audio, Kenney or music.
- Original existing GameH5 card crops and board assets remain unchanged.
- [Effekseer hit marks](https://effekseer.github.io/Helps/15x/Tool/en/ToolTutorial/05.html), [ribbons](https://effekseer.github.io/Help_Tool/en/ToolTutorial/10.html), [Riot VFX education](https://www.riotgames.com/en/artedu/visual-effects) and [official Liliana gameplay description](https://lienquan.garena.vn/hoc-vien/tuong-skin/d/liliana/) informed pacing/readability only. No borrowed game effects, poses, sound or artwork.

Native MediaRecorder is best-effort, hardware dependent; sampled frame review can use higher capture resolution with `studio.setCaptureScale(1.25)` from the lab. Physical phone performance and human sound audition not verified. No deployment/merge.
