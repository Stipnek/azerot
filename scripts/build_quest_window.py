"""The WoW Classic quest window that stretches (owner 2026-12-24: the quest gets the parchment window of WoW).

QuestFrame.xml puts four UI-QuestGreeting textures together into a window of one size. A phone needs any height, so the same pixels are laid
out as a nine-piece frame for CSS border-image: the head (portrait ring, title strip, dark band), the parchment, the band of the button, the
bottom edge. The parchment is drawn over the place of the scroll bar, which our window does not have. Nothing is drawn by hand.

Inputs in src/assets/ui: quest-topleft.png, quest-topright.png, quest-botleft.png, quest-botright.png. Output beside them: quest-window.webp
(354x484, slices in the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of src/styles.css).
Not run by the build or CI (needs Pillow); after it run scripts/build_elite_frame.py.
Run: python3 scripts/build_quest_window.py
"""
from pathlib import Path

from PIL import Image

UI = Path(__file__).resolve().parents[1] / 'src/assets/ui'
W, HEAD, BODY, BAND, EDGE = 354, 82, 330, 64, 8


def window(name):
    """The four textures of a window side by side, cut to the visible area."""
    whole = Image.new('RGBA', (512, 768))
    for part, at in (('topleft', (0, 0)), ('topright', (256, 0)), ('botleft', (0, 256)), ('botright', (256, 256))):
        whole.paste(Image.open(UI / (name + '-' + part + '.png')).convert('RGBA'), at)
    return whole.crop(whole.getbbox())


def parchment(q):
    body = q.crop((0, HEAD, W, HEAD + BODY))
    wide = body.crop((200, 0, 322, BODY)).resize((143, BODY), Image.LANCZOS)
    body.paste((0, 0, 0, 255), (322, 0, 344, BODY))
    body.paste(wide, (200, 0), wide)
    under = Image.new('RGBA', (W, BODY))
    under.paste((12, 10, 9, 255), (16, 0, 346, BODY))
    under.alpha_composite(body)
    return under


def band(q):
    """The dark band under the parchment: the stone of the head with the side edges of the window."""
    out, stone = Image.new('RGBA', (W, BAND)), q.crop((90, 54, 330, 76)).resize((240, 56), Image.LANCZOS)
    left, right = q.crop((0, 200, 20, 200 + BAND)), q.crop((342, 200, W, 200 + BAND))
    out.paste((22, 20, 19, 255), (16, 0, 346, BAND))
    out.paste(stone, (18, 4))
    out.paste(stone.crop((0, 0, 90, 56)), (256, 4))
    out.paste(left, (0, 0), left)
    out.paste(right, (342, 0), right)
    return out


def edge(q):
    out = Image.new('RGBA', (W, EDGE))
    out.paste(q.crop((110, 438, 260, 446)).resize((330, EDGE)), (18, 0))
    for x, piece in ((0, q.crop((0, 438, 18, 446))), (346, q.crop((346, 438, W, 446)))):
        out.paste(piece, (x, 0), piece)
    return out


if __name__ == '__main__':
    q = window('quest')
    out, y = Image.new('RGBA', (W, HEAD + BODY + BAND + EDGE)), 0
    for piece in (q.crop((0, 0, W, HEAD)), parchment(q), band(q), edge(q)):
        out.paste(piece, (0, y))
        y += piece.height
    out.save(UI / 'quest-window.webp', quality=88, method=6)
    print('wrote quest-window.webp', out.size, (UI / 'quest-window.webp').stat().st_size, 'bytes')
