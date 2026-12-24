---
title: Finite objects
topic: Topos theory
summary: What finite can mean when not every subset has a complement.
tags: finiteness, topos theory
---

::: definition Finite power object
For an object $A$ of a topos, $KA \le PA$ is the smallest subobject that contains the empty subobject and the singletons and is closed under binary union. $A$ is **Kuratowski finite** if its largest subobject, as an element $1 \to PA$, lies in $KA$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: proposition Induction for finite objects
A property of subobjects of $A$, expressed in the internal language, that holds for $\emptyset$ and passes from $S$ to $S \cup \{a\}$, holds for every element of $KA$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: proposition Operations on finite objects
Quotients, finite coproducts and finite products of Kuratowski finite objects are Kuratowski finite.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: proposition Subobjects of finite objects
A complemented subobject of a Kuratowski finite object is Kuratowski finite. In a topos that is not Boolean, $1$ has subobjects that are not.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: exercise
Prove it.

Show that $U \le 1$ is Kuratowski finite if and only if it is complemented.
:::

::: proposition Free semilattices
$KA$, with union, is the free internal join-semilattice with least element on $A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: proposition Finite cardinals are finite
In a topos with a natural number object, every finite cardinal is Kuratowski finite and decidable.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.2; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: theorem Decidable finite objects
In a topos with a natural number object, an object is Kuratowski finite and decidable if and only if it is locally isomorphic to a finite cardinal.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: theorem Finite objects of a Boolean topos
The Kuratowski finite objects of a Boolean topos form a Boolean topos.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: proposition Inverse images preserve finiteness
If $f$ is a geometric morphism and $A$ is Kuratowski finite then so is $f^* A$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §D5.4; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §9.1.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Classifying toposes and points](#/read/reference/topos-16-classifying-toposes). Next: [Internal categories and fibrations](#/read/reference/topos-18-internal-categories).
