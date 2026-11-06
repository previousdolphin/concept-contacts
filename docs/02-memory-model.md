# 02 — The memory model

This document replaces the retention formula printed on the site and adds the
graph coupling that makes the model non-trivial. It is the load-bearing document:
[`03`](03-scheduling.md) and [`04`](04-ledgers.md) both compute on the quantities
defined here.

## 2.0 Symbols

| Symbol | Name | Range | Meaning |
|---|---|---|---|
| `t` | elapsed time | ≥ 0 days | since the last review of this node |
| `S` | stability | > 0 days | the interval at which retrievability falls to 0.9 |
| `D` | difficulty | [1, 10] | intrinsic resistance of this node to gaining stability |
| `R` | retrievability | (0, 1] | P(**immediate** unaided recall), node in isolation — what a timed recall probe measures |
| `R̃` | effective retrievability | (0, 1] | P(produce the concept **given working time**), using the graph — what a derivation or application probe measures |
| `R̃_deriv` | derivational retrievability | (0, 1] | intermediate: `R̃` over the prerequisite DAG alone, used to keep a node out of its own reconstruction |
| `ρ` | reconstruction probability | [0, 1] | P(rederive from neighbours \| forgotten) |
| `κ_e` | reconstruction coefficient | [0, 1] | how much edge type `e` supports rederivation |
| `w_ij` | edge strength | [0, 1] | current strength of the edge from `i` to `j` |
| `a_ij` | support | [0, 1] | `w_ij · κ_e`, the effective support along one edge |
| `g` | grade | {1,2,3,4} | again / hard / good / easy |
| `F` | curve constant | 19/81 | fixes `R(S) = 0.9`; from FSRS-5 |
| `DECAY` | curve exponent | −0.5 | shape of the forgetting curve |
| `θ` | target retention | (0, 1) | retrievability at which a review is due |
| `β_k` | model weights | — | fitted update-rule parameters (FSRS names these `w`; renamed here to avoid colliding with edge strength `w_ij`) |
| `v_i` | value | > 0 | worth of holding node `i` — defined in [`03`](03-scheduling.md#32-value) |

## 2.1 Why the site's formula is replaced

The site prints, at [`../index.html:264`](../index.html):

```
R = Σ (wᵢ · cᵢ) · e^(–t / s)
```

with `wᵢ` the weight of interval `i`, `cᵢ` correct recall at interval `i`, `t`
time since last recall, `s` a concept-specific stability. Three problems, in
increasing order of severity.

**(a) It counts past reviews twice.** `Σ(wᵢ·cᵢ)` is a weighted historical
accuracy. `s` is described as concept-specific stability, which — if it means
anything — is also estimated from that same recall history. Multiplying them
applies the history once as a level and again as a rate. A node with a long
correct streak gets credited for it in both factors, and the resulting number is
not a probability of anything.

**(b) Exponential decay is the wrong functional form.** `e^(−t/s)` is the
textbook Ebbinghaus cartoon, and the site is honest that it is modelling the
forgetting curve. But retention data is fit better by a power-law-shaped decay
than a pure exponential: forgetting is fast early and then flattens into a much
longer tail than an exponential permits. An exponential model systematically
under-predicts recall at long intervals, which means it will schedule reviews
that are not needed — precisely the cost the product is selling against.

**(c) It has no spacing effect, and therefore cannot justify its own scheduler.**
This is the fatal one. In the site's formula, nothing about *when* a review
happens changes what the review is worth. `cᵢ` records whether recall succeeded;
`t` resets. Review a concept ten minutes after learning it or ten days after, and
the model updates identically. But the entire pitch — "spaced micro-quizzes
surface the concept again shortly before you'd naturally forget it"
([`../index.html`](../index.html), step 2) — depends on the claim that timing
changes the value of a review. The formula on the methodology page contradicts
the product described four sections above it. Any scheduler built on it would be
arbitrary, because the model it optimises is indifferent to the choice.

Fixing (c) is not cosmetic. It requires the state variable that (a) and (b) also
need, which is why all three are repaired by the same replacement.

## 2.2 Node state: difficulty, stability, retrievability

Each node carries `D` and `S`, from which `R` is derived at any time. This is the
DSR decomposition used by the FSRS scheduler family, which is the current
state of the art for this exact problem and is what a serious implementation
should build on rather than reinvent.

The separation is the point: **`R` is what you can do right now, `S` is how long
that will last, and `D` is how hard it is to raise `S`.** The site's formula
collapses all three into one number, which is why it cannot express the spacing
effect — there is no "how long will this last" for timing to act on.

### Retrievability

```
R(t) = (1 + F · t/S)^DECAY           F = 19/81,  DECAY = −0.5
```

A power-form curve. `F` and `DECAY` are the FSRS-5 defaults, chosen so that
`R(S) = 0.9` exactly — which is what makes `S` interpretable as "the interval at
which this node decays to 90% recall". Verified: `R(0) = 1`, `R(S) = 0.9000`,
monotone decreasing, bounded in `(0, 1]`.

### Stability update on success

```
S' = S · (1 + e^{β₈} · (11 − D) · S^(−β₉) · (e^{β₁₀(1−R)} − 1) · h(g))
```

where `R` is retrievability **at the moment of review** and `h(g)` applies the
hard/easy multipliers. Three properties fall out, and each is a claim the site's
formula cannot make:

| Property | Mechanism | Measured |
|---|---|---|
| **Spacing effect** — reviewing later is worth more | `e^{β₁₀(1−R)}` grows as `R` falls | at `R=0.99`, gain ×1.22; at `R=0.60`, gain ×11.77 |
| **Difficulty penalty** — hard concepts gain less | `(11 − D)` | at `D=2`, ×4.44; at `D=10`, ×1.38 |
| **Diminishing returns** — well-known things gain proportionally less | `S^(−β₉)` | at `S=1`, ×4.02; at `S=400`, ×2.48 |

### Stability update on lapse

```
S' = min( S,  β₁₁ · D^(−β₁₂) · ((S+1)^{β₁₃} − 1) · e^{β₁₄(1−R)} )
```

The outer `min` enforces that a failed recall never increases stability — a
constraint FSRS-5 added and one worth stating explicitly, because the unclamped
form can otherwise reward failure at long intervals.

### Difficulty update

`D` moves on each review by grade, with mean reversion toward the difficulty of
an "easy"-graded first exposure, and is clamped to `[1, 10]`. Mean reversion
matters: without it, a run of bad days permanently marks a node as hard.

> **On the weights.** `β₈…β₁₄` above are the FSRS-5 default weight vector. They are a
> *starting prior*, not a result. Production systems refit them per user from
> review history, and doing so is a requirement here too, not an optimisation —
> see [`06`](06-evaluation-protocol.md). Any number in this document computed
> from default weights is illustrative of the model's *shape*, not a prediction
> about a real learner.

## 2.3 Worked example: the spacing effect is worth more than extra reviews

Same node, same grades (all "good"), two review policies. Massed: always wait
3.2 days. Spaced: always wait until `R` has fallen to 0.90 of the *current* `S`.

```
massed — 6 reviews over 19 days
  rev 1: wait  3.2d  R=0.899   S   3.17 →  11.19
  rev 2: wait  3.2d  R=0.968   S  11.19 →  18.65
  rev 3: wait  3.2d  R=0.980   S  18.65 →  25.77
  rev 4: wait  3.2d  R=0.986   S  25.77 →  32.68
  rev 5: wait  3.2d  R=0.989   S  32.68 →  39.42
  rev 6: wait  3.2d  R=0.991   S  39.42 →  46.03

spaced — 3 reviews over 50 days
  rev 1: wait  3.2d  R=0.899   S   3.17 →  11.19
  rev 2: wait 11.1d  R=0.901   S  11.19 →  35.21
  rev 3: wait 35.2d  R=0.900   S  35.21 → 101.70
```

Half the reviews, 2.21× the stability. This is the product's core promise made
quantitative, and it is unavailable to the model on the methodology page — under
`R = Σ(wᵢcᵢ)·e^(−t/s)` both policies produce six and three identical increments
respectively, with timing entering nowhere.

## 2.4 Reconstruction: why node state is not enough

Everything above treats nodes independently. It is the standard flashcard model,
and it is wrong in a specific way this product is named after.

Suppose you have forgotten what PCA does — `R = 0.22`, effectively gone. But you
still hold *eigenvector* and *eigenvalue* firmly, and you remember that PCA is
about finding the directions of greatest variance. You can rebuild it. Not
instantly, and not with certainty, but with a probability much greater than 0.22.

A per-item model scores this person identically to someone who has forgotten PCA
*and* eigenvectors *and* the connection. That is not a rounding error. It is the
difference between a gap and a hole, and it is the difference the word
"understanding" is usually pointing at.

## 2.5 Graph-coupled retrievability

Define effective retrievability as bare recall plus reconstruction on failure:

```
R̃ᵢ  =  Rᵢ + (1 − Rᵢ) · ρᵢ
```

`ρᵢ` is the probability of rederiving `i` from its neighbours given that direct
recall failed. It is a noisy-OR over incoming edges — each neighbour
independently offers a chance at reconstruction, and they combine as "at least
one works":

```
pass 1 — derivational subgraph only, in topological order:
  ρ_deriv,ᵢ  =  1 − ∏ over derivational parents j  (1 − a_ji · R̃_deriv,ⱼ)
  R̃_deriv,ᵢ =  Rᵢ + (1 − Rᵢ) · ρ_deriv,ᵢ

pass 2 — top level:
  ρ_assoc,ᵢ  =  1 − ∏ over symmetric neighbours j  (1 − a_ji · Rⱼ)      ← bare R
  ρᵢ         =  1 − (1 − ρ_deriv,ᵢ)(1 − ρ_assoc,ᵢ)
  R̃ᵢ         =  Rᵢ + (1 − Rᵢ) · ρᵢ
```

with `a_ji = w_ji · κ_type`. Noisy-OR rather than a sum because supports are
probabilities of independent reconstruction routes, and a sum would exceed 1 on
any well-connected node.

**The two-pass structure exists to stop a node supporting its own
reconstruction.** Derivational edges (`prerequisite`, `instance-of`) form a DAG
([`01`](01-what-is-a-concept.md#13-edges--the-part-the-site-is-missing)), so pass
1 can be evaluated exactly in topological order — no iteration cap, no damping
constant. Symmetric edges can cycle, so pass 2 evaluates them against
neighbours' **bare `R`**: if it used `R̃`, A would credit B's reconstruction while
B credited A's, and both would inflate each other around a loop with nothing
behind it.

Two separate leaks had to be closed here, and the second is the reason pass 1
exists at all:

1. **Pure symmetric cycles.** An earlier formulation iterated the whole
   recursion to a fixed point across all edge types, and a property check caught
   the D↔E analogy pair inflating both endpoints. Evaluating symmetric edges
   against bare `R` closes this.
2. **Mixed pairs.** That fix is *not* sufficient on its own. If `ρ_deriv` uses
   each parent's full `R̃` — as an earlier version of this document specified —
   then a pair carrying **both** a derivational and a symmetric edge still leaks:
   given `A →prereq B` and `B ↔analogy A`, node `B` inflates `R̃_A` through the
   analogy edge, and that inflated `R̃_A` then feeds `ρ_deriv,B`. Measured leak:
   `R̃_B = 0.4301` against `0.4040` for the same graph with the loop cut.

Pass 1 closes the second leak by computing a derivational-only `R̃_deriv` that
never touches a symmetric edge. A node's own `R` therefore cannot re-enter its
own `R̃` by any route. Verified to be exactly zero, not merely small.

Verified properties: `R̃ᵢ ≥ Rᵢ` always; `R̃ᵢ ≤ 1` always; a node with no incoming
edges has `R̃ = R` exactly; neither a pure symmetric cycle nor a mixed
derivational-plus-symmetric pair produces any self-support; and a cycle in the
prerequisite graph is **rejected** rather than silently damped (it indicates a
miscut ontology — see the merge rule in
[`01`](01-what-is-a-concept.md#the-dissociation-criterion)).

### Worked example

Five nodes. `A` → `B`, `C` (prerequisite); `B`, `C` → `D` (prerequisite); `D` ↔
`E` (analogy); `B` ↔ `C` (contrast).

| node | `R` | `R̃` | lift |
|---|---|---|---|
| A (linear transformation) | 0.95 | 0.950 | +0.000 |
| B (eigenvector) | 0.70 | 0.853 | +0.153 |
| C (eigenvalue) | 0.60 | 0.797 | +0.197 |
| D (PCA) | 0.22 | 0.704 | +0.484 |
| E (principal axis of an ellipse) | 0.40 | 0.437 | +0.037 |

`A` has no parents, so `R̃ = R` — the graph gives nothing to a root. `D` gains most, because it sits under two well-held prerequisites: forgotten as a fact,
recoverable as a derivation. `E` gains little, because its only support is a
symmetric analogy edge evaluated against `D`'s *bare* `R = 0.22` — the model
declines to let `E` borrow the reconstruction that `D` itself only has on loan.

Severing the graph collapses the effect, as it must:

```
D:  R = 0.22    R̃ = 0.704 (full edges)    0.349 (edges at 25% strength)    0.220 (no edges)
```

> **The κ values are free parameters and the largest source of uncertainty in
> this document.** `κ_prerequisite = 0.55` is an assumption, not a finding, and
> the +0.48 lift on `D` is large enough that getting κ wrong would visibly
> distort every ledger downstream. These must be *fit* against held-out recall
> outcomes, and [`06`](06-evaluation-protocol.md) treats the fitted graph model
> beating a no-graph baseline as a shipping gate rather than an expectation.

## 2.6 Facilitation, and one thing deliberately left out

Because `R̃` depends on neighbours, reviewing a node raises the effective
retrievability of everything downstream of it without those nodes being touched.
In the example graph, restoring `ROOT` to `R = 1.0` lifts each of its six
dependents from `R̃ = 0.591` to `R̃ = 0.707` while their own `R` stays at 0.45.
This is retrieval-induced facilitation, and it is the mechanism that makes
[`03`](03-scheduling.md) a genuinely different scheduler rather than Anki with a
graph drawn next to it.

**Retrieval-induced forgetting is not modelled.** Retrieving one item can
*suppress* competing related items — a real and well-replicated effect, and the
natural place for it here is the `contrast` edge type, where competition is
strongest. It is omitted because including it would add a second free parameter
per edge type in a model whose first set is not yet fitted, and because its sign
would partially cancel the facilitation term, making both harder to identify from
data. This is a deliberate deferral with a cost: if RIF is strong in practice,
this model will overstate the benefit of reviewing hub nodes. Listed as an open
problem in [`06`](06-evaluation-protocol.md#66-open-problems).

---

Next: [`03-scheduling.md`](03-scheduling.md) — choosing what to review.
