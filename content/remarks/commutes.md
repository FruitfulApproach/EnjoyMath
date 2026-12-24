---
title: What “commutes” means
summary: Any two routes between the same two objects are the same arrow.
tags: basic category theory, commutative squares
---

A diagram **commutes** if it does not matter which way you go: whenever two paths of arrows start at the same object and end at the same object, composing along them gives the same arrow.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwiZiJdLFswLDIsInUiLDJdLFsxLDMsInYiXSxbMiwzLCJnIiwyXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwiZiJdLFswLDIsInUiLDJdLFsxLDMsInYiXSxbMiwzLCJnIiwyXV0=&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

There are two ways from $A$ to $D$ here, so saying that this square commutes says exactly one thing: $v \circ f = g \circ u$. Between any other two objects there is at most one path, so there is nothing more to check.

- A bigger diagram usually says several things at once. **Equal paths**, in the menu of any commuting diagram, lists all of them and lights them up.
- Two arrows side by side, both from $A$ to $B$, are two paths. If the diagram commutes, they are equal.
- To check a diagram made of squares and triangles that each commute, it is enough to check the pieces. That is what [pasting](#/rules/pasting-squares) is about.

On this site a commuting diagram has no directed cycles. Going round a cycle would be a path from an object to itself, and would have to equal doing nothing. Draw one and its arrows turn red.

The same idea with a precise definition is in [Commutative diagrams](#/read/reference/commutative-diagrams). For the other badge, see [What “non-commutative” means](#/read/remarks/non-commutative).
