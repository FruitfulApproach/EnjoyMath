---
title: Subobjects and images
topic: Topos theory
summary: Subobjects, covers and image factorizations in regular categories.
tags: subobjects, regular categories, topos theory
---

::: definition Subobject
A **subobject** of $A$ is an isomorphism class of monomorphisms into $A$, where $m : S \to A$ and $n : T \to A$ are isomorphic if $m = n \circ u$ for an isomorphism $u$. Write $S \le T$ if $m$ factors through $n$. The subobjects of $A$ form a partially ordered class $\operatorname{Sub}(A)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Intersections
If $\mathcal{C}$ has pullbacks, then any two subobjects of $A$ have a greatest lower bound $S \cap T$, namely their pullback. The greatest subobject is $1_A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: proposition Inverse images
Pullback along $f : A \to B$ induces an order-preserving map $f^* : \operatorname{Sub}(B) \to \operatorname{Sub}(A)$ that preserves finite intersections, and $(g \circ f)^* = f^* \circ g^*$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: definition Cover
An arrow is a **cover** if it does not factor through any proper subobject of its codomain. Covers are also called *extremal* epimorphisms.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: proposition Covers and isomorphisms
A cover that is a monomorphism is an isomorphism. In a category with equalizers, every cover is an epimorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: exercise
Prove it.

If $f \circ e = g \circ e$, through what does $e$ factor?
:::

::: definition Image
The **image** of $f : A \to B$ is the least subobject of $B$ through which $f$ factors, if there is one.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: definition Regular category
A category with finite limits is **regular** if every arrow has an image and covers are stable under pullback.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: proposition Image factorization
In a regular category every arrow factors as a cover followed by a monomorphism, uniquely up to a unique isomorphism, and the factorization is stable under pullback.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJBIl0sWzEsMCwiXFxvcGVyYXRvcm5hbWV7aW19IGYiXSxbMSwxLCJCIl0sWzAsMSwiZSIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFsxLDIsIm0iLDAseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMiwiZiIsMl1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJBIl0sWzEsMCwiXFxvcGVyYXRvcm5hbWV7aW19IGYiXSxbMSwxLCJCIl0sWzAsMSwiZSIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFsxLDIsIm0iLDAseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzAsMiwiZiIsMl1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.5.
:::

::: proposition Covers are orthogonal to monomorphisms
In a regular category, let $e$ be a cover and $m$ a monomorphism with $m \circ u = v \circ e$. Then there is exactly one $d$ with $d \circ e = u$ and $m \circ d = v$.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIlgiXSxbMSwxLCJZIl0sWzAsMSwiZSIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFswLDIsInUiLDJdLFsxLDMsInYiLDBdLFsyLDMsIm0iLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzEsMiwiZCIsMCx7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIlgiXSxbMSwxLCJZIl0sWzAsMSwiZSIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFswLDIsInUiLDJdLFsxLDMsInYiLDBdLFsyLDMsIm0iLDIseyJzdHlsZSI6eyJ0YWlsIjp7Im5hbWUiOiJtb25vIn19fV0sWzEsMiwiZCIsMCx7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: exercise
Prove it.

Pull $m$ back along $v$.
:::

::: proposition Covers compose
In a regular category, a composite of covers is a cover, and if $g \circ f$ is a cover then so is $g$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: definition Kernel pair
The **kernel pair** of $f : A \to B$ is the pullback of $f$ along itself, a pair of arrows $A \times_B A \rightrightarrows A$. In sets it consists of the pairs with $f(a) = f(a')$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Kernel pair of a monomorphism
An arrow is a monomorphism if and only if the two arrows of its kernel pair are equal.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: definition Regular epimorphism
An arrow is a **regular epimorphism** if it is the coequalizer of some pair of arrows.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: proposition A regular epimorphism is the coequalizer of its kernel pair
If $f$ is a regular epimorphism and has a kernel pair, then $f$ is the coequalizer of its kernel pair.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: theorem Covers are regular epimorphisms
In a regular category, the covers are exactly the regular epimorphisms.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: exercise
Prove it.

Show first that a regular epimorphism is a cover.

Given a cover $f : A \to B$ and $g : A \to C$ that agrees on the kernel pair, take the image of $(f, g) : A \to B \times C$ and show that its projection to $B$ is an isomorphism.
:::

::: proposition Direct images
In a regular category $f^* : \operatorname{Sub}(B) \to \operatorname{Sub}(A)$ has a left adjoint $\exists_f$, which sends $S \to A$ to the image of $S \to A \to B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: proposition Frobenius reciprocity
In a regular category, $\exists_f(S \cap f^* T) = \exists_f(S) \cap T$ for $S \le A$ and $T \le B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: exercise
Prove it.

In sets, check it on elements. Then use that images are stable under pullback.
:::

::: proposition Beck–Chevalley condition for images
For a pullback square with $f : A \to C$, $g : B \to C$ and projections $p : P \to A$, $q : P \to B$, one has $g^* \circ \exists_f = \exists_q \circ p^*$ on subobjects of $A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.3.
:::

::: definition Relation
A **relation** from $A$ to $B$ is a subobject of $A \times B$. In a regular category, relations $R$ from $A$ to $B$ and $S$ from $B$ to $C$ have a composite $S \circ R$: the image of $R \times_B S$ in $A \times C$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A3.1.
:::

::: theorem Relations compose associatively
In a regular category the composition of relations is associative, with the diagonals as identities.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A3.1.
:::

::: exercise
Prove it.

Where do you use that covers are stable under pullback?
:::

::: proposition Maps among the relations
Let $R^{\circ}$ be the opposite of a relation $R$ from $A$ to $B$. Then $R$ is the graph of an arrow $A \to B$ if and only if $\Delta_A \le R^{\circ} \circ R$ and $R \circ R^{\circ} \le \Delta_B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A3.1.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Finite limits](#/read/reference/topos-01-finite-limits). Next: [Unions and coproducts](#/read/reference/topos-03-unions).
