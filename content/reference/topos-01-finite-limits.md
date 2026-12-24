---
title: Finite limits
topic: Topos theory
summary: Terminal objects, products, equalizers and pullbacks: the limits every topos has.
tags: finite limits, topos theory
---

::: remark Why finite limits
Topos theory starts from categories with finite limits, which the *Elephant* calls *cartesian categories*. This page collects what is needed about them. $\mathcal{C}$ is a category throughout.
:::

::: definition Terminal object
An object $1$ is **terminal** if every object $X$ has exactly one arrow $X \to 1$. An arrow $1 \to X$ is called a **global element**, or a *point*, of $X$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Terminal objects are unique
Between two terminal objects there is exactly one arrow, and it is an isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: exercise
Prove it.

How many arrows are there from a terminal object to itself?
:::

::: definition Generalized element
A **generalized element** of $X$, *defined at stage* $T$, is an arrow $x : T \to X$. An arrow $f : X \to Y$ sends it to $f \circ x$, and for $s : S \to T$ the arrow $x \circ s$ is the same element at the *later stage* $S$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Generalized elements suffice
Two arrows $f, g : X \to Y$ are equal if and only if $f \circ x = g \circ x$ for every generalized element $x$ of $X$. The arrow $f$ is a monomorphism if and only if it is injective on generalized elements at every stage.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: exercise
Prove it.

Which generalized element of $X$ decides the first question alone?
:::

::: definition Binary product
A **product** of $A$ and $B$ is an object $A \times B$ with arrows $p : A \times B \to A$ and $q : A \times B \to B$ such that for all $f : T \to A$ and $g : T \to B$ there is exactly one arrow $(f, g) : T \to A \times B$ with $p \circ (f, g) = f$ and $q \circ (f, g) = g$.

<!-- https://q.uiver.app/#q=WzAsNCxbMSwwLCJUIl0sWzAsMSwiQSJdLFsxLDEsIkFcXHRpbWVzIEIiXSxbMiwxLCJCIl0sWzAsMSwiZiIsMl0sWzAsMywiZyIsMF0sWzAsMiwiKGYsZykiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMiwxLCJwIiwwXSxbMiwzLCJxIiwyXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMSwwLCJUIl0sWzAsMSwiQSJdLFsxLDEsIkFcXHRpbWVzIEIiXSxbMiwxLCJCIl0sWzAsMSwiZiIsMl0sWzAsMywiZyIsMF0sWzAsMiwiKGYsZykiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XSxbMiwxLCJwIiwwXSxbMiwzLCJxIiwyXV0=&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Products are associative and commutative
There are canonical isomorphisms $A \times B \cong B \times A$, $(A \times B) \times C \cong A \times (B \times C)$ and $A \times 1 \cong A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: exercise
Prove it.

Describe each isomorphism on generalized elements.
:::

::: definition Equalizer
An **equalizer** of $f, g : A \to B$ is an arrow $e : E \to A$ with $f \circ e = g \circ e$ through which every $t : T \to A$ with $f \circ t = g \circ t$ factors uniquely.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Equalizers are monomorphisms
Every equalizer is a monomorphism. A monomorphism that is an equalizer is called **regular**.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: exercise
Prove it.

Suppose $e \circ u = e \circ v$. Of what is this common composite a factorization?
:::

::: proposition A regular monomorphism that is epic
If an equalizer is an epimorphism, then it is an isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: exercise
Prove it.

If $e$ equalizes $f$ and $g$ and is epic, compare $f$ and $g$.
:::

::: definition Pullback
A commutative square is a **pullback** of $f : A \to C$ and $g : B \to C$ if for all $x : T \to A$ and $y : T \to B$ with $f \circ x = g \circ y$ there is exactly one $u : T \to P$ with $p \circ u = x$ and $q \circ u = y$. In sets, $P$ consists of the pairs $(a, b)$ with $f(a) = g(b)$.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJQIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJDIl0sWzAsMSwicSIsMF0sWzAsMiwicCIsMl0sWzEsMywiZyIsMF0sWzIsMywiZiIsMl0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJQIl0sWzEsMCwiQiJdLFswLDEsIkEiXSxbMSwxLCJDIl0sWzAsMSwicSIsMF0sWzAsMiwicCIsMl0sWzEsMywiZyIsMF0sWzIsMywiZiIsMl0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Pasting pullbacks
Let two commutative squares share a side, and let the right one be a pullback. Then the outer rectangle is a pullback if and only if the left square is.

<!-- https://q.uiver.app/#q=WzAsNixbMCwwLCJYIl0sWzEsMCwiWSJdLFsyLDAsIloiXSxbMCwxLCJBIl0sWzEsMSwiQiJdLFsyLDEsIkMiXSxbMCwxXSxbMSwyXSxbMyw0XSxbNCw1XSxbMCwzXSxbMSw0XSxbMiw1XSxbMSw1LCIiLDAseyJzdHlsZSI6eyJuYW1lIjoiY29ybmVyIn19XV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNixbMCwwLCJYIl0sWzEsMCwiWSJdLFsyLDAsIloiXSxbMCwxLCJBIl0sWzEsMSwiQiJdLFsyLDEsIkMiXSxbMCwxXSxbMSwyXSxbMyw0XSxbNCw1XSxbMCwzXSxbMSw0XSxbMiw1XSxbMSw1LCIiLDAseyJzdHlsZSI6eyJuYW1lIjoiY29ybmVyIn19XV0=&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: exercise
Prove it.

Chase a pair of generalized elements through both squares.

Find squares whose left part and outer rectangle are pullbacks while the right square is not.
:::

::: proposition Monomorphisms are stable under pullback
In a pullback square, if $g : B \to C$ is a monomorphism then so is $p : P \to A$. If $g$ is an isomorphism, so is $p$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: exercise
Prove it.

Test $p$ on generalized elements.
:::

::: proposition Monomorphisms by pullback
An arrow $m : A \to B$ is a monomorphism if and only if the square with sides $1_A, 1_A, m, m$ is a pullback. Hence a functor that preserves pullbacks preserves monomorphisms.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQSJdLFswLDEsIkEiXSxbMSwxLCJCIl0sWzAsMSwiMV9BIiwwXSxbMCwyLCIxX0EiLDJdLFsxLDMsIm0iLDBdLFsyLDMsIm0iLDJdLFswLDMsIiIsMCx7InN0eWxlIjp7Im5hbWUiOiJjb3JuZXIifX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJBIl0sWzEsMCwiQSJdLFswLDEsIkEiXSxbMSwxLCJCIl0sWzAsMSwiMV9BIiwwXSxbMCwyLCIxX0EiLDJdLFsxLDMsIm0iLDBdLFsyLDMsIm0iLDJdLFswLDMsIiIsMCx7InN0eWxlIjp7Im5hbWUiOiJjb3JuZXIifX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: theorem Constructing finite limits
For a category $\mathcal{C}$ these are equivalent:
1. $\mathcal{C}$ has all finite limits;
2. $\mathcal{C}$ has finite products and equalizers;
3. $\mathcal{C}$ has a terminal object and pullbacks.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: exercise
Prove it.

Write a finite limit as the equalizer of two arrows between finite products.

Obtain products and equalizers from pullbacks and $1$.
:::

::: definition Left exact functor
A functor between categories with finite limits is **left exact**, or *cartesian*, if it preserves finite limits.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Testing left exactness
A functor between categories with finite limits is left exact if and only if it preserves the terminal object and pullbacks. Every functor with a left adjoint is left exact.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: definition Slice category
For an object $B$, the **slice** $\mathcal{C}/B$ has as objects the arrows $X \to B$ and as arrows the commuting triangles over $B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.1.
:::

::: proposition Limits in a slice
If $\mathcal{C}$ has pullbacks, then $\mathcal{C}/B$ has finite limits: its terminal object is $1_B$, and the product of $X \to B$ and $Y \to B$ is the pullback $X \times_B Y$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2.
:::

::: definition Pullback functor
For $f : A \to B$ in a category with pullbacks, $f^* : \mathcal{C}/B \to \mathcal{C}/A$ sends $Y \to B$ to its pullback along $f$, and $\Sigma_f : \mathcal{C}/A \to \mathcal{C}/B$ sends $X \to A$ to the composite $X \to A \to B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: proposition Composition is left adjoint to pullback
$\Sigma_f \dashv f^*$. In particular $f^*$ preserves all limits that exist.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.4.
:::

::: exercise
Prove it.

What is an arrow $\Sigma_f(X) \to Y$ over $B$?
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Next: [Subobjects and images](#/read/reference/topos-02-images).
