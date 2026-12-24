---
title: Elementary toposes
topic: Topos theory
summary: The definition, the main examples, and power objects.
tags: elementary toposes, topos theory
---

::: definition Topos
An **elementary topos** is a category with finite limits, exponentials and a subobject classifier.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: definition Power object
In a category with finite limits, a **power object** of $A$ is an object $PA$ with a relation $\in_A\ \le PA \times A$ such that every relation $R \le X \times A$ is the pullback of $\in_A$ along $r \times 1_A$ for exactly one $r : X \to PA$.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJSIl0sWzEsMCwiXFxpbl9BIl0sWzAsMSwiWFxcdGltZXMgQSJdLFsxLDEsIlBBXFx0aW1lcyBBIl0sWzAsMV0sWzAsMiwiIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsxLDMsIiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJyXFx0aW1lcyAxX0EiLDJdLFswLDMsIiIsMCx7InN0eWxlIjp7Im5hbWUiOiJjb3JuZXIifX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJSIl0sWzEsMCwiXFxpbl9BIl0sWzAsMSwiWFxcdGltZXMgQSJdLFsxLDEsIlBBXFx0aW1lcyBBIl0sWzAsMV0sWzAsMiwiIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsxLDMsIiIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJyXFx0aW1lcyAxX0EiLDJdLFswLDMsIiIsMCx7InN0eWxlIjp7Im5hbWUiOiJjb3JuZXIifX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: theorem Topos by power objects
A category with finite limits is a topos if and only if every object has a power object. In a topos $PA \cong \Omega^A$, and $\Omega \cong P1$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: exercise
Prove it.

For sets, find $B^A$ inside $P(A \times B)$.
:::

::: example Sets and finite sets
$\mathbf{Set}$ and the category of finite sets are toposes. So is the product of two toposes. The countable sets do not form a topos.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: theorem Presheaves
For a small category $\mathcal{C}$ the functors $\mathcal{C}^{\mathrm{op}} \to \mathbf{Set}$ form a topos $[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$. Limits are computed pointwise, $(G^F)(C)$ is the set of natural transformations $\mathcal{C}(-, C) \times F \to G$, and $\Omega(C)$ is the set of sieves on $C$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: exercise
Prove it.

Use the Yoneda lemma to guess both formulas.
:::

::: definition Sieve
A **sieve** on an object $C$ is a set $R$ of arrows into $C$ such that $f \in R$ implies $f \circ g \in R$ whenever the composite exists. Equivalently, it is a subfunctor of $\mathcal{C}(-, C)$. For $h : D \to C$, the sieve $h^*R$ consists of the $g$ with $h \circ g \in R$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §0.3.
:::

::: example Sets through time
For the ordered set $\mathbb{N}$, the functors $\mathbb{N} \to \mathbf{Set}$ are sets that change with time. A truth value at time $n$ is the moment from which on a statement holds: a number $m \ge n$, or never.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1.
:::

::: example Graphs
Directed graphs, with loops and multiple edges allowed, are the presheaves on the category $V \rightrightarrows E$. So they form a topos.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1.
:::

::: exercise
Compute $\Omega$. It has two vertices. How many edges?
:::

::: definition Singleton arrow
In a topos the **singleton arrow** $\{\}_A : A \to PA$ corresponds to the diagonal $A \to A \times A$. It is a monomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: exercise
If $\{\} \circ x = \{\} \circ y$, compare the graphs of $x$ and $y$.
:::

::: theorem The power object functor is monadic
In a topos $\mathcal{E}$ the contravariant power object functor $P : \mathcal{E}^{\mathrm{op}} \to \mathcal{E}$ has a left adjoint, namely $P^{\mathrm{op}}$, and is monadic.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.3.
:::

::: corollary Toposes have finite colimits
Every topos has finite colimits.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.3.
:::

::: exercise
Prove it.

A monadic functor creates limits. What are limits in $\mathcal{E}^{\mathrm{op}}$?
:::

::: proposition Beck–Chevalley for power objects
For a monomorphism $m : A \to B$ in a topos, direct image along $m$ defines $\exists m : PA \to PB$ with $Pm \circ \exists m = 1_{PA}$, and direct images commute with pullback in every pullback square whose parallel sides are monomorphisms.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.3.
:::

::: definition Logical functor
A functor between toposes is **logical** if it preserves finite limits, exponentials and the subobject classifier, up to isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: proposition Adjoints of logical functors
Logical functors preserve finite colimits. A logical functor has a left adjoint if and only if it has a right adjoint.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A2.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.3.
:::

::: definition Injective object
An object $I$ is **injective** if every arrow $S \to I$ extends along every monomorphism $S \to A$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: proposition Enough injectives
In a topos, $\Omega$ is injective, every $I^A$ with $I$ injective is injective, and every object $A$ embeds in the injective object $PA$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [The subobject classifier](#/read/reference/topos-05-subobject-classifier). Next: [The fundamental theorem](#/read/reference/topos-07-fundamental-theorem).
