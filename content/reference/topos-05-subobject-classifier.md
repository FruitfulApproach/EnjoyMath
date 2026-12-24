---
title: The subobject classifier
topic: Topos theory
summary: One subobject, true, from which all others are pulled back.
tags: subobject classifier, subobjects, topos theory
---

::: definition Subobject classifier
In a category with finite limits, a **subobject classifier** is a monomorphism $\top : 1 \to \Omega$ such that every monomorphism $m : S \to A$ is the pullback of $\top$ along exactly one arrow $\chi_m : A \to \Omega$, its **characteristic arrow**.

<!-- https://q.uiver.app/#q=WzAsNCxbMCwwLCJTIl0sWzEsMCwiMSJdLFswLDEsIkEiXSxbMSwxLCJcXE9tZWdhIl0sWzAsMV0sWzAsMiwibSIsMix7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMSwzLCJcXHRvcCIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJcXGNoaV9tIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsNCxbMCwwLCJTIl0sWzEsMCwiMSJdLFswLDEsIkEiXSxbMSwxLCJcXE9tZWdhIl0sWzAsMV0sWzAsMiwibSIsMix7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMSwzLCJcXHRvcCIsMCx7InN0eWxlIjp7InRhaWwiOnsibmFtZSI6Im1vbm8ifX19XSxbMiwzLCJcXGNoaV9tIiwyLHsic3R5bGUiOnsiYm9keSI6eyJuYW1lIjoiZGFzaGVkIn19fV0sWzAsMywiIiwwLHsic3R5bGUiOnsibmFtZSI6ImNvcm5lciJ9fV1d&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: example Truth values in sets
In $\mathbf{Set}$, $\Omega = \{0, 1\}$ and $\chi_m$ is the characteristic function of the subset. In the category of sets with an action of a group $G$, $\Omega$ is again $\{0, 1\}$, with trivial action.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6.
:::

::: exercise
Take a monoid $M$ in place of $G$. What must $\Omega$ be?
:::

::: proposition Subobjects are represented
A locally small category with finite limits has a subobject classifier if and only if the functor $A \mapsto \operatorname{Sub}(A)$ takes values in sets and is representable.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.1.
:::

::: proposition Every monomorphism is regular
In a category with a subobject classifier, every monomorphism $m : S \to A$ is an equalizer: of $\chi_m$ and the constant arrow $A \to 1 \to \Omega$ through $\top$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: proposition A category with a subobject classifier is balanced
In a category with a subobject classifier, an arrow that is a monomorphism and an epimorphism is an isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §1.2.
:::

::: exercise
Prove it.

Use the two statements about equalizers from [Finite limits](#/read/reference/topos-01-finite-limits).
:::

::: definition Conjunction
The arrow $\wedge : \Omega \times \Omega \to \Omega$ classifies the subobject $(\top, \top) : 1 \to \Omega \times \Omega$. The arrow $\Rightarrow\, : \Omega \times \Omega \to \Omega$ classifies the equalizer of $\wedge$ and the first projection.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: proposition Truth tables for subobjects
For subobjects $S$ and $T$ of $A$, the characteristic arrow of $S \cap T$ is $\wedge \circ (\chi_S, \chi_T)$. The subobject classified by $\Rightarrow \circ\, (\chi_S, \chi_T)$ is the largest $R$ with $R \cap S \le T$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6.
:::

::: proposition The classifier is an internal Heyting algebra
In a topos, $\top$, $\wedge$, $\Rightarrow$ and suitable $\bot$, $\vee$ make $\Omega$ an internal Heyting algebra, and hence every $\operatorname{Sub}(A)$ a Heyting algebra, naturally in $A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: definition Falsity and negation
In a topos, $\bot : 1 \to \Omega$ classifies $0 \to 1$, and $\neg : \Omega \to \Omega$ classifies $\bot$. For $S \le A$, the subobject classified by $\neg \circ \chi_S$ is the **pseudocomplement** $\neg S$, the largest subobject disjoint from $S$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: proposition Double negation
For $S, T \le A$ in a topos: $S \le \neg\neg S$, $\neg\neg\neg S = \neg S$, and $\neg\neg(S \cap T) = \neg\neg S \cap \neg\neg T$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: proposition An endomorphism of the classifier
Every monomorphism $\Omega \to \Omega$ in a topos is an isomorphism, and is its own inverse.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §A1.6.
:::

::: exercise
Prove it.

Try it in sets first. In general this is a well-known puzzle: take your time.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Exponentials](#/read/reference/topos-04-exponentials). Next: [Elementary toposes](#/read/reference/topos-06-elementary-toposes).
