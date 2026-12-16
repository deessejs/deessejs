import { CoreInternalError } from "../errors/index.js"
import {
  InvalidTemplateSourceError,
  parseGitHubRepositoryUrl,
} from "./repository-source.js"

export type TemplateRepositoryObservation = {
  name: string
  fullName: string
  private?: boolean
  description: string | null
  license: { spdxId: string | null; name: string } | null
  stargazersCount: number
  pushedAt: string | null
  topics?: string[]
  htmlUrl: string
  defaultBranch?: string
}

export type TemplateRepositoryProvider = {
  fetchRepository(
    owner: string,
    repo: string
  ): Promise<TemplateRepositoryObservation>
  fetchReadme(
    owner: string,
    repo: string,
    ref?: string
  ): Promise<string | undefined>
  fetchCommit(
    owner: string,
    repo: string,
    ref: string
  ): Promise<{ sha: string }>
}

export class TemplateSourceFetchError extends Error {
  constructor(cause: unknown) {
    super("GitHub repository data could not be fetched.", { cause })
    this.name = "TemplateSourceFetchError"
  }
}

function isCanonicalGitHubRepository(
  repository: TemplateRepositoryObservation
): boolean {
  if (repository.private !== false) return false

  const [owner, name, ...extra] = repository.fullName.split("/")
  if (!owner || !name || extra.length > 0) return false

  try {
    const url = new URL(repository.htmlUrl)
    return (
      url.protocol === "https:" &&
      url.hostname.toLowerCase() === "github.com" &&
      url.pathname.replace(/\/$/, "").toLowerCase() ===
        `/${owner}/${name}`.toLowerCase()
    )
  } catch {
    return false
  }
}

function repositoryIdentity(repository: TemplateRepositoryObservation) {
  const [owner, repo] = repository.fullName.split("/")
  if (!owner || !repo) {
    throw new InvalidTemplateSourceError(
      "GitHub returned an invalid repository name."
    )
  }
  return { owner, repo }
}

function repositoryUpdatedAt(pushedAt: string | null): Date | null {
  const updatedAt = pushedAt ? new Date(pushedAt) : null
  if (updatedAt && !Number.isFinite(updatedAt.getTime())) {
    throw new CoreInternalError("GitHub returned an invalid repository update time.")
  }
  return updatedAt
}

/** Fetch and validate the current repository observation before any write. */
export async function acquireTemplateRepository(
  sourceUrl: string,
  provider: TemplateRepositoryProvider
) {
  const source = parseGitHubRepositoryUrl(sourceUrl)
  if (!source) throw new InvalidTemplateSourceError()

  try {
    const repository = await provider.fetchRepository(source.owner, source.repo)
    if (!isCanonicalGitHubRepository(repository)) {
      throw new InvalidTemplateSourceError(
        "The URL must resolve to a public GitHub repository."
      )
    }

    const readme = await provider.fetchReadme(source.owner, source.repo)
    const { owner, repo } = repositoryIdentity(repository)

    return {
      owner,
      repo,
      snapshot: {
        repositoryName: repository.name,
        repositoryDescription: repository.description,
        canonicalUrl: repository.htmlUrl,
        license:
          repository.license?.spdxId ?? repository.license?.name ?? null,
        topics: repository.topics ?? [],
        readme: readme ?? null,
        repositoryUpdatedAt: repositoryUpdatedAt(repository.pushedAt),
        stars: repository.stargazersCount,
        fetchedAt: new Date(),
      },
    }
  } catch (error) {
    if (error instanceof InvalidTemplateSourceError) throw error
    throw new TemplateSourceFetchError(error)
  }
}

/** Resolve and capture one immutable GitHub revision for public review. */
export async function acquireTemplateRepositoryRevision(
  sourceUrl: string,
  provider: TemplateRepositoryProvider
) {
  const source = parseGitHubRepositoryUrl(sourceUrl)
  if (!source) throw new InvalidTemplateSourceError()

  try {
    const repository = await provider.fetchRepository(source.owner, source.repo)
    if (!isCanonicalGitHubRepository(repository)) {
      throw new InvalidTemplateSourceError(
        "The URL must resolve to a public GitHub repository."
      )
    }
    if (!repository.defaultBranch) {
      throw new CoreInternalError("GitHub did not return the repository's default branch.")
    }

    const commit = await provider.fetchCommit(
      source.owner,
      source.repo,
      repository.defaultBranch
    )
    const sourceCommit = commit.sha.toLowerCase()
    const readme = await provider.fetchReadme(
      source.owner,
      source.repo,
      sourceCommit
    )
    const { owner, repo } = repositoryIdentity(repository)

    return {
      owner,
      repo,
      sourceCommit,
      snapshot: {
        repositoryName: repository.name,
        repositoryDescription: repository.description,
        canonicalUrl: repository.htmlUrl,
        license:
          repository.license?.spdxId ?? repository.license?.name ?? null,
        topics: repository.topics ?? [],
        readme: readme ?? null,
        repositoryUpdatedAt: repositoryUpdatedAt(repository.pushedAt),
        stars: repository.stargazersCount,
        fetchedAt: new Date(),
      },
    }
  } catch (error) {
    if (error instanceof InvalidTemplateSourceError) throw error
    throw new TemplateSourceFetchError(error)
  }
}
