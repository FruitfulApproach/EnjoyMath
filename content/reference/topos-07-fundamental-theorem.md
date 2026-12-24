---
title: The fundamental theorem
topic: Topos theory
summary: Slices of a topos are toposes, and what follows from it.
tags: elementary toposes, topos theory, quantifiers
---

::: theorem Fundamental theorem of topos theory
Let $\mathcal{E}$ be a topos and $B$ an object of $\mathcal{E}$. Then the slice $\mathcal{E}/B$ is a topos.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: exercise
Prove it.

Prove it for sets, where $\mathbf{Set}/B \simeq \mathbf{Set}^B$.

What is the subobject classifier of $\mathcal{E}/B$?
:::

::: theorem Pullback functors are logical
For $f : A \to B$ in a topos, $f^* : \mathcal{E}/B \to \mathcal{E}/A$ is logical and has adjoints on both sides, $\Sigma_f \dashv f^* \dashv \Pi_f$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: corollary A topos is locally cartesian closed
Every topos is locally cartesian closed. Hence colimits in a topos are stable under pullback.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: corollary A topos is regular
In a topos every epimorphism is regular, epimorphisms are stable under pullback, and every arrow factors as an epimorphism followed by a monomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: exercise
Prove it.

For the factorization, take the equalizer of the cokernel pair.
:::

::: corollary A topos is a Heyting category
In a topos, every $f^* : \operatorname{Sub}(B) \to \operatorname{Sub}(A)$ has a left adjoint $\exists_f$ and a right adjoint $\forall_f$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: proposition Quantifiers are adjoints
For the projection $\pi : X \times A \to X$ and $S \le X \times A$, the subobject $\exists_\pi S$ says "for some $a$, $(x, a) \in S$", and $\forall_\pi S$ says "for all $a$, $(x, a) \in S$".

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: exercise
Prove it.

Write the two adjunctions as rules of inference.
:::

::: proposition Beck–Chevalley for quantifiers
For a pullback square with $f : A \to C$, $g : B \to C$ and projections $p : P \to A$, $q : P \to B$ in a topos, $g^* \circ \Pi_f \cong \Pi_q \circ p^*$, and $g^* \circ \forall_f = \forall_q \circ p^*$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: exercise
Prove it.

Pass to left adjoints.
:::

::: proposition The initial object of a topos
In a topos the initial object is strict, and every arrow out of it is a monomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: proposition Coproducts in a topos
In a topos, finite coproducts are disjoint and stable under pullback, and $\mathcal{E}/(A + B) \simeq \mathcal{E}/A \times \mathcal{E}/B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: definition Degenerate topos
A topos is **degenerate** if $0 \cong 1$ in it.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: proposition Degenerate toposes
A degenerate topos is equivalent to the category with one object and one arrow.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: exercise
Prove it.

Every object has an arrow to $1$.
:::

::: proposition Pushouts of monomorphisms
In a topos, the pushout of a monomorphism is a monomorphism, and the pushout square is also a pullback.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwibSIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMCwyLCJmIiwyXSxbMSwzXSxbMiwzLCIiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkMiXSxbMSwxLCJEIl0sWzAsMSwibSIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMCwyLCJmIiwyXSxbMSwzXSxbMiwzLCIiLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: definition Support
The **support** $\sigma(A)$ of an object is the image of $A \to 1$. An object is **well-supported** if $A \to 1$ is an epimorphism.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: proposition Subterminal objects
The subobjects of $1$ in a topos form a Heyting algebra, the poset of *truth values* $\operatorname{Hom}(1, \Omega)$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Elementary toposes](#/read/reference/topos-06-elementary-toposes). Next: [Equivalence relations and partial maps](#/read/reference/topos-08-equivalence-relations).
