# Errors coverage handoff

Internal review record for the shared error projection in `packages/core/src/errors/index.ts`. It maps each of the 32 leaf families to the code that produces it, and it states what is still missing. It describes the source as found on this branch, not an external specification.

## Status

- The branch has been synced with the current `staging` by a merge commit. The merge resolves the move of the organization auth helpers into `packages/core/src/auth`, and provisioning now throws the declared-error factories with the injected `auth` instance.
- All 32 leaf classes are defined in `packages/core/src/errors/index.ts`.
- 11 leaves have a producer in source. 21 leaves have no producer yet and must not be treated as covered.
- Per-leaf tests exist only for the managed-release, avatar and organization provisioning producers, in `packages/core/tests/errors.test.ts`. The other producers have no per-leaf test yet.
- Nothing has been verified locally. CI on the pushed head is the only verification.

## Leaf coverage

| Leaf | Producer in source | Test |
| --- | --- | --- |
| OrganizationAccessDeniedError | none | none |
| OrganizationMemberNotFoundError | `packages/core/src/organization/persistence.ts` (seat assignment) | none |
| OrganizationProSeatRequiredError | `packages/core/src/organization/persistence.ts` (seat assignment) | none |
| OrganizationProSeatCapacityExceededError | `packages/core/src/organization/persistence.ts` (seat assignment) | none |
| OrganizationSlugReservedError | none | none |
| OrganizationEmailVerificationRequiredError | none in core; the API route still throws its own legacy error | none |
| ProjectUnavailableToCallerError | none | none |
| ProjectManagerRequiredError | none | none |
| TemplateNotFoundError | none | none |
| TemplateSourceInvalidError | none | none |
| TemplateSlugInvalidError | none in core; the API route throws its own legacy error | none |
| TemplateDescriptorInvalidError | none in core; the API route throws its own legacy error | none |
| DesignSystemNotFoundError | `packages/core/src/design-system/use-cases.ts`, `images.ts` | none |
| DesignSystemAccessDeniedError | `packages/core/src/design-system/use-cases.ts`, `images.ts` | none |
| DesignSystemInputInvalidError | `packages/core/src/design-system/use-cases.ts`, `images.ts` | none |
| DesignSystemConflictError | `packages/core/src/design-system/use-cases.ts` | none |
| DesignSystemReviewRequiredError | none | none |
| AvatarImageInvalidError | `packages/core/src/avatars/lifecycle.ts` | `packages/core/tests/errors.test.ts` (factory and family only) |
| ManagedReleaseTargetNotFoundError | none | none |
| ManagedReleaseAccessDeniedError | none | none |
| ManagedReleaseArchiveInvalidError | `packages/core/src/managed-releases/finalize-upload.ts` | `packages/core/tests/errors.test.ts` |
| ManagedReleaseUploadExpiredError | `packages/core/src/managed-releases/persistence.ts` | `packages/core/tests/errors.test.ts` |
| ManagedReleaseVersionNotNewerError | `packages/core/src/managed-releases/persistence.ts` | `packages/core/tests/errors.test.ts` |
| ManagedDatabaseRecoveryRequiresReconciliationError | none | none |
| ManagedDatabaseRestoreClaimLostError | none | none |
| DatabaseConstraintConflictError | none | none |
| DatabaseConstraintViolationError | none | none |
| DatabaseOperationFailedError | none | none |
| GitHubRepositoryRequestFailedError | none | none |
| GitHubProjectConfigInvalidError | none | none |
| NeonProviderRequestFailedError | none | none |
| StorageOperationFailedError | none | none |

## Decisions still open

1. Dependency leaves (database constraint and operation, GitHub request, Neon provider, storage). Mapping their raw failures to declared errors changes the response from the redacted 500 to a category status. That changes the wire. Either the leaves stay out, which breaks the rule that every leaf has a producer, or the wire change is approved.
2. Leaves with no legacy condition in source (`DesignSystemReviewRequiredError`, the managed database recovery leaves, and the managed release target and access leaves). Each needs a named condition before a producer can be written.
3. Leaves whose legacy response is raised inside the API route (organization email verification, template slug and descriptor). Moving them into core changes where the error is built, so the exact code, status and message must be proven equal by tests before the route is changed.

## Verification

Nothing has been run on the VPS. The CI workflows on the pushed head are the only verification.
