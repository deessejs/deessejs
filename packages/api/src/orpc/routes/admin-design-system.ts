import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  DesignSystemUseCaseError,
  createAdminDesignSystemDraft,
  getAdminDesignSystemItem,
  listAdminDesignSystemItems,
  publishAdminDesignSystemDraft,
  rollbackAdminDesignSystemPublication,
  saveAdminDesignSystemDraft,
  unpublishAdminDesignSystemItem,
} from "@workspace/core/design-system"
import {
  DesignSystemDraftInputV1,
  DesignSystemPublishInputV1,
  DesignSystemRollbackInputV1,
  DesignSystemVersionActionInputV1,
} from "@workspace/contracts/v1"
import { base } from "../base.js"

const idInput = z.object({ itemId: z.string().uuid() }).strict()
const saveInput = z.object({
  itemId: z.string().uuid(),
  expectedRevision: z.number().int().positive(),
  metadata: DesignSystemDraftInputV1.shape.metadata,
  registryItem: DesignSystemDraftInputV1.shape.registryItem,
}).strict()

const designSystemActorProcedure = base.use(async ({ context, next }) => {
  const actorId = context.user && context.session ? context.user.id : context.mcpIdentity?.userId
  if (!actorId) throw new ORPCError(context.mcpIdentity ? "FORBIDDEN" : "UNAUTHORIZED")
  return next({ context: { ...context, designSystemActorId: actorId } })
})

function runUseCase<T>(operation: () => Promise<T>): Promise<T> {
  return operation().catch((error: unknown) => {
    if (!(error instanceof DesignSystemUseCaseError)) throw error
    const code = error.code === "forbidden" ? "FORBIDDEN"
      : error.code === "not-found" ? "NOT_FOUND"
        : error.code === "conflict" ? "CONFLICT" : "BAD_REQUEST"
    throw new ORPCError(code, { message: error.message })
  })
}

export const list = designSystemActorProcedure.handler(({ context }) =>
  runUseCase(async () => ({ items: await listAdminDesignSystemItems(context.designSystemActorId) })))

export const get = designSystemActorProcedure.input(idInput).handler(({ context, input }) =>
  runUseCase(async () => {
    const result = await getAdminDesignSystemItem(context.designSystemActorId, input.itemId)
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
      draft: result.draft ? { ...result.draft, updatedAt: result.draft.updatedAt.toISOString() } : null,
      versions: result.versions.map((version) => ({ ...version, publishedAt: version.publishedAt.toISOString() })),
      events: result.events.map((event) => ({ ...event, occurredAt: event.occurredAt.toISOString() })),
    }
  }))

export const create = designSystemActorProcedure.input(DesignSystemDraftInputV1).handler(({ context, input }) =>
  runUseCase(() => createAdminDesignSystemDraft(context.designSystemActorId, input)))

export const save = designSystemActorProcedure.input(saveInput).handler(({ context, input }) =>
  runUseCase(() => saveAdminDesignSystemDraft(context.designSystemActorId, input)))

export const publish = designSystemActorProcedure.input(DesignSystemPublishInputV1).handler(({ context, input }) =>
  runUseCase(() => publishAdminDesignSystemDraft(context.designSystemActorId, input)))

export const rollback = designSystemActorProcedure.input(DesignSystemRollbackInputV1).handler(({ context, input }) =>
  runUseCase(() => rollbackAdminDesignSystemPublication(context.designSystemActorId, input)))

export const unpublish = designSystemActorProcedure.input(DesignSystemVersionActionInputV1).handler(({ context, input }) =>
  runUseCase(() => unpublishAdminDesignSystemItem(context.designSystemActorId, input)))

export const adminDesignSystemRouter = { list, get, create, save, publish, rollback, unpublish }
