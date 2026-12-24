---
title: Geometric morphisms
topic: Topos theory
summary: The maps between toposes that behave like continuous maps.
tags: geometric morphisms, topos theory
---

::: definition Geometric morphism
A **geometric morphism** $f : \mathcal{F} \to \mathcal{E}$ is an adjunction $f^* \dashv f_*$ in which $f^* : \mathcal{E} \to \mathcal{F}$ preserves finite limits. $f_*$ is the **direct image** and $f^*$ the **inverse image**.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: definition Geometric transformation
A **geometric transformation** $f \Rightarrow g$ between geometric morphisms $\mathcal{F} \to \mathcal{E}$ is a natural transformation $f^* \to g^*$. Toposes, geometric morphisms and these form a 2-category.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1.
:::

::: example Continuous maps
Every continuous map $f : X \to Y$ gives a geometric morphism $\operatorname{Sh}(X) \to \operatorname{Sh}(Y)$. Every functor $\mathcal{C} \to \mathcal{D}$ of small categories gives one $[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}] \to [\mathcal{D}^{\mathrm{op}}, \mathbf{Set}]$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §§A4.1 and C1.4.
:::

::: exercise
Which Kan extension is the direct image?
:::

::: proposition Global sections
For a Grothendieck topos $\mathcal{E}$ there is exactly one geometric morphism $\gamma : \mathcal{E} \to \mathbf{Set}$ up to isomorphism, with $\gamma_*(A) = \operatorname{Hom}(1, A)$ and $\gamma^*(S)$ the coproduct of $S$ copies of $1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1.
:::

::: definition Essential morphism
A geometric morphism $f$ is **essential** if $f^*$ also has a left adjoint $f_!$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1.
:::

::: proposition Slices are étale
For $f : A \to B$ in a topos, $f^* \dashv \Pi_f$ is an essential geometric morphism $\mathcal{E}/A \to \mathcal{E}/B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: definition Surjection and embedding
A geometric morphism $f$ is a **surjection** if $f^*$ is faithful, and an **embedding**, or *inclusion*, if $f_*$ is full and faithful.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.1.
:::

::: proposition Recognizing surjections
For a geometric morphism $f$ these are equivalent: $f^*$ is faithful; $f^*$ reflects isomorphisms; every unit $A \to f_* f^* A$ is a monomorphism.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.1.
:::

::: theorem Embeddings are sheaf toposes
Every embedding into $\mathcal{E}$ is, up to equivalence, the inclusion of $\operatorname{sh}_j(\mathcal{E})$ for exactly one topology $j$ in $\mathcal{E}$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.1.
:::

::: theorem Factorization theorem
Every geometric morphism factors as a surjection followed by an embedding, uniquely up to equivalence.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJcXG1hdGhjYWx7Rn0iXSxbMSwwLCJcXG9wZXJhdG9ybmFtZXtzaH1faihcXG1hdGhjYWx7RX0pIl0sWzEsMSwiXFxtYXRoY2Fse0V9Il0sWzAsMV0sWzEsMiwiIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFswLDIsImYiLDJdXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJcXG1hdGhjYWx7Rn0iXSxbMSwwLCJcXG9wZXJhdG9ybmFtZXtzaH1faihcXG1hdGhjYWx7RX0pIl0sWzEsMSwiXFxtYXRoY2Fse0V9Il0sWzAsMV0sWzEsMiwiIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFswLDIsImYiLDJdXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.1.
:::

::: theorem Comonads
If $G$ is a comonad on a topos $\mathcal{E}$ whose functor preserves finite limits, then the category of $G$-coalgebras is a topos, and the cofree functor is the direct image of a surjection $\mathcal{E} \to \mathcal{E}_G$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.1.
:::

::: theorem Artin glueing
Let $T : \mathcal{E} \to \mathcal{F}$ be a left exact functor between toposes. Then the category of triples $(E, F, F \to T E)$ is a topos.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.2.
:::

::: exercise
Prove it.

Which topos do you get from the identity of $\mathbf{Set}$?
:::

::: definition Point of a topos
A **point** of a topos $\mathcal{E}$ is a geometric morphism $\mathbf{Set} \to \mathcal{E}$. The set $p^*(A)$ is the *stalk* of $A$ at $p$. A topos **has enough points** if the functors $p^*$ together reflect isomorphisms.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §7.1.
:::

::: example Points of a presheaf topos
The points of $[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$ are the flat functors $\mathcal{C} \to \mathbf{Set}$. If $\mathcal{C}$ has finite limits these are the left exact ones.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B3.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.3.
:::

::: theorem Diaconescu's theorem
For a small category $\mathcal{C}$ and a Grothendieck topos $\mathcal{E}$, geometric morphisms $\mathcal{E} \to [\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$ correspond to flat functors $\mathcal{C} \to \mathcal{E}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B3.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.3.
:::

::: exercise
Prove it.

Given the flat functor, find the inverse image as a tensor product.
:::

::: definition Bounded morphism
A geometric morphism $p : \mathcal{E} \to \mathcal{S}$ is **bounded** if there is an object $G$ of $\mathcal{E}$ such that every object of $\mathcal{E}$ is a quotient of a subobject of some $p^*(I) \times G$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B3.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.4.
:::

::: theorem Giraud's theorem over a base
$p : \mathcal{E} \to \mathcal{S}$ is bounded if and only if $\mathcal{E}$ is equivalent over $\mathcal{S}$ to the topos of sheaves on a site internal to $\mathcal{S}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B3.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §4.4.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Topologies in a topos](#/read/reference/topos-13-local-operators). Next: [Logic in a topos](#/read/reference/topos-15-logic).
