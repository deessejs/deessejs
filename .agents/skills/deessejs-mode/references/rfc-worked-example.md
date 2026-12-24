# Worked RFC example: protecting public resources

This is a teaching example for the authoring system, not an accepted DeesseJS proposal. Its interface is illustrative and has not been compiled. It demonstrates how one user-visible gap can lead through consumer examples, semantics, boundaries, and a feasible reference path. It deliberately does not choose thresholds or persistence policy.

## Keep the design functional and repository-shaped

The existing repository places organization policy in focused functions such as `canAccessOrganizationBilling(role, action)`, API composition in `packages/api`, and database table declarations in TypeScript Drizzle modules. An RFC may propose a new module, but must preserve those ownership boundaries and the no-service-object-layer rule. Core can own domain use cases and orchestration through focused modules and functions; that ownership does not imply a service-object layer.

Rejected: `new PublicResourceService(serviceLocator).check(...)`. This hides dependencies, creates a domain service object, and leaves callers unable to see which policy or provider effects the operation needs. Renaming it `PublicResourceManager` does not change the design.

Accepted illustrative shape: a focused functional module exports `checkPublicResourceAccess(input, dependencies)`. `input` is a small named type containing the resource and caller context; `dependencies` names only the required policy function. That function owns the rate-limit evaluation and returns a typed result, while the API route composes authenticated identity, provider calls, logging, and wire error mapping. The route also passes its catalog read function directly to the handler; no hidden `catalog` object is consulted. The existing `CacheService` name belongs to an infrastructure client contract and is not evidence that RFCs may introduce application service-object layers.

When a proposed data-first API has several related operations, use a small typed definition/helper only if it clarifies reuse and validation. Show the common consumer call first, then the definition that explains its guarantees. Keep web, backend, CLI, and MCP contracts explicit wherever each is affected; do not imply that one server-only object is automatically a client API. For persisted state, illustrate the proposed table with Drizzle TypeScript declarations consistent with `packages/database/src/schema/`, then explain the generated migration and lifecycle separately. Do not make SQL the only representation of a TypeScript-owned schema.

## Start with the failed case

Suppose the problem statement is “templates need rate limiting.” That describes one endpoint and presupposes a mechanism. A better investigation asks what public resources need protection, which callers are legitimate, what happens when protection is unavailable, and whether the same behavior is needed by blocks or anonymous previews. Repository source has distinct [template](../../../../packages/api/src/orpc/routes/template/catalog.ts) and [block](../../../../packages/api/src/orpc/routes/blocks.ts) routes, plus [shared oRPC rate-limit middleware](../../../../packages/api/src/orpc/middleware/rate-limit.ts) and [HTTP rate-limit middleware](../../../../packages/api/src/http/middleware/rate-limit.ts). These are relevant surfaces, not proof that one new policy should own all of them. A real RFC must read those route contracts and current middleware before making a proposal.

The motivating story should be observable: an anonymous client requests a public catalog item repeatedly, the service's resource or provider quota is consumed, and legitimate readers see elevated latency or denial. State what is measured and what is merely a hypothesis. A decision about which resource classes are covered, what legitimate clients can do, or which false-positive risk is acceptable may belong to David. Whether policy evaluation belongs in API transport, a core capability, or a provider adapter is engineering analysis the champion should complete first.

## Show two callers before generalizing

The examples below sketch two current product concepts, a template catalog and a block catalog. The exact proposed call is not a current repository API. It is intentionally the same for both callers so a reviewer can test whether “public resource” has useful shared meaning. The path labels below are proposed locations for the design exercise, not existing exports. The fragments are illustrative partial excerpts, not complete `.ts` files; imports and surrounding module context are omitted here to keep this example focused on the shared data shape. A real RFC must show the actual imports needed for its chosen path and mark every proposed import as proposed.

Before code, define unfamiliar terms and discriminants. Here, `kind` distinguishes resource variants and `principal.kind` distinguishes caller identity forms. Keep those names consistent in every consumer example.

**Illustrative partial excerpt, proposed location: `packages/core/src/public-resource-access/types.ts`.** No imports are needed in this local type fragment.

```ts
type PublicResource =
  | { kind: "template"; id: string }
  | { kind: "block"; id: string }

type PublicResourceAccessInput = {
  resource: PublicResource
  principal: { kind: "anonymous"; key: string }
}

type PublicResourceAccessDependencies = {
  evaluatePolicy: (input: PublicResourceAccessInput) => Promise<ProtectionDecision>
}
```

The shared function takes this input and a `PublicResourceAccessDependencies` value. Each route calls `checkPublicResourceAccess(input, { evaluatePolicy })`; the function is a named module export, and the dependency is a policy function, not a service object. The RFC contract should declare this export separately from caller snippets. For example, the following is a declaration-only `.d.ts` contract, not executable implementation. Its import is proposed because this example has not introduced a real module export.

**Declaration contract, proposed location: `packages/core/src/public-resource-access/index.d.ts`.**

```ts
import type {
  PublicResourceAccessDependencies,
  PublicResourceAccessInput,
  ProtectionDecision,
} from "./types.js" // proposed local module

export declare function checkPublicResourceAccess(
  input: PublicResourceAccessInput,
  dependencies: PublicResourceAccessDependencies
): Promise<ProtectionDecision>
```

This reuse claim is justified only if both catalog routes need the same policy dimensions and decision contract. If blocks require authenticated organization quotas while templates need only anonymous abuse control, the shared abstraction may be smaller (for example, common decision semantics with distinct policy owners) or inappropriate. The RFC must state those differences and defer a consumer with a reason, rather than inventing a broad generic rule engine.

## Define what the caller can observe

A boolean cannot tell a caller whether to retry, when, or whether the policy dependency failed. Use an explicit decision shape. The names and fields remain illustrative. Avoid inventing new application error classes until the existing wire error contract and owner decisions establish that they are needed.

**Illustrative partial excerpt, proposed location: `packages/core/src/public-resource-access/types.ts`.** This extends the preceding type fragment.

```ts
type ProtectionDecision =
  | { kind: "allow"; policyId: string }
  | { kind: "deny"; policyId: string; retryAt: Date }
  | { kind: "unavailable"; retryable: boolean }
```

The following excerpt shows route sequencing, not a complete implementation. Its proposed imports have not been verified as package exports; a real RFC must check the package manifest and source barrel before presenting them as actual. Wire error mapping is deliberately omitted because this example has not established which existing contract applies.

**Illustrative partial excerpt, proposed location: `packages/api/src/orpc/routes/public-resource.ts`.** Imports and the function body belong to the same proposed module.

```ts
import {
  checkPublicResourceAccess,
} from "@workspace/core/public-resource-access" // proposed export
import type {
  PublicResource,
  PublicResourceAccessDependencies,
} from "@workspace/core/public-resource-access" // proposed exports

async function servePublicResource<TResult>(
  resource: PublicResource,
  principal: { kind: "anonymous"; key: string },
  dependencies: PublicResourceAccessDependencies,
  readPublicResource: (resource: PublicResource) => Promise<TResult>
) {
  const decision = await checkPublicResourceAccess(
    { resource, principal },
    dependencies
  )

  switch (decision.kind) {
    case "allow":
      return readPublicResource(resource)
    case "deny":
      return { kind: "denied", retryAt: decision.retryAt } as const
    case "unavailable":
      return { kind: "policy-unavailable", retryable: decision.retryable } as const
  }
}
```

The caller can now distinguish a policy denial from an inability to evaluate policy. The RFC must map those outcomes to the existing wire error contract and state whether retry metadata is exposed. It must also decide what happens if catalog read succeeds after a quota reservation but response serialization fails. If the operation is a pure check, explain whether concurrent requests can exceed a limit. If it reserves capacity, define idempotency, expiry, and compensation. “Rate limit” alone settles none of these semantics.

## Make the state path explicit where state exists

If policy storage has an asynchronous lifecycle, describe states and transitions rather than combinations such as `enabled`, `pending`, and `failed` flags. A schematic model could look like this:

**Illustrative partial excerpt, proposed location: `packages/core/src/public-resource-access/policy-state.ts`.** This isolated model has no imports; it is a candidate shape, not an existing repository type or a complete state-transition implementation.

```ts
type PolicyState =
  | { kind: "draft"; revision: number }
  | { kind: "active"; revision: number; activatedAt: Date }
  | { kind: "suspended"; revision: number; reason: string }

type PolicyEvent =
  | { kind: "activate"; expectedRevision: number }
  | { kind: "suspend"; expectedRevision: number; reason: string }
  | { kind: "revise"; expectedRevision: number; nextRevision: number }
```

Then specify allowed transitions, who may issue them, and outcomes for stale revisions, duplicate events, unavailable backing storage, and concurrent updates. For example, `draft -> active` may be allowed only when validation succeeds and the expected revision matches; a stale revision returns a conflict and leaves state unchanged. This is a shape to prompt reasoning, not a decision that this feature needs persisted policy states. If configuration can remain immutable and deployment-owned, a state machine would be needless complexity.

## Trace the architecture and prove the reference path

A complete RFC would follow one request from HTTP/oRPC boundary through authentication or anonymous principal derivation, a domain policy owner, the state store or provider, and back through a stable wire error. At each step it would identify which layer owns validation, authorization, retries, and mapping. It would show how existing API middleware participates and where it cannot express resource-specific policy. It would state local development behavior, multi-instance consistency, outages, observability, and operational override/recovery.

The reviewer should be able to write a representative call without asking what `clientKey`, `retryAt`, or `policyId` means; determine whether a denied result is an HTTP 429 or another existing contract; and tell whether an outage fails open or closed. If they cannot, the draft is not ready. An implementation walk-through may use a tiny isolated prototype to test a storage or concurrency assumption, but production routes remain untouched until scope approval.

Acceptance should be falsifiable. Illustrative scenarios include: a request below policy allowance receives the unchanged catalog result; an exhausted allowance receives the documented denial and retry behavior; an unavailable evaluator follows the chosen fail-open/closed rule; two concurrent requests have the stated quota outcome; and both template and block callers map outcomes consistently. Each scenario needs a proposed verification method and setup/cleanup. Do not write “rate limits work” as acceptance.

## What this example intentionally leaves open

Whether public blocks are in scope, what principal key is trustworthy, acceptable false positives, outage behavior, consistency guarantees, thresholds, persistence, and provider choice are genuine decisions or evidence questions. A real champion should research and recommend options. David should receive only choices whose product/security consequences require his authority, each with evidence and consequences. The remaining items are not silently settled by this example.
