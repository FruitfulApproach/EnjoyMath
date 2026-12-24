---
title: Chain complexes
topic: Homological algebra
summary: Complexes, homology, homotopies and the long exact sequence.
tags: chain complexes, homology, homological algebra
---

::: remark Setting
$\mathcal{A}$ is an abelian category throughout. For the lemmas about a single diagram see the [diagram rules](#/tags/homological-algebra).
:::

::: definition Chain complex
A **chain complex** $C_\bullet$ in $\mathcal{A}$ is a family of objects $C_n$, $n \in \mathbb{Z}$, with *differentials* $d_n : C_n \to C_{n-1}$ such that $d_{n} \circ d_{n+1} = 0$. A **chain map** $f : C_\bullet \to D_\bullet$ is a family $f_n : C_n \to D_n$ with $d_n \circ f_n = f_{n-1} \circ d_n$.

<!-- https://q.uiver.app/#q=WzAsNixbMCwwLCJDX3tuKzF9Il0sWzEsMCwiQ19uIl0sWzIsMCwiQ197bi0xfSJdLFswLDEsIkRfe24rMX0iXSxbMSwxLCJEX24iXSxbMiwxLCJEX3tuLTF9Il0sWzAsMSwiZF97bisxfSIsMF0sWzEsMiwiZF9uIiwwXSxbMyw0LCJkX3tuKzF9IiwyXSxbNCw1LCJkX24iLDJdLFswLDMsImZfe24rMX0iLDJdLFsxLDQsImZfbiIsMF0sWzIsNSwiZl97bi0xfSIsMF1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNixbMCwwLCJDX3tuKzF9Il0sWzEsMCwiQ19uIl0sWzIsMCwiQ197bi0xfSJdLFswLDEsIkRfe24rMX0iXSxbMSwxLCJEX24iXSxbMiwxLCJEX3tuLTF9Il0sWzAsMSwiZF97bisxfSIsMF0sWzEsMiwiZF9uIiwwXSxbMyw0LCJkX3tuKzF9IiwyXSxbNCw1LCJkX24iLDJdLFswLDMsImZfe24rMX0iLDJdLFsxLDQsImZfbiIsMF0sWzIsNSwiZl97bi0xfSIsMF1d&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: definition Cycles, boundaries, homology
For a chain complex, the **cycles** are $Z_n = \ker d_n$, the **boundaries** are $B_n = \operatorname{im} d_{n+1}$, and the **homology** is $H_n(C) = Z_n / B_n$. The complex is **exact** if $H_n(C) = 0$ for all $n$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: proposition Homology is a functor
A chain map $f$ induces arrows $H_n(f) : H_n(C) \to H_n(D)$, with $H_n(g \circ f) = H_n(g) \circ H_n(f)$ and $H_n(1) = 1$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: exercise
Prove it.

See [A chain map acts on homology](#/rules/a-chain-map-acts-on-homology).
:::

::: definition Quasi-isomorphism
A chain map $f$ is a **quasi-isomorphism** if every $H_n(f)$ is an isomorphism.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: proposition Exact complexes
For a chain complex $C$ these are equivalent: $C$ is exact; the map $0 \to C$ is a quasi-isomorphism; $C$ is *acyclic*, that is, $H_n(C) = 0$ for all $n$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: proposition Complexes form an abelian category
The chain complexes in $\mathcal{A}$ form an abelian category $\mathbf{Ch}(\mathcal{A})$, in which kernels, cokernels and exactness are found degree by degree.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.2.
:::

::: definition Shift
The **shift** $C[p]$ is the complex with $C[p]_n = C_{n+p}$ and differential $(-1)^p d$. So $H_n(C[p]) = H_{n+p}(C)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.2.
:::

::: theorem Long exact sequence
Let $0 \to A \to B \to C \to 0$ be a short exact sequence of chain complexes. Then there are arrows $\partial : H_n(C) \to H_{n-1}(A)$ such that this sequence is exact:

$$\cdots \to H_{n+1}(C) \xrightarrow{\partial} H_n(A) \to H_n(B) \to H_n(C) \xrightarrow{\partial} H_{n-1}(A) \to \cdots$$

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.3; Stacks Project, [Lemma 12.13.6](https://stacks.math.columbia.edu/tag/0111).
:::

::: exercise
Prove it.

Apply the [Snake lemma](#/rules/snake-lemma) to the rows $A_n / B_n(A) \to B_n / B_n(B) \to C_n / B_n(C) \to 0$ and $0 \to Z_{n-1}(A) \to Z_{n-1}(B) \to Z_{n-1}(C)$.
:::

::: proposition Naturality of the long exact sequence
A map of short exact sequences of complexes induces a map of long exact sequences. In particular the squares with $\partial$ commute.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.3.
:::

::: corollary Two out of three
In a short exact sequence of complexes, if two of the complexes are exact, so is the third.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.3.
:::

::: corollary Two quasi-isomorphisms make a third
In a map of short exact sequences of complexes, if two of the three chain maps are quasi-isomorphisms, so is the third.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.3.
:::

::: exercise
Prove it.

Use the [Five lemma](#/rules/five-lemma).
:::

::: definition Chain homotopy
A **chain homotopy** from $f$ to $g : C \to D$ is a family $s_n : C_n \to D_{n+1}$ with $f_n - g_n = d_{n+1} \circ s_n + s_{n-1} \circ d_n$. If there is one, $f$ and $g$ are **homotopic**, $f \simeq g$. If $f \simeq 0$, then $f$ is **null homotopic**.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4; Stacks Project, [§12.13](https://stacks.math.columbia.edu/tag/010V).
:::

::: proposition Homotopy is compatible with composition
Homotopy is an equivalence relation on chain maps $C \to D$, and $f \simeq g$ implies $k \circ f \circ h \simeq k \circ g \circ h$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4; Stacks Project, [Lemma 12.13.1](https://stacks.math.columbia.edu/tag/010W).
:::

::: proposition Homotopic maps agree on homology
If $f \simeq g$ then $H_n(f) = H_n(g)$ for all $n$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4; Stacks Project, [Lemma 12.13.5](https://stacks.math.columbia.edu/tag/0110).
:::

::: definition Homotopy equivalence
A chain map $f : C \to D$ is a **homotopy equivalence** if there is $g : D \to C$ with $g \circ f \simeq 1_C$ and $f \circ g \simeq 1_D$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4; Stacks Project, [Definition 12.13.2](https://stacks.math.columbia.edu/tag/010X).
:::

::: corollary Homotopy equivalences are quasi-isomorphisms
Every chain homotopy equivalence is a quasi-isomorphism.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4; Stacks Project, [Lemma 12.13.5](https://stacks.math.columbia.edu/tag/0110).
:::

::: exercise
Prove it.

Find a quasi-isomorphism that is not a homotopy equivalence.
:::

::: proposition Contractible complexes
$1_C$ is null homotopic if and only if $C$ is exact and every sequence $0 \to Z_n \to C_n \to Z_{n-1} \to 0$ splits.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.4.
:::

::: definition Mapping cone
The **mapping cone** of $f : B \to C$ is the complex with $\operatorname{cone}(f)_n = B_{n-1} \oplus C_n$ and $d(b, c) = (-d b,\, d c - f b)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.5.
:::

::: proposition The cone of a chain map
There is a short exact sequence $0 \to C \to \operatorname{cone}(f) \to B[-1] \to 0$, and the arrow $\partial$ of its long exact sequence is $H_n(f)$, up to sign.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.5.
:::

::: corollary Quasi-isomorphisms and cones
$f$ is a quasi-isomorphism if and only if $\operatorname{cone}(f)$ is exact.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.5.
:::

::: proposition Euler characteristic
For a bounded complex of finite-dimensional vector spaces, $\sum_n (-1)^n \dim C_n = \sum_n (-1)^n \dim H_n(C)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.1.
:::

::: definition Exact functor
An additive functor $F$ between abelian categories is **left exact** if $0 \to A \to B \to C$ exact implies $0 \to FA \to FB \to FC$ exact, **right exact** in the dual case, and **exact** if it is both.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.6.
:::

::: proposition Exact functors commute with homology
If $F$ is exact, then $H_n(FC) \cong F(H_n(C))$ for every chain complex $C$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.6.
:::

::: theorem Freyd–Mitchell embedding
Every small abelian category has a full, faithful and exact functor to the category of modules over some ring.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §1.6.
:::

::: exercise
Prove it.

Explain why it allows diagram chases with elements in any abelian category.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Next: [Projectives, injectives and resolutions](#/read/reference/homology-02-resolutions).
