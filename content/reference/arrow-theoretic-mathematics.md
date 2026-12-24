---
title: Arrow-theoretic mathematics
topic: Category theory
summary: Saying things with arrows instead of elements, and why it is worth the trouble.
searchtitle: Arrow-theoretic mathematics: definitions by arrows instead of elements
description: What arrow-theoretic (arrow-based) mathematics means. How injective, surjective, product, quotient and element are defined by arrows alone, with commutative diagrams and exercises.
tags: basic category theory, monos and epis
---

::: remark The idea
A definition or proof is **arrow-theoretic** if it speaks only of arrows and their composites, never of the elements of an object. Arrow-based mathematics is what category theory makes possible: a statement put this way holds for sets, groups, modules, spaces and sheaves at once.
:::

::: definition Arrow-theoretic
A property of a diagram in a category is **arrow-theoretic** if it can be stated using only sources, targets, identities, composition and equality of arrows.
:::

::: remark A dictionary
| With elements | With arrows |
| --- | --- |
| $f$ is injective | $f$ is a [monomorphism](#/rules/cancelling-a-monomorphism): $f \circ u = f \circ v$ implies $u = v$ |
| $f$ is surjective | $f$ is an [epimorphism](#/rules/cancelling-an-epimorphism): $u \circ f = v \circ f$ implies $u = v$ |
| $f$ is bijective | $f$ has an [inverse](#/rules/inverses-are-unique): $g \circ f = 1$ and $f \circ g = 1$ |
| a set with one element | a terminal object: exactly one arrow to it from every object |
| an element of $X$ | an arrow $1 \to X$, or more generally [any arrow into $X$](#/read/reference/topos-01-finite-limits) |
| a subset of $X$ | a [subobject](#/read/reference/topos-02-images): a monomorphism into $X$ |
| pairs $(a, b)$ | the product, with its two projections |
| pairs with $f(a) = g(b)$ | the [pullback](#/read/reference/pullbacks) of $f$ and $g$ |
| the kernel of $f$ | [the universal arrow that $f$ kills](#/rules/kernel-of-an-arrow) |
| a quotient by a relation | a coequalizer |
| the set of functions $A \to B$ | the [exponential](#/read/reference/topos-04-exponentials) $B^A$ |
| a truth value | an arrow $1 \to \Omega$ into the [subobject classifier](#/read/reference/topos-05-subobject-classifier) |

The rows do not always agree outside sets. The inclusion $\mathbb{Z} \to \mathbb{Q}$ is an epimorphism of rings and is not surjective.
:::

::: proposition Injective functions by arrows
A function between sets is injective if and only if it is a monomorphism in the category of sets.
:::

::: exercise
For one direction, consider arrows from a set with one element.

State and prove the corresponding fact for surjective functions.
:::

::: proposition Surjective homomorphisms of groups by arrows
A homomorphism of groups is surjective if and only if it is an epimorphism in the category of groups.
:::

::: exercise
One direction is easy. For the other, let $H$ be the image in $G$, and find two homomorphisms from $G$ to a group of permutations that agree exactly on $H$.
:::

::: remark Why use arrows
- **One proof, many theorems.** The [five lemma](#/rules/five-lemma), proved by arrows, holds in every abelian category.
- **Duality.** Turn every arrow round and a proof becomes a proof of the dual statement. Compare the lemmas on [kernels](#/rules/taking-a-kernel-row) and [cokernels](#/rules/taking-a-cokernel-row).
- **It can be drawn.** An arrow-theoretic statement is a [commutative diagram](#/read/reference/commutative-diagrams), and proving it is a [diagram chase](#/read/reference/diagram-chasing). That makes it possible to [check it by computer](#/read/reference/diagram-chasing-software).
- **A foundation.** A [topos](#/read/reference/topos-06-elementary-toposes) is a category with enough structure to do most of mathematics by arrows alone.
:::

::: remark Where to read more
*See* Mac Lane, [*Categories for the Working Mathematician*](https://link.springer.com/book/10.1007/978-1-4757-4721-8), Chapter I, §5.
:::
