import { error } from "@deessejs/errors"
import {
  failureDescriptorSchema,
  type FailureDescriptor,
} from "@workspace/contracts/v1"
import { z } from "zod"

const rootFields = z.object({ failure: failureDescriptorSchema })
const domainFields = rootFields.extend({ domain: z.literal("domain") })
const dependencyFields = rootFields.extend({ domain: z.literal("dependency") })

export const DeesseError = error({
  name: "DeesseError",
  fields: rootFields,
  message: ({ failure }) => failure.safeMessage,
})

export const DomainError = error({
  name: "DomainError",
  fields: domainFields,
  inherits: DeesseError,
  message: ({ failure }) => failure.safeMessage,
})

export const DependencyError = error({
  name: "DependencyError",
  fields: dependencyFields,
  inherits: DeesseError,
  message: ({ failure }) => failure.safeMessage,
})

export function createFailureDescriptor(input: {
  id: string
  category: FailureDescriptor["category"]
  safeMessage: string
  safeData?: Record<string, unknown>
  legacyCli?: FailureDescriptor["legacyCli"]
}): FailureDescriptor {
  return failureDescriptorSchema.parse({
    id: input.id,
    category: input.category,
    safeMessage: input.safeMessage,
    safeData: input.safeData ?? {},
    ...(input.legacyCli ? { legacyCli: input.legacyCli } : {}),
  })
}

const organizationFields = domainFields.extend({ family: z.literal("organization") })
export const OrganizationError = error({
  name: "OrganizationError",
  fields: organizationFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationAccessDeniedError = error({
  name: "OrganizationAccessDeniedError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_ACCESS_DENIED") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationMemberNotFoundError = error({
  name: "OrganizationMemberNotFoundError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_MEMBER_NOT_FOUND") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationProSeatRequiredError = error({
  name: "OrganizationProSeatRequiredError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_PRO_SEAT_REQUIRED") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationProSeatCapacityExceededError = error({
  name: "OrganizationProSeatCapacityExceededError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_PRO_SEAT_CAPACITY_EXCEEDED") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationSlugReservedError = error({
  name: "OrganizationSlugReservedError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_SLUG_RESERVED") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
export const OrganizationEmailVerificationRequiredError = error({
  name: "OrganizationEmailVerificationRequiredError",
  fields: organizationFields.extend({ code: z.literal("ORGANIZATION_EMAIL_VERIFICATION_REQUIRED") }),
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})

const projectFields = domainFields.extend({ family: z.literal("project") })
export const ProjectError = error({
  name: "ProjectError",
  fields: projectFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const ProjectUnavailableToCallerError = error({
  name: "ProjectUnavailableToCallerError",
  fields: projectFields.extend({ code: z.literal("PROJECT_NOT_FOUND") }),
  inherits: ProjectError,
  message: ({ failure }) => failure.safeMessage,
})
export const ProjectManagerRequiredError = error({
  name: "ProjectManagerRequiredError",
  fields: projectFields.extend({ code: z.literal("PROJECT_MANAGER_REQUIRED") }),
  inherits: ProjectError,
  message: ({ failure }) => failure.safeMessage,
})

const templateFields = domainFields.extend({ family: z.literal("template") })
export const TemplateError = error({
  name: "TemplateError",
  fields: templateFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const TemplateNotFoundError = error({
  name: "TemplateNotFoundError",
  fields: templateFields.extend({ code: z.literal("TEMPLATE_NOT_FOUND") }),
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})
export const TemplateSourceInvalidError = error({
  name: "TemplateSourceInvalidError",
  fields: templateFields.extend({ code: z.literal("TEMPLATE_SOURCE_INVALID") }),
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})
export const TemplateSlugInvalidError = error({
  name: "TemplateSlugInvalidError",
  fields: templateFields.extend({ code: z.literal("TEMPLATE_SLUG_INVALID") }),
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})
export const TemplateDescriptorInvalidError = error({
  name: "TemplateDescriptorInvalidError",
  fields: templateFields.extend({ code: z.literal("TEMPLATE_DESCRIPTOR_INVALID") }),
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})

const designSystemFields = domainFields.extend({ family: z.literal("design-system") })
export const DesignSystemError = error({
  name: "DesignSystemError",
  fields: designSystemFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const DesignSystemNotFoundError = error({
  name: "DesignSystemNotFoundError",
  fields: designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_NOT_FOUND") }),
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
export const DesignSystemAccessDeniedError = error({
  name: "DesignSystemAccessDeniedError",
  fields: designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_ACCESS_DENIED") }),
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
export const DesignSystemInputInvalidError = error({
  name: "DesignSystemInputInvalidError",
  fields: designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_INPUT_INVALID") }),
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
export const DesignSystemConflictError = error({
  name: "DesignSystemConflictError",
  fields: designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_CONFLICT") }),
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
export const DesignSystemReviewRequiredError = error({
  name: "DesignSystemReviewRequiredError",
  fields: designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_REVIEW_REQUIRED") }),
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})

const avatarFields = domainFields.extend({ family: z.literal("avatar") })
export const AvatarError = error({
  name: "AvatarError",
  fields: avatarFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const AvatarImageInvalidError = error({
  name: "AvatarImageInvalidError",
  fields: avatarFields.extend({ code: z.literal("AVATAR_UPLOAD_INVALID") }),
  inherits: AvatarError,
  message: ({ failure }) => failure.safeMessage,
})

const managedReleaseFields = domainFields.extend({ family: z.literal("managed-release") })
export const ManagedReleaseError = error({
  name: "ManagedReleaseError",
  fields: managedReleaseFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedReleaseTargetNotFoundError = error({
  name: "ManagedReleaseTargetNotFoundError",
  fields: managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_TARGET_NOT_FOUND") }),
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedReleaseAccessDeniedError = error({
  name: "ManagedReleaseAccessDeniedError",
  fields: managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_ACCESS_DENIED") }),
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedReleaseArchiveInvalidError = error({
  name: "ManagedReleaseArchiveInvalidError",
  fields: managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_ARCHIVE_INVALID") }),
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedReleaseUploadExpiredError = error({
  name: "ManagedReleaseUploadExpiredError",
  fields: managedReleaseFields.extend({ code: z.literal("UPLOAD_ATTEMPT_EXPIRED") }),
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedReleaseVersionNotNewerError = error({
  name: "ManagedReleaseVersionNotNewerError",
  fields: managedReleaseFields.extend({ code: z.literal("VERSION_NOT_NEWER") }),
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})

const managedDatabaseRecoveryFields = domainFields.extend({ family: z.literal("managed-database-recovery") })
export const ManagedDatabaseRecoveryError = error({
  name: "ManagedDatabaseRecoveryError",
  fields: managedDatabaseRecoveryFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedDatabaseRecoveryRequiresReconciliationError = error({
  name: "ManagedDatabaseRecoveryRequiresReconciliationError",
  fields: managedDatabaseRecoveryFields.extend({ code: z.literal("RECOVERY_REQUIRES_RECONCILIATION") }),
  inherits: ManagedDatabaseRecoveryError,
  message: ({ failure }) => failure.safeMessage,
})
export const ManagedDatabaseRestoreClaimLostError = error({
  name: "ManagedDatabaseRestoreClaimLostError",
  fields: managedDatabaseRecoveryFields.extend({ code: z.literal("RESTORE_CLAIM_LOST") }),
  inherits: ManagedDatabaseRecoveryError,
  message: ({ failure }) => failure.safeMessage,
})

const databaseFields = dependencyFields.extend({ family: z.literal("database") })
export const DatabaseError = error({
  name: "DatabaseError",
  fields: databaseFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
export const DatabaseConstraintConflictError = error({
  name: "DatabaseConstraintConflictError",
  fields: databaseFields.extend({ code: z.literal("CONFLICT") }),
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const DatabaseConstraintViolationError = error({
  name: "DatabaseConstraintViolationError",
  fields: databaseFields.extend({ code: z.literal("VALIDATION") }),
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})
export const DatabaseOperationFailedError = error({
  name: "DatabaseOperationFailedError",
  fields: databaseFields.extend({ code: z.literal("INFRASTRUCTURE") }),
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})

const githubFields = dependencyFields.extend({ family: z.literal("github") })
export const GitHubError = error({
  name: "GitHubError",
  fields: githubFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
export const GitHubRepositoryRequestFailedError = error({
  name: "GitHubRepositoryRequestFailedError",
  fields: githubFields.extend({ code: z.literal("GITHUB_REPOSITORY_REQUEST_FAILED") }),
  inherits: GitHubError,
  message: ({ failure }) => failure.safeMessage,
})
export const GitHubProjectConfigInvalidError = error({
  name: "GitHubProjectConfigInvalidError",
  fields: githubFields.extend({ code: z.literal("GITHUB_PROJECT_CONFIG_INVALID") }),
  inherits: GitHubError,
  message: ({ failure }) => failure.safeMessage,
})

const neonFields = dependencyFields.extend({ family: z.literal("neon") })
export const NeonError = error({
  name: "NeonError",
  fields: neonFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
export const NeonProviderRequestFailedError = error({
  name: "NeonProviderRequestFailedError",
  fields: neonFields.extend({ code: z.literal("NEON_PROVIDER_REQUEST_FAILED") }),
  inherits: NeonError,
  message: ({ failure }) => failure.safeMessage,
})

const storageFields = dependencyFields.extend({ family: z.literal("storage") })
export const StorageError = error({
  name: "StorageError",
  fields: storageFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
export const StorageOperationFailedError = error({
  name: "StorageOperationFailedError",
  fields: storageFields.extend({ code: z.literal("STORAGE_OPERATION_FAILED") }),
  inherits: StorageError,
  message: ({ failure }) => failure.safeMessage,
})
