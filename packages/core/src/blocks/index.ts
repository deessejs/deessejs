import {
  createOfficialBlock,
  createOrganizationBlock,
  submitOrganizationBlockRevisionFromSource,
} from "@/blocks/use-cases.js"
import {
  approveBlockPublication,
  listOfficialBlockPublications,
  listOrganizationBlockPublications,
  listPendingBlockPublications,
  listPublishedBlocksForCaller,
  rejectBlockPublication,
  resolvePublishedBlockForCaller,
} from "@/blocks/persistence.js"

export {
  createOfficialBlock,
  createOrganizationBlock,
  submitOrganizationBlockRevisionFromSource,
} from "@/blocks/use-cases.js"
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
} from "@/blocks/persistence.js"

export const blockCapabilities = Object.freeze({
  approveBlockPublication,
  createOfficialBlock,
  createOrganizationBlock,
  listOfficialBlockPublications,
  listOrganizationBlockPublications,
  listPendingBlockPublications,
  listPublishedBlocksForCaller,
  submitOrganizationBlockRevisionFromSource,
  rejectBlockPublication,
  resolvePublishedBlockForCaller,
})
