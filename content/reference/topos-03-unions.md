---
title: Unions and coproducts
topic: Topos theory
summary: Coherent categories, where subobjects have unions, and coproducts that behave as in sets.
tags: subobjects, coproducts, topos theory
---

::: definition Coherent category
A regular category is **coherent** if every $\operatorname{Sub}(A)$ has finite unions and every $f^* : \operatorname{Sub}(B) \to \operatorname{Sub}(A)$ preserves them.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Subobjects form a distributive lattice
In a coherent category each $\operatorname{Sub}(A)$ is a distributive lattice.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: exercise
Prove it.

Write $S \cap T$ as $\exists_m m^*(T)$, where $m : S \to A$.
:::

::: definition Strict initial object
An initial object $0$ is **strict** if every arrow $A \to 0$ is an isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition The initial object of a coherent category
A coherent category has a strict initial object: the least subobject of $1$. Hence $0 \to A$ is always a monomorphism, and is the least subobject of $A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: definition Disjoint coproduct
A coproduct $A + B$ is **disjoint** if the coprojections $A \to A + B$ and $B \to A + B$ are monomorphisms whose pullback is an initial object.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCIwIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJBK0IiXSxbMCwxXSxbMCwyXSxbMSwzLCJqIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsyLDMsImkiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCIwIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJBK0IiXSxbMCwxXSxbMCwyXSxbMSwzLCJqIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsyLDMsImkiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: definition Positive coherent category
A coherent category is **positive** if it has disjoint finite coproducts.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Disjoint unions are coproducts
In a coherent category, if $S$ and $T$ are subobjects of $A$ with $S \cap T = 0$, then $S \cup T$ is a coproduct of $S$ and $T$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Unions are pushouts
In a coherent category, for subobjects $S$ and $T$ of $A$, the square formed by $S \cap T$, $S$, $T$ and $S \cup T$ is both a pullback and a pushout.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJTXFxjYXAgVCJdLFsxLDAsIlMiXSxbMCwxLCJUIl0sWzEsMSwiU1xcY3VwIFQiXSxbMCwxLCIiLDAseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMiwiIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsxLDMsIiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCIiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJTXFxjYXAgVCJdLFsxLDAsIlMiXSxbMCwxLCJUIl0sWzEsMSwiU1xcY3VwIFQiXSxbMCwxLCIiLDAseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMiwiIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsxLDMsIiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCIiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Coproducts are stable
In a positive coherent category, finite coproducts are stable under pullback: for $f : X \to A + B$, the object $X$ is the coproduct of its pullbacks along the two coprojections.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: definition Complemented subobject
A subobject $S \le A$ is **complemented** if there is $T \le A$ with $S \cap T = 0$ and $S \cup T = A$. An object $A$ is **decidable** if its diagonal is a complemented subobject of $A \times A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Complements are unique
In a coherent category a subobject has at most one complement, and complements are preserved by every $f^*$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: definition Geometric category
A regular category is **geometric** if it is well-powered and every $\operatorname{Sub}(A)$ has arbitrary unions, which every $f^*$ preserves.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: definition Heyting category
A coherent category is a **Heyting category** if every $f^* : \operatorname{Sub}(B) \to \operatorname{Sub}(A)$ also has a right adjoint $\forall_f$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: proposition Heyting algebras of subobjects
In a Heyting category each $\operatorname{Sub}(A)$ is a Heyting algebra, with $S \Rightarrow T = \forall_m(m^* T)$ for $m : S \to A$, and every $f^*$ preserves the implication.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: exercise
Prove it.

Unfold when $R \le \forall_m(m^* T)$.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Subobjects and images](#/read/reference/topos-02-images). Next: [Exponentials](#/read/reference/topos-04-exponentials).
