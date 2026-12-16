import { error, type ErrorFactory } from "@deessejs/errors"
import {
  failureDescriptorSchema,
  type FailureDescriptor,
} from "@workspace/contracts/v1"
import { z } from "zod"

type CoreErrorFactory<S extends z.ZodType> = ErrorFactory<
  Extract<z.input<S>, Record<string, unknown>>,
  Extract<z.output<S>, Record<string, unknown>>
>

/**
 * Core failure without a public wire projection. The transport keeps its
 * generic redacted 500 path for it, exactly as for any other unexpected error.
 */
export class CoreInternalError extends Error {}

// `declaredCode` is an opt-in: a procedure that declares this oRPC code
// answers with its own declared status, code and message. Other failures keep
// the category projection.
const rootFields = z.object({
  failure: failureDescriptorSchema,
  declaredCode: z.string().optional(),
})
const domainFields = rootFields.extend({ domain: z.literal("domain") })
const dependencyFields = rootFields.extend({ domain: z.literal("dependency") })

export const DeesseError: CoreErrorFactory<typeof rootFields> = error({
  name: "DeesseError",
  fields: rootFields,
  message: ({ failure }) => failure.safeMessage,
})

export const DomainError: CoreErrorFactory<typeof domainFields> = error({
  name: "DomainError",
  fields: domainFields,
  inherits: DeesseError,
  message: ({ failure }) => failure.safeMessage,
})

export const DependencyError: CoreErrorFactory<typeof dependencyFields> = error({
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
export const OrganizationError: CoreErrorFactory<typeof organizationFields> = error({
  name: "OrganizationError",
  fields: organizationFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const organizationAccessDeniedFields = organizationFields.extend({ code: z.literal("ORGANIZATION_ACCESS_DENIED") })
export const OrganizationAccessDeniedError: CoreErrorFactory<typeof organizationAccessDeniedFields> = error({
  name: "OrganizationAccessDeniedError",
  fields: organizationAccessDeniedFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})

export const createOrganizationAccessDeniedError = () =>
  OrganizationAccessDeniedError({
    failure: createFailureDescriptor({
      id: "organization.access-denied",
      category: "forbidden",
      safeMessage: "You cannot access this organization.",
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_ACCESS_DENIED",
    declaredCode: "ORGANIZATION_ACCESS_DENIED",
  })
const organizationMemberNotFoundFields = organizationFields.extend({ code: z.literal("ORGANIZATION_MEMBER_NOT_FOUND") })
export const OrganizationMemberNotFoundError: CoreErrorFactory<typeof organizationMemberNotFoundFields> = error({
  name: "OrganizationMemberNotFoundError",
  fields: organizationMemberNotFoundFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
const organizationProSeatRequiredFields = organizationFields.extend({ code: z.literal("ORGANIZATION_PRO_SEAT_REQUIRED") })
export const OrganizationProSeatRequiredError: CoreErrorFactory<typeof organizationProSeatRequiredFields> = error({
  name: "OrganizationProSeatRequiredError",
  fields: organizationProSeatRequiredFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
const organizationProSeatCapacityExceededFields = organizationFields.extend({ code: z.literal("ORGANIZATION_PRO_SEAT_CAPACITY_EXCEEDED") })
export const OrganizationProSeatCapacityExceededError: CoreErrorFactory<typeof organizationProSeatCapacityExceededFields> = error({
  name: "OrganizationProSeatCapacityExceededError",
  fields: organizationProSeatCapacityExceededFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})
const organizationSlugReservedFields = organizationFields.extend({ code: z.literal("ORGANIZATION_SLUG_RESERVED") })
export const OrganizationSlugReservedError: CoreErrorFactory<typeof organizationSlugReservedFields> = error({
  name: "OrganizationSlugReservedError",
  fields: organizationSlugReservedFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})

export const createOrganizationSlugReservedError = (slug: string) =>
  OrganizationSlugReservedError({
    failure: createFailureDescriptor({
      id: "organization.slug-reserved",
      category: "bad-request",
      safeMessage: `Organization slug "${slug}" is reserved.`,
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_SLUG_RESERVED",
  })
const organizationEmailVerificationRequiredFields = organizationFields.extend({ code: z.literal("ORGANIZATION_EMAIL_VERIFICATION_REQUIRED") })
export const OrganizationEmailVerificationRequiredError: CoreErrorFactory<typeof organizationEmailVerificationRequiredFields> = error({
  name: "OrganizationEmailVerificationRequiredError",
  fields: organizationEmailVerificationRequiredFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})

export const createOrganizationEmailVerificationRequiredError = () =>
  OrganizationEmailVerificationRequiredError({
    failure: createFailureDescriptor({
      id: "organization.email-verification-required",
      category: "forbidden",
      safeMessage: "Verify your email before creating an organization.",
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_EMAIL_VERIFICATION_REQUIRED",
    declaredCode: "ORGANIZATION_EMAIL_VERIFICATION_REQUIRED",
  })

const projectFields = domainFields.extend({ family: z.literal("project") })
export const ProjectError: CoreErrorFactory<typeof projectFields> = error({
  name: "ProjectError",
  fields: projectFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const projectUnavailableToCallerFields = projectFields.extend({ code: z.literal("PROJECT_NOT_FOUND") })
export const ProjectUnavailableToCallerError: CoreErrorFactory<typeof projectUnavailableToCallerFields> = error({
  name: "ProjectUnavailableToCallerError",
  fields: projectUnavailableToCallerFields,
  inherits: ProjectError,
  message: ({ failure }) => failure.safeMessage,
})

export const createProjectUnavailableToCallerError = (safeMessage: string) =>
  ProjectUnavailableToCallerError({
    failure: createFailureDescriptor({
      id: "project.not-found",
      category: "not-found",
      safeMessage,
    }),
    domain: "domain",
    family: "project",
    code: "PROJECT_NOT_FOUND",
    declaredCode: "PROJECT_NOT_FOUND",
  })
const projectManagerRequiredFields = projectFields.extend({ code: z.literal("PROJECT_MANAGER_REQUIRED") })
export const ProjectManagerRequiredError: CoreErrorFactory<typeof projectManagerRequiredFields> = error({
  name: "ProjectManagerRequiredError",
  fields: projectManagerRequiredFields,
  inherits: ProjectError,
  message: ({ failure }) => failure.safeMessage,
})

export const createProjectManagerRequiredError = () =>
  ProjectManagerRequiredError({
    failure: createFailureDescriptor({
      id: "project.manager-required",
      category: "forbidden",
      safeMessage: "An organization owner or admin is required to rename projects.",
    }),
    domain: "domain",
    family: "project",
    code: "PROJECT_MANAGER_REQUIRED",
    declaredCode: "PROJECT_MANAGEMENT_REQUIRED",
  })

const templateFields = domainFields.extend({ family: z.literal("template") })
export const TemplateError: CoreErrorFactory<typeof templateFields> = error({
  name: "TemplateError",
  fields: templateFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const templateNotFoundFields = templateFields.extend({ code: z.literal("TEMPLATE_NOT_FOUND") })
export const TemplateNotFoundError: CoreErrorFactory<typeof templateNotFoundFields> = error({
  name: "TemplateNotFoundError",
  fields: templateNotFoundFields,
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})

export const createTemplateNotFoundError = () =>
  TemplateNotFoundError({
    failure: createFailureDescriptor({
      id: "template.not-found",
      category: "not-found",
      safeMessage: "",
    }),
    domain: "domain",
    family: "template",
    code: "TEMPLATE_NOT_FOUND",
  })
const templateSourceInvalidFields = templateFields.extend({ code: z.literal("TEMPLATE_SOURCE_INVALID") })
export const TemplateSourceInvalidError: CoreErrorFactory<typeof templateSourceInvalidFields> = error({
  name: "TemplateSourceInvalidError",
  fields: templateSourceInvalidFields,
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})

export const createTemplateSourceInvalidError = (input: {
  declaredCode: string
  safeMessage: string
}) =>
  TemplateSourceInvalidError({
    failure: createFailureDescriptor({
      id: "template.source-invalid",
      category: "bad-request",
      safeMessage: input.safeMessage,
    }),
    domain: "domain",
    family: "template",
    code: "TEMPLATE_SOURCE_INVALID",
    declaredCode: input.declaredCode,
  })
const templateSlugInvalidFields = templateFields.extend({ code: z.literal("TEMPLATE_SLUG_INVALID") })
export const TemplateSlugInvalidError: CoreErrorFactory<typeof templateSlugInvalidFields> = error({
  name: "TemplateSlugInvalidError",
  fields: templateSlugInvalidFields,
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})

export const createTemplateSlugInvalidError = (input: {
  declaredCode: string
  safeMessage: string
}) =>
  TemplateSlugInvalidError({
    failure: createFailureDescriptor({
      id: "template.slug-invalid",
      category: "bad-request",
      safeMessage: input.safeMessage,
    }),
    domain: "domain",
    family: "template",
    code: "TEMPLATE_SLUG_INVALID",
    declaredCode: input.declaredCode,
  })
const templateDescriptorInvalidFields = templateFields.extend({ code: z.literal("TEMPLATE_DESCRIPTOR_INVALID") })
export const TemplateDescriptorInvalidError: CoreErrorFactory<typeof templateDescriptorInvalidFields> = error({
  name: "TemplateDescriptorInvalidError",
  fields: templateDescriptorInvalidFields,
  inherits: TemplateError,
  message: ({ failure }) => failure.safeMessage,
})

export const createTemplateDescriptorInvalidError = (input: {
  declaredCode: string
  safeMessage: string
}) =>
  TemplateDescriptorInvalidError({
    failure: createFailureDescriptor({
      id: "template.descriptor-invalid",
      category: "bad-request",
      safeMessage: input.safeMessage,
    }),
    domain: "domain",
    family: "template",
    code: "TEMPLATE_DESCRIPTOR_INVALID",
    declaredCode: input.declaredCode,
  })

const designSystemFields = domainFields.extend({ family: z.literal("design-system") })
export const DesignSystemError: CoreErrorFactory<typeof designSystemFields> = error({
  name: "DesignSystemError",
  fields: designSystemFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const designSystemNotFoundFields = designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_NOT_FOUND") })
export const DesignSystemNotFoundError: CoreErrorFactory<typeof designSystemNotFoundFields> = error({
  name: "DesignSystemNotFoundError",
  fields: designSystemNotFoundFields,
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
const designSystemAccessDeniedFields = designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_ACCESS_DENIED") })
export const DesignSystemAccessDeniedError: CoreErrorFactory<typeof designSystemAccessDeniedFields> = error({
  name: "DesignSystemAccessDeniedError",
  fields: designSystemAccessDeniedFields,
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
const designSystemInputInvalidFields = designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_INPUT_INVALID") })
export const DesignSystemInputInvalidError: CoreErrorFactory<typeof designSystemInputInvalidFields> = error({
  name: "DesignSystemInputInvalidError",
  fields: designSystemInputInvalidFields,
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
const designSystemConflictFields = designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_CONFLICT") })
export const DesignSystemConflictError: CoreErrorFactory<typeof designSystemConflictFields> = error({
  name: "DesignSystemConflictError",
  fields: designSystemConflictFields,
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})
const designSystemReviewRequiredFields = designSystemFields.extend({ code: z.literal("DESIGN_SYSTEM_REVIEW_REQUIRED") })
export const DesignSystemReviewRequiredError: CoreErrorFactory<typeof designSystemReviewRequiredFields> = error({
  name: "DesignSystemReviewRequiredError",
  fields: designSystemReviewRequiredFields,
  inherits: DesignSystemError,
  message: ({ failure }) => failure.safeMessage,
})

const avatarFields = domainFields.extend({ family: z.literal("avatar") })
export const AvatarError: CoreErrorFactory<typeof avatarFields> = error({
  name: "AvatarError",
  fields: avatarFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const avatarImageInvalidFields = avatarFields.extend({ code: z.literal("AVATAR_UPLOAD_INVALID") })
export const AvatarImageInvalidError: CoreErrorFactory<typeof avatarImageInvalidFields> = error({
  name: "AvatarImageInvalidError",
  fields: avatarImageInvalidFields,
  inherits: AvatarError,
  message: ({ failure }) => failure.safeMessage,
})
const avatarUploadNotFoundFields = avatarFields.extend({ code: z.literal("AVATAR_UPLOAD_NOT_FOUND") })
export const AvatarUploadNotFoundError: CoreErrorFactory<typeof avatarUploadNotFoundFields> = error({
  name: "AvatarUploadNotFoundError",
  fields: avatarUploadNotFoundFields,
  inherits: AvatarError,
  message: ({ failure }) => failure.safeMessage,
})
const avatarAccessDeniedFields = avatarFields.extend({ code: z.literal("AVATAR_ACCESS_DENIED") })
export const AvatarAccessDeniedError: CoreErrorFactory<typeof avatarAccessDeniedFields> = error({
  name: "AvatarAccessDeniedError",
  fields: avatarAccessDeniedFields,
  inherits: AvatarError,
  message: ({ failure }) => failure.safeMessage,
})

export const createAvatarUploadInvalidError = () =>
  AvatarImageInvalidError({
    failure: createFailureDescriptor({
      id: "avatar.upload-invalid",
      category: "bad-request",
      safeMessage: "Avatar image is invalid.",
    }),
    domain: "domain",
    family: "avatar",
    code: "AVATAR_UPLOAD_INVALID",
    declaredCode: "AVATAR_UPLOAD_INVALID",
  })

export const createAvatarUploadNotFoundError = () =>
  AvatarUploadNotFoundError({
    failure: createFailureDescriptor({
      id: "avatar.upload-not-found",
      category: "not-found",
      safeMessage: "Avatar upload was not found.",
    }),
    domain: "domain",
    family: "avatar",
    code: "AVATAR_UPLOAD_NOT_FOUND",
    declaredCode: "AVATAR_UPLOAD_NOT_FOUND",
  })

export const createAvatarAccessDeniedError = () =>
  AvatarAccessDeniedError({
    failure: createFailureDescriptor({
      id: "avatar.access-denied",
      category: "forbidden",
      safeMessage: "Avatar access denied.",
    }),
    domain: "domain",
    family: "avatar",
    code: "AVATAR_ACCESS_DENIED",
    declaredCode: "AVATAR_ACCESS_DENIED",
  })

const organizationProvisioningFields = organizationFields.extend({
  code: z.enum([
    "ORGANIZATION_SLUG_INVALID",
    "ORGANIZATION_CREATE_IN_PROGRESS",
    "ORGANIZATION_CREATE_FAILED",
  ]),
})
export const OrganizationProvisioningError: CoreErrorFactory<typeof organizationProvisioningFields> = error({
  name: "OrganizationProvisioningError",
  fields: organizationProvisioningFields,
  inherits: OrganizationError,
  message: ({ failure }) => failure.safeMessage,
})

export const createOrganizationSlugInvalidError = (
  safeMessage = "That organization slug cannot be used."
) =>
  OrganizationProvisioningError({
    failure: createFailureDescriptor({
      id: "organization.slug-invalid",
      category: "bad-request",
      safeMessage,
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_SLUG_INVALID",
    declaredCode: "ORGANIZATION_SLUG_INVALID",
  })

export const createOrganizationCreateInProgressError = () =>
  OrganizationProvisioningError({
    failure: createFailureDescriptor({
      id: "organization.create-in-progress",
      category: "conflict",
      safeMessage: "An organization is already being created for this account.",
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_CREATE_IN_PROGRESS",
    declaredCode: "ORGANIZATION_CREATE_IN_PROGRESS",
  })

export const createOrganizationCreateFailedError = () =>
  OrganizationProvisioningError({
    failure: createFailureDescriptor({
      id: "organization.create-failed",
      category: "unavailable",
      safeMessage: "The organization could not be created.",
    }),
    domain: "domain",
    family: "organization",
    code: "ORGANIZATION_CREATE_FAILED",
    declaredCode: "ORGANIZATION_CREATE_FAILED",
  })

const managedReleaseFields = domainFields.extend({ family: z.literal("managed-release") })
export const ManagedReleaseError: CoreErrorFactory<typeof managedReleaseFields> = error({
  name: "ManagedReleaseError",
  fields: managedReleaseFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const managedReleaseTargetNotFoundFields = managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_TARGET_NOT_FOUND") })
export const ManagedReleaseTargetNotFoundError: CoreErrorFactory<typeof managedReleaseTargetNotFoundFields> = error({
  name: "ManagedReleaseTargetNotFoundError",
  fields: managedReleaseTargetNotFoundFields,
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
const managedReleaseAccessDeniedFields = managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_ACCESS_DENIED") })
export const ManagedReleaseAccessDeniedError: CoreErrorFactory<typeof managedReleaseAccessDeniedFields> = error({
  name: "ManagedReleaseAccessDeniedError",
  fields: managedReleaseAccessDeniedFields,
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})

export const createManagedReleaseTargetNotFoundError = (
  safeMessage = ""
) =>
  ManagedReleaseTargetNotFoundError({
    failure: createFailureDescriptor({
      id: "managed-release.target-not-found",
      category: "not-found",
      safeMessage,
    }),
    domain: "domain",
    family: "managed-release",
    code: "MANAGED_RELEASE_TARGET_NOT_FOUND",
  })

export const createManagedReleaseAccessDeniedError = (
  safeMessage = ""
) =>
  ManagedReleaseAccessDeniedError({
    failure: createFailureDescriptor({
      id: "managed-release.access-denied",
      category: "forbidden",
      safeMessage,
    }),
    domain: "domain",
    family: "managed-release",
    code: "MANAGED_RELEASE_ACCESS_DENIED",
  })
const managedReleaseArchiveInvalidFields = managedReleaseFields.extend({ code: z.literal("MANAGED_RELEASE_ARCHIVE_INVALID") })
export const ManagedReleaseArchiveInvalidError: CoreErrorFactory<typeof managedReleaseArchiveInvalidFields> = error({
  name: "ManagedReleaseArchiveInvalidError",
  fields: managedReleaseArchiveInvalidFields,
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
const managedReleaseUploadExpiredFields = managedReleaseFields.extend({ code: z.literal("UPLOAD_ATTEMPT_EXPIRED") })
export const ManagedReleaseUploadExpiredError: CoreErrorFactory<typeof managedReleaseUploadExpiredFields> = error({
  name: "ManagedReleaseUploadExpiredError",
  fields: managedReleaseUploadExpiredFields,
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})
const managedReleaseVersionNotNewerFields = managedReleaseFields.extend({ code: z.literal("VERSION_NOT_NEWER") })
export const ManagedReleaseVersionNotNewerError: CoreErrorFactory<typeof managedReleaseVersionNotNewerFields> = error({
  name: "ManagedReleaseVersionNotNewerError",
  fields: managedReleaseVersionNotNewerFields,
  inherits: ManagedReleaseError,
  message: ({ failure }) => failure.safeMessage,
})

export const createManagedReleaseUploadExpiredError = () =>
  ManagedReleaseUploadExpiredError({
    failure: createFailureDescriptor({
      id: "managed-release.upload-expired",
      category: "conflict",
      safeMessage: "UPLOAD_ATTEMPT_EXPIRED",
    }),
    domain: "domain",
    family: "managed-release",
    code: "UPLOAD_ATTEMPT_EXPIRED",
  })

export const createManagedReleaseVersionNotNewerError = () =>
  ManagedReleaseVersionNotNewerError({
    failure: createFailureDescriptor({
      id: "managed-release.version-not-newer",
      category: "conflict",
      safeMessage: "VERSION_NOT_NEWER",
    }),
    domain: "domain",
    family: "managed-release",
    code: "VERSION_NOT_NEWER",
  })

export const createManagedReleaseArchiveInvalidError = (
  reason: "digest" | "descriptor"
) =>
  ManagedReleaseArchiveInvalidError({
    failure: createFailureDescriptor({
      id: "managed-release.archive-invalid",
      category: "bad-request",
      safeMessage:
        reason === "digest"
          ? "Uploaded archive size or digest does not match the publish request."
          : "Embedded descriptor digest does not match the publish request.",
    }),
    domain: "domain",
    family: "managed-release",
    code: "MANAGED_RELEASE_ARCHIVE_INVALID",
  })

const managedDatabaseRecoveryFields = domainFields.extend({ family: z.literal("managed-database-recovery") })
export const ManagedDatabaseRecoveryError: CoreErrorFactory<typeof managedDatabaseRecoveryFields> = error({
  name: "ManagedDatabaseRecoveryError",
  fields: managedDatabaseRecoveryFields,
  inherits: DomainError,
  message: ({ failure }) => failure.safeMessage,
})
const managedDatabaseRecoveryRequiresReconciliationFields = managedDatabaseRecoveryFields.extend({ code: z.literal("RECOVERY_REQUIRES_RECONCILIATION") })
export const ManagedDatabaseRecoveryRequiresReconciliationError: CoreErrorFactory<typeof managedDatabaseRecoveryRequiresReconciliationFields> = error({
  name: "ManagedDatabaseRecoveryRequiresReconciliationError",
  fields: managedDatabaseRecoveryRequiresReconciliationFields,
  inherits: ManagedDatabaseRecoveryError,
  message: ({ failure }) => failure.safeMessage,
})
const managedDatabaseRestoreClaimLostFields = managedDatabaseRecoveryFields.extend({ code: z.literal("RESTORE_CLAIM_LOST") })
export const ManagedDatabaseRestoreClaimLostError: CoreErrorFactory<typeof managedDatabaseRestoreClaimLostFields> = error({
  name: "ManagedDatabaseRestoreClaimLostError",
  fields: managedDatabaseRestoreClaimLostFields,
  inherits: ManagedDatabaseRecoveryError,
  message: ({ failure }) => failure.safeMessage,
})

export const createManagedDatabaseRecoveryRequiresReconciliationError = () =>
  ManagedDatabaseRecoveryRequiresReconciliationError({
    failure: createFailureDescriptor({
      id: "managed-database-recovery.requires-reconciliation",
      category: "precondition",
      safeMessage: "The existing Neon project requires manual reconciliation.",
    }),
    domain: "domain",
    family: "managed-database-recovery",
    code: "RECOVERY_REQUIRES_RECONCILIATION",
  })

export const createManagedDatabaseRestoreClaimLostError = () =>
  ManagedDatabaseRestoreClaimLostError({
    failure: createFailureDescriptor({
      id: "managed-database-recovery.restore-claim-lost",
      category: "conflict",
      safeMessage: "The restore claim is no longer current.",
    }),
    domain: "domain",
    family: "managed-database-recovery",
    code: "RESTORE_CLAIM_LOST",
  })

const databaseFields = dependencyFields.extend({ family: z.literal("database") })
export const DatabaseError: CoreErrorFactory<typeof databaseFields> = error({
  name: "DatabaseError",
  fields: databaseFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
const databaseConstraintConflictFields = databaseFields.extend({ code: z.literal("CONFLICT") })
export const DatabaseConstraintConflictError: CoreErrorFactory<typeof databaseConstraintConflictFields> = error({
  name: "DatabaseConstraintConflictError",
  fields: databaseConstraintConflictFields,
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})
const databaseConstraintViolationFields = databaseFields.extend({ code: z.literal("VALIDATION") })
export const DatabaseConstraintViolationError: CoreErrorFactory<typeof databaseConstraintViolationFields> = error({
  name: "DatabaseConstraintViolationError",
  fields: databaseConstraintViolationFields,
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})
const databaseOperationFailedFields = databaseFields.extend({ code: z.literal("INFRASTRUCTURE") })
export const DatabaseOperationFailedError: CoreErrorFactory<typeof databaseOperationFailedFields> = error({
  name: "DatabaseOperationFailedError",
  fields: databaseOperationFailedFields,
  inherits: DatabaseError,
  message: ({ failure }) => failure.safeMessage,
})

export const createDatabaseConstraintConflictError = (cause?: unknown) => {
  const failure = DatabaseConstraintConflictError({
    failure: createFailureDescriptor({
      id: "database.constraint-conflict",
      category: "conflict",
      safeMessage: "Database constraint conflict.",
    }),
    domain: "dependency",
    family: "database",
    code: "CONFLICT",
  })
  if (cause !== undefined) {
    failure.from(cause instanceof Error ? cause : new Error("Database constraint conflict"))
  }
  return failure
}

export const createDatabaseOperationFailedError = (cause: unknown) => {
  const failure = DatabaseOperationFailedError({
    failure: createFailureDescriptor({
      id: "database.operation-failed",
      category: "unavailable",
      safeMessage: "Database operation failed.",
    }),
    domain: "dependency",
    family: "database",
    code: "INFRASTRUCTURE",
  })
  failure.from(cause instanceof Error ? cause : new Error("Database operation failed"))
  return failure
}

const githubFields = dependencyFields.extend({ family: z.literal("github") })
export const GitHubError: CoreErrorFactory<typeof githubFields> = error({
  name: "GitHubError",
  fields: githubFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
const gitHubRepositoryRequestFailedFields = githubFields.extend({
  code: z.literal("GITHUB_REPOSITORY_REQUEST_FAILED"),
  status: z.number().int().min(100).max(599).optional(),
})
export const GitHubRepositoryRequestFailedError: CoreErrorFactory<typeof gitHubRepositoryRequestFailedFields> = error({
  name: "GitHubRepositoryRequestFailedError",
  fields: gitHubRepositoryRequestFailedFields,
  inherits: GitHubError,
  message: ({ failure }) => failure.safeMessage,
})
const gitHubProjectConfigInvalidFields = githubFields.extend({
  code: z.literal("GITHUB_PROJECT_CONFIG_INVALID"),
  status: z.number().int().min(100).max(599),
  reason: z.enum(["invalid_response", "response_too_large"]),
})
export const GitHubProjectConfigInvalidError: CoreErrorFactory<typeof gitHubProjectConfigInvalidFields> = error({
  name: "GitHubProjectConfigInvalidError",
  fields: gitHubProjectConfigInvalidFields,
  inherits: GitHubError,
  message: ({ failure }) => failure.safeMessage,
})

export const createGitHubRepositoryRequestFailedError = (status?: number) =>
  GitHubRepositoryRequestFailedError({
    failure: createFailureDescriptor({
      id: "github.repository-request-failed",
      category: "unavailable",
      safeMessage: "GitHub repository request failed",
    }),
    domain: "dependency",
    family: "github",
    code: "GITHUB_REPOSITORY_REQUEST_FAILED",
    ...(status === undefined ? {} : { status }),
  })

export const createGitHubProjectConfigInvalidError = (
  reason: "invalid_response" | "response_too_large" = "invalid_response"
) =>
  GitHubProjectConfigInvalidError({
    failure: createFailureDescriptor({
      id: "github.project-config-invalid",
      category: "unavailable",
      safeMessage: "GitHub project configuration request failed",
    }),
    domain: "dependency",
    family: "github",
    code: "GITHUB_PROJECT_CONFIG_INVALID",
    status: 502,
    reason,
  })

const neonFields = dependencyFields.extend({ family: z.literal("neon") })
export const NeonError: CoreErrorFactory<typeof neonFields> = error({
  name: "NeonError",
  fields: neonFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
const neonProviderRequestFailedFields = neonFields.extend({
  code: z.literal("NEON_PROVIDER_REQUEST_FAILED"),
  status: z.number().int().min(100).max(599),
})
export const NeonProviderRequestFailedError: CoreErrorFactory<typeof neonProviderRequestFailedFields> = error({
  name: "NeonProviderRequestFailedError",
  fields: neonProviderRequestFailedFields,
  inherits: NeonError,
  message: ({ failure }) => failure.safeMessage,
})

export const createNeonProviderRequestFailedError = (status: number) =>
  NeonProviderRequestFailedError({
    failure: createFailureDescriptor({
      id: "neon.provider-request-failed",
      category: "unavailable",
      safeMessage: `Neon request failed (${status})`,
    }),
    domain: "dependency",
    family: "neon",
    code: "NEON_PROVIDER_REQUEST_FAILED",
    status,
  })

const storageFields = dependencyFields.extend({ family: z.literal("storage") })
export const StorageError: CoreErrorFactory<typeof storageFields> = error({
  name: "StorageError",
  fields: storageFields,
  inherits: DependencyError,
  message: ({ failure }) => failure.safeMessage,
})
const storageOperationFailedFields = storageFields.extend({ code: z.literal("STORAGE_OPERATION_FAILED") })
export const StorageOperationFailedError: CoreErrorFactory<typeof storageOperationFailedFields> = error({
  name: "StorageOperationFailedError",
  fields: storageOperationFailedFields,
  inherits: StorageError,
  message: ({ failure }) => failure.safeMessage,
})
