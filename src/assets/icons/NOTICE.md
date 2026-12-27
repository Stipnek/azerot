# Wowhead ability icons

World of Warcraft artwork, copyright Blizzard Entertainment, Inc. All rights reserved. No licence is granted.

Unchanged 56x56 copies of `https://wow.zamimg.com/images/wow/icons/large/<name>.jpg`, downloaded 2026-11-28 so the game
does not load icons from Wowhead at runtime (owner, 2026-11-28). `manifest.json` lists each file's size and SHA-256.
`scripts/icon_assets.py` embeds them into the build; see its header for adding a new icon.

45 talent icons (2026-12-24, `scripts/icon_assets.py --texture`) are the same pictures cut from the client textures `ICONS/<Name>.PNG`
(64x64, [Gethe/wow-ui-textures](https://github.com/Gethe/wow-ui-textures), branch `classic`): the middle 56x56, as on Wowhead. The talent
window shows the icons of this folder.

`sharp/<name>.webp` — 3x copies of the icons drawn as portraits (classes, enemies, the coin): Real-ESRGAN mixed 50/50 with the original
(`scripts/sharpen_ui_textures.py`, owner 2026-12-24).

`creature_<display id>.jpg` (troggs have no icon in WoW): the head cut from Wowhead's picture of the creature's model,
`https://wow.zamimg.com/modelviewer/live/webthumbs/npc/<id mod 256>/<id>.webp`, 2026-12-24 (`icon_assets.py --portrait`).

`clear/<name>.png` — the same pictures without the black background joined to the edge, for signs in text (`scripts/build_clear_icons.py`, owner 2026-12-27).
