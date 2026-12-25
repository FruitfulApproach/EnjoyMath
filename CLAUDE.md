# QuiverDC: notes for Claude Code

Handoff written 24 Dec 2026, at commit 144975b. README.md is the fuller description of how things work; trust it and the code over these notes where they differ.

## What it is
A public, static GitHub Pages site: a reference for homological algebra and topos theory, plus a diagram-chasing app that checks proof steps.
- Repo: https://github.com/FruitfulApproach/QuiverDC
- Site: https://fruitfulapproach.github.io/QuiverDC/
- Formerly "EnjoyMath" and then "Homey Math". Display name is **QuiverDC**; `quiverdc` is the codename in identifiers (`quiverdcDiagram`, `--quiverdc-*`, `quiverdc.*` storage keys).
- Bootstrap 5, KaTeX, and a vendored, patched copy of Quiver in `quiver/`.

## Commands
- `node tools/serve.mjs`: http://localhost:8000/QuiverDC/
- `npm install`, then `npm test` (108 passing at 144975b)
- `npm run index`: rebuilds `diagrams.json` and `remarks.json` (git-ignored)
- `npm run pages`: prerenders into `_site/`
- Pushing to `main` tests and publishes (`.github/workflows/pages.yml`).

## Working rules
- `git pull` before starting: approved proposals are committed by a workflow.
- Ask before pushing. A push publishes the site.
- Never type or store credentials or client secrets.
- Do not copy text from copyrighted books; cite them (`bib_db.json`).
- Proofs on the site are exercises for readers. Visitors' changes arrive as GitHub issues and are applied when the owner replies "okay".
- Diagrams are all black unless their Quiver data gives a colour.
- Change `quiver/ui.mjs` only together with `tools/patch-quiver.mjs`, and keep the two in step.
- The owner is on Windows, time zone Pacific/Honolulu.

## Where things are
- `assets/js/chases.js`: the prover. `chase.js`: the step checker. `derive.js`, `elements.js`: derived and element-wise steps.
- `assets/js/teach.js`: "Teach me this proof". `tour.js`, `tours.js`: tutorials.
- `assets/js/quiver.js`, `inplace.js`: the diagram editor pop-up and editing in place.
- `assets/js/source.js`, `plan.js`, `outbox.js`: changes shown at once and sent to GitHub.
- `assets/site.css`: colours are the three blocks at the top. Icon colour is in `assets/icon.svg`.
- `rule_db/`, `chase_db/`, `cd_db/`, `cat_db/`, `fct_db/`, `adj_db/`, `tag_db/`, `content/`: the material.

## Recently done
- `#/proofs`: drawing in Quiver builds an MM0 proof (`assets/js/proof/`: `session.js` meaning, `mm0.js` axioms and proof files, `view.js` page; `tools/verify-proofs.mjs`). Core actions only; see README, "Proofs made by drawing".
- Proofs can suppose that an arrow is monic, epic or an initial algebra (“for every”, as axioms with unbound variables); they cannot conclude it yet. Sources copied from Aufbau are in `mm0/aufbau/` (Apache-2.0).
- After changing the axioms, rewrite `mm0/quiverdc.mm0` from `foundations()` and re-save the files in `proof_db/`.
- Element-based chases in R-Mod, "Teach me this proof", gluing any two steps with a common side.
- Universal property of the kernel, in abelian categories and with elements.
- "Move or remove" editor: drag objects, arrows and labels; "Done" saves the layout.

## Open items
- "Teach me this proof" did not get a test robot through two very large proofs as of 23 Dec: `snake-lemma/kernels-cokernels-and-the-snake-between-them` and `exactness-at-the-cokernel-of-a/chase-an-element`. Not rechecked since.
- One element proof of the kernel's universal property leaves a step to the reader (why `u` is a homomorphism).
- Search: `googleVerification` and `bingVerification` in `config.js` are empty. Verify the site in Google Search Console and submit `sitemap.xml`. IndexNow (`tools/indexnow.mjs`) does not reach Google.
- Signing in for visitors who are not the owner needs a GitHub App and the worker in `worker/`; `github` in `config.js` is still empty. Steps are in README.md, "Sending changes without leaving the site".
