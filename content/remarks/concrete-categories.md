---
title: Concrete categories and elements
summary: Where objects have elements, and how to chase them in a diagram.
tags: basic category theory, diagram chasing
---

On this site a category is **concrete** if forgetful functors lead from it to $\mathbf{Set}$. Groups, modules and topological spaces form concrete categories: their objects are sets with something extra, and their arrows are functions that respect it. An [arbitrary category](#/categories/any) is not concrete, and there is no such thing as an element of one of its objects.

In a concrete category you can put elements into a diagram. In the editor:

- select one object $X$ and press **Take element @ $X$**. The label becomes $x \in X$. Press it again for a second one: $x, y \in X$;
- select one arrow $f : X \to Y$ and press **Map elements along $f$**. The label of $Y$ becomes $f(x), f(y) \in Y$;
- select one arrow $f : X \to Y$ where $Y$ has an element $z$, and press **Lift along $f$**. It writes a new $x \in X$ and $z = f(x) \in Y$. Whether there is such an $x$ is for you to know, and for the checker to check.

Letters that are already in use are passed over.

An object keeps its name when elements are written in front of it, so every rule about $X$ still applies to $x \in X$. In a proof, a new letter reads “let $x$ be an element of $X$”. That is an assumption, because $X$ may be empty. The value $f(x)$ comes for free once $x$ is there.

## In modules

In $R\text{-}\mathbf{Mod}$, the left modules over a ring $R$, elements can be added, and the checker follows a whole element chase. A label can state equations, such as $d(h(z)) = h'(c(z)) = 0 \in D'$. A step may

- take a new letter, if you like with some arrows sending it to $0$: $z \in C$ and $c(z) = 0 \in C'$;
- lift: if $g$ is surjective, or the row is exact and the next arrow kills $z$, write $y \in B$ and $g(y) = z \in C$;
- give a name to a sum or a difference: $w = y - f(x)$;
- state what follows because the diagram commutes, because the arrows are additive, because a row is exact, or because an arrow is injective.

At the end, draw the conclusion. If every $z$ with $c(z) = 0$ turned out to be $0$, then $c$ is a monomorphism. Fifty rules have [a proof like this](#/chases), and on the page for proving a rule you can choose to work in $R\text{-}\mathbf{Mod}$.

To make a category concrete, add a functor from it to $\mathbf{Set}$, or to a category that is already concrete, and mark it as forgetful.
