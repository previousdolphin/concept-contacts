# 00 — The argument

This document is the auditable spine of the specification: every claim the other
documents make, what kind of claim it is, what it rests on, and what would show
it to be false.

It exists because prose hides structure. A paragraph can assert something
empirical in the voice of something definitional, and nobody notices — including
the author. Three of the defects corrected in this specification were exactly
that: an assumption wearing the clothes of a result. Laying the claims out in a
table makes that category error visible at a glance, which no amount of careful
writing in `01`–`06` does on its own.

## How to read the claim register

Every claim carries a **type**, and the type determines what can be done with it:

| Type | Means | Can it be wrong? |
|---|---|---|
| **DEF** | definitional — true by construction, a choice about what words mean | Not false, but can be *useless*. Judge by whether it does work. |
| **EMP** | empirical — a factual claim about memory or about users | Yes. Must have a falsifier. |
| **ASM** | assumed — a free parameter or modelling choice, currently unjustified by data | Yes, and probably is, somewhere. |

The rule this document enforces: **no EMP claim without a named falsifier, and no
ASM claim presented as if it were DEF or EMP.** A specification that cannot say
which of its claims are assumptions is not a specification, it is a brochure.

---

## Definitional claims

These cannot be falsified. They are judged by whether they earn their
complexity.

| # | Claim | Where | Does it do work? |
|---|---|---|---|
| **DEF-1** | A concept is individuated by *dissociation*: two candidates are distinct iff recall on them comes apart under probing | [`01.1`](01-what-is-a-concept.md#11-the-individuation-problem) | Yes — converts an unanswerable semantic question into split/merge rules the system can run. Depends on EMP-6 to be operable. |
| **DEF-2** | A *contact* is a co-activation episode; edges are the accumulated residue of contacts | [`01.4`](01-what-is-a-concept.md#14-a-contact-is-a-co-activation-event) | Yes — it is the only mechanism by which edges get built at scale, and it yields the isolation signal. |
| **DEF-3** | An application event requires an external `artifact_ref` | [`04.3`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal) | Yes — it is the sole anchor outside the system. Also the most fragile commitment here (see OPEN-5). |
| **DEF-4** | Stability `S` is the interval at which retrievability falls to 0.9 | [`02.2`](02-memory-model.md#22-node-state-difficulty-stability-retrievability) | Yes — makes `S` interpretable in days rather than arbitrary units. |
| **DEF-5** | Acquisition = coverage; Retention = demand-weighted mean `R̃`; Application = count of referenced events | [`04`](04-ledgers.md) | Yes, but DEF-5 Acquisition is currently inert — it needs a reference graph that does not exist (OPEN-1). |
| **DEF-6** | `R` means immediate unaided recall; `R̃` means production given working time | [`02.0`](02-memory-model.md#20-symbols) | **Critically yes.** Conflating these made the central experiment untestable. Keeping them distinct is what gives each a measurable observable. |

---

## Empirical claims

Each needs data. Each has a falsifier.

| # | Claim | Where | Falsifier | Prior |
|---|---|---|---|---|
| **EMP-1** | Forgetting is better fit by a power-form curve than a pure exponential | [`02.1`](02-memory-model.md#21-why-the-sites-formula-is-replaced) | Exponential fits held-out recall as well or better | Strong — well established |
| **EMP-2** | **Review timing changes the value of a review**: reviewing at lower `R` produces a larger stability gain | [`02.2`](02-memory-model.md#22-node-state-difficulty-stability-retrievability) | Stability gain independent of review-time `R` | Strong — the spacing effect |
| **EMP-3** | Active retrieval strengthens memory more than re-reading | [`02`](02-memory-model.md), site methodology | Retrieval shows no advantage over restudy | Strong — the testing effect |
| **EMP-4** | Concepts are reconstructible from neighbours: `κ > 0` for at least one edge type | [`02.5`](02-memory-model.md#25-graph-coupled-retrievability) | Fitted `κ` indistinguishable from zero | Moderate — plausible, unmeasured |
| **EMP-5** | Graph-coupled `R̃` predicts rung 3–5 outcomes better than per-node `R` | [`06.1`](06-evaluation-protocol.md#gate-2--the-graph-term) | Gate 2: `graph` fails to beat `baseline-fsrs` on held-out log-loss | **Weak-to-moderate** — measured toy advantage is only 3.9% |
| **EMP-6** | Recall outcomes on genuinely distinct concepts dissociate observably, above noise | [`01.1`](01-what-is-a-concept.md#the-dissociation-criterion) | Facet-tagged probe histories show no stable dissociation structure | Moderate, and **untested** — DEF-1 is inoperable without it |
| **EMP-7** | An LLM can propose prerequisite edges at high precision | [`05.3`](05-measurement-and-probes.md#53-where-llms-do-the-work) | Precision against expert labels too low to use | Moderate |
| **EMP-8** | An LLM judge agrees with human graders on free-recall glosses above a usable κ | [`05.3`](05-measurement-and-probes.md#grading-free-recall) | Cohen's κ below threshold on the calibration set | Moderate |
| **EMP-9** | Graph-aware scheduling beats per-item thresholding on long-run demand-weighted retention | [`03.4`](03-scheduling.md#worked-example-where-this-diverges-from-thresholding) | Simulation or live comparison shows no advantage at matched budget | **Weak** — single-step toy gain is 3.9%, and that is the optimistic case |

---

## Assumptions

Free parameters and modelling choices. None is currently justified by data. This
is the list to read first when something behaves oddly.

| # | Assumption | Where | If wrong |
|---|---|---|---|
| **ASM-1** | `κ` values per edge type (`κ_prereq = 0.55`, …) | [`02.5`](02-memory-model.md#25-graph-coupled-retrievability) | **Largest single uncertainty.** A +0.48 lift on a forgotten node is big enough that mis-set `κ` distorts every ledger downstream |
| **ASM-2** | FSRS-5 default weights as priors | [`02.2`](02-memory-model.md#22-node-state-difficulty-stability-retrievability) | Mitigated — they are meant to be refit per user; the shapes matter more than the values |
| **ASM-3** | Reconstruction routes are **independent** (noisy-OR) | [`02.5`](02-memory-model.md#25-graph-coupled-retrievability) | `R̃` overestimates on well-connected nodes. Real routes share sub-steps, so this is likely optimistic |
| **ASM-4** | Symmetric edges contribute via neighbours' bare `R` | [`02.5`](02-memory-model.md#25-graph-coupled-retrievability) | This is a choice made to eliminate self-support, **not** a claim about memory. It understates symmetric support, deliberately |
| **ASM-5** | Retrieval-induced forgetting is negligible | [`02.6`](02-memory-model.md#26-facilitation-and-one-thing-deliberately-left-out) | Hub reviews are overvalued; `contrast` siblings decay faster than modelled |
| **ASM-6** | Type priors for cold start | [`03.5`](03-scheduling.md#35-cold-start) | Bad first intervals, which is where trust is lost earliest |
| **ASM-7** | `demand` alone is a sufficient value signal | [`03.2`](03-scheduling.md#why-structural-position-is-not-a-factor-here) | A prerequisite never directly applied gets `v = 0` and is reached only through its dependents' `R̃`. Believed correct — adding a structural term double-counts — but it is a choice, not a theorem |

---

## Dependency structure

What else fails when a claim fails. Read down the first column to find the
single points of failure.

| If this falls | Then this falls with it | Survives |
|---|---|---|
| **EMP-2** (spacing effect) | The scheduler is unmotivated — all timings equally good. `03` collapses entirely; `02`'s stability update loses its purpose. The product reduces to a passive tracker | The three ledgers, the contact graph, the isolation signal |
| **EMP-4 / EMP-5** (reconstruction) | `02.5`, the `R̃`-based retention index, the graph scheduling advantage. Fallback is per-node FSRS, named in [`06.1`](06-evaluation-protocol.md#gate-2--the-graph-term) | Node model, ledgers on `R`, isolation signal, structural reporting |
| **EMP-6** (dissociation observable) | DEF-1 becomes inoperable. Individuation reverts to the user's guess, split/merge never fire, and granularity error propagates into **every** metric | The memory model and scheduler, which do not care how nodes were cut |
| **EMP-7** (edge proposal) | Graphs cannot be built beyond hand-authored scale. Everything graph-dependent is capped at small ontologies | The node model and all per-node metrics |
| **EMP-8** (LLM judge) | Rungs 2–5 fall back to self-grading, and the "computed, not assigned" claim — the product's core differentiator — weakens badly | Rung-1 probes; the node model |
| **DEF-3 rejected by users** (referent friction) | `demand` starves → `v` degenerates toward uniform → the scheduler loses its pointer at real life, and `04.2`'s weighting stops discriminating | Everything measurable from probes alone |
| **ASM-3** (route independence) | `R̃` systematically overestimates on dense graphs; `κ` refit absorbs some of it | Model structure; the fix is a correlated-route term |

Two observations fall out of this table that are not obvious from reading
`01`–`06` in order:

**EMP-2 is the real foundation.** Not the graph. If timing does not change the
value of a review, there is nothing to schedule and the entire product is a
notebook with statistics. It is also the claim with the strongest evidence
behind it, which is why the site's original formula omitting it was the most
serious thing wrong with it.

**EMP-6 is the most underprotected claim in the specification.** It is doing as
much structural work as anything here — every per-node metric assumes the nodes
are cut correctly — and it has no evidence, no prior, and until the facet-tagging
requirement was added to [`05`](05-measurement-and-probes.md) it had no
mechanism by which evidence could even be collected.

---

## What would make this not worth building

Stated in advance, so the answer is not negotiated after the data arrives:

1. **EMP-2 fails.** Nothing survives that matters. Abandon.
2. **EMP-4, EMP-5 and EMP-9 all fail.** The graph adds nothing predictive and
   nothing operational. The honest product is FSRS with a good interface and the
   isolation signal — worth building, but it is not this specification, and it
   should not be sold as one.
3. **EMP-6 and EMP-8 both fail.** Nodes cannot be individuated on evidence and
   free recall cannot be graded. Every number becomes self-reported, which is the
   thing the product exists to replace.

Any single EMP failure other than EMP-2 leaves a smaller real product behind.
The combinations above do not.

---

## Open problems

Carried from [`06.6`](06-evaluation-protocol.md#66-open-problems), indexed for
reference from the tables above.

| # | Problem |
|---|---|
| **OPEN-1** | Where reference graphs come from — blocks DEF-5 Acquisition |
| **OPEN-2** | Cold start — ASM-6 |
| **OPEN-3** | Concept drift: the gloss written in month 1 is not what you mean in month 9 |
| **OPEN-4** | Retrieval-induced forgetting — ASM-5 |
| **OPEN-5** | Whether DEF-3's referent requirement survives real users |
| **OPEN-6** | Measuring this changes it, and there is no control group for your own life |

---

Next: [`01-what-is-a-concept.md`](01-what-is-a-concept.md).
