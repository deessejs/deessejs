import { describe, expect, it } from "vitest"
import { call } from "@orpc/server"
import { createCoreClient, type CoreClient } from "@workspace/core/client"
import { organizationCapabilities } from "@workspace/core/organization"
import { blockCapabilities } from "@workspace/core/blocks"
import { templateCapabilities } from "@workspace/core/templates"
import { playbookCapabilities } from "@workspace/core/playbook"
import { appRouter } from "../../src/orpc/index.js"

describe("CoreClient", () => {
  it("assembles the complete tree once without capturing caller state", () => {
    const core = createCoreClient()
    const secondCore = createCoreClient()

    expect(Object.keys(core)).toEqual([
      "organization",
      "templates",
      "blocks",
      "playbook",
    ])
    expect(Object.keys(core.organization)).toEqual([
      "findForMember",
      "listForMember",
    ])
    expect(Object.keys(core.templates)).toEqual([
      "listOrganizationTemplatesForMember",
    ])
    expect(Object.keys(core.blocks)).toEqual([
      "approveBlockPublication",
      "createOfficialBlock",
      "createOrganizationBlock",
      "listOfficialBlockPublications",
      "listOrganizationBlockPublications",
      "listPendingBlockPublications",
      "listPublishedBlocksForCaller",
      "submitOrganizationBlockRevisionFromSource",
      "rejectBlockPublication",
      "resolvePublishedBlockForCaller",
    ])
    expect(Object.keys(core.playbook)).toEqual([
      "listPlaybookSignups",
      "recordPlaybookEmailOutcome",
      "recordPlaybookSignup",
    ])
    expect(createCoreClient.length).toBe(0)
    expect(core).not.toBe(secondCore)
    expect(Object.isFrozen(core)).toBe(true)
    expect(core.organization).toBe(organizationCapabilities)
    expect(core.templates).toBe(templateCapabilities)
    expect(core.blocks).toBe(blockCapabilities)
    expect(core.playbook).toBe(playbookCapabilities)
    expect(Object.isFrozen(core.organization)).toBe(true)
    expect(Object.isFrozen(core.templates)).toBe(true)
    expect(Object.isFrozen(core.blocks)).toBe(true)
    expect(Object.isFrozen(core.playbook)).toBe(true)
    expect(core.organization.findForMember).toBe(
      secondCore.organization.findForMember
    )
    expect(core.templates.listOrganizationTemplatesForMember).toBe(
      secondCore.templates.listOrganizationTemplatesForMember
    )
    expect(core.blocks.submitOrganizationBlockRevisionFromSource).toBe(
      secondCore.blocks.submitOrganizationBlockRevisionFromSource
    )
  })

  it("keeps membership refusals indistinguishable and preserves block outcomes", async () => {
    const membershipCalls: Array<{ userId: string; slug: string }> = []
    const blockCalls: Array<{
      userId: string
      organizationSlug: string
      blockId: string
      ref: string
    }> = []
    let blockResult: Awaited<
      ReturnType<
        CoreClient["blocks"]["submitOrganizationBlockRevisionFromSource"]
      >
    > = { kind: "forbidden" }
    const core: CoreClient = {
      organization: {
        findForMember: async (input) => {
          membershipCalls.push(input)
          return null
        },
        listForMember: async () => [],
      },
      templates: {
        listOrganizationTemplatesForMember: async () => ({ templates: [] }),
      },
      blocks: {
        approveBlockPublication: async () => ({ kind: "not-pending" }),
        createOfficialBlock: async () => ({ kind: "invalid-repository" }),
        createOrganizationBlock: async () => ({ kind: "forbidden" }),
        listOfficialBlockPublications: async () => [],
        listOrganizationBlockPublications: async () => [],
        listPendingBlockPublications: async () => [],
        listPublishedBlocksForCaller: async () => [],
        rejectBlockPublication: async () => null,
        resolvePublishedBlockForCaller: async () => null,
        submitOrganizationBlockRevisionFromSource: async (input) => {
          blockCalls.push(input)
          return blockResult
        },
      },
      playbook: {
        listPlaybookSignups: async () => [],
        recordPlaybookEmailOutcome: async () => undefined,
        recordPlaybookSignup: async () => null,
      },
    }
    const contextFor = (userId: string) =>
      ({
        headers: new Headers(),
        user: { id: userId },
        session: { activeOrganizationId: null },
        requestId: "core-client-contract-test",
        core,
      }) as never
    const deniedList = (organizationSlug: string, userId = "actor-a") =>
      call(
        appRouter.organization.templates.list,
        { organizationSlug },
        { context: contextFor(userId) }
      )

    const nonMemberError = await deniedList("known-private-org").catch(
      (error: unknown) => error
    )
    const unknownError = await deniedList("unknown-org").catch(
      (error: unknown) => error
    )
    expect(nonMemberError).toMatchObject({
      code: "ORGANIZATION_ACCESS_DENIED",
    })
    expect(unknownError).toMatchObject({
      code: "ORGANIZATION_ACCESS_DENIED",
    })
    const errorContract = (error: unknown) => {
      if (typeof error !== "object" || error === null) return error
      return {
        code: "code" in error ? error.code : undefined,
        status: "status" in error ? error.status : undefined,
        message: "message" in error ? error.message : undefined,
      }
    }
    expect(errorContract(nonMemberError)).toEqual(errorContract(unknownError))
    await deniedList("another-private-org", "actor-b").catch(
      (error: unknown) => error
    )
    expect(membershipCalls).toEqual([
      { userId: "actor-a", slug: "known-private-org" },
      { userId: "actor-a", slug: "unknown-org" },
      { userId: "actor-b", slug: "another-private-org" },
    ])

    const blockInput = {
      organizationSlug: "acme",
      blockId: "00000000-0000-4000-8000-000000000001",
      ref: "main",
    }
    await expect(
      call(appRouter.organization.blocks.submit, blockInput, {
        context: contextFor("actor-a"),
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" })

    blockResult = { kind: "not-found" }
    await expect(
      call(appRouter.organization.blocks.submit, blockInput, {
        context: contextFor("actor-a"),
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })

    blockResult = { kind: "invalid-descriptor", message: "Invalid block." }
    await expect(
      call(appRouter.organization.blocks.submit, blockInput, {
        context: contextFor("actor-a"),
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Invalid block." })

    blockResult = {
      kind: "submitted",
      row: { id: "revision-1", sourceCommit: "a".repeat(40) },
    }
    await expect(
      call(appRouter.organization.blocks.submit, blockInput, {
        context: contextFor("actor-b"),
      })
    ).resolves.toEqual({ id: "revision-1", sourceCommit: "a".repeat(40) })
    expect(blockCalls).toHaveLength(4)
    expect(blockCalls.map(({ userId }) => userId)).toEqual([
      "actor-a",
      "actor-a",
      "actor-a",
      "actor-b",
    ])
  })
})
