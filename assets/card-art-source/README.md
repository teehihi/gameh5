# GameH5 layered artwork source masters

Approved artwork style, L08 checkpoint, Jan 2, 2027. 44 distinct 1254×1254 RGBA illustrations, four shared deck backgrounds, four separate card frames. Five flat-left rarity badges accompany the archived SR design.

- `art/`: 44 card-ID PNGs: 24 monsters, 12 spells, 8 traps.
- `backgrounds/`: four independent deck backgrounds.
- `frames/` holds the normal, spell and trap frames. The original L08 `vip.png` is retained with the new blank `vip-plum.png` and the separate `icons/energy.png` token. Their hashes and crops are in `finishes.json`.
- `tags/` holds the new transparent badges, the original SR design and a manifest with the source hashes and WebP crops. Five visual options have no assigned gameplay rarity.
- `manifest.json`: exact L08 source card IDs, hashes, dimensions and alpha information; historical QA preview references are not runtime dependencies.

Source masters are deliberately outside `public/` and are not bundled by Vite. Runtime derivatives should be optimized (WebP/AVIF as appropriate), with original transparent masters retained here. No changes to rarity mapping, levels, gameplay, or build in this archive.
