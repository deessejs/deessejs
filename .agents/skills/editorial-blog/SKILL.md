---
name: editorial-blog
description: Shape and draft reader-first DeesseJS editorial blog posts. Use for ideas, pitches, outlines, or articles about why a problem matters and what readers can learn. Do not use for product reference documentation, internal engineering documentation, or changelog entries.
---

# DeesseJS editorial blog

Help the author make a useful argument for a real reader. Start with a reader need, concrete concept, product decision or tradeoff, or product vision. Make clear why the user should care and what they can understand or do differently. Technical topics are welcome when they serve that purpose. Technical detail and implementation are supporting evidence, not the thesis or the article's organizing structure.

This skill covers editorial posts for `apps/web/content/posts/`. It does not own the knowledge base, product documentation in `apps/docs`, internal engineering notes, release announcements, or changelog entries. Route those to their existing workflows. An implementation detail may support an editorial point, but it must not become the post's organizing structure.

## Before proposing or drafting

1. **Name the reader and need.** Be specific about who they are and what they are trying to understand or decide. Do not settle for “developers” if a more useful audience is apparent.
2. **Choose a reader-facing starting point.** Begin with the need, concept, product decision or tradeoff, or vision that makes the subject matter to the reader. Phrase the tension as a question they might actually ask.
3. **Write a one-sentence thesis.** It should answer that question with a point of view, not announce a subject. It may make a technical argument, but must explain why it matters to the reader and what they can understand or do differently.
4. **Find the original insight.** Identify what the reader may not already expect and why it changes how they see the question. Do not disguise common advice as novelty.
5. **Gather evidence.** For product-specific claims, inspect the current owning source, current product behavior, or a reliable first-party statement. Use primary sources for external claims. Separate observed facts, interpretation, and opinion. If a claim cannot be supported, remove it or mark it for author confirmation.
6. **Choose a tangible takeaway.** Say what a reader will understand, decide, try, or question after reading. Keep it concrete and proportionate to the evidence.
7. **Only then outline.** Organize sections around the reasoning that develops the thesis: the reader's problem, the insight, evidence or examples, implications, and takeaway. Technical detail, code, and implementation may be central evidence when relevant, but do not organize the post as an internal source walkthrough.

For a pitch, return the reader, question/tension, thesis, original insight, evidence plan, and takeaway before writing prose. For an outline or draft request, use those same elements as the brief and proceed within the requested scope. If evidence or a key premise is unavailable, state the gap rather than filling it with an invented story.

## Editorial fit rubric

Before accepting an idea or draft, check:

- **Reader:** Can a real audience and their situation be named?
- **Question:** Does the piece answer a question or tension that audience cares about?
- **Thesis:** Is there a clear, debatable or clarifying point beyond the topic label?
- **Insight:** Does the piece offer a useful connection, framing, or consequence rather than a list of facts?
- **Evidence:** Can its factual and product claims be checked? Are uncertainty and opinion labeled honestly?
- **Takeaway:** Does the reader leave with a specific understanding or next step?
- **Form:** Is this editorial? Would it serve readers better as reference docs, internal engineering documentation, or a changelog entry?
- **Reader value test:** Can a reader who never opens our repo still explain why the article mattered?

Reject or reshape a pitch that is purely technical, an internal walkthrough, or a list of implementation paths without an articulated reader need, concept, product decision/tradeoff, or vision. A technical post can pass when it has a clear reader-facing thesis and takeaway. If its main value is a procedural lookup or a record of what shipped, route it to the appropriate documentation or release format. Keep implementation details in docs when appropriate, without forcing every editorial piece into marketing. Do not inflate weak evidence into a product claim.

## Calibration examples

These are editorial angles or questions, not article drafts. The angle may be technical; the test is whether its reader value leads and the factual premise is grounded.

- **Positive, why we started DéesseJS:** *What problem did we encounter that existing choices did not solve for us, and how should a reader assess whether that problem is theirs too?* Ground the account in documented first-party history or author-confirmed facts. Do not presume what alternatives failed or invent a founding story.
- **Positive, blocks:** *What is a block, and when does it help a team reuse or compose a capability?* Explain the concept and reader benefit; use a concrete example to clarify when a block fits. Do not inventory implementation paths.
- **Positive, why we built a framework:** *Which user friction or product tradeoff made a framework useful for this audience, and what did that choice make easier or harder?* Ground the motivation and tradeoffs in verified evidence. Do not structure it around internal module boundaries.
- **Positive, native database adapter:** *What provisioning experience is a native database adapter intended to enable in V2, and why might that matter to a user choosing how to start a project?* Frame V2 as intended or planned unless current evidence confirms it has shipped. Do not turn the piece into a Neon adapter walkthrough or imply the V2 experience is already available.
- **Positive, technical idea:** *When does an agent need reusable project primitives instead of generating an application structure from scratch?* Explain the reader's decision, then use a verified block as supporting evidence. Do not turn the answer into a tour of agent-related source files.

### Negative: code-centric pitch, rewritten

**Code-centric pitch:** “Walk through the Neon adapter: its package layout, provisioning calls, configuration, and database connection code.”

**Reader-first rewrite:** “What provisioning experience is a native database adapter meant to make possible in V2, and what would that change for someone starting a project?” Use adapter details only to explain the intended experience, and verify whether the V2 capability is planned or shipped before making any status claim.

Why the original pitch fails: it makes internal implementation the story and leaves the reader's reason to care unstated. The rewrite retains a technical subject, but makes the user-facing purpose and status uncertainty central. Exact provisioning steps can still belong in reference documentation.

### Negative: unrelated internal walkthrough

**Pitch:** “Trace CORS from the Next.js catch-all through the Hono API, list the database calls behind the template catalogue, then explain the Better Auth schema generation workflow.”

Why it does not fit: it is organized as a code tour, combines unrelated systems, and gives no reader need, concept, product decision, or takeaway. These details may belong in internal engineering or reference docs. Do not reject it merely because it is technical; reject this pitch because it has no editorial reader value.

## Dry-run against the supplied feedback

Apply the rubric to the feedback and original seeds before proposing more topics:

- “Why build DeesseJS?” is a viable editorial angle: what problem did we face that existing choices did not solve, and how can a reader tell whether it applies to them? The actual problem and history must come from evidence or author confirmation.
- “What is a block, and when does it help?” is a viable concept-led angle. Explain the reader's use and decision, not an inventory of implementation paths.
- “Why build a framework?” is a viable product-decision angle. Describe the user friction and tradeoff that motivated the choice only when those facts are verified; do not make module structure the story.
- “Why build a native database adapter?” can be a V2 vision angle if it focuses on the provisioning experience intended for users. Label that experience as planned or intended unless evidence confirms it has shipped; do not substitute a Neon adapter walkthrough.
- “How can agents use these primitives?” is viable when it answers what the agent or its operator needs to accomplish and why the primitives change that task. Verify the product behavior used as evidence; avoid a tour of source files.
- The prior 20 proposals remain rejected in their original code-walkthrough framing. Their technical subjects are not categorically banned; a pitch must first articulate reader need/value and can then use technical evidence to develop the point.

These are rubric dry-runs, not approved article drafts. Use them to calibrate angle selection, not to assume product motivation, shipped status, or roadmap facts that were not supplied.

## Drafting and claim integrity

- Keep one central thesis. Remove sections that only inventory files or components unless a reference format specifically needs that inventory.
- Use examples to make the reasoning concrete, not as the table of contents.
- Never fabricate authors, quotations, customer stories, metrics, adoption, or product capabilities. Use only a real credited author supported by the content metadata and the user's direction; otherwise leave author assignment to the established publishing process.
- Do not imply that a proposal, experiment, or internal plan has shipped. Check current status before making time-sensitive product claims.
- Keep citation and link targets close to the claims they support. Prefer current first-party sources for DeesseJS behavior and primary sources for outside facts.
- Preserve the site's existing content and author conventions when producing a post. Do not change publishing status or publish externally unless separately requested.

## Short checklist

- [ ] Named reader and real question/tension
- [ ] One-sentence thesis with a point of view
- [ ] Original insight the reader can use
- [ ] Evidence for factual and product claims
- [ ] Tangible, proportionate reader takeaway
- [ ] Reader value is clear, even to someone who never opens the repository
- [ ] Technical details support the thesis rather than replace it
- [ ] No fabricated author, quote, story, metric, or capability
- [ ] Not a reference page, internal code walkthrough, or changelog entry

## Report

For an idea review, report the fit decision and the missing brief elements. For a pitch or outline, show its reader, question, thesis, insight, evidence plan, and takeaway. For a draft, state which claims were verified, which remain uncertain, and whether it follows the editorial form. Do not claim product behavior was verified unless you inspected or exercised the relevant current source.
