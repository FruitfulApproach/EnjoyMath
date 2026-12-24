---
title: Spectral sequences and groups
topic: Homological algebra
summary: Computing homology by successive approximation, with an application to groups.
tags: spectral sequences, homological algebra
---

::: definition Spectral sequence
A (homology) **spectral sequence** is a family of objects $E^r_{pq}$ for $r \ge a$, with differentials $d^r : E^r_{pq} \to E^r_{p-r,\,q+r-1}$ with $d^r \circ d^r = 0$, and isomorphisms of $E^{r+1}_{pq}$ with the homology of $d^r$ at $E^r_{pq}$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §5.2.
:::

::: definition Convergence
A bounded spectral sequence **converges** to $H_\bullet$, written $E^a_{pq} \Rightarrow H_{p+q}$, if each $H_n$ has a finite filtration whose quotients are $F_p H_{p+q} / F_{p-1} H_{p+q} \cong E^\infty_{pq}$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §5.2.
:::

::: theorem Spectral sequence of a filtration
A filtration $F$ of a chain complex $C$ determines a spectral sequence with $E^1_{pq} = H_{p+q}(F_p C / F_{p-1} C)$. If the filtration is bounded, it converges to $H_{p+q}(C)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§5.4 and 5.5.
:::

::: theorem Spectral sequences of a double complex
A double complex in the first quadrant has two spectral sequences that converge to the homology of its total complex. One begins with the vertical homology, the other with the horizontal homology.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §5.6.
:::

::: exercise
Prove it.

Prove the [Snake lemma](#/rules/snake-lemma) with them.

Prove the [Five lemma](#/rules/five-lemma) with them.
:::

::: corollary Acyclic assembly
A double complex in the first quadrant whose rows are all exact has an exact total complex.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§2.7 and 5.6.
:::

::: proposition Five-term exact sequence
For a first quadrant spectral sequence $E^2_{pq} \Rightarrow H_{p+q}$ there is an exact sequence $H_2 \to E^2_{20} \xrightarrow{d^2} E^2_{01} \to H_1 \to E^2_{10} \to 0$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §5.1.
:::

::: theorem Grothendieck spectral sequence
Let $G : \mathcal{A} \to \mathcal{B}$ and $F : \mathcal{B} \to \mathcal{C}$ be left exact, where $\mathcal{A}$ and $\mathcal{B}$ have enough injectives and $G$ sends injectives to $F$-acyclic objects. Then there is a spectral sequence $E_2^{pq} = (R^p F)(R^q G)(A) \Rightarrow R^{p+q}(F \circ G)(A)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §5.8.
:::

::: definition Homology of a group
For a group $G$ and a $G$-module $A$, $H_n(G; A)$ is the $n$th left derived functor of the coinvariants $A_G$, and $H^n(G; A)$ the $n$th right derived functor of the invariants $A^G$. So $H_n(G; A) = \operatorname{Tor}_n^{\mathbb{Z}G}(\mathbb{Z}, A)$ and $H^n(G; A) = \operatorname{Ext}^n_{\mathbb{Z}G}(\mathbb{Z}, A)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §6.1.
:::

::: proposition First homology
For the trivial module $\mathbb{Z}$, $H_0(G; \mathbb{Z}) = \mathbb{Z}$ and $H_1(G; \mathbb{Z}) = G / [G, G]$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §6.1.
:::

::: proposition Cyclic groups
Let $G$ be cyclic of order $m$. Then $H_n(G; \mathbb{Z})$ is $\mathbb{Z}$ for $n = 0$, $\mathbb{Z}/m$ for odd $n$, and $0$ for even $n > 0$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §6.2.
:::

::: exercise
Prove it.

Find a resolution of $\mathbb{Z}$ that repeats with period two.
:::

::: theorem Second cohomology and extensions
For a $G$-module $A$, the equivalence classes of extensions $0 \to A \to E \to G \to 1$ that induce the given action correspond to the elements of $H^2(G; A)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §6.6.
:::

::: theorem Hochschild–Serre spectral sequence
For a normal subgroup $N$ of $G$ there is a spectral sequence $E^2_{pq} = H_p(G/N; H_q(N; A)) \Rightarrow H_{p+q}(G; A)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §6.8.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Triangulated and derived categories](#/read/reference/homology-04-triangles).
