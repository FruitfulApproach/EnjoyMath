# Category theory in MM0, from Aufbau

These files are copied, unchanged, from [gleachkr/Aufbau](https://github.com/gleachkr/Aufbau), a Metamath Zero
verifier and compiler, at commit `5ac60e2a9fa30e9724bfcb338ff83954185ca235` (23 Dec 2026). They are licensed
under the Apache License 2.0; see [LICENSE](LICENSE). The rest of QuiverDC is under the MIT licence.

| File here | In Aufbau | What it holds |
| --- | --- | --- |
| `mac_lane.mm0`, `mac_lane.auf` | `tests/proof_cases/` | Categories with arrows only, after Mac Lane, with a fixed endofunctor `F`: monos, algebras and their homomorphisms, initial algebras, and Lambek's lemma. `.mm0` is what is claimed, `.auf` is Aufbau's proof. |
| `pass_category_defs_direct.mm0`, `.auf` | `tests/proof_cases/` | Monos and pullbacks as definitions; a pullback of a mono, one step. |
| `lib/nd.mm0` | `tests/proof_cases/lib/` | The prelude the second file imports. It imports `ctx.mm0` and `iff.mm0`, which are not copied. |

They are kept as sources to read and to convert. QuiverDC does not check them: its verifier checks only the
proofs in `proof_db/`, which are stated over `mm0/quiverdc.mm0`.

## What has been redrawn as a proof here

| Statement in `mac_lane.mm0` | Proof made by drawing |
| --- | --- |
| `fmap_comp`, `dom_comp`, `cod_comp`, `dom_fmap`, `cod_fmap` (axioms there) | `proof_db/the-image-of-a-composite-is-the-composite-of-the-images` |
| `alg_fmap`: `F a` is an algebra when `a` is | `proof_db/the-image-of-an-algebra-is-an-algebra` |
| `hom_square` carried along `F`, as `lambek_left` does with `fmap_comp` (not a named theorem there) | `proof_db/the-image-of-a-homomorphism-of-algebras-is-a-homomorphism` |
| `mono_elim`: a monic is cancelled | `proof_db/a-monomorphism-can-be-cancelled` |
| `fold_hom`: the fold is a homomorphism | `proof_db/the-fold-is-a-homomorphism` |
| `fold_unique`: a homomorphism out of an initial algebra is the fold | `proof_db/a-homomorphism-out-of-an-initial-algebra-is-the-fold` |

There `mono` and `initial` are definitions with quantifiers. Here they are properties with axioms that say what they give for every arrow, so they can be supposed and used but not yet proved.

Already on the site as diagram rules, written independently: `mono_elim` (Cancelling a monomorphism),
`retract_mono` (A split monomorphism is a monomorphism), `comp_mono` (Monomorphisms compose).

Not redrawn, because drawing cannot yet do it: proving that an arrow is monic (`retract_mono`, `comp_mono`,
`lambek_mono`), pullbacks, and anything proved by rewriting one equation with another (`hom_id`, `hom_comp`,
`fold_refl`, `fold_fusion`, `lambek`).

Not copied from Aufbau: `mac_lane_pullback.mm0` and the `mac_lane_unfold*` and `pass_mac_lane_holes` files that
share its axioms. Its own header says it is not sound category theory.
