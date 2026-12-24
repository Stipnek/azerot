# Claude: repository review and fix workflow

## Start here

The owner wants a full, evidence-backed revision of this project, followed by bug fixes. Before anything else record `git branch --show-current`, `git rev-parse HEAD` and `git status --short`, and compare with main. Do not discard existing work.

Read in order:
0. `python3 scripts/doc_toc.py` — the table of contents of the start documents with line ranges (like a book: find the chapter, read only its lines with offset/limit; `python3 scripts/doc_toc.py <file or folder>` for any other document, and for code: the functions and constants of an engine part with line numbers, e.g. `python3 scripts/doc_toc.py src/scripts/script-05`). Never read a long document whole when its chapter is enough.
1. docs/AI-HANDOFF.md (state and the next step)
2. docs/PLAN.md: the rules and «Сейчас» (the journal and the other sections when the task needs them)
Then only what the task touches: the design documents, corrections, implementation and tests relevant to it. Read on demand, not every session (owner 2026-12-15, to spend less on rereading): README.md, DEVELOPMENT.md (always before anything that may reach main or release), docs/INDEX.md, docs/REVIEW-MAP.md, docs/OPEN-WORK.md, docs/reading-source.md, docs/source-map.md.

## Plan discipline (owner 2026-12-11)

The single plan is [docs/PLAN.md](docs/PLAN.md): read its rules and «Сейчас» right after the handoff. Its rules bind every session:
- Compare the owner's request with «Сейчас». If it is neither the current task nor a bug from play, tell the owner plainly that it departs from the plan and what it pushes back; record the change in the plan's journal only after the owner agrees. Never switch silently.
- One task in progress; no new branch while the previous PR is neither merged nor explicitly deferred.
- PRs up to ~1500 lines of code and tests; split larger work. No direct pushes to main. A red check stops the merge.
- No new layer over old code or data (fix-up passes, new style files that override old ones, `<style>` injected from JS); change the owning source, or record the debt in the plan's «Висящие хвосты».
- Nothing invented where an original exists (owner 2026-12-13, docs/PLAN.md rule 14): enemies, items, numbers, ranks, names come from WoW Classic 1.12 with their source; only how it works in our game (turns, party, companions) is ours, and only where Classic has no answer.
- Names by system, never by version: no `v56`, `V571_FIX`, `az53-`, `cr46-` in files, functions, CSS, ids, data fields or keys (`scripts/test_no_version_names.cjs`). Where each system lives: docs/source-map.md.
- Shared logic in one module under `src/core/`, data in one source; no copies (`scripts/test_shared_modules.cjs`). Move shared pieces into modules as you touch a system.
- A new zone (location) follows rule 12 of docs/PLAN.md step by step: Classic map → sharp WebP → art lists → zone file → roads traced along Classic roads (`scripts/draw_zone_roads.py`) → sounds (ambience, music, enemy weapons and spells, from the Classic client only) → checks and snapshot → phone screenshots to the owner before the PR.
- At the end of a session update PLAN.md and replace AI-HANDOFF.md (history goes to `docs/archive/ai-handoff-history.md`).
If you notice the work drifting from the plan, say so to the owner, even if nobody asked.

## Roles

Claude owns code and tests. Artwork, visual style and interface design belong to the owner and assistant: do not replace approved art or invent visual direction. Propose design questions instead of guessing.

## Phases

1. Read-only revision. Keep a coverage ledger (commit, system, files and edits read, callers, tests run, findings, open questions). Expand coverage deliberately; targeted search is not proof that unvisited code is safe.
2. Findings report. Separate confirmed bugs, documentation drift, design questions and unsupported assumptions, each with file/line evidence, impact and verification.
3. Fixes. Only after the owner approves the findings. Work on a separate working branch, one problem at a time, with targeted tests. Report commands actually run, failures and skips.
4. Pull request. Prepare the diff for the owner to review.

## Hard limits

Never merge into main and never publish or trigger deployment without the owner's explicit approval of that exact action. Source or script changes on main can trigger release; recheck .github/workflows/pages.yml. Do not change gameplay, save keys or approved artwork without approval. Back up saves before migration tests and use isolated synthetic saves in browser tests; never expose real saves or credentials.

## Evidence rules

Separate requirements, proposals, historical observations, current implementation, executed tests and live deployment. A file name, an aggregate passing check or an open task proves nothing about presence or absence. Record inspected revisions and retrieval limitations; never claim complete reading of truncated content.

Trace the script source `src/scripts/script-NN.txt` or, for a split script, the folder `src/scripts/script-NN/` (parts `NNN-<system>.js` glued in name order; map in `docs/source-map.md`), inlined core (`src/core/`) and generated data (`src/generated/`), callers and build-variant transformations before choosing where to fix. Since 2026-12-03 edits are made directly in the source file (in a split script: the part that holds the code; never keep both `script-NN.txt` and `script-NN/`); `*.edits.json` manifests are retired and rejected by `scripts/check_source_edits.py`. Generated data is changed only through its generator. Do not edit generated HTML by default. For changes that must not alter the game, prove it with `scripts/build_fingerprint.py` before and after. Do not remove files merely because obvious references are missing; no renaming, patch squashing or architecture cleanup without separate evidence and approval.
