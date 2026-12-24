---
title: Concrete categories and elements
summary: Where objects have elements, and how to chase them in a diagram.
tags: basic category theory, diagram chasing
---

On this site a category is **concrete** if forgetful functors lead from it to $\mathbf{Set}$. Groups, modules and topological spaces form concrete categories: their objects are sets with something extra, and their arrows are functions that respect it. An [arbitrary category](#/categories/any) is not concrete, and there is no such thing as an element of one of its objects.

In a concrete category you can put elements into a diagram. In the editor:

- select one object $X$ and press **Take element @ $X$**. The label becomes $x \in X$. Press it again for a second one: $x, y \in X$;
- select one arrow $f : X \to Y$ and press **Map elements along $f$**. The label of $Y$ becomes $f(x), f(y) \in Y$.

Letters that are already in use are passed over.

An object keeps its name when elements are written in front of it, so every rule about $X$ still applies to $x \in X$. In a proof, a new letter reads “let $x$ be an element of $X$”. That is an assumption, because $X$ may be empty. The value $f(x)$ comes for free once $x$ is there.

To make a category concrete, add a functor from it to $\mathbf{Set}$, or to a category that is already concrete, and mark it as forgetful.
