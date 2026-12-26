# Changelog

Released game changes (merge to main = release). Details per step: [docs/slice-1-work-map.md](docs/slice-1-work-map.md); PR numbers refer to github.com/Stipnek/azerot. After 2026-12-05 the history is kept in the journal and «Сейчас» of [docs/PLAN.md](docs/PLAN.md), this file is closed.

## 2026-12-05 — play-test polish, Classic textures (PR #73–#79)

- Classic interface textures: elite boss frame as the WoW target frame, UI-StatusBar on every bar, name background, skull for bosses 10+ levels above (#75–#77).
- WoW icons for kobolds, murlocs, VanCleef and the Defias; the boss portrait no longer sticks from the previous fight; the skill book scrolls (#77).
- Solo quests count kills with 1–3 enemies per fight and a «Пулл» button; the pull is lit whenever fewer than 5 enemies are on the field and is labelled (#74, #78).
- Hero badge in the battle bar sized like a cell; square cells on phones (#79). Effect badges, quest sounds, kiting and boss crowd-control immunity fixes (#73).

## 2026-12-04 — priest, warrior talents, no leader auras (PR #63–#72)

- Priest by Classic (trainer list, Fortitude, Inner Fire, racials, talents); 11 warrior talents on existing mechanics, weapon types, Intercept (#70).
- Leader auras removed from the game (#71, #72). Distance model with warrior Charge (#67) and kiting of ranged heroes (#69). Test heroes 10/20/30 in «Ещё» (#68).
- Spec selector moved into the «Умения» header (#63). Architecture: `script-06` split into parts, `src/core/talents.js` (#64, #65; game unchanged).

## 2026-12-01 … 2026-12-03 — Slice 1 steps 1–3b (PR #38–#62)

- Save backup, export, import and restore; small bugs of step 2 (#38, #40).
- Bottom menu with WoW icons, skill book, battle bar 6 + 1, floating numbers and school flashes, hero and enemy cards in battle, battle summary, level-up and new-skill notices, Classic stat sheet (#43–#54).
- Spec and talents from level 10 with Classic talent rules; one-time talent reset (#57).
- Architecture: edit manifests baked into the sources, `script-05` split into parts (#59–#62; game unchanged). CI split into parallel jobs (#39, #66).

## 2026-11-27 … 2026-11-28 — warrior by Classic (PR #33–#37)

- Warrior Classic talents and spec selector with switch sound (#33); Last Stand and one Deadmines rest (#34); bug-hunt fixes (#35); warrior trainer abilities to 30 and stances (#36, #37). Release gate «new player path» in Publish.

## 2026-11-26 — repository and documentation cleanup (branch claude/nifty-fermat-oci73c)

- Single documentation index (docs/INDEX.md), single requirements register (docs/OPEN-WORK.md), new docs/WORKFLOW.md and docs/REVIEW-LEDGER.md; historical records moved to docs/archive/.
- Merged the unmerged documentation branches docs/documentation-refresh and work/docs-index-combat.
- Removed duplicate root QA/prototype files and dev-readback/; retired 28 dormant workflows; build outputs are no longer tracked.
- README: fan-project legal notice.
- No gameplay change.

## Earlier

## UI review — two playable samples only

- Reworked the map service drawer as «Город» (working label). It opens upward, directly left of «Герой», with Tavern, Merchant and Catalogue preserving the original actions. Removed the text close button only here; retained outside click, Escape and keyboard navigation. Desktop navigation is now at the bottom to match the placement requirement.
- Reworked Deadmines preparation: readable recommendations and party cards; ordered encounter cards with an optional branch; real item catalogue with eligibility labels; non-overlapping scroll area and start footer. Explicit starting, party rules, encounter mechanics, loot, save format and art are unchanged. The between-battle interface is not part of this review.
- Added a targeted Chromium review script and updated old test selectors for the new interface. See `docs/archive/ui-review-register.md` for evidence and open acceptance items.
- No publication, GitHub writes or new runtime hosts. No personal or synthetic save backups included in the handoff.
