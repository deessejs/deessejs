import type { TemplateRepositoryProvider } from "@/templates/repository-acquisition.js"
import { serverEnv } from "@workspace/env/server"
import {
  fetchCommit as fetchGitHubCommit,
  fetchReadme as fetchGitHubReadme,
  fetchRepo as fetchGitHubRepository,
} from "@/integrations/github/client.js"

/** GitHub REST operations used by template source acquisition. */
export const githubTemplateRepositoryProvider: TemplateRepositoryProvider = {
  async fetchRepository(owner, repo) {
    const repository = await fetchGitHubRepository(
      owner,
      repo,
      serverEnv.GITHUB_TOKEN
    )
    return {
      name: repository.name,
      fullName: repository.full_name,
      description: repository.description,
      license: repository.license
        ? {
            spdxId: repository.license.spdx_id,
            name: repository.license.name,
          }
        : null,
      stargazersCount: repository.stargazers_count,
      pushedAt: repository.pushed_at,
      htmlUrl: repository.html_url,
      ...(repository.private !== undefined
        ? { private: repository.private }
        : {}),
      ...(repository.topics !== undefined
        ? { topics: repository.topics }
        : {}),
      ...(repository.default_branch !== undefined
        ? { defaultBranch: repository.default_branch }
        : {}),
    }
  },

  fetchReadme(owner, repo, ref) {
    return fetchGitHubReadme(owner, repo, serverEnv.GITHUB_TOKEN, ref)
  },

  fetchCommit(owner, repo, ref) {
    return fetchGitHubCommit(owner, repo, ref, serverEnv.GITHUB_TOKEN)
  },
}
