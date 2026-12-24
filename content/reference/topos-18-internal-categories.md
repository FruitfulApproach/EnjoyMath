---
title: Internal categories and fibrations
topic: Topos theory
summary: Categories inside a category, and categories that vary over a base.
tags: internal categories, topos theory
---

::: definition Internal category
Let $\mathcal{S}$ have finite limits. An **internal category** $\mathbb{C}$ in $\mathcal{S}$ consists of objects $C_0$ and $C_1$ with arrows $d_0, d_1 : C_1 \to C_0$ (source and target), $i : C_0 \to C_1$ and $m : C_1 \times_{C_0} C_1 \to C_1$ that satisfy the associative and unit laws.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.1.
:::

::: example Small categories
An internal category in $\mathbf{Set}$ is a small category. An internal category with $C_0 = 1$ is an internal monoid. A partial order internal to $\mathcal{S}$ is an internal category for which $(d_0, d_1)$ is a monomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.1.
:::

::: definition Internal functor
An **internal functor** $\mathbb{C} \to \mathbb{D}$ is a pair $f_0 : C_0 \to D_0$, $f_1 : C_1 \to D_1$ that commutes with $d_0$, $d_1$, $i$ and $m$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.1.
:::

::: definition Internal diagram
An **internal diagram** on $\mathbb{C}$ is an object $F \to C_0$ of $\mathcal{S}/C_0$ with an action $F \times_{C_0} C_1 \to F$ over $d_1$ that is associative and unital. For small categories it is a functor to sets.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.1.
:::

::: theorem Diagrams form a topos
If $\mathcal{E}$ is a topos and $\mathbb{C}$ an internal category in it, then the internal diagrams on $\mathbb{C}$ form a topos $\mathcal{E}^{\mathbb{C}}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.3.
:::

::: exercise
Prove it.

Write $\mathcal{E}^{\mathbb{C}}$ as algebras for a monad on $\mathcal{E}/C_0$ that has a right adjoint.
:::

::: proposition Internal limits and colimits
The functor $\mathcal{E} \to \mathcal{E}^{\mathbb{C}}$ that sends an object to the constant diagram has adjoints on both sides. The left adjoint sends $F$ to the coequalizer of its action and the projection $F \times_{C_0} C_1 \to F$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.3; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.2.
:::

::: definition Filtered internal category
An internal category in a topos is **filtered** if internally it has an object, any two objects have arrows to a common one, and any two parallel arrows are made equal by some arrow.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.5.
:::

::: theorem Filtered colimits commute with finite limits
In a topos, the colimit functor $\mathcal{E}^{\mathbb{C}} \to \mathcal{E}$ preserves finite limits if and only if $\mathbb{C}$ is filtered.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B2.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §2.5.
:::

::: definition Cartesian arrow
Let $p : \mathcal{F} \to \mathcal{S}$ be a functor. An arrow $f : Y \to X$ of $\mathcal{F}$ is **cartesian** if for all $g : Z \to X$ and $w : pZ \to pY$ with $p(f) \circ w = p(g)$ there is exactly one $h : Z \to Y$ with $f \circ h = g$ and $p(h) = w$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B1.3.
:::

::: definition Fibration
$p : \mathcal{F} \to \mathcal{S}$ is a **fibration** if for every $X$ in $\mathcal{F}$ and $u : J \to p(X)$ there is a cartesian arrow $f : Y \to X$ with $p(f) = u$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B1.3.
:::

::: example The codomain fibration
If $\mathcal{S}$ has pullbacks, then the functor $\mathcal{S}^{\to} \to \mathcal{S}$ that sends an arrow to its codomain is a fibration, and its cartesian arrows are the pullback squares.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B1.3.
:::

::: definition Indexed category
An **$\mathcal{S}$-indexed category** $\mathbb{A}$ assigns to each object $I$ of $\mathcal{S}$ a category $\mathcal{A}^I$ and to each $u : J \to I$ a functor $u^* : \mathcal{A}^I \to \mathcal{A}^J$, with coherent isomorphisms $(u \circ v)^* \cong v^* \circ u^*$ and $1^* \cong 1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B1.2.
:::

::: theorem Indexed categories are cloven fibrations
$\mathcal{S}$-indexed categories correspond to fibrations over $\mathcal{S}$ with a chosen cartesian arrow for each $u$ and $X$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §B1.3.
:::

::: definition Allegory
An **allegory** is a category enriched in posets with binary meets of parallel arrows and an involution $r \mapsto r^{\circ}$ that reverses arrows and preserves order, such that the *modular law* $s r \cap t \le s\,(r \cap s^{\circ} t)$ holds.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A3.2.
:::

::: theorem Regular categories and allegories
The relations of a regular category form an allegory, and the category can be recovered from it as the maps: the arrows $f$ with $1 \le f^{\circ} f$ and $f f^{\circ} \le 1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §§A3.2 and A3.1.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Finite objects](#/read/reference/topos-17-finiteness).
