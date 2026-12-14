import { ORPCError } from "@orpc/server"
import { z } from "zod"
import { DesignSystemUseCaseError } from "@workspace/core/design-system"
import {
  DesignSystemDraftInputV1,
  DesignSystemPublishInputV1,
  DesignSystemRollbackInputV1,
  DesignSystemVersionActionInputV1,
  DesignSystemValidateInputV1,
  DesignSystemReviewInputV1,
  DesignSystemImageUploadInputV1,
  DesignSystemImageCompleteInputV1,
  DesignSystemPreviewLinkInputV1,
} from "@workspace/contracts/v1"
import { base } from "@/orpc/base.js"
import { getAvatarStorage } from "@workspace/core/avatars/storage"

const idInput = z.object({ itemId: z.string().uuid() }).strict()
const saveInput = z
  .object({
    itemId: z.string().uuid(),
    expectedRevision: z.number().int().positive(),
    metadata: DesignSystemDraftInputV1.shape.metadata,
    registryItem: DesignSystemDraftInputV1.shape.registryItem,
    previewImageObjectId: DesignSystemDraftInputV1.shape.previewImageObjectId,
  })
  .strict()

const designSystemActorProcedure = base.use(async ({ context, next }) => {
  const actorId =
    context.user && context.session
      ? context.user.id
      : context.mcpIdentity?.userId
  if (!actorId)
    throw new ORPCError(context.mcpIdentity ? "FORBIDDEN" : "UNAUTHORIZED")
  return next({ context: { ...context, designSystemActorId: actorId } })
})

function toUseCaseOrpcError(error: DesignSystemUseCaseError) {
  const codes = {
    forbidden: "FORBIDDEN",
    "not-found": "NOT_FOUND",
    conflict: "CONFLICT",
    "bad-request": "BAD_REQUEST",
  } as const
  return new ORPCError(codes[error.code], { message: error.message })
}

function toImageOrpcError(error: unknown) {
  if (!(error instanceof Error)) return null
  if (error.message === "DESIGN_SYSTEM_FORBIDDEN")
    return new ORPCError("FORBIDDEN")
  if (
    ["DESIGN_SYSTEM_NOT_FOUND", "DESIGN_SYSTEM_IMAGE_NOT_FOUND"].includes(
      error.message
    )
  ) {
    return new ORPCError("NOT_FOUND")
  }
  if (error.message === "DESIGN_SYSTEM_IMAGE_INVALID") {
    return new ORPCError("BAD_REQUEST", { message: error.message })
  }
  return null
}

function runUseCase<T>(operation: () => Promise<T>): Promise<T> {
  return operation().catch((error: unknown) => {
    if (error instanceof DesignSystemUseCaseError)
      throw toUseCaseOrpcError(error)
    const mapped = toImageOrpcError(error)
    if (mapped) throw mapped
    throw error
  })
}

export const list = designSystemActorProcedure.handler(({ context }) =>
  runUseCase(async () => ({
    items: await context.core.designSystem.listAdminDesignSystemItems(
      context.designSystemActorId
    ),
  }))
)

export const get = designSystemActorProcedure
  .input(idInput)
  .handler(({ context, input }) =>
    runUseCase(async () => {
      const result = await context.core.designSystem.getAdminDesignSystemItem(
        context.designSystemActorId,
        input.itemId
      )
      return {
        item: {
          id: result.item.id,
          kind: result.item.kind,
          slug: result.item.slug,
          currentVersion: result.item.currentVersion,
          createdBy: result.item.createdBy,
          createdAt: result.item.createdAt.toISOString(),
          updatedAt: result.item.updatedAt.toISOString(),
        },
        draft: result.draft
          ? { ...result.draft, updatedAt: result.draft.updatedAt.toISOString() }
          : null,
        versions: result.versions.map((version) => ({
          ...version,
          publishedAt: version.publishedAt.toISOString(),
        })),
        events: result.events.map((event) => ({
          ...event,
          occurredAt: event.occurredAt.toISOString(),
        })),
        reviews: result.reviews.map((review) => ({
          ...review,
          reviewedAt: review.reviewedAt.toISOString(),
        })),
      }
    })
  )

export const create = designSystemActorProcedure
  .input(DesignSystemDraftInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.createAdminDesignSystemDraft(
        context.designSystemActorId,
        input
      )
    )
  )

export const save = designSystemActorProcedure
  .input(saveInput)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.saveAdminDesignSystemDraft(
        context.designSystemActorId,
        input
      )
    )
  )

export const publish = designSystemActorProcedure
  .input(DesignSystemPublishInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.publishAdminDesignSystemDraft(
        context.designSystemActorId,
        input
      )
    )
  )

export const validate = designSystemActorProcedure
  .input(DesignSystemValidateInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.validateAdminDesignSystemDraft(
        context.designSystemActorId,
        input
      )
    )
  )

export const review = designSystemActorProcedure
  .input(DesignSystemReviewInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.reviewAdminDesignSystemDraft(
        context.designSystemActorId,
        input
      )
    )
  )

export const createImageUpload = designSystemActorProcedure
  .input(DesignSystemImageUploadInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.createDesignSystemPreviewUpload({
        ...input,
        actorId: context.designSystemActorId,
        storage: getAvatarStorage(),
      })
    )
  )

export const completeImageUpload = designSystemActorProcedure
  .input(DesignSystemImageCompleteInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.completeDesignSystemPreviewUpload({
        ...input,
        actorId: context.designSystemActorId,
        storage: getAvatarStorage(),
      })
    )
  )

export const previewLink = designSystemActorProcedure
  .input(DesignSystemPreviewLinkInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.createDesignSystemPreviewLink({
        ...input,
        actorId: context.designSystemActorId,
        storage: getAvatarStorage(),
      })
    )
  )

export const rollback = designSystemActorProcedure
  .input(DesignSystemRollbackInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.rollbackAdminDesignSystemPublication(
        context.designSystemActorId,
        input
      )
    )
  )

export const unpublish = designSystemActorProcedure
  .input(DesignSystemVersionActionInputV1)
  .handler(({ context, input }) =>
    runUseCase(() =>
      context.core.designSystem.unpublishAdminDesignSystemItem(
        context.designSystemActorId,
        input
      )
    )
  )

export const adminDesignSystemRouter = {
  list,
  get,
  create,
  save,
  validate,
  review,
  createImageUpload,
  completeImageUpload,
  previewLink,
  publish,
  rollback,
  unpublish,
}
