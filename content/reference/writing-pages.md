---
title: Writing pages
topic: About this site
summary: Markdown, math, diagrams, and how a change gets published.
---

Pages are Markdown. Anyone with a GitHub account can propose a new page, an edit, or a comment on a single passage. Each proposal becomes a public issue, and the site changes once its owner replies “okay” there.

## Math

Put inline math between single dollars and display math between double dollars. Write `\$` for a plain dollar sign.

```
Euler: $e^{i\pi} + 1 = 0$, and
$$
\sum_{n \ge 1} \frac{1}{n^2} = \frac{\pi^2}{6}.
$$
```

## Statements and exercises

```
::: theorem Cantor
There is no surjection $X \to \mathcal{P}(X)$.
:::

:::: exercise
Prove it.

::: hint
Consider $\{x \in X \mid x \notin f(x)\}$.
:::
::::
```

The kinds are `definition`, `theorem`, `lemma`, `proposition`, `corollary`, `example`, `remark`, `exercise` and `hint`. A block inside another needs fewer colons than the one around it.

Proofs are always exercises. A theorem, lemma, proposition or corollary with no exercise after it gets one automatically.

## Diagrams

Use **Quiver diagram** in the editor, or paste the HTML embed code from [q.uiver.app](https://q.uiver.app/).

The diagram database groups diagrams by shape. Two diagrams have the same shape when their objects and arrows match up. Labels, arrow styles, layout, pullback corners and arrows between arrows play no part, so a square finds every other commutative square however it is drawn.
