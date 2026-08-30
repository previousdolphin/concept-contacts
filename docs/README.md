# Concept Contacts — theory of concept tracking

This directory is the specification the marketing site gestures at. The site
([`../index.html`](../index.html)) sells a product with three ledgers, spaced
retrieval, and a retention formula. It does not say what a concept *is*, how the
formula was derived, or what would count as evidence that any of it works. These
documents do.

**Status:** design specification. No implementation exists in this repository —
the site is a static page with hardcoded numbers. Nothing here has been validated
against user data, and [`06-evaluation-protocol.md`](06-evaluation-protocol.md)
is explicit about what would have to be measured before any of it ships.

---

## The thesis in one page

The site describes a **list**: concepts get logged, quizzed, and counted. But the
product is called *Concept **Contacts***, and a list has no contacts in it. That
gap is not a naming accident — it is the whole design.

Knowledge is not a set of independently-decaying items. You can rederive a
forgotten result from its prerequisites. Recalling one idea drags a neighbour up
with it. A definition you hold in isolation and a definition wired into ten other
things are not the same possession, even at identical quiz scores. A model that
scores concepts one at a time cannot see any of this, and so cannot tell the
difference between a person who knows a field and a person who has memorised its
glossary.

So this specification makes three moves.

**1. A concept is individuated by dissociation, not by vocabulary.**
Whether "Bayes' theorem" is one concept or five is not a matter of taste. Two
candidate concepts are distinct if and only if recall performance on them comes
apart under probing. That gives a mechanical split/merge rule instead of leaving
granularity to the user's mood. → [`01`](01-what-is-a-concept.md)

**2. A *contact* is a co-activation event, and the edge is the memory.**
The primary object is not the concept but the episode in which two concepts were
used together. Contacts create and strengthen edges; edges are what make a
concept usable. A node with a perfect recall score and no contacts is inert, and
the system should say so. → [`01`](01-what-is-a-concept.md),
[`04`](04-ledgers.md)

**3. Retrievability is not independent across nodes.**
Node-level memory state is necessary but not sufficient. Effective retrievability
must include a reconstruction term over neighbours, review of one node must
partially credit the nodes it supports, and scheduling therefore becomes
constrained optimisation over a graph rather than per-card thresholding.
→ [`02`](02-memory-model.md), [`03`](03-scheduling.md)

Everything else in these documents serves one of those three. If a section does
not, it should be cut.

---

## What this supersedes

The site prints this at [`../index.html:264`](../index.html):

```
R = Σ (wᵢ · cᵢ) · e^(–t / s)
```

It is replaced by the model in [`02-memory-model.md`](02-memory-model.md), for
three reasons given in full there. The short version: it multiplies a historical
accuracy by a decay term and so counts past reviews twice; exponential decay is
the wrong functional form; and — fatally — nothing in it makes *when* you review
change how much you gain, so it cannot motivate the spaced scheduler the same
page is advertising.

The site copy is left as-is. It is generated marketing collateral, and rewriting
it is a separate decision from getting the theory right.

---

## Reading order

| # | Document | What it settles |
|---|---|---|
| 01 | [What is a concept](01-what-is-a-concept.md) | Individuation, node and edge schema, the definition of a contact |
| 02 | [Memory model](02-memory-model.md) | Per-node DSR state, graph-coupled retrievability, worked numbers |
| 03 | [Scheduling](03-scheduling.md) | What to review under a budget, and why it isn't Anki |
| 04 | [Ledgers](04-ledgers.md) | The site's three ledgers rebuilt on the graph |
| 05 | [Measurement and probes](05-measurement-and-probes.md) | Probe design, LLM grading, validity threats |
| 06 | [Evaluation protocol](06-evaluation-protocol.md) | How to falsify all of the above; open problems |

Read `01` and `02` in order — everything downstream depends on the notation they
fix. `03`, `04`, and `05` are independent of each other. `06` is the one that
decides whether any of this is real.

## Conventions

- Plain Markdown, no build step, matching the repository's zero-tooling character.
- Every symbol used in a formula is defined in a table in the same document.
- Established findings are cited by name (Ebbinghaus, the testing effect, the
  spacing effect, FSRS/DSR, submodular greedy selection). Specific effect sizes,
  DOIs, and citations are deliberately **not** invented. Where a number would
  need a source, the text says what would have to be measured instead.
- Numbers in worked examples are computed, not asserted. See
  [`06`](06-evaluation-protocol.md#65-reproducing-the-worked-examples).
