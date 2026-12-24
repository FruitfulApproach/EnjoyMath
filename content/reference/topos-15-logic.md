---
title: Logic in a topos
topic: Topos theory
summary: Boolean toposes, the axiom of choice, and reasoning with elements.
tags: internal logic, topos theory
---

::: definition Boolean topos
A topos is **Boolean** if every subobject has a complement.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: theorem Characterizations of Boolean toposes
For a topos these are equivalent:
1. it is Boolean;
2. $\Omega$ is an internal Boolean algebra;
3. $\neg \circ \neg = 1_\Omega$;
4. $(\top, \bot) : 1 + 1 \to \Omega$ is an isomorphism.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: proposition Presheaves that are Boolean
$[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$ is Boolean if and only if $\mathcal{C}$ is a groupoid. $\operatorname{Sh}(X)$, for a $T_0$ space $X$, is Boolean if and only if $X$ is discrete.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: exercise
Prove it.

If $f$ is not invertible, find a sieve that is not complemented.
:::

::: definition Two-valued topos
A topos is **two-valued** if $1$ has exactly two subobjects, $0$ and $1$, and these are different.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.1.
:::

::: exercise
Find a two-valued topos that is not Boolean, and a Boolean topos that is not two-valued.
:::

::: definition Axiom of choice
A topos satisfies the **axiom of choice** if every epimorphism has a section. It satisfies the **internal axiom of choice** if for every object $A$ the functor $(-)^A$ preserves epimorphisms.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: proposition Internal choice
The axiom of choice holds if and only if the internal axiom of choice holds and every subobject of $1$ is projective.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: example Choice for group actions
For a group $G$, the topos of $G$-sets satisfies the internal axiom of choice. It satisfies the axiom of choice only if $G$ is trivial.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: theorem Diaconescu: choice implies excluded middle
A topos that satisfies the internal axiom of choice is Boolean.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.5; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: exercise
Prove it.

For $S \le A$ consider $A + A \to A +_S A$.
:::

::: definition Supports split
In a topos **supports split** if every epimorphism onto a subobject of $1$ has a section.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.2.
:::

::: definition Well-pointed topos
A topos is **well-pointed** if it is not degenerate and two arrows $f, g : A \to B$ are equal as soon as $f \circ a = g \circ a$ for every $a : 1 \to A$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.3.
:::

::: proposition Well-pointed toposes
A well-pointed topos is Boolean and two-valued, and its supports split.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.3.
:::

::: exercise
Prove it.

Show first that every object other than $0$ has a global element.
:::

::: definition Internal language
The **Mitchell–Bénabou language** of a topos has the objects as types. A term of type $B$ with a variable $x$ of type $A$ is interpreted as an arrow $A \to B$, and a formula as an arrow $A \to \Omega$, that is, as a subobject $\{x : \varphi(x)\} \le A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: theorem Soundness
What can be proved in intuitionistic higher-order logic is true in the internal language of every topos. If the topos is Boolean, the law of excluded middle may be used as well.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §§D1.3 and D4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: definition Forcing
For a formula $\varphi(x)$ and $a : U \to A$, write $U \Vdash \varphi(a)$ if $a$ factors through $\{x : \varphi(x)\}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: theorem Kripke–Joyal semantics
In a topos:
- $U \Vdash \varphi \wedge \psi$ iff $U \Vdash \varphi$ and $U \Vdash \psi$;
- $U \Vdash \varphi \vee \psi$ iff there are $V \to U$ and $W \to U$, jointly epimorphic, with $V \Vdash \varphi$ and $W \Vdash \psi$;
- $U \Vdash \varphi \Rightarrow \psi$ iff for all $V \to U$, $V \Vdash \varphi$ implies $V \Vdash \psi$;
- $U \Vdash \exists y\, \varphi(y)$ iff there are an epimorphism $V \to U$ and $b : V \to B$ with $V \Vdash \varphi(b)$;
- $U \Vdash \forall y\, \varphi(y)$ iff $V \Vdash \varphi(b)$ for all $V \to U$ and all $b : V \to B$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: exercise
Prove it.

Write out what it means for $f$ to be surjective in this language.
:::

::: proposition Monomorphisms and epimorphisms in the internal language
$f : A \to B$ is a monomorphism if and only if $\forall x, x'\,(f(x) = f(x') \Rightarrow x = x')$ holds internally, and an epimorphism if and only if $\forall y\, \exists x\, f(x) = y$ does.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §5.4.
:::

::: theorem De Morgan's law
In a topos, $\neg(p \wedge q) \Rightarrow (\neg p \vee \neg q)$ holds internally if and only if $(\top, \bot) : 1 + 1 \to \Omega_{\neg\neg}$ is an isomorphism. For $\operatorname{Sh}(X)$ this says that the closure of every open set is open.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D4.6.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Geometric morphisms](#/read/reference/topos-14-geometric-morphisms). Next: [Classifying toposes and points](#/read/reference/topos-16-classifying-toposes).
