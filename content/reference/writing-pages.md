---
title: Writing pages
topic: About this site
summary: Markdown, math, diagrams, and how a change gets published.
---

::: remark How a page gets published
Pages are Markdown. Anyone with a GitHub account can propose a new page, an edit, or a comment on a single passage. Each proposal becomes a public issue, and the site changes once its owner replies “okay” there.
:::

::: remark Math
Put inline math between single dollars and display math between double dollars. Write `\$` for a plain dollar sign.

```
Euler: $e^{i\pi} + 1 = 0$, and
$$
\sum_{n \ge 1} \frac{1}{n^2} = \frac{\pi^2}{6}.
$$
```
:::

::::: remark Statements and exercises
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
:::::

:::: remark Topics
Gold badges are [topics](#/tags). They can go on a page, on a single statement, on a diagram, a rule or a proof: use **+ Tag** beside it. If the topic does not exist yet, type its name and create it there. In the text of a page, the tags of a statement come after its name:

```
::: theorem Lagrange {tags: group theory}
The order of a subgroup divides the order of a finite group.
:::
```

The tags of a whole page are a line `tags: group theory, homology` between the dashes at the top of the file.
::::

::: remark Remarks
A [remark](#/remarks) is a short note with a page of its own. Write one from the list of remarks, or press **+ Remark** beside a rule, a proof step, a statement, a category or a functor. The editor is the same, and the remark is then also shown in that place. Remarks can hold diagrams, exercises, citations, and links to rules, which the **Rule** button puts in for you.

All other prose is a remark as well. What a rule says, the idea of a proof, and what a category, a functor or a topic is are remarks with an **Edit** link of their own. On a page, put text that is not a definition, statement or exercise in a `remark` block, with a title in place of a heading. The **Remark** button makes one.
:::

::: remark Diagrams
Use **Quiver diagram** in the editor, or paste the HTML embed code from [q.uiver.app](https://q.uiver.app/).

Every diagram carries two badges wherever it appears. A commuting diagram has no directed cycles, so if one is marked as commuting its cycles are drawn in red until you break them. The switch above the drawing says whether it **commutes** or is **non-commutative**, and the menu beside it says which category it lives in, such as “in the abelian category $\mathcal{A}$”. If you paste an embed code from q.uiver.app, open it once with **Edit diagram** to set both.

The menu lists the most used categories, and **More…** opens the [full list](#/categories), where you can also add your own.
:::

::: remark Functors and rules
Point at the corner of any diagram and choose **Take functorial image** to see what a functor does to it. In the editor, **Functorial image…** can put a diagram and its image into the page side by side, and the image is redrawn whenever you change the diagram. A functor's notation marks its argument with a full stop: `\operatorname{Hom}_{\mathcal{C}}(A, .)` sends $X$ to $\operatorname{Hom}_{\mathcal{C}}(A, X)$ and $f$ to $\operatorname{Hom}_{\mathcal{C}}(A, f)$.

[Adjunctions](#/adjunctions) are pairs of functors $F \dashv G$. Rules about them are written once, for any $F$ and $G$, and can then be used for every adjunction on the site.

[Diagram rules](#/rules) are propositions written as chains, $J_1 \implies J_2 \implies \cdots \implies J_n$, with brackets collecting on the right.
:::

::: remark The database
The diagram database groups diagrams by shape. Two diagrams have the same shape when their objects and arrows match up. Labels, arrow styles, layout, pullback corners and arrows between arrows play no part, so a square finds every other commutative square however it is drawn.
:::
