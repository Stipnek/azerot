# Audio notice

`ui-dual-talent-specialization.ogg` is the World of Warcraft: Wrath of the Lich King sound «UI_DualTalentSpecilization» that plays while activating a talent specialization. Supplied by the project owner on 2026-11-27, bytes unchanged. `ui-dual-talent-specialization.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback for browsers without Ogg Vorbis.

World of Warcraft sounds are copyright Blizzard Entertainment, Inc. No licence is granted; see the repository README. Used in the TALENT-01 spec switch cast (`scripts/build_spec_sound.py` inlines both files into the game).

`level-up.ogg` is the World of Warcraft «Level Up» sound, supplied by the project owner on 2026-12-03 for the step 3 sector 7 «Новый уровень» notice, bytes unchanged (4.4 s). `level-up.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback. Not wired into the game yet (sector 7 will inline it like the spec sound).

`quest-accept.ogg` is the World of Warcraft «iQuestActivate» sound (quest accepted), supplied by the project owner on 2026-12-05, bytes unchanged (4.0 s). `quest-accept.mp3` is the same sound converted with ffmpeg (libmp3lame, 64 kbit/s) as a fallback for browsers without Ogg Vorbis. `quest-complete.mp3` is the World of Warcraft «Quest Complete» sound (quest turned in), supplied by the owner on 2026-12-05 as an MP3, bytes unchanged (8.6 s; MP3 plays in every browser, so no Ogg copy). `scripts/build_quest_sound.py` inlines them into the game.
