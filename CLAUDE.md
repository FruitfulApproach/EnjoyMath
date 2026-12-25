# QuiverDB: notes for Claude Code

Written 24 Dec 2026 on branch `quiverdb`, made from QuiverDC at 6643489. README.md is the fuller description; trust it and the code over these notes where they differ.

## What it is
A static site: a database of commutative diagrams as a trie of folders (`db_root/`), one folder per drawing step, each said in MM0 and in English.
- It lives in the QuiverDB repository (https://github.com/FruitfulApproach/QuiverDB, called QuiverDC until December 2026) and is served from https://fruitfulapproach.github.io/QuiverDB/; steps are under `prover/`, and `db/` still leads there. The first part of the address is the repository's name. The display name is **QuiverDB**. It was made by gutting QuiverDC; the old site is the history of `main` up to 6643489.
- Identifiers from QuiverDC remain where the vendored Quiver uses them: `window.quiverdc*`, `--quiverdc-*`, `quiverdc.theme`. New storage keys are `quiverdb.*`.

## Commands
- `node tools/serve.mjs`: http://localhost:8000/QuiverDB/
- `npm test` (30 passing), `node tools/db.mjs check`
- Pushing to `main` tests, checks the database and publishes (`.github/workflows/pages.yml`).

## Working rules
- Ask before pushing. A push to `main` publishes.
- Never type or store credentials or client secrets.
- Folders in `db_root/` are written only when a user asks for it: through a proposal a collaborator approves, or because the owner says so. Never by hand; use `planSteps` and `tools/db.mjs`.
- After changing anything that a canonical form or a node's text depends on (`db/canon.js`, `db/state.js`, `db/node.js`, `proof/session.js`, `proof/words.js`, `proof/styles.js`, the axioms), run `node tools/db.mjs check`: existing nodes may no longer be what their models say.
- After changing the axioms, rewrite `mm0/quiverdc.mm0` from `foundations()`.
- Change `quiver/ui.mjs` only together with `tools/patch-quiver.mjs`, and keep the two in step.
- The owner is on Windows, time zone Pacific/Honolulu.

## Where things are
- `assets/js/db/canon.js`: canonical form of a coloured graph. `state.js`: a drawing as such a graph, and its canonical model.
- `assets/js/db/node.js`: a node, its step as MM0 and English, its folder name. `trie.js`: planning and checking the trie, on a Map of files.
- `assets/js/db/page.js`: the page. `store.js`: nodes from disk and from this browser. `share.js`, `issue.js`: proposals.
- `assets/js/proof/`: QuiverDC's logic, unchanged except that `derive` also returns `assumed` and `texOf`. `statement.js` is new: a drawing read as one formula (dotted: there is; solid: for every; dashed: there is), nothing proved. Cells with one name (arrows: and the same ends) are one variable, see `twins` in `session.js`; that is part of the key. The page shows `brief` (for a proof step from `briefly` in `words.js`), `node.json` keeps `english`. A model with `reads: 'statement'` is a different state from the same drawing read as a proof.
- A node may carry `info` ({title, category, tags}); it is no part of the state or the address. `reads: 'definition'` is a third reading: dotted arrows are given.
- `assets/js/db/functor.js`: the Take functor window. A functor may carry `objects` and `arrows` (how it is written, `.` for the argument; names, so no part of the key) and `contra` (it reverses arrows: `cof` and the `cof_*` axioms; part of the key).
- Modes: a path is a theorem, a definition or a proof of a theorem and stays that (`decided`, `proving` in `page.js`; the model still says it with `reads`). Older paths have undecided steps before the choice. A proof opens Quiver with `only=remove`, so nothing is drawn by hand. A step that changes only `reads` is not shown as a step.
- The Commutes pill: `commuting` in `session.js` (null when no two paths are parallel). It toggles for a theorem or definition only; in a proof it shows what follows. "How it was built" in the panel is `changeText` in `node.js`.
- `assets/js/db/toolbar.js`: Quiver's toolbar in the navbar. Its own is hidden in `quiver/main.css` (by `tools/patch-quiver.mjs`) and is what the buttons press.
- `assets/js/db/saving.js`: the Bootstrap toast that watches a proposal until the site has it. `assets/js/account.js`: connecting GitHub in the settings menu. Background saving was never run against GitHub.
- `tools/db.mjs`, `tools/proposals.mjs`, `tools/serve.mjs`; `tests/db.test.mjs`.

## Open items
- Folders are named by the first six letters of the state's key; the readable step name is `slug` in `node.json`. Paths are capped at 200 characters (Windows), about 26 steps deep.
- The page was tried in a browser for adding objects, taking a functor (`Hom(., S)` too), jumping back on delete, and Back and Forward. Dragging arrows and the Commutes pill were tried there too. Compose and Save to the database were not; the first is covered by tests on the model, sending an issue is not tested at all.
- The Proposals workflow has not run on GitHub.
- Unsaved steps a visitor abandons stay in their browser's `localStorage` (`quiverdb.steps`) and are never cleaned up.
- Signing in for visitors needs the GitHub App and the worker in `worker/`.
