# Ветки GitHub, 2026-12-26

Всего 134 вместе с `main` (`efb7d03`). A — 121, C — 10, не трогать — 2 и `main`. Итог: [README.md](README.md).

Вернуть удалённую ветку: `git push origin <sha>:refs/heads/<имя>`. Если sha нет в копии: сначала `git fetch origin <sha>`.

У веток без PR номер коммита может со временем пропасть с GitHub: до удаления их из списка C сохранить `git bundle create <файл> <sha>`.

Перед удалением сверить, что ветка не сдвинулась: `gh api repos/stipnek/azerot/branches/<имя>` должен дать тот же sha.

## A. Удалить безопасно (121)

| Ветка | Последний коммит | Полный sha | Доказательство |
|---|---|---|---|
| `ccr-f87759f6-bew2fs` | 2026-11-26 | `f99675e3d80c4f00fb1b2d8507068406c7137e4b` | последний коммит — предок main: все коммиты уже в main |
| `fix/initial-loading-screen` | 2026-11-26 | `e6a4c8d11cbfdaef4955daed470f9ac600fe2e0b` | head = head влитого PR #28 (2026-11-26) |
| `work/elwynn-collection-dialogues` | 2026-11-26 | `6741a589cac27561d8c2a9fc27050d6a6895af27` | head = head влитого PR #26 (2026-11-26) |
| `ccr-56c668ef-hfihwp` | 2026-11-27 | `ad8d8eaf31061fd464d087d4e508ae1bef2d39af` | последний коммит — предок main: все коммиты уже в main |
| `claude/determined-franklin-io5qcw` | 2026-11-27 | `ac90e9458e3957aa841be2791dad514c61b7dc81` | последний коммит — предок main: все коммиты уже в main |
| `claude/loving-cannon-ykm747` | 2026-11-27 | `c56bd958ebc72b94bf3be94369c547d4ec964ba2` | последний коммит — предок main: все коммиты уже в main |
| `claude/charming-shannon-y7g0a1` | 2026-11-28 | `008af84bb7dc9542b3c66ef692bf689919cce38f` | последний коммит — предок main: все коммиты уже в main |
| `claude/game-bug-hunt-tux8nw` | 2026-11-28 | `17d8614a3fca05f8bc77086871710ab4348c3766` | head = head влитого PR #35 (2026-11-28) |
| `claude/pocket-azeroth-continue-50hrxf` | 2026-11-29 | `31ec72c41eb9fc648c1824bdf3cc6965f742b6ba` | последний коммит — предок main: все коммиты уже в main |
| `vanilla-audio` | 2026-11-29 | `31ec72c41eb9fc648c1824bdf3cc6965f742b6ba` | последний коммит — предок main: все коммиты уже в main |
| `claude/gracious-meitner-9zaen3` | 2026-12-02 | `a56881b24e8abc53948f7ae3e53999892d67d05b` | head = head влитого PR #45 (2026-12-02) |
| `claude/quirky-albattani-en8ayh` | 2026-12-02 | `6bdcd2793ab13b4d626194b1b3c98d0f41b4eb37` | head = head влитого PR #42 (2026-12-02) |
| `ccr-35079d4d-bw2k9u` | 2026-12-03 | `68939e60eb656f98df2c98623f2330fe0e09ce87` | head = head влитого PR #51 (2026-12-03) |
| `claude/arch-bake-edits` | 2026-12-03 | `266838055a35ed320cbf90be7d3a2bf339e52363` | head = head влитого PR #60 (2026-12-03) |
| `claude/magical-sagan-76ma52` | 2026-12-03 | `8fd7e3a7eef3dcab07e7bd2c6dc5635c5f417559` | head = head влитого PR #49 (2026-12-03) |
| `docs-after-pr52` | 2026-12-03 | `72e999b018c2f22753677a1e8fdb3781363dbfb6` | head = head влитого PR #53 (2026-12-03) |
| `docs-architecture-next` | 2026-12-03 | `a832659196529cfa660c271c9f109e07e08748fc` | head = head влитого PR #58 (2026-12-03) |
| `docs-talent-rules` | 2026-12-03 | `9a19f8bf671518e223cef09bd440a2e71c42fedb` | head = head влитого PR #56 (2026-12-03) |
| `step3-sector6-summary` | 2026-12-03 | `ea44e4515a7005e149b3298b316920ecd1f395c0` | head = head влитого PR #52 (2026-12-03) |
| `step3-sector7-notify` | 2026-12-03 | `cd7b99bb8d986e6ff5f2a9499aecb6109745413e` | head = head влитого PR #54 (2026-12-03) |
| `step3b-talents10` | 2026-12-03 | `a0115494e32e412fe4b726ee6ad596c8b0ff368d` | head = head влитого PR #57 (2026-12-03) |
| `ccr-98dddec6-4nblug` | 2026-12-04 | `df0953d2ad60b7af46ab96dd3b0233c3d4a21333` | head = head влитого PR #69 (2026-12-04) |
| `claude/compassionate-albattani-m4vag5` | 2026-12-04 | `cd65d0db9d654a0a94b5d306a8d1999a22b91275` | head = head влитого PR #61 (2026-12-04) |
| `claude/festive-maxwell-a98uju` | 2026-12-04 | `c4d633e8d0b898b66333ea2858ddfc431130077a` | head = head влитого PR #70 (2026-12-04) |
| `ccr-a39148bc-4wjuic` | 2026-12-05 | `7c40f5146374c46842818bfd02ef8bb6fb93bb5c` | head = head влитого PR #84 (2026-12-05) |
| `claude/youthful-johnson-x5umku` | 2026-12-05 | `b7efa920457e6dc676314dfa2ed3d11bfa968aa2` | head = head влитого PR #76 (2026-12-05) |
| `ccr-3e6aaf91-p1mh4s` | 2026-12-08 | `02624a63f318cf43df3f067f2eb35ee5ad74ae58` | head = head влитого PR #92 (2026-12-08) |
| `ccr-09c29fe4-ge2wxq` | 2026-12-09 | `827da2dfdc32eabb80403bc042e1b947c8f1a6ec` | head = head влитого PR #93 (2026-12-09) |
| `claude/blissful-brown-lctdkg` | 2026-12-10 | `ef54b77708dfd6452f2156ee39b5785ab410e241` | head = head влитого PR #94 (2026-12-10) |
| `claude/eager-darwin-qnherr` | 2026-12-10 | `6b866314f5305b76abded1e8f4509467efacf55b` | последний коммит — предок main: все коммиты уже в main |
| `claude/clean-names` | 2026-12-11 | `f883bd01abb58d482285719758d03ce167155f83` | head = head влитого PR #110 (2026-12-11) |
| `claude/dreamy-fermi-5r8cl2` | 2026-12-11 | `cde48e66d0c74f693bc1676eddbf187c99f78e0b` | head = head влитого PR #101 (2026-12-11) |
| `claude/elegant-faraday-hkc6fo` | 2026-12-11 | `1146cee69802454b66e6c68ba8fbfb572a6701eb` | head = head влитого PR #100 (2026-12-11) |
| `claude/gifted-hopper-po5oou` | 2026-12-11 | `96f903bbcbbbf1d505d7053e3947d63f55159e4d` | head = head влитого PR #103 (2026-12-11) |
| `claude/map-walk` | 2026-12-11 | `f8841437a32ce81d6d718ec570b441ff103a97f3` | head = head влитого PR #114 (2026-12-12) |
| `claude/maps-zoom` | 2026-12-11 | `80d984305abb717b3fcbdee95b3cd7e4ec1e888b` | head = head влитого PR #105 (2026-12-11) |
| `claude/places-data` | 2026-12-11 | `b119bbe7595cc9bfa0ba36f514349787f7b9921e` | head = head влитого PR #111 (2026-12-11) |
| `claude/plan-map-core` | 2026-12-11 | `e8724408bef6cff3918900d2162ac78f7c8598a6` | head = head влитого PR #112 (2026-12-11) |
| `claude/practical-edison-15cd0r` | 2026-12-11 | `b48b69ce41338df7060c1046df0c9c0a1141a779` | последний коммит — предок main: все коммиты уже в main |
| `claude/quest-layers` | 2026-12-11 | `6a035a915209957bd696fc1578876a6091e53922` | head = head влитого PR #107 (2026-12-11) |
| `claude/quest-layers-2` | 2026-12-11 | `6b97bf68150f23297001221b2ddf317f4d07bdd2` | head = head влитого PR #108 (2026-12-11) |
| `claude/quest-layers-3` | 2026-12-11 | `d498f2d00a420f15571e83facbfecaee467de9d4` | head = head влитого PR #109 (2026-12-11) |
| `claude/revert-classic-maps` | 2026-12-11 | `5d970b316c29d20360c070c89ad0f7fb75ad16a5` | head = head влитого PR #104 (2026-12-11) |
| `claude/tests-cleanup` | 2026-12-11 | `351002fd8d2fb08dd9def48b33ab28e34038df58` | head = head влитого PR #106 (2026-12-11) |
| `claude/ambush-one-to-three` | 2026-12-12 | `eba410912724f6583aa8acd943dfc8b5c9e7f3ca` | head = head влитого PR #131 (2026-12-12) |
| `claude/ci-browser-tail` | 2026-12-12 | `ab90b90fe0ae6cbd8be1f12fdeb7d8a51d565e7b` | head = head влитого PR #117 (2026-12-12) |
| `claude/cleanup-daily-system` | 2026-12-12 | `cd24f6de23e4ee413533ab1afb5102979837794e` | head = head влитого PR #126 (2026-12-12) |
| `claude/cleanup-dead-engine-data` | 2026-12-12 | `71f6f637af570cb698a42066dbf254e3a890cc89` | head = head влитого PR #124 (2026-12-12) |
| `claude/cleanup-duskwood-fights` | 2026-12-12 | `f65c40f6a55edd6793b0292d02caad22571a6e09` | head = head влитого PR #130 (2026-12-12) |
| `claude/cleanup-elwynn-fights` | 2026-12-12 | `d84341a400621720123646f3c3b03b58f625ec3b` | head = head влитого PR #127 (2026-12-12) |
| `claude/cleanup-engine-passes` | 2026-12-12 | `c6880fb112e10d14a9fdacf8112b64ed7a130a21` | head = head влитого PR #123 (2026-12-12) |
| `claude/cleanup-late-passes` | 2026-12-12 | `227e684116f6e5fd9f9cf244a26ce2f559f76929` | head = head влитого PR #122 (2026-12-12) |
| `claude/cleanup-machine-fights` | 2026-12-12 | `a60452c91a54f7c5a43f0e9fa453d47051643cfc` | head = head влитого PR #125 (2026-12-12) |
| `claude/cleanup-plan-helpers` | 2026-12-12 | `9b148a3ec6ca41e3925768693f272e1f2430c4a2` | head = head влитого PR #132 (2026-12-12) |
| `claude/cleanup-redridge-fights` | 2026-12-12 | `a1409a553fb3e10a3ea50cdf28a78eece15fe105` | head = head влитого PR #129 (2026-12-12) |
| `claude/cleanup-westfall-fights` | 2026-12-12 | `2d00b30f8bd00e3c7e23a92b9b091ddaa215443d` | head = head влитого PR #128 (2026-12-12) |
| `claude/map-hero-spot` | 2026-12-12 | `9e1b9b8883fd3e6ad767744dd6224a1d405f66b2` | head = head влитого PR #118 (2026-12-12) |
| `claude/map-sharp` | 2026-12-12 | `e678b879799bddbaaf9736fdbf773ccbae6bd9a7` | head = head влитого PR #116 (2026-12-12) |
| `claude/map-sheet` | 2026-12-12 | `51943fe4001bde1bfbf2642bdc9ff4f1a85cf35d` | head = head влитого PR #115 (2026-12-12) |
| `claude/owner-feedback-1212` | 2026-12-12 | `af927ee49702e1d894e0c5e864a06e693aa1c550` | head = head влитого PR #119 (2026-12-12) |
| `claude/plan-stat-hunter` | 2026-12-12 | `b49fd2f40e0952b3aa47cb67484c5954149a7b64` | head = head влитого PR #134 (2026-12-12) |
| `claude/play-fixes-1212` | 2026-12-12 | `507ff6c4f78bb89ca5b1f81eb31426a065dcefa8` | head = head влитого PR #120 (2026-12-12) |
| `claude/sell-stack` | 2026-12-12 | `3125e226f1c6ac7fbc105def8dc0622d514b78fd` | head = head влитого PR #133 (2026-12-12) |
| `claude/sweet-fermi-xxnd2c` | 2026-12-12 | `3c31f7f0d52a63757c15ed2924166a0da7e996a2` | head = head влитого PR #135 (2026-12-12) |
| `claude/vigilant-heisenberg-v50cz4` | 2026-12-12 | `ba4f9b933b46c5871257eb329837ad169d586c82` | head = head влитого PR #121 (2026-12-12) |
| `claude/great-mccarthy-k78dpy` | 2026-12-13 | `8c025a36ca908e6f5fbf26b60a97450630b8b2bb` | head = head влитого PR #137 (2026-12-13) |
| `claude/stat-01-enemies-1797177483` | 2026-12-13 | `8c025a36ca908e6f5fbf26b60a97450630b8b2bb` | head = head влитого PR #137 (2026-12-13) |
| `claude/stat-01-turn-budget-1797188396` | 2026-12-13 | `8c025a36ca908e6f5fbf26b60a97450630b8b2bb` | head = head влитого PR #137 (2026-12-13) |
| `claude/modest-mccarthy-hdbq6b` | 2026-12-14 | `4c0cdba473884373a2f2a64eb464649fb489bfd3` | head = head влитого PR #140 (2026-12-14) |
| `claude/stat-01-warrior-ranks-1797210506` | 2026-12-14 | `fb76837e4de39d7702c0a7b8f9467356c3e7cd89` | последний коммит — предок main: все коммиты уже в main |
| `claude/dreamy-hopper-os1xvy` | 2026-12-15 | `c452730c6509acdb5025682b9efc352baa4eb74f` | head = head влитого PR #142 (2026-12-15) |
| `claude/confident-carson-yjleey` | 2026-12-16 | `3eae36fa2d80a10a2780f3f636c43f5da550b345` | head = head влитого PR #145 (2026-12-16) |
| `claude/e7-offline-data-1797392268` | 2026-12-16 | `bed50e317ab1384ab7534859c5c061af1c9469f2` | head = head влитого PR #146 (2026-12-16) |
| `claude/upbeat-dirac-t8xb21` | 2026-12-17 | `2925c8c91db48a59f2b5083bd570c7c94cd65061` | head = head влитого PR #147 (2026-12-17) |
| `claude/wizardly-newton-jqqcw4` | 2026-12-17 | `5ce99d2779db7681fa63f5c35c5560ae13cd01dd` | head = head влитого PR #149 (2026-12-17) |
| `claude/wizardly-newton-jqqcw4-part1` | 2026-12-17 | `562af612f988c3d17ab4554e7ec5f6d4ce5c5579` | head = head влитого PR #148 (2026-12-17) |
| `claude/wizardly-pasteur-6d6bvd` | 2026-12-17 | `7d6e29e7260e0535b8a3c04ed854991e57086d27` | head = head влитого PR #150 (2026-12-17) |
| `claude/compassionate-ritchie-2e7gqv` | 2026-12-18 | `f260bb95d3f83cd1ed453015d9a84f1ade752781` | последний коммит — предок main: все коммиты уже в main |
| `claude/cool-darwin-ra9y04` | 2026-12-18 | `42befa3278e9e62983e6bddb883b5fdb9b18af49` | head = head влитого PR #151 (2026-12-18) |
| `claude/mage-classic-qp84fr` | 2026-12-18 | `62191c7b451a2cc636eceb94c7399e891cb865fd` | head = head влитого PR #153 (2026-12-18) |
| `claude/beautiful-davinci-2vn4vq` | 2026-12-19 | `1ead8f872f30febe5efbf3d971ae2f5db0b49ebd` | head = head влитого PR #156 (2026-12-19) |
| `claude/brave-planck-mzy6hn` | 2026-12-19 | `0e0efdb34f7f23a60fd0befe376bb78b110cf8d5` | head = head влитого PR #158 (2026-12-19) |
| `claude/hunter-scare-dots-1797690375` | 2026-12-19 | `16ea08d3dc5967f21741c61c8b44e430a3912354` | head = head влитого PR #159 (2026-12-19) |
| `claude/mage-dampen-amplify-1797691196` | 2026-12-19 | `e381e749e2b347b0503e603ebefec39c7231e1c7` | head = head влитого PR #160 (2026-12-19) |
| `claude/plan-enemy-skills-1797696890` | 2026-12-19 | `f01924597c6a17bb5077d79408981f5665745853` | head = head влитого PR #162 (2026-12-19) |
| `claude/plan-mage-merged-1797696416` | 2026-12-19 | `b25f43c867ffe1d3b66e0d8fbb01cfe3302a48cf` | head = head влитого PR #161 (2026-12-19) |
| `claude/trusting-pascal-qp84fr` | 2026-12-19 | `936d70002a188acb3c333bf051a7a0efbbd7b1c1` | head = head влитого PR #157 (2026-12-19) |
| `claude/vibrant-albattani-ud7p1k` | 2026-12-19 | `1375ef1d86947b3e79688cafe239f83413e57fc5` | head = head влитого PR #164 (2026-12-19) |
| `claude/confident-bell-j49xxh` | 2026-12-20 | `415ab319659a7d9bb3971a6df2d7e470d55d5017` | head = head влитого PR #167 (2026-12-20) |
| `claude/vmangos-snapshot-all-zones` | 2026-12-21 | `6fc2dc888ff3689e6d90ade0754d0e0ab744eaae` | head = head влитого PR #169 (2026-12-21) |
| `claude/zealous-johnson-2tccrg` | 2026-12-22 | `53a93e62d3619675e894d69e8b482971f774f401` | head = head влитого PR #174 (2026-12-22) |
| `claude/blissful-davinci-q9nw5n` | 2026-12-23 | `d13047bd6a820367d5d6f7525e7d189f68d9f210` | head = head влитого PR #175 (2026-12-23) |
| `claude/brave-heisenberg-oznog6` | 2026-12-23 | `5b265c4c936e3a977736a2305b8f79baf3ec7ac5` | head = head влитого PR #193 (2026-12-23) |
| `claude/charming-knuth-f4pjfu` | 2026-12-23 | `6afe8821cfd831c1f2979109f86dbff5f49db438` | последний коммит входит в head влитого PR #189 (2026-12-23) |
| `claude/gallant-ramanujan-buo3v3` | 2026-12-23 | `6ac7ab190669b24ae9d6b42c08b1f9f843f829af` | head = head влитого PR #176 (2026-12-23) |
| `claude/happy-meitner-vyj40s` | 2026-12-23 | `463253275b4fe274a2c772bf14f81d4145e9df93` | head = head влитого PR #188 (2026-12-23) |
| `claude/youthful-lamport-eouxtx` | 2026-12-23 | `56dca40c7799d32f5625a302a3ffbdbad140153e` | head = head влитого PR #179 (2026-12-23) |
| `claude/blissful-tesla-o0oejx` | 2026-12-24 | `485a343a71ee0ea32f1faabec6b8311abb4c4c56` | head = head влитого PR #210 (2026-12-24) |
| `claude/classic-quest-goals` | 2026-12-24 | `e5e9560c784d6f97b7c5aed7a6cd653d7eb5a381` | head = head влитого PR #208 (2026-12-24) |
| `claude/fervent-euler-i1qxuf` | 2026-12-24 | `24082f454db8ce73e8707ea380491036b6861fc0` | head = head влитого PR #215 (2026-12-24) |
| `claude/gallant-cray-07095v` | 2026-12-24 | `9adec9dd345cd8bbd2cd5814d775d405cf537a63` | head = head влитого PR #203 (2026-12-24) |
| `claude/gifted-pasteur-eevx38` | 2026-12-24 | `6099420590ca1b13754ec5dd9f7d85fa18e78a55` | head = head влитого PR #200 (2026-12-24) |
| `claude/keen-sagan-l3vod7` | 2026-12-24 | `0b171dc184619abb1d37d8db3f6a94cdd8c51fd5` | последний коммит входит в head влитого PR #217 (2026-12-24) |
| `claude/peaceful-feynman-0isi9l` | 2026-12-24 | `862233eedce0bdee0b227611bba0049d8d92df8b` | head = head влитого PR #218 (2026-12-24) |
| `claude/quest-three-oozes` | 2026-12-24 | `dc915c303f27ae683992ac68819a1e7beb889ad6` | head = head влитого PR #209 (2026-12-24) |
| `claude/zone-arathi` | 2026-12-24 | `2354f8cb6c9e2131f8765ccaf87602ae5f52a6c9` | head = head влитого PR #206 (2026-12-24) |
| `claude/zone-loch-modan` | 2026-12-24 | `48f32d7c3c8aafb46b1ac2f876bcd0d2b11c0b9f` | head = head влитого PR #204 (2026-12-24) |
| `claude/zone-quests-25-31` | 2026-12-24 | `d7ac2f09900e78e38aa53dbcfa89b73c521aa8a3` | head = head влитого PR #205 (2026-12-24) |
| `claude/zone-stranglethorn` | 2026-12-24 | `f653a5ba8f9b06b53c6c87119eeaa0005221672e` | head = head влитого PR #207 (2026-12-24) |
| `claude/deadmines-redo` | 2026-12-25 | `48cda1b3b0b437c1cd3d4a279d816f5cda6dddab` | head = head влитого PR #230 (2026-12-25) |
| `claude/fervent-bardeen-63l449` | 2026-12-25 | `a2ea3e66a94f87197d479e86109baf9c2d8b8482` | head = head влитого PR #229 (2026-12-25) |
| `claude/kind-tesla-jmx2hn` | 2026-12-25 | `b1cbe76b7bd50463f0fe1d96bf531b0935127c04` | head = head влитого PR #232 (2026-12-25) |
| `claude/live-battle` | 2026-12-25 | `828ea987b6c923dfb7c2c5405c20b1e8f0333ea6` | head = head влитого PR #228 (2026-12-25) |
| `claude/short-turns` | 2026-12-25 | `e20965486499f5328a1bf784214d0006a7cf0eb4` | последний коммит входит в head влитого PR #228 (2026-12-25) |
| `claude/sleepy-clarke-q17bfu` | 2026-12-25 | `9e9078ca64e61551b6b75e280a681cc314615dc3` | head = head влитого PR #233 (2026-12-25) |
| `equip-from-notice` | 2026-12-26 | `7fad7f9834eca1e953352d5c4bd0acb6215008db` | head = head влитого PR #238 (2026-12-26) |
| `party-of-three` | 2026-12-26 | `dbe303e8357bb4aab86169d6d6c098243888b3ad` | head = head влитого PR #237 (2026-12-26) |
| `play-bugs` | 2026-12-26 | `4beeb03d71f0896ec0db4f23365e08a4efe32590` | head = head влитого PR #236 (2026-12-26) |
| `tavern-rest` | 2026-12-26 | `b6ddf7e4656b9796fdbc49ca2255cfb840e7836b` | head = head влитого PR #239 (2026-12-26) |
| `vendor-buyback` | 2026-12-26 | `ef0d4c3a4ecb1716678fe44e2765afdff36f6f09` | head = head влитого PR #235 (2026-12-26) |
| `vendor-filters` | 2026-12-26 | `645b2fda726018eafaaf082c462e3bbf4fc196f3` | head = head влитого PR #240 (2026-12-26) |

## C. Решает владелец (10)

| Ветка | Дата | Невлитых коммитов | Полный sha | О чём, предложение |
|---|---|---|---|---|
| `work/ui-redesign-review` | 2026-11-20 | 3 | `e7b60e81b6429f7bdd97c5b56d3a293c879c7bb0` | Загруженный руками пакет правок интерфейса (копии файлов, отчёт). Старый способ работы, код с тех пор переписан. Предложение: удалить. |
| `diagnostics/arms-de045d3` | 2026-11-22 | 1 | `e0689143a3b0dfbee6ee1a7c514a6aba65103da5` | Журналы и куски исходника упавшей сборки 22 ноября. Предложение: удалить. |
| `diagnostics/arms-hero-f8d0bd7` | 2026-11-22 | 1 | `ed52a4857b30761f11efaa33081161a4c04b68bf` | Журнал одной упавшей проверки 22 ноября. Предложение: удалить. |
| `work/c1c4-harness` | 2026-11-23 | 1 | `47cbeaae66ed88097c7c959f9d57b4b4bb704891` | Инструмент замера прокачки воина 1→2 и его результат; в main его нет. Числа старого баланса. Предложение: удалить. |
| `docs-after-pr54` | 2026-12-03 | 3 | `7012a06ae6ff9a9e9386591eaaeda1a750d5b110` | Правка передачи и карты работ после PR #54; PR ветки (#55) влит раньше этих коммитов. Почти весь текст есть в документах. Предложение: удалить. |
| `claude/eager-carson-7cddv9` | 2026-12-04 | 1 | `5aab59571d6a6b230d223a1101a03f6292a594ac` | Старый промпт следующей сессии (после PR #62). Работа сделана. Предложение: удалить. |
| `ccr-cb950983-oeleah` | 2026-12-05 | 1 | `8545bf19bc249f8d2577cc93e7ef9d7ec6d21ac2` | Старый промпт «паладин по Classic» (после PR #86). Паладин сделан. Предложение: удалить. |
| `claude/brave-curie-j21ct5` | 2026-12-11 | 1 | `5cc54d040fed87636fff1ce4a43db38392e51d43` | Заметка «SLOT-01 вышел» после влитого PR #102. Предложение: удалить. |
| `claude/plan-order` | 2026-12-11 | 1 | `59a04b861c0497ac32975f4c4669f621243b5c95` | Порядок плана от 11 декабря, PR #113 закрыт без вливания; план с тех пор другой. Предложение: удалить. |
| `claude/loving-brown-t26be3` | 2026-12-24 | 6 | `8866fc06c44f294966146df2b057131f0a621b4e` | Ранняя версия Арати и Тернистой долины (24 и 59 заданий; в main влиты 25 и 63 — PR #205, #206, #207). Первый кусок, Лок Модан, влит точно (#204). Предложение: удалить; построчно не сверено. |

## Не трогать: работа этой ночи

| Ветка | Последний коммит | sha на GitHub в момент проверки |
|---|---|---|
| `claude/ecstatic-bell-9t41x6` | 2026-12-26 | `28f161dd05ffdd996789f617bce6a7c65e50de3a` |
| `hearthstone` | 2026-12-26 | `2aa4f213b985b527188e22cf35c6933e29b4e67c` |
