---
title: Pullbacks
topic: Category theory
summary: The universal commutative square over a cospan, and how such squares paste.
---

::: remark Setting
Fix arrows $f \colon A \to C$ and $g \colon B \to C$ in a category $\mathcal{C}$.
:::

::: definition Pullback
A **pullback** of $f$ and $g$ is an object $P$ with arrows $p_A \colon P \to A$ and $p_B \colon P \to B$ satisfying $f p_A = g p_B$, such that for every $T$ with $a \colon T \to A$ and $b \colon T \to B$ satisfying $fa = gb$ there is a unique $T \to P$ making the diagram commute.

<!-- https://q.uiver.app/#q=WzAsNSxbMCwwLCJUIl0sWzEsMSwiUCJdLFsyLDEsIkIiXSxbMSwyLCJBIl0sWzIsMiwiQyJdLFsxLDIsInBfQiJdLFsxLDMsInBfQSIsMl0sWzIsNCwiZyJdLFszLDQsImYiLDJdLFswLDIsImIiLDAseyJjdXJ2ZSI6LTJ9XSxbMCwzLCJhIiwyLHsiY3VydmUiOjJ9XSxbMCwxLCJcXGV4aXN0cyEiLDEseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMSw0LCIiLDAseyJzdHlsZSI6eyJuYW1lIjoiY29ybmVyIn19XV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNSxbMCwwLCJUIl0sWzEsMSwiUCJdLFsyLDEsIkIiXSxbMSwyLCJBIl0sWzIsMiwiQyJdLFsxLDIsInBfQiJdLFsxLDMsInBfQSIsMl0sWzIsNCwiZyJdLFszLDQsImYiLDJdLFswLDIsImIiLDAseyJjdXJ2ZSI6LTJ9XSxbMCwzLCJhIiwyLHsiY3VydmUiOjJ9XSxbMCwxLCJcXGV4aXN0cyEiLDEseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMSw0LCIiLDAseyJzdHlsZSI6eyJuYW1lIjoiY29ybmVyIn19XV0=&embed" width="520" height="432" style="border-radius: 8px; border: none;"></iframe>
:::

::: example Sets
In the category of sets,
$$
A \times_C B = \{\, (a, b) \in A \times B \mid f(a) = g(b) \,\}
$$
with the two projections.
:::

::: proposition Uniqueness
If $(P, p_A, p_B)$ and $(P', p'_A, p'_B)$ are both pullbacks of $f$ and $g$, there is a unique isomorphism $P \cong P'$ compatible with the projections.
:::

::: exercise
Prove it. Where exactly do you use the *uniqueness* half of the universal property?
:::

::: proposition Monomorphisms
If $f$ is a monomorphism, then so is $p_B \colon A \times_C B \to B$.
:::

::: exercise
Prove it, then decide whether the same holds for epimorphisms in the category of rings.
:::

::: theorem Pasting law
Suppose both squares below commute and the right-hand square is a pullback. Then the left-hand square is a pullback if and only if the outer rectangle is.

<!-- https://q.uiver.app/#q=WzAsNixbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMCwxLCJBJyJdLFsxLDEsIkInIl0sWzIsMSwiQyciXSxbMCwxLCJmIl0sWzEsMiwiZyJdLFszLDQsImYnIiwyXSxbNCw1LCJnJyIsMl0sWzAsMywiYSIsMl0sWzEsNCwiYiJdLFsyLDUsImMiXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNixbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMCwxLCJBJyJdLFsxLDEsIkInIl0sWzIsMSwiQyciXSxbMCwxLCJmIl0sWzEsMiwiZyJdLFszLDQsImYnIiwyXSxbNCw1LCJnJyIsMl0sWzAsMywiYSIsMl0sWzEsNCwiYiJdLFsyLDUsImMiXV0=&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>
:::

:::: exercise
Prove both directions.

::: hint
Given a cone over the left-hand cospan, extend it to one over the outer cospan, and compare.
:::
::::
