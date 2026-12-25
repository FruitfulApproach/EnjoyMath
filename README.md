# QuiverDB

A database of commutative diagrams, one step at a time. You start from the empty diagram and draw; every step you take is a page of its own, said in [Metamath Zero](https://github.com/digama0/mm0) and in English. The database is a trie of folders on disk, served as a static site.

QuiverDB lives in the QuiverDB repository, which was called QuiverDC until December 2026. It grew out of QuiverDC, whose reference site is in this repository's history, and keeps its logic: the reading of a drawing as MM0, the MM0 verifier, and the copy of the [Quiver](https://q.uiver.app/) editor.

## The trie on disk

`db_root/node.json` is the empty diagram. Every folder below it is one step further:

```
db_root/b27428/f625b9/f16514/node.json
        object_(1)_in_(0) / object_(2)_in_(0) / functor_(4)_to_(3)
```

A folder is named by the first six letters of its state's key (more where two siblings start alike), so paths stay short. The step's readable name is `slug` inside `node.json`. In it, variables are written `(0)`, `(1)`, … in the order the path met them, whatever the person who drew it called them: here `(0)` was a category drawn as $\mathcal{C}$ and `(3)` one drawn as $\mathcal{D}$. Each `node.json` holds:

| Field | What it is |
| --- | --- |
| `key` | the canonical form of the state, hashed |
| `dir` | the folder's name: the start of `key` |
| `slug` | the step's readable name |
| `vars`, `n` | which variable each category and cell is, and how many the path has met |
| `model` | the state, numbered canonically, with the names and layout of whoever drew it first |
| `step` | what the step added or took away: `mm0`, and `english` as headed lists of bullets |
| `theorem` | what the state proves, as MM1, when it proves something |
| `children` | `[{dir, slug, key}]`: a static site cannot list a folder |

Folders are only written when someone saves and a collaborator approves. Until then a step lives in the browser that drew it.

## What a state is, and when two are the same

A state is everything the logic reads: categories, objects, arrows with their ends, what an arrow's look means (monic, epic, inclusion, “there is”, “suppose there is”), composites and identities, functors and images, supposed properties, and the equations between paths (“commutes”). Names and layout are not part of it.

Two drawings are in the same state exactly when some renaming of the variables turns one into the other with every tag kept: a graph isomorphism that also matches categories, functors, styles and equations. `assets/js/db/canon.js` computes a canonical form of a coloured, edge-labelled graph (colour refinement, then individualise-and-refine, pruned by the automorphisms it finds), and `assets/js/db/state.js` turns a drawing into such a graph and back into a canonically numbered model. The browser and the tools import these same two files.

This gives the rules of the trie:

- Two children of a node are never in the same state. Drawing something that someone drew before, in any names, lands on their folder.
- No node is in the state of a node above it. Deleting an arrow, an object or several of them, so that the drawing is back in a state of its own path, jumps back to that step.

## Diagram → MM0 → English

`assets/js/proof/session.js` reads a drawing as assumptions and constructions (see “What you do, what it means” below) and builds a proof from the axioms in [`mm0/quiverdc.mm0`](mm0/quiverdc.mm0). A step is what changed between a node and its parent: assumptions added, statements proven, and what was taken away (`stepText` in `assets/js/db/node.js`). Those MM0 expressions are then said in English by `assets/js/proof/words.js`; conditions joined by “and” become bullets. A state that proves something is checked by `mm0-c`, the MM0 verifier, compiled to WebAssembly (`assets/wasm`, source in `mm0/verifier`).

| What you do | What it means |
| --- | --- |
| Add an object or an arrow | an assumption: “$X$ is an object of $\mathcal{C}$” |
| Name an arrow `g \circ f`, or press Compose | the composite, which exists because the two compose |
| The **Commutes** / **Non-commutative** pill | say that all paths with the same ends are equal, or take that back. Only a theorem or a definition can say so; read as a proof, the pill shows whether it follows |
| Take functor | assume a functor, and construct the image. The window asks how it is written on objects and on arrows, with a point for what it is applied to: `F(.)`, `F.`, or `Hom(., X)` with `\circ .`, which reverses arrows |
| Draw a vee tail, two heads or a hook | the arrow is monic, epic or an inclusion |
| Draw it dashed or dotted | “there is”, or “suppose there is” |

## The page

Every step has an address, `prover/<path>/`, made of the same folder names. Drawing moves on to the next step once the drawing has stood still for a moment; **Back** and **Forward** and the browser's own buttons move along the path, and the panel shows the path, the step in words and in MM0, and the steps others took from here. Your own names and layout are kept for the visit (`sessionStorage`); a step you open from elsewhere is shown as its first author drew it.

On GitHub Pages every address under `prover/` (or `db/`, as it used to be) that is no folder is served `404.html`, a copy of `index.html`, so steps that are not saved yet have addresses too. `tools/serve.mjs` does the same locally.

## How steps get into the database

1. **Save to the database** sends the unsaved steps of the current path as one GitHub issue (`assets/js/db/share.js`). Someone who is signed in never leaves the site; otherwise GitHub opens with the issue filled in.
2. The Proposals workflow works every node out again from its drawing, checks the whole trie as it would be afterwards, and comments with the steps in English.
3. Any collaborator (owner, member of the organisation, or collaborator: GitHub says which) replies **okay**. The folders are committed and the site republishes. **no** closes it.

A proposal that a collaborator makes themself skips steps 2 and 3: it is checked in the same way and published at once.

Nothing in an issue is trusted: keys, variable numbers, MM0 and English are all recomputed, and a proposal that does not fit is refused with the reason. If an issue is edited after the request, a plain “okay” is refused and a code for the new version is asked for.

## Checks

`npm test` and `node tools/db.mjs check` run on every push and before every proposal is applied. The check walks `db_root/` and refuses a node that is not the canonical form of its own model, whose MM0 or English is not what its model says, that repeats a sibling or an ancestor, that no node leads to, or whose proof the MM0 verifier does not accept.

## Work on it locally

```
node tools/serve.mjs      # http://localhost:8000/QuiverDB/
npm test
node tools/db.mjs check
```

## Limits

- Paths are capped at 200 characters, because Windows refuses longer ones unless told otherwise. With seven characters a step that is about 26 steps deep.
- Moving along the path reloads the editor frame, which takes a moment.
- The logic is QuiverDC's: no rewriting of equations, no natural transformations, no kernels or exactness yet.
- Signing in for visitors needs the GitHub App and the worker in `worker/`; `github` in `config.js` is empty. The owner can connect with a token.

## Licence

MIT, see [LICENSE](LICENSE). The copy of Quiver in `quiver/` is MIT, by its own authors. `mm0/verifier/` is from Metamath Zero and is public domain (CC0).

## Reading a drawing as a statement

The pills under the title say which category new objects go into, and what the diagram is. You choose **Theorem** or **Definition** before you draw, and it stays that. A theorem with a dashed arrow has a **Prove it** button, which goes on in proof mode: nothing is drawn by hand there, only the buttons (Take functor, Compose, Identity) add to the drawing, and what the theorem is about cannot be deleted. **Theorem** (`reads: 'statement'` in the model) makes the drawing say one formula, with nothing proved and no verifier asked. A dotted arrow is "there is", a solid one after it is "for every", and a dashed one after that is "there is" (with `!` in its label: exactly one). The objects that the dotted arrows run between are given. For example, dotted projections out of `A × B`, solid `f : X → A` and `g : X → B`, and a dashed `∃! u : X → A × B` with both triangles commuting, say that `A × B` is a product. The MM0 is a `def says … : wff`; the English is nested bullets. A drawing read this way is a different state from the same drawing read as a proof. The page says it in fewer words than `node.json` does (`brief` in `assets/js/proof/statement.js`).

Two objects of one category with the same name are one object, and two arrows with the same name and the same ends are one arrow (`twins` in `assets/js/proof/session.js`). So a dashed `f` beside a solid `f` is that `f`, and says that the triangle commutes. In a proof a dashed arrow stays its own. Which things share a name is part of the state; the names are not.

As a **Definition**, the dotted arrows are what is being defined: they are given, and the rest says what it means for them to be so.

## Title, category, tags

A step past the start can be given a title (hover it for the pencil), the category the diagram is in (the list is `categories` in `config.js`) and tags. These are `info` in `node.json`. They are no part of the state: the address and the canonical form do not change. New steps take them over from the step before.

## Saving in the background

Connected to GitHub (the gear menu), "Save to the database" posts the proposal out of sight. A message at the bottom of the page shows how it stands, with a link to the issue, and turns into "Saved to DB! 😎" once the published site has the change. Not connected, GitHub opens in a tab for you to press Create, and the same message waits for it.

