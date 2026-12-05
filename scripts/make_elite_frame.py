"""Cut the portrait ring with the dragon out of the WoW Classic target frame (owner 2026-12-05: bosses get the gold elite dragon,
«как в вове»). Run once by hand when the source texture changes; needs Pillow (not used in CI).

Input: src/assets/ui/target-elite.png, the owner-supplied UI-TargetingFrame-Elite texture (256×128, bytes as supplied).
Output: src/assets/ui/elite-ring.png — the same pixels from x 132–255, y 0–99 with the name bar left of the ring cleared;
nothing is recoloured or redrawn. Ring centre in the output: (49, 45), inner radius ≈ 27 px; the level orb centre ≈ (69, 65).
scripts/build_elite_frame.py inlines the output into the game.
World of Warcraft artwork is copyright Blizzard Entertainment (see src/assets/ui/NOTICE.md); no licence is granted.
Run: python3 scripts/make_elite_frame.py
"""
import math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / 'src/assets/ui'
CX, CY, R = 181, 45, 33  # ring centre and outer radius in the source texture

im = Image.open(UI / 'target-elite.png').convert('RGBA')
px = im.load()
for y in range(20, 69):
    for x in range(CX):
        if math.hypot(x - CX, y - CY) > R:
            px[x, y] = (0, 0, 0, 0)
im.crop((132, 0, 256, 100)).save(UI / 'elite-ring.png', optimize=True)
print('wrote', (UI / 'elite-ring.png').relative_to(ROOT))
