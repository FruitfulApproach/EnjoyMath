---
title: The five lemma
topic: Homological algebra
summary: Four isomorphisms around the edge force a fifth in the middle.
---

::: remark Setting
Work in the category of modules over a ring $R$.
:::

::: definition Exactness
A sequence $A \xrightarrow{f} B \xrightarrow{g} C$ is **exact** at $B$ if $\im f = \ker g$. A longer sequence is exact if it is exact at every interior term.
:::

::: theorem Five lemma
Suppose the diagram below commutes and has exact rows. If $h_2$ and $h_4$ are isomorphisms, $h_1$ is surjective and $h_5$ is injective, then $h_3$ is an isomorphism.

<!-- https://q.uiver.app/#q=WzAsMTAsWzAsMCwiQV8xIl0sWzEsMCwiQV8yIl0sWzIsMCwiQV8zIl0sWzMsMCwiQV80Il0sWzQsMCwiQV81Il0sWzAsMSwiQl8xIl0sWzEsMSwiQl8yIl0sWzIsMSwiQl8zIl0sWzMsMSwiQl80Il0sWzQsMSwiQl81Il0sWzAsMSwiZl8xIl0sWzEsMiwiZl8yIl0sWzIsMywiZl8zIl0sWzMsNCwiZl80Il0sWzUsNiwiZ18xIiwyXSxbNiw3LCJnXzIiLDJdLFs3LDgsImdfMyIsMl0sWzgsOSwiZ180IiwyXSxbMCw1LCJoXzEiXSxbMSw2LCJoXzIiXSxbMiw3LCJoXzMiXSxbMyw4LCJoXzQiXSxbNCw5LCJoXzUiXV0= -->
<iframe class="quiver-embed" data-commutes="true" data-category="r-mod" src="https://q.uiver.app/#q=WzAsMTAsWzAsMCwiQV8xIl0sWzEsMCwiQV8yIl0sWzIsMCwiQV8zIl0sWzMsMCwiQV80Il0sWzQsMCwiQV81Il0sWzAsMSwiQl8xIl0sWzEsMSwiQl8yIl0sWzIsMSwiQl8zIl0sWzMsMSwiQl80Il0sWzQsMSwiQl81Il0sWzAsMSwiZl8xIl0sWzEsMiwiZl8yIl0sWzIsMywiZl8zIl0sWzMsNCwiZl80Il0sWzUsNiwiZ18xIiwyXSxbNiw3LCJnXzIiLDJdLFs3LDgsImdfMyIsMl0sWzgsOSwiZ180IiwyXSxbMCw1LCJoXzEiXSxbMSw2LCJoXzIiXSxbMiw3LCJoXzMiXSxbMyw4LCJoXzQiXSxbNCw5LCJoXzUiXV0=&embed" width="840" height="304" style="border-radius: 8px; border: none;"></iframe>
:::

::::: exercise
Prove it in two halves.

1. If $h_2$ and $h_4$ are injective and $h_1$ is surjective, then $h_3$ is injective.
2. If $h_2$ and $h_4$ are surjective and $h_5$ is injective, then $h_3$ is surjective.

::: hint
For the first half, take $x \in A_3$ with $h_3(x) = 0$. What does injectivity of $h_4$ say about $f_3(x)$?
:::
:::::

::: corollary
In a map of short exact sequences, if the two outer maps are isomorphisms, so is the middle one.
:::

::: exercise
Deduce this from the five lemma. Which objects play the roles of $A_1$ and $A_5$?
:::
