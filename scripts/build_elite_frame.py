"""Inline the elite dragon ring into the game (owner 2026-12-05: the boss bar is the WoW Classic elite target frame).

Inputs (WoW Classic 1.13.5 textures from the Gethe/wow-ui-textures `classic` branch, bytes unchanged; owner 2026-12-05). The game gets the
sharp copy of each, src/assets/ui/sharp/<name>.webp, exactly 3x (scripts/sharpen_ui_textures.py, owner 2026-12-24); only KEEP goes in as it is:
  src/assets/ui/target-elite.png      TargetingFrame/UI-TargetingFrame-Elite.PNG (boss frame)
  src/assets/ui/target-rare.png       TargetingFrame/UI-TargetingFrame-Rare (rare enemy; file 137021 of the client 1.13.0.28211, wago.tools)
  src/assets/ui/status-bar.png        TargetingFrame/UI-StatusBar.PNG (texture of every health/resource bar)
  src/assets/ui/name-background.png   TargetingFrame/UI-TargetingFrame-LevelBackground.PNG (boss name background)
  src/assets/ui/skull.png             TargetingFrame/UI-TargetingFrame-Skull.PNG (level "??": boss 10+ levels above)
  src/assets/ui/resistance-icons.png  PaperDollInfoFrame/UI-Character-ResistanceIcons.PNG (resistances in the hero sheet and cards)
  merchant window (owner 2026-12-06, see src/assets/ui/NOTICE.md): MERCHANTFRAME/*, Buttons/UI-EmptySlot, tabs, page and close buttons;
  used by the merchant in src/scripts/script-06/360-gear-vendor.js
  character window and bag (owner 2026-12-11, SLOT-01): PaperDollInfoFrame/UI-Character-CharacterTab-*, PaperDoll/UI-PaperDoll-Slot-*,
  ContainerFrame/UI-Bag-Components, Buttons/Button-Backpack-Up, Buttons/UI-Quickslot2; used by renderGearPanel in the same file
Output: src/generated/elite-frame.json, the ELITE_FRAME literal {frame, frameRare, bar, nameBg, skull}; the build inlines it at __AZEROT_DATA_ELITE_FRAME__ in
script-06 (the game fetches nothing). The boss frame code lives in src/scripts/script-06/130-battle-view.js (updateBoss).
Run: python3 scripts/build_elite_frame.py [--check]
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / 'src/assets/ui'
FILES = {'frame': 'target-elite.png', 'frameRare': 'target-rare.png', 'bar': 'status-bar.png', 'nameBg': 'name-background.png', 'skull': 'skull.png', 'resist': 'resistance-icons.png',
         # merchant window, 1.12 MerchantFrame.xml (owner 2026-12-06)
         'mfTL': 'merchant-topleft.png', 'mfTR': 'merchant-topright.png', 'mfBL': 'merchant-botleft.png', 'mfBR': 'merchant-botright.png',
         'mfLabel': 'merchant-labelslots.png', 'mfSlot': 'empty-slot.png', 'repairAll': 'repair-all.png', 'tabOn': 'tab-active.png', 'tabOff': 'tab-inactive.png',
         'pageBg': 'page-button-bg.png', 'pagePrev': 'page-prev.png', 'pageNext': 'page-next.png', 'pagePrevOff': 'page-prev-off.png', 'pageNextOff': 'page-next-off.png', 'close': 'close-button.png',
         # shared interface parts (owner 2026-12-24): red button, tab, bar border; cut to the area the 1.12 XML uses
         'btnUp': 'panel-button-up.png', 'btnDown': 'panel-button-down.png', 'btnOff': 'panel-button-disabled.png',
         'helpTabOn': 'help-tab-active.png', 'helpTabOff': 'help-tab-inactive.png', 'barBorder': 'bar-border.png', 'castBar': 'cast-bar-border.png',
         # windows, panels and choice cards, check box and slider (owner 2026-12-24)
         'winBorder': 'window-border.png', 'panelBorder': 'panel-border.png', 'selectBorder': 'select-border.png',
         'winTitle': 'window-title.png', 'itemName': 'item-name-frame.png', 'breakLine': 'horizontal-break.png',
         'stone': 'window-stone.webp',  # scripts/build_window_stone.py
         'questWin': 'quest-window.webp', 'questBook': 'quest-book.png', 'questTake': 'quest-available.png', 'questTurn': 'quest-active.png',  # scripts/build_quest_window.py
         'checkBox': 'check-box.png', 'checkMark': 'check-mark.png', 'sliderThumb': 'slider-thumb.png',
         # character window and bag (SLOT-01, owner 2026-12-11: «как в WoW»), 1.12 PaperDollFrame.xml and ContainerFrame.xml
         'cfTL': 'character-topleft.png', 'cfTR': 'character-topright.png', 'cfBL': 'character-botleft.png', 'cfBR': 'character-botright.png',
         'bagHead': 'bag-head.png', 'bagRow': 'bag-row.png', 'bagFoot': 'bag-foot.png',  # scripts/build_character_parts.py
         'bagIcon': 'backpack-button.png', 'itemBorder': 'item-button-border.png', 'itemQuality': 'item-quality-border.png', 'statBox': 'stat-box.png', 'lookPrev': 'look-prev.png', 'lookNext': 'look-next.png', 'gender': 'gender-buttons.png',
         **{'ps' + s: 'paperdoll-slot-' + s.lower() + '.png' for s in ('Head', 'Neck', 'Shoulder', 'Chest', 'Shirt', 'Tabard', 'Wrists', 'Hands', 'Waist', 'Legs',
                                                                    'Feet', 'Finger', 'RFinger', 'Trinket', 'MainHand', 'SecondaryHand', 'Ranged')}}
# Shown as they are: smooth fills and the stone, which the owner approved in its own tone.
KEEP = {'status-bar.png', 'name-background.png', 'window-stone.webp', 'item-quality-border.png'}  # and the plain white line of the quality
OUT = ROOT / 'src/generated/elite-frame.json'


def size(data):
    if data[:4] == b'\x89PNG':
        return int.from_bytes(data[16:20], 'big'), int.from_bytes(data[20:24], 'big')
    if data[12:16] == b'VP8X':
        return int.from_bytes(data[24:27], 'little') + 1, int.from_bytes(data[27:30], 'little') + 1
    if data[12:16] == b'VP8 ':
        return int.from_bytes(data[26:28], 'little') & 0x3fff, int.from_bytes(data[28:30], 'little') & 0x3fff
    at = 2
    while data[:2] == b'\xff\xd8':  # JPEG: the size is in the frame header
        if data[at + 1] in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(data[at + 7:at + 9], 'big'), int.from_bytes(data[at + 5:at + 7], 'big')
        at += 2 + int.from_bytes(data[at + 2:at + 4], 'big')
    raise SystemExit('Unknown picture format')


def sharp(source):
    """The 3x copy of a texture; the build stops when it is missing or not 3x."""
    dest = source.parent / 'sharp' / (source.stem + '.webp')
    if not dest.exists() or size(dest.read_bytes()) != tuple(3 * n for n in size(source.read_bytes())):
        raise SystemExit('Sharp texture is missing or is not 3x (run scripts/sharpen_ui_textures.py): ' + source.name)
    return dest


def build():
    paths = {k: UI / f if f in KEEP else sharp(UI / f) for k, f in FILES.items()}
    return json.dumps({k: 'data:image/' + p.suffix[1:] + ';base64,' + base64.b64encode(p.read_bytes()).decode('ascii') for k, p in paths.items()}, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Elite frame data is out of date: run python3 scripts/build_elite_frame.py')
        print('elite frame data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
