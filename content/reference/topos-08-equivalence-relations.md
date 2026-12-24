---
title: Equivalence relations and partial maps
topic: Topos theory
summary: Quotients by equivalence relations, and classifiers for partial maps.
tags: equivalence relations, topos theory
---

::: definition Internal equivalence relation
A relation $R \rightrightarrows A$ in a category with finite limits is an **equivalence relation** if for every $T$ the pairs of generalized elements $T \to A$ that factor through $R$ form an equivalence relation on the set $\mathcal{C}(T, A)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §§1.2 and 0.1.
:::

::: proposition Equivalence relations by diagrams
A relation $R$ on $A$ is an equivalence relation if and only if the diagonal factors through $R$, the twist of $A \times A$ maps $R$ to itself, and $R \times_A R \to A \times A$ factors through $R$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Kernel pairs are equivalence relations
The kernel pair of any arrow is an equivalence relation. One that arises in this way is called **effective**.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: definition Effective regular category
A regular category is **effective**, or *Barr exact*, if every equivalence relation in it is effective.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §§A2.4 and A1.3.
:::

::: theorem Equivalence relations in a topos are effective
In a topos, every equivalence relation is the kernel pair of its coequalizer.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: exercise
Prove it.

Send an element of $A$ to its equivalence class, an element of $PA$. Take the image.
:::

::: definition Pretopos
A **pretopos** is an effective and positive coherent category.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4.
:::

::: corollary Toposes are pretoposes
Every topos is a pretopos.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4.
:::

::: definition Partial map
A **partial map** $A \rightharpoonup B$ is a subobject $S \le A$ together with an arrow $S \to B$.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJTIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMCwxLCJmIiwwXSxbMCwyLCJtIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJTIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMCwxLCJmIiwwXSxbMCwyLCJtIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: theorem Partial maps are representable
In a topos every object $B$ has a monomorphism $\eta_B : B \to \widetilde{B}$ such that for every partial map $(m, f)$ from $A$ to $B$ there is exactly one $g : A \to \widetilde{B}$ making the square a pullback.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJTIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJcXHdpZGV0aWxkZXtCfSJdLFswLDEsImYiLDBdLFswLDIsIm0iLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzEsMywiXFxldGFfQiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJnIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJTIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJcXHdpZGV0aWxkZXtCfSJdLFswLDEsImYiLDBdLFswLDIsIm0iLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzEsMywiXFxldGFfQiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJnIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: exercise
Prove it.

For sets, take $\widetilde{B} = B + 1$. What is $\widetilde{1}$ in a general topos?
:::

::: proposition Partial map classifiers are injective
Every $\widetilde{B}$ is an injective object.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: definition Projective and indecomposable objects
An object $A$ is **projective** if arrows out of $A$ lift along epimorphisms; in a topos, equivalently, if every epimorphism onto $A$ has a section. It is **indecomposable** if it is not $0$ and $A = S + T$ implies $S = 0$ or $T = 0$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: proposition Projectives in a presheaf topos
In $[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$ the representable functors are projective and indecomposable. The indecomposable projectives are the retracts of representables.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [The fundamental theorem](#/read/reference/topos-07-fundamental-theorem). Next: [Natural number objects](#/read/reference/topos-09-natural-numbers).
