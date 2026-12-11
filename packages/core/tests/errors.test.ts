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
  createManagedReleaseArchiveInvalidError,
  createManagedReleaseUploadExpiredError,
  createManagedReleaseVersionNotNewerError,
  DeesseError,
  DesignSystemAccessDeniedError,
  DesignSystemError,
  createOrganizationCreateFailedError,
  createOrganizationCreateInProgressError,
  createOrganizationSlugInvalidError,
  DomainError,
  OrganizationError,
  OrganizationProvisioningError,
} from "../src/errors/index.js"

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
})
