import { ORPCError } from "@orpc/server"
import { z } from "zod"
import { MAX_MANAGED_ARCHIVE_BYTES } from "@workspace/registry/v1"
import {
  ManagedReleaseUseCaseError,
  ManagedReleaseInsertFailedError,
} from "@workspace/core/managed-releases"
import { authGuard } from "../../middleware/auth-middleware.js"
import { adminProcedure } from "../../middleware/admin-middleware.js"
import { base } from "../../base.js"

const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const beginInput = z.object({
  kind: z.enum(["template", "block"]),
  slug: z.string().min(1).max(100),
  destination: z.string().min(1),
  version: z.string().regex(stableVersion),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  descriptorDigest: z.string().regex(/^[a-f0-9]{64}$/),
  archiveSize: z.number().int().positive().max(MAX_MANAGED_ARCHIVE_BYTES),
  idempotencyKey: z.string().uuid(),
})

function mapUseCaseFailure(error: ManagedReleaseUseCaseError): never {
  const message = error.failure.message
  switch (error.failure.kind) {
    case "unauthorized": throw new ORPCError("UNAUTHORIZED", message ? { message } : undefined)
    case "forbidden": throw new ORPCError("FORBIDDEN", message ? { message } : undefined)
    case "not-found": throw new ORPCError("NOT_FOUND", message ? { message } : undefined)
    case "conflict": throw new ORPCError("CONFLICT", message ? { message } : undefined)
    case "bad-request": throw new ORPCError("BAD_REQUEST", message ? { message } : undefined)
    case "internal": throw new ORPCError("INTERNAL_SERVER_ERROR", message ? { message } : undefined)
  }
}

// Core failures with a category (target access, archive, upload expiry,
// version) reach the shared boundary. The insert failure keeps its explicit
// 500, an intentional exception that is not a category projection.
function mapFinalizationError(error: unknown): never {
  if (error instanceof ManagedReleaseInsertFailedError) throw new ORPCError("INTERNAL_SERVER_ERROR")
  throw error
}

function mapUseCaseError(error: unknown): never {
  if (error instanceof ManagedReleaseUseCaseError) return mapUseCaseFailure(error)
  return mapFinalizationError(error)
}

const begin = base.input(beginInput).use(authGuard).handler(async ({ input, context }) => {
  try {
    return await context.core.managedReleases.beginManagedRelease({
      ...input,
      userId: context.user.id,
    })
  } catch (error) {
    return mapUseCaseError(error)
  }
})

const finalize = base.input(z.object({ uploadId: z.string().uuid() })).use(authGuard).handler(async ({ input, context }) => {
  try {
    return await context.core.managedReleases.finalizeManagedRelease({
      uploadId: input.uploadId,
      userId: context.user.id,
    })
  } catch (error) {
    return mapUseCaseError(error)
  }
})

const list = base.input(z.object({ organizationSlug: z.string().optional() })).handler(async ({ input, context }) => {
  try {
    return await context.core.managedReleases.listManagedReleasesForCaller({
      ...(input.organizationSlug ? { organizationSlug: input.organizationSlug } : {}),
      ...(context.user ? { userId: context.user.id } : {}),
      ...(context.session?.activeOrganizationId ? { activeOrganizationId: context.session.activeOrganizationId } : {}),
    })
  } catch (error) {
    if (input.organizationSlug && error instanceof ManagedReleaseUseCaseError && error.failure.kind === "not-found") {
      throw new ORPCError("FORBIDDEN")
    }
    return mapUseCaseError(error)
  }
})

const resolve = base.input(z.object({
  kind: z.enum(["template", "block"]),
  slug: z.string().min(1),
  organizationSlug: z.string().optional(),
  version: z.string().regex(stableVersion).optional(),
})).handler(async ({ input, context }) => {
  try {
    return await context.core.managedReleases.resolveManagedRelease({
      kind: input.kind,
      slug: input.slug,
      ...(input.organizationSlug ? { organizationSlug: input.organizationSlug } : {}),
      ...(input.version ? { version: input.version } : {}),
      ...(context.user ? { userId: context.user.id } : {}),
      ...(context.session?.activeOrganizationId ? { activeOrganizationId: context.session.activeOrganizationId } : {}),
    })
  } catch (error) {
    return mapUseCaseError(error)
  }
})

const withdraw = base.input(z.object({ releaseId: z.string().uuid() })).use(authGuard).handler(async ({ input, context }) => {
  try {
    return await context.core.managedReleases.withdrawManagedRelease({
      releaseId: input.releaseId,
      userId: context.user.id,
    })
  } catch (error) {
    return mapUseCaseError(error)
  }
})

const cleanupExpired = adminProcedure.input(z.object({ limit: z.number().int().min(1).max(100).default(50) })).handler(async ({ input, context }) => {
  return context.core.managedReleases.cleanupExpiredManagedReleaseUploads(input.limit)
})

export const managedReleasesRouter = { begin, finalize, list, resolve, withdraw, cleanupExpired }
