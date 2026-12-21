import { beforeEach, describe, expect, it, vi } from "vitest"

const { getOrganizationAvatar } = vi.hoisted(() => ({
  getOrganizationAvatar: vi.fn(),
}))

vi.mock("@/lib/client", () => ({
  client: {
    rpc: { organization: { avatar: { get: getOrganizationAvatar } } },
  },
}))

import {
  organizationAvatarQueryKey,
  organizationAvatarQueryOptions,
} from "@/lib/organization-avatar-query"

describe("organization avatar query", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("shares the settings query key and scopes the private read to its organization", async () => {
    const image = { imageUrl: "/api/v1/images/00000000-0000-0000-0000-000000000001" }
    getOrganizationAvatar.mockResolvedValue(image)
    const query = organizationAvatarQueryOptions("northwind")

    expect(query.queryKey).toEqual(organizationAvatarQueryKey("northwind"))
    expect(organizationAvatarQueryKey("northwind")).toEqual([
      "organization",
      "avatar",
      "northwind",
    ])
    expect(organizationAvatarQueryKey("contoso")).not.toEqual(query.queryKey)
    await expect(query.queryFn?.({} as never)).resolves.toEqual(image)
    expect(getOrganizationAvatar).toHaveBeenCalledWith({ slug: "northwind" })
  })
})
