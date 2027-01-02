# GameH5 layered artwork source masters

Approved artwork style, L08 checkpoint, Jan 2, 2027. 44 distinct 1254×1254 RGBA illustrations, four shared deck backgrounds, four separate card frames. Original SR badge is preserved as a source master; final badge placement/shape and four other tiers remain pending.

- `art/`: 44 card-ID PNGs: 24 monsters, 12 spells, 8 traps.
- `backgrounds/`: four independent deck backgrounds.
- `frames/`: ornate monster, spell, trap and VIP frames.
- `tags/`: original SR badge and status; the intended badge has a straight left edge flush with the card frame, in the upper-left art area below the title. Remove old rectangular rarity text and omit deck name on the face; deck identity belongs in details/filter UI. This is a design note, not a runtime change.
- `manifest.json`: exact L08 source card IDs, hashes, dimensions and alpha information; historical QA preview references are not runtime dependencies.

Source masters are deliberately outside `public/` and are not bundled by Vite. Runtime derivatives should be optimized (WebP/AVIF as appropriate), with original transparent masters retained here. No changes to rarity mapping, levels, gameplay, or build in this archive.
