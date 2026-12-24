---
title: Frames and locales
topic: Topos theory
summary: Spaces described by their open sets alone.
tags: locales, topos theory
---

::: definition Frame
A **frame** is a partially ordered set with finite meets and arbitrary joins that satisfies $a \wedge \bigvee_i b_i = \bigvee_i (a \wedge b_i)$. A homomorphism of frames preserves finite meets and arbitrary joins.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: example Open sets
The open sets of a space $X$ form a frame $\mathcal{O}(X)$, and a continuous map $f : X \to Y$ gives a homomorphism $f^{-1} : \mathcal{O}(Y) \to \mathcal{O}(X)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: proposition Frames are complete Heyting algebras
A complete lattice is a frame if and only if it is a Heyting algebra, with $a \Rightarrow b = \bigvee \{c : c \wedge a \le b\}$. But homomorphisms of frames need not preserve the implication.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: exercise
Prove it.

Use the adjoint functor theorem for posets.
:::

::: definition Locale
The category $\mathbf{Loc}$ of **locales** is the opposite of the category of frames. For a locale $X$ write $\mathcal{O}(X)$ for its frame and $f^*$ for the homomorphism belonging to a *continuous map* $f$ of locales.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: definition Points of a locale
A **point** of a locale $X$ is a continuous map $1 \to X$, that is, a frame homomorphism $\mathcal{O}(X) \to \{0, 1\}$. Equivalently, it is a completely prime filter in $\mathcal{O}(X)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: exercise
Find a frame with more than one element and no points.
:::

::: theorem Spaces and locales
The functor from spaces to locales that sends a space to its frame of open sets has a right adjoint, which sends a locale to its space of points.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: definition Sober space
A space is **sober** if every irreducible closed set is the closure of exactly one point. A locale is **spatial** if its opens are separated by its points.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: theorem Sober spaces are spatial locales
The adjunction between spaces and locales restricts to an equivalence between sober spaces and spatial locales.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: proposition Hausdorff spaces are sober
Every Hausdorff space is sober, and every sober space is $T_0$. Neither converse holds.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.2.
:::

::: definition Nucleus
A **nucleus** on a frame is a map $j$ with $a \le j(a)$, $j(j(a)) = j(a)$ and $j(a \wedge b) = j(a) \wedge j(b)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: proposition Sublocales
The fixed points of a nucleus on $A$ form a frame, and $j$ is a surjective homomorphism onto it. Every surjective homomorphism of frames arises in this way, so nuclei on $\mathcal{O}(X)$ correspond to *sublocales* of $X$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: example Open and closed sublocales
For $u \in \mathcal{O}(X)$ the nuclei $a \mapsto (u \Rightarrow a)$ and $a \mapsto (u \vee a)$ define the open sublocale $u$ and its closed complement.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: theorem The smallest dense sublocale
Double negation is a nucleus. The sublocale it defines is contained in every dense sublocale. In particular every locale has a smallest dense sublocale.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: exercise
Prove it.

What are the points of the smallest dense sublocale of $\mathbb{R}$?
:::

::: proposition Nuclei form a frame
The nuclei on a frame, ordered pointwise, form a frame.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.1.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Natural number objects](#/read/reference/topos-09-natural-numbers). Next: [Sheaves on a space](#/read/reference/topos-11-sheaves-on-a-space).
