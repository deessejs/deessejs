export type GitHubRepositorySource = {
  owner: string
  repo: string
}

export class InvalidTemplateSourceError extends Error {
  constructor(message = "The source must be a public GitHub repository URL.") {
    super(message)
    this.name = "InvalidTemplateSourceError"
  }
}

/** Accept only a repository URL and build all outbound URLs from fixed hosts. */
export function parseGitHubRepositoryUrl(
  value: string
): GitHubRepositorySource | null {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }

  if (!isAllowedRepositoryUrl(url)) return null

  const [owner, rawRepo] = url.pathname.split("/").filter(Boolean)
  if (!owner || !rawRepo) return null
  const repo = rawRepo.replace(/\.git$/i, "")

  if (
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) ||
    !/^[A-Za-z0-9_.-]{1,100}$/.test(repo) ||
    repo === "." ||
    repo === ".."
  ) {
    return null
  }

  return { owner, repo }
}

function isAllowedRepositoryUrl(url: URL): boolean {
  if (url.protocol !== "https:") return false
  if (url.hostname.toLowerCase() !== "github.com") return false
  if (url.username || url.password || url.port) return false
  if (url.search || url.hash) return false
  return true
}
