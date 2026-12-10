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
