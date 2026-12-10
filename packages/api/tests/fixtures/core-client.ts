import type { CoreClient } from "@workspace/core/client"

const unimplemented = async (): Promise<never> => {
  throw new Error("This CoreClient capability was not configured for the test.")
}

export const testCoreClient: CoreClient = {
  organization: {
    findForMember: async () => null,
    listForMember: async () => [],
  },
  templates: {
    approveTemplatePublication: unimplemented,
    archiveOrganizationTemplate: unimplemented,
    archivePlatformTemplate: unimplemented,
    cleanupTemplateImageUploads: unimplemented,
    createAdminPlatformTemplate: unimplemented,
    createOrganizationTemplate: unimplemented,
    deleteOrganizationTemplateDraft: unimplemented,
    deletePlatformTemplateDraft: unimplemented,
    getCommunityTemplateCatalog: unimplemented,
    getPlatformTemplateCatalog: unimplemented,
    listAdminPlatformTemplatesForCaller: unimplemented,
    listCommunityTemplateCatalog: unimplemented,
    listPendingTemplatePublications: unimplemented,
    listPlatformTemplateCatalog: unimplemented,
    listOrganizationTemplatesForMember: async () => ({ templates: [] }),
    rejectTemplatePublication: unimplemented,
    resolveCommunityTemplateCatalog: unimplemented,
    resolvePlatformTemplateCatalog: unimplemented,
    resolveTemplateImageAccess: unimplemented,
    submitOrganizationTemplate: unimplemented,
    unpublishOrganizationTemplate: unimplemented,
    updateAdminPlatformTemplate: unimplemented,
    withdrawOrganizationTemplateSubmission: unimplemented,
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
    submitOrganizationBlockRevisionFromSource: async () => ({
      kind: "forbidden",
    }),
  },
  playbook: {
    listPlaybookSignups: async () => [],
    recordPlaybookEmailOutcome: async () => undefined,
    recordPlaybookSignup: async () => null,
  },
  featureFlags: {
    getManagedDatabasesFeatureFlagForCurrentEnvironment: unimplemented,
    previewManagedDatabasesForCaller: unimplemented,
    updateManagedDatabasesFeatureFlag: unimplemented,
  },
  projectInquiries: {
    changeProjectInquiryStatus: unimplemented,
    findProjectInquiryRecord: unimplemented,
    listProjectInquiryRecords: unimplemented,
    submitProjectInquiry: unimplemented,
  },
}
