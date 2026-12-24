---
title: Sheaves on a space
topic: Topos theory
summary: Functions that can be glued, and spaces spread out over a base.
tags: sheaves, topos theory
---

::: definition Presheaf on a space
A **presheaf** on a space $X$ is a functor $F : \mathcal{O}(X)^{\mathrm{op}} \to \mathbf{Set}$. For $V \subseteq U$ and $s \in F(U)$ write $s|_V$ for the restriction of $s$ to $V$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: definition Sheaf on a space
A presheaf $F$ is a **sheaf** if for every open cover $U = \bigcup_i U_i$ and every family $s_i \in F(U_i)$ with $s_i|_{U_i \cap U_j} = s_j|_{U_i \cap U_j}$ for all $i, j$ there is exactly one $s \in F(U)$ with $s|_{U_i} = s_i$ for all $i$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: proposition Sheaves by an equalizer
$F$ is a sheaf if and only if for each cover of $U$ the arrow $F(U) \to \prod_i F(U_i)$ is the equalizer of the two arrows to $\prod_{i, j} F(U_i \cap U_j)$. In particular $F(\emptyset)$ has one element.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: example Sections
For a continuous map $p : E \to X$, the continuous sections of $p$ over open sets form a sheaf on $X$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: definition Stalk
The **stalk** $F_x$ of a presheaf at $x$ is the colimit of $F(U)$ over the open neighbourhoods $U$ of $x$. The image of $s \in F(U)$ in it is the **germ** of $s$ at $x$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: proposition Isomorphisms of sheaves are seen on stalks
A map of sheaves on $X$ is a monomorphism, an epimorphism or an isomorphism if and only if all its maps on stalks are injective, surjective or bijective.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: exercise
Prove it.

Find an epimorphism of sheaves that is not surjective on sections over $X$.
:::

::: definition Local homeomorphism
A continuous map $p : E \to X$ is a **local homeomorphism** if every point of $E$ has an open neighbourhood that $p$ maps homeomorphically onto an open subset of $X$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: theorem Sheaves are local homeomorphisms
The category of sheaves on $X$ is equivalent to the category of local homeomorphisms over $X$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: exercise
Prove it.

Put a topology on the disjoint union of the stalks.
:::

::: theorem Associated sheaf
The inclusion of sheaves into presheaves on $X$ has a left adjoint, and this left adjoint preserves finite limits and stalks.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: theorem Sheaves on a space form a topos
The category $\operatorname{Sh}(X)$ is a topos, and $\Omega(U)$ is the set of open subsets of $U$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §§0.2 and 1.1.
:::

::: definition Direct and inverse image
For $f : X \to Y$ and a sheaf $F$ on $X$, the **direct image** is $f_* F(V) = F(f^{-1} V)$. The **inverse image** $f^* G$ of a sheaf on $Y$ is the pullback along $f$ of its local homeomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: proposition Inverse image is left adjoint to direct image
$f^* \dashv f_*$, and $f^*$ preserves finite limits. The stalk of $f^* G$ at $x$ is the stalk of $G$ at $f(x)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.2.
:::

::: theorem Sheaves remember the locale
For locales $X$ and $Y$, continuous maps $X \to Y$ correspond, up to isomorphism, to geometric morphisms $\operatorname{Sh}(X) \to \operatorname{Sh}(Y)$. The locale can be recovered from its topos as the frame of subobjects of $1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C1.4.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Frames and locales](#/read/reference/topos-10-frames-and-locales). Next: [Sites and Grothendieck toposes](#/read/reference/topos-12-sites).
