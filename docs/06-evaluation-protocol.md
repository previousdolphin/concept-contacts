# 06 — Evaluation protocol

Every preceding document is a hypothesis. This one says how to find out whether
they are true, and what to do when they are not. It is the document that decides
whether the graph model is a real improvement or an elaborate way of getting the
same answer as a flashcard app.

## 6.1 The central test

### First: two models, two observables

The obvious way to state the central claim is "`R̃` predicts recall better than
`R` does." That statement is **untestable as written**, and an earlier version of
this document was built on it.

`R` is the probability of immediate unaided recall. `R̃` adds the probability of
*rederiving* the concept from its neighbours, which takes minutes
([`02.5`](02-memory-model.md#25-graph-coupled-retrievability)). A timed recall
probe cuts the user off before derivation can happen, so it measures `R` — by
construction, not by accident. Scoring `R̃` against timed-recall outcomes
therefore guarantees it looks overconfident, and **the experiment would reject
the graph model even if the graph model were exactly right.** A falsification
protocol that cannot distinguish a false hypothesis from a mismeasured one is
not doing its job.

So the two quantities are tested separately, against the observables that
actually correspond to them ([`05.2`](05-measurement-and-probes.md#52-the-probe-ladder)):

| Quantity | Claim | Outcome variable |
|---|---|---|
| `R` | per-node DSR predicts immediate recall | rung 1–2 probe outcomes |
| `R̃` | graph coupling predicts reconstruction | rung 3–5 probe outcomes (derivation, application, transfer) |

**Setup.** Collect review logs: `(node, timestamp, elapsed, rung, grade,
latency)` plus the graph at review time. Fit on a prefix, predict held-out later
reviews. Latency and rung are not optional columns — without them the two
outcome variables cannot be separated at all.

**Models compared.**

| Model | Description |
|---|---|
| `baseline-fixed` | fixed intervals, no model — the floor |
| `baseline-fsrs` | per-node DSR, no graph — **the model to beat** |
| `graph` | `R̃` with fitted κ per edge type |

**Metrics.** Log-loss on the binary outcome, primary. Calibration — reliability
curve and Brier score — reported alongside, because a model that predicts well
on average while being badly calibrated at the extremes will produce bad
schedules regardless of its log-loss.

### Gate 1 — the node model

> `baseline-fsrs` must beat `baseline-fixed` on held-out rung 1–2 outcomes.

This is the low bar, and it is near-certain to pass; FSRS is well validated. It
is listed because if it *fails*, the data collection is broken and nothing
downstream can be trusted.

### Gate 2 — the graph term

> Ship the graph term only if `graph` beats `baseline-fsrs` on held-out **rung
> 3–5** outcomes, by a margin that survives per-user cross-validation.

Not "if it looks promising". The graph adds a free parameter per edge type on top
of an already-flexible model, so it will fit training data better whether or not
the mechanism is real. Only held-out performance distinguishes those cases.

A secondary check worth running: `graph` should **not** beat `baseline-fsrs` by
much on rung 1–2 outcomes. The graph term models reconstruction, and
reconstruction is not available in a timed recall probe, so a large gain there
would indicate the κ parameters are absorbing variance they have no mechanistic
right to — the model fitting better for the wrong reason.

**And the possibility that it fails.** It might, and the prior should not be
high. The measured advantage of graph-aware scheduling over per-item
thresholding on a favourable toy graph is **3.9%**
([`03.4`](03-scheduling.md#worked-example-where-this-diverges-from-thresholding)),
and an effect that small on a graph built to show it off may not survive real
data, real noise, and unfitted κ.

If gate 2 fails, the finding is worth having. The fallback is per-node FSRS with
the graph retained for two things that stand on their own without the
reconstruction term: **demand propagation is not among them** — that was removed
as double-counting ([`03.2`](03-scheduling.md#why-structural-position-is-not-a-factor-here)) —
but the **isolation signal** ([`04.3`](04-ledgers.md#applications-are-contacts))
and the **structural reporting** of which concepts are load-bearing both do.
That is a real product. It is a more modest one, and it is named here in advance
so the gate is not quietly renegotiated once the data arrives.

## 6.2 Ablations

Given the graph model beats baseline, isolate *what* is carrying the gain:

| Ablation | Question |
|---|---|
| `κ_prerequisite = 0`, others fitted | Is derivational reconstruction doing the work, or associative? |
| Derivational edges only | Do symmetric edges contribute at all? |
| Uniform value weights | Is the value function ([`03.2`](03-scheduling.md#32-value)) earning its complexity? |
| Shuffled edges | **The null test.** A random graph with the same degree distribution must *not* improve prediction. If it does, the gain is a capacity artifact and the whole model is unfalsified noise. |
| Demand weighting restored to `demand × leverage` | Confirms the double-count: the measured scheduler advantage should jump from ~3.9% to ~31% on the [`03.4`](03-scheduling.md#worked-example-where-this-diverges-from-thresholding) graph with no change in actual behaviour. A useful regression test against the error being reintroduced. |

The shuffled-edge control is the most important row and the one easiest to skip.

## 6.3 Component evals

The LLM components from [`05.3`](05-measurement-and-probes.md#53-where-llms-do-the-work)
each need their own measurement. They are graded against human judgement, not
against each other.

| Component | Metric | Gate |
|---|---|---|
| Concept extraction | Precision/recall vs. human-extracted concepts on a shared corpus | Granularity error rate below an agreed bound |
| Edge proposal | Precision against expert-labelled prerequisite pairs | **High precision required, recall secondary** — a false edge corrupts `R̃` downstream, a missing edge only forgoes a lift |
| Probe generation | Human rating of validity; % answerable from the prompt alone | Near-zero self-answering probes |
| Gloss grading | Cohen's κ vs. human graders on a held-out calibration set | κ above threshold or the judge does not update `R` ([`05.3`](05-measurement-and-probes.md#grading-free-recall)) |

The asymmetry in edge proposal is worth restating: precision and recall are not
equally costly here. A wrong prerequisite edge raises effective retrievability
for everything beneath it, so the system reports knowledge as recoverable through
a derivation that does not exist — a silent, structural, self-flattering error,
which is the worst kind this product can make.

## 6.4 Before any user data: synthetic learners

The above needs real review logs, which do not exist yet. Everything can be
rehearsed first.

**One thing cannot be rehearsed, and must be built before the first user:** the
audit set ([`04.2`](04-ledgers.md#this-index-cannot-be-used-to-evaluate-the-scheduler)).
The value-weighted retention index is the scheduler's own objective, so it
cannot evaluate the scheduler — following the queue raises it by construction.
The unbiased estimate comes from concepts sampled uniformly, probed on a
schedule the optimiser neither controls nor sees, and excluded from the
objective. Retrofitting that later is not possible: once the optimiser has been
running, there is no untouched sample left to draw.

**Simulation.** Generate synthetic learners with known `D`, `S` per node and a
known ground-truth graph. Simulate reviews under a policy. Then check that the
fitting procedure **recovers the parameters it was given**. If it cannot recover
known κ from data generated by its own model, it will certainly not recover
anything from real users, and that failure is worth discovering before shipping
rather than after.

**Policy comparison in simulation.** Run graph-aware greedy
([`03.4`](03-scheduling.md#34-greedy-selection)) against per-item thresholding on
simulated learners under matched review budgets, measuring value-weighted
retention over a long horizon. The 31% single-step gain in
[`03.4`](03-scheduling.md#worked-example-where-this-diverges-from-thresholding)
is a one-shot objective difference on a hand-built graph. It is an illustration
of the mechanism, **not** evidence about long-run performance, and should not be
cited as though it were.

## 6.5 Reproducing the worked examples

Every number in [`02`](02-memory-model.md) and
[`03`](03-scheduling.md) was computed, not asserted, by a harness that implements
the update rules and asserts the model's claimed properties:

- `R(0) = 1`, `R(S) = 0.9`, monotone decreasing, bounded in `(0,1]`
- Stability gain strictly increasing as review-time `R` falls (spacing effect)
- Stability gain strictly decreasing in `D`; multiplier decreasing in `S`
- `S' ≤ S` on every lapse, across the parameter grid
- `R̃ ≥ R` and `R̃ ≤ 1` for every node; `R̃ = R` exactly for a node with no in-edges
- A cycle in the prerequisite graph raises an error rather than being damped
- A pure symmetric cycle produces no circular self-support
- **A mixed derivational-plus-symmetric pair produces no self-support either** —
  asserted to be exactly zero, which is what the two-pass formulation in
  [`02.5`](02-memory-model.md#25-graph-coupled-retrievability) is for
- Severing edges returns `R̃` to `R`

That harness is not committed — it is a verification tool, not a product — but
it is small, and rebuilding it from [`02`](02-memory-model.md) is a genuinely
useful exercise for anyone extending the model, since the property list above is
what any reimplementation must satisfy.

It has now caught two real design errors, both self-support leaks in the
reconstruction term. The first: the original formulation iterated the recursion
over all edge types and let symmetric pairs inflate each other around a cycle.
The second, found only after the first was "fixed": evaluating `ρ_deriv` against
parents' full `R̃` still leaked when a pair carried both a derivational and a
symmetric edge. Both are closed by the two-pass formulation in
[`02.5`](02-memory-model.md#25-graph-coupled-retrievability).

The pattern is worth noting for anyone extending this: **every error the harness
has caught was a quantity feeding back into itself.** That is the failure mode
to write assertions against first.

## 6.6 Open problems

Carried honestly rather than resolved. Roughly in order of how much they threaten
the design.

**1. Where reference graphs come from.** Acquisition-as-coverage
([`04.1`](04-ledgers.md#41-acquisition--from-a-count-to-coverage)) needs a
denominator defining a domain. Curated is expensive and opinionated;
LLM-generated is cheap and unvalidated; population-aggregated encodes the median
user's blind spots as the definition of the field. Unresolved, and until it is,
Acquisition should show a labelled candidate count rather than a fake percentage.

**2. Cold start.** New nodes have unfitted `D` and `S`, and are not yet
individuated ([`01`](01-what-is-a-concept.md#what-this-rules-out)). The type and
neighbour priors in [`03.5`](03-scheduling.md#35-cold-start) are assumptions with
no data behind them. This is where spaced-repetition systems do their most
visible damage, because a wrong first interval is obvious to the user and costs
trust early.

**3. Concept drift.** The gloss written in month one is not what the user means
in month nine. Understanding deepens, and the stored reference the judge grades
against goes stale. But glosses cannot be freely editable either, or the freeze
in [`05.4`](05-measurement-and-probes.md#54-the-subject-is-also-the-experimenter)
fails. Versioned glosses with a deliberate revision ritual is the obvious
direction; whether it works is untested.

**4. Retrieval-induced forgetting.** Omitted from
[`02.6`](02-memory-model.md#26-facilitation-and-one-thing-deliberately-left-out)
with a stated cost: if RIF is strong, the model overstates the benefit of
reviewing hub nodes. Testable — look for elevated lapse rates on `contrast`
siblings of recently-reviewed nodes — but not tested.

**5. Whether the Application Ledger's referent requirement survives users.** The
`artifact_ref` requirement in
[`04.3`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal)
is the spec's sharpest commitment and its most fragile. It is more friction than
most people will accept for a self-tracking tool, and the likely outcome is that
the Application Ledger stays near-empty — which would starve `demandᵢ` and
degrade the value function to pure structural leverage. Partial mitigations exist
(integrations that harvest referents automatically from commits, documents, and
messages rather than asking the user to paste them), but they are unbuilt and
they trade friction for surveillance, which is its own product decision.

**6. Whether measuring this changes it.** The tool asks users to log concepts,
which changes what they attend to; then measures what they retain, which changes
what they log. There is no control group for your own life. This is not solvable,
only disclosable, and the honest framing is that the numbers describe a
relationship between the user and the tool, not a fact about a mind.

---

Back to [`README.md`](README.md).
