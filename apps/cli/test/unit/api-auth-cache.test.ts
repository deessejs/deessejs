import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  readAuth,
  anonymousClient,
  authenticatedClient,
  readDiskCache,
  writeDiskCache,
} = vi.hoisted(() => {
  const makeClient = () => ({
    templates: {
      list: vi.fn(),
      resolve: vi.fn(),
      detail: vi.fn(),
      community: { list: vi.fn(), detail: vi.fn() },
    },
  })
  return {
    readAuth: vi.fn(),
    anonymousClient: makeClient(),
    authenticatedClient: makeClient(),
    readDiskCache: vi.fn(() => null),
    writeDiskCache: vi.fn(),
  }
})

vi.mock("../../src/lib/auth/store/store.js", () => ({ readAuth }))
vi.mock("../../src/api/client.js", () => ({
  orpc: anonymousClient,
  createAuthenticatedORPCClient: vi.fn(() => authenticatedClient),
}))
vi.mock("../../src/cache/index.js", () => ({
  readDiskCache,
  responseCacheKey: (key: string) => `response-v1-${key}.json`,
  RESPONSE_CACHE_TTL_MS: 300_000,
  writeDiskCache,
}))
vi.mock("../../src/version/check.js", () => ({
  maybeWarnAboutOutdatedCli: vi.fn(),
}))
vi.mock("@workspace/contracts/v1", () => {
  const schema = {
    safeParse: (value: unknown) => ({ success: true, data: value }),
  }
  return {
    failureDescriptorSchema: { parse: (value: unknown) => value },
    CommunityTemplateV1: schema,
    CommunityTemplatesListResponseV1: schema,
    TemplateV1: schema,
    TemplatesListResponseV1: schema,
  }
})

import {
  fetchTemplateByAddress,
  fetchTemplates,
  resolveTemplateBySlug,
} from "../../src/api/index.js"

describe("authenticated catalog cache isolation", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    readAuth.mockReturnValue({ access_token: "session-token" })
    authenticatedClient.templates.list.mockResolvedValue({
      templates: [{ slug: "private-view" }],
    })
    authenticatedClient.templates.community.list.mockResolvedValue({
      templates: [],
    })
  })

  it("uses authenticated calls and neither reads nor writes the shared catalog cache", async () => {
    await fetchTemplates({ skipVersionCheck: true, useLocalCache: true })
    expect(authenticatedClient.templates.list).toHaveBeenCalledOnce()
    expect(authenticatedClient.templates.community.list).toHaveBeenCalledOnce()
    expect(anonymousClient.templates.list).not.toHaveBeenCalled()
    expect(readDiskCache).not.toHaveBeenCalled()
    expect(writeDiskCache).not.toHaveBeenCalled()
  })

  it("authenticates detail and resolve reads without consulting the shared cache", async () => {
    authenticatedClient.templates.detail.mockResolvedValue({
      slug: "paid",
      name: "Paid",
      description: "",
      license: "",
      category: "app",
      labels: [],
    })
    authenticatedClient.templates.resolve.mockResolvedValue({
      slug: "paid",
      owner: "deessejs",
      repo: "paid",
    })

    await fetchTemplateByAddress("paid", { useLocalCache: true })
    await resolveTemplateBySlug("paid")

    expect(authenticatedClient.templates.detail).toHaveBeenCalledWith({
      slug: "paid",
    })
    expect(authenticatedClient.templates.resolve).toHaveBeenCalledWith({
      slug: "paid",
    })
    expect(readDiskCache).not.toHaveBeenCalled()
    expect(writeDiskCache).not.toHaveBeenCalled()
  })
})
