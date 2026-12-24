---
title: Topologies in a topos
topic: Topos theory
summary: Closure operators on the subobject classifier, and their sheaves.
tags: sheaves, topos theory, subobject classifier
---

::: definition Topology in a topos
A **topology** in a topos, also called a *local operator* or a *Lawvere–Tierney topology*, is an arrow $j : \Omega \to \Omega$ with $j \circ \top = \top$, $j \circ j = j$ and $j \circ \wedge = \wedge \circ (j \times j)$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.1.
:::

::: definition Closure
The **closure** of $S \le A$ is the subobject $\bar{S}$ classified by $j \circ \chi_S$. Call $S$ **closed** if $\bar S = S$ and **dense** if $\bar{S} = A$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.1.
:::

::: proposition Universal closure operations
Topologies in a topos correspond to operations $S \mapsto \bar S$ on all $\operatorname{Sub}(A)$ with $S \le \bar S$, $\bar{\bar S} = \bar S$, $S \le T \Rightarrow \bar S \le \bar T$ and $f^*(\bar S) = \overline{f^* S}$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.1.
:::

::: exercise
Prove it.

Why does $\overline{S \cap T} = \bar S \cap \bar T$ follow?
:::

::: theorem Topologies on presheaves
Topologies in $[\mathcal{C}^{\mathrm{op}}, \mathbf{Set}]$ correspond to Grothendieck topologies on $\mathcal{C}$.

*See* Johnstone, [*Sketches of an Elephant*](https://ncatlab.org/nlab/show/Sketches+of+an+Elephant), §C2.1; Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.1.
:::

::: exercise
Prove it.

Which subobject of $\Omega$ does $j$ classify?
:::

::: definition Sheaf for a topology
An object $F$ is a **$j$-sheaf** if for every dense $m : S \to A$ each arrow $S \to F$ extends to exactly one arrow $A \to F$. It is **separated** if there is at most one extension.

<!-- https://q.uiver.app/#q=WzAsMyxbMCwwLCJTIl0sWzEsMCwiRiJdLFswLDEsIkEiXSxbMCwxLCJmIiwwXSxbMCwyLCJtIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsyLDEsIiIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ== -->
<iframe class="quiver-embed" data-commutes="true" data-category="any" src="https://q.uiver.app/#q=WzAsMyxbMCwwLCJTIl0sWzEsMCwiRiJdLFswLDEsIkEiXSxbMCwxLCJmIiwwXSxbMCwyLCJtIiwyLHsic3R5bGUiOnsidGFpbCI6eyJuYW1lIjoibW9ubyJ9fX1dLFsyLDEsIiIsMix7InN0eWxlIjp7ImJvZHkiOnsibmFtZSI6ImRhc2hlZCJ9fX1dXQ==&embed" width="360" height="304" style="border-radius: 8px; border: none;"></iframe>

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.2.
:::

::: proposition Separated objects
$A$ is separated if and only if its diagonal is closed in $A \times A$, and if and only if $A$ is a subobject of a sheaf.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.2.
:::

::: proposition Closed subobjects of sheaves
A subobject of a sheaf is a sheaf if and only if it is closed.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.2.
:::

::: theorem Sheaves form a topos
The full subcategory $\operatorname{sh}_j(\mathcal{E})$ of sheaves is a topos. It is closed under finite limits and exponentials in $\mathcal{E}$, and its subobject classifier $\Omega_j$ is the equalizer of $j$ and $1_\Omega$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.2.
:::

::: theorem Sheafification
The inclusion $\operatorname{sh}_j(\mathcal{E}) \to \mathcal{E}$ has a left adjoint $L$, and $L$ preserves finite limits.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.3.
:::

::: exercise
Prove it.

The proof is long. Begin with the quotient of $A$ by the closure of its diagonal.
:::

::: proposition What sheafification inverts
$L$ sends $f$ to an isomorphism if and only if the image of $f$ and the diagonal inside its kernel pair are both dense. $\operatorname{sh}_j(\mathcal{E})$ is the category of fractions of $\mathcal{E}$ for these arrows.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.4.
:::

::: example Three topologies
For $u : 1 \to \Omega$, the arrows $u \Rightarrow (-)$ and $u \vee (-)$ are topologies, the *open* and the *closed* one. Double negation $\neg\neg$ is a topology.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.5.
:::

::: theorem Sheaves for double negation
For every topos $\mathcal{E}$ the topos $\operatorname{sh}_{\neg\neg}(\mathcal{E})$ is Boolean.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §§3.5 and 5.1.
:::

::: proposition Sheaves on an open subtopos
For $U \le 1$ and the open topology $U \Rightarrow (-)$ one has $\operatorname{sh}_j(\mathcal{E}) \simeq \mathcal{E}/U$.

*See* Johnstone, [*Topos Theory*](https://ncatlab.org/nlab/show/Topos+Theory+1977), §3.5.
:::

::: remark Sources
The statements are standard and are put here in our own words and order. A section number says where the subject is treated in the book.
:::

---

Before this: [Sites and Grothendieck toposes](#/read/reference/topos-12-sites). Next: [Geometric morphisms](#/read/reference/topos-14-geometric-morphisms).
