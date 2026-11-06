# 03 — Scheduling: what to review, and why it isn't Anki

The site promises "spaced micro-quizzes [that] surface the concept again shortly
before you'd naturally forget it" ([`../index.html`](../index.html), step 2).
That is a description of per-item thresholding — the Anki/SuperMemo policy — and
it is a good policy. It is also not the one this model implies.

## 3.1 The baseline it improves on

Standard spaced repetition schedules each item independently: review node `i`
when `Rᵢ(t)` falls to a target retention θ (commonly 0.9; see the symbol table in
[`02`](02-memory-model.md#20-symbols)). Under the model in
[`02`](02-memory-model.md) that means

```
review i at   t = (S/F)(θ^(1/DECAY) − 1)
```

This is optimal under one assumption: **that items are independent.** Section
[`2.5`](02-memory-model.md#25-graph-coupled-retrievability) says they are not.
Once `R̃ᵢ` depends on neighbours, two things break:

1. **Reviewing `j` changes `R̃ᵢ`** for everything downstream of `j`, so per-item
   due dates are computing against a quantity that other reviews move.
2. **Not all nodes are worth the same.** Thresholding treats a leaf and a
   prerequisite carrying ten dependents as equally urgent at equal `R`. They are
   not, and the graph says by how much.

## 3.2 Value

Every node carries a value `vᵢ` — what it is worth having available:

```
vᵢ  =  demandᵢ
```

**`demandᵢ` — application pull.** How much this concept is actually reached for.
Derived from the Application Ledger
([`04`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal)):
recent application events touching `i`, optionally boosted by declared upcoming
need (an exam, a project). This is the term that keeps the scheduler pointed at
the user's real life rather than at their logging habits. It is computed, not
user-assigned — the standard the site sets for itself ("a computed figure, not a
rating you assign yourself").

### Why structural position is *not* a factor here

The obvious move is to multiply demand by **leverage** — the size of a node's
downstream derivational closure — on the reasoning that a prerequisite ten
concepts depend on is worth more per review minute than a leaf. An earlier
version of this document did exactly that.

It double-counts. The objective below is `Σᵢ vᵢ · R̃ᵢ`, and `R̃` **already**
propagates a review of a hub to everything beneath it
([`2.6`](02-memory-model.md#26-facilitation-and-one-thing-deliberately-left-out)).
A hub therefore earns its keep twice: once through the lift it gives its
dependents' `R̃`, and again through a weight on its own term that encodes the
same dependents. Measured on the example in
[`3.4`](#worked-example-where-this-diverges-from-thresholding), the
double-counting inflated the scheduler's apparent advantage from **3.9% to
31.0%** — roughly eight-fold.

So structural benefit flows through `R̃` propagation and nowhere else. This is
not a loss: the scheduler still prefers the hub, because lifting six dependents
is genuinely worth more than lifting one leaf, and the objective can see that
without any help from the value function. Leverage survives as a **reporting
diagnostic** — "these are your load-bearing concepts" is useful to show a user —
but it never enters the maths.

## 3.3 The objective

Given a review budget `B` (in minutes, or in cards), choose the set `A` of nodes
to review that maximises expected value-weighted effective retrievability:

```
maximise    f(A) = Σᵢ vᵢ · R̃ᵢ(A)        subject to    cost(A) ≤ B
```

where `R̃ᵢ(A)` is effective retrievability after the reviews in `A` land.

Symbols added here, on top of the table in
[`02.0`](02-memory-model.md#20-symbols):

| Symbol | Name | Meaning |
|---|---|---|
| `A` | review set | the nodes selected for review this session |
| `B` | budget | available review capacity, in minutes or cards |
| `f(A)` | objective | value-weighted effective retrievability after `A` |
| `demandᵢ` | application pull | how much node `i` is actually reached for; `vᵢ = demandᵢ` |

### On submodularity

`f` has the shape of a weighted noisy-OR coverage function, and functions of that
form are monotone submodular — each additional review helps less once its
neighbours are already covered — which would license the greedy algorithm below
with the standard `(1 − 1/e)` approximation guarantee.

**That guarantee should be claimed only for the linearised single-step
objective.** Folding in the stability dynamics of
[`2.2`](02-memory-model.md#22-node-state-difficulty-stability-retrievability)
makes the true multi-period problem non-submodular in general: reviewing a node
*later* can be worth more than reviewing it now (the spacing effect), which
violates the diminishing-returns structure the bound rests on. So: greedy is
well-motivated and cheap, the bound is real for the one-shot relaxation, and
anyone who needs a guarantee over a multi-day horizon does not have one from
this argument. Stated plainly because it would be easy to overclaim here.

## 3.4 Greedy selection

```
function select_reviews(nodes, edges, values, budget):
    A ← ∅
    while cost(A) < budget:
        best ← argmax over i ∉ A of  [ f(A ∪ {i}) − f(A) ] / cost(i)
        if no candidate improves f: break
        A ← A ∪ {best}
    return A
```

`f` is recomputed by the exact topological pass from
[`2.5`](02-memory-model.md#25-graph-coupled-retrievability), so each evaluation
is `O(V + E)` and the loop is `O(B · V · (V + E))`. For a personal graph of a few
thousand nodes this is trivially fast; for the team-scale "shared concept graphs"
the site advertises, it needs the standard lazy-greedy optimisation, which is
exact for submodular `f` and typically an order of magnitude faster.

### Worked example: where this diverges from thresholding

A graph with one hub — `ROOT` at `R = 0.55` with six dependents at `R = 0.45`
each — plus three isolated trivia nodes at `R = 0.10`. Demand is uniform, so
`vᵢ = 1` for every node and the graph structure is the *only* thing
distinguishing them. Budget: 2 reviews.

```
start objective                    =  4.399

graph-aware greedy
  pick 1: ROOT   (+1.144)
  pick 2: triv1  (+0.900)
  → ['ROOT', 'triv1']               =  6.443

naive lowest-R-first
  → ['triv1', 'triv2']              =  6.199

greedy beats thresholding by 3.9%
```

**3.9% is a modest result and it should be read as one.** It is the honest size
of the graph effect on this graph at this budget, with no help from a value
function that smuggles the same structure in twice. The earlier 31% figure was
mostly the double-count described in [`3.2`](#why-structural-position-is-not-a-factor-here).

The mechanism, isolated: reviewing `ROOT` lifts each dependent's `R̃` from 0.591
to 0.707 **without touching their own `R`**, which stays at 0.45. Six nodes get
better for one review. Lowest-R-first cannot see this, because the three trivia
nodes look far more urgent — they are at `R = 0.10` — and they are, individually,
the most forgotten things in the graph. They are also worthless and connected to
nothing.

This is the concrete answer to "why not just use Anki": Anki is right about
*when* to review a card and has no way to be right about *which* cards matter.
The answer is real but small — a few percent on a favourable toy graph. Whether
it is worth the modelling complexity on real data is exactly what the gate in
[`06`](06-evaluation-protocol.md#61-the-central-test) is for, and it is entirely
possible the answer is no.

## 3.5 Cold start

A newly captured node has no review history, so `D` and `S` are unfitted, and
under [`01`](01-what-is-a-concept.md#what-this-rules-out) it is not yet even
individuated. Priors, in order of preference:

1. **Type prior.** Initial `S` and `D` by `type`
   ([`01`](01-what-is-a-concept.md#12-node-schema)) — a `procedure` starts more
   stable than an arbitrary `fact`; a `schema` starts with a low prior on
   isolated recall because recall is the wrong probe for it.
2. **Neighbour statistics.** If the node arrives with proposed prerequisite
   edges, inherit a difficulty prior from its parents. Concepts in a chain the
   user finds hard tend to be hard. A new node also starts with `demand = 0`, so
   it is reachable by the scheduler only through the `R̃` it lends its dependents
   until its first application event — which is correct, but means a freshly
   captured concept with no dependents and no applications will sit unreviewed
   unless the user declares upcoming need.
3. **Population prior.** Failing both, the fitted population mean.

The honest caveat: priors 1 and 2 are assumptions with no data behind them here,
and cold start is where a spaced-repetition system does most of its visible
damage — a bad initial `S` produces a first interval that is obviously wrong to
the user and costs their trust early. Listed in
[`06`](06-evaluation-protocol.md#66-open-problems).

## 3.6 What the user should be shown

One consequence of scheduling on `R̃` rather than `R` is worth designing for
deliberately. The system will sometimes decline to review a concept the user has
genuinely forgotten, because it judges the concept reconstructible from its
neighbours. If that judgement is wrong, the user experiences it as the tool
losing track of something they know they don't know.

So the queue should be inspectable: when a node is skipped for reconstruction,
the reason ("recoverable from *eigenvector*, *eigenvalue*") should be visible and
overridable. A one-click "no, I've actually lost this" is both a good affordance
and a labelled training signal for fitting κ
([`06`](06-evaluation-protocol.md)) — the user correcting the model is the
cheapest data the system will ever get.

---

Next: [`04-ledgers.md`](04-ledgers.md) — the three ledgers, rebuilt.
