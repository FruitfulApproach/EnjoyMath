---
title: Natural number objects
topic: Topos theory
summary: Recursion, and Peano's axioms, inside a category.
tags: natural numbers, topos theory
---

::: definition Natural number object
In a category with finite products, a **natural number object** is an object $N$ with arrows $0 : 1 \to N$ and $s : N \to N$ such that for all $a : 1 \to A$ and $t : A \to A$ there is exactly one $f : N \to A$ with $f \circ 0 = a$ and $f \circ s = t \circ f$.

<!-- https://q.uiver.app/#q=WzAsNSxbMCwwLCIxIl0sWzEsMCwiTiJdLFsyLDAsIk4iXSxbMSwxLCJBIl0sWzIsMSwiQSJdLFswLDEsIjAiLDBdLFsxLDIsInMiLDBdLFswLDMsImEiLDJdLFszLDQsInQiLDJdLFsxLDMsImYiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMiw0LCJmIiwwLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNSxbMCwwLCIxIl0sWzEsMCwiTiJdLFsyLDAsIk4iXSxbMSwxLCJBIl0sWzIsMSwiQSJdLFswLDEsIjAiLDBdLFsxLDIsInMiLDBdLFswLDMsImEiLDJdLFszLDQsInQiLDJdLFsxLDMsImYiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMiw0LCJmIiwwLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV1d&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: proposition Uniqueness of the natural numbers
Two natural number objects in the same category are isomorphic by exactly one isomorphism that commutes with $0$ and $s$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: proposition Recursion with parameters
In a cartesian closed category with a natural number object, for all $g : B \to A$ and $h : A \to A$ there is exactly one $f : B \times N \to A$ with $f(b, 0) = g(b)$ and $f(b, s(n)) = h(f(b, n))$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: exercise
Prove it.

Use the exponential $A^B$.
:::

::: proposition Primitive recursion
In a cartesian closed category with a natural number object, for all $a : 1 \to A$ and $h : A \times N \to A$ there is exactly one $f : N \to A$ with $f(0) = a$ and $f(s(n)) = h(f(n), n)$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: exercise
Prove it.

Define $(f, 1_N) : N \to A \times N$ by plain recursion.
:::

::: definition Addition and multiplication
Recursion with parameters defines arrows $+, \cdot : N \times N \to N$ with $m + 0 = m$, $m + s(n) = s(m + n)$, $m \cdot 0 = 0$ and $m \cdot s(n) = m \cdot n + m$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: proposition Arithmetic
With these arrows a natural number object in a cartesian closed category is an internal commutative semiring.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: proposition Peano's axioms
In a topos with a natural number object, $s$ is a monomorphism, $0$ and $s$ are disjoint, and a subobject of $N$ that contains $0$ and is closed under $s$ is all of $N$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: theorem Freyd's characterization
In a topos, $(N, 0, s)$ is a natural number object if and only if $(0, s) : 1 + N \to N$ is an isomorphism and $N \to 1$ is the coequalizer of $s$ and $1_N$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §§A2.5 and D5.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: proposition The natural numbers are decidable
In a topos the object $N$ is decidable: its diagonal is a complemented subobject of $N \times N$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.1.
:::

::: example Where to find natural numbers
Every topos of sheaves on a site has a natural number object, the sheaf associated to the constant presheaf $\mathbb{N}$. The topos of finite sets has none.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.5.
:::

::: proposition Natural numbers and free monoids
A topos with a natural number object has free monoids. The free monoid on $A$ is the coproduct of the $A^n$, indexed internally over $N$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.4.
:::

::: definition Finite cardinal
In a topos with natural number object $N$, the **finite cardinal** $[p]$ of $p : 1 \to N$ is the subobject of $N$ of the $n$ with $n < p$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §6.2.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Equivalence relations and partial maps](#/read/reference/topos-08-equivalence-relations). Next: [Frames and locales](#/read/reference/topos-10-frames-and-locales).
