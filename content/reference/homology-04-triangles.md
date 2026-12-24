---
title: Triangulated and derived categories
topic: Homological algebra
summary: Keeping the complexes and forgetting the homotopies.
tags: triangulated categories, homological algebra
---

::: definition Homotopy category
The **homotopy category** $\mathbf{K}(\mathcal{A})$ has the chain complexes as objects and homotopy classes of chain maps as arrows. Homology is a functor on $\mathbf{K}(\mathcal{A})$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.1.
:::

::: definition Triangle
Let $T$ be an automorphism of an additive category. A **triangle** is a sequence $A \xrightarrow{u} B \xrightarrow{v} C \xrightarrow{w} TA$. A map of triangles is a commuting diagram with $f$, $g$, $h$ and $Tf$ as its columns.

<!-- https://q.uiver.app/#q=WzAsOCxbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMywwLCJUQSJdLFswLDEsIkEnIl0sWzEsMSwiQiciXSxbMiwxLCJDJyJdLFszLDEsIlRBJyJdLFswLDEsInUiLDBdLFsxLDIsInYiLDBdLFsyLDMsInciLDBdLFs0LDUsInUnIiwyXSxbNSw2LCJ2JyIsMl0sWzYsNywidyciLDJdLFswLDQsImYiLDJdLFsxLDUsImciLDBdLFsyLDYsImgiLDBdLFszLDcsIlRmIiwwXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsOCxbMCwwLCJBIl0sWzEsMCwiQiJdLFsyLDAsIkMiXSxbMywwLCJUQSJdLFswLDEsIkEnIl0sWzEsMSwiQiciXSxbMiwxLCJDJyJdLFszLDEsIlRBJyJdLFswLDEsInUiLDBdLFsxLDIsInYiLDBdLFsyLDMsInciLDBdLFs0LDUsInUnIiwyXSxbNSw2LCJ2JyIsMl0sWzYsNywidyciLDJdLFswLDQsImYiLDJdLFsxLDUsImciLDBdLFsyLDYsImgiLDBdLFszLDcsIlRmIiwwXV0=&embed" width="680" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: definition Triangulated category
An additive category with $T$ is **triangulated** if it has a class of *exact* triangles, closed under isomorphism, such that
1. $A \xrightarrow{1} A \to 0 \to TA$ is exact, and every $u : A \to B$ is part of an exact triangle;
2. if $(u, v, w)$ is exact, so are $(v, w, -Tu)$ and $(-T^{-1}w, u, v)$;
3. a commuting square on $u$ and $u'$ extends to a map of exact triangles;
4. the *octahedral axiom* relates the triangles on $u$, $v$ and $v \circ u$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: theorem The homotopy category is triangulated
$\mathbf{K}(\mathcal{A})$ is triangulated, with the triangles isomorphic to $B \xrightarrow{f} C \to \operatorname{cone}(f) \to B[-1]$ as the exact ones.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: proposition Two arrows of a triangle compose to zero
In an exact triangle, $v \circ u = 0$, $w \circ v = 0$ and $Tu \circ w = 0$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: exercise
Prove it.

Compare with the triangle on $1_A$.
:::

::: proposition Triangles give long exact sequences
For an exact triangle and any object $X$, the sequence $\cdots \to \operatorname{Hom}(X, A) \to \operatorname{Hom}(X, B) \to \operatorname{Hom}(X, C) \to \operatorname{Hom}(X, TA) \to \cdots$ is exact.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: proposition Five lemma for triangles
In a map of exact triangles, if $f$ and $g$ are isomorphisms, so is $h$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: exercise
Prove it.

Apply $\operatorname{Hom}(X, -)$ and the [Five lemma](#/rules/five-lemma), then use the Yoneda lemma.
:::

::: definition Homological functor
An additive functor $H$ from a triangulated category to an abelian one is **homological** if every exact triangle gives an exact sequence $H(A) \to H(B) \to H(C)$, and so a long exact sequence with $H_n = H \circ T^{-n}$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.2.
:::

::: definition Multiplicative system
A class $S$ of arrows is a **multiplicative system** if it contains the identities, is closed under composition, satisfies the *Ore condition* (an arrow and an arrow of $S$ with the same target complete to a commuting square with an arrow of $S$ opposite the one in $S$, and dually), and cancels: $s \circ f = s \circ g$ for some $s \in S$ if and only if $f \circ t = g \circ t$ for some $t \in S$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.3.
:::

::: theorem Calculus of fractions
If $S$ is a multiplicative system, and set-theoretic conditions are met, the localization $S^{-1}\mathcal{C}$ exists, and its arrows $X \to Y$ are classes of fractions $X \xleftarrow{s} X' \xrightarrow{f} Y$ with $s \in S$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.3.
:::

::: definition Derived category
The **derived category** $\mathbf{D}(\mathcal{A})$ is the localization of $\mathbf{K}(\mathcal{A})$ at the quasi-isomorphisms. It is triangulated when it exists.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.4.
:::

::: proposition Ext in the derived category
If $\mathcal{A}$ has enough injectives, then $\operatorname{Ext}^n(A, B)$ is the group of arrows in $\mathbf{D}(\mathcal{A})$ from $A$ to $B$ shifted by $n$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §10.7.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Derived functors, Tor and Ext](#/read/reference/homology-03-derived-functors). Next: [Spectral sequences and groups](#/read/reference/homology-05-spectral-sequences).
