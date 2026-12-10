import type { CoreClient } from "@workspace/core/client"

export const testCoreClient: CoreClient = {
  organization: {
    findForMember: async () => null,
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
    submitOrganizationBlockRevisionFromSource: async () => ({
      kind: "forbidden",
    }),
  },
  playbook: {
    listPlaybookSignups: async () => [],
    recordPlaybookEmailOutcome: async () => undefined,
    recordPlaybookSignup: async () => null,
  },
}
