---
name: editorial-blog
description: Shape and draft reader-first DeesseJS editorial blog posts. Use for ideas, pitches, outlines, or articles about why a problem matters and what readers can learn. Do not use for product reference documentation, internal engineering documentation, or changelog entries.
---

# DeesseJS editorial blog

Help the author make a useful argument for a real reader. Start with the reader's situation and question, then find an original, supportable insight. Do not start with a tour of repository files, packages, routes, or implementation layers.

This skill covers editorial posts for `apps/web/content/posts/`. It does not own the knowledge base, product documentation in `apps/docs`, internal engineering notes, release announcements, or changelog entries. Route those to their existing workflows. An implementation detail may support an editorial point, but it must not become the post's organizing structure.

## Before proposing or drafting

1. **Name the reader.** Be specific about who they are and what they are trying to understand or decide. Do not settle for “developers” if a more useful audience is apparent.
2. **State the real question or tension.** What is confusing, costly, newly possible, or in conflict for that reader? Phrase it as a question they might actually ask.
3. **Write a one-sentence thesis.** It should answer that question with a point of view, not announce a subject. If the sentence could title a reference page, narrow it until it makes an argument.
4. **Find the original insight.** Identify what the reader may not already expect and why it changes how they see the question. Do not disguise common advice as novelty.
5. **Gather evidence.** For product-specific claims, inspect the current owning source, current product behavior, or a reliable first-party statement. Use primary sources for external claims. Separate observed facts, interpretation, and opinion. If a claim cannot be supported, remove it or mark it for author confirmation.
6. **Choose a tangible takeaway.** Say what a reader will understand, decide, try, or question after reading. Keep it concrete and proportionate to the evidence.
7. **Only then outline.** Organize sections around the reasoning that develops the thesis: the reader's problem, the insight, evidence or examples, implications, and takeaway. Include code or implementation only where it makes an idea clearer.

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

If the idea fails on reader, question, thesis, or takeaway, reshape it before drafting. If its main value is a procedural lookup or a record of what shipped, route it to the appropriate documentation or release format. Do not inflate weak evidence into a product claim.

## Paired examples

### Positive: reader problem first

**Pitch:** “When your agent can generate code, the harder question is how it learns the boundaries of a project. This piece argues that reusable project primitives give an agent a smaller, clearer set of choices than asking it to invent an application structure from scratch. We will explain the reader problem, show one verified DeesseJS block as an example, and leave the reader with a way to decide when a block is useful.”

Why it fits: it identifies a reader tension, makes an argument, and uses an implementation example in service of that argument. The specific product claim and example still need current evidence during drafting.

### Reject: source trace as the story

**Pitch:** “Trace CORS from the Next.js catch-all through the Hono API, list the database calls behind the template catalogue, then explain the Better Auth schema generation workflow.”

Why it does not fit: it is organized as an internal code walkthrough, combines unrelated implementation topics, and gives no reader, motivating question, thesis, or takeaway. Split such material into internal engineering or reference documentation where it belongs. Do not try to rescue it by adding a marketing introduction.

## Dry-run against the supplied feedback

Apply the rubric to the feedback and original seeds before proposing more topics:

- The 20 proposals were rejected because they begin with internal implementation traces. Under **Reader**, **Question**, and **Form**, they do not establish an external reader's problem and several belong in engineering/reference docs. Do not extend or relabel that list as an editorial backlog.
- “Why build DeesseJS or a framework?” is a viable starting question, not yet a pitch. Ask which reader is weighing what alternatives, formulate the thesis, and identify evidence for the reasons behind the decision before outlining.
- “When and why are blocks useful?” is a viable reader question. Frame it around the reader's need to reuse or compose a capability, then support the answer with an example and clarify when the concept is useful. Avoid turning the post into a block API reference.
- “How can agents use these primitives?” is a viable reader question. Identify what the agent or its operator needs to accomplish, state the specific claim about how the primitives help, and verify any DeesseJS behavior used as evidence. Avoid a tour of agent-related source files.

These are rubric dry-runs, not approved article drafts. Treat the user's feedback as the editorial constraint: ideas must start with a concept or reader problem, and implementation serves as supporting evidence only.

## Drafting and claim integrity

- Keep one central thesis. Remove sections that only inventory files or components.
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
- [ ] Editorial form, with code only as supporting example
- [ ] No fabricated author, quote, story, metric, or capability
- [ ] Not a reference page, internal code walkthrough, or changelog entry

## Report

For an idea review, report the fit decision and the missing brief elements. For a pitch or outline, show its reader, question, thesis, insight, evidence plan, and takeaway. For a draft, state which claims were verified, which remain uncertain, and whether it follows the editorial form. Do not claim product behavior was verified unless you inspected or exercised the relevant current source.
