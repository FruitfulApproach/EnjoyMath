---
title: How to do a diagram chase
topic: Diagram chasing
summary: What diagram chasing is, how to do it with elements and with arrows, and where to practise.
searchtitle: Diagram chasing explained: how to do a diagram chase
description: What is diagram chasing? A short guide to chasing elements and arrows round commutative diagrams with exact rows, with exercises you can check in the browser.
tags: diagram chasing, exact sequences
---

::: remark The idea
**Diagram chasing** is a way to prove things about a commutative diagram by following elements, or arrows, from one object to the next. Most of the basic lemmas of homological algebra are proved like this.
:::

::: definition Diagram chase
A **diagram chase** is a proof in which each step moves along an arrow of a commutative diagram, using only that
1. paths with the same ends are equal, because the diagram commutes;
2. at an exact place, whatever goes to zero comes from the object before;
3. a monomorphism can be cancelled on the left, and an epimorphism on the right.
:::

::: remark The four moves
For modules one chases elements. Let $A \xrightarrow{f} B \xrightarrow{g} C$ be exact at $B$.

- **Push.** Apply an arrow to an element: from $b \in B$ get $g(b) \in C$.
- **Go round.** Replace one path by another with the same ends.
- **Lift.** If $g(b) = 0$, choose $a \in A$ with $f(a) = b$. If an arrow is surjective, every element lifts.
- **Cancel.** If $m$ is injective and $m(x) = m(y)$, then $x = y$.

Usually only one move is possible at each point, so the diagram tells you what to do next. The place to think is where a lift is *chosen*: a different choice changes the element, and you have to show that the difference does not matter, or correct for it.
:::

::: example A chase in the four lemma
In this diagram the rows are exact, $a$ is surjective, and $b$ and $d$ are injective. To show that $c$ is injective, take $z \in C$ with $c(z) = 0$.

<!-- https://q.uiver.app/#q=WzAsOCxbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMywwLCJEIl0sWzAsMSwiQSciXSxbMSwxLCJCJyJdLFsyLDEsIkMnIl0sWzMsMSwiRCciXSxbMCwxLCJmIiwwXSxbNCw1LCJmJyIsMl0sWzEsMiwiZyIsMF0sWzUsNiwiZyciLDJdLFsyLDMsImgiLDBdLFs2LDcsImgnIiwyXSxbMCw0LCJhIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzEsNSwiYiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiw2LCJjIiwwXSxbMyw3LCJkIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="abelian" src="https://q.uiver.app/#q=WzAsOCxbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMywwLCJEIl0sWzAsMSwiQSciXSxbMSwxLCJCJyJdLFsyLDEsIkMnIl0sWzMsMSwiRCciXSxbMCwxLCJmIiwwXSxbNCw1LCJmJyIsMl0sWzEsMiwiZyIsMF0sWzUsNiwiZyciLDJdLFsyLDMsImgiLDBdLFs2LDcsImgnIiwyXSxbMCw0LCJhIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzEsNSwiYiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiw2LCJjIiwwXSxbMyw3LCJkIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dXQ==&embed" width="680" height="304" style="border-radius: 8px; border: none;"></iframe>

Go right: $d(h(z)) = h'(c(z)) = 0$, so $h(z) = 0$. Lift: $z = g(y)$. Go down: $g'(b(y)) = c(z) = 0$, so $b(y) = f'(x')$. Lift again: $x' = a(x)$. Now $b(f(x)) = f'(a(x)) = b(y)$, so $y = f(x)$, and $z = g(f(x)) = 0$.
:::

::: exercise
At which steps did you use that $a$ is surjective, that $b$ is injective, and that $d$ is injective?

Write out the dual chase, for the [four lemma for epimorphisms](#/rules/four-lemma-for-epimorphisms).
:::

::: remark Without elements
An object of an abelian category need not have elements. The same chase still works if “choose a lift” is replaced by “pull back along an epimorphism”: a lift of $t : T \to C$ along an epimorphism $g : B \to C$ exists after replacing $T$ by the pullback, which still covers $T$. This is how the proofs on this site go. Compare [Pullback of an epimorphism](#/rules/pullback-of-an-epimorphism) and [Lifting along an exact sequence](#/rules/lifting-along-an-exact-sequence).
:::

::: remark Where to practise
In this order, the classical results get harder:

1. the [four lemmas](#/rules/four-lemma-for-monomorphisms) and the [five lemma](#/rules/five-lemma);
2. the [short five lemma](#/rules/short-five-lemma);
3. the [3×3 lemma](#/rules/3-3-lemma-top-row), also called the nine lemma;
4. the [snake lemma](#/rules/snake-lemma), whose hardest part is to [construct the connecting homomorphism](#/rules/the-connecting-homomorphism-exists).

Each has a page with exercises, and a proof you can step through one diagram at a time. You can also write your own chase in the [diagram-chasing app](#/read/reference/diagram-chasing-software), which checks the steps.
:::

::: remark Where to read more
*See* Weibel, *An Introduction to Homological Algebra*, §1.3, and the Stacks Project, [Section 12.5](https://stacks.math.columbia.edu/tag/00ZX).
:::
