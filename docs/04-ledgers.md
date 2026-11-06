# 04 — The three ledgers, rebuilt on the graph

The site's spine is three ledgers: Acquisition, Retention, Application
([`../index.html`](../index.html)). The framing is good — separating what you
took in, what survived, and what you use is the right decomposition, and it is
the most defensible idea on the page. Each of the three metrics, as specified,
measures something other than what it is named after. This document keeps the
spine and fixes the measurements.

A note on why this matters more here than in most products: every one of these
numbers is shown to the user as a score about themselves. A metric that is merely
noisy gets ignored. A metric that is *systematically* wrong in a flattering
direction gets believed, and the product's entire claim is to be the thing that
doesn't flatter you.

## 4.1 Acquisition — from a count to coverage

**What the site specifies.** A count. "1,842 lifetime entries", "128,402 concepts
logged". Every captured concept increments it.

**Why a count fails.** It is the cheapest possible metric to move. Logging costs
thirty seconds by the site's own description, so the number measures logging
behaviour, and under Goodhart it will measure nothing else within about a month.
Worse, it interacts badly with individuation
([`01`](01-what-is-a-concept.md#the-dissociation-criterion)): splitting one
concept into five raises your Acquisition score five-fold without you learning
anything. The metric pays users to shred their own ontology, in direct conflict
with the merge rule.

There is also a subtler problem. A count has no ceiling and no denominator, so it
cannot answer the question anyone actually has, which is not "how many concepts
do I have" but "how much of this field do I have".

**Replacement: coverage.**

```
coverage(G_ref) = |{ i ∈ G_ref : R̃ᵢ ≥ θ }| / |G_ref|
```

The fraction of a reference domain graph held above threshold, where `G_ref` is
that reference graph and `θ` the retention threshold from
[`02.0`](02-memory-model.md#20-symbols). This has a denominator, cannot be gamed
by logging, and answers the real question.

**The problem this creates, stated plainly:** it requires `G_ref`, a reference
graph of what constitutes the domain, and the system does not have one. This is
not a small gap. Options are (a) curated reference graphs per domain, which is
expensive and opinionated; (b) LLM-generated from a syllabus or a corpus, which
is cheap and unvalidated; (c) aggregated from the population of users, which
works only at scale and encodes the median user's blind spots as the definition
of the field. None is obviously right. Carried as the first open problem in
[`06`](06-evaluation-protocol.md#66-open-problems).

Until a reference graph exists, the honest display is not a coverage percentage
but the raw candidate count **labelled as such** — "1,842 concepts captured" —
with no implication that it measures knowledge.

## 4.2 Retention — value-weighted, not a flat mean

**What the site specifies.** A single percentage: "64% retention index",
"average retention index 61%". Read literally, a mean over logged concepts.

**Why a flat mean fails.** It is dominated by whatever you happened to log most
of, and what people log most of is easy, low-value, high-volume material —
vocabulary, trivia, definitions — precisely because those are the things that
decompose neatly into loggable units. The number then tracks the size of your
easiest pile.

Worked example. Two hundred low-demand trivia nodes at `R̃ = 0.88`, and twelve
load-bearing concepts at `R̃ = 0.34` that are reached for twenty-five times as
often:

```
flat mean            = 84.9%
value-weighted index = 55.6%
divergence           = 29.3 points
```

Twenty-nine points. The flat mean reports a person in good shape; the weighted
index reports someone who has lost the things that matter and retained the
garnish. The second description is the true one, and it is the one the product
exists to deliver.

**Replacement:**

```
retention_index = Σᵢ vᵢ · R̃ᵢ  /  Σᵢ vᵢ
```

Two changes from the site's version, both consequential. `R̃` rather than `R`, so
reconstructible knowledge counts as held
([`02`](02-memory-model.md#25-graph-coupled-retrievability)). And `vᵢ` weighting
— which is `demandᵢ`, how much the concept is actually reached for
([`03.2`](03-scheduling.md#32-value)) — so the index tracks the material that
carries weight rather than the material there is most of.

### This index cannot be used to evaluate the scheduler

The same quantity appears in two places: the scheduler in
[`03.3`](03-scheduling.md#33-the-objective) *maximises* `Σᵢ vᵢ · R̃ᵢ`, and the
index above *reports* it. An earlier version of this document called that
coherence — "the number you are shown and the queue you are given optimise the
same objective." That framing is wrong, and the error is worth naming precisely
because it is so comfortable: **a metric a system directly maximises is not
evidence that the system works.** Following the queue raises the index by
construction, whether or not any knowledge was gained. It is Goodhart's law with
a compliment attached.

So the index is kept, and demoted. It is an **operational dashboard number** — a
legitimate read on the state of the optimisation — and it is labelled as one.
It is not an unbiased estimate of what the user knows.

**The unbiased estimate comes from an audit set.** A sample of concepts drawn
**uniformly** — not by value, not by due date — probed on a schedule the
optimiser does not control and cannot see, excluded from the objective entirely.
Audit results update nothing; they only measure. That sample is the honest
retention figure, it carries real confidence intervals because its sampling
frame is known, and because the scheduler cannot act on it, it is the only
number in the system capable of saying the scheduler is not working.

Two costs, stated: audit probes spend review budget on concepts the optimiser
would not have chosen, so they are a deliberate tax on throughput; and a
uniform sample over a ledger dominated by trivia will mostly probe trivia, so
the audit needs to be stratified by value to say anything useful about
load-bearing concepts — with each stratum reported separately rather than
averaged back into one number, which would reintroduce the weighting problem the
audit exists to avoid.

### Reporting

One number is not enough, and the site's per-domain breakdown is the right
instinct. But domains are folders, not structure
([`01`](01-what-is-a-concept.md#12-node-schema)), so the breakdown that carries
information is by **graph position**: retention among roots (prerequisites you
hold or don't), among leaves, and among nodes with high leverage. "Your
prerequisites are decaying faster than what sits on them" is a real, actionable
finding. "Your Statistics is at 42%" mostly reports what you have logged under
Statistics.

## 4.3 Application — the only ledger with an external signal

**What the site specifies.** "Citing a concept in your own writing, applying it
in a decision, teaching it to someone else, or referencing it while working — any
of these can be logged as an application event."

**Why this fails as written.** Every one of those is self-reported, with no
referent. The user asserts that they applied a concept and the ledger increments.
That is exactly the "vague sense that you 'learned that once'" the site opens by
attacking, moved one field over and given a number. It is also the *easiest* of
the three ledgers to inflate, because unlike a quiz there is nothing to get
wrong — and it is the one users will most want to inflate, since it is the
flattering one.

**Replacement: an application event must point outside the system.**

```
ApplicationEvent
  timestamp
  concepts[]     ≥ 1, the concepts activated
  artifact_ref   REQUIRED — a URI to something outside this tool
  kind           cited | applied-in-decision | taught | built-with
```

`artifact_ref` is a commit, a document, a message, a decision record, a lecture —
something that exists whether or not the tool does. An application claim without
a referent is not logged. This is a deliberately expensive requirement and it
will reduce logged applications, probably sharply. That is the correct direction
of error: **the Application Ledger is the only one of the three with an anchor in
the outside world, and it is worth nothing if that anchor is optional.**

It is also load-bearing for everything else, which is the argument for paying its
cost. `demandᵢ` in the value function
([`03`](03-scheduling.md#32-value)) is derived from application events, so the
scheduler and the retention index both inherit their sense of what matters from
this ledger. If application is self-reported, then `vᵢ` is self-reported, and the
"computed, not assigned" claim collapses everywhere at once.

### Applications are contacts

An application event touching two or more concepts *is* a contact
([`01`](01-what-is-a-concept.md#14-a-contact-is-a-co-activation-event)), and
strengthens the edge between them. This closes the loop: real work generates the
co-occurrence data, co-occurrence data builds the graph, the graph drives
reconstruction and scheduling, and scheduling protects the concepts real work
depends on.

It also produces the signal argued in [`01`](01-what-is-a-concept.md) to be the
most defensible thing here: **isolation**. A concept with high `R` and zero
contacts — never used, never co-activated, connected to nothing — is a memorised
sentence. Surfacing that is the honest version of the product's promise, and it
requires the contact graph to see at all.

## 4.4 Anti-gaming, as a design constraint

The user is the only source of data and the only audience for the output, so
every metric here is gameable by construction. What can be done is to make gaming
*visible* rather than impossible:

| Ledger | Attack | Constraint |
|---|---|---|
| Acquisition | Log volume; split concepts to multiply entries | Coverage has a denominator; the merge rule ([`01`](01-what-is-a-concept.md)) removes duplicate nodes |
| Retention | Log only easy material; grade yourself generously | Demand weighting demotes unused material; grading is LLM-judged against held-out probes ([`05`](05-measurement-and-probes.md)); the audit set is sampled outside the optimiser |
| Application | Assert applications that didn't happen | `artifact_ref` required; no referent, no event |

None of these stops a determined user from lying to their own dashboard. The
design goal is narrower and achievable: **no metric should be easier to move by
gaming it than by doing the thing it measures.** The site's version fails that
test on all three ledgers. This version passes it on Application, passes it on
Retention *only via the audit set* — the value-weighted index remains an
optimisation target and should never be quoted as a measurement — and passes it
on Acquisition only once a reference graph exists.

---

Next: [`05-measurement-and-probes.md`](05-measurement-and-probes.md) — where the
recall numbers come from in the first place.
