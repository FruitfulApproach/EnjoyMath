---
title: Commutative diagrams
topic: Category theory
summary: What it means for a diagram to commute, and why squares can be glued.
---

::: remark From picture to statement
A diagram is a picture of objects and arrows in a category. It becomes a statement once we ask that it *commute*.
:::

::: definition Commuting
A diagram **commutes** if it has no directed cycles and, for any two objects $X$ and $Y$ in it, all composites along directed paths from $X$ to $Y$ are equal. In particular, two parallel arrows in a commuting diagram are equal.
:::

::: example Square
The square below commutes exactly when $v \circ f = g \circ u$.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwiZiJdLFswLDIsInUiLDJdLFsxLDMsInYiXSxbMiwzLCJnIiwyXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwiZiJdLFswLDIsInUiLDJdLFsxLDMsInYiXSxbMiwzLCJnIiwyXV0=&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>
:::

::: proposition Pasting
In the diagram below, if the left and right squares commute, then so does the outer rectangle: $c \circ (g \circ f) = (g' \circ f') \circ a$.

<!-- https://q.uiver.app/#q=WzAsNixbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMCwxLCJBJyJdLFsxLDEsIkInIl0sWzIsMSwiQyciXSxbMCwxLCJmIl0sWzEsMiwiZyJdLFszLDQsImYnIiwyXSxbNCw1LCJnJyIsMl0sWzAsMywiYSIsMl0sWzEsNCwiYiJdLFsyLDUsImMiXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNixbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMCwxLCJBJyJdLFsxLDEsIkInIl0sWzIsMSwiQyciXSxbMCwxLCJmIl0sWzEsMiwiZyJdLFszLDQsImYnIiwyXSxbNCw1LCJnJyIsMl0sWzAsMywiYSIsMl0sWzEsNCwiYiJdLFsyLDUsImMiXV0=&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>
:::

:::: exercise
Prove it. Then find a diagram of this shape whose outer rectangle and left square commute but whose right square does not.

::: hint
For the second part, $f$ must fail to be an epimorphism.
:::
::::
