import { beforeEach, describe, expect, it, vi } from "vitest"

const findFacts = vi.hoisted(() => vi.fn())
vi.mock("@workspace/database/queries/organization/provisioning", () => ({
  findOrganizationProEntitlementFacts: findFacts,
}))

import { hasOrganizationProEntitlement, subscriptionGrantsPro } from "../src/organization/entitlement.js"

const activeSubscription = {
  plan: "pro", status: "active", billingInterval: "month", endedAt: null,
  cancelAtPeriodEnd: false, periodEnd: null, seats: 1,
}

describe("Core organization Pro entitlement policy", () => {
  beforeEach(() => findFacts.mockReset())

  it("grants access only when the current member owns a seat within active capacity", async () => {
    findFacts.mockResolvedValue({ membershipId: "member-1", subscriptions: [activeSubscription], assignedMemberIds: ["member-1"] })
    await expect(hasOrganizationProEntitlement("user-1", "org-1")).resolves.toBe(true)

    findFacts.mockResolvedValue({ membershipId: "member-1", subscriptions: [activeSubscription], assignedMemberIds: ["member-2", "member-1"] })
    await expect(hasOrganizationProEntitlement("user-1", "org-1")).resolves.toBe(false)
  })

  it("fails closed for missing membership or inactive subscription facts", async () => {
    findFacts.mockResolvedValue(null)
    await expect(hasOrganizationProEntitlement("user-1", "org-1")).resolves.toBe(false)
    expect(subscriptionGrantsPro({ ...activeSubscription, status: "canceled" })).toBe(false)
  })
})
