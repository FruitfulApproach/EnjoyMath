---
title: The types of variables
summary: On this site a variable that nothing gives a type is an integer.
tags: basic category theory
---

Every letter stands for something of a definite type. On this site **a variable that nothing gives a type is an integer**, an element of $\mathbb{Z}$.

A letter can get its type in three ways:

- from a **diagram**: a letter that names an object or an arrow is an object or an arrow of the category that the diagram lives in;
- from the **words around it**, such as “let $k$ be a field” or “for $n \in \mathbb{N}$”;
- from the line **Variables** of a rule, a category or a functor.

What is left is usually an index. In $H_n(\cdot)$ nothing is said about $n$, so $n \in \mathbb{Z}$, and a chain complex has a homology object in negative degrees too. In $\operatorname{GL}_n(\cdot)$ the type is given: $n \in \mathbb{N}$. Here $\mathbb{N}$ contains $0$.

When you write a rule, a category or a functor, declare its variables with a colon and separate them with semicolons:

```
n : \mathbb{N}; k : \{1, \dots, n\}; I : a set; i : I; m
```

Here $m$ has no type, so it is an integer. An index that you use and do not declare is listed as an integer as well.
