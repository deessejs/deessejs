import { describe, expect, it } from "vitest"
import { call } from "@orpc/server"
import { createCoreClient, type CoreClient } from "@workspace/core/client"
import { organizationCapabilities } from "@workspace/core/organization"
import { blockCapabilities } from "@workspace/core/blocks"
import { templateCapabilities } from "@workspace/core/templates"
import { playbookCapabilities } from "@workspace/core/playbook"
import { featureFlagCapabilities } from "@workspace/core/feature-flags"
import { projectInquiryCapabilities } from "@workspace/core/project-inquiries"
import { designSystemCapabilities } from "@workspace/core/design-system"
import { managedDatabaseCapabilities } from "@workspace/core/managed-databases"
import { managedReleaseCapabilities } from "@workspace/core/managed-releases"
import { avatarCapabilities } from "@workspace/core/avatars"
import { githubAppCapabilities } from "@workspace/core/integrations/github-app"
import { appRouter } from "../../src/orpc/index.js"
import { testCoreClient } from "../fixtures/core-client.js"

describe("CoreClient", () => {
  it("assembles the complete tree once without capturing caller state", () => {
    const core = createCoreClient()
    const secondCore = createCoreClient()

    expect(Object.keys(core)).toEqual([
      "organization",
      "templates",
      "blocks",
      "playbook",
      "featureFlags",
      "projectInquiries",
      "designSystem",
      "managedDatabases",
      "managedReleases",
      "avatars",
      "githubApp",
      "managedVercelProjects",
    ])
    expect(Object.keys(core.organization)).toEqual([
      "findForMember",
      "listForMember",
      "findOrganizationForMemberById",
      "listOrganizationsWithPlansForMember",
      "hasOrganizationProEntitlement",
      "listOrganizationProSeatMemberIds",
      "listPendingInvitationsForEmail",
      "listPendingOrganizationInvitations",
      "provisionOrganization",
      "setOrganizationProSeatAssignment",
    ])
    expect(Object.keys(core.templates)).toEqual([
      "approveTemplatePublication",
      "archiveOrganizationTemplate",
      "archivePlatformTemplate",
      "cleanupTemplateImageUploads",
      "createAdminPlatformTemplate",
      "createOrganizationTemplate",
      "deleteOrganizationTemplateDraft",
      "deletePlatformTemplateDraft",
      "getCommunityTemplateCatalog",
      "getPlatformTemplateCatalog",
      "listAdminPlatformTemplatesForCaller",
      "listCommunityTemplateCatalog",
      "listPendingTemplatePublications",
      "listPlatformTemplateCatalog",
      "listOrganizationTemplatesForMember",
      "rejectTemplatePublication",
      "resolveCommunityTemplateCatalog",
      "resolvePlatformTemplateCatalog",
      "resolveTemplateImageAccess",
      "submitOrganizationTemplate",
      "unpublishOrganizationTemplate",
      "updateAdminPlatformTemplate",
      "withdrawOrganizationTemplateSubmission",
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
    expect(Object.keys(core.featureFlags)).toEqual([
      "getManagedDatabasesFeatureFlagForCurrentEnvironment",
      "previewManagedDatabasesForCaller",
      "updateManagedDatabasesFeatureFlag",
    ])
    expect(Object.keys(core.projectInquiries)).toEqual([
      "changeProjectInquiryStatus",
      "findProjectInquiryRecord",
      "listProjectInquiryRecords",
      "submitProjectInquiry",
    ])
    expect(Object.keys(core.designSystem)).toEqual([
      "cleanupExpiredDesignSystemPreviewUploads",
      "completeDesignSystemPreviewUpload",
      "createAdminDesignSystemDraft",
      "createDesignSystemPreviewLink",
      "createDesignSystemPreviewUpload",
      "getAdminDesignSystemItem",
      "getPublishedRegistryImage",
      "getPublishedRegistryItem",
      "listAdminDesignSystemItems",
      "listPublishedDesignSystemEntries",
      "listPublishedRegistryItems",
      "publishAdminDesignSystemDraft",
      "reviewAdminDesignSystemDraft",
      "rollbackAdminDesignSystemPublication",
      "saveAdminDesignSystemDraft",
      "unpublishAdminDesignSystemItem",
      "validateAdminDesignSystemDraft",
    ])
    expect(Object.keys(core.managedDatabases)).toEqual([
      "authorizeManagedDatabaseProject",
      "createManagedDatabase",
      "deleteManagedDatabase",
      "getManagedDatabaseForCaller",
      "getManagedDatabaseOverviewForCaller",
      "inspectManagedDatabaseRows",
      "inspectManagedDatabaseSchemas",
      "inspectManagedDatabaseTables",
      "listManagedDatabasesForCaller",
      "restoreManagedDatabase",
      "retryManagedDatabaseProvisioning",
      "revealManagedDatabaseConnection",
    ])
    expect(Object.keys(core.managedReleases)).toEqual([
      "beginManagedRelease",
      "cleanupExpiredManagedReleaseUploads",
      "finalizeManagedRelease",
      "getManagedTemplateReleaseSummaries",
      "listManagedReleasesForCaller",
      "resolveManagedRelease",
      "withdrawManagedRelease",
    ])
    expect(Object.keys(core.avatars)).toEqual([
      "cleanupAvatars",
      "completeAvatarUpload",
      "createAvatarUpload",
      "getOrganizationAvatar",
      "getUserAvatar",
      "removeOrganizationAvatar",
      "removeUserAvatar",
      "resolveAvatarImageAccess",
    ])
    expect(Object.keys(core.githubApp)).toEqual([
      "createGitHubProject",
      "disconnectGitHubAppInstallation",
      "exchangeGitHubAuthorizationCode",
      "fetchGitHubUser",
      "findGitHubAppWorkspaceByOrganizationId",
      "findGitHubAppWorkspaceForMember",
      "getGitHubAccountTokenExpiry",
      "getGitHubAppInstallation",
      "getGitHubInstallationId",
      "getGitHubProject",
      "getGitHubProjectChecks",
      "getGitHubProjects",
      "getGitHubUserAccessToken",
      "getLatestGitHubProjectCheck",
      "hasGitHubAccountConnection",
      "inspectGitHubProjectConfig",
      "linkGitHubAppInstallation",
      "listGitHubInstallationRepositories",
      "saveGitHubUserConnection",
      "updateGitHubProjectDisplayName",
    ])
    expect(createCoreClient.length).toBe(0)
    expect(core).not.toBe(secondCore)
    expect(Object.isFrozen(core)).toBe(true)
    expect(core.organization).toBe(organizationCapabilities)
    expect(core.templates).toBe(templateCapabilities)
    expect(core.blocks).toBe(blockCapabilities)
    expect(core.playbook).toBe(playbookCapabilities)
    expect(core.featureFlags).toBe(featureFlagCapabilities)
    expect(core.projectInquiries).toBe(projectInquiryCapabilities)
    expect(core.designSystem).toBe(designSystemCapabilities)
    expect(core.managedDatabases).toBe(managedDatabaseCapabilities)
    expect(core.managedReleases).toBe(managedReleaseCapabilities)
    expect(core.avatars).toBe(avatarCapabilities)
    expect(core.githubApp).toBe(githubAppCapabilities)
    expect(Object.isFrozen(core.organization)).toBe(true)
    expect(Object.isFrozen(core.templates)).toBe(true)
    expect(Object.isFrozen(core.blocks)).toBe(true)
    expect(Object.isFrozen(core.playbook)).toBe(true)
    expect(Object.isFrozen(core.featureFlags)).toBe(true)
    expect(Object.isFrozen(core.projectInquiries)).toBe(true)
    expect(Object.isFrozen(core.designSystem)).toBe(true)
    expect(Object.isFrozen(core.managedDatabases)).toBe(true)
    expect(Object.isFrozen(core.managedReleases)).toBe(true)
    expect(Object.isFrozen(core.avatars)).toBe(true)
    expect(Object.isFrozen(core.githubApp)).toBe(true)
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
      ...testCoreClient,
      organization: {
        ...testCoreClient.organization,
        findForMember: async (input) => {
          membershipCalls.push(input)
          return null
        },
        listForMember: async () => [],
      },
      templates: {
        ...testCoreClient.templates,
        listOrganizationTemplatesForMember: async () => ({ templates: [] }),
      },
      blocks: {
        ...testCoreClient.blocks,
        submitOrganizationBlockRevisionFromSource: async (input) => {
          blockCalls.push(input)
          return blockResult
        },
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
