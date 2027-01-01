# Audio notice

`ui-dual-talent-specialization.ogg` is the World of Warcraft: Wrath of the Lich King sound «UI_DualTalentSpecilization» that plays while activating a talent specialization. Supplied by the project owner on 2026-11-27, bytes unchanged. `ui-dual-talent-specialization.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback for browsers without Ogg Vorbis.

World of Warcraft sounds are copyright Blizzard Entertainment, Inc. No licence is granted; see the repository README. Used in the TALENT-01 spec switch cast (`scripts/build_spec_sound.py` inlines both files into the game).

`level-up.ogg` is the World of Warcraft «Level Up» sound, supplied by the project owner on 2026-12-03 for the step 3 sector 7 «Новый уровень» notice, bytes unchanged (4.4 s). `level-up.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback. Not wired into the game yet (sector 7 will inline it like the spec sound).

`quest-accept.ogg` is the World of Warcraft «iQuestActivate» sound (quest accepted), supplied by the project owner on 2026-12-05, bytes unchanged (4.0 s). `quest-accept.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback for browsers without Ogg Vorbis. `quest-complete.mp3` is the World of Warcraft «Quest Complete» sound (quest turned in), supplied by the owner on 2026-12-05 as an MP3, bytes unchanged (8.6 s; MP3 plays in every browser, so no Ogg copy). `scripts/build_quest_sound.py` inlines them into the game.

`spells/<FileDataID>.ogg` (296 files) are World of Warcraft client sounds downloaded on 2026-12-23 from wow.zamimg.com/sound-ids, bytes unchanged, for the abilities and creature spells of the game, and since 2027-01-01 its windows, things in the hand, coins and repair (owner 2026-12-23: «собери звуки для эффектов»). Which sound belongs to which spell comes from the Classic client tables: `scripts/build_classic_spell_sounds.py`, `scripts/data/classic-spell-sounds.json`. Played in the battle by `script-06/175-skill-sound.js`, inlined by `scripts/core_sources.py`.

`spells/568224.ogg` (the hearthstone's arrival) and `spells/564171.ogg`, `564172.ogg`, `564175.ogg`, `564176.ogg` (the wings of the gryphon) were downloaded on 2026-12-26 from the same place, bytes unchanged.

`spells/567406`, `568587`, `566564`, `567472`, `567502`, `567457`, `567451`, `568016`, `569543`, `569678`, `567568` and `567413` (`.ogg`, the summon of a hero in the tavern, `SUMMON` in `scripts/build_classic_spell_sounds.py`) were downloaded on 2026-12-28 from the same place, bytes unchanged.

`spells/567428` (`LOOTWINDOWCOINSOUND`) and `567559` (`PutDownBag`) (`.ogg`, a letter taken from the mail, `MAIL` in the same script) were downloaded on 2026-12-31 from the same place, bytes unchanged.

`spells/569601.ogg`, `spells/569673.ogg` and `spells/620872.ogg` (the ultimates of the legends) were downloaded on 2026-12-31 from the same place, bytes unchanged. The last one is the warrior's Avatar of a later expansion (owner 2026-12-31).

`music/53519.mp3` (GhostMusic03, the spirit's run) was downloaded on 2026-12-26 from the same place, bytes unchanged.

`weapons/<FileDataID>.ogg` (141), `ambience/<FileDataID>.ogg` (11) and `music/<FileDataID>.mp3` (29, of them 21 downloaded on 2026-12-24) are World of Warcraft client sounds downloaded on 2026-12-23 from wow.zamimg.com/sound-ids, bytes unchanged (the site names the music `.ogg`, the bytes are MP3): blows by weapon kind and target material, day and night ambience of the zones, every track of the zone moods the game had no music for. On 2026-12-24 Hillsbrad Foothills, Alterac Mountains and Tirisfal Glades were added: the client gives them files already here (ambience 539047, 538994, 539098, 538996; music of Duskwood and the game's own forest tracks), so there are no new files. Which file belongs where: `scripts/build_classic_battle_sounds.py`, `scripts/data/classic-battle-sounds.json`. Played by `script-06/175-skill-sound.js` (blows) and `script-03` (ambience, music), inlined by `scripts/core_sources.py`.

`voices/<FileDataID>.ogg` (821) are World of Warcraft client sounds downloaded on 2027-01-01 from wow.zamimg.com/sound-ids, bytes unchanged: the cries of the enemies, the heroes, the druid's forms and the pets when they enter a fight, strike, are hurt and die (`CreatureSoundData`, build 1.15.9.71313; the same records as in 1.13.0.28211 but for one, the critical injury of the skeleton mage). `speech/<language><FileDataID>.ogg` (60) from the same place and day: «not enough mana» by race and sex, Russian (`ru`) and English (`en`) records (`VocalUISounds`). `spells/568859.ogg` and `spells/569040.ogg`: the soulstone and the Shadowform. Which voice belongs to whom: `who` and `voices` in `scripts/data/classic-battle-sounds.json`, built by `scripts/build_classic_battle_sounds.py`. Played by `script-06/175-skill-sound.js`.
