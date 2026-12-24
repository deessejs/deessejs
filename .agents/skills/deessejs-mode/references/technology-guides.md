# Applied technology guides

## Purpose

Official documentation defines a technology. A repository technology guide records how this project should apply selected capabilities of a particular version, with local constraints and evidence. It is a compact map into primary docs, not a replacement for them and not an encyclopedia.

## Canonical entry points and maturity

Use the [technology inventory](technology-inventory.md) to locate real repository pins and official sources. It is an engineering index and version-check snapshot, not an approved product guide and not proof that the listed latest versions are compatible. For a substantial new applied guide, Nuclino is the first living research and review space. Keep the working draft and repeated review there until it is coherent. If Nuclino is unavailable, report the access limit and provide draft material for later Nuclino review. Do not silently promote that material into the published guide system.

The existing public guide collection is `apps/web/content/knowledge-base/guides/*.mdx`, compiled by `apps/web/content-collections.ts` into `allKbGuides` and rendered by the knowledge-base routes. This is a build-time MDX collection, not an API route in `packages/api`. Its schema includes title, description, and topic; products default to an empty list; author and date are optional; order defaults to `0`; and a `draft` flag defaults to `false` and omits drafts from production builds. It does not encode the full Draft/Reviewed/Published/Superseded workflow, reviewer approval, source/version lineage, successor links, or synchronization. The owner reports that current public guides are placeholders rather than mature engineering references. This collection is the intended destination for future mature guides, but the current files and this inventory are not the approved published guide. If future agent/API consumption requires a served knowledge API, that is a separate product/interface design because the current inspected source does not establish one.

Use these maturity labels in the Nuclino working record and handoff, not as a claim that the current product schema enforces them:

| State | Canonical working copy | Meaning |
| --- | --- | --- |
| Draft | Nuclino | Research and proposed local practice are incomplete or still changing. |
| Reviewed | Nuclino | A knowledgeable independent reviewer has checked sources, version applicability, examples, compatibility, and failure cases. Keep it in Nuclino until publication is explicitly approved. |
| Published | Product guide source | The mature version is published in the owning guide system with its source/version lineage and review date. The product guide is canonical for the applied instructions at that maturity. |
| Superseded | Nuclino history plus successor link; published source updated according to its owning workflow | Retain the decision/history, point readers to its successor, and avoid leaving two active guides that disagree. |

At each state there is one canonical copy. A skill links to the current published guide when one exists and may link to the Nuclino draft for active work; it does not mirror the draft text. Publication is a deliberate review and transfer, not automatic sync. The current MDX schema has a build-time `draft` flag, but no fields for the complete maturity workflow or source lineage. Carry version scope, official-source URLs, project paths, checked date, known exclusions, reviewer/owner, and predecessor/successor links in guide prose or existing content metadata until a separately approved schema change exists. Do not change the schema as part of guide authoring. Never describe a Nuclino draft as a published production guide.

Create or extend a guide only when a capability is advanced, version-sensitive, repeatedly misused, or important to a consequential design. Prefer the smallest useful guide in an existing owning skill/reference folder. A guide may explain when to use a feature and when not to, tradeoffs, failure modes, interoperability constraints, a short practical example, and how to verify behavior. It should identify project primitives that already solve the problem, so agents can recognize suitable native capabilities before proposing bespoke abstractions. “Available” is not a reason to adopt a feature.

## Discovery and evidence

Before a design depends on a library feature:

1. Read the actual dependency declaration and lockfile-resolved version, plus relevant project configuration and owning workspace guidance.
2. Discover the capability in that version's official documentation or source. Use current official docs first; use a versioned archive or repository tag when current docs have drifted. Record the precise URL and the version or revision actually checked.
3. Confirm compatibility with project runtime, framework mode, adapters, deployment, and existing interfaces. A documentation statement about a feature does not establish that this repo enables or supports it.
4. Verify behavior using a supported example, source inspection, focused prototype, or existing project evidence. State which method was used and what it proves. Do not run disallowed local tests/typechecks or claim a prototype was tested when it was only read.
5. Link the Nuclino draft from active review material. Once reviewed and explicitly approved for publication, transfer the mature guide to the owning product guide collection, preserve source/version lineage, then point the skill and future RFCs to that published canonical guide. RFCs cite the guide for applied context and official docs for normative/version facts; they do not paste the guide into the proposal.

Label claims **Verified** when repository configuration/source and the cited official version support them, **Observed** when demonstrated in this repository, **Illustrative** when used to teach without verification, and **Open** when compatibility or behavior still needs evidence. Include last-reviewed date and owner in a small header or native metadata. Update the guide when a dependency upgrade, framework change, implementation incident, or reviewer correction invalidates a claim. Link an ADR when an application choice is an accepted lasting architecture decision. Capture an implementation or incident lesson at the owning guide, not as a disconnected copy in an RFC.

## Suggested guide shape

Keep only sections that carry useful information:

- **Applies to:** package and exact version/configuration checked, plus known exclusions.
- **Capability map:** what a feature enables and the user or system need it addresses.
- **Choose it when / avoid it when:** constraints and tradeoffs, including a suitable native primitive already in use.
- **Applied example:** small code with context, failure behavior, and why this fits the repository.
- **Compatibility and operations:** modes/adapters/runtime limits, errors, observability, recovery, and migration concerns that matter here.
- **Verification and sources:** method, result, limits, official documentation links, and review date.
- **Related records:** RFC, ADR, implementation, or incident that motivated or superseded the guidance.

Do not require every guide to follow this list as a template. A two-paragraph note can be correct for a narrow capability. Do not claim that reference material is automatically synchronized or enforced unless tooling actually does so.

## Turn engineering experience into shared guidance

Several first-party engineering organizations make different kinds of institutional learning reusable. The [AWS Builders' Library FAQ](https://aws.amazon.com/builders-library/faqs/) points to deep practice informed by operating systems at scale; the [GitLab handbook usage guide](https://handbook.gitlab.com/handbook/about/handbook-usage/) describes a living canonical handbook; [Spotify's Golden Paths article](https://engineering.atspotify.com/2020/8/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem) describes supported practical routes that reduce fragmentation; the [Zalando Tech Radar](https://opensource.zalando.com/tech-radar/) communicates technology maturity and shared lessons; and [Google SRE's postmortem culture](https://sre.google/sre-book/postmortem-culture/) explains how incident learning is recorded and shared. These are examples of organizational practice, not DeesseJS policy to copy wholesale.

Apply the useful common loop with the smallest artifact that serves a later engineer or agent:

1. Research, implementation, review, or an incident produces evidence and a question that is likely to recur.
2. Synthesize the project lesson separately from vendor documentation: record what the vendor source says, what the project has verified, and where the result depends on local versions, boundaries, or operations.
3. Check the existing Nuclino draft and published guide first. Add the learning to the owner of the topic instead of starting another overlapping page.
4. When a repeated safe solution is stable, link or evolve a golden path, template, or agent skill. Keep it as a supported default with entry criteria, exceptions, failure handling, and maintenance owner. Do not make an advanced mechanism compulsory where it does not fit.
5. Revisit the guide on meaningful upstream version/configuration drift, implementation evidence, or incident learning. Preserve the old decision's history and link a successor when guidance changes.

An illustrative relationship could be official Neon connection documentation -> a reviewed project-applied Neon connection guide -> a public API golden path that reuses the supported database boundary -> a resource-protection RFC that owns its own product/architecture decision. These are example roles, not a claim that those Nuclino records or guides have been created. The guide teaches how to use the technology here; the golden path teaches the repeatable implementation route; the RFC decides the feature. None should duplicate the others.

## Small example: represent a lifecycle explicitly

**Illustrative TypeScript only.** This models a process that can be waiting, running, complete, or failed. It is not a repository API or a recommendation to persist these exact states.

```ts
type Provisioning =
  | { kind: "queued"; operationId: string }
  | { kind: "running"; operationId: string; startedAt: Date }
  | { kind: "ready"; resourceId: string; completedAt: Date }
  | { kind: "failed"; operationId: string; retry: "safe" | "reconcile" }

function canRetry(state: Provisioning): boolean {
  return state.kind === "failed" && state.retry === "safe"
}
```

The discriminant makes impossible combinations such as “ready and failed” unrepresentable, and forces callers to confront each outcome. It does not by itself prove a legal transition, concurrency safety, or durable recovery. A design must still name the transition owner and define stale events, retries, and reconciliation. The repository's managed database operations already expose explicit result variants in core/API code; when designing adjacent work, inspect and reuse that project's state/error vocabulary rather than introduce this illustrative type.

## Build, adopt, or reuse a mechanism

For a substantial design, compare a native capability, a maintained library, and bespoke code only where each is a plausible option. Record a short reasoned choice, not a technology scorecard. Check security model, maintenance and team ownership, provider and dependency failure behavior, operational cost, supply-chain and lock-in exposure, migration/rollback, observability, testability, type safety, explicit state and concurrency semantics, and measured capacity against named workload and SLOs. Existing integration and tested conventions count as evidence. Bespoke code needs a concrete requirement the native or maintained options cannot meet, plus an owner for its future maintenance.

Capacity statements distinguish demand/workload shape, current evidence, scalable boundaries, bottleneck hypotheses, and evidence still needed. Name SLOs and workload dimensions such as request mix, tenant distribution, burstiness, concurrency, data size, read/write ratio, and dependency availability when relevant. A target such as one million users is not a capacity measurement. Do not label a design ready for that target without load evidence, operational limits, and a recovery plan, and do not add distributed systems complexity without a demonstrated requirement.

### Example: reuse the existing rate-limit boundary

**Observed current project integration, source checked in this repository.** `packages/cache` wraps `@upstash/ratelimit` and `@upstash/redis`; it exposes a project `rateLimit` method, scopes keys by environment, hashes identifiers, chooses a fixed-window policy, and maps timeout/provider errors to a degraded fail-open result. Existing API middleware consumes the shared capability. The exact policy remains a product/security choice per route.

```ts
const result = await cache.rateLimit(
  { scope: "public-template", limit: 120, windowSeconds: 60 },
  callerIdentifier
)

if (!result.allowed) {
  return rateLimitedResponse({ retryAt: result.resetAt })
}
```

This example mirrors the current boundary's typed inputs and result shape, but the limit is illustrative and the code is not a verified call site. For a new API route with the same identifier and fixed-window needs, first check whether the existing shared factory is appropriate and whether fail-open is acceptable for that resource. Do not add an in-memory counter in each route: it resets on process restart and makes decisions per process rather than using the established shared store. Do not reuse the existing fail-open policy automatically for expensive or sensitive operations. If a stricter consistency guarantee, another algorithm, a different principal, or fail-closed behavior is required, verify that the pinned Upstash versions support it, specify behavior and failure cost, and adapt the shared boundary or choose another maintained mechanism. Bespoke counting is justified only by a supported unmet need and measured evidence, with concurrency, eviction, multi-instance behavior, abuse/privacy, and operations owned explicitly.

The relevant project source is [cache rate-limit factory](../../../../packages/cache/src/rate-limit.ts), [cache client construction](../../../../packages/cache/src/client.ts), and [API middleware](../../../../packages/api/src/http/middleware/rate-limit.ts). The project's installed versions come from `pnpm-workspace.yaml` and `pnpm-lock.yaml`; verify them again before treating this example as current.
