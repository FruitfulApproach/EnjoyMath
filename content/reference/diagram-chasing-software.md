---
title: Diagram chasing software
topic: Diagram chasing
summary: A free app in your browser for writing diagram chases, which checks each step.
searchtitle: Diagram chasing software: a free diagram chase app in your browser
description: EnjoyMath is free diagram chasing software. Draw commutative diagrams, apply lemmas to them, and have each step of a diagram chase checked, in your browser with nothing to install.
tags: diagram chasing, homological algebra
---

::: remark What this app is
EnjoyMath is a free **diagram chase app**. You prove a statement about commutative diagrams by drawing the next diagram, and it checks whether each one follows from those before. It runs in the browser, on a computer or a phone, with nothing to install and no account.

[Try it: prove the pasting of two squares](#/prove/pasting-squares) or [step through a finished proof of the snake lemma](#/chases/snake-lemma/kernels-cokernels-and-the-snake-between-them).
:::

::: remark What it does
- **Draw** commutative diagrams in a version of [Quiver](https://q.uiver.app/), with monomorphisms, epimorphisms, exact rows and a category for each diagram.
- **Apply a lemma** to a diagram. The app finds where each [rule](#/rules) fits and fills in the conclusion, with your names for the objects and arrows.
- **Check a step** you drew yourself. The checker follows the paths, cancels monomorphisms and epimorphisms, and uses exactness, kernels and cokernels.
- **Glue** two diagrams along a common side, or **take the image** under a functor.
- **List equal paths** of a diagram as equations, ready to copy as LaTeX.
- **Search by diagram**: draw a shape and find every diagram of that shape in the database.
- **Publish** your proof. It is sent as a proposal on GitHub, and you are credited as its author.
:::

::: remark What it can prove
There are proofs of the [four](#/rules/four-lemma-for-monomorphisms) and [five lemma](#/rules/five-lemma), the [3×3 lemma](#/rules/3-3-lemma-top-row), the [snake lemma](#/rules/snake-lemma), the [splitting lemma](#/rules/splitting-lemma) and the [isomorphism theorems](#/tags/isomorphism-theorems), all in an arbitrary abelian category. See [all diagram chases](#/chases).
:::

::: remark What it can not do
It is not a proof assistant. When the app accepts a step, the step follows from the earlier diagrams and the rules used, but there is no small trusted kernel behind it as in Coq or Lean. When it does not accept a step, the step may still be right: it is then marked as an exercise, with room for your argument. It does not search for whole proofs by itself.
:::

::: remark Other tools
- [Quiver](https://q.uiver.app/) draws commutative diagrams and exports them to LaTeX. It does not check proofs.
- [A Coq library for diagram chasing](https://arxiv.org/abs/2402.14485) gives formally verified diagrammatic proofs, for people who use Coq.
- [commutative-diagrams](https://github.com/dwarfmaster/commutative-diagrams) is a graphical interface for diagrammatic proofs inside Coq.
:::

::: remark Where to start
New to this? Start with [How to do a diagram chase](#/read/reference/diagram-chasing).
:::
