# 01 — What is a concept?

The site asks you to log "a concept" with "a one-line definition in your own
words" ([`../index.html`](../index.html), FAQ). It never says what makes
something one concept rather than two, or five. That sounds like a philosopher's
quibble. It is actually the load-bearing engineering decision in the product,
because every downstream number — retention index, review schedule, coverage —
is computed *per node*. Get individuation wrong and every metric inherits the
error.

## 1.1 The individuation problem

Is "Bayes' theorem" one concept?

You could log it as one. You could log it as five: conditional probability, the
prior, the likelihood, the normalising constant, and the inversion itself. Both
are defensible in prose. They are not equivalent in the system:

- **Too coarse.** One node, and a partial failure is invisible. Someone who can
  state the formula but cannot say what the denominator does scores the same as
  someone who understands it. The retention index reads high while the knowledge
  is broken.
- **Too fine.** Five nodes, and the review budget is spent re-testing things that
  never fail independently. Worse, the count-based Acquisition Ledger rewards
  the split, so the metric pushes users toward shredding their knowledge into
  billable fragments.

Neither error is detectable from the text of the concept. Both are detectable
from **behaviour**.

### The dissociation criterion

> Two candidate concepts are **distinct** if and only if recall performance on
> them dissociates: there exist probe occasions where one is retrieved and the
> other is not, in both directions, at a rate above what measurement noise
> explains.

This is borrowed from the standard logic of dissociation in cognitive
psychology, and it is the only individuation rule available to a system that can
observe recall but not meaning. It converts a semantic question the system
cannot answer into a statistical question it can.

It yields two mechanical operations:

**Split rule.** A node whose probes are internally inconsistent — reliably passing
some facets and failing others, across occasions, beyond noise — is a candidate
for splitting. The system proposes the split along the facet boundary its probe
history already exposes. The user confirms.

This rule has a precondition that is easy to state and easy to forget: **probes
must be facet-tagged at generation**, each recording which element of the gloss
it targets ([`05.1`](05-measurement-and-probes.md#51-a-probe-measures-probe-performance)).
A probe set written against the node as an undifferentiated whole cannot expose
any boundary, so the split rule would never fire and the dissociation criterion
would be decorative. The requirement runs the other way round from how it
intuitively reads: the system must probe for facets *before* it has any reason to
believe the node needs splitting.

**Merge rule.** Two nodes whose recall outcomes are near-perfectly correlated
across occasions are not two memories. They are one memory being billed twice.
Propose a merge.

Both are *proposals*. The user owns their ontology; the system owns the evidence
that the ontology is miscut. This matters for [`05`](05-measurement-and-probes.md):
splitting on evidence requires probe histories rich enough to show the
dissociation, which is a real data requirement, not a free lunch. In particular,
a node reviewed three times cannot be split on evidence — the criterion needs
several facet-tagged occasions, and early in a node's life there aren't any.
Until then, granularity is the user's guess, and the system should not pretend
otherwise.

### What this rules out

The criterion has teeth: it makes some things the site implies are concepts not
concepts at all. A "concept" that has never been probed has no evidence of being
one unit rather than three. It is a **candidate** — captured, unindividuated,
and it should not yet contribute to any ledger. The site's headline count of
"128,402 concepts logged" is, under this spec, a count of candidates.

## 1.2 Node schema

```
Concept
  id            stable identifier, survives relabelling
  label         short name, for the user's benefit only
  gloss         the user's own one-line definition  ← the encoding artifact
  type          fact | definition | procedure | schema | heuristic
  provenance    source + capture context (what you were doing when it landed)
  domain        coarse cluster, for reporting only — never used in the math
  created_at
  state         { D, S, last_review }              → 02-memory-model.md
  probes[]      held-out probe set, generated at capture → 05
```

Three fields deserve comment.

**`gloss` is the encoding artifact, not documentation.** The site is right that
the definition must be in the user's own words, and righter than it knows: the
generation effect means the act of composing the gloss is itself a memory
operation. But this has a consequence the site does not draw — the gloss is the
thing that gets graded later, so it cannot be edited after a probe is scheduled.
See [`05`](05-measurement-and-probes.md#54-the-subject-is-also-the-experimenter).

**`type` is not decoration.** The five types decay differently and admit
different probes. A `fact` (arbitrary, low internal structure) is the classic
forgetting-curve case. A `procedure` decays much more slowly and fails
differently — you retain the shape and lose the steps. A `schema` cannot be
tested by recall at all; asking someone to state a schema tests whether they
memorised your sentence about it. Only transfer probes touch it. Type therefore
selects both the prior on stability ([`03`](03-scheduling.md#35-cold-start))
and the admissible probe ladder ([`05`](05-measurement-and-probes.md#52-the-probe-ladder)).

**`domain` is reporting-only, deliberately.** The site's dashboard bars retention
by domain ("Design Systems 88%, Statistics 42%",
[`../index.html`](../index.html)). Fine as a display. But domain must never enter
the model, because domain labels are exactly the kind of coarse human category
that would let the system launder a structural claim ("your statistics is weak")
out of an artefact of what you happened to log. Structure comes from edges, which
are evidenced. Domains are folders.

## 1.3 Edges — the part the site is missing

The site mentions a "concept graph" twice, both times as a team-tier feature
([`../index.html`](../index.html), audience and pricing sections). That is
backwards. The graph is not an enterprise upsell on top of a list; the list is a
degenerate graph, and most of what makes the product interesting lives in the
edges.

| Edge type | Direction | Meaning | Reconstruction coefficient κ |
|---|---|---|---|
| `prerequisite` | directed | B cannot be held without A | highest |
| `instance-of` | directed | B is a case of the general A | high |
| `analogy` | symmetric | A and B share structural mapping | medium |
| `contrast` | symmetric | A is partly defined by not being B | low |
| `co-occurrence` | symmetric | A and B were used together, no known relation | lowest |

Two properties matter for the model in [`02`](02-memory-model.md):

**Edges have their own strength, and it decays.** Knowing that PCA relates to
eigenvectors is a separate memory from either concept, and it can be lost while
both endpoints survive. This is why edge strength is a stored, decaying quantity
rather than a static fact about the domain.

**The directed types form a DAG; the symmetric types do not.** Prerequisite
structure is acyclic by construction — if A requires B and B requires A, one of
them is miscut and should be merged. That acyclicity is what makes the
reconstruction computation in [`02`](02-memory-model.md#25-graph-coupled-retrievability)
exact and terminating rather than an iteration with a fudge cap.

## 1.4 A contact is a co-activation event

Here is the definition that earns the product's name:

> A **contact** is an episode in which two or more concepts were activated
> together — retrieved in the same probe, or used together in one piece of real
> work.

Contacts are events; edges are their accumulated residue. Every contact
strengthens the edge between the concepts it touched, and edges with no recent
contacts decay like everything else.

This reframes what the system is fundamentally logging. The site logs concepts
and treats their relationships as metadata. Under this spec the **contact is the
primary record**, and the concept is what sits at its endpoints. The reasons are
substantive, not aesthetic:

1. **Contacts are the only evidence edges have.** Nobody is going to hand-author
   a prerequisite graph over two thousand concepts. Edges have to be *earned*
   from co-activation data (plus LLM proposals — see
   [`05`](05-measurement-and-probes.md#53-where-llms-do-the-work)), or they will
   not exist.
2. **Contacts are where application data enters.** An application event is a
   contact with an external referent
   ([`04`](04-ledgers.md#43-application--the-only-ledger-with-an-external-signal)).
   The same record type serves both.
3. **A concept with no contacts is inert, and this is worth surfacing.** A node
   with a high recall score and zero contacts is a memorised sentence. The
   system can detect that condition and should report it, because it is exactly
   the failure the product claims to catch — "you learned that once" — and a
   list-shaped model is blind to it.

The isolation signal is, arguably, the single most defensible product claim
available here, and it falls straight out of taking the name literally.

## 1.5 What the site gets right

Worth stating plainly, since this document has been a list of corrections. Three
of the site's commitments survive contact with the specification and are load-
bearing in it: **user-authored glosses** (the generation effect is real, and the
gloss doubles as the gradable artifact), **capture with provenance** (source and
context are retrieval cues, not bookkeeping), and **the insistence that scores be
computed rather than self-assigned** — which this spec extends rather than
weakens, by pushing the same standard onto the Application Ledger the site leaves
self-reported.

---

Next: [`02-memory-model.md`](02-memory-model.md) — what happens to a node between
contacts.
