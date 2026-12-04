# CROWDED_FORM refactor — forms chunked into Stepper steps

Rule 06 (`CROWDED_FORM`, framework `check-ui.mjs`): >7 form fields (`Input`/`Dropdown`/`Slider`/`Checkbox`/`Radio`/`Switch`) in one file. Fix = chunk into 3–7 fields per step, one card per step, `Stepper` + progress. Syntactic count; helpers (`switchRow`, `propRow`) count once at definition.

- **Stepper API** (`flet-box/src/widgets/Stepper.js`): `steps: [{ label, content: Widget }]`, `activeStep`, `onStepChange`, `backLabel/nextLabel/finishLabel`, `onFinish`. It reads `step.label` + `step.content`, **not** `children`/`title`. Build content fresh each render (a DOM node has one parent; shared content gets moved). It rewrites only `step.content`, never `props.children`. Note `studioPanels.propsPane` used to pass `title`+`children` → rendered nothing; fixed.
- **ActionEditor** rebuilt as 3-step Stepper (Tipo/Config/Preview). Config fields extracted: `ActionFieldsMeta.js` (catalogs+defaults), `ActionFieldsFlow.js` (navigate/openDrawer/snackbar ≤6), `ActionFieldsData.js` (setState/custom ≤3). Original `multiline`/`rows` on Input and `fontFamily` on Text were silently dropped props → removed; `styles:['code']`. `openDrawer()` takes **0 args**.
- **NavigationEditor**: 4 direct `Switch` for visible → reuse `switchRow`. 9→5. `npx flet-box format <file> --write` canonicalizes (it formats the whole `src/`, revert unrelated files after).
- **studioPanels**: `stylePane` extracted to `studioStylePane.js`. 8→3. Drop unused imports.

**Why:** `npm run ui` CROWDED_FORM blocks on >7 fields; baseline flagged 3 files.

**How to apply:** new forms → Stepper steps ≤7; multi-screen → `Stepper`, never hand-rolled; check `npm run verify` for `UNKNOWN_PROP`/`TYPE_ERROR`; `npm run ui` for CROWDED_FORM; don't reformat unflagged lines.

**Verification:** `node --check`, `npm run check` (4 preexisting), `npm run ui` clean, `npm run verify` no new findings in touched files; browser smoke `:8787/home` no console errors. Commit `0488955`. (2026-12-04)

Pre-existing, not introduced: `NavigationEditor` `_action`/`_navigationTarget` TS2339; 4 baseline `npm run check` errors.
