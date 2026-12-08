import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  events: [] as string[],
  member: vi.fn(),
  listRows: vi.fn(),
  listCurrentPublications: vi.fn(),
  listPublications: vi.fn(),
  getSubmissionTemplate: vi.fn(),
  persistSubmission: vi.fn(),
  hasProEntitlement: vi.fn(),
  getReleaseSummaries: vi.fn(),
  acquireRevision: vi.fn(),
  storePreview: vi.fn(),
  validatePublication: vi.fn(),
}))

vi.mock("@workspace/auth/organization/entitlement", () => ({
  hasOrganizationProEntitlement: mocks.hasProEntitlement,
}))
vi.mock("../src/managed-releases/providers.js", () => ({
  getManagedTemplateReleaseSummaries: mocks.getReleaseSummaries,
}))
vi.mock("../src/organization/membership.js", () => ({
  findOrganizationForMemberById: mocks.member,
}))
vi.mock("../src/templates/organization-persistence.js", () => ({
  getOrganizationTemplateForSubmission: mocks.getSubmissionTemplate,
  listCurrentOrganizationTemplatePublications: mocks.listCurrentPublications,
  listOrganizationTemplatePublications: mocks.listPublications,
  listOrganizationTemplates: mocks.listRows,
  persistOrganizationTemplateSubmission: mocks.persistSubmission,
}))
vi.mock("../src/templates/repository-acquisition.js", () => ({
  acquireTemplateRepositoryRevision: mocks.acquireRevision,
  InvalidTemplateSourceError: class InvalidTemplateSourceError extends Error {},
  TemplateSourceFetchError: class TemplateSourceFetchError extends Error {},
}))
vi.mock("../src/templates/repository-preview.js", () => ({
  storeTemplateRepositoryPreview: mocks.storePreview,
}))
vi.mock("../src/templates/validate-publication-source.js", () => ({
  InvalidTemplatePublicationSourceError: class InvalidTemplatePublicationSourceError extends Error {},
  validateTemplatePublicationSource: mocks.validatePublication,
}))

import {
  listOrganizationTemplatesForMember,
  submitOrganizationTemplate,
} from "../src/templates/organization-use-cases.js"

const templateRows = [
  {
    id: "github-template",
    slug: "github",
    name: "GitHub",
    descriptionOverride: null,
    owner: "acme",
    repo: "github",
    sourceType: "github" as const,
    category: "tools",
    labels: [],
    imageObjectId: null,
    licenseFallback: null,
    canonicalUrl: "https://github.com/acme/github",
    repositoryName: "github",
    repositoryDescription: "Repository description",
    snapshotLicense: "MIT",
    stars: 2,
    fetchedAt: new Date(0),
  },
  {
    id: "managed-template",
    slug: "managed",
    name: "Managed",
    descriptionOverride: "Managed template",
    owner: null,
    repo: null,
    sourceType: "managed" as const,
    category: "tools",
    labels: [],
    imageObjectId: null,
    licenseFallback: null,
    canonicalUrl: null,
    repositoryName: null,
    repositoryDescription: null,
    snapshotLicense: null,
    stars: null,
    fetchedAt: null,
  },
]

describe("organization template Core use cases", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.events.length = 0
  })

  it("keeps entitlement and publication interpretation with the member catalog use case", async () => {
    mocks.listRows.mockImplementation(async () => {
      mocks.events.push("templates")
      return templateRows
    })
    mocks.listCurrentPublications.mockImplementation(async () => {
      mocks.events.push("current-publications")
      return [{ id: "current-publication", templateId: "github-template" }]
    })
    mocks.hasProEntitlement.mockImplementation(async () => {
      mocks.events.push("entitlement")
      return true
    })
    mocks.getReleaseSummaries.mockImplementation(async (_ids, options) => {
      mocks.events.push("release-summaries")
      expect(options).toEqual({ includePreviews: true })
      return new Map([["managed-template", { previewImageUrl: "https://preview.test/image.webp" }]])
    })
    mocks.listPublications.mockImplementation(async () => {
      mocks.events.push("publications")
      return [
        {
          templateId: "github-template",
          reviewStatus: "approved" as const,
          publicationState: "current" as const,
          submittedAt: new Date(2),
          reviewReason: null,
        },
        {
          templateId: "github-template",
          reviewStatus: "rejected" as const,
          publicationState: "superseded" as const,
          submittedAt: new Date(1),
          reviewReason: "older request",
        },
      ]
    })

    const result = await listOrganizationTemplatesForMember({
      userId: "user-1",
      organizationId: "organization-1",
    })

    expect(mocks.events).toEqual([
      "templates",
      "current-publications",
      "entitlement",
      "release-summaries",
      "publications",
    ])
    expect(result.templates.map(({ installable, previewImageUrl, currentPublicationId, publication }) => ({
      installable,
      previewImageUrl,
      currentPublicationId,
      publication,
    }))).toEqual([
      {
        installable: true,
        previewImageUrl: null,
        currentPublicationId: "current-publication",
        publication: {
          reviewStatus: "approved",
          publicationState: "current",
          submittedAt: new Date(2),
          reviewReason: null,
        },
      },
      {
        installable: true,
        previewImageUrl: "https://preview.test/image.webp",
        currentPublicationId: null,
        publication: null,
      },
    ])
  })

  it("checks manager access before acquiring public repository data", async () => {
    mocks.member.mockResolvedValue({ id: "organization-1", slug: "acme", role: "member" })

    await expect(submitOrganizationTemplate({
      userId: "user-1",
      organizationId: "organization-1",
      organizationSlug: "acme",
      organizationName: "Acme",
      templateId: "template-1",
      distributionRightsConfirmed: true,
    }, {
      repositoryProvider: {} as never,
      previewSource: {} as never,
      previewStorage: {} as never,
    })).resolves.toEqual({ kind: "forbidden" })

    expect(mocks.getSubmissionTemplate).not.toHaveBeenCalled()
    expect(mocks.acquireRevision).not.toHaveBeenCalled()
    expect(mocks.storePreview).not.toHaveBeenCalled()
    expect(mocks.persistSubmission).not.toHaveBeenCalled()
  })

  it("preserves source validation, optional preview, then atomic submission ordering", async () => {
    mocks.member.mockImplementation(async () => {
      mocks.events.push("member")
      return { id: "organization-1", slug: "acme", role: "owner" }
    })
    mocks.getSubmissionTemplate.mockImplementation(async () => {
      mocks.events.push("template")
      return {
        id: "template-1",
        slug: "example",
        name: "Example",
        descriptionOverride: null,
        owner: "acme",
        repo: "example",
        sourceType: "github",
        category: "tools",
        labels: [],
        imageName: null,
        licenseFallback: null,
      }
    })
    mocks.acquireRevision.mockImplementation(async () => {
      mocks.events.push("acquire")
      return {
        owner: "acme",
        repo: "example",
        sourceCommit: "a".repeat(40),
        snapshot: {
          repositoryName: "example",
          repositoryDescription: "Repository description",
          canonicalUrl: "https://github.com/acme/example",
          license: "MIT",
          readme: "README",
          stars: 7,
          repositoryUpdatedAt: new Date(0),
        },
      }
    })
    mocks.validatePublication.mockImplementation(async () => {
      mocks.events.push("validate")
    })
    mocks.storePreview.mockImplementation(async () => {
      mocks.events.push("preview")
      return "preview-1"
    })
    mocks.persistSubmission.mockImplementation(async (input) => {
      mocks.events.push("transaction")
      expect(input).toMatchObject({
        userId: "user-1",
        organizationId: "organization-1",
        templateId: "template-1",
        sourceCommit: "a".repeat(40),
        previewImageObjectId: "preview-1",
        submittedBy: "user-1",
        distributionRightsConfirmed: true,
        publication: { license: "MIT", stars: 7 },
      })
      return { kind: "created", publication: { id: "publication-1", sourceCommit: "a".repeat(40) } }
    })

    await expect(submitOrganizationTemplate({
      userId: "user-1",
      organizationId: "organization-1",
      organizationSlug: "acme",
      organizationName: "Acme",
      templateId: "template-1",
      distributionRightsConfirmed: true,
    }, {
      repositoryProvider: {} as never,
      previewSource: {} as never,
      previewStorage: {} as never,
    })).resolves.toMatchObject({ kind: "created", publication: { id: "publication-1" } })

    expect(mocks.validatePublication).toHaveBeenCalledExactlyOnceWith(
      "acme",
      "example",
      "a".repeat(40)
    )
    expect(mocks.events).toEqual(["member", "template", "acquire", "validate", "preview", "transaction"])
  })
})
