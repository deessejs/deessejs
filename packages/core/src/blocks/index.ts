import { submitOrganizationBlockRevisionFromSource } from "./use-cases.js"

export {
  createOfficialBlock,
  createOrganizationBlock,
  submitOrganizationBlockRevisionFromSource,
} from "./use-cases.js"
export {
  approveBlockPublication,
  createOrganizationBlockDraft,
  findOrganizationBlockPublication,
  listOfficialBlockPublications,
  listOrganizationBlockPublications,
  listPendingBlockPublications,
  listPublishedBlocksForCaller,
  resolvePublishedBlockForCaller,
  rejectBlockPublication,
  submitOrganizationBlockRevision,
} from "./persistence.js"

export const blockCapabilities = Object.freeze({
  submitOrganizationBlockRevisionFromSource,
})
