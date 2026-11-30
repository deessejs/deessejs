import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { platformList, communityList, organizationList } = vi.hoisted(() => ({
  platformList: vi.fn(),
  communityList: vi.fn(),
  organizationList: vi.fn(),
}))

vi.mock("@/lib/orpc", () => ({
  orpc: {
    templates: {
      list: platformList,
      community: { list: communityList },
    },
    organization: { templates: { list: organizationList } },
  },
}))

import BrowseTemplatesRoute from "@/app/(protected)/(workspace)/[organization_slug]/templates/browse/page"

describe("public template browse boundary", () => {
  beforeEach(() => {
    platformList.mockReset().mockResolvedValue({
      templates: [
        {
          slug: "pro-starter",
          name: "Pro Starter",
          description: "A paid platform template.",
          license: "Commercial",
          category: "saas",
          labels: ["nextjs"],
          access: "paid",
        },
      ],
    })
    communityList.mockReset().mockResolvedValue({ templates: [] })
    organizationList.mockReset().mockResolvedValue({
      templates: [
        {
          slug: "private-org-template",
          name: "Private Organization Template",
          description: "Must not be in public browse.",
          license: "Private",
          category: "saas",
          labels: [],
        },
      ],
    })
  })

  it("renders paid public entries and does not request private organization templates", async () => {
    const page = await BrowseTemplatesRoute()
    const html = renderToStaticMarkup(page)

    expect(platformList).toHaveBeenCalledOnce()
    expect(communityList).toHaveBeenCalledOnce()
    expect(organizationList).not.toHaveBeenCalled()
    expect(html).toContain("Pro Starter")
    expect(html).toContain(">Pro</span>")
    expect(html).toContain("authenticated CLI session")
    expect(html).not.toContain("Private Organization Template")
  })
})
