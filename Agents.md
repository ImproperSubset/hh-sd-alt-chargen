# HH SD Alt Chargen – Agent Brief

## Project Snapshot
- Purpose: Alternate character generator flow for the Foundry VTT Shadowdark system.
- Core entry: `scripts/module.js` bootstraps the module; generator logic lives under `scripts/chargen/`.
- Localisation: JSON bundles in `languages/` (mirror keys across locales).
- Styling: `styles/` for sheet or dialog presentation tweaks.

## Current Priorities
1. Keep `module.json` metadata aligned with active feature work and Foundry compatibility.
2. Maintain parity between UI strings and localisation files (`en.json`, `ko.json`, etc.).
3. Ensure new generator UI hooks integrate cleanly with Shadowdark actor workflows.

## Agent Workflow
1. Read `README.md` for scaffold expectations and setup steps.
2. Inspect open tasks or issues for feature-specific guidance.
3. Work in focused branches; keep edits scoped and well-described.
4. Run relevant Foundry tests or manual smoke checks when touching generator logic.
5. Document assumptions or open questions directly in PR descriptions.
6. For interactive sessions, mirror the agreed handshake:
   - User describes the desired change.
   - Reflect the request in your own words for confirmation.
   - Wait for user approval before drafting an implementation plan.
   - Present the plan; proceed only after the user signs off.
   - When an investigation uncovers multiple viable paths, surface the findings and wait for user direction before making the call.

## Coding Guidelines
- Use vanilla JS (ES modules) consistent with existing code style.
- Comment only when logic isn’t self-explanatory; prefer descriptive naming.
- Localise player-facing strings and update alternate locales when possible.
- Avoid destructive git commands; coordinate before pruning history.

## Recent Notes
- Localisation parity: `languages/*.json` mirrors the English keys; add new strings to `en.json` first and propagate once wording stabilises.
- Dice visuals: `registerDiceSoNiceColorsets` guards against duplicate registration and only runs when Dice So Nice is active; call it before ability rolls to keep colour sets available.
- Ability rolls: `_randomizeStats` presents the per-ability roller dialog, rolls 3d6 with the HH colour sets, refreshes modifiers/summary after each result, and hides the sheet’s stats die once any ability hits 14+.
- Roll prompts: only the stat roller and name picker use dialogs; other action buttons fire immediately.
- Background & class: random rolls disable their dice buttons; background select stays read-only, and class select is read-only for level 1 characters (random-only). Alignment and deity remain editable.
- Gear & gold: rely on the system boxes; after rolling, their buttons disable and create gating checks for gear (level 0) or gold (level 1).
- Level selector: after the first action button fires, the level radios lock; toggling levels clears roll flags and re-enables dice.
- Create button: disabled until stats, ancestry, class, background, name, and the appropriate gear/gold rolls are ready. Closing early marks the chat summary as aborted with red styling.
- Chat summary: `_syncChatSummary` maintains a single SD-box-styled message that updates in place and switches to a red theme when creation is aborted.
- API reference: Foundry v13 API docs live at `https://foundryvtt.com/api/v13/index.html`; keep it handy for document method signatures.

## Release Checklist
- Bump `module.json` version and changelog entries.
- Verify Foundry manifest validation passes.
- Package the module archive (`zip`) per Foundry distribution norms.
- Tag release and publish artifacts as needed.

Happy hacking—keep the generator experiments nimble and well-documented!
