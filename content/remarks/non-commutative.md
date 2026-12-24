---
title: What “non-commutative” means
summary: No claim is made that the paths agree. They might, or might not.
tags: basic category theory
---

A diagram marked **non-commutative** is only a picture of some objects and arrows. It makes no claim that paths with the same ends are equal.

<!-- https://q.uiver.app/#q=WzAsMixbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsImYiLDAseyJvZmZzZXQiOi0xfV0sWzAsMSwiZyIsMix7Im9mZnNldCI6MX1dXQ== -->
<iframe class="quiver-embed" data-commutes="false" data-category="any" src="https://q.uiver.app/#q=WzAsMixbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsImYiLDAseyJvZmZzZXQiOi0xfV0sWzAsMSwiZyIsMix7Im9mZnNldCI6MX1dXQ==&embed" width="360" height="176" style="border-radius: 8px; border: none;"></iframe>

Here $f$ and $g$ are two arrows from $A$ to $B$, and nothing is said about whether $f = g$. That is what you want for the starting point of an equalizer: if the diagram commuted, $f$ and $g$ would be the same arrow and there would be nothing to equalize.

So the badge does **not** say that the paths are different. It says that you may not assume they are the same. In a proof this matters: a rule that asks for a commuting diagram cannot be used on one with this badge.

These diagrams may have directed cycles. See also [What “commutes” means](#/read/remarks/commutes).
