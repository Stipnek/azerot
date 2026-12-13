# STAT-01: class-rule probe in the green Classic set (2026-12-13)

Owner 2026-12-13: "Одеть пробник в зелёный, а «тяжёлые» бои в нём сделать действительно тяжёлыми. То, что и тогда не применяется, смотреть по одному."

## What changed in the probe (`scripts/lib_class_probe.cjs`)

- Every probe hero wears the green Classic companion set of their level (`outfit: 1`, `scripts/lib_green_outfit.cjs`); the old naked "starter" hero is gone.
- The hard context (four enemies, three levels up, ×2.5 health) now also has enemies hitting ×1.5 (`atkMul`). Tried ×1, ×1.5, ×2, ×3:
  16 / 14 / 14 / 14 new violations; the set changes only at the edges (Holy Nova at 20–25 appears at ×2–×3, Hamstring disappears at ×2).
  ×1.5 is kept: harder than before, still winnable by every spec.

## No longer occurring (removed from `class-rules-known.json`)

`cast:main:mage:frost:25:blink` (3V2), `cast:main:paladin:20:bprot`, `cast:main:priest:23:pheal` (SLOT01-PR2),
`cast:training:priest:8:fade`, `cast:training:priest:9:fade` (4V3), `stun:Корни` (3V1).

## New, recorded as STAT01-GREEN (one by one)

| Rule | Why it does not fire | Where it belongs |
|---|---|---|
| `cast:{main,companion}:priest:30:prayer`, `…:holynova` | Group heals need two or more allies predicted below 50 % (`225-priest-classic.js`, healer branch). Probe enemies have no area attacks and focus one target, so only one ally is ever in danger. AI is right; the probe has no area-damage fight. | Probe scenario with area-damage enemies (later). |
| `cast:{main,companion}:warlock:aff:30:fear` | Fear is a panic button; a green affliction warlock is never pressed (main loses 0–17 % health in every context). | Situational, AI is right. |
| `cast:main:paladin:25:bprot` | Blessing of Protection is an emergency on a dying ally; nobody dies in green. | Situational, AI is right. |
| `cast:main:warrior:20:cleave`, `…:23:cleave`, `aoe-once:main:warrior:fury:30:thunder`, `aoe-once:{main,companion}:warrior:arms:30:thunder` | All gated by spare rage (`150-hero-ai.js`: Cleave needs rage for itself plus the next strike). Rage still uses the old pre-Classic formula; with green weapons fights end before rage piles up. | 6-second turn budget PR (Classic rage formula), owner 2026-12-13. |
| `aoe-once:{main,companion}:druid:balance:30:hurricane` | Hurricane is cast but once per long three-enemy fight: channel and mana cost without the turn budget. | 6-second turn budget PR (cast time costs turn time). |

## After the buff rule (owner 2026-12-13, same day)

"Будь последовательным: если баффы у кого-то бесплатно, то у всех бесплатно; исключение — паладинские, они короткие и надо перебафывать в течение долгого боя."
Long buffs are free at the start (Fortitude, Divine Spirit for every mana ally); paladin blessings cost mana and last 50 turns (5 min), then the paladin renews them;
Battle Shout (2 min) is shouted in combat for 10 rage and lasts 20 turns. The probe moved a little: warrior Hamstring 15 and paladin Blessing of Protection 10 now occur
(removed), Arms Thunder Clap 30 (rage, as Fury) and Blessing of Protection 25 (situational) are recorded; `stun:Лик смерти` (SLOT01-PR2, 15-stun threshold) is back.
