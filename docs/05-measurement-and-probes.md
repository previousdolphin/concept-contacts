# 05 — Measurement and probes

Everything in [`02`](02-memory-model.md), [`03`](03-scheduling.md), and
[`04`](04-ledgers.md) consumes one input: a grade `g` on a probe. If that input
is bad, the sophistication downstream is decoration. This document specifies
where grades come from and what they can be trusted to mean.

The site treats this as solved — "short, spaced retrieval checks estimate how
much of each concept survives" — and moves on. It is the least solved part.

## 5.1 A probe measures probe performance

The foundational caveat, stated once and load-bearing throughout: **a probe does
not measure knowledge. It measures performance on that probe.** Everything the
model calls `R` is really "probability of passing a probe of this kind", and the
gap between the two is where measurement validity lives or dies.

Three specific ways the gap opens:

- **Cue learning.** Ask the same question repeatedly and the user learns the
  question, not the concept. Recall becomes conditioned on a cue that exists
  nowhere but inside the tool.
- **Format fluency.** A user who always sees cloze deletions gets good at cloze
  deletions. Their `R` rises. Their ability to produce the concept unprompted, in
  real work, may not have moved.
- **Recognition masquerading as recall.** Anything multiple-choice measures
  recognition, which is a much easier operation and decays far more slowly. A
  system built on recognition probes will report high retention for knowledge
  that is not available for use.

Four design responses, all of which cost something:

1. **Probes are generated at capture and held out.** The probe set is written
   when the concept is logged, before any review, and individual probes are not
   shown until scheduled. This prevents the user from studying toward the
   specific question.
2. **Every probe is facet-tagged.** Each probe records which element(s) of the
   gloss it targets. This is not bookkeeping: the split rule in
   [`01`](01-what-is-a-concept.md#the-dissociation-criterion) fires when a node's
   probes dissociate — reliably passing some facets and failing others — and
   that is **unobservable unless probes are facet-resolved from the start.** A
   probe set written against the node as an undifferentiated whole can never
   expose the boundary it would be split along, so the individuation criterion
   that the whole ontology rests on would never fire. The rubric in
   [5.3](#grading-free-recall) already scores content elements rather than
   resemblance, so the data exists; facet-tagging is what makes it addressable.
3. **Format rotation.** Each review draws a probe of a *different* form than the
   last. Costs probe-generation effort; buys resistance to format fluency.
4. **Recognition probes are never used to update `R`.** They may be used for
   low-stakes warm-ups. They do not feed the model.

## 5.2 The probe ladder

Different concept types ([`01`](01-what-is-a-concept.md#12-node-schema)) are
testable at different rungs, and the rungs are not interchangeable.

| Rung | Form | Tests | Measures | Valid for |
|---|---|---|---|---|
| 1. Cued recall | prompt → definition | availability under a cue | `R` | `fact`, `definition` |
| 2. Free recall | "what is X, in your words" | availability, unaided | `R` | `fact`, `definition`, `procedure` |
| 3. **Derivation** | "you may work it out — show your reasoning" | **reconstructability** | **`R̃`** | any type with incoming edges |
| 4. Application | a problem requiring the concept | usability | `R̃` | `procedure`, `heuristic`, `schema` |
| 5. Transfer | a problem in an unfamiliar surface form | structural understanding | `R̃` | `schema`, `heuristic` |

**Rung 3 exists because `R` and `R̃` are not the same quantity and cannot be
measured by the same probe.** `R` is the probability of immediate unaided recall;
`R̃` adds the probability of *rederiving* a forgotten concept from its
neighbours ([`02.5`](02-memory-model.md#25-graph-coupled-retrievability)), and
derivation takes minutes. A timed recall probe measures `R` by construction — it
cuts the user off before reconstruction can happen. Without a rung that permits
derivation and times it, the graph term in `02` has **no observable at all**, and
the central experiment in [`06`](06-evaluation-protocol.md#61-the-central-test)
is testing it against the wrong outcome variable.

A derivation probe records three things: whether the user produced the concept,
how long it took, and — where the reasoning is shown — which neighbours they
went through. That last field is the direct training signal for the `κ`
coefficients, which are otherwise the least-constrained parameters in the model.

**The critical claim: rungs 1–2 cannot distinguish a held schema from a
memorised sentence.** If a user writes a good gloss for "principal-agent problem"
and can reproduce it on demand, that establishes they retain the gloss. It
establishes nothing about whether they would recognise a principal-agent problem
in a situation not labelled as one. Only rungs 4–5 touch that, and they are
expensive — they need a generated problem, they take minutes rather than seconds,
and they cannot be graded by string comparison.

This has a product consequence the site's "takes seconds per concept" framing
does not survive: **the concepts most worth tracking are the ones cheapest probes
cannot measure.** A system that only runs rungs 1–2 will systematically report
its best numbers for its least valuable content. The reasonable compromise is a
budget split — most reviews at rungs 1–2, a scheduled minority at 3–5 for
high-demand nodes — with the explicit understanding that `R` for a `schema` node
is only as good as its last transfer probe.

## 5.3 Where LLMs do the work

The graph in [`01`](01-what-is-a-concept.md) cannot be hand-built. Nobody is
authoring prerequisite edges over two thousand concepts, and the probe ladder
above cannot be hand-written either. Language models are what make this design
tractable at all, and they are also four new failure surfaces. Each is a
component with its own eval ([`06`](06-evaluation-protocol.md#63-component-evals)).

| Component | Job | Dominant failure mode |
|---|---|---|
| **Concept extraction** | source material → candidate nodes | Wrong granularity — extracts headings, or shatters one idea into six |
| **Edge proposal** | node pairs → prerequisite / analogy edges | Plausible-but-false prerequisites; a wrong edge silently inflates `R̃` for everything downstream |
| **Probe generation** | node + type → probes at rungs 1–4 | Probes answerable from the prompt's own wording; transfer probes that are really rung-2 in costume |
| **Gloss grading** | user's free recall + reference gloss → grade | Rewarding fluent prose over correct content; drift across sessions |

Edge proposal deserves emphasis. A hallucinated prerequisite edge is not a
cosmetic error — it enters `ρ_deriv` in
[`2.5`](02-memory-model.md#25-graph-coupled-retrievability) and raises effective
retrievability for every node beneath it. The system would then report knowledge
as reconstructible via a derivation that does not exist. Proposed edges should
therefore be treated as *candidates* pending confirmation, either by user
approval or by co-occurrence evidence from real contacts, and unconfirmed edges
should carry reduced `w` until they earn it.

### Grading free recall

Rung 2 produces prose, which must be graded against the user's own stored gloss.
This is an LLM-judge setup, with the usual requirements and one addition:

- **A rubric**, not a similarity score. Semantic similarity rewards fluent prose
  that misses the point. The rubric should score content elements present, not
  resemblance.
- **A calibration set.** A few hundred human-graded responses, held out.
- **Reported agreement.** Cohen's κ against human grades, published in the
  product, tracked over time.
- **Agreement is a shipping gate.** Below an agreed κ, the judge does not update
  `R` and rung 2 falls back to user self-grading with that fact disclosed. An
  ungraded judge is an unmeasured instrument, and an unmeasured instrument
  feeding a model whose entire pitch is measurement is not defensible.

## 5.4 The subject is also the experimenter

In every other measurement system, the person being measured is not the person
running the instrument. Here they are the same person, they want a good score,
and they control the inputs. This is a structural problem, not a user-quality
problem, and it needs mechanical answers rather than good intentions.

| Attack | Mechanism | Countermeasure |
|---|---|---|
| Gloss editing after seeing a probe | Rewrite the gloss to match what you just failed to recall | Glosses are versioned and frozen while a probe is outstanding; a post-hoc edit marks the review as ungraded |
| Generous self-grading | Rate your own vague answer as correct | Rungs 2–5 are judge-graded, not self-graded; self-grading is disclosed where used |
| Easy-material bias | Log only what is easy to log and to recall | Value weighting ([`04`](04-ledgers.md#42-retention--value-weighted-not-a-flat-mean)) demotes it |
| Application inflation | Claim applications that didn't happen | `artifact_ref` required ([`04`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal)) |
| Review-timing selection | Review early, while `R` is still high, to keep grades good | The scheduler owns timing; early reviews are recorded but weighted by their actual `R` ([`2.2`](02-memory-model.md#22-node-state-difficulty-stability-retrievability)), which is where the model already handles this correctly |

The last row is a small elegance worth noting: the spacing-effect term means an
early review *automatically* earns a small stability gain. The model does not
need a special rule against reviewing too early, because it already prices it.

## 5.5 What honest reporting looks like

Given all of the above, a retention index is a point estimate from a noisy,
sparsely-sampled, self-administered instrument. Reporting it as "64%" — a clean
two-digit number, as the site does — overstates its precision by a wide margin.

The specification's position: **report intervals, not points.** A node reviewed
twice has enormous uncertainty in its `S`; a node reviewed twenty times has
little. That difference is knowable and should be shown. A retention index of
"55–70%, based on 12 reviewed concepts" is less impressive and considerably more
honest than "64%", and honesty about measurement is the product's only real
differentiator — every competitor can also show a green ring.

---

Next: [`06-evaluation-protocol.md`](06-evaluation-protocol.md) — how to find out
whether any of this is true.
