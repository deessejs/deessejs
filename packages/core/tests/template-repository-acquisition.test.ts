import { describe, expect, it, vi } from "vitest"
import {
  acquireTemplateRepository,
  acquireTemplateRepositoryRevision,
  TemplateSourceFetchError,
  type TemplateRepositoryObservation,
  type TemplateRepositoryProvider,
} from "../src/templates/repository-acquisition.js"
import { InvalidTemplateSourceError } from "../src/templates/repository-source.js"

const repository: TemplateRepositoryObservation = {
  name: "Template",
  fullName: "Acme/Template",
  private: false,
  description: "A template repository",
  license: { spdxId: "MIT", name: "MIT License" },
  stargazersCount: 12,
  pushedAt: "2026-01-02T03:04:05Z",
  topics: ["saas"],
  htmlUrl: "https://github.com/acme/template",
  defaultBranch: "main",
}

function provider(
  overrides: Partial<TemplateRepositoryProvider> = {}
): TemplateRepositoryProvider {
  return {
    fetchRepository: vi.fn().mockResolvedValue(repository),
    fetchReadme: vi.fn().mockResolvedValue("# Template"),
    fetchCommit: vi.fn().mockResolvedValue({ sha: "A".repeat(40) }),
    ...overrides,
  }
}

describe("template repository acquisition", () => {
  it("captures the current public repository observation", async () => {
    const source = provider()

    const acquired = await acquireTemplateRepository(
      "https://github.com/acme/template.git",
      source
    )

    expect(source.fetchRepository).toHaveBeenCalledWith("acme", "template")
    expect(source.fetchReadme).toHaveBeenCalledWith("acme", "template")
    expect(acquired).toMatchObject({
      owner: "Acme",
      repo: "Template",
      snapshot: {
        repositoryName: "Template",
        canonicalUrl: "https://github.com/acme/template",
        license: "MIT",
        topics: ["saas"],
        readme: "# Template",
        stars: 12,
      },
    })
    expect(acquired.snapshot.repositoryUpdatedAt).toEqual(
      new Date("2026-01-02T03:04:05Z")
    )
  })

  it("rejects malformed or non-public source URLs before reading metadata", async () => {
    const source = provider()

    await expect(
      acquireTemplateRepository("https://example.com/acme/template", source)
    ).rejects.toBeInstanceOf(InvalidTemplateSourceError)
    expect(source.fetchRepository).not.toHaveBeenCalled()

    const privateSource = provider({
      fetchRepository: vi.fn().mockResolvedValue({
        ...repository,
        private: true,
      }),
    })
    await expect(
      acquireTemplateRepository("https://github.com/acme/template", privateSource)
    ).rejects.toBeInstanceOf(InvalidTemplateSourceError)
    expect(privateSource.fetchReadme).not.toHaveBeenCalled()
  })

  it("pins revision readme data to the resolved commit", async () => {
    const source = provider()

    const acquired = await acquireTemplateRepositoryRevision(
      "https://github.com/acme/template",
      source
    )

    expect(source.fetchCommit).toHaveBeenCalledWith("acme", "template", "main")
    expect(source.fetchReadme).toHaveBeenCalledWith(
      "acme",
      "template",
      "a".repeat(40)
    )
    expect(acquired.sourceCommit).toBe("a".repeat(40))
    expect(acquired.snapshot.readme).toBe("# Template")
  })

  it("wraps provider failures for the API error mapper", async () => {
    const source = provider({
      fetchRepository: vi.fn().mockRejectedValue(new Error("unavailable")),
    })

    await expect(
      acquireTemplateRepository("https://github.com/acme/template", source)
    ).rejects.toBeInstanceOf(TemplateSourceFetchError)
  })
})
