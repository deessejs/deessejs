import {
  findOrganizationForMember,
  findOrganizationsForMember,
} from "./organization/index.js"
import { listOrganizationTemplatesForMember } from "./templates/index.js"
import { submitOrganizationBlockRevisionFromSource } from "./blocks/index.js"

export interface CoreClient {
  readonly organization: {
    readonly findForMember: (input: {
      userId: string
      slug: string
    }) => ReturnType<typeof findOrganizationForMember>
    readonly listForMember: (input: {
      userId: string
    }) => ReturnType<typeof findOrganizationsForMember>
  }
  readonly templates: {
    readonly listOrganizationTemplatesForMember: typeof listOrganizationTemplatesForMember
  }
  readonly blocks: {
    readonly submitOrganizationBlockRevisionFromSource: typeof submitOrganizationBlockRevisionFromSource
  }
}

const organization = {
  findForMember: ({ userId, slug }: { userId: string; slug: string }) =>
    findOrganizationForMember(userId, slug),
  listForMember: ({ userId }: { userId: string }) =>
    findOrganizationsForMember(userId),
}

const templates = {
  listOrganizationTemplatesForMember,
}

const blocks = {
  submitOrganizationBlockRevisionFromSource,
}

export function createCoreClient(): CoreClient {
  return { organization, templates, blocks }
}
