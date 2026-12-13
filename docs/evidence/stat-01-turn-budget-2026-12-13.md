# STAT-01: 6 s turn budget — evidence (2026-12-13)

Branch `claude/stat-01-turn-budget-1797188396` on top of Э3 (`4eaf1ac`). Design: [stat-01-design-2026-12-12.md, section 23](../stat-01-design-2026-12-12.md).

## Class-rule probe (`scripts/test_class_rules.cjs`)

Before: 113 violations, all known. After: 113 violations, all known — 10 entries gone, 10 new recorded as `STAT01-TURN`.

Gone (removed from `scripts/fixtures/class-rules-known.json`), as expected by the green-set probe report:
- `aoe-once:*:warrior:{arms,fury}:30:thunder` (4) — Thunder Clap is cast more than once now: Classic rage and several instants a turn;
- `cast:main:warrior:{20,23}:cleave` — Cleave waits for the next swing and spends no time;
- `cast:*:warlock:aff:30:fear` (2), `cast:main:paladin:25:bprot` — panic buttons now pressed in some probe fight;
- `stun:Лик смерти` (SLOT01-PR2) — ratio back in the band.

Still known: `aoe-once:*:druid:balance:30:hurricane` — Hurricane has the Classic 60 s cooldown now (10 turns), one cast per probe fight is Classic.

New (`STAT01-TURN`), each a situational ability the probe fights no longer need:
- `stun:Устрашающий крик` — the warrior acts more, so Intimidating Shout now reaches the 15-cast floor of the check (it was below it); feared enemies often die before their skipped turn (0.56 skipped turns per fear). No fear-break rule exists in the engine.
- `cast:{main,companion}:mage:frost:{25,30}:blink` (3) — Frost Nova comes first in `kiteTurn`; with a 6 s turn the mage kills or roots before Blink is needed.
- `cast:{main,companion}:paladin:{10,20,30}:bprot` (4) — Blessing of Protection only for a non-tank below 30% HP under physical attack; healers now heal several times a turn.
- `cast:main:priest:{20,25}:holynova` (2) — Holy Nova needs two allies below 85%; healers now heal several times a turn.

## Battle fingerprint (`scripts/test_arms_proto.cjs`)

300 of 300 battles changed (the turn model changed). Wins 204 → 204: daily_wf_coast 100, dw_nightwatch 100, vancleef 4. Average actions per battle 31.8 → 25.4 (fights are shorter). New hash `aa818361…`.

Healer threat rule (added after the first PR commit): with 2–3 damage spells a turn a holy priest who opened a fight pulled the target off the tank (Hogger, `test_battle_summary_browser.py`: the priest died to one Crush before its second turn). As in Classic, a priest healer now holds its damage filler on a live tank's target while its threat there is at least half the tank's (`225-priest-classic.js`). 9 of 300 fingerprint battles changed by it; VanCleef wins 3 → 4.

## Smoke simulation: one hero (human, green set) against two mobs, 8 seeds

Level 10 `youngGoretusk`, 20 `riverpawRunt`, 30 `skeletalHorror`. «Actions» = skills per hero turn; «idle» = share of the 6 s with no skill (white swings and auto-shot still run the whole turn for melee and hunters). Script below; base = `4eaf1ac`.

| Lv | Spec | Wins before | Actions before | Wins after | Actions after | Idle after |
|---|---|---|---|---|---|---|
| 10 | warrior prot | 8/8 | 0.76 | 8/8 | 1.16 | 77% |
| 10 | warrior arms | 8/8 | 0.60 | 8/8 | 1.33 | 76% |
| 10 | warrior fury | 8/8 | 0.58 | 8/8 | 1.40 | 73% |
| 10 | paladin holy | 8/8 | 1.15 | 8/8 | 1.33 | 67% |
| 10 | paladin prot | 8/8 | 1.13 | 8/8 | 1.17 | 71% |
| 10 | paladin ret | 8/8 | 1.11 | 8/8 | 0.93 | 77% |
| 10 | druid bear | 8/8 | 0.71 | 8/8 | 0.83 | 87% |
| 10 | druid resto | 8/8 | 0.58 | 8/8 | 0.99 | 0% |
| 10 | druid cat | 8/8 | 0.62 | 8/8 | 1.15 | 79% |
| 10 | druid balance | 8/8 | 0.82 | 8/8 | 1.70 | 3% |
| 10 | priest holy | 8/8 | 1.08 | 8/8 | 3.08 | 1% |
| 10 | priest disc | 8/8 | 1.08 | 8/8 | 3.08 | 1% |
| 10 | priest shadow | 8/8 | 1.06 | 8/8 | 3.30 | 3% |
| 10 | mage fire | 6/8 | 1.00 | 8/8 | 2.87 | 6% |
| 10 | mage arcane | 8/8 | 0.98 | 8/8 | 3.06 | 19% |
| 10 | mage frost | 8/8 | 0.97 | 8/8 | 3.22 | 6% |
| 10 | hunter mm | 8/8 | 0.77 | 8/8 | 1.67 | 58% |
| 10 | hunter bm | 8/8 | 0.88 | 8/8 | 1.67 | 58% |
| 10 | hunter surv | 8/8 | 0.74 | 8/8 | 1.50 | 88% |
| 10 | rogue combat | 8/8 | 0.82 | 8/8 | 1.10 | 82% |
| 10 | rogue assn | 6/8 | 0.65 | 7/8 | 1.06 | 82% |
| 10 | rogue subt | 8/8 | 0.84 | 8/8 | 0.84 | 86% |
| 10 | warlock aff | 8/8 | 1.00 | 8/8 | 1.86 | 9% |
| 10 | warlock demo | 8/8 | 0.96 | 8/8 | 2.11 | 5% |
| 10 | warlock destro | 8/8 | 1.00 | 8/8 | 3.25 | 12% |
| 20 | warrior prot | 7/8 | 0.76 | 8/8 | 1.53 | 64% |
| 20 | warrior arms | 7/8 | 0.72 | 7/8 | 1.49 | 66% |
| 20 | warrior fury | 8/8 | 0.74 | 8/8 | 1.69 | 61% |
| 20 | paladin holy | 6/8 | 0.76 | 8/8 | 1.67 | 47% |
| 20 | paladin prot | 8/8 | 0.98 | 8/8 | 1.16 | 69% |
| 20 | paladin ret | 8/8 | 1.24 | 8/8 | 1.28 | 64% |
| 20 | druid bear | 7/8 | 0.87 | 7/8 | 1.01 | 75% |
| 20 | druid resto | 6/8 | 0.54 | 8/8 | 0.98 | 0% |
| 20 | druid cat | 8/8 | 0.93 | 8/8 | 1.21 | 69% |
| 20 | druid balance | 0/8 | 0.90 | 8/8 | 2.76 | 4% |
| 20 | priest holy | 7/8 | 1.01 | 8/8 | 2.65 | 0% |
| 20 | priest disc | 7/8 | 0.96 | 8/8 | 2.65 | 0% |
| 20 | priest shadow | 3/8 | 1.06 | 8/8 | 3.00 | 1% |
| 20 | mage fire | 0/8 | 1.00 | 5/8 | 2.27 | 2% |
| 20 | mage arcane | 0/8 | 1.00 | 8/8 | 3.41 | 9% |
| 20 | mage frost | 5/8 | 0.98 | 8/8 | 2.30 | 3% |
| 20 | hunter mm | 8/8 | 0.84 | 8/8 | 1.52 | 62% |
| 20 | hunter bm | 8/8 | 0.94 | 8/8 | 2.58 | 35% |
| 20 | hunter surv | 8/8 | 0.97 | 8/8 | 2.33 | 58% |
| 20 | rogue combat | 5/8 | 0.97 | 2/8 | 1.03 | 83% |
| 20 | rogue assn | 1/8 | 0.74 | 3/8 | 1.11 | 81% |
| 20 | rogue subt | 1/8 | 1.00 | 5/8 | 1.31 | 78% |
| 20 | warlock aff | 8/8 | 0.88 | 8/8 | 2.09 | 3% |
| 20 | warlock demo | 8/8 | 1.00 | 8/8 | 2.10 | 2% |
| 20 | warlock destro | 7/8 | 0.91 | 8/8 | 3.57 | 1% |
| 30 | warrior prot | 8/8 | 0.82 | 8/8 | 1.45 | 66% |
| 30 | warrior arms | 7/8 | 0.84 | 8/8 | 1.77 | 56% |
| 30 | warrior fury | 8/8 | 0.82 | 8/8 | 1.86 | 55% |
| 30 | paladin holy | 8/8 | 0.98 | 8/8 | 1.50 | 61% |
| 30 | paladin prot | 8/8 | 1.06 | 8/8 | 1.58 | 59% |
| 30 | paladin ret | 8/8 | 1.02 | 8/8 | 1.54 | 58% |
| 30 | druid bear | 8/8 | 0.79 | 8/8 | 0.93 | 78% |
| 30 | druid resto | 8/8 | 0.63 | 8/8 | 0.96 | 0% |
| 30 | druid cat | 8/8 | 0.92 | 8/8 | 1.40 | 67% |
| 30 | druid balance | 8/8 | 1.00 | 8/8 | 1.42 | 9% |
| 30 | priest holy | 8/8 | 1.07 | 8/8 | 2.57 | 3% |
| 30 | priest disc | 8/8 | 1.06 | 8/8 | 2.57 | 3% |
| 30 | priest shadow | 8/8 | 1.02 | 8/8 | 2.89 | 3% |
| 30 | mage fire | 0/8 | 1.00 | 8/8 | 3.13 | 5% |
| 30 | mage arcane | 0/8 | 1.00 | 8/8 | 3.42 | 8% |
| 30 | mage frost | 8/8 | 0.99 | 8/8 | 2.37 | 1% |
| 30 | hunter mm | 8/8 | 0.95 | 8/8 | 1.82 | 43% |
| 30 | hunter bm | 8/8 | 0.89 | 8/8 | 2.22 | 44% |
| 30 | hunter surv | 8/8 | 0.88 | 8/8 | 2.10 | 59% |
| 30 | rogue combat | 7/8 | 0.90 | 7/8 | 1.06 | 82% |
| 30 | rogue assn | 6/8 | 0.92 | 5/8 | 1.59 | 74% |
| 30 | rogue subt | 0/8 | 1.00 | 4/8 | 1.90 | 68% |
| 30 | warlock aff | 8/8 | 1.00 | 8/8 | 2.65 | 1% |
| 30 | warlock demo | 8/8 | 0.96 | 8/8 | 2.48 | 0% |
| 30 | warlock destro | 8/8 | 0.91 | 8/8 | 3.30 | 7% |

Read: casters now fit 2–3.4 spells a turn (was 1); melee 1–1.9, limited by rage and energy as in Classic (a combat rogue: 60 energy a turn, Sinister Strike 45). Solo fire and arcane mages at 30 and subtlety rogues now win fights they lost.

```js
// run from the repo root: node sim.cjs
const B=require('./scripts/lib_engine_load.cjs')();
const {GREEN}=require('./scripts/lib_green_outfit.cjs');
const mob={10:'youngGoretusk',20:'riverpawRunt',30:'skeletalHorror'};
for (const L of [10,20,30]) for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) {
  let tn=0,wins=0,idle=0,sec=0,skills=0;
  for (let s=0;s<8;s++){
    B.ENCOUNTERS.__x={name:'x',place:'x',type:'solo',size:1,level:L,enemies:[mob[L],mob[L]]};
    const st=B.createBattle({encounter:'__x',level:L,main:cls,seed:s*31+1,party:[{cls,spec,level:L,main:true,race:'human',outfit:GREEN,pet:{hunter:'wolf',warlock:'imp'}[cls]}]});
    const h=st.heroes[0]; let g=0; while(!st.over&&g++<3000) for(const x of B.step(st)){ if(x.t==='skill'&&x.src===h.id)skills++; if(x.t==='turn'&&x.id===h.id)tn++; }
    if(st.result==='win')wins++; idle+=h.stats.idleSec||0; sec+=h.stats.turnSec||0;
  }
  console.log(L,cls,spec,wins+'/8',(skills/Math.max(1,tn)).toFixed(2),(idle/Math.max(1,sec)*100).toFixed(0)+'%');
}
```

## In-browser check

Built `preview/index.html` (Chromium 158, isolated context, empty storage): start screen without JavaScript errors; in the page, `window.Battle` fights for all 25 class/spec pairs (level 20, with a holy priest and a protection warrior, VanCleef) ran to the end without page errors; `autoAttackText` renders for every class.

Browser suites need `python3 scripts/build_combined_preview.py` first (they open `preview/combined.html`; my first run skipped it and every one of them failed). With it: 34 of 35 pass. `test_quest_pull_browser.py` is red already on Э3 (Э3 tail: a level-24 warrior in level-1 gear). Four quest tests (`elwynn_gather`, `elwynn_dialogue`, `quest_gather`, `quest_mechanics`) timed out only when six ran in parallel and pass one at a time. `test_battle_summary_browser.py` was changed: Hogger has 3x health and the tank acts first; an empty heal tab is accepted only when nobody healed.

## Review and fixes (2026-12-13, after the owner's cards А–Г)

Probe (scripts in the session scratchpad, not committed): 25 specs x levels 10/20/30/40 x solo, group and caster enemy, 6 seeds; 192 group fights for aggro. No hangs, NaN, negative cooldowns, 12-action cap or timeouts before or after.

| Commit | Fix | Measured |
|---|---|---|
| `4c7b978` | Interface reads the cooldown the fight counts (`skillCooldown`) | 82 of 107 Classic spells showed old turns (Combustion «8 х.», fight 3 min) |
| `059ef0e` | Wait within the turn for a cooldown (card А); unset `actCount` on the first action | 6–24% of warrior, paladin, hunter, cat, rogue turns lost a skill that came off cooldown mid-turn; after: only energy-limited cases |
| `c496a1a` | Paladin blessings at the start take no turn time (card Б) | A party of five cost 7.5 s: a prot paladin lost its opening turn and 3 s of the next; fingerprint VanCleef wins 4 → 5 |
| `edaa77f` | Bear tank: no Healing Touch with a healer; Maul when Swipe is short | Solo bear without self-heal lost 6/6 → 0/6 at 20–40, so solo keeps it; empty bear turns in solo 12% → 9% (the rest is Healing Touch, Х18 г) |
| `58530ed` | Х16: rage and energy cooldowns and cast times from Wowhead Classic | Rogue energy lost at the cap 13–28% → 9–14% (the rest is the first turn, 100 + 60) |

Class-rule probe after all: 112 violations, all known (Hurricane aoe-once gone; Blessing of Protection 20/25 and Shield Bash 20/30 recorded as STAT01-TURN). Fingerprint: wins 100/4/100, average actions 25.1. Node 83 of 83; browser (one to three at a time, after `build_combined_preview.py`): battle_summary, skill_bar, battle_numbers, hero_card, skill_bar_unusable, fight_charges, hero_skill_groups pass; the other browser suites were not rerun.

Not fixed (PLAN Х18): a channel's effect lands at the cast (Hurricane 10 s: 745 damage on each of three enemies at once, the main aggro pull off a bear or paladin tank); a healer's wand tail ignores the healer threat rule; a pushed channel's `pushMul` stays until the next action; solo bear after Healing Touch has a turn without white swings.
