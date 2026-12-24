---
title: Projectives, injectives and resolutions
topic: Homological algebra
summary: Replacing an object by a complex of simpler ones.
tags: resolutions, homological algebra
---

::: definition Projective object
$P$ is **projective** if for every epimorphism $g : B \to C$ and every $c : P \to C$ there is $b : P \to B$ with $g \circ b = c$.

<!-- https://q.uiver.app/#q=WzAsMyxbMSwwLCJQIl0sWzAsMSwiQiJdLFsxLDEsIkMiXSxbMSwyLCJnIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzAsMiwiYyIsMF0sWzAsMSwiYiIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMSwwLCJQIl0sWzAsMSwiQiJdLFsxLDEsIkMiXSxbMSwyLCJnIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzAsMiwiYyIsMF0sWzAsMSwiYiIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: definition Injective object
$I$ is **injective** if for every monomorphism $f : A \to B$ and every $a : A \to I$ there is $b : B \to I$ with $b \circ f = a$.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkkiXSxbMCwxLCJmIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFswLDIsImEiLDJdLFsxLDIsImIiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJBIl0sWzEsMCwiQiJdLFswLDEsIkkiXSxbMCwxLCJmIiwwLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFswLDIsImEiLDJdLFsxLDIsImIiLDAseyJzdHlsZSI6eyJib2R5Ijp7Im5hbWUiOiJkYXNoZWQifX19XV0=&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.3.
:::

::: proposition Projectives and exactness
$P$ is projective if and only if $\operatorname{Hom}(P, -)$ is exact. Dually, $I$ is injective if and only if $\operatorname{Hom}(-, I)$ is exact.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: proposition Projective modules
A module is projective if and only if it is a direct summand of a free module.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: exercise
Prove it.

Find a projective module that is not free.
:::

::: theorem Baer's criterion
A right $R$-module $E$ is injective if and only if for every right ideal $J$ of $R$, every homomorphism $J \to E$ extends to $R \to E$.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.3.
:::

::: corollary Divisible groups
An abelian group is injective if and only if it is divisible. For example $\mathbb{Q}$ and $\mathbb{Q}/\mathbb{Z}$ are injective.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.3.
:::

::: definition Enough projectives
$\mathcal{A}$ has **enough projectives** if every object is a quotient of a projective one, and **enough injectives** if every object is a subobject of an injective one.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: theorem Modules have enough of both
The category of modules over a ring has enough projectives and enough injectives.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §§2.2 and 2.3.
:::

::: exercise
Prove it.

For injectives, embed $M$ in a product of copies of $\operatorname{Hom}_{\mathbb{Z}}(R, \mathbb{Q}/\mathbb{Z})$.
:::

::: proposition Adjoints and projectives
Let $L \dashv R$ be additive functors between abelian categories. If $R$ is exact, then $L$ preserves projectives. If $L$ is exact, then $R$ preserves injectives.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.3.
:::

::: definition Projective resolution
A **projective resolution** of $M$ is an exact complex $\cdots \to P_1 \to P_0 \xrightarrow{\varepsilon} M \to 0$ in which every $P_n$ is projective.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: proposition Resolutions exist
If $\mathcal{A}$ has enough projectives, then every object has a projective resolution.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: exercise
Prove it.

Splice short exact sequences, using [Splicing two exact sequences](#/rules/splicing-two-exact-sequences).
:::

::: theorem Comparison theorem
Let $P_\bullet \to M$ be a complex over $M$ with every $P_n$ projective, and $Q_\bullet \to N$ a resolution of $N$. Then every $f : M \to N$ lifts to a chain map $P_\bullet \to Q_\bullet$, and any two lifts are homotopic.

<!-- https://q.uiver.app/#q=WzAsNixbMCwwLCJQXzEiXSxbMSwwLCJQXzAiXSxbMiwwLCJNIl0sWzAsMSwiUV8xIl0sWzEsMSwiUV8wIl0sWzIsMSwiTiJdLFswLDFdLFsxLDIsIlxcdmFyZXBzaWxvbiIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFszLDRdLFs0LDUsIlxcZXRhIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzIsNSwiZiIsMF0sWzEsNCwiZl8wIiwwLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiZl8xIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNixbMCwwLCJQXzEiXSxbMSwwLCJQXzAiXSxbMiwwLCJNIl0sWzAsMSwiUV8xIl0sWzEsMSwiUV8wIl0sWzIsMSwiTiJdLFswLDFdLFsxLDIsIlxcdmFyZXBzaWxvbiIsMCx7InN0eWxlIjp7ImhlYWQiOnsibmFtZSI6ImVwaSJ9fX1dLFszLDRdLFs0LDUsIlxcZXRhIiwyLHsic3R5bGUiOnsiaGVhZCI6eyJuYW1lIjoiZXBpIn19fV0sWzIsNSwiZiIsMF0sWzEsNCwiZl8wIiwwLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiZl8xIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV1d&embed" width="520" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: corollary Uniqueness of resolutions
Two projective resolutions of $M$ are homotopy equivalent, by a homotopy equivalence over $1_M$ that is unique up to homotopy.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: theorem Horseshoe lemma
Given a short exact sequence $0 \to A' \to A \to A'' \to 0$ and projective resolutions $P'$ of $A'$ and $P''$ of $A''$, there is a projective resolution $P$ of $A$ with $P_n = P'_n \oplus P''_n$ such that the inclusions and projections form a short exact sequence of complexes over the given one.

*See* Weibel, [*An Introduction to Homological Algebra*](https://ncatlab.org/nlab/show/An+Introduction+to+Homological+Algebra), §2.2.
:::

::: exercise
Prove it.

Lift $P''_0 \to A''$ to $A$. Then apply the [3×3 lemma](#/rules/3-3-lemma-top-row) and repeat.
:::

::: lemma Schanuel's lemma
If $0 \to K \to P \to M \to 0$ and $0 \to L \to Q \to M \to 0$ are exact with $P$ and $Q$ projective, then $K \oplus Q \cong L \oplus P$.

*See* [nLab, Schanuel's lemma](https://ncatlab.org/nlab/show/Schanuel%27s+lemma).
:::

::: exercise
Prove it.

Take the pullback of $P \to M$ and $Q \to M$.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Chain complexes](#/read/reference/homology-01-complexes). Next: [Derived functors, Tor and Ext](#/read/reference/homology-03-derived-functors).
