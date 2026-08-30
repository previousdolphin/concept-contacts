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

Every node carries a value `vᵢ` — what it is worth having available. Two factors:

```
vᵢ  =  demandᵢ  ×  leverageᵢ
```

**`demandᵢ` — application pull.** How much this concept is actually reached for.
Derived from the Application Ledger
([`04`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal)):
recent application events touching `i`, optionally boosted by declared upcoming
need (an exam, a project). This is the term that keeps the scheduler pointed at
the user's real life rather than at their logging habits.

**`leverageᵢ` — structural position.** The size of `i`'s downstream derivational
closure, plus one. A prerequisite that ten concepts are reconstructible through
is worth more per review minute than a leaf, because restoring it raises `R̃`
across everything it supports
([`2.6`](02-memory-model.md#26-facilitation-and-one-thing-deliberately-left-out)).

Both are computed, neither is user-assigned. That is the standard the site sets
for itself ("a computed figure, not a rating you assign yourself") and it should
apply here too.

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
| `demandᵢ` | application pull | how much node `i` is actually reached for |
| `leverageᵢ` | structural position | size of `i`'s downstream derivational closure, plus one |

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
each — plus three isolated trivia nodes at `R = 0.10`. All demand equal, so value
is pure leverage: `v_ROOT = 7`, everything else `1`. Budget: 2 reviews.

```
start objective                    =  7.699

graph-aware greedy
  pick 1: ROOT   (+3.844)
  pick 2: triv1  (+0.900)
  → ['ROOT', 'triv1']               = 12.443

naive lowest-R-first
  → ['triv1', 'triv2']              =  9.499

greedy beats thresholding by 31.0%
```

The mechanism, isolated: reviewing `ROOT` lifts each dependent's `R̃` from 0.591
to 0.707 **without touching their own `R`**, which stays at 0.45. Six nodes get
better for one review. Lowest-R-first cannot see this, because the three trivia
nodes look far more urgent — they are at `R = 0.10` — and they are, individually,
the most forgotten things in the graph. They are also worthless and connected to
nothing.

This is the concrete answer to "why not just use Anki": Anki is right about
*when* to review a card and has no way to be right about *which* cards matter.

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
   user finds hard tend to be hard.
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
