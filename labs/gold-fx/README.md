# Gold FX Lab — Hồ Ly × Càng Đồng

**Vertical slice for review, not an integrated match.** Parent commit
`a88e208d935fff5d4eacd630c46f4ae300c5bd4f` on `feat/tidebound-living-duel`.
No engine, cards, game screens, existing audio or gameplay assets are modified.

## Build and use

From repository root with Node >=22.16 and the locked dependencies:

```sh
npm ci
node labs/gold-fx/build.mjs
```

Open `dist/gold-fx-lab.html` directly in a WebGL2-capable browser. All model,
art, sample and JavaScript bytes are in the HTML; no server/CDN/account/API.
The separate lab uses an authored, reproducible 3.10 second timeline. Press
**Phát**, pause, scrub any time, slow playback to ½ or ¼, toggle VFX/SFX and
destruction, or record using canvas + Web Audio MediaStreamDestination. A
user gesture unlocks audio; scrub is silent. The LP and attack figures match
the representative prior fox/crab event (1400 versus 1350, 4000→3950) but are
a **scripted illustration**, not calculated or written to game state.

```sh
npx playwright install chromium
node labs/gold-fx/capture.mjs dist/gold-fx-lab.html dist/gold-fx-review
```

Set `CHROMIUM_PATH` for an existing Chromium executable. Outputs include
deterministic stills and 30 fps sampled frames, a MediaRecorder recording of
the **actual stereo browser Web Audio bus**, an actual in-browser recording
download, and a phone viewport screenshot. This avoids presenting an offline
synthetic mix as audio captured from playback. Three.js MIT copyright is
embedded in the portable HTML; [audio provenance](audio/PROVENANCE.md) includes
all exact CC0 source URLs/hashes.

## Authored presentation

|        Time | Cue / physical behavior                                                                                                                                                 |
| ----------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   0.43–0.82 | Fox settles weight backwards, pivots and compresses; bell/ear/leg joints pose separately.                                                                               |
|  0.82–1.105 | Forward launch along a defined trajectory; textured layered shader ribbons and directional wind motes sample the moving body path.                                      |
| 1.105–1.179 | Contact at the crab claw, 74 ms body hit-stop; localized light, crescent strike, metal sparks and material-specific debris; body freezes while impact particles evolve. |
|  1.179–1.59 | Damped spring recoil of the crab and forepaws, directional landing and shockwave; in-contact distortion warps only nearby pixels.                                       |
|   1.59–2.25 | If break is enabled, crab parts spread, metal chips fall under gravity, sparks and dust decay, and noise-threshold shell dissolve removes the miniature.                |
|   2.25–3.10 | Fox returns to card; effects and sample tails finish.                                                                                                                   |

The existing two authored GLBs are reused, not downloaded/copy-pasted from
another game. Original vertex colors are remapped for warm enamel/bronze
versus fox pigment; PBR environment, proper key/rim lighting and shadow
contact restore depth. Two 448×448 WebP files are lossless crops of the
existing atlases at the base commit solely to avoid embedding both full
atlases. `companions.webp` column 1 / row 0 (wild-ly), `allies.webp` column
3 / row 0 (gear-cang), zero-indexed. The 44 production cards remain untouched.

The sound bank is sample-based: cloth and mechanism anticipation, recorded
knife sweep, softer body transient plus metallic clang at the contact frame,
separate fragments/gear collapse and return-to-table transient. Layer timing,
filter/pan and levels are in [audio.js](audio.js), not oscillator tones.

## Studied techniques — not reused assets

- [Khanh-glitch/APEX-CHAOS](https://github.com/Khanh-glitch/APEX-CHAOS): separate
  HTML approval stage, articulated pose and inertia, authored audio clips,
  presentation events and true contact anchors; no APEX model, audio or code
  copied.
- [Open Duelyst](https://github.com/open-duelyst/duelyst): projectile and
  impact/dissolve shader design as presentation layers independent of rules.
- [TsubuNova](https://github.com/HarukiExplorer/TsubuNova): effect timeline,
  layered meshes/particles and separate effect review before integration.
- [EffekseerForWeb](https://github.com/effekseer/EffekseerForWeb): effect
  runtime architecture; current slice instead uses direct Three.js shaders.

## Approval gate

This is one hit and its destruction option; no separate summoning package,
no general-purpose VFX bank, no 44-model conversion, and **not production
quality approval**. Existing models are still segmented stylized miniatures,
not skinned/hand-animated production characters. Before integrating, review
the actual clip at 1× and ½× and decide if the impact language, models and
sound direction are good enough. The render computer uses Chromium software
WebGL; physical phone performance, Safari/iOS audio recovery and device mix
must be tested later. Do not treat a successful render as an aesthetic pass.

## Review run, 01 January 2027

Chromium with software WebGL rendered the portable HTML offline. The actual
UI play/pause, seek, effect toggles, mobile viewport 844×390, audio recording
and video recording download worked without HTTP requests or JavaScript
errors. 93 render samples (30 FPS timeline, 3.10 seconds) were captured and
visually inspected across anticipation, contact, recoil and destruction.
The WebM recording produced by the **actual Web Audio stereo bus** encoded Opus,
48 kHz; decoded peak was −3.96 dBFS and the strongest 10 ms impact RMS
occurred at approximately 1.20 seconds including recorder/sample preroll
(planned hit 1.105 seconds). The separate review MP4 aligns ~95 ms of that
preroll with the rendered contact. No audio waveform is synthesized for export.
The source clips and captured file were checked by decoding and level/timing
analysis; the review environment **cannot audition audio by ear**. This is
not a subjective sound-approval claim.

The comparison clip uses a labeled ~3.1-second extract of the prior actual
match and ~3.1-second sample of this isolated lab, with their own actual
audio tracks. Its latter portion is sampled browser-rendered frames plus
the recorded browser mix, not a claim that a software GPU achieved 30 FPS
in real time. A separate raw browser-capture WebM is available in the review
output for inspecting actual recording behavior.
