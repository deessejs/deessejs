import { getCurrentAdminActor } from "@/admin/persistence.js"
import { getManagedTemplateReleaseSummaries } from "@/managed-releases/providers.js"
import {
  acquireTemplateRepository,
  TemplateSourceFetchError,
  type TemplateRepositoryProvider,
} from "@/templates/repository-acquisition.js"
import { InvalidTemplateSourceError } from "@/templates/repository-source.js"
import { storeTemplateRepositoryPreview } from "@/templates/repository-preview.js"
import {
  listAdminPlatformTemplates,
  persistAdminPlatformTemplate,
  persistAdminPlatformTemplateUpdate,
  platformTemplateSlugExists,
} from "@/templates/admin-persistence.js"
import type { TemplateImageStorageProvider } from "@/templates/storage-port.js"
import type { TemplateSourceAdapter } from "@workspace/registry/v1"

export async function listAdminPlatformTemplatesForCaller(input: {
  userId: string
}): Promise<
  | { kind: "forbidden" }
  | {
      kind: "listed"
      rows: Array<Awaited<ReturnType<typeof listAdminPlatformTemplates>>["rows"][number] & {
        installable: boolean
        previewImageUrl: string | null
      }>
      publicationIds: string[]
    }
> {
  if (!(await getCurrentAdminActor(input.userId))) return { kind: "forbidden" }
  const { rows, publicationIds } = await listAdminPlatformTemplates()
  const managedIds = rows.filter((row) => row.sourceType === "managed").map((row) => row.id)
  const releaseSummaries = await getManagedTemplateReleaseSummaries(managedIds)
  return {
    kind: "listed",
    rows: rows.map((row) => ({
      ...row,
      installable: row.sourceType === "github" || releaseSummaries.has(row.id),
      previewImageUrl: releaseSummaries.get(row.id)?.previewImageUrl ?? null,
    })),
    publicationIds,
  }
}

async function acquireAdminTemplateSource(
  input: {
    sourceType: "github" | "managed"
    repositoryUrl: string | undefined
  },
  repositoryProvider: TemplateRepositoryProvider
): Promise<
  | { kind: "acquired"; repository: Awaited<ReturnType<typeof acquireTemplateRepository>> | null }
  | { kind: "invalid-source" }
  | { kind: "fetch-failed" }
> {
  if (input.sourceType === "managed") {
    return input.repositoryUrl
      ? { kind: "invalid-source" }
      : { kind: "acquired", repository: null }
  }
  if (!input.repositoryUrl) return { kind: "invalid-source" }
  try {
    return {
      kind: "acquired",
      repository: await acquireTemplateRepository(input.repositoryUrl, repositoryProvider),
    }
  } catch (error) {
    if (error instanceof InvalidTemplateSourceError) return { kind: "invalid-source" }
    if (error instanceof TemplateSourceFetchError) return { kind: "fetch-failed" }
    throw error
  }
}

export async function createAdminPlatformTemplate(input: {
  userId: string
  slug: string
  name: string
  descriptionOverride: string | null | undefined
  repositoryUrl: string | undefined
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  licenseFallback: string | null | undefined
  access: "free" | "paid"
  imageName: string | null | undefined
}, dependencies: {
  repositoryProvider: TemplateRepositoryProvider
  previewSource: TemplateSourceAdapter
  previewStorage: TemplateImageStorageProvider
}): Promise<Awaited<ReturnType<typeof persistAdminPlatformTemplate>> | { kind: "invalid-source" } | { kind: "fetch-failed" }> {
  if (!(await getCurrentAdminActor(input.userId))) return { kind: "forbidden" }
  if (await platformTemplateSlugExists(input.slug)) return { kind: "conflict" }

  const source = await acquireAdminTemplateSource(input, dependencies.repositoryProvider)
  if (source.kind !== "acquired") return source
  const acquired = source.repository

  const previewImageObjectId = acquired
    ? await storeTemplateRepositoryPreview(
        { owner: acquired.owner, repo: acquired.repo },
        { source: dependencies.previewSource, storage: dependencies.previewStorage }
      )
    : null

  return persistAdminPlatformTemplate({
    userId: input.userId,
    slug: input.slug,
    name: input.name,
    descriptionOverride: input.descriptionOverride || null,
    owner: acquired?.owner ?? null,
    repo: acquired?.repo ?? null,
    sourceType: input.sourceType,
    category: input.category,
    labels: input.labels,
    licenseFallback: input.licenseFallback || null,
    access: input.access,
    imageName: input.imageName ?? null,
    previewImageObjectId,
    snapshot: acquired?.snapshot ?? null,
  })
}

export function updateAdminPlatformTemplate(input: Parameters<typeof persistAdminPlatformTemplateUpdate>[0]) {
  return persistAdminPlatformTemplateUpdate(input)
}
