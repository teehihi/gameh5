# Audio attribution and redistribution

All ten SFX clips in this directory are nonmusical samples from CC0 (Creative
Commons Zero 1.0) packs. Their exact file names, archive members, source URLs,
source SHA-256, resulting WAV SHA-256, trim and normalization are recorded in
[sources.json](sources.json). No copyrighted soundtrack, sound from the reference
game repositories, synthetic oscillator beep, or music is used.

## Kenney

- [Impact Sounds — Kenney](https://kenney.nl/assets/impact-sounds): official page
  identifies **CC0 License**, 130 assets, released 19 December 2019.
- [RPG Audio — Kenney](https://kenney.nl/assets/rpg-audio): official page
  identifies **CC0 License**, 50 assets, foley, released 17 March 2014.
- Official pages retrieved and CC0 license links verified on 1 January 2027.
  The official ZIP download returned HTTP 403 in the render environment.
  Accordingly, files were retrieved from the documented
  [open-game-sfx-index mirror](https://github.com/Mcamento8/open-game-sfx-index)
  at exact revision `34bbe8b525b5ceff3804915ea745532af11f6055`; the pinned
  URL for each named Kenney sample was downloaded again and matched its
  source SHA-256. The license authority is Kenney's original pages, not the mirror.
- Named clips: cloth3, knifeSlice, impactMetal_heavy_001,
  impactSoft_heavy_000, metalPot3, impactMetal_light_003,
  impactWood_heavy_001, metalLatch.

## StarNinjas

- [20 Sword Sound Effects (Attacks and Clashes)](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes)
  identifies CC0; the creator describes making the sounds by moving two knives
  against each other and editing them in Audacity.
- Samples retrieved from exact **official archives** on 1 January 2027:
  [sword attacks ZIP](https://opengameart.org/sites/default/files/sword_-_starninjas_1.zip)
  and [sword clashes ZIP](https://opengameart.org/sites/default/files/sword_clash_-_starninjas_0.zip).
  Used `sword - StarNinjas/sword.4.ogg` and `sword_clash.1.ogg`.
- Both archive SHA-256 and individual source clip SHA-256 are in the manifest.

[CC0 1.0 legal instrument](https://creativecommons.org/publicdomain/zero/1.0/).
The sample edits (trim, mono 44.1 kHz 16-bit PCM conversion, peak gain, short
fades) are mechanical processing of those samples; this manifest deliberately
retains creator attribution even though CC0 does not require it. The Web Audio
mixer layers/pans these recordings and applies filters, gain and a compressor.
