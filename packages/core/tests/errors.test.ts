import { is } from "@deessejs/errors"
import { describe, expect, it } from "vitest"
import {
  AvatarAccessDeniedError,
  CoreInternalError,
  AvatarError,
  AvatarImageInvalidError,
  AvatarUploadNotFoundError,
  createAvatarAccessDeniedError,
  createAvatarUploadInvalidError,
  createAvatarUploadNotFoundError,
  createDatabaseOperationFailedError,
  createManagedReleaseAccessDeniedError,
  createManagedReleaseArchiveInvalidError,
  createManagedReleaseTargetNotFoundError,
  createManagedReleaseUploadExpiredError,
  createManagedReleaseVersionNotNewerError,
  createManagedDatabaseRecoveryRequiresReconciliationError,
  createManagedDatabaseRestoreClaimLostError,
  DeesseError,
  createOrganizationAccessDeniedError,
  createOrganizationEmailVerificationRequiredError,
  DesignSystemAccessDeniedError,
  DesignSystemError,
  DependencyError,
  createOrganizationCreateFailedError,
  createOrganizationCreateInProgressError,
  createOrganizationSlugInvalidError,
  createOrganizationSlugReservedError,
  createProjectManagerRequiredError,
  createProjectUnavailableToCallerError,
  createTemplateDescriptorInvalidError,
  createTemplateNotFoundError,
  createTemplateSlugInvalidError,
  createTemplateSourceInvalidError,
  DomainError,
  DatabaseConstraintConflictError,
  DatabaseConstraintViolationError,
  DatabaseError,
  DatabaseOperationFailedError,
  ManagedReleaseAccessDeniedError,
  ManagedReleaseTargetNotFoundError,
  createGitHubProjectConfigInvalidError,
  createGitHubRepositoryRequestFailedError,
  createNeonProviderRequestFailedError,
  OrganizationError,
  OrganizationMemberNotFoundError,
  OrganizationProSeatCapacityExceededError,
  OrganizationProSeatRequiredError,
  OrganizationProvisioningError,
  OrganizationSlugReservedError,
  ProjectManagerRequiredError,
  ProjectUnavailableToCallerError,
  TemplateDescriptorInvalidError,
  TemplateNotFoundError,
  TemplateSlugInvalidError,
  TemplateSourceInvalidError,
  ManagedDatabaseRecoveryRequiresReconciliationError,
  ManagedDatabaseRestoreClaimLostError,
  StorageOperationFailedError,
} from "../src/errors/index.js"
import { DesignSystemUseCaseError } from "../src/design-system/use-cases.js"
import { classifyStorageOperations } from "../src/storage-errors.js"

describe("Core business errors", () => {
  it("projects managed release failures through their categories and exact messages", () => {
    expect(createManagedReleaseUploadExpiredError().fields.failure).toMatchObject({
      category: "conflict",
      safeMessage: "UPLOAD_ATTEMPT_EXPIRED",
    })
    expect(createManagedReleaseVersionNotNewerError().fields.failure).toMatchObject({
      category: "conflict",
      safeMessage: "VERSION_NOT_NEWER",
    })
    expect(createManagedReleaseArchiveInvalidError("digest").fields.failure).toMatchObject({
      category: "bad-request",
      safeMessage: "Uploaded archive size or digest does not match the publish request.",
    })
    expect(createManagedReleaseArchiveInvalidError("descriptor").fields.failure).toMatchObject({
      category: "bad-request",
      safeMessage: "Embedded descriptor digest does not match the publish request.",
    })
  })

  it("classifies managed release target lookup and access failures", () => {
    const notFound = createManagedReleaseTargetNotFoundError()
    const accessDenied = createManagedReleaseAccessDeniedError(
      "An active Pro seat is required to access this protected release."
    )

    expect(is(notFound, ManagedReleaseTargetNotFoundError)).toBe(true)
    expect(notFound.fields.failure).toMatchObject({
      category: "not-found",
      safeMessage: "",
    })
    expect(is(accessDenied, ManagedReleaseAccessDeniedError)).toBe(true)
    expect(accessDenied.fields.failure).toMatchObject({
      category: "forbidden",
      safeMessage: "An active Pro seat is required to access this protected release.",
    })
  })

  it("keeps internal failures outside the wire projection", () => {
    const internal = new CoreInternalError("Neon provisioning is not configured")

    expect(internal).toBeInstanceOf(Error)
    expect(internal.name).toBe("Error")
    expect(internal.message).toBe("Neon provisioning is not configured")
    expect(is(internal, DeesseError)).toBe(false)
  })

  it("builds typed avatar failures that match their family", () => {
    const cases = [
      [createAvatarUploadInvalidError(), AvatarImageInvalidError, "AVATAR_UPLOAD_INVALID"],
      [createAvatarUploadNotFoundError(), AvatarUploadNotFoundError, "AVATAR_UPLOAD_NOT_FOUND"],
      [createAvatarAccessDeniedError(), AvatarAccessDeniedError, "AVATAR_ACCESS_DENIED"],
    ] as const

    for (const [error, factory, code] of cases) {
      expect(is(error, factory)).toBe(true)
      expect(is(error, AvatarError)).toBe(true)
      expect(is(error, DomainError)).toBe(true)
      expect(error.fields.code).toBe(code)
    }
  })

  it("builds typed organization provisioning failures with their declared messages", () => {
    const cases = [
      [createOrganizationSlugInvalidError(), "ORGANIZATION_SLUG_INVALID", "That organization slug cannot be used."],
      [createOrganizationCreateInProgressError(), "ORGANIZATION_CREATE_IN_PROGRESS", "An organization is already being created for this account."],
      [createOrganizationCreateFailedError(), "ORGANIZATION_CREATE_FAILED", "The organization could not be created."],
    ] as const

    for (const [error, code, message] of cases) {
      expect(is(error, OrganizationProvisioningError)).toBe(true)
      expect(is(error, OrganizationError)).toBe(true)
      expect(is(error, DomainError)).toBe(true)
      expect(error.fields.code).toBe(code)
      expect(error.fields.declaredCode).toBe(code)
      expect(error.fields.failure.safeMessage).toBe(message)
      expect(error.message).toBe(message)
    }
  })

  it("keeps organization policy failures typed with the existing declared projection", () => {
    const cases = [
      [
        createOrganizationAccessDeniedError(),
        "ORGANIZATION_ACCESS_DENIED",
        "You cannot access this organization.",
      ],
      [
        createOrganizationEmailVerificationRequiredError(),
        "ORGANIZATION_EMAIL_VERIFICATION_REQUIRED",
        "Verify your email before creating an organization.",
      ],
      [
        createOrganizationSlugInvalidError(),
        "ORGANIZATION_SLUG_INVALID",
        "That organization slug cannot be used.",
      ],
    ] as const

    for (const [error, code, message] of cases) {
      expect(error.fields.code).toBe(code)
      expect(error.fields.declaredCode).toBe(code)
      expect(error.fields.failure.safeMessage).toBe(message)
    }

    const reserved = createOrganizationSlugReservedError("admin")
    expect(is(reserved, OrganizationSlugReservedError)).toBe(true)
    expect(reserved.fields.failure.safeMessage).toBe(
      'Organization slug "admin" is reserved.'
    )
  })

  it("retains project and template leaf classifications and route declarations", () => {
    const projectNotFound = createProjectUnavailableToCallerError(
      "This project was not found in this organization."
    )
    expect(is(projectNotFound, ProjectUnavailableToCallerError)).toBe(true)
    expect(projectNotFound.fields.declaredCode).toBe("PROJECT_NOT_FOUND")
    expect(projectNotFound.fields.failure.safeMessage).toBe(
      "This project was not found in this organization."
    )

    const projectManager = createProjectManagerRequiredError()
    expect(is(projectManager, ProjectManagerRequiredError)).toBe(true)
    expect(projectManager.fields.declaredCode).toBe("PROJECT_MANAGEMENT_REQUIRED")

    const templateNotFound = createTemplateNotFoundError()
    expect(is(templateNotFound, TemplateNotFoundError)).toBe(true)
    expect(templateNotFound.fields.failure.category).toBe("not-found")
    expect(templateNotFound.fields.failure.safeMessage).toBe("")

    const templateCases = [
      [
        createTemplateSourceInvalidError({
          declaredCode: "TEMPLATE_GITHUB_SOURCE_INVALID",
          safeMessage: "Use a URL to a public GitHub repository.",
        }),
        TemplateSourceInvalidError,
        "TEMPLATE_SOURCE_INVALID",
        "TEMPLATE_GITHUB_SOURCE_INVALID",
      ],
      [
        createTemplateSlugInvalidError({
          declaredCode: "TEMPLATE_SLUG_INVALID",
          safeMessage: "Use a lowercase template slug with letters, numbers, and hyphens.",
        }),
        TemplateSlugInvalidError,
        "TEMPLATE_SLUG_INVALID",
        "TEMPLATE_SLUG_INVALID",
      ],
      [
        createTemplateDescriptorInvalidError({
          declaredCode: "TEMPLATE_DESCRIPTOR_INVALID",
          safeMessage: 'The selected commit must contain an installable "deesse-template.json" descriptor.',
        }),
        TemplateDescriptorInvalidError,
        "TEMPLATE_DESCRIPTOR_INVALID",
        "TEMPLATE_DESCRIPTOR_INVALID",
      ],
    ] as const

    for (const [error, factory, code, declaredCode] of templateCases) {
      expect(is(error, factory)).toBe(true)
      expect(error.fields.code).toBe(code)
      expect(error.fields.declaredCode).toBe(declaredCode)
    }
  })

  it("classifies managed database recovery decisions without defining a wire projection", () => {
    const reconciliation = createManagedDatabaseRecoveryRequiresReconciliationError()
    expect(is(reconciliation, ManagedDatabaseRecoveryRequiresReconciliationError)).toBe(true)
    expect(reconciliation.fields).not.toHaveProperty("declaredCode")
    expect(reconciliation.fields.failure.category).toBe("precondition")

    const claimLost = createManagedDatabaseRestoreClaimLostError()
    expect(is(claimLost, ManagedDatabaseRestoreClaimLostError)).toBe(true)
    expect(claimLost.fields).not.toHaveProperty("declaredCode")
    expect(claimLost.fields.failure.category).toBe("conflict")
  })

  it("matches a leaf through its domain and family parents", () => {
    const failure = {
      id: "design-system.access-denied",
      category: "forbidden" as const,
      safeMessage: "forbidden",
      safeData: {},
    }
    const error = DesignSystemAccessDeniedError({
      failure,
      domain: "domain",
      family: "design-system",
      code: "DESIGN_SYSTEM_ACCESS_DENIED",
    })

    expect(is(error, DesignSystemAccessDeniedError)).toBe(true)
    expect(is(error, DesignSystemError)).toBe(true)
    expect(is(error, DomainError)).toBe(true)
    expect(is(error, DeesseError)).toBe(true)
  })

  it("keeps each produced design system failure on its existing leaf", () => {
    const cases = [
      ["forbidden", "DESIGN_SYSTEM_ACCESS_DENIED", "forbidden"],
      ["not-found", "DESIGN_SYSTEM_NOT_FOUND", "not-found"],
      ["conflict", "DESIGN_SYSTEM_CONFLICT", "conflict"],
      ["bad-request", "DESIGN_SYSTEM_INPUT_INVALID", "bad-request"],
    ] as const

    for (const [reason, code, message] of cases) {
      const error = DesignSystemUseCaseError(reason)
      expect(error.fields.code).toBe(code)
      expect(error.fields.failure.category).toBe(message)
      expect(error.fields.failure.safeMessage).toBe(message)
      expect(is(error, DesignSystemError)).toBe(true)
      expect(is(error, DomainError)).toBe(true)
    }
  })

  it("retains the organization seat leaves and their existing categories", () => {
    const failure = {
      id: "organization.seat-test",
      category: "precondition" as const,
      safeMessage: "seat condition",
      safeData: {},
    }
    const cases = [
      [OrganizationMemberNotFoundError({
        failure: { ...failure, category: "not-found" },
        domain: "domain",
        family: "organization",
        code: "ORGANIZATION_MEMBER_NOT_FOUND",
      }), "ORGANIZATION_MEMBER_NOT_FOUND", "not-found"],
      [OrganizationProSeatRequiredError({
        failure,
        domain: "domain",
        family: "organization",
        code: "ORGANIZATION_PRO_SEAT_REQUIRED",
      }), "ORGANIZATION_PRO_SEAT_REQUIRED", "precondition"],
      [OrganizationProSeatCapacityExceededError({
        failure,
        domain: "domain",
        family: "organization",
        code: "ORGANIZATION_PRO_SEAT_CAPACITY_EXCEEDED",
      }), "ORGANIZATION_PRO_SEAT_CAPACITY_EXCEEDED", "precondition"],
    ] as const

    for (const [error, code, category] of cases) {
      expect(error.fields.code).toBe(code)
      expect(error.fields.failure.category).toBe(category)
      expect(is(error, OrganizationError)).toBe(true)
      expect(is(error, DomainError)).toBe(true)
    }
  })

  it("keeps dependency leaves available for internal adapter classification", () => {
    const failure = {
      id: "dependency.test",
      category: "unavailable" as const,
      safeMessage: "Dependency operation failed.",
      safeData: {},
    }
    const cases = [
      [DatabaseConstraintConflictError({ failure, domain: "dependency", family: "database", code: "CONFLICT" }), "CONFLICT", failure.safeMessage],
      [DatabaseConstraintViolationError({ failure, domain: "dependency", family: "database", code: "VALIDATION" }), "VALIDATION", failure.safeMessage],
      [DatabaseOperationFailedError({ failure, domain: "dependency", family: "database", code: "INFRASTRUCTURE" }), "INFRASTRUCTURE", failure.safeMessage],
      [createGitHubRepositoryRequestFailedError(502), "GITHUB_REPOSITORY_REQUEST_FAILED", "GitHub repository request failed"],
      [createGitHubProjectConfigInvalidError(), "GITHUB_PROJECT_CONFIG_INVALID", "GitHub project configuration request failed"],
      [createNeonProviderRequestFailedError(503), "NEON_PROVIDER_REQUEST_FAILED", "Neon request failed (503)"],
      [StorageOperationFailedError({ failure, domain: "dependency", family: "storage", code: "STORAGE_OPERATION_FAILED" }), "STORAGE_OPERATION_FAILED", failure.safeMessage],
    ] as const

    for (const [error, code, message] of cases) {
      expect(error.fields.code).toBe(code)
      expect(is(error, DependencyError)).toBe(true)
      expect(error.fields.failure.safeMessage).toBe(message)
    }
  })

  it("classifies database probe failures without retaining details in the message", () => {
    const cause = new Error("private database host and credentials")
    const failure = createDatabaseOperationFailedError(cause)

    expect(is(failure, DatabaseOperationFailedError)).toBe(true)
    expect(is(failure, DatabaseError)).toBe(true)
    expect(is(failure, DependencyError)).toBe(true)
    expect(failure.fields.failure.safeMessage).toBe("Database operation failed.")
    expect(failure.message).toBe("Database operation failed.")
  })

  it("classifies object store failures internally while preserving a safe message", async () => {
    const cause = new Error("private provider detail")
    const storage = classifyStorageOperations({
      copyObject: async () => { throw cause },
      createDownloadUrl: async () => { throw cause },
      createUploadUrl: async () => { throw cause },
      deleteObject: async () => { throw cause },
      getObject: async () => { throw cause },
      headObject: async () => { throw cause },
      putObject: async () => { throw cause },
    })
    let caught: unknown
    try {
      await storage.putObject({ key: "object", body: "content" })
    } catch (error) {
      caught = error
    }

    expect(is(caught, StorageOperationFailedError)).toBe(true)
    if (!is(caught, StorageOperationFailedError)) throw new Error("Expected a typed storage failure")
    expect(caught.fields.failure.safeMessage).toBe("Storage operation failed.")
  })
})
