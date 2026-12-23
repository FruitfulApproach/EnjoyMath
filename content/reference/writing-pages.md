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

The diagram database files each diagram under its shape: objects are numbered so that every arrow points from a smaller number to a larger one, and ties are broken the same way every time. A commutative square is always `n4m4_0-1.2_1-3_2-3`, meaning 4 objects and 4 arrows, with arrows from 0 to 1 and 2, from 1 to 3, and from 2 to 3. Labels, arrow styles, layout, pullback corners and arrows between arrows play no part.
