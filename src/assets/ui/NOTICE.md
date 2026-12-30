# World of Warcraft interface textures

World of Warcraft artwork, copyright Blizzard Entertainment, Inc. All rights reserved. No licence is granted.

Unchanged PNG copies from the `classic` branch (WoW Classic client 1.13.5, commit `312a6e6`) of the `Gethe/wow-ui-textures`
collection the owner found; chosen by the owner on 2026-12-05. Each file is used by the original 1.12 interface
(FrameXML, Interface 11200: TargetFrame.xml / TargetFrame.lua).

- `target-elite.png` — `TargetingFrame/UI-TargetingFrame-Elite.PNG`, 256×128 (boss frame). Replaced on 2026-12-05 the
  earlier owner-supplied copy of the same texture, whose bytes matched no branch of the collection.
- `target-rare.png` — `Interface/TargetingFrame/UI-TargetingFrame-Rare`, 256×128 (rare enemy frame, owner 2026-12-26): file 137021 of the
  client 1.13.0.28211 on wago.tools, the same bytes in 1.15.9.71313, unpacked from BLP to PNG. As in 1.12.1
  `TargetFrame_CheckClassification`: «rare» has this frame, «rareelite» the elite one.
- `status-bar.png` — `TargetingFrame/UI-StatusBar.PNG`, 64×8, the texture of every health and resource bar, coloured
  by the resource as in Classic.
- `name-background.png` — `TargetingFrame/UI-TargetingFrame-LevelBackground.PNG`, 64×64, the name background (red).
- `skull.png` — `TargetingFrame/UI-TargetingFrame-Skull.PNG`, 32×32, shown instead of the level when the boss is
  10 or more levels above the hero.
- `resistance-icons.png` — `PaperDollInfoFrame/UI-Character-ResistanceIcons.PNG`, 32×256, five resistance icons of the 1.12
  character window (fire, nature, arcane, frost, shadow, top to bottom), added 2026-12-05.
- Merchant window (owner 2026-12-06, «как в WoW»), layout from 1.12 `MerchantFrame.xml`:
  - `merchant-topleft.png`, `merchant-topright.png`, `merchant-botleft.png`, `merchant-botright.png` — `MerchantFrame/UI-Merchant-TopLeft`, `-TopRight`, `UI-MERCHANT-BOTLEFT`, `UI-MERCHANT-BOTRIGHT`;
  - `merchant-labelslots.png` — `MerchantFrame/UI-MERCHANT-LABELSLOTS`, the name plate of an item;
  - `repair-all.png` — `MerchantFrame/UI-Merchant-RepairIcons`, the button that repairs everything (36×36 at 36, 0), added 2026-12-30;
  - `empty-slot.png` — `Buttons/UI-EmptySlot`, the item slot;
  - `tab-active.png`, `tab-inactive.png` — `PaperDollInfoFrame/UI-Character-ActiveTab`, `-InActiveTab`;
  - `page-button-bg.png`, `page-prev.png`, `page-next.png`, `page-prev-off.png`, `page-next-off.png` — `Buttons/UI-PageButton-Background`, `UI-SpellbookIcon-PrevPage-Up`, `-NextPage-Up`, `-PrevPage-Disabled`, `-NextPage-Disabled`;
  - `close-button.png` — `Buttons/UI-Panel-MinimizeButton-Up`.

- Character window and bag (owner 2026-12-11, SLOT-01 «как в WoW»), layout from 1.12 `PaperDollFrame.xml`, `ContainerFrame.xml`/`.lua`:
  - `character-topleft.png`, `character-topright.png`, `character-botleft.png`, `character-botright.png` — `PaperDollInfoFrame/UI-Character-CharacterTab-L1`, `-R1`, `-BottomLeft`, `-BottomRight`;
  - `paperdoll-slot-<name>.png` — `PaperDoll/UI-PaperDoll-Slot-<Name>` (Head, Neck, Shoulder, Chest, Shirt, Tabard, Wrists, Hands, Waist, Legs, Feet, Finger, RFinger, Trinket, MainHand, SecondaryHand, Ranged), the empty-slot pictures;
  - `bag-components.png` — `ContainerFrame/UI-Bag-Components`, the bag frame; `bag-head.png`, `bag-row.png`, `bag-foot.png` — its parts laid out for 8 cells in a row (`scripts/build_character_parts.py`);
  - `stat-background.png` — `PaperDollInfoFrame/UI-Character-StatBackground`; `stat-box.png` — its three parts put together as in `PaperDollFrame.xml` (the same script);
  - `look-prev.png`, `look-next.png` — `Glues/Common/Glue-LeftArrow-Button-Up`, `-RightArrow-`, the arrows of the 1.12 character creation: change the look of the hero;
  - `gender-buttons.png` — `Glues/CharacterCreate/UI-CharacterCreate-Gender`, the ♂ and ♀ buttons of the 1.12 character creation (`CharacterCreate.xml`);
  - `backpack-button.png` — `Buttons/Button-Backpack-Up`, the bag portrait;
  - `item-button-border.png` — `Buttons/UI-Quickslot2`, the frame of an item button;
  - `item-quality-border.png` — `Common/WhiteIconFrame` (branch `classic`), the white frame the client tints with the colour of the quality (owner 2026-12-28).

- Shared interface parts (owner 2026-12-24, one look of buttons, tabs, crosses and bars in the whole game). Cut to the area the 1.12
  XML shows (`TexCoords`), pixels unchanged:
  - `panel-button-up.png`, `panel-button-down.png`, `panel-button-disabled.png` — `Buttons/UI-Panel-Button-Up`, `-Down`, `-Disabled`, the area 0,0–80,22 of 128×32 (`UIPanelButtonTemplate`);
  - `help-tab-active.png`, `help-tab-inactive.png` — `HelpFrame/HelpFrameTab-Active`, `-Inactive`, the visible area;
  - `bar-border.png` — `PaperDollInfoFrame/UI-Character-Skills-BarBorder`, the visible area (`SkillFrame.xml`).
  - `cast-bar-border.png` — `CastingBar/UI-CastingBar-Border`, the visible area 22,16–234,48 of 256×64 (`CastingBarFrame.xml`), the frame of the hero's cast bar in battle;
  - `window-border.png` — `DialogFrame/UI-DialogBox-Border`, the eight 32×32 pieces of the edge file put together as a 96×96 frame (`StaticPopup.xml`, `GameMenuFrame.xml`);
  - `panel-border.png` — `Tooltips/UI-Tooltip-Border`, the eight 16×16 pieces as a 48×48 frame (`OptionsFrameTemplates.xml`);
  - `select-border.png` — `Buttons/UI-MicroButton-Hilight`, the visible area, the gold frame of a chosen card;
  - `window-title.png` — `DialogFrame/UI-DialogBox-Header`, the visible area, the title plate on the frame (`GameMenuFrame.xml`);
  - `item-name-frame.png` — `QuestFrame/UI-QuestItemNameFrame`, the visible area, the name beside an item icon (`QuestFrameTemplates.xml`);
  - `horizontal-break.png` — `QuestFrame/UI-HorizontalBreak`, the visible area, the line between two parts of a window (`QuestFrame.xml`);
  - `quest-topleft.png`, `quest-topright.png`, `quest-botleft.png`, `quest-botright.png` — `QuestFrame/UI-QuestGreeting-TopLeft`, `-TopRight`, `-BotLeft`, `-BotRight` (`QuestFrame.xml`); `quest-window.webp` — the same pixels as a frame that stretches (`scripts/build_quest_window.py`);
  - `window-stone.webp` — the stone field of `MerchantFrame/UI-Merchant-*` as a tile in the colour of the stone of the quest window (`scripts/build_window_stone.py`);
  - `quest-book.png` — `QuestFrame/UI-QuestLog-BookIcon`; `quest-available.png`, `quest-active.png` — `GossipFrame/AvailableQuestIcon`, `ActiveQuestIcon`, the «!» and «?» of a quest;
  - `check-box.png`, `check-mark.png` — `Buttons/UI-CheckBox-Up`, `-Check`; `slider-thumb.png` — `Buttons/UI-SliderBar-Button-Horizontal`, the visible area (`OptionsFrameTemplates.xml`).
  The close cross is `close-button.png` above. Styles: the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`.

- Dungeon entrance (owner 2026-12-29; the 1.12 map has no such icon, a later version is allowed by the owner):
  - `dungeon-entrance.png` — `Interface/Minimap/ObjectIconsAtlas`, file 1121272 of the client 1.15.9.71313 on wago.tools (the same bytes in
    1.13.0.28211), the atlas element `Dungeon` (UiTextureAtlasMember 6091): the area 194,67–216,89, 22×22, pixels unchanged. Inlined by
    `scripts/build_game.py` at `__AZEROT_DUNGEON_ENTRANCE__` (map and dungeon window).

`sharp/<name>.webp` — the copy the game shows: the texture above through Real-ESRGAN x4plus, brought to 3x and mixed 50/50 with the original
stretched 3x, as the zone maps (`scripts/sharpen_ui_textures.py`, owner 2026-12-24 «одобряю улучшение через ai»). The bar fill, the ground of
the boss name and `window-stone.webp` are shown as they are.

Inlined into the game by `scripts/build_elite_frame.py` → `src/generated/elite-frame.json`.
