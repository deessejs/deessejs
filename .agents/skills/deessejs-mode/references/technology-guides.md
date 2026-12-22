# Applied technology guides

## Purpose

Official documentation defines a technology. A repository technology guide records how this project should apply selected capabilities of a particular version, with local constraints and evidence. It is a compact map into primary docs, not a replacement for them and not an encyclopedia.

Create or extend a guide only when a capability is advanced, version-sensitive, repeatedly misused, or important to a consequential design. Prefer the smallest useful guide in an existing owning skill/reference folder. A guide may explain when to use a feature and when not to, tradeoffs, failure modes, interoperability constraints, a short practical example, and how to verify behavior. It should identify project primitives that already solve the problem, so agents can recognize suitable native capabilities before proposing bespoke abstractions. “Available” is not a reason to adopt a feature.

## Discovery and evidence

Before a design depends on a library feature:

1. Read the actual dependency declaration and lockfile-resolved version, plus relevant project configuration and owning workspace guidance.
2. Discover the capability in that version's official documentation or source. Use current official docs first; use a versioned archive or repository tag when current docs have drifted. Record the precise URL and the version or revision actually checked.
3. Confirm compatibility with project runtime, framework mode, adapters, deployment, and existing interfaces. A documentation statement about a feature does not establish that this repo enables or supports it.
4. Verify behavior using a supported example, source inspection, focused prototype, or existing project evidence. State which method was used and what it proves. Do not run disallowed local tests/typechecks or claim a prototype was tested when it was only read.
5. Link the guide from the relevant skill and RFC. RFCs cite the guide for applied context and the official docs for normative/version facts; they do not paste the guide into the proposal.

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
