---
title: Derived functors, Tor and Ext
topic: Homological algebra
summary: Measuring how far a functor is from being exact.
tags: derived functors, homological algebra
---

::: definition Homological delta-functor
A **homological $\delta$-functor** from $\mathcal{A}$ to $\mathcal{B}$ is a family of additive functors $T_n$, $n \ge 0$, with arrows $\delta : T_n(C) \to T_{n-1}(A)$ for each short exact sequence $0 \to A \to B \to C \to 0$, natural in the sequence, that form a long exact sequence. It is **universal** if every natural transformation $S_0 \to T_0$ from another $\delta$-functor $S$ extends to exactly one map $S \to T$ of $\delta$-functors.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.1.
:::

::: definition Left derived functors
Let $F : \mathcal{A} \to \mathcal{B}$ be right exact and let $\mathcal{A}$ have enough projectives. The **left derived functors** of $F$ are $L_n F(A) = H_n(F(P))$, where $P \to A$ is a projective resolution.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.4.
:::

::: proposition Derived functors are well defined
$L_n F(A)$ does not depend on the resolution, up to a canonical isomorphism, and $L_n F$ is an additive functor. Moreover $L_0 F \cong F$, and $L_n F(A) = 0$ for $n > 0$ if $A$ is projective.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.4.
:::

::: theorem Long exact sequence of derived functors
The functors $L_n F$ form a universal homological $\delta$-functor.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.4.
:::

::: exercise
Prove it.

Use the Horseshoe lemma. Why does $F$ keep the sequence of resolutions exact?
:::

::: definition Right derived functors
For a left exact $F$, and $\mathcal{A}$ with enough injectives, the **right derived functors** are $R^n F(A) = H^n(F(I))$, where $A \to I$ is an injective resolution.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.5.
:::

::: definition Acyclic object
$Q$ is **$F$-acyclic** if $L_n F(Q) = 0$ for all $n > 0$. Derived functors can be computed from resolutions by $F$-acyclic objects.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.4.
:::

::: proposition Dimension shifting
If $0 \to K \to P \to A \to 0$ is exact and $P$ is $F$-acyclic, then $L_{n+1} F(A) \cong L_n F(K)$ for $n \ge 1$, and $L_1 F(A) = \ker(F(K) \to F(P))$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.4.
:::

::: exercise
Prove it.

Read it from the long exact sequence with [Exact between an epimorphism and a monomorphism](#/rules/exact-between-an-epimorphism-and-a-monomorphism) in mind.
:::

::: definition Tor and Ext
$\operatorname{Tor}_n^R(A, B)$ is $L_n(- \otimes_R B)(A)$, and $\operatorname{Ext}^n_R(A, B)$ is $R^n(\operatorname{Hom}_R(A, -))(B)$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§2.4 and 2.5.
:::

::: proposition Adjoints and exactness
A functor with a right adjoint is right exact, and one with a left adjoint is left exact. In particular $- \otimes_R B$ is right exact and $\operatorname{Hom}_R(B, -)$ is left exact.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.6.
:::

::: theorem Balancing Tor and Ext
$\operatorname{Tor}_n^R(A, B)$ can be computed from a projective resolution of either variable, and $\operatorname{Ext}^n_R(A, B)$ from a projective resolution of $A$ or an injective resolution of $B$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.7.
:::

::: example Cyclic groups
$\operatorname{Tor}_1^{\mathbb{Z}}(\mathbb{Z}/p, B) = \{b \in B : p b = 0\}$ and $\operatorname{Ext}^1_{\mathbb{Z}}(\mathbb{Z}/p, B) = B / pB$. For $n \ge 2$ both vanish over $\mathbb{Z}$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§3.1 and 3.3.
:::

::: definition Flat module
A left $R$-module $B$ is **flat** if $- \otimes_R B$ is exact.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.2.
:::

::: proposition Flatness and Tor
These are equivalent: $B$ is flat; $\operatorname{Tor}_n^R(A, B) = 0$ for all $n > 0$ and all $A$; $\operatorname{Tor}_1^R(A, B) = 0$ for all $A$. Projective modules are flat.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.2.
:::

::: proposition Tor and filtered colimits
$\operatorname{Tor}_n^R(-, B)$ commutes with filtered colimits. Hence a filtered colimit of flat modules is flat.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.6.
:::

::: proposition Flat abelian groups
An abelian group is flat if and only if it is torsion free.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§3.1 and 3.2.
:::

::: definition Extension
An **extension** of $A$ by $B$ is a short exact sequence $0 \to B \to X \to A \to 0$. Two extensions are **equivalent** if there is a map between them that is the identity on $A$ and on $B$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.4.
:::

::: exercise
Why is such a map an isomorphism? See the [Short five lemma](#/rules/short-five-lemma).
:::

::: theorem Ext classifies extensions
The equivalence classes of extensions of $A$ by $B$ correspond to the elements of $\operatorname{Ext}^1(A, B)$. The split extension corresponds to $0$, and the Baer sum to addition.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.4.
:::

::: theorem Künneth formula
Let $P$ be a complex of flat right $R$-modules whose boundaries $d(P_n)$ are flat, and $M$ a left $R$-module. Then for every $n$ there is an exact sequence $0 \to H_n(P) \otimes_R M \to H_n(P \otimes_R M) \to \operatorname{Tor}_1^R(H_{n-1}(P), M) \to 0$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.6.
:::

::: theorem Universal coefficients
Let $P$ be a complex of projective $R$-modules whose boundaries $d(P_n)$ are projective, and $M$ an $R$-module. Then for every $n$ there is a split exact sequence $0 \to \operatorname{Ext}^1_R(H_{n-1}(P), M) \to H^n(\operatorname{Hom}_R(P, M)) \to \operatorname{Hom}_R(H_n(P), M) \to 0$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §3.6.
:::

::: definition Global dimension
The **projective dimension** of $A$ is the least $n$ for which $A$ has a projective resolution of length $n$, or $\infty$. The **global dimension** of $R$ is the supremum of the projective dimensions of $R$-modules.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §4.1.
:::

::: theorem Global dimension by Ext
The projective dimension of $A$ is at most $d$ if and only if $\operatorname{Ext}^{n}_R(A, B) = 0$ for all $n > d$ and all $B$. The global dimension is also the supremum of the injective dimensions.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §4.1.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Projectives, injectives and resolutions](#/read/reference/homology-02-resolutions). Next: [Triangulated and derived categories](#/read/reference/homology-04-triangles).
