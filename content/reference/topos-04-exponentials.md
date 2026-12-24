---
title: Exponentials
topic: Topos theory
summary: Objects of arrows, and categories that have them.
tags: exponentials, topos theory
---

::: definition Exponential
Let $\mathcal{C}$ have finite products. An **exponential** of $B$ by $A$ is an object $B^A$ with an arrow $\mathrm{ev} : B^A \times A \to B$ such that every $f : X \times A \to B$ is $\mathrm{ev} \circ (\bar{f} \times 1_A)$ for exactly one $\bar{f} : X \to B^A$. The arrow $\bar f$ is the **transpose** of $f$.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJYXFx0aW1lcyBBIl0sWzAsMSwiQl5BXFx0aW1lcyBBIl0sWzEsMSwiQiJdLFswLDEsIlxcYmFyIGZcXHRpbWVzIDFfQSIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dLFswLDIsImYiLDBdLFsxLDIsIlxcbWF0aHJte2V2fSIsMl1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJYXFx0aW1lcyBBIl0sWzAsMSwiQl5BXFx0aW1lcyBBIl0sWzEsMSwiQiJdLFswLDEsIlxcYmFyIGZcXHRpbWVzIDFfQSIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dLFswLDIsImYiLDBdLFsxLDIsIlxcbWF0aHJte2V2fSIsMl1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: definition Cartesian closed category
A category with finite products is **cartesian closed** if every $B^A$ exists. Equivalently, every functor $(-) \times A$ has a right adjoint.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: example Three cartesian closed categories
In $\mathbf{Set}$, $B^A$ is the set of functions $A \to B$. In a Heyting algebra it is the implication $a \Rightarrow b$. In $\mathbf{Cat}$ it is the category of functors.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: exercise
Why is the category of abelian groups not cartesian closed?
:::

::: proposition Laws of exponents
In a cartesian closed category $A^1 \cong A$, $1^A \cong 1$, $(B \times C)^A \cong B^A \times C^A$ and $C^{A \times B} \cong (C^A)^B$. If coproducts exist, $C^{A + B} \cong C^A \times C^B$ and $C^0 \cong 1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: proposition Products distribute over coproducts
In a cartesian closed category, $A \times (-)$ preserves all colimits that exist. In particular $A \times (B + C) \cong (A \times B) + (A \times C)$ and $A \times 0 \cong 0$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: proposition The initial object is strict
In a cartesian closed category with an initial object, the initial object is strict.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: exercise
Prove it.

Given $A \to 0$, show that $A$ is a retract of $A \times 0$.
:::

::: proposition Names of arrows
The global elements $1 \to B^A$ correspond to the arrows $A \to B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: proposition Composition as an arrow
In a cartesian closed category there is an arrow $C^B \times B^A \to C^A$ that composes names of arrows. It is associative and unital.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: exercise
Prove it.

Find it as the transpose of a composite of evaluations.
:::

::: theorem Lawvere's fixed point theorem
Let $\mathcal{C}$ be cartesian closed, and suppose some $g : A \to B^A$ is *point-surjective*: every $1 \to B^A$ factors through $g$. Then every $t : B \to B$ has a fixed point $b : 1 \to B$ with $t \circ b = b$.

*See* [nLab, Lawvere's fixed point theorem](https://ncatlab.org/nlab/show/Lawvere%27s+fixed+point+theorem).
:::

::: exercise
Prove it.

Apply $t$ along the diagonal of $A$.

Deduce Cantor's theorem from it.
:::

::: definition Locally cartesian closed category
A category with finite limits is **locally cartesian closed** if every slice $\mathcal{C}/B$ is cartesian closed.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: theorem Dependent products
A category $\mathcal{C}$ with finite limits is locally cartesian closed if and only if every pullback functor $f^* : \mathcal{C}/B \to \mathcal{C}/A$ has a right adjoint $\Pi_f$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: exercise
Prove it.

For sets, describe the fibre of $\Pi_f(X)$ over $b$.
:::

::: proposition Covers in a locally cartesian closed category
In a locally cartesian closed category, pullback functors preserve all colimits that exist. In particular epimorphisms and coequalizers are stable under pullback.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: definition Exponential ideal
A full reflective subcategory $\mathcal{D}$ of a cartesian closed category $\mathcal{C}$ is an **exponential ideal** if $D^C$ is in $\mathcal{D}$, up to isomorphism, for every $D$ in $\mathcal{D}$ and $C$ in $\mathcal{C}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: proposition Reflections that preserve products
A full reflective subcategory of a cartesian closed category is an exponential ideal if and only if the reflector preserves finite products.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.5.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Unions and coproducts](#/read/reference/topos-03-unions). Next: [The subobject classifier](#/read/reference/topos-05-subobject-classifier).
