# QuiverDC

**[fruitfulapproach.github.io/QuiverDC](https://fruitfulapproach.github.io/QuiverDC/)**: a free [diagram chasing app](https://fruitfulapproach.github.io/QuiverDC/read/reference/diagram-chasing-software/) that checks your steps, and a reference for [homological algebra](https://fruitfulapproach.github.io/QuiverDC/tags/homological-algebra/) and [topos theory](https://fruitfulapproach.github.io/QuiverDC/tags/topos-theory/).

A mathematics reference in which every proof is an exercise. It is a static site on GitHub Pages: Markdown pages, KaTeX math, and commutative diagrams from [Quiver](https://q.uiver.app/).

## Proofs made by drawing

QuiverDC is short for Quiver-based diagram chaser. Under **Proofs**, what you draw is read as logic:

| What you do | What it means |
| --- | --- |
| Add an object or an arrow | an assumption: “let X be an object of C” |
| Name an arrow `g \circ f`, or press Compose | the composite, which exists because the two compose |
| Make it commute | assume that parallel paths are equal |
| Apply functor | assume a functor, and construct the image; equations are carried over because functors preserve composition |
| Delete | what is left of a commuting diagram still commutes |
| Draw an arrow with a vee tail (monic) or two heads (epic), or press the button | an assumption said with “for every”; wherever two drawn arrows fit it, they are equal |
| Draw an arrow with a hook tail | an inclusion of a subset, in a concrete category: it can be cancelled on the left, and two inclusions between the same objects are equal |
| Suppose it is an initial algebra, then Fold into the selected algebra | an assumption, and the one homomorphism it gives into another algebra |

The result is one theorem and a proof tree from the axioms in [`mm0/quiverdc.mm0`](mm0/quiverdc.mm0), shown in words and as [Metamath Zero](https://github.com/digama0/mm0). Every change is checked in the browser by `mm0-c`, the MM0 verifier, compiled to WebAssembly (`mm0/verifier`, public domain; rebuild with `sh mm0/verifier/build-wasm.sh`). Saved proofs live in `proof_db/` (`.json` drawing, `.mm0` statement, `.mm1` proof), and every publish checks them again with the same verifier compiled natively.

**What an arrow looks like is what it is.** `assets/js/proof/styles.js` gives every Quiver style a meaning. A vee tail is a monomorphism, two heads an epimorphism, a hook an inclusion: for an assumed arrow this is part of the statement, so `f : X ↠ Y` means *for every epimorphism* f. Pullback and pushout corners, adjunctions, bodiless arrows, `↦` and 2-cells are not morphisms and are left out with a note. Dashed, dotted, squiggly, barred, bulleted, harpoon, multimap, two-way and headless arrows are read as plain morphisms, with a note saying so.

**Solid, dashed, dotted: for every, there is, suppose there is.** A solid arrow that is assumed is a variable of the theorem, so it means *for every*. A dashed arrow `u` is *there is*: the theorem concludes `ex u (…)`, that some `u` with those ends satisfies every equation it was drawn in. It is shown by a solid arrow `w` beside it for which the same equations are proved; given `u = w`, each equation follows, and `ex_intro` closes it. Labelled with `!` (such as `!u`), it is *there is exactly one*: the theorem also says that any two such arrows are equal (`al v (al v' (… → v = v'))`), proved by drawing `u` solid and finding `u = w` (for an initial algebra, by `fold_unique`). A dotted arrow `d` is *suppose there is*: the theorem assumes `ex d (…)`; `d` is used like any arrow, and what was proved, except what mentions `d`, follows by `ex_elim`. Mixed, they give ∃∀∃ statements. Reasoning under a supposition is the deduction theorem carried out step by step (`assets/js/proof/deduce.js`) with `ax_1`, `ax_2`, modus ponens and each axiom written as one implication (`name_c`). Examples: “An initial algebra has exactly one homomorphism to every algebra”, “Suppose there is an arrow; then there is one through any arrow after it”. Not yet: an equation between two dotted arrows, and a supposition inside a supposition.

**Teach me this proof.** `#/proofs/<slug>/teach` walks the log of a saved proof (`assets/js/proof/lesson.js`). What it assumed is drawn for the reader; each construction (compose, identity, apply a functor, fold, delete) is a step with a hint and a Show me button. A step counts as done once the reader's drawing proves what that step proved, however it was drawn.

**For every.** A property such as “$f$ is monic” holds for every $x$ and $y$. In MM0 that is said by an axiom whose variables are left unbound (`mono_cancel`, `epi_cancel`, `fold_hom`, `fold_square`, `fold_unique`): it holds whatever is put for them, and the proof uses it for the arrows that are drawn. An algebra is an arrow $F(A) \to A$, so apply the functor to $A$ before drawing it. These properties can be supposed and used; proving that an arrow is monic, or that an algebra is initial, is not possible yet.

Not yet part of this logic: deriving one equation from others by rewriting, arrows between arrows, the Hom bifunctor, natural transformations, and abelian notions such as kernels and exactness. The Chases pages have their own checker for those.

## The Diagrams page

It shows every diagram drawn on the site (database, rules, proofs and pages), each distinct one once, with links to what uses it, 24 to a page. “Filter by” matches labels, categories, shapes (“4 objects”), topics, and the names of rules, proofs and pages; it is kept in the address as `?filter=`. `npm run index` collects them into `diagrams.json`, which is not kept in git: the publish workflow and the local preview rebuild it.

## Editing a diagram where it is

The pencil on a diagram opens it in the editor together with the place it belongs to: the database, a rule, a proof or a page (`assets/js/inplace.js`). **Save changes…** proposes the drawing, its badges and its name in one issue that replaces the original there. In a proof, derived steps can only lose parts, as in the prover. If a database diagram gets another shape, its files move to that shape's folder with their tags and credit.

Diagrams can have a name (`"name"` in a `.meta.json` file or a step, `data-name` on an embed). It is edited at the top of the editor.

## References

“References”, in the “•••” menu of a diagram and below the drawing in the editor, lists the rules, proofs, pages and stored diagrams a diagram appears in (`assets/js/refs.js`). “Up to renaming” also finds it in other letters and says which letter stands for what. “Inside larger diagrams” finds it as a part. Double-clicking a diagram opens it.

## Exercises

The exercises of a page open in a panel over the lower half of the window, one at a time, with Back and Forward, so the diagrams above stay in view (`assets/js/exercises.js`). Forward opens up once an answer is written and marked as finished. The site cannot check a written proof, so finished is the reader's own word. Answers stay in the browser.

## Reading a diagram chase

Several consecutive steps are on screen at once, so earlier ones don't have to be remembered. "Steps shown at once" above the proof, also in the gear menu, sets how many, from 1 to 8 (3 unless changed), and the browser remembers it. The arrows, the left and right keys and swiping move on by one step.

## Put it online

You need git and the [GitHub CLI](https://cli.github.com/). On Windows, from this folder:

```
powershell -ExecutionPolicy Bypass -File publish.ps1
```

This creates the public repository, pushes it and turns on Pages. From then on, every push to `main` runs the tests and publishes the site (`.github/workflows/pages.yml`).

For the approval emails, check that email is on under [GitHub notification settings](https://github.com/settings/notifications), for “Participating, @mentions and custom”.

## How a change gets in

1. A visitor comments on a passage, edits a page, adds or deletes a diagram, or adds a category, functor or rule. The site posts it as a GitHub issue in the background, under their GitHub name.
2. The Proposals workflow replies with the exact change and mentions you, so GitHub emails you.
3. You reply **okay**, on GitHub or straight from the email. The change is committed, the issue closes and the site republishes. **no** closes it unchanged.

Only the repository owner's reply counts. If an issue is edited after you were asked, a plain “okay” is refused and you are given a code for the new version. Your own proposals follow the same route. To skip it, edit the files and push.

Every proposal can be read as a drawn page at `#/proposal/<issue number>`. The bot links to it at the top of its request, and issues with diagrams also link to each one on q.uiver.app.

## Being found by search engines

Publishing runs `tools/prerender.mjs`, which writes a real page for every rule, proof, topic and reference page, such as `rules/snake-lemma/`, with its own title, description, text and structured data. The app then starts on top of it. It also writes `sitemap.xml`. To see the result: `npm install`, then `npm run pages`.

- A page can set `searchtitle:` and `description:` in its front matter: the title and text shown in search results. `search: no` keeps it out.
- Old addresses with `#/` still work and turn into the new ones. Forms and editors keep theirs.
- `config.js` has places for the codes from Google Search Console and Bing Webmaster Tools. After verifying `https://fruitfulapproach.github.io/QuiverDC/`, submit `sitemap.xml` there.

## Folders

| Path | What it holds |
| --- | --- |
| `content/reference/` | Pages. The site's own “Writing pages” explains the format. |
| `adj_db/` | Adjunctions: a left and a right functor from `fct_db/`. Rules marked `"adjunction": true` hold for each of them (`assets/js/adjunctions.js`). |
| `content/remarks/` | Remarks. A line `about: rule_db/x.json@2` hangs one on a place: a file, and after `@` a step or diagram by number, or a statement by its key. `commutes.md` and `non-commutative.md` explain the two badges. |
| `cd_db/<shape>/<name>.json` | Diagrams in Quiver's JSON format, filed by canonical shape |
| `cd_db/<shape>/<name>.meta.json` | That diagram's badges: `commutes`, and the `categories` it is valid in |
| `cat_db/<name>.json` | Categories: name in LaTeX, type, size, description. `popular` orders the editor's menu |
| `fct_db/<name>.json` | Functors: notation with `.` for the argument, domain, codomain, variance, what they preserve |
| `rule_db/<name>.json` | Diagram rules: a title and a chain of diagrams, each with its badges |
| `chase_db/<rule>/<name>.json` | Diagram chases: proofs of that rule, step by step |
| `tag_db/<name>.json` | Topics: how each tag is written, and a line about it |
| `credits.json` | Who proposed each file, by GitHub account. Written by the workflow |
| `assets/js/canon.js` | The canonicalizer: directed graph to string |
| `quiver/` | A copy of the Quiver editor (MIT licence, by varkor) |
| `tools/`, `tests/` | Index builder, proposal handler, preview server, tests |

## Shapes

`n4m4_0-1.2_1-3_2-3` is the commutative square: 4 objects, 4 arrows, 0→1, 0→2, 1→3, 2→3. Two diagrams get the same string exactly when their graphs of objects and arrows are isomorphic. Labels, styles, layout, pullback corners and 2-cells are ignored. Strings over 120 characters are replaced by a hash.

The tests check the canonicalizer against the known number of unlabelled acyclic digraphs on up to 6 vertices (1, 2, 6, 31, 302, 5984).

## Why there is a copy of Quiver here

Browsers do not let one site read a frame belonging to another, so a search button could never see what was drawn inside q.uiver.app itself. The pop-up editor is therefore the same open-source program served from this site. Diagrams on pages use the standard q.uiver.app embed code, plus `data-commutes` and `data-category` for the badges. To update the copy, replace `quiver/` with Quiver's `src/` and run `node tools/patch-quiver.mjs`.

## Work on it locally

```
node tools/serve.mjs      # http://localhost:8000/QuiverDC/
npm test
```

Set `owner` in `config.js` if you use a custom domain, or want proposals to work from the local preview.

## Rule proofs

A rule may carry a `proof`: Markdown written by a person, made of `::: exercise` blocks, and approved like any other change. A rule without one is labelled “Proof omitted”.

## Definitions, and rules inside rules

A rule with `"definition": true` says what a name means, such as “$i$ is a left identity on $X$”. Its title may hold mathematics between dollar signs. It has no proof, and the checker never applies it to a step.

A rule can include other rules or definitions as hypotheses: `"blocks": [{"from": 3, "to": 5, "rule": "right-identity", "with": {"i": "j"}}]` says that diagrams 4 to 6 are that rule with its $i$ written as $j$. `with` can replace a whole name such as `1_X`. The diagrams are stored in full, and the index builder and the tests refuse a block that is not the included rule in those letters (`assets/js/blocks.js`).

A block is one hypothesis that is itself an implication: it holds for every arrow of its kind. A chain is otherwise read flat, which would say something else, so the checker does not apply a rule with blocks to a step.

In a proof of such a rule, each block is a rule the proof may apply, as often as it likes: a step says `"block": 0` beside `"rule"`. What the block's first diagram names is fixed (this $i$, this $X$); its other letters may stand for anything. Only the first diagram of a block can be taken as given. The prover lists the blocks first under *Rules*, once for each arrow they can be used on, and puts what they give at the end of the proof.

A rule's page shows its statement two ways, one at a time, chosen with buttons: **Diagrammatic** and **In words** (a proposition written from the same data, each line linked to its diagram or definition). The choice is remembered in the browser. The hypotheses are joined by ∧ and a single ⟹ stands before the conclusion, which says the same as a chain of arrows read from the right. A rule may say otherwise: `"joins": ["or", "implies"]` gives one connective per gap (`and`, `or`, `implies`), and `"not": [0]` lists the cards, counted from 0, that are negated and carry a ¬ badge. They are read as usual: "not" first, then "and", then "or", then "implies". The rule editor has a menu on each connective and a ¬ button on each card; elsewhere they are plain labels. The checker and the prover read only hypotheses followed by one conclusion, so a rule with "or" or "not" is never applied to a step and has no diagram chases. In the diagrammatic form a block is one card of the chain: its title on top, as **Prop.** in this rule's letters, and its last diagram, which stands for the whole of it. The card's button opens the included rule's page, written in the same letters, and **Done** there comes back. A long flat chain is never shown. The prover, proof pages and rule lists show statements the same way. In the rule editor, *Include a rule or definition…* adds one as a card after asking for its letters; a card is moved or taken out as a whole, and *This is a definition* marks the rule itself as one.

## What a diagram says

Solid arrows are “for every”, dashed arrows are “there is”, and what is drawn commutes. Only what is new in a diagram is quantified. A solid arrow whose name is built from earlier ones, such as a composite, reads “there is”.

## Equal paths

The “…” menu of a commuting diagram has “Equal paths”: for every two objects joined by more than one path, all of them, as one line of equalities. Within a line the longest compositions come first, and those of equal length are in alphabetical order. Lines with short compositions come first.

## Diagram chases

A chase proves one rule and is stored under it, so a rule can have many. Each step says why it holds, and the site and the workflow both check that: it is given, it is part of an earlier step, a rule gives it, it is the image of an earlier step under a functor, or it is two earlier steps glued together. A rule applies when its first diagram matches a step, or part of one, after renaming its variables. Any further hypotheses are marked “Still to show” until an earlier step provides them. The author can make each one a goal, to be proved in any order that is not circular, or an extra premise. A proof with extra premises is labelled as such and does not count as a finished proof of the rule. A step that nothing accounts for becomes an exercise for the reader.

The checker does not look for circular proofs between rules (A proved with B while B is proved with A). It only stops a rule from being used in its own proof.

Two diagrams can be glued when the right side of one and the left side of the other (or bottom and top) are the same path, name by name, in the same category. The result commutes when both parts do. A functor keeps the Commutes or Non-commutative badge as it was. Two neighbouring steps can be swapped when neither depends on the other; a step drawn by hand counts as depending on the step it was drawn from.

A derived step can only lose arrows or objects, because part of a commuting diagram still commutes. Given diagrams and extra premises can be edited freely; one that says more than the theorem gives becomes an extra premise. The remove-only editor is Quiver itself with `#only=remove` in its address (see `tools/patch-quiver.mjs`).

The rules about kernels and cokernels live in the arbitrary abelian category, so they can be used in every category that is abelian: one whose type is “abelian category”, or that has `"abelian": true` (the “Is abelian” switch).

Popularity is the number of 👍 on the GitHub issue that proposed the chase.

## Exactness and checked steps

A diagram can claim to be exact: `"exact": [[4, 5]]` lists pairs of arrows, by their cell numbers in the diagram, where the image of the first is the kernel of the second. In the editors, use *Exact at…*.

A step of a proof that is not a rule can still be checked (`assets/js/derive.js`). The checker follows arrows round the earlier diagrams, cancels monomorphisms and epimorphisms, uses that composites are zero, and knows that `\mathrm{i}_a` out of `\ker a` is a kernel and `\mathrm{p}_a` into `\operatorname{coker} a` a cokernel. What it accepts follows; what it does not accept may still be true, and is marked as argued by hand.

## Citations and tags

Rules and diagram chases can have `"citations"`: `{"source": "weibel", "where": "Lemma 1.3.2", "url": "…"}`, where the source is a work in `bib_db.json`, or `{"text": "Author, Title", "where": "…"}` for any other work. *Add a citation* on a rule or chase proposes one, and the Markdown editor has a button that inserts one into the text.

Tags are topics, and have gold badges. Rules, diagram chases and the `.meta.json` files of diagrams have `"tags"`; pages have a line `tags: sheaves, topos theory` in their front matter; a single statement has them after its name, as in `::: theorem Pasting {tags: sheaves, topos theory}`. *+ Tag* beside any of these proposes a change, and *Ask for a new tag* on the Topics page proposes a tag by itself. `tag_db/` has a file for each tag, with its spelling and a line about it; a tag that is new gets one when the proposal is approved. `tags.json` counts rules, proofs, diagrams and the statements on pages under each tag. The cloud on the front page gives each tag an area in proportion to its count.

A tag has a `"name"`, which is what files refer to and never changes, and an optional `"title"`, which is what readers see. The pencil beside the heading of a topic edits the title. It may hold mathematics, as in `$3\times 3$ Lemma`, and is typeset with KaTeX wherever the tag is shown.

## Changes show at once

Whoever proposes a change sees it on the site immediately, before anybody has okayed it. `assets/js/source.js` keeps the proposal in the browser and lays it over the published files, using the same code as the workflow (`plan.js` for what a proposal does, `site.js` for the lists), so what is shown is what will be published, and a proposal the workflow would refuse is stopped before it reaches GitHub. Comments change nothing and are left out. A button at the bottom left lists the changes that are not published yet, each with *Undo*. A proposal that is closed with “no” disappears again, and its draft comes back.

Every publish writes `build.json` (the build number and what was published lately) and `source.json` (all content in one file). Open pages ask for `build.json` every two minutes, or every 20 seconds while a change of their own is waiting. When the number has changed they load the page again and say what is new, with a link. Someone who is writing, or has a dialog open, is asked first. These messages are Bootstrap toasts (`assets/js/updates.js`).

## Sending changes without leaving the site

Every page has a **Comment** button. A page that brings none of its own gets one from `commentable()` in `assets/js/comments.js`, so new pages have it too. A comment on a proposal's page goes under its issue; when you, the owner, write *okay* or *no* there, that decides it.

`assets/js/outbox.js` posts every change and comment in the background, as an issue. A badge at the bottom left says how it is going, and the GitHub mark on it is the only way to GitHub. *Undo* closes the issue too. GitHub has to know who is posting, so each person connects once per browser.

**You, as the owner,** can connect right away: make a change, press the badge, open *Site owner? Connect with a token*, and follow the link. The token needs “Issues: Read and write” on this repository and nothing else. It is kept in this browser's storage.

**Everyone else** signs in with a small GitHub App. Until it is set up, they send a change by pressing the GitHub mark, which opens the issue filled in. To set it up, once:

1. At <https://github.com/settings/apps/new>: any name; homepage and *Callback URL* `https://fruitfulapproach.github.io/QuiverDC/`; untick *Webhook → Active*; under *Repository permissions* set *Issues* to *Read and write*; choose *Any account*. Create it, note the **Client ID**, and generate a **client secret**.
2. *Install App*, on your account, for *Only select repositories*: QuiverDC.
3. GitHub gives the key to a signed-in reader only through someone who holds the secret, which a public page can't. `worker/` does that on Cloudflare's free plan. Put the Client ID in `worker/wrangler.toml`, then run in `worker/`:
   ```
   npx wrangler deploy
   npx wrangler secret put CLIENT_SECRET
   ```
4. Put the Client ID and the address that `deploy` printed into `github` in `config.js`, and push.

Never write the client secret into a file here. The app can only write issues, only in this repository, and the worker stores nothing.

## Tutorials

`assets/js/tours.js` lists the tutorials and `assets/js/tour.js` runs them. Each step names a page, how to open the dialog it needs, and a selector to point at. A step with `need` waits until the visitor has done it, and `act` does it for them. A hands-on tutorial names the draft it practises on, which is put aside first and restored afterwards.

“Tutorial mode” in the settings menu puts a button on every page that starts the tutorial for it. It is off by default and remembered in the browser.

## Credits

When a proposal is applied, the workflow records the GitHub account that opened the issue in `credits.json` and adds a `Co-authored-by` line to the commit. Files you push yourself are not listed there; add a line by hand if you want one shown. Rules and proofs written by Claude are listed as `{"author": "claude"}`.

## Licence

MIT, see [LICENSE](LICENSE). The copy of Quiver in `quiver/` is MIT, by its own authors. `mm0/verifier/` is from Metamath Zero and is public domain (CC0).
