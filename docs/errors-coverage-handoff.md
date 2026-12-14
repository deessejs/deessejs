# Errors coverage handoff

Internal source inventory for RFC 039 error leaves and their current producers. The repository source and tests are authoritative. This document contains no external decision links.

## Compatibility boundary

- The API shared boundary in `packages/api/src/orpc/base.ts` projects typed domain failures through a procedure's existing declared error map when `declaredCode` matches. That preserves the route's existing status, code, message, and payload.
- Typed dependency failures are classified internally, then rethrown. The existing HTTP error handler keeps their public projection on the same redacted generic 500 path. No dependency details are sent to callers.
- The CLI continues to consume the existing declared API codes and result shapes. `@deessejs/errors` 3.0.0 is selected through the workspace catalog and lockfile. `.changeset/errors-v3-compatibility.md` records the compatibility fixture and published runtime rationale; this does not change the CLI's public API or require a breaking CLI release.
- `deesseFailure` remains unused at the transport boundary.

## Leaf inventory

| Leaf | Producer and current behavior | Test evidence |
| --- | --- | --- |
| OrganizationAccessDeniedError | Organization and project API adapters classify missing membership or insufficient access, preserving each procedure's existing 403 declaration. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/organization.test.ts`; `packages/api/tests/unit/core-client.test.ts` |
| OrganizationMemberNotFoundError | `packages/core/src/organization/persistence.ts`, when seat assignment cannot find the membership row. | `packages/core/tests/errors.test.ts` checks seat failure families. |
| OrganizationProSeatRequiredError | Same seat assignment adapter, when there is no active Pro subscription. | `packages/core/tests/errors.test.ts` checks seat failure families. |
| OrganizationProSeatCapacityExceededError | Same adapter, when all purchased seats are assigned. | `packages/core/tests/errors.test.ts` checks seat failure families. |
| OrganizationSlugReservedError | `packages/core/src/auth/organization/policy.ts`, when a caller directly submits a reserved slug. The Better Auth adapter maps it to the existing `BAD_REQUEST` `invalid_slug` response. The normal provisioning flow avoids reserved candidates and tries numbered alternatives. | `packages/core/tests/errors.test.ts`; `packages/core/tests/auth/organization/slug.test.ts` |
| OrganizationEmailVerificationRequiredError | `packages/api/src/orpc/routes/organization/index.ts`, before organization provisioning, with the existing declared 403 code and message. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/organization.test.ts` |
| ProjectUnavailableToCallerError | GitHub project read/update and managed database list adapters. Existing route declarations retain the current not-found status and messages, including the concealment of projects outside an organization. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/github-project-settings.test.ts` |
| ProjectManagerRequiredError | GitHub project display-name update, after the existing organization manager check. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/github-project-settings.test.ts` |
| TemplateNotFoundError | Organization draft delete/archive adapters, for their explicit `not-found` Result. Concealed submission and unpublish not-found Results remain access denied. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/template-deletion-lifecycle.test.ts` |
| TemplateSourceInvalidError | Admin and organization template adapters for explicit invalid-source conditions. | `packages/core/tests/errors.test.ts`; organization template API integration coverage exercises source validation. |
| TemplateSlugInvalidError | Organization submission adapter for the explicit `invalid-slug` Result. | `packages/core/tests/errors.test.ts`; organization template API integration coverage exercises submission validation. |
| TemplateDescriptorInvalidError | Organization submission adapter for the explicit `invalid-descriptor` Result. | `packages/core/tests/errors.test.ts`; organization template API integration coverage exercises descriptor validation. |
| DesignSystemNotFoundError | `packages/core/src/design-system/use-cases.ts` and `images.ts`. | Existing design system API integration tests; per-leaf constructor coverage is not yet enumerated. |
| DesignSystemAccessDeniedError | Same core use cases and image operations, on their explicit access checks. | Existing design system API integration tests; per-leaf constructor coverage is not yet enumerated. |
| DesignSystemInputInvalidError | Same core use cases and image operations, on their explicit input validation failures. | Existing design system API integration tests; per-leaf constructor coverage is not yet enumerated. |
| DesignSystemConflictError | `packages/core/src/design-system/use-cases.ts`, for existing design system conflicts. | Existing design system API integration tests; per-leaf constructor coverage is not yet enumerated. |
| DesignSystemReviewRequiredError | No producer found in current source. Existing design system workflows do not expose a distinct review-required Result. | No producer-specific test. See remaining decision. |
| AvatarImageInvalidError | `packages/core/src/avatars/lifecycle.ts`, for invalid image type, size, or image content. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/avatar.test.ts` |
| ManagedReleaseTargetNotFoundError | No dedicated typed producer. `packages/core/src/managed-releases/use-cases.ts` has generic not-found failures at target lookup and other missing-resource paths; collapsing those into this leaf would broaden its meaning. | No producer-specific test. See remaining decision. |
| ManagedReleaseAccessDeniedError | No dedicated typed producer. The managed release use cases have forbidden outcomes for several distinct authorization checks, currently projected by the API adapter. | No producer-specific test. See remaining decision. |
| ManagedReleaseArchiveInvalidError | `packages/core/src/managed-releases/finalize-upload.ts`, for digest or descriptor mismatch. | `packages/core/tests/errors.test.ts`; managed release finalization tests. |
| ManagedReleaseUploadExpiredError | `packages/core/src/managed-releases/persistence.ts`, for an expired upload attempt. | `packages/core/tests/errors.test.ts`; managed release persistence tests. |
| ManagedReleaseVersionNotNewerError | Same persistence adapter, when the requested release version is not newer. | `packages/core/tests/errors.test.ts`; managed release persistence tests. |
| ManagedDatabaseRecoveryRequiresReconciliationError | `packages/core/src/managed-databases/restoration.ts`, when an uncertain recovery request cannot be confirmed against the existing Neon project. The typed failure remains internal; the API keeps the same generic failed Result projection. | `packages/core/tests/errors.test.ts`; `packages/api/tests/integration/rpc/managed-database-restore.test.ts` |
| ManagedDatabaseRestoreClaimLostError | Same restoration workflow when a conditional claim update or completion loses its claim. It still returns the existing `pending` Result. | `packages/core/tests/errors.test.ts`; restore concurrency and stale-claim cases in `packages/api/tests/integration/rpc/managed-database-restore.test.ts` |
| DatabaseConstraintConflictError | No producer found in current database source. Organization slug provisioning handles its known unique constraint with its existing domain flow, not this leaf. | `packages/core/tests/errors.test.ts` validates family construction only. |
| DatabaseConstraintViolationError | No producer found in current database source. No generic SQLSTATE is translated into a domain validation failure. | `packages/core/tests/errors.test.ts` validates family construction only. |
| DatabaseOperationFailedError | No producer found in current source. Raw database operation failures retain the existing transport error handling. | `packages/core/tests/errors.test.ts` validates family construction only. |
| GitHubRepositoryRequestFailedError | `packages/core/src/integrations/github-app/repositories.ts` and `project-config.ts`, for provider request failures. | `packages/core/tests/errors.test.ts`; GitHub App adapter tests. |
| GitHubProjectConfigInvalidError | `packages/core/src/integrations/github-app/project-config.ts`, for invalid or oversized provider configuration responses. | `packages/core/tests/errors.test.ts`; GitHub App project configuration tests. |
| NeonProviderRequestFailedError | `packages/core/src/managed-databases/neon.ts`, for failed Neon provider responses. | `packages/core/tests/errors.test.ts`; managed database restore integration tests. |
| StorageOperationFailedError | `packages/core/src/storage-errors.ts`, which wraps storage operations and retains the cause internally. | `packages/core/tests/errors.test.ts`; avatar and managed release storage integration coverage. |

## Remaining source-backed gaps

- `DesignSystemReviewRequiredError` has no corresponding branch or Result in the current design system workflows. Product must define the state transition and caller-visible behavior before adding a producer.
- Managed release target-not-found and access-denied conditions do exist in source, but the current use case reports them through a shared generic failure union used for several different missing resources and authorization decisions. A producer can be added only at the narrow target lookup and target access checks, with the route preserving the current exact projection. Do not assign these leaves to unrelated upload, publication, or release lookups.
- Database constraint conflicts, constraint violations, and operation failures have no typed producer in current source. The three leaf constructors are exercised in family-level tests only. A producer requires an owning adapter decision that identifies a constraint's product meaning; do not infer one from arbitrary SQLSTATEs.

## Verification state

At the starting revision `cca2b437996c69afbb095ded17bb90527d5a665f`, the user reported all 11 GitHub Actions workflows green. Actions on `b84b267555acc32d83ed273c6c95661dbba1a755` found one missing type import in the restore workflow and unused oRPC handler parameters after the handlers switched to typed failures. The reported Build, Type Check, CLI init, CLI artifact, preview, unit, and integration failures shared the core build error; Lint also reported the unused parameters. The integration log showed MinIO became ready before the build step failed. Those source issues are corrected in the next commit. No local tests or typechecks are run in this T3 worktree; the new pushed head remains subject to GitHub Actions.
