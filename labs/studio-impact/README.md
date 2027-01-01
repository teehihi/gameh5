# Studio Resolve — rule-engine-backed outcome review

This isolated review is based on the accepted Linh Trảo study 77cb2b1d728658c63cfa55bc062d693e94f60289. The actual gameplay engine is imported from src/engine (not copied or changed). The production game UI, main branch, card balance and art are unchanged. These are constructed, card-conserving positions from actual starter decks, not a replay of full opening turns.

Build: `node labs/studio-impact/build.mjs /path/to/ResolveStudio.html` from repo root. Open offline in WebGL2-capable desktop or phone browser. Select the scenario, touch fox and then crab, or click Đánh thử. The command is selected by the existing legal() and submitted to existing submit(). Exactly one revision and one attack event. The presentation reads before/after states/log; three animation impacts do not submit three commands. Repeated target click cannot replay the authoritative command. Reset starts an independent scenario. Scrub only after one actual submission. Reduced motion respects OS setting or checkbox, skips animation and sound, applies final state. Mute suppresses the sound source. Trap cancel suppresses physical attack and sound.

## Verified cases (actual effective stats)
| Position | Engine events | Player LP | Enemy LP | Grave change |
| --- | --- | ---: | ---: | --- |
| ATK1000 < DEF1150 | attack, damage | 3850 | 4000 | both survive |
| ATK1150 = DEF1150 | attack, bounce | 4000 | 4000 | both survive |
| ATK1400 > DEF950 | attack, break | 4000 | 4000 | Càng Kẹp Đồng |
| ATK1400 > ATK1350 | attack, break, damage | 4000 | 3950 | Càng Kẹp Đồng |
| Trap Xoáy Neo | attack, trap, cancel | 4000 | 4000 | trap only |

The sample positions preserve each starter deck's 24 unique instance UIDs. Stats follow existing terrain tide and support/ally auras. LP, break and grave display cues are timed against the immutable outcome snapshot, not updated multiple times.

## Presentation
- Guard uses accepted single paw rake, brief convex refractive deflector and rebound; no destruction. .333333s contact, single damage display if blocked, exact equal-DEF bounce.
- Destruction uses new 1.333333s Finisher clip appended with previous models, geometry, skins and other clips unchanged. Actual paw contact frames 9,16,24 = .300/.533333/.800s, left/right/left. Per-frame tip samples set contact positions and rake direction. Final sweep longer/brighter, localized light. At .86s shell crack and curated fracture cue, broken bronze shards, model and card fade, card travels to grave, after 1.10s grave count increases. LP result applies once at final contact, never on earlier swipes. Trap negate has no physical strike.
- WAV masters A (guard) and B (finisher) are exact original curated mixtures; browser uses small AAC copies with Ogg fallback, decoded to 1.000 and 1.333s in Chromium. Exact CC0 source IDs, license links, cut/mix and hashes in audio/manifest.json. All seven are nonmusic, from independently verified Freesound pages in user-provided combat pack. No commercial game sound, no Sonniss, no music.
- Original asset authoring: source/FINISHER.md, finisher.py, append_finisher.py and finisher-claw-trajectory.json; model SHA256 fefe0a2570561ae6897ab4ea5b350af6402235c47e71ac0a6098ff9db0039813. Previously accepted single rake source retained. Original existing GameH5 card art and board untouched. See source/mix_audio.py for audio construction.

## Tests
`npm test` includes tests/resolveReview.test.ts: outcomes, single revision/attack, actual LP/field/grave, card conservation, stale/duplicate commands. Live offline Chromium click/selection tested all five cases and repeat target, reduced motion, mobile landscape/portrait; no JS errors. Browser capture hardware dependent. Sampled 60Hz MP4 is not proof of native 60fps; software-WebGL and physical handset performance differ. Perceived quality and actual audio listening still require user review. No production deployment or merge.
